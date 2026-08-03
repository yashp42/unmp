import { db, saveDb } from '../db.js';
import { saveDocument } from '../firestoreService.js';

export interface RawEntityCandidate {
  id?: string;
  name: string;
  type: 'artist' | 'track' | 'album' | 'producer' | 'label' | 'studio';
  isrc?: string;
  mbid?: string;
  aliases?: string[];
  genre?: string;
  year?: string | number;
  primaryArtist?: string;
}

export interface CanonicalEntity {
  id: string;
  canonicalName: string;
  type: 'artist' | 'track' | 'album' | 'producer' | 'label' | 'studio';
  isrc?: string;
  mbid?: string;
  aliases: string[];
  confidenceScore: number;
  sourceCount: number;
  mergedFromIds: string[];
  metadata: Record<string, any>;
}

/**
 * Calculates Jaro-Winkler distance between two strings (0.0 to 1.0)
 */
export function jaroWinklerDistance(s1: string, s2: string): number {
  const str1 = s1.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
  const str2 = s2.toLowerCase().trim().replace(/[^a-z0-9]/g, '');

  if (str1 === str2) return 1.0;
  if (!str1.length || !str2.length) return 0.0;

  let matchWindow = Math.floor(Math.max(str1.length, str2.length) / 2) - 1;
  if (matchWindow < 0) matchWindow = 0;

  const matches1 = new Array(str1.length).fill(false);
  const matches2 = new Array(str2.length).fill(false);

  let numMatches = 0;
  for (let i = 0; i < str1.length; i++) {
    const start = Math.max(0, i - matchWindow);
    const end = Math.min(i + matchWindow + 1, str2.length);

    for (let j = start; j < end; j++) {
      if (matches2[j]) continue;
      if (str1[i] !== str2[j]) continue;
      matches1[i] = true;
      matches2[j] = true;
      numMatches++;
      break;
    }
  }

  if (numMatches === 0) return 0.0;

  let k = 0;
  let numTranspositions = 0;
  for (let i = 0; i < str1.length; i++) {
    if (!matches1[i]) continue;
    while (!matches2[k]) k++;
    if (str1[i] !== str2[k]) numTranspositions++;
    k++;
  }

  const m = numMatches;
  const jaro = (m / str1.length + m / str2.length + (m - numTranspositions / 2) / m) / 3.0;

  // Winkler prefix scaling
  let prefixLength = 0;
  const maxPrefix = 4;
  for (let i = 0; i < Math.min(str1.length, str2.length, maxPrefix); i++) {
    if (str1[i] === str2[i]) prefixLength++;
    else break;
  }

  return Number((jaro + prefixLength * 0.1 * (1 - jaro)).toFixed(3));
}

// In-memory canonical entity registry
const CANONICAL_REGISTRY: Record<string, CanonicalEntity> = {};

/**
 * Resolves a raw catalog or user-submitted candidate entity into a canonical record
 */
export function resolveAndDeduplicateEntity(candidate: RawEntityCandidate): CanonicalEntity {
  const normName = candidate.name.toLowerCase().trim();

  // 1. Direct match by MBID or ISRC if provided
  if (candidate.isrc || candidate.mbid) {
    const existingKey = Object.keys(CANONICAL_REGISTRY).find((key) => {
      const entity = CANONICAL_REGISTRY[key];
      return (
        (candidate.isrc && entity.isrc === candidate.isrc) ||
        (candidate.mbid && entity.mbid === candidate.mbid)
      );
    });

    if (existingKey) {
      const existing = CANONICAL_REGISTRY[existingKey];
      if (!existing.aliases.includes(candidate.name)) {
        existing.aliases.push(candidate.name);
      }
      existing.sourceCount += 1;
      existing.confidenceScore = Math.min(1.0, existing.confidenceScore + 0.05);
      if (candidate.id && !existing.mergedFromIds.includes(candidate.id)) {
        existing.mergedFromIds.push(candidate.id);
      }
      return existing;
    }
  }

  // 2. High-confidence string distance & alias matching (Jaro-Winkler >= 0.88)
  let bestMatch: CanonicalEntity | null = null;
  let highestScore = 0.0;

  Object.values(CANONICAL_REGISTRY).forEach((entity) => {
    if (entity.type !== candidate.type) return;

    // Check canonical name match
    const simName = jaroWinklerDistance(candidate.name, entity.canonicalName);
    if (simName > highestScore) {
      highestScore = simName;
      bestMatch = entity;
    }

    // Check aliases
    entity.aliases.forEach((alias) => {
      const simAlias = jaroWinklerDistance(candidate.name, alias);
      if (simAlias > highestScore) {
        highestScore = simAlias;
        bestMatch = entity;
      }
    });
  });

  if (bestMatch && highestScore >= 0.88) {
    const matched = bestMatch as CanonicalEntity;
    if (!matched.aliases.includes(candidate.name)) {
      matched.aliases.push(candidate.name);
    }
    matched.sourceCount += 1;
    matched.confidenceScore = Math.min(1.0, matched.confidenceScore + 0.03);
    if (candidate.isrc && !matched.isrc) matched.isrc = candidate.isrc;
    if (candidate.mbid && !matched.mbid) matched.mbid = candidate.mbid;
    if (candidate.id && !matched.mergedFromIds.includes(candidate.id)) {
      matched.mergedFromIds.push(candidate.id);
    }
    return matched;
  }

  // 3. Register brand new canonical entity if no match found
  const newId = candidate.id || `canon-${candidate.type}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
  const canonical: CanonicalEntity = {
    id: newId,
    canonicalName: candidate.name,
    type: candidate.type,
    isrc: candidate.isrc,
    mbid: candidate.mbid,
    aliases: candidate.aliases ? Array.from(new Set([candidate.name, ...candidate.aliases])) : [candidate.name],
    confidenceScore: 0.90,
    sourceCount: 1,
    mergedFromIds: candidate.id ? [candidate.id] : [newId],
    metadata: {
      genre: candidate.genre,
      year: candidate.year,
      primaryArtist: candidate.primaryArtist,
      resolvedAt: new Date().toISOString()
    }
  };

  CANONICAL_REGISTRY[canonical.id] = canonical;
  return canonical;
}

/**
 * Batch resolves and deduplicates a catalog array of tracks or artists
 */
export function batchDeduplicateCatalog(candidates: RawEntityCandidate[]): {
  canonicalEntities: CanonicalEntity[];
  deduplicatedCount: number;
} {
  const initialCount = candidates.length;
  const canonicalMap = new Map<string, CanonicalEntity>();

  candidates.forEach((cand) => {
    const canonical = resolveAndDeduplicateEntity(cand);
    canonicalMap.set(canonical.id, canonical);
  });

  const canonicalEntities = Array.from(canonicalMap.values());
  return {
    canonicalEntities,
    deduplicatedCount: initialCount - canonicalEntities.length
  };
}

/**
 * Get all active canonical entities
 */
export function getCanonicalRegistry(): CanonicalEntity[] {
  return Object.values(CANONICAL_REGISTRY);
}
