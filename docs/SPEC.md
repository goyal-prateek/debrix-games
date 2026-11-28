# Debrix Games v1 — implementation specification

Status: approved by the user and implemented. Initial four games expanded to ten after mobile checks. Four candidates have been excluded across the two batches. See QA.md for evidence and remaining release checks.

## Objective and scope

Build a mobile-friendly game discovery portal with Astro, React islands and real GameDistribution embeds. Deliver a homepage, populated category pages and individual playable game pages. Begin with 4–6 verified titles; fewer working games are better than padding the catalog. Account creation, multiplayer services, payments and custom game development are outside v1.

Assumptions: modern desktop and mobile browsers; an English UI; anonymous use; static catalog checked into the repository initially; Debrix Games is a replaceable working name. No existing application or Git repository was found at the workspace root during inspection.

## Stack and commands

Astro + TypeScript; official React integration; native CSS with semantic theme properties; self-hosted fonts. Pin actual dependency versions at installation rather than documenting unverified versions. Native HTML elements and small React components suit this new project; the Metaforms-only UI package mentioned by a generic skill is not an existing dependency here.

Planned commands after scaffolding:

```sh
npm run dev -- --host 127.0.0.1
npm run check
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

Use Node's test runner for pure catalog/provider logic when supported by the selected Node version, or a minimal compatible test runner. Browser verification covers actual navigation and provider integration. Avoid a large state-management library or runtime catalog API for this small first release.

## Structure and extension boundaries

```text
public/images/               original collection artwork and provider thumbnails
src/config/site.ts           name, description, deployment URL
src/data/games.ts             typed, curated catalog and categories
src/lib/providers/           GameDistribution embed URL construction and validation
src/layouts/BaseLayout.astro shared metadata, fonts and styles
src/layouts/BrowseLayout.astro discovery navigation and page structure
src/layouts/PlayLayout.astro lightweight player layout
src/components/              navigation, game card, category links, React GamePlayer
src/pages/index.astro        homepage
src/pages/category/[slug].astro
src/pages/play/[slug].astro
src/pages/search.astro       optional lightweight search used by visible search UI
src/styles/tokens.css        semantic theme values
src/styles/global.css        reset, typography, layout primitives
tests/                      catalog and provider behavior checks
docs/                       specification, design, QA evidence
```

Single catalog is the source of truth for routes, game counts and recommendations. A game record includes slug, title, summary, description, categories, developer, provider, provider game ID/URL, thumbnail, dimensions/orientation, supported controls, source URL and verification notes. All route values come from the catalog; no arbitrary user-supplied iframe URLs.

Keep provider URL construction outside UI components. Use the concrete GameDistribution integration first; introduce additional provider implementations only when adding another provider. Layouts share theme properties and small components without a configuration-heavy page builder.

Example intended contract:

```ts
type GameCategory = 'puzzle' | 'arcade' | 'racing' | 'sports';

type Game = {
  slug: string;
  title: string;
  categories: GameCategory[];
  provider: 'gamedistribution';
  providerGameId: string;
  developer: string;
  orientation: 'portrait' | 'landscape' | 'square';
};
```

## Integration requirements

- Discover exact game IDs and metadata from official GameDistribution listings; verify live assets and embed behavior before putting a game in the catalog.
- Reference page URL parameters identify our actual game page. Do not hardcode another publisher's identity or affiliate information.
- Keep provider monetization and attribution intact. Document any publisher account/domain approval or ads.txt setup needed for launch.
- Inspect current consent requirements. Never copy sample parameters that assert tracking consent without a user's choice.
- Validate hostnames and game IDs when constructing embeds. Use documented permissions compatible with each game and test any sandbox restrictions before enabling them.
- Validate origins, sources and payloads for any postMessage events actually implemented. Do not invent readiness, pause or sound APIs.

## Acceptance and verification

Homepage and category navigation work with static HTML. Every displayed game card reaches its matching game page. Unknown slugs return a 404. Category counts match their contents. Search, if visible, works and has an empty state.

Game assets are not requested before Play. Play creates exactly one game iframe, unrelated UI interaction preserves it, explicit restart replaces it, and navigation leaves no hidden players running. Loading failures have a reachable retry action. Portrait and landscape players fit the viewport without horizontal page overflow.

Pure tests cover malformed provider IDs/URLs, catalog uniqueness, category membership and URL generation/referrer handling. Browser checks cover homepage → category → game → Play → restart → back; keyboard navigation; 320, 390, 768 and 1440px layouts; no portal runtime errors; and mobile-emulated touch input. Check each game's real play screen, not only HTTP status.

Run an accessibility audit and production build. Measure portal asset weight and laboratory performance. Suggested portal targets: LCP ≤2.5s, CLS ≤0.1, INP ≤200ms in field data after launch. Aim for 60 FPS in fast action games on reference hardware; do not guarantee it for all third-party games or infer it from desktop emulation.

Physical Android and iPhone gameplay remains a separate sign-off if devices are unavailable. Report unverified hardware and provider limitations explicitly.

## Ordered implementation tasks

1. Theme and layouts: scaffold Astro/React, add tokens, fonts, shared layouts and original artwork. Verify build and layout at 320/1440px.
2. Real catalog and browse flow: verify candidate games, add typed records, cards and populated category routes. Verify counts, links, metadata and 404 behavior.
3. One complete player: test provider URL logic, implement click-to-load, stable iframe, restart, expand/fullscreen and recovery. Verify one real game before replicating across the catalog.
4. Complete catalog QA: play each selected game in desktop and mobile-emulated views, reject unsuitable games, check keyboard/contrast/overflow and run production build/tests.
5. Launch preparation: document verified results, outstanding publisher/domain setup and deployment settings. Publish only with applicable service workflow and available account access; no claim of production readiness without a working deployed-origin embed check.

## Boundaries

- Always: preserve true game identity, validate embed inputs, keep theme values centralized, verify mobile layouts and report actual test coverage.
- Ask when needed: unresolved brand/domain preference, provider account access or commercial terms, or public launch actions outside the authorized scope.
- Never: fabricate games or gameplay verification, scrape another portal's proprietary catalog, commit credentials, invent ratings or claim guaranteed traffic.

## Open decisions

- Visual direction and working name: approved; using Debrix Games.
- Launch domain and hosting target: not selected yet; not required for local UI implementation.
- Provider publisher account/domain readiness: not yet checked.
