import { musicBrainzLimiter } from '../utils/rateLimiter.js';
import { withRetry } from '../utils/retry.js';

export interface MusicBrainzArtist {
  id: string;
  name: string;
  'sort-name'?: string;
  type?: string;
  country?: string;
  disambiguation?: string;
  genres?: Array<{ name: string }>;
  tags?: Array<{ name: string }>;
}

export interface MusicBrainzReleaseGroup {
  id: string;
  title: string;
  'first-release-date'?: string;
  'primary-type'?: string;
  'artist-credit'?: Array<{ artist: { id: string; name: string } }>;
}

export interface MusicBrainzRecording {
  id: string;
  title: string;
  length?: number; // ms
  'artist-credit'?: Array<{ artist: { id: string; name: string } }>;
}

export class MusicBrainzApiWrapper {
  private baseUrl = 'https://musicbrainz.org/ws/2';
  private userAgent = 'UnmappedIngestionPipeline/1.0.0 ( contact@unmapped.app )';

  /**
   * Search MusicBrainz for Artist by query name
   */
  async searchArtist(artistName: string): Promise<MusicBrainzArtist | null> {
    await musicBrainzLimiter.throttle();

    return withRetry(async () => {
      const url = `${this.baseUrl}/artist/?query=artist:${encodeURIComponent(artistName)}&fmt=json&limit=3`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'application/json'
        }
      });

      if (!res.ok) {
        if (res.status === 503 || res.status === 429) {
          throw new Error(`MusicBrainz rate limited: ${res.status}`);
        }
        return null;
      }

      const data = await res.json();
      const artists: MusicBrainzArtist[] = data.artists || [];
      return artists[0] || null;
    }, {
      maxAttempts: 3,
      initialDelayMs: 1100
    });
  }

  /**
   * Search MusicBrainz for Release Group (Album)
   */
  async searchReleaseGroup(albumTitle: string, artistName?: string): Promise<MusicBrainzReleaseGroup | null> {
    await musicBrainzLimiter.throttle();

    return withRetry(async () => {
      let query = `releasegroup:${encodeURIComponent(albumTitle)}`;
      if (artistName) {
        query += ` AND artist:${encodeURIComponent(artistName)}`;
      }

      const url = `${this.baseUrl}/release-group/?query=${query}&fmt=json&limit=3`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'application/json'
        }
      });

      if (!res.ok) return null;

      const data = await res.json();
      const releaseGroups = data['release-groups'] || [];
      return releaseGroups[0] || null;
    });
  }
}

export const musicbrainzApi = new MusicBrainzApiWrapper();
