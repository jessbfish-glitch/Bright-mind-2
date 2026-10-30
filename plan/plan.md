# Self-Improvement Depth, Visual Consistency, and a New Workshop Studio

This plan covers three pending items for BrightMind: finishing the "proof behind every claim" and "trackable action plan" features in the Self-Improvement studio, a visual consistency pass across the whole app, and a new Workshop studio for guided DIY/build projects.

## Who it's for

- Existing BrightMind subscribers already using the Self-Improvement studio, who want to see what their reports are actually based on and want a plan they can check off, not just read.
- Every BrightMind user, via the consistency pass — no new audience, just a less flat, more cohesive-feeling app.
- A new audience: people planning a DIY or woodworking project (a bed frame, a shelf, a deck) who want a guided plan, not just a chat answer.

## Core features and experience

**Why this? source links (Self-Improvement)**
Every AI-written claim on the Overview screen already has real source material behind it — the user's own past messages. This surfaces that: a small "Why this?" control under the report opens a panel listing the specific past entries that informed it, each with its date, which part of the app it came from, and a short quote in the user's own words. The same control is added to the other six Self-Improvement screens (Red Flags, Don't Sugarcoat It, Career Paths, Better Me, Getting to Know You, People) once Overview is confirmed working.

**Career Paths checklist**
The monthly plan on Career Paths currently just describes steps. Each step becomes a checkbox. Checking one off saves immediately and survives a reload or a new session. A small progress line ("2 of 6 done") sits above the plan. If the plan is regenerated later, steps that didn't change keep their checked state — regenerating never silently resets someone's progress.

**Design-token consistency pass**
No new feature — a visual cleanup applied to every studio and every public page, using the exact values already agreed: two background tones, three corner-roundness values, four spacing steps, six text sizes, one card padding, two shadow styles, and two content widths. Hardcoded one-off colors (the gold accent, the warning red) get pointed at the single color variables that already exist instead of being repeated as raw values. Nothing about layout, wording, or what any screen does changes — only how consistently it's styled.

**Workshop studio (new)**
A new studio, reached the same way as the other twelve (a tile on the home screen), for planning a build project. A person describes what they want to build (e.g. "a loft bed for a 9-year-old" or "a 6-foot garden shelf"), and the studio generates:
- a plain-language, step-by-step build plan
- a materials and cut list (what to buy, what size to cut it to)
- simple illustrative diagrams of the finished piece and its parts
- a basic safety checklist relevant to the project

Every generated plan carries a permanent, visible notice that it is guidance only — not a substitute for a licensed structural engineer, a contractor, or checking local building code, especially for anything load-bearing (like a loft bed) or anything that will carry a person's weight.

This first version deliberately does not include a 3D model viewer or real structural/load-bearing calculations — those are a much larger undertaking and are left for a later version, decided after this one is in use.

## User flow

**Why this?**: open a Self-Improvement report → tap "Why this?" under a claim → a panel opens showing the dated, quoted entries behind it → tap one to jump to that original conversation.

**Career checklist**: open Career Paths → see the monthly plan as a checklist → check off a step as it's done → progress line updates → plan can be regenerated later without losing checked steps.

**Workshop**: open the Workshop tile from the home screen → describe the project in a short form → get back a build plan, cut list, diagrams, and safety checklist, with the disclaimer shown at the top → save it, same as other studios save their output.

**Consistency pass**: invisible as a "flow" — it changes how existing screens look, not how they're used.

## UI/UX feel

Everything stays inside BrightMind's existing look and components — same fonts, same gold accent, same card/button/dialog style, light and dark mode both supported. The Workshop studio is themed consistently with the other twelve studios (its own accent color and icon, same card-grid and page patterns), not a visually separate product. The safety disclaimer is styled as a clear, persistent notice (similar to a warning banner), not a tiny footnote.

## Implementation phases

**Phase 1 — MVP (built now): Finish Self-Improvement**
"Why this?" source panel rolled out to all seven Self-Improvement screens, and the Career Paths checklist with persistent progress. This is the most contained of the three, extends work already partly in place, and was confirmed as the top priority if everything can't be done in one pass.

**Phase 2 — Visual consistency pass**
The app-wide design-token cleanup described above, done in one dedicated pass after Phase 1 so it doesn't get tangled up with Self-Improvement changes still in motion.

**Phase 3 — Workshop studio (first version)**
The new studio described above: project form, generated plan/cut-list/diagrams, safety checklist, and the permanent disclaimer. Reached from the home screen like any other studio.

Given typical effort for each phase, all three are unlikely to fit in a single very small budget — Phase 1 is sized to fit on its own; Phases 2 and 3 follow as budget allows, in that order.

## Assumptions

- "Why this?" shows a handful of real quoted excerpts with real dates per report (what the report was actually based on) rather than a citation attached to every individual sentence — true sentence-by-sentence sourcing isn't something the current reports can support without a much larger rework.
- Career Paths progress is stored as its own record per step, linked to the plan that produced it, so steps can be tracked independently of the plan's text.
- The design-token pass uses only the values already agreed in this conversation; no new colors, spacing, or type sizes are introduced.
- Workshop is positioned as a thirteenth studio under the same access and subscription rules as the other twelve (no separate pricing or free tier).
- Workshop's diagrams are simple illustrative images of the project, not precision, to-scale technical drawings.
- The safety disclaimer is static, permanent text shown with every generated plan — it does not change based on project type or attempt to assess real-world risk.
- No new third-party services are introduced by any of the three items.
