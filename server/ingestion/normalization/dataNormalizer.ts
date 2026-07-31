import type { Artist, Album, Track, LoreEntry } from '../../../src/types.js';
import type { MusicBrainzArtist, MusicBrainzReleaseGroupDetail } from '../services/musicBrainzService.js';
import type { CoverArtResult } from '../services/coverArtArchiveService.js';
import type { LastFmArtistInfo, LastFmAlbumInfo } from '../services/lastFmService.js';
import type { GeniusSongHit, GeniusSongDetail } from '../services/geniusService.js';
import type { IngestedArtist, IngestedAlbum, IngestedTrack } from '../repository/firestoreIngestionRepository.js';

export interface RawIngestionPayload {
  artistName: string;
  albumTitle?: string;
  mbArtist?: MusicBrainzArtist | null;
  mbReleaseGroup?: MusicBrainzReleaseGroupDetail | null;
  coverArt?: CoverArtResult | null;
  lastFmArtist?: LastFmArtistInfo | null;
  lastFmAlbum?: LastFmAlbumInfo | null;
  geniusSong?: GeniusSongDetail | GeniusSongHit | null;
  batchId?: string;
}

export interface NormalizedDataPackage {
  artist: IngestedArtist;
  album?: IngestedAlbum;
  tracks: IngestedTrack[];
  loreEntries: LoreEntry[];
}

/**
 * Generates a clean URL slug / ID string from title or name
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Data Normalizer: Merges disparate external provider payloads into canonical Unmapped entities
 */
export class DataNormalizer {
  /**
   * Normalizes raw API responses into unified Artist, Album, Tracks, and Lore documents
   */
  public normalizePayload(payload: RawIngestionPayload): NormalizedDataPackage {
    const artist = this.normalizeArtist(payload);
    let album: IngestedAlbum | undefined;
    let tracks: IngestedTrack[] = [];
    let loreEntries: LoreEntry[] = [];

    if (payload.albumTitle || payload.mbReleaseGroup || payload.lastFmAlbum) {
      album = this.normalizeAlbum(payload, artist);
      const trackResult = this.normalizeTracks(payload, album, artist);
      tracks = trackResult.tracks;
      album.tracks = tracks.map((t) => t.id);
      loreEntries = this.normalizeLore(payload, album.id);
    }

    return {
      artist,
      album,
      tracks,
      loreEntries
    };
  }

  /**
   * Constructs canonical Artist model
   */
  private normalizeArtist(payload: RawIngestionPayload): IngestedArtist {
    const mb = payload.mbArtist;
    const lfm = payload.lastFmArtist;
    const artistName = mb?.name || lfm?.name || payload.artistName;
    const artistId = mb?.id ? `artist-${slugify(artistName)}-${mb.id.slice(0, 8)}` : `artist-${slugify(artistName)}`;

    const tags: string[] = [];
    if (mb?.tags) tags.push(...mb.tags.map((t) => t.name));

    const scene = tags[0] ? tags[0].toUpperCase() : 'INDIE / EXPERIMENTAL';
    const era = mb?.['life-span']?.begin ? `${mb['life-span'].begin.slice(0, 4)}–Present` : '2010s–Present';

    return {
      id: artistId,
      name: artistName,
      scene,
      era,
      tagline: `Sonic explorer in ${scene}`,
      bio: lfm?.bio?.summary || lfm?.bio?.content || mb?.disambiguation || `${artistName} is an active entity in the ${scene} music landscape.`,
      image_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop',
      ingestion: {
        mbid: mb?.id,
        source_provider: 'MusicBrainz + Last.fm',
        last_ingested_at: new Date().toISOString(),
        ingestion_batch_id: payload.batchId
      }
    };
  }

  /**
   * Constructs canonical Album model
   */
  private normalizeAlbum(payload: RawIngestionPayload, artist: Artist): IngestedAlbum {
    const rg = payload.mbReleaseGroup;
    const lfm = payload.lastFmAlbum;
    const title = rg?.title || lfm?.name || payload.albumTitle || 'Untitled Universe';
    const albumId = rg?.id ? `album-${slugify(title)}-${rg.id.slice(0, 8)}` : `album-${slugify(title)}`;

    const year = rg?.['first-release-date']
      ? parseInt(rg['first-release-date'].slice(0, 4), 10)
      : 2024;

    const coverArtUrl = payload.coverArt?.frontUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=800&auto=format&fit=crop';

    return {
      id: albumId,
      title,
      artist_id: artist.id,
      artist_name: artist.name,
      year,
      universe_tagline: lfm?.wiki?.summary?.slice(0, 120) || `Exploring the sonic architecture of ${title}.`,
      color: '#6366f1',
      motifs: ['Atmosphere', 'Resonance', 'Duality'],
      tracks: [],
      cover_art_url: coverArtUrl,
      ingestion: {
        mbid: rg?.id,
        source_provider: 'MusicBrainz + CoverArtArchive + Last.fm',
        last_ingested_at: new Date().toISOString(),
        ingestion_batch_id: payload.batchId
      }
    };
  }

  /**
   * Normalizes Track items from MusicBrainz media tracks or Last.fm tracklist
   */
  private normalizeTracks(
    payload: RawIngestionPayload,
    album: Album,
    artist: Artist
  ): { tracks: IngestedTrack[] } {
    const tracks: IngestedTrack[] = [];
    const rg = payload.mbReleaseGroup;
    const lfm = payload.lastFmAlbum;

    if (rg?.releases?.[0]?.media?.[0]?.tracks) {
      const mbTracks = rg.releases[0].media[0].tracks;
      mbTracks.forEach((t, idx) => {
        const durMs = t.length || 210000;
        const durSec = Math.floor(durMs / 1000);
        const mins = Math.floor(durSec / 60);
        const secs = String(durSec % 60).padStart(2, '0');

        tracks.push({
          id: `track-${album.id}-${t.id || idx + 1}`,
          title: t.title,
          album_id: album.id,
          album_title: album.title,
          artist_id: artist.id,
          artist_name: artist.name,
          duration: `${mins}:${secs}`,
          duration_seconds: durSec,
          lore_count: 0,
          release_year: album.year,
          cover_art_url: album.cover_art_url,
          in_archive: true,
          ingestion: {
            mbid: t.id,
            source_provider: 'MusicBrainz',
            last_ingested_at: new Date().toISOString()
          }
        });
      });
    } else if (lfm?.tracks?.track) {
      const rawLfmTracks = Array.isArray(lfm.tracks.track) ? lfm.tracks.track : [lfm.tracks.track];
      rawLfmTracks.forEach((t, idx) => {
        const durSec = t.duration || 210;
        const mins = Math.floor(durSec / 60);
        const secs = String(durSec % 60).padStart(2, '0');

        tracks.push({
          id: `track-${album.id}-${idx + 1}`,
          title: t.name,
          album_id: album.id,
          album_title: album.title,
          artist_id: artist.id,
          artist_name: artist.name,
          duration: `${mins}:${secs}`,
          duration_seconds: durSec,
          lore_count: 0,
          release_year: album.year,
          cover_art_url: album.cover_art_url,
          in_archive: true,
          ingestion: {
            source_provider: 'Last.fm',
            last_ingested_at: new Date().toISOString()
          }
        });
      });
    }

    return { tracks };
  }

  /**
   * Normalizes Genius or Last.fm bio descriptions into LoreEntry records
   */
  private normalizeLore(payload: RawIngestionPayload, albumId: string): LoreEntry[] {
    const lore: LoreEntry[] = [];
    const genius = payload.geniusSong;
    const lfmWiki = payload.lastFmAlbum?.wiki;

    if (genius && 'description_annotation' in genius && genius.description_annotation?.annotations?.[0]?.body?.plain) {
      const plainText = genius.description_annotation.annotations[0].body.plain;
      lore.push({
        id: `lore-genius-${genius.id}`,
        title: `Genius Analysis: ${genius.title}`,
        author: 'Genius Archivist',
        author_handle: '@genius_bot',
        author_role: 'API Ingestion Bot',
        depth: 'deep',
        excerpt: plainText.slice(0, 180) + '...',
        body: plainText.slice(0, 1200),
        album_id: albumId,
        votes: 14,
        comments: 2,
        created_at: new Date().toISOString()
      });
    }

    if (lfmWiki?.content) {
      lore.push({
        id: `lore-lastfm-${albumId}`,
        title: 'Historical & Conceptual Archival Note',
        author: 'Last.fm Curator',
        author_handle: '@lastfm_archive',
        author_role: 'Metadata Engine',
        depth: 'community',
        excerpt: (lfmWiki.summary || lfmWiki.content).slice(0, 180) + '...',
        body: lfmWiki.content.slice(0, 1500),
        album_id: albumId,
        votes: 9,
        comments: 1,
        created_at: new Date().toISOString()
      });
    }

    return lore;
  }
}

export const dataNormalizer = new DataNormalizer();
