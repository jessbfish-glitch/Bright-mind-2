
## 2026-06 update
- Companion (CompanionScene.js): finished shape-shifting gestures (fold, expand, shrink, lengthen, cringe, jump, laugh); each new state triggers its own reaction; tap = laugh/jump, poking again = cringe; color fades smoothly between moods; soft glow aura whose reach and brightness change with emotion. Removed the white glass bubble around the floating companion.
- Chat workspace (/c/:id): now dark jewel-toned glass (scoped `dark chat-jewel` class on ChatPage + CSS in index.css/App.css); inputs are frosted dark glass.
- Studio Cards: still BLOCKED, waiting for the user's reference image. Do not touch.
- Backlog: per-studio model memory (P1), push-to-talk (P2), lazy-load studio cards (P2), workspace refactor (P3).

## 2026-06 update 2 — reference-image companion + push-to-talk
- CompanionScene.js rewritten: iridescent marbled orb (procedural canvas swirl texture, no downloads) that drifts between opaque and see-through, with a glowing inner core, a short spiral flowing out beneath it that coils/uncoils with mood (winds up before hops), a faint mirrored reflection + light pool. New gestures: zoom and pause (plus fold/expand/shrink/lengthen/cringe/jump/laugh). Camera at [0,-0.5,5.4]. Floating size 150px.
- Push-to-talk: useVoiceMode.pttStart/pttEnd; useHoldToTalk hook; voice hook lifted into CompanionLayer and shared by FloatingCompanion (hold the companion; tap still opens) and PresenceLayer ("Hold to talk" button, hidden when hands-free is on).

## 2026-06 update 3
- Presence Layer fully dark: Voice Active pill, transcript chip, omni input (#presence-omni-input CSS override in App.css), typed reply card and Mute & Exit are frosted dark glass.
- Per-studio model memory (account-wide): PUT /api/auth/studio-model {studio, model} -> users.studio_models.{key}; returned by /api/auth/me. ChatPage restores the saved model when the studio (studioForMode(mode).key) changes; changeModel saves it.

## 2026-06 update 4
- Spoken reply text after hold-to-talk: useVoiceMode exposes pttReplyText/clearPttReply (set only for push-to-talk turns). PresenceLayer shows it in a dark card (presence-ptt-reply); FloatingCompanion shows a small dark card above/below the companion (floating-companion-ptt-reply), with a close button, auto-hides 20s after speaking ends.


## 2026-06 update 5 — particle-cloud companion (user reference: glowing particle construct)
- CompanionScene.js rewritten again: companion is now a free-flowing luminous particle cloud (2600 motes, single shader draw call, additive). Dense bright core, iridescent cyan/magenta tints over mood colour, a share of motes drift outward and dissolve, then re-form. Soft radial CSS mask so no box/edge. Same gestures (fold/expand/shrink/lengthen/cringe/jump/laugh/zoom/pause) via shader uniforms; state reactions + tap (pokeKey).
- NOTE: R3F clones the `uniforms` prop — per-frame updates must go through `pointsRef.current.material.uniforms`. Also GLSL smoothstep with reversed edges is undefined (use 1.0 - smoothstep).
- FloatingCompanion: visual cloud is min(440px, 92vw), pointer-events none; a 150px invisible centre button handles tap (open) / hold (talk). Presence Layer: frosted disc removed, cloud canvas at 165% of its slot.
- User chose: "much bigger roaming companion" + "free-flowing cloud only".

## 2026-06 update 6 — no parking, never blocks controls
- FloatingCompanion: corner parking removed. At rest (no activity for 7s) it drifts to a dim (opacity 0.22), slightly larger centre position in the background (REST {0.5,0.42}). Activity (typing, voice, alerts, route change, PTT reply) wakes it to roam mid/upper side margins (bottom/composer area excluded); while typing it moves to an upper waypoint.
- Tap/hold target auto-disables (pointer-events none) whenever any app control (button/link/input/role=button etc.) sits beneath it — checked every 700ms via elementsFromPoint. Verified on mobile: no app control is covered.
- Off mode still shows the small Sparkles button bottom-right (user's explicit setting).


## 2026-06 update 7 — speed/battery/accessibility + real 3D Workshop
- Route pages lazy-loaded (React.lazy + Suspense in App.js; AuthPage/NotFound eager). Companion three.js canvas lazy-loaded in FloatingCompanion/PresenceLayer.
- Companion: frameloop="demand" + FrameDriver (60fps active, 30fps resting/low-power, 15fps reduced motion); useDeviceTier (≤4 cores, ≤3GB, data-saver, battery ≤20% unplugged → 45% particles, dpr 1); cloud parts around the pointer/finger (uPointer/uRepel).
- First-time tip (localStorage bm_companion_tip_seen); vibration on hold start/stop; hold Alt (Option) to talk (useAltPushToTalk, cancels on other keys); friendlyError/friendlyMicError (lib/friendlyError.js) used in voice + chat; sr-only aria-live regions in CompanionLayer; aria-pressed on hold button; MotionConfig + .bm-reduced-motion class + prefers-reduced-motion CSS.
- Smaller pictures: Unsplash URLs → fm=webp&q=60&w≤640; loading="lazy" decoding="async" on all <img>.
- Workshop: reference-photo/3D-plane removed. POST /api/workshop/parts (workshop.py, gpt-5.1 JSON → sanitized parts with real sizes, assembled positions, steps, hardware; saved in workshop_builds), GET /api/workshop/builds/{id}. Frontend components/workshop/{WorkshopBench.jsx, WorkshopPart.jsx, workshopLayout.js}: parts laid flat on a bench, drag onto glowing ghost outline to snap, rotate X/Y/Z, measurement labels, assembled view, step guide, progress counter, "Get the full written plan" → chat.
- NOTE: dev-only visual-edits babel plugin breaks R3F; components/workshop is now in R3F_FILE_EXCLUDE_RE in craco.config.js (needs frontend restart + file touch to bust babel cache).


## 2026-06 update 8 — Quantum Core hub + companion out of the way
- Hub studio cards replaced by components/hub/StudioDeck.jsx + StudioSignatures.jsx (user's "Quantum Core Hub" brief): obsidian #07090E console with noise + slow light leaks (sky/purple/amber/crimson, follow the ignited card), smoked sapphire glass cards with varying opacity, thin cream outlines in gutters, desktop bento grid (auto-rows minmax(200px,auto), varying spans), mobile horizontal snap deck; IntersectionObserver ignition (data-active), unique SVG signature per studio, tap → compress → full-screen morph overlay → /studio/{key}. No photos. Shows all 16 studios (brief said 14).
- Companion: while scrolling (scroll/wheel/touchmove, capture) it sinks behind page layers (z-index -1, opacity 0.18, tap disabled) and returns 1.2s later; swipes starting on its button scroll the content underneath (findScroller + scrollBy); canvas non-interactive = pointer-events none (testing agent fix). Tip/reply bubbles clamp to the screen edge.
- Tested: iteration_31 + iteration_32 (100% of requested checks).



## 2026-06 update 9 — hub readability + 4 features
- Hub text contrast fixed: hero/section labels use light ink (HERO_TEXT/HERO_MUTED) on the always-dark hub wash; translucent panels raised to bg-white/90; deck taglines white/85; non-centred cards 80% opacity; resting companion opacity 0.14 and it moves to a side spot when it wakes.
- Live card stats: stats[key].latest {id,title} → "continue" link on each card (studio-card-{key}-latest).
- Card reordering: dnd-kit sortable in StudioDeck (REORDER/DONE toggle); PUT /api/auth/studio-order → users.studio_order (returned by /auth/me).
- Saved builds: GET /api/workshop/builds; list on Workshop page (workshop-saved-builds).
- Swap parts: PATCH /api/workshop/builds/{id}/parts/{pid} {material} (instant) or {size} (AI refits the connected pieces, keeps ids); edit panel in WorkshopBench; placement progress kept across edits.
- Tested: iteration_33 (backend 8/8, frontend 100%).

## 2026-06 update 10 — print preview, quick actions, build sharing, mobile pass, saved subject chats
- Book print preview (components/book-builder/PrintPreview.jsx + BookPrintPage.jsx): pick Square 8x8 / Portrait 8.5x11 / Landscape 11x8.5 (saved per book in localStorage), spreads on desktop, safe-margin guides, warns when text runs off a page (link to edit). Printing renders real-inch pages into #bm-print-root (portal on body) with @page size; prints at home only. Used by: Book Builder "Print preview" button, the shell's top PDF button on Book Builder (ThemedStudioShell onPrint prop → 'bm-book-print' event), and the finished book viewer's "Print / PDF" (PictureBookViewer). Title page is added when no cover is chosen. Self-verified: print output has all words + images.
- Studio card quick actions: press-and-hold (480ms), right-click, or Menu key on a hub card → StudioQuickMenu (Start new project / Open studio / 3 recent). stats[key].recent added in StudiosHome.
- Workshop build sharing: POST/DELETE /api/workshop/builds/{id}/share, public GET /api/workshop/shared/{token}; /build/:token page (SharedBuildPage) opens WorkshopBench readOnly in assembled view. /build/:token added to craco SPA route allowlist (dev server 404s unknown paths).
- Mobile pass: companion smaller (clamp(220px,60vw,440px)) and lighter on phones; companion sinks behind any open dialog/menu; tip bubble clamped on-screen; hub glass blur lighter + light leaks still on phones/low power; studio hero now on a light frosted strip (title readable); studio header 36px tap targets, back label truncates; chat composer uses short placeholder on phones; print preview toolbar wraps on phones.
- "Ask about…" SubjectChat threads now save to history: /api/subject-chat creates/reuses a conversation (conversation_id), stores both messages; UI shows "Saved to your history" link.
- Production report (live site): companion + subject chats not replying → sent to deployer debug (RCA pending). Preview works.
- NOT yet tested by testing agent (user paused for credits).

## 2026-06 update 11 — wraparound book cover
- Print preview has a "Pages | Wrap cover" switch. Wrap cover (components/book-builder/WrapCover.jsx + CoverPanel.jsx): back (plain colour) | spine (title · author, shown when ≥0.2in) | front (cover image + title + author), 0.125in bleed, dashed trim/fold marks.
- Spine width worked out from page count + paper (one-sided 0.004in/sheet, two-sided, thick photo 0.009in) + 0.0625in, with ±0.03in nudges and reset. Author, colour, paper, nudge saved per book in localStorage (bm-book-cover-{id}); author also remembered globally.
- Home printing: cover is split across Letter landscape sheets (0.25in margin, 0.5in overlap) with red "cut here" lines and per-sheet instructions; @page switches to 11x8.5 for cover prints. Self-verified: 8.5x11 book → 17.38x11.25in cover on 4 sheets.
- Live-site chat not replying: debug request sent to deployer twice; RCA still pending.

## 2026-06 update 12 — live replies fix, blurb, spine fit, checklist
- Live voice/companion bug (deployer RCA): useVoiceMode read `assistant.content`; backend returns `assistant.text` → empty speak → 400. Fixed (lines 112, 249). LLM key in prod is healthy.
- "Ask about…" (SubjectChat) threads: conversation now stores subject_label + subject_context; /conversations/{id}/chat injects that background so "Continue in full chat" keeps context (verified: follow-up answered from context). Link restyled "Saved to your library · Continue in full chat →".
- Back cover blurb: POST /api/book-blurb (gemini-2.5-flash) drafts 40-70 words from page text; editable in Wrap cover panel; saved to book project `cover_blurb` (Book Builder) or localStorage (picture-book viewer). Rendered centred on the back cover.
- Spine title now shrinks to fit (thickness and height); shown on spines ≥0.08in.
- Print & bind checklist (PrintChecklist.jsx) in the Wrap cover panel, plus optional printable instruction sheet appended to cover prints (default on).
- Needs redeploy for live. Testing agent not run (credits); curl-verified blurb + context continuation.

## 2026-06 update 13 — iOS print fix, Workshop checker/lumber/hardware/safety, page layout editor, GA tag
- iOS Safari printing: print pages stay mounted while preview is open; Print disabled until images load; window.print() called synchronously (lib/printNow.js used by chat export, studio, library, doc dialog); print CSS un-locks scroll. Tested (iteration_34).
- Workshop (backend/workshop.py + workshop_geometry.py, workshop_safety.py, workshop_lumber.py): AI work runs as background jobs (POST returns job_id; GET /api/workshop/jobs/{id}); LLM call runs in a worker thread so the server isn't blocked. Plain-code geometry checker (overlap/duplicate >1/8in, unsupported, outside envelope, size mismatch, framing flat/vertical/wrong direction, ledger not on wall, boards not owned) runs before every save; AI patch-fix loop up to 2 rounds. Max 120 parts, hardware separate (`fasteners` with joins/at/size/pilot/spacing/how). Walls chosen by AI, togglable. Safety checks (joint fasteners, ledger spacing, joist hangers, joist spans, guard rails, ladder rungs) pass/warn/fail + disclaimer. My lumber (GET/PUT /api/workshop/lumber), Use my lumber, cut list + to-buy; piece actions shorten/swap/remove with preview/apply/undo. Snapping now requires correct orientation (height) and a placed supporting piece below.
- Real AI runs: stool, wall shelf, loft bed 81x72x43 all still had 2+ problems after 2 fix rounds (AI fixes don't fully converge); small shelf with own lumber left 1 problem (used a 1x3 not owned).
- Book Builder: per-page layout editor in Print preview (drag/resize text & picture boxes, sliders, text size + auto fit); section.frame / font_scale stored; text auto-shrinks to fit.
- Google Analytics tag G-3Y4VR520SH in public/index.html (SPA page changes rely on GA4 enhanced measurement).
- /workshop redirects to /studio/workshop. Tested iteration_35.

## Backlog
- P1: Make AI geometry fixes converge better (e.g. plain-code auto-nudge for small overlaps/gaps before asking AI)
- P1: Apply uses current saved doc, not the previewed one (low risk)
- P2: Companion tooltip covers Workshop edit controls on 390px; accessibility sweep; specialized workspaces refactor
