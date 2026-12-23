# CASE ZERO — Case Design & Evidence Blueprint

All CASE ZERO dossiers are fictional, non-graphic learning scenarios seeded idempotently via [`database/seed-cases.sql`](../database/seed-cases.sql). Each case contains **5 evidence items**, **4 canonical clue links** (hidden from clients in `case_clue_links`), **3 progressive hints**, an expected conclusion, and acceptable alternatives.

---

## Case 1: The Missing Exhibition Artifact

- **Case ID:** `10000000-0000-4000-8000-000000000001`
- **Category:** `Logical Mystery`
- **Difficulty:** `Beginner`
- **Target Skills:** Logical Reasoning, Observation, Critical Thinking, Decision Making, Problem Solving
- **Briefing Summary:** Before opening night at the Alderbrook Civic Museum, curators discovered the Meridian Brass Astrolabe missing from Display Case B. No glass was broken and the perimeter alarm never triggered. Three staff members accessed Wing B the previous evening: Curator Elena Vance, Conservator Marcus Hale, and Facilities Lead Priya Nair.

### Evidence List

| Code | Type | Title | Key Signal |
| --- | --- | --- | --- |
| `EV-01` | `log` | Wing B Keycard Access Log | Marcus Hale (`#118`) entered Wing B at `20:14`, Display Case B opened via authorized key at `20:19`, exited `20:41`; zero forced entry. |
| `EV-02` | `report` | Display Case B Inspection Note | Intact glass, relocked latch, padded cradle with acid-free tissue, white archival cotton gloves left behind. |
| `EV-03` | `transcript` | Night Security Corridor Summary | Guard spoke with Priya Nair at `19:25`; saw freight elevator drop from Floor 2 (Wing B) to Basement B1 (Conservation Lab) at `20:38`. |
| `EV-04` | `document` | Conservation Lab Humidity Work Order | Urgent Work Order `#CW-884` (`19:50`) signed by M. Hale: HVAC humidity spike (`68% RH`) required relocating brass artifacts to Climate Vault `B1-C`; printer outage left paper log blank. |
| `EV-05` | `record` | Gift Shop & Loading Dock Camera Note | Zero outbound parcels after `18:00`; utility cart moved a cushioned `TEMP-CLIMATE` crate along Basement B1 at `20:44` while Vault `B1-C` electronic logs were in firmware maintenance. |

### Canonical Clue Relationships

1. `EV-01` → `EV-02`: `confirms_authorized_careful_removal`
2. `EV-01` → `EV-04`: `matches_access_time_to_work_order`
3. `EV-03` → `EV-05`: `tracks_internal_relocation_to_vault_b1`
4. `EV-04` → `EV-05`: `explains_temp_climate_crate_label`

### Expected vs. Acceptable Conclusions

- **Expected Conclusion:** The Meridian Brass Astrolabe was **not** stolen. Conservator Marcus Hale relocated it at `20:19` using an authorized key to Basement Climate Vault `B1-C` under urgent Work Order `#CW-884` after a Wing B HVAC humidity spike. A printer outage and firmware maintenance explain the missing intake logs.
- **Acceptable Alternatives:**
  - Marcus Hale moved the astrolabe to the basement conservation lab/vault to protect it from humidity spikes, without updating the paper log.
  - It was an internal emergency conservation transfer rather than a theft, though poor documentation caused the false alarm.

---

## Case 2: The Disappearing Water

- **Case ID:** `20000000-0000-4000-8000-000000000002`
- **Category:** `Scientific Mystery`
- **Difficulty:** `Intermediate`
- **Target Skills:** Scientific Thinking, Critical Thinking, Observation, Logical Reasoning, Problem Solving
- **Briefing Summary:** Northbridge Community Greenhouse fills its open rooftop tank to `4,000 L` each evening, yet loses ~`380 L` by `07:00` even with the irrigation valve closed. Staff suspect a cracked pipe, leaking valve, or overnight siphoning.

### Evidence List

| Code | Type | Title | Key Signal |
| --- | --- | --- | --- |
| `EV-01` | `data` | Overnight Tank Level & Flow Telemetry | Outflow meter `0.0 L/min`; drain closed. Loss is fastest `20:00–22:00` (`55 L/h`) and `04:00–07:00` (`25–45 L/h`), slowest `02:00–04:00` (`14 L/h`). |
| `EV-02` | `data` | Rooftop Weather & Air Sensor Log | Dry warm air & brisk wind at `20:00` (`29°C`, `22% RH`, `24 km/h`); cool humid calm at `03:00` (`17°C`, `62% RH`, `6 km/h`); dry wind returns by `06:00` (`20 km/h`). |
| `EV-03` | `report` | Structural & Plumbing Inspection Report | Dye-tablet test negative; zero moisture stains below the `6 m × 6 m` (`36 m²`) tank; static pipe pressure held steady at `3.2 bar`. |
| `EV-04` | `document` | Tank Cover Maintenance History | Floating shade cover removed 3 weeks ago for grommet repair and not reinstalled. Prior overnight loss averaged `18 L`; `380 L` over `36 m²` equals ~`10.6 mm` depth. |
| `EV-05` | `log` | Rooftop Access & Motion Log | Zero badge unlocks `19:30–07:05`; camera captured 11 hours of stillness with warm vapor drifting across rim lights when wind exceeded `18 km/h`. |

### Canonical Clue Relationships

1. `EV-01` → `EV-02`: `correlates_loss_rate_with_humidity_and_wind`
2. `EV-03` → `EV-01`: `rules_out_structural_leak_hypothesis`
3. `EV-04` → `EV-01`: `establishes_baseline_before_and_after_cover_removal`
4. `EV-05` → `EV-02`: `confirms_vapor_loss_and_no_human_siphoning`

### Expected vs. Acceptable Conclusions

- **Expected Conclusion:** The `380 L` overnight loss (~`10.6 mm` across `36 m²`) is caused by **rapid evaporation** from the uncovered rooftop tank after the floating shade cover was removed. Warm water/deck temperatures, low humidity, and brisk wind accelerated evaporation, slowing sharply when humidity rose and wind dropped between `02:00` and `04:00`.
- **Acceptable Alternatives:**
  - Evaporation accelerated by the missing shade cover, warm water temperature, dry air, and wind — not a leak or siphoning.

---

## Case 3: The Suspicious Email

- **Case ID:** `30000000-0000-4000-8000-000000000003`
- **Category:** `Digital Literacy`
- **Difficulty:** `Intermediate`
- **Target Skills:** Digital Literacy, Decision Making, Critical Thinking, Observation, Logical Reasoning
- **Briefing Summary:** An accounting coordinator at Harborline Logistics received an urgent Friday email appearing to come from the CFO requesting an immediate carrier bank account update before a `16:30` wire cutoff.

### Evidence List

| Code | Type | Title | Key Signal |
| --- | --- | --- | --- |
| `EV-01` | `email` | Forwarded Email Body | Spoofed CFO display name, urgency ("boarding a flight"), secrecy ("handle this quietly"), and external HTTP link. |
| `EV-02` | `log` | Raw SMTP Authentication Headers | `Return-Path: bounce@mailer-941.support-verify.net`, `Reply-To: d.mercer.exec@gmail.com`, `SPF: fail`, `DKIM: none`, `DMARC: fail`. |
| `EV-03` | `record` | Domain Registration Snapshot | Official domain is `harborline-logistics.com` (2016); link uses typosquatted `harbor1ine-portal.support-verify.net` (`1` instead of `l`), registered 2 days ago, unencrypted HTTP. |
| `EV-04` | `document` | Finance Control Policy Excerpt | Treasury Policy §4.2 forbids email/link-only bank changes; requires out-of-band confirmation via the pre-registered ERP directory phone number. |
| `EV-05` | `timeline` | CFO Calendar & Travel Record | CFO was in an in-person Q4 review (`15:00–16:30 UTC`, Conference Room 3A) with no flight until Tuesday. |

### Canonical Clue Relationships

1. `EV-01` → `EV-02`: `exposes_spoofed_sender_and_auth_failure`
2. `EV-01` → `EV-03`: `reveals_typosquatted_http_phishing_link`
3. `EV-01` → `EV-05`: `contradicts_cfo_boarding_flight_alibi`
4. `EV-04` → `EV-01`: `violates_mandatory_out_of_band_verification`

### Expected vs. Acceptable Conclusions

- **Expected Conclusion:** The message is a fraudulent **phishing / Business Email Compromise (BEC)** attempt impersonating CFO Daniel Mercer. It fails SPF, DKIM, and DMARC, redirects replies to Gmail, links to a newly registered unencrypted typosquatted domain (`harbor1ine-portal.support-verify.net`), contradicts the CFO's calendar, and violates Treasury Policy §4.2's out-of-band phone verification rule.
- **Acceptable Alternatives:**
  - Email spoofing / impersonation attack targeting payment redirection; must be reported to security and never acted upon without out-of-band phone verification.
