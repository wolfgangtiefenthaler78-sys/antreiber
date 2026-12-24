// Erzeugt aus assets/icon.svg und assets/icon-round.svg alle Bild-Dateien, die Android, iPhone, Web und Stores brauchen.
// Aufruf: node scripts/icons.mjs   (nur nötig, wenn sich das Symbol ändert)
// Von Hand gleich halten: android/app/src/main/res/drawable/ic_launcher_foreground.xml (gleiche Formen und Farben)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { inflateSync, deflateSync, crc32 } from 'node:zlib';
const { chromium } = createRequire(import.meta.url)('playwright');   // Playwright ist am Bau-Rechner global installiert

const svg = readFileSync('assets/icon.svg', 'utf8'), round = readFileSync('assets/icon-round.svg', 'utf8');
const sized = (s, px, style = '') => s.replace('<svg', `<svg width="${px}" height="${px}"${style ? ` style="${style}"` : ''}`);
const logo = readFileSync('static/mayoka-logo.png').toString('base64');
const font = (name, weight, file) => `@font-face{font-family:"${name}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync('static/fonts/' + file).toString('base64')})}`;
const fonts = `<style>${font('Familjen Grotesk', 700, 'familjen-grotesk-latin-700-normal.woff2')}${font('Atkinson Hyperlegible', 400, 'atkinson-hyperlegible-latin-400-normal.woff2')}</style>`;
const grad = 'linear-gradient(135deg,#FDD2B2,#BEE6F3)';
const wrap = (body, w, h, bg = grad) =>
  `<html><body style="margin:0;width:${w}px;height:${h}px;background:${bg};display:grid;place-items:center;overflow:hidden">${body}</body></html>`;
// Werbebild: links das Symbol, rechts Titel, Text und Logo
const banner = (w, h, k, text) => wrap(`${fonts}
  <div style="display:flex;align-items:center;gap:${56 * k}px;font-family:'Atkinson Hyperlegible',sans-serif;color:#2a2420">
    ${sized(svg, 300 * k, `border-radius:${64 * k}px;box-shadow:0 20px 50px rgba(0,0,0,.14)`)}
    <div style="display:grid;gap:${16 * k}px;max-width:${560 * k}px">
      <div style="font:700 ${66 * k}px/1.05 'Familjen Grotesk',sans-serif">Was treibt<br>mich an?</div>
      <div style="font-size:${27 * k}px;line-height:1.35;color:#4d433c">${text}</div>
      <img src="data:image/png;base64,${logo}" style="height:${64 * k}px;width:auto;background:#fff;border-radius:14px;padding:6px 12px;justify-self:start">
    </div>
  </div>`, w, h);

const jobs = [
  // Web-App (Home-Bildschirm, Lesezeichen)
  { out: 'static/icon-192.png', w: 192, h: 192, html: wrap(sized(svg, 192), 192, 192, 'transparent') },
  { out: 'static/icon-512.png', w: 512, h: 512, html: wrap(sized(svg, 512), 512, 512, 'transparent') },
  { out: 'assets/icon-512.png', w: 512, h: 512, html: wrap(sized(svg, 512), 512, 512, 'transparent') },
  // „maskable“: Symbol kleiner, Hintergrund füllt alles – Android schneidet selbst die Form zu
  { out: 'static/icon-maskable-512.png', w: 512, h: 512, html: wrap(sized(svg, 400), 512, 512) },
  // iPhone: Symbol am Home-Bildschirm (Web) und App-Symbol (Store, immer ohne Transparenz, Apple rundet selbst ab)
  { out: 'static/apple-touch-icon.png', w: 180, h: 180, html: wrap(sized(svg, 180), 180, 180) },
  { out: 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', w: 1024, h: 1024, html: wrap(sized(svg, 1024), 1024, 1024) },
  // Startbild iPhone (ein Bild für alle Größen, Mitte zählt)
  { out: 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png', w: 2732, h: 2732, html: wrap(sized(svg, 520, 'border-radius:110px;box-shadow:0 30px 80px rgba(0,0,0,.12)'), 2732, 2732) },
  // Android vor Version 8 (neuere nehmen das Symbol aus ic_launcher_foreground.xml)
  ...Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }).flatMap(([d, px]) => [
    { out: `android/app/src/main/res/mipmap-${d}/ic_launcher.png`, w: px, h: px, html: wrap(sized(svg, px), px, px, 'transparent') },
    { out: `android/app/src/main/res/mipmap-${d}/ic_launcher_round.png`, w: px, h: px, html: wrap(sized(round, px), px, px, 'transparent') }]),
  // Play Store: Vorschaubild („Feature-Grafik“, 1024×500)
  { out: 'store/feature-graphic.png', w: 1024, h: 500, html: banner(1024, 500, 1, 'Der Antreiber-Selbsttest.<br>50 kurze Aussagen, etwa 8 Minuten.') },
  // Vorschau, wenn jemand den Link verschickt (WhatsApp, Newsletter, Facebook)
  { out: 'assets/vorschau.jpg', w: 1200, h: 630, jpg: 84, html: banner(1200, 630, 1.18, 'Der Antreiber-Selbsttest. 50 kurze Aussagen, etwa 8 Minuten, ohne Anmeldung.') },
];

// PNG ohne Verlust dichter packen (der Browser speichert schnell, aber groß)
function pack(file) {
  const b = readFileSync(file), head = [], data = [];
  for (let i = 8; i < b.length;) {
    const n = b.readUInt32BE(i), type = b.toString('latin1', i + 4, i + 8), body = b.subarray(i + 8, i + 8 + n);
    if (type === 'IDAT') data.push(body); else if (type !== 'IEND') head.push(b.subarray(i, i + 12 + n));
    i += 12 + n;
  }
  const chunk = (type, body) => { const t = Buffer.concat([Buffer.from(type, 'latin1'), body]), o = Buffer.alloc(t.length + 8); o.writeUInt32BE(body.length, 0); t.copy(o, 4); o.writeUInt32BE(crc32(t), t.length + 4); return o; };
  const out = Buffer.concat([b.subarray(0, 8), ...head, chunk('IDAT', deflateSync(inflateSync(Buffer.concat(data)), { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0))]);
  if (out.length < b.length) writeFileSync(file, out);
}

mkdirSync('store', { recursive: true });
const browser = await chromium.launch();
for (const j of jobs) {
  const page = await browser.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 });
  await page.setContent(j.html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: j.out, omitBackground: j.html.includes('background:transparent'), ...(j.jpg ? { type: 'jpeg', quality: j.jpg } : {}) });
  await page.close();
  if (!j.jpg) pack(j.out);
  console.log('erzeugt', j.out, Math.round(readFileSync(j.out).length / 1024) + ' KB');
}
await browser.close();
// iPhone-Startbild liegt dreimal gleich da (für 1x, 2x, 3x)
const splash = 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732';
for (const n of ['-1', '-2']) writeFileSync(`${splash}${n}.png`, readFileSync(splash + '.png'));
// Store-Symbol 512×512 (ohne Transparenz)
writeFileSync('store/icon-512.png', readFileSync('static/icon-maskable-512.png'));
