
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

