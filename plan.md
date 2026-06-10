# Emergent AI (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities **for free** using **EMERGENT_LLM_KEY**.
- Core modes:
  - **Chat** (multi-turn)
  - **Analyze** (psychological/relationship breakdowns)
  - **Journal** (reflect + dictation + attachments)
  - **Story** (fiction/memoir with illustration prompts)
  - **Image Gen** (OpenAI gpt-image-1 + Gemini Nano Banana)
  - **Vision** (image upload → analysis)
  - **PDF** (upload → summarize/Q&A)
  - **Audio transcription** via `faster-whisper` (multilingual)
- Persist users + all conversations/generations with email/password auth (JWT) and MongoDB.
- **Crisp black-and-white UI** with **vibrant per-mode accents**; **gold reserved only for shimmer + key CTAs**.
- ADHD-friendly UX: high contrast, clear hierarchy, large touch targets, focus mode, minimal clutter.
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
2. As a user, I can switch modes: Chat / Analyze / Journal / Story / Vision / PDF / Image Gen.
3. As a user, I can paste code or ask for code and see it rendered with syntax highlighting + copy.
4. As a user, I can generate an image and view/download it.
5. As a user, I can use voice input and/or upload audio for transcription.
6. As a mobile user, the UI adapts (collapsible sidebar, big buttons) and feels smooth.

**Backend (FastAPI)**
- Create endpoints (expanded beyond original Phase-2 plan):
  - `POST /api/chat`
  - `POST /api/chat/analyze`
  - `POST /api/chat/journal`
  - `POST /api/chat/story`
  - `POST /api/vision`
  - `POST /api/pdf`
  - `POST /api/image` (provider switch)
  - `POST /api/transcribe` (faster-whisper)
- Store conversation memory in MongoDB by `conversation_id` (server-side), append user/assistant messages.
- Add file size limits + MIME validation.

**Frontend (React)**
- Layout: sidebar + TopBar + message thread + bottom Composer.
- Mode switching and mode-specific UX.
- Markdown rendering + syntax highlighting + copy buttons.
- Image cards with download; PDF upload panel with summary/Q&A.
- ADHD-friendly polish: focus mode toggle, clear spacing, large inputs, dyslexia-friendly font toggle.

**Status**: ✅ Completed earlier; later iterations expanded the modes to include Analyze/Journal/Story + audio transcription + sharing/export.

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

### Phase 4 — UX overhaul (Studio Switcher) + Theme refresh (Crisp B&W + vibrant pops)
**Goal:** remove bottom-cluttered mode navigation; make modes visually distinct and easy to recognize; refresh theme per latest preference.

**Deliverables**
- **Studio Switcher (ChatGPT-style):** Move mode selector to a top row under TopBar; keep bottom Composer clean.
- **Mode-specific accents:** Each mode has a distinct vibrant color; gold is reserved for shimmer + CTAs.

**Implementation**
- Frontend:
  - Create `ModeSwitcher` component with colorful mode pills + contextual controls.
  - Refactor `Composer` to remove tabs; keep attach/mic/audio/send only.
  - Wire `ModeSwitcher` into `ChatPage` and hook “Get a prompt” to `PromptsAPI`.
- Theme:
  - Rewrite `index.css` neutral palette to grayscale (remove tan/champagne/cream).
  - Add CSS vars: `--pop-pink`, `--pop-red`, `--pop-violet`, `--pop-lime`, `--pop-cyan`.
  - Update `modes.js`, `TopBar` badge colors, and `EmptyState` suggestion accents.
  - Update `bm-hero-glow` gradients to remove bronze/champagne.
  - Add `bm-sparkle` utility; update print rules to hide the ModeSwitcher.

**Status**: ✅ Completed this turn and visually verified via screenshots.

---

### Phase 5 — Admin Backdoor / Dashboard (IN PROGRESS)
**Goal:** allow secure admin access to control runtime app settings (defaults and feature toggles) without redeploying.

**Admin credentials (user-provided)**
- Username: `brightmindisme`
- Password: `YouDontKnowMe123!`

> Note: Credentials should be stored as env vars + hashed server-side; never committed to source.

**User stories**
1. As an admin, I can log in to an admin-only area.
2. As an admin, I can view and update global settings:
   - app name + tagline
   - default mode for new chats
   - feature toggles: image gen, audio, share links
   - (deferred) accent overrides per mode
3. As a regular user, I automatically receive the latest global settings.

**Backend (FastAPI) steps**
- Config:
  - Add `.env` entries: `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `ADMIN_JWT_SECRET` (or reuse existing JWT secret with a separate claim).
- Auth:
  - `POST /api/admin/login` → returns **admin JWT**.
  - Middleware/dependency: `require_admin()` validates JWT + admin claim.
- Settings storage:
  - MongoDB collection `app_settings` with a single document `{ _id: "global", ... }`.
  - `GET /api/admin/settings` (admin-only)
  - `PUT /api/admin/settings` (admin-only)
  - `GET /api/settings` (public read) to serve non-sensitive settings to clients.

**Frontend steps**
- Routes:
  - `/admin` → AdminLoginPage (if not authed)
  - `/admin/dashboard` → settings UI
- State:
  - Add `AppSettingsContext`:
    - loads `GET /api/settings` on boot
    - provides flags to the rest of the app
- Integration:
  - Gate UI surfaces (deferred until confirmed): hide Image/Vision/PDF/Audio/Share where disabled.
  - (Deferred) Apply runtime accent overrides by writing CSS vars at runtime.

**Exit criteria**
- Admin can login and persist session.
- Admin can update settings; non-admin clients see changes after refresh.

**Status**: 🔄 In progress (next major task).

---

## 3) Next Actions
1. **Admin backdoor (backend):** implement `/api/admin/login` + settings CRUD with MongoDB `app_settings` and admin JWT validation.
2. **Admin backdoor (frontend):** add `/admin` login + dashboard pages, plus `AppSettingsContext` that loads `/api/settings`.
3. (Optional, confirm before implementing) feature gating across the app based on admin toggles.
4. (Optional, confirm before implementing) runtime CSS variable overrides for mode accents via admin settings.
5. Run frontend + backend verification with the testing agent + screenshots.

---

## 4) Success Criteria
- POC: all integrations succeed reliably.
- Core app: user can chat multi-turn, analyze, journal, write stories, upload image for vision, upload PDF for summary/Q&A, generate images via both providers, and transcribe audio.
- Auth: user accounts work; conversations persist; rename/delete works; data isolation enforced.
- UX: crisp, readable, high-contrast, low-clutter; Studio Switcher at top; clean Composer.
- Theme: black-and-white base + vibrant per-mode pops; gold used only as shimmer/CTA.
- Admin: admin can securely log in and update global settings via dashboard; settings persist in MongoDB and are readable by clients.
