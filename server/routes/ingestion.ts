import { Router, Request, Response, NextFunction } from 'express';
import { importOrchestrator } from '../ingestion/orchestration/importOrchestrator.js';
import { BatchItemInput } from '../ingestion/batch/batchImporter.js';
import { musicBrainzService } from '../ingestion/services/musicBrainzService.js';
import { coverArtArchiveService } from '../ingestion/services/coverArtArchiveService.js';
import { lastFmService } from '../ingestion/services/lastFmService.js';
import { geniusService } from '../ingestion/services/geniusService.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// Middleware helper to permit admin access or dev mode access
const adminGuard = (req: Request, res: Response, next: NextFunction) => {
  if (process.env.NODE_ENV !== 'production' || req.user?.role === 'admin') {
    return next();
  }
  return requireAuth(req, res, () => requireAdmin(req, res, next));
};

/**
 * GET /api/admin/import/providers
 * Returns health and configuration status for all external music ingestion providers
 */
router.get('/import/providers', adminGuard, async (_req: Request, res: Response) => {
  const [mbHealth, caHealth, lfmHealth, geniusHealth] = await Promise.all([
    musicBrainzService.healthCheck(),
    coverArtArchiveService.healthCheck(),
    lastFmService.healthCheck(),
    geniusService.healthCheck()
  ]);

  return res.json({
    status: 'online',
    providers: {
      musicbrainz: {
        name: musicBrainzService.name,
        configured: musicBrainzService.isConfigured(),
        healthy: mbHealth,
        rateLimit: '1 req/sec (Free Open API)'
      },
      coverArtArchive: {
        name: coverArtArchiveService.name,
        configured: coverArtArchiveService.isConfigured(),
        healthy: caHealth,
        rateLimit: '3 req/sec (Free Open Archive)'
      },
      lastfm: {
        name: lastFmService.name,
        configured: lastFmService.isConfigured(),
        healthy: lfmHealth,
        rateLimit: '4 req/sec (API Key required)'
      },
      genius: {
        name: geniusService.name,
        configured: geniusService.isConfigured(),
        healthy: geniusHealth,
        rateLimit: '3 req/sec (Access Token required)'
      }
    }
  });
});

/**
 * POST /api/admin/import/start
 * Starts a new batch import job
 */
router.post('/import/start', adminGuard, async (req: Request, res: Response) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Request body must include a non-empty array of items to import.' });
  }

  // Validate item formats
  const validItems: BatchItemInput[] = items
    .filter((it) => it && typeof it.artistName === 'string' && it.artistName.trim().length > 0)
    .map((it) => ({
      artistName: it.artistName.trim(),
      albumTitle: it.albumTitle ? String(it.albumTitle).trim() : undefined,
      forceRefresh: Boolean(it.forceRefresh)
    }));

  if (validItems.length === 0) {
    return res.status(400).json({ error: 'No valid items with artistName provided in payload.' });
  }

  try {
    const jobProgress = await importOrchestrator.startImportJob(validItems);
    return res.status(202).json(jobProgress);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to start import job', details: err.message });
  }
});

/**
 * GET /api/admin/import/jobs
 * Returns list of active and recent import jobs
 */
router.get('/import/jobs', adminGuard, (_req: Request, res: Response) => {
  const jobs = importOrchestrator.listJobs();
  return res.json({ jobs });
});

/**
 * GET /api/admin/import/job/:jobId
 * Returns progress status and logs for a specific job
 */
router.get('/import/job/:jobId', adminGuard, (req: Request, res: Response) => {
  const { jobId } = req.params;
  const job = importOrchestrator.getJobStatus(jobId);

  if (!job) {
    return res.status(404).json({ error: `Job with ID ${jobId} not found.` });
  }

  return res.json(job);
});

/**
 * POST /api/admin/import/job/:jobId/cancel
 * Cancels a running import job
 */
router.post('/import/job/:jobId/cancel', adminGuard, (req: Request, res: Response) => {
  const { jobId } = req.params;
  const cancelled = importOrchestrator.cancelJob(jobId);

  if (!cancelled) {
    return res.status(404).json({ error: `Active job with ID ${jobId} not found or already completed.` });
  }

  return res.json({ status: 'cancelling', jobId });
});

/**
 * GET /api/admin/import/history
 * Returns historical completed batch summaries
 */
router.get('/import/history', adminGuard, (_req: Request, res: Response) => {
  const history = importOrchestrator.getJobHistory();
  return res.json({ history });
});

export default router;
