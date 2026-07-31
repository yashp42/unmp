import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { getDb, handleFirestoreError, OperationType } from '../../firestoreService.js';
import { db as memoryDb, saveDb } from '../../db.js';
import type { Artist, Album, Track, LoreEntry } from '../../../src/types.js';

export interface IngestionMetadata {
  mbid?: string;
  source_provider: string;
  last_ingested_at: string;
  ingestion_batch_id?: string;
  raw_external_ids?: Record<string, string>;
}

export type IngestedArtist = Artist & { ingestion?: IngestionMetadata };
export type IngestedAlbum = Album & { ingestion?: IngestionMetadata };
export type IngestedTrack = Track & { ingestion?: IngestionMetadata };

function sanitizeForFirestore(obj: any): any {
  if (obj === null || obj === undefined) return null;
  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore);
  }
  if (typeof obj === 'object') {
    const clean: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      if (obj[key] !== undefined) {
        clean[key] = sanitizeForFirestore(obj[key]);
      }
    }
    return clean;
  }
  return obj;
}

export class FirestoreIngestionRepository {
  /**
   * Find existing artist by ID or MusicBrainz MBID
   */
  public async findArtistByMbidOrName(mbid?: string, name?: string): Promise<IngestedArtist | null> {
    // 1. Check in-memory DB first for ultra-fast lookup
    if (mbid) {
      const memoryMatch = memoryDb.artists.find((a: any) => a.ingestion?.mbid === mbid || a.id === mbid);
      if (memoryMatch) return memoryMatch as IngestedArtist;
    }
    if (name) {
      const memoryNameMatch = memoryDb.artists.find((a) => a.name.toLowerCase() === name.toLowerCase());
      if (memoryNameMatch) return memoryNameMatch as IngestedArtist;
    }

    // 2. Query Firestore if available
    const fDb = getDb();
    if (!fDb) return null;

    try {
      if (mbid) {
        const q = query(collection(fDb, 'artists'), where('ingestion.mbid', '==', mbid));
        const snap = await getDocs(q);
        if (!snap.empty) {
          return snap.docs[0].data() as IngestedArtist;
        }
      }
      if (name) {
        const q = query(collection(fDb, 'artists'), where('name', '==', name));
        const snap = await getDocs(q);
        if (!snap.empty) {
          return snap.docs[0].data() as IngestedArtist;
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'artists');
    }

    return null;
  }

  /**
   * Find existing album by MBID, ID, or title + artist ID
   */
  public async findAlbumByMbidOrTitle(mbid?: string, title?: string, artistId?: string): Promise<IngestedAlbum | null> {
    if (mbid) {
      const memoryMatch = memoryDb.albums.find((a: any) => a.ingestion?.mbid === mbid || a.id === mbid);
      if (memoryMatch) return memoryMatch as IngestedAlbum;
    }
    if (title && artistId) {
      const memoryTitleMatch = memoryDb.albums.find(
        (a) => a.title.toLowerCase() === title.toLowerCase() && a.artist_id === artistId
      );
      if (memoryTitleMatch) return memoryTitleMatch as IngestedAlbum;
    }

    const fDb = getDb();
    if (!fDb) return null;

    try {
      if (mbid) {
        const q = query(collection(fDb, 'albums'), where('ingestion.mbid', '==', mbid));
        const snap = await getDocs(q);
        if (!snap.empty) {
          return snap.docs[0].data() as IngestedAlbum;
        }
      }
      if (title && artistId) {
        const q = query(collection(fDb, 'albums'), where('title', '==', title), where('artist_id', '==', artistId));
        const snap = await getDocs(q);
        if (!snap.empty) {
          return snap.docs[0].data() as IngestedAlbum;
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'albums');
    }

    return null;
  }

  /**
   * Save or update an ingested Artist document
   */
  public async saveArtist(artist: IngestedArtist): Promise<void> {
    // Synchronize into memory DB
    const existingIndex = memoryDb.artists.findIndex((a) => a.id === artist.id);
    if (existingIndex >= 0) {
      memoryDb.artists[existingIndex] = { ...memoryDb.artists[existingIndex], ...artist };
    } else {
      memoryDb.artists.push(artist);
    }
    saveDb();

    // Synchronize into Firestore
    const fDb = getDb();
    if (!fDb) return;

    try {
      const docRef = doc(fDb, 'artists', String(artist.id));
      await setDoc(docRef, sanitizeForFirestore(artist), { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `artists/${artist.id}`);
    }
  }

  /**
   * Save or update an ingested Album document
   */
  public async saveAlbum(album: IngestedAlbum): Promise<void> {
    const existingIndex = memoryDb.albums.findIndex((a) => a.id === album.id);
    if (existingIndex >= 0) {
      memoryDb.albums[existingIndex] = { ...memoryDb.albums[existingIndex], ...album };
    } else {
      memoryDb.albums.push(album);
    }
    saveDb();

    const fDb = getDb();
    if (!fDb) return;

    try {
      const docRef = doc(fDb, 'albums', String(album.id));
      await setDoc(docRef, sanitizeForFirestore(album), { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `albums/${album.id}`);
    }
  }

  /**
   * Save or update ingested Tracks for an album
   */
  public async saveTracks(tracks: IngestedTrack[]): Promise<void> {
    for (const track of tracks) {
      const existingIndex = memoryDb.tracks.findIndex((t) => t.id === track.id);
      if (existingIndex >= 0) {
        memoryDb.tracks[existingIndex] = { ...memoryDb.tracks[existingIndex], ...track };
      } else {
        memoryDb.tracks.push(track);
      }
    }
    saveDb();

    const fDb = getDb();
    if (!fDb) return;

    for (const track of tracks) {
      try {
        const docRef = doc(fDb, 'tracks', String(track.id));
        await setDoc(docRef, sanitizeForFirestore(track), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `tracks/${track.id}`);
      }
    }
  }

  /**
   * Save ingested Lore entries
   */
  public async saveLoreEntries(loreEntries: LoreEntry[]): Promise<void> {
    for (const lore of loreEntries) {
      const existingIndex = memoryDb.lore.findIndex((l) => l.id === lore.id);
      if (existingIndex >= 0) {
        memoryDb.lore[existingIndex] = { ...memoryDb.lore[existingIndex], ...lore };
      } else {
        memoryDb.lore.push(lore);
      }
    }
    saveDb();

    const fDb = getDb();
    if (!fDb) return;

    for (const lore of loreEntries) {
      try {
        const docRef = doc(fDb, 'lore', String(lore.id));
        await setDoc(docRef, sanitizeForFirestore(lore), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `lore/${lore.id}`);
      }
    }
  }
}

export const firestoreIngestionRepository = new FirestoreIngestionRepository();
