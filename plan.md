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

### Future (parked)
- **AI video provider integration via fal.ai** (requires user-provided `FAL_KEY`). User will provide later; keep integration paused until then.

---

## 2) Implementation Steps

### Phase 1 — Core POC (must pass before app build)
**Goal:** prove all integrations work end-to-end in isolation.

**POC user stories**
1. As a developer, I can send a text prompt to LlmChat and receive a coherent reply.
2. As a developer, I can send an image (base64) via `ImageContent` and receive an analysis.
3. As a developer, I can send a PDF via `FileContentWithMimeType` and get a summary/answers.
4. As a developer, I can generate an image using `OpenAIImageGeneration` (gpt-image-1) and save bytes.
5. As a developer, I can generate an image with Gemini `gemini-3.1-flash-image-preview` via `send_message_multimodal_response`.

**Steps**
- Add `/app/backend/.env`: `EMERGENT_LLM_KEY=...` and load via `dotenv`.
- Create `/app/backend/test_core.py` that runs sequentially:
  - Text: `LlmChat(...).with_model("openai","gpt-5.1")` → `send_message(UserMessage(...))`.
  - Vision: read a local sample image → base64 → `UserMessage(file_contents=[ImageContent(...)])`.
  - PDF: sample PDF → `UserMessage(file_contents=[FileContentWithMimeType("application/pdf", path)])`.
  - OpenAI image gen: `OpenAIImageGeneration.generate_images(..., model="gpt-image-1")` → write png.
  - Gemini Nano Banana: `LlmChat(...).with_model("gemini","gemini-3.1-flash-image-preview").with_params(modalities=["image","text"])` → `send_message_multimodal_response` → decode + save.
- Run with long timeouts; verify outputs exist + responses are non-empty.
- Fix until green (model availability, MIME issues, base64 handling; avoid logging full base64).

**Exit criteria**: all 5 checks pass locally 3 times in a row.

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

### Phase 9 — Extract Cast from Draft (Review/Accept) + Critical Security/Stability Fixes (IN PROGRESS)
**Goal:** ship the in-progress “AI-suggested character sheets from existing draft” feature **and** remediate critical issues skipped previously, working **in parallel** as agreed.

#### 9.1 Feature: Extract Cast from Draft (review → accept → save)
**Current state (verified in code)**
- Backend endpoint exists: `POST /api/conversations/{conv_id}/extract_cast` in `/app/backend/server.py`.
  - Returns `{ characters: [...], relationships: [...], transcript_chars: <int> }`.
  - Dedupes characters against existing cast with `already_exists` boolean.
  - Does **not** auto-save; frontend must review/accept.
- Frontend `ExtractCastDialog.js` exists and:
  - Opens → calls `CastAPI.extract(convId)`.
  - Lets user select/unselect inferred characters/relationships.
  - Saves selected characters via `CastAPI.create`, then saves relationships via `RelationsAPI.create` with name-to-id mapping.
- API client is wired: `CastAPI.extract` currently targets `/conversations/{id}/extract_cast`.

**Work remaining**
- Wire the dialog into the cast UI:
  - Add an “Extract from draft” CTA in `CharacterSheetDrawer.js` (likely Characters tab header / empty state) to open `ExtractCastDialog`.
  - Provide `conversationId` and `onSaved` callback to refresh cast + relationships after saving.
  - Ensure UX handles: no messages yet, no characters found, some already exist.
- Ensure end-to-end correctness:
  - Validate relationship saves when characters already existed before extraction.
  - Ensure extract endpoint respects ownership and handles truncated transcripts safely.

**Exit criteria**
- User can open Cast drawer → click “Extract from draft” → review inferred cast → save → new characters/relationships appear immediately in drawer.
- Duplicate characters are marked as `already in cast` and cannot be re-added.
- Relationships only save when both endpoints map to real character ids.

#### 9.2 Critical security fix (P0): hardcoded secrets in backend tests
**Problem**
- `/app/backend/backend_test.py` contains hardcoded credentials (notably at lines ~105 and ~121 in current file view).

**Plan**
- Replace hardcoded values with env lookups:
  - Example: `TEST_DEMO_EMAIL`, `TEST_DEMO_PASSWORD`, `TEST_SIGNUP_PASSWORD`.
  - Use `os.getenv()` with safe defaults for local-only runs when appropriate.
- Ensure tests do not require committing secrets.

**Exit criteria**
- No hardcoded credentials remain in test code.
- Backend tests still run locally when env vars are provided.

#### 9.3 Critical stability fix (P1): React hook dependency/effect issues
**Problem**
- React lint tool flags issues in `ChatPage.js` (and previously reported missing deps across pages). Current tool output shows blocking warnings/errors tied to effects/state usage.

**Plan (user-selected approach A: fix carefully one-by-one)**
- Address hook issues incrementally, testing after each small change.
- Primary targets:
  - `ChatPage.js`: refactor the flagged effects into safe patterns (avoid problematic setState in effect patterns; ensure stable callbacks; ensure dependency arrays are correct).
  - Also re-check `StudiosHome.js` and `StudioPage.js` for any dependency issues (even if not currently flagged by tool output).

**Exit criteria**
- Lint tool no longer reports hook-related blocking issues.
- No regressions in:
  - studio seed handoff into chat
  - cast count refresh
  - message loading/optimistic send

#### 9.4 Testing (both backend + frontend)
- Backend testing:
  - Add/extend a minimal test to call `POST /extract_cast` with a conversation containing messages.
  - Validate response shape + `already_exists` behavior.
- Frontend testing:
  - Verify drawer wiring + dialog open/close + save updates.
  - Capture screenshots for the happy path and “no characters found”.
- Produce a new test report JSON in `/app/test_reports/` for this iteration.

**Status**: 🚧 In progress (feature partially built; integration + fixes pending).

---

### Phase 10 — Story Continuity Dashboard (timeline + character arc tracker) (NEXT)
**Goal:** give writers a high-level view of continuity across the story: timeline, character presence, arc notes, and continuity flags.

**Scope**
- Timeline view (conversation/story messages → “scenes” heuristic) with:
  - scene list (ordered)
  - which characters appear per scene
  - “continuity notes” surfaced when present in assistant output
- Character arc tracker:
  - per-character arc notes (goals/fears/relationships evolution)
  - optional manual annotations

**Implementation idea (incremental, minimal viable first)**
- Backend:
  - Add `GET /api/conversations/{id}/continuity` returning:
    - scenes array (derived from assistant story messages or user-defined separators)
    - character appearances (match by name/aliases from cast)
    - extracted continuity notes (parse the “Continuity note” callout format)
- Frontend:
  - Add a Story-only button (e.g., in ModeSwitcher or Story studio page) “Continuity” → opens a drawer/page.
  - Render timeline list + per-character presence chips.

**Exit criteria**
- Writers can open a dashboard for a Story conversation and see:
  - scenes in order
  - which characters appear
  - any continuity notes found

---

### Phase 11 — Scene-by-Scene Cast Scope Filtering (NEXT)
**Goal:** let the writer choose which characters are “in scope” for a scene so the assistant stays consistent and doesn’t introduce off-screen characters.

**Scope**
- Add “Scene scope” controls:
  - pick included characters for the next generation
  - optionally persist scope per scene
- Inject scope into Story prompt generation:
  - Story LLM system/user prompt includes: “Only use these characters in this scene …”

**Implementation**
- Backend:
  - Extend story-generation request to include `scene_scope_character_ids` (optional).
  - Build a `scene_scope_block` appended to the story prompt.
- Frontend:
  - In Story mode, add a “Scene scope” picker UI (modal/drawer) listing cast.
  - When sending a story message, attach selected scope.

**Exit criteria**
- In Story mode, user can set scope and the AI adheres to it.
- Scope reduces accidental character bleed and continuity breaks.

---

## 3) Next Actions
- **Now (Phase 9):** complete Extract Cast wiring + fix test secrets + fix hook issues (in parallel).
- **Next:** build **Phase 10** (Story continuity dashboard) and then **Phase 11** (scene-by-scene cast scope filtering), per user preference.
- **Parked (awaiting user input):** fal.ai integration for actual video generation.
  - When ready: add `FAL_KEY` to `/app/backend/.env` and implement generation endpoints + UI.
  - Provide user instructions for locating the fal.ai API key (account → dashboard → API keys) when they’re ready.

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
  - Story continuity is supported by cast + relationships and continuity notes
- New (Phase 9) quality gates:
  - Extract-cast dialog is fully wired into the cast drawer and works end-to-end.
  - No hardcoded secrets remain in backend tests.
  - Hook/effect issues are resolved without behavior regressions.
- Testing:
  - Prior: testing_agent_v3 **iteration_4**: 100% backend + 100% frontend (studio switcher + admin)
  - Prior: testing_agent_v3 **iteration_5**: 100% backend + 100% frontend + 100% E2E (Ad Gen + Music Video + palette tightening)
  - Prior: testing_agent_v3 **iteration_6**: backend 29/30 (minor fix applied) + frontend render verified + manual screenshots for AI-dependent flows
  - Prior: testing_agent_v3 **iteration_7**: backend 24/27 + frontend 95% (Studios IA verified; identified suggestion inconsistency)
  - Prior: **Iteration 7 hardening (post-test):** strengthened LLM instruction + parser tolerance + fallback padding verified in live UI (18–20 suggestions displayed)
  - Prior: **Iteration 8:** Character Sheet / Cast+Relationships shipped and verified end-to-end (Continuity note callout + cast-aware prose)
  - Upcoming: **Iteration 9:** Extract-cast feature + security + hook fixes verified via backend + frontend tests and screenshots
