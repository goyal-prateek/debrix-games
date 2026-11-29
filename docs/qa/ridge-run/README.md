# Ridge Run — endless drive

Live direct route: [Ridge Run](https://games.debrix.io/originals/ridge-run/). See `production/README.md` for deployment and live HTTPS verification. Noindex, excluded from the public catalog and sitemap. The mobile input/start/result correction is recorded in `mobile-v2/README.md`. The current game has lighter airborne handling, more demanding jumps and real suspended bridges, alongside endless terrain, fuel and ambient music. It also awards current-run points for safely landed flips and airtime. Current-run sharing is covered in `sharing/README.md`. Mobile expanded play and rotation prompts are covered in `mobile/README.md`. See `scoring/README.md` for scoring verification, and `challenge/README.md` for handling and bridge tuning. The `endless/README.md`, `visuals/README.md` and original fixed-course evidence below are retained as historical checkpoints. The fixed-course and local prototype records below remain historical checkpoints.

## Initial fixed-course checkpoint (historical)

- A fixed 160m course with a flat run-up, climb/descent, rollers, larger jump, landing and finish.
- Planck 1.4.2 physics: rigid chassis, two independently rotating tires, spring/damper suspension, both-wheel drive, coasting, braking and limited airborne pitch assistance.
- Gas: Right/D or right pedal. Brake: Left/A or left pedal. Both together brake on the ground and cancel the explicit airborne pitch assistance. The brake does not drive in reverse.
- Ready, driving, paused, rollover, finish and simulation-error states; confirmed restart during play, immediate retry after a terminal state.
- Visibility/focus-loss pause, explicit resume, released/cancelled pointer cleanup, fixed 60Hz physics with interpolation and a capped frame backlog. A stall longer than 250ms pauses instead of fast-forwarding.
- Run state and score exist only in memory. Reload and a restored back/forward page start fresh. No best score, accounts, gameplay storage, or gameplay API.

The initial strong brake setting caused flat-ground forward flips. Reducing each wheel's braking torque to 5 (drive torque 7) passed the stop-without-reversing scenario. Springs start at 4.5Hz, damping ratio 0.8; airborne assistance is 3.2 times chassis inertia with a directional angular-speed guard. These values are a starting point for human feedback, not final tuning.

## Verification

Verified locally using Node 22.23.5. `npm run check`, `npm test`, and `npm run build` pass. The unit suite includes six Ridge Run scenarios: resting suspension, acceleration/coast/brake, opposing airborne controls without added horizontal momentum, jump/landing joint stability, roof crash/reset, and course completion/freeze.

Browser checks use Playwright Chromium and emulated iPhone 13 WebKit. They cover keyboard driving, pause/freeze/resume, restart confirmation/cancellation, refresh reset, no cookies/localStorage entries in a fresh browser context, 320px layout, simultaneous keyboard/pointer input, focus-loss pause, and an actual full-course finish/retry. The narrow paused player passes the tested axe WCAG A/AA rules. An additional Chromium CDP touch-emulation check holds two touch points and releases/cancels them independently; that CDP-only test is skipped in WebKit.

The prototype browser suite passed seven checks with the one CDP-only WebKit skip. Built static preview checks in both browsers also verified driving, fresh state after navigating away/back, and no horizontal overflow at 844×390. Landscape header/HUD spacing was subsequently compacted so both pedals fit above the fold; the browser layout test checks their bottom edge against the 390px viewport.

Observed gameplay: uninterrupted full throttle reaches the larger jump and rolls over around 109m. Releasing Gas around 90m allows the car to coast through the landing and complete the course. Both behaviors were exercised through browser controls, not just physics-unit fixtures. Browser console observation during the captured Chromium drive found no page errors.

Evidence: `desktop-driving.png`, `mobile-layout.png` (390px portrait Chromium layout), `landscape-layout.png`, `rollover.png`. These screenshots show the real local Canvas scene. Mobile emulation is not physical iPhone/Android testing.

The production RidgeRun JavaScript chunk measured 217,164 bytes uncompressed / 49,265 bytes gzip, excluding the shared React runtime and fonts. No standalone art files are required for this prototype.

## Remaining work

Human driving feedback, physical mobile/listening checks, production HTTPS checks and public catalog listing remain outstanding. Fuel, endless terrain and ambient music have since been implemented in the current checkpoint. Existing shared games and other in-progress work were left intact.

All prototype vehicle/terrain graphics are original code-native shapes; no downloaded art. Planck is MIT licensed; its notice ships at `/licenses/planck.txt`. The `stage-js` peer package is installed by npm but is not imported by the game.
