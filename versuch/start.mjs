// Vorübergehender Versuch: Kommen beim Start alle Antworten der Android-Hülle an? (Versionsnummer, Zurück-Taste)
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { _android } = createRequire(import.meta.url)('playwright');
const APP = 'at.mayoka.antreiber', adb = (...a) => execFileSync('adb', a, { maxBuffer: 64e6 }), sh = (...a) => adb('shell', ...a).toString(), wait = ms => new Promise(r => setTimeout(r, ms));
sh('settings', 'put', 'global', 'hide_error_dialogs', '1'); adb('install', '-r', 'antreiber.apk');
const [device] = await _android.devices(), anzahl = +process.argv[2] || 14; let schlecht = 0;
const seite = async () => { for (let i = 0; i < 200; i++) { let pid = 0; try { pid = +sh('pidof', APP).trim().split(' ')[0]; } catch { /* startet noch */ } const w = device.webViews().find(w => w.pid() === pid); if (w) { const p = await w.page(); await p.waitForFunction(() => window.__AB_OK === true, null, { timeout: 40000 }); return p; } await wait(100); } throw new Error('App nicht gefunden'); };
for (let i = 1; i <= anzahl; i++) {
  sh('am', 'force-stop', APP); await wait(400); adb('logcat', '-c'); const t0 = Date.now(); sh('am', 'start', '-n', `${APP}/.MainActivity`);
  let p; try { p = await seite(); } catch (e) { console.log(`· Start ${i}: ${e.message.split('\n')[0]}`); schlecht++; continue; }
  const bereit = Date.now() - t0; let nr = 0;
  for (let j = 0; j < 40 && !nr; j++) { if (/App \d/.test(await p.locator('#ver').innerText())) nr = Date.now() - t0; else await wait(250); }
  await p.evaluate(() => go({ v: 'legal' })); sh('input', 'keyevent', '4'); let zurueck = '';
  for (let j = 0; j < 12; j++) { zurueck = await p.evaluate(() => here.v); if (zurueck === 'start') break; await wait(250); }
  const log = adb('logcat', '-d', '-v', 'time').toString().split('\n').filter(l => /Capacitor|chromium|AndroidRuntime/.test(l)), ev = log.some(l => l.includes("'triggerEvent'"));
  const gut = nr && zurueck === 'start'; if (!gut) schlecht++;
  console.log(`· Start ${i}: Seite bereit nach ${bereit} ms, Versionsnummer ${nr ? 'nach ' + nr + ' ms' : 'FEHLT'}, Zurück-Taste ${zurueck === 'start' ? 'geht' : 'GEHT NICHT'}${ev ? ', Meldung triggerEvent' : ''}`);
  if (!gut || i === 1) console.log(log.slice(0, 60).map(l => '    ' + l.slice(0, 260)).join('\n'));
}
console.log(`Versuch fertig: ${schlecht} von ${anzahl} Starts auffällig`); process.exit(0);
