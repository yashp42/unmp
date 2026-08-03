import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  username: z.string().min(2, 'Username must be at least 2 characters').max(30),
  handle: z.string().min(2).max(30),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

export const loginSchema = z.object({
  emailOrUsername: z.string().optional(),
  email: z.string().optional(),
  password: z.string().optional()
}).refine((data) => Boolean(data.emailOrUsername || data.email), {
  message: 'Email or username is required'
});

export const otpRequestSchema = z.object({
  email: z.string().email('Invalid email address'),
  handle: z.string().optional(),
  type: z.enum(['register', 'login'])
});

export const otpVerifySchema = z.object({
  email: z.string().email('Invalid email address'),
  code: z.string().optional(),
  otp: z.string().optional()
}).refine((data) => Boolean(data.code || data.otp), {
  message: 'Verification code is required'
});

export const loreEntrySchema = z.object({
  title: z.string().min(1, 'Title is required'),
  category: z.string().optional(),
  summary: z.string().optional(),
  content: z.string().optional(),
  tags: z.array(z.string()).optional(),
  artist_id: z.string().optional(),
  album_id: z.string().optional(),
  track_id: z.string().optional(),
  status: z.enum(['draft', 'pending_review', 'published']).optional()
});

export const theorySchema = z.object({
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
  tags: z.array(z.string()).optional(),
  artist_id: z.string().optional(),
  album_id: z.string().optional(),
  track_id: z.string().optional(),
  evidence: z.array(z.any()).optional()
});

export const commentSchema = z.object({
  entity_type: z.enum(['lore', 'theory', 'news', 'album', 'track']),
  entity_id: z.string().min(1),
  content: z.string().min(1, 'Comment content cannot be empty'),
  parent_id: z.string().optional()
});

export const userProfileSchema = z.object({
  username: z.string().min(2).max(30).optional(),
  display_name: z.string().max(100).optional(),
  bio: z.string().max(500).optional(),
  avatar_url: z.string().optional(),
  favorite_genres: z.array(z.string()).optional(),
  patron_album_id: z.string().optional()
});

export const adminUserRoleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(['listener', 'curator', 'archivists', 'admin'])
});

export const createLoreSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  depth: z.enum(['surface', 'deep', 'community']).optional().default('community'),
  excerpt: z.string().optional(),
  body: z.string().optional(),
  album_id: z.string().optional(),
  track_id: z.string().optional()
});

export const updateLoreSchema = createLoreSchema.partial();

export const createTheorySchema = z.object({
  title: z.string().min(1, 'Title is required'),
  abstract: z.string().optional(),
  stance: z.enum(['verified_canon', 'contested', 'debunked', 'speculative']).optional().default('contested'),
  citations: z.array(z.string()).optional(),
  album_id: z.string().optional(),
  track_id: z.string().optional()
});

export const updateTheorySchema = createTheorySchema.partial();

export const theoryVoteSchema = z.object({
  type: z.enum(['support', 'challenge']).optional().default('support')
});

export const createCommentSchema = z.object({
  target_type: z.string().optional(),
  entity_type: z.string().optional(),
  target_id: z.string().optional(),
  entity_id: z.string().optional(),
  body: z.string().optional(),
  content: z.string().optional()
}).refine((d) => Boolean((d.body || d.content) && (d.target_id || d.entity_id)), {
  message: 'Comment must have body/content and target_id/entity_id'
});

export const connectionEdgeSchema = z.object({
  source: z.string().min(1, 'Source ID required'),
  target: z.string().min(1, 'Target ID required'),
  label: z.string().optional(),
  weight: z.number().optional().default(1),
  type: z.string().optional(),
  description: z.string().optional()
});

export const exploreTelemetrySchema = z.object({
  entityId: z.string().min(1, 'entityId required'),
  entityType: z.string().min(1, 'entityType required'),
  feedbackType: z.enum(['view', 'dwell_30s', 'save', 'follow', 'share', 'skip', 'not_interested']),
  userId: z.string().optional()
});

export const exploreSuppressSchema = z.object({
  entityId: z.string().min(1, 'entityId required'),
  entityType: z.string().min(1, 'entityType required'),
  userId: z.string().optional()
});

export const exploreIngestSchema = z.object({
  entity_type: z.enum(['album', 'artist', 'track']),
  title: z.string().min(1, 'title required'),
  artist_name: z.string().optional(),
  year: z.number().optional(),
  cover_art_url: z.string().optional(),
  motifs: z.array(z.string()).optional(),
  universe_tagline: z.string().optional(),
  artist_id: z.string().optional(),
  color: z.string().optional()
});

export const cipProviderIngestSchema = z.object({
  query: z.string().min(1, 'query required'),
  provider: z.enum(['itunes', 'musicbrainz', 'discogs', 'spotify']).optional().default('itunes')
});

export const cipCanonicalIngestSchema = z.object({
  title: z.string().min(1, 'title required'),
  entity_type: z.enum(['album', 'artist', 'track', 'universe', 'lore', 'theory', 'genre', 'scene']).optional().default('album'),
  description: z.string().optional(),
  primary_image_url: z.string().optional(),
  tags: z.array(z.string()).optional(),
  genres: z.array(z.string()).optional(),
  provider_source: z.string().optional()
});

export const cipEdgeSchema = z.object({
  source_id: z.string().min(1, 'source_id required'),
  target_id: z.string().min(1, 'target_id required'),
  relation_type: z.enum(['SAMPLES', 'INFLUENCED_BY', 'MEMBER_OF', 'PRODUCED_BY', 'LYRICAL_ALLUSION', 'MOOD_MATCH', 'EXPANDS_LORE', 'CONTROVERSIAL_SPLIT']),
  confidence: z.number().min(0).max(100).optional().default(90)
});

export const cipJobSchema = z.object({
  job_type: z.enum(['broken_media_scan', 'rescore_all', 'deduplicate_all', 'rebuild_graph'])
});

export const collectionCreateSchema = z.object({
  title: z.string().min(1, 'Collection title is required'),
  description: z.string().optional(),
  cover_url: z.string().optional(),
  tags: z.array(z.string()).optional(),
  is_private: z.boolean().optional().default(false),
  album_ids: z.array(z.string()).optional(),
  track_ids: z.array(z.string()).optional()
});

