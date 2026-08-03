import { db, saveDb } from '../../db.js';
import { saveDocument } from '../../firestoreService.js';
import type { ExploreMemoryItem } from '../../../src/types.js';

// In-memory Explore Memory Store per User
const userMemoryMap: Map<string, Map<string, ExploreMemoryItem>> = new Map();

/**
 * Retrieves memory items tracked for a specific user ID
 */
export function getUserMemory(userId: string): ExploreMemoryItem[] {
  if (!userMemoryMap.has(userId)) {
    userMemoryMap.set(userId, new Map());
  }
  return Array.from(userMemoryMap.get(userId)!.values());
}

/**
 * Records an impression when an item is displayed in the user feed
 */
export function recordImpression(userId: string, entityId: string, entityType: string): void {
  if (!userId) return;
  if (!userMemoryMap.has(userId)) {
    userMemoryMap.set(userId, new Map());
  }
  const memMap = userMemoryMap.get(userId)!;
  const existing = memMap.get(entityId);
  const now = new Date().toISOString();

  if (existing) {
    existing.impressions += 1;
    existing.surfaced_at = now;
    // Suppress if surfaced 3 times without interaction
    if (existing.impressions >= 3 && (!existing.last_interaction || existing.last_interaction === 'view')) {
      existing.suppressed = true;
    }
  } else {
    memMap.set(entityId, {
      entity_id: entityId,
      entity_type: entityType,
      surfaced_at: now,
      impressions: 1,
      suppressed: false
    });
  }
}

/**
 * Manually marks an item as suppressed for a user
 */
export function suppressItemManually(userId: string, entityId: string, entityType: string): void {
  if (!userMemoryMap.has(userId)) {
    userMemoryMap.set(userId, new Map());
  }
  const memMap = userMemoryMap.get(userId)!;
  memMap.set(entityId, {
    entity_id: entityId,
    entity_type: entityType,
    surfaced_at: new Date().toISOString(),
    impressions: 10,
    last_interaction: 'not_interested',
    suppressed: true
  });
}

/**
 * Clears memory cache for a given user
 */
export function clearUserMemory(userId: string): void {
  userMemoryMap.delete(userId);
}

/**
 * Determines whether an item is currently suppressed for a given user
 */
export function isItemSuppressed(userId: string, entityId: string): { suppressed: boolean; reason?: string } {
  if (!userId) return { suppressed: false };
  const memMap = userMemoryMap.get(userId);
  if (!memMap) return { suppressed: false };
  const item = memMap.get(entityId);
  if (!item) return { suppressed: false };

  // Explicit negative feedback
  if (item.last_interaction === 'not_interested') {
    return { suppressed: true, reason: 'Marked as Not Interested' };
  }

  // Resurfacing check: If last surfaced over 14 days ago, allow resurfacing
  const daysSinceSurfaced = (Date.now() - new Date(item.surfaced_at).getTime()) / (1000 * 3600 * 24);
  if (daysSinceSurfaced > 14) {
    return { suppressed: false };
  }

  if (item.suppressed) {
    return { suppressed: true, reason: 'Surfaced recently without engagement' };
  }

  return { suppressed: false };
}

/**
 * Processes user engagement feedback and dynamically updates user taste graph
 */
export function processFeedback(
  userId: string,
  entityId: string,
  entityType: string,
  feedbackType: 'view' | 'dwell_30s' | 'save' | 'follow' | 'share' | 'skip' | 'not_interested'
): void {
  if (!userMemoryMap.has(userId)) {
    userMemoryMap.set(userId, new Map());
  }
  const memMap = userMemoryMap.get(userId)!;
  let mem = memMap.get(entityId);
  if (!mem) {
    mem = {
      entity_id: entityId,
      entity_type: entityType,
      surfaced_at: new Date().toISOString(),
      impressions: 1,
      suppressed: false
    };
    memMap.set(entityId, mem);
  }

  mem.last_interaction = feedbackType === 'dwell_30s' ? 'dwell' : (feedbackType as any);

  if (feedbackType === 'not_interested') {
    mem.suppressed = true;
  } else if (['save', 'share', 'follow', 'dwell_30s'].includes(feedbackType)) {
    mem.suppressed = false; // reset suppression on high interest
  }

  // Weight impact on user taste graph
  const weights: Record<string, number> = {
    view: 0.1,
    dwell_30s: 0.4,
    save: 0.8,
    follow: 0.9,
    share: 1.0,
    skip: -0.3,
    not_interested: -1.0
  };

  const delta = weights[feedbackType] || 0.1;
  const user = db.users.find((u) => u.id === userId);

  if (user && user.taste_graph) {
    const tg = user.taste_graph;
    if (entityType === 'album') {
      const alb = db.albums.find((a) => a.id === entityId);
      if (alb) {
        tg.universe_affinities[alb.id] = Math.max(0, Math.min(1.0, (tg.universe_affinities[alb.id] || 0.5) + delta * 0.2));
        tg.artist_affinities[alb.artist_id] = Math.max(0, Math.min(1.0, (tg.artist_affinities[alb.artist_id] || 0.5) + delta * 0.15));
      }
    } else if (entityType === 'felt_state') {
      tg.felt_state_affinities[entityId] = Math.max(0, Math.min(1.0, (tg.felt_state_affinities[entityId] || 0.5) + delta * 0.25));
    }

    if (delta > 0) {
      tg.curiosity_score = Math.min(100, tg.curiosity_score + delta * 3);
      tg.exploration_score = Math.min(100, tg.exploration_score + delta * 2);
    }
    tg.last_updated = new Date().toISOString();
    saveDb();
    saveDocument('users', user.id, user);
  }
}
