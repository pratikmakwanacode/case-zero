import { getSupabaseAdmin } from '../config/supabase.js';

export async function requireAdmin(req, res, next) {
  if (!req.user?.id) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
        requestId: req.requestId,
      },
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, role')
      .eq('id', req.user.id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!profile || profile.role !== 'admin') {
      return res.status(403).json({
        error: {
          code: 'ADMIN_REQUIRED',
          message: 'Administrator clearance is required to access the Case Authoring Studio.',
          requestId: req.requestId,
        },
      });
    }

    req.adminProfile = profile;
    return next();
  } catch (err) {
    return next(err);
  }
}
