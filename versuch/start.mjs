// Vorübergehender Versuch: Kommen beim Start alle Antworten der Android-Hülle an? (Versionsnummer, Zurück-Taste)
// Art „neu“: jedes Mal frisch installiert, 12 s warten, Bildschirm auslesen (wie in handy-test.mjs). Art „schnell“: sofort nach dem Start.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { _android } = createRequire(import.meta.url)('playwright');
const APP = 'at.mayoka.antreiber', art = process.argv[2], anzahl = +process.argv[3];
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'pipe'] }), sh = (...a) => adb('shell', ...a).toString(), wait = ms => new Promise(r => setTimeout(r, ms));
const vorne = () => [...new Set(sh('dumpsys', 'window').match(/mCurrentFocus=[^\n]*/g) || ['?'])].join(' ');
const texte = () => { try { sh('uiautomator', 'dump', '/sdcard/v.xml'); return [...sh('cat', '/sdcard/v.xml').matchAll(/ text="([^"]+)"/g)].map(m => m[1]).slice(0, 10).join(' | ').slice(0, 300); } catch { return 'nicht lesbar'; } };
sh('settings', 'put', 'global', 'hide_error_dialogs', '1'); if (art !== 'neu') adb('install', '-r', 'antreiber.apk');
const [device] = await _android.devices(); let ohneNr = 0, ohneZurueck = 0;
const seite = async () => { for (let i = 0; i < 300; i++) { let pid = 0; try { pid = +sh('pidof', APP).trim().split(' ')[0]; } catch { /* startet noch */ } const w = device.webViews().find(w => w.pid() === pid); if (w) { const p = await w.page(); await p.waitForFunction(() => window.__AB_OK === true, null, { timeout: 40000 }); return p; } await wait(100); } throw new Error('App nicht gefunden'); };
console.log('· vor dem ersten Start vorne:', vorne(), '·', texte());
for (let i = 1; i <= anzahl; i++) {
  if (art === 'neu') { try { adb('uninstall', APP); } catch { /* war nicht da */ } adb('install', 'antreiber.apk'); } else { sh('am', 'force-stop', APP); await wait(400); }
  adb('logcat', '-c'); const t0 = Date.now(); sh('am', 'start', '-W', '-n', `${APP}/.MainActivity`);
  if (art === 'neu') { await wait(12000); texte(); adb('exec-out', 'screencap', '-p'); }
  let p; const t1 = Date.now(); try { p = await seite(); } catch (e) { console.log(`· Start ${i}: ${e.message.split('\n')[0]} · vorne ${vorne()}`); continue; }
  const bereit = Date.now() - t0, gewartet = Date.now() - t1, lies = () => p.locator('#ver').innerText(); const sofort = await lies(); let nr = /App \d/.test(sofort) ? Date.now() - t0 : 0, extra = '';
  for (let j = 0; j < 32 && !nr; j++) { await wait(250); if (/App \d/.test(await lies())) nr = Date.now() - t0; }
  if (!nr) { ohneNr++; extra = await p.evaluate(() => Promise.race([App.getInfo().then(i => 'zweite Anfrage: ' + JSON.stringify(i), e => 'zweite Anfrage: Fehler ' + e), new Promise(r => setTimeout(() => r('zweite Anfrage: keine Antwort'), 5000))])) + ' · onmessage ' + await p.evaluate(() => typeof window.androidBridge.onmessage); }
  await p.evaluate(() => go({ v: 'legal' })); if (art === 'neu') await wait(800);
  const druecke = async () => { sh('input', 'keyevent', '4'); for (let j = 0; j < 12; j++) { if (await p.evaluate(() => here.v) === 'start') return true; await wait(250); } return false; };
  const fokus = vorne(), eins = await druecke(); let zwei = null, davor = ''; if (!eins) { ohneZurueck++; davor = ` · vorher vorne ${fokus}, jetzt ${vorne()} · ${texte()}`; zwei = await druecke(); }
  const log = adb('logcat', '-d', '-v', 'time').toString().split('\n').filter(l => /Capacitor|AndroidRuntime|InputDispatcher|ANR in/.test(l) && !/CapacitorCookies|Handling (local|Capacitor)|nativeloader|Registering/.test(l));
  console.log(`· Start ${i}: Seite nach ${bereit} ms (${gewartet} ms gewartet), Nummer ${/App \d/.test(sofort) ? 'sofort' : nr ? 'nach weiteren ' + (nr - bereit) + ' ms' : 'FEHLT'}, Zurück ${eins ? 'geht' : 'BEIM ERSTEN MAL NICHT, danach ' + (zwei ? 'schon' : 'auch nicht')}${davor} ${extra}`);
  if (!nr || !eins) console.log(log.slice(0, 70).map(l => '    ' + l.slice(0, 230)).join('\n'));
}
console.log(`Versuch fertig (${art}): ${ohneNr} von ${anzahl} ohne Versionsnummer, ${ohneZurueck} von ${anzahl} ohne Zurück-Taste`); process.exit(0);
