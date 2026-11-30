import fs from 'node:fs';

const config = fs.readFileSync(new URL('../src/config/site.ts', import.meta.url), 'utf8');
const canonical = config.match(/\bcanonicalUrl:\s*['"]([^'"]+)['"]/);
if (!canonical) throw new Error('SITE_CONFIG.canonicalUrl not found');
export const origin = new URL(canonical[1]).origin;
export const searchBots = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'];

export function decode(value) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, key) => {
    const names = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    if (key.startsWith('#')) return String.fromCodePoint(key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1)));
    return names[key.toLowerCase()];
  });
}
export function sitemapUrls(xml) {
  if (!/<urlset\b[^>]*>/i.test(xml) || !/<\/urlset\s*>/i.test(xml)) throw new Error('Expected sitemap urlset XML');
  const entries = [...xml.matchAll(/<url(?:\s[^>]*)?>[\s\S]*?<\/url>/gi)];
  const urls = entries.map(([entry]) => {
    const loc = [...entry.matchAll(/<loc(?:\s[^>]*)?>([\s\S]*?)<\/loc>/gi)];
    if (loc.length !== 1) throw new Error('Each sitemap entry must have one loc');
    const value = decode(loc[0][1].trim());
    const url = new URL(value);
    if (url.origin !== origin || url.username || url.password || url.hash || url.search) throw new Error('Noncanonical sitemap URL: ' + value);
    return value;
  });
  if (!urls.length || urls.length !== new Set(urls).size) throw new Error('Empty or duplicate sitemap entries');
  return urls;
}
export function robotGroups(text) {
  const groups = [];
  let group;
  for (const line of text.split(/\r?\n/)) {
    const field = line.replace(/#.*$/, '').trim().match(/^([^:]+):\s*(.*)$/);
    if (!field) continue;
    const key = field[1].trim().toLowerCase(), val = field[2].trim();
    if (key === 'user-agent') {
      if (!group || group.rules.length) { group = { agents: [], rules: [] }; groups.push(group); }
      group.agents.push(val.toLowerCase());
    } else if (group && (key === 'allow' || key === 'disallow')) group.rules.push({ key, val });
  }
  return groups;
}
export function allowed(groups, agent, pathname) {
  const token = agent.toLowerCase();
  const matching = groups.filter(g => g.agents.includes(token));
  const relevant = matching.length ? matching : groups.filter(g => g.agents.includes('*'));
  const matches = relevant.flatMap(g => g.rules).filter(r => {
    if (!r.val) return false;
    const end = r.val.endsWith('$');
    const pattern = (end ? r.val.slice(0, -1) : r.val).split('*').map(s => s.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')).join('.*');
    return new RegExp('^' + pattern + (end ? '$' : '')).test(pathname);
  }).sort((a,b) => b.val.replace(/[*$]/g,'').length - a.val.replace(/[*$]/g,'').length || Number(b.key === 'allow') - Number(a.key === 'allow'));
  return !matches.length || matches[0].key === 'allow';
}
export async function get(url, type, agent = 'Trivio-SEO-Check/1.0') {
  const res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': agent }, signal: AbortSignal.timeout(20000) });
  if (res.status !== 200) throw new Error(url + ' HTTP ' + res.status + (res.headers.get('location') ? ' -> ' + res.headers.get('location') : ''));
  const ct = res.headers.get('content-type') || '';
  if (!type.test(ct)) throw new Error(url + ' unexpected Content-Type ' + ct);
  return { body: await res.text(), headers: res.headers };
}
export function attrs(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map(m => [m[1].toLowerCase(), decode(m[2] ?? m[3] ?? m[4])]));
}
// WHATWG URL serialization treats a bare origin and its root slash as the same URL.
// Keep non-root trailing slashes, queries, fragments and origins strictly checked.
function sameCanonical(actual, expected) {
  try { return new URL(actual).href === new URL(expected).href; }
  catch { return false; }
}
export function inspectPage(html, headers, canonicalUrl) {
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] || '';
  const links = [...head.matchAll(/<link\b[^>]*>/gi)].map(m => attrs(m[0]));
  const metas = [...head.matchAll(/<meta\b[^>]*>/gi)].map(m => attrs(m[0]));
  const titles = [...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)];
  const canonicals = links.filter(l => l.rel?.toLowerCase() === 'canonical').map(l => l.href);
  const descriptions = metas.filter(m => m.name?.toLowerCase() === 'description');
  const robots = [...metas.filter(m => /^(robots|googlebot|bingbot)$/i.test(m.name || '')).map(m => m.content || ''), headers.get('x-robots-tag') || ''];
  const errors = [];
  if (canonicals.length !== 1 || !sameCanonical(canonicals[0], canonicalUrl)) errors.push('canonical expected ' + canonicalUrl + '; got ' + canonicals.join(', '));
  const title = decode(titles[0]?.[1] || '').trim();
  if (titles.length !== 1 || !title) errors.push('missing/duplicate title');
  if (descriptions.length !== 1 || !descriptions[0].content?.trim()) errors.push('missing/duplicate description');
  if (robots.some(r => /\b(noindex|none)\b/i.test(r))) errors.push('unexpected noindex/none');
  if (!/<h1(?:\s|>)/i.test(html)) errors.push('missing rendered h1');
  for (const [,open,body] of html.matchAll(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi)) {
    if (attrs(open).type === 'application/ld+json') {
      try { JSON.parse(body); } catch { errors.push('invalid JSON-LD'); }
    }
  }
  const alternates = links.filter(l => l.rel?.toLowerCase() === 'alternate' && l.hreflang).map(l => ({ lang: l.hreflang, href: l.href }));
  return { title, canonical: canonicals, robots, alternates, errors };
}
