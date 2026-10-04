# BrightMind (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities using **EMERGENT_LLM_KEY** (text/vision + hosted STT) while keeping the product easy to use on phone + computer.
- Provide a **personal AI suite** with multiple deeply integrated “Studios” and persistent project history.
- Ensure outputs across the suite behave like **living documents**: editable, refinable, and narratable.
- Maintain **production reliability** (clean boot, correct CORS/cookie behavior, health probes) so deployments don’t fail silently.
- Enable **real monetization** via Stripe subscription paywall (trial → subscription lifecycle) in production.
- Provide an **owner/operator monetization cockpit**: earnings visibility, promo codes, self-serve billing, and growth levers (referrals + revenue chart).
- Ensure **deployment readiness** under Emergent production constraints (resource limits, dependency install stability, bounded queries, safe env defaults).
- **Mobile-first UX objective (Phase 40):** Optimize core flows for phone users (viewport correctness, safe-areas, composer ergonomics, iOS Safari quirks, performance feel).
- **Tarot quality objective (Phase 41):** Ensure Tarot spread logic is correct and interpretations consistently cover every position, including **shadow cards per position**.
- **Writing/Book tools objective (Phase 42):** Make the Book Builder + Picture Book viewer feel fast, controllable, and editable per page (manual prompts + regenerate per illustration).
- **Self discovery objective refinement (Phase 35.1):** “Getting to Know You” should support **profiles about yourself by default**, in addition to other people.
- **Account security objective (Phase 43):** Provide self-service password change for (a) regular app logins and (b) admin cockpit credentials.
- **Self Improvement truth objective (Phase 44):** Add a “Don’t Sugarcoat It” room that delivers the most direct, analytical, hard-to-hear truth (grounded in the user’s own words) with strict safety guardrails.
- **Self Improvement follow-through objective (Phase 44.1):** Let users **save/share actionable plans** from blunt feedback so it becomes an ongoing habit loop, not just a read.
- **Privacy-first face analysis objective (Phase 45):** Add an in-app **Face Analysis Studio** where a scan runs **entirely on-device** (no photo upload) and only anonymized geometric ratios are sent to the backend for an **entertainment-only** AI reading, with 18+ consent + strict guardrails.

### Core capabilities (Studios)
- **Chat** (multi-turn)
- **Analyze** (psychological/relationship breakdowns; Vision OCR via image paste/upload)
- **Journal** (reflect + dictation + attachments)
- **Story/Memoir/Article** (longform writing with illustration prompts; cast/continuity tooling)
- **Ad Studio** (structured ad/campaign generator)
- **Music Video Studio** (treatments + timed shot lists + promptable visuals)
- **Imagine Studio** (image generation)
- **PDF** (upload → summarize/Q&A)
- **Tarot Studio** (Learn, Pull, Interpret + **Star Chart** + **Spirit Quiz**)
- **Songwriting Studio** (Poetry + Lyrics + transformations + **Notation Studio (credit-gated)**)
- **Animal Kingdom** (Pets · Wildlife · Community)
- **Shopping** (Products · My Skin · Compare)
- **Self Improvement** (Overall Perspective · Red Flags · **Don’t Sugarcoat It** · Daily Encouragement · Better Me · Resources · Career Paths · Growth Timeline · **Getting to Know You**)
- **Reminders & Schedule** (Quick Add · Today · Upcoming · Calendar · Push Alarms)
- **Financial Studio** (Bill Breakdown · Budget Helper · Resources)
- **Face Analysis Studio** (Consent gate → Upload/Camera → On-device scan → AI reading; photo never leaves device)

### Phase 16 goal (complete)
- Rebrand app to **“BrightMind · Uniquely You”**.
- Add deep custom interpretations for:
  - Natal **Star Chart**
  - **Spirit Quiz** profile (MBTI + archetypes + animal guide)

### Phase 17 goal (complete)
Across studio tools, enable:
1) **Editable output/canvas** (user can edit generated text)
2) **Back-and-forth conversational refinement** inside the studio workspace (chat thread)
3) **“Apply to canvas”** workflow for assistant-proposed revisions

### Security objective (Phase 18.1) (complete)
- Remove sensitive auth tokens from `localStorage` and move sessions to **httpOnly cookies**.

### Refactor objective (Phase 18.2) (complete, selectively)
- Reduce fragility by splitting the highest-risk giant frontend file and extracting new backend logic.

### Audio objective (Phase 19) (complete)
- Add free, zero-key voice playback for interpretation canvases using browser-native **speechSynthesis**.

### Production reliability objective (Phase 20) (complete in code; requires user redeploy)
- Ensure the backend reliably boots in production and is observable via health endpoints.
- Ensure cookie auth works under CORS rules in production browsers.

### Monetization objective (Phase 21) — Stripe Live Payments (complete in code/preview; requires user redeploy)
- Run paywall in Stripe Live mode.
- Ensure live checkout + subscription lifecycle events update user subscription state.
- Ensure admin + honored guest correctly bypass paywall (no lockout regressions).

### Monetization suite objective (Phase 22) (complete in code/preview; requires user redeploy)
- Owner/admin earnings dashboard.
- Promo code creation inside admin cockpit.
- End-user billing page.
- Stripe integration stability under **stripe-python v15**.

### Growth suite objective (Phase 23) (complete in code/preview; requires user redeploy)
- Admin revenue chart.
- Referral rewards.
- Subscription-state correctness.

### Self Improvement objective (Phase 24) (complete in code/preview; requires user redeploy)
- Self Improvement Studio rooms + aggregation, guardrails + caching.

### Animal Kingdom objective (Phase 24b) (complete in code/preview; requires user redeploy)
- Expanded Pets page with curated dog resources + tips + CTA.

### Reminders objective (Phase 25) (complete in code/preview; requires user redeploy)
- ADHD-friendly scheduling with quick add + calendar + repeats.
- Real push notifications via VAPID.

### Self Improvement expansion objective (Phase 26) (complete in code/preview; requires user redeploy)
- Career Paths room.
- Growth Timeline backed by snapshots.

### Phase 27 — Notation Studio + Credits objective (complete in code/preview)
- Embedded static notation composer via iframe.
- Credits currency and gating.

### Phase 28 — Quality Pass + Personalized Readings Consistency (complete in code/preview)
- Hook dependency + localStorage audit.
- Personalized Readings injection across studios.

### Phase 29 — Deployment Readiness Fixes (P0) (complete in code/preview; requires user redeploy)
- ENV typo fix for DB name.
- Hosted STT (Whisper) for safe pods.
- Bounded query limits.

### Phase 30 — Navigation / Library / Onboarding / PWA UX Overhaul (P0)
**Status:** ✅ Completed in code + verified in Preview via screenshots.

### Phase 31 — Live Dictation (Emergent-managed Whisper) (P0)
**Status:** ✅ Completed in code + verified via curl + Playwright screenshots.

### Phase 32 — Critical UX + Writing Expansion Backlog
**Status:** ✅ Major items complete.

Completed in Phase 32 so far
1) **P0 — Fix image generation vs analysis routing bug** ✅
2) **P0 — Cross-browser live dictation in Composer** ✅
3) **P0 — Remove forced “prompt library / click Blank” gate** ✅
4) **P0 — First-time Welcome/Intro Modal** ✅
5) **P0 — Article writing mode** ✅
6) **P0 — Book Builder workspace** ✅ (verified: `/app/test_reports/iteration_25.json`)

### Phase 33 — Music Studio reliability
**Status:** ✅ Completed.
- Notation note-click audio restored.

### Phase 34 — Financial Studio
**Status:** ✅ Completed in frontend.

### Phase 35 — Getting to Know You (Self Improvement/Writing sub-studio)
**Status:** ✅ Shipped (backend + frontend), now entering iteration.
- Backend: `/app/backend/getting_to_know_you.py` (gtky_profiles)
- Frontend: `/app/frontend/src/pages/selfimprovement/GettingToKnowYouPage.js`
- Verification: backend curl end-to-end + frontend build checks

### Phase 35.1 — GTKY iteration (planned)
**Status:** ⏳ Planned.
- Add default “About Me” profile for the logged-in user.
- Allow creating profiles for other people as additional profiles.
- Improve UX so it doesn’t feel like a separate “blank database” studio.

### Phase 36 — Help/Guide (“Help Paige”)
**Status:** ✅ Completed.

### Phase 37 — Technical debt / maintainability
**Status:** ⏳ Not started (recurring).
- Backend: split `server.py` (≈3100 LOC) into routers/modules.
- Frontend: split `ChatPage.js` (≈1000 LOC) into smaller components.

### Phase 38 — Payments + Admin + Auth expansions (user approval required)
**Status:** ⏳ Not started.
- Razorpay integration (alongside Stripe)
- Admin activity log
- Email/password login integration

### Phase 39 — Music Studio expansion
**Status:** ⏳ Not started.
- Lyrics + Notation integration (overlay lyrics onto notation; export flows).

### Phase 40 — Mobile optimization pass
**Status:** ✅ Completed in code (verification constrained by tooling).
- `frontend/public/index.html`: `viewport-fit=cover`
- `frontend/src/App.css`: global mobile improvements
  - `@supports(height: 100dvh)` upgrade for `.h-screen` / `.min-h-screen`
  - safe-area utility classes: `.pb-safe` `.pt-safe` `.pl-safe` `.pr-safe`
  - `overflow-x:hidden` guard + `-webkit-text-size-adjust:100%`
  - tap highlight removal + momentum scroll for `.bm-scroll` and radix scroll areas
- `frontend/src/components/Composer.js`:
  - iOS auto-zoom fix (mobile textarea now 16px via `text-base`)
  - sticky composer clears home indicator (`pb-safe`)
  - mobile touch targets bumped to 44×44px (`h-11 w-11` on mobile, `sm:h-10 sm:w-10` on desktop)
- Testing note: `mcp_screenshot_tool` returned cached/byte-identical images regardless of viewport/script; relied on code audit + esbuild compile checks.

### Phase 41 — Tarot Shadow Pull correctness
**Status:** ✅ Shipped in code + verified via curl.
- Shadow Pull draws **one shadow card per position** (interleaved) when enabled.
- **Preset-spread interpret crash fixed**: when Shadow Pull doubles card count via `/tarot/draw_custom`, `PullTab.js` now sends `spread_id: drawn.spread.id` (=> `custom`) to `/conversations/{id}/tarot` to avoid backend count validation errors.
- Verification:
  - Reproduced old bug: `Spread three_card expects 3 cards, got 6` (HTTP 400)
  - Confirmed fix: interpret returns HTTP 200 with full 6-card, shadow-paired reading.

### Phase 42 — Book Builder / Picture Book controls + speed
**Status:** ✅ Partial: backend support added; viewer UI still pending.
- Backend `book_builder.py`:
  - `/suggest-prompt` endpoint added (AI suggests prompt without generating)
  - `/illustrate` endpoint now accepts `prompt` override (manual prompt per page)
  - Keeps any linked picture book pages synced when a section image regenerates

### Phase 43 — Self-service password changes
**Status:** ✅ Shipped end-to-end (backend + frontend) + verified via curl.

**Regular app accounts** (email/password at `/auth`, includes all 5 admin emails):
- Backend: `POST /api/auth/change-password` (in `backend/server.py`)
- Frontend: `frontend/src/components/SettingsDrawer.js` (dialog + validation)
- API: `AuthAPI.changePassword()` added to `frontend/src/lib/api.js`
- Reachability fix: `frontend/src/pages/StudiosHome.js` wired Sidebar → SettingsDrawer (was a no-op)

**Admin cockpit** (hidden `/admin`, separate credential system):
- Backend: `POST /api/admin/change-password`
  - migrated credentials from env-only to DB override (`admin_auth` singleton doc)
  - supports optional username change
  - takes effect immediately, no restart required
- Frontend: `frontend/src/pages/AdminPage.js` security card
- API: `AdminAPI.changePassword()` added to `frontend/src/lib/api.js`

### Phase 44 — Self Improvement “Don’t Sugarcoat It” room
**Status:** ✅ Shipped (backend + frontend) + verified via curl.
- Backend (`/app/backend/self_improvement.py`):
  - Added `DONT_SUGARCOAT_SYSTEM` prompt (strict blunt style rules + grounded claims + safety override)
  - Added `POST /api/selfimprovement/no-sugarcoat` with caching (`kind='no_sugarcoat'`), regen via `{force:true}`
  - Deliberately gated behind `MIN_MESSAGES_FOR_DEEP_ANALYSIS` to avoid invented harshness on thin data
- Frontend:
  - Added theme `selfimprovement/no-sugarcoat`
  - Added page `/app/frontend/src/pages/selfimprovement/DontSugarcoatPage.js`
  - Added route in `App.js`
  - Added a door in `SelfImprovementHome.js` (Self Improvement now 9 rooms)
  - Added `SelfImprovementAPI.noSugarcoat()` in `lib/api.js`

### Phase 44.1 — Don’t Sugarcoat It follow-through (banner + action plan export)
**Status:** ✅ Shipped end-to-end (backend + frontend) + verified via curl.

1) **Content Note Banner**
- Frontend: `DontSugarcoatPage.js` shows themed alert (“Blunt by design”) explaining tone + 988 mention.
- Shared component enhancement: `SelfImprovementReportCard` gained optional `headerExtra` prop.

2) **Action Plan Export / Save + Share**
- Backend (`/app/backend/self_improvement.py`):
  - Added `self_improvement_action_plans` collection
  - Endpoints:
    - `POST /api/selfimprovement/action-plans` (save) — max 50 plans/user
    - `GET  /api/selfimprovement/action-plans` (list mine)
    - `DELETE /api/selfimprovement/action-plans/{id}` (delete)
  - Verified via curl: save/list/delete all return 200.
- Frontend (`DontSugarcoatPage.js`):
  - Extracts only the "## What you actually need to do" section
  - Adds Save + Share + saved plans list
  - Shared component enhancement: `SelfImprovementReportCard` gained optional `onReport` callback and `footerExtra` slot
- API: `SelfImprovementAPI.saveActionPlan/listActionPlans/deleteActionPlan` added to `frontend/src/lib/api.js`.

### Phase 45 — Face Analysis Studio (NEW)
**Status:** ✅ Shipped in code + backend verified via curl; needs user UI click-through validation.

Goal: repurpose the uploaded “Website Embed Kit” concept as a native in-app studio.

**Backend (Phase 45 original — metrics-only, superseded by 45.1 below)**
- New module: `/app/backend/face_analysis.py`
- Router mounted in `server.py`.
- Model: Gemini via `emergentintegrations` + **EMERGENT_LLM_KEY**.

**Frontend (Phase 45 original)**
- On-device scan helper: `/app/frontend/src/lib/faceScan.js` (now unused by the page, kept in repo, harmless).

### Phase 45.1 — Face Analysis Deep Report expansion (227 tests, 18 zones, 5-photo capture)
**Status:** ✅ Shipped in code + backend verified end-to-end via curl with a real test photo; frontend compiles clean (esbuild); UI click-through blocked by screenshot-tool caching (same known limitation as Phase 40 — tool returns byte-identical screenshots regardless of script/viewport). Needs user manual validation.

**Why the pivot:** the original design kept photos 100% on-device (face-api.js landmarks → anonymized ratios only) specifically to avoid ever sending a photo to the server. The user's new ask (226+ specific named tests across 18 zones, including skin/color/style/treatment judgments) is impossible without an actual AI vision read of real photos, so this phase knowingly changes the privacy model: photos ARE sent once to generate the report, then are never persisted — only the generated report JSON is saved. Consent copy + theme subtitle updated to reflect this honestly.

**Backend**
- `/app/backend/face_catalogue_data.py` — data-only catalogue: 18 zones (General, Eyebrows, Eyes, Nose, Lips, Cheeks, Jaw, Chin, Smile, Neck, Ear, Skin, Color Palette, Hair, Expression & Motion, Youth & Aging, Style & Grooming, Treatments), 227 tests total, each tagged `measured` or `ai`. Helper fns: `catalogue_summary()`, `total_test_count()`, `zone_by_key()`, `full_catalogue_payload()`.
- `/app/backend/face_analysis.py` — rewritten:
  - `GET /api/face-analysis/catalogue` — returns slot defs + zone summary + full catalogue (for UI).
  - `POST /api/face-analysis/deep-interpret` — body `{images: {front, smile?, left?, right?, down?}}` (base64 or data-URL, front required). Single Gemini-vision call (`gemini-2.5-flash` via `ImageContent`) sends all provided photos + the full 227-test catalogue text, instructed to return STRICT JSON covering every test (short finding phrase + 0-100 score for `measured` tests). Response parsed with a code-fence-stripping + brace-extraction fallback; on parse failure, raw text is kept as `summary` with `parse_error: true` so the UI never shows a dead end.
  - `GET /api/face-analysis/profile` / `DELETE /api/face-analysis/profile` — unchanged shape, updated to the new report schema.
  - Verified via curl end-to-end (login → deep-interpret with a real downscaled test photo → got HTTP 200 with all 18 zones / all 227 tests present, valid JSON, no parse error → GET profile returned the saved report → DELETE returned ok). Took ~52s for a single front-only photo call.
- Guardrails updated in `DEEP_REPORT_SYSTEM`: entertainment/self-improvement framing (not medical), no age/race/ethnicity guessing, no ranked "attractiveness score" (per-test scores are trait-relative only), warm/constructive tone, strict JSON only.

**Frontend**
- `/app/frontend/src/pages/faceanalysis/FaceAnalysisHome.js` — fully rewritten:
  - Consent gate copy updated to disclose the new "sent once, never stored" model.
  - Capture step: checklist of 5 angle "slots" (front required; smile/left/right/down optional), each with Upload or Camera actions and a thumbnail/clear control.
  - Camera capture uses a single shared `Dialog` (one video element, opened per-slot) with the same mount-order-safe attach pattern that fixed the earlier mobile black-screen bug (`useEffect` keyed on the open slot attaches `stream` to `videoRef` only after React has committed the mounted `<video>`, not a `setTimeout`). **[SUPERSEDED — see Phase 45.2]**
  - Sticky "Generate my Deep Report" CTA (enabled once `front` is captured) → `analyzing` step → `results`.
  - Results: summary card (badges for test/zone counts + angles provided), Strengths/Growth-areas highlight cards, then a zone-by-zone `Accordion` listing every test's finding + a `Progress` score bar for `measured` tests. Share (condensed markdown via `QuickShareButton`), "New deep scan", and "Delete my saved report" actions.
- `/app/frontend/src/lib/api.js` — `FaceAnalysisAPI` updated: `catalogue()`, `deepInterpret(images)`, `get()`, `remove()` (old `interpret(metrics)` removed; no other callers referenced it).
- `/app/frontend/src/lib/studio-themes.js` — `faceanalysis` theme subtitle updated to match the new "analyzed once, never stored" privacy model (was "on-device... never leaves your device", now inaccurate).
- Verification: `esbuild` clean on both the page and the full `App.js` bundle; backend fully verified via curl (see above). Interactive UI click-through (consent → capture → camera dialog → results accordion) could not be captured via the screenshot tool in this session (tool returned identical screenshots regardless of script across 6 attempts — same documented limitation as Phase 40) — **user should manually click through the flow once** to confirm the camera dialog and accordion render as expected on their device.

---

## 2) Implementation Steps

### Phase 1 — Core POC
**Status:** ✅ Completed earlier.

### Phase 2 — V1 App Development
**Status:** ✅ Completed earlier.

### Phase 3 — Auth + Persistence + Conversation management
**Status:** ✅ Completed earlier.

### Phase 4 — UX overhaul (Studio Switcher) + Theme refresh
**Status:** ✅ Completed earlier.

### Phase 5 — Admin Backdoor / Dashboard
**Status:** ✅ Completed earlier.

### Phase 6 — Creative Flow Expansion
**Status:** ✅ Completed earlier.

### Phase 7 — Studios IA Refactor
**Status:** ✅ Completed earlier.

### Phase 8 — Character Sheets (Cast + Relationships)
**Status:** ✅ Completed earlier.

### Phase 9–15 — Major studio expansions
**Status:** ✅ Completed earlier.

### Phase 16–31 — Rebrand, UX, Monetization, STT, Navigation
**Status:** ✅ Completed in code/preview; production redeploy still required.

### Phase 32 — Writing expansion + friction fixes
**Status:** ✅ Completed and verified.

### Phase 33 — Music Studio reliability
**Status:** ✅ Completed.

### Phase 34 — Financial Studio
**Status:** ✅ Completed in frontend.

### Phase 35 — Getting to Know You
**Status:** ✅ Shipped; UX iteration planned.

### Phase 40 — Mobile optimization
**Status:** ✅ Completed (global CSS + composer fixes).

### Phase 41 — Tarot Shadow Pull correctness
**Status:** ✅ Completed + verified via curl.
- Follow-up: user UI validation recommended (pull 3-card preset with Shadow Pull ON; ensure interpret completes and includes each “· Shadow”).

### Phase 42 — Book Builder viewer controls + performance
**Status:** ⏳ Next iteration.
- Add in-viewer buttons:
  - “Suggest prompt” (calls `/suggest-prompt`)
  - “Edit prompt” (textarea)
  - “Regenerate illustration” (calls `/illustrate` with manual prompt)
  - “Auto mode” toggle (derived prompt) vs “Manual mode” (persist custom prompt)
- Reduce clunk:
  - prefetch next/prev page images
  - show skeletons for image load
  - keep viewer controls reachable on mobile (thumb-friendly, safe-area aware)

### Phase 35.1 — GTKY iteration
**Status:** ⏳ Next iteration.
- Auto-create “About Me” profile on first entry into GTKY.
- Add prominent “Me” shortcut + “Add another person”.
- (Optional) A first-run guided flow: add 3 source types → generate.

### Phase 45 — Face Analysis Studio
**Status:** ✅ Shipped in code.
- Follow-up: user manual UI validation (consent gate, upload/camera, scan success rate, readability on mobile, perf).
- (Optional hardening): add a tiny in-UI “privacy detail” drawer + add scan tips for common failures.

### Phase 45.2 — Camera black-screen bug: real fix (Dialog removed)
**Status:** ✅ Shipped in code. Backend unaffected. Needs user re-test (camera hardware can't be simulated by this session's tooling).

**Root cause finally identified:** Phase 45.1's camera used a Shadcn/Radix `Dialog` as the camera modal. Radix `Dialog.Content` is wrapped in `Presence` and is only mounted into the DOM *after* Radix's own open/animation logic runs — so even with a `useEffect` keyed on the active slot, `videoRef.current` could still be null or about to be replaced by the time the stream was ready on some mobile browsers. This was the exact same class of bug as the original "permission granted, screen stays black" issue, just reintroduced via the Dialog.

**Fix:** removed the `Dialog` entirely for the camera. The `<video>` element (and its overlay) is now **always mounted** in the DOM for the whole `capture` step — never conditionally rendered — and only toggled visually via a CSS class (`hidden` vs a fixed full-screen overlay). This guarantees `videoRef.current` is non-null *before* `getUserMedia` is ever called, so the stream is attached synchronously in `openCamera()` itself (no effect, no portal, no mount-order race possible). Also added: a loading spinner over the video while the permission prompt is pending, an `isSecureContext`/`mediaDevices` capability check with a clear error message, and a specific "permission denied" vs "unavailable" toast based on the error name.
- File: `/app/frontend/src/pages/faceanalysis/FaceAnalysisHome.js` (`attachStream`, `openCamera`, `stopCamera`, camera overlay JSX).
- Verification: esbuild clean (page + full bundle). Could not simulate real camera hardware/permissions in this session's tooling — **user must re-test on their phone** to confirm the live preview now shows video instead of black.

**Status:** ⏳ Follow-up (optional).
- Add strength meter + show/hide toggle
- Add “forgot password” email flow (requires email provider)
- Add session invalidation on password change (optional; currently stays signed in)

---

## 3) Next Actions (Updated)

### Immediate (P0)
1) **Admin login complaint triage** ⚠️
   - Confirm which published URL your friend is testing.
   - If they’re on a separate deployed URL, redeploy/DB sync is required (preview DB changes won’t exist there).
   - If needed: add a one-time production seeding/repair script or ensure the self-service password reset is available on that deployed environment.

2) **TTS upgrade (Emergent-managed TTS)** ⏳
   - Replace browser speechSynthesis (`useSpeech.js`/`SpeechControls.js`) with Emergent/OpenAI-compatible `/v1/audio/speech` flow (Option 1 selected).
   - Verify via curl + in-app playback.

3) **Face Analysis Deep Report — user validation** ✅ code shipped + backend verified via curl; needs click-through
   - User to verify in UI: consent → add 1-5 photos (upload or camera) → Generate Deep Report → zone-by-zone accordion renders → share/new-scan/delete all work.
   - Specifically re-verify the mobile camera dialog (Issue 2 from last session) actually shows a live preview, not a black screen.

4) **Tarot Shadow Pull + preset spread interpret fix — user validation** ✅ code shipped
   - User to verify UI flow works on a preset 3-card spread with Shadow Pull ON.

### Near-term (P1)
5) Book viewer performance + per-page illustration controls
6) GTKY “About Me” default profile
7) Add a lightweight UI regression checklist for mobile key flows (Auth → StudiosHome → Chat → Composer)

### Near-term (P1) — requires user go-ahead (credit conservation)
8) Google Sign-in integration (Emergent-managed)
9) Razorpay integration (alongside Stripe)
10) Admin activity log

### Next (P2)
11) Refactor monoliths
    - `server.py` split
    - `ChatPage.js` split
12) Lyrics + Notation integration

### Deferred / optional
13) Capacitor Android wrapper / app store prep
14) PayPal integration

### Blocked
15) `fal.ai` integration (needs API key)
16) Real music generation via Suno/Udio (needs API key)

---

## 4) Success Criteria
- The app remains a multi-studio ChatGPT replacement with persistent history.

### Phase 30 success — Studio-first navigation + Library + installability
- `Back to Studios` is obvious and accessible across pages.
- Per-studio Library lists only that studio’s interactions.
- PWA install prompt works and dismissal persists.

### Phase 31 success — Live Dictation
- Mic tap → speech appears in composer within a few seconds.
- Tap again → stops; mic released.
- Live dictation does **not** spam Saved Voice Memos.

### Phase 34 success — Financial Studio
- Financial Studio ships with coherent theme and useful workflows.
- No horizontal overflow on mobile.

### Phase 35 success — Getting to Know You
- Users can create a profile, add sources (notes/pastes, photos, PDFs), and generate:
  - a clear, chronological timeline (markdown)
  - a readable memoir narrative (markdown)
- Photos and PDFs are processed without storing raw media (only extracted_text retained).
- Synthesis runs in a single combined LLM call to conserve credits.

### Phase 40 success — Mobile optimization
- No iOS Safari input auto-zoom on tap.
- Sticky composer clears iPhone home indicator.
- No hidden content due to 100vh browser chrome issues on mobile.
- Touch targets meet ~44×44px minimum.

### Phase 41 success — Tarot Shadow Pull
- Shadow Pull draws **one shadow card per position**.
- Interpretation covers every position, including each “· Shadow” position, with no skipping.
- **Preset spread + shadow does not crash**: interpret succeeds even when card count doubles.

### Phase 42 success — Book Builder / Picture Book workflow
- Each page’s illustration can be:
  - auto-prompted
  - manually prompted
  - regenerated on demand
- Viewer is fast on mobile and controls are thumb-reachable.

### Phase 43 success — Password change
- Regular users/admin-email accounts can change their password in-app via Settings.
- Wrong current password is rejected.
- New password works immediately on next login.
- Admin cockpit credentials can be rotated without server restarts.

### Phase 44 success — Don’t Sugarcoat It
- The page consistently produces blunt, plain-language, analytical feedback grounded in the user’s writing.
- It never invents harshness when data is thin (insufficient-data gating works).
- Safety override triggers for crisis indicators (tone switches to direct care + support resources).
- Output is actionable: specific behaviors to stop/start + a clear happiness trajectory.

### Phase 44.1 success — Action Plan loop
- A blunt report includes a visible content note banner.
- The "What you actually need to do" section can be:
  - saved (persisting independently of regeneration)
  - revisited from a list
  - shared via a public link

### Phase 45.1 success — Face Analysis Deep Report
- Users must confirm 18+ + entertainment-only consent before capturing photos.
- Capture checklist: front photo required, 4 optional angles (smile/left/right/down), upload OR camera per slot.
- Camera dialog shows a live preview on both desktop and mobile (no black screen).
- Backend runs one AI vision pass over all provided photos against the full 227-test / 18-zone catalogue and returns a structured report (verified: all 227 tests present, valid JSON, in ~52s for a single photo).
- Photos are never persisted — only the generated report JSON is saved.
- Report respects guardrails: no medical claims, no age/race/ethnicity guesses, no ranked attractiveness score, warm/constructive tone.
- Results render as a summary + strengths/growth-areas + a zone-by-zone accordion with every test's finding (+ score bar for measured tests).
- Saved report can be shared (condensed markdown), re-generated ("New deep scan"), and deleted (privacy).

### Phase 46 — Forgot Password (email flow) + Admin password reset
**Status:** ✅ Shipped in code, fully verified end-to-end via curl (backend) + esbuild (frontend). Screenshot-tool click-through blocked again by the same tool-level caching issue seen in Phase 45.1 (identical screenshots regardless of script) — static render confirmed the page looks correct and matches theme.

**User decisions this session:**
- Email provider: **SendGrid** (user has not yet created an account / provided API key — explicitly chose to proceed with a dev-mode fallback now, wire up real SendGrid later by just adding env vars).
- Admin reset UX: **both** — admin can type a specific new password directly, AND trigger the same reset email flow a user would get themselves.
- Neither the "forgot password" flow nor the admin reset requires knowing the old/current password (this is distinct from the existing self-service `/api/auth/change-password`, which still correctly requires the current password for a logged-in user changing their own password voluntarily).

**Backend**
- New module `/app/backend/password_reset.py`:
  - `send_reset_email(to_email, token)` — sends via SendGrid when `SENDGRID_API_KEY` + `SENDER_EMAIL` are set in `backend/.env`; otherwise logs AND returns the raw reset link as a dev-mode fallback so the flow is fully testable with zero email setup. Flipping to real email later needs zero code changes — just fill in the two env vars.
  - `POST /api/auth/forgot-password` `{email}` — public. Always returns the same generic message regardless of whether the email exists (no account-existence leak in real-email mode). Issues a 30-minute single-use token stored in a new `password_reset_tokens` collection.
  - `POST /api/auth/reset-password` `{token, new_password}` — public, no old password required. Validates token exists/unused/unexpired, updates `password_hash`, marks token used.
  - `GET /api/admin/users/lookup?email=` — admin-only, returns the user doc (minus password_hash).
  - `POST /api/admin/users/{user_id}/reset-password` `{new_password}` — admin-only, sets the password directly, no old password needed.
  - `POST /api/admin/users/{user_id}/send-reset-email` — admin-only, issues a token and runs the same email/dev-link flow targeted at that specific user.
  - Mounted in `server.py` via `build_router(db, require_admin)`, reusing `hash_password` from `auth.py` and `require_admin` from `admin.py` — no duplicated auth logic.
- `backend/.env` additions (new vars only, did not touch protected ones): `FRONTEND_URL` (used to build the reset link), `SENDGRID_API_KEY` + `SENDER_EMAIL` (blank for now — dev-link fallback active).
- `pip install sendgrid` + `requirements.txt` refreshed via `pip freeze`.
- Verified via curl: forgot-password for an existing vs nonexistent email (identical generic response, dev link only attached for the real one); reset-password with a bad token (400), with the real token (200), and reusing the same token again (400, correctly rejected); logged in successfully with the new password afterward then reset it back. Admin: lookup existing user (200), lookup missing user (404), lookup without admin auth (401), created a disposable test user and confirmed admin-direct-password-set actually works (logged in with the admin-set password), and admin "send reset email" correctly returns a dev link.

**Frontend**
- `/app/frontend/src/pages/ForgotPasswordPage.js` (new) — email in, generic "check your email" confirmation out; shows the dev-mode reset link with a copy button + "Open reset link" shortcut when SendGrid isn't configured yet.
- `/app/frontend/src/pages/ResetPasswordPage.js` (new) — reads `?token=` from the URL, new password + confirm, no old password field at all.
- `/app/frontend/src/pages/AuthPage.js` — added a "Forgot password?" link next to the password label (login mode only).
- `App.js` — routes `/forgot-password` and `/reset-password` added (both public, no `RequireAuth` wrapper — a logged-out user must be able to reach them).
- `/app/frontend/src/pages/AdminPage.js` — new `AdminUserLookupCard`: search any user by email, then either set a specific new password directly or send them the same reset email, with the same dev-link fallback UI as the user-facing page.
- `/app/frontend/src/lib/api.js` — `AuthAPI.forgotPassword/resetPassword`, `AdminAPI.lookupUser/resetUserPassword/sendUserResetEmail`.
- Verification: esbuild clean on every touched/new file (`AuthPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `AdminPage`, `App.js`). Static screenshot of `/forgot-password` confirms correct theming/layout; full interactive click-through blocked by the screenshot tool's caching issue (same as Phase 45.1), not a code issue — backend is proven correct via curl end-to-end instead.

**Known follow-up (explicitly deferred by user):** real SendGrid credentials (API key + verified sender email) have not been provided yet — the dev-link fallback is active on both the user-facing and admin flows until those two env vars are filled in. No code changes will be needed when that happens.

### Phase 46 success — Forgot Password + Admin reset
- A logged-out user can click "Forgot password?" → enter their email → get a working reset link (shown on-screen today, emailed once SendGrid is configured) → set a new password with no old password required → log in with it.
- An admin can look up any user by email in the Admin Cockpit and either set a specific new password for them directly, or send them the same reset email — neither requires knowing the user's old password.
- Reset tokens are single-use and expire after 30 minutes.
- Forgot-password responses never leak whether an email is registered (identical generic message either way, in real-email mode).

### Testing targets
- **Phase 31 Live Dictation:** `/app/test_reports/iteration_21.json`.
- **Phase 32.1 Mode misrouting fix:** `/app/test_reports/iteration_22.json`.
- **Phase 32.A Navigation fix:** `/app/test_reports/iteration_23.json`.
- **Book Builder verification:** `/app/test_reports/iteration_25.json`.
- **GTKY verification:** curl end-to-end (create profile → add entry → synthesize) + esbuild compile checks.
- **Password change verification:** curl end-to-end for `/api/auth/change-password` and `/api/admin/change-password`.
- **Don’t Sugarcoat It verification:** curl end-to-end for `/api/selfimprovement/no-sugarcoat` + action plan endpoints.
- **Tarot Shadow Pull interpret fix verification:** curl reproduction + HTTP 200 success (completed this session).
- **Face Analysis backend verification:** curl interpret/get/delete (completed this session).
- **Forgot Password + Admin reset verification (Phase 46):** curl end-to-end for `/api/auth/forgot-password`, `/api/auth/reset-password` (bad token, valid token, reuse-rejected), `/api/admin/users/lookup` (found/missing/unauthenticated), `/api/admin/users/{id}/reset-password` (direct set, confirmed via login), `/api/admin/users/{id}/send-reset-email` (dev link returned). Frontend: esbuild clean on all touched files.
- **Face Analysis Deep Report verification (Phase 45.1):** curl end-to-end — login → `/api/face-analysis/catalogue` (227 tests/18 zones) → `/api/face-analysis/deep-interpret` with a real downscaled test photo (HTTP 200, all 227 tests returned across all 18 zones, valid JSON) → `/api/face-analysis/profile` (returns saved report) → `DELETE` (ok). Frontend: esbuild clean on page + full bundle.
- **Mobile verification:** manual phone smoke tests recommended (tooling cache prevented reliable screenshots in this session).
