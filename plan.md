# BrightMind (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities using **EMERGENT_LLM_KEY** (text/vision) while keeping the product easy to use on phone + computer.
- Provide a **personal AI suite** with multiple deeply integrated “Studios” and persistent project history.
- Ensure outputs across the suite behave like **living documents**: editable, refinable, and narratable.
- Maintain **production reliability** (clean boot, correct CORS/cookie behavior, health probes) so deployments don’t fail silently.
- Enable **real monetization** via Stripe subscription paywall (trial → subscription lifecycle) in production.
- Provide an **owner/operator monetization cockpit**: earnings visibility, promo codes, self-serve billing, and growth levers (referrals + revenue chart).
- Add a reflective **Self Improvement Studio** that synthesizes the user’s accumulated writing across all studios into actionable personal insight.
- Expand **Animal Kingdom** resources with more practical, curated dog support.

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
- **Songwriting Studio** (Poetry + Lyrics + transformations)
- **Animal Kingdom** (Pets · Wildlife · Community)
- **Shopping** (Products · My Skin · Compare)
- **Self Improvement** (Overall Perspective · Red Flags · Daily Encouragement · Better Me · Resources)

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
- Provide **promo code creation** (percent or fixed amount; once/repeating/forever; optional max redemptions) fully inside the admin cockpit.
- Provide a **self‑serve billing page** for end users to open Stripe billing portal, cancel, and resume without emailing support.
- Ensure Stripe integration remains stable under **stripe-python v15** (typed objects, no `.get()` method).

### Growth suite objective (Phase 23) — Revenue Chart + Referral Rewards + Subscription-state correctness (complete in code/preview; requires user redeploy)
- Add an owner-visible **month-by-month revenue chart** in the admin cockpit.
- Add **Referral Rewards**: each admin / active subscriber gets a personal code to share.
- Fix subscription-state correctness by ensuring payments routes load the **full user document** (not a minimal JWT payload).

### Self Improvement objective (Phase 24) — “Self Improvement Studio” (complete in code/preview; requires user redeploy)
- Add a new themed studio: **Self Improvement** with 5 sub-pages:
  1) **Overall Perspective** (communication style, self-awareness, self-esteem, growth areas)
  2) **My Red Flags**
  3) **Daily Encouragement** (auto-generates once/day; user can request a fresh one)
  4) **Better Me** (role-based guides: communicator, friend, parent, boss/employee, etc.)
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

### IA / Navigation (current)
- **Studios-first UX:** the app is organized into top-level Studios (each with its own prompt page + project history), with project chats remaining at `/c/:convId`.
  - Chat Studio
  - Writing Studio (Journal, Fiction, Memoir)
  - Ad Studio
  - Music Video Studio
  - Analysis Studio (Conversations/Analyze, Images/Vision, Documents/PDF)
  - Imagine Studio
  - Tarot Studio (includes Star Chart + Spirit Quiz)
  - Songwriting Studio
  - Animal Kingdom
  - Shopping
  - Self Improvement

### Theme goal
- Crisp black-and-white foundation
- **Shimmering gold reserved for CTAs and headline surfaces**
- Tight deep accent palette:
  - Deep lime (Journal, Vision)
  - Deep red (Story, Ad, Music Video)
  - Deep teal (Analyze, PDF)
  - Gold shimmer (Chat, Imagine)
  - Tarot stays within gold shimmer + subtle deep red
  - **Self Improvement**: warm terracotta/copper + sage “mirror” palette (uses `writing` particle family)

### Admin goal
- Admin Backdoor/Dashboard to control runtime app settings (feature toggles, defaults, theme overrides) securely.
- Expand admin cockpit to include monetization operations (earnings + promo codes) and growth metrics (revenue chart).

### Creative-flow superpowers
- Contextual suggestion chips (≥15)
- Prompt Library drawer
- Mode-specific history
- Inline edit / revise flow
- Rename-throughout
- Structured brief forms (Ad, Music Video)

### Novel-writing continuity / world memory
- Character Sheet system + relationships
- Continuity dashboard
- Scene scope filtering

### Quality & security objectives
- Remove hardcoded secrets from tests
- Reduce stale closure / effect bugs (React hook deps)
- Fix insecure storage patterns (move sensitive auth out of localStorage)
- Refactor dangerously large modules/components to reduce fragility (selective, high ROI)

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

Delivered:
- Tarot Studio (Learn/Pull/Interpret)
- Analyze v2 with multi-image paste/upload OCR + follow-up
- Songwriting Studio (Poetry + Lyrics + transformations)
- Star Chart (Swiss Ephemeris) + Spirit Quiz saved to profile

---

### Phase 16 — Rebrand + Deep AI Interpretations (Star Chart + Spirit Quiz)
**Status:** ✅ Completed and verified in Preview

Delivered scope
- Backend endpoints:
  - `POST /api/astro/chart/interpret`
  - `POST /api/astro/quiz/interpret`
- Frontend:
  - Star Chart tab: Deep AI interpretation (markdown rendering)
  - Spirit Quiz tab: Deep AI rundown (markdown rendering)
- Branding:
  - “BrightMind · Uniquely You” across UI
  - Settings tagline updated to **Uniquely You**
- Reliability:
  - Geocoding improved: cascading geocoder fallback (**Nominatim → ArcGIS → Photon**) to avoid Nominatim 429 rate-limits

Testing (manual + curl/python)
- Verified:
  - chart compute + interpret returns rich, structured interpretation
  - quiz submit + interpret returns rich, structured profile rundown
  - UI renders interpretation content without crashes

---

### Phase 17 — Editable Canvas + Back-and-Forth Chat in Standalone Studio Tools
**Status:** ✅ Shipped and verified end-to-end

Goal: Make studio outputs behave like living project documents: editable + refinable through chat.

17.1 Product scope (Delivered)
Reusable UX block:
- Editable Canvas (Markdown view + Edit mode + Save/Cancel)
- Canvas Chat thread
- Apply-to-canvas revisions

17.2 Backend implementation (Delivered)
- `POST /api/studio/refine`
- LLM wrapper prompt rules (preserve user content; rewrites via ` ```canvas ... ``` `)

17.3 Frontend implementation (Delivered)
- `components/StudioCanvasChat.js`
- Wired into Star Chart + Spirit Quiz

---

### Phase 18 — Stability Pass (D)
**Status:** ✅ Shipped (18.1 + 18.2 selective)

18.1 Security hardening — cookie auth migration (Delivered)
- Auth uses httpOnly cookie `bm_session` (cookie-first, header fallback)
- Frontend uses `withCredentials: true`

18.2 Refactor high-complexity modules (Delivered, high ROI scope)
- Tarot Studio split into modular tabs
- Backend extraction: `llm_common.py`, `llm_studio.py` to reduce circular import risk

Deferred:
- Refactor `server.py` into routers (still large; defer unless bugs force it)

---

### Phase 19 — AI-Narrated Chart Audio (C)
**Status:** ✅ Shipped (browser-native TTS)

Delivered scope
- `hooks/useSpeech.js` + `components/SpeechControls.js`
- Wired into `StudioCanvasChat`

---

### Phase 20 — Production Deployment Reliability Fix (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

Problem
- Production was broken with Nginx upstream errors: `connect() failed (111: Connection refused)` to `127.0.0.1:8001`.

Most likely root cause
- Backend worker crash at import/startup due to missing environment variables (e.g., `MONGO_URL` / `DB_NAME` accessed via `os.environ[...]`), causing the server to never bind to port 8001.

Delivered fixes (4 surgical updates to `/app/backend/server.py`)
1) **Defensive env handling**
   - `MONGO_URL`/`DB_NAME` now use `.get()` with safe defaults + warning logs (prevents KeyError crash).
2) **CORS fix for cookie auth**
   - Removed invalid combination of `allow_credentials=True` with wildcard origins.
   - If `CORS_ORIGINS` is wildcard/unset, use `allow_origin_regex='.*'` so Starlette echoes request origin, enabling credentialed cookie requests.
3) **Health endpoints**
   - Added `GET /api/health` (no DB touch; liveness)
   - Added `GET /api/health/db` (DB ping; readiness)
4) **Query safety caps**
   - Added `.limit(500)` to conversations list
   - Added `.limit(2000)` to message list

Verification
- Backend restarts cleanly in Preview
- `/api/health` and `/api/health/db` return 200
- Admin cookie auth verified end-to-end
- `deployment_agent` re-run returns **PASS**

Release step required from user
- Redeploy from Emergent dashboard to push the fixes to production.

---

### Phase 21 — Stripe Live Migration + Paywall Fix Verification (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

(unchanged; see prior phases in plan)

---

### Phase 22 — Monetization Suite: Earnings + Promo Codes + Self‑Serve Billing (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

(unchanged; see prior phases in plan)

---

### Phase 23 — Growth Suite: Revenue Chart + Referral Rewards + Subscription State Correctness (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

(unchanged; see prior phases in plan)

---

### Phase 24 — Self Improvement Studio (P1)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

Delivered scope
1) **New backend router (new file)**
   - `/app/backend/self_improvement.py`
   - New endpoints (auth required):
     - `GET  /api/selfimprovement/status`
     - `POST /api/selfimprovement/overview` (6-message minimum; cached; supports `{force:true}`)
     - `POST /api/selfimprovement/redflags` (6-message minimum; cached; supports `{force:true}`)
     - `GET  /api/selfimprovement/daily` (auto-generates once/day; cached)
     - `POST /api/selfimprovement/daily` (force refresh)
     - `POST /api/selfimprovement/better` (role-based; cached per role; supports `{force:true}`)
     - `GET  /api/selfimprovement/better/history`

2) **Corpus aggregation across ALL studios**
   - Pulls user-written messages from `messages` where `role='user'` joined to conversation `mode`.
   - Uses sampling/caps to keep prompt sizes safe.

3) **Cost/quality guardrails**
   - Overview/Red Flags require at least **6** accumulated user messages.
   - All outputs cached in Mongo collection `self_improvement`.

4) **Frontend studio + theming + navigation**
   - Added new studio entry in `/app/frontend/src/lib/studios.js` with `customRoute`.
   - Added new themes in `/app/frontend/src/lib/studio-themes.js`:
     - `selfimprovement` + 5 sub-page slugs.
   - Added Self Improvement pages:
     - `/app/frontend/src/pages/selfimprovement/*`
   - Added API client: `SelfImprovementAPI` in `/app/frontend/src/lib/api.js`.
   - Added routes in `/app/frontend/src/App.js`.

5) **Testing**
   - Testing agent iteration_14: backend **29/29** passed; frontend verified (no bugs found).
   - Admin test artifacts removed after testing to keep real admin profile clean.

---

### Phase 24b — Animal Kingdom: Dog resources (P2)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

Delivered scope
- Added dog-focused resources to Animal Kingdom → Pets page:
  - Static data additions in `/app/frontend/src/lib/animalkingdom-data.js`:
    - `DOG_RESOURCES` grouped by category
    - `DOG_TRAINING_TIPS` list
  - UI additions in `/app/frontend/src/pages/animalkingdom/PetsPage.js`:
    - “Dog resources” card with links, tips, and “Build a training plan for my dog” CTA

Testing
- Visual verification in Preview (screenshots) + testing agent review.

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

   Validate after deploy:
   - `GET /api/health` returns 200
   - `GET /api/health/db` returns 200
   - Login + cookie session works in browser
   - Create checkout session produces `cs_live_*`
   - Complete checkout → verify user gains access (subscription status becomes `trialing`/`active`)
   - Stripe webhook deliveries show 2xx
   - Admin cockpit shows: earnings + revenue-by-month + promo codes
   - `/billing` works: portal open, cancel/resume, referral card
   - Self Improvement Studio works:
     - Doors render
     - Overview/Red Flags show “not enough data yet” until user has ≥6 messages
     - Daily Encouragement generates and caches daily
     - Better Me generates per role + caches
     - Resources page loads (static)
   - Animal Kingdom → Pets shows Dog resources card

2) **Stripe webhook in Live dashboard (verify delivery)**
   - Confirm the Live webhook endpoint is set to:
     - `https://<your-production-domain>/api/stripe/webhook`
   - Events to include:
     - `checkout.session.completed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
     - `invoice.payment_failed`
   - Verify in Stripe Dashboard → Developers → Webhooks → “Recent deliveries” show 2xx.

3) **Enable Stripe built-in emails** (Payment confirmations + Trial notifications)
   - Stripe Dashboard → **Settings → Customer emails**:
     - Enable **Successful payments** (receipts)
   - Stripe Dashboard → **Settings → Billing → Subscriptions and emails** (wording can vary by Stripe UI):
     - Enable **trial ending reminders / subscription updates** (if available)
   - (Optional) Update brand colors/logo under Stripe Branding.

### Near-term (P1)
4) **Referral upgrades (optional)**
   - Add optional incentives for the referrer (e.g., 1 free month after N successful referrals)
   - Add admin cockpit view: top referrers + referral-driven revenue

5) **Self Improvement enhancements (optional)**
   - Add “Export my report” button (markdown download) for Overview/Red Flags.
   - Add user-controlled privacy toggle: exclude certain studios/modes from corpus.
   - Add time filters (last 7/30/90 days) for reports.

### Infrastructure / blocked (P1)
6) **Custom domain DNS / binding**
   - If `mymindbrightai.com` still fails or doesn’t match the deployed app, this is an infra/DNS binding issue.
   - Action: contact **Emergent Support** to bind the custom domain to the deployment.

### Deferred / optional
7) **Visual Star Chart wheel (SVG) (P1, deferred)**
   - Render a proper chart wheel from computed natal chart data.

8) **Optional premium TTS upgrade (P2)**
   - OpenAI/ElevenLabs if browser voices aren’t sufficient.

### Blocked
9) **fal.ai integration for Music Video / Ad generator (P2)**
   - Blocked until user provides API key.

10) **Real Music Generation backend integration via Suno/Udio API (P2)**
   - Blocked until user provides API key.

---

## 4) Success Criteria
- The app remains a multi-studio ChatGPT replacement with persistent history.

### Phase 16 success (achieved)
- Branding: BrightMind · Uniquely You
- Deep interpretations available and rendered for Star Chart + Spirit Quiz
- Geocoding reliably works for common city inputs

### Phase 17 success (achieved)
- Star Chart + Spirit Quiz outputs are editable, refinable through chat, and support apply-to-canvas

### Phase 18 success (achieved)
- Reduced security risk (no sensitive auth tokens stored in localStorage)
- Modular Tarot Studio code structure

### Phase 19 success (achieved)
- One-click narration for canvases with play/pause/stop + voice + speed controls

### Phase 20 success (target: after redeploy)
- Production no longer shows `111: Connection refused`
- Backend binds reliably to port 8001
- `/api/health` supports liveness checks; `/api/health/db` supports readiness
- Cookie auth works in real browsers (CORS + credentials correct)

### Phase 21 success — Live Stripe monetization (target: after redeploy)
- Production creates Stripe checkout sessions in live mode (`cs_live_*`).
- Completing checkout sets user subscription status to `trialing`/`active` and unlocks paywalled routes.
- Stripe webhook deliveries succeed and keep subscription status synced across renewals/cancellations.

### Phase 22 success — Monetization suite (target: after redeploy)
- Admin cockpit shows:
  - Subscriber counts
  - MRR
  - Total collected
  - Recent payments
  - Promo code creation + activation/deactivation
- End users can:
  - Open Stripe billing portal from `/billing`
  - Cancel at period end and resume
  - See trial end / renewal dates

### Phase 23 success — Growth suite (target: after redeploy)
- Admin cockpit includes a working revenue-by-month view (empty-state until first paid invoice).
- Eligible users see a “Share BrightMind” referral card with a personal code.
- Referral code is idempotent and redemption count updates from Stripe.
- Payments routes correctly use the full user doc; subscription state survives refresh without bouncing paid users to paywall.

### Phase 24 success — Self Improvement Studio (target: after redeploy)
- A new Self Improvement studio exists with 5 themed rooms.
- Overview + Red Flags correctly:
  - Show an insufficient-data empty state until ≥6 user messages exist.
  - Generate a structured markdown report once threshold is met.
  - Cache results and support regenerate.
- Daily Encouragement:
  - Auto-generates once/day and caches.
  - Can be refreshed on-demand.
- Better Me:
  - Generates role-based guides, caches per role, and shows history.
- Resources page renders curated static links.

### Phase 24b success — Animal Kingdom Dog resources (target: after redeploy)
- Pets page includes a Dog resources section with categorized links + training tips.
- “Build a training plan for my dog” starts a chat conversation successfully.

### Testing targets
- Prior:
  - Iteration 8: 46/46 passed
  - Iteration 9: 37/37 passed
- Current:
  - Iteration 10: Phase 16–19 shipped and verified (manual + curl/python + screenshots)
- New:
  - Iteration 11: Auth/paywall + guest/admin bypass verification: **PASS (100%)**
  - Iteration 12: Monetization suite + Stripe live stability: **PASS** (billing_test.py 14/14 + screenshots)
  - Iteration 13: Growth suite (revenue chart + referral + subscription correctness): **PASS** (backend 100%, frontend verified)
  - Iteration 14: Self Improvement Studio + Dog Resources: **PASS** (backend 29/29, frontend verified)
  - Post-redeploy smoke test checklist:
    - Health endpoints
    - Auth cookie login/logout
    - One chat completion
    - Create live checkout session + complete payment
    - Webhook delivery shows 2xx
    - Admin cockpit earnings + revenue-by-month section loads
    - Promo code creation works
    - Billing page opens Stripe portal
    - Referral card appears for eligible users
    - Cancel/resume flows work
    - Self Improvement studio doors + pages load
    - Dog resources card appears on Animal Kingdom → Pets
    - One themed studio page load
