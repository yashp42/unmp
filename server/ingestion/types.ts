export type InputType =
  | 'artist'
  | 'album'
  | 'track'
  | 'spotify_url'
  | 'apple_music_url'
  | 'search'
  | 'spotify_artist'
  | 'spotify_album'
  | 'spotify_track'
  | 'itunes_search'
  | (string & {});

export interface IngestionInput {
  query: string;
  type?: InputType;
  limitTracks?: number; // Maximum tracks per album/artist to ingest (default: 20)
  overwrite?: boolean;   // Whether to overwrite existing Firestore documents
}

export interface RawMetadata {
  source: 'spotify' | 'itunes' | 'musicbrainz' | 'lastfm' | 'genius';
  artist?: {
    name: string;
    spotify_id?: string;
    musicbrainz_id?: string;
    genres?: string[];
    image?: string;
    bio?: string;
  };
  album?: {
    title: string;
    spotify_id?: string;
    musicbrainz_id?: string;
    cover_art_url?: string;
    release_date?: string;
    genres?: string[];
  };
  tracks?: Array<{
    title: string;
    spotify_id?: string;
    musicbrainz_id?: string;
    duration_seconds?: number;
    cover_art_url?: string;
    release_date?: string;
    key_line?: string;
    track_number?: number;
  }>;
}

export interface NormalizedArtist {
  id: string; // Slug ID (e.g. 'radiohead', 'mf-doom')
  name: string;
  image?: string;
  genres: string[];
  bio?: string;
  spotify_id?: string;
  musicbrainz_id?: string;
  scene?: string;
  era?: string;
  tagline?: string;
  created_at: string;
  updated_at: string;
}

export interface NormalizedAlbum {
  id: string; // Slug ID (e.g. 'madvillainy', 'in-rainbows')
  title: string;
  artist_id: string;
  artist_name?: string;
  cover_art_url?: string;
  release_date?: string;
  year?: number;
  genres: string[];
  spotify_id?: string;
  musicbrainz_id?: string;
  universe_tagline?: string;
  color?: string;
  tracks?: string[]; // Array of track IDs
  created_at: string;
  updated_at: string;
}

export interface NormalizedTrack {
  id: string; // Slug ID (e.g. 'accordion', 'weird-fishes')
  title: string;
  artist_id: string;
  artist_name?: string;
  album_id: string;
  duration?: string; // Formatted mm:ss
  duration_seconds: number;
  cover_art_url?: string;
  release_date?: string;
  spotify_id?: string;
  musicbrainz_id?: string;
  key_line?: string;
  lore_count?: number;
  created_at: string;
  updated_at: string;
}

export interface IngestionResult {
  success: boolean;
  input: string;
  resolved_type: string;
  summary: {
    artists_created: number;
    artists_updated: number;
    artists_skipped: number;
    albums_created: number;
    albums_updated: number;
    albums_skipped: number;
    tracks_created: number;
    tracks_updated: number;
    tracks_skipped: number;
  };
  details: {
    artists: NormalizedArtist[];
    albums: NormalizedAlbum[];
    tracks: NormalizedTrack[];
  };
  errors: string[];
  duration_ms: number;
}
