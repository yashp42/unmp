import { BaseApiClient, ApiResponse } from '../api/baseApiClient.js';

export interface GeniusArtist {
  id: number;
  name: string;
  url: string;
  image_url?: string;
  header_image_url?: string;
}

export interface GeniusSongHit {
  id: number;
  title: string;
  title_with_featured: string;
  url: string;
  song_art_image_thumbnail_url?: string;
  song_art_image_url?: string;
  header_image_url?: string;
  primary_artist: GeniusArtist;
  release_date_for_display?: string;
}

export interface GeniusSearchResponse {
  hits: Array<{
    type: string;
    result: GeniusSongHit;
  }>;
}

export interface GeniusSongDetail {
  id: number;
  title: string;
  url: string;
  path: string;
  song_art_image_url?: string;
  description_annotation?: {
    annotations?: Array<{
      body?: {
        plain?: string;
      };
    }>;
  };
  album?: {
    id: number;
    name: string;
    url: string;
    cover_art_url?: string;
  };
  primary_artist: GeniusArtist;
  featured_artists?: GeniusArtist[];
}

export class GeniusService extends BaseApiClient {
  public readonly name = 'Genius';
  private accessToken: string;

  constructor() {
    // Genius rate limits gracefully with bearer authentication
    super('https://api.genius.com', 3);
    this.accessToken = process.env.GENIUS_ACCESS_TOKEN || '';
  }

  public isConfigured(): boolean {
    return Boolean(this.accessToken && this.accessToken.trim().length > 0);
  }

  /**
   * Search Genius for song, artist, or lyric references
   */
  public async searchSong(
    title: string,
    artistName?: string
  ): Promise<ApiResponse<GeniusSongHit | null>> {
    if (!this.isConfigured()) {
      return {
        success: false,
        data: null,
        statusCode: 401,
        error: 'GENIUS_ACCESS_TOKEN environment variable is missing or not configured',
        source: this.name,
      };
    }

    const query = artistName ? `${title} ${artistName}` : title;
    const response = await this.get<{ response?: GeniusSearchResponse }>('/search', { q: query }, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    if (!response.success || !response.data?.response?.hits) {
      return {
        ...response,
        data: null,
      };
    }

    const songHit = response.data.response.hits.find((h) => h.type === 'song')?.result || null;

    return {
      ...response,
      data: songHit,
    };
  }

  /**
   * Get detailed song metadata including album association and lore descriptions
   */
  public async getSongDetails(songId: number): Promise<ApiResponse<GeniusSongDetail | null>> {
    if (!this.isConfigured()) {
      return {
        success: false,
        data: null,
        statusCode: 401,
        error: 'GENIUS_ACCESS_TOKEN environment variable is missing or not configured',
        source: this.name,
      };
    }

    const response = await this.get<{ response?: { song?: GeniusSongDetail } }>(`/songs/${songId}`, { text_format: 'plain' }, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    if (!response.success || !response.data?.response?.song) {
      return {
        ...response,
        data: null,
      };
    }

    return {
      ...response,
      data: response.data.response.song,
    };
  }
}

export const geniusService = new GeniusService();
