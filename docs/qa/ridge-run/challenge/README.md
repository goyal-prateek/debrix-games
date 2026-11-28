# Ridge Run — lighter handling and suspended bridges

Local implementation, 2026-11-29. User feedback: holding Right could travel past 1000m without meaningful difficulty, the car felt heavy, and the user wanted airborne rotation and hanging rope bridges. This checkpoint supersedes the handling and terrain numbers in `../endless/README.md`. The route remains `/originals/ridge-run/`, noindex and outside the public catalog. No deployment performed.

## Driving feel

Vehicle mass is about 2.00 physics units, down from 3.71 (roughly 46% lighter): chassis density 0.75 and tire density 0.65. Gravity changes from 10 to 7.5 downward so jumps actually last longer; mass reduction alone would not change gravitational airtime. Suspension frequency is 4.2Hz with damping ratio 0.72. Maximum wheel speed is 34rad/s, drive torque 4.2 and brake torque 3.2, keeping the lighter car controllable on the ground.

In the air, Gas pitches up and Brake pitches down. Assistance is 14 times chassis inertia with a directional guard around 6rad/s; the car can complete full turns in either direction. Wheel motor torque is limited to 0.35 in the air so rotor reaction does not dominate the player's balance input. Releasing a pedal leaves angular momentum, so countersteering matters. Both pedals still cancel explicit airborne pitch assistance. No artificial lift or horizontal air thrust was added.

## Terrain and bridges

The gentle initial hill remains. The next chunk introduces a pronounced takeoff and longer descending landing, followed by paired rollers. Difficulty reaches its bounded plateau over about 430m instead of roughly 1000m. Normal hills stay below 4.4m, sampled grade below 0.7 and curvature below 0.25; these checks exclude the intentionally vertical ravine walls beneath bridges. Flat recovery ground and fuel pickup positions remain.

The first suspended bridge spans world x=156–174m; another appears every five 48m chunks. Each is 18 real dynamic wooden planks connected by revolute hinges, anchored at both ends, with limited relative bending, mild hinge friction and damping. A sagging starting curve provides slack. Planks collide with the vehicle and use the same ground-contact logic as terrain; they do not collide with each other or the bank geometry. This avoids snagging/fighting fixtures at the bridge ends.

Ropes and hanging ties follow interpolated deck poses. Posts and handrails are scenery behind the car. Terrain has a real ravine under the deck, with road artwork interrupted at the gap. Falling below the usable bridge area ends the run rather than stranding the vehicle at the bottom. A loaded-versus-unloaded fixture measures more than 8cm additional sag under the car; a sampled run measured about 12cm. The bridge remains anchored and does not break randomly.

Jump and bridge signs give advance warning. Camera framing widens near bridges and higher jumps; vertical tracking uses the actual deck height rather than the ravine floor, retaining the car and landing area. Main pedals remain below the scene. Fuel, music, explicit resume and live-only progress rules continue to apply.

## Verification

- `npm test`: 45 tests pass. New tests cover lower mass, full rotation both ways, throttle-only early failure, bridge construction, load response versus an unloaded deck, and ravine failure.
- Existing feedback-controlled physics traversal still completes 32 seeds for 2.5km each while collecting fuel. A sampled seeded route recorded a longest airborne stretch of 2.2 seconds. This is automated physics evidence, not human playtesting.
- Streaming checks retain at most eight terrain chunks, two bridges, 47 bodies and 40 joints; exact body/joint counts are checked after culling and coordinate shifts up to a simulated 20km position.
- Throttle-only browser input now crashes on the early jumps around 85m. This results from actual vehicle/terrain contacts, not a distance-based failure rule.
- A real-time desktop Chromium drive with coasting and a brief nose-down input crossed the first bridge and reached 190m. For repeatable regression checks, both browser engines replay recorded pedal durations under Playwright's controlled clock: countersteer at the jump, brake before the bridge, coast across, and arrive on the far bank. The deck remains still while game pause is active even as test time advances.
- The full Ridge Run browser suite covers Chromium and emulated iPhone WebKit, including restart/reload, fuel, multi-input controls, music lifecycle/failure, reduced motion, narrow accessibility and landscape fit. Chromium-only multi-touch injection is the expected WebKit skip.
- Final browser result: 17 passed, one expected skip. `npm run check` reports no errors or warnings, and `npm run build` succeeds.
- The built static preview also replays the bridge crossing to 190m in both Chromium and WebKit with no console/page errors. This is local build verification, not public HTTPS or physical-device verification.
- Bridge screenshots inspected on desktop, 390px portrait WebKit, and 844×390 landscape Chromium. These are real rendered game scenes from an accelerated replay; mobile emulation is not physical iPhone/Android testing.

Evidence: `desktop-bridge.png`, `phone-bridge.png`, `landscape-bridge.png`, `phone.png`.

Remaining: human balance feedback, physical touch/audio checks, production HTTPS verification and public-catalog eligibility. No saved progression or new runtime dependency was added.
