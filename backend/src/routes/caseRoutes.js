import { Router } from 'express';
import {
  getCaseById,
  getCaseEvidence,
  getDailyCase,
  listBookmarkedCases,
  listCases,
  toggleCaseBookmark,
} from '../controllers/caseController.js';
import { requireAuth } from '../middleware/auth.js';
import { getRecommendedCaseForUser } from '../services/recommendationService.js';

const router = Router();

router.get('/', listCases);
router.get('/daily', getDailyCase);
router.get('/bookmarks', requireAuth, listBookmarkedCases);
router.post('/:caseId/bookmark', requireAuth, toggleCaseBookmark);
router.get('/recommended', requireAuth, async (req, res, next) => {
  try {
    const recommendation = await getRecommendedCaseForUser(req.user.id);
    return res.status(200).json(recommendation);
  } catch (err) {
    return next(err);
  }
});
router.get('/:caseId', getCaseById);
router.get('/:caseId/evidence', getCaseEvidence);

export default router;
