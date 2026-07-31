import { Router, Request, Response } from 'express';
import { db, saveDb } from '../db.js';
import { saveDocument, deleteDocument } from '../firestoreService.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validate.js';
import { adminUserRoleSchema } from '../schemas/index.ts';

const router = Router();

// Protect all admin endpoints with requireAuth and requireAdmin
router.use(requireAuth, requireAdmin);

// GET /api/admin/overview
router.get('/overview', (_req: Request, res: Response) => {
  res.json({
    total_users: db.users.length,
    total_artists: db.artists.length,
    total_albums: db.albums.length,
    total_tracks: db.tracks.length,
    total_lore: db.lore.length,
    total_theories: db.theories.length,
    total_comments: db.comments.length
  });
});

// GET /api/admin/users
router.get('/users', (_req: Request, res: Response) => {
  res.json(db.users.map((u) => ({
    id: u.id,
    email: u.email,
    username: u.username,
    handle: u.handle,
    role: u.role,
    created_at: u.created_at
  })));
});

// PUT /api/admin/users/role
router.put('/users/role', validateBody(adminUserRoleSchema), (req: Request, res: Response) => {
  const { userId, role } = req.body;
  const user = db.users.find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.role = role;
  saveDb();
  saveDocument('users', user.id, user);

  res.json({ status: 'updated', user: { id: user.id, username: user.username, role: user.role } });
});

// Helper to get collection array by resource name
function getResourceArray(resource: string): any[] | null {
  switch (resource.toLowerCase()) {
    case 'artists':
      return db.artists;
    case 'albums':
      return db.albums;
    case 'tracks':
      return db.tracks;
    case 'lore':
      return db.lore;
    case 'theories':
      return db.theories;
    case 'relationships':
    case 'edges':
    case 'connections':
      return db.connectionsEdges;
    case 'users':
      return db.users;
    case 'comments':
      return db.comments;
    case 'collections':
      return db.collections;
    case 'citations':
      return db.citations;
    case 'pending-reviews':
    case 'pending_reviews':
    case 'suggestions':
      return db.pendingReviews;
    case 'reports':
    case 'moderation':
      return db.contentReports;
    default:
      return null;
  }
}

// GET /api/admin/:resource
router.get('/:resource', (req: Request, res: Response) => {
  if (req.params.resource === 'overview') {
    return res.json({
      total_users: db.users.length,
      total_artists: db.artists.length,
      total_albums: db.albums.length,
      total_tracks: db.tracks.length,
      total_lore: db.lore.length,
      total_theories: db.theories.length,
      total_comments: db.comments.length
    });
  }

  const arr = getResourceArray(req.params.resource);
  if (!arr) return res.status(404).json({ error: `Unknown resource: ${req.params.resource}` });
  res.json(arr);
});

// POST /api/admin/:resource
router.post('/:resource', (req: Request, res: Response) => {
  const arr = getResourceArray(req.params.resource);
  if (!arr) return res.status(404).json({ error: `Unknown resource: ${req.params.resource}` });

  const newItem = {
    id: req.body.id || `${req.params.resource.slice(0, 3)}-${Date.now()}`,
    ...req.body
  };

  arr.push(newItem);
  saveDb();
  saveDocument(req.params.resource, newItem.id, newItem);
  res.status(201).json(newItem);
});

// PUT /api/admin/:resource/:id
router.put('/:resource/:id', (req: Request, res: Response) => {
  const arr = getResourceArray(req.params.resource);
  if (!arr) return res.status(404).json({ error: `Unknown resource: ${req.params.resource}` });

  const item = arr.find((i: any) => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  Object.assign(item, req.body);
  saveDb();
  saveDocument(req.params.resource, item.id, item);
  res.json(item);
});

// DELETE /api/admin/:resource/:id
router.delete('/:resource/:id', (req: Request, res: Response) => {
  const arr = getResourceArray(req.params.resource);
  if (!arr) return res.status(404).json({ error: `Unknown resource: ${req.params.resource}` });

  const index = arr.findIndex((i: any) => i.id === req.params.id);
  if (index !== -1) arr.splice(index, 1);
  saveDb();
  deleteDocument(req.params.resource, req.params.id);
  res.json({ status: 'deleted', id: req.params.id });
});

// POST /api/admin/import-batch
router.post('/import-batch', (req: Request, res: Response) => {
  const items = req.body.items || [];
  if (!Array.isArray(items)) return res.status(400).json({ error: 'Items must be an array' });

  let importedCount = 0;
  for (const item of items) {
    if (item.type === 'artist' || item.name) {
      const newArtist = {
        id: item.id || `art-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: item.name || item.title || 'Untitled Artist',
        scene: item.scene || 'Underground',
        era: item.era || '2020s',
        tagline: item.tagline || 'Cataloged in Unmapped',
        bio: item.bio || '',
        image_url: item.image_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600'
      };
      db.artists.push(newArtist);
      importedCount++;
    } else if (item.type === 'album' || item.album_title) {
      const newAlbum = {
        id: item.id || `alb-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title: item.title || item.album_title || 'Untitled Album',
        artist_id: item.artist_id || 'art-unknown',
        artist_name: item.artist_name || 'Various Artists',
        year: item.year || 2024,
        universe_tagline: item.universe_tagline || 'Imported Release',
        color: item.color || '#CCFF00',
        motifs: item.motifs || ['Archive'],
        tracks: item.tracks || [],
        cover_art_url: item.cover_art_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600'
      };
      db.albums.push(newAlbum);
      importedCount++;
    } else if (item.type === 'track' || item.track_title) {
      const newTrack = {
        id: item.id || `trk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title: item.title || item.track_title || 'Untitled Track',
        artist_id: item.artist_id || 'art-unknown',
        artist_name: item.artist_name || 'Unknown Artist',
        album_id: item.album_id || 'alb-unknown',
        duration: item.duration || '3:30',
        duration_seconds: item.duration_seconds || 210,
        lore_count: 0
      };
      db.tracks.push(newTrack);
      importedCount++;
    }
  }

  saveDb();
  res.status(201).json({ status: 'success', imported: importedCount });
});

// GET /api/admin/pending-reviews
router.get('/pending-reviews', (_req: Request, res: Response) => {
  res.json(db.pendingReviews || []);
});

// PUT /api/admin/pending-reviews/:id
router.put('/pending-reviews/:id', (req: Request, res: Response) => {
  const item = (db.pendingReviews || []).find((p: any) => p.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Pending review not found' });

  const { status, reason } = req.body;
  if (status) item.status = status;
  if (reason) item.reason = reason;

  saveDb();
  res.json(item);
});

// GET /api/admin/reports
router.get('/reports', (_req: Request, res: Response) => {
  res.json(db.contentReports || []);
});

// PUT /api/admin/reports/:id
router.put('/reports/:id', (req: Request, res: Response) => {
  const report = (db.contentReports || []).find((r: any) => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found' });

  const { status, soft_deleted } = req.body;
  if (status) report.status = status;
  if (typeof soft_deleted === 'boolean') report.soft_deleted = soft_deleted;

  saveDb();
  res.json(report);
});

export default router;
