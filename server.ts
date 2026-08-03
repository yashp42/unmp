import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

import { initFirestore, syncFromFirestore } from './server/firestoreService.js';
import { ensureCatalogHydrated, hydrateGlobalCatalogFromCharts } from './server/services/catalogIngestionService.js';
import { runFirestoreSchemaMigration } from './server/services/migrationService.js';
import { enrichAllArtistsIfNeeded } from './server/services/artistEnrichmentService.js';
import { authSessionMiddleware } from './server/middleware/authMiddleware.js';
import { apiRateLimiter, authRateLimiter } from './server/middleware/rateLimiter.js';
import { requestLoggerMiddleware } from './server/middleware/loggerMiddleware.js';
import { globalErrorHandler } from './server/middleware/errorHandler.js';

import authRouter from './server/routes/auth.js';
import catalogRouter from './server/routes/catalog.js';
import loreRouter from './server/routes/lore.js';
import userRouter from './server/routes/user.js';
import adminRouter from './server/routes/admin.js';
import ingestionRouter from './server/routes/ingestion.js';
import editorialRouter from './server/routes/editorial.js';
import graphRouter from './server/graph/adminGraphController.js';
import notificationsRouter from './server/routes/notifications.js';
import moderationRouter from './server/routes/moderation.js';
import aiRouter from './server/routes/ai.js';
import healthRouter from './server/routes/health.js';
import intelligenceRouter from './server/routes/intelligence.js';
import exploreRouter from './server/routes/explore.js';
import cipRouter from './server/routes/cip.js';
import spotifyRouter from './server/routes/spotify.js';
import archiveOperationsRouter from './server/routes/archiveOperations.js';

dotenv.config();

const rootDir = process.cwd();
const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Trust reverse proxy (Nginx / Cloud Run) for accurate client IP identification in express-rate-limit
app.set('trust proxy', 1);

// Security Headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: false, // Vite inline dev assets and image loading allowed
    crossOriginEmbedderPolicy: false
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Attach Request Logger & Correlation ID Middleware
app.use(requestLoggerMiddleware);

// Attach Auth Session Middleware globally
app.use(authSessionMiddleware);

// Static uploads directory fallback
app.use('/uploads', express.static(path.join(rootDir, 'public/uploads')));

// Health check endpoint
app.use('/api', healthRouter);

// Rate-limited domain routes
app.use('/api/auth', authRateLimiter, authRouter);
app.use('/api/ai', aiRouter);
app.use('/api/admin', apiRateLimiter, adminRouter);
app.use('/api/admin', apiRateLimiter, ingestionRouter);
app.use('/api/admin', apiRateLimiter, editorialRouter);
app.use('/api/admin', apiRateLimiter, graphRouter);
app.use('/api/admin', apiRateLimiter, moderationRouter);
app.use('/api', apiRateLimiter, notificationsRouter);
app.use('/api', apiRateLimiter, moderationRouter);
app.use('/api/intelligence', apiRateLimiter, intelligenceRouter);
app.use('/api/user', apiRateLimiter, intelligenceRouter);
app.use('/api/explore', apiRateLimiter, exploreRouter);
app.use('/api/cip', apiRateLimiter, cipRouter);
app.use('/api/spotify', apiRateLimiter, spotifyRouter);
app.use('/api/archive-operations', apiRateLimiter, archiveOperationsRouter);
app.use('/api', apiRateLimiter, catalogRouter);
app.use('/api', apiRateLimiter, loreRouter);
app.use('/api', apiRateLimiter, userRouter);

// 404 JSON fallback for unmatched /api routes
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Global Error Handler Middleware
app.use(globalErrorHandler);

// Start Server & Vite Dev/Production Fallback
async function startServer() {
  initFirestore();

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(rootDir, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SERVER] Running at http://0.0.0.0:${PORT}`);
  });

  // Perform Firestore sync and catalog hydration asynchronously in background
  syncFromFirestore()
    .then(() => ensureCatalogHydrated())
    .then(() => runFirestoreSchemaMigration())
    .then(() => enrichAllArtistsIfNeeded())
    .catch((err) => console.error('[BACKGROUND INIT ERROR]', err));

  setInterval(() => {
    hydrateGlobalCatalogFromCharts().catch((err) => console.error('[BACKGROUND CHART HYDRATION ERROR]', err));
  }, 30 * 60 * 1000);
}

startServer();
