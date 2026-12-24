// Startet die gebaute Android-App (antreiber.apk) auf einem nachgestellten Handy und probiert, was nur dort geht:
// Start in der echten Hülle, Zurück-Taste, Fortsetzen nach dem Schließen, dunkle Ansicht, Download für Neuerungen.
// Aufruf (nur bei GitHub, siehe .github/workflows/pruefen.yml): node scripts/handy-test.mjs <Android-Stufe>
// Bilder landen in bilder/. Auf älteren Handys (Stufe unter 33) nur Start und Bilder.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const api = +process.argv[2] || 35, APP = 'at.mayoka.antreiber';
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 64e6 });
const sh = (...a) => adb('shell', ...a).toString();
const wait = ms => new Promise(r => setTimeout(r, ms));
const bild = name => { mkdirSync('bilder', { recursive: true }); writeFileSync(`bilder/android-${api}-${name}.png`, adb('exec-out', 'screencap', '-p')); };
const start = () => sh('am', 'start', '-W', '-n', `${APP}/.MainActivity`);
const stop = () => sh('am', 'force-stop', APP);
const fehler = () => adb('logcat', '-d', '-s', 'Capacitor/Console:*', 'AndroidRuntime:E').toString().split('\n').filter(l => /Uncaught|FATAL EXCEPTION|SyntaxError/.test(l));

adb('install', '-r', 'antreiber.apk');
console.log('Android', sh('getprop', 'ro.build.version.release').trim(), '· WebView', (sh('dumpsys', 'webviewupdate').match(/Current WebView package[^\n]*/) || ['?'])[0]);
adb('logcat', '-c');
start(); await wait(12000); bild('start');
assert.deepEqual(fehler(), [], 'Fehler beim Start');

if (api < 33) {   // älteres Handy: Dunkel-Ansicht, sonst nur schauen, ob alles steht
  sh('input', 'swipe', '500', '1200', '500', '300'); await wait(1500); bild('gescrollt');
  assert.deepEqual(fehler(), [], 'Fehler');
  console.log('✓ startet ohne Fehler'); process.exit(0);
}

const { _android } = createRequire(import.meta.url)('playwright');
const [device] = await _android.devices();
const seite = async () => { const p = await (await device.webView({ pkg: APP })).page(); await p.waitForFunction(() => window.__AB_OK === true, null, { timeout: 30000 }); return p; };
let page = await seite();
const text = sel => page.locator(sel).innerText();
const taste = async () => { sh('input', 'keyevent', '4'); await wait(1200); };   // Zurück-Taste

const ver = await text('#ver'); console.log('·', ver); assert.match(ver, /^Android-App \d/);
for (const v of [4, 2, 5]) { if (v === 4) await page.locator('#go').click(); await page.locator(`#scale .opt[data-v="${v}"]`).click(); await wait(500); }
bild('fragen'); assert.equal(await text('#count'), '4 / 50');
await taste(); assert.equal(await text('#count'), '3 / 50'); console.log('✓ Zurück-Taste geht zur vorigen Aussage');
stop(); start(); page = await seite(); assert.equal(await text('#go'), 'Weitermachen (Aussage 4 von 50)'); console.log('✓ Fortschritt bleibt nach dem Schließen');

// Download über die App-Hülle: Text muss Zeichen für Zeichen ankommen, sonst würde die App keine Neuerung annehmen
const probe = 'src/app.html', url = `https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY}/${process.env.GITHUB_SHA}/${probe}`;
const soll = createHash('sha256').update(readFileSync(probe, 'utf8').replace(/\r\n?/g, '\n').trim()).digest('hex').slice(0, 12);
const ist = await page.evaluate(async u => print12((await (await fetch(u, { cache: 'no-store' })).text()).replace(/\r\n?/g, '\n').trim()), url);
assert.equal(ist, soll); console.log('✓ Download kommt unverändert an, Prüfsumme stimmt');
await page.locator('#checkNow').click(); await page.waitForFunction(() => !/^Suche/.test(document.getElementById('checkMsg').textContent), null, { timeout: 60000 });
console.log('· „Nach Neuerungen suchen“ sagt:', await text('#checkMsg'));

// Ergebnis und Werkzeuge einmal ansehen
await page.evaluate(() => { hist.set([[41, 29, 45, 25, 36], [39, 31, 42, 27, 33]].map((s, i) => ({ t: Date.now() - (2 - i) * 6048e5, s: Object.fromEntries(KEYS.map((k, j) => [k, s[j]])) }))); go({ v: 'result' }); });
await wait(800); bild('ergebnis');
await page.evaluate(() => go({ v: 'tools', tab: 'card' })); await wait(800); bild('karte');
await taste(); assert.ok(await page.evaluate(() => here.v === 'result')); console.log('✓ Zurück-Taste geht zur vorigen Ansicht');
stop(); sh('cmd', 'uimode', 'night', 'yes'); start(); page = await seite(); await wait(1500);
assert.ok(await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches)); bild('dunkel'); console.log('✓ dunkle Ansicht folgt dem Handy');
assert.deepEqual(fehler(), [], 'Fehler im Protokoll');
await device.close(); console.log('Alles in Ordnung'); process.exit(0);
