import { itunesLimiter } from '../utils/rateLimiter.js';
import { withRetry } from '../utils/retry.js';

export interface ITunesArtist {
  artistId: number;
  artistName: string;
  primaryGenreName?: string;
  artistLinkUrl?: string;
}

export interface ITunesAlbum {
  collectionId: number;
  artistId: number;
  artistName: string;
  collectionName: string;
  artworkUrl100?: string;
  releaseDate?: string;
  primaryGenreName?: string;
  trackCount?: number;
}

export interface ITunesTrack {
  trackId: number;
  collectionId: number;
  artistId: number;
  artistName: string;
  collectionName: string;
  trackName: string;
  artworkUrl100?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
  trackNumber?: number;
}

export class ITunesApiWrapper {
  private baseUrl = 'https://itunes.apple.com';

  /**
   * Search iTunes store for artists, albums, or tracks
   */
  async search(query: string, entity: 'musicArtist' | 'album' | 'song' = 'album', limit: number = 10): Promise<any[]> {
    await itunesLimiter.throttle();

    return withRetry(async () => {
      const url = `${this.baseUrl}/search?term=${encodeURIComponent(query)}&entity=${entity}&limit=${limit}&media=music`;
      const res = await fetch(url, {
        headers: { 'Accept': 'application/json' }
      });

      if (!res.ok) {
        throw new Error(`iTunes API search failed with HTTP ${res.status}`);
      }

      const data = await res.json();
      return data.results || [];
    }, {
      maxAttempts: 3,
      initialDelayMs: 500
    });
  }

  /**
   * Lookup album tracks by iTunes collectionId
   */
  async getAlbumTracks(collectionId: number | string): Promise<{ album: ITunesAlbum | null; tracks: ITunesTrack[] }> {
    await itunesLimiter.throttle();

    return withRetry(async () => {
      const url = `${this.baseUrl}/lookup?id=${collectionId}&entity=song`;
      const res = await fetch(url, {
        headers: { 'Accept': 'application/json' }
      });

      if (!res.ok) {
        throw new Error(`iTunes API lookup failed with HTTP ${res.status}`);
      }

      const data = await res.json();
      const results = data.results || [];

      const album = results.find((r: any) => r.wrapperType === 'collection') as ITunesAlbum || null;
      const tracks = results.filter((r: any) => r.wrapperType === 'track') as ITunesTrack[];

      return { album, tracks };
    }, {
      maxAttempts: 3,
      initialDelayMs: 500
    });
  }

  /**
   * Upgrade 100x100 artwork URL to high-resolution 1000x1000 artwork
   */
  getHighResArtwork(url?: string): string | undefined {
    if (!url) return undefined;
    return url.replace('100x100bb', '1000x1000bb').replace('100x100', '1000x1000');
  }
}

export const itunesApi = new ITunesApiWrapper();
