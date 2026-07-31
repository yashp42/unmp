import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  buildExploreFeed,
  executeExploreSearch,
  processFeedback,
  suppressItemManually,
  clearUserMemory,
  getUserMemory,
  getExperimentVariant,
  getExploreHealthReport
} from '../services/exploreEngineService.js';
import { db, saveDb } from '../db.js';
import { saveDocument } from '../firestoreService.js';

const router = Router();

// GET /api/explore/feed - Get advanced Explore feed with A/B testing & memory filtering
router.get('/feed', (req: Request, res: Response) => {
  const editorial = req.query.editorial ? parseFloat(req.query.editorial as string) / 100 : undefined;
  const personalized = req.query.personalized ? parseFloat(req.query.personalized as string) / 100 : undefined;
  const serendipity = req.query.serendipity ? parseFloat(req.query.serendipity as string) / 100 : undefined;

  const customMix = (editorial !== undefined && personalized !== undefined && serendipity !== undefined)
    ? { editorial, personalized, serendipity }
    : undefined;

  const feed = buildExploreFeed(req.user || null, customMix);
  res.json(feed);
});

// GET /api/explore/search - Indexed multi-facet search engine
router.get('/search', (req: Request, res: Response) => {
  const { query, era, genre, felt_state, verification_level, min_confidence, sort_by } = req.query;

  const searchResults = executeExploreSearch({
    query: query as string,
    era: era as string,
    genre: genre as string,
    felt_state: felt_state as string,
    verification_level: verification_level as any,
    min_confidence: min_confidence ? parseInt(min_confidence as string, 10) : 0,
    sort_by: sort_by as any
  });

  res.json(searchResults);
});

// POST /api/explore/telemetry - Record interaction event & feedback loop
router.post('/telemetry', (req: Request, res: Response) => {
  const userId = req.user ? req.user.id : (req.body.userId || 'guest');
  const { entityId, entityType, feedbackType } = req.body;

  if (!entityId || !entityType || !feedbackType) {
    return res.status(400).json({ error: 'entityId, entityType, and feedbackType are required' });
  }

  processFeedback(userId, entityId, entityType, feedbackType);
  res.status(201).json({ status: 'telemetry_recorded', entityId, feedbackType });
});

// POST /api/explore/suppress - Mark item as Not Interested / Suppress in Memory
router.post('/suppress', (req: Request, res: Response) => {
  const userId = req.user ? req.user.id : (req.body.userId || 'guest');
  const { entityId, entityType } = req.body;

  if (!entityId || !entityType) {
    return res.status(400).json({ error: 'entityId and entityType are required' });
  }

  suppressItemManually(userId, entityId, entityType);
  res.json({ status: 'suppressed', entityId });
});

// GET /api/explore/memory - Get user's active impression memory
router.get('/memory', requireAuth, (req: Request, res: Response) => {
  const memory = getUserMemory(req.user!.id);
  res.json({
    user_id: req.user!.id,
    total_surfaced: memory.length,
    suppressed_count: memory.filter((m) => m.suppressed).length,
    memory_items: memory
  });
});

// POST /api/explore/memory/clear - Reset memory suppression
router.post('/memory/clear', requireAuth, (req: Request, res: Response) => {
  clearUserMemory(req.user!.id);
  res.json({ status: 'memory_cleared', user_id: req.user!.id });
});

// GET /api/explore/experiments - Get active A/B experiment assignment
router.get('/experiments', (req: Request, res: Response) => {
  const userId = req.user ? req.user.id : 'guest';
  const variant = getExperimentVariant(userId);

  res.json({
    user_id: userId,
    experiment_id: 'exp-explore-v2-ranking',
    assigned_variant: variant,
    description: variant === 'variant_a_high_serendipity'
      ? 'High Serendipity Mode (40% Wildcard / Uncharted Genres)'
      : variant === 'variant_b_deep_lore'
      ? 'Deep Lore & Theoryheavy Focus (60% Deep Reading)'
      : 'Standard Balanced Feed (30% Editorial, 50% Personalized, 20% Serendipity)'
  });
});

// GET /api/explore/health - Operational SLA & Health report
router.get('/health', (_req: Request, res: Response) => {
  const health = getExploreHealthReport();
  res.json(health);
});

// POST /api/explore/ingest - Metadata Ingestion & Content Lifecycle Promotion
router.post('/ingest', requireAuth, (req: Request, res: Response) => {
  const { entity_type, title, artist_name, year, cover_art_url, motifs, universe_tagline } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'title is required' });
  }

  if (entity_type === 'album') {
    const newAlbum = {
      id: `alb-${Date.now()}`,
      title,
      artist_id: req.body.artist_id || 'unmapped-artist',
      artist_name: artist_name || 'Independent Artist',
      year: year || 2026,
      universe_tagline: universe_tagline || 'New sonic universe ingested into Explore archive',
      color: req.body.color || '#333333',
      motifs: Array.isArray(motifs) ? motifs : ['Ingested', 'Archive'],
      tracks: [],
      cover_art_url: cover_art_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800'
    };

    db.albums.unshift(newAlbum);
    saveDb();
    saveDocument('albums', newAlbum.id, newAlbum);
    return res.status(201).json({ status: 'ingested', entity_type: 'album', item: newAlbum });
  }

  res.status(400).json({ error: 'Unsupported ingestion entity type' });
});

export default router;
