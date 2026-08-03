import { Router, Request, Response } from 'express';
import { db, saveDb } from '../db.js';
import { saveDocument, deleteDocument } from '../firestoreService.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validate.js';
import { createLoreSchema, createTheorySchema, createCommentSchema, connectionEdgeSchema } from '../schemas/index.ts';
import { calculateSongSimilarityRadar } from '../services/similarityEngine.js';
import { expandConstellationGraph } from '../services/graphEngine.js';

const router = Router();

function canEditOrDelete(user: any, doc: any): boolean {
  if (!user) return false;
  if (['admin', 'super_admin', 'editor', 'moderator'].includes(user.role)) return true;
  const userId = user.id;

  const docCreatorId = doc.creatorId || doc.author_id || doc.user_id;
  if (userId && docCreatorId && userId === docCreatorId) return true;

  const userHandle = (user.handle || '').toLowerCase();
  const docAuthorHandle = (doc.author_handle || doc.author || '').toLowerCase();
  if (userHandle && docAuthorHandle && userHandle === docAuthorHandle) return true;
  return false;
}

// GET /lore
router.get('/lore', (req: Request, res: Response) => {
  const { album_id, track_id, depth, q, limit: limitRaw, offset: offsetRaw, paginated } = req.query;
  let result = [...db.lore];
  if (album_id) result = result.filter((l) => l.album_id === album_id);
  if (track_id) result = result.filter((l) => l.track_id === track_id);
  if (depth) result = result.filter((l) => l.depth === depth);

  if (q) {
    const qLower = String(q).toLowerCase().trim();
    result = result.filter((l) => l.title?.toLowerCase().includes(qLower) || l.excerpt?.toLowerCase().includes(qLower) || l.body?.toLowerCase().includes(qLower) || l.author?.toLowerCase().includes(qLower));
  }

  const reqUserId = req.user?.id;

  // Enhance with is_cosigned for current user
  const mapped = result.map((l) => {
    const votedIds: string[] = (l as any).voted_by_ids || [];
    const is_cosigned = reqUserId ? votedIds.includes(reqUserId) : false;
    return {
      ...l,
      is_cosigned,
      votes: l.votes || votedIds.length || 0
    };
  });

  // Ranking logic: votes descending, then latest first
  mapped.sort((a, b) => {
    if (b.votes !== a.votes) return b.votes - a.votes;
    const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
    return timeB - timeA;
  });

  const limitParam = limitRaw ? parseInt(limitRaw as string) : undefined;
  const offsetParam = offsetRaw ? parseInt(offsetRaw as string) : undefined;
  const total = mapped.length;
  const isPaginatedRequest = limitParam !== undefined || offsetParam !== undefined || paginated === 'true';

  if (isPaginatedRequest) {
    const limit = Math.min(Math.max(limitParam || 50, 1), 500);
    const offset = Math.max(offsetParam || 0, 0);
    const paginatedItems = mapped.slice(offset, offset + limit);
    return res.json({
      items: paginatedItems,
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    });
  }

  res.json(mapped);
});

router.get('/lore/:id', (req: Request, res: Response) => {
  const entry = db.lore.find((l) => l.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Lore entry not found' });

  const comments = db.comments.filter((c) => c.target_type === 'lore' && c.target_id === entry.id);
  const reqUserId = req.user?.id;
  const votedIds: string[] = (entry as any).voted_by_ids || [];
  const is_cosigned = reqUserId ? votedIds.includes(reqUserId) : false;

  res.json({
    ...entry,
    votes: entry.votes || votedIds.length || 0,
    is_cosigned,
    comments
  });
});

router.post('/lore', requireAuth, validateBody(createLoreSchema), (req: Request, res: Response) => {
  const { title, depth, excerpt, body, album_id, track_id } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  // Auto-promote author to Curator if currently Listener
  if (!req.user!.role || req.user!.role === 'listener') {
    req.user!.role = 'curator';
    const uInDb = db.users.find((u) => u.id === req.user!.id);
    if (uInDb) {
      uInDb.role = 'curator';
      saveDocument('users', uInDb.id, uInDb);
    }
  }

  const newLore = {
    id: `lore-${Date.now()}`,
    title,
    author: req.user!.display_name || req.user!.handle,
    author_handle: req.user!.handle,
    author_id: req.user!.id,
    creatorId: req.user!.id,
    author_role: req.user!.role || 'curator',
    depth: depth || 'community',
    excerpt: excerpt || (body ? body.slice(0, 140) + '...' : ''),
    body: body || '',
    album_id: album_id || undefined,
    track_id: track_id || undefined,
    votes: 1,
    comments: 0,
    created_at: new Date().toISOString()
  };

  db.lore.unshift(newLore);
  saveDb();
  saveDocument('lore', newLore.id, newLore);
  res.status(201).json(newLore);
});

router.put('/lore/:id', requireAuth, (req: Request, res: Response) => {
  const entry = db.lore.find((l) => l.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Lore entry not found' });

  if (!canEditOrDelete(req.user, entry)) {
    return res.status(403).json({ error: 'Forbidden: You can only edit or delete your own lore entry.' });
  }

  const { title, body, excerpt, depth } = req.body;
  if (title) entry.title = title;
  if (body !== undefined) {
    entry.body = body;
    if (!excerpt) entry.excerpt = body.slice(0, 140) + '...';
  }
  if (excerpt) entry.excerpt = excerpt;
  if (depth) entry.depth = depth;

  saveDb();
  saveDocument('lore', entry.id, entry);
  res.json(entry);
});

router.delete('/lore/:id', requireAuth, (req: Request, res: Response) => {
  const entry = db.lore.find((l) => l.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Lore entry not found' });

  if (!canEditOrDelete(req.user, entry)) {
    return res.status(403).json({ error: 'Forbidden: You can only edit or delete your own lore entry.' });
  }

  const index = db.lore.findIndex((l) => l.id === req.params.id);
  if (index !== -1) db.lore.splice(index, 1);
  saveDb();
  deleteDocument('lore', req.params.id);
  res.json({ status: 'deleted', id: req.params.id });
});

const handleVoteLore = (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required to cosign lore.' });
  }
  const entry = db.lore.find((l) => l.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Lore entry not found' });

  const userId = req.user.id;
  let votedIds: string[] = (entry as any).voted_by_ids || [];
  let is_cosigned = false;

  if (votedIds.includes(userId)) {
    // Toggle OFF: un-cosign
    votedIds = votedIds.filter((id) => id !== userId);
    is_cosigned = false;
  } else {
    // Toggle ON: cosign
    votedIds.push(userId);
    is_cosigned = true;
  }

  (entry as any).voted_by_ids = votedIds;
  entry.votes = votedIds.length;

  saveDb();
  saveDocument('lore', entry.id, entry);
  res.json({ votes: entry.votes, upvotes: entry.votes, downvotes: 0, is_cosigned });
};

router.post('/lore/:id/vote', requireAuth, handleVoteLore);
router.post('/lore/:id/upvote', requireAuth, handleVoteLore);

router.post('/lore/:id/consensus', requireAuth, (req: Request, res: Response) => {
  const entry = db.lore.find((l) => l.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Lore entry not found' });

  const userId = req.user!.id;
  const reaction = req.body.reaction as 'mind_blown' | 'verified' | 'disputed';
  if (!['mind_blown', 'verified', 'disputed'].includes(reaction)) {
    return res.status(400).json({ error: 'Invalid reaction type' });
  }

  const consensusMap: Record<string, 'mind_blown' | 'verified' | 'disputed'> = (entry as any).consensus_map || {};
  let userChoice: 'mind_blown' | 'verified' | 'disputed' | null = null;

  if (consensusMap[userId] === reaction) {
    delete consensusMap[userId];
    userChoice = null;
  } else {
    consensusMap[userId] = reaction;
    userChoice = reaction;
  }

  (entry as any).consensus_map = consensusMap;

  // Recalculate stats
  const stats = { mind_blown: 12, verified: 48, disputed: 4 };
  Object.values(consensusMap).forEach((r) => {
    if (r === 'mind_blown') stats.mind_blown++;
    if (r === 'verified') stats.verified++;
    if (r === 'disputed') stats.disputed++;
  });

  (entry as any).consensus_stats = stats;
  saveDb();
  saveDocument('lore', entry.id, entry);

  res.json({ consensus_stats: stats, user_consensus: userChoice });
});

// --- THEORIES ---
router.get('/theories', (req: Request, res: Response) => {
  const { album_id, track_id, q, limit: limitRaw, offset: offsetRaw, paginated } = req.query;
  let result = [...db.theories];
  if (album_id) result = result.filter((t) => t.album_id === album_id);
  if (track_id) result = result.filter((t) => t.track_id === track_id);

  if (q) {
    const qLower = String(q).toLowerCase().trim();
    result = result.filter((t) => t.title?.toLowerCase().includes(qLower) || t.abstract?.toLowerCase().includes(qLower) || t.author?.toLowerCase().includes(qLower));
  }

  const reqUserId = req.user?.id;

  const mapped = result.map((t) => {
    const supportersList: string[] = (t as any).supported_by_ids || [];
    const challengersList: string[] = (t as any).challenged_by_ids || [];
    let user_vote: 'support' | 'challenge' | null = null;
    if (reqUserId) {
      if (supportersList.includes(reqUserId)) user_vote = 'support';
      else if (challengersList.includes(reqUserId)) user_vote = 'challenge';
    }
    return {
      ...t,
      supporters: t.supporters || supportersList.length || 0,
      challengers: t.challengers || challengersList.length || 0,
      user_vote
    };
  });

  // Ranking formula: net score (supporters - challengers) descending, then created_at
  mapped.sort((a, b) => {
    const netA = (a.supporters || 0) - (a.challengers || 0);
    const netB = (b.supporters || 0) - (b.challengers || 0);
    if (netB !== netA) return netB - netA;
    const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
    return timeB - timeA;
  });

  const limitParam = limitRaw ? parseInt(limitRaw as string) : undefined;
  const offsetParam = offsetRaw ? parseInt(offsetRaw as string) : undefined;
  const total = mapped.length;
  const isPaginatedRequest = limitParam !== undefined || offsetParam !== undefined || paginated === 'true';

  if (isPaginatedRequest) {
    const limit = Math.min(Math.max(limitParam || 50, 1), 500);
    const offset = Math.max(offsetParam || 0, 0);
    const paginatedItems = mapped.slice(offset, offset + limit);
    return res.json({
      items: paginatedItems,
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    });
  }

  res.json(mapped);
});

router.get('/theories/:id', (req: Request, res: Response) => {
  const theory = db.theories.find((t) => t.id === req.params.id);
  if (!theory) return res.status(404).json({ error: 'Theory not found' });

  const comments = db.comments.filter((c) => c.target_type === 'theory' && c.target_id === theory.id);
  const reqUserId = req.user?.id;
  const supportersList: string[] = (theory as any).supported_by_ids || [];
  const challengersList: string[] = (theory as any).challenged_by_ids || [];

  let user_vote: 'support' | 'challenge' | null = null;
  if (reqUserId) {
    if (supportersList.includes(reqUserId)) user_vote = 'support';
    else if (challengersList.includes(reqUserId)) user_vote = 'challenge';
  }

  res.json({
    ...theory,
    supporters: theory.supporters || supportersList.length || 0,
    challengers: theory.challengers || challengersList.length || 0,
    user_vote,
    comments
  });
});

router.post('/theories', requireAuth, validateBody(createTheorySchema), (req: Request, res: Response) => {
  const { title, abstract, stance, citations, album_id, track_id } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  // Auto-promote author to Curator if currently Listener
  if (!req.user!.role || req.user!.role === 'listener') {
    req.user!.role = 'curator';
    const uInDb = db.users.find((u) => u.id === req.user!.id);
    if (uInDb) {
      uInDb.role = 'curator';
      saveDocument('users', uInDb.id, uInDb);
    }
  }

  const newTheory = {
    id: `th-${Date.now()}`,
    title,
    stance: stance || 'close reading',
    abstract: abstract || '',
    author: req.user!.display_name || req.user!.handle,
    author_handle: req.user!.handle,
    author_id: req.user!.id,
    creatorId: req.user!.id,
    citations: citations || [],
    supporters: 1,
    challengers: 0,
    replies: 0,
    album_id: album_id || undefined,
    track_id: track_id || undefined,
    created_at: new Date().toISOString()
  };

  db.theories.unshift(newTheory);
  saveDb();
  saveDocument('theories', newTheory.id, newTheory);
  res.status(201).json(newTheory);
});

router.put('/theories/:id', requireAuth, (req: Request, res: Response) => {
  const theory = db.theories.find((t) => t.id === req.params.id);
  if (!theory) return res.status(404).json({ error: 'Theory not found' });

  if (!canEditOrDelete(req.user, theory)) {
    return res.status(403).json({ error: 'Forbidden: You can only edit or delete your own theory.' });
  }

  const { title, abstract, stance, citations } = req.body;
  if (title) theory.title = title;
  if (abstract !== undefined) theory.abstract = abstract;
  if (stance) theory.stance = stance;
  if (citations) theory.citations = citations;

  saveDb();
  saveDocument('theories', theory.id, theory);
  res.json(theory);
});

router.delete('/theories/:id', requireAuth, (req: Request, res: Response) => {
  const theory = db.theories.find((t) => t.id === req.params.id);
  if (!theory) return res.status(404).json({ error: 'Theory not found' });

  if (!canEditOrDelete(req.user, theory)) {
    return res.status(403).json({ error: 'Forbidden: You can only edit or delete your own theory.' });
  }

  const index = db.theories.findIndex((t) => t.id === req.params.id);
  if (index !== -1) db.theories.splice(index, 1);
  saveDb();
  deleteDocument('theories', req.params.id);
  res.json({ status: 'deleted', id: req.params.id });
});

const handleVoteTheory = (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required to vote on theory.' });
  }
  const theory = db.theories.find((t) => t.id === req.params.id);
  if (!theory) return res.status(404).json({ error: 'Theory not found' });

  const userId = req.user.id;
  const type = req.body.type || 'support';

  let supportersList: string[] = (theory as any).supported_by_ids || [];
  let challengersList: string[] = (theory as any).challenged_by_ids || [];
  let user_vote: 'support' | 'challenge' | null = null;

  if (type === 'challenge') {
    if (challengersList.includes(userId)) {
      // Toggle OFF challenge
      challengersList = challengersList.filter((id) => id !== userId);
      user_vote = null;
    } else {
      // Switch or set challenge
      supportersList = supportersList.filter((id) => id !== userId);
      if (!challengersList.includes(userId)) challengersList.push(userId);
      user_vote = 'challenge';
    }
  } else {
    if (supportersList.includes(userId)) {
      // Toggle OFF support
      supportersList = supportersList.filter((id) => id !== userId);
      user_vote = null;
    } else {
      // Switch or set support
      challengersList = challengersList.filter((id) => id !== userId);
      if (!supportersList.includes(userId)) supportersList.push(userId);
      user_vote = 'support';
    }
  }

  (theory as any).supported_by_ids = supportersList;
  (theory as any).challenged_by_ids = challengersList;
  theory.supporters = supportersList.length;
  theory.challengers = challengersList.length;

  saveDb();
  saveDocument('theories', theory.id, theory);
  res.json({ supporters: theory.supporters, challengers: theory.challengers, user_vote });
};

router.post('/theories/:id/vote', requireAuth, handleVoteTheory);
router.post('/theories/:id/upvote', requireAuth, handleVoteTheory);

router.post('/theories/:id/consensus', requireAuth, (req: Request, res: Response) => {
  const theory = db.theories.find((t) => t.id === req.params.id);
  if (!theory) return res.status(404).json({ error: 'Theory not found' });

  const userId = req.user!.id;
  const reaction = req.body.reaction as 'mind_blown' | 'verified' | 'disputed';
  if (!['mind_blown', 'verified', 'disputed'].includes(reaction)) {
    return res.status(400).json({ error: 'Invalid reaction type' });
  }

  const consensusMap: Record<string, 'mind_blown' | 'verified' | 'disputed'> = (theory as any).consensus_map || {};
  let userChoice: 'mind_blown' | 'verified' | 'disputed' | null = null;

  if (consensusMap[userId] === reaction) {
    delete consensusMap[userId];
    userChoice = null;
  } else {
    consensusMap[userId] = reaction;
    userChoice = reaction;
  }

  (theory as any).consensus_map = consensusMap;

  const stats = { mind_blown: 15, verified: 32, disputed: 18 };
  Object.values(consensusMap).forEach((r) => {
    if (r === 'mind_blown') stats.mind_blown++;
    if (r === 'verified') stats.verified++;
    if (r === 'disputed') stats.disputed++;
  });

  (theory as any).consensus_stats = stats;
  saveDb();
  saveDocument('theories', theory.id, theory);

  res.json({ consensus_stats: stats, user_consensus: userChoice });
});

// --- COMMENTS ---
router.get('/comments', (req: Request, res: Response) => {
  const target_type = (req.query.entity_type || req.query.target_type) as string;
  const target_id = (req.query.entity_id || req.query.target_id) as string;

  let comments = db.comments;
  if (target_type && target_id) {
    comments = comments.filter((c) => c.target_type === target_type && c.target_id === target_id);
  }
  res.json(comments);
});

router.post('/comments', requireAuth, validateBody(createCommentSchema), (req: Request, res: Response) => {
  const target_type = req.body.target_type || req.body.entity_type || 'lore';
  const target_id = req.body.target_id || req.body.entity_id || '';
  const body = req.body.body || req.body.content || '';

  if (!body) return res.status(400).json({ error: 'Comment content cannot be empty' });

  const newComment = {
    id: `cmt-${Date.now()}`,
    target_type,
    target_id,
    author_handle: req.user!.handle,
    author_display_name: req.user!.display_name || req.user!.handle,
    author_avatar_url: req.user!.avatar_url,
    body,
    created_at: new Date().toISOString()
  };

  db.comments.push(newComment);
  saveDb();
  saveDocument('comments', newComment.id, newComment);
  res.status(201).json(newComment);
});

router.delete('/comments/:id', requireAuth, (req: Request, res: Response) => {
  const comment = db.comments.find((c) => c.id === req.params.id);
  if (!comment) return res.status(404).json({ error: 'Comment not found' });

  if (!canEditOrDelete(req.user, comment)) {
    return res.status(403).json({ error: 'Forbidden: You can only delete your own comment.' });
  }

  const index = db.comments.findIndex((c) => c.id === req.params.id);
  if (index !== -1) db.comments.splice(index, 1);
  saveDb();
  deleteDocument('comments', req.params.id);
  res.json({ status: 'deleted', id: req.params.id });
});

// --- CONNECTIONS EDGE GRAPH ---
router.get('/connections/graph', (_req: Request, res: Response) => {
  res.json({
    nodes: db.connectionsNodes,
    edges: db.connectionsEdges
  });
});

router.get('/connections/nodes', (_req: Request, res: Response) => {
  res.json(db.connectionsNodes);
});

router.get('/connections/edges', (_req: Request, res: Response) => {
  res.json(db.connectionsEdges);
});

router.post('/connections/nodes', requireAuth, (req: Request, res: Response) => {
  const { label, type, album_id, artist_id } = req.body;
  if (!label || label.trim() === '') {
    return res.status(400).json({ error: 'Node label is required' });
  }

  const cleanLabel = label.trim();
  const id = cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const existing = db.connectionsNodes.find((n) => n.id === id);
  if (existing) {
    return res.json(existing);
  }

  const newNode = {
    id,
    label: cleanLabel,
    type: type || 'track',
    album_id: album_id || '',
    artist_id: artist_id || ''
  };

  db.connectionsNodes.push(newNode);
  saveDb();
  saveDocument('connectionsNodes', id, newNode);
  res.status(201).json(newNode);
});

router.post('/connections/edges', requireAuth, validateBody(connectionEdgeSchema), (req: Request, res: Response) => {
  const { source, target, label, weight, type, description } = req.body;
  if (!source || !target) return res.status(400).json({ error: 'Source and target node IDs required' });

  // Ensure source and target nodes exist or create simple placeholders
  if (!db.connectionsNodes.some((n) => n.id === source)) {
    const srcNode = { id: source, label: source, type: 'track', album_id: '', artist_id: '' };
    db.connectionsNodes.push(srcNode);
    saveDocument('connectionsNodes', source, srcNode);
  }
  if (!db.connectionsNodes.some((n) => n.id === target)) {
    const tgtNode = { id: target, label: target, type: 'track', album_id: '', artist_id: '' };
    db.connectionsNodes.push(tgtNode);
    saveDocument('connectionsNodes', target, tgtNode);
  }

  const newEdge = {
    id: `edge-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    source,
    target,
    type: type || 'production-lineage',
    label: label || type || 'connected',
    description: description || 'User defined musicological connection.',
    weight: weight || 1
  };

  db.connectionsEdges.push(newEdge);
  saveDb();
  saveDocument('connectionsEdges', newEdge.id, newEdge);
  res.status(201).json(newEdge);
});

router.post('/connections/similarity-radar', async (req: Request, res: Response) => {
  try {
    const { trackQuery } = req.body;
    if (!trackQuery || String(trackQuery).trim() === '') {
      return res.status(400).json({ error: 'Track query is required' });
    }

    const queryClean = String(trackQuery).trim();
    // Use custom standalone music similarity engine with iTunes live data
    const similarityData = await calculateSongSimilarityRadar(queryClean);
    return res.json(similarityData);
  } catch (err: any) {
    console.error('[SIMILARITY RADAR ERROR]', err);
    res.status(500).json({ error: 'Failed to calculate track similarity radar', details: err?.message });
  }
});

router.post('/connections/ai-expand', async (req: Request, res: Response) => {
  try {
    const { prompt, focusNodeId } = req.body;
    if (!prompt || String(prompt).trim() === '') {
      return res.status(400).json({ error: 'Search prompt or node context required for graph expansion' });
    }

    const queryClean = String(prompt).trim();
    // Use custom standalone graph engine with live musicology knowledge base
    const expansionResult = await expandConstellationGraph(queryClean, focusNodeId);
    return res.json({
      status: 'success',
      prompt: queryClean,
      ...expansionResult
    });
  } catch (err: any) {
    console.error('[CONNECTION GRAPH EXPANSION ERROR]', err);
    res.status(500).json({ error: 'Failed to expand constellation graph', details: err?.message });
  }
});

router.delete('/connections/edges/:id', requireAuth, (req: Request, res: Response) => {
  const index = db.connectionsEdges.findIndex((e) => e.id === req.params.id);
  if (index !== -1) db.connectionsEdges.splice(index, 1);
  saveDb();
  res.json({ status: 'deleted' });
});

router.post('/connections/edges/:id/vote', async (req: Request, res: Response) => {
  try {
    const { isUpvote } = req.body;
    const { voteOnLoreEdge } = await import('../services/graphEngine.js');
    const updatedEdge = voteOnLoreEdge(req.params.id, Boolean(isUpvote));
    if (!updatedEdge) {
      return res.status(404).json({ error: 'Connection edge not found' });
    }
    return res.json({ status: 'success', edge: updatedEdge });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to record vote on edge', details: err?.message });
  }
});

router.post('/connections/track-behavior', async (req: Request, res: Response) => {
  try {
    const { trackId, eventType, metadata } = req.body;
    const { recordFeedbackSignal } = await import('../services/similarityEngine.js');
    const { logBehaviorEvent } = await import('../services/intelligenceService.js');

    const userId = req.user?.id || 'guest';
    logBehaviorEvent(userId, eventType || 'click', 'track', trackId, metadata);
    recordFeedbackSignal(trackId, eventType === 'save' ? 'save' : eventType === 'click' ? 'click' : 'nav');

    return res.json({ status: 'logged', trackId, eventType });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to log behavior event', details: err?.message });
  }
});

router.get('/connections/multihop/:nodeId', async (req: Request, res: Response) => {
  try {
    const { nodeId } = req.params;
    const maxHops = parseInt((req.query.maxHops as string) || '3', 10);
    const minConfidence = parseFloat((req.query.minConfidence as string) || '0.50');

    const { traverseMultiHopGraph } = await import('../services/graphEngine.js');
    const result = traverseMultiHopGraph(nodeId, maxHops, minConfidence);

    return res.json({ status: 'success', ...result });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to execute multi-hop graph traversal', details: err?.message });
  }
});

router.post('/entity-resolution/deduplicate', async (req: Request, res: Response) => {
  try {
    const { candidates } = req.body;
    if (!Array.isArray(candidates)) {
      return res.status(400).json({ error: 'candidates must be an array' });
    }

    const { batchDeduplicateCatalog } = await import('../services/entityResolutionService.js');
    const result = batchDeduplicateCatalog(candidates);

    return res.json({ status: 'success', ...result });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to deduplicate entities', details: err?.message });
  }
});


export default router;
