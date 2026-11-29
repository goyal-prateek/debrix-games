# Ridge Run — mobile controls and start/result flow

Live: https://games.debrix.io/originals/ridge-run/

Deployed 2026-11-29, release `1b51e7a`, through [GitHub Actions](https://github.com/goyal-prateek/debrix-games/actions/runs/46233928350). The workflow passed type checks, 69 unit tests, dependency audit, build, the focused Linux WebKit startup gate, and 119 full-site browser checks (one expected WebKit skip for Chromium-only CDP multi-touch). The complete Ridge Run suite then passed 45 checks on the public HTTPS origin, with that same one expected skip.

The user reported unusable mobile pedals, missing expansion/rotation setup before play and missing sharing beside retry. The precise phone/browser has not yet been confirmed, so physical-device reproduction is not claimed.

## Final behavior

- Ready is a dedicated setup screen: Expand game, sideways-rotation guidance, brief pedal instructions, then Start driving. The board and disabled pedals are hidden until Start. Native fullscreen retains its browser-window fallback.
- Native Touch Events track each finger independently, prevent browser gestures on the pedals with non-passive listeners, and release/cancel each touch separately. Mouse/pen and pointer-only touch browsers retain pointer capture. Moving focus between pedals does not release a held finger.
- Starting/resuming unexpanded play restores the viewport to the controls; disabling scroll anchoring avoids retaining the old setup screen's scroll position. At 320×568, Start and both driving pedals are visible and hittable.
- Startup presents the initial canvas before establishing simulation time. The CI trace (`ci-startup-before.json`) showed a 424ms gap after the first visible frame, while the page remained focused and visible. This had incorrectly triggered the stall pause before input could move the car. Initial drawing/presentation is now excluded; later stalls and actual focus/visibility loss still pause deliberately.
- Paused/result panels offer Share score beside Resume/Try again, through the same current-run snapshot and dialog implementation. Retry/reload still clear all progress; nothing is saved as a game record.

## Verification and evidence

New regressions failed on the old touch-only/setup path, a 400ms first canvas paint, and a 500ms gap between initial frames. Final coverage verifies independent touch holds/release/cancel, focus transfer, pause cleanup, action order, terminal sharing, viewport hit-testing, startup delays and later-stall protection. Existing driving, bridge crossing, scoring, fuel, music, restart and live-only state checks remain green.

On HTTPS, native emulated taps started the game in both Chromium and WebKit, and releasing either pedal left it unpressed. Chromium CDP held both pedals together under 4× CPU throttling, drove 9m and cancelled both cleanly, with no page errors (`live-native-touch.json`, `live-both-held.png`). This is browser emulation, not a calibrated physical-phone benchmark. WebKit two-finger Touch Event coverage uses simulated DOM events; native two-finger CDP injection is Chromium-only.

`phone-setup.png`, `phone-drive.png` and `phone-result.png` are real HTTPS WebKit captures at 320×568. The result shows Share score alongside Try again. The public canonical URL and dedicated setup were also checked after CloudFront invalidation.

Physical-phone testing and real WhatsApp/Instagram app handoff remain outstanding; no message or post was sent. Browser failure artifacts are retained for seven days to diagnose future platform-specific failures.
