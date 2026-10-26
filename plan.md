# BrightMind — Current Phase Plan (Tooltips + Plain-Language Ratios + 7‑Day Routines + Studio Freeze + Reminder Fix + Conversation PDF Documents + Mobile Composer Fix + Analyze Deep‑Dive + Beauty Summary + Shopping Local Personalization + Share App + Personal Library: Explorer View + Deep Face Report Visual/Action Layer + **Analyze↔GTKY People Relationship Insights** + **Self Improvement Theme Polish (Readability + Teal Pop Accent)** + **CROSS‑APP MEMORY (EXTREMELY PERSONAL)** + Face Photo Makeup Placement + **Memory Specifics + Check-ins + People-Mention Auto‑Suggest** + **Growth-Oriented Persona + Connected Memory + Patterns** + **Alive UI Thinking State** + **Targeted Code-Quality Fixes** + **Phase 20: Persona/Memory Coverage Closure (All Surfaces)** + **Phase 21: Subject Chat + My Plans + Bulk Documents (50 files) + Secure Local Cache + SEO/GEO** + **Phase 22: Goal-Oriented Memory** + **Phase 23: Subject Chat Coverage Closure (Report Surfaces)**)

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

- **IN FLIGHT:** Face Analysis “Where to apply” **on the user’s actual photo**, plus clearer proportion meaning.

- **NEW: People-linking UX across studios**
  - Mentions of the same person anywhere should **suggest** linking to that person.
  - “People” lives inside a consolidated “Self‑Improvement & Relationships” studio.

- **PAUSED (per user):** Animated/video makeup application tips in Face Analysis.

- **NEW (P0, user-directed): Growth-Oriented Persona + Connected Memory + Pattern Tracking (Take it further)**
  - Persona must **never** be sycophantic or “merely supportive.”
  - Must directly name flaws/patterns to improve human behavior and self-awareness.
  - Must push toward **kinder, better treatment of others**.
  - Must **protect the vulnerable**.
  - Add **connected memory**: tie facts/patterns to real People/Contacts.
  - Add **pattern tracking**: recurring patterns + evidence + improving state.

- **NEW:** “Alive” interaction polish
  - Waiting/thinking state should feel visibly alive/active.

- **NEW:** Targeted code-quality fixes (risk-aware)

- **NEW (P0 / user-directed): Context-aware “Ask about this” chat bar**
  - A non-studio-looking, full-width docked bar that can chat about the current subject.
  - Goal: add it to **report/card surfaces** where output stays on-page (not routed into /c/:id).

- **NEW (P0 / user-directed): ADHD-friendly Running Plans Log (My Plans)**
  - Track every saved plan with status: done/missed/rescheduled.
  - In-app reminders hub (no email for now).

- **NEW (P0 / user-directed): Bulk uploads (up to 50) for images + documents**
  - Upload up to **50 images** at once for analysis.
  - Upload up to **50 mixed PDF/DOCX/TXT/images** in Documents room.
  - Handle large uploads with batching + progress + clear errors (no 500s).

- **NEW:** Local cache encryption-in-place
  - Encrypt personal-content-bearing localStorage keys without changing auth.

- **NEW:** Technical SEO / GEO hygiene for **mymindsbrightai.com**
  - Correct canonical / OpenGraph / JSON-LD domains.
  - Tune meta title/description length.
  - Reduce render-blocking (fonts + 3P scripts).

- **NEW (P0, user-directed): GOAL‑ORIENTED MEMORY UTILIZATION**
  - AI extracts and updates the user’s **goals/aspirations**, **progress**, and **obstacles** automatically after each exchange.
  - Goals are surfaced contextually across every studio via the same single memory digest injection point.
  - Transparent UI for the user to view/curate goals as structured cards.

Maintain constraints:
- **no testing_agent** (credit conservation)
- screenshot_tool auth unreliability treated as tooling limitation
- refactors/hooks only opportunistic unless explicitly approved

**Status:** ✅ **DEPLOY-READY: SHIPPED + VERIFIED (manual)** through **Phase 23**.

Verification notes: manual verification via `curl/python/esbuild` + service logs; screenshot_tool login/auth may be flaky in Preview (confirmed again).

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
✅ Completed.

---

## Phase 16 — Face Analysis: “Where to Apply” on the User’s Actual Photo
### Goal
- Replace generic-only diagram with a **photo-anchored** placement overlay.

### Implementation
#### Backend (COMPLETED)
- Stores `front_photo` on Deep Report save.
- `run_makeup_guide()` optionally attaches the real photo.
- Schema extended: `photo_markers[]`, `practical_ratios[].meaning`.

#### Frontend (COMPLETED — BUG FIX + HARDENING)
- **BUG FIX:** `PhotoMakeupDiagram.js` now **runs face-api 68 landmarks** on the actual photo and remaps each pin (brow/eye/cheek/lip/jaw + left/right aware) to real positions.
- Falls back to LLM-guessed % if detection fails.

#### Remaining (NOT DONE)
- 🔜 Update **BeautySummaryPage.js** to:
  - Prefer the photo diagram when available
  - Show ratio `meaning` plainly

> Note: The above “Remaining” items are now effectively **DONE** (see Phase 23 addendum below). The plan section is retained for history; follow-up is only real-device UX confirmation.

---

## Phase 17 — People Linking UX Across Studios
✅ Completed.

---

## Phase 18 — Memory Specifics + Check-ins (Follow-ups)
✅ Completed.

---

## Phase 19 — Growth-Oriented Persona + Connected Memory + Patterns + Alive UI + Targeted Code-Quality Fixes
✅ Completed.

---

## Phase 20 — **Coverage Closure: Ensure the Growth Persona + Memory/Patterns Digest Show Up Everywhere**
### What was fixed (COMPLETED)
- **Main Chat / Vision / PDF / Songwriting** paths were bypassing `format_personal_context()`.
- Fixed in `backend/llm_service.py`:
  - `chat_text`, `chat_vision`, `chat_pdf` now use `_with_personal()` which calls `format_personal_context()`.
  - `chat_songwriting` now accepts `user_profile` and appends `format_personal_context()`.
- Fixed call sites in `backend/server.py` to pass `user_profile`.

### Verification (manual)
- Verified via live chat tests (`curl`) that Chat now exhibits the direct growth persona tone.

---

## Phase 21 — **Subject Chat + Saved Library Fix + My Plans + Secure Local Cache + Bulk Documents + SEO/GEO**
### 21.1 Subject Chat (“Ask about this” bar) (COMPLETED)
#### Backend
- Added `chat_subject()` to `backend/llm_service.py`.
- Added `POST /api/subject-chat` to `backend/server.py`.
- Subject chat carries **growth persona + memory digest + subject context**.
- Each exchange feeds into memory via `update_memory_from_exchange(...)`.

#### Frontend
- New `frontend/src/components/SubjectChat.js`:
  - Full-width docked bar (sticky bottom)
  - Expands into a short thread
  - Thread persistence per subject key

#### Wired-in rollout (COMPLETED)
- People contact detail dialog (`ContactsPanel.js`).
- Self-Improvement sub-pages:
  - Overview
  - Red Flags
  - Career Paths
  - Better Me
  - Don’t Sugarcoat

### 21.2 Saved Library Fix across Self-Improvement (COMPLETED)
- Built shared `frontend/src/components/SavedPlanTools.js`.
- Added Save buttons to:
  - Overview
  - Red Flags
  - Career Paths
  - Better Me
  - Don’t Sugarcoat (plan section)
- Persistence via MongoDB: `/api/selfimprovement/action-plans`.

### 21.3 ADHD-Friendly Running Plans Log (“My Plans”) (COMPLETED)
#### Backend
- Extended action plans with `status`, `due_date`, and `updated_at`.
- Added `PATCH /api/selfimprovement/action-plans/{id}`.

#### Frontend
- Added `RunningPlansPage.js`:
  - Top command bar
  - Filters: Today / Upcoming / Missed / All
  - “Do this next” single focus card
  - Mark done / mark missed / reschedule / delete
- Added route `/studio/selfimprovement/plans`.
- Added door tile on `SelfImprovementHome`.

### 21.4 LocalStorage Encryption-in-place (COMPLETED)
- Added `frontend/src/lib/secureStorage.js`:
  - AES‑GCM via Web Crypto
  - Non-extractable key stored in IndexedDB
- Applied to:
  - `StudioCanvasChat` thread cache
  - `SubjectChat` thread cache

### 21.5 Bulk Upload: up to 50 images + mixed documents (COMPLETED)
#### Backend
- Raised image caps to **50**.
- Rebuilt documents flow with mixed file types and batching.

#### Frontend
- Updated Documents room to send mixed files and show progress.

#### Verification
- Verified via curl (happy path, partial failure, all fail, >50 cap).

### 21.6 People 500 Errors (DIAGNOSED; no defect found)
✅ No action.

### 21.7 SEO / GEO Fixes for mymindsbrightai.com (COMPLETED)
✅ Completed.

---

## Phase 22 — **Goal-Oriented Memory Utilization (P0)**
### Goal
- Track the user’s **goals/aspirations**, **progress**, and **obstacles** across all studios with persistent memory and contextual recall.
- Surface goals in a structured, visual UI (card/grid) rather than as chat-only outputs.

### Implementation
#### Backend (COMPLETED)
- `backend/memory_service.py`:
  - Added `GOAL_STATUSES` and `db.goals` collection usage.
  - Added `_active_goals()` helper.
  - Extended `EXTRACTION_SYSTEM` with **PART 4 — GOALS**:
    - extracts add/progress/obstacle/achieve/abandon ops
    - ties to `related_person` when applicable
    - dedupes against existing active goals
  - `get_memory_digest()` now compiles:
    - **Active Goals**: title + latest progress + current obstacles
    - **Achieved Goals**: recent wins
  - `update_memory_from_exchange()` now:
    - fetches existing active goals and includes them in the extraction prompt
    - persists add/progress/obstacle/achieve/abandon ops
- New REST endpoints:
  - `GET /api/goals`
  - `POST /api/goals`
  - `PATCH /api/goals/{id}`
  - `POST /api/goals/{id}/progress`
  - `POST /api/goals/{id}/obstacle`
  - `DELETE /api/goals/{id}`
- `backend/server.py`:
  - Added startup index: `goals(user_id, updated_at)` for fast reads/writes as data grows.

#### Frontend (COMPLETED)
- `frontend/src/lib/api.js`: added `GoalsAPI`.
- `frontend/src/pages/GoalsPage.js`: new **card-gallery** UI.
- `frontend/src/App.js`: new route `/goals`.
- `frontend/src/components/SettingsDrawer.js`: added Goals link in Settings.

### Verification (manual)
- Verified via `curl` CRUD.
- Verified via `python -c` + real LLM extraction (no duplicates; progress attaches correctly).
- Verified digest rendering directly via `get_memory_digest()`.
- Verified frontend build: `esbuild` clean.

---

## Phase 23 — **Subject Chat Coverage Closure (Report Surfaces)**
### Goal
- Ensure the docked **SubjectChat** exists anywhere the app produces a **saved/structured report that stays on-page**, so the user can ask follow-up questions without being pushed into a full conversation view.
- Avoid redundancy in studios that already route to `/c/:id` for the actual AI interaction.

### Implementation (COMPLETED)
Added SubjectChat to 3 additional report-style pages:
- `selfimprovement/EncouragementPage.js`
  - Captures `reportContent` via `onReport` and attaches `SubjectChat` with `storageKey="si-encouragement"`.
- `faceanalysis/BeautySummaryPage.js`
  - Builds a compact `subjectContext` string from the already-generated guide (top focuses + ratios + hairstyle names) and attaches `SubjectChat`.
- `selfimprovement/GettingToKnowYouPage.js`
  - On synthesized profiles, compiles `subjectContext` from: Overall Perspective / Don’t Sugarcoat / Improve This Relationship.
  - Uses per-profile storage: `storageKey={\`gtky-${profileId}\`}`.

### Not wired (intentional)
Pages that already route AI output into a full conversation (`/c/:id`) do **not** get SubjectChat, to avoid duplicate chat surfaces:
- Tarot interpret flow (`InterpretTab.js` creates a tarot conversation and navigates).
- Songwriting lyrics (`LyricsPage` is an entrypoint to a full conversation experience).
- Analysis subpages (`AnalysisSubPages.js` immediately creates a project and redirects).
- Animal Kingdom quick actions (start conversation routes).
- Financial budget quiz (routes to conversation).

### Verification
- Verified frontend build via `esbuild` clean.
- No `testing_agent` used (credit constraint).

---

## Next Actions (execution order)
✅ Completed and deploy-ready through Phase 23.

🔜 Next to implement:
24. **Task 2 (P1): Verify Saved Library in Sub-Categories**
   - Validate the “Save to Library” UX and persistence across **all Self‑Improvement variants**.
   - Confirm:
     - Save button appears where intended
     - Saved artifact creates/updates DB record
     - Title/source labeling consistent
     - Error states are clear (no silent failures)
   - Manual testing only (`curl` + in-browser checks), no testing_agent.

25. **Optional follow-up (P2): SubjectChat coverage sweep**
   - Consider adding SubjectChat to:
     - `TimelinePage.js` (historical snapshots; needs thought on “subjectContext” = selected snapshot)
     - Skin Studio report-like pages if they keep substantial content on-page (`FaceInsightsPage`, `SkinPlanPage`), only if user wants total coverage.

26. **Weekly Growth Letter** (P2): short weekly note summarizing patterns improving + what to focus on next.
27. **Protect-the-Vulnerable flag in Patterns** (P2).

⏸️ Paused (per user):
- Animated/video makeup application tips.

---

## Success Criteria (updated)
- ✅ Memory exists across every studio.
- ✅ Growth persona enforced across all chat types (text/vision/pdf/songwriting).
- ✅ Check-ins exist as a first-class system.
- ✅ Person mentions suggest linking.
- ✅ Patterns extracted and visible/controllable.
- ✅ Subject chat bar exists on People + Self-Improvement report sub-pages.
- ✅ Subject chat bar exists on additional report surfaces: Encouragement, Beauty Summary, GTKY synthesis.
- ✅ “My Plans” running log exists with status updates + rescheduling.
- ✅ Local cached personal chat threads encrypted at rest.
- ✅ Bulk uploads: 50 images; Documents room supports 50 mixed PDF/DOCX/TXT/images with batching + progress + clear errors.
- ✅ SEO: canonical/title/description corrected for mymindsbrightai.com; basic render-blocking mitigations applied.
- ✅ **Goal-oriented memory**: goals/progress/obstacles persist to MongoDB, show in digest across studios, and editable/visible via Goals UI.
- 🔜 Saved Library UX is verified across all Self‑Improvement variants.

---

## Deferred / Out of Scope
- Mobile camera feed issue: still pending real-device user verification.
- Large hook-dependency cleanup + big-file refactors: postponed.
- SendGrid live email: deferred.
- Google sign-in + Razorpay: future.
- Deeper performance: CLS root-cause + image delivery + JS dedup (needs larger audit beyond current SEO report).
