// Startet die gebaute Android-App (antreiber.apk) auf einem nachgestellten Handy und probiert, was nur dort geht:
// Start in der echten Hülle, Leisten oben und unten (lesbar, nichts verdeckt), Zurück-Taste, Fortsetzen nach dem Schließen,
// Teilen, Links nach außen, Wechsel hell/dunkel, Download für Neuerungen, keine Cookies.
// Aufruf (nur bei GitHub, siehe .github/workflows/pruefen.yml): node scripts/handy-test.mjs <Android-Stufe>
// Bilder landen in bilder/. Auf älteren Handys (Stufe unter 33) wird nur mit dem „Finger“ getippt: Test, Zurück-Taste, Karte.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { farben } from './bildpunkte.mjs';

const api = +process.argv[2] || 35, APP = 'at.mayoka.antreiber';
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 64e6 });
const sh = (...a) => adb('shell', ...a).toString();
const wait = ms => new Promise(r => setTimeout(r, ms));
const start = () => sh('am', 'start', '-W', '-n', `${APP}/.MainActivity`);
const stop = () => sh('am', 'force-stop', APP);
const protokoll = (...f) => adb('logcat', '-d', '-s', ...f).toString().split('\n');
// Nur Fehler unserer App. „triggerEvent“ meldet die Hülle beim Start manchmal, bevor die Seite da ist: ohne Folgen.
const fehler = () => protokoll('Capacitor/Console:E', 'AndroidRuntime:E', 'ActivityManager:E').filter(l => l.includes(`Process: ${APP}`) || l.includes(`ANR in ${APP}`) || (/Capacitor\/Console.*(Uncaught|SyntaxError)/.test(l) && !l.includes("'triggerEvent'")));
const bild = name => { const b = adb('exec-out', 'screencap', '-p'); mkdirSync('bilder', { recursive: true }); writeFileSync(`bilder/android-${api}-${name}.png`, b); return farben(b); };

// Was gerade am Bildschirm steht (so liest es auch eine Vorlese-Hilfe), und darauf tippen wie mit dem Finger
const knoten = () => {
  try { sh('uiautomator', 'dump', '/sdcard/ab.xml'); } catch { return []; }   // Handy noch beschäftigt
  return [...sh('cat', '/sdcard/ab.xml').matchAll(/<node [^>]*>/g)].map(([n]) => { const a = k => (n.match(new RegExp(` ${k}="([^"]*)"`)) || [])[1] || ''; return { art: a('class'), text: `${a('text')} ${a('content-desc')}`.trim(), b: (a('bounds').match(/\d+/g) || [0, 0, 0, 0]).map(Number) }; });
};
// Auf langsamen Test-Rechnern hängt manchmal der Startbildschirm von Android und meldet sich vor unserer App: solche fremden Meldungen wegtippen
const frei = async () => {
  for (let i = 0; i < 5; i++) {
    const vorn = (sh('dumpsys', 'window').match(/mCurrentFocus=[^\n]*/) || [''])[0]; if (!/Application (Not Responding|Error)/.test(vorn)) return;
    assert.ok(!vorn.includes(APP), 'Unsere App reagiert nicht: ' + vorn); console.log('· fremde Meldung weggetippt:', vorn);
    const n = knoten().find(n => /^(Close app|Wait)/.test(n.text)); if (n) sh('input', 'tap', (n.b[0] + n.b[2]) >> 1, (n.b[1] + n.b[3]) >> 1); await wait(1500);
  }
};
const finde = async muster => { let alle = []; for (let i = 0; i < 8; i++) { if (i) { await wait(1000); await frei(); } alle = knoten(); const n = alle.find(n => muster.test(n.text) && n.b[2] > n.b[0] && n.b[3] > n.b[1]); if (n) return n; } throw new Error(`${muster} steht nicht am Bildschirm, sondern: ${alle.map(n => n.text).filter(Boolean).join(' | ').slice(0, 600)}`); };
const tippe = async muster => { const { b } = await finde(muster); sh('input', 'tap', (b[0] + b[2]) >> 1, (b[1] + b[3]) >> 1); await wait(900); };
const taste = async () => { await frei(); sh('input', 'keyevent', '4'); await wait(1200); };   // Zurück-Taste

// Leisten des Handys: Uhrzeit lesbar, App beginnt darunter, Farbe passt zur App und geht ohne Kante in sie über
const leisten = async (name, dunkel) => {
  let web, alle = []; for (let i = 0; i < 10 && !web; i++) { if (i) await wait(2000); await frei(); alle = knoten(); web = alle.find(n => n.art === 'android.webkit.WebView'); }
  assert.ok(web, `${name}: Fenster der App nicht gefunden. Vorne ist: ${(sh('dumpsys', 'window').match(/mCurrentFocus=[^\n]*/) || ['?'])[0]} · ${alle.map(n => n.text).filter(Boolean).join(' | ').slice(0, 400)}`);
  const b = bild(name), [, oben, , unten] = web.b, links = Math.round(b.w * .02), rechts = Math.round(b.w * .98);
  const leiste = b.haeufigste(0, 0, Math.round(b.w / 3), oben), kontrast = b.kontrast(leiste, 0, 0, Math.round(b.w / 3), oben);
  const [o1, o2] = [b.at(links, oben - 3), b.at(links, oben + 2)], [u1, u2] = [b.at(rechts, unten - 3), b.at(rechts, Math.min(b.h - 1, unten + 3))];
  console.log(`· ${name}: Bild ${b.w}×${b.h}, App von ${oben} bis ${unten}, Leiste oben ${b.hex(leiste)} (Uhrzeit ${kontrast.toFixed(1)}:1), Übergang oben ${b.hex(o1)}|${b.hex(o2)}, unten ${b.hex(u1)}|${b.hex(u2)}`);
  assert.ok(oben > 30, name + ': App liegt unter der Uhrzeit');
  assert.ok(kontrast >= 4.5, name + ': Uhrzeit kaum lesbar');
  assert.ok(b.nah(leiste, dunkel ? [0x1a, 0x17, 0x14] : [0xfd, 0xf6, 0xf0]), name + ': Leiste oben passt nicht zur App');
  assert.ok(b.nah(o1, o2), name + ': Kante zwischen Leiste und App oben');
  assert.ok(b.nah(u1, u2, 16), name + ': Kante zwischen App und Leiste unten');
};

sh('settings', 'put', 'global', 'hide_error_dialogs', '1');   // „System reagiert nicht“ auf langsamen Test-Rechnern soll sich nicht vor die App legen
for (const g of ['1.05', '1.0']) { sh('settings', 'put', 'system', 'font_scale', g); await wait(1000); }   // gilt erst, wenn sich danach eine Einstellung wie die Schriftgröße ändert
if (api > 30) {   // Kurz nach dem allerersten Einschalten stellt Android seine Farben um und baut offene Apps neu auf: das abwarten
  let i = 0; while (i < 30 && !/\[x\] com\.android\.systemui:/.test(sh('cmd', 'overlay', 'list'))) { i++; await wait(2000); }
  await wait(4000); console.log(`· Farben des Handys stehen${i < 30 ? ` nach ${2 * i} s` : ' nicht fest, weiter'}`);
}
adb('install', '-r', 'antreiber.apk');
console.log('Android', sh('getprop', 'ro.build.version.release').trim(), '· WebView', (sh('dumpsys', 'webviewupdate').match(/Current WebView package[^\n]*/) || ['?'])[0]);
adb('logcat', '-c');
start(); await wait(12000);
assert.deepEqual(fehler(), [], 'Fehler beim Start');
await leisten('start', false); console.log('✓ startet ohne Fehler, Leisten passen');

if (api < 33) {   // älteres Handy: Test beginnen, zurück, unterbrechen, weitermachen, Karte ziehen
  await tippe(/^Test starten/); await finde(/^1 \/ 50/);
  for (const n of [2, 3, 4]) { await tippe(/Trifft eher zu/); await finde(new RegExp(`^${n} / 50`)); } bild('fragen'); console.log('✓ Antworten zählen weiter');
  await taste(); await finde(/^3 \/ 50/); console.log('✓ Zurück-Taste geht zur vorigen Aussage');
  await tippe(/Zur Startseite/); await finde(/^Weitermachen/); bild('weitermachen');
  stop(); start(); await finde(/^Weitermachen/); console.log('✓ Fortschritt bleibt nach dem Schließen');
  for (let i = 0; i < 8 && !knoten().some(n => /^Erlaubnis-Karte ziehen/.test(n.text) && n.b[3] - n.b[1] > 60); i++) { sh('input', 'swipe', '500', '1300', '500', '700', '400'); await wait(700); }
  await tippe(/^Erlaubnis-Karte ziehen/); await finde(/^Neue Karte ziehen/); bild('karte'); console.log('✓ Erlaubnis-Karte öffnet sich');
  // Dunkles Handy, aber veralteter Anzeige-Baustein: Seite kann nicht dunkel werden, also bleibt alles hell (siehe MainActivity.java)
  adb('root'); await wait(3000); adb('wait-for-device'); assert.match(sh('cmd', 'uimode', 'night', 'yes'), /yes/, 'Handy lässt sich nicht auf dunkel stellen');
  stop(); start(); await wait(7000); await leisten('dunkles-handy', false); console.log('✓ kann die Seite nicht dunkel zeigen: App bleibt einheitlich hell');
  assert.deepEqual(fehler(), [], 'Fehler im Protokoll'); console.log('Alles in Ordnung'); process.exit(0);
}

const { _android } = createRequire(import.meta.url)('playwright');
const [device] = await _android.devices();
const seite = async () => {   // Fenster der laufenden App; nach einem Neustart hat sie eine neue Prozessnummer
  for (let i = 0; i < 60; i++) {
    let pid = 0; try { pid = +sh('pidof', APP).trim().split(' ')[0]; } catch { /* startet noch */ }
    const w = device.webViews().find(w => w.pid() === pid);
    if (w) { const p = await w.page(); await p.waitForFunction(() => window.__AB_OK === true, null, { timeout: 30000 }); return p; }
    await wait(500);
  }
  throw new Error('Fenster der App nicht gefunden');
};
let page = await seite();
const text = async sel => (await page.locator(sel).innerText()).replace(/\u00a0/g, ' ');

// Die Versionsnummer kommt aus der Hülle: Steht sie da, reden App und Hülle miteinander
await page.waitForFunction(() => /^Android-App \d/.test(document.getElementById('ver').textContent), null, { timeout: 15000 }).catch(() => {});
const ver = await text('#ver'); console.log('·', ver);
if (!/^Android-App \d/.test(ver)) { console.log(adb('logcat', '-d', '-v', 'time').toString().split('\n').filter(l => /Capacitor/.test(l) && !/CapacitorCookies|Handling local/.test(l)).slice(-80).join('\n')); assert.fail('Die Hülle antwortet nicht, Versionsnummer fehlt'); }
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
const kekse = sh(`run-as ${APP} sh -c 'find app_webview -name "Cookies*" -exec grep -l github {} +; true'`).trim();   // so steht es im Datenschutz
assert.equal(kekse, '', 'GitHub-Cookies gespeichert'); console.log('✓ behält keine Cookies von GitHub');
await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('ab-')).forEach(k => localStorage.removeItem(k)));   // hier weiter mit der eingebauten Fassung

// Ergebnis und Werkzeuge einmal ansehen
await page.evaluate(() => { hist.set([[41, 29, 45, 25, 36], [39, 31, 42, 27, 33]].map((s, i) => ({ t: Date.now() - (2 - i) * 6048e5, s: Object.fromEntries(KEYS.map((k, j) => [k, s[j]])) }))); go({ v: 'result' }); });
await wait(800); bild('ergebnis');
await page.evaluate(() => go({ v: 'tools', tab: 'card' })); await wait(800); bild('karte');
await page.locator('#shareCard').click(); await wait(3000); bild('teilen');
const vorn = (sh('dumpsys', 'window').match(/mCurrentFocus=[^\n]*/) || ['?'])[0]; assert.match(vorn, /chooser|resolver/i, 'Teilen öffnet nichts: ' + vorn);
await taste(); assert.ok(await page.evaluate(() => here.v === 'tools')); console.log('✓ „Karte teilen“ öffnet die Auswahl des Handys');
await taste(); assert.ok(await page.evaluate(() => here.v === 'result')); console.log('✓ Zurück-Taste geht zur vorigen Ansicht');

// Links nach außen öffnen im Browser, nicht in der App
await page.evaluate(() => go({ v: 'start' })); assert.deepEqual(fehler(), [], 'Fehler im Protokoll'); adb('logcat', '-c');
await tippe(/Website von MAYOKA/); await wait(3000);
const links = protokoll('ActivityTaskManager:I').filter(l => /START u0/.test(l)).map(l => l.replace(/^.*START u0/, 'START'));
assert.ok(links.some(l => /VIEW .*dat=https:\/\/(www\.)?mayoka\.at/.test(l)), 'Logo öffnet nichts: ' + links.join(' | ')); console.log('✓ Logo öffnet mayoka.at im Browser');
start(); await wait(1500); assert.ok(await page.evaluate(() => here.v === 'start' && document.visibilityState === 'visible'), 'App ist nach dem Browser nicht mehr da');

// Hell und dunkel: ab hier nur noch schauen. Solange Playwright verbunden ist, stellt es die Seite fest auf „hell“.
assert.deepEqual(fehler(), [], 'Fehler im Protokoll'); await device.close(); stop(); start(); await wait(6000);
const nacht = async an => { sh('cmd', 'uimode', 'night', an ? 'yes' : 'no'); await wait(3500); };
await nacht(true); await leisten('wechsel', true); await nacht(false); await leisten('zurueck', false); console.log('✓ Handy wird bei offener App dunkel und wieder hell: Seite und Leisten ziehen mit');
await nacht(true); stop(); start(); await wait(8000); await leisten('dunkel', true); console.log('✓ App startet dunkel, wenn das Handy dunkel ist');
assert.deepEqual(fehler(), [], 'Fehler im Protokoll'); console.log('Alles in Ordnung'); process.exit(0);
