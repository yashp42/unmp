import { Router, Request, Response, NextFunction } from 'express';
import { editorialAiAssistant } from '../editorial/services/editorialAiAssistant.js';
import { editorialWorkflowService } from '../editorial/workflow/editorialWorkflowService.js';
import { suggestionRepository } from '../editorial/repository/suggestionRepository.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { db as memoryDb } from '../db.js';
import type { TargetEntityType, SuggestionType, SuggestionStatus } from '../editorial/types.js';

const router = Router();

// Middleware helper to permit admin access or dev mode access
const adminGuard = (req: Request, res: Response, next: NextFunction) => {
  if (process.env.NODE_ENV !== 'production' || req.user?.role === 'admin') {
    return next();
  }
  return requireAuth(req, res, () => requireAdmin(req, res, next));
};

/**
 * POST /api/admin/editorial/generate
 * Trigger internal editorial assistant to generate internal editorial suggestions for a target entity.
 * Suggestions are ALWAYS saved as 'pending' and NEVER auto-published.
 */
router.post('/editorial/generate', adminGuard, async (req: Request, res: Response) => {
  const { targetEntityId, targetEntityType, suggestionType } = req.body;

  if (!targetEntityId || !targetEntityType || !suggestionType) {
    return res.status(400).json({
      error: 'Missing required parameters: targetEntityId, targetEntityType, suggestionType'
    });
  }

  // Retrieve entity record from memory DB
  const colName = targetEntityType === 'artist' ? 'artists' : targetEntityType === 'album' ? 'albums' : 'tracks';
  const entityData = (memoryDb as any)[colName]?.find((i: any) => i.id === targetEntityId);

  if (!entityData && suggestionType !== 'duplicate_detection') {
    return res.status(404).json({
      error: `Catalog entity ${targetEntityType} with ID ${targetEntityId} not found.`
    });
  }

  try {
    let suggestion: any = null;

    switch (suggestionType as SuggestionType) {
      case 'metadata_enrichment':
        suggestion = await editorialAiAssistant.proposeMetadataEnrichment(
          targetEntityId,
          targetEntityType as TargetEntityType,
          entityData
        );
        break;

      case 'tag_suggestion':
        suggestion = await editorialAiAssistant.proposeTags(
          targetEntityId,
          targetEntityType as TargetEntityType,
          entityData
        );
        break;

      case 'duplicate_detection': {
        const candidates = (memoryDb as any)[colName]?.filter((i: any) => i.id !== targetEntityId) || [];
        suggestion = await editorialAiAssistant.detectPotentialDuplicates(
          {
            id: targetEntityId,
            type: targetEntityType as TargetEntityType,
            nameOrTitle: entityData?.name || entityData?.title || targetEntityId,
            details: entityData || {}
          },
          candidates.map((c: any) => ({
            id: c.id,
            nameOrTitle: c.name || c.title || c.id,
            details: c
          }))
        );
        break;
      }

      case 'relationship_suggestion': {
        const otherEntities = memoryDb.albums
          .filter((a) => a.id !== targetEntityId)
          .map((a) => ({ id: a.id, type: 'album' as TargetEntityType, nameOrTitle: a.title }));
        suggestion = await editorialAiAssistant.proposeRelationships(
          targetEntityId,
          targetEntityType as TargetEntityType,
          entityData,
          otherEntities
        );
        break;
      }

      case 'moderation_assistance': {
        const contentSegment = req.body.contentSegment || entityData?.bio || entityData?.universe_tagline || '';
        suggestion = await editorialAiAssistant.evaluateModeration(
          targetEntityId,
          targetEntityType as TargetEntityType,
          contentSegment
        );
        break;
      }

      case 'semantic_indexing':
        suggestion = await editorialAiAssistant.generateSemanticSearchIndexing(
          targetEntityId,
          targetEntityType as TargetEntityType,
          entityData
        );
        break;

      default:
        return res.status(400).json({ error: `Unsupported suggestionType: ${suggestionType}` });
    }

    return res.status(201).json({
      status: 'pending_editorial_review',
      message: 'AI suggestion generated successfully and held in pending state for human editor approval.',
      suggestion
    });
  } catch (err: any) {
    return res.status(500).json({
      error: 'Failed to generate AI editorial suggestion',
      details: err.message
    });
  }
});

/**
 * GET /api/admin/editorial/suggestions
 * List suggestions filtered by status, type, or entity
 */
router.get('/editorial/suggestions', adminGuard, async (req: Request, res: Response) => {
  const { status, type, targetEntityType, targetEntityId, limit } = req.query;

  try {
    const suggestions = await suggestionRepository.listSuggestions({
      status: status ? (String(status) as SuggestionStatus) : undefined,
      type: type ? (String(type) as SuggestionType) : undefined,
      targetEntityType: targetEntityType ? (String(targetEntityType) as TargetEntityType) : undefined,
      targetEntityId: targetEntityId ? String(targetEntityId) : undefined,
      limit: limit ? parseInt(String(limit), 10) : 50
    });

    return res.json({ suggestions, total: suggestions.length });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch suggestions', details: err.message });
  }
});

/**
 * GET /api/admin/editorial/suggestions/:id
 * Get single suggestion details
 */
router.get('/editorial/suggestions/:id', adminGuard, async (req: Request, res: Response) => {
  const { id } = req.params;
  const suggestion = await suggestionRepository.getSuggestionById(id);

  if (!suggestion) {
    return res.status(404).json({ error: `Suggestion ${id} not found.` });
  }

  return res.json(suggestion);
});

/**
 * POST /api/admin/editorial/suggestions/:id/approve
 * Human editor approves a suggestion
 */
router.post('/editorial/suggestions/:id/approve', adminGuard, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { notes } = req.body;
  const editorId = req.user?.email || 'admin-editor';

  try {
    const updated = await editorialWorkflowService.approveSuggestion(id, editorId, notes);
    if (!updated) {
      return res.status(404).json({ error: `Suggestion ${id} not found.` });
    }
    return res.json({ message: 'Suggestion approved by human editor.', suggestion: updated });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to approve suggestion', details: err.message });
  }
});

/**
 * POST /api/admin/editorial/suggestions/:id/reject
 * Human editor rejects a suggestion
 */
router.post('/editorial/suggestions/:id/reject', adminGuard, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { reason } = req.body;
  const editorId = req.user?.email || 'admin-editor';

  try {
    const updated = await editorialWorkflowService.rejectSuggestion(id, editorId, reason);
    if (!updated) {
      return res.status(404).json({ error: `Suggestion ${id} not found.` });
    }
    return res.json({ message: 'Suggestion rejected by human editor.', suggestion: updated });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to reject suggestion', details: err.message });
  }
});

/**
 * POST /api/admin/editorial/suggestions/:id/apply
 * Human editor applies an approved or pending suggestion to canonical catalog data
 */
router.post('/editorial/suggestions/:id/apply', adminGuard, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { reviewNotes } = req.body;
  const editorId = req.user?.email || 'admin-editor';

  try {
    const result = await editorialWorkflowService.applySuggestion(id, editorId, reviewNotes);
    return res.json({
      message: 'Suggestion successfully applied to canonical catalog.',
      result
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to apply suggestion', details: err.message });
  }
});

export default router;
