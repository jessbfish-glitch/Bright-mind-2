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
- **Phase 30 UX objective:** Make navigation studio-first (easy “Back to Studios”), preserve records per studio (Library), and improve onboarding and mobile installability.
- **Phase 31 Speech objective:** Add **cross-browser live dictation** (talk-to-type) using Emergent-managed Whisper — accurate STT without relying on Chrome-only `SpeechRecognition`.
- **Phase 32 Reliability objective:** Prevent cross-studio misrouting by ensuring a conversation’s studio context cannot be accidentally changed mid-thread.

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

### Phase 32 — Critical UX + Studio Expansion Backlog (Current)
**Status:** 🚧 In progress.

Completed in Phase 32 so far
1) **P0 — Fix image generation vs analysis routing bug** ✅
   - **Root cause:** `ModeSwitcher` exposed **all 11 global modes** as clickable pills inside every conversation, regardless of which studio owned that thread. A stray pill tap (e.g. Vision beside Imagine) silently changed local `mode` state and caused the next send to route to the wrong backend endpoint.
   - **Fix:** Lock the mode pills to the conversation’s owning studio.
     - `ChatPage.js` now computes `lockedStudio`/`allowedModes` via `studioForMode(activeConv?.mode)` and passes `allowedModes` + `lockedStudioLabel` to `ModeSwitcher`.
     - `ModeSwitcher.js` filters visible pills to only the conversation’s studio siblings (Imagine→[image] only; Analysis→[analyze,vision,pdf]; Writing→[journal,story]).
     - Adds a lock hint explaining why other pills are hidden.
     - New/unsaved chats (`activeId=null`) remain unrestricted.
   - **Verified:** esbuild clean; Playwright screenshots (desktop+mobile) show Imagine locked to 1 pill; end-to-end image generation succeeded (watercolor fox rendered); Analysis retains 3 sibling pills and switching works.
   - **Testing:** `/app/test_reports/iteration_22.json` — 100% pass across Imagine/Chat/Analysis/Writing; image-gen API verified.

Remaining Phase 32 backlog (prioritized)
2) **P0 — First-time Welcome/Intro Modal** (StudiosHome.js)
3) **P1 — Financial Studio** (bills breakdown, budgeting, resources)
4) **P1 — Notation Studio note-click audio regression**
5) **P2 — Lyrics + Notation integration**
6) **P2 — AI Model usage guide/breakdown**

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

### Phase 32 — Current work

#### Phase 32.1 (DONE) — Fix image-gen vs analysis misrouting ✅
- Implemented studio-locked pills (ChatPage + ModeSwitcher).
- Verified with screenshots and regression testing agent.

#### Phase 32.2 (NEXT, P0) — First-time Welcome/Intro Modal
- Add a modal on `StudiosHome.js` that shows only once.
- Storage:
  - v1: `localStorage` flag (e.g. `bm_welcome_seen=true`).
  - optional v2: server-backed user flag for cross-device sync.
- Content:
  - Cheeky, empathetic intro.
  - “What to do next” quick buttons (e.g., Try Chat, Generate an image, Analyze a screenshot, Start a journal, Try Tarot).
- Tests:
  - Shows on first visit only.
  - Dismissal persists.
  - Mobile layout OK.

#### Phase 32.3 (P1) — Financial Studio
- Add to `frontend/src/lib/studios.js` + `studio-themes.js`.
- Add backend routing prompts + endpoints if needed.
- Provide workflows:
  - Bills list + due dates + totals.
  - Budget suggestions.
  - Negotiation scripts and resource links.

#### Phase 32.4 (P1) — Notation Studio note-click audio regression
- Investigate iframe + note-click handlers; restore audio preview.
- Ensure autoplay policy compliance (user gesture unlock).

#### Phase 32.5 (P2) — Lyrics + Notation integration
- Attach lyrics to notation, or side-by-side view; export flows.

#### Phase 32.6 (P2) — AI Model usage guide
- UI guide/modal describing best model for each task.

---

## 3) Next Actions (Updated)

### Immediate (P0)
1) ✅ **Image gen bug fix completed**
   - Lock mode pills to studio context.
   - Verified by `/app/test_reports/iteration_22.json`.

2) **Add First-time Welcome Modal** (next)
   - Implement on Studios Home.
   - One-time display; optional cross-device later.

3) **Redeploy to Production**
   - Required to ship all completed phases, including **Phase 30–32.1**.

   Validate after deploy:
   - `GET /api/health` returns 200
   - `GET /api/health/db` returns 200
   - Login + cookie session works in browser
   - `POST /api/transcribe` works (hosted whisper-1)
   - **Live dictation works in composer** (mic → words appear; stop works)
   - **Imagine is locked to Imagine** (mode pills scoped, image gen never routes to Vision/Analyze)
   - Stripe checkout session produces `cs_live_*`
   - Complete checkout → user gains access
   - Stripe webhook deliveries show 2xx

### Near-term (P1)
4) **Financial Studio**
5) **Fix Notation Studio note-click audio regression**

### Deferred / optional
6) Credits system enhancements
7) Self Improvement enhancements
8) Reminders enhancements
9) PayPal integration (deferred)

### Blocked
10) fal.ai integration (needs API key)
11) Real music generation via Suno/Udio (needs API key)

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

### Phase 32 success — Current backlog
- ✅ Image generation requests always generate images (never silently reroute into analysis).
- First-time welcome modal appears once and improves onboarding.
- Financial Studio ships with a coherent theme and useful workflows.
- Notation note-click audio works again.

### Testing targets
- **Phase 31 Live Dictation:** `/app/test_reports/iteration_21.json`.
- **Phase 32.1 Mode misrouting fix:** `/app/test_reports/iteration_22.json`.
- Recommend one focused automated smoke pass after Welcome Modal + Financial Studio changes, before production redeploy.
