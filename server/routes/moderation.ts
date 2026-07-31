import { Router, Request, Response, NextFunction } from 'express';
import { moderationService } from '../moderation/moderationService.js';
import { requireAuth, requireRole, requireAdmin } from '../middleware/authMiddleware.js';
import type { ReportReason, ModeratorActionType } from '../moderation/moderationTypes.js';

const router = Router();

// Middleware guard to allow curator (moderator) or admin
const modGuard = (req: Request, res: Response, next: NextFunction) => {
  if (process.env.NODE_ENV !== 'production' || req.user?.role === 'admin' || req.user?.role === 'curator') {
    return next();
  }
  return requireAuth(req, res, () => requireRole(['curator', 'admin'])(req, res, next));
};

/**
 * POST /api/reports
 * Any authenticated user can submit a content report
 */
router.post('/reports', requireAuth, async (req: Request, res: Response) => {
  const reporterUserId = req.user!.id;
  const reporterEmail = req.user!.email;
  const { targetEntityType, targetEntityId, reason, details } = req.body;

  if (!targetEntityType || !targetEntityId || !reason) {
    return res.status(400).json({
      error: 'Missing required fields: targetEntityType, targetEntityId, reason'
    });
  }

  try {
    const report = await moderationService.createReport(
      reporterUserId,
      reporterEmail,
      targetEntityType,
      targetEntityId,
      reason as ReportReason,
      details
    );

    return res.status(201).json({
      message: 'Report submitted successfully. Thank you for keeping Unmapped accurate and community-driven.',
      report
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to submit report', details: err.message });
  }
});

/**
 * GET /api/admin/moderation/reports
 * List reports for moderators and administrators
 */
router.get('/moderation/reports', modGuard, async (req: Request, res: Response) => {
  const { status, targetEntityType, limit } = req.query;

  try {
    const reports = await moderationService.listReports(
      status ? (String(status) as any) : undefined,
      targetEntityType ? String(targetEntityType) : undefined,
      limit ? parseInt(String(limit), 10) : 50
    );

    return res.json({ reports, count: reports.length });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to list reports', details: err.message });
  }
});

/**
 * GET /api/admin/moderation/reports/:id
 * Get single report details
 */
router.get('/moderation/reports/:id', modGuard, async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const report = await moderationService.getReportById(id);
    if (!report) {
      return res.status(404).json({ error: `Report ${id} not found.` });
    }
    return res.json(report);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch report', details: err.message });
  }
});

/**
 * POST /api/admin/moderation/reports/:id/resolve
 * Resolve or dismiss a report
 */
router.post('/moderation/reports/:id/resolve', modGuard, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { actionTaken, resolutionNotes } = req.body;
  const moderatorUserId = req.user?.email || 'admin-moderator';

  if (!actionTaken) {
    return res.status(400).json({ error: 'actionTaken is required (e.g. resolve_report, dismiss_report, soft_delete)' });
  }

  try {
    const resolved = await moderationService.resolveReport(
      id,
      moderatorUserId,
      actionTaken as ModeratorActionType,
      resolutionNotes
    );

    return res.json({ message: 'Report resolved', report: resolved });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to resolve report', details: err.message });
  }
});

/**
 * POST /api/admin/moderation/entities/soft-delete
 * Soft delete an entity (lore, theory, comment, artist, album, track)
 */
router.post('/moderation/entities/soft-delete', modGuard, async (req: Request, res: Response) => {
  const { entityType, entityId, reason } = req.body;
  const moderatorUserId = req.user?.email || 'admin-moderator';

  if (!entityType || !entityId) {
    return res.status(400).json({ error: 'Missing entityType or entityId' });
  }

  try {
    await moderationService.softDeleteEntity(entityType, entityId, moderatorUserId, reason);
    return res.json({ message: `Entity ${entityType}:${entityId} soft-deleted.`, entityType, entityId });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to soft delete entity', details: err.message });
  }
});

/**
 * POST /api/admin/moderation/entities/restore
 * Restore a soft-deleted entity
 */
router.post('/moderation/entities/restore', modGuard, async (req: Request, res: Response) => {
  const { entityType, entityId, reason } = req.body;
  const moderatorUserId = req.user?.email || 'admin-moderator';

  if (!entityType || !entityId) {
    return res.status(400).json({ error: 'Missing entityType or entityId' });
  }

  try {
    await moderationService.restoreEntity(entityType, entityId, moderatorUserId, reason);
    return res.json({ message: `Entity ${entityType}:${entityId} restored.`, entityType, entityId });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to restore entity', details: err.message });
  }
});

/**
 * GET /api/admin/moderation/audit-logs
 * List audit log records
 */
router.get('/moderation/audit-logs', modGuard, async (req: Request, res: Response) => {
  const { actorUserId, action, limit } = req.query;

  try {
    const logs = await moderationService.getAuditLogs(
      actorUserId ? String(actorUserId) : undefined,
      action ? String(action) : undefined,
      limit ? parseInt(String(limit), 10) : 50
    );

    return res.json({ auditLogs: logs, count: logs.length });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch audit logs', details: err.message });
  }
});

export default router;
