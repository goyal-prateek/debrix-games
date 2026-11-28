# Sidequest v1 verification

Verified locally on 28 November 2026. The design was approved by the user before application implementation.

## Automated results

- `npm run check`: zero errors, warnings or hints.
- `npm test`: four passing tests for provider URL/referrer validation, catalog integrity, local artwork and search behavior.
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

## Startup reliability correction

An early browser check could click the server-rendered Play button before its React handler attached. The real control is now disabled until hydration finishes. Subsequent Chromium and WebKit player lifecycle/recovery checks pass.

A preview port initially overlapped another local project. No results from that wrong homepage were used. Final checks assert the Sidequest title and use dedicated ports 4399 (development) and 4400 (production preview).

## Homepage performance sample

Production preview on localhost, fresh Chrome mobile context, 390px viewport, cache disabled, 150ms emulated latency, 200,000 bytes/sec download and 4× CPU slowdown:

- Largest Contentful Paint: 692ms.
- Cumulative Layout Shift: 0.00284.
- Subresource transfer bytes observed: 199,821 (excludes HTML document; includes resources requested during the sample).
- JavaScript resources on homepage: zero.

Full readings and conditions: `docs/qa/home-performance.json`. One laboratory sample cannot establish field Core Web Vitals, deployed CDN behavior, hardware performance or third-party game FPS. No 60 FPS guarantee is made.

## Remaining release checks

Physical iPhone Safari and Android Chrome gameplay, prolonged play/memory/thermal behavior, production HTTPS-domain embedding, geographic ad/consent behavior, native fullscreen on physical devices and any publisher-account/domain approval remain unverified.

Some external SDK/ad scripts emitted deprecated browsingTopics or cross-origin inspection warnings. No portal error was observed in the pre-game checks; we cannot repair or certify third-party scripts. Recheck the deployed HTTPS origin rather than treating local HTTP warnings as a production result.
