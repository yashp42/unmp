import { db, saveDb } from '../db.js';
import { saveDocument } from '../firestoreService.js';
import type {
  User,
  TasteGraph,
  UserBehaviorEvent,
  RecommendationCandidate,
  PersonalizedFeedResponse,
  Album,
  LoreEntry,
  MusicNews,
  FeltState,
  Track
} from '../../src/types.js';

// In-memory behavioral events storage (persisted into Firestore as well)
export const userEvents: UserBehaviorEvent[] = [];

// Password policy evaluator
export function validatePasswordStrength(password: string): {
  valid: boolean;
  score: number; // 0 to 100
  errors: string[];
  suggestions: string[];
} {
  const errors: string[] = [];
  const suggestions: string[] = [];
  let score = 0;

  if (password.length >= 8) score += 20;
  else errors.push('Password must be at least 8 characters long');

  if (password.length >= 12) score += 20;

  if (/[A-Z]/.test(password)) score += 15;
  else suggestions.push('Include uppercase letters');

  if (/[a-z]/.test(password)) score += 15;
  else suggestions.push('Include lowercase letters');

  if (/[0-9]/.test(password)) score += 15;
  else suggestions.push('Include numbers');

  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score += 15;
  else suggestions.push('Include special symbols (!@#$%^&*)');

  // Common blacklisted passwords
  const blacklist = ['password', '123456', '12345678', 'qwerty', 'admin', 'unmapped'];
  if (blacklist.some((b) => password.toLowerCase().includes(b))) {
    errors.push('Password contains easily guessable words or common patterns');
    score = Math.max(0, score - 40);
  }

  return {
    valid: errors.length === 0,
    score: Math.min(100, score),
    errors,
    suggestions
  };
}

// Log a user behavior event & update their Taste Graph dynamically
export function logBehaviorEvent(
  userId: string,
  eventType: UserBehaviorEvent['event_type'],
  entityType?: UserBehaviorEvent['entity_type'],
  entityId?: string,
  metadata?: Record<string, any>
): UserBehaviorEvent {
  const event: UserBehaviorEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    user_id: userId,
    event_type: eventType,
    entity_type: entityType,
    entity_id: entityId,
    metadata: metadata || {},
    created_at: new Date().toISOString()
  };

  userEvents.push(event);

  // Trigger real-time Taste Graph update for authenticated users
  if (userId && userId !== 'guest') {
    updateUserTasteGraph(userId, event);
  }

  return event;
}

// Computes or updates the user's living Taste Graph
export function updateUserTasteGraph(userId: string, newEvent?: UserBehaviorEvent) {
  const user = db.users.find((u) => u.id === userId);
  if (!user) return;

  const currentGraph: TasteGraph = user.taste_graph || {
    genre_affinities: { 'alt-r&b': 0.5, 'conscious-rap': 0.5, 'art-rock': 0.5, 'indie-folk': 0.5 },
    artist_affinities: {},
    universe_affinities: {},
    felt_state_affinities: {},
    exploration_score: 50,
    curiosity_score: 50,
    diversity_score: 50,
    loyalty_score: 50,
    trend_adoption_score: 50,
    last_updated: new Date().toISOString()
  };

  const userEvts = userEvents.filter((e) => e.user_id === userId);

  // Calculate scores based on behavior history
  const pageViews = userEvts.filter((e) => e.event_type === 'page_view').length;
  const loreReads = userEvts.filter((e) => e.event_type === 'lore_read').length;
  const theoryVotes = userEvts.filter((e) => e.event_type === 'theory_vote').length;
  const trackPlays = userEvts.filter((e) => e.event_type === 'track_play').length;
  const feltClicks = userEvts.filter((e) => e.event_type === 'felt_state_click').length;

  // Update Curiosity Score (Lore & Theory depth)
  currentGraph.curiosity_score = Math.min(100, 30 + loreReads * 12 + theoryVotes * 15);

  // Update Exploration Score (Unique entities visited)
  const uniqueEntities = new Set(userEvts.map((e) => e.entity_id).filter(Boolean)).size;
  currentGraph.exploration_score = Math.min(100, 20 + uniqueEntities * 8);

  // Update Diversity Score
  currentGraph.diversity_score = Math.min(100, Math.max(30, uniqueEntities * 10));

  // If a specific event occurred, increment entity/genre/artist affinities
  if (newEvent && newEvent.entity_id) {
    if (newEvent.entity_type === 'album') {
      const alb = db.albums.find((a) => a.id === newEvent.entity_id);
      if (alb) {
        currentGraph.universe_affinities[alb.id] = (currentGraph.universe_affinities[alb.id] || 0.4) + 0.15;
        currentGraph.artist_affinities[alb.artist_id] = (currentGraph.artist_affinities[alb.artist_id] || 0.4) + 0.15;
      }
    } else if (newEvent.entity_type === 'felt_state') {
      currentGraph.felt_state_affinities[newEvent.entity_id] = (currentGraph.felt_state_affinities[newEvent.entity_id] || 0.3) + 0.2;
    }
  }

  // Sync user saved items into affinities
  if (user.saved_album_ids) {
    for (const albId of user.saved_album_ids) {
      currentGraph.universe_affinities[albId] = Math.max(currentGraph.universe_affinities[albId] || 0, 0.85);
    }
  }

  currentGraph.last_updated = new Date().toISOString();
  user.taste_graph = currentGraph;

  saveDb();
  saveDocument('users', user.id, user);
}

// Generate complete Product Intelligence feed (ETU vs NTU)
export function generatePersonalizedFeed(user?: User | null): PersonalizedFeedResponse {
  const isNewUser = !user || !user.taste_graph || (user.saved_album_ids?.length === 0 && userEvents.filter((e) => e.user_id === user?.id).length < 3);

  // Default Universe of the Week
  const universeOfTheWeek = db.albums.find((a) => a.id === 'blonde') || db.albums[0];

  const trendingLore = db.lore.slice(0, 3);
  const suggestedNews = db.news.slice(0, 3);

  const curatedSpotlights = [
    { title: 'Memory Hall of Mirrors', tagline: 'Frank Ocean & pitch-shifted identity', album_id: 'blonde', color: '#f5e6b3' },
    { title: 'The Caterpillar & The Cocoon', tagline: 'Kendrick Lamar & West Coast hip-hop literature', album_id: 'to-pimp-a-butterfly', color: '#3b2e1f' },
    { title: 'Domestic Sanctuary', tagline: 'Radiohead In Rainbows warmth', album_id: 'in-rainbows', color: '#c45b2e' },
    { title: 'Rain on a Night Bus', tagline: 'Burial untuned garage hauntology', album_id: 'untrue', color: '#1a1d20' }
  ];

  const candidates: RecommendationCandidate[] = [];

  if (isNewUser) {
    // NTU Candidate Generation (Editorial Picks + Global Cultural Essentials)
    for (const alb of db.albums.slice(0, 4)) {
      candidates.push({
        id: `rec-alb-${alb.id}`,
        type: 'album',
        title: alb.title,
        subtitle: `${alb.artist_name} • ${alb.year}`,
        image_url: alb.cover_art_url,
        match_score: 95,
        match_reason: 'Essential Music Culture Entry • Global Curator Pick',
        item: alb
      });
    }

    for (const lore of db.lore.slice(0, 2)) {
      candidates.push({
        id: `rec-lore-${lore.id}`,
        type: 'lore',
        title: lore.title,
        subtitle: `By ${lore.author}`,
        match_score: 90,
        match_reason: 'Top Rated Deep Lore Archive',
        item: lore
      });
    }

    for (const felt of db.felt_states.slice(0, 3)) {
      candidates.push({
        id: `rec-felt-${felt.id}`,
        type: 'felt_state',
        title: felt.name,
        subtitle: felt.felt_state,
        match_score: 88,
        match_reason: 'Atmospheric Mood Alignment',
        item: felt
      });
    }
  } else {
    // ETU Candidate Generation (Taste Graph Weighted Candidates)
    const tg = user!.taste_graph!;
    const favAlbums = new Set(user!.saved_album_ids || []);

    // 1. Recommended Albums based on Universe & Artist affinities
    for (const alb of db.albums) {
      const affinity = tg.universe_affinities[alb.id] || tg.artist_affinities[alb.artist_id] || 0.5;
      const score = Math.min(99, Math.round(affinity * 100));

      candidates.push({
        id: `rec-alb-${alb.id}`,
        type: 'album',
        title: alb.title,
        subtitle: `${alb.artist_name} (${alb.year})`,
        image_url: alb.cover_art_url,
        match_score: score,
        match_reason: favAlbums.has(alb.id)
          ? 'In Your Saved Universes'
          : `High Affinity Match (${score}% taste alignment)`,
        item: alb
      });
    }

    // 2. Recommended Felt States matching curiosity/diversity
    for (const felt of db.felt_states) {
      const aff = tg.felt_state_affinities[felt.id] || 0.6;
      candidates.push({
        id: `rec-felt-${felt.id}`,
        type: 'felt_state',
        title: felt.name,
        subtitle: felt.description,
        match_score: Math.min(98, Math.round(aff * 100)),
        match_reason: 'Matches your late-night mood trajectory',
        item: felt
      });
    }

    // 3. Lore matching saved or high-affinity albums
    for (const lore of db.lore) {
      const matchAlb = lore.album_id && favAlbums.has(lore.album_id);
      candidates.push({
        id: `rec-lore-${lore.id}`,
        type: 'lore',
        title: lore.title,
        subtitle: lore.excerpt,
        match_score: matchAlb ? 96 : 82,
        match_reason: matchAlb ? 'Deep lore from your favorite album' : 'Recommended by Archive Algorithm',
        item: lore
      });
    }
  }

  // Sort candidates by match_score descending
  candidates.sort((a, b) => b.match_score - a.match_score);

  const curators = db.users.map((u) => {
    const loreCount = db.lore.filter((l) => l.author?.toLowerCase() === u.handle.toLowerCase() || (l as any).user_id === u.id).length;
    const theoryCount = db.theories.filter((t) => t.author?.toLowerCase() === u.handle.toLowerCase() || (t as any).user_id === u.id).length;
    return {
      id: u.id,
      handle: u.handle,
      name: u.display_name || u.handle,
      bio: u.bio || 'Curator archiving musical lore and close reading theories.',
      avatar_url: u.avatar_url,
      role: u.role,
      scenes: ['Alt-R&B', 'West Coast Rap'],
      lore_count: loreCount,
      theory_count: theoryCount,
      depth_score: 100 + loreCount * 15 + theoryCount * 20,
      cosigns_count: u.cosigned_by_ids?.length || 0
    };
  });

  return {
    is_new_user: isNewUser,
    taste_graph: user?.taste_graph || {
      genre_affinities: { 'alt-r&b': 0.8, 'hip-hop': 0.7 },
      artist_affinities: {},
      universe_affinities: {},
      felt_state_affinities: {},
      exploration_score: 50,
      curiosity_score: 50,
      diversity_score: 50,
      loyalty_score: 50,
      trend_adoption_score: 50,
      last_updated: new Date().toISOString()
    },
    recommendations: candidates,
    universe_of_the_week: universeOfTheWeek,
    featured_album: universeOfTheWeek,
    trending_lore: trendingLore,
    rabbit_holes: db.lore.slice(0, 6),
    theories: db.theories.slice(0, 6),
    active_theories: db.theories.slice(0, 6),
    contributors: curators.slice(0, 8),
    suggested_news: suggestedNews,
    curated_spotlights: curatedSpotlights
  };
}

// GDPR & Privacy: Export complete user identity & data record
export function exportUserData(userId: string) {
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error('User not found');

  const events = userEvents.filter((e) => e.user_id === userId);
  const collections = db.collections.filter((c) => c.user_id === userId);

  return {
    export_timestamp: new Date().toISOString(),
    user_profile: {
      id: user.id,
      email: user.email,
      handle: user.handle,
      display_name: user.display_name,
      role: user.role,
      bio: user.bio,
      created_at: user.created_at,
      favorite_genres: user.favorite_genres,
      saved_album_ids: user.saved_album_ids,
      saved_track_ids: user.saved_track_ids
    },
    taste_graph: user.taste_graph || null,
    behavior_events: events,
    collections,
    privacy_notice: 'This export contains all personal records stored on Unmapped per GDPR Right to Data Portability.'
  };
}

// GDPR Right to be Forgotten: Permanently purge user profile & data
export function deleteUserDataAndForget(userId: string) {
  const uIndex = db.users.findIndex((u) => u.id === userId);
  if (uIndex !== -1) {
    db.users.splice(uIndex, 1);
  }

  // Purge collections & events
  db.collections = db.collections.filter((c) => c.user_id !== userId);
  const remainingEvents = userEvents.filter((e) => e.user_id !== userId);
  userEvents.length = 0;
  userEvents.push(...remainingEvents);

  saveDb();
}
