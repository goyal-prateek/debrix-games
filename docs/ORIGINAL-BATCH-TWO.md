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
- [ ] Pocket Hoops designed, implemented, live-reviewed and catalogued.
- [ ] Orbit Dodge designed, implemented, live-reviewed and catalogued.
- [ ] Block Grove designed, implemented, live-reviewed and catalogued.

Arrow Garden: candidate commit 128509e passed 29 unit checks and 60 browser checks. Native touch review and six focused live checks passed on games.debrix.io before catalog release ebd98d3 (workflow 46193277542). Public catalog card and real player smoke passed after deployment. Evidence is in docs/qa/originals/verification.json.
