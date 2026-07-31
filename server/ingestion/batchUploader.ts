import { getDb, saveDocument, handleFirestoreError, OperationType } from '../firestoreService.js';
import { db as memoryDb } from '../db.js';
import { doc, writeBatch } from 'firebase/firestore';
import { NormalizedArtist, NormalizedAlbum, NormalizedTrack } from './types.js';

export interface BatchWriteOptions {
  overwrite?: boolean;
}

export class BatchUploader {
  /**
   * Safely uploads artists, albums, and tracks in batched writes.
   * Checks for existing documents to avoid duplicates unless overwrite is enabled.
   */
  async uploadEntities(
    artists: NormalizedArtist[],
    albums: NormalizedAlbum[],
    tracks: NormalizedTrack[],
    options: BatchWriteOptions = {}
  ) {
    const overwrite = options.overwrite ?? false;

    const summary = {
      artists_created: 0,
      artists_updated: 0,
      artists_skipped: 0,
      albums_created: 0,
      albums_updated: 0,
      albums_skipped: 0,
      tracks_created: 0,
      tracks_updated: 0,
      tracks_skipped: 0,
    };

    // 1. Process Artists
    for (const artist of artists) {
      const existingIdx = memoryDb.artists.findIndex((a: any) => a.id === artist.id || (artist.spotify_id && a.spotify_id === artist.spotify_id));
      if (existingIdx !== -1) {
        if (overwrite) {
          memoryDb.artists[existingIdx] = { ...memoryDb.artists[existingIdx], ...artist };
          await saveDocument('artists', artist.id, memoryDb.artists[existingIdx]);
          summary.artists_updated++;
        } else {
          summary.artists_skipped++;
        }
      } else {
        memoryDb.artists.push(artist as any);
        await saveDocument('artists', artist.id, artist);
        summary.artists_created++;
      }
    }

    // 2. Process Albums
    for (const album of albums) {
      const existingIdx = memoryDb.albums.findIndex((a: any) => a.id === album.id || (album.spotify_id && a.spotify_id === album.spotify_id));
      if (existingIdx !== -1) {
        if (overwrite) {
          memoryDb.albums[existingIdx] = { ...memoryDb.albums[existingIdx], ...album };
          await saveDocument('albums', album.id, memoryDb.albums[existingIdx]);
          summary.albums_updated++;
        } else {
          summary.albums_skipped++;
        }
      } else {
        memoryDb.albums.push(album as any);
        await saveDocument('albums', album.id, album);
        summary.albums_created++;
      }
    }

    // 3. Process Tracks
    for (const track of tracks) {
      const existingIdx = memoryDb.tracks.findIndex((t: any) => t.id === track.id || (track.spotify_id && t.spotify_id === track.spotify_id));
      if (existingIdx !== -1) {
        if (overwrite) {
          memoryDb.tracks[existingIdx] = { ...memoryDb.tracks[existingIdx], ...track };
          await saveDocument('tracks', track.id, memoryDb.tracks[existingIdx]);
          summary.tracks_updated++;
        } else {
          summary.tracks_skipped++;
        }
      } else {
        memoryDb.tracks.push(track as any);
        await saveDocument('tracks', track.id, track);
        summary.tracks_created++;
      }
    }

    // 4. Also use Firestore Batch API if Firestore instance is available
    const firestoreDb = getDb();
    if (firestoreDb) {
      try {
        const batch = writeBatch(firestoreDb);
        let ops = 0;

        for (const artist of artists) {
          if (ops >= 450) break;
          const ref = doc(firestoreDb, 'artists', artist.id);
          batch.set(ref, artist, { merge: true });
          ops++;
        }

        for (const album of albums) {
          if (ops >= 450) break;
          const ref = doc(firestoreDb, 'albums', album.id);
          batch.set(ref, album, { merge: true });
          ops++;
        }

        for (const track of tracks) {
          if (ops >= 450) break;
          const ref = doc(firestoreDb, 'tracks', track.id);
          batch.set(ref, track, { merge: true });
          ops++;
        }

        if (ops > 0) {
          await batch.commit();
          console.log(`[BATCH UPLOADER] Committed ${ops} operations in Firestore atomic batch.`);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'batchUpload');
      }
    }

    return summary;
  }
}

export const batchUploader = new BatchUploader();
