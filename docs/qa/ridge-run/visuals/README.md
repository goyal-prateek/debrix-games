# Ridge Run — first visual pass

Implemented locally on 2026-11-29 at `/originals/ridge-run/`. The route remains noindex and outside the public catalog. No deployment was performed.

## Art direction

Original Canvas vector artwork: a terracotta No. 07 trail buggy with cream trim, visible sprung wheels, tread/rims, a little steering wheel, and Pip, a driver wearing a mustard helmet and goggles. The driver has a small bounded bob linked to vertical velocity. The cabin and helmet fit inside the existing collision silhouette.

A pale sky, warm sun, cream clouds, three sage ridge/foothill layers and sparse pine silhouettes scroll at different depths. All scenery derives from camera position; there is no independent animation timer. Pausing freezes it, and reversing retraces the same landscape. Reduced motion holds the decorative background still and removes the driver's cosmetic bob while retaining essential car, wheel and camera movement. Preference changes take effect while the game is open.

The road uses the exact physics surface, with a dark boundary, pale sandy lip and green shoulder above a warm earth cross-section. Road bands are clipped below the collision line to avoid floating tires. Trees render behind the terrain and car. No foreground decoration covers the landing surface. Small course signs retain the existing climb/roller/jump/landing/finish hints.

The car is larger on narrow screens and short landscape stages. Pedals remain separate DOM buttons below the scene; Gas uses the existing accessible brand action color while pressed. The ready panel sits above the car in portrait and becomes a compact row in landscape. Pause and result panels have solid paper backgrounds for readable text.

All scene colors live in `src/games/ridge-run/ridge-run.tokens.css`; renderer code reads semantic variables. No downloaded images, external asset requests, new runtime dependencies, or AI-generated bitmap artwork were added. The physics module's SHA-1 stayed `aea065881beae6b6fe5f4fa07b7aa862cbc4d153`; input mappings, course geometry and handling were not changed in this pass.

## Verification

- Node 22.23.5: `npm run check`, `npm test` (31 passing tests), and `npm run build` pass.
- `npx playwright test tests/browser/ridge-run.spec.ts --workers=1 --output=/tmp/ridge-art-browser-results`: nine passing checks, one expected skip for Chromium-only multi-touch injection under WebKit.
- Both Chromium and emulated iPhone 13 WebKit completed the course, checked pause/resume, confirmed restart, verified reload reset, and exercised keyboard/pointer controls. Chromium additionally exercised two held touch points with independent release/cancellation.
- The 320px layout passes the existing axe A/AA checks. Pedals remain above the fold in the tested 844×390 landscape layout.
- New screenshot comparisons in both engines verify that reduced-motion sky decoration remains still while the car drives, that changing the preference enables parallax without reloading, and that pausing freezes the composed canvas area.
- Visually inspected desktop, 390px portrait, 320px ready state, 844×390 landscape, and a 390px WebKit drive. No page errors were observed in the captured Chromium drives.
- A 120-frame moving-scene sample in local desktop headless Chromium measured a 16.7ms median and 16.8ms p95 between animation frames. This is not a physical mobile performance claim.

Evidence: `player.png`, `desktop-driving.png`, `mobile-driving.png`, `narrow-ready.png`, `landscape-driving.png`, and `webkit-driving.png`. These show real local gameplay. Browser mobile emulation is not physical iPhone/Android testing; physical-device and production HTTPS verification remain outstanding.
