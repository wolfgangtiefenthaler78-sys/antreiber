// Vorübergehend: Umstieg mit den ECHTEN, veröffentlichten Dateien. alt.apk = Version 1.0.10, neu.apk = neueste Version.
// Alte App: einen Test machen, den nächsten anfangen, nach Neuerungen suchen. Dann die neue darüber installieren: Ist alles noch da?
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const api = +process.argv[2], NR = process.argv[3], INHALT = process.argv[4], APP = 'at.mayoka.antreiber', NAMEN = ['Sei perfekt', 'Sei stark', 'Beeil dich', 'Streng dich an', 'Mach es allen recht'];
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 64e6 }), sh = (...a) => adb('shell', ...a).toString(), wait = ms => new Promise(r => setTimeout(r, ms));
const start = () => sh('am', 'start', '-W', '-n', `${APP}/.MainActivity`), stop = () => sh('am', 'force-stop', APP), sag = (...t) => console.log('»', ...t);
const knoten = () => { try { sh('uiautomator', 'dump', '/sdcard/ab.xml'); } catch { return []; }
  return [...sh('cat', '/sdcard/ab.xml').matchAll(/<node [^>]*>/g)].map(([n]) => { const a = k => (n.match(new RegExp(` ${k}="([^"]*)"`)) || [])[1] || ''; return { text: `${a('text')} ${a('content-desc')}`.replace(/\u00a0|&#160;/g, ' ').trim(), b: (a('bounds').match(/\d+/g) || [0, 0, 0, 0]).map(Number) }; }).filter(n => n.text && n.b[2] > n.b[0] && n.b[3] > n.b[1]); };
const frei = async () => { for (let i = 0; i < 5; i++) { const v = (sh('dumpsys', 'window').match(/mCurrentFocus=[^\n]*/) || [''])[0]; if (!/Application (Not Responding|Error)/.test(v)) return; assert.ok(!v.includes(APP), 'Unsere App reagiert nicht: ' + v); const n = knoten().find(n => /^(Close app|Wait)/.test(n.text)); if (n) sh('input', 'tap', (n.b[0] + n.b[2]) >> 1, (n.b[1] + n.b[3]) >> 1); await wait(1500); } };
const [, B, H] = sh('wm', 'size').match(/(\d+)x(\d+)/).map(Number);
const wisch = (r = 1) => sh('input', 'swipe', B >> 1, H * (r > 0 ? .7 : .35) | 0, B >> 1, H * (r > 0 ? .35 : .7) | 0, 350);
// rollen = höchstens so oft weiterwischen, bis der Text gut sichtbar ist
const finde = async (muster, rollen = 0) => { let alle = []; for (let i = 0; i < 9 + rollen; i++) { if (i) { await wait(900); await frei(); } alle = knoten(); const n = alle.find(n => muster.test(n.text) && n.b[3] - n.b[1] > 24); if (n) return n; if (i >= 6 && i < 6 + rollen) wisch(); } throw new Error(`${muster} steht nicht am Bildschirm, sondern: ${alle.map(n => n.text).join(' | ').slice(0, 900)}`); };
const tippe = async (muster, rollen) => { const { b } = await finde(muster, rollen); sh('input', 'tap', (b[0] + b[2]) >> 1, (b[1] + b[3]) >> 1); await wait(900); };
const netz = async an => { for (const n of ['wifi', 'data']) sh('svc', n, an ? 'enable' : 'disable'); for (let i = 0; i < 30; i++) { const da = /VALIDATED/.test((sh('dumpsys', 'connectivity').match(/NetworkAgentInfo[^\n]*/g) || []).join('\n')); if (da === an) return; await wait(1000); } sag('Netz ließ sich nicht sicher umschalten auf', an); };
const kekse = () => sh(`find /data/data/${APP}/app_webview -name "Cookies*" -exec grep -l github {} + ; true`).trim().split('\n').filter(Boolean).length;
const profil = async () => { await tippe(/^Balken/, 6); const p = {}, gelesen = []; for (let i = 0; i < 7 && Object.keys(p).length < 5; i++) { if (i) { wisch(); await wait(700); } const t = knoten().map(n => n.text.replace(/[„“!]/g, '').replace(/\s+/g, ' ').trim()); gelesen.push(...t); t.forEach((x, j) => { const n = NAMEN.find(n => x === n || x.startsWith(n + ' ')); const w = n && [x.slice(n.length), t[j + 1] || '', t[j + 2] || ''].map(s => s.match(/^\s*(\d{2}) (P|Punkte)\b/)).find(Boolean); if (w && !(n in p)) p[n] = +w[1]; }); } if (Object.keys(p).length < 5) sag('gelesen wurde:', [...new Set(gelesen)].join(' | ').slice(0, 1500)); return Object.fromEntries(NAMEN.filter(n => n in p).map(n => [n, p[n]])); };
// Oben auf der Startseite, ohne zu wischen: angefangener Test und letztes Ergebnis
const oben = async wo => { await finde(/^Weitermachen \(Aussage 4 von 50\)/); const t = knoten().map(n => n.text).filter(t => /^Weitermachen|letztes Ergebnis|am stärksten|Tests? gespeichert/i.test(t)); sag(`${wo}, Startseite:`, t.join(' | ')); assert.ok(t.some(x => /am stärksten/.test(x)), 'letztes Ergebnis fehlt'); };
// Was wirklich im Speicher der App steht (unabhängig von der Anzeige)
const gespeichert = () => { const r = sh(`grep -rahoE 'antreiber-hist.{0,260}' /data/data/${APP}/app_webview 2>/dev/null | tail -1; true`); return Object.fromEntries([...r.matchAll(/"(perfekt|stark|beeil|streng|recht)":(\d+)/g)].map(m => [m[1], +m[2]])); };
const ende = async () => { for (let i = 0; i < 9; i++) sh('input', 'swipe', B >> 1, H * .8 | 0, B >> 1, H * .25 | 0, 120); await wait(1200); };
const nummer = async () => { await ende(); return (await finde(/^(Android-)?App \d/, 4)).text; };

for (let i = 0; i < 6; i++) { try { adb('root'); break; } catch { await wait(4000); } } await wait(3000); adb('wait-for-device'); sh('settings', 'put', 'global', 'hide_error_dialogs', '1');
if (api > 30) for (let i = 0; i < 20 && !/\[x\] com\.android\.systemui:/.test(sh('cmd', 'overlay', 'list')); i++) await wait(2000);
sag('Android', sh('getprop', 'ro.build.version.release').trim(), '·', (sh('dumpsys', 'webviewupdate').match(/Current WebView package[^\n]*/) || ['?'])[0]);

// 1) Alte App ohne Internet (sonst holt sie sich sofort die neue): ganzer Test, dann ein angefangener
await netz(false); adb('install', '-r', 'alt.apk'); start(); await wait(9000); await frei();
await tippe(/^Test starten/, 4); await finde(/^1 \/ 50/);
const muster = [5, 3, 4, 2, 5, 1, 4, 3, 5, 2, 4, 4, 3, 5];
for (let i = 0; i < 50; i++) { sh('input', 'text', String(muster[i % muster.length])); await wait(420); }
const titelAlt = (await finde(/^(Ihr stärkster|Ihre stärksten) Antreiber/)).text, alt = await profil(); sag('alte App, Ergebnis:', titelAlt, JSON.stringify(alt)); await wait(6000); const imSpeicher = gespeichert(); sag('  im Speicher:', JSON.stringify(imSpeicher)); assert.match(titelAlt, /Sei stark/); if (Object.keys(alt).length < 5) sag('  Balken der alten App hier nicht lesbar, verglichen wird mit den Punkten der anderen Handys (gleiche Antworten)');
stop(); start(); await tippe(/^Test wiederholen/, 4); await finde(/^1 \/ 50/);
for (const n of [4, 2, 5]) { sh('input', 'text', String(n)); await wait(700); } await finde(/^4 \/ 50/); await wait(4000);
stop(); start(); await finde(/^Weitermachen/, 4); sag('alte App: Test angefangen, 3 Antworten gespeichert ·', await nummer());

// 2) Alte App sucht nach Neuerungen
await netz(true); await tippe(/^Nach Neuerungen suchen/, 10); let m = ''; for (let i = 0; i < 25; i++) { await wait(1000); m = (knoten().find(n => /^(Sie haben die neueste|Neue Version geladen|Eine neue Version der App|Prüfen hat nicht)/.test(n.text)) || {}).text || ''; if (m) break; } await wait(3000); m = knoten().filter(n => /^(Sie haben die neueste|Neue Version geladen|Eine neue Version|Prüfen hat nicht)/.test(n.text)).map(n => n.text).join(' / ');
sag('alte App sagt:', m, '· Knopf unten:', knoten().filter(n => /^Jetzt /.test(n.text)).map(n => n.text).join(', ')); adb('logcat', '-c');
await tippe(/^Jetzt aktualisieren/); await wait(3500);
const ziel = adb('logcat', '-d', '-s', 'ActivityTaskManager:I').toString().split('\n').filter(l => /START u0.*VIEW/.test(l)).map(l => (l.match(/dat=\S+/) || [''])[0]); sag('„Jetzt aktualisieren“ öffnet:', ziel[0] || 'nichts'); assert.ok(/dat=https:\/\/github\.com/.test(ziel.join(' ')), 'Download öffnet sich nicht');
const vorher = kekse(); sag('Cookie-Dateien mit GitHub in der alten App:', vorher);

// 3) Wer noch nicht installiert: alte Hülle mit neuem Inhalt
stop(); start(); await wait(6000); await oben('alte Hülle, neuer Inhalt'); const huelleAlt = await nummer(); sag('alte Hülle, neuer Inhalt:', huelleAlt); assert.ok(huelleAlt.includes(INHALT.slice(0, 6)), 'neuer Inhalt läuft nicht in der alten App');

// 4) Neue App darüber installieren
sag('Installieren über die alte App:', adb('install', '-r', 'neu.apk').toString().trim().split('\n').pop()); adb('logcat', '-c');
start(); await wait(7000); await frei(); await oben('neue App'); const n = await nummer(); sag('neue App:', n); assert.ok(n.includes(NR) && n.includes(INHALT.slice(0, 6)), 'falsche Version');
await tippe(/^Nach Neuerungen suchen/, 10); m = ''; for (let i = 0; i < 25; i++) { await wait(1000); m = (knoten().find(n => /^(Sie haben die neueste|Neue Version geladen|Eine neue Version der App|Prüfen hat nicht)/.test(n.text)) || {}).text || ''; if (m) break; } sag('neue App sagt:', m); assert.match(m, /^Sie haben die neueste Version/);
const nachher = kekse(); sag('Cookie-Dateien mit GitHub in der neuen App:', nachher); assert.equal(nachher, 0, 'GitHub-Cookies noch da');
stop(); start(); await wait(5000); await tippe(/^Ergebnis ansehen/, 10); const titelNeu = (await finde(/^(Ihr stärkster|Ihre stärksten) Antreiber/)).text, neu = await profil(); sag('neue App, Ergebnis:', titelNeu, JSON.stringify(neu)); const spNeu = gespeichert(); sag('  im Speicher:', JSON.stringify(spNeu)); assert.match(titelNeu, /Sei stark/); assert.deepEqual(neu, Object.keys(alt).length === 5 ? alt : { 'Sei perfekt': 33, 'Sei stark': 40, 'Beeil dich': 35, 'Streng dich an': 34, 'Mach es allen recht': 35 }, 'Ergebnis hat sich verändert');
const kaputt = adb('logcat', '-d', '-s', 'AndroidRuntime:E', 'ActivityManager:E').toString().split('\n').filter(l => l.includes(`Process: ${APP}`) || l.includes(`ANR in ${APP}`)); assert.deepEqual(kaputt, []);
console.log('Umstieg in Ordnung'); process.exit(0);
