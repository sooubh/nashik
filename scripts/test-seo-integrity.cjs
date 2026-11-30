const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const Module = require('node:module');
const root = path.resolve(__dirname, '..');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) {
  return resolve.call(this, name.startsWith('@/') ? path.join(root, 'src', name.slice(2)) : name, ...args);
};
require.extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
}).outputText, file);
const { constructMetadata } = require('../src/lib/seo.ts');
const { getLocalizedPaths } = require('../src/lib/localized-routes.ts');
const sitemap = require('../src/app/sitemap.ts').default;
const { getAllTags } = require('../src/lib/tags.ts');
const base = 'https://nashik.sooubh.in';
const make = (path, extra = {}) => constructMetadata({ title: 'Travel guide | Trivio', description: 'Local travel advice.', path, ...extra });
for (const route of ['/', '/places', '/guides', '/blog', '/destinations', '/kumbh', '/trivio', '/contact', '/privacy-policy', '/tags/trek']) {
  assert.equal(getLocalizedPaths(route), undefined, route);
  assert.equal(make(route).alternates.languages, undefined, route);
}
const entries = sitemap();
const urls = new Set(entries.map(e => e.url));
assert.equal(entries.length, urls.size, 'duplicate sitemap URL');
for (const route of ['/places/harihar-fort', '/hi/places/harihar-fort', '/mr/places/harihar-fort']) {
  const meta = make(route);
  assert.equal(meta.alternates.canonical, base + route);
  assert.deepEqual(meta.alternates.languages, { en: base + '/places/harihar-fort', mr: base + '/mr/places/harihar-fort', hi: base + '/hi/places/harihar-fort', 'x-default': base + '/places/harihar-fort' });
  for (const url of Object.values(meta.alternates.languages)) assert(urls.has(url), url);
}
assert.deepEqual(make('/places/').title, { absolute: 'Travel guide | Trivio' });
assert.equal(make('/places/').alternates.canonical, base + '/places');
assert.equal(make('/').description, 'Local travel advice.');
assert.equal(make('/').alternates.canonical, base + '/');
assert.equal(make('/places/harihar-fort', { ogType: 'article' }).openGraph.modifiedTime, undefined);
assert.equal(make('/places/harihar-fort', { ogType: 'article' }).openGraph.publishedTime, undefined);
assert.equal(make('/blog/example', { ogType: 'article', publishedTime: '2025-01-01' }).openGraph.publishedTime, '2025-01-01');
assert.equal(entries.find(e => e.url === base + '/').lastModified, undefined);
assert(urls.has(base + '/tags'));
for (const tag of getAllTags()) assert.equal(urls.has(base + '/tags/' + tag.slug), tag.isIndexed, tag.slug);
for (const entry of entries) {
  const route = new URL(entry.url).pathname;
  const localized = getLocalizedPaths(route);
  if (localized) for (const alternate of Object.values(localized)) assert(urls.has(base + alternate), alternate);
}
console.log('SEO integrity regression checks passed');
