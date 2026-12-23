import { getActiveSupabaseClient } from '../config/supabase.js';

export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Missing or invalid Authorization header. Expected: Bearer <token>',
        requestId: req.requestId,
      },
    });
  }

  const token = authHeader.slice('Bearer '.length).trim();

  if (!token) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Bearer token must not be empty',
        requestId: req.requestId,
      },
    });
  }

  const supabase = getActiveSupabaseClient();
  if (!supabase) {
    return res.status(503).json({
      error: {
        code: 'AUTH_UNAVAILABLE',
        message: 'Authentication service is not configured on the server',
        requestId: req.requestId,
      },
    });
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired authentication token',
          requestId: req.requestId,
        },
      });
    }

    req.user = data.user;
    return next();
  } catch (err) {
    return next(err);
  }
}
