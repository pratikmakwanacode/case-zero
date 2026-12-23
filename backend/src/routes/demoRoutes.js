import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getActiveSupabaseClient } from '../config/supabase.js';

const router = Router();

const FEATURED_CASE_ID = '10000000-0000-4000-8000-000000000001';

// Safe public fallback for standalone local/offline demos (contains ZERO private rubric/solution fields)
const FALLBACK_DEMO_CASE = {
  id: FEATURED_CASE_ID,
  title: 'The Missing Exhibition Artifact',
  category: 'Logical Mystery',
  difficulty: 'Beginner',
  briefing:
    'Before opening night at the Alderbrook Civic Museum, the curators discovered that the Meridian Brass Astrolabe was missing from Display Case B. No glass was broken, and the perimeter alarm never triggered. Three staff members had access to Wing B the previous evening: Curator Elena Vance, Conservator Marcus Hale, and Facilities Lead Priya Nair.',
  objective:
    'Determine who removed the Meridian Brass Astrolabe, why it was not stolen by an outside intruder, and which specific pieces of evidence prove your conclusion.',
  status: 'published',
};

const FALLBACK_DEMO_EVIDENCE = [
  {
    id: '10000000-0000-4000-8001-000000000001',
    case_id: FEATURED_CASE_ID,
    title: 'Wing B Keycard Access Log',
    evidence_type: 'log',
    content:
      '18:02 | Elena Vance (Badge #104) | Wing B Entry | OK\n18:45 | Elena Vance (Badge #104) | Wing B Exit  | OK\n19:12 | Priya Nair (Badge #219)  | Wing B Entry | OK\n19:27 | Priya Nair (Badge #219)  | Wing B Exit  | OK\n20:14 | Marcus Hale (Badge #118) | Wing B Entry | OK\n20:19 | Display Case B Sensor    | Magnetic Latch Opened (Authorized Key)\n20:41 | Marcus Hale (Badge #118) | Wing B Exit  | OK\n20:42 | Perimeter Alarm          | Armed — Zero Forced Entry Events Overnight',
    display_order: 1,
  },
  {
    id: '10000000-0000-4000-8001-000000000002',
    case_id: FEATURED_CASE_ID,
    title: 'Display Case B Inspection Note',
    evidence_type: 'report',
    content:
      'Inspection at 08:15 on opening day: Glass enclosure intact, seal undamaged, and magnetic latch properly relocked. No dust disturbance on the exterior frame. A single pair of white archival cotton gloves was left on the lower pedestal shelf. The brass mounting cradle was neatly padded with acid-free tissue paper rather than torn loose.',
    display_order: 2,
  },
  {
    id: '10000000-0000-4000-8001-000000000003',
    case_id: FEATURED_CASE_ID,
    title: 'Night Security Corridor Summary',
    evidence_type: 'transcript',
    content:
      'Officer D. Reyes statement: "I walked the main atrium at 19:25 and spoke briefly with Priya Nair while she tested an exit sign bulb. At 20:38 I noticed the freight elevator indicator drop from Floor 2 (Wing B) down to Basement Level B1 (Conservation Lab). I assumed it was routine prep for the morning gala."',
    display_order: 3,
  },
  {
    id: '10000000-0000-4000-8001-000000000004',
    case_id: FEATURED_CASE_ID,
    title: 'Conservation Lab Humidity Work Order',
    evidence_type: 'document',
    content:
      'Work Order #CW-884 (Submitted 19:50, Priority: URGENT): Wing B HVAC diffuser above Display Case B reported fluctuating humidity spikes (68% RH, exceeding 45% brass artifact threshold). Standard protocol requires immediate relocation of sensitive metal artifacts to Climate Vault B1-C until stabilized. Signed electronically: M. Hale. Paper intake log was left blank due to printer outage.',
    display_order: 4,
  },
  {
    id: '10000000-0000-4000-8001-000000000005',
    case_id: FEATURED_CASE_ID,
    title: 'Gift Shop & Loading Dock Camera Note',
    evidence_type: 'record',
    content:
      'Rear loading dock and public exits showed zero outbound parcels or bags after 18:00. One internal utility cart moved along the Basement B1 hallway at 20:44 pushing a cushioned transit crate labeled "TEMP-CLIMATE". Basement Vault B1-C door is electronic-log disabled during firmware maintenance from 20:00 to 21:00.',
    display_order: 5,
  },
];

const demoRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many demo requests. Please wait a moment.',
    },
  },
});

router.get('/case', demoRateLimiter, async (_req, res, next) => {
  try {
    const supabase = getActiveSupabaseClient();
    if (!supabase) {
      return res.status(200).json({
        case: FALLBACK_DEMO_CASE,
        evidence: FALLBACK_DEMO_EVIDENCE,
      });
    }

    const [caseRes, evidenceRes] = await Promise.all([
      supabase
        .from('cases')
        .select('id, title, category, difficulty, briefing, objective, status, created_at')
        .eq('id', FEATURED_CASE_ID)
        .eq('status', 'published')
        .maybeSingle(),
      supabase
        .from('evidence')
        .select('id, case_id, title, evidence_type, content, display_order')
        .eq('case_id', FEATURED_CASE_ID)
        .order('display_order', { ascending: true }),
    ]);

    if (caseRes.error || !caseRes.data) {
      return res.status(200).json({
        case: FALLBACK_DEMO_CASE,
        evidence: FALLBACK_DEMO_EVIDENCE,
      });
    }

    return res.status(200).json({
      case: caseRes.data,
      evidence: evidenceRes.data ?? FALLBACK_DEMO_EVIDENCE,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
