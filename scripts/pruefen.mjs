// Probiert die fertige App im Browser durch: Ansichten, Testlauf, alte Daten, gesperrter Speicher, Werkzeuge,
// Löschen, Navigation, Neuerungen, Start ohne Internet. Läuft bei GitHub vor jeder Veröffentlichung.
//   npm run build && npm run pruefen        alles in Chromium (wie Android)
//   npm run pruefen -- webkit               alles in WebKit (wie iPhone)
//   npm run pruefen -- chromium karten      nur Prüfungen mit „karten“ im Namen
// Braucht Playwright (nur für die Prüfung, steckt nicht in der App): npm i --no-save playwright && npx playwright install chromium webkit
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
const playwright = createRequire(import.meta.url)('playwright');

const engine = ['chromium', 'webkit', 'firefox'].includes(process.argv[2]) ? process.argv[2] : 'chromium';
const only = process.argv.slice(2).filter(a => a !== engine).join(' ').toLowerCase();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
for (const f of ['web/index.html', 'www/index.html', 'dist/app.html']) if (!existsSync(f)) { console.error(f + ' fehlt. Zuerst: npm run build'); process.exit(1); }

const server = createServer((req, res) => {   // …/web/ = Web-Fassung, …/www/ = App-Fassung
  let p = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^[/\\]+/, '');
  if (p.endsWith('/')) p += 'index.html';
  if (!/^(web|www)[/\\]/.test(p) || !existsSync(p) || !statSync(p).isFile()) { res.writeHead(404); return res.end('fehlt'); }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, r));
const ROOT = `http://localhost:${server.address().port}/`, WEB = ROOT + 'web/', APP = ROOT + 'www/';
const browser = await playwright[engine].launch();

/* ---------- Hilfen ---------- */
const KEYS = ['perfekt', 'stark', 'beeil', 'streng', 'recht'], DAY = 864e5;
const profil = (a, b, c, d, e) => Object.fromEntries(KEYS.map((k, i) => [k, [a, b, c, d, e][i]]));
const tests12 = () => Array.from({ length: 12 }, (_, i) => ({ t: Date.now() - (12 - i) * 7 * DAY, s: profil(...[41, 29, 45, 25, 36].map((v, j) => Math.max(10, Math.min(50, v + (i * 7 + j * 5) % 9 - 4)))) }));
const alles = () => ({ 'antreiber-hist': tests12(), 'antreiber-satz': { k: 'beeil', t: 'Ich darf mir Zeit lassen.', c: 'Ich atme dreimal langsam aus.' }, 'antreiber-plan': { k: 'beeil', on: true, days: { beeil: [1, 1, 1, 0, 0, 0, 0] } } });
const lokal = (page, k) => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
const text = async (page, sel) => (await page.locator(sel).innerText()).replace(/\u00a0/g, ' ');

// Neuer, leerer Browser. daten: schon Gespeichertes; app: Hülle der App nachstellen; vorher: Skript vor dem Laden
async function open(t, { url = WEB, w = 390, h = 844, dark = false, daten = null, app = null, vorher = null, sw = false, erlaubt = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: dark ? 'dark' : 'light', locale: 'de-AT', timezoneId: 'Europe/Vienna', serviceWorkers: sw ? 'allow' : 'block' });
  t.cleanup.push(() => ctx.close());
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => { if (!erlaubt || !erlaubt.test(e.message)) t.errors.push('Skriptfehler: ' + e.message); });
  page.on('console', m => { if (m.type() === 'error' && !(erlaubt && erlaubt.test(m.text()))) t.errors.push('Konsole: ' + m.text()); });
  if (daten) {
    await page.goto(WEB + 'datenschutz.html');
    await page.evaluate(d => Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))), daten);
  }
  if (app) await page.addInitScript(name => {   // so meldet sich die echte Hülle (native-bridge.js)
    window.CapacitorCustomPlatform = { name };
    window.__rufe = []; window.__hoerer = {};
    const p = n => ({ name: n, rtype: 'promise' });
    window.Capacitor = {
      PluginHeaders: [{ name: 'App', methods: [{ name: 'addListener', rtype: 'callback' }, p('getInfo'), p('exitApp'), p('removeListener')] }, { name: 'Share', methods: [p('share')] }],
      nativeCallback: (plugin, method, o, cb) => { window.__hoerer[o.eventName] = cb; return '1'; },
      nativePromise: async (plugin, method, o) => { window.__rufe.push([plugin + '.' + method, o]); return method === 'getInfo' ? { version: '1.0.99' } : {}; },
    };
  }, app);
  if (app) await github(page, {}, '');   // nie wirklich bei GitHub nachfragen
  if (vorher) await page.addInitScript(vorher);
  await page.goto(url);
  return page;
}
// Antworten von GitHub nachstellen: version.json (mit Abweichungen v) und app.html (Inhalt)
const built = JSON.parse(readFileSync('dist/version.json', 'utf8'));
const github = (page, v, inhalt) => page.route('https://github.com/**', r => { const info = r.request().url().includes('version.json');
  return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: info ? 'application/json' : 'text/html', body: info ? JSON.stringify({ ...built, ...v }) : inhalt }); });
const passt = async (page, wo) => {   // nichts ragt seitlich hinaus, alle Knöpfe sind groß genug
  const r = await page.evaluate(() => {
    const w = document.documentElement.clientWidth, out = [], klein = [];
    document.querySelectorAll('main *, .update *').forEach(e => {
      const b = e.getBoundingClientRect(); if (!b.width || !b.height || getComputedStyle(e).visibility === 'hidden') return;
      const name = `${e.tagName}#${e.id}.${e.className.baseVal ?? e.className} „${(e.textContent || '').trim().slice(0, 30)}“`;
      if (b.right > w + 1 || b.left < -1) out.push(name);
      if (e.matches('button, summary, .foot a, label') && b.height < 43.5) klein.push(name + ' ' + Math.round(b.height) + ' px');
    });
    return { breit: document.documentElement.scrollWidth - w, out: out.slice(0, 5), klein: klein.slice(0, 5) };
  });
  assert.ok(r.breit <= 0 && !r.out.length, `${wo}: ragt hinaus (${r.breit} px) ${r.out.join(' | ')}`);
  assert.ok(!r.klein.length, `${wo}: zu klein zum Tippen: ${r.klein.join(' | ')}`);
};
const antworte = async (page, v) => {   // eine Antwort tippen und auf die nächste Aussage warten
  const vorher = await text(page, '#count');
  await page.click(`#scale .opt[data-v="${v}"]`);
  await page.waitForFunction(c => document.getElementById('count').textContent !== c || document.getElementById('quiz').hidden, vorher);
};
const zurueck = page => page.evaluate(() => window.__hoerer.backButton({}));   // Zurück-Taste am Android-Handy
const hash12 = s => createHash('sha256').update(s).digest('hex').slice(0, 12);

/* ---------- Prüfungen ---------- */
const all = [];
const test = (name, fn) => { if (name.toLowerCase().includes(only)) all.push({ name, fn }); };

for (const [w, h] of [[320, 568], [390, 844], [1280, 900]]) for (const dark of [false, true])
  test(`Ansichten ${w} px ${dark ? 'dunkel' : 'hell'}`, async t => {
    let page = await open(t, { w, h, dark });
    assert.ok(await page.evaluate(() => document.getElementById('go').getBoundingClientRect().bottom < innerHeight), '„Test starten“ ist nicht sofort sichtbar');
    await passt(page, 'Start');
    for (const f of ['aussagen', 'zeit', 'handy']) { await page.click(`.fact[data-fact=${f}]`); assert.ok(await page.isVisible('#factInfo')); await passt(page, 'Kästchen ' + f); }
    for (let i = 0; i < 5; i++) { await page.click(`#chips .chip >> nth=${i}`); await passt(page, 'Antreiber ' + i); }
    await page.click('#exScale .opt >> nth=4'); assert.ok(await page.isVisible('#exStep3')); await passt(page, 'Kurz erklärt');
    page = await open(t, { w, h, dark, daten: alles() });
    await passt(page, 'Start mit Daten');
    await page.click('#go'); await passt(page, 'Fragen');
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), 'Fragen: Seite muss ohne Scrollen passen');
    await page.click('#quiz [data-home]'); await page.click('#openLast'); await passt(page, 'Ergebnis');
    await page.check('#cmp'); await page.click('.pt[data-k=recht]'); await passt(page, 'Fünfeck mit Vergleich');
    await page.click('#viewBars'); await passt(page, 'Balken mit Vergleich');
    await page.click('#histNums summary'); await page.click('#histTests summary'); await page.click('#delAll'); await passt(page, 'Verlauf und Rückfrage');
    for (const x of ['now', 'card', 'plan']) { await page.click(`#result .btn[data-tool=${x}] >> nth=-1`); if (x === 'now') await page.click('.tog >> nth=0'); await passt(page, 'Werkzeug ' + x); await page.click('#tools [data-back]'); }
    await page.click('#result [data-science]'); await passt(page, 'Hintergrund'); await page.click('#science [data-back]');
    await page.click('#result [data-legal]'); await passt(page, 'Rechtliches');
    await page.goto(WEB + 'datenschutz.html'); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'datenschutz.html ragt hinaus');
  });

test('Ansichten mit großer Schrift (Einstellung am Handy)', async t => {
  const page = await open(t, { w: 360, h: 780, daten: alles() });
  const gross = async wo => {   // alle Schriften auf 160 %, wie es das Handy macht
    await page.evaluate(() => {
      document.querySelectorAll('[data-gross]').forEach(e => { e.style.fontSize = ''; e.removeAttribute('data-gross'); });
      [...document.querySelectorAll('body *')].filter(e => !e.closest('svg')).map(e => [e, parseFloat(getComputedStyle(e).fontSize)]).forEach(([e, f]) => { e.style.fontSize = f * 1.6 + 'px'; e.setAttribute('data-gross', ''); });
    });
    await passt(page, wo);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('main button')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim().slice(0, 30))), [], wo + ': Text ragt aus dem Knopf');
  };
  await gross('Start');
  await page.click('.fact[data-fact=handy]'); await page.click('#chips .chip >> nth=4'); await gross('Start, aufgeklappt');
  await page.click('#go'); await gross('Fragen');
  await page.click('#quiz [data-home]'); await page.click('#openLast'); await gross('Ergebnis');
  await page.click('#viewBars'); await page.check('#cmp'); await page.click('#histNums summary'); await page.click('#histTests summary'); await page.click('#delAll'); await gross('Balken, Verlauf und Rückfrage');
  for (const x of ['now', 'card', 'plan']) { await page.click(`#result .btn[data-tool=${x}] >> nth=-1`); if (x === 'now') await page.click('.tog >> nth=0'); await gross('Werkzeug ' + x); await page.click('#tools [data-back]'); }
  await page.click('#result [data-science]'); await gross('Hintergrund'); await page.click('#science [data-back]');
  await page.click('#result [data-legal]'); await gross('Rechtliches');
});

test('Testlauf mit 50 Antworten', async t => {
  const page = await open(t);
  await page.click('#go');
  const wert = { perfekt: 5, stark: 2, beeil: 4, streng: 1, recht: 3 };
  for (let i = 0; i < 50; i++) { assert.equal(await text(page, '#count'), `${i + 1} / 50`); await antworte(page, wert[await page.evaluate(i => Q[i].k, i)]); }
  assert.ok(await page.isVisible('#result'));
  const h = await lokal(page, 'antreiber-hist');
  assert.deepEqual(h.map(e => e.s), [profil(50, 20, 40, 10, 30)]);
  assert.equal(await lokal(page, 'antreiber-v1'), null, 'der laufende Test muss danach weg sein');
  assert.equal(await text(page, '#headline'), 'Stark bei Ihnen: „Sei perfekt!“ und „Beeil dich!“');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'headline', 'Fokus auf der Überschrift');
  assert.ok(await page.isHidden('#histCard'), 'ein Test ist noch kein Verlauf');
  await page.reload(); assert.ok(await page.isVisible('#result'), 'nach dem Neuladen bleibt das Ergebnis offen');
  await page.goBack(); assert.ok(await page.isVisible('#start'));
  assert.equal(await text(page, '#go'), 'Test wiederholen');
  assert.match(await text(page, '#lastCard'), /„Sei perfekt!“ war am stärksten \(50 Punkte\)/);
});

test('Fragen: zurück, ändern, unterbrechen, neu anfangen', async t => {
  const page = await open(t);
  await page.click('#go');
  for (const v of [1, 2, 3]) await antworte(page, v);
  assert.ok(await page.isHidden('#next'), '„Weiter“ erst bei schon beantworteten Aussagen');
  await page.click('#back'); await page.click('#back');
  assert.equal(await page.getAttribute('#scale .opt[data-v="2"]', 'aria-pressed'), 'true');
  await antworte(page, 5); assert.equal(await text(page, '#count'), '3 / 50');
  await page.click('#next'); assert.equal(await text(page, '#count'), '4 / 50');
  await page.click('#scale .opt[data-v="1"]'); await page.click('#scale .opt[data-v="4"]');   // schnell verbessert: zählt einmal, mit dem letzten Wert
  await page.waitForTimeout(500); assert.equal(await text(page, '#count'), '5 / 50');
  await page.keyboard.press('2'); await page.waitForTimeout(400); assert.equal(await text(page, '#count'), '6 / 50');
  await page.click('#scale .opt[data-v="3"]'); await page.click('#quiz [data-home]');   // sofort weg: Antwort bleibt, Ansicht springt nicht zurück
  await page.waitForTimeout(400); assert.ok(await page.isVisible('#start'));
  await page.reload();
  assert.equal(await text(page, '#go'), 'Weitermachen (Aussage 7 von 50)');
  await page.click('#go'); assert.equal(await text(page, '#count'), '7 / 50');
  assert.deepEqual((await lokal(page, 'antreiber-v1')).answers.slice(0, 7), [1, 5, 3, 4, 2, 3, 0]);
  await page.goBack(); await page.click('#fresh'); await page.click('#freshBox >> text=Nein'); assert.ok(await page.isVisible('#fresh'));
  await page.click('#fresh'); await page.click('text=Ja, neu anfangen'); assert.equal(await text(page, '#count'), '1 / 50');
  // Offene Aussage am Ende: erst beantworten, dann Ergebnis
  await page.evaluate(() => { answers = Array(50).fill(3); answers[10] = 0; idx = 49; renderQ(); });
  await antworte(page, 3); assert.equal(await text(page, '#count'), '11 / 50'); assert.match(await text(page, '#cheer'), /noch offen/);
});

test('Alte und beschädigte Daten', async t => {
  let page = await open(t, { daten: { 'antreiber-v1': { answers: Array(50).fill(4), idx: 50, done: true }, 'antreiber-karten2': ['x'] } });   // ganz frühe Fassung
  assert.deepEqual(await lokal(page, 'antreiber-hist'), [{ t: 0, s: profil(40, 40, 40, 40, 40) }]);
  assert.match(await text(page, '#lastCard'), /Alle fünf Antreiber lagen gleichauf \(je 40 Punkte\)[\s\S]*früher/);
  await page.click('#openLast'); assert.equal(await text(page, '#headline'), 'Alle fünf Antreiber sind bei Ihnen stark');
  page = await open(t, { daten: { 'antreiber-satz': { k: 'recht', t: 'Ich darf <b>Nein</b> sagen.' }, 'antreiber-plan': { k: 'recht', days: { recht: [1, 0, 0, 0, 0, 0, 0] } }, 'antreiber-v1': { answers: [3, 3, ...Array(48).fill(0)], idx: 2, done: false } } });   // bisherige Fassung
  assert.match(await text(page, '#savedCard'), /Ich darf <b>Nein<\/b> sagen\.[\s\S]*Tag 2 von 7/i);
  assert.equal(await text(page, '#go'), 'Weitermachen (Aussage 3 von 50)');
  for (const kaputt of ['{', '[]', 'null', '"x"', '5', '{"k":"gibtsnicht","t":5,"days":7,"answers":[9]}', '[null,{"t":1},{"t":"x","s":{"perfekt":99}}]']) {
    page = await open(t, { daten: Object.fromEntries(['v1', 'hist', 'satz', 'plan', 'karten3'].map(k => ['antreiber-' + k, kaputt])) });
    assert.equal(await text(page, '#go'), 'Test starten', 'bei ' + kaputt);
    for (const [x, sel] of [['card', '#pcard .big'], ['plan', '#planCard .big'], ['now', '#nowOut']]) { await page.click(`#start .tab[data-tool=${x}]`); assert.ok(await page.isVisible(sel)); await page.click('#tools [data-back]'); }
  }
});

test('Gesperrter Speicher', async t => {
  for (const vorher of [
    () => { Storage.prototype.setItem = () => { throw new DOMException('voll', 'QuotaExceededError'); }; },
    () => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('gesperrt', 'SecurityError'); } }); },
  ]) {
    const page = await open(t, { vorher });
    assert.ok(await page.isVisible('#noSave'), 'Hinweis fehlt');
    await page.click('#go'); await antworte(page, 4); await page.click('#quiz [data-home]');
    assert.equal(await text(page, '#go'), 'Weitermachen (Aussage 2 von 50)');
    await page.evaluate(() => { answers = Array(50).fill(3); idx = 49; go({ v: 'quiz' }); });
    await page.click('#scale .opt[data-v="5"]'); await page.waitForSelector('#headline'); assert.ok(await page.isVisible('#result'));
    await page.click('#result .btn[data-tool=card] >> nth=-1'); await page.click('#keep'); assert.equal(await text(page, '#keep'), 'Gemerkt ✓');
  }
});

test('Ergebnis-Sätze bei Gleichstand und knappen Werten', async t => {
  const page = await open(t), v = (...p) => page.evaluate(s => { const r = verdict(s); return (r.head + ' | ' + r.text).replace(/\u00a0/g, ' '); }, profil(...p));
  assert.match(await v(45, 20, 20, 20, 20), /^Ihr stärkster Antreiber: „Sei perfekt!“ \| .*stark \(45 Punkte\)/);
  assert.match(await v(45, 37, 20, 20, 20), /Knapp dahinter: „Sei stark!“ \(37 Punkte\)/);
  assert.match(await v(40, 40, 20, 20, 20), /^Stark bei Ihnen: „Sei perfekt!“ und „Sei stark!“/);
  assert.match(await v(40, 41, 42, 20, 20), /^Stark bei Ihnen: „Beeil dich!“, „Sei stark!“ und „Sei perfekt!“/);
  assert.match(await v(38, 38, 38, 38, 38), /^Alle fünf Antreiber sind bei Ihnen stark/);
  assert.match(await v(30, 20, 20, 20, 20), /^Kein Antreiber ist bei Ihnen stark \| Am ehesten zeigt sich „Sei perfekt!“ \(30 Punkte\)\.$/);
  assert.match(await v(33, 33, 32, 20, 20), /Am ehesten zeigen sich „Sei perfekt!“ und „Sei stark!“ \(je 33 Punkte\)\. Knapp dahinter: „Beeil dich!“ \(32 Punkte\)/);
  assert.match(await v(10, 10, 10, 10, 10), /^Alle fünf Antreiber liegen gleichauf \| Jeder hat 10 Punkte/);
});

test('Verlauf: auswählen, öffnen, vergleichen', async t => {
  const h = tests12(); h[10].t = h[11].t - 36e5;   // zwei Tests am selben Tag
  const page = await open(t, { daten: { 'antreiber-hist': h } });
  await page.click('#openLast');
  assert.match(await text(page, '#hWhen'), /, \d\d:\d\d\s+Test 12 von 12/);
  assert.ok(await page.isDisabled('#hNext'));
  await page.click('#hPrev'); await page.click('#hPrev'); assert.match(await text(page, '#hWhen'), /Test 10 von 12/);
  for (const k of KEYS) assert.equal(await text(page, `#lines [data-v=${k}]`), `${h[9].s[k]} Punkte`);
  const box = await page.locator('.lc >> nth=2').boundingBox(); await page.mouse.click(box.x + 2, box.y + 40); assert.match(await text(page, '#hWhen'), /Test 1 von 12/);
  assert.equal(await page.locator('#nums li').count(), 12); assert.ok(await page.locator('#histMax').evaluate(e => !e.hidden));
  await page.click('#histTests summary'); await page.click('#histList button >> nth=11');
  assert.ok(await page.isHidden('#cmpRow'), 'beim ältesten Test gibt es nichts zu vergleichen');
  await page.click('#histTests summary'); await page.click('#histList button >> nth=10');
  await page.click('#viewBars'); await page.check('#cmp');
  const d = h[1].s.beeil - h[0].s.beeil;
  assert.match(await text(page, '#bars'), new RegExp(`Test davor: ${h[0].s.beeil} Punkte \\(${d ? (d > 0 ? '\\+' : '−') + Math.abs(d) : 'gleich'}\\)`));
});

test('Löschen: einer, alle, sämtliche Daten', async t => {
  const page = await open(t, { daten: { ...alles(), 'antreiber-v1': { answers: [3, ...Array(49).fill(0)], idx: 1 }, 'ab-check': '1' } });
  await page.click('#delLast'); await page.click('#lastBox >> text=Nein'); assert.equal((await lokal(page, 'antreiber-hist')).length, 12);
  await page.click('#delLast'); await page.click('#lastBox >> text=Ja, löschen'); assert.equal((await lokal(page, 'antreiber-hist')).length, 11);
  await page.click('#openLast');
  await page.click('#delOne'); await page.click('#histTests summary'); await page.click('#histList button >> nth=5');   // Rückfrage offen, dann anderer Test: Frage schließt sich
  assert.ok(await page.isVisible('#delOne'), 'alte Rückfrage darf nicht für einen anderen Test gelten');
  const h = await lokal(page, 'antreiber-hist');
  await page.click('#delOne'); await page.click('#delBox >> text=Ja, löschen');
  assert.deepEqual(await lokal(page, 'antreiber-hist'), h.filter((_, i) => i !== 5));
  await page.click('#delAll'); await page.click('text=Ja, alle löschen');
  assert.ok(await page.isVisible('#start')); assert.equal(await text(page, '#go'), 'Weitermachen (Aussage 2 von 50)', 'der angefangene Test bleibt');
  await page.click('#start [data-legal]'); await page.click('#legal [data-wipe]'); await page.click('text=Ja, alles löschen');
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('antreiber-'))), []);
  assert.equal(await text(page, '#note'), 'Alle Ihre Daten sind gelöscht.'); assert.ok(await page.isHidden('#savedCard')); assert.equal(await text(page, '#go'), 'Test starten');
});

test('Karten: immer neu, passend zum Antreiber', async t => {
  const page = await open(t);
  const r = await page.evaluate(() => {
    const fehler = [], zahl = {};
    for (const k of KEYS) {
      const n = deck(k).reduce((m, f) => m + f.length, 0), ids = new Set(); let last = -1, texte = new Set(); zahl[k] = n; card = null;
      for (let i = 0; i < n; i++) {
        const c = newCard(k); if (c.k !== k) fehler.push('falscher Antreiber');
        if (ids.has(c.id)) fehler.push('doppelt: ' + c.t); ids.add(c.id);
        if (c.b === last && i < n - 40) fehler.push('zweimal dieselbe Erlaubnis: ' + c.t); last = c.b; card = c;
        const s = c.t + '|' + c.c; if (texte.has(s)) fehler.push('gleicher Text: ' + s); texte.add(s);
        if (!/^(Ich|Wenn) .*[.!?]$/.test(c.t) || (c.c && !/^Ich .*[.!?]$/.test(c.c)) || /\*|undefined|  /.test(s)) fehler.push('Satzbau: ' + s);
      }
      newCard(k);   // alle gesehen: beginnt von vorne
    }
    const lang = KEYS.flatMap(k => deck(k).flat()).sort((a, b) => b.t.length - a.t.length)[0].t;
    card = null; seen.clear(); return { fehler: fehler.slice(0, 5), zahl, summe: cardCount(), lang };
  });
  assert.deepEqual(r.fehler, []); assert.ok(r.summe > 2000, 'nur ' + r.summe + ' Karten');
  t.info = `${r.summe} Karten`;
  await page.click('#chips .chip >> nth=1'); await page.click('#driverInfo [data-tool=card]');
  assert.match(await text(page, '#pcard'), /gegen „Sei stark!“/i); assert.equal(await page.getAttribute('#cardPills [data-k=stark]', 'aria-pressed'), 'true');
  const gesehen = new Set(); for (let i = 0; i < 25; i++) { gesehen.add(await text(page, '#pcard')); await page.click('#draw'); } assert.equal(gesehen.size, 25);
  await page.click('#keep'); assert.equal(await text(page, '#keep'), 'Gemerkt ✓'); const satz = (await lokal(page, 'antreiber-satz')).t;
  await page.click('#tab-now'); await page.click('#tab-card'); assert.equal(await text(page, '#keep'), 'Gemerkt ✓', 'Karte bleibt beim Wechsel der Lasche');
  await page.click('#tools [data-home]'); assert.ok((await text(page, '#savedCard')).includes(satz));
  await page.click('#satzWeg'); assert.ok(await page.isHidden('#savedCard'));
  await page.click('#start .tab[data-tool=card]'); assert.equal(await page.getAttribute('#cardPills [data-k=""]', 'aria-pressed'), 'true', 'ohne Vorgabe: alle Antreiber');
  // Längste Karte auf dem kleinsten Handy
  await page.setViewportSize({ width: 320, height: 568 }); await page.evaluate(l => { card = { k: 'recht', b: 0, id: 'x', t: l, c: 'Ich sage heute einmal freundlich Nein.' }; drawCard(false); }, r.lang); await passt(page, 'längste Karte');
});

test('7-Tage-Übung', async t => {
  const page = await open(t);
  await page.click('#start .tab[data-tool=plan]'); assert.equal(await lokal(page, 'antreiber-plan'), null, 'Öffnen allein speichert nichts');
  await page.click('#planPills [data-k=streng]'); assert.equal(await lokal(page, 'antreiber-plan'), null);
  await page.click('#planGo'); assert.equal(await text(page, '#planGo'), 'Heute geschafft');
  await page.click('#tools [data-home]'); assert.match(await text(page, '#savedCard'), /Tag 1 von 7/);
  await page.click('#savedCard [data-tool=plan]');
  for (let i = 1; i <= 6; i++) {
    await page.click('#planGo'); assert.match(await text(page, '#planCard'), new RegExp(`Für heute geschafft[\\s\\S]*Morgen geht es mit Tag ${i + 1} weiter`, 'i'));
    await page.evaluate(() => { const p = plan.get(); p.last.streng = '2020-01-01'; plan.set(p); drawPlan(); });   // nächster Tag
  }
  await page.click('#planGo'); assert.match(await text(page, '#planCard'), /Sieben kleine Schritte/);
  await page.click('#planDays .tog >> nth=2'); assert.match(await text(page, '#planCard'), /Tag 3 von 7/i);
  await page.click('#planReset'); await page.click('#planResetBox >> text=Nein'); assert.match(await text(page, '#planCard'), /6 von 7 Tagen/);
  await page.click('#planReset'); await page.click('text=Ja, entfernen'); assert.equal(await text(page, '#planGo'), 'Übung starten');
});

test('Gerade jetzt', async t => {
  const page = await open(t), tog = i => page.click(`#togs .tog >> nth=${i}`);
  await page.click('#start .tab[data-tool=now]'); assert.match(await text(page, '#nowOut'), /Noch nichts gewählt/);
  await tog(0); assert.equal(await text(page, '#nowOut h3'), '„Sei perfekt!“');
  await tog(1); assert.equal(await text(page, '#nowOut h3'), '„Sei perfekt!“ und „Sei stark!“'); assert.equal(await page.locator('#nowOut >> text=/Für die nächste Minute gegen/').count(), 2);
  await tog(2); assert.equal(await text(page, '#nowOut h3'), 'Mehrere Stimmen gleichzeitig');
  await tog(7); assert.equal(await text(page, '#nowOut h3'), '„Beeil dich!“');
  await page.click('#nowOut [data-tool=card]'); assert.match(await text(page, '#pcard'), /gegen „Beeil dich!“/i);
  await page.click('#tools [data-back]'); await page.click('#nowReset'); assert.equal(await page.locator('#togs [aria-pressed=true]').count(), 0);
});

test('Navigation: Zurück, direkte Links, Scroll-Stelle', async t => {
  let page = await open(t, { daten: alles() });
  await page.click('#openLast'); await page.locator('#planFromResult').scrollIntoViewIfNeeded(); const y = await page.evaluate(() => scrollY); assert.ok(y > 300);
  await page.click('#planFromResult'); assert.ok(await page.isVisible('#p-plan')); assert.equal(await page.evaluate(() => scrollY), 0);
  await page.click('#tab-now'); await page.goBack();
  assert.ok(await page.isVisible('#result')); await page.waitForFunction(y => Math.abs(scrollY - y) < 3, y);
  await page.goBack(); assert.ok(await page.isVisible('#start')); await page.goForward(); assert.ok(await page.isVisible('#result'));
  for (const [link, sel] of [['#test', '#quiz'], ['#jetzt', '#p-now'], ['#karte', '#pcard'], ['#uebung', '#p-plan'], ['#hintergrund', '#science'], ['#datenschutz', '#legal'], ['#unsinn', '#start']]) {
    page = await open(t, { url: WEB + link }); assert.ok(await page.isVisible(sel), link);
    if (sel !== '#start') { await page.click(sel === '#quiz' ? '#back' : `section:not([hidden]) [data-back]`); assert.ok(await page.isVisible('#start'), 'zurück von ' + link); }
  }
  await page.click('#start [data-science]'); await page.click('#go2'); assert.ok(await page.isVisible('#quiz'));
  await page.click('#back'); assert.ok(await page.isVisible('#science'));
});

test('App: Zurück-Taste, Teilen, Rückmeldung', async t => {
  const page = await open(t, { url: APP, app: 'android' });
  await page.waitForFunction(() => /Android-App 1\.0\.99/.test(document.getElementById('ver').textContent));
  await page.click('#go'); await antworte(page, 3); await antworte(page, 3);
  await zurueck(page); assert.equal(await text(page, '#count'), '2 / 50');
  await zurueck(page); await zurueck(page); assert.ok(await page.isVisible('#start'));
  await page.click('#start .tab[data-tool=card]'); await page.click('#shareCard');
  const rufe = await page.evaluate(() => __rufe.filter(r => r[0] === 'Share.share')); assert.equal(rufe.length, 1); assert.match(rufe[0][1].text, /Erlaubnis-Karte aus dem Antreiber-Selbsttest/);
  await page.click('#tools [data-home]'); await zurueck(page);
  assert.ok(await page.evaluate(() => __rufe.some(r => r[0] === 'App.exitApp')), 'auf der Startseite schließt „Zurück“ die App');
  const mail = decodeURIComponent(await page.getAttribute('#start [data-mail]', 'href')); assert.match(mail, /^mailto:office@mayoka\.at\?subject=Rückmeldung zur App Antreiber&body=Was gefällt Ihnen\?[\s\S]*Version: Android-App 1\.0\.99, Inhalt [0-9a-f]{6}$/);
});

test('App: Neuerungen laden', async t => {
  const html = readFileSync('dist/app.html', 'utf8');
  const neu = html.replace('<h1>Was treibt mich an?', '<h1>Was treibt mich an? (neu)'), kaputt = html.replace('const $ = id =>', 'throw new Error("absichtlich kaputt"); const $ = id =>');
  const alt = kaputt.replace(/<script>\s*\/\* Wächter[\s\S]*?<\/script>/, '');   // kaputt und ohne Wächter: Der Lader muss es beim nächsten Start merken
  assert.ok(neu !== html && kaputt !== html && alt !== kaputt);
  const start = async (v, body, { app = 'android', daten = null } = {}) => {
    const page = await open(t, { url: ROOT + 'web/datenschutz.html', app, daten, erlaubt: /absichtlich kaputt/ });
    await github(page, v, body); await page.goto(APP); return page;
  };
  const such = async page => { await page.click('#checkNow'); await page.waitForFunction(() => !/^Suche/.test(document.getElementById('checkMsg').textContent)); return text(page, '#checkMsg'); };
  const lauf = page => page.evaluate(() => __AB_RUNNING);

  let page = await start({}, html); assert.match(await such(page), /neueste Version/); assert.ok(await page.isHidden('#update'));
  // Neuer Inhalt, von selbst gefunden; der Zeilenumbruch am Ende geht beim Laden verloren oder kommt dazu
  page = await start({ version: hash12(neu) }, neu + '\r\n'); await page.waitForSelector('#update:not([hidden])');
  await page.click('#go'); assert.ok(await page.isHidden('#update'), 'kein Hinweis während des Tests'); await antworte(page, 4); await page.click('#quiz [data-home]');
  await page.click('text=Jetzt neu laden'); await page.waitForFunction(v => window.__AB_RUNNING === v && window.__AB_OK, hash12(neu));
  assert.match(await text(page, '#start h1'), /\(neu\)/); assert.equal(await text(page, '#go'), 'Weitermachen (Aussage 2 von 50)');
  await page.reload(); assert.equal(await lauf(page), hash12(neu));
  await page.evaluate(() => localStorage.setItem('ab-bundle-base', 'aeltere-app')); await page.reload(); assert.equal(await lauf(page), built.version, 'neue App installiert: alter Download gilt nicht mehr');
  // Unvollständig oder verändert: nicht übernehmen
  page = await start({ version: hash12(neu) }, neu.slice(0, -400)); assert.match(await such(page), /unvollständig/);
  page = await start({ version: hash12(neu) }, neu.replace('Was treibt', 'Was trieb')); assert.match(await such(page), /passt nicht zusammen/); assert.equal(await page.evaluate(() => localStorage.getItem('ab-bundle')), null);
  // Startet nicht: zurück zur eingebauten Fassung, ohne Schleife
  page = await start({ version: hash12(kaputt) }, kaputt); await page.click('text=Jetzt neu laden');
  await page.waitForFunction(v => window.__AB_RUNNING === v && window.__AB_OK, built.version); assert.equal(await page.evaluate(() => localStorage.getItem('ab-bundle-bad')), hash12(kaputt)); assert.ok(await page.isVisible('#go'));
  page = await start({ version: hash12(alt) }, alt); await page.click('text=Jetzt neu laden'); await page.waitForFunction(v => window.__AB_RUNNING === v, hash12(alt)); await page.reload(); assert.equal(await lauf(page), built.version);
  // Neue App-Hülle: Android bietet die Installation an, das iPhone nicht
  page = await start({ shell: built.shell + 1 }, html); await page.waitForSelector('#update:not([hidden])'); assert.equal(await text(page, '#updateBtn'), 'Jetzt aktualisieren'); assert.match(await such(page), /neue Version der App/); await passt(page, 'Update-Leiste');
  page = await start({ shell: built.shell + 1 }, html, { app: 'ios' }); assert.match(await such(page), /neueste Version/); assert.ok(await page.isHidden('#update'));
  // Frisch nachgesehen: nicht schon wieder
  page = await start({ version: hash12(neu) }, neu, { daten: { 'ab-check': String(Date.now() - 36e5) } }); await page.waitForTimeout(400); assert.ok(await page.isHidden('#update'));
});

test('Play Store und iPhone: App fragt nirgends nach', async t => {   // gebaut mit AB_STORE=1; so steht es im Datenschutz
  const store = readFileSync('www/index.html', 'utf8').replace(/window\.__AB_UPDATE = [^;]+;/, 'window.__AB_UPDATE = null;'); assert.ok(store.includes('window.__AB_UPDATE = null;'));
  assert.match(readFileSync('.github/workflows/ios.yml', 'utf8'), /AB_STORE=1 npm run build/); assert.match(readFileSync('.github/workflows/android.yml', 'utf8'), /AB_STORE=1 npm run android/);
  for (const app of ['ios', 'android']) {
    const page = await open(t, { url: WEB + 'datenschutz.html', app }), weg = []; page.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(ROOT)) weg.push(r.url()); });
    await page.route(APP, r => r.fulfill({ contentType: 'text/html', body: store })); await page.goto(APP); await page.waitForFunction(() => /App 1\.0\.99/.test(document.getElementById('ver').textContent));
    assert.ok(await page.isHidden('#checkNow')); assert.equal(await page.evaluate(() => checkUpdate(true)), 'web'); await page.waitForTimeout(300); assert.deepEqual(weg, []);
  }
});

test('iPhone und Android im Browser: Hinweise zum Ablegen', async t => {
  const alsGeraet = ua => `Object.defineProperty(navigator, 'userAgent', { get: () => ${JSON.stringify(ua)} })`;
  let page = await open(t, { vorher: alsGeraet('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1') });
  assert.ok(await page.evaluate(() => document.getElementById('install').previousElementSibling.id === 'cta')); await page.click('#iosHelp summary'); assert.match(await text(page, '#install'), /Zum Home-Bildschirm/); await passt(page, 'iPhone-Hinweis');
  page = await open(t, { vorher: alsGeraet('Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36') });
  assert.equal(await page.getAttribute('#install a', 'href'), 'https://github.com/wolfgangtiefenthaler78-sys/antreiber/releases/latest/download/antreiber.apk'); await passt(page, 'Android-Hinweis');
});

test('Pflicht-Hinweise und Links', async t => {
  const page = await open(t), html = readFileSync('dist/app.html', 'utf8'), legal = readFileSync('web/datenschutz.html', 'utf8');
  for (const s of ['keine Diagnose', 'Partner-Angebot', 'Kein Ersatz für ärztliche oder psychotherapeutische Behandlung', 'Kahler T. (1975)', '10.1177/036215377500500318', 'MAYOKA andersch gsund OG', 'Datenschutzbehörde']) assert.ok(html.includes(s), 'fehlt in der App: ' + s);
  for (const s of ['MAYOKA andersch gsund OG', 'office@mayoka.at', 'Datenschutzbehörde']) assert.ok(legal.includes(s), 'fehlt in datenschutz.html: ' + s);
  assert.ok(!/<!-- (RECHTLICHES|HINTERGRUND) -->/.test(html)); assert.equal((await page.context().cookies()).length, 0, 'Cookies');
  const ziele = await page.evaluate(() => Array.from(document.querySelectorAll('a[href]')).map(a => a.href).filter(h => /^https?:/.test(h) && !h.startsWith(location.origin)));
  const fremd = ziele.filter(h => !/^https:\/\/(mayoka\.at|doi\.org|(www\.)?dsb\.gv\.at|www\.ris\.bka\.gv\.at|docs\.github\.com)([/?#]|$)/.test(h));
  assert.deepEqual(fremd, [], 'unerwartete Links nach außen'); assert.ok(await page.evaluate(() => Array.from(document.querySelectorAll('a[target=_blank]')).every(a => a.rel.includes('noopener'))));
  assert.ok(await page.evaluate(() => { const ids = Array.from(document.querySelectorAll('[id]')).map(e => e.id); return ids.length === new Set(ids).size && Array.from(document.querySelectorAll('[aria-controls]')).every(e => document.getElementById(e.getAttribute('aria-controls'))); }), 'doppelte oder fehlende Kennungen');
});

if (engine === 'chromium') test('Web-Fassung ohne Internet', async t => {
  const page = await open(t, { sw: true });
  await page.waitForFunction(() => navigator.serviceWorker.ready.then(r => !!r.active)); await page.reload();
  await page.context().setOffline(true); await page.reload();
  assert.ok(await page.isVisible('#go')); assert.ok(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('700 20px "Familjen Grotesk"')))); assert.ok(await page.evaluate(() => document.querySelector('.brand img').naturalWidth > 0));
  await page.goto(WEB + 'datenschutz.html'); assert.match(await page.title(), /Datenschutz/);
  await page.goto(WEB + '#karte'); assert.ok(await page.isVisible('#pcard'));
});

/* ---------- Ablauf ---------- */
let bad = 0; const queue = [...all];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let x; (x = queue.shift());) {
    const t = { errors: [], cleanup: [], info: '' }, start = Date.now(); let err = null;
    try { await x.fn(t); if (t.errors.length) err = new Error(t.errors.slice(0, 3).join('\n')); } catch (e) { err = e; if (t.errors.length) err.message += '\n' + t.errors.slice(0, 3).join('\n'); }
    for (const c of t.cleanup) await c().catch(() => {});
    if (err) bad++;
    console.log(`${err ? '✗' : '✓'} ${x.name}${t.info ? ` (${t.info})` : ''} · ${((Date.now() - start) / 1000).toFixed(1)} s${err ? '\n    ' + String(err.stack || err).split('\n').slice(0, 14).join('\n    ') : ''}`);
  }
}));
await browser.close(); server.close();
console.log(bad ? `\n${bad} von ${all.length} Prüfungen fehlgeschlagen (${engine})` : `\nAlle ${all.length} Prüfungen bestanden (${engine})`);
process.exit(bad || !all.length ? 1 : 0);
