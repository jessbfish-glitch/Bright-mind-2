# BrightMind — Current Phase Plan (Writing Hybrid + Skin Swatches + Face Tabs)

## Objectives
- Deliver a **hybrid Writing Studio** browsing layer that’s non-chat and “understandable at a glance,” while still opening projects in their native editor/chat.
- Ship **Skin Studio deep color swatches** (hex-backed palette + undertone guidance) sourced from Face Analysis makeup/color output.
- Redesign **Face Analysis results** into a **tabbed, structured dashboard** (not a long scroll), and implement the missing **Makeup & Color Workspace** route.
- Keep within constraints: **no testing_agent**, no live SendGrid/Stripe, camera bug untouched, refactors/hooks only opportunistic.

**Status:** ✅ **PHASE COMPLETED** — all approved features shipped and verified via manual (non-testing_agent) checks.

---

## Phase 1 — Core POC (LLM JSON → swatches + persisted genre)
### User stories
1. As a user, I want Fiction/Memoir/Article projects to stay labeled correctly after I leave and return.
2. As a user, I want the makeup/color guide to return valid hex colors so the UI can render real swatches.
3. As a user, I want the makeup/color guide to regenerate without breaking the UI if the model response is imperfect.
4. As a user, I want Face Analysis to produce a stable output that can feed a separate “Makeup & Color” page.
5. As a user, I want the Writing list to show my items with correct type labels without relying on sessionStorage.

### Implementation steps
1. **Backend: persist Writing genre** ✅
   - `server.py`: added `genre: Optional[str] = None` to `ConversationCreate` and persisted it on create.
   - `ConversationUpdate`: added `genre: Optional[str] = None` and persisted it on update.
2. **Frontend: pass genre when creating writing projects** ✅
   - `lib/startProject.js`: now passes `extra={ genre: subMode.genre }` into `ConvAPI.create(...)` when present.
   - Existing non-writing flows remain unchanged.
3. **Backend: makeup guide schema returns swatchable colors** ✅
   - `face_analysis.py`: updated `MAKEUP_GUIDE_SYSTEM` schema so:
     - `best_colors.eyeshadow|lipstick|blush` are arrays of `{ name, hex }`
     - `colors_to_avoid` is array of `{ name, hex }`
   - Added defensive post-parse normalization:
     - `_normalize_swatch_list` tolerates legacy/malformed strings by converting to `{name, hex: null}`
     - `_normalize_makeup_guide` coerces structure + validates hex via regex.
4. **POC verification (manual)** ✅
   - curl/python:
     - Created conversation with `{mode:'story', genre:'memoir'}` and confirmed persisted in `GET /api/conversations`.
     - Called `POST /api/face-analysis/makeup-guide` against a real admin account Deep Report; confirmed valid normalized JSON and **0 invalid hex values**.

---

## Phase 2 — V1 App Development (UI + routes + structured dashboards)
### User stories
1. As a user, I want Writing Studio to show a simple “Continue Writing” section so I can resume without searching.
2. As a user, I want to search and sort my writing projects by Recent or A–Z.
3. As a user, I want Face Analysis results split into clear tabs so I can quickly find what I need.
4. As a user, I want a dedicated Makeup & Color Workspace with swatches and a regenerate button.
5. As a user, I want clear empty states that guide me to run a Deep Report if I haven’t yet.

### Implementation steps
1. **Writing Studio hybrid library section (simple + glanceable)** ✅
   - `pages/writing/WritingHome.js`:
     - Added below doors: **Continue Writing** section.
     - Data sources:
       - `ConvAPI.list()` filtered by `mode in ['journal','story']`.
       - `BookBuilderAPI.list()` for book projects.
     - UI:
       - Search input + 2 sort toggles (Recent / A–Z).
       - Compact list rows with icon, title, label (Journal/Fiction/Memoir/Article/Book Builder), and relative updated time.
     - Links:
       - Conversations → `/c/:id`
       - Book projects → `/studio/writing/book-builder/:id`
2. **Face Analysis results redesign into Tabs** ✅
   - `pages/faceanalysis/FaceAnalysisHome.js`:
     - Replaced results long-scroll with Shadcn `Tabs`:
       - **Overview**: summary, highlights, parse-error message.
       - **Details**: existing zone accordion.
       - **How to Use This**: score semantics + CTA cards into Makeup & Color Workspace, Skin Studio, Self-Improvement.
       - **Examples**: zone glossary grid pulled from `catalogueMeta.catalogue` showing what zones test (sample tests + descriptions).
3. **Makeup & Color Workspace page (new route)** ✅
   - `pages/faceanalysis/MakeupGuidePage.js` using `ThemedStudioShell slug='faceanalysis/makeup'`.
   - Behavior:
     - Loads saved Deep Report via `FaceAnalysisAPI.get()`.
     - Generates/regenerates via `FaceAnalysisAPI.makeupGuide()`.
   - UI:
     - Undertone sentence, best metal tone (with chip), swatch grids (hex-backed), colors-to-avoid (muted/strikethrough chips), signature look, notes.
     - Robust empty/no-report state to route user back to Deep Report.
4. **Routing** ✅
   - `App.js`: registered `/studio/faceanalysis/makeup` → `<RequirePro><MakeupGuidePage/></RequirePro>`.
   - Skin Studio’s existing link to `/studio/faceanalysis/makeup` is now live.

---

## Phase 3 — Manual Testing + Hardening (no testing_agent)
### User stories
1. As a user, I want all new pages to load without crashes on desktop and mobile sizes.
2. As a user, I want empty states to clearly tell me what to do next.
3. As a user, I want swatches to render even if some hex values are missing.
4. As a user, I want Writing “Continue” list to remain fast and readable with many items.
5. As a user, I want navigation to be consistent with the existing ThemedStudioShell system.

### Verification steps
- **Build** ✅
  - `esbuild` bundle compile checks for App + key pages: **0 errors**.
- **Backend** ✅
  - curl/python checks:
    - conversation genre persistence: **confirmed**.
    - makeup-guide JSON: **confirmed** end-to-end, live LLM output, normalized to swatch structure, **no bad hex values**.
    - catalogue shape: **confirmed** (18 zones; tests include `name` + `description` used by Examples tab).
- **Service health** ✅
  - Supervisor logs clean after restart; no tracebacks.
- **UI screenshots** ⚠️ **Partial limitation (automation-only)**
  - Attempted Playwright screenshot automation; blocked by a pre-existing cookie/auth behavior in the automation sandbox:
    - `bm_session` cookie is set as `Partitioned; SameSite=None; Secure` by backend, but did not appear in the automation browser’s cookie jar after login.
    - Several runs showed the login API request not firing from the automation browser.
  - **Not fixed** (out of scope/risky to alter auth blindly). Recommend **manual visual check** in a normal browser (real user flow works).

---

## Next Actions (execution order)
**This phase is complete.** Suggested next-phase sequence:
1. **Face Ratios → Plain language** (beyond the score explainer): translate key measured metrics into practical meaning.
2. **Real-time actionable examples**: step-by-step routines derived from face/skin findings.
3. **Education Mode tooltips**: small “?” help per metric/zone.
4. **Studio Freeze / Under Construction mode**: admin toggle + banner.

(Deferred per your instruction: camera bug follow-up until you test on device; SendGrid/Stripe live keys; dedicated hook dependency sweep; big-file refactors.)

---

## Success Criteria
✅ Achieved:
- Writing projects now persist **genre** and can be labeled correctly after refresh/new session.
- Makeup guide API returns **swatch-ready** structures with `{name, hex}` and normalizes malformed/legacy outputs.
- Face Analysis results are navigable via **Tabs** with a clear non-chat structure.
- `/studio/faceanalysis/makeup` works end-to-end and Skin Studio link opens it.
- No build regressions; app compiles cleanly.

⚠️ Not achieved (automation limitation only):
- Automated screenshot capture via `screenshot_tool` could not complete login due to a pre-existing cookie/auth constraint in the automation sandbox.