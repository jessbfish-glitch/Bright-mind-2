# BrightMind — Current Phase Plan (Tooltips + Plain-Language Ratios + 7‑Day Routines + Studio Freeze + Reminder Fix + Conversation PDF Documents + Mobile Composer Fix + Analyze Deep‑Dive + Beauty Summary + Shopping Local Personalization + Share App + Personal Library: Explorer View + Deep Face Report Visual/Action Layer + **Analyze↔GTKY People Relationship Insights** + **Self Improvement Theme Polish (Readability + Teal Pop Accent)** + **CROSS‑APP MEMORY (EXTREMELY PERSONAL)** + Face Photo Makeup Placement + **Memory Specifics + Check-ins + People-Mention Auto‑Suggest** + **Growth-Oriented Persona + Connected Memory + Patterns** + **Alive UI Thinking State** + **Targeted Code-Quality Fixes** + **Phase 20: Persona/Memory Coverage Closure (All Surfaces)** + **Phase 21: Subject Chat + My Plans + Bulk Documents (50 files) + Secure Local Cache + SEO/GEO** + **Phase 22: Goal-Oriented Memory** + **Phase 23: Subject Chat Coverage Closure (Report Surfaces)** + **Phase 24: AI Credit Cost Optimization (No UX Reduction)** + **Phase 25: Customizable Memory Retrieval + Interactive Query System** + **Phase 26: Usage Safety Net (Daily Allowance + Admin Exempt)**)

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

- **NEW (P0, user-directed): AI CREDIT COST OPTIMIZATION (NO UX REDUCTION)**
  - Keep the same “AI everywhere” product feel.
  - Eliminate waste: reroute invisible/background calls to cheaper models, compress images, cap prompt bloat.
  - Add safety net: Universal Key Auto-Recharge + app-level soft caps and alerts.

- **NEW (P1, user-directed): Customizable Data Retrieval + Interactive Query System**
  - Let users ask in natural language for history (“Show every time I mentioned Jenna in 2025”).
  - Let users choose scope (all conversations vs. specific themes vs. specific people) and output style (chronological vs. thematic).
  - Build on the existing Memory Recall/Search feature.

- **NEW (P0, user-directed): Usage Safety Net (Daily AI Allowance)**
  - Prevent a single account from draining the shared AI credit pool.
  - Friendly UX: clear message + resets daily.
  - Prioritize admin account exemption for **jessbefish@gmail.com** (explicit user instruction).

Maintain constraints:
- **no testing_agent** (credit conservation)
- screenshot_tool auth unreliability treated as tooling limitation
- refactors/hooks only opportunistic unless explicitly approved

**Status:** ✅ **DEPLOY-READY: SHIPPED + VERIFIED (manual)** through **Phase 26**.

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

#### Remaining
- 🔜 Real-device UX confirmation on mobile camera/pin alignment (tooling limitation: screenshot_tool login can be flaky).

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
✅ Completed.

---

## Phase 21 — **Subject Chat + Saved Library Fix + My Plans + Secure Local Cache + Bulk Documents + SEO/GEO**
✅ Completed.

---

## Phase 22 — **Goal-Oriented Memory Utilization (P0)**
✅ Completed.

---

## Phase 23 — **Subject Chat Coverage Closure (Report Surfaces)**
✅ Completed.

---

## Phase 24 — **AI Credit Cost Optimization (No UX Reduction)**
### Goal
- Cut AI spend substantially **without reducing how often users can talk to the AI** or the quality of user-facing replies.
- Primary levers: reroute invisible/background calls to cheaper models, reduce prompt bloat, compress images before vision.

### Implementation (COMPLETED + VERIFIED)
#### Fix #1 — Memory extraction cost (biggest lever)
- `backend/memory_service.py`
  - Routed background extraction calls to **Gemini 2.5 Flash** via `EXTRACTION_DEFAULT` (instead of GPT‑5.1).
  - Added `_is_trivial_exchange()` conservative heuristic to **skip** the extraction LLM call for throwaway acks ("ok", "thanks", etc. + <=4 char messages).
  - Reduced existing memory resend size: memory facts fetched `250 → 80` (most-recently-updated retained).
  - Routed `extract_recall_query()` to the same cheap default.

#### Fix #2 — Vision model routing
- `backend/llm_common.py`
  - Switched `VISION_DEFAULT`: `gpt-5.1 → gemini-2.5-flash`.
  - Keeps explicit user overrides working (`resolve_model(model_key, default)` behavior unchanged).

#### Fix #3 — Image compression before any vision call
- Added `backend/image_utils.py`:
  - `compress_image_bytes()` resizes to max **1568px** long edge, JPEG q=82, EXIF-rotation safe.
  - Gracefully falls back to original bytes if decoding fails.
- Wired into all image-ingestion points:
  - `server.py` `_collect_images()` (shared by chat/vision/journal/story)
  - Vision follow-up handler image path
  - Documents-room image branch
  - Analyze + analyze_followup image paths
  - `getting_to_know_you.py` photo-entry OCR path
  - Note: stored attachment `data_uri` now reflects compressed JPEG too → smaller DB payload.

#### Fix #6 — Model routing by task complexity
- `backend/llm_common.py`: introduced `EXTRACTION_DEFAULT = gemini-2.5-flash` for invisible tasks.
- `backend/llm_service.py`:
  - `_summarize_document_batch()` (behind-the-scenes) rerouted to `EXTRACTION_DEFAULT`.
- User-facing outputs intentionally left on their stronger models.

### Verification (manual)
- Trivial message → **0 DB writes / 0 extraction call** verified.
- Substantive exchange → facts + goals extracted correctly on the new model verified.
- Vision call → correct answer (test image) verified on new default.
- Image compression verified via Python: 4000×3000 PNG → 1568×1176 JPEG (~73% smaller) + graceful fallback.
- Backend logs clean; `esbuild` clean.

### Non-code operational step (USER ACTION)
- Emergent Universal Key Auto-Recharge setup instructions provided:
  - **Account Settings → Universal API Key → Key Details**
  - Configure **threshold + recharge amount** (5-credit min)
  - Requires **Standard/Pro** plan

---

## Phase 25 — **Customizable Memory Retrieval + Interactive Query System (P1)**
### Goal
- Let users ask about their history in natural language and control:
  - **Scope**: all conversations vs. specific themes vs. specific people
  - **Output style**: chronological vs. thematic
  - Return both a **grounded answer** and the **real snippets** it was built from (messages + structured memory).

### Implementation (COMPLETED + VERIFIED)
#### Backend
- `backend/memory_service.py`
  - Added orchestration and retrieval:
    - `parse_history_query()` — cheap-model parse into `search_terms`, `person`, and `presentation` (fallback keyword strip)
    - `search_user_messages_multi()` — OR search across multiple terms
    - `gather_related_memory()` — pulls relevant facts/patterns/goals/checkins (structured memory) in addition to raw message snippets
    - `synthesize_history_answer()` — grounded synthesis, cheap model, no invention
    - `answer_history_query()` — end-to-end orchestrator
  - ✅ Wired API endpoint:
    - `POST /api/memory/query` (body: `{ query, scope, person, theme, presentation }`)
  - ✅ Fixed a real live bug found during verification:
    - Multi-word terms like **"work stress"** were previously treated as an exact literal substring and could miss true matches (e.g., "stressful lately").
    - Added `_expand_terms_for_search()` so multi-word terms also match their significant component words.
    - Verified fix live: same query went from **0 results → 6 grounded results**.

#### Frontend
- `frontend/src/lib/api.js`
  - Added `HistoryQueryAPI.ask()`.
- `frontend/src/pages/HistoryQueryPage.js`
  - New page at **`/history`**:
    - Conversational input + session thread
    - Scope selector: All / Person / Theme
    - Person picker (uses `ContactsAPI.list()`)
    - Presentation selector: auto / chronological / thematic
    - Snippet cards show source type (message/fact/pattern/goal), date, studio/mode badge, related-person badges, and jump-to-conversation links for messages.
- `frontend/src/App.js`
  - Added route: `/history` (RequireAuth)
- `frontend/src/components/SettingsDrawer.js`
  - Added Settings button: **Ask about your history**

#### Verification (manual)
- End-to-end verified live via `curl`:
  - All 3 scopes (all/person/theme)
  - Both presentations (chronological + thematic)
  - Confirmed grounded answers + real snippets returned.
  - Confirmed it surfaces structured memory (facts/patterns/goals) including an auto-extracted goal (“Address work burnout”).
- Cleaned test data from the admin account after verification.
- Backend logs clean; `esbuild` clean.

---

## Phase 26 — **Usage Safety Net (Daily Allowance + Admin Exempt) (P0)**
### Goal
- Prevent the app from going down mid-month from runaway usage by a single user.
- Friendly daily allowance with clear messaging.
- Prioritize exemption for the admin account **jessbefish@gmail.com**.

### Implementation (COMPLETED + VERIFIED)
#### Backend
- `backend/server.py`
  - Added `DAILY_AI_MESSAGE_ALLOWANCE=200` per day (env-tunable via `DAILY_AI_MESSAGE_ALLOWANCE`).
  - Added belt-and-suspenders exemption set `SAFETY_NET_EXEMPT_EMAILS={'jessbefish@gmail.com'}` (independent of is_admin timing).
  - Added `usage_daily` collection with **unique index** on `(user_id, date)`.
  - Implemented `_check_daily_allowance(user_id)` using atomic upsert + `$inc`, and raises friendly `HTTPException(429)` once over limit.
  - Hooked into the single centralized `_save_message()` for `role=='user'` so it runs **before** any LLM call across the main conversation endpoints.
  - Added **GET `/api/usage/today`** for visibility (`used/limit/remaining/unlimited`).
- `backend/.env`
  - Added correctly-spelled `jessbefish@gmail.com` to `ADMIN_EMAILS` allowlist; confirmed DB user has `is_admin=True` after restart.

**Coverage note (known gap):** this central hook protects all conversation-style endpoints that flow through `_save_message()` (chat/vision/pdf/journal/story/analyze/documents/tarot/songwriting/subject-chat). It does **not** automatically cover non-conversation one-off report endpoints like Self-Improvement cached reports, Face Analysis reports, or GTKY entry OCR; those can be added later if desired.

#### Frontend
- `frontend/src/lib/api.js`
  - Added `UsageAPI.today()`.
  - Added a global axios interceptor: on `429`, show a **throttled friendly toast** explaining the daily allowance and reset.

### Verification (manual)
- Unit-style direct function test:
  - non-admin blocked exactly on call #201 when limit=200
  - admin/exempt email succeeded 300 calls with no blocks
- Live DB check: real `jessbefish@gmail.com` user has `is_admin=True`.
- Live HTTP check: GET `/api/usage/today` returns `{unlimited:true}` for admin.
- Backend logs clean; index created at startup; `esbuild` clean; no leftover test data.

---

## Next Actions (execution order)
✅ Completed and deploy-ready through **Phase 26**.

🔜 Next to implement:
1. **Task 2 (P1): Verify Saved Library in Sub-Categories**
   - Validate “Save to Library” UX and persistence across **all Self‑Improvement variants**.
2. **Weekly Growth Letter** (P2): short weekly note summarizing patterns improving + what to focus on next.
3. **Protect-the-Vulnerable flag in Patterns** (P2).
4. **(Planned, not started) Proactive suggestion engine**
   - Per user decision: **always ask first** (never auto-show sensitive content).
5. **(Planned, not started) Light-touch Home navigation cohesion pass**
   - Not a full redesign; only small improvements to keep studios manageable.
6. **SEO Automation / Google Search Console integration (PAUSED)**
   - Blockers: user skipped secret `GSC_SERVICE_ACCOUNT_JSON`; robots/sitemap domain mismatch fix not yet applied.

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
- ✅ Goal-oriented memory: goals/progress/obstacles persist to MongoDB, show in digest across studios, and editable/visible via Goals UI.
- ✅ AI cost optimization shipped: background extraction + recall parsing + doc-batch summarization rerouted to Flash; vision default moved to Flash; server-side image compression applied broadly; trivial-message extraction skip added.
- ✅ Usage Safety Net shipped: daily AI allowance enforced at `_save_message()` (pre-LLM), global toast on 429, admin/exempt priority for jessbefish@gmail.com.
- ✅ **Interactive Query System shipped**: `/history` UI + POST `/api/memory/query` endpoint; scope + presentation controls; grounded answers + cited snippets; term-expansion bug fixed and verified.
- 🔜 Saved Library UX verified across all Self‑Improvement variants.

---

## Deferred / Out of Scope
- Mobile camera feed issue: still pending real-device user verification.
- Large hook-dependency cleanup + big-file refactors: postponed.
- SendGrid live email: deferred.
- Google sign-in + Razorpay: future.
- Deeper performance: CLS root-cause + image delivery + JS dedup (needs larger audit beyond current SEO report).
- SEO Automation / GSC: blocked until credentials provided + domain mismatch corrected.
