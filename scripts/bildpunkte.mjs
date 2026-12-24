// Liest Farben aus einem Bildschirmfoto (PNG, 8 Bit), ohne Zusatzpakete. Für die Prüfung auf nachgestellten Handys.
//   node scripts/bildpunkte.mjs iphone <hell.png> <dunkel.png>    prüft die Bilder vom nachgestellten iPhone
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

export function farben(b) {
  let i = 8, w = 0, h = 0, tiefe = 0, typ = 0; const teile = [];
  while (i < b.length) {
    const n = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8);
    if (t === 'IHDR') { w = b.readUInt32BE(i + 8); h = b.readUInt32BE(i + 12); tiefe = b[i + 16]; typ = b[i + 17]; }
    if (t === 'IDAT') teile.push(b.subarray(i + 8, i + 8 + n));
    i += 12 + n;
  }
  assert.ok((tiefe === 8 || tiefe === 16) && (typ === 2 || typ === 6), `Bildformat nicht lesbar (${tiefe} Bit, Art ${typ})`);
  const by = tiefe / 8, c = (typ === 6 ? 4 : 3) * by, s = w * c, r = inflateSync(Buffer.concat(teile)), o = Buffer.alloc(s * h);
  for (let y = 0; y < h; y++) {
    const f = r[y * (s + 1)], z = y * s;
    for (let x = 0; x < s; x++) {
      const v = r[y * (s + 1) + 1 + x], a = x >= c ? o[z + x - c] : 0, u = y ? o[z - s + x] : 0;
      let p = 0;
      if (f === 1) p = a; else if (f === 2) p = u; else if (f === 3) p = (a + u) >> 1;
      else if (f === 4) { const ul = x >= c && y ? o[z - s + x - c] : 0, q = a + u - ul, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - ul); p = pa <= pb && pa <= pc ? a : pb <= pc ? u : ul; }
      o[z + x] = (v + p) & 255;
    }
  }
  const at = (x, y) => { const k = y * s + x * c; return [o[k], o[k + by], o[k + 2 * by]]; };
  const hell = f => { const [r, g, b] = f.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const jeder = (x0, y0, x1, y1, fn) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) fn(at(x, y)); };
  return {
    w, h, at,
    hex: f => '#' + f.map(v => v.toString(16).padStart(2, '0')).join(''),
    nah: (a, b, um = 8) => a.every((v, i) => Math.abs(v - b[i]) <= um),
    haeufigste(...feld) { const z = new Map(); jeder(...feld, f => { const k = f[0] << 16 | f[1] << 8 | f[2]; z.set(k, (z.get(k) || 0) + 1); }); const k = [...z].sort((a, b) => b[1] - a[1])[0][0]; return [k >> 16, k >> 8 & 255, k & 255]; },
    kontrast(grund, ...feld) { const g = hell(grund); let m = 1; jeder(...feld, f => { const v = hell(f); m = Math.max(m, (Math.max(v, g) + .05) / (Math.min(v, g) + .05)); }); return m; },
    anteil(farbe, um, ...feld) { let n = 0, alle = 0; jeder(...feld, f => { alle++; if (f.every((v, i) => Math.abs(v - farbe[i]) <= um)) n++; }); return n / alle; },
  };
}

if (process.argv[2] === 'iphone') for (const [i, name] of ['hell', 'dunkel'].entries()) {
  const b = farben(readFileSync(process.argv[3 + i])), um = 16, drittel = Math.round(b.w / 3), leiste = Math.round(b.h * .06);
  const grund = b.haeufigste(0, 0, b.w, b.h), knopf = b.anteil(i ? [0xfb, 0x8a, 0x40] : [0x9f, 0x47, 0x11], 30, 0, 0, b.w, b.h), uhr = b.kontrast(b.haeufigste(0, 0, drittel, leiste), 0, 0, drittel, leiste);
  let streifen = 0; while (streifen < b.h && !b.nah(b.at(Math.round(b.w * .08), streifen), [0xfb, 0x8a, 0x40], 30)) streifen++;   // oberste Zeile der App
  console.log(`· iPhone ${name}: Bild ${b.w}×${b.h}, Grund ${b.hex(grund)}, Knopf „Test starten“ ${(knopf * 100).toFixed(1)} % der Fläche, Uhrzeit ${uhr.toFixed(1)}:1, App beginnt bei ${(streifen / b.h * 100).toFixed(1)} % der Höhe`);
  assert.ok(b.nah(grund, i ? [0x1a, 0x17, 0x14] : [0xfd, 0xf6, 0xf0], um), name + ': Hintergrund stimmt nicht, App vermutlich nicht gestartet');
  assert.ok(knopf > .005, name + ': Knopf „Test starten“ fehlt');
  assert.ok(uhr >= 4.5, name + ': Uhrzeit kaum lesbar');
  assert.ok(streifen > leiste && streifen < b.h / 4, name + ': App liegt unter der Uhrzeit');
  console.log(`✓ iPhone ${name} in Ordnung`);
}
