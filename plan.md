# Emergent AI (Personal ChatGPT Replacement) — plan.md

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities **for free** using **EMERGENT_LLM_KEY**.
- Core modes: chat w/ memory, code (markdown + syntax highlight), **image gen** (OpenAI gpt-image-1 + Gemini Nano Banana), **vision** (image upload → analysis), **PDF** (upload → summarize/Q&A), **voice input** (Web Speech API).
- Persist users + all conversations/generations with email/password auth (JWT) and MongoDB.
- Bold gradient, **ADHD-friendly UX**: high contrast, clear hierarchy, large touch targets, focus mode, minimal clutter.

---

## 2) Implementation Steps

### Phase 1 — Core POC (must pass before app build)
**Goal:** prove all 5 integrations work end-to-end in isolation.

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
  - PDF: use a sample PDF file → `UserMessage(file_contents=[FileContentWithMimeType("application/pdf", path)])`.
  - OpenAI image gen: `OpenAIImageGeneration.generate_images(..., model="gpt-image-1")` → write png.
  - Gemini Nano Banana: `LlmChat(...).with_model("gemini","gemini-3.1-flash-image-preview").with_params(modalities=["image","text"])` → `send_message_multimodal_response` → decode + save.
- Run with long timeouts; verify outputs exist + responses are non-empty.
- **Fix until green** (handle model availability, MIME issues, base64 handling; avoid logging full base64).
- Quick best-practices lookup (web search) on: safe file upload limits + storing conversation history schema for chat apps.

**Exit criteria**: all 5 checks pass locally 3 times in a row.

---

### Phase 2 — V1 App Development (core experience, no auth yet)
**Goal:** build the working product shell around the proven core; keep scope MVP.

**V1 user stories**
1. As a user, I can start a new chat and have multi-turn conversation with context.
2. As a user, I can switch modes: Chat / Vision / PDF / Image Gen.
3. As a user, I can paste code or ask for code and see it rendered with syntax highlighting + copy.
4. As a user, I can generate an image and view/download it.
5. As a user, I can use voice input to fill the prompt box.
6. As a mobile user, the UI adapts (collapsible sidebar, big buttons) and feels smooth.

**Backend (FastAPI)**
- Create minimal endpoints (no auth yet):
  - `POST /api/chat` (session_id, model, messages[]) → assistant text
  - `POST /api/vision` (image multipart + prompt) → text
  - `POST /api/pdf` (pdf multipart + prompt) → text
  - `POST /api/image/openai` (prompt) → image_base64
  - `POST /api/image/gemini` (prompt, optional reference image) → image_base64
- Keep conversation memory in MongoDB by `session_id` (server-side), append user/assistant messages.
- Add basic file size limits + MIME validation.

**Frontend (React)**
- Layout: gradient header + left sidebar (sessions) + main panel.
- Main panel: mode tabs, message list, composer (text + attachments + mic), model picker.
- Render assistant output with `react-markdown` + `react-syntax-highlighter` + copy buttons.
- Image cards with download; PDF upload panel with summary/Q&A.
- ADHD-friendly polish: focus mode toggle (reduces sidebar/ornament), clear spacing, large inputs, dyslexia-friendly font toggle.

**Testing (end of Phase 2)**
- Run 1 E2E round: chat multi-turn, vision analysis, pdf summary, image gen both providers, voice input.
- Fix broken flows and any UX blockers.

---

### Phase 3 — Auth + Persistence (email/password) + Conversation management
**Goal:** add accounts and full history while preserving Phase-2 UX.

**Auth user stories**
1. As a new user, I can sign up with email/password.
2. As a returning user, I can log in and stay logged in.
3. As a user, I can see my past conversations and open them.
4. As a user, I can rename or delete a conversation.
5. As a user, my data is isolated to my account.

**Steps**
- Backend:
  - Users collection (email unique, bcrypt hash).
  - JWT access token (and refresh if needed).
  - Secure routes: sessions CRUD + message history per user.
- Frontend:
  - Auth pages (sign up / log in), token storage, guarded routes.
  - Sidebar: session list w/ rename/delete/new.
- Data model: `users`, `sessions`, `messages`, `generations` (images).
- Testing: full authenticated E2E (sign up → create chats → reopen → delete/rename).

---

### Phase 4 — Polish, reliability, and UX upgrades
**User stories**
1. As an ADHD user, I can enable “Focus Mode” to minimize distractions.
2. As a user, I can search conversations by title/content.
3. As a user, I can export a chat (markdown/json).
4. As a user, I can manage file/image limits with clear errors.
5. As a user, the app feels fast (loading states, optimistic UI).

**Steps**
- Add robust loading/error states and retries for image gen.
- Improve prompts/system messages per mode; add per-session model selection.
- Optional: streaming responses (SSE) if supported; otherwise “streaming-feel” typing.
- Performance: pagination/virtualization for long chats.

---

## 3) Next Actions
1. Create and run `test_core.py` for the 5 required integrations (text, vision, pdf, openai image, gemini image).
2. Iterate until POC exit criteria pass.
3. Build Phase-2 V1 app shell (no auth) with the 5 endpoints + responsive ADHD-friendly UI.
4. Run E2E test pass and fix.
5. Add Phase-3 auth + persistent history + session management; retest.

---

## 4) Success Criteria
- POC: all 5 integrations succeed reliably (3 consecutive runs).
- V1: user can chat multi-turn, upload image for analysis, upload PDF for summary/Q&A, generate images via both providers, and use voice input on mobile/desktop.
- Auth phase: user accounts work; conversations persist; rename/delete works; data isolation enforced.
- UX: readable, high-contrast, low-clutter, touch-friendly, focus mode available.
