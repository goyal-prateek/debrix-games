# Ridge Run — landed stunt scoring

Local prototype: `/originals/ridge-run/`. This checkpoint adds current-run scoring to the existing endless drive. Handling, terrain, bridges, fuel and music retain their previous tuning.

## Rules and feedback

- Score combines maximum distance (one point per metre) with landed stunt bonuses.
- Airtime earns 50 points per second, credited in tenths. Each full frontflip/backflip adds 250 points. Flights shorter than 0.4 seconds are ignored.
- A flight arms after both distinct tires settle upright for 0.15 seconds. Airtime and turns count only with both tires clear of the ground. Wheelies and initial spawn settling earn nothing.
- Bonuses remain pending until both tires land upright and settle for 0.15 seconds. Brief bounce contacts retain one pending flight; a landing banks it exactly once. Roof contact, a crash, or an invalid simulation forfeits pending bonuses.
- Partial turns and reversing half-turns do not count as flips. Completed full turns remain counted when direction changes in the same flight.
- A compact “Landed!” popup shows bonus points, flip direction/count and credited airtime. It pops in, holds and fades upward. The total score briefly uses the accent color. Mobile HUD prioritizes distance, score and fuel; the popup stays above the road and pedals in captured layouts.
- Pause freezes bonus timing and hides/freezes the popup until deliberate resume. Reduced motion uses a static popup. The popup is an accessible status message and does not intercept input.
- Score, pending flights and popup exist only in the current simulation in memory. Retry/restart/reload create fresh zero-score state. No best score, saved score, gameplay storage or gameplay API.

## Verification

Node 22.23.5: `npm run check` reports zero errors/warnings; `npm test` passes 56 tests; `npm run build` passes. Nine new scoring tests cover banking, expiry, short hops, wheelies, angular wrapping, both flip directions, multiple flips, reversal, bounce contacts, crash forfeiture and reset. Real Planck fixtures complete front/back flips and bank once after wheel landing; a roof-first landing earns nothing.

The development browser suite passed 20 checks, skipped the Chromium-only multi-touch case in WebKit, and had one transient WebKit start failure (the snapshot remained in Ready). That existing throttle/crash test passed immediately in isolation without code changes. The full production static-preview suite then passed 21 checks with the one expected WebKit multi-touch skip. Both Chromium and emulated iPhone 13 WebKit verified actual driving, safe landing bonuses, pending-versus-banked score, popup expiry/pause, fresh score on restart/reload, empty storage, reduced motion, 320px layout and landscape pedal clearance. Existing bridge, crash, fuel, audio, pause and accessibility checks also passed.

Screenshots show the real browser-rendered player at the same safe landing: score 177 = 77m + 100 points for 2.0s airtime. `desktop-landing.png`, `narrow-landing.png` (320px Chromium), `phone-landing.png` (390px WebKit) and `landscape-landing.png` (844×390 Chromium). No page errors were observed during these captures. Mobile checks use emulation, not physical iPhone/Android hardware.

No deployment or public catalog listing. Physical-device feel/listening checks, human feedback and real HTTPS verification remain outstanding.
