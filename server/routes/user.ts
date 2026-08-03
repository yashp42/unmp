import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { db, saveDb } from '../db.js';
import { saveDocument, deleteDocument } from '../firestoreService.js';
import { requireAuth, createSecureToken } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validate.js';
import { userProfileSchema } from '../schemas/index.ts';

const router = Router();

function sanitizeUser(user: any) {
  if (!user) return user;
  const copy = { ...user };
  delete copy.password;
  return copy;
}

// GET /users/me
router.get('/users/me', (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json(sanitizeUser(req.user));
});

// PATCH /users/me
router.patch('/users/me', requireAuth, validateBody(userProfileSchema), (req: Request, res: Response) => {
  const { username, display_name, bio, avatar_url, favorite_genres, patron_album_id } = req.body;
  if (username) req.user!.username = username;
  if (display_name !== undefined) req.user!.display_name = display_name;
  if (bio !== undefined) req.user!.bio = bio;
  if (avatar_url !== undefined) req.user!.avatar_url = avatar_url;
  if (favorite_genres !== undefined) req.user!.favorite_genres = favorite_genres;
  if (patron_album_id !== undefined) req.user!.patron_album_id = patron_album_id;

  saveDb();
  saveDocument('users', req.user!.id, req.user!);
  res.json(sanitizeUser(req.user));
});

// DELETE /users/me/avatar
router.delete('/users/me/avatar', requireAuth, (req: Request, res: Response) => {
  req.user!.avatar_url = '';
  saveDb();
  saveDocument('users', req.user!.id, req.user!);
  res.json({ status: 'ok', avatar_url: '', user: sanitizeUser(req.user) });
});

// POST /users/me/upload-avatar
router.post('/users/me/upload-avatar', requireAuth, (req: Request, res: Response) => {
  const { image_data_url } = req.body;
  if (!image_data_url) return res.status(400).json({ error: 'image_data_url required' });

  req.user!.avatar_url = image_data_url;
  saveDb();
  saveDocument('users', req.user!.id, req.user!);
  res.json({ status: 'ok', avatar_url: image_data_url, user: sanitizeUser(req.user) });
});

// GET /users/me/export-data
router.get('/users/me/export-data', requireAuth, (req: Request, res: Response) => {
  res.json({
    user: sanitizeUser(req.user),
    collections: db.collections.filter((c) => c.user_id === req.user!.id),
    lore: db.lore.filter((l) => l.author?.toLowerCase() === req.user!.handle.toLowerCase()),
    theories: db.theories.filter((t) => t.author?.toLowerCase() === req.user!.handle.toLowerCase()),
    comments: db.comments.filter((c) => c.author_handle?.toLowerCase() === req.user!.handle.toLowerCase())
  });
});


// GET /users/me/tokens
router.get('/users/me/tokens', requireAuth, (req: Request, res: Response) => {
  res.json(req.user!.personal_access_tokens || []);
});

// POST /users/me/tokens
router.post('/users/me/tokens', requireAuth, (req: Request, res: Response) => {
  const { label, name } = req.body;
  const tokenString = `unm_${crypto.randomBytes(24).toString('hex')}`;
  const newToken = {
    id: `pat-${Date.now()}`,
    name: label || name || 'API Token',
    token: tokenString,
    created_at: new Date().toISOString()
  };

  req.user!.personal_access_tokens = [...(req.user!.personal_access_tokens || []), newToken];
  saveDb();
  saveDocument('users', req.user!.id, req.user!);
  createSecureToken(req.user!.id);

  res.json({ token: newToken, full_token: tokenString });
});

// DELETE /users/me/tokens/:tokenId
router.delete('/users/me/tokens/:tokenId', requireAuth, (req: Request, res: Response) => {
  const { tokenId } = req.params;
  const existing = req.user!.personal_access_tokens || [];
  req.user!.personal_access_tokens = existing.filter((t) => t.id !== tokenId);

  saveDb();
  saveDocument('users', req.user!.id, req.user!);
  res.json({ status: 'revoked' });
});

// GET /users/me/saves
router.get('/users/me/saves', requireAuth, (req: Request, res: Response) => {
  const savedAlbumIds = req.user!.saved_album_ids || [];
  const savedTrackIds = req.user!.saved_track_ids || [];

  const saved_albums = db.albums.filter((a) => savedAlbumIds.includes(a.id));
  const saved_tracks = db.tracks.filter((t) => savedTrackIds.includes(t.id));

  res.json({ saved_albums, saved_tracks });
});

// SAVED ALBUMS & TRACKS
const handleSaveAlbum = (req: Request, res: Response) => {
  const { id } = req.params;
  const list = req.user!.saved_album_ids || [];
  const exists = list.includes(id);

  if (exists) {
    req.user!.saved_album_ids = list.filter((aId) => aId !== id);
  } else {
    req.user!.saved_album_ids = [...list, id];
  }

  saveDb();
  saveDocument('users', req.user!.id, req.user!);
  res.json({ saved: !exists, saved_album_ids: req.user!.saved_album_ids });
};

router.post('/saved/albums/:id', requireAuth, handleSaveAlbum);
router.post('/users/me/saves/albums/:id', requireAuth, handleSaveAlbum);

const handleSaveTrack = (req: Request, res: Response) => {
  const { id } = req.params;
  const list = req.user!.saved_track_ids || [];
  const exists = list.includes(id);

  if (exists) {
    req.user!.saved_track_ids = list.filter((tId) => tId !== id);
  } else {
    req.user!.saved_track_ids = [...list, id];
  }

  saveDb();
  saveDocument('users', req.user!.id, req.user!);
  res.json({ saved: !exists, saved_track_ids: req.user!.saved_track_ids });
};

router.post('/saved/tracks/:id', requireAuth, handleSaveTrack);
router.post('/users/me/saves/tracks/:id', requireAuth, handleSaveTrack);

// GET /users/profile/:handle
router.get('/users/profile/:handle', (req: Request, res: Response) => {
  const handleInput = req.params.handle.toLowerCase().replace(/^@/, '');

  const user = db.users.find(
    (u) =>
      u.handle?.toLowerCase().replace(/^@/, '') === handleInput ||
      u.username?.toLowerCase() === handleInput ||
      u.id === req.params.handle
  );

  if (!user) return res.status(404).json({ error: 'Contributor not found' });

  user.cosigned_by_ids = user.cosigned_by_ids || [];
  user.cosigned_user_ids = user.cosigned_user_ids || [];

  const reqUserId = req.user?.id;
  const is_cosigned = reqUserId
    ? (req.user!.cosigned_user_ids || []).includes(user.id) || user.cosigned_by_ids.includes(reqUserId)
    : false;

  const is_owner = reqUserId ? reqUserId === user.id : false;

  const lore_entries = db.lore.filter(
    (l) =>
      (l.creatorId && l.creatorId === user.id) ||
      (l.author_id && l.author_id === user.id) ||
      l.author_handle?.toLowerCase().replace(/^@/, '') === handleInput
  );

  const theories = db.theories.filter(
    (t) =>
      (t.creatorId && t.creatorId === user.id) ||
      (t.author_id && t.author_id === user.id) ||
      t.author_handle?.toLowerCase().replace(/^@/, '') === handleInput
  );

  const collections = db.collections.filter((c) => c.user_id === user.id);

  const total_contributions = lore_entries.length + theories.length;
  const role = user.role || (total_contributions > 0 ? 'curator' : 'listener');
  const rolePrestige = role === 'super_admin' || role === 'admin' ? 35 : role === 'editor' || role === 'moderator' ? 25 : role === 'curator' ? 15 : 0;
  const depth_score = Math.max(
    10,
    rolePrestige + lore_entries.length * 15 + theories.length * 20 + user.cosigned_by_ids.length * 5
  );

  res.json({
    ...user,
    role,
    is_owner,
    is_cosigned,
    cosigns_count: user.cosigned_by_ids.length,
    followers_count: user.cosigned_by_ids.length,
    following_count: user.cosigned_user_ids.length,
    depth_score,
    lore_entries,
    theories,
    collections
  });
});

// --- COLLECTIONS ---
router.get('/collections/mine', requireAuth, (req: Request, res: Response) => {
  const cols = db.collections.filter((c) => c.user_id === req.user!.id);
  res.json(cols);
});

router.get('/collections', (_req: Request, res: Response) => {
  res.json(db.collections);
});

router.post('/collections', requireAuth, (req: Request, res: Response) => {
  const { name, title, description, note, is_public, track_ids, item_ids, cover_image } = req.body;
  const collectionTitle = title || name || 'Untitled Collection';
  if (!collectionTitle) return res.status(400).json({ error: 'Collection title is required' });

  const newCollection = {
    id: `col-${Date.now()}`,
    title: collectionTitle,
    note: note || description || '',
    user_id: req.user!.id,
    user_handle: req.user!.handle,
    is_public: is_public !== undefined ? Boolean(is_public) : true,
    created_at: new Date().toISOString(),
    item_ids: item_ids || track_ids || [],
    cover_image: cover_image || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600'
  };

  db.collections.push(newCollection);
  saveDb();
  saveDocument('collections', newCollection.id, newCollection);

  if (!req.user!.collections) req.user!.collections = [];
  req.user!.collections.push(newCollection);
  saveDb();
  saveDocument('users', req.user!.id, req.user!);

  res.status(201).json(newCollection);
});

router.put('/collections/:id', requireAuth, (req: Request, res: Response) => {
  const col = db.collections.find((c) => c.id === req.params.id);
  if (!col) return res.status(404).json({ error: 'Collection not found' });

  Object.assign(col, req.body);
  saveDb();
  saveDocument('collections', col.id, col);
  res.json(col);
});

router.delete('/collections/:id', requireAuth, (req: Request, res: Response) => {
  const col = db.collections.find((c) => c.id === req.params.id);
  if (!col) return res.status(404).json({ error: 'Collection not found' });

  // Ownership permission check
  if (
    col.user_id &&
    col.user_id !== req.user!.id &&
    (col as any).user_handle !== req.user!.handle &&
    !['admin', 'super_admin'].includes(req.user!.role)
  ) {
    return res.status(403).json({ error: 'Forbidden: You can only delete your own collection.' });
  }

  const index = db.collections.findIndex((c) => c.id === req.params.id);
  if (index !== -1) db.collections.splice(index, 1);

  if (req.user!.collections) {
    req.user!.collections = req.user!.collections.filter((c: any) => c.id !== req.params.id);
    saveDocument('users', req.user!.id, req.user!);
  }

  saveDb();
  deleteDocument('collections', req.params.id);
  res.json({ status: 'deleted', id: req.params.id });
});

// --- CONTRIBUTORS / CURATORS ---
router.get('/contributors', (req: Request, res: Response) => {
  const sortParam = (req.query.sort as string) || 'depth'; // 'depth' | 'contributions' | 'cosigns'

  const curators = db.users.map((u) => {
    u.cosigned_by_ids = u.cosigned_by_ids || [];
    u.cosigned_user_ids = u.cosigned_user_ids || [];

    const handleLower = (u.handle || '').toLowerCase();
    const userId = u.id;

    const reqUserId = req.user?.id;
    const is_cosigned = reqUserId
      ? (req.user!.cosigned_user_ids || []).includes(u.id) || u.cosigned_by_ids.includes(reqUserId)
      : false;

    // Count lore entries created
    const userLore = db.lore.filter((l) =>
      (l.creatorId && l.creatorId === userId) ||
      (l.author_id && l.author_id === userId) ||
      (l.author_handle && l.author_handle.toLowerCase() === handleLower)
    );
    const lore_count = userLore.length;

    // Count theories created
    const userTheories = db.theories.filter((t) =>
      (t.creatorId && t.creatorId === userId) ||
      (t.author_id && t.author_id === userId) ||
      (t.author_handle && t.author_handle.toLowerCase() === handleLower)
    );
    const theory_count = userTheories.length;

    const total_contributions = lore_count + theory_count;

    // Community votes / interactions on user's contributions
    const lore_votes = userLore.reduce((acc, l) => acc + (l.votes || 0), 0);
    const theory_supporters = userTheories.reduce((acc, t) => acc + (t.supporters || 0), 0);

    // Comments received on user's content
    const loreIds = new Set(userLore.map((l) => l.id));
    const theoryIds = new Set(userTheories.map((t) => t.id));
    const comments_received = db.comments.filter(
      (c) =>
        (c.target_type === 'lore' && loreIds.has(c.target_id)) ||
        (c.target_type === 'theory' && theoryIds.has(c.target_id))
    ).length;

    const direct_cosigns = u.cosigned_by_ids.length;
    const total_cosigns = direct_cosigns + lore_votes + theory_supporters;

    // Determine role (auto-promote to Curator if authored content)
    let role = u.role || 'listener';
    if (total_contributions > 0 && role === 'listener') {
      role = 'curator';
      u.role = 'curator';
    }

    // Role prestige bonus
    const rolePrestige = role === 'super_admin' || role === 'admin' ? 35 : role === 'editor' || role === 'moderator' ? 25 : role === 'curator' ? 15 : 0;

    // Trustworthiness / Depth Score calculation formula
    const depth_score = Math.max(
      10,
      rolePrestige +
        lore_count * 15 +
        theory_count * 20 +
        total_cosigns * 5 +
        comments_received * 3
    );

    const scenes = u.favorite_genres && u.favorite_genres.length > 0 ? u.favorite_genres : ['Alternative R&B', 'Sound Design', 'Archival Lore'];

    return {
      id: u.id,
      name: u.display_name || u.username || u.handle,
      handle: u.handle,
      role,
      bio: u.bio || 'Curator archiving musical lore and close reading theories.',
      avatar_url: u.avatar_url || '',
      lore_count,
      theory_count,
      total_contributions,
      cosigns_count: total_cosigns,
      followers_count: u.cosigned_by_ids.length,
      following_count: u.cosigned_user_ids.length,
      is_cosigned,
      comments_received,
      depth_score,
      scenes,
      badges: u.badges || (role === 'admin' || role === 'super_admin' ? ['Master Archivist', 'Founder'] : ['Curator', 'Lore Analyst'])
    };
  });

  // Sort curators sequence
  curators.sort((a, b) => {
    if (sortParam === 'contributions') {
      return b.total_contributions - a.total_contributions || b.depth_score - a.depth_score;
    }
    if (sortParam === 'cosigns') {
      return b.cosigns_count - a.cosigns_count || b.depth_score - a.depth_score;
    }
    // Default: Trustworthiness & Depth Score descending
    return b.depth_score - a.depth_score || b.total_contributions - a.total_contributions;
  });

  res.json(curators);
});

router.post('/contributors/:idOrHandle/cosign', requireAuth, (req: Request, res: Response) => {
  const targetUser = db.users.find(
    (u) =>
      u.id === req.params.idOrHandle ||
      u.handle?.toLowerCase().replace(/^@/, '') === req.params.idOrHandle.toLowerCase().replace(/^@/, '')
  );
  if (!targetUser) return res.status(404).json({ error: 'Curator not found' });

  if (req.user!.id === targetUser.id) {
    return res.status(400).json({ error: 'You cannot cosign your own profile.' });
  }

  req.user!.cosigned_user_ids = req.user!.cosigned_user_ids || [];
  targetUser.cosigned_by_ids = targetUser.cosigned_by_ids || [];

  const reqUserId = req.user!.id;
  const targetUserId = targetUser.id;

  const alreadyCosigned =
    req.user!.cosigned_user_ids.includes(targetUserId) ||
    targetUser.cosigned_by_ids.includes(reqUserId);

  let is_cosigned = false;

  if (alreadyCosigned) {
    // TOGGLE OFF: Un-cosign / Unfollow
    req.user!.cosigned_user_ids = req.user!.cosigned_user_ids.filter((id) => id !== targetUserId);
    targetUser.cosigned_by_ids = targetUser.cosigned_by_ids.filter((id) => id !== reqUserId);
    targetUser.cosigns_count = Math.max(0, targetUser.cosigned_by_ids.length);
    is_cosigned = false;
  } else {
    // TOGGLE ON: Cosign / Follow
    if (!req.user!.cosigned_user_ids.includes(targetUserId)) {
      req.user!.cosigned_user_ids.push(targetUserId);
    }
    if (!targetUser.cosigned_by_ids.includes(reqUserId)) {
      targetUser.cosigned_by_ids.push(reqUserId);
    }
    targetUser.cosigns_count = targetUser.cosigned_by_ids.length;
    is_cosigned = true;
  }

  saveDb();
  saveDocument('users', req.user!.id, req.user!);
  saveDocument('users', targetUser.id, targetUser);

  // Recalculate depth score for target user
  const handleLower = (targetUser.handle || '').toLowerCase();
  const lore_count = db.lore.filter(
    (l) =>
      (l.creatorId && l.creatorId === targetUserId) ||
      (l.author_id && l.author_id === targetUserId) ||
      (l.author_handle && l.author_handle.toLowerCase() === handleLower)
  ).length;

  const theory_count = db.theories.filter(
    (t) =>
      (t.creatorId && t.creatorId === targetUserId) ||
      (t.author_id && t.author_id === targetUserId) ||
      (t.author_handle && t.author_handle.toLowerCase() === handleLower)
  ).length;

  const role = targetUser.role || 'listener';
  const rolePrestige =
    role === 'super_admin' || role === 'admin'
      ? 35
      : role === 'editor' || role === 'moderator'
      ? 25
      : role === 'curator'
      ? 15
      : 0;

  const total_cosigns = targetUser.cosigned_by_ids.length;
  const depth_score = Math.max(
    10,
    rolePrestige + lore_count * 15 + theory_count * 20 + total_cosigns * 5
  );

  res.json({
    is_cosigned,
    cosigns_count: total_cosigns,
    followers_count: targetUser.cosigned_by_ids.length,
    following_count: (targetUser.cosigned_user_ids || []).length,
    depth_score
  });
});

router.put('/contributors/:id', requireAuth, (req: Request, res: Response) => {
  const user = db.users.find((u) => u.id === req.params.id || u.handle === req.params.id);
  if (!user) return res.status(404).json({ error: 'Contributor not found' });
  if (req.user!.id !== user.id && !['admin', 'super_admin'].includes(req.user!.role)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  Object.assign(user, req.body);
  saveDb();
  saveDocument('users', user.id, user);
  res.json(sanitizeUser(user));
});

router.delete('/contributors/:id', requireAuth, (req: Request, res: Response) => {
  const user = db.users.find((u) => u.id === req.params.id || u.handle === req.params.id);
  if (!user) return res.status(404).json({ error: 'Contributor not found' });
  if (req.user!.id !== user.id && !['admin', 'super_admin'].includes(req.user!.role)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const index = db.users.findIndex((u) => u.id === user.id);
  if (index !== -1) db.users.splice(index, 1);
  saveDb();
  deleteDocument('users', user.id);
  res.json({ status: 'deleted', id: user.id });
});

// --- FELT STATES / VIBES ---
router.get('/vibes', (_req: Request, res: Response) => {
  res.json(db.felt_states);
});

router.get('/vibes/:id', (req: Request, res: Response) => {
  const vibe = db.felt_states.find((f: any) => f.id === req.params.id);
  if (!vibe) return res.status(404).json({ error: 'Vibe not found' });
  res.json(vibe);
});

// --- BADGES ---
router.get('/badges', (_req: Request, res: Response) => {
  res.json([
    { id: 'b1', name: 'Tape Master', description: 'Cataloged 10+ rare bootlegs', icon: 'cassette' },
    { id: 'b2', name: 'Cryptographer', description: 'Solved a cryptic theory puzzle', icon: 'key' },
    { id: 'b3', name: 'Genealogist', description: 'Mapped 5 sample connections', icon: 'git-merge' }
  ]);
});

export default router;
