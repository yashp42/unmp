import { Router, Request, Response } from 'express';
import { db } from '../db.js';
import { getDb } from '../firestoreService.js';
import { getAPMStats, getRecentLogs } from '../services/metricsService.js';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  const firestoreConnected = Boolean(getDb());
  const apm = getAPMStats();

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
    apm: {
      requestsPerMinute: apm.requestsPerMinute,
      errorRatePercentage: apm.errorRatePercentage,
      p95LatencyMs: apm.latencyMs.p95,
      memoryHeapUsedMb: apm.memoryUsage.heapUsedMb
    },
    database: {
      type: firestoreConnected ? 'Firestore + In-Memory Cache' : 'In-Memory Cache',
      users: db.users.length,
      artists: db.artists.length,
      albums: db.albums.length,
      tracks: db.tracks.length,
      lore: db.lore.length,
      theories: db.theories.length
    },
    environment: process.env.NODE_ENV || 'development'
  });
});

router.get('/metrics', (_req: Request, res: Response) => {
  const stats = getAPMStats();
  res.json({
    timestamp: new Date().toISOString(),
    stats
  });
});

router.get('/metrics/logs', (req: Request, res: Response) => {
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
  const minStatus = req.query.minStatus ? parseInt(req.query.minStatus as string, 10) : undefined;
  const logs = getRecentLogs(limit, minStatus);
  res.json({
    count: logs.length,
    logs
  });
});

export default router;

