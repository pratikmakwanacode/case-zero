import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  createCohort,
  getCohortAnalytics,
  joinCohortByCode,
  listEducatorCohorts,
} from '../controllers/cohortController.js';

const router = Router();

router.use(requireAuth);

router.get('/', listEducatorCohorts);
router.post('/', createCohort);
router.post('/join', joinCohortByCode);
router.get('/:id/analytics', getCohortAnalytics);

export default router;
