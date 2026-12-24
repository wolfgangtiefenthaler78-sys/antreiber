// Vorübergehender Versuch: Bleiben GitHub-Cookies in der Android-App? alt.apk = ohne die Änderung (Gegenprobe), antreiber.apk = mit
import { execFileSync } from 'node:child_process';
const APP = 'at.mayoka.antreiber', adb = (...a) => execFileSync('adb', a, { maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'pipe'] }).toString(), sh = (...a) => adb('shell', ...a), wait = ms => new Promise(r => setTimeout(r, ms));
const start = () => { sh('am', 'force-stop', APP); adb('logcat', '-c'); sh('am', 'start', '-W', '-n', `${APP}/.MainActivity`); };
const lage = name => {
  const dateien = sh(`run-as ${APP} sh -c 'find app_webview -name "Cookies*"; true'`).trim().split('\n').filter(Boolean), mit = sh(`run-as ${APP} sh -c 'find app_webview -name "Cookies*" -exec grep -l github {} +; true'`).trim().split('\n').filter(Boolean);
  const log = adb('logcat', '-d', '-v', 'brief').split('\n'), gesetzt = log.filter(l => /CapacitorCookies.*Setting cookie/.test(l)).length, gefragt = log.some(l => /Handling CapacitorHttp request.*version\.json/.test(l));
  const absturz = log.filter(l => /FATAL EXCEPTION/.test(l)).length;
  console.log(`· ${name}: bei GitHub nachgefragt ${gefragt ? 'ja' : 'nein'}, Cookies angenommen ${gesetzt}, Cookie-Dateien ${dateien.length}, davon mit GitHub ${mit.length}${absturz ? ', ABSTURZ' : ''}`); return mit.length;
};
console.log('Android', sh('getprop', 'ro.build.version.release').trim(), (sh('dumpsys', 'webviewupdate').match(/Current WebView package[^\n]*/) || ['?'])[0]);
adb('install', '-r', 'alt.apk'); start(); await wait(25000); const a = lage('alte Fassung, erster Start');
adb('install', '-r', 'antreiber.apk'); start(); await wait(45000); const b = lage('neue Fassung darüber installiert');
sh('pm', 'clear', APP); start(); await wait(25000); const c = lage('neue Fassung, frisch, fragt bei GitHub nach');
console.log(`Ergebnis: Gegenprobe ${a ? 'schlägt an' : 'SCHLÄGT NICHT AN'}, alte Cookies ${b ? 'NOCH DA' : 'gelöscht'}, neue Cookies ${c ? 'GESPEICHERT' : 'keine'}`); process.exit(0);
