import { generateSlug, formatDuration } from './utils/slugify.js';
import { NormalizedArtist, NormalizedAlbum, NormalizedTrack } from './types.js';

export interface TransformInputData {
  artistName: string;
  albumTitle?: string;
  trackTitle?: string;
  coverArtUrl?: string;
  releaseDate?: string;
  genres?: string[];
  artistBio?: string;
  artistImage?: string;
  spotifyArtistId?: string;
  spotifyAlbumId?: string;
  spotifyTrackId?: string;
  musicBrainzArtistId?: string;
  musicBrainzAlbumId?: string;
  musicBrainzTrackId?: string;
  durationSeconds?: number;
  tracks?: Array<{
    title: string;
    durationSeconds?: number;
    spotifyId?: string;
    musicBrainzId?: string;
    trackNumber?: number;
    coverArtUrl?: string;
    keyLine?: string;
  }>;
}

export class DataTransformer {
  /**
   * Transforms input metadata into normalized Artist entity
   */
  static transformArtist(data: TransformInputData): NormalizedArtist {
    const name = data.artistName.trim();
    const artistSlug = generateSlug(name);
    const now = new Date().toISOString();

    const genres = Array.from(new Set(
      (data.genres || []).map((g) => g.toLowerCase().trim()).filter(Boolean)
    ));

    const releaseYear = data.releaseDate ? new Date(data.releaseDate).getFullYear() : null;
    const eraStr = releaseYear ? `${Math.floor(releaseYear / 10) * 10}s–Present` : 'Modern Era';

    return {
      id: artistSlug,
      name,
      image: data.artistImage || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80',
      genres,
      bio: data.artistBio || `${name} is an influential recording artist in modern musical culture.`,
      spotify_id: data.spotifyArtistId,
      musicbrainz_id: data.musicBrainzArtistId,
      scene: genres.length > 0 ? `${genres[0].toUpperCase()} / Independent` : 'Alternative',
      era: eraStr,
      tagline: `Essential work across ${genres.slice(0, 2).join(' and ') || 'soundscapes'}.`,
      created_at: now,
      updated_at: now
    };
  }

  /**
   * Transforms input metadata into normalized Album entity
   */
  static transformAlbum(data: TransformInputData, artist: NormalizedArtist): NormalizedAlbum {
    const title = (data.albumTitle || 'Untitled Album').trim();
    const albumSlug = generateSlug(title);
    const now = new Date().toISOString();

    const year = data.releaseDate ? new Date(data.releaseDate).getFullYear() : new Date().getFullYear();

    const genres = Array.from(new Set(
      (data.genres || artist.genres || []).map((g) => g.toLowerCase().trim()).filter(Boolean)
    ));

    return {
      id: albumSlug,
      title,
      artist_id: artist.id,
      artist_name: artist.name,
      cover_art_url: data.coverArtUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80',
      release_date: data.releaseDate || `${year}-01-01`,
      year,
      genres,
      spotify_id: data.spotifyAlbumId,
      musicbrainz_id: data.musicBrainzAlbumId,
      universe_tagline: `a milestone release defining the universe of ${artist.name}`,
      color: '#1a1d20',
      tracks: [],
      created_at: now,
      updated_at: now
    };
  }

  /**
   * Transforms track data into normalized Track entities
   */
  static transformTracks(
    data: TransformInputData,
    artist: NormalizedArtist,
    album: NormalizedAlbum
  ): NormalizedTrack[] {
    const now = new Date().toISOString();
    const rawTracks = data.tracks && data.tracks.length > 0
      ? data.tracks
      : [{
          title: data.trackTitle || album.title,
          durationSeconds: data.durationSeconds || 210,
          spotifyId: data.spotifyTrackId,
          musicBrainzId: data.musicBrainzTrackId,
          coverArtUrl: data.coverArtUrl
        }];

    return rawTracks.map((t, idx) => {
      const trackTitle = t.title.trim();
      const trackSlug = generateSlug(trackTitle);
      const seconds = t.durationSeconds && t.durationSeconds > 0 ? Math.round(t.durationSeconds) : 210;

      return {
        id: trackSlug,
        title: trackTitle,
        artist_id: artist.id,
        artist_name: artist.name,
        album_id: album.id,
        duration: formatDuration(seconds),
        duration_seconds: seconds,
        cover_art_url: t.coverArtUrl || album.cover_art_url,
        release_date: album.release_date,
        spotify_id: t.spotifyId || data.spotifyTrackId,
        musicbrainz_id: t.musicBrainzId || data.musicBrainzTrackId,
        key_line: t.keyLine || `Key highlight from track #${t.trackNumber || idx + 1} on ${album.title}.`,
        lore_count: Math.floor(Math.random() * 5) + 1,
        created_at: now,
        updated_at: now
      };
    });
  }
}
