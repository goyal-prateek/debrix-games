# Original batch two

Approved scope: Arrow Garden, Pocket Hoops, Orbit Dodge and Block Grove, delivered in that order. Existing Astro/React/TypeScript layouts and theme remain the foundation. No login, stored runs, high scores, ads, backend or new game-engine dependency. All progress is memory-only. Each game receives a design artifact before implementation, pure rules tests, mobile browser checks and real HTTPS gameplay review before catalog inclusion.

## Design and acceptance

Arrow Garden: an ivory 6×6 garden with sage segmented arrow stems and orange exit feedback. Tap a stem's 44px-or-larger head to slide the whole arrow out along its head direction if the path is clear. A blocked tap gently marks the blocker and never costs a life. Clear all arrows; Next garden moves through a validated set of increasingly involved layouts. Score counts cleared arrows; Garden shows the current layout. Native buttons support keyboard activation. Design ready, blocked, sliding, cleared, paused and fresh-run states. Every authored layout must solve using the same exit rules. No time pressure or forced failures.

Pocket Hoops: dark ink court, terracotta basketball, ivory rim and dotted aim preview. Drag from the ball to aim toward the hoop and release to shoot; keyboard angle buttons and Shoot provide an alternative. One ball, gravity, rim/backboard collisions, downward basket detection, three misses per run and score. Ready/aiming/flying/basket/miss/game-over states. Keep aim unobscured by the finger, bound simulated frame time, pause in-flight physics, and reset before retry.

Orbit Dodge: sage circular arena, ivory player orb and terracotta hazards. Hold and drag the orb, with arrow-key movement on desktop. A deliberate Start precedes play. Survive readable waves from the arena edge, gain current-run seconds, then retry immediately after collision. Hazards begin away from the player and spawn with a visible warning. Keep simulation deterministic, bounded and independent of display frame rate; pause clears input. No impossible instant spawns. Ready/running/warning/hit/game-over states.

Block Grove: ivory/sage 8×8 board with three coloured shape offers. Select an offer then tap an anchor cell, or drag with a ghost above the finger; arrow keys and Enter support focused placement. Preview valid/invalid placements before committing. Filled rows and columns clear together and award exact points; pieces never rotate implicitly. Deal three new shapes after all three are used. No placements among the remaining offers ends the run. Board and cells never change size. Ready/selected/invalid/clearing/paused/game-over states. Deal distribution stays independent of player value or advertising.

## Release sequence

For each title: design SVG and written state/interaction notes → pure rules and boundary tests → React rendering/input → local Chromium and mobile WebKit gameplay/accessibility/layout checks → candidate deployment on games.debrix.io → native emulated mobile input and desktop real-gameplay review → review evidence → catalog release. Do not list unreleased titles in search, categories or sitemap. Physical iPhone/Android certification remains separate from emulation.

## Implementation

Colocate each game's rules, component and CSS under src/games. Reuse GameShell and useAnimationPause where useful; avoid a generic engine. React state handles discrete events; continuous physics uses requestAnimationFrame with capped/substepped elapsed time and direct SVG/DOM or Canvas rendering. Scope touch containment to interactive scenes. Respect reduced motion for decorative effects. Provider URLs are allowlisted. Candidate play pages live under /qa/originals and are noindex; internal game documents stay under /originals and are noindex.

Tests: `npm test`, `npm run check`, `npm run build`, and `npm run test:browser` with supported Node 22.23.5. Use explicit browser test files locally because another chat has an unrelated Ridge Run prototype in progress. Stage only this batch's changes. Keep catalog tests requiring live-origin reviews and screenshots from both engines.

## Checkpoints

- [x] Arrow Garden designed, implemented, live-reviewed and catalogued.
- [x] Pocket Hoops designed, implemented, live-reviewed and catalogued.
- [x] Orbit Dodge designed, implemented, live-reviewed and catalogued.
- [x] Block Grove designed, implemented, live-reviewed and catalogued.

Arrow Garden: candidate commit 128509e passed 29 unit checks and 60 browser checks. Native touch review and six focused live checks passed on games.debrix.io before catalog release ebd98d3 (workflow 46193277542). Public catalog card and real player smoke passed after deployment. Evidence is in docs/qa/originals/verification.json.

## Orbit Dodge design and local verification

The design in `docs/design/batch-two/orbit-dodge.svg` was inspected before its rules/component were written. The entire arena accepts dragging; the orb follows 24 screen pixels above a touch, avoiding finger occlusion. Direction buttons nudge; held arrow keys move continuously. Input clears on pause, blur, release and cancellation. Deterministic waves warn for 650ms at the rim before entering. Collision checks sweep relative movement in substeps, preventing a fast orb from skipping through a hazard. Canvas drawing uses capped pixel density and a bounded hazard list. Reduced motion keeps essential movement and static warnings; no camera shake or flashing.

Candidate 1519ac5 passed 64 unit checks, 68 browser checks, Astro type checking and production build locally. These counts include the existing library; focused Orbit Dodge coverage runs in both Chromium and mobile WebKit. Live review and catalog inclusion remain separate checkpoints.

## Block Grove placement design

The inspected board/control design is `docs/design/batch-two/block-grove.svg`. The 8×8 grid uses fixed fractions in both axes and never reflows when filled or cleared. Select a 44px-or-larger offer, tap an anchor and inspect the preview, then use Place piece. The board cells are intentionally finer than 44px on narrow screens; placement always has a large explicit confirmation control. Keyboard users move one focused anchor with arrow keys and commit with Enter. No implicit rotation. Dragging is optional: the anchor footprint sits 32 screen pixels above the finger, with pointer capture and cancellation. A tap on an offer cannot accidentally place it.

Ready: three offers, blank board, zero score. Selected: an outlined offer and valid/invalid footprint, with a textual fit message. Invalid: no state or score change, retain selection and allow another anchor. Successful placement: use exactly one offer, award one point per cell, then ten points per completed line. Simultaneous full rows and columns use one cleared-cell union. Clearing: fade old tiles over a logically cleared board for 140ms; input remains responsive. Pause freezes decorative feedback and disables placement. Reduced motion hides clearing ghosts. No moves: only when none of the remaining offers fits anywhere, show immediate Play again. After all three offers are used, deal the next three before testing available moves.

The player can request 560px of vertical space for Block Grove so the board, tray, message and large confirmation controls fit without an internal scrollbar. Other titles retain the default player height. Landscape uses the shared two-column control/scene layout. Verify a real row clear, an invalid placement, dealing, game over, retry and canceled drag; check live touch input on both engines before catalog inclusion.

Pocket Hoops: public card, Sports category and actual basket scoring passed in Chromium and WebKit after successful workflow 46194935376. Live review evidence is in docs/qa/originals/verification.json.

Orbit Dodge: candidate workflow 46195163031 succeeded. Native mobile emulation and four focused HTTPS checks passed before catalog inclusion, with actual movement, waves, collision/retry and pause/resume. Evidence is in docs/qa/originals/verification.json. A short 4× CPU Chromium profile measured 152 frame callbacks at 0.7ms p95 (1ms maximum); this is a render-loop sample, not a physical-device frame-rate guarantee.

Block Grove: the inspected SVG/PNG preceded implementation. Pure placement/scoring rules are separate from React input/rendering. The shared player accepts an optional per-game minimum height; Block Grove uses 560px while existing titles retain 480px. Local validation passed 69 unit checks, clean type/build checks and the complete browser suite (107 passed; one existing Chromium-only multitouch check skipped on WebKit). Actual row clear, no-moves game over, precision placement, drag/cancel, keyboard, restart, pause and reduced motion passed in both engines. Live review remains required before catalog release.

Orbit Dodge: public Arcade card, native touchscreen directional movement and survival scoring passed in both engines after workflow 46196018998 succeeded.

Block Grove: candidate bffca27 deployed successfully in workflow 46196018998. Before release, both engines confirmed no catalog card, a 404 public play route and a noindex internal review route. Native touch review cleared a seeded row for 18 points, rejected an overlap, paused/resumed a valid preview, restarted and unloaded the player. A separate normal-random offer run scored, then refresh reset it with empty storage. Six focused live browser checks also passed, including actual no-moves game over and retry. Screenshots were visually inspected. Physical iPhone/Android, prolonged thermal/battery behavior and assistive-technology device testing remain unverified.

## Completed release — 2026-11-29

All four games are public following successful workflow [46196563750](https://github.com/goyal-prateek/debrix-games/actions/runs/46196563750), application commit f9044e8. CI passed type checking, production build, dependency audit, 69 unit/infrastructure checks and 107 browser checks; one existing Chromium-only Ridge Run multitouch check was skipped on WebKit. No batch-two checks were skipped.

After deployment, both mobile browser engines loaded all four real catalog covers, opened each title through its public category card, produced an actual score change, fit the iframe without internal scrolling, restarted to zero and unloaded with Stop. Search found Block Grove, then filtered to Pocket Hoops. No console or page errors were observed. Homepage screenshots were inspected. All four public play routes are in the live sitemap; QA/internal original documents are absent, and a nonexistent HTTPS route returned 404. Each game's live progress remains memory-only. Every released game had passed candidate-domain gameplay before its release-list entry was added.

Live regression commands (with the repository's supported Node version):

```sh
PLAYWRIGHT_BASE_URL=https://games.debrix.io npm run test:browser -- tests/browser/batch-two.spec.ts tests/browser/grove.spec.ts
```

Limits: automated browser emulation and native browser touch events, including short Chromium checks under 4× CPU slowdown, are not physical iPhone/Android certification. Physical assistive-technology use, prolonged thermal behavior and battery usage remain unverified.
