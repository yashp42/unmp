import { genericLimiter } from '../utils/rateLimiter.js';
import { withRetry } from '../utils/retry.js';

export interface GeniusHit {
  id: number;
  title: string;
  artist_names: string;
  song_art_image_url?: string;
  url?: string;
}

export class GeniusApiWrapper {
  private get accessToken(): string | undefined {
    return process.env.GENIUS_ACCESS_TOKEN;
  }

  public get isConfigured(): boolean {
    return Boolean(this.accessToken);
  }

  /**
   * Search Genius for a track and return song metadata
   */
  async searchTrack(title: string, artistName?: string): Promise<GeniusHit | null> {
    if (!this.accessToken) return null;

    await genericLimiter.throttle();

    return withRetry(async () => {
      const q = artistName ? `${title} ${artistName}` : title;
      const url = `https://api.genius.com/search?q=${encodeURIComponent(q)}`;

      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Accept': 'application/json'
        }
      });

      if (!res.ok) return null;

      const data = await res.json();
      const hits = data.response?.hits || [];
      if (hits.length === 0) return null;

      const topHit = hits[0].result;
      return {
        id: topHit.id,
        title: topHit.title,
        artist_names: topHit.primary_artist?.name || topHit.artist_names,
        song_art_image_url: topHit.song_art_image_url,
        url: topHit.url
      };
    });
  }
}

export const geniusApi = new GeniusApiWrapper();
