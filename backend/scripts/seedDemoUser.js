import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env regardless of working directory
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const DEMO_EMAIL = 'demo.codex01@example.com';
const DEMO_PASSWORD = 'CaseZero@2026';
const DEMO_DISPLAY_NAME = 'Judge Demo Analyst';

async function seedDemoUser() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.warn(
      'SKIP: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured in backend/.env.',
    );
    process.exit(0);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Check if demo user already exists
  const { data: listData, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (listError) {
    throw new Error(`Failed to list Supabase users: ${listError.message}`);
  }

  const existing = (listData?.users || []).find(
    (u) => String(u.email || '').toLowerCase() === DEMO_EMAIL,
  );

  let userId = existing?.id ?? null;

  if (existing) {
    const { data: updated, error: updateErr } = await supabase.auth.admin.updateUserById(
      existing.id,
      {
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: {
          ...(existing.user_metadata || {}),
          display_name: DEMO_DISPLAY_NAME,
        },
      },
    );
    if (updateErr) {
      throw new Error(`Failed to update demo user: ${updateErr.message}`);
    }
    userId = updated.user.id;
    console.log(`Updated & confirmed existing demo user: ${DEMO_EMAIL} (${userId})`);
  } else {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: {
        display_name: DEMO_DISPLAY_NAME,
      },
    });
    if (createErr) {
      throw new Error(`Failed to create demo user: ${createErr.message}`);
    }
    userId = created.user.id;
    console.log(`Created auto-confirmed demo user: ${DEMO_EMAIL} (${userId})`);
  }

  // Ensure profile row exists
  if (userId) {
    const { error: profileErr } = await supabase.from('profiles').upsert(
      {
        id: userId,
        display_name: DEMO_DISPLAY_NAME,
        investigator_rank: 'Junior Analyst',
      },
      { onConflict: 'id' },
    );
    if (profileErr) {
      console.warn(`Note: Could not upsert profiles row: ${profileErr.message}`);
    }
  }
}

seedDemoUser().catch((err) => {
  console.error('Demo user seed failed:', err.message);
  process.exit(1);
});
