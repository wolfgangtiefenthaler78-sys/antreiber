// Macht die Bildschirmfotos für die Stores aus der fertigen Web-Fassung (vorher: npm run build).
//   node scripts/bilder.mjs            Android, 1080 × 2340  → store/screenshots/
//   node scripts/bilder.mjs iphone     iPhone,  1290 × 2796  → store/screenshots-iphone/
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const iphone = process.argv[2] === 'iphone', out = iphone ? 'store/screenshots-iphone/' : 'store/screenshots/';
const MIME = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = createServer((q, r) => { let p = 'web' + q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(p)] || 'text/plain' }); r.end(readFileSync(p)); });
await new Promise(r => server.listen(0, r));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: iphone ? { width: 430, height: 932 } : { width: 360, height: 780 }, deviceScaleFactor: 3, locale: 'de-AT', timezoneId: 'Europe/Vienna', serviceWorkers: 'block' });
const page = await ctx.newPage();
const foto = async n => { const path = `${out}${n}.jpg`; await page.screenshot({ path, type: 'jpeg', quality: 88 }); console.log(path, Math.round(readFileSync(path).length / 1024) + ' KB'); };
const bild = async (n, y = 0) => { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(150); await foto(n); };
await page.goto(`http://localhost:${server.address().port}/`); await page.evaluate(() => document.fonts.ready);
await bild('1-start');
await page.click('#go'); for (const v of [4, 2, 5, 3, 4, 4]) { await page.click(`#scale .opt[data-v="${v}"]`); await page.waitForTimeout(260); }
await page.click('#scale .opt[data-v="4"]', { noWaitAfter: true }); await foto('2-frage');
// Beispiel-Ergebnisse (erfunden), damit Profil und Verlauf etwas zeigen
await page.evaluate(() => { const W = 6048e5, now = Date.now(); hist.set([[46, 31, 44, 28, 37], [45, 30, 45, 27, 35], [43, 31, 42, 25, 36], [42, 29, 41, 26, 33]].map((s, i) => ({ t: now - (3 - i) * 3 * W, s: Object.fromEntries(KEYS.map((k, j) => [k, s[j]])) }))); go({ v: 'result' }); });
await bild('3-ergebnis');
await page.click('#viewBars'); await page.check('#cmp'); await bild('4-balken', await page.evaluate(() => document.getElementById('viewBars').closest('.card').offsetTop - 76));
await page.click('#viewRadar'); await page.uncheck('#cmp'); await bild('5-verlauf', await page.evaluate(() => document.getElementById('histCard').offsetTop - 76));
await page.evaluate(() => { const c = deck('perfekt')[0].find(x => /zum dritten Mal prüfe, darf ich sagen/.test(x.t) && /Fertig ist besser/.test(x.c)); cardFilter = null; card = c; go({ v: 'tools', tab: 'card' }); });
await bild('6-erlaubnis');
await page.evaluate(() => go({ v: 'tools', tab: 'now' })); await page.click('#togs .tog >> nth=2'); await page.click('#togs .tog >> nth=7'); await bild('7-gerade-jetzt', 640);
await page.evaluate(() => { plan.set({ k: 'beeil', on: true, days: { beeil: [1, 1, 1, 0, 0, 0, 0] }, last: {} }); planK = 'beeil'; go({ v: 'tools', tab: 'plan' }); }); await bild('8-uebung');
await browser.close(); server.close();
