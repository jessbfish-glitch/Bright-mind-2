# BrightMind (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities using **EMERGENT_LLM_KEY** (text/vision) while keeping the product easy to use on phone + computer.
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
- Add **deep custom interpretations** for:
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
- Add **free, zero-key** voice playback for interpretation canvases using browser-native **speechSynthesis**.

### Production reliability objective (Phase 20) (complete in code; requires user redeploy)
- Ensure the backend reliably boots in production and is observable via health endpoints.
- Ensure cookie auth works under CORS rules in production browsers.

### Monetization objective (Phase 21) — Stripe Live Payments (complete in code/preview; requires user redeploy)
- Run paywall in **Stripe Live mode**.
- Ensure live checkout + subscription lifecycle events update user subscription state.
- Ensure admin + honored guest correctly bypass paywall (no lockout regressions).

### Monetization suite objective (Phase 22) — Admin Earnings + Promo Codes + Self‑Serve Billing (complete in code/preview; requires user redeploy)
- Give the owner/admin a simple **earnings dashboard** (subscriber counts + MRR + total collected + recent payments).
- Provide **promo code creation** fully inside the admin cockpit.
- Provide a **self‑serve billing page** for end users.
- Ensure Stripe integration remains stable under **stripe-python v15** (typed objects, no `.get()` method).

### Growth suite objective (Phase 23) — Revenue Chart + Referral Rewards + Subscription-state correctness (complete in code/preview; requires user redeploy)
- Add an owner-visible **month-by-month revenue chart** in the admin cockpit.
- Add **Referral Rewards**: each admin / active subscriber gets a personal code to share.
- Fix subscription-state correctness by ensuring payments routes load the **full user document**.

### Self Improvement objective (Phase 24) — “Self Improvement Studio” (complete in code/preview; requires user redeploy)
- Add a new themed studio: **Self Improvement** with 5 sub-pages:
  1) **Overall Perspective** (communication style, self-awareness, self-esteem, growth areas)
  2) **My Red Flags**
  3) **Daily Encouragement** (auto-generates once/day; user can request a fresh one)
  4) **Better Me** (role-based guides)
  5) **Resources** (curated static links; no LLM)
- Backend aggregates the user’s own writing across **ALL conversations/studios** from `conversations` + `messages`.
- Implement cost/quality guardrails:
  - Gate deep synthesis (Overview + Red Flags) behind **6-message minimum**.
  - Cache generated outputs per user in new `self_improvement` Mongo collection.
  - Support `force` regenerate for all generated artifacts.

### Animal Kingdom objective (Phase 24b) — Pets dog resources (complete in code/preview; requires user redeploy)
- Expand **Animal Kingdom → Pets** with more dog resources:
  - New **Dog resources** card with curated links grouped into:
    - Training & behavior
    - Breed & adoption
    - Health & nutrition
    - Advocacy & rescue
  - Add quick **Dog training tips** list.
  - Add CTA: **“Build a training plan for my dog”** → starts a chat conversation.

### Reminders objective (Phase 25) — Reminders & Schedule Studio (complete in code/preview; requires user redeploy)
- Add a new studio: **Reminders & Schedule** with ADHD-friendly, low-friction input.
- Provide **Quick Add** using natural language parsing (e.g., “Dentist tomorrow 3pm”).
- Provide both:
  - **Today** agenda
  - **Upcoming** grouped agenda
  - **Calendar** month grid + day agenda
- Support:
  - One-time events
  - Simple repeating events: **daily / weekly / monthly**
  - Notes for every item
  - Remind offsets: at time / 10m / 30m / 1h / 1 day
  - Per-occurrence completion for repeats via “skip/mark done for today”
- Alarms:
  - **Real browser push notifications** (Web Push / VAPID; free, self-hosted)
  - **In-app alarm fallback** while the tab is open (snooze/dismiss/mark done)

### Self Improvement expansion objective (Phase 26) — Career Paths + Growth Timeline (complete in code/preview; requires user redeploy)
- Add 2 new rooms to Self Improvement:
  - **Career Paths** (ungated; works even with zero writing history; cached + regenerate)
  - **Growth Timeline** (chronological snapshots of Overall Perspective)
- Persist every Overview generation into `self_improvement_snapshots` to support a true “growth over time” view.

### Phase 27 — Notation Studio + Credits objective (complete in code/preview)
- Integrate a standalone HTML/JS **Notation Studio** into the React app.
- Introduce a lightweight **Credits** currency for one-off premium tools:
  - Non-admin users start with **100 credits** by default.
  - Admins bypass credit charges (**unlimited**).
  - Opening Notation Studio charges **9 credits** (default behavior: charged per visit / per unlock).

### Quality & security objectives (updated)
- ✅ Remove hardcoded secrets from tests (use env vars with safe fallbacks)
- ✅ Fix empty catch blocks in new code paths (log warnings)
- ✅ Remove index-as-key in new calendar UI
- ✅ Add credits system + credit-gated Notation Studio (Phase 27)
- ✅ **Issue 3 completed:** React hook dependency + localStorage audit
  - Verified by running ESLint `react-hooks/exhaustive-deps` (only **5 real warnings**, not 117)
  - Fixed all 5 warnings and removed unused eslint-disable directives
  - Confirmed **no sensitive data** (auth tokens) in localStorage; only non-sensitive prefs + display-only cache (`bm_user`)
  - Improved stability: memoized `AuthContext` functions (`refresh/login/signup/logout`) with `useCallback` to avoid effect loops.
- ✅ **Issue 2 completed:** Personalized Readings injection audit
  - Confirmed Journal/Story/Tarot already injected `natal_chart` + `spirit_profile`
  - Added injection to Analyze, Analyze-followup, Ad, Music Video
- ⚠️ Deferred (deliberate future pass; large surface area):
  - Refactor oversized components (server.py, ChatPage.js, PullTab.js, admin_billing.py)
  - Reduce complexity hotspots (admin_billing.py, llm_service.py)
- Note: “Python `is` comparison” scanner results were validated as **false positives** (legitimate `is None` checks); no change required.

---

## 2) Implementation Steps

### Phase 1 — Core POC
**Status:** ✅ Completed earlier.

---

### Phase 2 — V1 App Development
**Status:** ✅ Completed earlier.

---

### Phase 3 — Auth + Persistence + Conversation management
**Status:** ✅ Completed earlier.

---

### Phase 4 — UX overhaul (Studio Switcher) + Theme refresh
**Status:** ✅ Completed and verified.

---

### Phase 5 — Admin Backdoor / Dashboard
**Status:** ✅ Completed and verified.

---

### Phase 6 — Creative Flow Expansion
**Status:** ✅ Completed and verified.

---

### Phase 7 — Studios IA Refactor
**Status:** ✅ Completed and verified visually.

---

### Phase 8 — Character Sheets (Cast + Relationships)
**Status:** ✅ Completed and verified.

---

### Phase 9 — Extract Cast from Draft + Critical Security/Stability Fixes
**Status:** ✅ Completed (Iteration 8).

---

### Phase 10 — Story Continuity Dashboard
**Status:** ✅ Completed (Iteration 9).

---

### Phase 11 — Scene-by-Scene Cast Scope Filtering
**Status:** ✅ Completed (Iteration 9).

---

### Phase 12–15 — Tarot Studio + Analyze v2 + Songwriting Studio + Astro expansions
**Status:** ✅ Completed earlier.

---

### Phase 16 — Rebrand + Deep AI Interpretations (Star Chart + Spirit Quiz)
**Status:** ✅ Completed and verified in Preview

---

### Phase 17 — Editable Canvas + Back-and-Forth Chat in Standalone Studio Tools
**Status:** ✅ Shipped and verified end-to-end

---

### Phase 18 — Stability Pass
**Status:** ✅ Shipped (18.1 + 18.2 selective)

---

### Phase 19 — AI-Narrated Chart Audio
**Status:** ✅ Shipped (browser-native TTS)

---

### Phase 20 — Production Deployment Reliability Fix (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

---

### Phase 21 — Stripe Live Migration + Paywall Fix Verification (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

---

### Phase 22 — Monetization Suite: Earnings + Promo Codes + Self‑Serve Billing (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

---

### Phase 23 — Growth Suite: Revenue Chart + Referral Rewards + Subscription State Correctness (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

---

### Phase 24 — Self Improvement Studio (P1)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

---

### Phase 24b — Animal Kingdom: Dog resources (P2)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

---

### Phase 25 — Reminders & Schedule Studio (P1)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

Delivered scope
1) **Backend router + DB model (new file)**
   - `/app/backend/schedule.py`
   - New Mongo collections:
     - `schedule_items`
     - `push_subscriptions`
   - New endpoints (auth required unless noted):
     - `GET    /api/schedule/items`
     - `POST   /api/schedule/items`
     - `PATCH  /api/schedule/items/{id}`
     - `DELETE /api/schedule/items/{id}`
     - `POST   /api/schedule/items/{id}/skip` (per-occurrence skip for repeating)
     - `POST   /api/schedule/timezone` (store IANA timezone)
     - `GET    /api/push/vapid-public-key` (**public**)
     - `POST   /api/push/subscribe`
     - `POST   /api/push/unsubscribe`
     - `POST   /api/push/test`

2) **Real Web Push notifications (cheap/free)**
   - Self-generated VAPID keypair stored in backend `.env`:
     - `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_CLAIM_EMAIL`
   - Backend scheduler: asyncio background loop ticks every **30s**, respects per-user timezone, sends push exactly once per occurrence.

3) **Frontend Studio (ADHD-friendly)**
   - Quick Add NLP parsing via `chrono-node`
   - Tabs: Today / Upcoming / Calendar
   - Calendar month grid + day agenda
   - Full edit dialog (title, notes, date, time/all-day, remind toggle + offset, repeat rule)
   - Stable keys for lists (no index-as-key)

4) **Service worker + subscription helpers**
   - `/app/frontend/public/sw.js` handles push events + notification clicks.
   - `/app/frontend/src/lib/push.js` handles subscribe/unsubscribe.

5) **In-app alarm fallback**
   - `/app/frontend/src/components/ScheduleAlarmWatcher.js`
   - App-wide alert dialog with snooze/dismiss/mark done.

Testing
- Testing agent iteration_15: backend **16/16** passed; frontend verified; no bugs.

---

### Phase 26 — Self Improvement Expansion: Career Paths + Growth Timeline (P1)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

Delivered scope
1) **Backend additions** (`/app/backend/self_improvement.py`)
   - New endpoints:
     - `POST /api/selfimprovement/career` (ungated; cached; supports `{force:true}`)
     - `GET  /api/selfimprovement/timeline`
   - New Mongo collection: `self_improvement_snapshots`
     - Every Overview generation is also inserted as a permanent snapshot.

2) **Frontend additions**
   - New rooms added to Self Improvement Home: **Career Paths** + **Growth Timeline**
   - New pages:
     - `/studio/selfimprovement/career`
     - `/studio/selfimprovement/timeline`
   - Themes added in `studio-themes.js` for both new slugs.

Testing
- Included in iteration_15 verification.

---

### Phase 27 — Songwriting: Notation Studio Integration + Credits (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

Delivered scope
1) **Backend — Credits system (new)** (`/app/backend/server.py`)
   - Defaults:
     - `DEFAULT_STARTING_CREDITS = 100`
     - New users receive `credits: 100` on signup
     - Admins bypass credit spend (unlimited)
   - Helper:
     - `_credits_balance(u)` returns stored credits or falls back to default
   - Endpoints:
     - `GET  /api/credits/me` → `{credits, unlimited}`
     - `POST /api/credits/spend` with `{amount, reason}` → atomic spend
       - Returns **402** with `{detail: {error:'insufficient_credits', credits, required}}` when balance is too low
   - Auth payload updates:
     - `/api/auth/login` and `/api/auth/me` include `credits`
   - Bug fix:
     - Fixed false 404s caused by Mongo projection returning `{}` for users missing projected fields by using `is None` checks.

2) **Frontend — Notation Studio wrapper + navigation**
   - New theme:
     - `studio-themes.js`: added `songwriting/notation`
   - New API helper:
     - `api.js`: added `CreditsAPI` (`me`, `spend`)
   - New page:
     - `NotationStudioWrapper.js`:
       - Themed gate (cost badge, balance display, unlock button)
       - On unlock: charges **9 credits** then mounts an `iframe` pointing to `/notation-studio.html`
       - Handles insufficient credits and generic errors
       - Includes an Exit button to return to Songwriting
   - Songwriting Studio home:
     - Added a 4th door card: **Notation Studio**
   - Routing:
     - `App.js`: added `/studio/songwriting/notation` (still `RequirePro` gated)
   - Charge policy (default assumption):
     - Credits are charged **every time** the user passes the gate (per-visit), no session-based “unlock once” tracking.

3) **Static asset**
   - `/app/frontend/public/notation-studio.html` served at `/notation-studio.html`

Testing
- Testing agent iteration_16: backend **13/13** passed; frontend flows verified.

---

### Phase 28 — Quality Pass + Personalized Readings Consistency (P1)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

Delivered scope
1) **Issue 3: React hook deps + localStorage security**
   - Verified true `react-hooks/exhaustive-deps` warnings via ESLint (only **5** actionable warnings).
   - Fixed:
     - `SongwritingTransformBar.js`: stabilize `xforms` reference via `useMemo`.
     - `SortableImageGrid.js`: removed unused eslint-disable.
     - `SchedulePage.js`: removed unused eslint-disable.
     - `BillingPage.js`: ensured effect is exhaustive-deps compliant.
   - Root stability fix:
     - `AuthContext.js`: memoized `refresh/login/signup/logout` with `useCallback` so dependent hooks (e.g., `refreshSub`) remain stable and cannot cause effect loops.
   - Security verification:
     - Audited localStorage usage across frontend: no auth tokens, no passwords; only UI prefs + display-only cached user profile.

2) **Issue 2: Personalized Readings injection audit**
   - Confirmed: Journal / Story / Tarot already used `format_personal_context()`.
   - Added support to: Analyze, Analyze-followup, Ad, Music Video
     - `llm_service.py`: added `user_profile` param and injected `format_personal_context()` into system prompts.
     - `server.py`: added `_load_user_profile()` calls for:
       - `POST /api/conversations/{id}/analyze`
       - `POST /api/conversations/{id}/analyze_followup`
       - `POST /api/conversations/{id}/ad`
       - `POST /api/conversations/{id}/music_video`

Testing
- iteration_17: backend functionality validated (one transient timeout in `/api/tarot/draw`, later verified as healthy); frontend pages load cleanly; ESLint 0 warnings; esbuild clean.

---

## 3) Next Actions (Updated)

### Immediate (P0)
1) **Redeploy to Production**
   - Required to ship:
     - Reliability fixes (Phase 20)
     - Stripe Live (Phase 21)
     - Monetization suite (Phase 22)
     - Growth suite (Phase 23)
     - Self Improvement Studio (Phase 24)
     - Animal Kingdom dog resources (Phase 24b)
     - Reminders & Schedule Studio (Phase 25)
     - Self Improvement expansion (Phase 26)
     - Credits + Notation Studio (Phase 27)
     - Personalization consistency + hook/security fixes (Phase 28)

   Validate after deploy:
   - `GET /api/health` returns 200
   - `GET /api/health/db` returns 200
   - Login + cookie session works in browser
   - Create checkout session produces `cs_live_*`
   - Complete checkout → verify user gains access
   - Stripe webhook deliveries show 2xx
   - Admin cockpit shows: earnings + revenue-by-month + promo codes
   - `/billing` works: portal open, cancel/resume, referral card
   - Self Improvement works (including Career Paths + Growth Timeline)
   - Reminders & Schedule works (Quick add, calendar, repeats, push)
   - Animal Kingdom → Pets shows Dog resources card
   - Songwriting → Notation Studio:
     - Gate screen appears
     - Credit spend works (9 credits per unlock)
     - Iframe loads the notation app
   - Personalized Readings context:
     - Journal / Story / Tarot / Analyze / Ad / Music Video all work and remain stable

2) **Stripe webhook in Live dashboard (verify delivery)**
   - Confirm the Live webhook endpoint is set to:
     - `https://<your-production-domain>/api/stripe/webhook`
   - Verify events and 2xx deliveries.

3) **Enable Stripe built-in emails** (Payment confirmations + Trial notifications)

### Near-term (P1)
4) **Optional: extend personalization to Songwriting**
   - `chat_songwriting` currently does not inject personal context; consider adding `user_profile` if desired for full consistency.

### Deferred / optional
5) **Credits system enhancements (optional)**
   - Session-based “unlock once” option (charge once per day/session)
   - Credit purchase/refill UX (if desired) and/or admin tooling
   - Better product messaging around why some tools are credits vs subscription

6) **Self Improvement enhancements (optional)**
   - Export report downloads
   - Privacy toggle: exclude certain studio modes from corpus
   - Time filters: last 7/30/90 days

7) **Reminders enhancements (optional)**
   - Repeating rules v2 (custom intervals, weekdays)
   - Shared calendars / family profiles
   - Import/export (ICS)

### Blocked
8) **fal.ai integration for Music Video / Ad generator (P2)** — blocked on API key.
9) **Real Music Generation backend via Suno/Udio API (P2)** — blocked on API key.

---

## 4) Success Criteria
- The app remains a multi-studio ChatGPT replacement with persistent history.

### Phase 20 success (target: after redeploy)
- Production no longer shows `111: Connection refused`
- Backend binds reliably to port 8001
- `/api/health` supports liveness checks; `/api/health/db` supports readiness
- Cookie auth works in real browsers (CORS + credentials correct)

### Phase 21 success — Live Stripe monetization (target: after redeploy)
- Production creates Stripe checkout sessions in live mode (`cs_live_*`).
- Completing checkout sets user subscription status to `trialing`/`active` and unlocks paywalled routes.
- Stripe webhook deliveries succeed and keep subscription status synced.

### Phase 22 success — Monetization suite (target: after redeploy)
- Admin cockpit shows earnings + promo ops.
- End users can self-serve billing.

### Phase 23 success — Growth suite (target: after redeploy)
- Admin cockpit includes revenue-by-month view.
- Eligible users see a referral card.

### Phase 24 + 26 success — Self Improvement Studio + expansions (target: after redeploy)
- Self Improvement exists with 7 rooms.
- Overview + Red Flags: correct insufficient-data gating, then rich reports, cached + regenerate.
- Daily: once/day caching + refresh.
- Better Me: role guides cached per role + history.
- Career Paths: ungated, cached + regenerate.
- Growth Timeline: Overview snapshots saved and displayed chronologically with expand/collapse.

### Phase 25 success — Reminders & Schedule (target: after redeploy)
- Quick Add parses natural language reliably.
- Today/Upcoming/Calendar views all work.
- One-time + repeating events work; per-occurrence skip works.
- Notes persist.
- Push notifications can be enabled; test push sends; due reminders fire reliably.
- In-app alarm fallback triggers while tab is open.

### Phase 24b success — Animal Kingdom Dog resources (target: after redeploy)
- Pets page includes dog resources + tips + training plan CTA.

### Phase 27 success — Credits + Notation Studio (target: after redeploy)
- Users can access Songwriting → **Notation Studio** from a new door on the Songwriting home.
- The gate displays current credits and the 9-credit cost.
- Unlocking deducts 9 credits for non-admin users and loads `/notation-studio.html` inside an iframe.
- Admins see unlimited access and can unlock without deduction.
- Low-credit users see a clear insufficient-credits message and cannot unlock.

### Phase 28 success — Personalization + Hook/Loop Safety (target: after redeploy)
- All key studios reliably inject personal context where implemented:
  - Journal / Story / Tarot / Analyze / Ad / Music Video
- No React effect loops on Billing page (stable callbacks).
- ESLint hook rules produce 0 actionable warnings in the updated areas.
- localStorage contains no sensitive auth secrets.

### Testing targets
- Prior:
  - Iteration 8: 46/46 passed
  - Iteration 9: 37/37 passed
- Current:
  - Iteration 11: Auth/paywall + guest/admin bypass: **PASS**
  - Iteration 12: Monetization suite + Stripe live stability: **PASS**
  - Iteration 13: Growth suite: **PASS**
  - Iteration 14: Self Improvement Studio + Dog Resources: **PASS**
  - Iteration 15: Schedule + Career Paths + Timeline: **PASS (backend 16/16; frontend verified)**
  - Iteration 16: Credits + Notation Studio: **PASS (backend 13/13; frontend verified)**
  - Iteration 17: Personalization consistency + hook fixes: **PASS** (transient timeout noted, endpoint verified healthy)
