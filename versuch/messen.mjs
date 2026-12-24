// Vorübergehender Versuch: Passen Seite und Leisten zusammen, wenn das Handy zwischen hell und dunkel wechselt?
// Nur Bildschirmfotos, kein verbundenes Werkzeug (Playwright würde die Seite fest auf „hell“ stellen).
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { farben } from '../scripts/bildpunkte.mjs';
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 64e6 }), sh = (...a) => adb('shell', ...a).toString(), wait = ms => new Promise(r => setTimeout(r, ms));
const APP = 'at.mayoka.antreiber', fassung = process.argv[2];
const start = () => sh('am', 'start', '-W', '-n', `${APP}/.MainActivity`), nacht = x => { const a = sh('cmd', 'uimode', 'night', x).trim(), d = (sh('dumpsys', 'uimode').match(/mNightMode=[^\n]*|mComputedNightMode=[^\n]*|mCurUiMode=[^\n]*/g) || []).join(' ').slice(0, 160); console.log(`· Handy auf ${x}: ${a} · ${d}`); };
mkdirSync('bilder', { recursive: true });
let rand = null;
const raender = async () => { for (let i = 0; i < 12; i++) { try { sh('uiautomator', 'dump', '/sdcard/v.xml'); const n = [...sh('cat', '/sdcard/v.xml').matchAll(/<node [^>]*>/g)].map(m => m[0]).find(n => n.includes('class="android.webkit.WebView"')); if (n) return n.match(/bounds="([^"]*)"/)[1].match(/\d+/g).map(Number); } catch { /* noch beschäftigt */ } await wait(1500); } throw new Error('App nicht gefunden'); };
const mess = name => {
  const png = adb('exec-out', 'screencap', '-p'); writeFileSync(`bilder/versuch-${fassung}-${name}.png`, png);
  const b = farben(png), [, o, , u] = rand, l = Math.round(b.w * .02), r = Math.round(b.w * .98), leiste = b.haeufigste(0, 0, Math.round(b.w / 3), o);
  const p1 = b.at(l, o + 2), p2 = b.at(r, u - 3), q = b.at(r, Math.min(b.h - 1, u + 3));
  console.log(`· ${fassung} · ${name.padEnd(28)} Leiste ${b.hex(leiste)} Seite ${b.hex(p1)} | unten Seite ${b.hex(p2)} Leiste ${b.hex(q)} | Uhrzeit ${b.kontrast(leiste, 0, 0, Math.round(b.w / 3), o).toFixed(1)}:1 → ${b.nah(leiste, p1) && b.nah(p2, q, 16) ? 'passt' : 'PASST NICHT'}`);
};
sh('settings', 'put', 'global', 'hide_error_dialogs', '1'); nacht('no'); adb('install', '-r', 'antreiber.apk');
console.log('Android', sh('getprop', 'ro.build.version.release').trim(), '·', (sh('dumpsys', 'webviewupdate').match(/Current WebView package[^\n]*/) || ['?'])[0]);
start(); await wait(11000); rand = await raender(); mess('0-normal-gestartet');
if (process.argv[3] === '29') { adb('root'); await wait(3000); adb('wait-for-device'); mess('0-nach-Verwalter-Rechten'); }
sh('am', 'force-stop', APP); start(); await wait(7000); mess('1-hell-gestartet');
nacht('yes'); await wait(3500); mess('2-offen-auf-dunkel');
sh('input', 'keyevent', '3'); await wait(1200); start(); await wait(2500); mess('3-weg-und-zurueck');
nacht('no'); await wait(3500); mess('4-offen-auf-hell');
sh('input', 'keyevent', '3'); await wait(1200); nacht('yes'); await wait(1500); start(); await wait(3000); mess('5-im-hintergrund-auf-dunkel');
sh('am', 'force-stop', APP); start(); await wait(7000); mess('6-dunkel-gestartet');
nacht('no'); await wait(3500); mess('7-danach-auf-hell');
console.log('Versuch fertig');
