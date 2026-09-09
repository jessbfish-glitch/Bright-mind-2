# BrightMind (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities using **EMERGENT_LLM_KEY** (text/vision + hosted STT) while keeping the product easy to use on phone + computer.
- Provide a **personal AI suite** with multiple deeply integrated “Studios” and persistent project history.
- Ensure outputs across the suite behave like **living documents**: editable, refinable, and narratable.
- Maintain **production reliability** (clean boot, correct CORS/cookie behavior, health probes) so deployments don’t fail silently.
- Enable **real monetization** via Stripe subscription paywall (trial → subscription lifecycle) in production.
- Provide an **owner/operator monetization cockpit**: earnings visibility, promo codes, self-serve billing, and growth levers (referrals + revenue chart).
- Add a reflective **Self Improvement Studio** that synthesizes the user’s accumulated writing across all studios into actionable personal insight.
- Add a day-to-day **Reminders & Schedule Studio** with ADHD-friendly input, calendar + agenda views, repeating events, notes, and **real alarms** via browser push.
- Expand **Animal Kingdom** resources with more practical, curated dog support.
- Add a premium, embedded **Notation Studio** inside Songwriting with a simple **credits** currency (one-off tool unlocks) on top of subscription.
- Ensure **Personalized Readings** (natal chart + spirit profile) are consistently woven into studio prompts where appropriate.
- Ensure **deployment readiness** under Emergent production constraints (resource limits, dependency install stability, bounded queries, safe env defaults).
- **NEW (Phase 30 UX objective):** Make navigation studio-first (easy “Back to Studios”), preserve records per studio (Library), and improve onboarding and mobile installability.
- **NEW (Phase 31 Speech objective):** Add **cross-browser live dictation** (talk-to-type) using Emergent-managed Whisper — accurate STT without relying on Chrome-only `SpeechRecognition`.

### Core capabilities (Studios)
- **Chat** (multi-turn)
- **Analyze** (psychological/relationship breakdowns; Vision OCR via image paste/upload)
- **Journal** (reflect + dictation + attachments)
- **Story/Memoir** (longform writing with illustration prompts; cast/continuity tooling)
- **Ad Studio** (structured ad/campaign generator)
- **Music Video Studio** (treatments + timed shot lists + promptable visuals)
- **Imagine Studio** (image generation)
- **PDF** (upload → summarize/Q&A)
- **Tarot Studio** (Learn, Pull, Interpret + **Star Chart** + **Spirit Quiz**)
- **Songwriting Studio** (Poetry + Lyrics + transformations + **Notation Studio (credit-gated)**)
- **Animal Kingdom** (Pets · Wildlife · Community)
- **Shopping** (Products · My Skin · Compare)
- **Self Improvement** (Overall Perspective · Red Flags · Daily Encouragement · Better Me · Resources · Career Paths · Growth Timeline)
- **Reminders & Schedule** (Quick Add · Today · Upcoming · Calendar · Push Alarms)

### Phase 16 goal (complete)
- Rebrand app to **“BrightMind · Uniquely You”**.
- Add deep custom interpretations for:
  - Natal **Star Chart**
  - **Spirit Quiz** profile (MBTI + archetypes + animal guide)

### New UX objective (Phase 17) (complete)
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

### Monetization suite objective (Phase 22) — Admin Earnings + Promo Codes + Self‑Serve Billing (complete in code/preview; requires user redeploy)
- Owner/admin earnings dashboard (subscriber counts + MRR + total collected + recent payments).
- Promo code creation inside admin cockpit.
- End-user billing page.
- Stripe integration stability under **stripe-python v15** (typed objects, no `.get()`).

### Growth suite objective (Phase 23) — Revenue Chart + Referral Rewards + Subscription-state correctness (complete in code/preview; requires user redeploy)
- Admin revenue chart.
- Referral rewards.
- Subscription-state correctness (load full user doc).

### Self Improvement objective (Phase 24) — “Self Improvement Studio” (complete in code/preview; requires user redeploy)
- New themed studio with 5 sub-pages:
  1) Overall Perspective
  2) My Red Flags
  3) Daily Encouragement
  4) Better Me
  5) Resources
- Backend aggregates user writing across all studios.
- Guardrails + caching.

### Animal Kingdom objective (Phase 24b) — Pets dog resources (complete in code/preview; requires user redeploy)
- Expanded Pets page with curated dog resources + tips + CTA.

### Reminders objective (Phase 25) — Reminders & Schedule Studio (complete in code/preview; requires user redeploy)
- ADHD-friendly scheduling with quick add + calendar + repeats.
- Real push notifications via VAPID.

### Self Improvement expansion objective (Phase 26) — Career Paths + Growth Timeline (complete in code/preview; requires user redeploy)
- Career Paths room.
- Growth Timeline backed by snapshots.

### Phase 27 — Notation Studio + Credits objective (complete in code/preview)
- Embedded static notation composer via iframe.
- Credits currency:
  - Users start with 100 credits.
  - Admins unlimited.
  - Notation Studio costs 9 credits per unlock (per-visit).

### Phase 28 — Quality Pass + Personalized Readings Consistency (complete in code/preview)
- **Issue 3 completed:** React hook dependency + localStorage audit
  - ESLint `react-hooks/exhaustive-deps`: 5 actionable warnings fixed.
  - Removed unused eslint-disable directives.
  - Confirmed no sensitive auth tokens/passwords in localStorage.
  - Stability improvement: memoized `AuthContext` functions (`refresh/login/signup/logout`) via `useCallback` to prevent effect loops.
- **Issue 2 completed:** Personalized Readings injection audit
  - Confirmed Journal/Story/Tarot injected `natal_chart` + `spirit_profile`.
  - Added injection to Analyze, Analyze-followup, Ad, Music Video.

### Phase 29 — Deployment Readiness Fixes (P0) (complete in code/preview; requires user redeploy)
Goal: Ensure production deployment succeeds under Emergent’s build + pod constraints.
- Fix env typo and remove silent DB-name mismatch risk.
- Remove on-pod ML inference risk.
- Reduce worst-case response sizes by bounding public/admin list queries.

Delivered scope
1) **ENV typo fix (DB name)**
   - Fixed `backend/.env`: `DB_wNAME` → `DB_NAME="brightmind"`.
   - Chosen value preserves current behavior (server fallback was already `brightmind`), preventing accidental data split/migration.
   - Verified: admin login still resolves the same user after restart.

2) **Hosted speech-to-text (replace local Whisper)**
   - Replaced local `faster-whisper/ctranslate2` CPU model with OpenAI hosted Whisper (`whisper-1`) via `emergentintegrations`.
   - Uses **EMERGENT_LLM_KEY** (user choice) for transcription.
   - Updated `backend/stt_service.py` to call `OpenAISpeechToText.transcribe` and return the same response shape:
     - `{text, language, language_probability, duration, segments}`
   - Removed heavy local ML deps from `backend/requirements.txt` via proper uninstall + `pip freeze`:
     - removed `faster-whisper`, `ctranslate2`, and orphaned `onnxruntime`.
   - Verified via curl: `POST /api/transcribe` returns 200 with valid fields.

3) **Deployment-agent optimization WARN fixes (bounded queries)**
   - Added `.limit(2000)` to public shared conversation messages:
     - `GET /api/shared/{share_token}`
   - Added `.limit(200)` to analyze templates listing:
     - `GET /api/analyze-templates`

Notes / verified false-positives (not actioned)
- `.gitignore missing` warning: **FALSE** — `/app/.gitignore` exists and already excludes `memory/test_credentials.md`.
- Admin password/hash mismatch: **FALSE** — verified via `bcrypt.checkpw()`.

### Phase 30 — Navigation / Library / Onboarding / PWA UX Overhaul (P0)
**Status:** ✅ Completed in code + verified in Preview via screenshots.

Delivered scope
1) **Studio-first global navigation**
   - **Sidebar:** `Back to Studios` is now the prominent primary button (gold, full-width). `New chat` remains but is demoted to a secondary outline button.
   - **TopBar:** added a visible `Studios` button linking to `/`.

2) **Per-studio Interaction Library**
   - Added a `Library` button to the themed studio header (top-right).
   - Opens a right-side Sheet listing **only** interactions belonging to the current studio.
   - Filtering uses existing conversation `mode` fields (`STUDIO_BY_KEY[studioKey].convModes`) and a new helper `studioKeyForSlug()` in `studio-themes.js`.
   - Actions:
     - **Open** interaction (navigates to `/c/:id`)
     - **Export Markdown** (download `.md`)
     - **Delete** interaction
   - **PDF export workflow:** user opens any interaction to view/edit, then uses the existing `Print / Save as PDF` action from the ⋮ menu (reused; not rebuilt).

3) **Studio Hub bullet-point introductions**
   - Added `bullets: string[]` (3 short onboarding lines) to every studio card definition.
   - `StudiosHome.js` renders these bullets under each studio’s description.

4) **Distinct studio vibes audit**
   - Audited `studio-themes.js` (30+ entries) and confirmed every studio/sub-page has unique `accent/accent2/bg` palettes.
   - No code changes required.

5) **Mobile install polish (PWA prompt)**
   - Added `InstallPromptBanner.js`:
     - Uses the native `beforeinstallprompt` event (Chrome/Android/Desktop) to show an install CTA.
     - Shows iOS Safari “Add to Home Screen” instructions (manual path).
     - Dismissal is remembered in `localStorage`.
   - Mounted globally in `App.js`.

Verification
- `esbuild` bundling test: ✅ no compile errors.
- Playwright screenshots:
  - Desktop 1920×800: ✅ bullets visible, nav button visible, library opens.
  - Mobile 390×844: ✅ bullets render cleanly; no horizontal overflow besides expected fixed toaster.

Deferred
- **PayPal integration:** explicitly deferred by user (“Skip for now”), no live credentials provided.

### Phase 31 — Live Dictation (Emergent-managed Whisper) (P0)
**Status:** ✅ Completed in code + verified via curl + Playwright screenshots.

Goal
- Provide **near-real-time talk-to-type dictation** inside the chat composer that is not dependent on Chrome-only `SpeechRecognition`.

Delivered scope
1) **Composer mic button → chunked dictation via MediaRecorder + /api/transcribe**
   - Replaced browser-native `SpeechRecognition` mic logic in `Composer.js`.
   - Clicking mic:
     - requests microphone permission
     - records ~4.5s audio segments
     - uploads each segment to `POST /api/transcribe`
     - appends returned text into the composer textarea as it arrives
   - Clicking mic again stops recording and releases the mic stream.
   - UI feedback:
     - “Listening…” helper line while recording
     - spinner while a chunk is transcribing

2) **Prevent dictation-chunk spam in Saved Voice Memos**
   - Added `save_memo` form field to `POST /api/transcribe` (default **true**).
   - Live dictation calls `save_memo=false`.
   - Existing full-clip record/upload flow (`AudioRecorderDialog`) unchanged and continues to save memos by default.

3) **API helper update**
   - `AudioAPI.transcribe(file, language, onProgress, saveMemo=true)` now supports the save-memo control.

Verification
- Backend curl:
  - `save_memo=false` does **not** create an entry in `GET /api/voice-memos`.
  - `save_memo=true` (and default) **does** create an entry.
- Playwright screenshots:
  - Desktop: mic toggles listening → transcribing → stop; text visibly appended.
  - Mobile: composer shows mic active state; no new layout regressions.
- Testing agent report:
  - `/app/test_reports/iteration_21.json` confirms 100% backend pass; frontend full-timing flow exceeded automated window but was manually verified.

---

## 2) Implementation Steps

### Phase 1 — Core POC
**Status:** ✅ Completed earlier.

### Phase 2 — V1 App Development
**Status:** ✅ Completed earlier.

### Phase 3 — Auth + Persistence + Conversation management
**Status:** ✅ Completed earlier.

### Phase 4 — UX overhaul (Studio Switcher) + Theme refresh
**Status:** ✅ Completed and verified.

### Phase 5 — Admin Backdoor / Dashboard
**Status:** ✅ Completed and verified.

### Phase 6 — Creative Flow Expansion
**Status:** ✅ Completed and verified.

### Phase 7 — Studios IA Refactor
**Status:** ✅ Completed and verified visually.

### Phase 8 — Character Sheets (Cast + Relationships)
**Status:** ✅ Completed and verified.

### Phase 9 — Extract Cast from Draft + Critical Security/Stability Fixes
**Status:** ✅ Completed (Iteration 8).

### Phase 10 — Story Continuity Dashboard
**Status:** ✅ Completed (Iteration 9).

### Phase 11 — Scene-by-Scene Cast Scope Filtering
**Status:** ✅ Completed (Iteration 9).

### Phase 12–15 — Tarot Studio + Analyze v2 + Songwriting Studio + Astro expansions
**Status:** ✅ Completed earlier.

### Phase 16 — Rebrand + Deep AI Interpretations (Star Chart + Spirit Quiz)
**Status:** ✅ Completed and verified in Preview.

### Phase 17 — Editable Canvas + Back-and-Forth Chat in Standalone Studio Tools
**Status:** ✅ Shipped and verified end-to-end.

### Phase 18 — Stability Pass
**Status:** ✅ Shipped (18.1 + 18.2 selective).

### Phase 19 — AI-Narrated Chart Audio
**Status:** ✅ Shipped (browser-native TTS).

### Phase 20 — Production Deployment Reliability Fix (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 21 — Stripe Live Migration + Paywall Fix Verification (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 22 — Monetization Suite: Earnings + Promo Codes + Self‑Serve Billing (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 23 — Growth Suite: Revenue Chart + Referral Rewards + Subscription State Correctness (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 24 — Self Improvement Studio (P1)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 24b — Animal Kingdom: Dog resources (P2)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 25 — Reminders & Schedule Studio (P1)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 26 — Self Improvement Expansion: Career Paths + Growth Timeline (P1)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 27 — Songwriting: Notation Studio Integration + Credits (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 28 — Quality Pass + Personalized Readings Consistency (P1)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 29 — Deployment Readiness Fixes (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 30 — Navigation/Library/Bullets/PWA prompt (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 31 — Live Dictation (Emergent-managed Whisper) (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ User redeploy required.

### Phase 32 — Critical UX + Studio Expansion Backlog (Current)
**Status:** 🚧 In progress / next.

Planned scope (prioritized)
1) **P0 — Fix image generation vs analysis routing bug**
   - Symptom: In art-focused workflows, prompts sometimes trigger Analyze instead of Image generation.
   - Focus files:
     - `frontend/src/components/Composer.js`
     - `frontend/src/pages/ChatPage.js`
     - `backend/server.py` (`/conversations/{id}/image` vs analyze endpoints)
   - Deliverable: Selecting image-gen mode must always call `/api/conversations/{id}/image` and never fall back to analyze unless explicitly requested.
   - Test: curl for endpoint routing + Playwright screenshot verifying UI mode state.

2) **P0 — First-time Welcome/Intro Modal**
   - Add a one-time onboarding modal on `StudiosHome.js`.
   - Store “seen” flag (localStorage first; optionally server-backed later).
   - Copy: cheeky, authentic, empathetic intro + quick “what to do next” shortcuts.
   - Test: mobile + desktop; ensure shows once; ensure dismissal persists.

3) **P1 — Financial Studio**
   - New studio card + theme + routes.
   - Features: bills breakdown, budgeting help, actionable financial suggestions, resources.
   - Files:
     - `frontend/src/lib/studios.js`
     - `frontend/src/lib/studio-themes.js`
     - backend routing (studio key/modes)
   - Test: create interaction; ensure library filtering works.

4) **P1 — Notation Studio note-click audio regression**
   - Restore note click → sound playback (regression).
   - Investigate iframe / event handlers / autoplay policy.
   - Test: frontend-only.

5) **P2 — Lyrics + Notation integration**
   - Attach/overlay lyrics on notation; similar workflow to Picture Book generator.

6) **P2 — AI Model usage guide/breakdown**
   - Add a UI guide explaining best use cases for GPT/Claude/Gemini etc.

---

## 3) Next Actions (Updated)

### Immediate (P0)
1) **Fix image generation vs analysis routing bug**
   - Confirm correct mode selection from the UI.
   - Ensure frontend always calls image-gen endpoint.
   - Validate backend endpoints don’t swallow image-gen requests.
   - Run tests: backend curl + frontend Playwright screenshots.

2) **Add First-time Welcome Modal**
   - Implement on Studios Home.
   - Ensure one-time display.
   - Verify on mobile.

3) **Redeploy to Production**
   - Required to ship ALL completed phases, including **Phase 30 + Phase 31**.

   Validate after deploy:
   - `GET /api/health` returns 200
   - `GET /api/health/db` returns 200
   - Login + cookie session works in browser
   - `POST /api/transcribe` works (hosted whisper-1)
   - **Live dictation works in composer** (mic → words appear; stop works)
   - Stripe checkout session produces `cs_live_*`
   - Complete checkout → user gains access
   - Stripe webhook deliveries show 2xx
   - Admin cockpit shows earnings + revenue-by-month + promo codes
   - `/billing` works: portal open, cancel/resume, referral card
   - Self Improvement works (including Career Paths + Growth Timeline)
   - Reminders & Schedule works (Quick add, calendar, repeats, push)
   - Animal Kingdom → Pets shows Dog resources card
   - Songwriting → Notation Studio:
     - Gate screen appears
     - Credit spend works (9 credits per unlock)
     - Iframe loads the notation app
   - Personalized Readings context remains stable
   - **Phase 30 UX checks:**
     - Sidebar shows prominent `Back to Studios`
     - Themed pages show pill back-link + `Library` button
     - Library filters by studio and opens interactions
     - Studios Home shows bullet onboarding lines
     - Install banner appears (non-standalone + not dismissed)

### Near-term (P1)
4) **Financial Studio**
   - Add studio card + theme.
   - Add backend routing.
   - Add prompt scaffolding for bills/budgeting.

5) **Fix Notation Studio note-click audio regression**

### Deferred / optional
6) **Credits system enhancements**
   - Session/day-based “unlock once” option.
   - Credit purchase/refill UX + admin tooling.
   - Messaging: why some tools use credits vs subscription.

7) **Self Improvement enhancements**
   - Export report downloads.
   - Privacy toggle: exclude certain studio modes from corpus.
   - Time filters: last 7/30/90 days.

8) **Reminders enhancements**
   - Custom repeat rules v2.
   - Shared calendars / family profiles.
   - ICS import/export.

9) **PayPal integration** (Deferred)
   - Resume only if/when user provides PayPal live credentials and confirms pricing + product structure.

### Blocked
10) **fal.ai integration for Music Video / Ad generator (P2)** — blocked on API key.
11) **Real Music Generation backend via Suno/Udio API (P2)** — blocked on API key.

---

## 4) Success Criteria
- The app remains a multi-studio ChatGPT replacement with persistent history.

### Phase 20 success (after redeploy)
- Production no longer shows `111: Connection refused`.
- Backend binds reliably to port 8001.
- `/api/health` supports liveness checks; `/api/health/db` supports readiness.
- Cookie auth works in real browsers (CORS + credentials correct).

### Phase 21 success — Live Stripe monetization (after redeploy)
- Production creates Stripe checkout sessions in live mode (`cs_live_*`).
- Completing checkout sets subscription to `trialing`/`active` and unlocks paywalled routes.
- Webhook deliveries succeed and keep subscription status synced.

### Phase 22 success — Monetization suite (after redeploy)
- Admin cockpit shows earnings + promo ops.
- End users can self-serve billing.

### Phase 23 success — Growth suite (after redeploy)
- Admin cockpit includes revenue-by-month view.
- Eligible users see a referral card.

### Phase 24 + 26 success — Self Improvement Studio + expansions (after redeploy)
- Self Improvement exists with 7 rooms.
- Overview + Red Flags: correct gating, rich reports, cached + regenerate.
- Daily: once/day caching + refresh.
- Better Me: cached per role + history.
- Career Paths: ungated, cached + regenerate.
- Growth Timeline: snapshots saved and displayed chronologically.

### Phase 25 success — Reminders & Schedule (after redeploy)
- Quick Add parses natural language reliably.
- Today/Upcoming/Calendar views all work.
- One-time + repeating events work; per-occurrence skip works.
- Notes persist.
- Push notifications can be enabled; test push sends; due reminders fire.
- In-app alarm fallback triggers while tab is open.

### Phase 24b success — Animal Kingdom Dog resources (after redeploy)
- Pets page includes dog resources + tips + training plan CTA.

### Phase 27 success — Credits + Notation Studio (after redeploy)
- Songwriting home includes Notation Studio door.
- Gate shows balance + 9-credit cost.
- Unlock deducts 9 credits for non-admin users and loads `/notation-studio.html` in an iframe.
- Admins see unlimited access and unlock with no deduction.
- Low-credit users see clear insufficient-credits messaging.

### Phase 28 success — Personalization + Hook/Loop Safety (after redeploy)
- Journal / Story / Tarot / Analyze / Ad / Music Video inject personal context.
- No React effect loops on Billing (stable callbacks).
- Hook rules produce 0 actionable warnings in the updated areas.
- localStorage contains no sensitive auth secrets.

### Phase 29 success — Deployment Readiness (after redeploy)
- Production deployment build succeeds (dependency install stable; no local ML wheels).
- Pods remain within resource constraints (no on-pod Whisper inference).
- `POST /api/transcribe` succeeds using hosted whisper-1.
- No unexpected DB-name split (DB_NAME correctly set).
- Public/shared + template list endpoints are bounded by sane limits.

### Phase 30 success — Studio-first navigation + Library + onboarding + installability (after redeploy)
- `Back to Studios` is obvious and accessible across pages.
- Themed pages show a clear back pill in the header.
- Per-studio Library lists only that studio’s interactions.
- Library items open correctly and can be exported (md) and deleted.
- PDF export is possible via existing Print/Save flow.
- Studios Home cards show clear bullet onboarding.
- Users see an install prompt on supported browsers; iOS users see correct A2HS instructions; dismissal persists.

### Phase 31 success — Live Dictation (after redeploy)
- Composer mic button works on modern browsers (desktop + mobile):
  - Tap mic → “Listening…”
  - Speech appears in the composer within a few seconds
  - Tap mic again → stops; mic released
- Live dictation does **not** spam Saved Voice Memos.
- Full voice clip record/upload still transcribes and saves memos.

### Phase 32 success — Current backlog
- Image generation requests always generate images (never silently reroute into analysis).
- First-time welcome modal appears once and improves onboarding.
- Financial Studio ships with a coherent theme and useful workflows.
- Notation note-click audio works again.

### Testing targets
- Prior:
  - Iteration 8: 46/46 passed
  - Iteration 9: 37/37 passed
- Current:
  - Iteration 11: Auth/paywall + guest/admin bypass: PASS
  - Iteration 12: Monetization suite + Stripe live stability: PASS
  - Iteration 13: Growth suite: PASS
  - Iteration 14: Self Improvement Studio + Dog Resources: PASS
  - Iteration 15: Schedule + Career Paths + Timeline: PASS
  - Iteration 16: Credits + Notation Studio: PASS
  - Iteration 17: Personalization consistency + hook fixes: PASS
  - Deployment readiness fix session: Hosted STT + env fix + bounded queries: verified via curl + restart; deployment_agent reports no BLOCKERS
  - **Phase 30 UI/UX:** Verified via desktop + mobile Playwright screenshots; recommend one focused automated test pass before production redeploy.
  - **Phase 31 Live Dictation:** Backend verified via curl; frontend verified via Playwright screenshots; testing agent report: `/app/test_reports/iteration_21.json`.
