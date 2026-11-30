#!/usr/bin/env node
import { origin, get, sitemapUrls } from './seo-http-utils.mjs';
import fs from 'node:fs';

const keyFiles = fs.readdirSync(new URL('../public/', import.meta.url)).filter(name => /^[a-f0-9]{32}\.txt$/i.test(name));
try {
  if (keyFiles.length !== 1) throw new Error('Expected exactly one public IndexNow verification key file');
  const key = keyFiles[0].slice(0, -4);
  const keyLocation = origin + '/' + keyFiles[0];
  const { body: xml } = await get(origin + '/sitemap.xml', /(?:application|text)\/(?:xml|[^;]+\+xml)/i);
  const urlList = sitemapUrls(xml);
  const { body: keyBody } = await get(keyLocation, /text\/plain/i);
  if (keyBody.trim() !== key) throw new Error('Live IndexNow verification key mismatch');
  console.log('Validated ' + urlList.length + ' deployed sitemap URLs. Host: ' + new URL(origin).host);
  if (!process.argv.includes('--submit')) {
    console.log('Dry run: nothing submitted. Use npm run indexnow -- --submit after deployment and crawl verification.');
  } else {
    for (let i = 0; i < urlList.length; i += 10000) {
      const response = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ host: new URL(origin).host, key, keyLocation, urlList: urlList.slice(i, i + 10000) }),
        signal: AbortSignal.timeout(20000),
      });
      if (![200, 202].includes(response.status)) throw new Error('IndexNow HTTP ' + response.status + ': ' + (await response.text()).slice(0, 500));
      console.log('IndexNow accepted batch: HTTP ' + response.status + ' (not an indexing guarantee)');
    }
  }
} catch (error) { console.error(error.message); process.exitCode = 1; }
