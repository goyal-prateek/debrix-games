# Debrix Games — design direction

Status: approved by the user and implemented for v1. Actual catalog and verification results are in SPEC.md and QA.md.
Working name: Debrix Games; domain availability and trademark clearance have not been checked.

## Product idea

A small, carefully selected browser arcade. Help someone find a good game and start playing with few decisions. Poki informs discovery behavior, not our branding or visual identity. Better retention and traffic are hypotheses to test, not claims to put on the site.

## Visual direction

An arcade magazine: warm paper, strong ink typography, vermilion accents, fine dividers, colorful authentic game artwork. Compact content, no oversized marketing hero, autoplaying backgrounds, glass panels, invented popularity numbers, or fake ratings.

The generated concept board is `docs/design/sidequest-concept.png`. Its game illustrations and titles demonstrate placement only; the implementation must use verified GameDistribution titles and provider thumbnails. The original marble-run artwork is a collection illustration, never a screenshot or preview for an unrelated game.

## Theme contract

Keep literal palette values in theme files; components consume semantic CSS custom properties.

- Background: `--color-background: #f6f4ec`.
- Surface: `--color-surface: #eeece4`.
- Main text: `--color-foreground: #24241f`.
- Secondary text: `--color-muted: #625f55`.
- Border: `--color-border: #d6d2c6`.
- Action: `--color-primary: #bd351a`; light foreground `#fffaf2`.
- Decorative brand accent: `--color-accent: #e64b27`. Do not use small white text on this brighter orange without checking contrast.
- Focus: a high-contrast ink outline with a visible offset.
- Game stage: `--color-stage: #17191f`.
- Space scale: 4, 8, 12, 16, 24, 32, 48, 64px.
- Radius scale: 4px controls, 8px panels, 12px artwork. Avoid pill shapes everywhere.
- Type: self-hosted Barlow Condensed 700/800 for display and wordmark; self-hosted DM Sans 400/500/600/700 for navigation and body. Body 16px minimum, labels 14px, secondary metadata 12–13px.
- Display scale: fluid 32–56px; section titles 24–32px. Small mobile screens use the lower end.
- Motion: 120–180ms color/opacity feedback; reduced-motion support. No continuous decorative animation.

Use one default light theme and a deliberate dark token map for future theme extension. Do not add a theme picker before it is useful. Separate brand tokens, layout rules, and component styles; no generalized theme engine.

## Homepage

Desktop: a compact navigation rail, content area capped around 1280px, top search, brief heading, category navigation, featured collection beside two game tiles, then the complete initial catalog. Keep first playable links visible without a large scroll.

Mobile: compact header with logo and search access; category links scroll within their own row without overflowing the page; featured collection; two-column game grid. At very narrow widths allow a single column when labels or controls would otherwise become cramped. Navigation drawer has a close action, sensible focus behavior, and no duplicate hidden focusable controls.

Copy: “A little break. A great game.” and “Find your next five-minute obsession.” Avoid promising that every game takes five minutes or has no advertisements.

Featured collection links explicitly say “Browse puzzle games.” Real game cards show the real title and category outside their images. No generated replacement thumbnails for actual games.

## Categories

Shared browse layout, breadcrumb, category name and a short useful description, visible game count, and game cards. Only show categories with games. The mockup’s Racing and Sports links are provisional: ship those only when qualifying games are verified.

Use real routes such as `/category/puzzle/`, not filters that hide all meaningful page content behind JavaScript. Search uses a dedicated shareable URL and has a clear empty state. Do not create hundreds of thin or duplicate category pages.

## Game player

Dedicated PlayLayout: compact back link, game title, actual developer and provider, control instructions, a click-to-load preview, and a dark game stage. Related games and long descriptions follow the stage.

One iframe per page, mounted only after Play. Keep its identity stable during other UI updates. Reload restarts only on an explicit action and communicates possible progress loss. Leaving the page destroys the player normally.

Size the stage from catalog orientation and available viewport space. Use `dvh` and safe-area insets; test portrait and landscape. Fullscreen is progressive enhancement: show an expand-to-viewport fallback where native fullscreen is unavailable. Do not claim to control in-game sound or pause unless the provider supports it.

Initial states: poster/Play, opening game, provider document loaded, slow-load help, stopped/retry. An iframe load event is not proof of successful gameplay. Never use a fictional progress percentage. Recovery remains reachable outside the game viewport; do not place a blocking timeout overlay over a potentially running game.

Do not lock orientation automatically, disable page zoom, or intercept every touch on the whole page. Scope gesture containment to the stage when needed by the game.

## Accessibility

Semantic landmarks, one h1, skip link, visible keyboard focus, 44px minimum touch controls, text labels for primary actions, real button/link semantics, descriptive page titles, reduced motion. Check contrast in the implemented UI. Portal accessibility cannot establish accessibility of third-party gameplay.

## Traffic and retention

Distinct URLs and substantive descriptions/how-to-play for each game; unique titles, metadata and canonical URLs once a domain is selected; sitemap and robots rules. Use relevant structured data without invented ratings. Ship fast static pages with responsive local thumbnails and explicit image dimensions.

Measure game-card clicks, launch attempts, supported provider-ready signals, repeat visits and reported failures if analytics is added. Do not equate iframe loading with playtime or infer a player is still engaged merely because a tab is open. First improve successful starts; add catalog size later.

## Design review corrections

1. The concept image uses brighter orange on buttons. Implementation uses the darker action token for readable small text.
2. Collection artwork receives an explicit browse CTA; it must not look like a playable game that does not exist.
3. “Game by GameDistribution” becomes accurate developer/provider attribution.
4. Mobile player height adapts to each game's orientation; the mockup is an example, not a fixed size for all games.
5. Mockup favorites can be deferred; the requested homepage, categories and player take priority.

## References

- Astro islands: https://docs.astro.build/en/concepts/islands/
- Astro React integration: https://docs.astro.build/en/guides/integrations-guide/react/
- GameDistribution embed reference: https://github.com/GameDistribution/gd-embed-game
- Iframe loading limitations: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe
