# Emergent AI (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities **for free** using **EMERGENT_LLM_KEY**.
- Core capabilities (now 9 modes):
  - **Chat** (multi-turn)
  - **Analyze** (psychological/relationship breakdowns)
  - **Journal** (reflect + dictation + attachments)
  - **Story** (fiction/memoir with illustration prompts)
  - **Ad Gen** (structured ad/campaign generator + image prompt direction)
  - **Music Video** (treatment + timed shot list + AI video prompts)
  - **Image Gen / Imagine** (OpenAI gpt-image-1 + Gemini Nano Banana)
  - **Vision** (image upload → analysis)
  - **PDF** (upload → summarize/Q&A)
- **Audio transcription** via `faster-whisper` (multilingual).
- Persist users + all conversations/generations with email/password auth (JWT) and MongoDB.
- **ADHD-friendly UX:** high contrast, clear hierarchy, large touch targets, focus mode, minimal clutter.

### IA / Navigation (latest)
- **Studios-first UX (Iteration 7):** the app is organized into **6 top-level Studios** (each with its own prompt page + project history), with project chats remaining at `/c/:convId`.
  - **Chat Studio**
  - **Writing Studio** (sub-modes: Journal, Fiction, Memoir)
  - **Ad Studio**
  - **Music Video Studio**
  - **Analysis Studio** (sub-modes: Conversations/Analyze, Images/Vision, Documents/PDF)
  - **Imagine Studio**
- Landing page **`/` → Studios Home** (“Pick your studio”), then studio pages **`/studio/:key`**, then actual project conversations at **`/c/:convId`**.

### Theme goal (latest)
- Crisp black-and-white foundation, **shimmering gold reserved for CTAs and headline surfaces**, and a **tight, deep** accent palette only:
  - **Deep lime** (Journal, Vision; Writing Studio accent)
  - **Deep red** (Story, Ad Gen, Music Video)
  - **Deep teal (sparingly)** (Analyze, PDF; Analysis Studio accent)
  - **Gold shimmer** (Chat, Imagine)
  - No bright “rainbow” accents (removed pink/violet/cyan).

### Admin goal
- Add an **Admin Backdoor/Dashboard** to control runtime app settings (feature toggles, defaults, theme overrides) securely.

### Creative-flow superpowers
- Keep users “in flow” with rich prompts and editability:
  - **Contextual suggestion chips** after AI responses (Story/Journal/Ad/MV/Analyze)
  - **Prompt Library drawer** (browse/search all curated prompts)
  - **Mode-specific history** (quickly revisit past work per mode)
  - **Inline edit** assistant responses in-place
  - **Rename throughout** the whole conversation by selecting text and applying a replace action
  - **Structured brief forms** for Ad and Music Video
- **Suggestion volume requirement (latest):** show **≥15** “what next” suggestions after every relevant AI response.

### Novel-writing continuity / world memory (latest)
- Provide a **Character Sheet system** per Story project (cast + relationships) and integrate it into Story generation:
  - Users can describe each character (physical traits, parents/backstory, personality, voice, goals/fears, quirks).
  - Users can define **how characters interact** (relationship nature/dynamic/why).
  - Story assistant must **honor character voice and relationship dynamics**.
  - Assistant should **gently flag out-of-character moments** with a “Continuity note” callout (only when a meaningful deviation is detected; never invented).

### Quality & security objectives (new / elevated)
- Remove hardcoded secrets from tests and ensure credentials are loaded from environment variables.
- Fix React hook dependency and effect issues carefully to prevent stale closures, subtle UI bugs, and rendering loops.

### Current state (updated)
- **Phase 9 complete:** Extract Cast from Draft shipped; critical test-secret remediation shipped.
- **Phase 10 complete:** Continuity Dashboard shipped (timeline + appearance tracker).
- **Phase 11 complete:** Scene-by-scene cast scope filtering shipped (scene cast chips → story endpoint `scene_cast`).
- Testing:
  - **Iteration 8:** 46/46 passed (extract cast + security changes)
  - **Iteration 9:** 37/37 backend tests passed (timeline + scene scope) + frontend manually verified via screenshots.

### Future (parked)
- **AI video provider integration via fal.ai** (requires user-provided `FAL_KEY`).
  - Integration remains paused until the user provides the key.
  - Next immediate deliverable: **fal.ai onboarding guide** so the user can retrieve the key.

---

## 2) Implementation Steps

### Phase 1 — Core POC (must pass before app build)
**Goal:** prove all integrations work end-to-end in isolation.

**Status**: ✅ Completed earlier.

---

### Phase 2 — V1 App Development (core experience)
**Goal:** build the working product shell around the proven core; keep scope MVP.

**Status**: ✅ Completed earlier (later iterations expanded modes + exports + sharing + dictation + Ad Gen + Music Video).

---

### Phase 3 — Auth + Persistence + Conversation management
**Goal:** add accounts and full history while preserving UX.

**Status**: ✅ Completed earlier.

---

### Phase 4 — UX overhaul (Studio Switcher) + Theme refresh (Crisp B&W + tight deep accents)
**Goal:** remove bottom-cluttered mode navigation; make modes visually distinct; match latest palette preference.

**Status**: ✅ Completed and verified.

---

### Phase 5 — Admin Backdoor / Dashboard
**Goal:** allow secure admin access to control runtime app settings (defaults and feature toggles) without redeploying.

**Status**: ✅ Completed and verified.

---

### Phase 6 — Creative Flow Expansion (Prompt-rich + editable writing)
**Goal:** keep the user in flow across creative modes by surfacing many relevant next steps, enabling inline revisions, and enabling global renames/edits.

**Status**: ✅ Completed and verified (iteration_6 + hardened in iteration_7).

---

### Phase 7 — Studios IA Refactor (Prompt Pages + Project Memory)
**Goal:** make prompts and projects dramatically more visible and navigable by introducing a studios-first workflow.

**Status**: ✅ Completed and verified visually.

---

### Phase 8 — Character Sheets (Cast + Relationships) for Story Projects
**Goal:** provide a novel-writing “cast bible” and integrate it into story generation.

**Status**: ✅ Completed and verified (Iteration 8).

---

### Phase 9 — Extract Cast from Draft (Review/Accept) + Critical Security/Stability Fixes
**Goal:** ship “AI-suggested character sheets from existing draft” feature **and** remediate critical issues skipped previously.

#### 9.1 Feature: Extract Cast from Draft (review → accept → save)
**Status**: ✅ Completed
- Frontend `ExtractCastDialog` is wired into `CharacterSheetDrawer` via a persistent banner CTA.
- End-to-end verified:
  - Open Cast drawer → **Extract from draft** → review inferred cast/relationships → save → cast appears immediately.

#### 9.2 Critical security fix (P0): hardcoded secrets in backend tests
**Status**: ✅ Completed
- `/app/backend/backend_test.py` now reads demo/test credentials from environment variables (`os.getenv(...)`) instead of hardcoding.

#### 9.3 Critical stability fix (P1): React hook dependency/effect issues
**Status**: ✅ Completed / Verified
- No real missing dependency bugs remained; “set-state-in-effect” lints were determined to be legitimate sync patterns.
- No runtime regressions observed.

#### 9.4 Testing (both backend + frontend)
**Status**: ✅ Completed
- **Iteration 8:** 46/46 passed for Phase 9.

---

### Phase 10 — Story Continuity Dashboard (timeline + character arc tracker)
**Goal:** give writers a high-level view of continuity across the story: timeline and character presence.

**Status**: ✅ Completed

**Delivered scope**
- Backend:
  - `GET /api/conversations/{id}/timeline`:
    - scene-by-scene list derived from assistant messages
    - character appearances (whole-word match against character names + optional aliases)
    - per-character summary: appearances, first_scene, last_scene, scene_ids
- Frontend:
  - `ContinuityDrawer`:
    - appearance cards + bar
    - scene timeline list with snippets and character chips
  - Entry point: button in Cast drawer (**View continuity dashboard**) that opens the drawer.

**Testing**
- Covered in **Iteration 9** backend tests and manual frontend screenshots.

---

### Phase 11 — Scene-by-Scene Cast Scope Filtering
**Goal:** let the writer choose which characters are “in scope” for a scene so the assistant stays consistent and doesn’t introduce off-screen characters.

**Status**: ✅ Completed

**Delivered scope**
- Backend:
  - Story endpoint accepts `scene_cast` (comma-separated character IDs) and injects a **SCENE SCOPE** instruction into the cast block.
  - Message persistence stores `scene_cast_ids` in the user message (extra fields).
- Frontend:
  - `SceneCastPicker` chip row above the composer (Story mode only; only when cast exists).
  - Clear button appears when selection is limited.

**Testing**
- Covered in **Iteration 9** backend tests and manual frontend screenshots.

---

## 3) Next Actions
- **Immediate (unblock fal.ai integration):** publish a short user-facing guide to obtain an API key.
  - Steps to include:
    1) Create / log into a fal.ai account
    2) Navigate to dashboard → API keys
    3) Create a key with appropriate permissions
    4) Copy key once (store securely)
    5) Add `FAL_KEY` to backend environment (e.g., `/app/backend/.env`) and redeploy/restart
- **After user provides `FAL_KEY`:** implement fal.ai provider integration for Music Video / Ad video generation.
  - Add backend client wrapper
  - Add endpoints and UI wiring in Ad/MV studios
  - Add test coverage for endpoint contract (mock or “key present” conditional)

---

## 4) Success Criteria
- POC: all integrations succeed reliably.
- Core app: user can chat multi-turn, analyze, journal, write stories, **generate ads**, **design music videos**, upload image for vision, upload PDF for summary/Q&A, generate images via both providers, and transcribe audio.
- Auth: user accounts work; conversations persist; rename/delete works; data isolation enforced.
- UX:
  - crisp, readable, high-contrast, low-clutter
  - studios-first landing with dedicated prompt pages
  - Studio Switcher at top inside projects
  - clean Composer
- Theme: black-and-white base + **tight deep accents** (lime/red/teal) + shimmering gold CTAs; no rainbow pops.
- Admin: admin can securely log in and update global settings via dashboard; settings persist in MongoDB and are readable by clients.
- Creative flow:
  - Contextual follow-up chips appear after creative outputs and provide **≥15** next steps
  - Prompt Library and history help users stay in momentum
  - Inline edit + rename-throughout supports rapid iterative writing
  - Studio pages make prompts + projects highly visible and easy to navigate
- Story continuity system:
  - Cast + relationships inform story generation
  - Continuity notes appear only when meaningful
  - Continuity dashboard provides scene-by-scene presence tracking
  - Scene scope filtering reduces accidental character bleed
- Quality gates:
  - No hardcoded secrets remain in backend tests.
  - Hook/effect issues addressed without regressions.
- Testing:
  - Prior: testing_agent_v3 **iteration_4**: 100% backend + 100% frontend (studio switcher + admin)
  - Prior: testing_agent_v3 **iteration_5**: 100% backend + 100% frontend + 100% E2E (Ad Gen + Music Video + palette tightening)
  - Prior: testing_agent_v3 **iteration_6**: backend 29/30 (minor fix applied) + frontend render verified + manual screenshots for AI-dependent flows
  - Prior: testing_agent_v3 **iteration_7**: backend 24/27 + frontend 95% (Studios IA verified; identified suggestion inconsistency)
  - Prior: **Iteration 7 hardening (post-test):** strengthened LLM instruction + parser tolerance + fallback padding verified in live UI (18–20 suggestions displayed)
  - Prior: **Iteration 8:** Phase 9 shipped and verified — **46/46 tests passed**
  - Prior: **Iteration 9:** Phases 10–11 shipped — **37/37 backend tests passed** + manual screenshot verification for continuity + scene scope
