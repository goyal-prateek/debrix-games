# Ridge Run — production deployment

Live URL: https://games.debrix.io/originals/ridge-run/

Latest mobile correction and HTTPS verification: [`../mobile-v2/README.md`](../mobile-v2/README.md). The original release checkpoint below is retained for history.

Release: 2026-11-29 (Asia/Kolkata). Game commit `1ed7630`; test stabilization `4439839`. [GitHub Actions deployment](https://github.com/goyal-prateek/debrix-games/actions/runs/46194935376) succeeded: type checks, 61 unit/infrastructure tests, zero production dependency vulnerabilities, production build, full browser suite and S3/CloudFront publication. The isolated release build passed 97 browser checks with one expected WebKit skip for Chromium-only CDP multi-touch. The initial CI attempt was stopped by an offscreen screenshot-coordinate bug and a default timeout in the twelve-level stack test; corrected tests capture canvas pixels directly, reduce layout-query round trips and allow the longer test 60 seconds. No gameplay checks were removed.

Post-deploy HTTPS checks: game and license return 200, the existing homepage remains available, and a missing route returns a real 404. The game has the correct canonical URL and the expected CSP, nosniff and HSTS headers. Details are in `http-checks.json`.

Actual HTTPS gameplay in touch/mobile Chromium and WebKit emulation completed an airborne segment, banked a 100-point landing bonus and showed 180 points at 80m. Sharing included the public HTTPS game URL; a score-card PNG downloaded successfully. Restart and reload both returned the score to zero. Fresh contexts had no cookies/localStorage entries and no page errors. `gameplay-checks.json`, `mobile-share.png` and `score-card.png` preserve this evidence. Runs use a fixed in-memory QA seed and controlled simulation clock, with real deployed assets and physics.

The complete Ridge Run browser suite passed on the public HTTPS origin: 33 checks, with the one expected WebKit skip for Chromium-only CDP touch injection. This includes actual bridge crossing, throttle-only crash/retry, pause/resume, fuel-out, music fallback, reduced motion, 320px/landscape layouts, native fullscreen/fallback, score reset and sharing/export behavior. Both browsers exercised the deployed game, rather than only checking the page or Canvas loaded.

The direct route is public but remains noindex and outside the catalog. This deployment does not claim physical iPhone/Android, thermal/battery endurance, or actual WhatsApp/Instagram posting verification. Native share chooser outcomes are simulated where needed; no message or post was sent. Scores remain current-run memory only; explicit sharing/export does not create saved game progression.

Rollback: revert `4439839` followed by `1ed7630`, preserving unrelated site commits, then let the normal main-branch checks/deployment run again. Existing versioned S3 objects and retained hashed assets support restoring a prior verified artifact; see `docs/DEPLOYMENT.md`. No database migration or gameplay state recovery is required.
