# BrightMind (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities using **EMERGENT_LLM_KEY** (text/vision) while keeping the product easy to use on phone + computer.
- Provide a **personal AI suite** with multiple deeply integrated “Studios” and persistent project history.
- Ensure outputs across the suite behave like **living documents**: editable, refinable, and narratable.

### Core capabilities (Studios)
- **Chat** (multi-turn)
- **Analyze** (psychological/relationship breakdowns; Vision OCR via image paste/upload)
- **Journal** (reflect + dictation + attachments)
- **Story/Memoir** (longform writing with illustration prompts; cast/continuity tooling)
- **Ad Studio** (structured ad/campaign generator)
- **Music Video Studio** (treatments + timed shot lists + promptable visuals)
- **Imagine Studio** (image generation)
- **PDF** (upload → summarize/Q&A)
- **Tarot Studio** (Learn, Pull, Interpret + **Star Chart** + **Spirit Quiz**)
- **Songwriting Studio** (Poetry + Lyrics + transformations)

### Phase 16 goal (complete)
- Rebrand app to **“BrightMind · Uniquely You”**.
- Add **deep AI interpretations** for:
  - Natal **Star Chart**
  - **Spirit Quiz** profile (MBTI + archetypes + animal guide)

### New UX objective (Phase 17) (complete)
Across studio tools, enable:
1) **Editable output/canvas** (user can edit generated text)
2) **Back-and-forth conversational refinement** inside the studio workspace (chat thread)
3) **“Apply to canvas”** workflow for assistant-proposed revisions

### Security objective (Phase 18.1) (complete)
- Remove sensitive auth tokens from `localStorage` and move sessions to **httpOnly cookies**.

### Refactor objective (Phase 18.2) (complete, selectively)
- Reduce fragility by splitting the highest-risk giant frontend file and extracting new backend logic.

### Audio objective (Phase 19) (complete)
- Add **free, zero-key** voice playback for interpretation canvases using browser-native **speechSynthesis**.

### IA / Navigation (current)
- **Studios-first UX:** the app is organized into top-level Studios (each with its own prompt page + project history), with project chats remaining at `/c/:convId`.
  - Chat Studio
  - Writing Studio (Journal, Fiction, Memoir)
  - Ad Studio
  - Music Video Studio
  - Analysis Studio (Conversations/Analyze, Images/Vision, Documents/PDF)
  - Imagine Studio
  - Tarot Studio (includes Star Chart + Spirit Quiz)
  - Songwriting Studio

### Theme goal
- Crisp black-and-white foundation
- **Shimmering gold reserved for CTAs and headline surfaces**
- Tight deep accent palette:
  - Deep lime (Journal, Vision)
  - Deep red (Story, Ad, Music Video)
  - Deep teal (Analyze, PDF)
  - Gold shimmer (Chat, Imagine)
  - Tarot stays within gold shimmer + subtle deep red

### Admin goal
- Admin Backdoor/Dashboard to control runtime app settings (feature toggles, defaults, theme overrides) securely.

### Creative-flow superpowers
- Contextual suggestion chips (≥15)
- Prompt Library drawer
- Mode-specific history
- Inline edit / revise flow
- Rename-throughout
- Structured brief forms (Ad, Music Video)

### Novel-writing continuity / world memory
- Character Sheet system + relationships
- Continuity dashboard
- Scene scope filtering

### Quality & security objectives
- Remove hardcoded secrets from tests
- Reduce stale closure / effect bugs (React hook deps)
- Fix insecure storage patterns (move sensitive auth out of localStorage)
- Refactor dangerously large modules/components to reduce fragility (selective, high ROI)

---

## 2) Implementation Steps

### Phase 1 — Core POC
**Status:** ✅ Completed earlier.

---

### Phase 2 — V1 App Development
**Status:** ✅ Completed earlier.

---

### Phase 3 — Auth + Persistence + Conversation management
**Status:** ✅ Completed earlier.

---

### Phase 4 — UX overhaul (Studio Switcher) + Theme refresh
**Status:** ✅ Completed and verified.

---

### Phase 5 — Admin Backdoor / Dashboard
**Status:** ✅ Completed and verified.

---

### Phase 6 — Creative Flow Expansion
**Status:** ✅ Completed and verified.

---

### Phase 7 — Studios IA Refactor
**Status:** ✅ Completed and verified visually.

---

### Phase 8 — Character Sheets (Cast + Relationships)
**Status:** ✅ Completed and verified.

---

### Phase 9 — Extract Cast from Draft + Critical Security/Stability Fixes
**Status:** ✅ Completed (Iteration 8).

---

### Phase 10 — Story Continuity Dashboard
**Status:** ✅ Completed (Iteration 9).

---

### Phase 11 — Scene-by-Scene Cast Scope Filtering
**Status:** ✅ Completed (Iteration 9).

---

### Phase 12–15 — Tarot Studio + Analyze v2 + Songwriting Studio + Astro expansions
**Status:** ✅ Completed earlier.

Delivered:
- Tarot Studio (Learn/Pull/Interpret)
- Analyze v2 with multi-image paste/upload OCR + follow-up
- Songwriting Studio (Poetry + Lyrics + transformations)
- Star Chart (Swiss Ephemeris) + Spirit Quiz saved to profile

---

### Phase 16 — Rebrand + Deep AI Interpretations (Star Chart + Spirit Quiz)
**Status:** ✅ Completed and verified in Preview

**Delivered scope**
- Backend endpoints:
  - `POST /api/astro/chart/interpret`
  - `POST /api/astro/quiz/interpret`
- Frontend:
  - Star Chart tab: Deep AI interpretation (markdown rendering)
  - Spirit Quiz tab: Deep AI rundown (markdown rendering)
- Branding:
  - “BrightMind · Uniquely You” across UI
  - Settings tagline updated to **Uniquely You**
- Reliability:
  - Geocoding improved: cascading geocoder fallback (**Nominatim → ArcGIS → Photon**) to avoid Nominatim 429 rate-limits

**Testing (manual + curl/python)**
- Verified:
  - chart compute + interpret returns rich, structured interpretation
  - quiz submit + interpret returns rich, structured profile rundown
  - UI renders interpretation content without crashes

---

### Phase 17 — Editable Canvas + Back-and-Forth Chat in Standalone Studio Tools
**Status:** ✅ Shipped and verified end-to-end

**Goal:** Make studio outputs behave like living project documents: editable + refinable through chat.

#### 17.1 Product scope (Delivered)
Reusable UX block:
- **Editable Canvas**
  - Markdown view
  - Toggle to Edit mode (Textarea)
  - Save/Cancel
- **Canvas Chat thread**
  - User + assistant messages dedicated to refining the canvas
  - Composer to send follow-ups
- **Apply-to-canvas**
  - Assistant may propose a revised full canvas
  - User can click **Apply to canvas** to accept

#### 17.2 Backend implementation (Delivered)
- `POST /api/studio/refine`
  - Body:
    - `kind`
    - `canvas_text`
    - `messages` (role/text)
    - `user_message`
    - `session_id` (optional)
  - Returns:
    - `assistant_message`
    - optional `updated_canvas`

- LLM wrapper prompt rules:
  - Preserve user content unless asked to rewrite
  - Provide rewrites as full ` ```canvas ... ``` ` blocks
  - Astrology/archetypes/tarot framed as **reflective/symbolic**, not scientific fact

#### 17.3 Frontend implementation (Delivered)
- `components/StudioCanvasChat.js`
- Wired into:
  - Star Chart deep interpretation canvas
  - Spirit Quiz deep rundown canvas

**Note on “all studios” editing:**
- Many studios already route into `/c/:convId` after generating, which already supports multi-turn chat + message editing.
- Phase 17 specifically closed the gap for Star Chart + Spirit Quiz, which previously weren’t conversational.

---

### Phase 18 — Stability Pass (D)
**Status:** ✅ Shipped (18.1 + 18.2 selective)

#### 18.1 Security hardening — cookie auth migration (Delivered)
- Backend:
  - Auth now sets **httpOnly** cookie `bm_session` on login/signup
  - `POST /api/auth/logout` clears cookie
  - `get_current_user` accepts cookie first, then Bearer header (legacy compatibility)
  - CORS `allow_credentials=True`
- Frontend:
  - Axios `withCredentials: true`
  - Removed storing `bm_token` in localStorage
  - Kept `bm_user` in localStorage for non-sensitive UX caching
  - Downloads now use `credentials: 'include'`
- Verification:
  - Login sets cookie
  - Authenticated routes work via cookie only
  - Logout clears cookie → `/auth/me` returns 401

#### 18.2 Refactor high-complexity modules (Delivered, high ROI scope)
- Frontend:
  - `TarotStudio.js` split into modular tab files:
    - `pages/tarot/LearnTab.js`
    - `pages/tarot/PullTab.js`
    - `pages/tarot/InterpretTab.js`
    - `pages/tarot/StarChartTab.js`
    - `pages/tarot/SpiritQuizTab.js`
    - `pages/tarot/voices.js`
- Backend:
  - Extracted Phase 17 studio refinement logic to `llm_studio.py` and re-exported from `llm_service.py`
- Stability/perf quick wins:
  - Fixed `Markdown.js` unstable nested component definitions
  - Replaced `os.system()` with `subprocess.run()` in backend tests

**Deferred (explicit):**
- Refactor `server.py` into routers (high risk, low user value; no bugs from size reported)

---

### Phase 19 — AI-Narrated Chart Audio (C)
**Status:** ✅ Shipped (browser-native TTS)

**Delivered scope**
- Free, zero-key narration using browser-native `speechSynthesis`
- Added:
  - `hooks/useSpeech.js` (markdown stripping + text chunking + voice/rate persistence)
  - `components/SpeechControls.js` (Read aloud + voice picker + speed slider)
- Wired into:
  - `StudioCanvasChat` so **any canvas** can be read aloud (Star Chart + Spirit Quiz immediately benefit)

**Notes / limitations**
- Voice quality varies by device/OS.
- Premium TTS (OpenAI/ElevenLabs) can be added later if desired.

---

## 3) Next Actions (Updated)

### Immediate (P1)
1) **Profile auto-injection** (Upcoming Task):
   - Inject saved profile context (Star Chart + Spirit Quiz archetype/animal guide) into:
     - Tarot readings
     - Journal prompts
     - Story prompts
   - Goal: make all outputs feel uniquely personalized by default.

### Near-term (P1/P2)
2) **Visual Star Chart wheel (SVG)** (user previously deferred; still pending)
3) **Optional premium TTS upgrade** (OpenAI/ElevenLabs) if voice quality needs improvement

### Blocked
4) **fal.ai** integration for Music Video / Ad generator (requires user API key)

---

## 4) Success Criteria
- The app remains a multi-studio ChatGPT replacement with persistent history.

### Phase 16 success (achieved)
- Branding: BrightMind · Uniquely You
- Deep interpretations available and rendered for Star Chart + Spirit Quiz
- Geocoding reliably works for common city inputs

### Phase 17 success (achieved)
- Star Chart + Spirit Quiz outputs are:
  - editable
  - refinable through chat
  - support apply-to-canvas revisions

### Phase 18 success (achieved)
- Reduced security risk (no sensitive auth tokens stored in localStorage)
- Modular Tarot Studio code structure (reduced fragility)

### Phase 19 success (achieved)
- One-click narration for canvases with play/pause/stop + voice + speed controls

### Testing targets
- Prior:
  - Iteration 8: 46/46 passed
  - Iteration 9: 37/37 passed
- Current:
  - Iteration 10: Phase 16–19 shipped and verified (manual + curl/python + screenshots)
