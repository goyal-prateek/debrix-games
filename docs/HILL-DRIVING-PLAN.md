# Ridge Run — proposed game design and implementation plan

Status: evolving design, 2026-11-29. The local prototype at `/originals/ridge-run/` now includes original artwork, endless terrain, fuel, ambient music, lighter airborne handling, suspended bridges and current-run stunt scoring, mobile expanded play and rotation prompts. See `docs/qa/ridge-run/scoring/README.md` for scoring verification and `docs/qa/ridge-run/challenge/README.md` for handling tuning. Mobile layout/fullscreen checks are recorded in `docs/qa/ridge-run/mobile/README.md`. The direct route is deployed and verified on HTTPS; see `docs/qa/ridge-run/production/README.md`. Catalog listing and physical-device QA remain outstanding. The original proposal and fixed-course delivery sequence below are retained for context. Working title, subject to naming checks before release.

## Goal and scope

An original side-on hill-driving game for Debrix Games. Reach farther by learning when to accelerate, coast, brake, and balance the car in the air. The appeal is a small vehicle visibly reacting to the landscape: suspension compresses, tires grip, hills demand momentum, and a controlled landing feels earned.

Use Hill Climb Racing as a genre reference. Develop our own vehicle silhouette, terrain, presentation, sounds, and tuning. Target quick starts and roughly 60–120-second early runs; this is a playtest target, not a forced timer or guaranteed duration.

First release: one compact off-road car, one countryside landscape, two pedals, distance plus landed stunt scoring, fuel pickups, crash/fuel-out states, pause, and immediate retry. The driver is a simple helmeted character attached to the chassis with cosmetic animation. Keep bikes, additional vehicles, ragdolls, upgrades, currencies, weather, destructible terrain, multiplayer, and level selection for later. A bike needs its own handling and rider design; swapping artwork is insufficient.

All vehicles eventually offered should be available without saved unlocks. No login, saved records, saved runs, or progression. Refreshing, leaving, or reopening starts fresh. Retry always resets distance, fuel, vehicle state, terrain state, and inputs. Do not change the existing release order or promote this game into the catalog during prototyping.

## Player experience

1. Ready: stationary car on safe ground, visible pedals, one short instruction, Start button. Simulation starts only after deliberate input.
2. Drive: hold Gas to gain momentum; release to coast; use Brake before a crest or steep landing. Grounded braking opposes motion and holds near rest; it does not reverse the car in v1. Gravity can still roll the car backward on a hill.
3. Air control: Gas pitches the nose upward; Brake pitches it downward, with limited angular acceleration. Neither pedal creates midair forward thrust. Explain this explicitly in the instructions.
4. Fuel: decreases during active play, faster under throttle. Pickups extend this run only. At empty, drive torque stops and the car can coast to a pickup; finish the run after a short stationary grace period if fuel remains empty. Pausing consumes no fuel.
5. End: sustained roof contact, falling below the playable world, or empty-fuel standstill ends the run. Show the reason and distance, then a prominent Retry button. There is no finish line in this mode.

Distance is maximum forward displacement from spawn, rounded down to meters. Rolling backward and forward cannot farm score. Each metre earns one point; safely landed airtime adds 50 points per second (credited in tenths) and each full frontflip/backflip adds 250. A flight must last at least 0.4 seconds and finish upright with both tires settled for 0.15 seconds. Crashed or roof-first landings forfeit pending bonuses. The HUD shows total score and distance separately; all points are in-memory for this run only. Use a fixed development seed for repeatable QA; player retries receive a new in-memory seed with the same safe opening pattern and bounded difficulty. A seed is not stored or sent anywhere.

Provisional tuning starts with a forgiving opening, noticeable challenge after the first few hills, and harder combinations later. Fuel spacing must be feasible with the stock car and a reasonable imperfect driving line. Validate placements through automated traversal checks and human driving; neither alone proves fairness.

## Visual and interaction design

Keep the existing warm paper, ink typography, burnt-orange actions, and semantic theme tokens around the game. Inside the scene: a small terracotta utility car, pale sky, sage hills, warm earth cross-sections, distant ridgelines, occasional trees, and clear roadside markers. Terrain shape and road contrast must remain readable at phone size. Background details must not resemble obstacles or pickups.

Draw the sky, terrain fill, and two restrained parallax layers procedurally or with original vector shapes. Ground artwork follows the same sampled surface as collision geometry. Wheels rotate and move independently with suspension; render the chassis from its physics transform. Add small landing dust and a restrained suspension-linked driver bob after handling passes review. Reduced motion disables dust, camera shake, and decorative parallax; retain necessary vehicle and terrain motion.

Design these layouts and states before gameplay implementation:

- Portrait phone: compact distance/fuel/pause row, wide scene above two large pedals, instructions below. Pedals never cover the upcoming road.
- Landscape phone: scene uses available height with controls near the lower corners, respecting safe areas. Keep HUD and overlays clear of the car and landing zone.
- Desktop: centered stage, visible keyboard hints and on-screen controls. Support Right/D for Gas, Left/A for Brake, P/Escape for pause, and focused buttons through normal keyboard operation.
- Ready, driving, paused, crash, fuel-out, and restart-confirmation screens. Confirm restart while running; retry after game over needs no confirmation.

Aim for 72px or larger pedal touch areas where space permits, never below the existing 44px minimum. Use pointer capture and track each active pointer independently. Simultaneous pedals mean braking on the ground and neutral pitch in the air; fuel uses the idle rate while braking overrides throttle. Clear inputs on pointer cancellation, lost capture, blur, pause, and visibility loss. Scope touch containment to the interactive region; preserve page scrolling and zoom elsewhere.

The camera stays level and follows with a dead zone, gentle vertical tracking, and capped speed-dependent lookahead. Reserve space in front of the car so crests and landing zones are visible. No automatic orientation lock; portrait must be comfortable to play. Test whether narrow screens provide enough warning before retaining the terrain's maximum speed and grade.

## Assets and licensing

Use a coherent art style. Open assets can provide a useful starting point, but car sprites need a compatible side view, separate tires, and editable wheel anchors. A top-down racing pack cannot serve this purpose directly.

- [Kenney Pixel Vehicle Pack](https://kenney.nl/assets/pixel-vehicle-pack): the publisher lists 50 2D files under CC0. Candidate to inspect for vehicle silhouettes and reusable parts. Actual suitability, separate wheels, and archive contents are not yet verified. Pixel artwork would require a consistent pixel treatment across the scene; do not mix it casually into smooth vector art.
- [Kenney asset catalog](https://kenney.nl/assets?sort=name): discovery source for background elements and audio. Check the license and contents of each selected pack individually before import. No driver or bike asset has been selected.
- Preferred fallback: a small original SVG car with separate wheel layers and an original helmeted driver, rendered into Canvas. This gives precise wheel anchors and preserves the proposed vector style if pack adaptation costs more than drawing the few needed parts.

For imported assets, retain the downloaded license, source URL, author, pack/version, selected filenames, and edits in a game-specific asset record. Self-host the chosen files; no runtime asset CDN. Preserve engine license notices separately. Do not import an entire pack merely to use a few sprites. No artwork has been downloaded or approved in this planning pass.

## Physics and architecture

Retain Astro + React + TypeScript. Use Canvas 2D for the continuous scene and semantic DOM for HUD, pedals, dialogs, instructions, and status messages. React handles screens and coarse HUD updates; the animation loop keeps mutable simulation state in a ref and draws directly. Avoid React renders on every physics tick.

Propose one narrowly justified runtime dependency: [Planck.js](https://github.com/piqnt/planck.js), a JavaScript/TypeScript Box2D rewrite under MIT. Its [API](https://piqnt.github.io/planck.js/docs/api/) includes wheel joints. Evaluate it in the physics prototype before adopting it. Pin a reviewed version at implementation time and measure the resulting game chunk. This is a proposed exception to the older originals document's no-new-dependencies preference; do not install it as part of planning. A physics solver earns its cost here because suspension, joints, contact, and stability are substantial work. A full game engine is unnecessary for the proposed scene.

Vehicle model: one rigid chassis, two circular wheel bodies, spring/damper wheel joints, bounded motor torque and speed, low center of mass, tire friction, and low restitution. Start with drive on both wheels for approachable handling. Tune mass, wheelbase, spring frequency, damping, torque, grip, and pitch assistance together. Use consistent world units independent of canvas pixels. The visual driver has no separate physics body in v1.

Use a fixed 1/60-second simulation step with render interpolation. Cap accumulated elapsed time and steps per animation frame; discard excessive backlog and pause after a significant stall rather than fast-forwarding. Reset timing on deliberate resume. Profile before increasing the simulation frequency. Test high-speed contacts and joint stretching explicitly: [Planck documents continuous-collision limitations for joints](https://piqnt.dev/planck.js/docs/limitations.html).

Terrain is a seeded sequence of authored hill families, not unrestricted noise. Bound slope, curvature, height change, and combinations based on the vehicle's measured climbing and landing envelope. Use connected collision edges/chains with correct adjacency to avoid catching wheels on seams. Generate ahead of the camera, retain a buffer behind the vehicle, and remove distant bodies and decorations. Backtracking must never reach an abruptly missing ground edge; preserve/reconstruct needed chunks from the in-memory seed before exposure. Cap world growth; address long-run coordinate precision before endless play is considered shippable.

Fuel pickup contacts count once; queue body removal outside locked physics callbacks. Roof contact must be confirmed over several physics steps and filtered for actual ground contact, not simply upside-down orientation. Permit recoverable wheelies and flips. A tilted car should not die from its angle alone. Treat non-finite physics state as a recoverable error with a fresh-run action, not a fabricated score.

Suggested files, introduced only as each slice needs them:

- `src/games/ridge-run/rules.ts`: run transitions, distance, fuel, terminal conditions.
- `src/games/ridge-run/terrain.ts`: seeded terrain/pickup generation and bounds.
- `src/games/ridge-run/physics.ts`: world, vehicle, contacts, fixed stepping, cleanup.
- `src/games/ridge-run/render.ts`: Canvas drawing and camera.
- `src/games/ridge-run/RidgeRun.tsx` and game CSS: lifecycle, inputs, HUD, overlays.
- `src/pages/originals/ridge-run.astro`: private/noindex prototype route initially.
- `tests/ridge-run*.test.ts`, `tests/browser/ridge-run.spec.ts`: rules, physics scenarios, browser lifecycle.
- `public/images/originals/ridge-run/`: selected local assets if needed.

Follow existing explicit TypeScript types and direct functions; keep rules independent from browser APIs. Example planned boundary: `stepRun(state: RunState, input: RunInput, dt: number): RunState`. Rendering consumes state; it does not decide fuel, score, or crash outcomes. Do not generalize this into a multi-game engine.

## Existing integration constraints

The current `GameShell.tsx` contains `useBest` backed by localStorage, a Personal best display, and restart copy that promises the best remains. `docs/ORIGINAL-GAMES.md` also contains older save/restore instructions. These conflict with current AGENTS.md and README rules; current live-only rules take precedence. Do not reuse that persistence path. During implementation, either make a small coordinated shell change to support live-only metrics or keep this game's layout local until the shared work settles.

Existing working-tree changes include Perfect Stack and browser tests. Leave those changes intact. Treat their files as owned by the current work; coordinate before shared-shell edits. No unrelated fixes belong in this plan's implementation.

Pause the complete simulation on hidden/blur, clear pedal state, stop sound, and require explicit Resume. Stop fuel use and crash timers too. On navigation/unmount, cancel animation frames, disconnect observers/listeners, release audio resources, and destroy the physics world. Do not restore runs through back/forward page caching; verify actual navigation behavior and explicitly reset on a restored page if necessary.

## Ordered delivery slices

1. **Design the complete player.** Produce portrait/landscape stage layouts and all six states, settle the vehicle silhouette and pedal behavior, inspect candidate archives, and record sources. Acceptance: controls fit at 320px, upcoming road is visible, and every run-ending action is clear. Verify the layouts and instructions against this document. Dependencies: none. Likely scope: design artifact and asset record, 2–3 files.
2. **Drive a gray-box car.** Implement a private scene with the chassis, independent wheels, a short fixed course, two pedals, and clean restart. Acceptance: accelerate, brake, climb, jump, land, and reverse roll without obvious jitter or wheel separation; identical fixed-step inputs produce repeatable results in the same runtime. Verify physics tests plus hands-on Chromium/WebKit driving. Dependencies: 1. Scope: physics, component, route, test, at most 5 files.
3. **Prove terrain and camera.** Add bounded hill families, chunk lifetime management, and camera lookahead. Acceptance: no seam snagging, no visible/missing collision mismatch, safe opening, and bounded object counts during an extended run and backtracking. Verify seeded terrain tests, reference driving trajectories, and narrow-screen driving. Dependencies: 2. Scope: terrain, render, physics updates, terrain tests, at most 4 files.
4. **Finish the run loop.** Add distance, fuel, pickups, roof/fall/fuel-out rules, all pause paths, and retry. Acceptance: each terminal condition is explainable, each pickup counts once, and pause/restart/leave clears every relevant timer and input. Verify state tests and browser lifecycle tests, including empty-fuel coasting. Dependencies: 3. Scope: rules, component/physics updates, unit/browser tests, at most 5 files.
5. **Apply final art and feedback.** Replace gray boxes, add restrained dust, landing/audio feedback, reduced motion, and instructions. Acceptance: art follows wheel/chassis transforms, feedback communicates grip/impact, and sound starts only after interaction with a reachable mute button. Verify both browsers, contrast, motion preference, touch cancellation, and portrait/landscape layouts. Dependencies: 4. Scope: renderer, CSS, asset record, selected assets; import assets as one coherent batch.
6. **Harden and verify the private release.** Test real gameplay, 60/120Hz presentation, slow frames, resize, multi-touch, backgrounding, pause, game over, navigation, and memory cleanup. Acceptance: the full matrix below passes with recorded limitations; the current run and score never return after leaving/reload. Dependencies: 5. Scope: browser tests and QA evidence; fix discovered issues in small separate slices.
7. **Verify HTTPS, then list.** Deploy the isolated game through the existing deployment process, play real rounds on HTTPS, and capture an actual-game thumbnail. Only after release checks pass, connect the catalog and update public status. Acceptance: public links reach verified gameplay, mobile layout works, instructions match the shipped controls, and the deployment has a known rollback. Dependencies: 6. Scope: route metadata, catalog integration as required, thumbnails, QA record; keep the existing catalog model unless a concrete integration need arises.

Checkpoint after slice 2: evaluate driving feel before investing in procedural content or polished art. If suspension or input is unsatisfying, revise this slice. Checkpoint after slice 4: a complete enjoyable gray-box run. Checkpoint after slice 6: release evidence, not merely passing builds. Future vehicles wait until this game's release is complete.

## Verification and performance targets

Use the project's supported Node version (22.23.4 or newer; `.nvmrc` selects 22.23.5). Existing commands:

```sh
nvm use
npm run dev -- --host 127.0.0.1 --port 4399
npm run check
npm test
npm run test:browser
SITE_URL=https://games.debrix.io npm run build
```

Pure tests cover score monotonicity, fuel bounds, once-only pickups, terminal transitions, deterministic terrain, slope/curvature limits, and reset. Headless physics scenarios cover resting stability, climbs, landing, roof contact, seam crossings, simultaneous controls, and numerical validity over long runs. Compare seeded step sequences with tolerances within the same engine/runtime; do not promise bit-identical physics across browsers.

Browser verification covers 320/390px portrait, phone landscape, and desktop in Chromium and WebKit. Play actual runs using keyboard and touch, including simultaneous pedals. Verify delayed/stalled frames, visibility loss, explicit resume, cancelled pointers, reduced motion, fuel-out coasting, crash/retry, resize, navigation/back, and refreshing/reopening. Assert the game never writes gameplay or scores to localStorage, sessionStorage, IndexedDB, cookies, or network endpoints. Test fresh runs as well as attempted restoration.

Performance targets are provisional until measured: responsive 60fps on representative mobile hardware, no steadily growing physics/body/listener counts after a ten-minute run and repeated retries, and game-specific compressed JS plus initial assets around 500KB or less excluding existing shared framework/fonts. Measure actual bytes, frame times, and memory behavior. If the budget fails, simplify art/effects or terrain first and reassess the engine. Keep the game chunk off browse pages and load it only on request.

Record browser emulation separately from physical iPhone/Android checks. Real HTTPS gameplay verification is required before catalog listing. A rendered canvas, loading screen, or successful page response is not evidence of playable handling. Include informal novice playtests: can someone start without explanation, understand their failure, and improve on a retry?

## Proposed decisions for review

Start with a single car and countryside scene; prioritize driving feel over vehicle count. Use original vector art unless a suitably layered open pack fits the same style. Evaluate Planck.js as the one physics dependency. Use distance plus safely landed stunt bonuses for score and fuel for run pressure. Preserve the existing release sequence unless explicitly reprioritized. All numeric handling, fuel, and difficulty settings remain tuning hypotheses until the gray-box prototype is played.
