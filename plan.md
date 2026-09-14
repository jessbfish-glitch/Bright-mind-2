# BrightMind (Personal ChatGPT Replacement) — plan.md (Updated)

## 1) Objectives
- Ship a responsive web app (mobile + desktop) that replicates core ChatGPT-like capabilities using **EMERGENT_LLM_KEY** (text/vision + hosted STT) while keeping the product easy to use on phone + computer.
- Provide a **personal AI suite** with multiple deeply integrated “Studios” and persistent project history.
- Ensure outputs across the suite behave like **living documents**: editable, refinable, and narratable.
- Maintain **production reliability** (clean boot, correct CORS/cookie behavior, health probes) so deployments don’t fail silently.
- Enable **real monetization** via Stripe subscription paywall (trial → subscription lifecycle) in production.
- Provide an **owner/operator monetization cockpit**: earnings visibility, promo codes, self-serve billing, and growth levers (referrals + revenue chart).
- Ensure **deployment readiness** under Emergent production constraints (resource limits, dependency install stability, bounded queries, safe env defaults).
- **Phase 30 UX objective:** Make navigation studio-first (easy “Back to Studios”), preserve records per studio (Library), and improve onboarding and mobile installability.
- **Phase 31 Speech objective:** Add **cross-browser live dictation** (talk-to-type) using Emergent-managed Whisper — accurate STT without relying on Chrome-only `SpeechRecognition`.
- **Phase 32 Reliability objective:** Prevent cross-studio misrouting by ensuring a conversation’s studio context cannot be accidentally changed mid-thread.
- **Phase 33 Writing product objective (new):** Add a **Book Builder workspace** inside Writing Studio to combine multiple writing inputs (journal entries, memoir/story pieces, new articles, and freeform pasted sections) into a single manuscript, with AI stitching/refinement and **illustration that can happen during writing** or at finalization.
- **Onboarding clarity objective (expanded):** Reduce first-time confusion by:
  - eliminating the “prompt library / click Blank” gate,
  - adding a first-time welcome surface,
  - keeping prompts available as an optional, closable panel inside chats.

### Core capabilities (Studios)
- **Chat** (multi-turn)
- **Analyze** (psychological/relationship breakdowns; Vision OCR via image paste/upload)
- **Journal** (reflect + dictation + attachments)
- **Story/Memoir/Article** (longform writing with illustration prompts; cast/continuity tooling)
- **Ad Studio** (structured ad/campaign generator)
- **Music Video Studio** (treatments + timed shot lists + promptable visuals)
- **Imagine Studio** (image generation)
- **PDF** (upload → summarize/Q&A)
- **Tarot Studio** (Learn, Pull, Interpret + **Star Chart** + **Spirit Quiz**)
- **Songwriting Studio** (Poetry + Lyrics + transformations + **Notation Studio (credit-gated)**)
- **Animal Kingdom** (Pets · Wildlife · Community)
- **Shopping** (Products · My Skin · Compare)
- **Self Improvement** (Overall Perspective · Red Flags · Daily Encouragement · Better Me · Resources · Career Paths · Growth Timeline)
- **Reminders & Schedule** (Quick Add · Today · Upcoming · Calendar · Push Alarms)

### Phase 16 goal (complete)
- Rebrand app to **“BrightMind · Uniquely You”**.
- Add deep custom interpretations for:
  - Natal **Star Chart**
  - **Spirit Quiz** profile (MBTI + archetypes + animal guide)

### Phase 17 goal (complete)
Across studio tools, enable:
1) **Editable output/canvas** (user can edit generated text)
2) **Back-and-forth conversational refinement** inside the studio workspace (chat thread)
3) **“Apply to canvas”** workflow for assistant-proposed revisions

### Security objective (Phase 18.1) (complete)
- Remove sensitive auth tokens from `localStorage` and move sessions to **httpOnly cookies**.

### Refactor objective (Phase 18.2) (complete, selectively)
- Reduce fragility by splitting the highest-risk giant frontend file and extracting new backend logic.

### Audio objective (Phase 19) (complete)
- Add free, zero-key voice playback for interpretation canvases using browser-native **speechSynthesis**.

### Production reliability objective (Phase 20) (complete in code; requires user redeploy)
- Ensure the backend reliably boots in production and is observable via health endpoints.
- Ensure cookie auth works under CORS rules in production browsers.

### Monetization objective (Phase 21) — Stripe Live Payments (complete in code/preview; requires user redeploy)
- Run paywall in Stripe Live mode.
- Ensure live checkout + subscription lifecycle events update user subscription state.
- Ensure admin + honored guest correctly bypass paywall (no lockout regressions).

### Monetization suite objective (Phase 22) (complete in code/preview; requires user redeploy)
- Owner/admin earnings dashboard.
- Promo code creation inside admin cockpit.
- End-user billing page.
- Stripe integration stability under **stripe-python v15**.

### Growth suite objective (Phase 23) (complete in code/preview; requires user redeploy)
- Admin revenue chart.
- Referral rewards.
- Subscription-state correctness.

### Self Improvement objective (Phase 24) (complete in code/preview; requires user redeploy)
- Self Improvement Studio rooms + aggregation, guardrails + caching.

### Animal Kingdom objective (Phase 24b) (complete in code/preview; requires user redeploy)
- Expanded Pets page with curated dog resources + tips + CTA.

### Reminders objective (Phase 25) (complete in code/preview; requires user redeploy)
- ADHD-friendly scheduling with quick add + calendar + repeats.
- Real push notifications via VAPID.

### Self Improvement expansion objective (Phase 26) (complete in code/preview; requires user redeploy)
- Career Paths room.
- Growth Timeline backed by snapshots.

### Phase 27 — Notation Studio + Credits objective (complete in code/preview)
- Embedded static notation composer via iframe.
- Credits currency and gating.

### Phase 28 — Quality Pass + Personalized Readings Consistency (complete in code/preview)
- Hook dependency + localStorage audit.
- Personalized Readings injection across studios.

### Phase 29 — Deployment Readiness Fixes (P0) (complete in code/preview; requires user redeploy)
- ENV typo fix for DB name.
- Hosted STT (Whisper) for safe pods.
- Bounded query limits.

### Phase 30 — Navigation / Library / Onboarding / PWA UX Overhaul (P0)
**Status:** ✅ Completed in code + verified in Preview via screenshots.

### Phase 31 — Live Dictation (Emergent-managed Whisper) (P0)
**Status:** ✅ Completed in code + verified via curl + Playwright screenshots.

### Phase 32 — Critical UX + Writing Expansion Backlog (Current)
**Status:** 🚧 In progress.

Completed in Phase 32 so far
1) **P0 — Fix image generation vs analysis routing bug** ✅
   - **Root cause:** `ModeSwitcher` exposed **all global modes** as clickable pills inside every conversation, regardless of which studio owned that thread.
   - **Fix:** Lock mode pills to the conversation’s owning studio.
     - `ChatPage.js` computes `lockedStudio`/`allowedModes` via `studioForMode(activeConv?.mode)`.
     - `ModeSwitcher.js` filters visible pills to only the conversation’s studio siblings.
     - Adds a lock hint explaining why other pills are hidden.
     - New/unsaved chats (`activeId=null`) remain unrestricted.
   - **Verified:** end-to-end image generation succeeded; screenshots (desktop+mobile).
   - **Testing:** `/app/test_reports/iteration_22.json` — 100% pass.

2) **P0 — Cross-browser live dictation in Composer** ✅
   - Replaced browser-only `SpeechRecognition` with MediaRecorder chunking + `/api/transcribe` (Emergent-managed Whisper).
   - Added `save_memo` flag so dictation chunks don’t spam Saved Voice Memos.
   - **Testing:** `/app/test_reports/iteration_21.json`.

3) **P0 — Remove forced “prompt library / click Blank” gate** ✅
   - Goal: make studios immediately usable (type right away), while keeping prompts/projects accessible as **closable tabs/drawers** inside chats.
   - **Implementation:**
     - New helper: `frontend/src/lib/startProject.js` creates a conversation + navigates straight to `/c/:id` (also seeds mode/genre via sessionStorage).
     - `frontend/src/pages/StudioPage.js` rewritten as a lean auto-redirect for single-mode studios (Chat/Ad/MusicVideo/Imagine and any studio without a dedicated home).
     - `WritingHome.js` doors (Journal/Fiction/Memoir) now start a project directly; Poetry remains bespoke.
     - `AnalysisHome.js` doors (Analyze/Vision/PDF) now start a project directly; People remains bespoke.
     - `WritingSubPages.js` and `AnalysisSubPages.js` converted to safety-net auto-redirects for old/bookmarked URLs.
     - `StudioPromptsAndProjects.js` now unused/orphaned (left in place, harmless).
   - **Verified:** Playwright desktop+mobile, no overflow.
   - **Testing:** `/app/test_reports/iteration_23.json` — 100% pass.

4) **P0 — First-time Welcome/Intro Modal** ✅
   - New component: `frontend/src/components/WelcomeModal.js`.
   - Wired into `StudiosHome.js`.
   - Shows once using localStorage flag `bm_welcome_seen`.
   - 4 starter shortcuts: Chat / Imagine / Analyze / Journal.
   - Verified desktop+mobile via screenshots.

---

## 2) Implementation Steps

### Phase 1 — Core POC
**Status:** ✅ Completed earlier.

### Phase 2 — V1 App Development
**Status:** ✅ Completed earlier.

### Phase 3 — Auth + Persistence + Conversation management
**Status:** ✅ Completed earlier.

### Phase 4 — UX overhaul (Studio Switcher) + Theme refresh
**Status:** ✅ Completed earlier.

### Phase 5 — Admin Backdoor / Dashboard
**Status:** ✅ Completed earlier.

### Phase 6 — Creative Flow Expansion
**Status:** ✅ Completed earlier.

### Phase 7 — Studios IA Refactor
**Status:** ✅ Completed earlier.

### Phase 8 — Character Sheets (Cast + Relationships)
**Status:** ✅ Completed earlier.

### Phase 9–15 — Major studio expansions
**Status:** ✅ Completed earlier.

### Phase 16–31 — Rebrand, UX, Monetization, STT, Navigation
**Status:** ✅ Completed in code/preview; production redeploy still required.

### Phase 32 — Current work (updated scope)

#### Phase 32.A (Quick wins for confusion/friction)
**Status:** ✅ Complete.
- A1) Studio entry friction fix (skip prompt-library gate)
- A2) Welcome modal onboarding

#### Phase 32.B (Large feature — Writing Studio expansion: Articles + Book Builder)
**Status:** 🚧 Next.

B1) **Add “Article” writing genre (P1)**
- Goal: support articles as a first-class longform writing type alongside Fiction + Memoir, and as a source input to Book Builder.
- Direction: **use the existing `/story` endpoint** + the existing `storyGenre` mechanism (add a 3rd value: `article`). Not a new top-level mode.
- Backend changes:
  - `llm_service.py`:
    - Extend `chat_story(..., genre=...)` to handle `genre == 'article'` with its own instruction branch (tone: clear, structured, factual, no invented details, citations/links optional).
    - Add `ARTICLE_PROMPTS` bank.
  - `server.py`:
    - `/prompts/{kind}` should support `kind='article'` (or reuse existing story prompt mechanism with a new kind).
- Frontend changes:
  - `ModeSwitcher.js`: upgrade genre toggle from 2-way (Fiction/Memoir) to 3-way (Fiction/Memoir/Article).
  - `ChatPage.js`: ensure `storyGenre` accepts `'article'` and seeds correctly from `sessionStorage`.
  - `studios.js`: add new Writing subMode entry `{ key:'article', mode:'story', genre:'article', ... }` so Writing doors can create article projects.
  - `studio-themes.js`: add theme slug `story/article` (palette TBD; avoid cliches).
  - `WritingHome.js`: add an “Article” door OR incorporate into existing 3-door layout (decision: likely add a 5th door or swap layout to 2 rows on desktop).
- Tests:
  - Can start an Article project from Writing Home.
  - Article prompts load from prompt drawer.
  - Article guidance differs from memoir/fiction.

B2) **Book Builder workspace (P0/P1 — major new product feature)**
- Location: **new “Book Builder” tab inside Writing Studio** (not a top-level studio).
- User requirements (confirmed):
  - Inputs: import existing Journal/Story/Memoir/Article conversations + paste/freeform new sections.
  - Editing: manual reorder/edit is baseline.
  - AI tools:
    - suggest chapter order,
    - write transitions between pieces,
    - rewrite/tighten sections on request.
  - Illustration:
    - auto-illustrate default ON (toggleable),
    - manual “Illustrate this section” always available.
  - Output: reuse existing PictureBookViewer + PDF export.

- Proposed minimal-risk architecture (reuse existing picture book machinery):
  1) New Mongo collection: `book_projects`.
     - Fields (proposed):
       ```json
       {
         "id": "...",
         "user_id": "...",
         "title": "...",
         "style_hint": "...",
         "auto_illustrate": true,
         "sections": [
           {
             "id": "...",
             "order": 0,
             "source_type": "conversation" | "freeform" | "transition",
             "source_conversation_id": "...",
             "title": "...",
             "text": "...",
             "illustration_status": "idle"|"queued"|"done"|"error",
             "illustration_prompt": "...",
             "image_data_uri": "data:image/...",
             "updated_at": "..."
           }
         ],
         "linked_picture_book_id": "...",
         "created_at": "...",
         "updated_at": "..."
       }
       ```

  2) Backend endpoints (under `/api/book-projects`):
     - `GET /api/book-projects` list
     - `POST /api/book-projects` create
     - `GET /api/book-projects/{id}` get
     - `PATCH /api/book-projects/{id}` update metadata (title/style_hint/auto_illustrate)
     - `DELETE /api/book-projects/{id}` delete
     - `GET /api/book-projects/sources` list candidate source conversations (journal/story/memoir/article)
     - `POST /api/book-projects/{id}/sections` add section (from conversation or freeform)
     - `PATCH /api/book-projects/{id}/sections/{section_id}` edit title/text
     - `DELETE /api/book-projects/{id}/sections/{section_id}` remove
     - `POST /api/book-projects/{id}/sections/reorder` reorder (list of section IDs)
     - `POST /api/book-projects/{id}/sections/{section_id}/illustrate` generate/refresh illustration
       - Uses existing image generation plumbing (`_gen_one_page_image`), plus a lightweight prompt-deriver for section text.
     - `POST /api/book-projects/{id}/ai/suggest-order` suggest chapter order
     - `POST /api/book-projects/{id}/ai/write-transitions` insert transition sections
     - `POST /api/book-projects/{id}/ai/rewrite` rewrite/tighten a section
       - Reuse `/api/studio/refine` with new `kind='book_section'` (no new LLM service plumbing).
     - `POST /api/book-projects/{id}/generate-book` compile into a `picture_books` document
       - Map each section → one picture book page.
       - Auto-fill missing illustrations if `auto_illustrate` is ON.
       - Persist `linked_picture_book_id`.

  3) Frontend UI (Writing Studio new tab/page):
     - New route: `/studio/writing/book-builder`.
     - Layout:
       - Left: project list + section list (drag reorder; status badges).
       - Center: section editor (title/text; “Illustrate this section”; “Rewrite with AI”).
       - Right: AI helper actions (suggest order, add transitions, style consistency).
       - Top: “Preview Book” opens existing `PictureBookViewer` for the generated book.

- Tests:
  - Create project → add sections from conversations + freeform.
  - Reorder/edit persists.
  - Manual illustrate generates an image and attaches it to that section.
  - Auto-illustrate triggers on section save/add (rate-limited).
  - Generate Book produces a valid picture book that renders in `PictureBookViewer` and exports PDF.

#### Phase 32.C (Help/Guide)
C1) **In-app Help/Guide page (P1/P2)**
- One section per studio:
  - what it’s for,
  - how to use it (step-by-step),
  - what you’ll get out of it.
- Fold in **AI model selection** guide here.
- Add entry point from Studios Home + persistent “?” icon.

#### Phase 32.D (Existing backlog, still pending)
D1) **Financial Studio (P1)**
- Theme direction (pre-decided): copper/parchment **“Ledger”** aesthetic (avoid green-money cliché).
- Add to `frontend/src/lib/studios.js` + `studio-themes.js`.
- Backend: add endpoint similar to `/ad` / `/journal` / `/story` using structured finance system prompt.
- Workflows: bills list + totals + due dates, budgeting, negotiation scripts, resource links.

D2) **Notation Studio note-click audio regression (P1)**
- Investigate iframe + note-click handlers; restore audio preview.
- Ensure autoplay policy compliance.

D3) **Lyrics + Notation integration (P2)**
- Attach lyrics to notation; export flows.

---

## 3) Next Actions (Updated)

### Immediate (P0)
1) ✅ Image gen misrouting fix completed
   - Verified by `/app/test_reports/iteration_22.json`.
2) ✅ Live dictation completed
   - Verified by `/app/test_reports/iteration_21.json`.
3) ✅ Remove “prompt library / click Blank” gate
   - Verified by `/app/test_reports/iteration_23.json`.
4) ✅ Welcome Modal completed
   - Verified by Playwright desktop+mobile screenshots.

### Near-term (P1)
5) **Add Article genre** (as an input to Book Builder)
6) **Book Builder workspace** (primary scoped build)

### Next (P1/P2)
7) **Help/Guide page** (studio-by-studio directions + model guide)
8) **Financial Studio**
9) **Fix Notation note-click audio regression**

### Deferred / optional
10) Credits system enhancements
11) Self Improvement enhancements
12) Reminders enhancements
13) PayPal integration (deferred)

### Blocked
14) fal.ai integration (needs API key)
15) Real music generation via Suno/Udio (needs API key)

---

## 4) Success Criteria
- The app remains a multi-studio ChatGPT replacement with persistent history.

### Phase 30 success — Studio-first navigation + Library + installability
- `Back to Studios` is obvious and accessible across pages.
- Per-studio Library lists only that studio’s interactions.
- PWA install prompt works and dismissal persists.

### Phase 31 success — Live Dictation
- Mic tap → speech appears in composer within a few seconds.
- Tap again → stops; mic released.
- Live dictation does **not** spam Saved Voice Memos.

### Phase 32 success — Current backlog
- ✅ Image generation requests always generate images (never silently reroute into analysis).
- ✅ Studios are immediately usable without hunting for a tiny “Blank” button.
- ✅ First-time welcome modal appears once and improves onboarding.
- Writing Studio supports **Articles**.
- Book Builder can combine multiple inputs into one book and illustrate during writing.
- Financial Studio ships with a coherent theme and useful workflows.
- Notation note-click audio works again.

### Testing targets
- **Phase 31 Live Dictation:** `/app/test_reports/iteration_21.json`.
- **Phase 32.1 Mode misrouting fix:** `/app/test_reports/iteration_22.json`.
- **Phase 32.A Navigation fix:** `/app/test_reports/iteration_23.json`.
- Recommend one focused automated smoke pass after Article + Book Builder, before production redeploy.
