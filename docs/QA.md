# Debrix Games verification

## Current original-game release — November 29, 2026

The public catalog now contains Merge 2048, Perfect Stack, Pocket Snake and Pair Garden. The earlier GameDistribution observations below are historical and do not establish current provider availability. Original-game design, release checks and live-domain evidence are documented in [ORIGINAL-GAMES.md](ORIGINAL-GAMES.md) and [the verification manifest](qa/originals/verification.json).

The release passes 27 rule/catalog/infrastructure unit tests and 54 Chromium/WebKit browser checks. Mobile testing uses browser emulation; physical iPhone and Android checks remain outstanding. Original games use memory-only progress and no provider SDKs, advertising or accounts.

## Historical provider verification

Verified locally on 28 November 2026. The design was approved by the user before application implementation.

## Automated results

- `npm run check`: zero errors, warnings or hints.
- `npm test`: five passing tests for provider URL/referrer validation, catalog integrity, local artwork, search behavior, and matching mobile review evidence.
- `npm run test:browser`: 18 passing tests, nine each in Chromium and mobile WebKit.
- `npm run build`: static output generated successfully.
- Local links/assets in built HTML: no missing targets.
- Dependency audit: no vulnerabilities after updating Astro to 7.4.13.

Browser coverage includes homepage, all games, all populated categories and all game pages at 320, 390, 768 and 1440px widths. Checks assert correct application title, no horizontal document overflow, no pre-Play iframe and no portal page errors before external game loading. Other checks cover menu/category navigation, search and persisted query/empty states, unknown game 404, iframe identity across expansion, restart confirmation, stopping, and recovery when the external URL fails.

Player lifecycle tests stub the external boundary. They establish our behavior, not provider availability. Separate live checks below exercised the real games.

Automated axe checks found no WCAG A/AA violations on homepage, puzzle category, empty search and a game poster page in both engines. This is not a full manual accessibility certification, and does not audit third-party canvas gameplay.

## Live game checks

Used actual GameDistribution wrappers with our own current page as the referrer. Followed the provider's PLAY prompts without bypassing ads or loading private/internal game URLs directly.

Mobile-emulated Chrome checks:

- Hexa Honey Sort: entered level 1 and dragged a stack onto a honeycomb cell; screenshot shows the placed tile and the consumed stack.
- Basketball Stars: entered a quick match and used on-screen controls; screenshot shows player movement and the running match.
- Moto X3M: entered level 1 and held the touch throttle; screenshot shows the bike further along the course and elapsed time.
- Fruity 2048: entered the board, expanded the player and swiped; before/after screenshots show shifted fruit and a newly spawned tile. The responsive portrait stage is enabled for this game.

WebKit mobile checks reached the real game menus and play/level screens. Touch taps entered Hexa and Moto levels, a Basketball match and a Fruity board. Provider advertising can appear during or after startup. Browser emulation is not physical iOS hardware.

Desktop checks reached real game menus and entered the initial game/level flows. Chrome mobile touch input was verified more extensively than desktop keyboard controls.

Evidence is in `docs/qa/`: final homepage screenshots, mobile player poster, mobile gameplay for each retained game, WebKit captures, desktop captures and performance JSON. Some captures include provider ads/loading states, so a screenshot's filename alone is not proof of gameplay readiness.

## Rejected candidates

- Bubble Shooter HD 2 (`e96e6a02bc864891a5baa6fa26a9caea`): reached the provider screen but retained an orientation overlay in mobile Chromium emulation. Inspection showed the game relying on the legacy window.orientation property while using an element with the same ID. Not included in the launch catalog pending provider/physical-device verification.
- Arkadium's 8 Ball Pool (`d02120780e594158ab61869028223cf1`): provider wrapper opened, but the downstream Arkadium game stayed blank during the mobile check. Not included.

Their official metadata remains in `docs/provider/` for investigation. Their routes and public thumbnails are excluded from the build.

## Catalog expansion: six additions

The catalog now contains ten games. New candidates were exercised through temporary development-only trial pages using the real GamePlayer and PlayLayout before being added to the catalog. Trial routes were removed before the production build. Official metadata and artwork were taken from the game pages, not assumed from search results: notably, the current Stack Ball listing uses ID `5e3ad8d8da854ba5985ac78212520238`, which differed from the search endpoint's result.

Added after mobile input checks:

- Garden Tales 4 (Puzzle): swapped a strawberry and flower; three fruit cleared, the target decreased and the tutorial advanced.
- Stack Ball (Arcade): started, pressed/held and released, broke colored platforms, encountered failure and replayed.
- Drift Boss (Racing/Arcade): completed the interactive hold/release steering tutorial and entered a normal run; Chromium trial ended with score 35.
- 8 Ball Pro (Sports): selected Easy, aimed and pulled/released the power slider; the Chromium trial broke the rack and changed turns. WebKit checks covered menu taps and cue aiming.
- Soccer Random (Sports/Arcade): entered a one-player match, used the touch jump/kick area and reached a match result.
- Moto X3M Pool Party (Racing): selected level one, held the touch throttle, advanced through the course and reached a crash/retry state.

Primary gesture checks used native emulated touch through Chromium's input protocol, including drags and holds. WebKit used native touchscreen taps; continuous touch gestures were additionally simulated by dispatching touch events to the real game canvas because this WebKit automation interface exposes taps but not a native touch-drag operation. Those synthetic events exercise handlers but are not equivalent to trusted physical-device input. The review manifest states the per-game observation and verification scope, rather than claiming every operation passed natively in both engines.

All six also reopened from their actual production-preview catalog pages and reached the provider's Play screen. This final route check is distinct from the earlier gameplay checks and is not treated as proof of gameplay by itself.

Two more candidates excluded:

- Block Puzzle Jewel: a trial touch placement cleared a tutorial row, but the canvas used top-level viewport dimensions inside the smaller embed and tutorial/menu interaction was unreliable. It was not promoted despite the provider's mobile flag.
- Color Tunnel 2: the portrait embed clipped the game, and touch steering could not be verified reliably, including an expanded-view trial. It was not promoted.

Their metadata is retained for reference, but no route or public artwork ships for either candidate. The larger catalog passes the same 18 Chromium/mobile-WebKit portal tests at 320, 390, 768 and 1440px widths. Individual operation bullets are included for every new title. Review records and screenshots are in `docs/qa/catalog-mobile-verification.json` and `docs/qa/expansion/`.

## Startup reliability correction

An early browser check could click the server-rendered Play button before its React handler attached. The real control is now disabled until hydration finishes. Subsequent Chromium and WebKit player lifecycle/recovery checks pass.

A preview port initially overlapped another local project. No results from that wrong homepage were used. Final checks assert the Debrix Games title and use dedicated ports 4399 (development) and 4400 (production preview).

## Homepage performance sample

This historical sample was captured with the original four-game catalog, before the six-game expansion. It is not a new measurement of the ten-game catalog.

Production preview on localhost, fresh Chrome mobile context, 390px viewport, cache disabled, 150ms emulated latency, 200,000 bytes/sec download and 4× CPU slowdown:

- Largest Contentful Paint: 692ms.
- Cumulative Layout Shift: 0.00284.
- Subresource transfer bytes observed: 199,821 (excludes HTML document; includes resources requested during the sample).
- JavaScript resources on homepage: zero.

Full readings and conditions: `docs/qa/home-performance.json`. One laboratory sample cannot establish field Core Web Vitals, deployed CDN behavior, hardware performance or third-party game FPS. No 60 FPS guarantee is made.

## Remaining release checks

Physical iPhone Safari and Android Chrome gameplay, prolonged play/memory/thermal behavior, production HTTPS-domain embedding, geographic ad/consent behavior, native fullscreen on physical devices and any publisher-account/domain approval remain unverified.

Some external SDK/ad scripts emitted deprecated browsingTopics or cross-origin inspection warnings. No portal error was observed in the pre-game checks; we cannot repair or certify third-party scripts. Recheck the deployed HTTPS origin rather than treating local HTTP warnings as a production result.
