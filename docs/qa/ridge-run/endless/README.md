# Ridge Run — endless driving, fuel and ambient music

Local implementation, 2026-11-29. Play `/originals/ridge-run/`. The route remains noindex and outside the public catalog. No production deployment was performed for this task.

## Run design

The 160m finish is removed. Each fresh run receives an in-memory terrain seed; distance records the farthest forward travel in that run. The first two chunks share a gentle opening across seeds. Later chunks mix taller broad hills and shorter paired rollers, with flat recovery ground between them. Difficulty rises over roughly the first kilometer, then plateaus within the stock vehicle's tested envelope. There are no gaps, random walls, permanent upgrades, or stored scores.

Terrain consists of 48m chunks sampled every 0.5m. Broad hills stay below 3.8m, sampled grade below 0.5, and sampled curvature below 0.14. Every chunk joins flat at ground height zero. Fuel is placed at x + 45m, on recovery ground after the hills. These limits and seeded traversal checks support fairness; human playtesting and tuning remain necessary.

The engine retains the previous drive/brake torques, suspension settings, wheel grip, and limited airborne assistance. The change to powered driving is the fuel gate: an empty tank cuts drive torque but leaves braking, coasting and airborne balance available. A stopped empty car gets a three-second grace period before the run ends. A fuel pickup during coasting can rescue the run.

Fuel starts at 100, drains 1.4 units/second plus 1.8 while Gas drives without Brake, and refills by 24 per can up to 100. Collection is once per can and occurs through a physics sensor overlapping the vehicle, not a distance-only trigger. The HUD shows fuel, low-fuel guidance, and brief pickup feedback. Pause freezes fuel consumption and the empty-tank timer. Restart/retry resets fuel, pickups, distance, terrain and all held inputs.

## Streaming and long-run stability

Keep three chunks behind the car and four ahead: eight chunks / 776 render points, at most 11 physics bodies including the car, and two suspension joints. Chains have adjacent ghost vertices at their seams. Remove distant ground bodies and sensors when the window changes; regenerate road from the current run's seed if the player backtracks. A retirement watermark prevents collected fuel from restocking when its chunk is evicted in either direction. Older passed cans in regenerated chunks expire; currently retained uncollected cans remain available. This prevents backtracking fuel farms without an unbounded pickup-history map.

When local physics x exceeds ±512m, shift the world origin by a multiple of 256m. Distance, terrain artwork, camera position and interpolated car poses remain in global run coordinates, avoiding a visible teleport while keeping the solver coordinates small.

## Music

An original eight-bar ambient miniature at 64 BPM: warm D-major-family chord swells under a sparse sine melody. A low-pass filter and low master gain keep it soft; no percussion or engine effects compete with it. It is synthesized locally with Web Audio and needs no downloaded track, asset license or runtime dependency.

Music starts only from a Play/Resume gesture. The visible Music on/off control retains its preference only while this page is loaded. Pause, game over and mute fade the output and suspend the audio context; hiding suspends it immediately. Page exit closes the context, clears the scheduler and releases its resources. Missed bars after a long interruption are skipped rather than allocating a backlog of voices. If audio cannot start, the game remains playable and offers a brief message.

A 35-second OfflineAudioContext rendering of the same composition, including a loop transition, measured peak 0.0847 and RMS 0.0170 with the production filter/master gain. The signal is non-silent and well below clipping. Hardware loudness, tone and browser/device audio policy still need physical-device listening checks.

## Verification

- Node 22.23.5; final `npm test`: 40 passing tests. `npm run check` and `npm run build` pass.
- Unit scenarios include unchanged vehicle behavior; once-only/capped refueling; zero-fuel torque cut, coasting and standstill end; empty-tank rescue; terrain seams, grade/curvature and seed repeatability; bounded bodies and coordinate shifts up to a simulated 20km position.
- A feedback-driven test controller traversed 32 seeds for 2.5km each with the stock vehicle and collected at least 40 cans per route. This is physics evidence, not human playtesting or an assertion that holding Gas indefinitely should win.
- Real-time Playwright driving in Chromium and emulated iPhone 13 WebKit collected fuel and passed 220m without the former finish. The browser suite also covers pause/fuel freeze, restart and reload reset, pointer/keyboard controls, Chromium two-touch input, narrow layout/axe checks, and reduced-motion scenery.
- Accelerated browser-clock runs with seed 7 reached approximately 750m in both engines, crossed the 512m origin shift and continued driving with about 91% fuel and no page errors. The fuel-out browser test advances 80 seconds through scheduled animation frames, then verifies the empty-tank result and fresh retry.
- Music lifecycle checks observe real AudioContext instances: none before Play, running after a gesture, suspended while muted/paused, resumed deliberately, and closed by the pagehide handler. An injected audio-construction failure verifies that driving still works.
- Portrait screenshots inspected at 320px and 390px; landscape at 844×390. HUD values avoid wrapping, main pedals remain outside the road, and the music control is checked above the fold at the tested narrow portrait size. Browser mobile emulation is not physical iPhone/Android verification.

The initial full browser run passed 13 checks with one expected WebKit skip for Chromium-only multi-touch injection. Subsequent targeted music-failure, pagehide-cleanup and layout checks cover the final refinements. Exact commands use `npx playwright test tests/browser/ridge-run.spec.ts --workers=1` with isolated `/tmp/ridge-endless-*` output directories to avoid other active work.

The final targeted music/lifecycle/failure and narrow-layout run passed all six checks across the two browsers. Screenshots in this directory show real local gameplay: `player.png`, `desktop.png`, `phone.png`, `narrow.png`, `landscape.png`, and the two accelerated long-run images.

The final built static preview at localhost port 4400 passed actual driving, pickup, audio startup, pause/suspend, navigation/back reset, fresh fuel and noindex checks in Chromium and WebKit, with no console/page errors. This is a local production build check, not verification on the public HTTPS domain. The game-specific JavaScript chunk measured 226,728 bytes / 52,760 bytes gzip, excluding shared React and fonts; music requires no audio download.

Remaining: human balance feedback, physical iPhone/Android touch and listening checks, production HTTPS verification, and only then public catalog eligibility. The other games and their in-progress work were not modified by this task.
