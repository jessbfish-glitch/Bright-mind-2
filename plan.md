# BrightMind (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities using **EMERGENT_LLM_KEY** (text/vision + hosted STT) while keeping the product easy to use on phone + computer.
- Provide a **personal AI suite** with multiple deeply integrated “Studios” and persistent project history.
- Ensure outputs across the suite behave like **living documents**: editable, refinable, and narratable.
- Maintain **production reliability** (clean boot, correct CORS/cookie behavior, health probes) so deployments don’t fail silently.
- Enable **real monetization** via Stripe subscription paywall (trial → subscription lifecycle) in production.
- Provide an **owner/operator monetization cockpit**: earnings visibility, promo codes, self-serve billing, and growth levers (referrals + revenue chart).
- Ensure **deployment readiness** under Emergent production constraints (resource limits, dependency install stability, bounded queries, safe env defaults).
- **Phase 30 UX objective:** Make navigation studio-first (easy “Back to Studios”), preserve records per studio (Library), and improve onboarding and mobile installability.
- **Phase 31 Speech objective:** Add **cross-browser live dictation** (talk-to-type) using Emergent-managed Whisper — accurate STT without relying on Chrome-only `SpeechRecognition`.
- **Phase 32 Reliability objective:** Prevent cross-studio misrouting by ensuring a conversation’s studio context cannot be accidentally changed mid-thread.
- **Phase 33 Writing product objective:** Add a **Book Builder workspace** inside Writing Studio to combine multiple writing inputs (journal entries, memoir/story pieces, new articles, and freeform pasted sections) into a single manuscript, with AI stitching/refinement and **illustration that can happen during writing** or at finalization.
- **Phase 34 Finance objective:** Ship a **Financial Studio** with bill breakdown, budgeting helper, and a curated resources directory — themed and easy to use on phone.
- **Phase 35 Self Improvement/Writing crossover objective:** Add a **“Getting to Know You”** sub-studio to compile documents/photos/past chats about a person and generate a **timeline + memoir**.
- **Onboarding clarity objective (expanded):** Reduce first-time confusion by:
  - eliminating the “prompt library / click Blank” gate,
  - adding a first-time welcome surface,
  - keeping prompts available as an optional, closable panel inside chats.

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
- **Self Improvement** (Overall Perspective · Red Flags · Daily Encouragement · Better Me · Resources · Career Paths · Growth Timeline · **Getting to Know You**)
- **Reminders & Schedule** (Quick Add · Today · Upcoming · Calendar · Push Alarms)
- **Financial Studio** (Bill Breakdown · Budget Helper · Resources)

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

### Phase 32 — Critical UX + Writing Expansion Backlog (Current)
**Status:** ✅ Major items complete.

Completed in Phase 32 so far
1) **P0 — Fix image generation vs analysis routing bug** ✅
   - Root cause: global mode pills shown across studios.
   - Fix: lock mode pills to conversation’s owning studio.
   - Verified: image generation works end-to-end.
   - Testing: `/app/test_reports/iteration_22.json` — 100% pass.

2) **P0 — Cross-browser live dictation in Composer** ✅
   - MediaRecorder chunking + `/api/transcribe` Whisper.
   - Added `save_memo=false` to avoid spamming Saved Voice Memos.
   - Testing: `/app/test_reports/iteration_21.json`.

3) **P0 — Remove forced “prompt library / click Blank” gate** ✅
   - Studios open directly into chat; prompts/projects remain closable panels.
   - Testing: `/app/test_reports/iteration_23.json` — 100% pass.

4) **P0 — First-time Welcome/Intro Modal** ✅
   - Component: `frontend/src/components/WelcomeModal.js`.

5) **P0 — Article writing mode** ✅
   - Added as a first-class Writing sub-mode and prompt library group.

6) **P0 — Book Builder workspace** ✅
   - Backend: `/app/backend/book_builder.py` + endpoints.
   - Frontend: `/app/frontend/src/pages/writing/BookBuilderPage.js` + routes.
   - Verification: `/app/test_reports/iteration_25.json` — 100% pass.

7) **P1 — Notation Studio note-click audio regression** ✅
   - Fix: restore audio preview on note placement/selection/move.
   - File: `/app/frontend/public/notation-studio.html`.

8) **P1 — Financial Studio** ✅
   - New Studio: hub + Bills + Budget + Resources.
   - No new backend endpoints required (reuses existing conversation seeding pattern).
   - Verified via screenshots + esbuild compile sanity check.

9) **P0 — Getting to Know You sub-studio** ✅
   - Backend: `/app/backend/getting_to_know_you.py`
     - Collection: `gtky_profiles`
     - CRUD for profiles (subject_name, relationship, notes)
     - Entries:
       - notes/pastes: saved as extracted text (no LLM call)
       - photos: 1 vision call to extract facts (no raw media stored)
       - PDFs: 1 PDF call to extract facts (no raw media stored)
     - Synthesize: **single** LLM call returns both `timeline_markdown` + `memoir_markdown` (JSON)
     - Registered in `server.py` via build_router include pattern.
   - Frontend: `/app/frontend/src/pages/selfimprovement/GettingToKnowYouPage.js`
     - List view + workspace view
     - Sources tab (add note/photo/pdf) and Timeline & Memoir tab (sub-tabs)
     - Added door links in Self Improvement and Writing homes.
     - Added route(s) in `App.js`.
     - Added `GTKYAPI` in `lib/api.js`.
     - Added theme `selfimprovement/gtky` in `lib/studio-themes.js`.
   - Verification:
     - Backend verified end-to-end via curl including a real synthesize call.
     - Frontend verified via esbuild compile checks.
     - Note: screenshot_tool appeared to return stale/cached results this session; UI screenshots not considered reliable.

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
- Article mode shipped.
- Book Builder shipped and verified.

### Phase 33 — Music Studio reliability
**Status:** ✅ Completed.
- Notation note-click audio restored.

### Phase 34 — Financial Studio
**Status:** ✅ Completed in frontend.
- Added to `studios.js` with `customRoute: /studio/financial`.
- Themes added to `studio-themes.js`: `financial`, `financial/bills`, `financial/budget`, `financial/resources`.
- New pages:
  - `FinancialHome.js`
  - `BillBreakdownPage.js`
  - `BudgetPage.js`
  - `FinancialResourcesPage.js`
- Static resources list: `lib/financial-data.js`.
- Uses existing APIs:
  - `ConvAPI.create(...)`
  - sessionStorage seeding pattern (`bm-seed-{convId}`)

### Phase 35 — Getting to Know You (Self Improvement/Writing sub-studio)
**Status:** ✅ Completed in code.
- Backend router added + registered.
- Frontend page + routes + doors + theme + API client added.
- Lean verification performed (curl + build checks), no expensive testing_agent runs.

### Phase 36 — Help/Guide (“Help Paige”)
**Status:** ✅ Completed in code/preview.
- Page: `frontend/src/pages/HelpPage.js` (plain language, accessible guide).

### Phase 37 — Technical debt / maintainability
**Status:** ⏳ Not started (recurring).
- Backend: split `server.py` (≈3100 LOC) into routers/modules.
- Frontend: split `ChatPage.js` (≈1000 LOC) into smaller components.
- Goal: reduce regression risk and speed iteration.

### Phase 38 — Payments + Admin + Auth expansions (user approval required)
**Status:** ⏳ Not started.
- Razorpay integration (alongside Stripe)
- Admin activity log (audit: which admin logged in and when)
- Email/password login integration (if not already sufficient)

### Phase 39 — Music Studio expansion
**Status:** ⏳ Not started.
- Lyrics + Notation integration (overlay lyrics onto notation; export flows).

---

## 3) Next Actions (Updated)

### Immediate (P0)
1) ✅ Getting to Know You shipped (backend + frontend)
   - Backend verified by curl end-to-end.
   - Frontend compile checks pass.

### Near-term (P1) — requires user go-ahead (credit conservation)
2) Razorpay integration (alongside Stripe)
3) Admin activity log
4) Email/password login integration

### Next (P2)
5) Refactor monoliths
   - `server.py` split
   - `ChatPage.js` split

6) Lyrics + Notation integration

### Deferred / optional
7) Capacitor Android wrapper / app store prep (user deferred)
8) PayPal integration (user deferred)

### Blocked
9) `fal.ai` integration (needs API key)
10) Real music generation via Suno/Udio (needs API key)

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

### Phase 32/33 success — Writing + Notation
- Writing Studio supports **Articles**.
- Book Builder can combine multiple inputs into one book and illustrate during writing.
- Notation note-click audio works again (note preview on click/place/move).

### Phase 34 success — Financial Studio
- Financial Studio ships with a coherent theme and useful workflows:
  - Bill breakdown (paste + photo → seeded chat/vision)
  - Budget plan builder (quiz → seeded chat)
  - Curated resources directory (static)
- No horizontal overflow on mobile.

### Phase 35 success — Getting to Know You
- Users can create a person profile, add sources (notes/pastes, photos, PDFs), and generate:
  - a clear, chronological timeline (markdown)
  - a readable memoir narrative (markdown)
- Photos and PDFs are processed without storing raw media (only extracted_text retained), per the “skip media storage” instruction.
- Synthesis runs in a single combined LLM call to conserve credits.

### Testing targets
- **Phase 31 Live Dictation:** `/app/test_reports/iteration_21.json`.
- **Phase 32.1 Mode misrouting fix:** `/app/test_reports/iteration_22.json`.
- **Phase 32.A Navigation fix:** `/app/test_reports/iteration_23.json`.
- **Book Builder verification:** `/app/test_reports/iteration_25.json`.
- **GTKY verification:** curl end-to-end (create profile → add entry → synthesize) + esbuild compile checks (screenshots unreliable this session).
- Keep automated testing minimal unless a regression is reported or large changes land.
