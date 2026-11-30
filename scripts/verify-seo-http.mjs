import fs from 'node:fs';
import { origin, searchBots, get, sitemapUrls, robotGroups, allowed, inspectPage } from './seo-http-utils.mjs';

const target = new URL(process.env.SEO_BASE_URL || origin);
if (!['http:', 'https:'].includes(target.protocol) || target.pathname !== '/' || target.search || target.hash) throw new Error('SEO_BASE_URL must be an origin');
const base = target.origin;
const report = { base, canonicalOrigin: origin, checkedAt: new Date().toISOString(), pages: [], errors: [], botProbes: [] };
try {
  const { body: robots } = await get(base + '/robots.txt', /text\/plain/i);
  const groups = robotGroups(robots);
  const sitemapRefs = [...robots.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(m => m[1]);
  if (!sitemapRefs.includes(origin + '/sitemap.xml')) throw new Error('robots.txt does not advertise canonical sitemap');
  const { body: xml } = await get(base + '/sitemap.xml', /(?:application|text)\/(?:xml|[^;]+\+xml)/i);
  const urls = sitemapUrls(xml);
  const urlSet = new Set(urls);
  for (const route of ['/', '/places', '/destinations', '/guides', '/blog', '/kumbh', '/trivio', '/tags', '/contact', '/privacy-policy', '/terms-of-use', '/cookies-policy', '/disclaimer', '/delete-account', '/data-safety']) {
    if (!urlSet.has(origin + route)) report.errors.push('missing required route: ' + route);
  }
  for (const bot of searchBots) {
    for (const path of ['/robots.txt', '/sitemap.xml', ...urls.map(u => new URL(u).pathname)]) {
      if (!allowed(groups, bot, path)) report.errors.push(bot + ' disallowed: ' + path);
    }
    // User-agent simulation, not verification of the real crawler IP.
    try {
      await get(base + '/', /text\/html/i, bot);
      await get(base + '/sitemap.xml', /(?:application|text)\/(?:xml|[^;]+\+xml)/i, bot);
      report.botProbes.push({ bot, ok: true });
    } catch (error) { report.botProbes.push({ bot, ok: false, error: error.message }); report.errors.push(bot + ': ' + error.message); }
  }
  for (let i = 0; i < urls.length; i += 5) {
    const batch = await Promise.all(urls.slice(i, i + 5).map(async url => {
      const pathname = new URL(url).pathname;
      try {
        const { body, headers } = await get(base + pathname, /text\/html/i);
        return { url, status: 200, ...inspectPage(body, headers, url) };
      } catch (error) { return { url, errors: [error.message] }; }
    }));
    report.pages.push(...batch);
  }
  const titles = new Map(), byUrl = new Map(report.pages.map(p => [p.url, p]));
  for (const page of report.pages) {
    const title = page.title?.toLowerCase();
    if (title && titles.has(title)) page.errors.push('duplicate title with ' + titles.get(title));
    if (title) titles.set(title, page.url);
    for (const alt of page.alternates || []) {
      if (!urlSet.has(alt.href)) page.errors.push('alternate absent from sitemap: ' + alt.href);
      else if (!byUrl.get(alt.href)?.alternates?.some(a => a.href === page.url)) page.errors.push('nonreciprocal alternate: ' + alt.href);
    }
    for (const error of page.errors) report.errors.push(page.url + ': ' + error);
  }
} catch (error) { report.errors.push(error.message); }
const out = process.env.SEO_REPORT_PATH || 'seo-crawl-report.json';
fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
console.log('Checked ' + report.pages.length + ' URLs; ' + report.errors.length + ' errors. Report: ' + out);
for (const error of report.errors) console.error(error);
if (report.errors.length) process.exitCode = 1;
