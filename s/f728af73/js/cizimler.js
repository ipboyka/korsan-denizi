/* Oyunun bütün çizimleri (bir deniz karesi 24 × 24 piksel). Her şey ilk istendiğinde üretilir ve saklanır. */
import { K, RENK, rk, kar, doku, bayer, koyult, karis, saydam, Yuzey, kabuk, resim } from './piksel.js';
export const T = 24;
const sakla = f => { const m = new Map(); return (...a) => { const k = a.join('|'); if (!m.has(k)) m.set(k, f(...a)); return m.get(k); }; };

export const ISARET = {
  kurukafa: [' ##### ', '#######', '#..#..#', '#..#..#', '###.###', ' ##### '], kilic: ['#     #', '##   ##', ' ## ## ', '  ###  ', ' ## ## ', '##   ##'],
  dis: ['  ###  ', ' ##### ', '### ###', '##   ##', '### ###', ' ##### '], capa: ['  ###  ', '  # #  ', '   #   ', '#  #  #', '## # ##', ' ##### '],
  ahtapot: ['  ###  ', ' ##### ', ' # # # ', ' ##### ', '# # # #', '# # # #'], bomba: ['    ## ', '   #   ', ' ####  ', '###### ', '###### ', ' ####  '],
  inci: [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '], hayalet: ['  ###  ', ' ##### ', '#  #  #', '#######', '#######', '# # # #']
};

/* ==== TEPEDEN GEMİLER ==== */
const TIP = {
  3: { boy: 3, bas: .16, son: .06, en: .78, burun: 1.0, kic: .6, kicEn: .78, kosk: .62, bocurgat: .44, toplar: [1.08, 1.42, 1.76, 2.1], ambar: 1.93, yelken: [{ v: 1.02, en: .82, der: .36 }, { v: 1.72, en: 1.0, der: .48, amblem: 1 }, { v: 2.36, en: .74, der: .32 }], bayrak: 2.8 },
  2: { boy: 2, bas: .14, son: .06, en: .66, burun: .8, kic: .46, kicEn: .78, kosk: .42, toplar: [.86, 1.2], ambar: 1.12, yelken: [{ v: .92, en: .86, der: .4, serit: 1 }, { v: 1.52, en: .7, der: .32, serit: 1 }], bayrak: 1.84 },
  1: { boy: 1, bas: .07, son: .06, en: .52, burun: .6, kic: .36, kicEn: .66, toplar: [], oturak: [.3, .72, .84], kurek: .66, yelken: [{ v: .6, en: .6, der: .27, serit: 1 }], bayrak: 0 }
};
export const PAY = 6;                                                  // gemi resminin kare dışına taşma payı
function gemiYuzey(boy, renk) {
  const g = TIP[boy], R = RENK[renk].p, P = PAY, W = T + 2 * P, H = boy * T + 2 * P, ox = P + T / 2, s = new Yuzey(W, H), m = new Uint8Array(W * H), yar = new Int16Array(H), son = boy - g.son, Y = v => P + Math.round(v * T);
  for (let y = 0; y < H; y++) {
    const v = (y + .5 - P) / T; if (v < g.bas || v > son) continue; const a = Math.min(1, (v - g.bas) / g.burun), b = Math.min(1, (son - v) / g.kic);
    yar[y] = Math.max(1, Math.round(g.en / 2 * T * (1 - (1 - a) ** 2.1) ** .64 * (g.kicEn + (1 - g.kicEn) * Math.sin(b * Math.PI / 2)))); for (let x = -yar[y]; x < yar[y]; x++) m[y * W + ox + x] = 1;
  }
  for (const v of g.toplar) for (const yan of [-1, 1]) for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const y = Y(v) + j; s.p(yan < 0 ? ox - yar[y] - 1 - i : ox + yar[y] + i, y, i === 2 ? K.cizgi : j ? K.demir : K.demirA); }
  s.kutu(ox - 1, Y(g.bas) - 3, 1, 4, K.ahsapK);
  const d = kabuk(m, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = d[y * W + x]; if (!n) continue; const v = (y + .5 - P) / T, isik = x < ox || v < g.bas + .1; let c;
    if (n === 1) c = K.cizgi; else if (n === 2) c = isik ? K.ahsapA : K.ahsapK; else if (n === 3) c = isik ? K.kupeste : K.kupesteK;
    else { const kosk = g.kosk && v > son - g.kosk, [A, O, D] = kosk ? [K.koskA, K.kosk, K.koskK] : [K.guverteA, K.guverte, K.guverteK], k = (x - ox + 601) % 3; c = !k ? D : (x + y * 3) % 17 === 0 ? A : v < g.bas + .5 && boy > 1 ? A : O; }
    s.p(x, y, c);
  }
  const kor = v => { const y = Y(v); for (let x = 0; x < W; x++) if (d[y * W + x] > 3) { s.p(x, y, K.kupeste); s.p(x, y + 1, K.ahsapK); } }; if (g.kosk) kor(son - g.kosk);
  if (g.bocurgat) { s.daire(ox, Y(g.bocurgat), 1.5, K.ahsapK); }
  for (const v of g.oturak || []) { const y = Y(v); for (let x = 0; x < W; x++) if (d[y * W + x] >= 3) s.p(x, y, K.kupeste); }
  if (g.kurek) for (const yan of [-1, 1]) { const y = Y(g.kurek), x = yan < 0 ? ox - yar[y] : ox + yar[y] - 1; s.cizgi(x, y, x + yan * 5, y + 4, K.ahsapK); s.cizgi(x + yan * 4, y + 3, x + yan * 6, y + 5, K.kupeste, 2); }
  if (g.ambar) { const y = Y(g.ambar); s.kutu(ox - 2, y - 2, 4, 4, K.ahsapK); s.kutu(ox - 1, y - 1, 2, 2, K.ambar); }
  if (g.kosk) s.kutu(ox - 1, Y(son) - 2, 2, 2, K.altin);
  g.yelken.forEach((q, qi) => {
    const n = Math.round(q.en * T / 2), y0 = Y(q.v), ym = new Uint8Array(W * H), dis = [], ic = [];
    for (let x = -n; x < n; x++) { const k = 1 - ((x + .5) / n) ** 2, a = Math.max(2, Math.round(q.der * T * k ** .62)), b = Math.min(a - 2, Math.round(q.der * T * (q.amblem ? .3 : .38) * k ** .8)); dis.push(a); ic.push(b); for (let i = b + 1; i <= a; i++) ym[(y0 - i) * W + ox + x] = 1; }
    const yd = kabuk(ym, W, H);
    for (let y = 2; y < H; y++) for (let x = 2; x < W; x++) if (ym[(y - 2) * W + x - 2] || (y - 2 === y0 && Math.abs(x - 1.5 - ox) < n)) { const c = s.al(x, y); if (c) s.p(x, y, koyult(c, .66)); }
    for (let x = -n; x < n; x++) s.p(ox + x, y0, K.ahsap);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const z = yd[y * W + x]; if (!z) continue; if (z === 1) { s.p(x, y, K.yelkenC); continue; }
      const i = x - ox, a = ic[i + n], f = (y0 - y - a) / Math.max(1, dis[i + n] - a), sag = Math.max(0, (i + .5) / n); let ton = f - .4 * sag > .5 ? 0 : f - .3 * sag > .2 ? 1 : 2; if ((i + 400) % 4 === 0 && f < .7) ton++;
      s.p(x, y, q.serit && Math.floor((i + 301) / 3) % 2 ? [R.acik, R.ana, R.koyu, R.koyu][ton] : [K.yelkenA, K.yelken, K.yelkenK, K.yelkenKK][ton]);
    }
    if (q.amblem) s.desen(ox - 4, y0 - dis[n] + 1, ISARET[RENK[renk].isaret], K.siyah);
    s.daire(ox, y0 + .5, qi === 1 || g.yelken.length === 1 ? 2.1 : 1.8, K.cizgi); s.daire(ox, y0 + .5, 1.1, K.kupeste);
  });
  return s;
}
const golgeli = (s, a) => { const g = new Yuzey(s.w, s.h); for (let i = 0; i < s.d.length; i++) if (s.d[i]) g.d[i] = saydam(K.golge, a); return g.tuval(); };
const halka = s => [0, 1, 2].map(f => { const g = new Yuzey(s.w, s.h); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (!s.al(x, y) && (s.al(x - 1, y) || s.al(x + 1, y) || s.al(x, y - 1) || s.al(x, y + 1)) && kar(x >> 1, y >> 1, f + 50) > .34) g.p(x, y, saydam(K.kopuk, .72)); return g.tuval(); });
/* yon: 0 yukarı bakar, 1 sağa, 2 aşağı, 3 sola */
export const gemi = sakla((boy, renk, yon = 0) => { let s = gemiYuzey(boy, renk); for (let i = 0; i < yon; i++) s = s.don(); return { s, c: s.tuval(), golge: golgeli(s, .38), kopuk: halka(s), bayrak: TIP[boy].bayrak }; });
export const bayrak = sakla((renk, f) => {                              // gemi direğindeki dalgalanan bayrak
  const R = RENK[renk].p, w = 10, h = 6, s = new Yuzey(w + 2, h + 10); s.kutu(0, 1, 1, h + 8, K.ahsapK); s.p(0, 0, K.altin);
  for (let x = 0; x < w; x++) { const a = x / w * 5.4 - f * Math.PI / 2, dy = 1 + Math.round(Math.sin(a) * Math.min(1, x / w * 2)); for (let y = 0; y < h; y++) s.p(x + 1, y + dy, y === 0 || Math.cos(a) > .55 ? R.acik : y === h - 1 ? R.koyu : R.ana); }
  const dy = 1 + Math.round(Math.sin(2.7 - f * Math.PI / 2)); s.desen(3, dy + 1, [' ### ', '#.#.#', '#####', ' # # '], renk === 7 || renk === 2 ? K.siyah : K.kemik); return s.tuval();
});
export const sancak = sakla(renk => {                                  // büyük bayrak (kartlar, sıralama)
  const R = RENK[renk].p, s = new Yuzey(20, 16); s.kutu(1, 0, 2, 16, K.ahsapK); s.kutu(1, 0, 1, 16, K.ahsapA); s.kutu(1, 0, 2, 1, K.altin);
  for (let x = 0; x < 16; x++) { const dy = 2 + Math.round(Math.sin(x / 16 * 6.2 + .4) * 1); for (let y = 0; y < 11; y++) s.p(x + 3, y + dy, y === 0 ? R.acik : y > 9 || Math.cos(x / 16 * 6.2 + .4) < -.7 ? R.koyu : R.ana); } s.desen(7, 4, ISARET[RENK[renk].isaret], renk === 2 || renk === 7 || renk === 0 ? K.siyah : K.kemik); return s.cerceve(K.cizgi).tuval();
});

/* ==== DENİZ, ADA, KAYA, ENKAZ ==== */
export const su = sakla(f => {                                         // döşenen dalga dokusu, 12 kare
  const N = 6 * T, s = new Yuzey(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const n = doku(x / T, y / T * 1.5, 11, 6) * .6 + doku(x / T * 2, y / T * 3, 12, 12) * .4; if (n + (bayer(x, y) - .5) * .12 < .4) s.d[y * N + x] = 0x1a401505; else if (n + (bayer(x, y) - .5) * .1 > .66) s.d[y * N + x] = 0x1cffffe0; }
  for (let i = 0; i < 40; i++) {
    const p = (f / 12 + kar(i, 1, 9)) % 1; if (p > .72) continue; const gx = (i % 6 + kar(i, 2, 9)) * T, gy = ((i / 6 | 0) * .88 + kar(i, 3, 9) * .8) * T, g = Math.sin(p / .72 * Math.PI), w = Math.round(T * (.2 + .2 * kar(i, 4, 9)) * g), x0 = Math.round(gx + p * T * .18), y0 = Math.round(gy);
    for (let x = -w; x <= w; x++) { const y = y0 - Math.round(1.3 * (1 - (x / Math.max(1, w)) ** 2)), X = (x0 + x + 2 * N) % N; s.d[((y + N) % N) * N + X] = g > .55 ? 0x9cfffff0 : 0x55ffffe8; s.d[((y + 1 + N) % N) * N + X] = 0x2a401a08; }
  }
  return s.tuval();
});
export function palmiye(s, x, y, tohum) {
  s.daire(x + 3, y + 4, 8, (a, b) => s.al(a, b) ? koyult(s.al(a, b), .74) : 0); s.cizgi(x + 2, y + 7, x, y, K.ahsapK, 1);
  for (const kt of [1, 0]) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + kar(i, tohum, 3) * .5, u = 11 * (.8 + kar(i, tohum, 5) * .3); for (let j = 0; j <= u; j += .5) { const t = j / u, e = Math.max(.6, 1.5 * Math.sin(Math.min(1, t * 1.15 + .12) * Math.PI)) + (kt ? .8 : 0); s.daire(x + Math.cos(a) * j, y + Math.sin(a) * j * .92 + t * t * 1.2, e, kt ? K.yaprakK : Math.sin(a) < .1 && t > .35 ? K.yaprakA : K.yaprak); } }
  s.daire(x - 1, y, .9, K.ahsap); s.daire(x + 1, y + 1, .9, K.ahsap);
}
function kaya(s, x, y, r) { s.daire(x + r * .2, y + r * .25, r + .6, K.cizgi); s.daire(x, y, r + .9, K.cizgi); s.daire(x, y, r, K.tasK); s.daire(x - r * .14, y - r * .16, r * .82, K.tas); s.daire(x - r * .32, y - r * .36, Math.max(.8, r * .4), K.tasA); }
export const ada = sakla((rx, ry, tohum, agac, hazine, f) => {
  const W = Math.ceil(rx * 3 * T), H = Math.ceil(ry * 3 * T), s = new Yuzey(W, H), px = 1 / T / Math.min(rx, ry), rnd = i => kar(i, tohum, 77);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + .5 - W / 2) / T / rx, v = (y + .5 - H / 2) / T / ry, a = Math.atan2(v, u), e = Math.hypot(u, v) / (1 + .13 * Math.sin(2 * a + tohum) + .09 * Math.sin(3 * a + 2 * tohum) + .05 * Math.sin(5 * a + tohum)), n = doku(x / T * 3.2, y / T * 3.2, tohum), kop = 1.1 + .035 * Math.sin(f * Math.PI / 2) + (n - .5) * .08, o = .5 + (n - .5) * .16;
    if (e < o) s.p(x, y, e > o - px * 1.3 ? K.otKK : doku(x / T * 5, y / T * 5, tohum + 9) + (bayer(x, y) - .5) * .25 > .5 ? K.ot : K.otK); else if (e < .84) s.p(x, y, kar(x, y, tohum) > .955 ? K.kumK : K.kum); else if (e < .92) s.p(x, y, K.kumK); else if (e < .92 + px * 1.2) s.p(x, y, K.kumI);
    else if (Math.abs(e - kop) < px * .75 && kar(x, y, f + tohum) > .22) s.p(x, y, K.kopuk); else if (e < kop) s.p(x, y, saydam(K.sig, .62));
  }
  if (hazine) { const hx = W / 2 + rx * .55 * T, hy = H / 2 + ry * .28 * T; s.cizgi(hx - 3, hy - 3, hx + 3, hy + 3, K.kirmizi, 1); s.cizgi(hx + 3, hy - 3, hx - 3, hy + 3, K.kirmizi, 1); }
  for (let i = 0; i < agac; i++) palmiye(s, W / 2 + (rnd(i) - .5) * rx * .7 * T + (i - (agac - 1) / 2) * 11, H / 2 + (rnd(i + 5) - .5) * ry * .5 * T, tohum + i * 7);
  return s.tuval();
});
export const kayalar = sakla((tohum, f) => {
  const s = new Yuzey(T, T), L = [[.34, .4, .17], [.66, .56, .2], [.42, .74, .11]].map(([x, y, r]) => [(x + (kar(1, x * 9, tohum) - .5) * .12) * T, (y + (kar(2, y * 9, tohum) - .5) * .12) * T, r * T]);
  for (const [x, y, r] of L) s.daire(x + .5, y + 1, r * 1.42 + (f % 2) * .7, (a, b) => kar(a, b, f) > .3 ? K.kopukK : 0); for (const [x, y, r] of L) s.daire(x + .5, y + 1, r * 1.22, K.kopuk); for (const [x, y, r] of L) kaya(s, x, y, r * .92); return s.tuval();
});
export const enkaz = sakla(tohum => {
  const s = new Yuzey(T, T), r = i => kar(i, tohum, 4), t = (x, y, a, u, c) => { const dx = Math.cos(a) * u * 12, dy = Math.sin(a) * u * 12; s.cizgi(x * T - dx, y * T - dy, x * T + dx, y * T + dy, K.cizgi, 3); s.cizgi(x * T - dx, y * T - dy, x * T + dx, y * T + dy, c, 1); };
  if (tohum % 2) {
    t(.5, .58, -.5, .72, K.ahsap); const m = new Uint8Array(T * T);
    for (let y = 1; y < T - 1; y++) for (let x = 1; x < T - 1; x++) { const u = (x + .5) / T - .56, v = (y + .5) / T - .42, a = u * .86 + v * .5, b = v * .86 - u * .5; if (Math.abs(a) < .27 - Math.abs(b) * .3 + (doku(x / T * 9, y / T * 9, 5) - .5) * .12 && Math.abs(b) < .17 + Math.sin(a * 11) * .035 && Math.hypot(a - .1, b - .03) > .055) m[y * T + x] = 1; }
    kabuk(m, T, T).forEach((q, i) => { if (q) s.d[i] = q === 1 ? K.yelkenC : i / T < T * .4 ? K.yelken : K.yelkenK; }); t(.24, .78, .3, .24, K.ahsapA);
  } else { t(.36, .32, .35 + r(1) * .4, .5, K.ahsapA); t(.68, .56, -.75, .42, K.ahsap); t(.38, .74, -.1 + r(3) * .3, .36, K.kupesteK); s.daire(.27 * T, .54 * T, 3.2, K.cizgi); s.daire(.27 * T, .54 * T, 2.4, K.ahsapA); s.kutu(4, 12, 5, 1, K.demir); }
  const c = new Yuzey(T, T); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const a = s.al(x, y); if (a) c.p(x, y, karis(a, rk('1f6f8f'), .22)); else if ((s.al(x - 1, y) || s.al(x + 1, y) || s.al(x, y - 1)) && kar(x, y, 8) > .35) c.p(x, y, saydam(K.kopuk, .75)); } return c.tuval();
});
/* Sınır halatı (yatay / dikey) ve köşe şamandırası, sahibinin renginde */
export const halat = sakla((renk, dikey) => { const R = RENK[renk].p, s = dikey ? new Yuzey(4, T) : new Yuzey(T, 4); for (let i = 0; i < T; i++) { const kv = 1 + Math.round(Math.sin(i / T * 6.283) * .53), c = (i >> 1) % 2 ? R.acik : R.koyu; if (dikey) { s.p(kv + 1, i, saydam(K.golge, .4)); s.p(kv, i, c); } else { s.p(i, kv + 1, saydam(K.golge, .4)); s.p(i, kv, c); } } return s.tuval(); });
export const dostOrtu = sakla(() => { const s = new Yuzey(T, T); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if ((x + y) % 8 < 2) s.p(x, y, saydam(K.altinA, .42)); return s.tuval(); });   // müttefikin denizi
export const samandira = sakla(renk => { const R = RENK[renk].p, s = new Yuzey(9, 9); s.daire(5, 5.4, 2.6, saydam(K.golge, .4)); s.daire(4.5, 4.5, 3, K.cizgi); s.daire(4.5, 4.5, 2.2, R.ana); s.kutu(2, 4, 5, 1, K.yelkenA); s.p(3, 2, R.acik); s.p(3, 3, R.acik); return s.tuval(); });
export const marti = sakla(f => { const s = new Yuzey(17, 12), x = 8, y = 6, u = 7, ac = [.62, .15, -.35, .15][f]; for (const yan of [-1, 1]) { s.cizgi(x, y, x + yan * 4, y - u * ac * .8, K.yelkenA); s.cizgi(x + yan * 4, y - u * ac * .8, x + yan * u, y - u * ac * .35, K.tasA); s.p(Math.round(x + yan * u), Math.round(y - u * ac * .35), K.siyah); } s.kutu(x, y - 1, 1, 3, K.yelkenA); s.p(x, y - 2, K.altin); return s.tuval(); });
export const martiKoyu = sakla(f => { const s = new Yuzey(21, 15), x = 10, y = 8, u = 8, ac = [.62, .15, -.35, .15][f]; for (const yan of [-1, 1]) { s.cizgi(x, y, x + yan * 4, y - u * ac * .8, K.yelkenA, 2); s.cizgi(x + yan * 4, y - u * ac * .8, x + yan * u, y - u * ac * .35, K.tasA); s.p(Math.round(x + yan * u), Math.round(y - u * ac * .35), K.tasK); } s.kutu(x - 1, y - 1, 2, 4, K.yelkenA); s.p(x, y - 2, K.altin); return s.cerceve(K.cizgi).tuval(); });   // sayma oyununda seçilsin diye çerçeveli

/* ==== PATLAMA, ATEŞ, DUMAN ==== */
export const PAT = 14, YAN = 8;
export const patlama = sakla(f => {
  const N = 2 * T, s = new Yuzey(N, N), p = f / (PAT - 1), R = .16 + .5 * (1 - (1 - p) ** 2.6);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / T - 1, v = (y + .5) / T - 1 + p * .12, r = Math.hypot(u, v), n = doku(u * 5.5 + 40 - u * p * 2, v * 5.5 + 40 + p * 2.6, 21) * .65 + doku(u * 11 + 9, v * 11 + 9 + p * 4, 5) * .35, e = r / R + (n - .5) * .95, i = 1 - p * 1.5; if (e > 1 || (p > .42 && bayer(x, y) < (p - .42) * 1.75)) continue;
    s.p(x, y, e < i * .55 ? K.ates0 : e < i * .8 ? K.ates1 : e < i * 1.02 ? K.ates2 : e < i * 1.2 ? K.ates3 : e < i * 1.32 ? K.ates4 : n > .55 ? K.duman3 : e < .82 ? K.duman2 : K.duman1);
  }
  for (let i = 0; i < 9; i++) if (p < .75) { const a = i / 9 * 6.28 + kar(i, 1, 2), q = R * (1.05 + kar(i, 3, 2) * .5) * T; s.p(Math.round(T + Math.cos(a) * q), Math.round(T + Math.sin(a) * q + p * p * T * .3), i % 3 ? K.ates1 : K.ahsapK); } return s.tuval();
});
export const yangin = sakla(f => {
  const W = T, H = 28, s = new Yuzey(W, H), F = f / YAN, sira = [K.ates3, K.ates2, K.ates1, K.ates0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [mx, my, b] of [[.34, .94, .62], [.68, .98, .56], [.5, 1.06, .92]]) { const h = (my * T - y) / T; if (h < 0 || h > b) continue; const q = h / b, w = .235 * b * (1.25 - q) * Math.min(1, .55 + h * 6), sal = Math.sin(h * 8 - F * 6.283 + mx * 9) * .055 * q, n = doku(x / T * 6 + mx * 30, y / T * 6 + F * 6, 31) - .5, e = 1 - Math.abs((x + .5) / T - mx - sal) / w + n * .7 - q * .25; if (e > .1) { const c = e > .8 ? K.ates0 : e > .56 ? K.ates1 : e > .32 ? K.ates2 : K.ates3; if (sira.indexOf(c) > sira.indexOf(s.al(x, y))) s.p(x, y, c); } } return s.tuval();
});
export const puf = sakla((r2, ton, o6) => { const r = Math.max(1, r2 / 2), o = o6 / 6, c = [K.duman1, K.duman2, K.duman3][ton], n = Math.ceil(r * 1.5) * 2 + 2, m = n / 2, s = new Yuzey(n, n), A = karis(c, K.duman3, .5); for (const [x, y, k] of [[0, 0, 1], [-.52, .3, .72], [.5, -.12, .76]]) s.daire(m + x * r, m + y * r, r * k, (a, b) => bayer(a, b) < o ? c : 0); s.daire(m - r * .2, m - r * .34, r * .62, (a, b) => bayer(a, b) < o ? A : s.al(a, b)); return s.tuval(); });
export const yanik = sakla(() => { const s = new Yuzey(T, T); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const e = Math.hypot((x + .5) / T - .5, (y + .5) / T - .52) / .33 + (doku(x / T * 6, y / T * 6, 77) - .5) * .9; if (e < .55) s.p(x, y, K.siyah); else if (e < .95 && bayer(x, y) < 1.3 - e) s.p(x, y, K.ambar); } return s.tuval(); });
export const gulle = sakla(r2 => { const r = r2 / 2, n = Math.ceil(r) * 2 + 2, m = n / 2, s = new Yuzey(n, n); s.daire(m, m, r + .5, K.cizgi); s.daire(m, m, r - .3, K.demir); s.daire(m - r * .25, m - r * .3, r * .5, K.demirA); if (r > 2) s.p(Math.round(m - r * .5), Math.round(m - r * .5), K.demirI); return s.tuval(); });
/* Batış karesi: gemi kıçtan başlayarak suya karışır. q: 0-1 */
export function batis(g, q, yatay, deniz) { const e = g.s, o = new Yuzey(e.w, e.h); for (let j = 0; j < e.h; j++) for (let i = 0; i < e.w; i++) { const v = e.d[j * e.w + i]; if (!v) continue; const u = yatay ? i / e.w : 1 - j / e.h, k = q * 1.75 - u * .8 + (doku(i / T * 5, j / T * 5, 3) - .5) * .22; if (k > .78 && bayer(i, j) < (k - .78) * 4.2) continue; o.d[j * e.w + i] = k > .22 ? karis(v, deniz, Math.min(.72, (k - .22) * 1.5)) : v; } return o.tuval(); }

/* ==== YANDAN GEMİ (kapak, düello, yakın plan). boy: 3 kalyon, 2 brik, 1 kayık. su: su çizgisi, orta: gemi ortası; sağa bakar ==== */
export const PROFIL = { 3: { w: 88, h: 78, su: 66, orta: 38 }, 2: { w: 68, h: 64, su: 54, orta: 29 }, 1: { w: 44, h: 48, su: 40, orta: 20 } }, YG = PROFIL[3];
const YANTIP = {
  3: { x0: 8, x1: 67, ust: x => (x < 25 ? 40 : x < 28 ? 45 : x < 53 ? 50 : 46 - (x - 53) * .2) - ((x - 38) / 28) ** 2 * 1.5, alt: x => x < 15 ? 68 - (15 - x) * 2.1 : x < 53 ? 68 : 68 - ((x - 53) / 14) ** 1.7 * 23, serit: 53, koyuAlt: 62, kosk: 25, lombar: [28, 35, 42, 49], lombarY: 57, pencere: [12, 17], pencereY: 44, fener: [6, 34], civadra: [66, 43, 83, 33], top: [57, 41],
    direk: [[20, 16, 42], [37, 5, 50], [54, 12, 47]], bez: [[20, 21, 36, 14, 4, 1], [37, 9, 22, 17, 5], [37, 25, 43, 22, 6, 2], [54, 15, 25, 12, 4, 1], [54, 28, 41, 16, 5]], delik: { 1: [[0, 2, 8, 3]], 2: [[1, 4, 7, 3.4], [4, 5, 8, 3]], 3: [[2, -4, 5, 3], [2, 9, 13, 3]] }, ip: [[38, 6, 9, 38], [38, 6, 56, 13], [55, 13, 82, 33], [55, 28, 74, 38], [21, 17, 38, 26]], yanik: [[33, 59], [46, 52], [22, 57]], flama: [[21, 16], [38, 5], [55, 12]] },
  2: { x0: 7, x1: 51, ust: x => (x < 18 ? 34 : x < 21 ? 38 : x < 40 ? 41 : 38 - (x - 40) * .22) - ((x - 29) / 22) ** 2 * 1.2, alt: x => x < 13 ? 56 - (13 - x) * 2 : x < 40 ? 56 : 56 - ((x - 40) / 11) ** 1.7 * 19, serit: 44, koyuAlt: 51, kosk: 18, lombar: [22, 29, 36], lombarY: 47, pencere: [11], pencereY: 37, fener: [5, 29], civadra: [50, 36, 63, 28], top: null,
    direk: [[20, 9, 38], [37, 5, 41]], bez: [[20, 13, 22, 13, 4, 1], [20, 25, 36, 16, 5], [37, 9, 20, 14, 4], [37, 23, 37, 18, 5, 2]], delik: { 1: [[1, 3, 6, 3]], 2: [[3, 5, 8, 3.2]], 3: [[2, 2, 5, 3]] }, ip: [[21, 10, 8, 32], [21, 10, 38, 6], [38, 6, 62, 28], [38, 23, 56, 32]], yanik: [[26, 50], [38, 44], [17, 48]], flama: [[21, 9], [38, 5]] },
  1: { x0: 6, x1: 34, ust: x => 31 - ((x - 20) / 15) ** 2 * 3, alt: x => x < 10 ? 42 - (10 - x) * 2.2 : x < 26 ? 42 : 42 - ((x - 26) / 8) ** 1.7 * 11, serit: 34, koyuAlt: 39, kosk: 0, lombar: [], pencere: [], civadra: [33, 29, 41, 25], top: null,
    direk: [[19, 4, 31]], bez: [[19, 8, 27, 20, 6, 3]], delik: { 1: [[0, 3, 7, 3]], 2: [[0, -4, 12, 3]], 3: [] }, ip: [[20, 5, 7, 28], [20, 5, 40, 25]], yanik: [[18, 37], [27, 36], [12, 36]], flama: [[20, 4]] }
};
export const yanGemi = sakla((renk, hasar = 0, f = 0, boy = 3) => {
  const R = RENK[renk].p, b = PROFIL[boy], t = YANTIP[boy], s = new Yuzey(b.w, b.h);
  const bez = ([cx, y0, y1, gen, bom, tur], delik) => {               // rüzgârla sağa şişen yelken. tur: 1 çizgili, 2 işaretli, 3 ikisi
    const m = new Uint8Array(s.w * s.h); for (let y = y0; y <= y1; y++) { const u = (y - y0) / (y1 - y0), q = Math.sin(Math.min(1, u * 1.08) * Math.PI) ** .75 * bom, a = Math.round(cx - gen / 2 * (.88 + u * .12) + q * .45), c = Math.round(cx + gen / 2 * (.88 + u * .12) + q); for (let x = a; x <= c; x++) m[y * s.w + x] = 1; }
    for (const [, dx, dy, r] of delik) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, y) + kar(x, y, 3) * .8 < r) m[(y0 + dy + y) * s.w + cx + dx + x] = 0;
    kabuk(m, s.w, s.h).forEach((q, i) => { if (!q) return; const x = i % s.w, y = (i / s.w) | 0, u = (x - cx) / gen + .5; let ton = u > .62 ? 0 : u > .3 ? 1 : 2; if ((y - y0) / (y1 - y0) > .82) ton++; s.d[i] = q === 1 ? K.yelkenC : tur % 2 && Math.floor((x - cx + 60) / 4) % 2 ? [R.acik, R.ana, R.koyu, R.koyu][ton] : [K.yelkenA, K.yelken, K.yelkenK, K.yelkenKK][ton]; });
    s.kutu(Math.round(cx - gen / 2) - 1, y0 - 1, Math.round(gen) + 3, 1, K.ahsapK); if (tur === 2) s.desen(Math.round(cx + bom * .7) - 3, Math.round((y0 + y1) / 2) - 3, ISARET[RENK[renk].isaret], R.koyu);
  };
  const [ca, cb, cc, cd] = t.civadra; s.cizgi(ca, cb, cc, cd, K.ahsapK, 2); s.cizgi(ca, cb - 1, cc - 1, cd, K.ahsapA);
  for (const [x, y0, y1] of t.direk) { s.kutu(x, y0, 2, y1 - y0, K.ahsapK); s.kutu(x, y0, 1, y1 - y0, K.ahsapA); }
  const D = [1, 2, 3].filter(h => hasar >= h).flatMap(h => t.delik[h]); t.bez.forEach((q, i) => bez(q, D.filter(d => d[0] === i)));
  for (const [a, y0, c, y1] of t.ip) { const n = Math.max(Math.abs(c - a), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(a + (c - a) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (!s.al(x, y)) s.p(x, y, saydam(K.cizgi, .55)); } }
  const g = new Yuzey(s.w, s.h);
  for (let x = t.x0; x <= t.x1; x++) { const u = Math.round(t.ust(x)), a = Math.round(t.alt(x)); for (let y = u; y <= a; y++) { const h = y - u; let c = (y + (x >> 4)) % 3 === 0 ? K.ahsap : K.ahsapA; if (h < 2) c = K.kupeste; else if (h === 2) c = K.ahsapK; else if (y >= t.serit && y < t.serit + 2) c = R.ana; else if (y === t.serit + 2) c = R.koyu; else if (y > t.koyuAlt) c = (x + y) % 5 ? K.ahsapK : K.ahsap; else if (x < t.kosk && h < 9) c = x % 4 ? K.kosk : K.koskK; if (x < t.x0 + 3 || x > t.x1 - 4) c = koyult(c, .84); g.p(x, y, c); } }
  for (const x of t.lombar) { g.kutu(x, t.lombarY, 4, 4, K.cizgi); g.kutu(x + 1, t.lombarY + 1, 2, 2, K.demir); g.p(x + 1, t.lombarY + 1, K.demirA); g.kutu(x, t.lombarY - 1, 4, 1, R.koyu); }
  for (const x of t.pencere) { g.kutu(x, t.pencereY, 4, 5, K.ahsapK); g.kutu(x + 1, t.pencereY + 1, 2, 3, K.altin); g.p(x + 1, t.pencereY + 1, K.altinA); }
  for (const [x, y] of t.yanik.slice(0, hasar)) g.daire(x, y, 2.6, (a, b) => g.al(a, b) ? (kar(a, b, 4) > .3 ? K.siyah : K.ambar) : 0);
  g.cerceve(K.cizgi); s.bas(0, 0, g); if (t.fener) { const [x, y] = t.fener; s.kutu(x, y, 3, 4, K.cizgi); s.kutu(x + 1, y + 1, 1, 2, K.altinA); s.cizgi(x + 2, y + 4, x + 3, y + 7, K.cizgi); }
  if (t.top) { const [x, y] = t.top; s.kutu(x, y, 9, 4, K.cizgi); s.kutu(x, y + 1, 8, 2, K.demir); s.kutu(x, y + 1, 8, 1, K.demirA); s.kutu(x + 8, y, 2, 4, K.demir); }
  for (const [x, y] of t.flama) for (let i = 0; i < 10; i++) { const h = 4 - (i >> 2), dy = Math.round(Math.sin(i * .75 - f * 1.571) * (i > 2)); for (let j = 0; j < h; j++) s.p(x + 1 + i, y - 1 + j + dy + (i >> 3), j ? R.ana : R.acik); }
  return s;
});
export const yanGemiC = sakla((renk, hasar, f, ayna, boy = 3) => { const s = yanGemi(renk, hasar, f, boy); return (ayna ? s.ayna() : s).tuval(); });

/* ==== YAKIN PLAN: rüzgârda dalgalanan büyük yelken. Hangi gemiye ait olduğu anlaşılmaz (bilerek). Delik ayrı çizilir: maske yelkeni oyar, kenar yanık halkadır ==== */
export const epx = L => { const H = L.length, W = L[0].length, a = (x, y) => L[y]?.[x] === '#', o = Array.from({ length: H * 2 }, () => Array(W * 2).fill(' ')); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = a(x, y), A = a(x, y - 1), B = a(x + 1, y), C = a(x - 1, y), D = a(x, y + 1), q = [p, p, p, p]; if (C === A && C !== D && A !== B) q[0] = A; if (A === B && A !== C && B !== D) q[1] = B; if (D === C && D !== B && C !== A) q[2] = C; if (B === D && B !== A && D !== C) q[3] = D; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j], k) => { if (q[k]) o[y * 2 + j][x * 2 + i] = '#'; }); } return o.map(r => r.join('')); };
export const YELKEN = { w: 128, h: 138, dx: 70, dy: 62 };
export const yelkenYakin = sakla((renk, f) => {
  const { w, h, dx, dy } = YELKEN, s = new Yuzey(w, h), R = RENK[renk].p, F = f / 8 * 6.283, TON = [K.yelkenA, K.yelken, rk('ecd8ae'), K.yelkenK, K.yelkenKK], RT = [R.acik, R.ana, R.ana, R.koyu, R.koyu], I = epx(epx(ISARET[RENK[renk].isaret])), ix = dx - 14, iy = dy - 12, m = new Uint8Array(w * h);
  s.kutu(13, 0, 8, h, K.ahsapK); s.kutu(14, 0, 5, h, K.ahsap); s.kutu(15, 0, 2, h, K.ahsapA); for (let y = 8; y < h; y += 26) { s.kutu(12, y, 10, 3, K.demir); s.kutu(12, y, 10, 1, K.demirA); }
  for (let y = 14; y < 118; y++) { const u = (y - 14) / 104, bom = Math.sin(u * Math.PI) * 9, sag = 110 + bom + Math.sin(y * .07 - F) * 2.2, sol = 8 + bom * .35 + Math.sin(y * .06 - F) * 1.2; for (let x = Math.round(sol); x < sag; x++) m[y * w + x] = 1; }
  const k = kabuk(m, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = k[y * w + x]; if (!q) continue; if (q === 1) { s.p(x, y, K.yelkenC); continue; }
    const v = Math.sin(x * .085 + y * .018 - F) * .5 + Math.sin(x * .03 - y * .045 + F) * .3 + (x - 60) / 190 - (y > 100 ? .25 : 0) + .12, t = Math.max(0, Math.min(4, 2 - v * 2.4 + (bayer(x, y) - .5) * .8)), ton = Math.round(t), kn = x - 8 < 13 || x > 96 + Math.sin((y - 14) / 104 * Math.PI) * 9;
    let c = kn ? RT[ton] : TON[ton]; if ((y - 14) % 26 === 25 && x % 4 < 2) c = K.yelkenKK; if (I[y - iy]?.[x - ix] === '#') c = ton > 2 ? R.koyu : koyult(R.koyu, 1.15); s.p(x, y, c);
  }
  for (const y of [9, 117]) { s.kutu(2, y - 1, 118, 7, K.cizgi); s.kutu(3, y, 116, 5, K.ahsap); s.kutu(3, y, 116, 2, K.ahsapA); s.kutu(3, y + 4, 116, 1, K.ahsapK); for (let x = 12; x < 116; x += 14) { s.kutu(x, y - 1, 3, 7, K.yelkenK); s.kutu(x, y - 1, 1, 7, K.yelken); } }
  return s.tuval();
});
const yirtik = (x, y) => Math.hypot(x, y * 1.1) + (doku(x / 4 + 9, y / 4 + 9, 5) - .5) * 8;      // düzensiz delik kenarı
export const DELIK = 52;                                               // maske ve kenar resimlerinin boyu (ortası delik)
export const delikMaske = sakla(r => { const s = new Yuzey(DELIK, DELIK), m = DELIK / 2; for (let y = 0; y < DELIK; y++) for (let x = 0; x < DELIK; x++) if (yirtik(x - m, y - m) < r) s.p(x, y, K.siyah); return s.tuval(); });
export const delikKenar = sakla((r, kor) => { const s = new Yuzey(DELIK, DELIK), m = DELIK / 2; for (let y = 0; y < DELIK; y++) for (let x = 0; x < DELIK; x++) { const e = yirtik(x - m, y - m) - r; if (e >= 0 && e < 6 + kar(x, y, 2) * 3) s.p(x, y, e < 1.3 ? (kor && kar(x, y, kor) > .35 ? K.ates2 : K.siyah) : e < 3 ? (kor && kar(x, y, kor + 3) > .7 ? K.ates1 : K.ambar) : kar(x, y, 7) > .45 ? K.ates4 : bayer(x, y) < 1.7 - e / 5 ? K.ambar : 0); } return s.tuval(); });
export const sisParca = sakla(() => { const s = new Yuzey(40, 24); for (let y = 0; y < 24; y++) for (let x = 0; x < 40; x++) { const n = doku(x / 6 + 3, y / 5 + 3, 11) * .6 + doku(x / 3, y / 3, 12) * .4, e = x / 22 + n * .7 - .45; if (e > .5) s.p(x, y, n > .56 ? K.yelkenA : rk('cfe6ee')); else if (e > .2 && bayer(x, y) < (e - .2) * 3.2) s.p(x, y, rk('cfe6ee')); } return s.tuval(); });   // yarış şeridinin sonunu örten sis

/* ==== BÜYÜK SEMBOLLER: tur girişleri ve minigame'ler (yaklaşık 64 × 60) ==== */
const RAKAM = { 1: ['  #  ', ' ##  ', '  #  ', '  #  ', '  #  ', '  #  ', ' ### '], 2: [' ### ', '#   #', '    #', '  ## ', ' #   ', '#    ', '#####'], 3: [' ### ', '#   #', '    #', '  ## ', '    #', '#   #', ' ### '], 7: ['#####', '    #', '   # ', '  #  ', '  #  ', ' #   ', ' #   '], 8: [' ### ', '#   #', '#   #', ' ### ', '#   #', '#   #', ' ### '], x: ['     ', '#   #', ' # # ', '  #  ', ' # # ', '#   #', '     '] };
function kilicB(s, x0, y0, x1, y1, altin) {                            // kabza (x0, y0), uç (x1, y1)
  const u = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / u, dy = (y1 - y0) / u, nx = -dy, ny = dx, g = new Yuzey(s.w, s.h), A = altin ? [K.altinA, K.altin, K.altinK] : [K.yelkenA, K.demirI, K.demirA];
  for (let i = 14; i <= u; i += .4) { const e = Math.min(3.2, (u - i) * .5 + .6), eg = Math.sin((i - 14) / (u - 14) * 2.6) * 3; for (let j = -e; j <= e; j += .4) g.p(Math.round(x0 + dx * i + nx * (j + eg)), Math.round(y0 + dy * i + ny * (j + eg)), j < -e * .3 ? A[0] : j < e * .4 ? A[1] : A[2]); }
  for (let i = 0; i < 12; i += .4) for (let j = -2; j <= 2; j += .4) g.p(Math.round(x0 + dx * i + nx * j), Math.round(y0 + dy * i + ny * j), i % 4 < 1 ? K.ahsapK : K.ahsap); for (let j = -8; j <= 8; j += .4) for (let i = 12; i < 15; i += .4) g.p(Math.round(x0 + dx * i + nx * j), Math.round(y0 + dy * i + ny * j), i < 13 ? K.altinA : K.altin); g.daire(x0, y0, 3.4, K.altin); g.daire(x0 - 1, y0 - 1, 1.4, K.altinA); s.bas(0, 0, g.cerceve(K.cizgi));
}
function kafaB(s, x, y, hayalet) { const g = new Yuzey(s.w, s.h); g.daire(x, y, 14, K.yelkenK); g.daire(x - 1, y - 1, 13, K.kemik); g.kutu(x - 8, y + 8, 16, 11, K.kemik); g.kutu(x + 5, y + 8, 3, 11, K.yelkenK); g.kutu(x - 8, y + 17, 16, 2, K.yelkenK); for (const i of [-1, 1]) { g.daire(x + i * 6, y + 2, 4.4, K.siyah); g.p(x + i * 6 - 1, y + 1, hayalet ? K.sig : K.kirmizi); g.p(x + i * 6, y + 1, hayalet ? K.sig : K.kirmizi); } g.kutu(x - 1, y + 7, 2, 4, K.siyah); for (let i = -5; i < 7; i += 4) g.kutu(x + i, y + 13, 1, 5, K.siyah); s.bas(0, 0, g.cerceve(K.cizgi)); }
const SEMBOL = {
  savas(s) { kilicB(s, 8, 56, 58, 6); kilicB(s, 56, 56, 6, 6); kafaB(s, 32, 28); }, duello(s) { kilicB(s, 8, 56, 58, 6, 1); kilicB(s, 56, 56, 6, 6, 1); },
  diplomasi(s) {
    const g = new Yuzey(s.w, s.h); g.kutu(12, 10, 38, 46, K.kagit); g.kutu(12, 10, 3, 46, K.kagitA); g.kutu(47, 10, 3, 46, K.kagitK); for (let i = 0; i < 7; i++) g.kutu(19, 19 + i * 4, i === 6 ? 13 : 24 - (i * 7) % 9, 1, K.kagitKK); for (const y of [6, 53]) { g.kutu(8, y, 46, 7, K.kagitK); g.kutu(8, y, 46, 2, K.kagitA); g.kutu(8, y + 5, 46, 2, K.kagitKK); g.kutu(8, y + 1, 3, 5, K.kagitKK); g.kutu(51, y + 1, 3, 5, K.kagitKK); }
    g.cerceve(K.cizgi); s.bas(0, 0, g); const m = new Yuzey(s.w, s.h); m.kutu(36, 47, 4, 13, K.kirmiziK); m.kutu(43, 47, 4, 11, K.kirmizi); m.daire(41.5, 44, 8, K.kirmiziK); m.daire(41, 43.4, 7, K.kirmizi); m.daire(38.5, 41, 2.4, K.kirmiziA); m.desen(38, 41, ISARET.capa, K.kirmiziK); s.bas(0, 0, m.cerceve(K.cizgi));
    const t = new Yuzey(s.w, s.h); for (let i = 0; i < 34; i += .4) { const e = Math.sin(Math.min(1, i / 30 + .06) * Math.PI) * 5.2; for (let j = -e; j <= e; j += .5) t.p(Math.round(27 + i * .92 + j * .6), Math.round(35 - i * .95 + j * .62), Math.abs(j) < .5 ? K.yelkenKK : j < 0 ? K.yelkenA : K.kopukK); } t.cizgi(22, 41, 28, 34, K.altinK, 1); s.bas(0, 0, t.cerceve(K.cizgi));
  },
  plan(s) {
    const g = new Yuzey(s.w, s.h); for (let y = 8; y < 54; y++) for (let x = 4; x < 60; x++) { const p = Math.floor((x - 4) / 19), kay = p % 2 ? 2 : 0; if (y < 8 + kay || y >= 52 + kay) continue; g.p(x, y, (x - 4) % 19 === 0 ? K.kagitKK : p % 2 ? K.kagitK : K.kagit); } g.cerceve(K.cizgi); s.bas(0, 0, g);
    for (let y = 16; y < 44; y++) for (let x = 10; x < 40; x++) { const e = Math.hypot((x - 23) / 12, (y - 29) / 10) + (doku(x / 5, y / 5, 8) - .5) * .7; if (e < .8) s.p(x, y, e < .5 ? K.ot : K.otK); else if (e < 1) s.p(x, y, K.kumI); }
    for (let i = 0; i < 26; i++) if (i % 4 < 2) s.kutu(Math.round(12 + i * 1.45), Math.round(47 - Math.sin(i / 7) * 7 - i * .55), 2, 2, K.kirmizi); s.cizgi(47, 23, 54, 30, K.kirmizi, 3); s.cizgi(54, 23, 47, 30, K.kirmizi, 3); s.daire(50, 45, 5, K.kagitKK); s.daire(50, 45, 4, K.kagitA); s.kutu(50, 41, 1, 8, K.cizgi); s.kutu(46, 45, 8, 1, K.kirmizi);
  },
  dumen(s) { const g = new Yuzey(s.w, s.h), x = 32, y = 31; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; g.cizgi(x, y, x + Math.cos(a) * 28, y + Math.sin(a) * 28, K.ahsapA, 3); g.daire(x + Math.cos(a) * 25.5, y + Math.sin(a) * 25.5, 3, K.kupeste); } for (let j = 8; j < 56; j++) for (let i = 8; i < 57; i++) { const e = Math.hypot(i + .5 - x, j + .5 - y); if (e < 21 && e > 14) g.p(i, j, e > 19.6 || e < 15.4 ? K.ahsapK : i + j < x + y ? K.kupeste : K.ahsapA); } g.daire(x, y, 7, K.ahsapK); g.daire(x, y, 6, K.ahsapA); g.daire(x, y, 3, K.altin); g.p(x - 1, y - 1, K.altinA); s.bas(0, 0, g.cerceve(K.cizgi)); },
  hayalet(s) { const g = new Yuzey(s.w, s.h); for (let y = 14; y < 60; y++) for (let x = 10; x < 54; x++) { const e = y < 34 ? Math.hypot((x - 31.5) / 20, (y - 34) / 20) : Math.abs(x - 31.5) / 20, al = 55 + Math.sin(x * .72) * 4; if (e < 1 && y < al) g.p(x, y, x > 44 ? K.tasA : x < 17 ? K.yelkenA : (y > 46 && bayer(x, y) < (y - 46) / 16) ? K.kopukK : K.kopuk); } for (const i of [-1, 1]) { g.daire(31.5 + i * 7.5, 31, 4.2, K.siyah); g.p(30 + Math.round(i * 7.5), 29, K.sig); } g.daire(31.5, 42, 3.4, K.siyah); g.cerceve(K.cizgi); s.bas(0, 0, g); const p = new Yuzey(s.w, s.h); for (let x = 6; x < 58; x++) { const u = Math.abs(x - 32) / 26, h = 9 - u * 9 + (u > .55 ? (u - .55) * 13 : 0); for (let y = 0; y < h; y++) p.p(x, Math.round(17 - y - u * u * 5), y < 2 ? K.altin : K.siyah); } p.desen(29, 9, ISARET.kurukafa, K.kemik); s.bas(0, 0, p.cerceve(K.cizgi)); },
  ihanet(s) {
    for (const [ox, oy, sol] of [[0, 0, 1], [7, 5, 0]]) { const g = new Yuzey(s.w, s.h); for (let y = 14; y < 52; y++) for (let x = 6; x < 52; x++) { const kes = 29 + ((y * 5) % 9) - 4 + (y - 33) * .25; if (sol ? x > kes : x < kes + 1) continue; g.p(x + ox, y + oy, y < 16 ? K.kagitA : y > 49 ? K.kagitKK : (y - 14) % 6 === 4 && x > 11 && x < 47 && y < 46 ? K.kagitKK : K.kagit); } g.cerceve(K.cizgi); s.bas(0, 0, g); }
    kilicB(s, 50, 8, 14, 58); for (const [x, y] of [[13, 58], [19, 61], [9, 54]]) s.kutu(x, y, 2, 2, K.kirmizi);
  },
  ittifak(s) {
    const H = (cx, cy, ust) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const e = Math.hypot(x + .5 - cx, y + .5 - cy); if (e < 19.2 && e > 9.9 && ust(x, y)) s.p(x, y, e > 18 || e < 11 ? K.cizgi : e > 16.6 || e < 12.4 ? K.altinK : x + y < cx + cy - 6 ? K.altinA : x + y > cx + cy + 16 ? K.altinK : K.altin); } };
    H(22, 32, () => 1); H(42, 32, () => 1); H(22, 32, (x, y) => y < 30 && x > 20); for (const [x, y, r] of [[32, 6, 2], [10, 9, 1], [55, 10, 1], [8, 55, 1], [57, 54, 2]]) { s.kutu(x - r, y, 2 * r + 1, 1, K.altinA); s.kutu(x, y - r, 1, 2 * r + 1, K.altinA); }
  },
  savasilan(s) { s.kutu(9, 2, 4, 58, K.cizgi); s.kutu(10, 3, 2, 56, K.ahsapA); s.daire(11, 3, 3, K.altin); const g = new Yuzey(s.w, s.h); for (let x = 0; x < 46; x++) { const dy = Math.round(Math.sin(x * .19) * 3); for (let y = 0; y < 34; y++) if (x < 42 + (y % 9 < 5 ? 4 : 0) - (y % 9)) g.p(13 + x, 8 + y + dy, y < 2 ? K.siyahA : Math.cos(x * .19) > .5 ? K.siyahA : K.siyah); } g.cerceve(K.cizgi); s.bas(0, 0, g); epx(epx(ISARET.kurukafa)).forEach((r, j) => [...r].forEach((h, i) => { if (h === '#') s.p(19 + i, 13 + j + (i > 14 ? 1 : 0), K.kemik); })); for (const [x, y] of [[16, 38], [30, 40], [42, 36]]) { for (let j = 0; j < 14; j++) { const e = 5 * (1 - j / 14) + 1; for (let i = -e; i <= e; i++) s.p(Math.round(x + i + Math.sin(j * .7 + x) * 1.6), y + 14 - j, Math.abs(i) < e * .35 ? K.ates1 : Math.abs(i) < e * .7 ? K.ates2 : K.ates3); } } },
  matematik(s) { s.kutu(3, 8, 58, 46, K.cizgi); s.kutu(4, 9, 56, 44, K.ahsapA); s.kutu(4, 9, 56, 2, K.kupeste); s.kutu(8, 13, 48, 36, rk('24533a')); s.kutu(8, 13, 48, 2, rk('1a3d2b')); [7, 'x', 8].forEach((r, i) => RAKAM[r].forEach((q, y) => [...q].forEach((h, x) => { if (h === '#') s.kutu(12 + i * 14 + x * 2, 20 + y * 2, 2, 2, K.kemik); }))); s.kutu(12, 39, 26, 2, K.kopukK); s.kutu(42, 45, 9, 3, K.yelkenA); },
  sayi(s) { [[8, 26, 1], [36, 26, 2], [22, 2, 3]].forEach(([x, y, n]) => { const g = new Yuzey(s.w, s.h); for (let j = 0; j < 28; j++) { const e = 9 + Math.sin(j / 27 * Math.PI) * 2.6; for (let i = -e; i < e; i++) g.p(Math.round(x + 11 + i), y + j + 4, j % 9 === 2 || j % 9 === 3 ? K.demir : (Math.round(i) + 40) % 5 === 0 ? K.ahsapK : i < -e * .4 ? K.kupeste : i > e * .5 ? K.ahsap : K.ahsapA); } g.cerceve(K.cizgi); s.bas(0, 0, g); s.daire(x + 11, y + 18, 7, K.kemik); RAKAM[n].forEach((q, b) => [...q].forEach((h, a) => { if (h === '#') s.p(x + 9 + a, y + 14 + b, K.cizgi); })); }); },
  gemiyarisi(s) {
    const g = new Yuzey(s.w, s.h); g.kutu(39, 2, 3, 40, K.ahsapA); for (let y = 0; y < 22; y++) for (let x = 0; x < 20; x++) { const dy = Math.round(Math.sin(x * .4) * 1.4); g.p(42 + x, 4 + y + dy, ((x >> 2) + (y >> 2)) % 2 ? K.siyah : K.yelkenA); } g.cerceve(K.cizgi); s.bas(0, 0, g); for (let i = 0; i < 4; i++) { s.kutu(4 + i * 3, 50 + i * 3, 5, 2, K.kopukK); s.kutu(34 - i * 2, 50 + i * 3, 5, 2, K.kopukK); }
    const y = yanGemi(1, 0, 1, 2); for (let j = 0; j < y.h; j++) for (let i = 0; i < y.w; i++) { const c = y.d[j * y.w + i]; if (c && i < 60 && j < 62) s.p(i - 5, j + 4, c); } for (let x = 0; x < 58; x++) { const v = Math.round(58 + Math.sin(x * .3) * 1.6); s.kutu(x, v, 1, 64 - v, K.sig); s.p(x, v, K.kopuk); }
  },
  menzil(s) {
    const g = new Yuzey(s.w, s.h); g.cizgi(12, 50, 28, 34, K.demirO, 11); g.cizgi(12, 48, 27, 33, K.demirA, 3); g.daire(12, 50, 7, K.demir); g.daire(29, 33, 5.4, K.demir); g.daire(30, 32, 3, K.siyah); g.daire(12, 56, 6.5, K.ahsap); g.daire(12, 56, 4, K.ahsapA); g.daire(12, 56, 1.5, K.demir); s.bas(0, 0, g.cerceve(K.cizgi));
    for (const [x, y] of [[36, 24], [42, 18], [48, 15]]) { s.kutu(x - 1, y - 1, 5, 5, K.cizgi); s.kutu(x, y, 3, 3, K.altinA); } const h = new Yuzey(s.w, s.h); for (const [r, c] of [[12, K.kirmizi], [9, K.yelkenA], [6, K.kirmizi], [3, K.yelkenA]]) h.daire(50, 44, r, c); s.bas(0, 0, h.cerceve(K.cizgi)); for (const [x, y] of [[53, 20], [56, 27]]) { s.kutu(x - 1, y - 1, 4, 4, K.cizgi); s.kutu(x, y, 2, 2, K.altin); }
  },
  kart(s) {
    const g = new Yuzey(s.w, s.h); g.kutu(6, 6, 30, 42, K.kirmiziK); g.kutu(8, 8, 26, 38, K.altin); g.kutu(9, 9, 24, 36, K.kirmizi); for (let y = 0; y < 34; y++) for (let x = 0; x < 22; x++) if ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) g.p(10 + x, 10 + y, K.kirmiziK); g.daire(21, 27, 7, K.altin); g.daire(21, 27, 6, K.kirmiziK); g.desen(18, 24, ISARET.kurukafa, K.kemik); g.cerceve(K.cizgi); s.bas(0, 0, g);
    const h = new Yuzey(s.w, s.h); h.kutu(27, 16, 30, 42, K.kagit); h.kutu(27, 16, 30, 1, K.kagitA); h.kutu(27, 55, 30, 3, K.kagitK); h.cerceve(K.cizgi); s.bas(0, 0, h); epx(ISARET.capa).forEach((r, j) => [...r].forEach((q, i) => { if (q === '#') s.p(35 + i, 30 + j, K.kirmizi); })); s.kutu(30, 19, 3, 3, K.kirmizi); s.kutu(51, 51, 3, 3, K.kirmizi);
  },
  tabanca(s) { for (const ay of [1, 0]) { const g = new Yuzey(s.w, s.h), P = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i, Y = y + j, q = X * .82 + Y * .57, u = -X * .57 + Y * .82; g.p(Math.round(ay ? 63 - q + 6 : q - 6), Math.round(u + 26), c); g.p(Math.round(ay ? 63 - q + 6 : q - 6) + 1, Math.round(u + 26), c); } }; tabancaCiz(P, 4, 18); s.bas(0, 0, g.cerceve(K.cizgi)); } },
  sure(s) {
    const g = new Yuzey(s.w, s.h), cx = 32, cy = 37; g.daire(cx, 7, 6, K.altinK); g.daire(cx, 7, 5, K.altin); g.daire(cx, 7, 2.6, 0); g.kutu(cx - 4, 11, 8, 6, K.altin); g.kutu(cx - 4, 11, 8, 1, K.altinA); g.kutu(cx - 1, 12, 1, 4, K.altinK); g.kutu(cx + 2, 12, 1, 4, K.altinK); for (let y = 10; y < 64; y++) for (let x = 4; x < 60; x++) { const dx = x + .5 - cx, dy = y + .5 - cy, e = Math.hypot(dx, dy), i = -dx * .6 - dy * .8; if (e < 24.5) g.p(x, y, e > 23.4 ? K.altinK : e > 20 ? (i > 8 ? K.altinA : i < -13 ? K.altinK : K.altin) : e > 19 ? K.altinK : K.kagitA); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.kutu(Math.round(cx + Math.sin(a) * 16 - (i % 3 ? .5 : 1)), Math.round(cy - Math.cos(a) * 16 - (i % 3 ? .5 : 1)), i % 3 ? 1 : 2, i % 3 ? 1 : 2, K.cizgi); } s.bas(0, 0, g.cerceve(K.cizgi)); ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'].forEach((q, j) => [...q].forEach((c, i) => { if (c === '#') s.kutu(cx - 7 + i * 3, cy - 10 + j * 3, 3, 3, K.kirmizi); }));
  },
  bilardo(s) { s.cizgi(4, 60, 26, 38, K.ahsapK, 5); s.cizgi(4, 60, 26, 38, K.kupeste, 3); [[32, 12, 1], [25, 24, 2], [39, 24, 3], [18, 36, 4], [32, 36, 0], [46, 36, 5]].forEach(([x, y, r]) => { const R = RENK[r].p; s.daire(x, y, 7.4, K.cizgi); s.daire(x, y, 6.4, R.koyu); s.daire(x - .7, y - .8, 5.2, R.ana); s.daire(x - 2.2, y - 2.6, 1.8, R.acik); }); }
};
/* Çakmaklı tabanca; P(x, y, w, h, renk) ile çizer, namlu sağa bakar. Boyu yaklaşık 52 × 22. */
export function tabancaCiz(P, x, y) { P(x + 14, y, 38, 5, K.demirO); P(x + 14, y, 38, 2, K.demirA); P(x + 49, y - 1, 4, 7, K.altin); P(x + 26, y, 2, 6, K.altin); P(x + 10, y + 4, 34, 4, K.ahsap); P(x + 10, y + 4, 34, 1, K.ahsapA); P(x + 4, y + 5, 12, 6, K.ahsap); P(x + 1, y + 9, 10, 6, K.ahsap); P(x - 2, y + 13, 9, 6, K.ahsapA); P(x - 3, y + 18, 8, 3, K.altin); P(x + 15, y - 4, 4, 5, K.demir); P(x + 12, y - 5, 5, 2, K.demirI); P(x + 16, y + 8, 2, 4, K.altin); P(x + 18, y + 11, 4, 1, K.altin); }
export const sembol = sakla(ad => {
  if (ad === 'refleks') return top(); if (ad === 'joker') return sandik(2); if (ad === 'marti') { const c = document.createElement('canvas'); c.width = 56; c.height = 40; const g = c.getContext('2d'); g.drawImage(martiKoyu(0), 2, 2); g.drawImage(martiKoyu(1), 30, 10); g.drawImage(martiKoyu(2), 12, 22); return c; }
  if (ad === 'talim') { const c = document.createElement('canvas'); c.width = 48; c.height = 48; const g = c.getContext('2d'); g.drawImage(kayik('dusman'), 9, 10); const s = new Yuzey(48, 48); for (let i = 0; i < 200; i++) { const a = i / 200 * 6.283; for (const r of [21, 22]) s.p(Math.round(24 + Math.cos(a) * r), Math.round(24 + Math.sin(a) * r), K.kirmizi); } s.kutu(23, 0, 2, 9, K.kirmizi); s.kutu(23, 39, 2, 9, K.kirmizi); s.kutu(0, 23, 9, 2, K.kirmizi); s.kutu(39, 23, 9, 2, K.kirmizi); g.drawImage(s.cerceve(K.cizgi).tuval(), 0, 0); return c; }
  const s = new Yuzey(64, 64); SEMBOL[ad](s); return s.tuval();
});
export const mektup = sakla((renk, yirtik) => { const s = new Yuzey(24, 18), R = RENK[renk].p; s.kutu(1, 1, 22, 16, K.kagit); s.kutu(1, 1, 22, 1, K.kagitA); s.kutu(1, 15, 22, 2, K.kagitK); s.cizgi(1, 1, 11, 10, K.kagitKK); s.cizgi(22, 1, 12, 10, K.kagitKK); s.daire(12, 9.5, 3.6, R.koyu); s.daire(11.6, 9, 2.6, R.ana); s.p(10, 8, R.acik); if (yirtik) for (let y = 0; y < 18; y++) { const x = 12 + ((y * 5) % 7) - 3; s.p(x, y, 0); s.p(x + 1, y, 0); s.p(x + 2, y, 0); } return s.cerceve(K.cizgi).tuval(); });

/* ==== TOP, SANDIK, KÜÇÜK KAYIKLAR ==== */
export const top = sakla(() => {
  const s = new Yuzey(58, 38); s.kutu(6, 22, 26, 7, K.ahsap); s.kutu(6, 22, 26, 2, K.ahsapA); s.kutu(2, 26, 10, 4, K.ahsap);
  for (let x = 0; x < 42; x++) { const r = x < 4 ? 3 + x : x > 37 ? 7 : 8.6 - x * .075, cy = 16 - x * .12; for (let y = Math.round(cy - r); y <= cy + r; y++) { const v = (y - cy) / r; s.p(x + 9, y, x > 40 ? K.siyah : v < -.55 ? K.demirA : v < -.3 ? K.demirI : v < .35 ? K.demirO : K.demir); } }
  for (const x of [15, 31, 45]) { const cy = 16 - (x - 9) * .12; s.kutu(x, Math.round(cy - 9), 3, 18, K.demir); s.kutu(x, Math.round(cy - 9), 3, 3, K.demirA); }
  for (const [x, r] of [[11, 5.5], [28, 7]]) { s.daire(x, 31 - (r - 5.5) * .3, r, K.ahsapK); s.daire(x, 31 - (r - 5.5) * .3, r - 1.5, K.ahsapA); s.daire(x, 31 - (r - 5.5) * .3, 1.6, K.demir); } return s.cerceve(K.cizgi).tuval();
});
export const sandik = sakla(ac => {                                    // 0 kapalı, 1 aralık, 2 açık
  const s = new Yuzey(34, 32), g = (x, y, w, h) => { s.kutu(x, y, w, h, K.altin); s.kutu(x, y, w, 1, K.altinA); s.kutu(x, y + h - 1, w, 1, K.altinK); }, tahta = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.p(x + i, y + j, j % 4 === 3 ? K.ahsapK : j % 4 === 0 ? K.ahsapA : K.ahsap); };
  tahta(4, 18, 26, 11); g(7, 18, 3, 11); g(24, 18, 3, 11); g(4, 27, 26, 2);
  if (ac < 2) { const y = ac ? 7 : 9; for (let j = 0; j < 8; j++) { const u = j < 2 ? 2 - j : 0; tahta(4 + u, y + j, 26 - 2 * u, 1); } for (let j = 0; j < 8; j++) for (const x of [7, 24]) s.kutu(x, y + j, 3, 1, j ? K.altin : K.altinA); if (ac) s.kutu(5, 15, 24, 3, K.altinA); g(4, 16 - ac * 2, 26, 2); s.kutu(15, 15, 4, 6, K.altinK); s.kutu(15, 15, 4, 2, K.altin); s.p(16, 18, K.cizgi); s.p(17, 18, K.cizgi); }
  else { tahta(4, 3, 26, 9); s.kutu(6, 5, 22, 8, K.ambar); g(4, 2, 26, 2); s.kutu(5, 12, 24, 6, K.ambar); for (let i = 0; i < 24; i++) { const h = 3 + Math.round(2.5 * Math.sin(i / 23 * Math.PI) + kar(i, 1, 4) * 2); for (let j = 0; j < h; j++) s.p(5 + i, 17 - j, kar(i, j, 9) > .6 ? K.altinA : kar(i, j, 9) > .25 ? K.altin : K.altinK); } s.kutu(11, 11, 2, 2, K.kirmiziA); s.kutu(21, 12, 2, 2, K.sig); }
  return s.cerceve(K.cizgi).tuval();
});
/* Tablodaki küçük sandık */
export const sandikK = sakla(() => resim(['..kkkkkkkkkkkk..', '.kblblllllblbbk.', 'kbyybbbbbbbyybbk', 'kbyybbbbbbbyybbk', 'kyyyyyykkyyyyyyk', 'kYYYYYkyykYYYYYk', 'kbyybbkyykbyybbk', 'kbyybbbkkbbyybbk', 'kmyymmmmmmmyymmk', 'kmYYmmmmmmmYYmmk', '.kkkkkkkkkkkkkk.']).tuval());
export const kayik = sakla(tur => {                                    // Topçu Talimi: dusman, altin, dost
  const s = new Yuzey(30, 28), [bez, golge, govde, koyu] = { dusman: [K.siyahA, K.siyah, K.ahsap, K.ahsapK], altin: [K.altinA, K.altin, K.altin, K.altinK], dost: [K.yelkenA, K.yelkenK, K.ahsapA, K.ahsap] }[tur]; s.kutu(14, 2, 2, 19, K.ahsapK);
  for (let y = 4; y < 18; y++) { const b = Math.round(Math.sin((y - 4) / 13 * Math.PI) * 3); for (let x = 7 + (b >> 1); x < 22 + b; x++) s.p(x, y, x < 11 || y > 15 ? golge : bez); }
  if (tur === 'dusman') s.desen(13, 7, ISARET.kurukafa, K.kemik); if (tur === 'altin') s.desen(13, 7, ISARET.dis, K.altinK); if (tur === 'dost') s.desen(13, 7, ISARET.inci, K.kirmizi);
  for (let y = 0; y < 7; y++) { const a = 3 + (y > 2 ? y - 2 : 0), b = 27 - (y > 1 ? y - 1 : 0); s.kutu(a, 19 + y, b - a, 1, y === 0 ? K.kupeste : y < 4 ? govde : koyu); } return s.cerceve(K.cizgi).tuval();
});

/* ==== SİMGELER ==== */
const SIMGE = {
  gemi: ['.......kk.......', '.......ksk......', '......kkssk.....', '.....kskssk.....', '.....kskssSk....', '....ksskssSk....', '....ksskssSSk...', '...kssskssSSk...', '...kkkkkkkkkk...', '.......kb.......', '.kkkkkkkkkkkkkk.', '.kllllllllllllk.', '..kbbbbbbbbbbk..', '..kmmmmmmmmmmk..', '...kBBBBBBBBk...', '....kkkkkkkk....'],
  kesif: ['............kkk.', '...........kyyyk', '..........kyYyyk', '.........kkyyyk.', '........kbkkYk..', '.......kblbkk...', '......kblbbk....', '.....kkbbbk.....', '....kykkbk......', '...kyyYkk.......', '..kiyyYk........', '.kcCgkk.........', '.kcCCgk.........', '.kkcckk.........', '...kk...........', '................'],
  atis: ['.........u.y....', '..........yu....', '.........k......', '......kkkGkk....', '.....kGGGGGGk...', '....kGiiGGGGGk..', '....kGiGGGGGnk..', '..kkkGGGGGGGnk..', '.kGGGkGGGGGnnk..', 'kGiiGGkGGnnnk...', 'kGiGGGGkkkkk....', 'kGGGGGnk........', 'kGGGGGnk........', '.kGGnnk.........', '..kkkk..........', '................'],
  kalkan: ['.kkkkkkkkkkkkkk.', 'kyyyyyyyyyyyyyyk', 'kyrrrrrkkwwwwwyk', 'kyrrrrkyykwwwwyk', 'kyrrrrkyykwwwwyk', 'kyrkkkkyykkkkwyk', 'kyrkyyyyyyyykwyk', 'kywkyyyyyyyykryk', 'kywkkkkyykkkkryk', 'kywwwwkyykrrrryk', '.kywwwkyykrrryk.', '.kywwwkyykrrryk.', '..kywwwkkrrryk..', '...kyywwrryyk...', '....kkyyyykk....', '......kkkk......'],
  halka: ['................', '................', '...kkkk..kkkk...', '..kyyyykkyyyyk..', '.kyykkyyyykkyyk.', '.kyk..kyyk..kyk.', '.kyk..kYYk..kyk.', '.kyk..kyyk..kyk.', '.kYk..kYYk..kYk.', '.kYYkkYYYYkkYYk.', '..kYYYYkkYYYYk..', '...kkkk..kkkk...', '................', '................'],
  hancer: ['.............kkk', '............kiik', '...........kiigk', '..........kiigk.', '.........kiigk..', '........kiigk...', '.......kiigk....', '..kk..kiigk.....', '.kyyk kigk......'.replace(' ', '.'), '.kyyykgkk.......', '..kyyyk.........', '...kYyyk........', '..krkYyk........', '.krrk.kk........', '.krk............', '..k.............'],
  kilic: ['kkk..........kkk', 'kiik........kiik', '.kiik......kiik.', '..kiik....kiik..', '...kiik..kiik...', '....kiikkiik....', '.....kiiiik.....', '......kiik......', '.....kiiiik.....', '.kk.kiikkiik.kk.', '.kykiik..kiikyk.', '..kyyk....kyyk..', '..kyyk....kyyk..', '.kbkkyk..kykkbk.', 'kbk..kk..kk..kbk', 'kk............kk'],
  kalp: ['..kkk..kkk..', '.krrrkkrrrk.', 'krwwrrrrrrrk', 'krwrrrrrrrrk', 'krrrrrrrrrrk', 'krrrrrrrrRRk', '.krrrrrrRRk.', '..krrrrRRk..', '...krrRRk...', '....kRRk....', '.....kk.....'],
  kalpbos: ['..kkk..kkk..', '.kGGGkkGGGk.', 'kGGGGGGGGGGk', 'kGGGGGGGGGGk', 'kGGGGGGGGGGk', 'kGGGGGGGGGGk', '.kGGGGGGGGk.', '..kGGGGGGk..', '...kGGGGk...', '....kGGk....', '.....kk.....'],
  saat: ['kkkkkkkkkkkk', 'kbbbbbbbbbbk', '.kkkkkkkkkk.', '.kwyyyyyywk.', '.kwwyyyywwk.', '..kwwyywwk..', '...kwyywk...', '...kwywwk...', '..kwwywwwk..', '.kwwwywwwwk.', '.kwyyyyyywk.', '.kkkkkkkkkk.', 'kbbbbbbbbbbk', 'kkkkkkkkkkkk'],
  gulle: ['...kkkk...', '.kkGGGGkk.', '.kGiiGGGk.', 'kGiiGGGGGk', 'kGiGGGGGGk', 'kGGGGGGGnk', 'kGGGGGGnnk', '.kGGGGnnk.', '.kkGnnnkk.', '...kkkk...'],
  kaydir: ['.......kk.......', '......kyyk......', '.....kyyyyk.....', '....kkkyykkk....', '...k..kyyk..k...', '..kyk.kyyk.kyk..', '.kyykkkyykkkyyk.', 'kyyyyyyyyyyyyyyk', 'kYYYYYYYYYYYYYYk', '.kYYkkkYYkkkYYk.', '..kYk.kYYk.kYk..', '...k..kYYk..k...', '....kkkYYkkk....', '.....kYYYYk.....', '......kYYk......', '.......kk.......'],
  pusula: ['.....kkkkkk.....', '...kkllllllkk...', '..kllwwwwwwllk..', '.klwwwwkkwwwwlk.', '.klwwwkrrkwwwlk.', 'klwwwwkrrkwwwwlk', 'klwwwkrrrRkwwwlk', 'klwwwkrrrRkwwwlk', 'klwwwkiiigkwwwlk', 'klwwwkiiigkwwwlk', 'klwwwwkigkwwwwlk', '.klwwwkigkwwwlk.', '.klwwwwkkwwwwlk.', '..kllwwwwwwllk..', '...kkllllllkk...', '.....kkkkkk.....'],
  zar: ['.kkkkkkkkkkkk.', 'kwwwwwwwwwwwwk', 'kwnnwwwwwwnnwk', 'kwnnwwwwwwnnwk', 'kwwwwwwwwwwwwk', 'kwwwwwwwwwwwwk', 'kwwwwwrrwwwwwk', 'kwwwwwrrwwwwwk', 'kwwwwwwwwwwwwk', 'kwwwwwwwwwwwwk', 'kwnnwwwwwwnnwk', 'kwnnwwwwwwnnwk', 'kSSSSSSSSSSSSk', '.kkkkkkkkkkkk.'],
  tik: ['............kkk', '...........kaek', '..........kaek.', 'kkk......kaek..', 'kaek....kaek...', '.kaek..kaek....', '..kaekkaek.....', '...kaaaek......', '....kaek.......', '.....kk........'],
  carpi: ['kkk....kkk', 'krrk..krrk', '.krrkkrrk.', '..krrrrk..', '...krrk...', '...krrk...', '..krrrrk..', '.krrkkrrk.', 'krrk..krrk', 'kkk....kkk'],
  ses: ['.......kk.......', '......kwk...k...', '.....kwwk.k..k..', '.kkkkwwwk..k.k..', '.kwwwwwwk..k..k.', '.kwwwwwwk..k..k.', '.kSSSSSSk..k..k.', '.kkkkSSSk..k.k..', '.....kSSk.k..k..', '......kSk...k...', '.......kk.......'],
  sessiz: ['.......kk.......', '......kwk.......', '.....kwwk.k...k.', '.kkkkwwwk.kk.kk.', '.kwwwwwwk..kkk..', '.kwwwwwwk...k...', '.kSSSSSSk..kkk..', '.kkkkSSSk.kk.kk.', '.....kSSk.k...k.', '......kSk.......', '.......kk.......'],
  tac: ['.k.....kk.....k.', 'kyk...khyk...kyk', 'khyk.khyyyk.khyk', 'khyykhyyyyykhyyk', 'kyhyyyyhhyyyyhyk', 'kyyyyyyyyyyyyyyk', '.kyyrryyyyrryyk.', '.kyyrRyyyyrRyyk.', '.kYYYYYYYYYYYYk.', '.kkkkkkkkkkkkkk.'],
  geri: ['.....kk.......', '....kyk.......', '...kyyk.......', '..kyyykkkkkkk.', '.kyyyyyyyyyyyk', '.kYYYYYYYYYYYk', '..kYYYkkkkkkk.', '...kYYk.......', '....kYk.......', '.....kk.......'],
  oyna: ['kkk.......', 'kyykk.....', 'kyyyykk...', 'khyyyyykk.', 'khyyyyyyyk', 'kyyyyyyyYk', 'kyyyyyYkk.', 'kyyyYkk...', 'kyYkk.....', 'kkk.......'],
  sohbet: ['..kkkkkkkkkkkk..', '.kwwwwwwwwwwwwk.', 'kwwwwwwwwwwwwwwk', 'kwwwwwwwwwwwwwwk', 'kwwnnwwnnwwnnwwk', 'kwwnnwwnnwwnnwwk', 'kwwwwwwwwwwwwwwk', 'kSSSSSSSSSSSSSSk', '.kSSSSSSSSSSSSk.', '..kkkkSSSkkkkk..', '.....kSSk.......', '.....kSk........', '.....kk.........'],
  gonder: ['kk............', 'kwkk..........', '.kwwkk........', '.kwwwwkk......', '..kwwwwwkk....', '..kwwwwwwwkk..', '..kkkkkkwwwwkk', '..kSSSSSSSSkk.', '..kSSSSSkk....', '.kSSSSkk......', '.kSSkk........', 'kSkk..........', 'kk............'],
  menu: ['kkkkkkkkkkkkkk', 'kwwwwwwwwwwwwk', 'kSSSSSSSSSSSSk', 'kkkkkkkkkkkkkk', '..............', 'kkkkkkkkkkkkkk', 'kwwwwwwwwwwwwk', 'kSSSSSSSSSSSSk', 'kkkkkkkkkkkkkk', '..............', 'kkkkkkkkkkkkkk', 'kwwwwwwwwwwwwk', 'kSSSSSSSSSSSSk', 'kkkkkkkkkkkkkk'],
  bot: ['.....kkkkkk.....', '...kknnnnnnkk...', '..knnnnnnnnnnk..', '.kkkkkkkkkkkkkk.', 'knnnnnnnnnnnnnnk', '.kkkkkkkkkkkkkk.', '..kssssssssssk..', '..kskkssssnnnk..', '..kskksskknnnk..', '..kssssssssnnk..', '..kSssskkssssk..', '...kBBBBBBBBk...', '...kBBkkkkBBk...', '....kBBBBBBk....', '.....kkkkkk.....'],
  hayalet: ['.....kkkkkk.....', '...kkwwwwwwkk...', '..kwwwwwwwwwwk..', '.kwwwwwwwwwwwwk.', '.kwwnnwwwwnnwwk.', '.kwwnnwwwwnnwwk.', '.kwwwwwwwwwwwwk.', '.kwwwwwnnwwwwwk.', '.kwwwwnnnnwwwwk.', '.kwwwwwnnwwwwwk.', '.kwwwwwwwwwwwwk.', '.kScSwScSwScSSk.', '.kSkkSSkkSSkkSk.', '..k..kk..kk..k..']
};
Object.assign(SIMGE, {
  kredi: ['...kkkk...', '.kkhhyykk.', '.khyyyyyk.', 'khyykkyyYk', 'khyykkyyYk', 'kyyykkyyYk', 'kyyykkyyYk', '.kyyyyyYk.', '.kkyYYYkk.', '...kkkk...'],
  arti: ['...kkkk...', '...kaak...', '...kaak...', 'kkkkaakkkk', 'kaaaaaaaak', 'keeeeeeeek', 'kkkkeekkkk', '...keek...', '...keek...', '...kkkk...'],
  grup: ['..kkk......kkk..', '.kwwwk....kwwwk.', '.kwwwk.kk.kwwwk.', '..kkk.kyyk.kkk..', '.kwwkkyyyykkwwk.', 'kwwwkkyyyykkwwwk', 'kwwwwkkyykkwwwwk', 'kSSSkyyyyyykSSSk', 'kkkkyyyyyyyykkkk', '...kyyyyyyyyk...', '...kYYYYYYYYk...', '...kkkkkkkkkk...'],
  ozel: ['...kkkkkk...', '..kiiiiiik..', '..kikkkkik..', '..kik..kik..', '.kkkkkkkkkk.', 'kyyyyyyyyyyk', 'kyyyykkyyyyk', 'kyyyykkyyyyk', 'kyyyykkyyyyk', 'kYYYYYYYYYYk', '.kkkkkkkkkk.'],
  paylas: ['......kk......', '.....kwwk.....', '....kwwwwk....', '...kkkwwkkk...', '.....kwwk.....', '.kkk.kwwk.kkk.', 'kwwk.kwwk.kwwk', 'kwk..kkkk..kwk', 'kwk........kwk', 'kwwkkkkkkkkwwk', 'kSSSSSSSSSSSSk', '.kkkkkkkkkkkk.'],
  ok: ['......kk....', '......kyk...', 'kkkkkkkyyk..', 'kyyyyyyyyyk.', 'kyyyyyyyyyyk', 'kYYYYYYYYYk.', 'kkkkkkkYYk..', '......kYk...', '......kk....'],
  ...Object.fromEntries([0, 1, 2, 3, 4].map(n => ['sinyal' + n, Array.from({ length: 11 }, (_, y) => Array.from({ length: 4 }, (_, b) => { const ust = 8 - b * 2.6; return y < ust - 1 ? '....' : y < ust || y === 10 ? 'kkkk' : b < n ? 'k' + (n > 2 ? 'aa' : n > 1 ? 'yy' : 'rr') + 'k' : 'knnk'; }).join(''))]))
});
/* Düello sürprizleri: alevli gülle (2 kat hasar), üç gülle */
SIMGE.cift = ['.......u........', '......uu..u.....', '...u..uyu.uu....', '...uu.uyyuyu....', '..uyu.uyyyyuu...', '..uyyuyyyyyyu...', '..uyyykkkkyyyu..', '..uyykGGGGkyyu..', '.uyykGiiGGGkyu..', '.uyykGiGGGGkyu..', '.uyykGGGGGnkyu..', '..uykGGGGnnkyu..', '..uyykGGnnkyu...', '...uyykkkkyu....', '....uuyyyyu.....', '......uuu.......'];
SIMGE.uclu = (() => { const o = Array.from({ length: 17 }, () => Array(18).fill('.')); for (const [x, y] of [[4, 0], [0, 7], [8, 7]]) SIMGE.gulle.forEach((r, j) => [...r].forEach((h, i) => { if (h !== '.') o[y + j][x + i] = h; })); return o.map(r => r.join('')); })();
/* Papağan, ayna, tamir jokerleri; yüzen sandık ve içindekiler (barut, harita); tepki düğmesi */
Object.assign(SIMGE, {
  unlem: ['....kkkkkkkk....', '..kk........kk..', '.k..........y.k.', '.k.y..kkkk....k.', 'k.....khyk..y..k', 'k.y...khyk.....k', 'k.....khyk...y.k', 'k..y..khyk.....k', 'k.....kyYk..y..k', 'k.y...kkkk.....k', 'k.....khyk...y.k', '.k..y.kyYk....k.', '.k....kkkk..y.k.', '..kk........kk..', '....kkkkkkkk....'],
  yuzlu: ['....kkkkkkkk....', '..kkyyyyyyyykk..', '.kyyhhyyyyyyyyk.', '.kyhyyyyyyyyyyk.', 'kyyyknyyyyknyyyk', 'kyyynnyyyynnyyyk', 'kyyynnyyyynnyyyk', 'kyyyyyyyyyyyyyyk', 'kyykkkkkkkkkkyyk', 'kyykwwwwwwwwkyyk', 'kyyykrrrrrrkyyYk', 'kyyyykroorkyyyYk', '.kyyyykkkkyyyYk.', '.kYyyyyyyyyyYYk.', '..kkYYYYYYYYkk..', '....kkkkkkkk....'],
  papagan: ['.....kkkkk......', '...kkrrrrrkk....', '..krrrrrrrrrk...', '..krrwwwrrrrrk..', '.krrwwkwwrrrrk..', '.krrwwwwwrrrrrk.', 'kyykwwwwrrrrrrk.', 'kyyykrrrrrrrrrk.', 'kyYyykrrrrrrrrk.', 'kyk.kkrrrreerrk.', '.k...krrreeeerk.', '.....krreeaaeek.', '....krrreaaaaek.', '....krreeaCCaek.', '...kkkkkeCCCCkk.', '........kkkkkk..'],
  ayna: ['....kkkkkk......', '..kkyyyyyykk....', '.kyykkkkkkyyk...', '.kykcccwwckyk...', 'kykccccwwcckyk..', 'kykcccwwccckyk..', 'kykccwwcccckyk..', 'kykcwwccccCkyk..', 'kykwwccccCCkyk..', '.kykcccCCCkyk...', '.kyykkkkkkyyk...', '..kkyyyyyykk....', '....kkkYYkk.....', '......kYYYk.....', '.......kYYYk....', '........kkk.....'],
  tamir: ['...kkkkkk.......', '..kiiiiiikk.....', '.kiiggggggik....', '.kgggGGGgggk....', '..kkkkbbkkk.....', '.....kblk.......', '......kblk......', '.......kblk.....', '........kblk....', '.kkkkkkkkkblkkk.', 'kllllllllkkllllk', 'kbbbnbbbbbbbnbbk', 'kbbbbbbbbbbbbbbk', 'kmmmmmmmmmmmmmmk', '.kkkkkkkkkkkkkk.', '................'],
  yuzen: ['.kkkkkkkkkkkkkk.', 'kllllllllllllllk', 'kbbbbkkkkkkbbbbk', 'kmbbkhhhhhhkbbmk', 'kbbbkhkkkkhkbbbk', 'kbbbbkbbkhhkbbbk', 'kmmmmmmkhhkmmmmk', 'kbbbbbbkhkbbbbbk', 'kbbbbbbkkkbbbbbk', 'kmbbbbbkhkbbbbmk', 'kbbbbbbkkkbbbbbk', 'kBBBBBBBBBBBBBBk', '.kkkkkkkkkkkkkk.'],
  barut: ['.........uu.....', '........uyu.....', '.......k.u......', '......k.........', '....kkkkkkk.....', '...kbllllbbk....', '..kgggggggggk...', '..kbllbbbbbmk...', '..kblbbrrbbmk...', '..kblbrrrrbmk...', '..kblbbrrbbmk...', '..kgggggggggk...', '..kbllbbbbbmk...', '...kbbbbbbmk....', '....kkkkkkk.....', '................'],
  harita: ['kkk..........kkk', 'kssKkkkkkkkkKssk'.replace(/K/g, 'k'), 'kssssssssssssssk', 'ksssssssssrsrssk', 'ksaasssssssrsssk', 'ksaaassssnrsrssk', 'kssaassssnsssssk', 'ksssssssnnsssssk', 'ksssnnnnnsssCssk', 'kssnssssssssCCsk', 'kssnsssssssCCssk', 'kSSSSSSSSSSSSSSk', 'kSSkkkkkkkkkkSSk', 'kkk..........kkk']
});
export const simge = sakla(ad => resim(SIMGE[ad]).tuval());
/* Haritanın üstünde uçan papağan, sağa bakar; f: 0 kanat yukarıda, 1 aşağıda */
const UCAN = [['......kk............', '.....keak...........', '....keaak.....kkk...', '....keeaak...krrrk..', '.....keeaak.krrwkrk.', '.....kCeeaakrrrrkyyk', '......kCCeakrrrrkyk.', '..kkk..kCCkrrrrrk...', '.krryk.krrrrrrrk....', 'krrryykrrrrrrrk.....', '.kkkkrrrrrrrkk......', '.....kkkkkkk........'],
  ['....................', '..............kkk...', '.............krrrk..', '............krrwkrk.', '...........krrrrkyyk', '..........krrrrrkyk.', '..kkk..kkkrrrrrk....', '.krrykkrrrrrrrk.....', 'krrryykrkeeaakk.....', '.kkkkrrkeeaak.......', '.....kkkeeaak.......', '.......kCeaak.......', '........kCCk........', '.........kk.........']];
export const papaganUcan = sakla((f, sola) => { const s = resim(UCAN[f]); return (sola ? s.ayna() : s).tuval(); });
/* Yakın plandaki yüzen sandık: yandan, suya batık */
export const yuzenBuyuk = sakla(() => { const w = 64, h = 50, s = new Yuzey(w, h); for (let y = 2; y < h - 2; y++) for (let x = 3; x < w - 3; x++) { const t = Math.floor((y - 2) / 9), k = (y - 2) % 9; s.p(x, y, k === 8 ? K.ahsapK : k === 0 ? K.kupeste : kar(x >> 2, t, 5) > .8 ? K.ahsap : K.ahsapA); } for (const x of [3, w - 12]) for (let y = 2; y < h - 2; y++) for (let i = 0; i < 9; i++) s.p(x + i, y, i === 0 ? K.kupeste : i === 8 ? K.ahsapK : K.ahsap); for (const y of [2, h - 9]) s.kutu(3, y, w - 6, 7, K.ahsap), s.kutu(3, y, w - 6, 1, K.kupeste), s.kutu(3, y + 6, w - 6, 1, K.ahsapK); for (const [x, y] of [[6, 4], [w - 9, 4], [6, h - 7], [w - 9, h - 7]]) s.kutu(x, y, 3, 3, K.demirA); const S = ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..']; for (const [r, c] of [[1, K.cizgi], [0, K.altinA]]) S.forEach((sat, j) => [...sat].forEach((q, i) => { if (q === '#') s.kutu(23 + i * 4 - r, 11 + j * 4 - r, 4 + 2 * r, 4 + 2 * r, c); })); return s.cerceve(K.cizgi).tuval(); });

/* ==== ÇERÇEVELER (9 parça; kenar 8 piksel) ==== */
export const cerceve = sakla(ad => {
  const N = 24, s = new Yuzey(N, N);
  if (ad === 'kagit') { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const e = Math.min(x, y, N - 1 - x, N - 1 - y), cx = Math.min(x, N - 1 - x), cy = Math.min(y, N - 1 - y); if (cx + cy < 3) continue; s.p(x, y, e === 0 || cx + cy === 3 ? K.cizgi : e === 1 ? K.kagitKK : e === 2 ? K.kagitK : e === 3 && (x + y) % 5 === 0 ? K.kagitK : K.kagit); } }
  else if (ad === 'ahsap') { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const e = Math.min(x, y, N - 1 - x, N - 1 - y); s.p(x, y, e === 0 ? K.cizgi : e === 1 ? (y < x && y < N - 1 - x) || x === 1 ? K.kupeste : K.ahsap : e < 5 ? K.ahsapA : e === 5 ? K.ahsapK : K.ahsap); } for (const [x, y] of [[3, 3], [20, 3], [3, 20], [20, 20]]) { s.daire(x + .5, y + .5, 1.8, K.altinK); s.p(x, y, K.altinA); } }
  else if (ad === 'plaka') { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const cx = Math.min(x, N - 1 - x), cy = Math.min(y, N - 1 - y); if (cx + cy < 2) continue; const e = Math.min(cx, cy); s.p(x, y, e === 0 || cx + cy === 2 ? K.cizgi : e === 1 ? K.siyahA : K.siyah); } }
  else { const [A, O, D, C] = { dugme: [K.kagitA, K.kagitK, K.kagitKK, K.cizgi], kirmizi: [K.kirmiziA, K.kirmizi, K.kirmiziK, K.cizgi], altin: [K.altinA, K.altin, K.altinK, K.cizgi], yesil: [rk('7cc466'), rk('3f8a41'), rk('2a6636'), K.cizgi], mavi: [rk('7fd3dc'), rk('27829c'), rk('175a72'), K.cizgi] }[ad.replace('-b', '')], bas = ad.endsWith('-b');
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const cx = Math.min(x, N - 1 - x), cy = Math.min(y, N - 1 - y); if (cx + cy < 2) continue; if (bas && y < 2) continue; s.p(x, y, cx === 0 || y === (bas ? 2 : 0) || y === N - 1 || cx + cy === 2 ? C : !bas && y > N - 4 ? D : y === (bas ? 3 : 1) || (cx === 1 && !bas) ? (bas ? D : A) : O); } }
  return s.tuval();
});
