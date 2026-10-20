# BrightMind — Current Phase Plan (Tooltips + Plain-Language Ratios + 7‑Day Routines + Studio Freeze + Reminder Fix + Conversation PDF Documents + Mobile Composer Fix + Analyze Deep‑Dive + Beauty Summary + Shopping Local Personalization + Share App + Personal Library: Explorer View + Deep Face Report Visual/Action Layer + **Analyze↔GTKY People Relationship Insights** + **Self Improvement Theme Polish (Readability + Teal Pop Accent)** + **CROSS‑APP MEMORY (EXTREMELY PERSONAL)** + Face Photo Makeup Placement + **Memory Specifics + Check-ins + People-Mention Auto‑Suggest** + **Growth-Oriented Persona + Connected Memory + Patterns** + **Alive UI Thinking State** + **Targeted Code-Quality Fixes** + **Phase 20: Persona/Memory Coverage Closure (All Surfaces)**)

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

- **NEW (P0, user-directed): Growth-Oriented Persona + Connected Memory + Pattern Tracking (Take it further)**
  - Persona must **never** be sycophantic or “merely supportive.”
  - Must directly name flaws/patterns to improve human behavior and self-awareness.
  - May adapt **delivery** to user preferences, never soften **the message**.
  - Must push toward **kinder, better treatment of others**.
  - Must **protect the vulnerable** (children, elderly, anyone with less power / at risk) and never enable harm.
  - Add **connected memory**: tie facts/patterns to real People/Contacts when applicable.
  - Add **pattern tracking**: recurring thought/emotional/decision/relational patterns + evidence count + “improving” state.

- **NEW:** “Alive” interaction polish
  - Waiting/thinking state should feel visibly alive/active.
  - Add subtle shimmer/sparkle and breathing glows (GPU-friendly, respects reduced motion).

- **NEW:** Targeted code-quality fixes (risk-aware)
  - Fix only confirmed runtime/security issues.
  - Fix only true hook-dependency problems (verified by real ESLint rule).
  - Refactor only the worst backend complexity hotspot (book_builder.py).

Maintain constraints:
- **no testing_agent** (credit conservation)
- screenshot_tool auth unreliability treated as tooling limitation
- refactors/hooks only opportunistic unless explicitly approved

**Status:** ✅ **DEPLOY-READY: SHIPPED + VERIFIED (manual)** through Phase 20.

Verification notes: manual verification via `curl/python/esbuild` + service logs; screenshot_tool login remains flaky in this environment.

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
- ✅ Automatic extraction/merge: `update_memory_from_exchange(...)`
- ✅ CRUD API:
  - `GET /api/memory`
  - `POST /api/memory`
  - `PATCH /api/memory/{id}`
  - `DELETE /api/memory/{id}`
  - `DELETE /api/memory` (clear all)

**File:** `backend/server.py`
- ✅ Mounted memory router
- ✅ Centralized update hook: `_save_message()` triggers background memory update on every assistant message.
- ✅ `_load_user_profile()` includes `memory_digest`.

**Files:** `backend/llm_common.py`, `backend/llm_service.py`
- ✅ `format_personal_context()` includes memory digest.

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
- 🔜 Add server-side throttling/backoff if a user sends very rapid messages.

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
  - `photo_markers[]`
  - `practical_ratios[].meaning`

#### Frontend (PARTIAL)
- ✅ `PhotoMakeupDiagram.js` (pins on real photo)
- ✅ `FaceAnalysisHome.js` prefers photo diagram when possible

#### Remaining (NOT DONE)
- 🔜 Update **BeautySummaryPage.js** to:
  - Prefer the photo diagram when available
  - Show `meaning` for practical ratios

---

## Phase 17 — People Linking UX Across Studios (COMPLETED)
- ✅ People hub unified into Self‑Improvement.
- ✅ Mentions anywhere produce suggested links (no auto-link).

---

## Phase 18 — Memory Specifics + Check-ins (Follow-ups) (COMPLETED)
### Goals
- ✅ Preserve exact numbers/dates/schedules.
- ✅ Check-ins system exists and is visible/controllable.

### Implementation
- ✅ Backend: single-call extraction of memory + check-ins, commitments category, `/api/checkins` CRUD.
- ✅ Frontend: CheckInsPage + Settings link + proactive banner.

---

## Phase 19 — Growth-Oriented Persona + Connected Memory + Patterns + Alive UI + Targeted Code-Quality Fixes (COMPLETED)
### Delivered
- ✅ `GROWTH_PERSONA_DIRECTIVE` introduced (non-sycophantic; direct but kind).
- ✅ Connected memory via `related_person` against real Contacts.
- ✅ Patterns extraction/reinforcement + `/api/patterns` CRUD + PatternsPage.
- ✅ “Alive” ThinkingBubble + ambient hero breathing.
- ✅ Targeted code-quality fixes + refactor of `book_builder.py`.

---

## Phase 20 — **Coverage Closure: Ensure the Growth Persona + Memory/Patterns Digest Show Up Everywhere** (COMPLETED)
### Why this phase exists
User request: ensure the memory directive + pattern calling-out + drive for self-awareness, kinder behavior, and protection of the vulnerable shows up in **ALL** prompts/suggestions — like an assistant that is getting to know the user over time and kindly helping them change.

Investigation found real gaps where the shared persona/memory context was **not** reaching key surfaces.

### Gaps found (fixed)
1) **Self Improvement report generators** were missing personal context:
- `overview`, `redflags`, `better`, `career`, `no_sugarcoat` did not append `format_personal_context()` (only `daily` did).

2) **Studio refine** (cross-studio canvas refine chat) had an isolated system prompt:
- `llm_studio.py` did not accept any personal context.
- `/api/studio/refine` did not pass memory/persona/patterns.

### Fixes applied
#### Backend
**File:** `backend/llm_common.py`
- ✅ Expanded `GROWTH_PERSONA_DIRECTIVE` to explicitly include:
  - “getting to know you over time” framing
  - push toward treating others better
  - protect the vulnerable clause
  - keep the original non-negotiables (never sycophantic; delivery adapts but message does not; warm not harsh; acknowledge real progress)

**File:** `backend/self_improvement.py`
- ✅ Wired `_load_profile()` + `format_personal_context(...)` into:
  - `/overview`, `/redflags`, `/better`, `/career`, `/no-sugarcoat` (now ALL Self-Improvement generators carry the same persona + full Memory/Patterns/Check-ins digest)

**Files:** `backend/llm_studio.py`, `backend/server.py`
- ✅ `chat_studio_refine(...)` now accepts `personal_context` and appends it to the system prompt.
- ✅ `/api/studio/refine` now loads the user profile (`_load_user_profile`) and passes `format_personal_context(...)` through.

### Verification (manual, completed)
- ✅ `POST /api/studio/refine` returns 200.
- ✅ Self-improvement endpoints return 200 and name the specific observed pattern directly.
- ✅ Frontend esbuild still compiles clean (no FE changes in Phase 20).
- ✅ No backend errors in logs; all test data cleaned.

---

## Next Actions (execution order)
✅ Completed and deploy-ready through Phase 20.

🔜 Next to implement:
21. **Finish Face Analysis photo-anchored diagram in Beauty Summary + ratio `meaning` display.**
22. **localStorage encryption-in-place** for sensitive keys (auth + preferences) without changing mechanism.

⏸️ Paused (per user):
- Animated/video makeup application tips.

---

## Success Criteria (updated)
- ✅ Memory exists across every studio.
- ✅ Memory preserves exact specifics.
- ✅ Check-ins exist as a first-class system.
- ✅ Person mentions anywhere suggest linking.
- ✅ Patterns are extracted/reinforced and visible/controllable.
- ✅ Persona is enforced app-wide (non-sycophantic; names flaws/patterns; pushes for better treatment of others; protects the vulnerable).
- ✅ The growth persona + memory/pattern digest now reaches:
  - all chat endpoints
  - all self-improvement generators
  - studio refine (canvas refinement)
- ✅ UI feels alive while waiting for AI response.
- 🔜 Face Analysis Beauty Summary shows photo diagram + ratio meanings.
- 🔜 Sensitive localStorage is encrypted at rest.

---

## Deferred / Out of Scope
- Mobile camera feed issue: pending user physical verification.
- Large hook-dependency cleanup + big-file refactors: postponed.
- SendGrid live email: deferred.
- Google sign-in + Razorpay: future.
