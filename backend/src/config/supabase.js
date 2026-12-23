import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseServiceRoleKey);

if (!isSupabaseConfigured) {
  console.warn(
    JSON.stringify({
      level: 'warn',
      service: 'case-zero-api',
      event: 'supabase_env_missing',
      message:
        'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set. Database and auth endpoints will fail closed until configured.',
      timestamp: new Date().toISOString(),
    }),
  );
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

let testOverrideClient = null;

export function __setSupabaseAdminForTest(client) {
  testOverrideClient = client;
}

export function getActiveSupabaseClient() {
  return testOverrideClient ?? supabase;
}

export function getSupabaseAdmin() {
  const client = getActiveSupabaseClient();
  if (!client) {
    const error = new Error('Database service is not configured');
    error.statusCode = 503;
    error.code = 'SUPABASE_NOT_CONFIGURED';
    throw error;
  }

  return client;
}
