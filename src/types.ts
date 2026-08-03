export interface Artist {
  id: string;
  name: string;
  scene: string;
  era: string;
  tagline: string;
  bio: string;
  image_url?: string;
  aliases?: string[];
}

export interface Album {
  id: string;
  title: string;
  artist_id: string;
  artist_name: string;
  year: number;
  universe_tagline: string;
  color: string;
  motifs: string[];
  tracks: string[]; // Track IDs
  cover_art_url?: string;
  genre?: string;
  style?: string;
}

export interface TimestampAnnotation {
  id: string;
  track_id: string;
  timestamp: string; // e.g. "1:45"
  time_seconds: number;
  title: string;
  annotation: string;
  author_handle?: string;
  category?: 'beat-switch' | 'sample-entry' | 'lyric-pivot' | 'vocal-pitch' | 'production-detail';
}

export interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  category: 'lore' | 'sample' | 'theory' | 'patron' | 'curator';
  unlocked_at?: string;
}

export interface Track {
  id: string;
  title: string;
  album_id: string;
  album_title?: string;
  artist_id: string;
  artist_name: string;
  duration: string;
  duration_seconds: number;
  key_line?: string;
  lore_count: number;
  bpm?: number;
  key_signature?: string;
  stems_summary?: string;
  lyrics?: string[];
  timestamps?: TimestampAnnotation[];
  audio_url?: string;
  preview_url?: string;
  cover_art_url?: string;
  release_year?: number;
  release_date?: string; // ISO 8601 date YYYY-MM-DD
  genre?: string;
  secondary_genre?: string;
  genre_tags?: string[];
  popularity?: number; // Score 0-100 for high-performance discovery ranking
  in_archive?: boolean;
}

export interface Sample {
  id: string;
  track_id: string;
  source_artist: string;
  source_track: string;
  year: number;
  notes: string;
}

export interface LoreEntry {
  id: string;
  title: string;
  author: string;
  author_handle: string;
  author_id?: string;
  creatorId?: string;
  author_role?: string;
  depth: 'casual' | 'community' | 'deep';
  excerpt: string;
  body: string;
  album_id?: string;
  track_id?: string;
  votes: number;
  comments: number;
  created_at: string;
  is_cosigned?: boolean;
  verification_status?: 'canon_verified' | 'community_notes' | 'fan_speculation' | 'under_review';
  consensus_stats?: { mind_blown: number; verified: number; disputed: number };
  user_consensus?: 'mind_blown' | 'verified' | 'disputed' | null;
  citations?: string[];
}

export interface Theory {
  id: string;
  title: string;
  author: string;
  author_handle: string;
  author_id?: string;
  creatorId?: string;
  stance: string; // e.g. 'close reading', 'deep read', 'perspective'
  abstract: string;
  summary?: string;
  evidence?: string;
  status?: string;
  citations: string[];
  supporters: number;
  challengers: number;
  replies: number;
  album_id?: string;
  track_id?: string;
  created_at: string;
  user_vote?: 'support' | 'challenge' | null;
  verification_status?: 'canon_verified' | 'community_notes' | 'fan_speculation' | 'under_review';
  consensus_stats?: { mind_blown: number; verified: number; disputed: number };
  user_consensus?: 'mind_blown' | 'verified' | 'disputed' | null;
}

export interface ContributionDraft {
  type: 'lore' | 'theory';
  title: string;
  excerpt: string;
  body: string;
  depth: 'casual' | 'community' | 'deep';
  stance: string;
  albumId?: string;
  trackId?: string;
  citations: string[];
  savedAt: string;
}


export interface Curator {
  id: string;
  name: string;
  handle: string;
  bio: string;
  role?: UserRole | string;
  depth_score: number;
  scenes: string[];
  lore_count: number;
  theory_count: number;
  total_contributions?: number;
  comments_received?: number;
  joined?: string;
  patron_album_id?: string;
  avatar_url?: string;
  badges?: Badge[];
  cosigns_count?: number;
  followers_count?: number;
  following_count?: number;
  is_cosigned?: boolean;
  level?: number;
}

export interface FeltState {
  id: string;
  name: string;
  felt_state: string;
  description: string;
  color: string;
  associated_track_ids: string[];
  associated_album_ids: string[];
  key_lyrics?: string[];
  is_ai_generated?: boolean;
}

export interface ConnectionNode {
  id: string;
  label: string;
  album_id?: string;
  artist_id?: string;
  type?: 'track' | 'album' | 'artist' | 'vibe' | 'producer' | 'sample' | 'mentor' | 'cowriter' | 'studio' | 'label' | 'scene' | 'engineer' | 'movement' | string;
  cover_art_url?: string;
  community_cluster?: string;
  centrality_score?: number;
  metadata?: Record<string, any>;
}


export interface ConnectionEdge {
  id: string;
  source: string;
  target: string;
  type: 'album-sibling' | 'mood-cousin' | 'lyrical-twin' | 'production-lineage' | 'scene-overlap' | 'sample_interpolation' | 'vibe_cousin' | 'produced_by' | 'sampled' | 'interpolation' | 'feature' | 'remix' | 'session_musician' | 'mixing_engineer' | 'mastering_engineer' | 'studio_space' | 'label_lineage' | 'synth_patch_lineage' | 'hardware_workstation' | 'record_label' | 'distributor' | 'historical_movement' | 'live_performance' | 'cover_version' | 'homage' | 'soundtrack' | string;
  label: string;
  description: string;
  weight: number;
  confidence_score?: number;
  verification_status?: 'canon_verified' | 'community_verified' | 'editorial_review';
  provenance?: string;
}

export interface Transition {
  id: string;
  album_id: string;
  from_track?: string;
  to_track?: string;
  from_track_id?: string;
  to_track_id?: string;
  from_track_title?: string;
  to_track_title?: string;
  type: string;
  notes?: string;
  description?: string;
  timestamp?: string;
  vibe?: string;
}

export interface Comment {
  id: string;
  target_type: 'lore' | 'theory' | 'track' | 'album';
  target_id: string;
  author_handle: string;
  author_display_name?: string;
  author_avatar_url?: string;
  body: string;
  created_at: string;
}

export interface PersonalAccessToken {
  id: string;
  label?: string;
  name?: string;
  token: string;
  created_at: string;
  last_used_at?: string;
}

export type UserRole = 'guest' | 'listener' | 'member' | 'curator' | 'moderator' | 'editor' | 'admin' | 'super_admin';

export interface DeviceSession {
  id: string;
  user_id: string;
  device_name: string;
  browser: string;
  os: string;
  ip_address: string;
  created_at: string;
  last_active_at: string;
  is_current?: boolean;
}

export interface TasteGraph {
  genre_affinities: Record<string, number>; // e.g. { 'alt-r&b': 0.85, 'hip-hop': 0.70 }
  artist_affinities: Record<string, number>;
  universe_affinities: Record<string, number>;
  felt_state_affinities: Record<string, number>;
  exploration_score: number; // 0-100
  curiosity_score: number;   // 0-100
  diversity_score: number;   // 0-100
  loyalty_score: number;     // 0-100
  trend_adoption_score: number; // 0-100
  last_updated: string;
}

export interface UserBehaviorEvent {
  id: string;
  user_id: string;
  event_type: 'page_view' | 'search' | 'track_play' | 'lore_read' | 'theory_vote' | 'collection_create' | 'felt_state_click' | 'share' | 'news_read';
  entity_type?: 'album' | 'track' | 'lore' | 'theory' | 'artist' | 'news' | 'felt_state';
  entity_id?: string;
  metadata?: Record<string, any>;
  created_at: string;
}

export type VerificationLevel = 'verified_canon' | 'community_draft' | 'disputed_theory';
export type ContentLifecycleStage = 'draft' | 'promoted' | 'evergreen' | 'decaying' | 'archived' | 'resurfaced';
export type ExperimentVariant = 'control' | 'variant_a_high_serendipity' | 'variant_b_deep_lore';

export interface ExploreMemoryItem {
  entity_id: string;
  entity_type: string;
  surfaced_at: string;
  impressions: number;
  last_interaction?: 'view' | 'dwell' | 'save' | 'skip' | 'not_interested';
  suppressed: boolean;
}

export interface ExploreFeedbackEvent {
  user_id: string;
  entity_id: string;
  entity_type: string;
  feedback_type: 'view' | 'dwell_30s' | 'save' | 'follow' | 'share' | 'skip' | 'not_interested';
  timestamp: string;
}

export interface ExploreSearchFilters {
  query?: string;
  era?: string;
  genre?: string;
  felt_state?: string;
  verification_level?: VerificationLevel;
  min_confidence?: number;
  sort_by?: 'relevance' | 'score' | 'freshness' | 'confidence';
}

export interface ExploreHealthReport {
  search_quality_score: number;
  latency_p95_ms: number;
  broken_artwork_count: number;
  stale_metadata_count: number;
  freshness_sla_met: boolean;
  last_ingest_timestamp: string;
  active_experiments_count: number;
}

export interface RecommendationCandidate {
  id: string;
  type: 'album' | 'track' | 'lore' | 'theory' | 'news' | 'felt_state' | 'curator';
  title: string;
  subtitle?: string;
  image_url?: string;
  match_score: number; // 0 - 100%
  match_reason: string;
  confidence_score?: number; // 0 - 100%
  verification_level?: VerificationLevel;
  explainability_text?: string;
  lifecycle_stage?: ContentLifecycleStage;
  is_resurfaced?: boolean;
  resurface_reason?: string;
  item: any;
}

export interface PersonalizedFeedResponse {
  is_new_user: boolean;
  taste_graph: TasteGraph;
  recommendations: RecommendationCandidate[];
  universe_of_the_week: Album;
  featured_album?: Album;
  trending_lore: LoreEntry[];
  rabbit_holes?: LoreEntry[];
  theories?: Theory[];
  active_theories?: Theory[];
  contributors?: Curator[];
  suggested_news: MusicNews[];
  curated_spotlights: Array<{ title: string; tagline: string; album_id: string; color: string }>;
  experiment_variant?: ExperimentVariant;
  allocation_mix?: { editorial_ratio: number; personalized_ratio: number; serendipity_ratio: number };
  memory_suppressed_count?: number;
}

export interface User {
  id: string;
  email: string;
  username?: string;
  handle: string;
  password?: string;
  role: UserRole;
  display_name?: string;
  bio?: string;
  avatar_url?: string;
  is_verified?: boolean;
  verified_at?: string;
  timezone?: string;
  locale?: string;
  two_factor_enabled?: boolean;
  favorite_genres?: string[];
  favorite_artist_ids?: string[];
  saved_album_ids?: string[];
  saved_track_ids?: string[];
  saved_lore_ids?: string[];
  saved_theory_ids?: string[];
  patron_album_id?: string;
  badges?: Badge[];
  cosigns_count?: number;
  cosigned_user_ids?: string[];
  cosigned_by_ids?: string[];
  followers_count?: number;
  following_count?: number;
  collections?: Collection[];
  created_at: string;
  last_login_at?: string;
  spotify_connected?: boolean;
  spotify_username?: string;
  spotify_access_token?: string;
  spotify_avatar_url?: string;
  personal_access_tokens?: PersonalAccessToken[];
  device_sessions?: DeviceSession[];
  taste_graph?: TasteGraph;
}

export interface Collection {
  id: string;
  user_id: string;
  title: string;
  note: string;
  item_ids: string[];
  created_at: string;
  spotify_playlist_url?: string;
  spotify_playlist_id?: string;
  synced_to_spotify_at?: string;
}

export interface MusicNews {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: 'Album Drop' | 'Interview' | 'Tour & Live' | 'Chart & Culture' | 'Industry';
  artist_name?: string;
  source: string;
  source_url?: string;
  image_url?: string;
  published_at: string;
  likes: number;
  comments_count: number;
  engagement_score: number;
  related_album_id?: string;
  related_track_id?: string;
  is_grounded?: boolean;
  grounding_sources?: Array<{ title?: string; uri?: string }>;
}

// Content Intelligence Platform (CIP) Types
export type CIPProviderSource = 'musicbrainz' | 'itunes' | 'discogs' | 'lastfm' | 'spotify' | 'community' | 'editorial' | 'internal';

export interface CIPExternalIDs {
  musicbrainz_id?: string;
  itunes_id?: string;
  discogs_id?: string;
  spotify_id?: string;
  isrc?: string;
  upc?: string;
}

export interface CIPQualityScores {
  metadata_completeness: number; // 0-100
  artwork_quality: number;        // 0-100
  relationship_confidence: number;// 0-100
  freshness_score: number;       // 0-100
  community_trust: number;        // 0-100
  editorial_score: number;        // 0-100
  overall_cip_score: number;     // 0-100
}

export type CIPEntityType = 'artist' | 'album' | 'track' | 'universe' | 'lore' | 'theory' | 'genre' | 'scene' | 'community' | 'editorial_collection';

export interface CIPKnowledgeGraphNode {
  id: string;
  canonical_id: string;
  entity_type: CIPEntityType;
  label: string;
  image_url?: string;
  quality_score: number;
}

export type CIPEdgeRelationType =
  | 'INFLUENCED_BY'
  | 'SAMPLES'
  | 'PRODUCED_BY'
  | 'EXPANDS_LORE'
  | 'CHRONOLOGICAL_NEXT'
  | 'MOOD_MATCH'
  | 'SCENE_MEMBER'
  | 'MEMBER_OF';

export interface CIPKnowledgeGraphEdge {
  id: string;
  source_id: string;
  target_id: string;
  relation_type: CIPEdgeRelationType;
  confidence: number; // 0-100
  provenance: CIPProviderSource;
  created_at: string;
}

export interface CIPCanonicalEntity {
  id: string;
  canonical_id: string;
  entity_type: CIPEntityType;
  title: string;
  subtitle?: string;
  description?: string;
  primary_image_url?: string;
  provider_source: CIPProviderSource;
  external_ids: CIPExternalIDs;
  quality_scores: CIPQualityScores;
  verification_level: VerificationLevel;
  lifecycle_stage: ContentLifecycleStage;
  tags: string[];
  genres: string[];
  created_at: string;
  updated_at: string;
  last_verified_at: string;
  data_payload: Record<string, any>;
}

export interface CIPIngestionJobReport {
  job_id: string;
  provider: CIPProviderSource;
  total_ingested: number;
  total_deduplicated: number;
  total_enriched: number;
  quality_pass_rate: number;
  completed_at: string;
  status: 'running' | 'completed' | 'failed';
}

export interface Citation {
  id: string;
  title: string;
  source_type: 'interview' | 'magazine' | 'book' | 'youtube_timestamp' | 'archive_scan' | 'liner_notes';
  author_or_publisher: string;
  url_or_media?: string;
  timestamp?: string; // e.g. "03:42" or "p. 142"
  excerpt_quote: string;
  verified: boolean;
  verified_by?: string;
  created_at: string;
  entity_type?: 'artist' | 'album' | 'track' | 'edge' | 'lore' | 'theory';
  entity_id?: string;
}

export interface PendingReview {
  id: string;
  title: string;
  type: 'lore_submission' | 'connection_proposal' | 'ai_suggestion' | 'entity_edit';
  source: 'community' | 'editorial_ai' | 'contributor';
  author_handle: string;
  payload: Record<string, any>;
  status: 'pending' | 'approved' | 'rejected' | 'revisions_requested';
  created_at: string;
  confidence_score?: number;
  reason?: string;
}

export interface ContentReport {
  id: string;
  target_type: 'lore' | 'theory' | 'comment' | 'edge' | 'track';
  target_id: string;
  reported_by: string;
  reason: string;
  details?: string;
  status: 'pending' | 'resolved' | 'dismissed';
  soft_deleted?: boolean;
  created_at: string;
}

export interface CIPStatsOverview {
  total_canonical_entities: number;
  entity_counts: Record<CIPEntityType, number>;
  graph_nodes_count: number;
  graph_edges_count: number;
  average_quality_score: number;
  provider_distribution: Record<CIPProviderSource, number>;
  broken_media_count: number;
  pending_deduplication_count: number;
  last_pipeline_run: string;
}

export interface MusicCredit {
  id: string;
  person_name: string;
  role: 'producer' | 'songwriter' | 'mixing_engineer' | 'mastering_engineer' | 'session_musician' | 'executive_producer' | 'studio' | 'label' | string;
  entity_type: 'track' | 'album';
  entity_id: string;
  notes?: string;
  confidence_score: number;
}

export interface MusicSampleInfo {
  id: string;
  source_track_id: string;
  source_track_title: string;
  source_artist_name: string;
  target_track_id: string;
  target_track_title: string;
  target_artist_name: string;
  sample_type: 'direct_sample' | 'interpolation' | 'vocal_chop' | 'drum_break' | 'homage';
  timestamp_in_target?: string;
  verification_status: 'canon_verified' | 'community_verified' | 'editorial_review';
  confidence_score: number; // 0.0 to 1.0
  evidence_provenance: string;
}

export interface KnowledgeGraphEdgeWithProvenance extends ConnectionEdge {
  creation_method?: 'automated_extraction' | 'community_curation' | 'archival_verification';
  evidence_summary?: string;
  conflicting_theories_count?: number;
  community_upvotes?: number;
  community_downvotes?: number;
  version_history?: Array<{
    timestamp: string;
    action: string;
    user_handle?: string;
  }>;
}


