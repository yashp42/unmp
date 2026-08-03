import { db, saveDb } from '../db.js';
import { saveDocument, getDb, handleFirestoreError, OperationType } from '../firestoreService.js';
import { doc, setDoc } from 'firebase/firestore';

export interface MigrationReport {
  timestamp: string;
  tracksMigrated: number;
  indexedFieldsAdded: string[];
  status: 'completed' | 'failed';
  details?: string;
}

/**
  * Infer secondary genre index field for complex discovery queries
  */
function inferSecondaryGenre(genre?: string, artistName?: string, title?: string): string {
  const g = (genre || '').toLowerCase();
  const a = (artistName || '').toLowerCase();
  const t = (title || '').toLowerCase();

  if (g.includes('hip-hop') || g.includes('rap') || a.includes('kendrick') || a.includes('doom')) {
    if (t.includes('switch') || a.includes('doom') || g.includes('underground')) return 'Conscious / Underground Rap';
    return 'Modern Trap & Beatcraft';
  }
  if (g.includes('r&b') || g.includes('soul') || a.includes('ocean') || a.includes('sza')) {
    return 'Neo-Soul & Ambient R&B';
  }
  if (g.includes('rock') || g.includes('indie') || a.includes('radiohead') || a.includes('bridgers')) {
    return 'Art Rock & Post-Punk';
  }
  if (g.includes('pop') || a.includes('lorde') || a.includes('synth')) {
    return 'Synth-Pop & Alternative Pop';
  }
  return 'Global / Experimental Sonic Archive';
}

/**
  * Calculate indexed popularity score (0-100)
  */
function calculatePopularityScore(track: any): number {
  let score = 55; // default base popularity

  if (track.lore_count) {
    score += Math.min(25, track.lore_count * 5);
  }

  if (track.artist_name) {
    const prominent = ['Frank Ocean', 'Kendrick Lamar', 'Radiohead', 'Tyler, The Creator', 'SZA', 'MF DOOM'];
    if (prominent.some(name => track.artist_name.includes(name))) {
      score += 15;
    }
  }

  if (track.release_year && track.release_year >= 2020) {
    score += 5;
  }

  return Math.min(100, Math.max(10, score));
}

/**
  * Run schema migration for Firestore tracks collection
  */
export async function runFirestoreSchemaMigration(): Promise<MigrationReport> {
  console.log('[MIGRATION] Starting Firestore database schema migration for indexed fields...');
  let migratedCount = 0;

  try {
    const fDb = getDb();

    for (const track of db.tracks) {
      let modified = false;

      // 1. Ensure indexed release_date (YYYY-MM-DD)
      if (!track.release_date) {
        const year = track.release_year || 2024;
        // Generate pseudo deterministic month/day for smooth chronological index distributions
        const month = String(Math.abs((track.id.length * 3) % 12) + 1).padStart(2, '0');
        const day = String(Math.abs((track.title.length * 7) % 28) + 1).padStart(2, '0');
        track.release_date = `${year}-${month}-${day}`;
        modified = true;
      }

      // 2. Ensure indexed genre & secondary_genre
      if (!track.genre) {
        track.genre = 'Hip-Hop / Rap';
        modified = true;
      }

      if (!track.secondary_genre) {
        track.secondary_genre = inferSecondaryGenre(track.genre, track.artist_name, track.title);
        modified = true;
      }

      if (!track.genre_tags || track.genre_tags.length === 0) {
        track.genre_tags = Array.from(new Set([
          track.genre,
          track.secondary_genre,
          track.genre.split('/')[0].trim(),
          track.secondary_genre.split('/')[0].trim()
        ])).filter(Boolean);
        modified = true;
      }

      // 3. Ensure indexed popularity (0-100)
      if (typeof track.popularity !== 'number') {
        track.popularity = calculatePopularityScore(track);
        modified = true;
      }

      if (modified) {
        migratedCount++;
        // Persist to local JSON DB
        saveDocument('tracks', track.id, track);

        // Explicitly write directly to Firestore if connected
        if (fDb) {
          try {
            const docRef = doc(fDb, 'tracks', String(track.id));
            await setDoc(docRef, {
              id: track.id,
              title: track.title,
              artist_id: track.artist_id,
              artist_name: track.artist_name,
              album_id: track.album_id,
              release_date: track.release_date,
              genre: track.genre,
              secondary_genre: track.secondary_genre,
              genre_tags: track.genre_tags,
              popularity: track.popularity,
              lore_count: track.lore_count,
              duration: track.duration,
              duration_seconds: track.duration_seconds
            }, { merge: true });
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `tracks/${track.id}`);
          }
        }
      }
    }

    saveDb();

    console.log(`[MIGRATION SUCCESS] Migrated ${migratedCount} tracks with indexed fields (release_date, genre, secondary_genre, popularity).`);

    return {
      timestamp: new Date().toISOString(),
      tracksMigrated: migratedCount,
      indexedFieldsAdded: ['release_date', 'genre', 'secondary_genre', 'genre_tags', 'popularity'],
      status: 'completed'
    };
  } catch (err: any) {
    console.error('[MIGRATION ERROR]', err);
    return {
      timestamp: new Date().toISOString(),
      tracksMigrated: migratedCount,
      indexedFieldsAdded: ['release_date', 'genre', 'secondary_genre', 'genre_tags', 'popularity'],
      status: 'failed',
      details: err?.message || String(err)
    };
  }
}
