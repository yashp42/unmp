import { BaseApiClient, ApiResponse } from '../api/baseApiClient.js';

export interface LastFmTag {
  name: string;
  url?: string;
}

export interface LastFmArtistBio {
  published?: string;
  summary?: string;
  content?: string;
}

export interface LastFmArtistInfo {
  name: string;
  mbid?: string;
  url?: string;
  stats?: {
    listeners?: string;
    playcount?: string;
  };
  similar?: {
    artist: Array<{ name: string; url?: string }>;
  };
  tags?: {
    tag: LastFmTag[];
  };
  bio?: LastFmArtistBio;
}

export interface LastFmTrackInfo {
  name: string;
  duration?: number;
  url?: string;
  '@attr'?: {
    rank?: number;
  };
}

export interface LastFmAlbumInfo {
  name: string;
  artist: string;
  mbid?: string;
  url?: string;
  listeners?: string;
  playcount?: string;
  tracks?: {
    track: LastFmTrackInfo[] | LastFmTrackInfo;
  };
  tags?: {
    tag: LastFmTag[];
  };
  wiki?: {
    published?: string;
    summary?: string;
    content?: string;
  };
}

export class LastFmService extends BaseApiClient {
  public readonly name = 'LastFm';
  private apiKey: string;

  constructor() {
    // Last.fm supports up to 5 requests per second safely
    super('https://ws.audioscrobbler.com/2.0/', 4);
    this.apiKey = process.env.LASTFM_API_KEY || '';
  }

  public isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  /**
   * Fetch rich metadata and tags for an artist from Last.fm
   */
  public async getArtistInfo(
    artistName: string,
    mbid?: string
  ): Promise<ApiResponse<LastFmArtistInfo | null>> {
    if (!this.isConfigured()) {
      return {
        success: false,
        data: null,
        statusCode: 401,
        error: 'LASTFM_API_KEY environment variable is missing or not configured',
        source: this.name
      };
    }

    const params: Record<string, string> = {
      method: 'artist.getinfo',
      api_key: this.apiKey,
      format: 'json',
      autocorrect: '1'
    };

    if (mbid) {
      params.mbid = mbid;
    } else {
      params.artist = artistName;
    }

    const response = await this.get<{ artist?: LastFmArtistInfo }>('', params);

    if (!response.success || !response.data || !response.data.artist) {
      return {
        ...response,
        data: null
      };
    }

    return {
      ...response,
      data: response.data.artist
    };
  }

  /**
   * Fetch rich metadata, tracklist, genre tags, and wiki summary for an album
   */
  public async getAlbumInfo(
    albumTitle: string,
    artistName: string,
    mbid?: string
  ): Promise<ApiResponse<LastFmAlbumInfo | null>> {
    if (!this.isConfigured()) {
      return {
        success: false,
        data: null,
        statusCode: 401,
        error: 'LASTFM_API_KEY environment variable is missing or not configured',
        source: this.name
      };
    }

    const params: Record<string, string> = {
      method: 'album.getinfo',
      api_key: this.apiKey,
      format: 'json',
      autocorrect: '1'
    };

    if (mbid) {
      params.mbid = mbid;
    } else {
      params.album = albumTitle;
      params.artist = artistName;
    }

    const response = await this.get<{ album?: LastFmAlbumInfo }>('', params);

    if (!response.success || !response.data || !response.data.album) {
      return {
        ...response,
        data: null
      };
    }

    return {
      ...response,
      data: response.data.album
    };
  }

  /**
   * Helper to extract clean array of genre/style strings from Last.fm tags response
   */
  public parseTags(tagsObj?: { tag: LastFmTag[] }): string[] {
    if (!tagsObj || !tagsObj.tag) return [];
    const tags = Array.isArray(tagsObj.tag) ? tagsObj.tag : [tagsObj.tag];
    return tags
      .map((t) => t.name ? t.name.toLowerCase().trim() : '')
      .filter((t) => t.length > 0 && !['seen live', 'albums i own', 'favorite'].includes(t));
  }
}

export const lastFmService = new LastFmService();
