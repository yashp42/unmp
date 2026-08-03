import { Router, Request, Response } from 'express';
import { auditArchiveOperations, runSystematicAcquisitionJob } from '../services/archiveOperationsService.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

/**
 * GET /api/archive-operations/audit
 * Returns completeness metrics, entity health issues, and systematic acquisition phases
 */
router.get('/audit', (req: Request, res: Response) => {
  try {
    const auditResult = auditArchiveOperations();
    res.json(auditResult);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to run archive operations audit', details: err.message });
  }
});

/**
 * POST /api/archive-operations/acquire
 * Triggers systematic acquisition job for a target acquisition phase
 */
router.post('/acquire', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { phaseId } = req.body;
    const result = await runSystematicAcquisitionJob(phaseId || 'phase-1');
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to execute systematic acquisition job', details: err.message });
  }
});

export default router;
