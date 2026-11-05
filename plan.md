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

- **COMPLETED (this session; Phase 1 MVP of "The Living Companion & Hands-Free Presence Layer"):**
  - Companion is now **always present and roaming** (not pinned), with everyday reactivity.
  - **Three intensity modes** (Fully Immersed / Medium / Off) shipped + Settings control.
  - **Fifth “concerned” state** shipped (warm serious pulse) using existing Mood Engine signal.
  - Presence Layer companion now **massive + aura**, with dark jewel-toned backdrop + crisp glass controls.
  - Companion color/glow now reads as **mood-first** with only a faint studio tint trace (not a background mirror).

- **COMPLETED (previous session):** Voice Mode wiring verified end-to-end (mic → STT → chat → TTS → playback amplitude drives entity state).
- **COMPLETED (previous session):** Added **Claude Opus 5.5** as a selectable model.
- **COMPLETED (previous session):** Switched forgot-password email from mocked SendGrid to **Emergent Managed Email (Resend-backed)**.

- **NEXT (P0):** Finish applying the dark jewel-toned + glass system to the **core chat workspace shell** (`/c/:id`) and remaining “flat/light” surfaces.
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

#### Critical decisions already confirmed **(LOCKED)**
1) Mood does **NOT** recolor page backgrounds; mood drives companion glow/motion only.
2) Sequencing: redesign + Voice Mode together; prioritize Presence Layer experience.
3) Voice provider: OpenAI TTS via `EMERGENT_LLM_KEY`.
4) Companion fidelity: physically-based liquid glass/chrome (no placeholder).
5) Microphone is **OFF** until the Presence Layer “Voice Active” switch is enabled.

---

#### Phase 7A — Environmental Canvas (Dark Jewel Backgrounds) **(PARTIAL)**
**State:** `studioEnvironments.js` produces deep jewel washes; however some app shells still read light/flat.

**Delivered earlier:**
- `frontend/src/lib/studioEnvironments.js` provides deep jewel wash gradients per studio.
- `StudioEnvironment` layer is fixed + interactive pointer-follow wash.

**Still needed:**
- Unify the rest of the app’s global surface tokens so “default” screens don’t look cream/white.
- Ensure glass surfaces use `backdrop-blur: 20px` where required.

---

#### Phase 7B — Living Companion + Presence Layer + Voice Mode **(PHASE 1 MVP COMPLETE; Phase 2/3 deferred)**

**Delivered (previous sessions):**
- Backend TTS: `POST /api/voice/speak` (OpenAI `tts-1` via emergentintegrations).
- Frontend voice loop: `useVoiceMode.js` mic → VAD → recorder → `/api/transcribe` → `/api/conversations/{id}/chat` → `/api/voice/speak` → playback amplitude drives companion.
- 3D Entity: R3F + drei `MeshTransmissionMaterial` + interactive “poke/drag” distortion + light trail.

**Delivered THIS session (approved plan: Phase 1 MVP):**
1) **Roaming companion (always present, never pinned):**
   - `FloatingCompanion.js` rewritten to drift between edge-biased waypoints.
   - Slow, organic CSS transitions.
   - Verified with two screenshots ~7s apart showing relocation on the Hub.
2) **Everyday reactivity (outside voice):**
   - Typing: parks in a corner + shrinks while the user is actively typing; resumes after ~1.8s idle.
   - Mouse movement: nudges away when cursor gets close (threshold scaled by intensity).
   - Studio switches: re-targets + brief scale pulse on route change.
3) **First-touch guidance (light):**
   - A percentage of re-targets attempt to locate a likely primary action (send/submit/CTA) and lean nearby.
4) **Three intensity modes:**
   - Added to PrefsContext (`companionIntensity` persisted in localStorage).
   - Settings drawer now has “Companion” segmented control: Fully Immersed / Medium / Off.
   - **Off mode** becomes a static corner symbol; tapping still opens Presence Layer (verified).
5) **Fifth state — “concerned” (“something worth pausing on”):**
   - Added `hooks/useCompanionAlert.js` subscribing to existing Mood Engine.
   - Trigger: mood becomes `tense` at real intensity; holds for 7s.
   - Applies to roaming companion + Presence Layer (only overrides when otherwise idle).
6) **Thinking state redefined:**
   - `ai_thinking` no longer spins; it pulls inward and emits small warm bubbles rising/gathering.
7) **Mood-first color framing:**
   - Companion’s lens color is now mood-driven with only a 16% studio tint trace.
   - Prevents “mirror/lens of background” feel.
8) **Presence Layer scale + aura:**
   - Companion now `clamp(260px, 60vmin, 620px)` (bounded by 82vw/58vh).
   - Added translucent glass aura (radial gradient + blur + glow).
   - Verified on desktop and mobile with **no overflow**.

**Still needed (to declare Phase 7B fully complete for publish):**
- Manual real-browser mic permission + VAD sensitivity sanity check (short).
- (Optional) Tune guidance targeting selectors per studio pages (if any false positives show up).

**Deferred to Phase 2 (explicitly):**
- Per-user adaptive learning of reactions over time.
- Deeper contextual guidance (settling behind a specific next-step button).
- Wider emotional range/ambient variations beyond the functional states.

**Deferred to Phase 3 (explicitly):**
- Memory/continuity across visits.
- Multi-finger / richer touch interactions.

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

### Phase 9 — Forgot Password: Emergent Managed Email (Resend) **(COMPLETED)**
**Delivered:**
- `backend/email_service.py` created (guardrail-gated `send_email`).
- `backend/password_reset.py` rewired to use Emergent Managed Email.
- `backend/.env` updated with `EMERGENT_EMAIL_KEY` and `EMAIL_FROM_NAME`.
- Verified with a live send + `/api/auth/forgot-password`.

---

### Phase 10 — AI Model Picker **(PARTIAL; per-conversation works; per-studio persisted prefs NEXT)**
**Delivered:**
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

### A) Publish readiness — confirm companion MVP stability (P0)
1) Manual real-browser voice permission test (mic gate: only after Voice Active).
2) Confirm roaming doesn’t obstruct critical controls on key pages (`/`, `/c/:id`, a couple studios).
3) If needed: adjust waypoint set and guidance selectors.

### B) Finish the Dark Jewel Glassmorphism sweep (P0)
1) Re-theme `/c/:id` chat workspace shell (Sidebar/TopBar/Composer).
2) Ensure glass blur = 20px on key containers.
3) Remove remaining light/flat backgrounds on authenticated app pages.

### C) App-wide finishing touches (P1)
- Extend micro-interactions to remaining “most-used controls” surfaces (beyond Button/Input primitives) if gaps remain.

### D) Per-studio persisted model prefs (P1)
- Implement backend storage + settings UI.

---

## 4) Success Criteria
- **(MET)** Presence Layer is dark jewel-toned with crisp white/cream frosted glass negative space; matches “Entity is the UI.”
- **(MET)** Presence Layer companion is **massive** (½–¾ of screen including aura) without overflow.
- **(MET)** Companion is **always present and roaming** (Fully/Medium), and static corner symbol in Off, with tap-to-open Presence Layer in all modes.
- **(MET)** Companion shows 5 visible states, including a calmer, serious “concerned” state (no alarm).
- **(MET)** Voice Mode loop is end-to-end real (STT + chat + TTS) and drives entity states; mic is gated behind Voice Active.
- **(MET)** Claude Opus 5.5 is selectable and resolves correctly in backend.
- **(MET)** Password reset emails send via Emergent Managed Email (Resend-backed).
- **(IN PROGRESS)** Entire authenticated app shell (especially `/c/:id`) matches the dark jewel glassmorphism mandate — no flat/light regressions.
- **(NEXT)** Per-studio persisted model preferences exist and are honored by backend routing.
- **(DEFERRED)** Entity z-index choreography (slipping behind glass cards) implemented safely without breaking interaction.
