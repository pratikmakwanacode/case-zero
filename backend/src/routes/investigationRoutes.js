import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.js';
import {
  enforceSandboxAiQuota,
  requireInvestigationSandbox,
} from '../middleware/targetSandbox.js';
import {
  createClueConnection,
  createOrResumeInvestigation,
  deleteClueConnection,
  getInvestigationAnnotations,
  getInvestigationState,
  recordInvestigationEvent,
  upsertEvidenceAnnotation,
  upsertInvestigationNotes,
} from '../controllers/investigationController.js';
import { getVerdictEvaluation, submitVerdict } from '../controllers/verdictController.js';
import { postMiniDrill } from '../controllers/drillController.js';

const router = Router();

const drillRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? req.ip,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many drill requests. Please wait a minute before generating another.',
    },
  },
});

// All investigation routes require a valid Supabase JWT
router.use(requireAuth);

router.post('/', createOrResumeInvestigation);
router.get('/:id', requireInvestigationSandbox(), getInvestigationState);
router.patch('/:id/notes', requireInvestigationSandbox(), upsertInvestigationNotes);
router.post('/:id/connections', requireInvestigationSandbox(), createClueConnection);
router.delete('/:id/connections/:connectionId', requireInvestigationSandbox(), deleteClueConnection);
router.post('/:id/events', requireInvestigationSandbox(), recordInvestigationEvent);
router.get('/:id/annotations', requireInvestigationSandbox(), getInvestigationAnnotations);
router.put('/:id/annotations/:evidenceId', requireInvestigationSandbox(), upsertEvidenceAnnotation);
router.post('/:id/submit', requireInvestigationSandbox(), submitVerdict);
router.get('/:id/evaluation', requireInvestigationSandbox(), getVerdictEvaluation);
router.post(
  '/:id/drill',
  requireInvestigationSandbox(),
  enforceSandboxAiQuota,
  drillRateLimiter,
  postMiniDrill,
);

export default router;
