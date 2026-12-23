import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.js';
import {
  enforceSandboxAiQuota,
  requireInvestigationSandbox,
} from '../middleware/targetSandbox.js';
import { postMentorMessage } from '../controllers/mentorController.js';

const router = Router();

// Rate-limit mentor messages per authenticated user (15 req / min)
const mentorRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? req.ip,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many mentor requests. Please wait a minute before asking again.',
    },
  },
});

router.use(requireAuth);
router.post(
  '/message',
  mentorRateLimiter,
  requireInvestigationSandbox({ source: 'body' }),
  enforceSandboxAiQuota,
  postMentorMessage,
);

export default router;
