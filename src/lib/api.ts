import {
  Artist,
  Album,
  Track,
  LoreEntry,
  Theory,
  Curator,
  FeltState,
  User,
  Collection,
  Comment,
  MusicNews,
  PersonalAccessToken,
  PersonalizedFeedResponse,
  ExploreSearchFilters,
  ExploreHealthReport,
  ExploreMemoryItem,
  CIPStatsOverview,
  CIPCanonicalEntity,
  CIPIngestionJobReport,
  CIPKnowledgeGraphEdge,
  CIPProviderSource,
  CIPEntityType,
  CIPEdgeRelationType,
  Citation,
  PendingReview,
  ContentReport
} from '../types';

import { externalApiClient } from './externalClient';

export { externalApiClient };

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('unmapped_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string>)
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    if (isJson) {
      try {
        const data = await res.json();
        msg = data.detail || data.message || data.error || msg;
      } catch (_) {}
    }
    throw new Error(msg);
  }

  if (!isJson) {
    throw new Error(`Expected JSON response from ${url}, but received non-JSON`);
  }

  return res.json();
}

export const api = {
  // Auth & Users
  getMe: () => fetchJson<User>('/api/users/me'),
  updateProfile: (data: Partial<User>) =>
    fetchJson<User>('/api/users/me', { method: 'PATCH', body: JSON.stringify(data) }),
  uploadAvatar: (imageDataUrl: string) =>
    fetchJson<{ status: string; avatar_url: string; user: User }>('/api/users/me/upload-avatar', {
      method: 'POST',
      body: JSON.stringify({ image_data_url: imageDataUrl })
    }),
  removeAvatar: () =>
    fetchJson<{ status: string; avatar_url: string; user: User }>('/api/users/me/avatar', {
      method: 'DELETE'
    }),
  exportUserData: () => fetchJson<any>('/api/users/me/export-data'),
  getPersonalTokens: () => fetchJson<PersonalAccessToken[]>('/api/users/me/tokens'),
  createPersonalToken: (label: string) =>
    fetchJson<{ token: PersonalAccessToken; full_token: string }>('/api/users/me/tokens', {
      method: 'POST',
      body: JSON.stringify({ label })
    }),
  deletePersonalToken: (tokenId: string) =>
    fetchJson<{ status: string }>('/api/users/me/tokens/' + tokenId, { method: 'DELETE' }),
  login: (email: string, password?: string) =>
    fetchJson<{ access_token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),
  sendOtp: (email: string, handle?: string, type?: 'login' | 'register') =>
    fetchJson<{ status: string; email: string; message: string; sandbox_otp?: string; notice?: string }>('/api/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ email, handle, type })
    }),
  verifyOtp: (email: string, otp: string) =>
    fetchJson<{ access_token: string; user: User; message: string }>('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp })
    }),
  register: (email: string, password: string, handle: string) =>
    fetchJson<{ access_token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, handle })
    }),
  getSaves: () => fetchJson<{ saved_albums: Album[]; saved_tracks: Track[] }>('/api/users/me/saves'),
  toggleSaveAlbum: (id: string) => fetchJson<{ saved: boolean }>('/api/users/me/saves/albums/' + id, { method: 'POST' }),
  toggleSaveTrack: (id: string) => fetchJson<{ saved: boolean }>('/api/users/me/saves/tracks/' + id, { method: 'POST' }),
  getProfile: (handle: string) => fetchJson<any>('/api/users/profile/' + handle),

  // Explore Platform & Recommendation Engine
  getExploreFeed: (mix?: { editorial: number; personalized: number; serendipity: number }) => {
    const params = new URLSearchParams();
    if (mix) {
      params.append('editorial', mix.editorial.toString());
      params.append('personalized', mix.personalized.toString());
      params.append('serendipity', mix.serendipity.toString());
    }
    const q = params.toString();
    return fetchJson<PersonalizedFeedResponse>(`/api/explore/feed${q ? `?${q}` : ''}`);
  },
  searchExplore: (filters: ExploreSearchFilters) => {
    const params = new URLSearchParams();
    if (filters.query) params.append('query', filters.query);
    if (filters.era) params.append('era', filters.era);
    if (filters.genre) params.append('genre', filters.genre);
    if (filters.felt_state) params.append('felt_state', filters.felt_state);
    if (filters.verification_level) params.append('verification_level', filters.verification_level);
    if (filters.min_confidence !== undefined) params.append('min_confidence', filters.min_confidence.toString());
    if (filters.sort_by) params.append('sort_by', filters.sort_by);
    return fetchJson<{ query: string; filters: any; total_results: number; results: any[] }>(`/api/explore/search?${params.toString()}`);
  },
  sendExploreTelemetry: (entityId: string, entityType: string, feedbackType: string) =>
    fetchJson<{ status: string }>('/api/explore/telemetry', {
      method: 'POST',
      body: JSON.stringify({ entityId, entityType, feedbackType })
    }),
  suppressExploreItem: (entityId: string, entityType: string) =>
    fetchJson<{ status: string }>('/api/explore/suppress', {
      method: 'POST',
      body: JSON.stringify({ entityId, entityType })
    }),
  getExploreMemory: () => fetchJson<{ user_id: string; total_surfaced: number; suppressed_count: number; memory_items: ExploreMemoryItem[] }>('/api/explore/memory'),
  clearExploreMemory: () => fetchJson<{ status: string }>('/api/explore/memory/clear', { method: 'POST' }),
  getExploreExperiments: () => fetchJson<{ user_id: string; experiment_id: string; assigned_variant: string; description: string }>('/api/explore/experiments'),
  getExploreHealth: () => fetchJson<ExploreHealthReport>('/api/explore/health'),
  ingestExploreMetadata: (data: any) => fetchJson<{ status: string; item: any }>('/api/explore/ingest', { method: 'POST', body: JSON.stringify(data) }),

  // Content Intelligence Platform (CIP) Services
  getCIPStats: () => fetchJson<CIPStatsOverview>('/api/cip/stats'),
  getCIPEntities: (filters?: { entity_type?: CIPEntityType; query?: string; provider_source?: CIPProviderSource; min_quality?: number }) => {
    const params = new URLSearchParams();
    if (filters?.entity_type) params.append('entity_type', filters.entity_type);
    if (filters?.query) params.append('query', filters.query);
    if (filters?.provider_source) params.append('provider_source', filters.provider_source);
    if (filters?.min_quality !== undefined) params.append('min_quality', filters.min_quality.toString());
    const q = params.toString();
    return fetchJson<{ total: number; entities: CIPCanonicalEntity[] }>(`/api/cip/entities${q ? `?${q}` : ''}`);
  },
  getCIPEntityById: (canonicalId: string) =>
    fetchJson<{ entity: CIPCanonicalEntity; graph_adjacencies: CIPKnowledgeGraphEdge[]; connected_entities: CIPCanonicalEntity[] }>(`/api/cip/entities/${canonicalId}`),
  ingestCIPProvider: (query: string, provider: CIPProviderSource) =>
    externalApiClient.fetch<{ status: string; count: number; items: CIPCanonicalEntity[] }>('/api/cip/ingest/provider', {
      method: 'POST',
      body: JSON.stringify({ query, provider }),
      ttlMs: 10 * 60 * 1000,
    }),
  fetchGenius: (query: string) => externalApiClient.fetchGenius(query),
  fetchLastFm: (query: string) => externalApiClient.fetchLastFm(query),
  ingestCIPCanonical: (data: Partial<CIPCanonicalEntity>) =>
    fetchJson<{ status: string; canonical_entity: CIPCanonicalEntity }>('/api/cip/ingest/canonical', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  traverseCIPGraph: (startId: string, depth: number = 2) =>
    fetchJson<{ root_id: string; depth: number; nodes: CIPCanonicalEntity[]; edges: CIPKnowledgeGraphEdge[] }>(`/api/cip/graph/traverse?start_id=${startId}&depth=${depth}`),
  addCIPGraphEdge: (sourceId: string, targetId: string, relationType: CIPEdgeRelationType, confidence: number = 90) =>
    fetchJson<{ status: string; edge: CIPKnowledgeGraphEdge }>('/api/cip/graph/edge', {
      method: 'POST',
      body: JSON.stringify({ source_id: sourceId, target_id: targetId, relation_type: relationType, confidence })
    }),
  runCIPJob: (jobType: 'broken_media_scan' | 'rescore_all' | 'deduplicate_all' | 'rebuild_graph') =>
    fetchJson<{ status: string; report: CIPIngestionJobReport }>('/api/cip/jobs/run', {
      method: 'POST',
      body: JSON.stringify({ job_type: jobType })
    }),
  getCIPHomeDistribution: () => fetchJson<any>('/api/cip/distribution/home'),

  // Portal & Content
  getPortal: () => fetchJson<any>('/api/explore/portal'),
  getPersonalizedFeed: () => fetchJson<any>('/api/intelligence/feed'),
  getAlbums: (params?: { limit?: number; offset?: number; q?: string; artist_id?: string; sort?: string }) => {
    if (!params) return fetchJson<Album[]>('/api/albums');
    const query = new URLSearchParams(params as any).toString();
    return fetchJson<any>(`/api/albums${query ? `?${query}` : ''}`);
  },
  getAlbum: (id: string) => fetchJson<any>('/api/albums/' + id),
  updateAlbum: (id: string, data: any) => fetchJson<Album>('/api/albums/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAlbum: (id: string) => fetchJson<any>('/api/albums/' + id, { method: 'DELETE' }),

  getArtists: (params?: { limit?: number; offset?: number; q?: string; sort?: string }) => {
    if (!params) return fetchJson<Artist[]>('/api/artists');
    const query = new URLSearchParams(params as any).toString();
    return fetchJson<any>(`/api/artists${query ? `?${query}` : ''}`);
  },
  getArtist: (id: string) => fetchJson<any>('/api/artists/' + id),
  getArtistImage: (name: string) => fetchJson<{ image_url: string }>(`/api/artist-image?name=${encodeURIComponent(name)}`),
  updateArtist: (id: string, data: any) => fetchJson<Artist>('/api/artists/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteArtist: (id: string) => fetchJson<any>('/api/artists/' + id, { method: 'DELETE' }),

  getTracks: (params?: { album_id?: string; artist_id?: string; genre?: string; q?: string; limit?: number; offset?: number; sort?: string }) => {
    if (!params) return fetchJson<Track[]>('/api/tracks');
    const query = new URLSearchParams(params as any).toString();
    return fetchJson<any>(`/api/tracks${query ? `?${query}` : ''}`);
  },
  getTrack: (id: string) => fetchJson<any>('/api/tracks/' + id),
  updateTrack: (id: string, data: any) => fetchJson<Track>('/api/tracks/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTrack: (id: string) => fetchJson<any>('/api/tracks/' + id, { method: 'DELETE' }),

  // Graph
  getGraph: (trackId?: string, type?: string) => {
    const params = new URLSearchParams();
    if (trackId) params.append('track_id', trackId);
    if (type) params.append('type', type);
    const q = params.toString();
    return fetchJson<any>(`/api/connections/graph${q ? `?${q}` : ''}`);
  },
  createNode: (data: { label: string; type?: string; album_id?: string; artist_id?: string }) =>
    fetchJson<any>('/api/connections/nodes', { method: 'POST', body: JSON.stringify(data) }),
  createEdge: (data: { source: string; target: string; type: string; description: string; label?: string; weight?: number }) =>
    fetchJson<any>('/api/connections/edges', { method: 'POST', body: JSON.stringify(data) }),
  aiExpandConnections: (prompt: string, focusNodeId?: string) =>
    fetchJson<any>('/api/connections/ai-expand', { method: 'POST', body: JSON.stringify({ prompt, focusNodeId }) }),
  getTrackSimilarityRadar: (trackQuery: string) =>
    fetchJson<any>('/api/connections/similarity-radar', { method: 'POST', body: JSON.stringify({ trackQuery }) }),
  deleteEdge: (id: string) => fetchJson<any>('/api/connections/edges/' + id, { method: 'DELETE' }),

  // Stems & Close Reading Timestamps
  getStemsLore: (trackId: string) => fetchJson<any>(`/api/tracks/${trackId}/stems-lore`),
  generateStemsLore: (trackId: string) => fetchJson<any>(`/api/tracks/${trackId}/stems-lore`, { method: 'POST' }),

  // Curators & Badges
  cosignContributor: (idOrHandle: string) =>
    fetchJson<{ is_cosigned: boolean; cosigns_count: number; followers_count: number; following_count: number; depth_score: number }>(`/api/contributors/${idOrHandle}/cosign`, { method: 'POST' }),
  getBadges: () => fetchJson<any[]>('/api/badges'),

  // Lore & Theories
  getLoreList: (params?: { depth?: string; album_id?: string; track_id?: string; q?: string; limit?: number; offset?: number }) => {
    const q = new URLSearchParams(params as any).toString();
    return fetchJson<any>(`/api/lore${q ? `?${q}` : ''}`);
  },
  getLore: (id: string) => fetchJson<LoreEntry>('/api/lore/' + id),
  createLore: (data: Partial<LoreEntry>) =>
    fetchJson<LoreEntry>('/api/lore', { method: 'POST', body: JSON.stringify(data) }),
  updateLore: (id: string, data: Partial<LoreEntry>) =>
    fetchJson<LoreEntry>('/api/lore/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteLore: (id: string) => fetchJson<any>('/api/lore/' + id, { method: 'DELETE' }),
  voteLore: (id: string) => fetchJson<{ votes: number; is_cosigned: boolean }>('/api/lore/' + id + '/vote', { method: 'POST' }),
  consensusLore: (id: string, reaction: 'mind_blown' | 'verified' | 'disputed') =>
    fetchJson<{ consensus_stats: { mind_blown: number; verified: number; disputed: number }; user_consensus: 'mind_blown' | 'verified' | 'disputed' | null }>('/api/lore/' + id + '/consensus', {
      method: 'POST',
      body: JSON.stringify({ reaction })
    }),

  getTheories: (params?: { album_id?: string; track_id?: string; q?: string; limit?: number; offset?: number }) => {
    const q = new URLSearchParams(params as any).toString();
    return fetchJson<any>(`/api/theories${q ? `?${q}` : ''}`);
  },
  getTheory: (id: string) => fetchJson<Theory>('/api/theories/' + id),
  createTheory: (data: Partial<Theory>) =>
    fetchJson<Theory>('/api/theories', { method: 'POST', body: JSON.stringify(data) }),
  updateTheory: (id: string, data: Partial<Theory>) =>
    fetchJson<Theory>('/api/theories/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTheory: (id: string) => fetchJson<any>('/api/theories/' + id, { method: 'DELETE' }),
  voteTheory: (id: string, type: 'support' | 'challenge') =>
    fetchJson<{ supporters: number; challengers: number; user_vote: 'support' | 'challenge' | null }>('/api/theories/' + id + '/vote', {
      method: 'POST',
      body: JSON.stringify({ type })
    }),
  consensusTheory: (id: string, reaction: 'mind_blown' | 'verified' | 'disputed') =>
    fetchJson<{ consensus_stats: { mind_blown: number; verified: number; disputed: number }; user_consensus: 'mind_blown' | 'verified' | 'disputed' | null }>('/api/theories/' + id + '/consensus', {
      method: 'POST',
      body: JSON.stringify({ reaction })
    }),

  // Felt States / Vibes
  getVibes: () => fetchJson<FeltState[]>('/api/vibes'),
  getVibe: (id: string) => fetchJson<any>('/api/vibes/' + id),

  // Curators
  getCurators: (sort: 'depth' | 'contributions' | 'cosigns' = 'depth') => fetchJson<Curator[]>(`/api/contributors?sort=${sort}`),
  updateCurator: (id: string, data: any) => fetchJson<Curator>('/api/contributors/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCurator: (id: string) => fetchJson<any>('/api/contributors/' + id, { method: 'DELETE' }),

  // Comments
  getComments: (targetType: string, targetId: string) =>
    fetchJson<Comment[]>(`/api/comments?target_type=${targetType}&target_id=${targetId}`),
  postComment: (data: { target_type: string; target_id: string; body: string }) =>
    fetchJson<Comment>('/api/comments', { method: 'POST', body: JSON.stringify(data) }),
  deleteComment: (id: string) => fetchJson<any>('/api/comments/' + id, { method: 'DELETE' }),

  // Collections
  getMyCollections: () => fetchJson<Collection[]>('/api/collections/mine'),
  createCollection: (data: Partial<Collection>) =>
    fetchJson<Collection>('/api/collections', { method: 'POST', body: JSON.stringify(data) }),
  updateCollection: (id: string, data: Partial<Collection>) =>
    fetchJson<Collection>('/api/collections/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCollection: (id: string) => fetchJson<any>('/api/collections/' + id, { method: 'DELETE' }),

  // Search
  search: (q: string) => fetchJson<any>(`/api/search?q=${encodeURIComponent(q)}`),
  searchLiveMusic: (q: string) => fetchJson<any>(`/api/music/live-search?q=${encodeURIComponent(q)}`),
  importLiveTrack: (trackData: any) =>
    fetchJson<any>('/api/music/import', { method: 'POST', body: JSON.stringify(trackData) }),

  // Artist Wiki
  getArtistWiki: (idOrName: string) => fetchJson<any>(`/api/artists/${encodeURIComponent(idOrName)}/wiki`),
  generateArtistWiki: (artistName: string) =>
    fetchJson<any>('/api/artists/wiki-generate', {
      method: 'POST',
      body: JSON.stringify({ artist_name: artistName })
    }),

  // Archival Musicology & Lore Features
  generateDeepLore: (topic: string, context?: string) =>
    fetchJson<any>('/api/ai/deep-lore', {
      method: 'POST',
      body: JSON.stringify({ topic, context })
    }),
  generateVibe: (mood_description: string) =>
    fetchJson<FeltState>('/api/ai/vibe-generator', {
      method: 'POST',
      body: JSON.stringify({ mood_description })
    }),

  // Spotify Integration
  getSpotifyAuthUrl: () => fetchJson<{ url: string; redirect_uri: string; client_id_configured: boolean }>('/api/spotify/auth-url'),
  connectSpotify: (username?: string, access_token?: string) =>
    fetchJson<any>('/api/spotify/connect', { method: 'POST', body: JSON.stringify({ username, access_token }) }),
  disconnectSpotify: () =>
    fetchJson<any>('/api/spotify/disconnect', { method: 'POST' }),
  exportSpotifyPlaylist: (data: { collection_id?: string; title?: string; item_ids?: string[] }) =>
    fetchJson<any>('/api/spotify/export-playlist', { method: 'POST', body: JSON.stringify(data) }),
  resolveSpotifyId: (params: { title: string; artistName: string; type?: string }) =>
    fetchJson<{ spotifyId: string | null; openUrl: string; embedUrl: string | null }>(
      `/api/spotify/resolve?title=${encodeURIComponent(params.title)}&artistName=${encodeURIComponent(params.artistName)}&type=${params.type || 'track'}`
    ),

  // Archive Operations & Knowledge Completeness Audit
  getArchiveAudit: () => fetchJson<any>('/api/archive-operations/audit'),
  executeAcquisitionJob: (phaseId: string) =>
    fetchJson<any>('/api/archive-operations/acquire', {
      method: 'POST',
      body: JSON.stringify({ phaseId })
    }),

  // Music News Radar
  getNews: () => fetchJson<MusicNews[]>('/api/news'),
  createNews: (data: Partial<MusicNews>) => fetchJson<MusicNews>('/api/news', { method: 'POST', body: JSON.stringify(data) }),
  likeNews: (id: string) => fetchJson<MusicNews>(`/api/news/${id}/like`, { method: 'POST' }),
  autoFetchNews: () => fetchJson<any>('/api/news/auto-fetch', { method: 'POST' }),

  // Product Intelligence & Living Taste Graph
  logEvent: (eventType: string, entityType?: string, entityId?: string, metadata?: Record<string, any>) =>
    fetchJson<{ status: string; event: any }>('/api/intelligence/event', {
      method: 'POST',
      body: JSON.stringify({ eventType, entityType, entityId, metadata })
    }),
  getPersonalizedIntelligenceFeed: () => fetchJson<any>('/api/intelligence/feed'),
  getTasteGraph: () => fetchJson<any>('/api/intelligence/taste-graph'),
  calibrateTaste: (genres: string[], artist_ids: string[], patron_album_id?: string) =>
    fetchJson<any>('/api/intelligence/calibrate', {
      method: 'POST',
      body: JSON.stringify({ genres, artist_ids, patron_album_id })
    }),
  checkPasswordStrength: (password: string) =>
    fetchJson<{ valid: boolean; score: number; errors: string[]; suggestions: string[] }>('/api/user/password-check', {
      method: 'POST',
      body: JSON.stringify({ password })
    }),
  getSessions: () => fetchJson<{ sessions: any[] }>('/api/user/sessions'),
  revokeSession: (id: string) => fetchJson<{ status: string }>('/api/user/sessions/' + id, { method: 'DELETE' }),
  revokeOtherSessions: () => fetchJson<{ status: string }>('/api/user/sessions/revoke-others', { method: 'POST' }),
  exportGdprData: () => fetchJson<any>('/api/user/privacy/export', { method: 'POST' }),
  deleteAccountPermanently: () => fetchJson<{ status: string }>('/api/user/privacy/forget', { method: 'DELETE' }),

  // Admin
  getAdminResource: (res: string) => fetchJson<any[]>('/api/admin/' + res),
  createAdminResource: (res: string, data: any) => fetchJson<any>('/api/admin/' + res, { method: 'POST', body: JSON.stringify(data) }),
  updateAdminResource: (res: string, id: string, data: any) => fetchJson<any>(`/api/admin/${res}/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAdminResource: (res: string, id: string) => fetchJson<any>(`/api/admin/${res}/${id}`, { method: 'DELETE' }),

  // Citations & Evidence
  getCitations: (params?: { entity_type?: string; entity_id?: string; verified?: boolean }) => {
    const q = new URLSearchParams(params as any).toString();
    return fetchJson<Citation[]>(`/api/citations${q ? `?${q}` : ''}`);
  },
  getCitation: (id: string) => fetchJson<Citation>('/api/citations/' + id),
  createCitation: (data: Partial<Citation>) => fetchJson<Citation>('/api/citations', { method: 'POST', body: JSON.stringify(data) }),

  // Pending Reviews & Submissions
  getPendingReviews: () => fetchJson<PendingReview[]>('/api/admin/pending-reviews'),
  reviewSubmission: (id: string, status: 'approved' | 'rejected' | 'revisions_requested', reason?: string) =>
    fetchJson<PendingReview>(`/api/admin/pending-reviews/${id}`, { method: 'PUT', body: JSON.stringify({ status, reason }) }),

  // Bulk Music Importer
  importMusicBatch: (items: any[]) => fetchJson<{ imported: number; items: any[] }>('/api/admin/import-batch', { method: 'POST', body: JSON.stringify({ items }) }),

  // Moderation & Content Reports
  getReports: () => fetchJson<ContentReport[]>('/api/admin/reports'),
  resolveReport: (id: string, status: 'resolved' | 'dismissed', soft_deleted?: boolean) =>
    fetchJson<ContentReport>(`/api/admin/reports/${id}`, { method: 'PUT', body: JSON.stringify({ status, soft_deleted }) }),

  // Graph Edge Voting & Behavior Signals
  voteConnectionEdge: (id: string, isUpvote: boolean) =>
    fetchJson<{ status: string; edge: any }>(`/api/connections/edges/${id}/vote`, {
      method: 'POST',
      body: JSON.stringify({ isUpvote })
    }),
  logTrackBehavior: (trackId: string, eventType: string, metadata?: Record<string, any>) =>
    fetchJson<{ status: string; trackId: string; eventType: string }>('/api/connections/track-behavior', {
      method: 'POST',
      body: JSON.stringify({ trackId, eventType, metadata })
    }),
  getMultiHopGraph: (nodeId: string, maxHops = 3, minConfidence = 0.50) =>
    fetchJson<{
      status: string;
      startNode: any;
      maxHops: number;
      totalVisitedNodes: number;
      totalTraversedEdges: number;
      nodes: any[];
      edges: any[];
      paths: Array<{ path: string[]; edgeLabels: string[]; depth: number; cumulativeConfidence: number }>;
    }>(`/api/connections/multihop/${nodeId}?maxHops=${maxHops}&minConfidence=${minConfidence}`),
  deduplicateEntities: (candidates: any[]) =>
    fetchJson<{ status: string; canonicalEntities: any[]; deduplicatedCount: number }>('/api/entity-resolution/deduplicate', {
      method: 'POST',
      body: JSON.stringify({ candidates })
    })
};

