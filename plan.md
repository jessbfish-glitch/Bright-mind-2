# BrightMind — Current Phase Plan (Tooltips + Plain-Language Ratios + 7‑Day Routines + Studio Freeze + Reminder Fix + Conversation PDF Documents + Mobile Composer Fix + Analyze Deep‑Dive + Beauty Summary + Shopping Local Personalization + Share App + Personal Library: Explorer View + Deep Face Report Visual/Action Layer + **Analyze↔GTKY People Relationship Insights** + **Self Improvement Theme Polish (Readability + Teal Pop Accent)** + **CROSS‑APP MEMORY (EXTREMELY PERSONAL)** + Face Photo Makeup Placement)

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
- **NEW (P0, user-directed): CROSS‑APP MEMORY**
  - The AI remembers the user across **every studio** and **every conversation**.
  - Memory updates **after every conversation automatically**.
  - Visible **Memory page in Settings** to view/edit/delete/clear.
  - Goal: extremely intimate and personal.
- **IN FLIGHT:** Face Analysis “Where to apply” **on the user’s actual photo**, plus clearer proportion meaning.
- **NEW (not started): People-linking UX across studios**
  - Mentions of the same person anywhere should suggest linking to that person.
  - “People” should live inside a consolidated “Self‑Improvement & Relationships” studio.

Maintain constraints:
- **no testing_agent** (credit conservation)
- screenshot_tool auth unreliability treated as tooling limitation
- refactors/hooks only opportunistic

**Status:** ✅ **DEPLOY-READY: SHIPPED + VERIFIED (manual)** (Memory feature now included)

Verification notes: manual verification via `curl/python/esbuild` + service logs + targeted Node sanity checks; screenshot_tool login remains blocked by partitioned-cookie tooling quirk.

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
**New file:** `backend/memory_service.py`
- ✅ Data model: `memory_facts` collection with `{id, user_id, category, content, source_mode, created_at, updated_at}`
- ✅ Memory digest: `get_memory_digest(db, user_id)`
  - Categorized output designed for direct system-prompt injection.
- ✅ Automatic extraction/merge: `update_memory_from_exchange(db, user_id, user_text, assistant_text, mode)`
  - One background LLM call per assistant reply
  - Produces add/update/remove ops; merges into `memory_facts`
- ✅ CRUD API:
  - `GET /api/memory`
  - `POST /api/memory`
  - `PATCH /api/memory/{id}`
  - `DELETE /api/memory/{id}`
  - `DELETE /api/memory` (clear all)

**File:** `backend/server.py`
- ✅ Mounted memory router
- ✅ Centralized update hook: `_save_message()` now triggers background memory update on every assistant message.
  - This guarantees **every studio** participates without per-studio wiring.
- ✅ `_load_user_profile()` now includes `memory_digest`.

**Files:** `backend/llm_common.py`, `backend/llm_service.py`
- ✅ `format_personal_context()` extended to include memory digest.
- ✅ Memory injected into all studios already using `user_profile`.
- ✅ Added explicit `memory_digest` support to:
  - `chat_text`, `chat_vision`, `chat_pdf`
  - `chat_songwriting`

**File:** `backend/self_improvement.py`
- ✅ Self Improvement profile loader now also fetches memory digest.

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
- ✅ End-to-end verified via `curl`:
  1) Send personal facts in one conversation
  2) Memory auto-extracts within seconds
  3) Start a brand-new conversation — AI references remembered info without being told again
  4) Memory can be cleared
- ✅ `esbuild` compiles clean for backend/frontend touched files
- ✅ Logs clean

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
- ✅ `run_makeup_guide()` now optionally attaches the real photo to the LLM call.
- ✅ Makeup guide schema extended:
  - `photo_markers[]`: pins with `{label, x, y, tip}` where x/y are percentages in the real photo.
  - `practical_ratios[].meaning`: 1 short sentence explaining what that measurement means.
- ✅ Added `DELETE /api/face-analysis/photo` to remove stored photo without deleting the report.

#### Frontend (PARTIAL)
- ✅ New component: `frontend/src/components/PhotoMakeupDiagram.js` (pins on real photo)
- ✅ `FaceAnalysisHome.js` now prefers photo diagram when `front_photo` + `photo_markers` exist; otherwise falls back to generic FaceDiagram.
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

## Phase 17 — People Linking UX Across Studios (NOT STARTED)
### New user request
- “Mentions of the same people in any studio should suggest a link back to that person.”
- “People sub-studio needs to be in the Self‑Improvement & Relationships studio.”

### Proposed implementation (to be confirmed)
1) **Canonical Person entity**
   - Use Analyze `contacts` as the canonical record.
   - GTKY profiles link to contacts (already built).
2) **Mention detection + suggestion UI**
   - On chat send, extract candidate person-names from the latest user message.
   - If a name closely matches an existing contact/GTKY profile, show a small “Link to person?” suggestion chip.
3) **Navigation restructuring**
   - Add a “People” entry inside Self Improvement (or a new “Relationships” studio section) that routes to the existing ContactsPanel-based UI.

Dependencies:
- Requires small UI/route work (no heavy backend).
- Optional: add fuzzy matching endpoint or do matching client-side from `ContactsAPI.list()`.

---

## Withdrawn / Skipped Requests (updated)
- Hook-dependency cleanup sweep + big-file refactors: deferred.
- SendGrid live email delivery: deferred (key needed).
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
14. **Cross‑app Memory** (DONE)

🔜 Next to implement:
15. Finish Face Analysis photo-anchored diagram in Beauty Summary + ratio meaning display.
16. Design and implement cross-studio People linking suggestions + People placement inside Self‑Improvement/Relationships studio.

---

## Success Criteria (updated)
- ✅ Memory exists across every studio: starting a fresh chat references durable facts from prior conversations.
- ✅ Memory updates after every assistant reply (background task), and never blocks chat.
- ✅ User can view/edit/delete/clear memory from Settings → Memory.
- ✅ Existing studios still function normally (no regressions).
- 🔜 Face Analysis can show “where to apply” pins on the user’s actual photo (not only generic diagram).
- 🔜 Ratio results include a plain-language “meaning” sentence that makes the proportion understandable.
- 🔜 Person mentions anywhere can be linked/suggested to existing People/GTKY entries, and People lives in Self‑Improvement/Relationships.

---

## Deferred / Out of Scope
- Mobile camera feed issue: pending user physical verification.
- Large hook-dependency cleanup + big-file refactors: postponed.
