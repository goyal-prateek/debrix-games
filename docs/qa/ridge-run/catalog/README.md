# Ridge Run — catalog release

Ridge Run is registered first in the original-games collection and its verified release list. This supplies the homepage featured pick and grid, all-games grid, racing/arcade categories, search and public sitemap from the existing catalog data.

`/play/ridge-run/` is a dedicated full-page Astro route using the same RidgeRun component as the existing verified direct game. The generic player route excludes this slug to preserve one document, one main landmark, the existing mobile setup/expansion flow and independent pedal input. `/originals/ridge-run/` stays available for existing shared links, with noindex. New catalog shares use the public `/play/ridge-run/` canonical URL.

The cover is actual rendered gameplay captured from https://games.debrix.io/originals/ridge-run/ on 2026-11-29, using an in-memory QA seed and recorded pedal durations. Both Chromium and WebKit completed a safe airborne segment and reached 79m / 179 points. The thumbnail exports the live Canvas pixels at a 4:3 presentation size, without HTML controls/popups, and resizes them to 512×384 and 320×240 WebP. No generated/replacement artwork or altered physics was used. Covers are about 6.1KB and 3.0KB. Captured gameplay evidence and the mobile review are in `docs/qa/originals/verification.json` and `ridge-run-{chromium,webkit}.png` beside it.

Local checks: type check, 69 unit/catalog tests and production build pass. Twelve static-preview browser checks pass across Chromium and mobile WebKit: homepage/list/category/search cover discovery, standalone catalog driving/sharing/reset, and 320/390/768/1440px portal/player fit. No game rules or control behavior changed.

Deployment and public catalog verification are recorded after release. All mobile checks use emulation; physical-device and actual WhatsApp/Instagram app handoff remain unverified.
