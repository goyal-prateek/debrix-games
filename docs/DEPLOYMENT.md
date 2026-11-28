# Debrix Games deployment

Repository: https://github.com/goyal-prateek/debrix-games (public).
Production origin: https://games.debrix.io.
CloudFront preview: https://d14md33ibk4wra.cloudfront.net.

## Infrastructure

CloudFormation stack `sidequest`, AWS account `390445022785`, region `ap-south-1`, is defined in `infra/aws/site.yml`. Stack termination protection is enabled; the versioned bucket is retained on stack deletion/replacement.

- S3: `sidequest-390445022785-ap-south-1`, private, public access blocked, encrypted, versioned.
- CloudFront: `E2LF4GUBHJNONP`, origin access control, HTTPS redirect, compression.
- Certificate: existing issued `*.debrix.io` ACM certificate in us-east-1. Existing distributions are unchanged.
- IAM role: `sidequest-github-deploy`, restricted to this bucket and distribution.

The viewer-request function maps directory URLs to Astro index files. Missing URLs serve `/404.html` with HTTP 404. CloudFront applies security headers; S3 does not interpret `public/_headers`.

## DNS

Configured in Cloudflare: CNAME `games` targets `d14md33ibk4wra.cloudfront.net`, DNS only (proxy off). CloudFront already has the `games.debrix.io` alias and matching certificate. The CloudFront preview works independently of this DNS record.

## GitHub Actions

`.github/workflows/deploy.yml` checks types, unit/infrastructure tests, production dependency audit, build, and Chromium/mobile WebKit browser tests. Only a successful main build can deploy; PRs receive no AWS credentials. The exact verified build is passed as a GitHub artifact (30-day retention).

Repository variables: `AWS_REGION`, `AWS_S3_BUCKET`, `AWS_ROLE_ARN`, `CLOUDFRONT_DISTRIBUTION_ID`, `CLOUDFRONT_DOMAIN`. Values match the resources above. No permanent AWS keys are stored in GitHub.

OIDC trust uses the immutable subject `repo:goyal-prateek@68554362/debrix-games@1475823710:ref:refs/heads/main` and audience `sts.amazonaws.com`. Recreating or transferring the repository requires revisiting this policy.

The deployment script validates its artifact, uploads assets before HTML, syncs documents with deletion, invalidates `/*`, waits for completion, and checks deployed routes and a real 404. Hashed assets remain available for old browser sessions and rollback builds. HTML revalidates; hashed bundles cache for a year; images cache for one day.

## Changes and rollback

Push to `main` to deploy automatically, or run the workflow manually on main. Production deployments are serialized. Review Actions results before considering a deployment complete.

To roll back an application change, revert the relevant commit and push to main. The same checks and deployment run again. Previous build artifacts are available for 30 days; S3 versioning also retains prior objects. Do not delete the bucket or reuse the portfolio deployment script against it.

Infrastructure updates use CloudFormation, not manual edits. Use the `personal` AWS profile locally. Prepare a parameter JSON containing the existing certificate ARN and the contents of `infra/cloudfront/directory-index.js` for the template's function-code parameter; inspect the template parameter names before an update. Use a change set to review replacements, especially distribution, bucket, and IAM changes.

## Launch verification

Verify HTTPS, canonical URLs, sitemap, directory routes, 404 responses, security headers, and a player session on the deployed origin. Provider ads and consent remain inside GameDistribution. Publisher/domain configuration and physical iPhone/Android checks remain part of the traffic-launch checklist in README.

## Observed production verification (2026-11-28)

The first GitHub Actions deployment succeeded, including quality gates and CDN route checks. Public HTTPS, HTTP redirect, canonical origin, sitemap, category/game routes, and genuine missing-page 404 were verified. Anonymous direct S3 access returns 403. The CloudFormation stack reached UPDATE_COMPLETE.

Live player testing exposed a provider redirect to `html5.api.gamedistribution.com`; both the CloudFront policy and static-host headers now allow that exact provider host alongside `html5.gamedistribution.com`.

**Traffic launch blocker:** Stack Ball and Hexa Honey Sort on the actual production origin render GameDistribution's blocked page with `domain=games.debrix.io&unregistered=true`. Register/approve the domain in the publisher account before promoting the site, then repeat live mobile gameplay checks. Local gameplay evidence and stubbed lifecycle tests do not establish production publisher authorization.

## Famobi review and Debrix Games branding

The product is now named Debrix Games. The GitHub repository is renamed to debrix-games, with matching OIDC trust. AWS resource identifiers retain their original names so infrastructure remains stable; all site branding and workflow display names use Debrix Games.

Four candidate games have isolated, noindex pages under `/qa/famobi/`; they are omitted from the catalog and sitemap and excluded in robots.txt. `docs/qa/famobi/production-review.json` records actual HTTPS-origin mobile Chromium and WebKit startup observations. All four showed Famobi's public launch page with an external Play link, not certified inline gameplay. Famobi's FAQ explicitly requires individual iframe unlocking through support. Do not change guest/affiliate identifiers or embed internal CDN game files to bypass that gate.

The catalog migration remains pending Famobi's approval and successful repeat gameplay checks. The owner authorized the support request in `docs/FAMOBI-UNLOCK-REQUEST.md`; it was sent to support@famobi.com and Gmail confirmed delivery to its outgoing mail system. Famobi approval is pending. The current GameDistribution catalog remains blocked on this domain.
