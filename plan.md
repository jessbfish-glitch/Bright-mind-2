# BrightMind (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities **for free** using **EMERGENT_LLM_KEY**.
- Provide a **personal AI suite** with multiple deeply integrated “Studios” and persistent project history.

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

### Phase 16 goal (now complete)
- Rebrand app to **“BrightMind · Uniquely You”**.
- Add **deep AI interpretations** for:
  - Natal **Star Chart**
  - **Spirit Quiz** profile (MBTI + archetypes + animal guide)

### New UX objective (Phase 17)
- Across standalone studio tools (Tarot, Astrology/Quiz, Songwriting, etc.), enable:
  1) **Editable output/canvas** (user can directly edit generated text)
  2) **Back-and-forth conversational refinement** inside the studio workspace (like chat), not only inside `/c/:convId`
  3) “Apply to canvas” workflow for assistant-proposed revisions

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
- Contextual suggestion chips (≥15) after relevant outputs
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
- Refactor dangerously large modules/components to reduce fragility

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
  - Star Chart tab: Deep AI interpretation card (markdown rendering)
  - Spirit Quiz tab: Deep AI rundown card (markdown rendering)
- Branding:
  - “BrightMind · Uniquely You” across UI
  - Updated app settings tagline (removed “Luxury AI”)
  - Geocoding reliability improved: cascading geocoder fallback (Nominatim → ArcGIS → Photon)

**Testing (manual + curl/python)**
- Verified:
  - chart compute + interpret returns rich, structured interpretation
  - quiz submit + interpret returns rich, structured profile rundown
  - UI renders interpretation content without crashes

---

### Phase 17 — (CURRENT) Editable Canvas + Back-and-Forth Chat in Standalone Studio Tools
**Goal:** Make studio outputs behave like living project documents: editable + refinable through chat.

#### 17.1 Product scope
Add a reusable UX block to studio pages:
- **Editable Canvas**
  - Markdown-rendered view
  - Toggle to Edit mode (Textarea)
  - Save/Cancel
  - Optional autosave later
- **Canvas Chat thread**
  - Shows user + assistant messages specifically for refining that canvas
  - A composer to send follow-up requests
- **Apply-to-canvas**
  - Assistant replies may contain an updated version
  - User can click “Apply to canvas” to replace/merge
  - (MVP) replace full canvas; (later) diff/merge

#### 17.2 Backend implementation
1) Add generic refine endpoint:
- `POST /api/studio/refine`
  - Body:
    - `kind`: one of `star_chart`, `spirit_quiz`, `tarot_pull`, `tarot_interpret`, `song_poetry`, `song_lyrics`
    - `canvas_text`: current canvas
    - `messages`: prior refine-thread messages (role/text)
    - `user_message`: new instruction
    - optional: `profile_context` injection toggle (future)
  - Returns:
    - `assistant_message`
    - optional `updated_canvas_text`

2) Add LLM wrapper in `llm_service.py`:
- `chat_studio_refine(session_id, kind, canvas_text, messages, user_message, model_key=None)`
- System prompt rules:
  - Preserve user’s existing content unless asked to rewrite
  - Provide edits as either:
    - a clear “Revised version” block (preferred)
    - or targeted patch notes
  - Keep interpretations **reflective/symbolic** for astrology/archetypes (not scientific fact)

3) Persistence (MVP):
- Start without DB persistence for refine threads (frontend state only)
- Then add optional persistence:
  - store per-studio canvas state in user profile or a `studio_projects` collection
  - (decide after MVP based on UX)

#### 17.3 Frontend implementation
1) New reusable component:
- `components/StudioCanvasChat.js`
  - Props:
    - `kind`
    - `initialCanvas`
    - `onCanvasChange`
  - Features:
    - Markdown display + edit toggle
    - Chat thread
    - Composer
    - Apply-to-canvas for assistant revisions

2) Wire into studios:
- Tarot Studio:
  - PullTab result canvas
  - InterpretTab result canvas
  - StarChartTab interpretation canvas
  - SpiritQuizTab interpretation canvas
- Songwriting Studio:
  - Poetry output canvas
  - Lyrics output canvas

3) Testing
- Backend:
  - Unit test `/api/studio/refine` for each `kind`
- Frontend:
  - Screenshot-based verification:
    - Edit → Save updates canvas
    - Follow-up message returns assistant response
    - Apply-to-canvas updates displayed text

---

### Phase 18 — Stability Pass (D)
**Goal:** Reduce fragility and close P1 tech-debt.

1) React stability
- Fix missing hook dependencies and effect patterns in:
  - `ChatPage.js`, `StudiosHome.js`, `StudioPage.js` (and any new files introduced)

2) Security
- Replace insecure `localStorage` usage for sensitive auth where present:
  - Move tokens to httpOnly cookies or a safer storage strategy (as supported by current auth flow)
- Replace any `os.system()` usage with `subprocess.run()` in tests/scripts

3) Refactor high-complexity modules
- Break down:
  - `/app/backend/server.py` (~2000 lines)
  - `/app/backend/llm_service.py` (~1200 lines)
  - `/app/frontend/src/pages/TarotStudio.js` (~1000+ lines)
  - `/app/frontend/src/components/Composer.js`
- Target outcome:
  - smaller helpers
  - clearer boundaries
  - fewer regressions during future feature work

4) Testing
- Backend smoke tests + targeted unit tests
- Frontend screenshot pass for critical studios

---

### Phase 19 — AI-Narrated Chart Audio (C)
**Goal:** Add voice playback for deep Star Chart + Spirit Quiz interpretations.

Options:
- (Preferred) server-side TTS endpoint returning audio URL/blob
- UI: play/pause controls in interpretation cards

Implementation:
- Backend:
  - `POST /api/astro/chart/tts`
  - `POST /api/astro/quiz/tts`
- Frontend:
  - audio player UI embedded in Star Chart + Spirit Quiz interpretation canvases

---

## 3) Next Actions (Updated order: A → D → C)
1) **Phase 17:** Build `StudioCanvasChat` + `/api/studio/refine` and wire into Tarot + Songwriting + Astro/Quiz interpretation canvases.
2) **Phase 18:** Stability pass (hooks, security, refactors).
3) **Phase 19:** AI-narrated chart audio (TTS playback).
4) fal.ai integration (still paused until `FAL_KEY` provided).

---

## 4) Success Criteria
- The app remains a free-to-use, multi-studio ChatGPT replacement with persistent history.

### Phase 16 success (achieved)
- Branding: BrightMind · Uniquely You
- Deep interpretations available and rendered for Star Chart + Spirit Quiz
- Geocoding reliably works for common city inputs

### Phase 17 success
- In Tarot/Star Chart/Spirit Quiz/Songwriting outputs, user can:
  - edit the generated text directly
  - chat back-and-forth to refine it
  - apply assistant revisions to the canvas

### Phase 18 success
- Reduced security risk (no sensitive auth in localStorage)
- Cleaner, safer React hooks
- Reduced file/module bloat with clear refactors

### Phase 19 success
- One-click narration for chart/quiz deep interpretations with smooth playback

### Testing targets
- Prior:
  - Iteration 8: 46/46 passed
  - Iteration 9: 37/37 passed
- Next:
  - Iteration 10: Phase 16 verification complete + Phase 17 MVP tests + screenshots
