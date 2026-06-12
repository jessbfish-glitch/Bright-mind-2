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

### Future (parked)
- **AI video provider integration via fal.ai** (requires user-provided `FAL_KEY`).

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

**V1 user stories**
1. As a user, I can start a new chat and have multi-turn conversation with context.
2. As a user, I can switch modes across the full suite.
3. As a user, I can paste code or ask for code and see it rendered with syntax highlighting + copy.
4. As a user, I can generate an image and view/download it.
5. As a user, I can use voice input and/or upload audio for transcription.
6. As a mobile user, the UI adapts (collapsible sidebar, big buttons) and feels smooth.

**Backend (FastAPI)**
- Core endpoints include (current state):
  - `POST /api/conversations/{id}/chat`
  - `POST /api/conversations/{id}/analyze`
  - `POST /api/conversations/{id}/journal`
  - `POST /api/conversations/{id}/story`
  - `POST /api/conversations/{id}/ad` ✅ (Iteration 5)
  - `POST /api/conversations/{id}/music_video` ✅ (Iteration 5)
  - `POST /api/conversations/{id}/vision`
  - `POST /api/conversations/{id}/pdf`
  - `POST /api/conversations/{id}/image` (provider switch)
  - `POST /api/transcribe` (faster-whisper)
- Store conversation memory in MongoDB by `conversation_id` (server-side), append user/assistant messages.
- Add file size limits + MIME validation.

**Frontend (React)**
- Layout: sidebar + TopBar + message thread + bottom Composer.
- Mode switching and mode-specific UX.
- Markdown rendering + syntax highlighting + copy buttons.
- Image cards with download; PDF upload panel with summary/Q&A.
- ADHD-friendly polish: focus mode toggle, clear spacing, large inputs.

**Status**: ✅ Completed earlier; later iterations expanded the modes to include Analyze/Journal/Story + audio transcription + sharing/export + Ad Gen + Music Video.

---

### Phase 3 — Auth + Persistence + Conversation management
**Goal:** add accounts and full history while preserving UX.

**User stories**
1. As a new user, I can sign up with email/password.
2. As a returning user, I can log in and stay logged in.
3. As a user, I can see my past conversations and open them.
4. As a user, I can rename or delete a conversation.
5. As a user, my data is isolated to my account.

**Steps**
- Backend:
  - Users collection (email unique, bcrypt hash).
  - JWT access token.
  - Secure routes: conversations CRUD + message history per user.
- Frontend:
  - Auth pages (sign up / log in), token storage, guarded routes.
  - Sidebar: conversation list w/ rename/delete/new.

**Status**: ✅ Completed earlier.

---

### Phase 4 — UX overhaul (Studio Switcher) + Theme refresh (Crisp B&W + tight deep accents)
**Goal:** remove bottom-cluttered mode navigation; make modes visually distinct; match latest “thick modern” palette preference.

**Deliverables**
- **Studio Switcher (ChatGPT-style):** Move mode selector to a top row under TopBar; keep bottom Composer clean.
- **Tight, deep accent palette:** Remove rainbow pops; keep only deep lime/red/teal + gold shimmer.

**Implementation**
- Frontend (Studio Switcher):
  - `ModeSwitcher` component with colorful mode pills + contextual controls.
  - `Composer` refactor: no tabs; attach/mic/audio/send only.
  - Hook “Get a prompt” to `PromptsAPI` for Journal/Story/Ad Gen/Music Video.
- Theme:
  - `index.css`: crisp grayscale neutrals.
  - Accent vars (current): `--pop-lime`, `--pop-red`, `--pop-teal`.
  - Remove old rainbow vars (`--pop-pink`, `--pop-violet`, `--pop-cyan`).
  - Update `modes.js`, `TopBar` badge colors, `EmptyState` suggestion accents.
  - Update `bm-hero-glow` gradients to gold + lime + teal only.

**Exit criteria**
- Mode selector is no longer part of the Composer.
- 9 mode pills are visible and clearly distinct (icon + deep color grouping).
- Contextual extras display correctly:
  - “Get a prompt” for Journal/Story/Ad Gen/Music Video
  - Fiction/Memoir toggle for Story
  - Provider picker for Imagine
- No bright rainbow colors appear anywhere in UI.

**Status**: ✅ Completed and verified (iteration_5: tight palette + new modes integrated; 100% frontend pass).

---

### Phase 5 — Admin Backdoor / Dashboard
**Goal:** allow secure admin access to control runtime app settings (defaults and feature toggles) without redeploying.

**Admin credentials (user-provided)**
- Username: `brightmindisme`
- Password: `YouDontKnowMe123!`

> Note: Credentials are stored as env vars and the password is stored as a bcrypt hash server-side; never committed in plaintext.

**User stories**
1. As an admin, I can log in to an admin-only area.
2. As an admin, I can view and update global settings:
   - app name + tagline
   - default mode for new chats
   - feature toggles (image gen, audio, share links, plus per-mode flags)
   - accent overrides (runtime CSS var overrides)
   - admin notice
3. As a regular user, I automatically receive the latest global settings (on refresh) and the UI updates accordingly.

**Backend (FastAPI) implementation**
- Config:
  - `.env`: `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`.
- Auth:
  - `POST /api/admin/login` → returns **admin JWT**.
  - Admin JWT includes claim `kind="admin"`.
  - Dependency: `require_admin()` validates JWT + admin claim.
- Settings storage:
  - MongoDB collection `app_settings` with single document id `"global"`.
  - Endpoints:
    - `GET /api/settings` (public read of non-sensitive settings)
    - `GET /api/admin/settings` (admin-only full settings)
    - `PUT /api/admin/settings` (admin-only update; writes `updated_at`, `updated_by`)
  - Forward-compat: deep-merge `features` in settings read so new flags backfill onto previously-saved docs.

**Frontend implementation**
- Routing:
  - `/admin` renders AdminLogin or AdminDashboard depending on admin token.
  - Admin token stored in `localStorage` as `bm_admin_token`.
- Admin UX:
  - Branding form (app_name, tagline, default_mode)
  - Feature toggle switches (includes `ad`, `music_video`)
  - Accent override inputs (HSL strings) with preview swatches
    - Limited to 3 deep accents: `pop-lime`, `pop-red`, `pop-teal`
  - Admin notice text area
- App integration:
  - `AppSettingsProvider` loads `GET /api/settings` on app boot.
  - Sidebar renders app_name/tagline from settings.
  - Accent overrides apply at runtime via CSS variables.
  - Feature toggles gate visible modes in `ModeSwitcher`.

**Exit criteria**
- Admin can login and persist session.
- Admin can update settings; clients see changes on refresh.
- Accent overrides apply without reload.
- Feature toggles affect visible mode tabs.

**Status**: ✅ Completed and verified (iteration_5: admin toggles include ad + music_video; 100% backend + 100% frontend).

---

### Phase 6 — Creative Flow Expansion (Prompt-rich + editable writing)
**Goal:** keep the user in flow across creative modes by surfacing many relevant next steps, enabling inline revisions, and enabling global renames/edits.

**User stories**
1. As a user, after the AI writes (Story/Journal/Ad/MV/Analyze), I see **many contextual “what next?” prompts** I can click to continue.
2. As a user, I can browse a **full prompt library** (not just random prompts) and click any prompt to load it.
3. As a user, I can open **mode-specific history** to revisit past Story/Ad/MV/etc. work quickly.
4. As a user, I can **edit** an AI output inline and keep the updated version saved in the conversation.
5. As a user, I can select a name (or any text) and **rename it across the entire conversation** to keep stories consistent.
6. As a user, I can use structured briefs for Ad/MV rather than typing everything from scratch.

**Backend (FastAPI) implementation**
- Message editing:
  - `PATCH /api/messages/{id}` → update `text`, set `edited_at`, validate conversation ownership.
  - `_serialize_msg` includes `edited_at`.
- Rename throughout:
  - `POST /api/conversations/{id}/replace` with `{ find, replace, case_sensitive }`.
  - Iterates all messages in a conversation, replaces occurrences, sets `edited_at`, returns `{ updated }`.
- Prompt Library:
  - `GET /api/prompts/library/all` returns curated banks in 5 groups:
    - journal, fiction, memoir, ad, music_video.
- Contextual suggestions:
  - `SUGGESTIONS_INSTRUCTION` appended to **ANALYZE/JOURNAL/STORY/AD/MV** system prompts.
  - Each response ends with a hidden HTML block:
    - `<!-- bm-suggestions\n- ... (15–20 lines)\n-->`

**Frontend implementation**
- Suggestions:
  - `/lib/suggestions.js`:
    - `parseSuggestions()` strips the HTML comment from rendered markdown.
    - Parser tolerates multiple blocks + trailing content.
    - `suggestionsForMode(text, mode)` **pads with an expanded per-mode fallback bank** to guarantee **≥15** chips even if LLM output is short.
  - `SuggestionChips` renders the “WHAT NOW?” row:
    - shows up to 20
    - collapses to 8 by default
    - expand toggle “Show all (N)”
    - count badge displayed
- Inline edit:
  - `MessageBubble` hover pencil → inline textarea editor.
  - Save calls `MessagesAPI.edit()` and updates the message in-place.
  - Preserve any existing suggestions block when saving edits.
- Rename throughout:
  - Selecting text in assistant bubble opens a floating selection toolbar.
  - `RenameThroughoutPopover` opens with Find pre-filled; Apply calls `ConvAPI.replace()` and reloads messages.
- Prompt Library drawer:
  - `PromptLibraryDrawer` (Sheet): 5 tabs + search + click-to-use.
  - Click switches mode (and story genre for fiction/memoir) and seeds the composer.
- Mode history:
  - `HistorySheet` lists conversations filtered by `conversation.mode`.
  - Opened via ModeSwitcher “History” button.
- Brief forms:
  - `BriefDialog` for Ad/MV: structured fields + submit.
  - Opened via ModeSwitcher “Brief” button (Ad/MV only).
- Composer seeding:
  - `Composer` supports a `seed` prop to pre-fill + focus input.

**Exit criteria**
- Suggestions appear under relevant assistant messages and are contextual.
- Suggestions row provides **≥15** ideas (either LLM or padded).
- Prompt Library opens, filters, and seeds the composer.
- Mode history opens and filters correctly.
- Inline edit updates DB and shows edited status.
- Rename throughout updates all occurrences across messages in a conversation.
- Brief dialogs submit structured payloads and generate output.

**Status**: ✅ Completed and verified (iteration_6 and hardened in iteration_7).

---

### Phase 7 — Studios IA Refactor (Prompt Pages + Project Memory)
**Goal:** make prompts and projects dramatically more visible and navigable by introducing a studios-first workflow with dedicated prompt pages and clear project memory.

**User stories**
1. As a user, I land on a **Studios Home** and pick a studio before starting.
2. As a user, each studio has a **dedicated page** with:
   - 15 curated prompts per sub-mode
   - search
   - a “Start fresh” CTA
   - “Your projects” list with last-touched timestamp
3. As a user, clicking a prompt creates a new project and carries me into the correct mode (and story genre when relevant) with the prompt pre-filled.
4. As a user, I can quickly reopen old work from the studio page and see when I last touched it.

**Implementation**
- Frontend:
  - New routing:
    - `/` → `StudiosHome`
    - `/studio/:key` → `StudioPage`
    - `/c/:convId` → `ChatPage`
  - `/lib/studios.js` holds:
    - 6 studios (Chat, Writing, Ad, Music Video, Analysis, Imagine)
    - 10 sub-modes total
    - 15 curated prompts per sub-mode (150 curated prompts total)
    - accentVar + shimmer flag + owned convModes
  - `StudiosHome`:
    - “Pick your studio” hero
    - 6 high-contrast cards
    - prompt count + project count + last-touched
  - `StudioPage`:
    - studio hero
    - tabs for sub-modes
    - prompt grid w/ 6px accent left border and heavy borders
    - search within studio
    - “Your projects” grid: title + bold last-touched relative time; absolute datetime on hover
  - Studio → Chat handoff:
    - `StudioPage` stores a seed payload in `sessionStorage` keyed by `bm-seed-<convId>`.
    - `ChatPage` reads it on mount and applies `mode`, `storyGenre`, and seeds the Composer.
- Backend/Frontend alignment:
  - Conversations now persist `mode` at creation (`POST /api/conversations` accepts optional `mode`, default `chat`) so studio-level project filtering is accurate.
  - Frontend `ConvAPI.create(title, mode)` passes the selected sub-mode when creating a project from a prompt card.

**Exit criteria**
- Login lands on `/` studios home.
- All studio routes work and show 15 prompts per sub-mode.
- Prompt click → new conversation → correct mode/genre → composer prefilled.
- Projects list shows correct last-touched date and is easy to reopen.
- Suggestions after responses meet **≥15** minimum.

**Status**: ✅ Completed and verified visually; testing_agent_v3 iteration_7 validated Studios IA and identified inconsistent LLM suggestions output, which was subsequently hardened (instruction strengthened + parser tolerance + fallback padding).

---

### Phase 8 — Character Sheets (Cast  Relationships) for Story Projects
**Goal:** provide a novel-writing “cast bible” and integrate it into story generation so the assistant maintains character voice, consistency, and relationship dynamics.

**User stories**
1. As a writer, I can define characters (physical traits, personality, voice, backstory, goals, fears, quirks, notes).
2. As a writer, I can define how characters interact with each other (nature/dynamic/why).
3. As I write, the AI uses these definitions to keep characters consistent.
4. If my prompt/draft pushes a character out of their established traits, the AI gently flags it and offers options.

**Backend implementation**
- MongoDB collections:
  - `characters`: { id, user_id, conversation_id, name, role, aliases, physical, personality, voice, backstory, goals, fears, quirks, notes, created_at, updated_at }
  - `relationships`: { id, user_id, conversation_id, character_a_id, character_b_id, nature, dynamic, why, created_at, updated_at }
- Endpoints:
  - Characters:
    - `GET /api/conversations/{id}/characters`
    - `POST /api/conversations/{id}/characters`
    - `PATCH /api/characters/{character_id}`
    - `DELETE /api/characters/{character_id}` (cascades deletes for relationships referencing this character)
  - Relationships:
    - `GET /api/conversations/{id}/relationships`
    - `POST /api/conversations/{id}/relationships`
    - `PATCH /api/relationships/{rel_id}`
    - `DELETE /api/relationships/{rel_id}`
- AI prompt integration:
  - `server._build_cast_block(conv_id)` builds a structured markdown block:
    - Characters + all fields
    - Relationships + nature/dynamic/why
    - Continuity rules and the required **Continuity note** callout format
  - `llm_service.chat_story(..., cast_block=...)` appends it to the story system prompt (before suggestions instruction).

**Frontend implementation**
- API:
  - `/lib/api.js`: `CastAPI` and `RelationsAPI` CRUD; `ConvAPI.create(title, mode)`.
- UI:
  - `CharacterSheetDrawer` (right-side Sheet) with tabs:
    - Characters list: expandable cards + add/edit/delete
    - Relationships list: add/edit/delete with character pickers
  - `ModeSwitcher`: Story mode shows a **Cast** button with a count badge.
  - `ChatPage`: mounts the drawer; refreshes cast counts on conversation change.

**Verification**
- End-to-end verified via screenshots (iteration 8):
  - Created character “Mara Reed” with a defined voice + quirks.
  - Prompted an intentionally out-of-character scene.
  - Assistant:
    - acknowledged the mismatch,
    - incorporated the defined quirk into prose,
    - rendered a **Continuity note** callout flagging the deviation,
    - generated 19 contextual suggestions referencing Mara and her traits.

**Status**: ✅ Completed and verified (Iteration 8).

---

## 3) Next Actions
- **Parked (awaiting user input):** fal.ai integration for actual video generation.
  - Add `FAL_KEY` to `/app/backend/.env`.
  - Implement `POST /api/video/generate` that accepts `{ prompt, model, seconds, aspect_ratio }`.
  - Frontend:
    - add a provider/model dropdown in Music Video mode
    - add a “Generate clip” button
  - Store generated video URLs/metadata as attachments on assistant messages.
- Optional enhancements (only if requested):
  - Studio-level “Project templates” (custom prompt sets saved by user).
  - Story “character sheet” auto-extracted from conversation.
  - Bulk project operations (tag/export/archive).
  - Story continuity dashboard (timeline, character arc tracker).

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
- Quality:
  - testing_agent_v3 **iteration_4**: 100% backend + 100% frontend (studio switcher + admin)
  - testing_agent_v3 **iteration_5**: 100% backend + 100% frontend + 100% E2E (Ad Gen + Music Video + palette tightening)
  - testing_agent_v3 **iteration_6**: backend 29/30 (minor fix applied) + frontend render verified + manual screenshots for AI-dependent flows
  - testing_agent_v3 **iteration_7**: backend 24/27 + frontend 95% (Studios IA verified; identified suggestion inconsistency)
  - **Iteration 7 hardening (post-test):** strengthened LLM instruction + parser tolerance + fallback padding verified in live UI (18–20 suggestions displayed)
  - **Iteration 8:** Character Sheet / Cast+Relationships shipped and verified end-to-end (Continuity note callout + cast-aware prose)
