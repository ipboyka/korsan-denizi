/* Ara ekranların sahneleri (ara.js): ödül sandığı, ilan panosu, joker masası, diplomasi masası, sisli deniz. Sahne biçimi: giris.js. Yalnız sakin sahne (fon) var; insanlar seçim yaparken döner durur.
   F.sec: bakılan seçenek (0-2, yoksa -1), F.bitti: seçildi */
import * as C from '../cizimler.js';
import * as M from '../cizimler-mini.js';
import * as G from '../cizimler-giris.js';
import { gokCiz, dalga, dalgaY, sisKume } from '../manzara.js';
import { RENK, kar } from '../piksel.js';
import { koy, kutu, daire, duvar, isinlar, golge, sakla, mod, zip } from './film-ortak.js';
const { sin, cos, PI, round, floor, min, max, abs } = Math;
const mum = (g, x, y, t) => { daire(g, x, y - 20, 34 + sin(t * 9) * 2, 'rgba(255,190,90,.10)'); daire(g, x, y - 20, 20 + sin(t * 11) * 1.5, 'rgba(255,205,110,.16)'); for (const [n, c] of [[1, '#2a1620'], [0, '#c9822a']]) kutu(g, x - 10 - n, y + 6 - n, 20 + 2 * n, 4 + 2 * n, c); kutu(g, x - 6, y - 13, 12, 20, '#2a1620'); kutu(g, x - 5, y - 12, 10, 19, '#fbf1da'); kutu(g, x + 1, y - 12, 4, 19, '#dcc398'); kutu(g, x - 5, y - 6, 2, 7, '#fffaf0'); const f = round(sin(t * 13) * 1.2); kutu(g, x - 1, y - 16, 2, 4, '#2a1620'); daire(g, x, y - 20, 4, '#ff9130'); kutu(g, x - 2 + f, y - 27, 4, 6, '#ff9130'); daire(g, x, y - 19, 2.6, '#ffd54a'); kutu(g, x - 1 + (f >> 1), y - 24, 2, 5, '#fff6c2'); };
const fener = (g, x, h, t, k) => { const X = x + sin(t * 1.6 + k) * 5, y = round(h * .1); for (let i = 0; i < y; i++) kutu(g, x + (X - x) * i / y, i, 1, 1, '#2a1620'); daire(g, X, y + 8, 30, 'rgba(255,213,74,.10)'); daire(g, X, y + 8, 17, 'rgba(255,213,74,.18)'); kutu(g, X - 6, y, 13, 17, '#2a1620'); kutu(g, X - 4, y + 3, 9, 11, '#ffd54a'); kutu(g, X - 2, y + 5, 5, 7, '#fff6c2'); };
const kose = [[-.42, -.36, .5], [.41, -.33, -.4], [-.4, .4, -.7], [.42, .38, .3]];
export const FILM3 = {
  'ara-odul': { kareler: [], fon: { olcu: [180, 290], ciz(g, z, { w, h, cx, t }) {
    duvar(g, w, h, .5, .8); const y = round(h * .84); isinlar(g, cx, y - 26, 30, h * .75, 18, t * .22, 'rgba(255,213,74,.2)', 4); for (const x of [-1, 1]) { koy(g, G.ficiNo(6), cx + x * min(w * .42, 92), y - 6, 1); }
    kutu(g, 0, y + 30, w, h, '#35201c'); for (let i = y + 30; i < h; i += 9) kutu(g, 0, i, w, 1, '#55291b'); for (let i = 0; i < 34; i++) { const a = (kar(i, 1, 4) - .5) * 2, x = cx + a * 82, yy = y + 42 - (1 - abs(a)) * 20 * kar(i, 2, 4) + kar(i, 3, 4) * 8; koy(g, G.sikke(), x, yy); } golge(g, cx, y + 44, 56); koy(g, C.sandik(2), cx, y, 3);
    for (let i = 0; i < 10; i++) { const q = mod(t * .55 + i / 10, 1), a = (kar(i, floor(t * .55 + i / 10), 5) - .5) * 2; koy(g, G.sikke(), cx + a * 64 * q, y - 18 - zip(q) * 62 + q * 34); } ['gemi', 'kesif', 'kalkan', 'atis'].map((j, i) => [j, i / 4 * 2 * PI + t * .8]).sort((a, b) => sin(a[1]) - sin(b[1])).forEach(([j, a]) => { const on = sin(a) > 0; g.globalAlpha = on ? 1 : .55; koy(g, C.simge(j), cx + cos(a) * 60, y - 70 + sin(a) * 13, on ? 2 : 1); g.globalAlpha = 1; });
  } } },
  'ara-oyun': { kareler: [], fon: { olcu: [180, 290], ciz(g, z, { w, h, cx, t, renk, sec = -1, bitti }) {
    duvar(g, w, h, .5, .42); fener(g, cx - min(w * .42, 96), h, t, 0); fener(g, cx + min(w * .42, 96), h, t, 2); const n = Math.ceil(w / 15); for (let i = 0; i < n; i++) { const x = i * 15, y = round(4 + sin((x / w) * PI) * 13 + sin(t * 2 + i) * .8), r = RENK[i % 8]; for (let j = 0; j < 9; j++) kutu(g, x + 2 + j * .6, y + j, max(1, 11 - j * 1.2), 1, '#' + (j < 2 ? r.acik : r.ana)); kutu(g, x, y - 1, 15, 1, '#2a1620'); }
    const bx = sec < 0 ? [-1.6, 0, 1.6, 0][floor(t * 1.3) % 4] : (sec - 1) * 1.8, c = G.yuz(renk, bitti ? 'acik' : t % 2.9 < .13 ? 'kapali' : 'acik', bx, bitti ? 0 : -1.6, bitti ? 'sirit' : floor(t * .9) % 4 === 3 ? 'sik' : 'kapali', 1.9); koy(g, c, cx, h - c.height / 2 + 8 + round(sin(t * 2.6) * 1.5) - (bitti ? abs(round(sin(t * 7) * 4)) : 0));
  } } },
  'ara-joker': { kareler: [], fon: { olcu: [180, 290], ciz(g, z, { w, h, cx, t }) {
    G.masaCiz(g, t, w, h, .34); koy(g, G.masaHarita(min(170, w - 14), 224), cx, h * .54); kose.forEach(([x, y, a], i) => { for (let k = 0; k < 2; k++) koy(g, M.kartArka(), cx + x * min(w, 220) * (y < 0 && w < 220 ? 1.3 : 1) + k * 9 * (y < 0 && x > 0 && w < 220 ? -1 : 1), h * (.5 + y) + k * 5, 1, a + k * .28); });      // dar ekranda üst kartlar kenara çekilir, başlık boş tahtaya gelir for (const [x, y] of [[-.2, .43], [-.13, .46], [.24, -.41], [.17, -.44], [.29, .45]]) koy(g, G.sikke(), cx + x * min(w, 220), h * (.5 + y)); mum(g, cx - min(w * .4, 90), h * .5, t); mum(g, cx + min(w * .4, 90), h * .56, t + 3); kutu(g, 0, 0, w, h, 'rgba(30,14,10,.14)');
  } } },
  'ara-mektup': { kareler: [], fon: { olcu: [180, 290], ciz(g, z, { w, h, cx, t }) {
    G.masaCiz(g, t, w, h, .34); const W = min(168, w - 18), H = 226, x0 = round(cx - W / 2), y0 = round(h * .54 - H / 2); koy(g, G.masaHarita(W, H), cx, h * .54); [5, 1, 4, 3, 2].forEach((r, i) => koy(g, C.mektup(r), cx + [-.36, .37, -.33, .36, -.05][i] * min(w, 230) + sin(t * .7 + i * 2) * 3, h * (.5 + [-.4, -.36, .38, .41, .44][i]) + cos(t * .6 + i) * 2, 1, [-.3, .25, .2, -.35, .1][i]));
    const u = mod(t * .16, 1.25), n = 7; for (let i = 0; i < n; i++) { const q = min(1, max(0, u * n - i)), b = (W - 60) * (i === n - 1 ? .5 : .8 + kar(i, 1, 3) * .2) * q; for (let x = 0; x < b; x += 2) kutu(g, x0 + 30 + x, y0 + 60 + i * 15 + round(sin(x * .9 + i) * 1.4), 2, 1, '#8a5a34'); } if (u < 1) { const i = min(n - 1, floor(u * n)), q = u * n - i, x = x0 + 30 + (W - 60) * .85 * q, y = y0 + 60 + i * 15 + sin(t * 24) * 1.5; for (let j = 0; j < 40; j++) { const e = sin(min(1, j / 36 + .05) * PI) * 5; kutu(g, x + j * .62 - e * .5, y - j * .95 - e * .5, max(1, e), max(1, e * .8), j < 7 ? '#2a1620' : j % 3 ? '#fffaf0' : '#dcc398'); } }
    mum(g, cx + min(w * .4, 88), h * .52, t); kutu(g, 0, 0, w, h, 'rgba(30,14,10,.14)');
  } } },
  'ara-sis': { kareler: [], fon: { olcu: [180, 290], ciz(g, z, { w, h, cx, t, renk, rk2 }) {
    const uf = round(h * .4); gokCiz(g, t, w, h, 'gece', uf); const f = floor(t * 5) % 4, gemi = (r, x, y, s, a, boy) => { const c = C.yanGemiC(r, 0, f, 0, boy), P = C.PROFIL[boy]; g.globalAlpha = a; g.drawImage(c, round(x) - P.orta, round(dalgaY(t, x, y, s)) - P.su + 3); g.globalAlpha = 1; }, git = (hz, k) => mod(t * hz + k, w + 140) - 70, sis = (y, n, hz, a) => { g.globalAlpha = a; for (let i = 0; i < n; i++) g.drawImage(sisKume('gece', i % 5), round(mod(i * 74 + t * hz, w + 130) - 120), round(y + sin(t * .5 + i * 2) * 5)); g.globalAlpha = 1; };
    dalga(g, t, { y: uf, w, alt: h, sira: 0, tur: 'gece' }); gemi((renk + 3) % 8, git(5, 30), uf + 13, 0, .55, 1); sis(uf - 30, 5, 5, .5); dalga(g, t, { y: uf + 20, w, alt: h, sira: 1, tur: 'gece' }); gemi(rk2, git(7, 150), uf + 48, 1, .7, 2); sis(uf + 6, 5, -8, .5); dalga(g, t, { y: uf + 52, w, alt: h, sira: 2, tur: 'gece' }); gemi(renk, git(9, 90), uf + 104, 2, .85, 3); dalga(g, t, { y: uf + 106, w, alt: h, sira: 3, tur: 'gece' }); sis(uf + 66, 6, 12, .5); sis(h - 52, 6, -14, .7);
  } } }
};
