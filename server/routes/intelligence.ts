import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  logBehaviorEvent,
  generatePersonalizedFeed,
  validatePasswordStrength,
  exportUserData,
  deleteUserDataAndForget,
  updateUserTasteGraph
} from '../services/intelligenceService.js';
import { db, saveDb } from '../db.js';
import { saveDocument } from '../firestoreService.js';
import type { User } from '../../src/types.js';

const router = Router();

// POST /api/intelligence/event - Log behavior event
router.post('/event', (req: Request, res: Response) => {
  const userId = req.user ? req.user.id : (req.body.userId || 'guest');
  const { eventType, entityType, entityId, metadata } = req.body;

  if (!eventType) {
    return res.status(400).json({ error: 'eventType is required' });
  }

  const event = logBehaviorEvent(userId, eventType, entityType, entityId, metadata);
  res.status(201).json({ status: 'logged', event });
});

// GET /api/intelligence/feed - Get personalized ETU/NTU feed
router.get('/feed', (req: Request, res: Response) => {
  const feed = generatePersonalizedFeed(req.user || null);
  res.json(feed);
});

// GET /api/intelligence/taste-graph - Get living taste graph & scores
router.get('/taste-graph', requireAuth, (req: Request, res: Response) => {
  updateUserTasteGraph(req.user!.id);
  res.json({
    user_id: req.user!.id,
    taste_graph: req.user!.taste_graph
  });
});

// POST /api/intelligence/calibrate - Cold-start Taste Calibration Wizard
router.post('/calibrate', requireAuth, (req: Request, res: Response) => {
  const { genres, artist_ids, patron_album_id } = req.body;
  const user = req.user!;

  user.favorite_genres = Array.isArray(genres) ? genres : user.favorite_genres || [];
  user.favorite_artist_ids = Array.isArray(artist_ids) ? artist_ids : user.favorite_artist_ids || [];
  if (patron_album_id) {
    user.patron_album_id = patron_album_id;
  }

  // Boost taste graph affinities
  const tg = user.taste_graph || {
    genre_affinities: {},
    artist_affinities: {},
    universe_affinities: {},
    felt_state_affinities: {},
    exploration_score: 60,
    curiosity_score: 60,
    diversity_score: 60,
    loyalty_score: 60,
    trend_adoption_score: 60,
    last_updated: new Date().toISOString()
  };

  for (const g of user.favorite_genres) {
    tg.genre_affinities[g] = 0.9;
  }
  for (const artId of user.favorite_artist_ids) {
    tg.artist_affinities[artId] = 0.95;
  }
  if (patron_album_id) {
    tg.universe_affinities[patron_album_id] = 1.0;
  }

  user.taste_graph = tg;
  saveDb();
  saveDocument('users', user.id, user);

  res.json({ status: 'calibrated', user, taste_graph: tg });
});

// POST /api/user/password-check - Password policy evaluation
router.post('/password-check', (req: Request, res: Response) => {
  const { password } = req.body;
  if (typeof password !== 'string') {
    return res.status(400).json({ error: 'Password field must be a string' });
  }

  const result = validatePasswordStrength(password);
  res.json(result);
});

// GET /api/user/sessions - Device management list
router.get('/sessions', requireAuth, (req: Request, res: Response) => {
  const user = req.user!;
  const sessions = user.device_sessions || [
    {
      id: `sess-curr-${Date.now()}`,
      user_id: user.id,
      device_name: 'Primary Workstation',
      browser: 'Chrome 125.0',
      os: 'macOS / Linux Container',
      ip_address: '127.0.0.1 (Secure Applet proxy)',
      created_at: user.created_at,
      last_active_at: new Date().toISOString(),
      is_current: true
    }
  ];

  res.json({ sessions });
});

// DELETE /api/user/sessions/:id - Revoke specific device session
router.delete('/sessions/:id', requireAuth, (req: Request, res: Response) => {
  const user = req.user!;
  const { id } = req.params;

  if (user.device_sessions) {
    user.device_sessions = user.device_sessions.filter((s) => s.id !== id);
    saveDb();
    saveDocument('users', user.id, user);
  }

  res.json({ status: 'revoked', session_id: id });
});

// POST /api/user/sessions/revoke-others - Revoke all other device sessions
router.post('/sessions/revoke-others', requireAuth, (req: Request, res: Response) => {
  const user = req.user!;
  if (user.device_sessions) {
    user.device_sessions = user.device_sessions.filter((s) => s.is_current);
    saveDb();
    saveDocument('users', user.id, user);
  }

  res.json({ status: 'all_other_sessions_revoked' });
});

// POST /api/user/privacy/export - GDPR Data Export
router.post('/privacy/export', requireAuth, (req: Request, res: Response) => {
  try {
    const exportData = exportUserData(req.user!.id);
    res.json(exportData);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Export failed' });
  }
});

// DELETE /api/user/privacy/forget - GDPR Right to be Forgotten
router.delete('/privacy/forget', requireAuth, (req: Request, res: Response) => {
  const userId = req.user!.id;
  deleteUserDataAndForget(userId);

  res.clearCookie('session_token');
  res.json({ status: 'account_deleted_and_purged', message: 'User record and associated data permanently purged.' });
});

export default router;
