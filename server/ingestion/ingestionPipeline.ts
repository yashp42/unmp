import { IngestionInput, IngestionResult, NormalizedArtist, NormalizedAlbum, NormalizedTrack } from './types.js';
import { parseInputQuery } from './utils/slugify.js';
import { itunesApi } from './wrappers/itunesApi.js';
import { spotifyApi } from './wrappers/spotifyApi.js';
import { musicbrainzApi } from './wrappers/musicbrainzApi.js';
import { lastfmApi } from './wrappers/lastfmApi.js';
import { geniusApi } from './wrappers/geniusApi.js';
import { DataTransformer, TransformInputData } from './transformer.js';
import { batchUploader } from './batchUploader.js';

export class MusicIngestionPipeline {
  /**
   * Main entry point to ingest music metadata into Firestore and server state
   */
  async run(input: IngestionInput): Promise<IngestionResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    const query = input.query.trim();
    const overwrite = input.overwrite ?? false;
    const limitTracks = input.limitTracks ?? 25;

    console.log(`[INGESTION PIPELINE] Starting ingestion for query: "${query}" (overwrite=${overwrite}, limitTracks=${limitTracks})`);

    let artistName = '';
    let albumTitle = '';
    let trackTitle = '';
    let resolvedType = input.type || 'search';

    const parsedQuery = parseInputQuery(query);

    // 1. Fetch metadata based on URL or text query
    const transformData: TransformInputData = {
      artistName: '',
      tracks: []
    };

    try {
      if (parsedQuery.isUrl && parsedQuery.platform === 'spotify' && spotifyApi.isConfigured && parsedQuery.id) {
        resolvedType = `spotify_${parsedQuery.type}`;
        if (parsedQuery.type === 'album') {
          const spotifyData = await spotifyApi.getAlbumWithTracks(parsedQuery.id);
          if (spotifyData) {
            transformData.albumTitle = spotifyData.album.name;
            transformData.artistName = spotifyData.album.artists?.[0]?.name || 'Unknown Artist';
            transformData.coverArtUrl = spotifyData.album.images?.[0]?.url;
            transformData.releaseDate = spotifyData.album.release_date;
            transformData.spotifyAlbumId = spotifyData.album.id;
            transformData.spotifyArtistId = spotifyData.album.artists?.[0]?.id;
            transformData.tracks = (spotifyData.tracks || []).slice(0, limitTracks).map((t, idx) => ({
              title: t.name,
              durationSeconds: Math.round(t.duration_ms / 1000),
              spotifyId: t.id,
              trackNumber: t.track_number || idx + 1
            }));
          }
        } else if (parsedQuery.type === 'artist') {
          const artist = await spotifyApi.getArtist(parsedQuery.id);
          if (artist) {
            transformData.artistName = artist.name;
            transformData.genres = artist.genres;
            transformData.artistImage = artist.images?.[0]?.url;
            transformData.spotifyArtistId = artist.id;
          }
        }
      }

      // If iTunes fallback or direct text query search needed
      if (!transformData.artistName) {
        resolvedType = 'itunes_search';
        const searchResults = await itunesApi.search(parsedQuery.query, 'album', 5);

        if (searchResults && searchResults.length > 0) {
          const topAlbum = searchResults[0];
          transformData.artistName = topAlbum.artistName;
          transformData.albumTitle = topAlbum.collectionName;
          transformData.coverArtUrl = itunesApi.getHighResArtwork(topAlbum.artworkUrl100);
          transformData.releaseDate = topAlbum.releaseDate ? topAlbum.releaseDate.split('T')[0] : undefined;
          transformData.genres = topAlbum.primaryGenreName ? [topAlbum.primaryGenreName] : [];

          // Fetch tracks for top album
          const albumTracksRes = await itunesApi.getAlbumTracks(topAlbum.collectionId);
          if (albumTracksRes.tracks && albumTracksRes.tracks.length > 0) {
            transformData.tracks = albumTracksRes.tracks.slice(0, limitTracks).map((t) => ({
              title: t.trackName,
              durationSeconds: t.trackTimeMillis ? Math.round(t.trackTimeMillis / 1000) : 210,
              trackNumber: t.trackNumber,
              coverArtUrl: itunesApi.getHighResArtwork(t.artworkUrl100)
            }));
          }
        } else {
          // Direct fallback to artist query
          artistName = parsedQuery.query;
          transformData.artistName = artistName;
          transformData.albumTitle = `${artistName} Essentials`;
          transformData.tracks = [
            { title: `${artistName} Main Theme`, durationSeconds: 220, trackNumber: 1 }
          ];
        }
      }

      // 2. Fetch supplemental metadata from MusicBrainz (for IDs and genres)
      try {
        const mbArtist = await musicbrainzApi.searchArtist(transformData.artistName);
        if (mbArtist) {
          transformData.musicBrainzArtistId = mbArtist.id;
          if (mbArtist.tags && mbArtist.tags.length > 0) {
            const mbGenres = mbArtist.tags.map((t) => t.name);
            transformData.genres = Array.from(new Set([...(transformData.genres || []), ...mbGenres]));
          }
        }

        if (transformData.albumTitle) {
          const mbAlbum = await musicbrainzApi.searchReleaseGroup(transformData.albumTitle, transformData.artistName);
          if (mbAlbum) {
            transformData.musicBrainzAlbumId = mbAlbum.id;
          }
        }
      } catch (err: any) {
        errors.push(`MusicBrainz lookup warning: ${err.message}`);
      }

      // 3. Fetch supplemental metadata from Last.fm (for bio)
      try {
        if (lastfmApi.isConfigured) {
          const lastfmArtist = await lastfmApi.getArtistInfo(transformData.artistName);
          if (lastfmArtist) {
            transformData.artistBio = lastfmArtist.bio;
            if (lastfmArtist.image_url && !transformData.artistImage) {
              transformData.artistImage = lastfmArtist.image_url;
            }
            if (lastfmArtist.tags) {
              transformData.genres = Array.from(new Set([...(transformData.genres || []), ...lastfmArtist.tags]));
            }
          }
        }
      } catch (err: any) {
        errors.push(`Last.fm lookup warning: ${err.message}`);
      }

      // 4. Fetch Genius key lines for top tracks
      try {
        if (geniusApi.isConfigured && transformData.tracks && transformData.tracks.length > 0) {
          for (const track of transformData.tracks.slice(0, 3)) {
            const geniusHit = await geniusApi.searchTrack(track.title, transformData.artistName);
            if (geniusHit) {
              track.keyLine = `Key feature on Genius: "${geniusHit.title}" by ${geniusHit.artist_names}`;
            }
          }
        }
      } catch (err: any) {
        errors.push(`Genius lookup warning: ${err.message}`);
      }

      // 5. Transform entities
      const artistEntity: NormalizedArtist = DataTransformer.transformArtist(transformData);
      const albumEntity: NormalizedAlbum = DataTransformer.transformAlbum(transformData, artistEntity);
      const trackEntities: NormalizedTrack[] = DataTransformer.transformTracks(transformData, artistEntity, albumEntity);

      // Link tracks inside album entity
      albumEntity.tracks = trackEntities.map((t) => t.id);

      // 6. Upload/Sync to Firestore & Memory Database
      const uploadSummary = await batchUploader.uploadEntities(
        [artistEntity],
        [albumEntity],
        trackEntities,
        { overwrite }
      );

      const endTime = Date.now();

      return {
        success: true,
        input: query,
        resolved_type: resolvedType,
        summary: uploadSummary,
        details: {
          artists: [artistEntity],
          albums: [albumEntity],
          tracks: trackEntities
        },
        errors,
        duration_ms: endTime - startTime
      };

    } catch (err: any) {
      const endTime = Date.now();
      console.error('[INGESTION PIPELINE ERROR]', err);
      return {
        success: false,
        input: query,
        resolved_type: resolvedType,
        summary: {
          artists_created: 0,
          artists_updated: 0,
          artists_skipped: 0,
          albums_created: 0,
          albums_updated: 0,
          albums_skipped: 0,
          tracks_created: 0,
          tracks_updated: 0,
          tracks_skipped: 0,
        },
        details: {
          artists: [],
          albums: [],
          tracks: []
        },
        errors: [...errors, err.message || String(err)],
        duration_ms: endTime - startTime
      };
    }
  }
}

export const musicIngestionPipeline = new MusicIngestionPipeline();
