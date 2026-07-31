import { BaseApiClient, ApiResponse } from '../api/baseApiClient.js';

export interface CoverArtImage {
  id: string;
  image: string;
  front: boolean;
  back: boolean;
  types: string[];
  approved: boolean;
  edit: number;
  comment: string;
  thumbnails: {
    '250'?: string;
    '500'?: string;
    '1200'?: string;
    large?: string;
    small?: string;
  };
}

export interface CoverArtArchiveResponse {
  images: CoverArtImage[];
  release: string;
}

export interface CoverArtResult {
  frontUrl: string | null;
  thumbnail500Url: string | null;
  thumbnail250Url: string | null;
  allImages: string[];
}

export class CoverArtArchiveService extends BaseApiClient {
  public readonly name = 'CoverArtArchive';

  constructor() {
    // Gentle rate limit for archive.org/coverartarchive
    super('https://coverartarchive.org', 3, {
      'Accept': 'application/json',
      'User-Agent': 'UnmappedIngestionPipeline/1.0.0 ( contact@unmapped.app )'
    });
  }

  public isConfigured(): boolean {
    return true; // Cover Art Archive is a free public API
  }

  /**
   * Retrieves high-resolution cover artwork for a MusicBrainz Release Group
   */
  public async getReleaseGroupCoverArt(releaseGroupMbid: string): Promise<ApiResponse<CoverArtResult | null>> {
    const response = await this.get<CoverArtArchiveResponse>(`/release-group/${releaseGroupMbid}`);

    if (!response.success || !response.data || !response.data.images) {
      return {
        ...response,
        data: null
      };
    }

    const images = response.data.images || [];
    const frontImage = images.find((img) => img.front) || images[0];

    if (!frontImage) {
      return {
        ...response,
        data: null
      };
    }

    const frontUrl = frontImage.image || null;
    const thumbnail500Url = frontImage.thumbnails?.['500'] || frontImage.thumbnails?.large || frontUrl;
    const thumbnail250Url = frontImage.thumbnails?.['250'] || frontImage.thumbnails?.small || thumbnail500Url;
    const allImages = images.map((img) => img.image).filter(Boolean);

    return {
      ...response,
      data: {
        frontUrl,
        thumbnail500Url,
        thumbnail250Url,
        allImages
      }
    };
  }

  /**
   * Retrieves artwork directly for a specific Release MBID if Release Group has no cover art
   */
  public async getReleaseCoverArt(releaseMbid: string): Promise<ApiResponse<CoverArtResult | null>> {
    const response = await this.get<CoverArtArchiveResponse>(`/release/${releaseMbid}`);

    if (!response.success || !response.data || !response.data.images) {
      return {
        ...response,
        data: null
      };
    }

    const images = response.data.images || [];
    const frontImage = images.find((img) => img.front) || images[0];

    if (!frontImage) {
      return {
        ...response,
        data: null
      };
    }

    const frontUrl = frontImage.image || null;
    const thumbnail500Url = frontImage.thumbnails?.['500'] || frontImage.thumbnails?.large || frontUrl;
    const thumbnail250Url = frontImage.thumbnails?.['250'] || frontImage.thumbnails?.small || thumbnail500Url;
    const allImages = images.map((img) => img.image).filter(Boolean);

    return {
      ...response,
      data: {
        frontUrl,
        thumbnail500Url,
        thumbnail250Url,
        allImages
      }
    };
  }
}

export const coverArtArchiveService = new CoverArtArchiveService();
