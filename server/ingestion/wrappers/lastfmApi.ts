import { genericLimiter } from '../utils/rateLimiter.js';
import { withRetry } from '../utils/retry.js';

export interface LastFmArtistInfo {
  name: string;
  bio?: string;
  tags?: string[];
  image_url?: string;
}

export interface LastFmTrackInfo {
  title: string;
  artist: string;
  summary?: string;
  tags?: string[];
}

export class LastFmApiWrapper {
  private get apiKey(): string | undefined {
    return process.env.LASTFM_API_KEY;
  }

  public get isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  /**
   * Get artist info (bio, tags) from Last.fm
   */
  async getArtistInfo(artistName: string): Promise<LastFmArtistInfo | null> {
    if (!this.apiKey) return null;

    await genericLimiter.throttle();

    return withRetry(async () => {
      const url = `http://ws.audioscrobbler.com/2.0/?method=artist.getinfo&artist=${encodeURIComponent(artistName)}&api_key=${this.apiKey}&format=json`;
      const res = await fetch(url);
      if (!res.ok) return null;

      const data = await res.json();
      const artist = data.artist;
      if (!artist) return null;

      const bioText = artist.bio?.summary
        ? artist.bio.summary.replace(/<a href=".*?">Read more on Last.fm<\/a>/g, '').trim()
        : undefined;

      const tags = Array.isArray(artist.tags?.tag)
        ? artist.tags.tag.map((t: any) => t.name)
        : [];

      return {
        name: artist.name,
        bio: bioText,
        tags,
        image_url: artist.image?.find((i: any) => i.size === 'mega' || i.size === 'extralarge')?.['#text']
      };
    });
  }
}

export const lastfmApi = new LastFmApiWrapper();
