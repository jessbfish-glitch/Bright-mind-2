# BrightMind — Current Phase Plan (Tooltips + Plain-Language Ratios + 7‑Day Routines + Studio Freeze + Reminder Fix + Conversation PDF Documents + Mobile Composer Fix + Analyze Deep‑Dive + Beauty Summary + Shopping Local Personalization + Share App + Personal Library: Explorer View + Deep Face Report Visual/Action Layer + **Analyze↔GTKY People Relationship Insights** + **Self Improvement Theme Polish (Readability + Teal Pop Accent)** + **CROSS‑APP MEMORY (EXTREMELY PERSONAL)** + Face Photo Makeup Placement + **Memory Specifics + Check-ins + People-Mention Auto‑Suggest**)

## Objectives
- Add **Metric Tooltips** in Face Analysis so every test has a quick “what does this mean?” explanation (sourced from catalogue meta).
- Add **Plain-Language Ratios** so numeric 0–100 scores always come with an everyday-language label.
- Add **Step-by-Step Routines** by introducing a cached, regenerate-able **7‑Day Starter Plan** in Skin Studio and allow saving it into Personal Library.
- Add **Studio Freeze / Under-Construction Mode** as an admin-tunable setting.
- **BUG FIX:** fix reminders not firing.
- Add **Conversation “Document / PDF”** exports integrated into **Personal Library**.
- **Mobile UX fix:** prevent mobile chat composer taking most of the screen.
- **Analyze Studio deep-dive:** support richer “live conversation” analysis.
- **Beauty roadmap Phase 1–3:** Color profile swatches + practical ratios + actionable diagram + visual/action layer.
- **Share BrightMind** (invite link button).
- **Shopping personalization:** account-wide location.
- **Personal Library redesign:** Explorer-only deep teal monochrome.
- **Analyze↔GTKY People Relationship Insights**.
- **Self Improvement theme polish:** readability + prettier accent.
- **NEW (P0, user-directed): CROSS‑APP MEMORY (EXTREMELY PERSONAL)**
  - The AI remembers the user across **every studio** and **every conversation**.
  - Memory updates **after every conversation automatically**.
  - Visible **Memory page in Settings** to view/edit/delete/clear.
  - Goal: extremely intimate and personal.
- **NEW (P0, user-directed): MEMORY MUST PRESERVE EXACT SPECIFICS + PROACTIVE FOLLOW‑UPS**
  - Memory must keep **exact** schedules/dates/amounts (no vague summaries).
  - Add proactive “follow-ups” surfaced via a **Check-ins** hub and contextually in conversation.
  - Follow-ups appear:
    1) **Dedicated Check-ins page/notification area**
    2) **Only when relevant** during conversation
    3) **Proactively** on new-chat screen across studios
- **IN FLIGHT:** Face Analysis “Where to apply” **on the user’s actual photo**, plus clearer proportion meaning.
- **NEW: People-linking UX across studios**
  - Mentions of the same person anywhere should **suggest** linking to that person.
  - “People” lives inside a consolidated “Self‑Improvement & Relationships” studio.
- **PAUSED (per user):** Animated/video makeup application tips in Face Analysis.

Maintain constraints:
- **no testing_agent** (credit conservation)
- screenshot_tool auth unreliability treated as tooling limitation
- refactors/hooks only opportunistic

**Status:** ✅ **DEPLOY-READY: SHIPPED + VERIFIED (manual)** (Memory + Check-ins + People-mention suggestions now included)

Verification notes: manual verification via `curl/python/esbuild` + service logs + targeted Node sanity checks; screenshot_tool login remains flaky in this environment.

---

## Phase 0 — Baseline (Completed Previous Phase)
✅ Delivered:
- Writing genre persistence
- Writing “Continue Writing” hybrid list
- Face Analysis results redesigned into Tabs
- Makeup & Color Workspace page + route
- Makeup-guide backend schema swatches

---

## Phase 1 — Face Analysis UX Upgrades (Metric Tooltips + Plain-Language Ratios)
✅ Completed (no changes).

---

## Phase 2 — Studio Freeze / Under Construction Mode (Admin‑controlled)
✅ Completed (no changes).

---

## Phase 3 — Step‑by‑Step Routines (Skin Studio “7‑Day Starter Plan”)
✅ Completed (no changes).

---

## Phase 4 — Manual Testing + Hardening (no testing_agent)
✅ Completed (no changes).

---

## Phase 5 — BUG FIX: Reminders Not Firing
✅ Completed (no changes).

---

## Phase 6 — Conversation “Document / PDF” exports
✅ Completed (no changes).

---

## Phase 7 — Mobile UX Fix: Composer Height
✅ Completed (no changes).

---

## Phase 8 — Analyze Studio “Live Conversations” Deep‑Dive
✅ Completed (no changes).

---

## Phase 9 — Beauty Roadmap Phase 1–3 (Visual/Action Layer)
✅ Completed prior items:
- Generic reference photos + bucketing
- ToneReferenceChip
- Hair texture previews
- FaceDiagram surfaced on Deep Report
- Zone-level “In practice” callouts

---

## Phase 10 — Share BrightMind
✅ Completed.

---

## Phase 11 — Shopping Local Personalization
✅ Completed.

---

## Phase 12 — Personal Library Explorer Redesign
✅ Completed.

---

## Phase 13 — Analyze ↔ GTKY People Relationship Insights
✅ Completed.

---

## Phase 14 — Self Improvement Theme Polish (Readability + Teal Pop)
✅ Completed.

---

## Phase 15 — **CROSS‑APP MEMORY (P0) — EXTREMELY PERSONAL, ALL STUDIOS**
### User requirements (confirmed)
- ✅ Visible Memory page in Settings
- ✅ Update after every conversation automatically
- ✅ Covers **every studio** (Chat, Analyze, Self Improvement, Tarot, Songwriting, Journal, Story, etc.)
- ✅ No exclusions (intimate and personal)

### Implementation steps
#### Backend (COMPLETED)
**File:** `backend/memory_service.py`
- ✅ Data model: `memory_facts` collection with `{id, user_id, category, content, source_mode, created_at, updated_at}`
- ✅ Memory digest: `get_memory_digest(db, user_id)`
  - Categorized output designed for direct system-prompt injection.
- ✅ Automatic extraction/merge: `update_memory_from_exchange(db, user_id, user_text, assistant_text, mode)`
  - Background LLM call per assistant reply
  - Produces add/update/remove ops; merges into `memory_facts`
- ✅ CRUD API:
  - `GET /api/memory`
  - `POST /api/memory`
  - `PATCH /api/memory/{id}`
  - `DELETE /api/memory/{id}`
  - `DELETE /api/memory` (clear all)

**File:** `backend/server.py`
- ✅ Mounted memory router
- ✅ Centralized update hook: `_save_message()` triggers background memory update on every assistant message.
  - Guarantees **every studio** participates without per-studio wiring.
- ✅ `_load_user_profile()` includes `memory_digest`.

**Files:** `backend/llm_common.py`, `backend/llm_service.py`
- ✅ `format_personal_context()` includes memory digest.
- ✅ Memory injected into all studios already using `user_profile`.

#### Frontend (COMPLETED)
**New page:** `frontend/src/pages/MemoryPage.js`
- ✅ Route `/memory`
- ✅ Grouped categories with add/edit/delete
- ✅ “Forget everything” confirmation

**Files:**
- ✅ `frontend/src/lib/api.js`: added `MemoryAPI`
- ✅ `frontend/src/App.js`: added route
- ✅ `frontend/src/components/SettingsDrawer.js`: added “Your Memory” link

### Verification (COMPLETED)
- ✅ End-to-end verified via `curl` and logs.
- ✅ `esbuild` compiles clean for touched files.

### Follow-ups (Optional hardening)
- 🔜 Add server-side throttling/backoff if a user sends very rapid messages (prevent memory update pile-up).
- 🔜 Add “pause memory” toggle (if desired later; NOT requested).

---

## Phase 16 — Face Analysis: “Where to Apply” on the User’s Actual Photo (IN FLIGHT)
### Goal
- Replace generic-only diagram with a **photo-anchored** placement overlay (pins on the user’s own uploaded front photo).
- Add more understandable explanations of what ratios mean for the person.

### Implementation steps
#### Backend (COMPLETED)
**File:** `backend/face_analysis.py`
- ✅ Stores `front_photo` (data URI; size-capped) on Deep Report save.
- ✅ `run_makeup_guide()` optionally attaches the real photo to the LLM call.
- ✅ Makeup guide schema extended:
  - `photo_markers[]`: pins with `{label, x, y, tip}` where x/y are percentages in the real photo.
  - `practical_ratios[].meaning`: 1 short sentence explaining what that measurement means.
- ✅ Added `DELETE /api/face-analysis/photo` to remove stored photo without deleting the report.

#### Frontend (PARTIAL)
- ✅ New component: `frontend/src/components/PhotoMakeupDiagram.js` (pins on real photo)
- ✅ `FaceAnalysisHome.js` prefers photo diagram when `front_photo` + `photo_markers` exist; otherwise falls back to generic FaceDiagram.
- ✅ Added `FaceAnalysisAPI.removePhoto()` in `frontend/src/lib/api.js`
- ✅ Wired missing `removeStoredPhoto()` handler in `FaceAnalysisHome.js`

#### Remaining (NOT DONE)
- 🔜 Update **BeautySummaryPage.js** to:
  - Prefer the photo diagram when available
  - Show the new `meaning` field for practical ratios (in addition to tips)
- 🔜 Re-run esbuild compile checks for BeautySummaryPage after edits.

Verification status:
- ✅ Backend syntax + reload verified
- ✅ Frontend compile verified for FaceAnalysisHome changes
- ⚠️ UI confirmation pending user real-browser test (screenshot_tool limitation)

---

## Phase 17 — People Linking UX Across Studios (COMPLETED)
### User requirements
- ✅ “Mentions of the same people anywhere should suggest a link back to that person.”
- ✅ People lives inside Self‑Improvement (already migrated in prior session).
- ✅ Must be “suggest, don’t auto-link.”

### Implementation
#### Backend (COMPLETED)
**File:** `backend/server.py`
- ✅ Added `_detect_people_mentions()` (regex-based; zero-LLM cost) to detect mentions of existing Contacts.
- ✅ Wired mention detection into `_save_message()` so **every studio** can emit suggestions automatically.
- ✅ Adds `people_mentions` onto assistant message payload.
- ✅ `_serialize_msg` passes `people_mentions` through to frontend.

#### Frontend (COMPLETED)
**File:** `frontend/src/components/MessageBubble.js`
- ✅ Renders “Mentioned: {Name}” chip row when `msg.people_mentions` exists.
- ✅ Provides actions:
  - **View profile**: deep-link to Self-Improvement People page (`/studio/selfimprovement/people?contact=...`)
  - **Link chat**: PATCH conversation to set `contact_id` (user-confirmed action)

**File:** `frontend/src/components/ContactsPanel.js`
- ✅ Supports `?contact=<id>` deep link to auto-open that person’s detail dialog.

### Verification (COMPLETED)
- ✅ Created contact “Sarah”; sent a message mentioning “Sarah”; confirmed API response contained `people_mentions`.
- ✅ Verified link-chat flow via `PATCH /api/conversations/{id}`.

---

## Phase 18 — Memory Specifics + Check-ins (Follow-ups) (COMPLETED)
### Why this phase exists
User reported a concrete failure mode: when discussing child-support paperwork and repeating specifics (schedule + amount), the app forgot the details later when asked “how do they add up?”. This phase upgrades memory to preserve exact specificity and adds a first-class follow-up system.

### Goals
- ✅ Memory stores **exact** specifics (numbers, dates, schedules), not vague summaries.
- ✅ Follow-ups/check-ins exist as a unified system:
  1) Dedicated **Check-ins** hub
  2) Brought up in-chat **only when relevant** (via system prompt injection)
  3) Proactive surfacing on new-chat screen
- ✅ Keep cost low: **one** extraction call per assistant reply.

### Implementation
#### Backend (COMPLETED)
**File:** `backend/memory_service.py`
- ✅ Rewrote extraction prompt to explicitly preserve exact numbers/dates/schedules (“never generalize”).
- ✅ Added new Memory category: `commitments` for schedules/amounts/deadlines/legal/financial specifics.
- ✅ Combined memory + check-in extraction into a **single** LLM call per exchange (cost-conscious).
- ✅ Added `checkins` collection + CRUD endpoints:
  - `GET /api/checkins`
  - `POST /api/checkins`
  - `PATCH /api/checkins/{id}` (status open/done/dismissed)
  - `DELETE /api/checkins/{id}`
- ✅ `get_memory_digest()` now injects open check-ins into every studio’s system prompt.

**File:** `backend/server.py`
- ✅ `_update_memory_from_conv` now includes a small **recent transcript** (last ~6 prior turns) to capture multi-turn specifics.

#### Frontend (COMPLETED)
**File:** `frontend/src/lib/api.js`
- ✅ Added `CheckinsAPI`.

**New page:** `frontend/src/pages/CheckInsPage.js`
- ✅ Route `/checkins`
- ✅ Mark done / dismiss / reopen.

**File:** `frontend/src/components/SettingsDrawer.js`
- ✅ Added Settings link: “Check-ins”.

**File:** `frontend/src/components/EmptyState.js`
- ✅ Shows a dismissible “Pick up where you left off” banner using open check-ins.

**File:** `frontend/src/pages/MemoryPage.js`
- ✅ Added `commitments` category UI.

### Verification (COMPLETED; manual, credit-conserving)
- ✅ Sent exact custody schedule + exact dollar amount + exact hearing date.
- ✅ Confirmed `memory_facts` stored all with full precision under `commitments`.
- ✅ Confirmed check-in auto-created.
- ✅ Confirmed brand-new conversation recalled exact schedule + amount without any prior thread context.
- ✅ Verified check-in status transitions.
- ✅ Frontend esbuild compile passes.

---

## Withdrawn / Skipped Requests (updated)
- Hook-dependency cleanup sweep + big-file refactors: deferred.
- SendGrid live email delivery: deferred (key needed) — user said “skip for now.”
- Face Analysis mobile camera feed issue: pending user physical device confirmation.

---

## Next Actions (execution order)
✅ Completed and deploy-ready:
1. Metric Tooltips + Plain-Language Ratios
2. Studio Freeze
3. 7‑Day Starter Plan
4. Reminder fix
5. Conversation Doc/PDF
6. Mobile Composer fix
7. Analyze deep-dive
8. Beauty roadmap phase 1–3
9. Share button
10. Shopping location
11. Personal Library explorer
12. Analyze↔GTKY relationship insights
13. Self Improvement theme polish
14. Cross‑app Memory
15. People hub unified into Self‑Improvement (prior session)
16. **People mention auto-suggest + link-to-profile chips**
17. **Memory specifics + Check-ins**

🔜 Next to implement:
18. Finish Face Analysis photo-anchored diagram in Beauty Summary + ratio `meaning` display.

⏸️ Paused (per user):
- Animated/video makeup application tips.

---

## Success Criteria (updated)
- ✅ Memory exists across every studio: starting a fresh chat references durable facts from prior conversations.
- ✅ Memory preserves exact specifics (numbers/dates/schedules) and does not generalize them away.
- ✅ Memory updates after every assistant reply (background task), and never blocks chat.
- ✅ User can view/edit/delete/clear memory from Settings → Memory.
- ✅ Check-ins exist as a first-class system:
  - Dedicated Check-ins page
  - Proactive prompt on new-chat screen
  - Injected into prompts so AI can follow up naturally when relevant
- ✅ Person mentions anywhere can be suggested/linked to existing People/Contacts, with one tap.
- 🔜 Face Analysis can show “where to apply” pins on the user’s actual photo (not only generic diagram).
- 🔜 Beauty Summary shows ratio `meaning` text.

---

## Deferred / Out of Scope
- Mobile camera feed issue: pending user physical verification.
- Large hook-dependency cleanup + big-file refactors: postponed.
- SendGrid live email: deferred.
- Google sign-in + Razorpay: future.
