# Technical SEO integrity

- Only advertise localized detail routes that exist. Do not create placeholder translations.
- Use absolute Next.js titles to avoid the root title template duplicating Trivio; preserve editorial copy instead of keyword padding.
- Omit unknown modification dates; keep documented guide update dates. Do not invent article publish dates.
- Include the tag directory and only indexable tags in sitemap.
- Remove generic social platform homepage links from Organization schema; retain the app listing.
- Landing image priority is handled by the landing hero, not the global layout.

Validation before deployment: npm ci; npm run typecheck; npm run test:seo; node scripts/verify-seo-audit.mjs; node scripts/verify-platform.mjs; npm run build. Check production canonical, hreflang, robots, sitemap and redirects; use Search Console URL Inspection. Cloudflare and Search Console access not available through repository changes. No ranking guarantees. Existing travel facts and translations need editorial review; do not automatically roll dates forward.
