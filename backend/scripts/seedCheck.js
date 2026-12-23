import dotenv from 'dotenv';
import { getSupabaseAdmin, isSupabaseConfigured } from '../src/config/supabase.js';

dotenv.config();

async function main() {
  if (!isSupabaseConfigured) {
    console.error('FAIL: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in backend/.env.');
    process.exit(1);
  }

  const supabase = getSupabaseAdmin();

  const { data: cases, error: casesErr } = await supabase
    .from('cases')
    .select('id, title, category, difficulty, status')
    .eq('status', 'published')
    .order('created_at', { ascending: true });

  if (casesErr) {
    console.error('FAIL: Could not query cases:', casesErr.message);
    process.exit(1);
  }

  const published = cases ?? [];
  console.log('\n=== CASE ZERO Seed Integrity Check ===');
  console.log(`Published cases found: ${published.length} (minimum 3)`);

  let hasFailures = published.length < 3;

  for (const c of published) {
    const [evRes, linkRes, rubricRes] = await Promise.all([
      supabase.from('evidence').select('id').eq('case_id', c.id),
      supabase.from('case_clue_links').select('id').eq('case_id', c.id),
      supabase.from('case_rubrics').select('criterion, weight, private_answer_data').eq('case_id', c.id),
    ]);

    const evCount = (evRes.data ?? []).length;
    const linkCount = (linkRes.data ?? []).length;
    const rubrics = rubricRes.data ?? [];
    const weightSum = rubrics.reduce((sum, r) => sum + (Number(r.weight) || 0), 0);

    let hasConclusion = false;
    const hintLevels = new Set();

    for (const r of rubrics) {
      const priv = r.private_answer_data ?? {};
      if (typeof priv.expected_conclusion === 'string' && priv.expected_conclusion.trim().length > 0) {
        hasConclusion = true;
      }
      if (Array.isArray(priv.progressive_hints)) {
        for (const h of priv.progressive_hints) {
          if (typeof h?.hint === 'string' && h.hint.trim().length > 0) {
            hintLevels.add(Number(h.level));
          }
        }
      }
      if (priv.hint_1) hintLevels.add(1);
      if (priv.hint_2) hintLevels.add(2);
      if (priv.hint_3) hintLevels.add(3);
    }

    const ok =
      evCount >= 4 &&
      linkCount >= 2 &&
      Math.abs(weightSum - 100) <= 0.01 &&
      hasConclusion &&
      hintLevels.has(1) &&
      hintLevels.has(2) &&
      hintLevels.has(3);

    if (!ok) hasFailures = true;

    console.log(
      `${ok ? 'PASS' : 'FAIL'} | ${c.title} | evidence=${evCount} | links=${linkCount} | weights=${weightSum}% | hints=${hintLevels.size}/3 | conclusion=${hasConclusion}`,
    );
  }

  console.log('======================================');
  if (hasFailures) {
    console.error('Seed integrity check FAILED.');
    process.exit(1);
  }
  console.log('All seed integrity checks PASSED.\n');
}

main();
