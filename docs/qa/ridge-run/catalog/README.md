# Ridge Run — catalog release

Ridge Run is registered first in the original-games collection and its verified release list. This supplies the homepage featured pick and grid, all-games grid, racing/arcade categories, search and public sitemap from the existing catalog data.

`/play/ridge-run/` is a dedicated full-page Astro route using the same RidgeRun component as the existing verified direct game. The generic player route excludes this slug to preserve one document, one main landmark, the existing mobile setup/expansion flow and independent pedal input. `/originals/ridge-run/` stays available for existing shared links, with noindex. New catalog shares use the public `/play/ridge-run/` canonical URL.

The cover is actual rendered gameplay captured from https://games.debrix.io/originals/ridge-run/ on 2026-11-29, using an in-memory QA seed and recorded pedal durations. Both Chromium and WebKit completed a safe airborne segment and reached 79m / 179 points. The thumbnail exports the live Canvas pixels at a 4:3 presentation size, without HTML controls/popups, and resizes them to 512×384 and 320×240 WebP. No generated/replacement artwork or altered physics was used. Covers are about 6.1KB and 3.0KB. Captured gameplay evidence and the mobile review are in `docs/qa/originals/verification.json` and `ridge-run-{chromium,webkit}.png` beside it.

Local checks: type check, 69 unit/catalog tests and production build pass. Twelve static-preview browser checks pass across Chromium and mobile WebKit: homepage/list/category/search cover discovery, standalone catalog driving/sharing/reset, and 320/390/768/1440px portal/player fit. No game rules or control behavior changed.

Release `7b99969` deployed successfully on 2026-11-29 through [GitHub Actions run 46238479494](https://github.com/goyal-prateek/debrix-games/actions/runs/46238479494), including the full browser suite and S3/CloudFront publication.

Public HTTPS verification: all four catalog browser checks passed against https://games.debrix.io in Chromium and mobile WebKit. Homepage, games list and Racing category expose the cover/play link; search finds the game. The public play route preserves setup/expansion, driving, current-run sharing and reset. Live homepage/list captures are `live-{home,card}-{chromium,webkit}.png`; no page errors were observed. Both WebP assets return 200 with image/webp and byte-for-byte match the committed images. The play route has the public canonical, the old originals route remains available with noindex, the sitemap includes the public game and Racing category while excluding originals, and an unknown route returns 404.

All mobile checks use emulation; physical-device and actual WhatsApp/Instagram app handoff remain unverified.
