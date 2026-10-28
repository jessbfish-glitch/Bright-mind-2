# BrightMind — Current Phase Plan (**Phase 27: Self‑Improvement Studio Audit Fixes** + **Phase 28: Route SEO + 404** + **Phase 29: Public Footer + Legal Draft Pages** + **Phase 30: Landing Page Studio List Reconciliation** + **Phase 31: Face Analysis Tabs + Input Labels** + **Phase 32: Global Design Tokens** + **Phase 33: Library Empty State** + **Phase 34: Continue Where You Left Off** + **Phase 35: Free vs Paid Copy**)

## Objectives
- Maintain everything already shipped through **Phase 26** (Memory, History Query, Cost Optimization, Usage Safety Net, etc.).

- **Phase 27 (P0, user‑directed): Self‑Improvement Studio Audit Fixes** (source: `fix-brief-for-your-builder.md` + `browser-audit.json`).
  1. Crisis contacts become tappable links (Red Flags + Don’t Sugarcoat It).
  2. Fix broken “copy public link” button on Overall Perspective (Overview).
  3. Label 9 unnamed fields (search, Better Me, People dialog, Plans reschedule date, GTKY add-entry inputs).
  4. Make fake buttons real buttons (GTKY profile cards, Better Me history chips, Plans icon buttons).
  5. Fix **My Plans** bucketing so Today/Upcoming/Missed populate correctly; unify date parsing.
  6. (Retired) Self‑Improvement-only token pass — **superseded by Phase 32 global token pass**.
  7. GTKY per-entry delete de‑emphasis: overflow menu + confirm + undo.
  8. “Why this?” provenance UI (7 screens) — **decision confirmed:** show quoted excerpts (≤2 lines) where available. Start with Overview only.
  9. Actionable insights persistence — **decision confirmed:** new table/collection per action item linked to insight/plan. Start with Career Paths only.

- **Phase 28 (P0, user‑directed): Per‑route document titles + meta descriptions + in‑app 404**
  - Add per-route `<title>` and meta description for:
    - `/` (public)
    - `/auth` (public)
    - `/paywall` (public)
    - each of the **12** `/studio/*` roots (signed-in)
  - Set on route change.
  - Add a catch‑all client route (`path="*"`) that renders a real in‑app “Not Found” screen (no silent redirect).

- **Phase 29 (P0, user‑directed): Public footer + legal placeholder pages (DRAFT)**
  - Add a footer to every **public** page containing **exactly 4 links**:
    - Privacy
    - Terms
    - Contact
    - Delete my account
  - Create `/privacy` and `/terms` routes with placeholder text clearly marked **DRAFT** (no invented legal copy).
  - “Delete my account” links to a **signed-in** route explaining how to request deletion.

- **Phase 30 (P0, user‑directed): Landing page studio list grouping + route reconciliation (copy/structure only)**
  - On the landing page, organize the studio list into **3 named groups**.
  - List **all 12 studios** under them.
  - Each studio name gets **one line** stating what it produces.
  - Reconcile landing page copy (“What you can do inside BrightMind”) and the studio selector against the **actual router studio roots**:
    - `analysis`, `animalkingdom`, `faceanalysis`, `financial`, `library`, `schedule`, `selfimprovement`, `shopping`, `skinstudio`, `songwriting`, `tarot`, `writing`
  - Where a named capability is **not a route** (e.g., “Chat”), explicitly describe it as living inside other routes (“Chat lives at the top of every studio”).
  - **Constraints:** no new routes, no new features; change **copy + list structure only**; do not delete any route.

- **Phase 31 (P0, user‑directed): Face Analysis tab wiring + 4 input labels**
  - **A) `/studio/faceanalysis` tabs:**
    - Tabs render but don’t switch panels.
    - Wire each tab to its own panel.
    - Persist selected tab in URL query param: `/studio/faceanalysis?tab=details`.
    - If a tab’s panel content does not exist yet, disable the tab and show a “coming soon” tooltip.
    - Change nothing else on the screen.
  - **B) Accessible names for 4 search-like inputs (placeholders unchanged, no restyle):**
    - “Search conversations” — ✅ already done in Phase 27.3 (`Sidebar.js`).
    - “Search your writing” — locate and label.
    - “Search your library” — locate and label.
    - “Add a reminder or event” — locate and label.

- **Phase 32 (P0, user‑directed): Global Design Token Pass (Whole App)**
  - **Scope:** every studio route + public pages.
  - **Strict constraints:** no layout, wording, or feature changes; values defined **once** as CSS custom properties and used everywhere.
  - **Exact spec:**
    - Surfaces (2): `--surface-page` (page) / `--surface-panel` (panel). Replace literal `#fff`, `#f0f0f0`, `#f5f5f5` backgrounds with tokens.
    - Radii (3): `0.75rem` cards, `0.5rem` inputs/buttons, `9999px` pills. Delete px radii and unused `1rem/1.5rem` radius values.
    - Spacing (4): `0.5rem`, `1rem`, `1.5rem`, `2.5rem`.
    - Font sizes (6): `2.25rem`, `1.875rem`, `1.5rem`, `1rem`, `0.875rem`, `0.75rem`.
    - Card padding: `1.5rem` everywhere.
    - Shadows (2):
      - resting: `0 1px 2px hsl(0 0% 0% / 0.06)`
      - lifted: `0 8px 24px hsl(0 0% 0% / 0.12)`
    - Content width (2): `42rem` reading columns / `72rem` dashboards.
    - Color literals:
      - `#e3ab1c` → `hsl(var(--gold))`
      - `#b42227` → `hsl(var(--destructive))`
    - Collapse numbered `--t1…--t7` slots into named tokens; delete duplicates.
  - **Deliverable:** a single `tokens.css` listing **every** variable at the top.

- **Phase 33 (P0, user-directed): Library empty-state when filter returns zero**
  - On `/studio/library`, when filters yield zero results, render:
    - Copy: **“Nothing pinned yet — pin an item to find it here”**
    - A button that clears the filter.
  - Do **not** change filtering logic.

- **Phase 34 (P0, user-directed): Home “Continue where you left off” strip**
  - Add a strip above the studio grid on the home screen.
  - Driven by **existing data only**:
    - last 3 conversations → `/c/:convId`
    - last book project → `/studio/writing/book-builder/:projectId`
    - latest check-in
  - **No new backend.** Use only existing routes/endpoints.

- **Phase 35 (P0, user-directed): “Free vs Paid” copy line (landing + sign-up)**
  - Add **one line** to the landing page and to the sign-up screen stating **exactly** what is free vs. what requires payment.
  - Copy must match:
    - actual subscription/trial model: **3-day free trial, then $10/month subscription** (user-confirmed; must not deviate)
    - **actual paywall enforcement logic** in code that guards `/paywall` (do not invent limits).
  - **Constraints:** do not change pricing/paywall logic; copy only.

Maintain constraints:
- Manual checks only (no testing_agent).
- Keep changes surgical; avoid refactors.
- Do not redesign layouts; keep visible wording unchanged unless a prompt explicitly requires it.

**Status:** ✅ Deploy-ready through **Phase 26**. 🔜 **Phase 27 IN PROGRESS**.

Verification notes:
- Use `npx esbuild src/ --loader:.js=jsx --bundle --outfile=/dev/null` for frontend syntax checks.
- Use `curl` for backend endpoints.

---

## Phase 0 — Baseline (Completed Previous Phase)
✅ Delivered (no changes).

---

## Phase 1 — Face Analysis UX Upgrades (Metric Tooltips + Plain-Language Ratios)
✅ Completed (no changes).

---

## Phase 2 — Studio Freeze / Under Construction Mode (Admin‑controlled)
✅ Completed (no changes).

---

## Phase 3 — Step‑by‑Step Routines (Skin Studio “7‑Day Starter Plan”)
✅ Completed (no changes).

---

## Phase 4 — Manual Testing + Hardening (no testing_agent)
✅ Completed (no changes).

---

## Phase 5 — BUG FIX: Reminders Not Firing
✅ Completed (no changes).

---

## Phase 6 — Conversation “Document / PDF” exports
✅ Completed (no changes).

---

## Phase 7 — Mobile UX Fix: Composer Height
✅ Completed (no changes).

---

## Phase 8 — Analyze Studio “Live Conversations” Deep‑Dive
✅ Completed (no changes).

---

## Phase 9 — Beauty Roadmap Phase 1–3 (Visual/Action Layer)
✅ Completed prior items (no changes).

---

## Phase 10 — Share BrightMind
✅ Completed.

---

## Phase 11 — Shopping Local Personalization
✅ Completed.

---

## Phase 12 — Personal Library Explorer Redesign
✅ Completed.

---

## Phase 13 — Analyze ↔ GTKY People Relationship Insights
✅ Completed.

---

## Phase 14 — Self Improvement Theme Polish (Readability + Teal Pop)
✅ Completed.

---

## Phase 15 — CROSS‑APP MEMORY (EXTREMELY PERSONAL, ALL STUDIOS)
✅ Completed.

---

## Phase 16 — Face Analysis: “Where to Apply” on the User’s Actual Photo
✅ Completed (backend + frontend).

---

## Phase 17 — People Linking UX Across Studios
✅ Completed.

---

## Phase 18 — Memory Specifics + Check-ins (Follow-ups)
✅ Completed.

---

## Phase 19 — Growth-Oriented Persona + Connected Memory + Patterns + Alive UI + Targeted Code-Quality Fixes
✅ Completed.

---

## Phase 20 — Coverage Closure: Ensure Growth Persona + Memory/Patterns Digest Show Up Everywhere
✅ Completed.

---

## Phase 21 — Subject Chat + Saved Library Fix + My Plans + Secure Local Cache + Bulk Documents + SEO/GEO
✅ Completed.

---

## Phase 22 — Goal-Oriented Memory Utilization (P0)
✅ Completed.

---

## Phase 23 — Subject Chat Coverage Closure (Report Surfaces)
✅ Completed.

---

## Phase 24 — AI Credit Cost Optimization (No UX Reduction)
✅ Completed + verified.

---

## Phase 25 — Customizable Memory Retrieval + Interactive Query System (P1)
✅ Completed + verified.

---

## Phase 26 — Usage Safety Net (Daily Allowance + Admin Exempt) (P0)
✅ Completed + verified.

---

## Phase 27 — **Self‑Improvement Studio Audit Fixes (P0, user‑directed)**
Source of truth:
- `fix-brief-for-your-builder.md`
- `browser-audit.json`

### Phase 27.0 — Pre-flight: Verify existing persistence primitives (Completed)
✅ Verified “Save this” / action-plan persistence works end-to-end.

### Phase 27.1 — Crisis contacts become tappable links (P0) — ✅ COMPLETED
What changed (surgical):
- `frontend/src/components/Markdown.js`
  - Linkifies **988**, **911**, and **800-799-7233** into `tel:` links (prose only; does not touch code blocks).
- `frontend/src/pages/selfimprovement/DontSugarcoatPage.js`
  - Replaced inert `988` text with `<a href="tel:988">988</a>`.

### Phase 27.2 — Fix broken “copy public link” button (P0) — ✅ COMPLETED
What changed:
- `frontend/src/components/QuickShareButton.js`
  - Added `aria-label="Copy public link"`.
  - Added clipboard fallback (textarea + `execCommand('copy')`).
  - Disabled while copying; spinner shown.
  - Logs underlying error on failure.

### Phase 27.3 — Label the nine unnamed fields (P0) — ✅ COMPLETED
What changed:
- `frontend/src/components/Sidebar.js` — `type="search"` + `aria-label="Search conversations"`.
- `frontend/src/pages/selfimprovement/BetterMePage.js` — sr-only label for role input + `aria-label` for icon submit.
- `frontend/src/components/ContactsPanel.js` — sr-only labels + ids + aria-labels.
- `frontend/src/pages/selfimprovement/RunningPlansPage.js` — sr-only label/id for reschedule date.
- `frontend/src/pages/selfimprovement/GettingToKnowYouPage.js` — aria-labels for hidden file inputs + sr-only labels for label/note.

### Phase 27.4 — Make fake buttons real buttons (P0) — ✅ COMPLETED
What changed:
- `frontend/src/pages/selfimprovement/BetterMePage.js` — history chips → `<button>`.
- `frontend/src/pages/selfimprovement/GettingToKnowYouPage.js` — profile cards click target → `<button>`.
- `frontend/src/pages/selfimprovement/RunningPlansPage.js` — icon buttons now have aria-labels.

### Phase 27.5 — Fix My Plans bucketing (P0) — 🟨 IN PROGRESS
Work completed so far:
- Added module: `frontend/src/lib/plans-buckets.js`
  - `parseDue(raw)`
  - `bucketFor(plan)` → `done | missed | today | upcoming | unscheduled`
  - `dueLabel(plan)`

Remaining implementation steps:
1. Wire `bucketFor()` into counts, tabs, list filtering.
2. Add Today → “No date set” section for `unscheduled`, with “Schedule this” opening existing date picker.
3. Pinned “Do this next” uses `dueLabel()`.
4. Dev-only bucket-sum assertion.
5. Add a minimal reproducible test harness.

### Phase 27.7 — GTKY delete de‑emphasis + overflow + undo (P0) — 🔜 PENDING
Implementation summary (per brief): move delete behind overflow menu, add confirm, add 8s undo toast, keep counts synced.

### Phase 27.8 — “Why this?” provenance UI (P2) — NOT STARTED
- Decision confirmed: show quoted excerpts when available.
- Start with Overview only.

### Phase 27.9 — Actionable insight checklist persistence (P2) — NOT STARTED
- Decision confirmed: new table/collection per action item, linked to insight.
- Start with Career Paths only.

---

## Phase 28 — **Per‑route SEO/meta + In‑app 404** (P0) — NOT STARTED
Implementation steps:
1. Choose approach: existing SEO tooling if present; otherwise minimal DOM updates.
2. On route change, set `document.title` and `<meta name="description">`.
3. Provide route map for `/`, `/auth`, `/paywall`, and the 12 `/studio/*` roots.
4. Add `path="*"` route rendering `NotFoundPage`.

---

## Phase 29 — **Public footer + DRAFT legal pages** (P0) — NOT STARTED
Implementation steps:
1. Add `/privacy` + `/terms` pages marked **DRAFT**.
2. Add signed-in deletion info route (e.g. `/account/delete`).
3. Add footer to public pages only with exactly 4 links: Privacy / Terms / Contact / Delete my account.

---

## Phase 30 — **Landing page studio list: 3 groups + 12-route reconciliation** (P0) — NOT STARTED
Implementation steps:
1. Locate landing page component and studio selector.
2. Reconcile list/copy strictly against the 12 real studio roots.
3. Create 3 named groups; list all 12 studios; add one “what it produces” line each.
4. Rewrite “What you can do inside BrightMind” to describe only real routes (and explicitly describe non-route surfaces like chat as non-route).

---

## Phase 31 — **Face Analysis tabs + input labels** (P0) — NOT STARTED
### Phase 31.A — Face Analysis tab wiring + URL persistence
Implementation steps:
1. Locate the Face Analysis studio page component.
2. Drive selected tab from `useSearchParams()` (validate values).
3. Render per-tab panels (`TabsContent`) for each implemented tab.
4. For missing panels: disable `TabsTrigger` + tooltip “Coming soon”.

### Phase 31.B — Label four search-like inputs (placeholders unchanged)
- ✅ Search conversations: already done.
- 🔜 Search your writing
- 🔜 Search your library
- 🔜 Add a reminder or event

---

## Phase 32 — **Global Design Token Pass (Whole App)** (P0) — NOT STARTED
### Goal
- One coherent token system across all studios + public pages, per the exact spec.

### Implementation steps (high level)
1. Create single `frontend/src/tokens.css` containing all variables at the top (the only source of truth).
2. Ensure it is imported before other CSS (e.g., in `index.css` or app entry).
3. Update Tailwind/shadcn bridge (if needed) so utilities read from tokens.
4. Mechanical replacements across codebase:
   - backgrounds: `#fff`, `#f0f0f0`, `#f5f5f5` → surface tokens
   - colors: `#e3ab1c` → `hsl(var(--gold))`, `#b42227` → `hsl(var(--destructive))`
   - radii: delete px radii and non-spec rems; map to 0.75/0.5/9999
   - spacing/font sizes/shadows/measures → token usage
5. Collapse `--t1…--t7` into named tokens; delete duplicates.
6. Verification:
   - Grep for forbidden literals returns zero.
   - Manual spot-check: no layout shifts; only look-and-feel coherence.

---

## Phase 33 — **Library: zero-results empty state with clear filter** (P0) — NOT STARTED
Implementation steps:
1. Locate `/studio/library` filter UI and filtered results array.
2. When filtered length is 0, render:
   - copy: “Nothing pinned yet — pin an item to find it here”
   - a “Clear filter” button that resets filter state
3. Do not change filtering logic.

---

## Phase 34 — **Home: “Continue where you left off” strip** (P0) — NOT STARTED
Implementation steps:
1. Locate the home screen studio grid component.
2. Fetch/derive “recent” items using existing data/endpoints only:
   - last 3 conversations → link `/c/:convId`
   - last book-builder project → link `/studio/writing/book-builder/:projectId`
   - latest check-in → link to its existing route
3. Render a compact strip above the studio grid.
4. No new backend.

---

## Phase 35 — **Free vs Paid Copy Line (Landing + Sign-up)** (P0) — NOT STARTED
### Goal
- Add one accurate, non-negotiable line that prevents confusion about what’s free vs. what’s paid.

### Implementation steps
1. Inspect actual paywall guard logic (frontend route gating + backend subscription checks) to determine the *real enforced behavior*.
2. Add one line of copy to:
   - Landing page
   - Sign-up screen (`/auth`)
3. Copy must state:
   - **3-day free trial**
   - then **$10/month subscription**
   - plus exactly what is free vs. paid per the real enforcement.
4. Do not change pricing or paywall logic.

### Acceptance checks
- Copy matches actual enforcement (no invented limits).
- Copy matches pricing model exactly: “3-day free trial, then $10/month”.

---

## Next Actions (execution order)
1. **Finish Phase 27.5** (My Plans bucketing wiring + “No date set” section + dev assertion + test harness).
2. Phase 27.7 (GTKY delete overflow + confirm + undo).
3. Phase 28 (route titles/meta + NotFound route).
4. Phase 30 (landing page studio list grouping + route reconciliation).
5. Phase 35 (free vs paid copy line on landing + sign-up; requires reading paywall guard logic first).
6. Phase 29 (public footer + /privacy + /terms + delete-account info route).
7. Phase 31 (faceanalysis tabs + 3 remaining input labels).
8. Phase 33 (library empty state).
9. Phase 34 (continue-where-left-off strip).
10. Phase 32 (global token pass — biggest/riskiest; do last with careful greps + screenshots).
11. Phase 27.8 / 27.9 one screen at a time.

---

## Success Criteria (updated)
Already met (Phases 1–26):
- ✅ Memory exists across every studio.
- ✅ Interactive Query System (`/history`).
- ✅ Cost optimization.
- ✅ Usage Safety Net.

Phase 27 success criteria:
- ✅ Crisis numbers/links are tappable.
- ✅ Copy public link works reliably and is accessible.
- ✅ Listed fields have accessible names.
- ✅ Mouse-only interactive divs fixed (keyboard-accessible buttons).
- 🔜 My Plans tabs populate correctly; undated plans are reachable from Today.
- 🔜 GTKY delete is de-emphasized, confirmable, undoable.

Phase 28 success criteria:
- Titles/descriptions update on route change for required routes.
- Unknown route shows in-app Not Found screen.

Phase 29 success criteria:
- Public footer exists with exactly four links.
- `/privacy` and `/terms` exist and are clearly DRAFT.
- “Delete my account” goes to signed-in instructions.

Phase 30 success criteria:
- Landing page studio list matches the 12 real studio routes.
- 3 named groups; each studio has a one-line output description.
- “What you can do” copy describes only real routes (with explicit callouts for non-routes like Chat).

Phase 31 success criteria:
- Face Analysis tabs switch panels and persist in URL.
- Any unimplemented tab is disabled with “Coming soon” tooltip.
- All four search-like inputs have accessible names; placeholders unchanged.

Phase 32 success criteria:
- One `tokens.css` exists as the single source of truth.
- Grep returns zero matches for forbidden literals.
- No layout/wording/feature changes occurred.

Phase 33 success criteria:
- Zero filter results shows the exact empty state copy + clear-filter button.
- Filtering logic unchanged.

Phase 34 success criteria:
- Home shows “Continue where you left off” strip above studio grid.
- Links use existing routes only; no new backend.

Phase 35 success criteria:
- Landing page and sign-up screen each contain one line explaining free vs paid.
- Copy matches enforced paywall logic and explicitly states “3-day free trial, then $10/month”.

---

## Deferred / Out of Scope
- Large refactors (server.py/chatpage) remain postponed.
- Screenshot tool auth flakiness remains a tooling limitation.
- Phase 27 items 8–9 expand only after first-screen validation.
