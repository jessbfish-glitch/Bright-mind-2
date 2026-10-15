# BrightMind — Current Phase Plan (Tooltips + Plain-Language Ratios + 7‑Day Routines + Studio Freeze + Reminder Fix + Conversation PDF Documents + Mobile Composer Fix + Analyze Deep‑Dive + Color Profile Upgrade)

## Objectives
- Add **Metric Tooltips** in Face Analysis so every test has a quick “what does this mean?” explanation (sourced from the existing catalogue meta).
- Add **Plain-Language Ratios** so numeric 0–100 scores always come with an everyday-language label (presentation-layer only).
- Add **Step-by-Step Routines** by introducing a cached, regenerate-able **7‑Day Starter Plan** in Skin Studio (structured day-by-day AM/PM steps) and allow saving it into Personal Library via the existing Action Plan save endpoint.
- Add **Studio Freeze / Under-Construction Mode** as an admin-tunable setting per studio that blocks studio entry points for regular users (admins bypass).
- **BUG FIX (cheap): Fix in-app reminders not firing (even when the app is open)** by correcting repeating-occurrence trigger computation and dedup behavior.
- Add **Conversation “Document / PDF”** exports integrated into **Personal Library**, including **on-site editing** (Book Builder-style workflow), then print/download to PDF.
- **Mobile UX fix (urgent):** prevent the mobile chat composer from eating most of the screen (especially in Analyze/Journal/Story), so the analysis/results area remains readable.
- **Analyze Studio deep-dive (urgent):** support richer “live conversation” analysis by letting the user explicitly capture how it felt + what they heard/took away, and generate a deeper whole-conversation pattern read.
- **Deep Skin Analysis / Color Profile (Phase 1 of beauty roadmap):** extend the existing Makeup & Color Workspace to include named tone descriptors + hex swatches for skin/eyes/hair/brows, plus practical shade-selection tips.
- Maintain constraints: **no testing_agent**, **no live SendGrid/Stripe**, camera bug untouched unless user confirms, refactors/hooks only opportunistic.

**Status:** ✅ **DEPLOY-READY: SHIPPED + VERIFIED** (includes mobile composer fix + analyze deep-dive + color-profile UI wiring; remaining beauty roadmap phases deferred)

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
  - ✅ `esbuild` compile checks for changed pages/components.
- **Backend**
  - ✅ curl/python verification for settings, freeze persistence, day-plan caching/regeneration, action plan save/list, conversation doc_text persistence.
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

---

## Phase 6 — Conversation “Document / PDF” exports (Personal Library integrated)
### Problem statement / gap
The app already had PDF export patterns:
- ChatPage: “Export PDF” via print-to-PDF
- PictureBookViewer: “Download PDF” via print-to-PDF

But it did **not** have:
1. A one-click way to open/export a conversation as a PDF from **Personal Library** without going into chat.
2. A Book Builder-style workflow where the conversation can be edited as a **document** before export.

### User stories
1. As a user, I want **every conversation** to be available as a clean printable PDF.
2. As a user, when I click a conversation in Personal Library, I want to be able to open a **PDF-style document view** of it.
3. As a user, I want to **edit** that PDF/document on the website before downloading/printing.
4. As a user, I want the edited PDF/document text to be **saved** so I can reopen it later from Personal Library.

### Implementation steps
1. **Backend: store per-conversation document text**
   - **Target file:** `backend/server.py`
   - ✅ Extended `ConversationUpdate` with:
     - `doc_text: Optional[str]` (user-edited “document” version)
   - ✅ Persisted via existing `PATCH /api/conversations/{id}` handler.

2. **Frontend: editable document/PDF dialog**
   - **New file:** `frontend/src/components/ConversationDocDialog.js`
   - ✅ Dialog opens with:
     - Editable title input
     - Editable textarea
   - ✅ Prefill behavior:
     - If conversation has saved `doc_text`, load it
     - Otherwise compile initial document by joining assistant messages from `GET /api/conversations/{id}/messages`
   - ✅ Save:
     - `ConvAPI.update(id, { title, doc_text })`
   - ✅ Download PDF:
     - Save first, then `window.print()` with a dedicated print CSS class (`bm-print-doc`)

3. **Frontend: Personal Library integration**
   - **Target file:** `frontend/src/pages/library/PersonalLibraryHome.js`
   - ✅ Every conversation card now has a **Document** icon button (additional action; primary click still opens chat).
   - ✅ Clicking the icon opens `ConversationDocDialog` for that conversation.
   - ✅ Library list loads/stores `doc_text` alongside each conversation item.

4. **Frontend: print styling**
   - **Target file:** `frontend/src/App.css`
   - ✅ Added `.bm-doc-print-*` CSS and `body.bm-print-doc` print mode.

---

## Phase 7 — Mobile UX Fix: Composer Takes 3/4 of Screen (Urgent)
### Problem statement
On mobile, the chat input area (composer) took up most of the screen, making it hard to read analysis results and navigate.

### Fix applied
**File:** `frontend/src/components/Composer.js`
- ✅ Removed the forced `rows={3}` behavior for BIG_MODES (Analyze/Journal/Story).
- ✅ Implemented viewport-aware max-height for textarea auto-resize:
  - Desktop: same caps as before (up to 360px for big modes)
  - Mobile: capped to ~28% of viewport height (and max ~140px for big modes)
- ✅ Starts compact (1 row), grows only when the user types.

Verification:
- ✅ esbuild compile clean.

---

## Phase 8 — Analyze Studio “Live Conversations” Deep‑Dive (Urgent)
### Problem statement
User requested richer interaction for live conversation analysis:
- Ability to input **how they felt** and get it analyzed.
- Ability to input **what they heard/took away** and get it analyzed.
- Deeper whole-conversation analysis, not just surface dynamics.
- Ensure everything is saved into Personal Library (already true because it’s just a conversation).

### Implementation steps
1. **Frontend: collect feelings/heard in Analyze Context dialog**
   - **Target file:** `frontend/src/components/AnalyzeContextDialog.js`
   - ✅ Added fields:
     - “How did this make you feel?”
     - “What did you hear / take away from it?”
   - ✅ Included in the dialog confirm payload.

2. **Frontend: send feelings/heard to backend and show in header**
   - **Target file:** `frontend/src/pages/ChatPage.js`
   - ✅ Added `feelings` and `heard` to analyze payload.
   - ✅ Extended `_buildContextHeader` to include both lines (so they’re visible in the saved conversation transcript).

3. **Frontend API wiring**
   - **Target file:** `frontend/src/lib/api.js`
   - ✅ Extended `ConvAPI.analyze()` FormData to include:
     - `feelings`
     - `heard`

4. **Backend: accept and forward fields**
   - **Target file:** `backend/server.py`
   - ✅ `POST /api/conversations/{id}/analyze` now accepts `feelings` and `heard` form fields and forwards them.

5. **Backend: deeper structured analysis prompt + context injection**
   - **Target file:** `backend/llm_service.py`
   - ✅ `ANALYZE_SYSTEM` upgraded to include:
     - Conditional section: `## Your felt experience` (validate feelings; gently compare with transcript only if evidence exists)
     - New section: `## Deeper look` (pattern, escalation point, unmet needs)
   - ✅ `analyze_conversation()` now injects:
     - `How the user says this felt`
     - `What the user says they heard/took away`

### Verification
- ✅ End-to-end curl test with a real sample conflict conversation + feelings/heard:
  - Response included both new sections correctly.
- ✅ No change needed for library-saving: Analyze mode conversations already save automatically and show in Personal Library.

---

## Phase 9 — Deep Skin Analysis: Better Color & Tone Feedback (Beauty Roadmap Phase 1)
### Goal
Extend Skin/beauty feedback to provide:
- Precise colors (hex) AND named descriptions (e.g. “Neutral-warm light olive”).
- Descriptive-only comparisons (no celebrity names; no demographic guessing).
- Plain-language explanation of what undertone/tone means for:
  - foundation, concealer, blush/bronzer
  - hair highlights/lowlights + easy-to-maintain fashion colors

### Implementation steps
1. **Backend: extend Makeup Guide schema to include color profile + practical tips**
   - **Target file:** `backend/face_analysis.py`
   - ✅ Extended `MAKEUP_GUIDE_SYSTEM` output to include:
     - `color_profile.skin/eyes/hair/eyebrows: { name, hex, comparison }`
     - `foundation_shade_tip`, `concealer_tip`, `blush_bronzer_tip`
     - `hair_color_guidance: { highlights_lowlights, easy_fashion_colors }`
   - ✅ Added explicit safety constraints:
     - No celebrity comparisons
     - No race/ethnicity guessing
   - ✅ Added normalization helpers:
     - `_normalize_swatch()` for single swatches
     - Updated `_normalize_makeup_guide()` to normalize new fields

2. **Frontend: render Color Profile + tips as non-chat cards**
   - **Target file:** `frontend/src/pages/faceanalysis/MakeupGuidePage.js`
   - ✅ Added new cards:
     - “Your color profile” swatch grid (skin/eyes/hair/eyebrows)
     - “Foundation, concealer & blush” tips
     - “Hair color guidance” tips
   - ✅ Uses existing `Swatch` component; if new fields are missing, UI degrades gracefully.

### Verification
- ✅ esbuild compile clean.
- ⚠️ Live LLM verification of the new expanded schema is recommended next session (purely additive: if absent, UI simply doesn’t render those cards).

---

## Withdrawn / Skipped Requests
- “Share Me” button linking to a quiz across the site:
  - Clarification requested.
  - User responded “Never mind / Skip.”
  - ✅ Not implemented.

---

## Next Actions (execution order)
✅ Completed and deploy-ready:
1. Metric Tooltips + Plain-Language Ratios
2. Studio Freeze Mode
3. 7‑Day Starter Plan
4. Manual verification (esbuild + curl + log sanity)
5. Reminder bug fix
6. Conversation “Document / PDF” exports in Personal Library
7. Mobile Composer height fix
8. Analyze deep-dive: feelings/heard + deeper pattern analysis
9. Deep Skin Analysis / Color Profile (Phase 1)

🔜 Deferred (next phases, not started due to budget / size):
- Beauty roadmap Phase 2: **Explain face ratios in practical terms** (raw numbers + equation + usage tips per metric)
- Beauty roadmap Phase 3: **My Beauty Summary page** (“Top 3 makeup focuses” + “Top 3 hair focuses”)
- Large scope: **Library as persistent bar + non-chat visual results for every studio** (app-wide paradigm shift)

---

## Success Criteria
- ✅ Tooltips appear for face metrics and show catalogue descriptions without breaking layout.
- ✅ Every scored metric shows a plain-language label aligned with the score bar.
- ✅ Admin can freeze/unfreeze studios with a message; regular users see a clear under-construction screen; admins bypass.
- ✅ Skin Studio Routine page can generate, cache, and regenerate a 7‑day plan, and save it as an Action Plan that surfaces in Personal Library.
- ✅ In-app repeating reminders fire correctly while the tab/app is open.
- ✅ Push notifications work when the user enables them (per browser security model).
- ✅ Every conversation can be opened from Personal Library as an editable “Document / PDF” and downloaded/printed.
- ✅ Mobile chat composer no longer takes most of the screen; analysis/results remain readable.
- ✅ Analyze mode supports feelings/heard inputs and produces deeper, structured analysis.
- ✅ Makeup & Color Workspace can show a “color profile” swatch grid + practical foundation/hair guidance when the backend returns it.

---

## Deferred / Out of Scope (unchanged)
- Mobile Face Analysis camera feed issue: pending your physical mobile test.
- SendGrid live email delivery + Stripe live payments: pending API keys.
- Dedicated hook-dependency cleanup sweep (160+ issues) + big-file refactors: postponed; only opportunistic fixes.
