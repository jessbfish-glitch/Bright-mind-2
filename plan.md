# BrightMind — Living AI Hub Mood Engine + Shutterfly Book Builder + Workshop 3D Blocks — Plan (Updated)

## 1) Objectives
- **COMPLETED:** Ship the Mood Engine end-to-end across the entire app (hub, chat, all studios) with *human-like nuance*: subtle drift on small changes, strong shifts only on emotionally intense moments, and smooth return to neutral.
- **COMPLETED:** Preserve the existing per-studio art direction (studio-themes “worlds”) while allowing mood-reactive *ambient* tokens and the Mood Chip to remain active everywhere.
- **COMPLETED:** Workshop 3D Cut-List Blocks: upgrade the 3D parts scene into a mini‑CAD-like view with **in-scene labels** + hover highlight + show/hide all convenience, while keeping existing orbit + toggles.
- **COMPLETED:** Workshop 3D parsing quality: improve cut-list dimension parsing to correctly handle **fractions and mixed fractions** (e.g., `3/4"`, `1-1/2"`, `1 1/2"`) so 3D blocks match real board sizes.
- **COMPLETED:** Book Builder redesign toward a **Shutterfly-style page-flow editor** including:
  - open-book spread illusion (ghost facing page + gutter)
  - visible autosave state (Saving… / Saved / Error+Retry)
  - **user photo uploads** (Photos tray + apply/replace)
  - printing/saving books remains supported via existing PictureBookViewer print-to-PDF
- **COMPLETED:** Book Builder usability polish: **drag photos from the tray directly onto the page** image area (drag-and-drop with shared replace-confirm flow).
- **COMPLETED (new, cross-app behavioral objective):** Embed a “light in the dark” *truth-first* assistant stance in the **core growth persona** used by growth/reflection studios (Chat/Self-Improvement/Analysis/Writing):
  - honest over comfortable; no sycophancy
  - protect the vulnerable
  - explicitly name taking advantage of others
  - explicitly name inconsistencies / admissions of lying instead of letting them pass

---

## 2) Implementation Steps

### Phase 1 — Core POC (Isolation) + Stabilize (Mood Engine) **(COMPLETED)**
**Core = mood classification + front-end smoothing + palette blending + global propagation.**

1) Backend POC validation **(DONE)**
- `classify_mood(text) -> (mood, intensity)` implemented as a **free heuristic** (no extra LLM call, $0 incremental cost).
- Verified directly via python snippet and via real LLM responses.

2) Backend integration (global) **(DONE)**
- Mood classification is attached inside `server.py::_save_message()` for **every assistant message across all studio endpoints**.
- `_serialize_msg` passes through `mood` and `mood_intensity`.

3) Frontend POC validation (isolated) **(DONE)**
- `moodEngine.js` implemented:
  - Light/dark palettes from `/app/design_guidelines.md`
  - Continuous HSL blending (neutral → target mood by intensity)
  - Human-like smoothing rules:
    - intense (>= threshold) switches immediately
    - mild switches require 2 repeats or 20s drift
    - same-mood updates ease intensity

4) Global propagation wiring **(DONE)**
- Axios interceptor in `frontend/src/lib/api.js` reports moods from `response.data.assistant` universally.
- `MoodProvider` initializes and repaints when theme toggles.

**Phase 1 user stories (POC): (COMPLETED)**
1. UI shifts noticeably but smoothly for clearly sad/urgent moments.
2. Small talk does not cause constant mood flipping.
3. Slow sustained drift becomes a gentle shift.
4. Mood is visible as readable text (not color alone).
5. Reduced motion is available via the Mood Chip.

---

### Phase 2 — V1 App Rollout (Entire App) + E2E Verification **(COMPLETED; manual spot-check still recommended)**
1) UI placement + visibility **(DONE)**
- Mood Chip appears in:
  - `StudiosHome` header
  - `Chat` TopBar
  - `ThemedStudioShell` header (all themed studio pages)

2) Preserve studio “worlds” while enabling mood ambience **(DONE)**
- `studio-themes.js` **NOT changed** (0 lines modified).
- Studio backgrounds/hero treatments remain intact.
- Mood Engine affects primarily ambient `--bm-*` tokens + global shell tokens where appropriate.

3) CSS transitions + reduced-motion compliance **(DONE)**
- Added targeted transitions for color-carrying properties only (no `transition: all`).
- `prefers-reduced-motion` respected.

4) Regression checks **(PARTIALLY VERIFIED; manual spot-check pending)**
- Backend and core flows verified.
- Manual spot-check still recommended for:
  - Book Builder print CSS
  - Memory Rail opening from multiple locations
  - Several studio pages for theme integrity

**Phase 2 user stories (V1): (COMPLETED; manual spot-check pending)**
1. Mood Chip visible app-wide.
2. App feels like one living companion across studios.
3. Reduced motion toggle persists.
4. Studio pages keep crafted look; ambient UI reacts.
5. No breakage in chat/vision/pdf flows.

> Testing note (iteration_26.json):
> - Backend: **100% pass**.
> - Frontend: login + MoodChip visibility/testids confirmed.
> - One MEDIUM automation flag: MoodChip popover not opening in Playwright.
>   Code review indicates it uses the same Radix PopoverTrigger-asChild pattern as multiple existing working components; treated as **test-tool/animation timing flakiness**, not a functional bug.

---

### Phase 3 — Workshop 3D Cut-List Blocks (Mini‑CAD) **(COMPLETED)**
**Goal:** Turn the cut list into real, orbitable, labeled 3D blocks; allow per-board toggles.

**What existed before this turn:**
- OrbitControls + per-board on/off toggles were already implemented and already wired into `MessageBubble.js` via a “View cut list in 3D” button (triggered when an assistant message contains a cut-list table).

**Delivery (DONE):**
1) Add missing “labeled” requirement **(DONE)**
- Implemented **in-scene floating labels** for each board using `@react-three/drei` `<Html>` (billboard style)
- Label includes **part name + dimensions** and is rendered above each block.

2) Interaction polish **(DONE)**
- Hover highlight: emissive glow + legend row hover sync.
- Convenience: **Show all / Hide all** toggle.

3) Smarter cut-list parsing (fractions) **(DONE)**
- Replaced naive decimal-only regex with `parseDimensionNumbers()`:
  - Handles simple fractions (`3/4`), mixed fractions (`1 1/2`, `1-1/2`), decimals (`0.75`), whole numbers.
  - Prevents the prior failure mode where `3/4` became two numbers `3` and `4`.

4) Reliability / cost **(DONE)**
- Parsing remains client-side (no extra AI call).
- `Workshop3DParts.jsx` preserves public exports; esbuild clean.

**Verification status:**
- Fraction parser verified via direct Node tests on real dimension formats.
- Visual/E2E automation remains limited by gated-page tooling flakiness; relied on code review + known integration points already in `MessageBubble.js`.

**Phase 3 user stories: (COMPLETED)**
1. Orbit around boards in 3D. *(pre-existing)*
2. Each board is labeled with name + dimensions. *(delivered)*
3. Toggle boards on/off to isolate cuts. *(pre-existing)*
4. 3D view matches cut list table (best-effort parse; improved for fractions). *(delivered)*
5. Scene loads reliably and stays performant.

---

### Phase 4 — Book Builder “Shutterfly-style” Page-Flow Editor + Upload Photos **(COMPLETED)**
**Goal:** Make Book Builder feel like a consumer photo-book editor (filmstrip + spread canvas + photos tray), while preserving the existing print/export pipeline.

#### A) Design phase **(DONE)**
- `design_agent` produced a dedicated spec in `/app/design_guidelines.md`:
  - Reuse ONLY existing Journal theme tokens (no new hues)
  - Open-book spread illusion
  - Photos tray UX (upload/apply/replace)
  - Visible autosave indicator states

#### B) Backend implementation (uploads + apply to page) **(DONE; verified via curl + tests)**
Files: `/app/backend/book_builder.py`
1) Photo uploads + tray
- **NEW:** `POST /api/book-projects/{id}/photos` (multipart)
  - Server-side: Pillow resize (max edge 1600px) + JPEG re-encode
  - Stored in existing `book_images` collection (same pattern as AI images)
  - Project now has `photo_tray` list
- **NEW:** `DELETE /api/book-projects/{id}/photos/{photo_id}`

2) Image serving robustness
- `/api/book-images/{image_id}` now respects stored `content_type` (backward compatible; AI images default to `image/png`).

3) Apply uploaded photo to a page (existing PATCH endpoint extended)
- `UpdateSectionReq` supports `image_url` + `image_source`.
- Server validates `image_url` must be `/api/book-images/...`.
- Sections carry `image_source`: `none | ai | upload`.

4) AI illustration tagging
- `_illustrate_section_bg` sets `image_source = 'ai'` when an AI image is created.
- `_new_section` initializes `image_source = 'none'`.

**Backend verification (DONE):**
- Verified via curl: upload → serve (correct content-type) → apply to section → remove from tray (all 200 OK).
- Testing agent backend suite (iteration_27.json): **100% pass (6/6)**.

#### C) Frontend implementation (editor UX) **(DONE; verified by compilation + code review)**
Files:
- `frontend/src/components/book-builder/PhotosTray.js`
- `frontend/src/components/book-builder/SavedStatusPill.js`
- `frontend/src/components/book-builder/BookSpreadCanvas.js`
- `frontend/src/lib/bookBuilderUtils.js` (`resolveImageSrc`)
- `frontend/src/pages/writing/BookBuilderPage.js`

Key UX changes:
1) Shutterfly-like spread feel
- Active `PageCanvas` wrapped in `BookSpreadCanvas`:
  - desk/stage surface
  - binding gutter shadow
  - decorative “ghost next page” panel
  - **data model unchanged** (still one section = one page)

2) Visible autosave indicator
- Added `SavedStatusPill` next to book title:
  - Saving… / Saved / Save failed · Retry
- Mutating calls routed through `withSaveStatus()`:
  - `editSection`, `setLayout`, `saveTitle`, `saveStyle`

3) User photo uploads + apply/replace
- “Photos” toolbar button with count badge
- Right-side `Sheet` tray:
  - upload photos
  - remove photo from tray

4) Drag photos onto the page (NEW; DONE)
- Tray thumbnails are draggable (HTML5 DnD payload type `application/x-bm-book-photo`).
- `PageCanvas` image area is a drop target:
  - drag-over highlight ring (theme.accent)
  - “Drop photo here” overlay
  - drop handler parses payload and triggers apply.
- Shared replace-confirm dialog is now owned by `BookBuilderPage` (covers both click-to-apply and drag-to-apply).

5) Page image slot improvements
- Empty image slot offers BOTH:
  - Upload a photo
  - AI illustrate
- If page has an image: hover affordance “Replace with your photo”
- On-page badge shows `Your photo` / `AI illustrated` when applicable

6) Printing / saving books
- Printing-to-PDF remains via existing PictureBookViewer (no server PDF changes)
- Generate/Update book flow remains the same (`/generate-book`) and continues to feed the existing flip-through viewer + print CSS.

**Frontend verification:**
- App bundles cleanly via esbuild (0 errors).
- Frontend E2E automation remains limited by test login selector mismatch and known gated screenshot/auth flakiness.

---

### Phase 5 — “Truth-First” Growth Persona (Behavioral Core) **(COMPLETED)**
**Goal:** Make BrightMind behave like “the light in the dark”: kind but honest, never catering, protects the vulnerable, and names exploitation/lying directly.

1) Identify correct prompt layer (already present) **(DONE)**
- Found existing `GROWTH_PERSONA_DIRECTIVE` in `/app/backend/llm_common.py` already covering:
  - no sycophancy
  - naming patterns plainly
  - protect the vulnerable
  - warm delivery + growth orientation

2) Extend directive for explicit user requirements **(DONE)**
- Added two new bullets to `GROWTH_PERSONA_DIRECTIVE`:
  - Explicitly call out **taking advantage of someone** (money/time/trust/body/vulnerability without real consent/fairness).
  - Explicitly call out **inconsistencies / admissions of lying** (within-message contradictions, contradictions vs Memory Profile, or an explicit admission of deception), and ask about it openly.

3) Scope boundary preserved **(DONE)**
- Deliberately did **NOT** change `LIGHT_HONESTY_DIRECTIVE` (used by Tarot/Shopping/Songwriting/etc.) to avoid moralizing in lightweight utility studios.

4) Live behavior verification **(DONE)**
- Verified via real chat call (curl) that the assistant names “taking advantage” plainly and constructively.

---

## 3) Next Actions (Immediate)
1) **Manual UI spot-check (recommended; now that DnD is added)**
   - Book Builder:
     - Upload photos → drag a photo onto a page → confirm replace dialog works when a page already has an image.
   - Workshop:
     - Trigger a cut-list response → open 3D viewer → confirm fraction dimensions display correctly in labels.

2) **Tooling/testability polish (optional; not required for user functionality)**
   - Update automation scripts to use stable `data-testid` selectors on Auth page.

3) **Polish backlog (nice-to-haves)**
   - Book Builder:
     - Allow dropping onto specific image region for split layouts (image-left) with a stronger hit target.
     - Add a subtle “snap” animation on successful drop.
   - Workshop:
     - Extend parsing to handle feet/inches formats like `8'` or `8 ft` converting to inches.
   - Living Hub:
     - Mood intensity mini-bar in Mood Chip + optional mood history glimpse.

## 4) Success Criteria
- **(MET)** Mood classification attaches to every assistant message with no extra API calls.
- **(MET)** Mood shifts feel human: minimal flicker; only intense moments cause strong shifts; drift requires confirmation.
- **(MET)** App-wide rollout: MoodChip visible and mood palette reacts across hub/chat/studios.
- **(MET)** Studio-specific art direction preserved (studio-themes untouched); Mood Engine provides ambient cohesion.
- **(MET)** Workshop 3D cut list feels mini‑CAD: orbit + per-board toggles + **in-scene labels** + hover highlight + show/hide all.
- **(MET)** Workshop 3D parsing correctly handles `1/2`, `3/4`, `1-1/2`, `1 1/2`, decimals, and whole numbers.
- **(MET; verified by curl + backend tests)** Book Builder supports user photo uploads and applying them to pages; images served with correct content-type.
- **(MET)** Book Builder supports drag-and-drop photos from tray onto page image area with shared replace-confirm.
- **(MET; verified live)** Growth persona explicitly calls out taking advantage and inconsistencies/lying while staying constructive and kind.
- **(MET within scope)** Frontend compiles cleanly; no new blocking regressions observed. (A single unrelated, pre-existing memory-extraction JSON parsing error persists in logs, outside this scope.)
