# Emergent AI (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities **for free** using **EMERGENT_LLM_KEY**.
- Core modes (now 9):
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
- **Theme goal (latest):** crisp black-and-white foundation, **shimmering gold reserved for CTAs and headline surfaces**, and a **tight, deep** accent palette only:
  - **Deep lime** (Journal, Vision)
  - **Deep red** (Story, Ad Gen, Music Video)
  - **Deep teal (sparingly)** (Analyze, PDF)
  - No bright “rainbow” accents (removed pink/violet/cyan).
- Add an **Admin Backdoor/Dashboard** to control runtime app settings (feature toggles, defaults, theme overrides) securely.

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
  - Forward-compat: deep-merge `features` in settings read so new flags (e.g. `ad`, `music_video`) backfill onto previously-saved docs.

**Frontend implementation**
- Routing:
  - `/admin` renders AdminLogin or AdminDashboard depending on admin token.
  - Admin token stored in `localStorage` as `bm_admin_token`.
- Admin UX:
  - Branding form (app_name, tagline, default_mode)
  - Feature toggle switches (includes `ad`, `music_video`)
  - Accent override inputs (HSL strings) with preview swatches
    - Now limited to 3 deep accents: `pop-lime`, `pop-red`, `pop-teal`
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

## 3) Next Actions
- No pending tasks from the latest requests — **Ad Gen + Music Video + deep palette** are shipped and verified.
- Optional future polish (only if requested):
  1. Add a structured brief form UI for Ad Gen (brand/product/audience/format/tone fields) and Music Video (title/artist/genre/BPM/lyrics/mood) instead of freeform-only.
  2. Add a lightweight in-app “Prompt Library” drawer that browses all prompt banks (Journal/Story/Ad/MV) rather than only random.
  3. Add AI video generation provider integration (if a provider becomes available via emergent integrations).

---

## 4) Success Criteria
- POC: all integrations succeed reliably.
- Core app: user can chat multi-turn, analyze, journal, write stories, **generate ads**, **design music videos**, upload image for vision, upload PDF for summary/Q&A, generate images via both providers, and transcribe audio.
- Auth: user accounts work; conversations persist; rename/delete works; data isolation enforced.
- UX: crisp, readable, high-contrast, low-clutter; Studio Switcher at top; clean Composer.
- Theme: black-and-white base + **tight deep accents** (lime/red/teal) + shimmering gold CTAs; no rainbow pops.
- Admin: admin can securely log in and update global settings via dashboard; settings persist in MongoDB and are readable by clients.
- Quality:
  - testing_agent_v3 **iteration_4**: 100% backend + 100% frontend (studio switcher + admin)
  - testing_agent_v3 **iteration_5**: 100% backend (24/24) + 100% frontend + 100% E2E (Ad Gen + Music Video + palette tightening)
