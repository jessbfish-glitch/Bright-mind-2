# BrightMind (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities using **EMERGENT_LLM_KEY** (text/vision) while keeping the product easy to use on phone + computer.
- Provide a **personal AI suite** with multiple deeply integrated “Studios” and persistent project history.
- Ensure outputs across the suite behave like **living documents**: editable, refinable, and narratable.
- Maintain **production reliability** (clean boot, correct CORS/cookie behavior, health probes) so deployments don’t fail silently.
- Enable **real monetization** via Stripe subscription paywall (trial → subscription lifecycle) in production.
- Provide an **owner/operator monetization cockpit**: earnings visibility, promo codes, self-serve billing, and growth levers (referrals + revenue chart).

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

### Theme goal
- Crisp black-and-white foundation
- **Shimmering gold reserved for CTAs and headline surfaces**
- Tight deep accent palette:
  - Deep lime (Journal, Vision)
  - Deep red (Story, Ad, Music Video)
  - Deep teal (Analyze, PDF)
  - Gold shimmer (Chat, Imagine)
  - Tarot stays within gold shimmer + subtle deep red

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

Delivered scope
1) **Review testing report**
   - Reviewed `/app/test_reports/iteration_11.json`: **100% pass**.
   - Confirms admin + honored guest bypass paywall and land on studios successfully.

2) **Paywall bypass stability (admin/guest)**
   - Confirmed `/api/auth/me` returns enriched fields consistently: `is_admin`, `is_guest`, `subscription_status`, `subscription_is_active`.

3) **Stripe Live credentials validated**
   - Live account validated via Stripe API:
     - `acct_1U9tTTPACcTARkRT`
     - `charges_enabled=true`, `payouts_enabled=true`
   - Live Price validated:
     - `price_1UA1TmPACcTARkRTxA9Pddoz`
     - `$10.00 USD / month` recurring, active.

4) **Backend: price ID override with safe fallback**
   - Updated `/app/backend/payments.py`:
     - Added `STRIPE_PRICE_ID` env override.
     - Checkout uses `stripe.Price.retrieve(STRIPE_PRICE_ID)` when set.
     - Falls back to lookup_key (`bm_pro_monthly`) if override is missing/invalid/inactive.

5) **Environment flipped to Live mode (Preview)**
   - Backend `.env` updated:
     - `STRIPE_SECRET_KEY=sk_live_...`
     - `STRIPE_PUBLISHABLE_KEY=pk_live_...`
     - `STRIPE_WEBHOOK_SECRET=whsec_...`
     - `STRIPE_ACCOUNT_ID=acct_1U9tTTPACcTARkRT`
     - `STRIPE_MODE=live`
     - `STRIPE_PRICE_ID=price_1UA1Tm...`
   - Frontend `.env` updated:
     - `REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_live_...`

6) **Live checkout verified end-to-end (Preview)**
   - Confirmed checkout session starts in **live mode**:
     - `cs_live_*` created
     - redirects to `checkout.stripe.com`

7) **Build and UI sanity**
   - Frontend build (esbuild) compiles clean.
   - Landing page loads successfully.

Operational note
- Live payments will not work on the deployed production site until the user redeploys.

---

### Phase 22 — Monetization Suite: Earnings + Promo Codes + Self‑Serve Billing (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

Delivered scope
1) **Admin billing router (new file)**
   - New backend router: `/app/backend/admin_billing.py` (admin-cookie protected)
   - Endpoints:
     - `GET /api/admin/billing/earnings`
       - returns: `mode`, subscriber counts, `active_mrr`, `trial_mrr`, `total_revenue`, `recent_payments`, `total_users`
     - `GET /api/admin/billing/promo-codes`
     - `POST /api/admin/billing/promo-codes`
       - supports **percent** and **fixed-amount** discounts
       - supports duration: `once`, `repeating`, `forever`
       - supports optional `max_redemptions`
     - `POST /api/admin/billing/promo-codes/{id}/toggle` (activate/deactivate)

2) **Stripe API compatibility updates (critical stability)**
   - Stripe SDK: `stripe-python==15.x` where Stripe objects have **no `.get()`**.
   - Added safe accessor helper (`_g`) and updated Stripe object usage to prevent runtime crashes.
   - Updated Promotion Code creation to new Stripe API structure:
     - `PromotionCode.create(promotion={'type': 'coupon', 'coupon': <coupon_id>})`

3) **Subscription cancel/resume endpoints**
   - Updated `/app/backend/payments.py`:
     - `POST /api/subscription/cancel` → sets `cancel_at_period_end=True` and syncs DB
     - `POST /api/subscription/resume` → sets `cancel_at_period_end=False` and syncs DB

4) **Frontend: Admin earnings + promo codes UI**
   - New component: `/app/frontend/src/components/admin/AdminBilling.js`
     - `EarningsCard` (MRR, subscribers, total collected, recent payments)
     - `PromoCodesCard` (create + list + activate/deactivate)
   - Wired into: `/app/frontend/src/pages/AdminPage.js`

5) **Frontend: Self-serve billing page**
   - New route + page: `/billing` → `/app/frontend/src/pages/BillingPage.js`
   - Features:
     - Status badge and key dates (trial end / renewal / cancellation end)
     - “Update card · view invoices” → Stripe Billing Portal
     - Cancel confirmation dialog (cancel at period end)
     - Resume subscription
     - Non-subscriber view shows “Start free trial” CTA
     - Admin note: “always has access”

6) **Settings Drawer integration**
   - `/app/frontend/src/components/SettingsDrawer.js`
     - Added “Manage subscription” button linking to `/billing`

7) **Testing**
   - Verified live Stripe operations without completing payments.
   - `billing_test.py` verified 14/14 tests passing (including live checkout session creation and promo-code lifecycle).
   - Screenshots verified:
     - Admin cockpit (Earnings + Promo Codes)
     - `/billing` for admin and regular user

8) **Payment confirmation emails (user decision)**
   - User chose **Stripe built-in emails**.
   - No code required.
   - Action for user: enable Stripe Dashboard email toggles (see Next Actions).

---

### Phase 23 — Growth Suite: Revenue Chart + Referral Rewards + Subscription State Correctness (P0)
**Status:** ✅ Completed in code + verified in Preview; ⏳ **User redeploy required to apply in Production**

Delivered scope
1) **Revenue chart (month-by-month)**
   - Backend: `/api/admin/billing/earnings` now returns:
     - `monthly`: 12 buckets: `{month: 'YYYY-MM', amount: <cents>}`
   - Frontend: Earnings card renders a themed **Recharts BarChart** (gold bars + themed tooltip)
     - Friendly empty state shown until first paid invoice.

2) **Referral rewards**
   - Backend: `GET /api/referral/me`
     - Eligibility: **admin** OR subscription status in active states
     - Mints once per eligible user:
       - Stripe coupon: **50% off first month**, `duration='once'`
       - Stripe promotion code: `NAME-XXXX` format
       - Stores in Mongo: `users.referral = {code, promo_id, coupon_id, times_redeemed, created_at}`
     - Idempotent: subsequent calls return the same code
     - Redemption count pulled from Stripe (`times_redeemed`)
     - Returns 403 for ineligible users (non-subscribers)
   - Frontend: `/billing` displays “Share BrightMind” card:
     - Code display + Copy-to-clipboard + redemption stats
     - Hidden when endpoint returns 403
   - Verified admin code: `BRIGHTMIND-6F4E`.

3) **Critical fix — correct subscription state in payments routes**
   - Problem: Auth dependency returned only `{id, email}` from JWT, causing payments routes to read empty `subscription`, leading to:
     - `/subscription/me` always `status='none'`
     - duplicate Stripe customer creation per checkout
     - billing portal failures
     - users being bounced to paywall after refresh
   - Fix: Added `current_user_full` dependency inside payments router:
     - Loads full user doc from Mongo
     - Used by checkout/subscription-me/cancel/resume/portal/referral
   - Verified:
     - `/subscription/me` now returns `has_customer: true` for users with customer IDs
     - repeat checkout does **not** create new Stripe customers (no `POST /v1/customers` on repeat)

4) **Already-built discoveries (verified; no further work required)**
   - **Themed Studio Worlds:** already immersive across studios; verified visually:
     - Ad Studio (light garnet world)
     - Music Video Studio (dark ruby world)
     - Writing/Analysis already use themed homes + subpages
   - **Personalized Readings:** already implemented and verified:
     - `_load_user_profile` + `format_personal_context` inject natal chart + spirit profile into prompts for:
       - Journal (server.py ~1026)
       - Story (server.py ~1068)
       - Tarot pull/interpret (server.py ~1992/~2081)

5) **Testing**
   - `iteration_13.json` (latest) reports:
     - Backend: **100%** pass
     - Frontend: verified billing referral card, demo-user hiding, themed studios, guest bypass

---

## 3) Next Actions (Updated)

### Immediate (P0)
1) **Redeploy to Production** (required for Reliability + Stripe Live + Monetization Suite + Growth Suite)
   - Action: redeploy current code to production from the Emergent dashboard.
   - Validate after deploy:
     - `GET /api/health` returns 200
     - `GET /api/health/db` returns 200
     - Login + cookie session works in browser
     - Create checkout session produces `cs_live_*`
     - Complete checkout → verify user gains access (subscription status becomes `trialing`/`active`)
     - Stripe webhook deliveries show 2xx
     - Admin cockpit shows:
       - Earnings + revenue-by-month section
       - Promo codes panels
     - `/billing` works:
       - opens Stripe portal
       - cancel/resume works
       - referral card appears for eligible users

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

### Infrastructure / blocked (P1)
5) **Custom domain DNS / binding**
   - If `mymindbrightai.com` still fails or doesn’t match the deployed app, this is an infra/DNS binding issue.
   - Action: contact **Emergent Support** to bind the custom domain to the deployment.

### Deferred / optional
6) **Visual Star Chart wheel (SVG) (P1, deferred)**
   - Render a proper chart wheel from computed natal chart data.

7) **Optional premium TTS upgrade (P2)**
   - OpenAI/ElevenLabs if browser voices aren’t sufficient.

### Blocked
8) **fal.ai integration for Music Video / Ad generator (P2)**
   - Blocked until user provides API key.

9) **Real Music Generation backend integration via Suno/Udio API (P2)**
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
    - One themed studio page load
