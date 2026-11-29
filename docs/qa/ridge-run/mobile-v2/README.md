# Ridge Run — mobile input and start/result flow correction

User report: mobile pedal controls were unusable, expansion/rotation was not apparent before starting, and sharing was missing beside retry. Device/browser details were requested; the precise physical-device failure has not been reproduced on hardware.

The prior build's Chromium pointer-path multi-touch test passed, but a touch-event-only sequence did not operate either pedal. New direct Touch Event handlers track each changed finger by identifier, prevent page gestures using non-passive listeners, and release/cancel fingers independently. Touch-capable browsers use that path; mouse/pen and pointer-only touch browsers retain pointer capture. Pedal descendants do not intercept hits, and moving focus to another pedal does not clear held touch sources. Pause/blur still clear all input.

Ready now has a dedicated setup region with Expand game and explicit sideways-rotation guidance before Start driving. The live board/pedals stay hidden until Start. Expansion remains optional with the existing browser-window fallback. Small portrait gameplay compacts the header and sizes the road to the viewport to keep both pedals in reach. The renderer skips a zero-sized hidden canvas.

Paused/terminal panels now offer Share score beside Resume/Try again, opening the same in-memory sharing dialog. Footer and result triggers share one dialog and snapshot implementation; there are no saved scores or accounts.

Regression checks were added before implementation and failed on the old setup and touch-event paths. New coverage checks two independent touch identifiers, partial release/cancel, focus transfer, pause cleanup, setup action order, the result's share action and hit-testing/pedal bounds at 320×568. Chromium also injects real CDP two-finger events at that viewport. WebKit Touch Event dispatch is a simulated DOM event path, not physical iPhone testing; CDP multi-touch remains Chromium-only.

`phone-setup.png`, `phone-drive.png` and `phone-result.png` show the built local game in WebKit at 320×568. Start's bottom was 553.75px, and both driving pedals were visible/hittable. The result places Share score beside Try again.

The first CI run caught a retained-scroll startup issue (a pedal above the viewport after the setup screen disappeared) and a driving-start timing failure. Starting/resuming now restores the unexpanded viewport to the controls; scroll anchoring is disabled within this game. A long first driving frame skips its elapsed time without auto-pausing; later stalls still pause. A regression test explicitly fast-forwards the first and a later frame and failed before this change in both browsers. The ten targeted startup, keyboard, bridge, landing and small-screen checks pass. Final full regression/deployment results are recorded after verification. Physical-phone checks and real WhatsApp/Instagram app handoff remain outstanding; no message was sent.
