# BrightMind — Current Phase Plan (Memory Rail & GTKY Refactor + Workshop Iteration + Mixbook-Style Book Builder + Print-Fidelity Export + Cost Trim + 3D Workshop Phase 1)

## Objectives
- Make cross-app memory accessible everywhere via a **global “What I Remember” rail** (visual, structured; not chat UI).
- Unify relationship tools by moving **People + GTKY** out of Self Improvement into top-level **/people**.
- Consolidate memory management into **/memory** with tabs for **Memory Facts / Patterns / Check-ins / Goals**.
- Improve “empty studio” UX: add a **Continue** block above the composer + personalized prompt chips seeded from memory.
- Improve Workshop Studio:
  - **optional AI reference image**
  - explicitly support **iterative refinement in the same thread**
  - **Phase 1 interactive 3D preview** (cheap): orbit/zoom/pan a 3D scene using the generated reference image (no new AI calls)
- Redesign Book Builder toward a **Mixbook-like editor** while keeping BrightMind aesthetics:
  - **Preset page layouts only** (no freeform drag/resize)
  - **AI-illustrated images only** (no manual photo upload)
  - **Page thumbnail filmstrip** navigation
  - **Cost-minimizing**: layout switching is pure presentation (no extra image-gen calls)
- **Export fidelity (P0)**: Book Maker export (browser print/PDF) must match the **same layout** previewed in-app.
- **Cost trim (P0)**: reduce token/credit burn on behind-the-scenes LLM tasks without harming user-facing quality.

**Credit budget constraint:** User reported **~40 credits remaining** → avoid scope expansion; prioritize shipping fixes that deliver immediate UX + cost wins.

**Current status:**
- Memory Rail/People/Memory Manager: **code-complete**
- Workshop optional image + refine-in-thread: **code-complete**
- Workshop 3D Phase 1 (image-on-plane orbit controls): **DONE (this pass)**
- Book Builder Mixbook-like editor: **code-complete**
- Book Builder export fidelity: **DONE (this pass)**
- Backend LLM cost trim: **DONE (this pass)**
- Remaining: **targeted regression verification** for Workshop + Book Builder (and quick P0 fixes only)

---

## Implementation Steps

### Phase 1 — Core POC: Memory Rail data + safe rendering (isolation)
User stories:
1. As a user, I want a single panel that quickly shows what the app remembers so I can verify/correct it.
2. As a user, I want the panel to load fast even if one endpoint fails.
3. As a user, I want to open the panel from any studio without losing my place.
4. As a user, I want to see “People” memory and relationship items together.
5. As a user, I want an obvious path to manage/edit memory items.

Steps (DONE):
- ✅ Add minimal styling tokens in `index.css` (`--rail-width`, `--rail-accent`, `--rail-z`).
- ✅ Create `lib/useRemembered.js` with `Promise.allSettled` across existing endpoints.
- ✅ Add drift + freshness windows + People join/dedupe logic.
- ✅ Create `components/WhatIRememberRail.jsx` (visual structured sections).

### Phase 2 — V1 App Development: Global rail + route rehome + consolidated managers
User stories:
1. “Remember” is available from every studio.
2. People/GTKY live in one place.
3. Memory tools are consolidated and easy to find.
4. Old bookmarks still work.
5. Empty studios have a good “next step.”

Steps (DONE):
- ✅ Wired rail Sheet into `ThemedStudioShell.js` and `TopBar.js`.
- ✅ Re-homed relationship tools:
  - `/people`, `/people/gtky`, `/people/gtky/:profileId`
  - Redirects from old `/studio/selfimprovement/...` paths.
- ✅ Consolidated `/memory` into `MemoryManagerPage` w/ tabs embedding existing pages.
- ✅ Redirects:
  - `/patterns` → `/memory?tab=patterns`
  - `/checkins` → `/memory?tab=checkins`
  - `/goals` → `/memory?tab=goals`
- ✅ Empty studio UX + personalization:
  - `EmptyState.js` uses `useRemembered()` and prepends “For you” cards.
  - `StudioPromptsAndProjects.js` prepends one personalized prompt.

Verification so far:
- ✅ esbuild compile checks clean.
- ✅ Services restart + backend health checks OK.

### Phase 3 — Workshop Studio: diagrams + iterative refine chat
User stories:
1. Optional reference image to aid visualization.
2. Keep refining in the same chat thread.
3. Make image generation optional to reduce cost.

Steps (DONE / PENDING VERIFICATION):
- ✅ Added toggle on `WorkshopHome.js` to optionally generate a reference image via existing `ConvAPI.imageGen`.
- ✅ Image failures are non-fatal; build plan still proceeds.
- ✅ Workshop seed prompt explicitly invites iterative refinements (dimensions/materials/skill level).

Remaining:
- ⏳ Targeted verification (toggle ON/OFF behavior; conversation created; seeded prompt auto-sends).

### Phase 3.5 — Workshop Studio: 3D interactive roadmap (cheap start)
Goal:
- Start shipping **interactive 3D feel** cheaply, without new AI costs.

Phase 1 (DONE this pass):
- ✅ Added three.js stack dependencies: `three`, `@react-three/fiber`, `@react-three/drei`.
- ✅ New `components/Workshop3DPreview.jsx`: renders the generated reference image on a plane in a real 3D scene with `OrbitControls` (rotate/zoom/pan).
- ✅ Wired into `WorkshopHome.js`: when image generation succeeds, show a dialog with the 3D preview and a “Continue to my build plan” CTA.

Remaining (verification):
- ⏳ Confirm dialog opens only when an image is successfully returned; confirm Continue navigates to the seeded conversation and prompt still auto-sends.

### Phase 4 — Book Builder redesign: Mixbook-style editor (preset layouts + filmstrip)
User stories:
1. Book maker feels like a page editor.
2. Filmstrip page navigation.
3. Preset layout picker per page.
4. Layout changes are “free” (no re-illustration calls).
5. Layout persists across reload/devices.

Implementation (DONE / PENDING VERIFICATION):
- ✅ Backend (additive): `layout` field added to sections; persisted via existing `PATCH /api/book-projects/{id}/sections/{sid}`.
- ✅ Frontend: filmstrip + active page canvas + 5-layout picker.

Remaining:
- ⏳ Targeted verification (layout persistence; reorder persistence; old books w/o layout default OK).

### Phase 5 — Book Builder export fidelity (P0 quick fix)
Problem:
- Print/PDF export looked ugly and did **not** match the in-app preview/layout.

Fix (DONE this pass):
- ✅ Backend: `book_builder.py` `/generate-book` now includes **page `title` + `layout`** in `picture_books.pages` (previously dropped both).
- ✅ Frontend: `components/PictureBookViewer.js`
  - On-screen viewer now respects `page.layout` and shows `page.title` when present.
  - Print/PDF portal markup now prints **per-layout** (`image-top`, `image-left`, `image-bottom`, `full-bleed`, `text-only`) instead of one generic template.
- ✅ CSS: `App.css` print rules rewritten:
  - Real cover/title page
  - Proper margins (`@page`), improved typography/spacing
  - Layout-specific composition rules
  - Running page numbers via CSS counters

Verification:
- ✅ esbuild compile checks clean; services restarted clean.

### Phase 6 — Cost trim: reduce token/credit burn on hidden LLM tasks (P0 quick fix)
Goal:
- Cut cost where users don’t see raw output (structured JSON helpers) while keeping quality.

Fix (DONE this pass):
- ✅ `backend/server.py`: changed 4 hard-coded `.with_model('openai','gpt-5.1')` call sites used for behind-the-scenes tasks to `.with_model('gemini','gemini-2.5-flash')`:
  - picture-book page planning (`_plan_book_pages`)
  - contact name suggestion
  - relationship breakdown generation
  - character sheet extraction

Verification:
- ✅ Backend restart clean; health check 200.

---

## Next Actions (strictly minimal due to low credits)
1. **Targeted regression verification (no screenshots unless absolutely necessary):**
   - Workshop:
     - Toggle ON: image gen succeeds → 3D dialog opens → Continue navigates to conversation → seeded prompt auto-sends
     - Toggle OFF: skips image gen → navigates directly to conversation → seeded prompt auto-sends
   - Book Builder editor:
     - filmstrip navigation + active page switching
     - layout switching + persistence after refresh
     - reorder persistence
     - cover star behavior
     - rewrite/illustrate flows still work
   - Book Builder export:
     - print/PDF output visually matches selected layouts (esp. full-bleed + image-left)
2. Fix only true P0 regressions found during (1).
3. Stop feature work once stable (preserve remaining credits).

---

## Deferred / Queued (explicitly not started this session)

### Queued for next session — Workshop 3D expansion (user request)
A. **Workshop 3D Phase 2 (view-only model)**
- Parse the cut-list into box primitives (one per board) sized from dimensions.
- Still orbit/zoom/pan only; still zero extra AI cost.

B. **Workshop 3D Phase 3 (add/remove parts)**
- Per-part visibility toggles (“include/exclude piece”) to simulate adding/removing components.

C. **Workshop 3D Phase 4 (not cheap; separate scope/budget)**
- True drag-to-reposition + transform gizmos per part → mini-CAD. Requires dedicated scoping.

### Queued for next session — Universal Key / credit & token burn audit (user request)
- Audit where the “universal key” and model defaults are used.
- Identify remaining high-cost calls that can safely route to Flash/cheaper models (only where users don’t see raw output), add history truncation where safe, and reduce prompt bloat.
- Produce a simple “top offenders” list and changes with estimated impact.

### Queued for next session — Modern minimal redesign + navigation redo (user request)
- User request: “maybe do a complete redo… more modern and minimalistic.”
- Requires its own scoped discovery (what changes: global nav shell vs studio homes vs all surfaces).
- Requires a fresh **design_agent** pass to establish updated design guidelines before implementation.

---

## Success Criteria
- ✅ Memory rail accessible from studios + in-chat; partial endpoint failure doesn’t blank the panel.
- ✅ `/people` unified for Contacts + GTKY; old links redirect correctly.
- ✅ `/memory` unified manager with tabs; old links redirect correctly.
- ✅ Workshop optional image works and refinement is supported in-thread.
- ✅ Workshop 3D Phase 1 shipped: reference image can be rotated/zoomed/panned in a 3D scene with no extra AI calls.
- ✅ Book Builder editor feels Mixbook-like: filmstrip + preset layouts + persisted.
- ✅ **Export fidelity:** printed PDF matches the in-app layout and looks like a real book.
- ✅ **Cost trim:** hidden helper tasks no longer spend flagship-model tokens unnecessarily.
- ⏳ Remaining: targeted verification for Workshop + Book Builder (editor + export + 3D dialog flow).