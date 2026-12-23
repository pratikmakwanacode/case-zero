import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/adminAuth.js';
import {
  createDraftCase,
  generateAiDraftCase,
  publishCase,
  saveCaseEvidence,
  saveCaseRubric,
} from '../controllers/adminCaseController.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.post('/', createDraftCase);
router.post('/generate', generateAiDraftCase);
router.post('/:caseId/evidence', saveCaseEvidence);
router.put('/:caseId/rubric', saveCaseRubric);
router.post('/:caseId/publish', publishCase);

export default router;
