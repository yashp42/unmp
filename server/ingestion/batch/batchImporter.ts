import { musicBrainzService } from '../services/musicBrainzService.js';
import { coverArtArchiveService } from '../services/coverArtArchiveService.js';
import { lastFmService } from '../services/lastFmService.js';
import { geniusService } from '../services/geniusService.js';
import { dataNormalizer, RawIngestionPayload, NormalizedDataPackage } from '../normalization/dataNormalizer.js';
import { firestoreIngestionRepository } from '../repository/firestoreIngestionRepository.js';

export interface BatchItemInput {
  artistName: string;
  albumTitle?: string;
  forceRefresh?: boolean;
}

export interface ItemImportResult {
  artistName: string;
  albumTitle?: string;
  status: 'created' | 'updated' | 'skipped' | 'failed';
  artistId?: string;
  albumId?: string;
  tracksIngested: number;
  loreIngested: number;
  error?: string;
  durationMs: number;
}

export interface BatchImportSummary {
  batchId: string;
  startedAt: string;
  completedAt: string;
  totalItems: number;
  successful: number;
  failed: number;
  skipped: number;
  results: ItemImportResult[];
}

export class BatchImporter {
  /**
   * Process a single import item by fetching external provider data, normalizing, and persisting
   */
  public async importSingleItem(item: BatchItemInput, batchId: string): Promise<ItemImportResult> {
    const startTime = Date.now();
    const { artistName, albumTitle, forceRefresh } = item;

    try {
      // 1. Deduplication check: Check if artist/album already exists
      const existingArtist = await firestoreIngestionRepository.findArtistByMbidOrName(undefined, artistName);
      let existingAlbum = null;

      if (albumTitle && existingArtist) {
        existingAlbum = await firestoreIngestionRepository.findAlbumByMbidOrTitle(undefined, albumTitle, existingArtist.id);
      }

      if (!forceRefresh && existingArtist && (albumTitle ? existingAlbum : true)) {
        return {
          artistName,
          albumTitle,
          status: 'skipped',
          artistId: existingArtist.id,
          albumId: existingAlbum?.id,
          tracksIngested: existingAlbum?.tracks?.length || 0,
          loreIngested: 0,
          durationMs: Date.now() - startTime
        };
      }

      // 2. Query MusicBrainz for Artist and Release Group
      const mbArtistRes = await musicBrainzService.searchArtist(artistName);
      const mbArtist = mbArtistRes.data;

      let mbReleaseGroup = null;
      let coverArt = null;

      if (albumTitle) {
        const mbRgRes = await musicBrainzService.searchReleaseGroup(albumTitle, artistName);
        if (mbRgRes.data?.id) {
          const detailRes = await musicBrainzService.getReleaseGroupDetails(mbRgRes.data.id);
          mbReleaseGroup = detailRes.data;

          // Fetch Cover Art
          const caRes = await coverArtArchiveService.getReleaseGroupCoverArt(mbRgRes.data.id);
          coverArt = caRes.data;
        }
      }

      // 3. Query Last.fm
      const lfmArtistRes = await lastFmService.getArtistInfo(artistName, mbArtist?.id);
      const lfmArtist = lfmArtistRes.data;

      let lfmAlbum = null;
      if (albumTitle) {
        const lfmAlbumRes = await lastFmService.getAlbumInfo(albumTitle, artistName);
        lfmAlbum = lfmAlbumRes.data;
      }

      // 4. Query Genius
      let geniusSong = null;
      if (albumTitle) {
        const geniusRes = await geniusService.searchSong(albumTitle, artistName);
        if (geniusRes.data?.id) {
          const detailRes = await geniusService.getSongDetails(geniusRes.data.id);
          geniusSong = detailRes.data;
        }
      }

      // 5. Construct Raw Payload and Normalize
      const rawPayload: RawIngestionPayload = {
        artistName,
        albumTitle,
        mbArtist,
        mbReleaseGroup,
        coverArt,
        lastFmArtist: lfmArtist,
        lastFmAlbum: lfmAlbum,
        geniusSong,
        batchId
      };

      const normalizedPackage: NormalizedDataPackage = dataNormalizer.normalizePayload(rawPayload);

      // 6. Save Normalized Entities to Firestore & Memory DB
      await firestoreIngestionRepository.saveArtist(normalizedPackage.artist);

      if (normalizedPackage.album) {
        await firestoreIngestionRepository.saveAlbum(normalizedPackage.album);
      }

      if (normalizedPackage.tracks.length > 0) {
        await firestoreIngestionRepository.saveTracks(normalizedPackage.tracks);
      }

      if (normalizedPackage.loreEntries.length > 0) {
        await firestoreIngestionRepository.saveLoreEntries(normalizedPackage.loreEntries);
      }

      const status = (existingArtist || existingAlbum) ? 'updated' : 'created';

      return {
        artistName,
        albumTitle,
        status,
        artistId: normalizedPackage.artist.id,
        albumId: normalizedPackage.album?.id,
        tracksIngested: normalizedPackage.tracks.length,
        loreIngested: normalizedPackage.loreEntries.length,
        durationMs: Date.now() - startTime
      };
    } catch (err: any) {
      return {
        artistName,
        albumTitle,
        status: 'failed',
        tracksIngested: 0,
        loreIngested: 0,
        error: err.message || 'Ingestion processing error',
        durationMs: Date.now() - startTime
      };
    }
  }

  /**
   * Process a list of items in batch
   */
  public async executeBatch(
    items: BatchItemInput[],
    onProgress?: (processed: number, total: number, currentItem: ItemImportResult) => void
  ): Promise<BatchImportSummary> {
    const batchId = `batch-${Date.now()}`;
    const startedAt = new Date().toISOString();
    const results: ItemImportResult[] = [];

    let successful = 0;
    let failed = 0;
    let skipped = 0;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const result = await this.importSingleItem(item, batchId);

      results.push(result);

      if (result.status === 'created' || result.status === 'updated') {
        successful++;
      } else if (result.status === 'skipped') {
        skipped++;
      } else {
        failed++;
      }

      if (onProgress) {
        onProgress(i + 1, items.length, result);
      }
    }

    return {
      batchId,
      startedAt,
      completedAt: new Date().toISOString(),
      totalItems: items.length,
      successful,
      failed,
      skipped,
      results
    };
  }
}

export const batchImporter = new BatchImporter();
