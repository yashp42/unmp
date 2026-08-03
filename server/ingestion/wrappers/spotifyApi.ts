import { spotifyLimiter } from '../utils/rateLimiter.js';
import { withRetry } from '../utils/retry.js';

export interface SpotifyArtist {
  id: string;
  name: string;
  genres?: string[];
  images?: Array<{ url: string; height: number; width: number }>;
}

export interface SpotifyAlbum {
  id: string;
  name: string;
  release_date?: string;
  images?: Array<{ url: string; height: number; width: number }>;
  artists?: Array<{ id: string; name: string }>;
  genres?: string[];
  total_tracks?: number;
}

export interface SpotifyTrack {
  id: string;
  name: string;
  duration_ms: number;
  track_number?: number;
  album?: SpotifyAlbum;
  artists?: Array<{ id: string; name: string }>;
}

export class SpotifyApiWrapper {
  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;

  private get clientId(): string | undefined {
    return process.env.SPOTIFY_CLIENT_ID;
  }

  private get clientSecret(): string | undefined {
    return process.env.SPOTIFY_CLIENT_SECRET;
  }

  public get isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }

  /**
   * Fetches Client Credentials access token from Spotify OAuth endpoint
   */
  async authenticate(): Promise<string | null> {
    if (!this.isConfigured) return null;

    if (this.accessToken && Date.now() < this.tokenExpiresAt - 60000) {
      return this.accessToken;
    }

    try {
      const credentials = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
      const res = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'grant_type=client_credentials'
      });

      if (!res.ok) {
        console.warn(`[SPOTIFY API] OAuth token fetch failed: ${res.status}`);
        return null;
      }

      const data = await res.json();
      this.accessToken = data.access_token;
      this.tokenExpiresAt = Date.now() + (data.expires_in * 1000);
      return this.accessToken;
    } catch (err) {
      console.warn('[SPOTIFY API] Authentication error:', err);
      return null;
    }
  }

  /**
   * Search Spotify API
   */
  async search(query: string, type: 'artist' | 'album' | 'track' = 'album', limit: number = 5): Promise<any> {
    const token = await this.authenticate();
    if (!token) return null;

    await spotifyLimiter.throttle();

    return withRetry(async () => {
      const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=${type}&limit=${limit}`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) {
        throw new Error(`Spotify API error ${res.status}`);
      }

      return await res.json();
    }, { maxAttempts: 2, initialDelayMs: 400 });
  }

  /**
   * Get Spotify Artist details by ID
   */
  async getArtist(artistId: string): Promise<SpotifyArtist | null> {
    const token = await this.authenticate();
    if (!token) return null;

    await spotifyLimiter.throttle();

    return withRetry(async () => {
      const res = await fetch(`https://api.spotify.com/v1/artists/${artistId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return null;
      return await res.json();
    });
  }

  /**
   * Get Spotify Album & Tracks by ID
   */
  async getAlbumWithTracks(albumId: string): Promise<{ album: SpotifyAlbum; tracks: SpotifyTrack[] } | null> {
    const token = await this.authenticate();
    if (!token) return null;

    await spotifyLimiter.throttle();

    return withRetry(async () => {
      const albumRes = await fetch(`https://api.spotify.com/v1/albums/${albumId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!albumRes.ok) return null;
      const album: SpotifyAlbum = await albumRes.json();

      const tracksRes = await fetch(`https://api.spotify.com/v1/albums/${albumId}/tracks?limit=50`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const tracksData = tracksRes.ok ? await tracksRes.json() : { items: [] };

      return {
        album,
        tracks: tracksData.items || []
      };
    });
  }
}

export const spotifyApi = new SpotifyApiWrapper();
