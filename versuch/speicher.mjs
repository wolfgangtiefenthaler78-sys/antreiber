// Vorübergehend: Geht beim Darüber-Installieren etwas verloren? Schaut vor und nach dem Installieren direkt in den Speicher der App.
// Aufruf: node versuch/speicher.mjs <Android-Stufe> <Variante>   Varianten: neu-zu, neu-offen, alt-zu (Gegenprobe: dieselbe alte App noch einmal)
import { execFileSync } from 'node:child_process';
const [, , api, variante] = process.argv, APP = 'at.mayoka.antreiber', D = `/data/data/${APP}/app_webview`;
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 64e6 }), sh = c => { try { return adb('shell', c).toString(); } catch (e) { return String(e.stdout || ''); } }, wait = ms => new Promise(r => setTimeout(r, ms));
const start = () => sh(`am start -W -n ${APP}/.MainActivity`), stop = () => sh(`am force-stop ${APP}`), sag = (...t) => console.log('»', ...t);
const knoten = () => { try { adb('shell', 'uiautomator', 'dump', '/sdcard/ab.xml'); } catch { return []; }
  return [...sh('cat /sdcard/ab.xml').matchAll(/<node [^>]*>/g)].map(([n]) => { const a = k => (n.match(new RegExp(` ${k}="([^"]*)"`)) || [])[1] || ''; return { text: `${a('text')} ${a('content-desc')}`.replace(/\u00a0|&#160;/g, ' ').trim(), b: (a('bounds').match(/\d+/g) || [0, 0, 0, 0]).map(Number) }; }).filter(n => n.text && n.b[3] - n.b[1] > 24); };
const frei = async () => { for (let i = 0; i < 4; i++) { const v = (sh('dumpsys window').match(/mCurrentFocus=[^\n]*/) || [''])[0]; if (!/Application (Not Responding|Error)/.test(v)) return; const n = knoten().find(n => /^(Close app|Wait)/.test(n.text)); if (n) sh(`input tap ${(n.b[0] + n.b[2]) >> 1} ${(n.b[1] + n.b[3]) >> 1}`); await wait(1500); } };
const finde = async (m, mal = 8) => { for (let i = 0; i < mal; i++) { if (i) { await wait(900); await frei(); } const n = knoten().find(n => m.test(n.text)); if (n) return n; } return null; };
const tippe = async m => { const n = await finde(m); if (!n) return false; sh(`input tap ${(n.b[0] + n.b[2]) >> 1} ${(n.b[1] + n.b[3]) >> 1}`); await wait(900); return true; };
const zeilen = () => sh(`ls -lR ${D} | grep -iE "leveldb|\\.log|\\.ldb|MANIFEST|CURRENT|Cookies|Local Storage" | tr -s " " | cut -d" " -f3,5- | tr "\\n" ";"`);
const drin = () => sh(`grep -rlaE "antreiber-(v1|hist)" ${D} 2>/dev/null | sed "s#.*/app_webview/##" | tr "\\n" ";"`).trim() || 'nichts';
const knopf = async () => { const n = await finde(/^(Test starten|Weitermachen|Test wiederholen)/, 6); return n ? n.text : 'kein Knopf: ' + knoten().map(n => n.text).join(' | ').slice(0, 300); };

for (let i = 0; i < 6; i++) { try { adb('root'); break; } catch { await wait(4000); } } await wait(3000); adb('wait-for-device'); sh('settings put global hide_error_dialogs 1');
if (+api > 30) for (let i = 0; i < 20 && !/\[x\] com\.android\.systemui:/.test(sh('cmd overlay list')); i++) await wait(2000);
sag('Android', sh('getprop ro.build.version.release').trim(), (sh('dumpsys webviewupdate').match(/Current WebView package[^\n]*/) || ['?'])[0], '· Variante', variante);
for (let lauf = 1; lauf <= 3; lauf++) {
  sh(`pm uninstall ${APP}`); for (const n of ['wifi', 'data']) sh(`svc ${n} disable`); await wait(2500);
  adb('install', '-r', 'alt.apk'); start(); await wait(8000); await frei();
  const ok = await tippe(/^Test starten/); for (const n of [4, 2, 5]) { sh(`input text ${n}`); await wait(700); } await wait(6500);
  stop(); start(); await wait(3500); sag(`Lauf ${lauf}: alte App vorbereitet (${ok}) · Knopf:`, await knopf()); await wait(6000);
  if (variante !== 'neu-offen') { stop(); await wait(1500); }
  sag(`  vorher  · gefunden in: ${drin()} · ${zeilen()}`);
  adb('logcat', '-c'); const erg = adb('install', '-r', variante === 'alt-zu' ? 'alt.apk' : 'neu.apk').toString().trim().split('\n').pop(); await wait(1500);
  sag(`  danach, noch nicht gestartet (${erg}) · gefunden in: ${drin()} · ${zeilen()}`);
  start(); await wait(7000); await frei(); const k = await knopf(); await wait(6000);
  sag(`  gestartet · Knopf: ${k} · gefunden in: ${drin()} · ${zeilen()}`);
  sag(`  ERGEBNIS Lauf ${lauf}: ${/^Weitermachen/.test(k) ? 'alles noch da' : 'VERLOREN'}`);
  const p = adb('logcat', '-d').toString().split('\n').filter(l => /leveldb|LocalStorage|DOMStorage|Corrupt|WebViewFactory|WebViewDatabase|app_webview|SELinux|avc:.*antreiber|installd|clearApp|Deleting|data dir/i.test(l) && !/GoogleApiManager/.test(l)); if (!/^Weitermachen/.test(k)) console.log(p.slice(0, 60).map(l => '    ' + l.slice(0, 260)).join('\n'));
}
process.exit(0);
