import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  getCIPStatsOverview,
  getCanonicalEntities,
  getCanonicalEntityById,
  ingestFromExternalProvider,
  ingestCanonicalEntity,
  traverseKnowledgeGraph,
  addKnowledgeGraphEdge,
  runCIPAutomatedJob
} from '../services/cipService.js';

const router = Router();

// GET /api/cip/stats - Governance & Operational Platform Overview
router.get('/stats', (_req: Request, res: Response) => {
  const stats = getCIPStatsOverview();
  res.json(stats);
});

// GET /api/cip/entities - Query canonical CIP entities
router.get('/entities', (req: Request, res: Response) => {
  const { entity_type, query, provider_source, verification_level, min_quality } = req.query;

  const entities = getCanonicalEntities({
    entity_type: entity_type as any,
    query: query as string,
    provider_source: provider_source as any,
    verification_level: verification_level as any,
    min_quality: min_quality ? parseInt(min_quality as string, 10) : undefined
  });

  res.json({
    total: entities.length,
    entities
  });
});

// GET /api/cip/entities/:canonicalId - Get full entity details & knowledge graph adjacencies
router.get('/entities/:canonicalId', (req: Request, res: Response) => {
  const details = getCanonicalEntityById(req.params.canonicalId);
  if (!details) {
    return res.status(404).json({ error: 'Canonical entity not found in CIP' });
  }
  res.json(details);
});

// POST /api/cip/ingest/provider - Trigger external API ingestion (iTunes/MusicBrainz/Discogs)
router.post('/ingest/provider', requireAuth, async (req: Request, res: Response) => {
  const { query, provider } = req.body;
  if (!query) {
    return res.status(400).json({ error: 'Search query is required for provider ingestion' });
  }

  const providerSource = provider || 'itunes';
  const ingestedList = await ingestFromExternalProvider(query, providerSource);

  res.status(201).json({
    status: 'ingested',
    provider: providerSource,
    count: ingestedList.length,
    items: ingestedList
  });
});

// POST /api/cip/ingest/canonical - Ingest custom community/editorial canonical record
router.post('/ingest/canonical', requireAuth, (req: Request, res: Response) => {
  const { title, entity_type, description, primary_image_url, tags, genres, provider_source } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const created = ingestCanonicalEntity({
    title,
    entity_type: entity_type || 'album',
    description,
    primary_image_url,
    tags: Array.isArray(tags) ? tags : ['Community Ingested'],
    genres: Array.isArray(genres) ? genres : ['Alternative'],
    provider_source: provider_source || 'community'
  });

  res.status(201).json({
    status: 'created',
    canonical_entity: created
  });
});

// GET /api/cip/graph/traverse - Knowledge Graph N-hop traversal endpoint
router.get('/graph/traverse', (req: Request, res: Response) => {
  const { start_id, depth } = req.query;
  if (!start_id) {
    return res.status(400).json({ error: 'start_id parameter is required for graph traversal' });
  }

  const maxDepth = depth ? parseInt(depth as string, 10) : 2;
  const graphResult = traverseKnowledgeGraph(start_id as string, maxDepth);

  res.json(graphResult);
});

// POST /api/cip/graph/edge - Connect 2 canonical entities with a semantic relation
router.post('/graph/edge', requireAuth, (req: Request, res: Response) => {
  const { source_id, target_id, relation_type, confidence } = req.body;

  if (!source_id || !target_id || !relation_type) {
    return res.status(400).json({ error: 'source_id, target_id, and relation_type are required' });
  }

  const edge = addKnowledgeGraphEdge(source_id, target_id, relation_type, confidence || 90);
  res.status(201).json({ status: 'edge_created', edge });
});

// POST /api/cip/jobs/run - Execute background automation jobs
router.post('/jobs/run', requireAuth, (req: Request, res: Response) => {
  const { job_type } = req.body;
  if (!job_type) {
    return res.status(400).json({ error: 'job_type is required' });
  }

  const report = runCIPAutomatedJob(job_type);
  res.json({ status: 'job_completed', report });
});

// GET /api/cip/distribution/home - Unified CIP consumer feed
router.get('/distribution/home', (_req: Request, res: Response) => {
  const allEntities = getCanonicalEntities({ min_quality: 80 });

  res.json({
    consumer_channel: 'Home',
    timestamp: new Date().toISOString(),
    featured_universes: allEntities.filter((e) => e.entity_type === 'album').slice(0, 4),
    emerging_artists: allEntities.filter((e) => e.entity_type === 'artist').slice(0, 4),
    canonical_spotlights: allEntities.slice(0, 6)
  });
});

export default router;
