/* Giriş filmleri 1: gemi yarışı, matematik, sayı, refleks. Sahne biçimi: giris.js */
import * as C from '../cizimler.js';
import * as M from '../cizimler-mini.js';
import * as G from '../cizimler-giris.js';
import { gok, gokCiz, dalga } from '../manzara.js';
import { K, Yuzey, kar, rk } from '../piksel.js';
import { soruUret } from '../mini-kural.js';
import { koy, kutu, daire, sars, bulutlar, egikDeniz, zemin, kupeste, duvar, kol, damla, isinlar, hizCizgi, pat, duman, durbun, golge, gece, yagmur, simsekCiz, sakla, dil, yum, zip, ara, mod } from './film-ortak.js';
import { ses } from '../ses.js';
const { sin, cos, PI, round, floor, abs, max, min } = Math;
export const FILM1 = {
  /* 3: dümen kırılır · 2: iki kalyon başa baş · 1: çıkış çizgisi */
  gemiyarisi: (() => {
    const yanyana = { olcu: [170, 260], ses: [[.08, () => ses.ruzgar()], [.55, () => ses.su()]], ciz(g, z, { w, h, cx, t, renk, rk2 }) {
      const uf = round(h * .42), f = floor(t * 12) % 4, u = min(z, 1.05); g.drawImage(gok(w, uf + 4, 'gunduz'), 0, 0); bulutlar(g, t, w, uf, 60);
      for (let i = 0; i < 3; i++) { const x = mod(i * 150 - t * 85, w + 190) - 95; g.fillStyle = i % 2 ? '#5f9a43' : '#4f8a3b'; for (let j = -38; j < 38; j++) { const y = round((8 + i * 3) * (1 - (j / 38) ** 2) + kar(j >> 2, i, 4) * 3); g.fillRect(round(x) + j, uf - y, 1, y + 2); } }
      const gemi = (x, y, r) => { const c = C.yanGemiC(r, 0, f, 0); g.save(); g.translate(round(x), round(y)); g.rotate(sin(t * 5 + r) * .035 - .03); g.drawImage(c, -38, -63); g.restore(); for (let i = 0; i < 16; i++) { const q = mod(t * 2.4 + i / 16, 1); kutu(g, x + 40 - q * 46 + kar(i, 1, 3) * 7, y - 2 - zip(q * .9) * (9 + kar(i, 2, 3) * 9), 2 + (i % 2), 2, i % 3 ? '#eafaf5' : '#a5dfe2'); } };
      dalga(g, t * 3.4, { y: uf, w, alt: h, sira: 0, tur: 'gunduz' }); gemi(cx + 24 - u * 34, uf + 32 + sin(t * 6) * 1.4, rk2); dalga(g, t * 4, { y: uf + 32, w, alt: h, sira: 1, tur: 'gunduz' }); gemi(cx - 44 + u * 62, uf + 88 + sin(t * 6 + 2) * 2, renk); dalga(g, t * 4.4, { y: uf + 90, w, alt: h, sira: 2, tur: 'gunduz' }); dalga(g, t * 5, { y: uf + 128, w, alt: h, sira: 3, tur: 'gunduz' }); hizCizgi(g, t, w, h, 18);
    } };
    return { fon: { ...yanyana, ciz: (g, z, F) => yanyana.ciz(g, .55 + sin(z * .7) * .35, F) }, kareler: [
      { olcu: [160, 250], ses: [[.1, () => ses.catirti()], [.6, () => ses.su()]], ciz(g, z, { w, h, cx, t, renk }) {
        const d = sin(z * 5.4) * 1.6, yd = round(h * .66), Y = round(h * .63), f = mod(round(d / (PI / 4) * 8), 8); egikDeniz(g, t, w, h, round(h * .36), sin(z * 5.4 - .5) * .15); g.drawImage(zemin(w, h, yd), 0, yd); kupeste(g, w, yd); kutu(g, cx - 8, Y, 16, h, '#2a1620'); kutu(g, cx - 7, Y, 14, h, '#86452a'); kutu(g, cx - 7, Y, 3, h, '#eeb562'); g.drawImage(G.dumenB(f), cx - 61, Y - 61);
        for (const y of [-1, 1]) { const a = (y < 0 ? PI - .34 : .34) + d * .42, ex = cx + cos(a) * 52, ey = Y + sin(a) * 52; kol(g, cx + y * 76, h + 30, ex + y * 6, ey + 15, renk); koy(g, G.elTut(renk), ex, ey); }
      } }, yanyana,
      { olcu: [180, 290], ses: [[.5, () => ses.atis()], [.56, () => ses.davul()]], ciz(g, z, { w, h, cx, t, renk, rk2 }) {
        const P = sakla('parkur', () => soruUret('gemiyarisi', 7)), e = max(0, z - .5), yol = e * e * 330 + 4, by = round(h * .7), Y = p => by - (p - yol), parca = i => sakla('ky' + w + '.' + i, () => M.kiyi(P, w, i)); kutu(g, 0, 0, w, h, '#2b7ea9'); const N = 6 * C.T, dk = C.su(floor(t * 7) % 12); for (let y = mod(round(yol), N) - N; y < h; y += N) for (let x = -mod(cx, N); x < w; x += N) g.drawImage(dk, x, y);
        const y = P.yari(0); g.drawImage(M.damali(round(y * 2), 0), round(cx - y), round(Y(16)) - 6); [renk, rk2, (rk2 + 2) % 8, (renk + 5) % 8].slice(0, 4).forEach((r, i) => { const x = cx + (i - 1.5) * 26, p = yol * (i ? .82 + (i * 7 % 3) * .07 : 1) - (i % 2) * 9 - 12, c = M.gemiDon(2, r, 0), n = c.c.width >> 1, yy = round(Y(p)); for (let k = 1; k < 8 && e; k++) { g.fillStyle = `rgba(234,250,245,${.7 - k * .08})`; g.fillRect(round(x - 3 - k * 1.6), yy + 17 + k * 4, 3, 2); g.fillRect(round(x + 1 + k * 1.6), yy + 17 + k * 4, 3, 2); } g.drawImage(c.golge, round(x) - n + 2, yy - n + 2); g.drawImage(c.c, round(x) - n, yy - n); });
        for (let i = -3; i < 6; i++) if (Y(i * M.KIYI) > 0 && Y((i + 1) * M.KIYI) < h) g.drawImage(parca(i), 0, round(Y((i + 1) * M.KIYI))); const bx = cx + y + 14, by2 = Y(30) - 6, kal = z < .5 ? 0 : 1; koy(g, C.sancak(renk), min(bx, w - 14), by2 - (kal ? -6 : 18) + sin(t * 9), 1, kal ? 1.2 : -.2); pat(g, max(cx - y - 12, 14), by2, z - .5, .9);
      } } ] };
  })(),

  /* 3: tebeşir soruyu yazar · 2: kaptan düşünür · 1: sorular art arda çözülür */
  matematik: (() => {
    const tahta = (g, w, h, silik) => g.drawImage(sakla(['th', w, h, silik].join(), () => { const s = new Yuzey(w, h), A = rk('24533a'), B = rk('2b5f44'), D = rk('1d4530'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = Math.sin((x * .8 + y * .35) * .09) * .3 + kar(x >> 2, y >> 2, 3) * .5; s.p(x, y, n > .5 ? B : n < .02 ? D : A); } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = min(x, y, w - 1 - x, h - 1 - y); if (e < 7) s.p(x, y, e === 6 ? K.cizgi : e === 0 ? K.ahsapK : e < 3 ? K.kupeste : K.ahsapA); } const c = s.tuval(), g = c.getContext('2d'); if (silik) { g.globalAlpha = .3; const L = ['9x7=63', '48+15', '6x8', '91-27', '12x4', '7+35', '56-8', '3x9=27', '64+19', '8x6', '70-13', '5x12']; for (let i = 0, y = 16; y < h - 30; y += 27, i++) for (let j = 0, x = 14 + (i * 37) % 40; x < w - 50; x += 98, j++) g.drawImage(G.yaziR(L[(i * 5 + j * 7) % L.length], 2, i % 3 ? 'fffaf0' : 'ffe58a'), x, y); } return c; }), 0, 0);
    const toz = (g, t, w, h, x, y, n = 14) => { for (let i = 0; i < n; i++) { const q = mod(t * .8 + i / n, 1); kutu(g, x + (kar(i, 1, 2) - .5) * 26, y + q * q * h * .5, 1 + i % 2, 1, `rgba(255,250,240,${(.8 - q * .8).toFixed(2)})`); } };
    return { fon: { olcu: [180, 280], ciz(g, z, { w, h, t }) { tahta(g, w, h, 1); for (let i = 0; i < 26; i++) { const q = mod(t * .07 + i / 26, 1); kutu(g, kar(i, 3, 2) * w + sin(t + i) * 4, q * h, 1, 1, 'rgba(255,250,240,.5)'); } } }, kareler: [
      { olcu: [152, 240], ses: [[.05, () => ses.tebesir()], [.28, () => ses.tebesir()], [.48, () => ses.tebesir()], [.68, () => ses.davul()]], ciz(g, z, { w, h, cx, t, renk }) {
        tahta(g, w, h, 0); const T = G.yaziR('7x8=', 5), q = dil(z, .04, .62), x0 = round(cx - T.width / 2), y = round(h * .4), k = round(T.width * q); if (k) g.drawImage(T, 0, 0, k, T.height, x0, y, k, T.height); if (z > .68) { const b = z < .74 ? 13 : z < .8 ? 8 : 10; koy(g, G.yaziR('?', b, 'ffe58a'), cx, y + 88); if (z < .82) isinlar(g, cx, y + 88, 40, 62, 10, .3, '#ffe58a', 2); }
        const ex = q < 1 ? x0 + k : ara(x0 + T.width, w + 40, dil(z, .62, .8)), ey = y + 18 + sin(z * 40) * 13 * (q < 1); toz(g, t, w, h, min(ex, w - 20), ey + 6); const uz = (h + 34 - ey) / .581; kol(g, ex + uz * .814, ey + uz * .581, ex + 26, ey + 18, renk, 21); g.save(); g.translate(round(ex), round(ey)); g.rotate(.62); g.scale(-1, 1); g.drawImage(G.yumruk(renk, 'tebesir'), 40, 0, 38, 30, -36, -3, 38, 30); g.restore();
      } },
      { olcu: [150, 236], ses: [[.3, () => ses.tik()], [.62, () => ses.tik()]], ciz(g, z, { w, h, cx, t, renk }) {
        duvar(g, w, h, .5, .6); const by = z < .34 ? -1.6 : z < .67 ? 1.6 : 0, c = G.yuz(renk, 'acik', by, -1.4, 'sik', 2.1), y = round(h - c.height / 2 + 4), L = ['7', 'x', '9', '+', '3', '=', '?', '-']; L.forEach((m, i) => { const a = i / L.length * 2 * PI + z * 3.4, arka = sin(a) < 0; if (!arka) return; koy(g, G.yaziR(m, 3, ['ffe58a', '9beae6', 'fffaf0', 'ffbfd8'][i % 4], 'damga'), cx + cos(a) * min(w * .4, 80), y - 84 + sin(a) * 26); }); koy(g, c, cx, y + sin(t * 5)); L.forEach((m, i) => { const a = i / L.length * 2 * PI + z * 3.4; if (sin(a) < 0) return; koy(g, G.yaziR(m, 4, ['ffe58a', '9beae6', 'fffaf0', 'ffbfd8'][i % 4], 'damga'), cx + cos(a) * min(w * .42, 86), y - 80 + sin(a) * 26); }); damla(g, cx + 38, y - 36 + yum(dil(z, .1, .8)) * 56); if (z > .5) damla(g, cx - 41, y - 30 + dil(z, .5, 1) * 46);
      } },
      { olcu: [152, 240], ses: [[.06, () => ses.muhur()], [.18, () => ses.dogru(1)], [.36, () => ses.muhur()], [.48, () => ses.dogru(3)], [.66, () => ses.muhur()], [.78, () => ses.dogru(6)]], ciz(g, z, { w, h, cx, t }) {
        duvar(g, w, h, .5, .55); [['6x7', '42'], ['9+8', '17'], ['15-7', '8']].forEach(([s, v], i) => { const u = z - .06 - i * .3; if (u < -.06) return; const q = dil(u, -.06, .02), y = h * (.36 + i * .2), x = cx + (i % 2 ? 1 : -1) * (1 - q) * w; sars(g, t, u > 0 && u < .1 ? 1 - u * 10 : 0, 2); kutu(g, x - 70, y - 20, 140, 40, '#2a1620'); kutu(g, x - 69, y - 19, 138, 38, '#a95e34'); kutu(g, x - 69, y - 19, 138, 3, '#eeb562'); kutu(g, x - 69, y + 15, 138, 4, '#86452a'); for (const a of [-64, 61]) kutu(g, x + a, y - 1, 3, 3, '#f9c74c'); g.drawImage(G.yaziR(s + '=', 3, 'fff6e2', 'damga'), round(x - 62), round(y - 11)); if (u > .1) { const b = u < .16 ? 5 : 3, c = G.yaziR(v, b, 'ffe58a', 'damga'); koy(g, c, x + 30, y); koy(g, C.simge('tik'), x + 56, y, u < .16 ? 2 : 1); } });
      } } ] };
  })(),

  /* 3: ambarda numaralı fıçılar · 2: parmak sırayla dokunur · 1: yirmi beş kare art arda yanar */
  sayi: (() => {
    const ambar = { olcu: [170, 260], ses: [[.1, () => ses.top()], [.4, () => ses.top()], [.7, () => ses.top()]], ciz(g, z, { w, h, cx, t }) {
      duvar(g, w, h, .5 + sin(t * 1.4) * 0, .4); for (let x = mod(-t * 30, 64) - 64; x < w + 20; x += 64) { kutu(g, x, 0, 9, h, '#35201c'); kutu(g, x + 1, 0, 2, h, '#86452a'); } const lx = cx + sin(t * 2.2) * 9; kutu(g, (cx + lx) / 2, 0, 1, h * .2, '#2a1620'); daire(g, lx, h * .22, 26, 'rgba(255,213,74,.12)'); daire(g, lx, h * .22, 15, 'rgba(255,213,74,.22)'); kutu(g, lx - 6, h * .2, 13, 15, '#2a1620'); kutu(g, lx - 5, h * .2 + 2, 11, 11, '#ffd54a'); kutu(g, lx - 3, h * .2 + 4, 7, 7, '#fff6c2');
      const sira = (y, b, hiz, L) => { const a = 44 * b; const u = L.length * a; L.forEach((n, i) => { const x = mod(i * a - t * hiz, u) - a; if (x < w + a) { golge(g, x + 19 * b, y + 1, 15 * b); g.drawImage(G.ficiNo(n), round(x), round(y - 47 * b), 38 * b, 48 * b); } }); }; kutu(g, 0, h * .6, w, h, 'rgba(20,10,16,.35)'); sira(h * .62, 1, 40, [14, 3, 20, 8, 17, 5, 13, 11, 2, 19, 7, 15]); kutu(g, 0, h * .84, w, h, '#35201c'); for (let y = h * .84; y < h; y += 9) kutu(g, 0, y, w, 1, '#55291b'); sira(h * .92, 2, 112, [9, 4, 12, 13, 1, 18, 6, 16]);
    } };
    return { fon: ambar, kareler: [ambar,
      { olcu: [146, 230], ses: [[.16, () => ses.dogru(1)], [.46, () => ses.dogru(3)], [.76, () => ses.dogru(5)]], ciz(g, z, { w, h, cx, t, renk }) {
        G.masaCiz(g, t, w, h); const L = [12, 1, 20, 8, 19, 3, 2, 15, 16], yer = n => { const i = L.indexOf(n); return [cx + (i % 3 - 1) * 42, h * .52 + (floor(i / 3) - 1) * 42]; }, zaman = [.16, .46, .76]; L.forEach(n => { const [x, y] = yer(n), u = z - (zaman[n - 1] ?? 9); koy(g, G.karo(n, u >= 0 ? 1 : 0), x, y, u >= 0 && u < .1 ? 1.4 : 1.2); if (u >= 0 && u < .16) isinlar(g, x, y, 22, 34, 8, .2, '#ffe58a', 2); });
        const D = [[cx + 10, h + 10], yer(1), yer(2), yer(3)], i = z < .16 ? 0 : z < .46 ? 1 : 2, q = yum(dil(z, i ? zaman[i - 1] + .05 : 0, zaman[i])), a = D[i], b = D[i + 1], bas = zaman.some(k => abs(z - k) < .05); g.drawImage(G.isaretEl(renk), round(ara(a[0], b[0], q)) - 11, round(ara(a[1], b[1], q) + (bas ? 0 : 7)));
      } },
      { olcu: [156, 246], ses: [0, .12, .24, .36, .48, .6, .72].map((s, i) => [s, () => ses.dogru(i)]).concat([[.8, () => ses.basla()]]), ciz(g, z, { w, h, cx, t }) {
        G.masaCiz(g, t, w, h, .3); const L = sakla('dizi', () => soruUret('sayi', 5).dizi), n = z * 25; L.forEach((v, i) => { const x = cx + (i % 5 - 2) * 30, y = h * .54 + (floor(i / 5) - 1.5) * 30, u = n - v; koy(g, G.karo(v, u > 0 ? 1 : 0), x, y + (u > 0 && u < 2 ? -4 : 0)); if (u > 0 && u < 2) { g.fillStyle = 'rgba(255,250,214,.6)'; g.fillRect(round(x) - 14, round(y) - 18, 28, 28); } }); if (z > .8) { kutu(g, 0, 0, w, h, 'rgba(20,14,30,.45)'); koy(g, G.karo(20, 2), cx, h * .54, z < .86 ? 5 : 4); isinlar(g, cx, h * .54, 66, 110, 14, z * 2, '#ffe58a', 3); }
      } } ] };
  })(),

  /* 3: fitil yanar · 2: gözler kısılır · 1: namlu sana bakar */
  refleks: (() => {
    const fitil = (g, z, { w, h, cx, t }, son = 1) => {
      const uf = round(h * .34), yd = round(h * .44); gokCiz(g, t, w, h, 'aksam', uf); dalga(g, t, { y: uf, w, alt: h, sira: 0, tur: 'aksam' }); dalga(g, t, { y: uf + 10, w, alt: h, sira: 1, tur: 'aksam' }); g.drawImage(zemin(w, h, yd), 0, yd); kupeste(g, w, yd); const tx = cx + 26, ty = h * .6; golge(g, tx, ty + 36, 52); koy(g, C.top(), tx, ty, 2);
      const X = q => cx - 62 + sin(q * 8.2) * 21 + q * 30, Y = q => h * .97 - q * (h * .97 - ty - 4), n = 90, k = z * n * son; for (let i = 0; i < n; i++) { const q = i / n, y = i < k; kutu(g, X(q) - 2, Y(q) - 1, 5, 4, '#2a1620'); kutu(g, X(q) - 1, Y(q), 3, 2, y ? '#3d3846' : i % 4 < 2 ? '#f6dd9f' : '#b98d52'); } const q = min(1, k / n), x = X(q), y = Y(q); duman(g, x, y - 5, z * 2 + .5, 5, 15); daire(g, x, y, 10 + sin(t * 40) * 2, 'rgba(255,145,48,.35)'); daire(g, x, y, 5, '#ffd54a'); daire(g, x, y, 2.6, '#fff6c2'); for (let i = 0; i < 14; i++) { const a = kar(i, floor(t * 22), 1) * 2 * PI, r = 4 + kar(i, floor(t * 22), 2) * 14; kutu(g, x + cos(a) * r, y + sin(a) * r, 2, 2, i % 3 ? '#ffd54a' : '#fff6c2'); }
    };
    return { fon: { olcu: [170, 260], ciz: (g, z, F) => fitil(g, mod(z * .16, 1), F, .82) }, kareler: [
      { olcu: [160, 246], ses: [[0, () => ses.fitil(.95)]], ciz: (g, z, F) => fitil(g, z, F, .98) },
      { olcu: [150, 238], ses: [[.05, () => ses.kalp()], [.42, () => ses.kalp()], [.75, () => ses.kalp()]], ciz(g, z, { w, h, cx, t, renk }) {
        kutu(g, 0, 0, w, h, '#4b2d68'); isinlar(g, cx, h * .5, 60, max(w, h), 22, t * .3, '#7d3a74', 5); const i = z < .36 ? 0 : z < .7 ? 1 : 2, b = [2.6, 3.1, 3.7][i], c = G.yuz(renk, i ? 'kisik' : 'acik', i ? 0 : z < .18 ? -1.5 : 1.5, 0, i ? 'sik' : 'kapali', b), titre = i > 1 ? round(sin(t * 70)) : 0; g.drawImage(c, round(cx - c.width / 2) + titre, round(h * .53 - G.YUZ.goz * b)); damla(g, cx + 13 * b, h * .53 - 6 * b + z * z * 90);
        const n = round(h * .07 + i * h * .03); kutu(g, 0, 0, w, n, '#140e1e'); kutu(g, 0, h - n, w, n, '#140e1e');
      } },
      { olcu: [150, 236], ses: [[.05, () => ses.tetik()], [.5, () => ses.fitil(.5)]], ciz(g, z, { w, h, cx, t, renk }) {
        gokCiz(g, t, w, h, 'aksam', round(h * .3)); kutu(g, 0, h * .3, w, h, '#55291b'); for (let y = h * .3, i = 0; y < h; y += 15, i++) { kutu(g, 0, y, w, 14, i % 2 ? '#6b3322' : '#743a27'); kutu(g, 0, y, w, 1, '#8f4e2b'); for (let x = (i * 47) % 80; x < w; x += 80) kutu(g, x, y, 1, 14, '#35201c'); } const y = h * .56, b = z < .1 ? .8 : 1, k = z < .45 ? 0 : min(5, floor((z - .45) * 10)); kutu(g, cx - 78, y - 78, 156, 156, '#2a1620'); kutu(g, cx - 74, y - 74, 148, 148, '#35201c'); sars(g, t, z > .5 ? z : .2, 2); koy(g, G.topAgzi(k), cx, y, b); if (k > 2) { daire(g, cx, y, 62 + sin(t * 30) * 4, 'rgba(255,145,48,.16)'); } const q = yum(dil(z, .05, .45)); if (z < .62) { const ex = ara(-30, cx - 32, q), ey = ara(h * .2, y - 74, q); g.drawImage(G.yumruk(renk, 'mesale'), round(ex - 66), round(ey - 15)); koy(g, C.yangin(floor(t * 13) % C.YAN), ex + 1, ey - 24, 1); }
      } } ] };
  })()
};
