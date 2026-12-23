import 'dotenv/config';
import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { isSupabaseConfigured } from './config/supabase.js';
import caseRoutes from './routes/caseRoutes.js';
import investigationRoutes from './routes/investigationRoutes.js';
import mentorRoutes from './routes/mentorRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import adminCaseRoutes from './routes/adminCaseRoutes.js';
import { getAdminSystemStatus } from './controllers/adminSystemController.js';
import { verifyAuditChain } from './services/securityAuditLog.js';
import { requireAuth } from './middleware/auth.js';
import { requireAdmin } from './middleware/adminAuth.js';
import cohortRoutes from './routes/cohortRoutes.js';
import demoRoutes from './routes/demoRoutes.js';
import generateCaseRoutes from './routes/generateCase.js';
import interrogateRoutes from './routes/interrogateRoutes.js';
import { getAiTelemetrySnapshot } from './services/openRouterService.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = Number.parseInt(process.env.PORT ?? '5000', 10);
const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:5173';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Trust proxy headers when deployed behind a reverse proxy
if (IS_PRODUCTION) {
  app.set('trust proxy', 1);
}

// Security headers via helmet (API-compatible CORP, strict HSTS/XSS/no-sniff defaults)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    hsts: IS_PRODUCTION
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  }),
);

// Strict CORS configuration restricted to FRONTEND_URL
const allowedOrigins = FRONTEND_URL.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser tools (curl, server-to-server health checks) with no Origin header
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      const corsError = new Error('Origin not allowed by CORS policy');
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  }),
);

// Request ID & structured request logger middleware (before body parsing so parse errors include requestId)
app.use((req, res, next) => {
  const incomingId = req.headers['x-request-id'];
  const requestId =
    typeof incomingId === 'string' && incomingId.trim().length > 0
      ? incomingId.trim()
      : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startedAt = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    console.log(
      JSON.stringify({
        level: 'info',
        requestId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs,
        timestamp: new Date().toISOString(),
      }),
    );
  });

  next();
});

// Body parsing with explicit size limit
app.use(express.json({ limit: '1mb' }));

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'case-zero-api',
    db: isSupabaseConfigured ? 'connected' : 'unconfigured',
    timestamp: new Date().toISOString(),
  });
});

// Core API routes
app.use('/api/cases', caseRoutes);
app.use('/api/investigations', investigationRoutes);
app.use('/api/mentor', mentorRoutes);
app.use('/api/analytics', analyticsRoutes);
app.get('/api/admin/system-status', requireAuth, requireAdmin, getAdminSystemStatus);
app.get('/api/admin/audit-verify', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const result = await verifyAuditChain();
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
});
app.use('/api/admin/cases', adminCaseRoutes);
app.use('/api/generate-case', generateCaseRoutes);
app.use('/api/interrogate', interrogateRoutes);
app.get('/api/admin/ai-telemetry', requireAuth, requireAdmin, (_req, res) => {
  res.status(200).json(getAiTelemetrySnapshot());
});
app.use('/api/cohorts', cohortRoutes);
app.use('/api/demo', demoRoutes);

// 404 & Global JSON error handler (never leaks stack traces in production)
app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  if (String(process.env.MOCK_AI || '').toLowerCase() === 'true') {
    console.warn('⚠️ Running in MOCK_AI mode — OpenRouter calls are simulated');
  }
  console.log(
    JSON.stringify({
      level: 'info',
      service: 'case-zero-api',
      event: 'server_started',
      port: PORT,
      environment: IS_PRODUCTION ? 'production' : 'development',
      allowedOrigins,
      timestamp: new Date().toISOString(),
    }),
  );
});

function shutdown(signal) {
  console.log(
    JSON.stringify({
      level: 'info',
      service: 'case-zero-api',
      event: 'server_shutting_down',
      signal,
      timestamp: new Date().toISOString(),
    }),
  );
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export default app;
