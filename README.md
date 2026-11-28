# Debrix Games

A small browser arcade built with Astro, TypeScript, and a React game-player island. The approved editorial design uses shared theme properties, separate browse/play layouts, and original collection artwork. All playable games and thumbnails come from GameDistribution.

## Run locally

Use Node **22.23.4 or newer**; `.nvmrc` selects 22.23.5. The installed Astro security patch requires this newer Node patch.

```sh
nvm install
nvm use
npm ci
npm run dev -- --host 127.0.0.1 --port 4399
```

Open the URL printed by Astro. A dedicated port avoids other local Astro projects. Astro 7 can manage a background server: `npx astro dev status` and `npx astro dev stop` operate on this project.

```sh
npm run check
npm test
npx playwright install chromium webkit
npm run test:browser
npm run build
npm run preview -- --host 127.0.0.1 --port 4400
```

Browser tests reuse a Debrix Games development server at port 4399. Check the page title if another project already occupies that port. Tests run against Chromium and mobile WebKit; live provider testing is described separately in `docs/QA.md`.

## What is included

- Homepage, all-games page, four category routes, shareable search and empty states.
- Ten real games: Hexa Honey Sort, Basketball Stars, Moto X3M Bike Race Game, Fruity 2048, Garden Tales 4, Stack Ball, Drift Boss, 8 Ball Pro, Soccer Random, and Moto X3M Pool Party.
- Game descriptions, instructions, developer credits and relevant recommendations.
- Click-to-load player, stable iframe identity, restart confirmation, stop, expanded view, native fullscreen where supported and manual recovery.
- Static browsing pages without React hydration; only the player loads React. Search has a small route-specific script.
- Self-hosted fonts, responsive local WebP images, accessible controls and reduced-motion support.

## Extend the catalog

Edit `src/data/games.ts`. It drives routes, category contents, counts, recommendations, search and the sitemap. Obtain the exact game ID, attribution, dimensions and artwork from the official provider listing; retain that source in `docs/provider/`. Test an actual round on mobile before adding a game. The provider's mobile compatibility flag alone is insufficient. Record the reviewed provider ID, observations, scope and screenshots in `docs/qa/catalog-mobile-verification.json`; the catalog test rejects missing reviews, mismatched IDs and missing evidence files. This guard preserves the review record; it cannot replace live testing.

Create 512×384 and 320×240 WebP thumbnails at `public/images/games/<slug>.webp` and `<slug>-small.webp`. Use the provider's artwork; do not substitute generated art for a game preview. The original collection artwork is separate and links to a category.

`src/lib/providers/gamedistribution.ts` validates identifiers and constructs the official URL with the exact current page as `gd_sdk_referrer_url`. It does not assert advertising consent or remove provider advertising. Do not replace it with a game file copied from inside the provider's loader.

## Change the look

- `src/styles/tokens.css`: palette, font roles, spacing, radii and layout widths. A dark token map is prepared; v1 intentionally has no theme switcher.
- `src/styles/global.css`: shared layout and browsing components.
- `src/layouts/`: BaseLayout, BrowseLayout and PlayLayout.
- `src/components/GamePlayer.css`: viewport sizing and player presentation.
- `src/config/site.ts`: working product name and description.

The collection's original image is preserved in `docs/design/marble-run-source.png`; optimized versions ship in `public/images/collections/`. Image generation prompts and the approved concept are in `docs/design/`.

## Public launch

Production is configured for **https://games.debrix.io**. Pushes to `main` run checks and browser tests, then deploy to private S3 and invalidate CloudFront. See [deployment instructions](docs/DEPLOYMENT.md) for infrastructure, DNS, and rollback. The workflow sets the real HTTPS origin **in the build environment**:

```sh
SITE_URL=https://games.debrix.io npm run build
```

This enables canonical URLs and real sitemap entries. Without SITE_URL, the sitemap is an empty valid XML document. `.env.example` documents the setting; the Astro config reads the process environment, so provide it through your host/build command rather than relying on an unconfigured dotenv loader.

Deploy `dist/` to a static host with directory index routing and a real 404 page. `public/_headers` includes baseline headers for hosts supporting that format, such as Netlify/Cloudflare Pages; configure equivalent headers on other hosts. It does not configure TLS. Do not serve every missing game URL as the homepage.

Before bringing traffic: confirm GameDistribution publisher/domain setup and applicable ad/consent requirements, add the provider's actual ads.txt entries if required, verify each game on the deployed HTTPS origin and physical iPhone/Android devices, and finalize the site's privacy/contact information. Do not invent ads.txt publisher IDs. Provider ads, SDKs, loading time and availability are outside our direct control.

No Debrix Games analytics, account service or backend is included. Game progress belongs to each game and is not synchronized by Debrix Games.

## Current Famobi migration status

The product name is Debrix Games. Four Famobi candidates are available only on isolated `/qa/famobi/` review routes; they are not in the public catalog. Production mobile Chromium and WebKit checks found that public links open a launch page with an external Play link. [Famobi requires individual iframe unlocking](https://help.famobi.com/#use-games-in-an-iframe). Catalog replacement is pending that approval and real inline gameplay tests. See [the prepared support request](docs/FAMOBI-UNLOCK-REQUEST.md) and [review results](docs/qa/famobi/production-review.json).
