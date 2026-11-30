# Phase 02: indexing and crawl verification

Related issues #8 and #10. This PR depends on #14. No production access, Search Console or Bing account is assumed.

## Commands
- npm run test:seo:http — validator fixture tests.
- npm run seo:crawl — live canonical origin by default; writes seo-crawl-report.json and fails on errors.
- SEO_BASE_URL=http://127.0.0.1:3100 npm run seo:crawl — run against a local production build; canonicals are still checked against SITE_CONFIG.
- npm run indexnow — dry run, live sitemap and key check.
- npm run indexnow -- --submit — explicit notification after successful live crawl and deployment, not proof of indexing.

The crawl checks every deployed sitemap URL for HTTP 200 without redirect, canonical, title, description, noindex, rendered H1, JSON-LD syntax and alternate links. It also checks robots rules and simulates selected search user agents on homepage and sitemap. This is a dependency-light smoke test for the site's generated HTML/XML, not a full standards parser or a real crawler IP verification. GitHub CI runs against the production build and uploads the report.

The previous Cloudflare GoogleOther diagnosis was not independently verified. Google Search uses Googlebot. Review Search Console and CDN security events before changing edge rules. Search Console and Bing indexing status, actual crawler IP access, noncanonical hostname redirects, and translation accuracy remain owner verification items.
