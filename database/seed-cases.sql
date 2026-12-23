-- ============================================================================
-- CASE ZERO — Idempotent Seed Data for 3 Playable Mysteries
-- ============================================================================
-- Execute AFTER database/schema.sql in the Supabase SQL Editor.
-- Safe to re-run multiple times (fixed UUIDs + ON CONFLICT DO NOTHING).
--
-- Seeded Cases:
--   1. The Missing Exhibition Artifact  (Logical Mystery,   Beginner)
--   2. The Disappearing Water           (Scientific Mystery, Intermediate)
--   3. The Suspicious Email             (Digital Literacy,   Intermediate)
-- ============================================================================

-- ============================================================================
-- 1. CASES
-- ============================================================================

insert into public.cases (id, title, category, difficulty, briefing, objective, status)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'The Missing Exhibition Artifact',
    'Logical Mystery',
    'Beginner',
    'Before opening night at the Alderbrook Civic Museum, the curators discovered that the Meridian Brass Astrolabe was missing from Display Case B. No glass was broken, and the perimeter alarm never triggered. Three staff members had access to Wing B the previous evening: Curator Elena Vance, Conservator Marcus Hale, and Facilities Lead Priya Nair. Examine the access logs, witness notes, and inventory records to reconstruct what happened.',
    'Determine who removed the Meridian Brass Astrolabe, why it was not stolen by an outside intruder, and which specific pieces of evidence prove your conclusion.',
    'published'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'The Disappearing Water',
    'Scientific Mystery',
    'Intermediate',
    'Every evening, the Northbridge Community Greenhouse fills its open rooftop holding tank to exactly 4,000 liters. By 07:00 the next morning, the tank consistently drops by roughly 380 liters — even though the automatic irrigation valve is scheduled to stay off overnight. Staff suspect a cracked pipe, a leaking valve, or overnight siphoning. Analyze the sensor telemetry, weather log, and maintenance notes to isolate the real mechanism.',
    'Identify the scientifically supported cause of the overnight water loss, explain why the alternative hypotheses are contradicted by the data, and cite the key measurements.',
    'published'
  ),
  (
    '30000000-0000-4000-8000-000000000003',
    'The Suspicious Email',
    'Digital Literacy',
    'Intermediate',
    'An accounting coordinator at Harborline Logistics received an urgent email appearing to come from the company CFO requesting an immediate update to a supplier bank account before a Friday wire cutoff. Before acting, the coordinator forwarded the email, raw headers, domain snapshot, and internal policy memo to the investigation desk. Assess whether the message is legitimate or a targeted phishing attempt.',
    'Deliver a clear verdict on the authenticity of the email, pinpoint the technical and social-engineering indicators that justify your verdict, and state the correct verification step.',
    'published'
  )
on conflict (id) do nothing;

-- ============================================================================
-- 2. EVIDENCE (5 items per case = 15 total)
-- ============================================================================

-- Case 1: The Missing Exhibition Artifact
insert into public.evidence (id, case_id, title, evidence_type, content, display_order)
values
  (
    '10000000-0000-4000-8001-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'Wing B Keycard Access Log',
    'log',
    '18:02 | Elena Vance (Badge #104) | Wing B Entry | OK' || E'\n' ||
    '18:45 | Elena Vance (Badge #104) | Wing B Exit  | OK' || E'\n' ||
    '19:12 | Priya Nair (Badge #219)  | Wing B Entry | OK' || E'\n' ||
    '19:27 | Priya Nair (Badge #219)  | Wing B Exit  | OK' || E'\n' ||
    '20:14 | Marcus Hale (Badge #118) | Wing B Entry | OK' || E'\n' ||
    '20:19 | Display Case B Sensor    | Magnetic Latch Opened (Authorized Key)' || E'\n' ||
    '20:41 | Marcus Hale (Badge #118) | Wing B Exit  | OK' || E'\n' ||
    '20:42 | Perimeter Alarm          | Armed — Zero Forced Entry Events Overnight',
    1
  ),
  (
    '10000000-0000-4000-8001-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'Display Case B Inspection Note',
    'report',
    'Inspection at 08:15 on opening day: Glass enclosure intact, seal undamaged, and magnetic latch properly relocked. No dust disturbance on the exterior frame. A single pair of white archival cotton gloves was left on the lower pedestal shelf. The brass mounting cradle was neatly padded with acid-free tissue paper rather than torn loose.',
    2
  ),
  (
    '10000000-0000-4000-8001-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'Night Security Corridor Summary',
    'transcript',
    'Officer D. Reyes statement: "I walked the main atrium at 19:25 and spoke briefly with Priya Nair while she tested an exit sign bulb. At 20:38 I noticed the freight elevator indicator drop from Floor 2 (Wing B) down to Basement Level B1 (Conservation Lab). I assumed it was routine prep for the morning gala."',
    3
  ),
  (
    '10000000-0000-4000-8001-000000000004',
    '10000000-0000-4000-8000-000000000001',
    'Conservation Lab Humidity Work Order',
    'document',
    'Work Order #CW-884 (Submitted 19:50, Priority: URGENT): Wing B HVAC diffuser above Display Case B reported fluctuating humidity spikes (68% RH, exceeding 45% brass artifact threshold). Standard protocol requires immediate relocation of sensitive metal artifacts to Climate Vault B1-C until stabilized. Signed electronically: M. Hale. Paper intake log was left blank due to printer outage.',
    4
  ),
  (
    '10000000-0000-4000-8001-000000000005',
    '10000000-0000-4000-8000-000000000001',
    'Gift Shop & Loading Dock Camera Note',
    'record',
    'Rear loading dock and public exits showed zero outbound parcels or bags after 18:00. One internal utility cart moved along the Basement B1 hallway at 20:44 pushing a cushioned transit crate labeled "TEMP-CLIMATE". Basement Vault B1-C door is electronic-log disabled during firmware maintenance from 20:00 to 21:00.',
    5
  ),

  -- Case 2: The Disappearing Water
  (
    '20000000-0000-4000-8001-000000000001',
    '20000000-0000-4000-8000-000000000002',
    'Overnight Tank Level & Flow Telemetry',
    'data',
    '20:00 | Tank Volume: 4,000 L | Outflow Meter: 0.0 L/min | Drain Valve: CLOSED' || E'\n' ||
    '22:00 | Tank Volume: 3,890 L | Outflow Meter: 0.0 L/min | Drain Valve: CLOSED' || E'\n' ||
    '00:00 | Tank Volume: 3,815 L | Outflow Meter: 0.0 L/min | Drain Valve: CLOSED' || E'\n' ||
    '02:00 | Tank Volume: 3,770 L | Outflow Meter: 0.0 L/min | Drain Valve: CLOSED' || E'\n' ||
    '04:00 | Tank Volume: 3,742 L | Outflow Meter: 0.0 L/min | Drain Valve: CLOSED' || E'\n' ||
    '06:00 | Tank Volume: 3,665 L | Outflow Meter: 0.0 L/min | Drain Valve: CLOSED' || E'\n' ||
    '07:00 | Tank Volume: 3,620 L | Outflow Meter: 0.0 L/min | Drain Valve: CLOSED' || E'\n' ||
    'Note: Total loss = 380 L. Loss rate is fastest between 20:00-22:00 (55 L/h) and 04:00-07:00 (25-45 L/h), and slowest between 02:00-04:00 (14 L/h).',
    1
  ),
  (
    '20000000-0000-4000-8001-000000000002',
    '20000000-0000-4000-8000-000000000002',
    'Rooftop Weather & Air Sensor Log',
    'data',
    '20:00 | Ambient Air: 29 C | Relative Humidity: 22% | Wind Speed: 24 km/h | Tank Water Temp: 27 C' || E'\n' ||
    '00:00 | Ambient Air: 22 C | Relative Humidity: 38% | Wind Speed: 16 km/h | Tank Water Temp: 24 C' || E'\n' ||
    '03:00 | Ambient Air: 17 C | Relative Humidity: 62% | Wind Speed:  6 km/h | Tank Water Temp: 21 C' || E'\n' ||
    '06:00 | Ambient Air: 21 C | Relative Humidity: 31% | Wind Speed: 20 km/h | Tank Water Temp: 20 C' || E'\n' ||
    'Solar/Roof Deck Temp: Still radiating 33 C at 20:00 after a 36 C heatwave afternoon.',
    2
  ),
  (
    '20000000-0000-4000-8001-000000000003',
    '20000000-0000-4000-8000-000000000002',
    'Structural & Plumbing Inspection Report',
    'report',
    'Visual and dye-tablet check performed along all visible seams, base flanges, and concrete slab beneath the 6 m x 6 m open-top tank (36 m^2 surface area). Zero moisture stains, zero pooling, and no blue dye detected on the roof membrane or ceiling panels below. Pipe pressure held steady at 3.2 bar for 4 hours during a static isolation test.',
    3
  ),
  (
    '20000000-0000-4000-8001-000000000004',
    '20000000-0000-4000-8000-000000000002',
    'Tank Cover Maintenance History',
    'document',
    'Three weeks ago, the greenhouse team removed the dark floating shade cover to repair torn grommets and forgot to reinstall it. Before removal, overnight water loss averaged 18 L per night even during warm weather. The open surface area is 36 m^2 (a 380 L drop equals ~10.6 mm of water depth overnight).',
    4
  ),
  (
    '20000000-0000-4000-8001-000000000005',
    '20000000-0000-4000-8000-000000000002',
    'Rooftop Access & Motion Log',
    'log',
    'Rooftop hatch badge sensor recorded zero unlocks between 19:30 and 07:05. Motion camera facing the tank rim captured 11 hours of uninterrupted stillness with visible warm vapor drifting across the rim lights whenever wind speed exceeded 18 km/h.',
    5
  ),

  -- Case 3: The Suspicious Email
  (
    '30000000-0000-4000-8001-000000000001',
    '30000000-0000-4000-8000-000000000003',
    'Forwarded Email Body',
    'email',
    'From: "Daniel Mercer (CFO)" <d.mercer@harborline-logistics.com>' || E'\n' ||
    'To: accounting@harborline-logistics.com' || E'\n' ||
    'Subject: URGENT: Updated Wire Details for Apex Freight (Do Not Delay)' || E'\n' ||
    'Date: Friday, 15:47 UTC' || E'\n\n' ||
    'Hi team,' || E'\n' ||
    'I am boarding a flight and cannot take calls. Our carrier Apex Freight migrated banks this morning. Please update invoice #AF-90214 to the new routing account on the secure portal below before the 16:30 cutoff, or our shipment will be held at port.' || E'\n\n' ||
    'Verify & Update Account: http://harbor1ine-portal.support-verify.net/wire-update' || E'\n\n' ||
    'Handle this quietly until I land. — Daniel',
    1
  ),
  (
    '30000000-0000-4000-8001-000000000002',
    '30000000-0000-4000-8000-000000000003',
    'Raw SMTP Authentication Headers',
    'log',
    'Return-Path: <bounce@mailer-941.support-verify.net>' || E'\n' ||
    'Reply-To: d.mercer.exec@gmail.com' || E'\n' ||
    'Received-SPF: fail (harborline-logistics.com does not designate 198.51.100.77 as permitted sender)' || E'\n' ||
    'DKIM-Signature: none' || E'\n' ||
    'DMARC-Result: fail (p=quarantine)' || E'\n' ||
    'X-Originating-IP: 198.51.100.77',
    2
  ),
  (
    '30000000-0000-4000-8001-000000000003',
    '30000000-0000-4000-8000-000000000003',
    'Domain Registration Snapshot',
    'record',
    'Official Company Domain: harborline-logistics.com (registered 2016-04-11, DNSSEC enabled)' || E'\n' ||
    'Link Domain in Email: harbor1ine-portal.support-verify.net (base domain support-verify.net registered 2 days ago, note digit "1" replacing letter "l" in "harbor1ine", unencrypted HTTP scheme with no TLS certificate).',
    3
  ),
  (
    '30000000-0000-4000-8001-000000000004',
    '30000000-0000-4000-8000-000000000003',
    'Finance Control Policy Excerpt',
    'document',
    'Harborline Treasury Policy §4.2: "Vendor bank account changes MUST NEVER be processed solely from email instructions or external links. Staff must independently confirm the change using the pre-registered phone number on file inside the ERP directory, regardless of executive urgency claims."',
    4
  ),
  (
    '30000000-0000-4000-8001-000000000005',
    '30000000-0000-4000-8000-000000000003',
    'CFO Calendar & Travel Record',
    'timeline',
    '15:00–16:30 UTC (Friday): Internal Q4 Forecast Review (In-Person, Conference Room 3A). Assistant confirms Daniel Mercer has no scheduled flights until Tuesday morning and never sent any email regarding Apex Freight.',
    5
  )
on conflict (id) do nothing;

-- ============================================================================
-- 3. CANONICAL CLUE LINKS (PRIVATE — backend service_role ONLY)
-- ============================================================================

insert into public.case_clue_links (id, case_id, source_evidence_id, target_evidence_id, relationship_type)
values
  -- Case 1: The Missing Exhibition Artifact
  (
    '10000000-0000-4000-8002-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8001-000000000001',
    '10000000-0000-4000-8001-000000000002',
    'confirms_authorized_careful_removal'
  ),
  (
    '10000000-0000-4000-8002-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8001-000000000001',
    '10000000-0000-4000-8001-000000000004',
    'matches_access_time_to_work_order'
  ),
  (
    '10000000-0000-4000-8002-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8001-000000000003',
    '10000000-0000-4000-8001-000000000005',
    'tracks_internal_relocation_to_vault_b1'
  ),
  (
    '10000000-0000-4000-8002-000000000004',
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8001-000000000004',
    '10000000-0000-4000-8001-000000000005',
    'explains_temp_climate_crate_label'
  ),

  -- Case 2: The Disappearing Water
  (
    '20000000-0000-4000-8002-000000000001',
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8001-000000000001',
    '20000000-0000-4000-8001-000000000002',
    'correlates_loss_rate_with_humidity_and_wind'
  ),
  (
    '20000000-0000-4000-8002-000000000002',
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8001-000000000003',
    '20000000-0000-4000-8001-000000000001',
    'rules_out_structural_leak_hypothesis'
  ),
  (
    '20000000-0000-4000-8002-000000000003',
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8001-000000000004',
    '20000000-0000-4000-8001-000000000001',
    'establishes_baseline_before_and_after_cover_removal'
  ),
  (
    '20000000-0000-4000-8002-000000000004',
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8001-000000000005',
    '20000000-0000-4000-8001-000000000002',
    'confirms_vapor_loss_and_no_human_siphoning'
  ),

  -- Case 3: The Suspicious Email
  (
    '30000000-0000-4000-8002-000000000001',
    '30000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8001-000000000001',
    '30000000-0000-4000-8001-000000000002',
    'exposes_spoofed_sender_and_auth_failure'
  ),
  (
    '30000000-0000-4000-8002-000000000002',
    '30000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8001-000000000001',
    '30000000-0000-4000-8001-000000000003',
    'reveals_typosquatted_http_phishing_link'
  ),
  (
    '30000000-0000-4000-8002-000000000003',
    '30000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8001-000000000001',
    '30000000-0000-4000-8001-000000000005',
    'contradicts_cfo_boarding_flight_alibi'
  ),
  (
    '30000000-0000-4000-8002-000000000004',
    '30000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8001-000000000004',
    '30000000-0000-4000-8001-000000000001',
    'violates_mandatory_out_of_band_verification'
  )
on conflict (id) do nothing;

-- ============================================================================
-- 4. CASE RUBRICS, PROGRESSIVE HINTS & PRIVATE SOLUTIONS (service_role ONLY)
-- ============================================================================

insert into public.case_rubrics (id, case_id, criterion, weight, expected_signals, private_answer_data)
values
  -- --------------------------------------------------------------------------
  -- Case 1: The Missing Exhibition Artifact
  -- --------------------------------------------------------------------------
  (
    '10000000-0000-4000-8003-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'verdict_accuracy',
    40.00,
    '["marcus hale", "relocated", "climate vault", "b1-c", "humidity", "not stolen", "authorized"]'::jsonb,
    '{
      "expected_conclusion": "The Meridian Brass Astrolabe was NOT stolen. Conservator Marcus Hale relocated it at 20:19 using an authorized key to Basement Climate Vault B1-C under urgent Work Order #CW-884 after a Wing B HVAC humidity spike threatened the brass artifact. The paper intake log was blank due to a printer outage, and Vault B1-C electronic logs were down for firmware maintenance.",
      "acceptable_alternatives": [
        "Marcus Hale moved the astrolabe to the basement conservation lab/vault to protect it from humidity spikes, without updating the paper log.",
        "It was an internal emergency conservation transfer rather than a theft, though poor documentation caused the false alarm."
      ],
      "progressive_hints": [
        {
          "level": 1,
          "hint": "Compare the physical state of Display Case B with the access log timestamps. Does the scene look like a hurried break-in or careful handling?"
        },
        {
          "level": 2,
          "hint": "Look closely at who entered Wing B at 20:14 and compare that timestamp against Work Order #CW-884 and the night guard''s elevator observation."
        },
        {
          "level": 3,
          "hint": "Follow the artifact downward instead of out the door: check what happened on the freight elevator at 20:38 and the TEMP-CLIMATE crate on Basement B1 at 20:44."
        }
      ]
    }'::jsonb
  ),
  (
    '10000000-0000-4000-8003-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'evidence_synthesis',
    35.00,
    '["20:14", "20:19", "cw-884", "freight elevator", "temp-climate", "white archival cotton gloves", "zero forced entry"]'::jsonb,
    '{"key_evidence_ids": ["10000000-0000-4000-8001-000000000001", "10000000-0000-4000-8001-000000000002", "10000000-0000-4000-8001-000000000003", "10000000-0000-4000-8001-000000000004", "10000000-0000-4000-8001-000000000005"]}'::jsonb
  ),
  (
    '10000000-0000-4000-8003-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'logical_exclusion',
    25.00,
    '["elena vance", "priya nair", "no outbound parcels", "no broken glass", "printer outage", "firmware maintenance"]'::jsonb,
    '{"eliminated_hypotheses": ["External burglary", "Theft by Elena Vance or Priya Nair"]}'::jsonb
  ),

  -- --------------------------------------------------------------------------
  -- Case 2: The Disappearing Water
  -- --------------------------------------------------------------------------
  (
    '20000000-0000-4000-8003-000000000001',
    '20000000-0000-4000-8000-000000000002',
    'verdict_accuracy',
    40.00,
    '["evaporation", "open tank", "missing cover", "floating shade cover", "humidity", "wind", "warm water"]'::jsonb,
    '{
      "expected_conclusion": "The 380 L overnight water loss (~10.6 mm depth across 36 m^2) is caused by rapid evaporation from the uncovered rooftop holding tank after the floating shade cover was removed for repairs. Warm water/deck temperatures, low relative humidity, and brisk wind drove high evaporation rates, dropping sharply when humidity rose and wind slowed around 02:00-04:00.",
      "acceptable_alternatives": [
        "Evaporation accelerated by the missing shade cover, warm water temperature, dry air, and wind — not a leak or siphoning."
      ],
      "progressive_hints": [
        {
          "level": 1,
          "hint": "A constant leak drains at a steady rate (or proportional to water depth). Does the overnight volume drop steadily, or does it slow down and speed up?"
        },
        {
          "level": 2,
          "hint": "Plot the hourly water loss from the telemetry log side-by-side with the wind speed and relative humidity in the weather log, especially between 02:00 and 04:00."
        },
        {
          "level": 3,
          "hint": "Compare the tank''s baseline overnight loss before and after the floating shade cover was removed three weeks ago."
        }
      ]
    }'::jsonb
  ),
  (
    '20000000-0000-4000-8003-000000000002',
    '20000000-0000-4000-8000-000000000002',
    'evidence_synthesis',
    35.00,
    '["55 l/h", "14 l/h", "22%", "62%", "24 km/h", "6 km/h", "36 m", "18 l", "vapor"]'::jsonb,
    '{"key_evidence_ids": ["20000000-0000-4000-8001-000000000001", "20000000-0000-4000-8001-000000000002", "20000000-0000-4000-8001-000000000003", "20000000-0000-4000-8001-000000000004", "20000000-0000-4000-8001-000000000005"]}'::jsonb
  ),
  (
    '20000000-0000-4000-8003-000000000003',
    '20000000-0000-4000-8000-000000000002',
    'logical_exclusion',
    25.00,
    '["no dye", "3.2 bar", "zero unlocks", "outflow meter", "0.0 l/min", "no siphoning", "no leak"]'::jsonb,
    '{"eliminated_hypotheses": ["Cracked tank or leaking pipe", "Manual overnight siphoning", "Scheduled irrigation valve malfunction"]}'::jsonb
  ),

  -- --------------------------------------------------------------------------
  -- Case 3: The Suspicious Email
  -- --------------------------------------------------------------------------
  (
    '30000000-0000-4000-8003-000000000001',
    '30000000-0000-4000-8000-000000000003',
    'verdict_accuracy',
    40.00,
    '["phishing", "bec", "business email compromise", "spoofed", "fraudulent", "scam", "do not click", "do not wire"]'::jsonb,
    '{
      "expected_conclusion": "The email is a fraudulent phishing / Business Email Compromise (BEC) attempt impersonating CFO Daniel Mercer. It fails SPF, DKIM, and DMARC authentication, redirects replies to an external Gmail address, links to a newly registered unencrypted typosquatted domain (harbor1ine-portal.support-verify.net), contradicts the CFO''s actual schedule, and violates Harborline''s out-of-band verification policy.",
      "acceptable_alternatives": [
        "Email spoofing / impersonation attack targeting payment redirection; must be reported to security and never acted upon without out-of-band phone verification."
      ],
      "progressive_hints": [
        {
          "level": 1,
          "hint": "Ignore the display name for a moment. Check the email headers (Return-Path, Reply-To, SPF, DKIM, DMARC) to see whether the sender is genuinely authorized."
        },
        {
          "level": 2,
          "hint": "Inspect every single character of the URL and check how old the domain is and whether it uses HTTPS."
        },
        {
          "level": 3,
          "hint": "Compare the CFO''s urgent flight claim against his actual calendar, then check Treasury Policy §4.2 for the required verification action."
        }
      ]
    }'::jsonb
  ),
  (
    '30000000-0000-4000-8003-000000000002',
    '30000000-0000-4000-8000-000000000003',
    'evidence_synthesis',
    35.00,
    '["spf", "dkim", "dmarc", "reply-to", "gmail", "harbor1ine", "support-verify.net", "2 days", "http", "conference room 3a"]'::jsonb,
    '{"key_evidence_ids": ["30000000-0000-4000-8001-000000000001", "30000000-0000-4000-8001-000000000002", "30000000-0000-4000-8001-000000000003", "30000000-0000-4000-8001-000000000004", "30000000-0000-4000-8001-000000000005"]}'::jsonb
  ),
  (
    '30000000-0000-4000-8003-000000000003',
    '30000000-0000-4000-8000-000000000003',
    'verification_protocol',
    25.00,
    '["urgency", "secrecy", "phone", "out-of-band", "erp", "treasury policy", "4.2", "independently confirm"]'::jsonb,
    '{"required_action": "Do not click the link or update bank details. Independently verify via pre-registered phone number in the ERP directory and escalate to Security."}'::jsonb
  )
on conflict (id) do nothing;
