import { BaseApiClient, ApiResponse } from '../api/baseApiClient.js';

export interface MusicBrainzTag {
  count: number;
  name: string;
}

export interface MusicBrainzArtist {
  id: string;
  name: string;
  'sort-name'?: string;
  type?: string;
  country?: string;
  disambiguation?: string;
  'life-span'?: {
    begin?: string;
    end?: string;
    ended?: boolean;
  };
  tags?: MusicBrainzTag[];
  genres?: MusicBrainzTag[];
}

export interface MusicBrainzReleaseGroup {
  id: string;
  title: string;
  'primary-type'?: string;
  'secondary-types'?: string[];
  'first-release-date'?: string;
  'artist-credit'?: Array<{
    artist: {
      id: string;
      name: string;
      'sort-name'?: string;
    };
  }>;
}

export interface MusicBrainzRecording {
  id: string;
  title: string;
  length?: number; // duration in ms
  position?: number;
  'artist-credit'?: Array<{
    artist: {
      id: string;
      name: string;
    };
  }>;
}

export interface MusicBrainzReleaseGroupDetail extends MusicBrainzReleaseGroup {
  releases?: Array<{
    id: string;
    title: string;
    status?: string;
    media?: Array<{
      position: number;
      'format'?: string;
      'track-count': number;
      tracks?: Array<{
        id: string;
        position: number;
        number: string;
        title: string;
        length?: number;
      }>;
    }>;
  }>;
}

export class MusicBrainzService extends BaseApiClient {
  public readonly name = 'MusicBrainz';

  constructor() {
    // MusicBrainz rate limit: strictly 1 request per second as per API guidelines
    super('https://musicbrainz.org/ws/2', 1, {
      'User-Agent': 'UnmappedIngestionPipeline/1.0.0 ( contact@unmapped.app )',
      'Accept': 'application/json'
    });
  }

  public isConfigured(): boolean {
    return true; // MusicBrainz is a free open API requiring no API keys
  }

  /**
   * Search for an artist by name
   */
  public async searchArtist(artistName: string): Promise<ApiResponse<MusicBrainzArtist | null>> {
    const query = `artist:${encodeURIComponent(artistName)}`;
    const response = await this.get<{ artists: MusicBrainzArtist[] }>('/artist', {
      query,
      fmt: 'json',
      limit: 5
    });

    if (!response.success || !response.data) {
      return {
        ...response,
        data: null
      };
    }

    const artists = response.data.artists || [];
    const topArtist = artists[0] || null;

    return {
      ...response,
      data: topArtist
    };
  }

  /**
   * Get comprehensive artist details by MBID
   */
  public async getArtistDetails(artistMbid: string): Promise<ApiResponse<MusicBrainzArtist | null>> {
    return this.get<MusicBrainzArtist>(`/artist/${artistMbid}`, {
      inc: 'tags+genres+aliases',
      fmt: 'json'
    });
  }

  /**
   * Search for a Release Group (Album) by title and optional artist name
   */
  public async searchReleaseGroup(
    albumTitle: string,
    artistName?: string
  ): Promise<ApiResponse<MusicBrainzReleaseGroup | null>> {
    let query = `releasegroup:${encodeURIComponent(albumTitle)}`;
    if (artistName) {
      query += ` AND artist:${encodeURIComponent(artistName)}`;
    }

    const response = await this.get<{ 'release-groups': MusicBrainzReleaseGroup[] }>('/release-group', {
      query,
      fmt: 'json',
      limit: 5
    });

    if (!response.success || !response.data) {
      return {
        ...response,
        data: null
      };
    }

    const releaseGroups = response.data['release-groups'] || [];
    const topReleaseGroup = releaseGroups[0] || null;

    return {
      ...response,
      data: topReleaseGroup
    };
  }

  /**
   * Fetch detailed Release Group including releases and tracklists
   */
  public async getReleaseGroupDetails(releaseGroupMbid: string): Promise<ApiResponse<MusicBrainzReleaseGroupDetail | null>> {
    return this.get<MusicBrainzReleaseGroupDetail>(`/release-group/${releaseGroupMbid}`, {
      inc: 'releases+media+recordings+artist-credits',
      fmt: 'json'
    });
  }
}

export const musicBrainzService = new MusicBrainzService();
