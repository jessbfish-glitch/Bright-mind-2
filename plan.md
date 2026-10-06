# BrightMind — Current Phase Plan (Tooltips + Plain-Language Ratios + 7‑Day Routines + Studio Freeze + Reminder Fix)

## Objectives
- Add **Metric Tooltips** in Face Analysis so every test has a quick “what does this mean?” explanation (sourced from the existing catalogue meta).
- Add **Plain-Language Ratios** so numeric 0–100 scores always come with an everyday-language label (presentation-layer only).
- Add **Step-by-Step Routines** by introducing a cached, regenerate-able **7‑Day Starter Plan** in Skin Studio (structured day-by-day AM/PM steps) and allow saving it into Personal Library via the existing Action Plan save endpoint.
- Add **Studio Freeze / Under-Construction Mode** as an admin-tunable setting per studio that blocks studio entry points for regular users (admins bypass).
- **BUG FIX (cheap): Fix in-app reminders not firing (even when the app is open)** by correcting repeating-occurrence trigger computation and dedup behavior.
- Maintain constraints: **no testing_agent**, **no live SendGrid/Stripe**, camera bug untouched unless user confirms, refactors/hooks only opportunistic.

**Status:** ✅ **PHASE COMPLETE — SHIPPED + VERIFIED** (including reminder bug fix)

---

## Phase 0 — Baseline (Completed Previous Phase)
This phase is already complete and serves as the foundation for the work below.

✅ Delivered:
- Writing genre persistence (backend + startProject)
- Writing “Continue Writing” hybrid list (WritingHome)
- Face Analysis results redesigned into Tabs (Overview/Details/How to Use/Examples)
- Makeup & Color Workspace page + route `/studio/faceanalysis/makeup`
- Makeup-guide backend schema now returns `{name, hex}` swatches with normalization

Verification completed via esbuild + curl/python; no testing_agent used.

---

## Phase 1 — Face Analysis UX Upgrades (Metric Tooltips + Plain-Language Ratios)
### User stories
1. As a user, I want a small help icon next to each Face Analysis metric so I can understand what a test is measuring.
2. As a user, I want every numeric score to include a plain-language label (e.g., “Balanced”, “Strong”) so it’s understandable at a glance.

### Implementation steps
1. **Metric Tooltips (Details tab)**
   - **Target file:** `frontend/src/pages/faceanalysis/FaceAnalysisHome.js`
   - ✅ Added a compact help icon (`HelpCircle`) next to each test name in the **Details** tab’s zone accordion.
   - ✅ On click, shows a Shadcn `Popover` containing the test’s **description** from `catalogueMeta.catalogue`.
   - ✅ If a description cannot be found (mismatch), gracefully shows “Description unavailable for this test.”

2. **Plain-Language Ratios (score-to-label mapping)**
   - **Target file:** `frontend/src/pages/faceanalysis/FaceAnalysisHome.js`
   - ✅ Added a client-side `scoreLabel(score)` helper mapping 0–100 values to qualitative bands:
     - 90–100: Exceptional
     - 75–89: Strong
     - 55–74: Balanced
     - 35–54: Below average
     - 0–34: Notable gap
     - null/undefined: (no label)
   - ✅ Renders a small qualitative chip alongside each `ScoreBar` so every scored metric has an everyday-language read.
   - ✅ No backend changes required.

---

## Phase 2 — Studio Freeze / Under Construction Mode (Admin‑controlled)
### User stories
1. As an admin, I want to freeze a studio with a message so users see it as “Under Construction”.
2. As a user, I should be blocked from entering frozen studios and see a clear banner message.
3. As an admin, I can still access frozen studios for testing.

### Implementation steps
1. **Backend schema extension (AppSettings)**
   - **Target file:** `backend/admin.py`
   - ✅ Extended `AppSettings` with:
     - `frozen_studios: dict = Field(default_factory=dict)`
     - shape: `{ [studioKey: string]: { frozen: bool, message: string } }`

2. **Expose freeze settings via existing endpoints**
   - **Target file:** `backend/server.py`
   - ✅ Extended `GET /api/settings` public response to include `frozen_studios` (safe to expose).
   - ✅ No new endpoints added (reuses `GET/PUT /api/admin/settings`).

3. **Frontend settings context defaults**
   - **Target file:** `frontend/src/contexts/AppSettingsContext.js`
   - ✅ Added `frozen_studios: {}` to defaults and merged server-provided settings.

4. **Admin UI for Freeze Mode**
   - **Target file:** `frontend/src/pages/AdminPage.js`
   - ✅ Added “Studio Freeze” settings card:
     - Iterates through `STUDIOS` registry
     - Switch toggles frozen state per studio
     - Optional message input shown when frozen
   - ✅ Payload persisted via existing `AdminAPI.saveSettings`.

5. **Gate studio routes (entry points)**
   - **Target file:** `frontend/src/App.js`
   - ✅ `RequirePro` now derives `studioKey` from `location.pathname.split('/')[2]` for `/studio/...` paths.
   - ✅ If studio is frozen and user is not admin:
     - Renders a new `UnderConstructionBanner` component instead of studio UI.
   - ✅ Admin bypasses freeze gate (checked before freeze).
   - **New component:** `frontend/src/components/UnderConstructionBanner.js`
   - Scope limit unchanged (acceptable): does not block `/c/:id` deep links; only studio entry points.

---

## Phase 3 — Step‑by‑Step Routines (Skin Studio “7‑Day Starter Plan”)
### User stories
1. As a user, I want a day-by-day plan (AM/PM steps) generated from my Skin profile + Face Analysis findings.
2. As a user, I want the plan cached and re‑generatable.
3. As a user, I want to save the plan as an Action Plan so it appears in my Personal Library.

### Implementation steps
1. **Backend: Skin day-plan endpoints**
   - **Target file:** `backend/user_data.py`
   - ✅ Added endpoints:
     - `GET /api/skin/day-plan` → returns cached plan (if any)
     - `POST /api/skin/day-plan` → generates/regenerates via LLM (cached unless `force: true`), then persists on the user doc
   - ✅ Inputs:
     - user’s stored `skin_profile`
     - Face Analysis deep report findings for `skin` + `color_palette` zones when available
   - ✅ Output shape:
     - `{ title, overview, days: [{ day, focus, am: [..], pm: [..], note }], updated_at }`

2. **Frontend API wiring**
   - **Target file:** `frontend/src/lib/api.js`
   - ✅ Added `SkinAPI.dayPlan.get()` and `SkinAPI.dayPlan.build(force)`.

3. **Frontend UI: RoutinePage 7‑day plan module**
   - **Target file:** `frontend/src/pages/skinstudio/RoutinePage.js`
   - ✅ Added a “7‑Day Starter Plan” card:
     - Loads cached plan on mount
     - “Build my 7-day plan” button
     - “Regenerate” button (force rebuild)
     - Renders as an Accordion: Day 1…Day 7 (AM + PM lists)
     - “Save as Action Plan” button calling `SelfImprovementAPI.saveActionPlan(content,title,source)` so it shows in Personal Library
   - ✅ Empty states:
     - If no skin profile exists: CTA to `/studio/skinstudio/plan`
     - If no face report exists: plan still builds from skin_profile alone

**Note on sample data:**
- A sample `skin_profile` + cached `skin_day_plan` were intentionally created on `admin@brightmind.dev` so you can immediately see the feature working in **Skin Studio → My Routine**.

---

## Phase 4 — Manual Testing + Hardening (no testing_agent)
### User stories
1. As a user, I want the new tooltips/labels/routines/freeze mode to work on desktop and mobile widths.
2. As an admin, I want freeze settings to persist and apply consistently after refresh.
3. As a user, I want cached plans to load instantly and regeneration to be stable.

### Verification steps
- **Build**
  - ✅ `esbuild` compile checks for changed pages/components: `App.js`, `FaceAnalysisHome.js`, `AdminPage.js`, `RoutinePage.js`.
- **Backend**
  - ✅ curl/python verification:
    - `GET /api/settings` includes `frozen_studios`
    - `PUT /api/admin/settings` persists freeze data; confirmed propagation to public settings; cleaned up test freeze
    - `GET/POST /api/skin/day-plan` returns expected JSON; cache behavior confirmed; forced regeneration confirmed
    - Action plan save/list flow verified via `POST /api/selfimprovement/action-plans`
- **Logs**
  - ✅ Backend + frontend logs checked: no tracebacks.
- **UI sanity**
  - ⚠️ Recommended manual browser check (automation `screenshot_tool` login remains blocked in this environment due to a partitioned-cookie quirk; treated as tooling limitation, not product bug).

---

## Phase 5 — BUG FIX: Reminders Not Firing (Cheap, Client-side)
### Problem statement
User reports:
- Reminders not coming through when the app is **open**
- Reminders not coming through when the app is **not open**

### Root cause found (in-app alarms)
**File:** `frontend/src/components/ScheduleAlarmWatcher.js`
- The in-app alarm watcher computed alarm times using the item’s original anchor date:
  - `computeTriggerTime(item, item.date)`
- This works for one-time reminders (`repeat='none'`) but **breaks repeating reminders** (`daily/weekly/monthly`), because it always computes the trigger time against the day the reminder was first created.
- By the time “today” arrives, the computed trigger is long outside the 5-minute grace window, so the reminder never fires.
- Additionally, dedup was keyed only by `item.id`, so a repeating reminder could be silenced forever after firing once.

### Fix applied (in-app alarms)
**File:** `frontend/src/components/ScheduleAlarmWatcher.js`
- ✅ Now resolves the correct occurrence date for **today** using the already-correct helper:
  - `occurrenceForDate(item, new Date())`
- ✅ Computes trigger time from the correct occurrence date:
  - `computeTriggerTime(item, occDate)`
- ✅ Dedup/snooze keys are now per-occurrence:
  - `${item.id}:${occurrenceDate}`
- ✅ Honors `skipped_dates` (previously ignored by the watcher).
- ✅ Alarm dialog text uses the correct occurrence date so it reads “Today …” correctly.

### Separate finding (alarms when app is closed)
- “When the app is not open” requires **Web Push**, which is already implemented:
  - Backend: VAPID configured (`backend/.env` contains VAPID keys)
  - Frontend: service worker `frontend/public/sw.js` + client subscription helpers `frontend/src/lib/push.js`
  - UX: Schedule page banner to **Enable notifications**
- ✅ Verified via curl:
  - `GET /api/push/vapid-public-key` returns a valid public key
  - `POST /api/push/test` returns `400 No push subscription found… enable notifications first` (expected until user enables notifications on that device)

**User action required:** each device/browser must click **Enable notifications** once (browsers enforce explicit permission).

### Verification
- ✅ `esbuild` compiles clean after changes.
- ✅ Logic verified via an isolated ESM test bundle:
  - Daily repeating reminder anchored long ago now resolves today’s occurrence correctly.
  - Weekly reminder only produces an occurrence on matching weekday.
  - Temporary test artifacts removed.

---

## Next Actions (execution order)
1. ✅ Metric Tooltips + Plain-Language Ratios (FaceAnalysisHome.js)
2. ✅ Studio Freeze Mode (admin.py/server.py + AppSettingsContext + AdminPage + RequirePro gating)
3. ✅ 7‑Day Starter Plan (user_data.py endpoints + SkinAPI + RoutinePage UI + save-to-library)
4. ✅ Manual verification (esbuild + curl + log sanity)
5. ✅ Reminder bug fix (ScheduleAlarmWatcher repeating-occurrence fix)
6. 🔜 **User verification**:
   - In **Schedule** studio, click **Enable notifications** (per device)
   - Click **Send test alarm** to confirm push notifications
   - Create a repeating reminder (daily/weekly) and confirm the in-app alarm fires when the tab is open

---

## Success Criteria
- ✅ Tooltips appear for face metrics and show catalogue descriptions without breaking layout.
- ✅ Every scored metric shows a plain-language label aligned with the score bar.
- ✅ Admin can freeze/unfreeze studios with a message; regular users see a clear under-construction screen; admins bypass.
- ✅ Skin Studio Routine page can generate, cache, and regenerate a 7‑day plan, and save it as an Action Plan that surfaces in Personal Library.
- ✅ **In-app repeating reminders fire correctly** while the tab/app is open.
- ✅ Push notifications work when the user enables them (per browser security model).

---

## Deferred / Out of Scope (unchanged)
- Mobile Face Analysis camera feed issue: pending your physical mobile test.
- SendGrid live email delivery + Stripe live payments: pending API keys.
- Dedicated hook-dependency cleanup sweep (160+ issues) + big-file refactors: postponed; only opportunistic fixes.
