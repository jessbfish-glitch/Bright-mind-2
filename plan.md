# BrightMind — Living AI Hub + 3D Entity UI + Voice Mode + Managed Email + Model Picker — Plan (Updated)

## 1) Objectives
- **COMPLETED:** Mood Engine end-to-end across the app with human-like smoothing and reduced-motion support.
- **COMPLETED:** Preserve the existing 3-tier navigation journey (Hub → Studio → Workspace) while mood only affects companion glow/motion (not page backgrounds).
- **COMPLETED:** Workshop 3D Cut-List Blocks (mini‑CAD blocks + fraction parsing) + crash fix (visual-edits instrumentation skip).
- **COMPLETED:** Book Builder Shutterfly-style page-flow editor (uploads + tray + drag-and-drop spreads).
- **COMPLETED (behavioral mandate):** Truth-first assistant stance (`LIGHT_HONESTY_DIRECTIVE`) retained.
- **COMPLETED (vital integrity safeguard):** Patterns are immutable/read-only.

- **IN PROGRESS (P0, design mandate — revised):** **Dark jewel-toned Glassmorphism** redesign.
  - **Non-negotiables (LOCKED):**
    - Global background canvas is **dark jewel-toned** (amethyst/emerald/sapphire blend toward near-black), never flat/white.
    - UI “negative space” = **crisp white/cream** frosted glass surfaces.
    - **Glassmorphism required**; key containers must use `backdrop-filter: blur(20px)` (or the closest stable Tailwind equivalent).
    - No browns/earth tones.
  - **Entity is the UI:** the 3D liquid-chrome companion is the focal point; Presence Layer is the hero interaction.

- **COMPLETED (this session):** Presence Layer redesign to match the **dark jewel-toned** spec + crisp glass negative space.
- **COMPLETED (this session):** Voice Mode wiring verified end-to-end (mic → STT → chat → TTS → playback amplitude drives entity state).
- **COMPLETED (this session):** Added **Claude Opus 5.5** as a selectable model.
- **COMPLETED (this session):** Switched forgot-password email from mocked SendGrid to **Emergent Managed Email (Resend-backed)**.

- **NEXT (P0):** Finish applying the dark jewel-toned + glass system to the **core chat workspace shell** (`/c/:id`) and other remaining “flat/light” surfaces.
- **NEXT (P1):** True **per-studio model preference** (persisted studio defaults), beyond per-conversation picker.
- **DEFERRED (P1/P2):** “Entity slips behind glass cards” choreography (z-index/portal strategy) — high risk/complexity.

---

## 2) Implementation Steps

### Phase 1 — Core POC (Isolation) + Stabilize (Mood Engine) **(COMPLETED)**
1) Backend mood classification attached to assistant messages.
2) Frontend smoothing + reduced-motion.
3) App-wide propagation.

---

### Phase 2 — V1 App Rollout (Entire App) + E2E Verification **(COMPLETED; regression recommended)**
- Mood Chip visible across Hub/Chat/ThemedStudioShell.

---

### Phase 3 — Workshop 3D Cut-List Blocks (Mini‑CAD) **(COMPLETED)**
- Orbitable labeled blocks + hover highlight + show/hide all.
- Fraction + mixed fraction parsing.
- Visual-edits instrumentation bypass for R3F stability.

---

### Phase 4 — Book Builder “Shutterfly-style” Page-Flow Editor + Upload Photos **(COMPLETED)**
- Upload endpoints, tray, spread canvas, autosave, drag-and-drop.

---

### Phase 5 — “Truth-First” Growth Persona (Behavioral Core) **(COMPLETED)**
- Must remain.

---

### Phase 6 — Memory-Integrity Safeguard (Patterns are immutable) **(COMPLETED; vital)**
- Patterns user mutation removed; UI read-only.

---

### Phase 7 — Dark Jewel-Toned Glassmorphism Redesign + Entity UI + Voice Mode **(IN PROGRESS; major progress shipped)**

#### Critical decisions already confirmed (ask_human) **(LOCKED)**
1) Mood does **NOT** recolor page backgrounds; mood drives companion glow/motion only.
2) Sequencing: redesign + Voice Mode together; prioritize Presence Layer experience.
3) Voice provider: OpenAI TTS via `EMERGENT_LLM_KEY`.
4) Companion fidelity: physically-based liquid glass/chrome (no placeholder).

---

#### Phase 7A — Environmental Canvas (Dark Jewel Backgrounds) **(PARTIAL)**
**State:** `studioEnvironments.js` currently produces deep jewel washes, but the wider app still has areas that read “light/flat” (especially auth + chat shell UI).

**Delivered earlier:**
- `frontend/src/lib/studioEnvironments.js` provides deep jewel wash gradients per studio.
- `StudioEnvironment` layer is fixed + interactive pointer-follow wash.

**Still needed:**
- Unify the rest of the app’s global surface tokens so “default” screens don’t look like a cream/white marketing site.
- Ensure glass surfaces use `backdrop-blur: 20px` where required.

---

#### Phase 7B — Floating 3D Companion + Presence Layer + Voice Mode **(COMPLETED for Presence Layer; Voice loop verified)**
**Delivered (previous sessions + confirmed this session):**
- Backend TTS: `POST /api/voice/speak` (OpenAI `tts-1` via emergentintegrations).
- Frontend voice loop: `useVoiceMode.js` mic → VAD → recorder → `/api/transcribe` → `/api/conversations/{id}/chat` → `/api/voice/speak` → playback amplitude drives companion.
- 3D Entity: R3F + drei `MeshTransmissionMaterial` + interactive “poke/drag” distortion + light trail.

**Delivered THIS session (P0):**
- **Presence Layer redesigned to dark jewel-toned backdrop** with crisp white/cream frosted-glass negative space:
  - Background: dark jewel radial/linear gradients toward near-black.
  - Controls (Voice Active pill, transcript pill, input bar, Mute & Exit): `bg-white/85–90` glass.
  - Text: flipped to cream/white for legibility.
- Verified via essential screenshots (desktop + mobile).

**Still needed to declare Phase 7B fully complete:**
- Real user browser mic-permission + VAD sensitivity sanity check (small manual QA pass).

---

#### Phase 7C — Core Workspace Shell Re-theme (Chat + App Chrome) **(NEXT; P0)**
**Goal:** Stop “flat/light” surfaces across `/c/:id` chat workspace and other global shells.

Work items:
1) Re-theme Chat workspace shell (Sidebar/TopBar/Composer background surfaces):
   - Dark jewel-toned canvas remains behind everything.
   - Foreground surfaces become crisp glass/cream cards.
   - Ensure `backdrop-filter: blur(20px)` for nav + key panels.
2) Remove/limit “gold-centric” remnants where they conflict with jewel theme.
3) Ensure contrast compliance for body text.

Constraints:
- Keep motion micro-interactions transform/opacity only.
- Avoid large refactors of routing/layout unless necessary.

---

### Phase 8 — Fix recurring memory extraction JSON parsing error **(COMPLETED)**
- `_extract_json` added in `memory_service.py`.

---

### Phase 9 — Forgot Password: Emergent Managed Email (Resend) **(COMPLETED this session)**
**Delivered:**
- `backend/email_service.py` created (guardrail-gated `send_email`).
- `backend/password_reset.py` rewired to use Emergent Managed Email.
- `backend/.env` updated with:
  - `EMERGENT_EMAIL_KEY=...`
  - `EMAIL_FROM_NAME=BrightMind`
- Verified with a live send (received provider email id) and by calling `/api/auth/forgot-password` successfully.

---

### Phase 10 — AI Model Picker **(PARTIAL; per-conversation works; per-studio persisted prefs NEXT)**
**Delivered THIS session:**
- Added **Claude Opus 5.5** model key:
  - Backend: `llm_common.py` `MODEL_MAP['claude-opus-5-5'] = ('anthropic','claude-opus-5-5')`.
  - Frontend: included in ChatPage + HelpPage model lists.
- Verified model appears in existing topbar model picker UI.

**NEXT (Per-studio model prefs, persisted) — P1:**
1) Data model:
   - Add `studio_model_prefs: { [studio_key]: model_key }` to user record.
2) Backend endpoints:
   - `GET /api/settings/studio-models`
   - `PUT /api/settings/studio-models`
3) Routing integration:
   - `effective_model_key(user, studio_key, explicit_model)` helper.
4) Frontend settings UI:
   - Settings drawer section with per-studio dropdown.

---

## 3) Next Actions (Immediate)

### A) Finish the Dark Jewel Glassmorphism sweep (P0)
1) Re-theme `/c/:id` chat workspace shell (Sidebar/TopBar/Composer).
2) Ensure glass blur = 20px on key containers.
3) Remove any remaining light/flat backgrounds on authenticated app pages.

### B) Minimal verification only (per 33-credit constraint)
- 1 desktop + 1 mobile screenshot pass on:
  - Hub
  - Chat workspace (`/c/:id`)
  - Presence Layer
- Manual mic permission test in a real browser once.

### C) Per-studio persisted model prefs (P1)
- Implement backend storage + settings UI.

---

## 4) Success Criteria
- **(MET)** Presence Layer is dark jewel-toned with crisp white/cream frosted glass negative space; matches “Entity is the UI.”
- **(MET)** Voice Mode loop is end-to-end real (STT + chat + TTS) and drives entity states.
- **(MET)** Claude Opus 5.5 is selectable and resolves correctly in backend.
- **(MET)** Password reset emails send via Emergent Managed Email (Resend-backed).
- **(IN PROGRESS)** Entire authenticated app shell (especially `/c/:id`) matches the dark jewel glassmorphism mandate — no flat/light regressions.
- **(NEXT)** Per-studio persisted model preferences exist and are honored by backend routing.
- **(DEFERRED)** Entity z-index choreography (slipping behind glass cards) implemented safely without breaking interaction.
