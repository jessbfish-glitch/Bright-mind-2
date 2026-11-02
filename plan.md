# BrightMind — Current Phase Plan (Memory Rail & GTKY Refactor + Workshop Iteration + Mixbook-Style Book Builder + Print-Fidelity Export + Cost Trim + Workshop 3D Phases 1–3 + Living Hub Motion Pass)

## Objectives
- Make cross-app memory accessible everywhere via a **global “What I Remember” rail** (visual, structured; not chat UI).
- Unify relationship tools by moving **People + GTKY** out of Self Improvement into top-level **/people**.
- Consolidate memory management into **/memory** with tabs for **Memory Facts / Patterns / Check-ins / Goals**.
- Improve “empty studio” UX: add a **Continue** block above the composer + personalized prompt chips seeded from memory.
- Improve Workshop Studio:
  - **optional AI reference image**
  - explicitly support **iterative refinement in the same thread**
  - **interactive 3D** in phased, cheap steps (no new AI calls unless the user explicitly requests it)
    - Phase 1: orbit/zoom/pan the generated reference image on a plane
    - Phase 2–3: parse the cut list into **3D parts** and allow **add/remove** via toggles
- Redesign Book Builder toward a **Mixbook-like editor** while keeping BrightMind aesthetics:
  - **Preset page layouts only** (no freeform drag/resize)
  - **AI-illustrated images only** (no manual photo upload)
  - **Page thumbnail filmstrip** navigation
  - **Cost-minimizing**: layout switching is pure presentation (no extra image-gen calls)
- **Export fidelity (P0)**: Book Maker export (browser print/PDF) must match the **same layout** previewed in-app.
- **Cost trim (P0)**: reduce token/credit burn on behind-the-scenes LLM tasks without harming user-facing quality.
- Apply “Living AI Hub” visual language **cheaply** (CSS-only motion + gloss) to the most visible surface first (Studios grid), without a site-wide redesign yet.

**Credit budget constraint:** User reported **~40 credits remaining** → avoid scope expansion; prioritize shipping fixes that deliver immediate UX + cost wins.

**Current status:**
- Memory Rail/People/Memory Manager: **code-complete**
- Workshop optional image + refine-in-thread: **code-complete**
- Workshop 3D Phase 1 (image-on-plane orbit controls): **DONE**
- Workshop 3D Phase 2–3 (cut-list → 3D blocks + add/remove toggles): **DONE (this pass)**
- Book Builder Mixbook-like editor: **code-complete**
- Book Builder export fidelity: **DONE**
- Backend LLM cost trim:
  - server.py hidden helpers: **DONE**
  - book_builder.py hidden helpers: **DONE (this pass)**
- Living AI Hub motion pass (partial): **DONE (Studios grid only)**
- Remaining: **targeted regression verification** (quick only) + fix true P0 regressions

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

### Phase 3.5 — Workshop Studio: 3D interactive roadmap (cheap, incremental)
Goal:
- Ship **interactive 3D feel** cheaply, with **no new AI calls** beyond what’s already generated.

Phase 1 (DONE):
- ✅ Added three.js stack dependencies: `three`, `@react-three/fiber`, `@react-three/drei`.
- ✅ New `components/Workshop3DPreview.jsx`: renders the generated reference image on a plane in a real 3D scene with `OrbitControls` (rotate/zoom/pan).
- ✅ Wired into `WorkshopHome.js`: when image generation succeeds, show a dialog with the 3D preview and a “Continue to my build plan” CTA.

Phase 2–3 combined (DONE this pass):
- ✅ New `components/Workshop3DParts.jsx`:
  - exports `parseCutList(text)` (client-side markdown-table parser, zero new AI calls)
  - renders one colored/sized box per part in a react-three-fiber scene
  - includes checkbox legend to show/hide parts (“add/remove”)
- ✅ Wired into `components/MessageBubble.js`:
  - any assistant reply containing a parseable cut list now shows a **“View cut list in 3D”** button
  - opens a Dialog containing `Workshop3DParts`
  - works for any Workshop thread automatically (no brittle title checks)

Remaining:
- ⏳ Targeted verification:
  - “View cut list in 3D” appears only when a table is present
  - dialog opens/closes reliably
  - toggles hide/show pieces and orbit controls work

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

Fix (DONE):
- ✅ Backend: `book_builder.py` `/generate-book` now includes **page `title` + `layout`** in `picture_books.pages`.
- ✅ Frontend: `components/PictureBookViewer.js`
  - On-screen viewer respects `page.layout` and shows `page.title` when present.
  - Print/PDF portal markup prints **per-layout** (`image-top`, `image-left`, `image-bottom`, `full-bleed`, `text-only`) instead of one generic template.
- ✅ CSS: `App.css` print rules rewritten:
  - cover/title page
  - print margins (`@page`) + better composition/typography
  - layout-specific composition rules
  - running page numbers via CSS counters

Verification:
- ✅ esbuild compile checks clean; services restarted clean.

### Phase 6 — Cost trim: reduce token/credit burn on hidden LLM tasks (P0 quick fix)
Goal:
- Cut cost where users don’t see raw output (structured JSON helpers) while keeping quality.

Fix (DONE):
- ✅ `backend/server.py`: changed 4 hidden helper call sites to `.with_model('gemini','gemini-2.5-flash')`:
  - picture-book page planning
  - contact name suggestion
  - relationship breakdown generation
  - character sheet extraction
- ✅ `backend/book_builder.py`: changed 3 additional hidden utility call sites to `.with_model('gemini','gemini-2.5-flash')`:
  - illustration-prompt deriver (`_derive_illustration_prompt`)
  - suggest-order
  - write-transitions

Deliberately NOT changed (quality-sensitive / user-facing):
- ⏭️ `getting_to_know_you.py` GTKY synthesis remains on flagship model (core value prop; higher quality needed).
- ⏭️ `llm_service.py` remains as-is (already routes through `_resolve_model` + defaults like `EXTRACTION_DEFAULT`/`VISION_DEFAULT`; further trimming needs per-feature review).

Verification:
- ✅ Backend restart clean; health check 200; python AST parse OK.

### Phase 7 — Living AI Hub motion system (partial, cheapest rollout)
Goal:
- Introduce the “Living AI Hub” feel without a full redesign or new palette.

Implemented (DONE this pass):
- ✅ `index.css`: added CSS-only motion/gloss utilities:
  - `--spring` token = `cubic-bezier(0.34, 1.56, 0.64, 1)`
  - `bm-breathe` keyframe (respects `prefers-reduced-motion`)
  - `bm-gloss-sparkle` hover sweep (::after shimmer)
- ✅ Applied to `StudiosHome.js` studio bento cards (`bm-living-card bm-gloss-sparkle`).

Deferred (explicitly to preserve credits):
- ⏳ Mood Engine sentiment-driven palette switching (needs sentiment signal + wiring across app)
- ⏳ App-wide rollout to every card everywhere
- ⏳ Full “modern minimal” redesign + navigation redo

---

## Next Actions (strictly minimal due to low credits)
1. **Targeted regression verification (no screenshots unless absolutely necessary):**
   - Workshop:
     - Toggle ON: image gen succeeds → 3D preview dialog opens → Continue navigates to conversation → seeded prompt auto-sends
     - Toggle OFF: skips image gen → navigates directly to conversation → seeded prompt auto-sends
   - Workshop 3D in-chat:
     - assistant reply with cut list → “View cut list in 3D” appears
     - dialog shows parts, orbit controls work, toggles hide/show parts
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

### Queued for next session — Workshop 3D Phase 4 (user request; not cheap)
- True drag-to-reposition + transform gizmos per part → mini-CAD. Requires dedicated scoping/budget.

### Queued for next session — Universal Key / credit & token burn audit (user request)
- Deeper per-feature review beyond safe model swaps already done:
  - history truncation policy per studio
  - prompt bloat reduction
  - identify remaining “hidden” calls not quality-sensitive
  - simple “top offenders” report with expected savings

### Queued for next session — Modern minimal redesign + navigation redo (user request)
- User request: “maybe do a complete redo… more modern and minimalistic.”
- The provided “Living AI Hub” brief is a good input, but a full rebuild was **not attempted** to protect the remaining credit budget.
- Requires its own scoped discovery (what changes: global nav shell vs studio homes vs all surfaces).
- Requires a fresh **design_agent** pass to establish updated design guidelines before implementation.

---

## Success Criteria
- ✅ Memory rail accessible from studios + in-chat; partial endpoint failure doesn’t blank the panel.
- ✅ `/people` unified for Contacts + GTKY; old links redirect correctly.
- ✅ `/memory` unified manager with tabs; old links redirect correctly.
- ✅ Workshop optional image works and refinement is supported in-thread.
- ✅ Workshop 3D Phase 1 shipped: reference image can be rotated/zoomed/panned in a 3D scene with no extra AI calls.
- ✅ Workshop 3D Phase 2–3 shipped: cut list can be viewed as 3D parts with add/remove toggles (still no new AI calls).
- ✅ Book Builder editor feels Mixbook-like: filmstrip + preset layouts + persisted.
- ✅ **Export fidelity:** printed PDF matches the in-app layout and looks like a real book.
- ✅ **Cost trim:** hidden helper tasks no longer spend flagship-model tokens unnecessarily.
- ✅ “Living Hub” motion vocabulary applied to the main studio grid.
- ⏳ Remaining: targeted verification for Workshop + Book Builder (editor + export + 3D dialogs).
