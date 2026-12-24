// Vorübergehender Versuch: allererster Start auf einem frisch eingeschalteten Handy, wie in handy-test.mjs. Lädt Android die App dabei neu? Fehlt die Versionsnummer?
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { _android } = createRequire(import.meta.url)('playwright');
const APP = 'at.mayoka.antreiber', adb = (...a) => execFileSync('adb', a, { maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'pipe'] }), sh = (...a) => adb('shell', ...a).toString(), wait = ms => new Promise(r => setTimeout(r, ms));
sh('settings', 'put', 'global', 'hide_error_dialogs', '1'); for (const g of ['1.05', '1.0']) { sh('settings', 'put', 'system', 'font_scale', g); await wait(1000); }
adb('install', '-r', 'antreiber.apk');
for (let i = 1; i <= 5; i++) {
  sh('am', 'force-stop', APP); adb('logcat', '-b', 'all', '-c'); const t0 = Date.now(); sh('am', 'start', '-W', '-n', `${APP}/.MainActivity`); await wait(12000);
  try { sh('uiautomator', 'dump', '/sdcard/v.xml'); } catch { /* beschäftigt */ } adb('exec-out', 'screencap', '-p');
  const [device] = await _android.devices(); let p; const t1 = Date.now();
  for (let k = 0; k < 60 && !p; k++) { let pid = 0; try { pid = +sh('pidof', APP).trim().split(' ')[0]; } catch { /* startet noch */ } const w = device.webViews().find(w => w.pid() === pid); if (w) { p = await w.page(); await p.waitForFunction(() => window.__AB_OK === true, null, { timeout: 30000 }); } else await wait(500); }
  const gewartet = Date.now() - t1, alter = await p.evaluate(() => Math.round(performance.now())), sofort = await p.locator('#ver').innerText(); let nr = /App \d/.test(sofort) ? 0 : -1;
  for (let j = 0; j < 40 && nr < 0; j++) { await wait(250); if (/App \d/.test(await p.locator('#ver').innerText())) nr = (j + 1) * 250; }
  const alles = adb('logcat', '-b', 'all', '-d', '-v', 'time').toString().split('\n'), erzeugt = alles.filter(l => /D\/Capacitor\b.*Starting BridgeActivity/.test(l)).length;
  const umst = alles.filter(l => /configuration_changed|wm_relaunch|relaunch.*antreiber/i.test(l)).map(l => l.slice(0, 170)), vorne = (sh('dumpsys', 'window').match(/mCurrentFocus=[^\n]*/) || ['?'])[0];
  console.log(`· Start ${i}: App ${erzeugt}-mal aufgebaut, Seite ${alter} ms alt (${gewartet} ms gewartet, ${Date.now() - t0} ms seit Start), Nummer ${nr < 0 ? 'FEHLT' : nr ? 'erst nach ' + nr + ' ms' : 'sofort'} · ${vorne}`);
  umst.forEach(l => console.log('    ' + l));
  if (nr || erzeugt !== 1) console.log(alles.filter(l => /Capacitor|AndroidRuntime|ANR in/.test(l) && !/CapacitorCookies|Handling local|Registering/.test(l)).slice(0, 90).map(l => '    ' + l.slice(0, 230)).join('\n'));
  await device.close();
}
console.log('Versuch fertig'); process.exit(0);
