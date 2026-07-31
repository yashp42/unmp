import { Router, Request, Response, NextFunction } from 'express';
import { relationshipService } from './relationshipService.js';
import { citationService } from './citationService.js';
import { graphTraversal } from './graphTraversal.js';
import { graphSearch } from './graphSearch.js';
import { graphRepository } from './graphRepository.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import type { GraphNodeType, RelationType } from './graphSchema.js';

const router = Router();

// Middleware helper to permit admin access or dev mode access
const adminGuard = (req: Request, res: Response, next: NextFunction) => {
  if (process.env.NODE_ENV !== 'production' || req.user?.role === 'admin') {
    return next();
  }
  return requireAuth(req, res, () => requireAdmin(req, res, next));
};

/**
 * GET /api/admin/graph/stats
 * Overview metrics of nodes, typed edges, and verification state
 */
router.get('/graph/stats', adminGuard, async (_req: Request, res: Response) => {
  try {
    const stats = await graphSearch.getGraphStats();
    return res.json(stats);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to compute graph stats', details: err.message });
  }
});

/**
 * GET /api/admin/graph/nodes
 * Search or list registered graph nodes
 */
router.get('/graph/nodes', adminGuard, async (req: Request, res: Response) => {
  const { query, type, limit } = req.query;

  try {
    const nodes = await graphSearch.searchNodes(
      query ? String(query) : '',
      type ? [String(type) as GraphNodeType] : undefined,
      limit ? parseInt(String(limit), 10) : 50
    );
    return res.json({ nodes, count: nodes.length });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch graph nodes', details: err.message });
  }
});

/**
 * POST /api/admin/graph/nodes
 * Register or update a graph node entity
 */
router.post('/graph/nodes', adminGuard, async (req: Request, res: Response) => {
  const { id, type, label, subtitle, imageUrl, properties } = req.body;

  if (!id || !type || !label) {
    return res.status(400).json({ error: 'Missing required node parameters: id, type, label' });
  }

  try {
    const now = new Date().toISOString();
    const node = {
      id,
      type: type as GraphNodeType,
      label,
      subtitle,
      imageUrl,
      properties: properties || {},
      createdAt: now,
      updatedAt: now
    };
    await graphRepository.saveNode(node);
    return res.status(201).json({ message: 'Graph node saved', node });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to save graph node', details: err.message });
  }
});

/**
 * GET /api/admin/graph/edges
 * List or search explicit relationship edges
 */
router.get('/graph/edges', adminGuard, async (req: Request, res: Response) => {
  const { query, relation, verifiedOnly, limit } = req.query;

  try {
    const edges = await graphSearch.searchEdges(
      query ? String(query) : undefined,
      relation ? [String(relation) as RelationType] : undefined,
      verifiedOnly === 'true',
      limit ? parseInt(String(limit), 10) : 50
    );
    return res.json({ edges, count: edges.length });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch graph edges', details: err.message });
  }
});

/**
 * POST /api/admin/graph/edges
 * Create an explicit typed relationship edge with citations and confidence
 */
router.post('/graph/edges', adminGuard, async (req: Request, res: Response) => {
  const {
    sourceId,
    sourceType,
    sourceLabel,
    targetId,
    targetType,
    targetLabel,
    relation,
    confidence,
    citations,
    properties,
    weight
  } = req.body;

  if (!sourceId || !sourceType || !targetId || !targetType || !relation) {
    return res.status(400).json({
      error: 'Missing required parameters: sourceId, sourceType, targetId, targetType, relation'
    });
  }

  const createdBy = req.user?.email || 'admin-editor';

  try {
    const edge = await relationshipService.createRelationship({
      sourceId,
      sourceType: sourceType as GraphNodeType,
      sourceLabel,
      targetId,
      targetType: targetType as GraphNodeType,
      targetLabel,
      relation: relation as RelationType,
      confidence,
      citations,
      createdBy,
      properties,
      weight
    });

    return res.status(201).json({ message: 'Explicit graph edge created', edge });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to create graph edge', details: err.message });
  }
});

/**
 * PUT /api/admin/graph/edges/:edgeId
 * Update edge attributes with revision history audit trail
 */
router.put('/graph/edges/:edgeId', adminGuard, async (req: Request, res: Response) => {
  const { edgeId } = req.params;
  const { relation, confidence, citations, properties, weight, changeDescription } = req.body;
  const editorId = req.user?.email || 'admin-editor';

  try {
    const edge = await relationshipService.updateRelationship(
      edgeId,
      { relation, confidence, citations, properties, weight },
      editorId,
      changeDescription || 'Updated edge attributes'
    );
    return res.json({ message: 'Graph edge updated', edge });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update graph edge', details: err.message });
  }
});

/**
 * POST /api/admin/graph/edges/:edgeId/verify
 * Mark a relationship edge as human verified
 */
router.post('/graph/edges/:edgeId/verify', adminGuard, async (req: Request, res: Response) => {
  const { edgeId } = req.params;
  const editorId = req.user?.email || 'admin-editor';

  try {
    const edge = await relationshipService.verifyRelationship(edgeId, editorId);
    return res.json({ message: 'Relationship edge verified by human editor', edge });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to verify graph edge', details: err.message });
  }
});

/**
 * DELETE /api/admin/graph/edges/:edgeId
 * Remove a relationship edge
 */
router.delete('/graph/edges/:edgeId', adminGuard, async (req: Request, res: Response) => {
  const { edgeId } = req.params;

  try {
    await relationshipService.deleteRelationship(edgeId);
    return res.json({ message: `Graph edge ${edgeId} deleted` });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to delete graph edge', details: err.message });
  }
});

/**
 * POST /api/admin/graph/edges/:edgeId/citations
 * Attach a new citation reference to an edge
 */
router.post('/api/admin/graph/edges/:edgeId/citations', adminGuard, async (req: Request, res: Response) => {
  const { edgeId } = req.params;
  const { sourceTitle, sourceUrl, author, publication, quote } = req.body;
  const editorId = req.user?.email || 'admin-editor';

  if (!sourceTitle) {
    return res.status(400).json({ error: 'sourceTitle is required' });
  }

  try {
    const edge = await citationService.addCitationToEdge(
      edgeId,
      { sourceTitle, sourceUrl, author, publication, quote },
      editorId
    );
    return res.status(201).json({ message: 'Citation added to edge', edge });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to add citation', details: err.message });
  }
});

/**
 * POST /api/admin/graph/edges/:edgeId/citations/:citationId/verify
 * Verify a citation on an edge
 */
router.post(
  '/graph/edges/:edgeId/citations/:citationId/verify',
  adminGuard,
  async (req: Request, res: Response) => {
    const { edgeId, citationId } = req.params;
    const editorId = req.user?.email || 'admin-editor';

    try {
      const edge = await citationService.verifyCitation(edgeId, citationId, editorId);
      return res.json({ message: 'Citation verified', edge });
    } catch (err: any) {
      return res.status(500).json({ error: 'Failed to verify citation', details: err.message });
    }
  }
);

/**
 * GET /api/admin/graph/traverse/:nodeId
 * Subgraph multi-hop traversal centering around a start node
 */
router.get('/graph/traverse/:nodeId', adminGuard, async (req: Request, res: Response) => {
  const { nodeId } = req.params;
  const { depth, minConfidence, verifiedOnly } = req.query;

  try {
    const result = await graphTraversal.traverseSubgraph(
      nodeId,
      depth ? parseInt(String(depth), 10) : 2,
      {
        minConfidence: minConfidence ? parseFloat(String(minConfidence)) : undefined,
        verifiedOnly: verifiedOnly === 'true'
      }
    );

    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to traverse subgraph', details: err.message });
  }
});

/**
 * GET /api/admin/graph/path
 * Find shortest path between two graph nodes
 */
router.get('/graph/path', adminGuard, async (req: Request, res: Response) => {
  const { startNodeId, targetNodeId, maxDepth } = req.query;

  if (!startNodeId || !targetNodeId) {
    return res.status(400).json({ error: 'Missing startNodeId or targetNodeId query parameter' });
  }

  try {
    const result = await graphTraversal.findShortestPath(
      String(startNodeId),
      String(targetNodeId),
      maxDepth ? parseInt(String(maxDepth), 10) : 5
    );

    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to calculate shortest path', details: err.message });
  }
});

export default router;
