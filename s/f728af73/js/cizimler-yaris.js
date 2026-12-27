/* GEMİ YARIŞI çizimleri: kıvrılan su yolu (parça parça, ilerledikçe üretilir), ağaçlar, tabelalar, girdap, dümen simidi, tamir çekici.
   SuYolu dünyayı bir kameradan çizer (yarışta kamera dönmez, yalnız kayar). Kural ve parkur: yaris-kural.js */
import * as C from './cizimler.js';
import * as M from './cizimler-mini.js';
import { K, RENK, Yuzey, kar, doku, bayer, koyult, saydam, rk } from './piksel.js';
import { YARIS } from './yaris-kural.js';
import { bosta } from './araclar.js';
const sakla = f => { const m = new Map(); return (...a) => { const k = a.join(); if (!m.has(k)) m.set(k, f(...a)); return m.get(k); }; }, PI = Math.PI;
const N = 128, GENIS = 46;                                             // parçanın boyu; su yolunun kıyısından içeri ne kadar kara ayrıntılı

/* Tepeden palmiye, kendi gölgesiyle */
const agac = sakla(no => { const s = new Yuzey(38, 38), g = new Yuzey(38, 38); C.palmiye(s, 18, 17, no * 7 + 3); g.daire(21, 21, 11, saydam(K.golge, .3)); g.bas(0, 0, s); return g.tuval(); });
const cali = sakla(no => { const s = new Yuzey(16, 14); for (const [x, y, r] of [[5, 8, 4], [10, 7, 4.4], [8, 5, 3.6]]) { s.daire(x, y, r, K.yaprakK); s.daire(x - .6, y - .8, r - 1.1, no % 2 ? K.yaprak : K.otK); s.daire(x - 1.2, y - 1.6, r - 2.6, K.yaprakA); } return s.cerceve(K.cizgi).tuval(); });
/* Dönemeç tabelası: gidiş yönünü gösteren ok; burnu yukarı çizilir */
const tabela = sakla(f => { const s = new Yuzey(20, 15); s.kutu(1, 1, 18, 13, f ? K.altin : K.kirmizi); for (let j = 0; j < 7; j++) for (const y of [0, 1, 2]) for (const x of [9 - j, 10 + j]) s.p(x, 3 + j + y - 1, f ? K.cizgi : K.yelkenA); return s.cerceve(K.cizgi).tuval(); });
/* Girdap: içe dönen köpük */
export const girdap = sakla(f => { const n = 44, m = n / 2, s = new Yuzey(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x + .5 - m, dy = y + .5 - m, e = Math.hypot(dx, dy); if (e > 21) continue; const a = Math.atan2(dy, dx) - e * .3 + f / 8 * PI, v = Math.sin(a * 2), u = e / 21; if (u < .2) s.p(x, y, u < .11 ? rk('0f2f4c') : rk('174a6b')); else if (v > .55 - u * .1) s.p(x, y, bayer(x, y) < 1.25 - u ? K.kopuk : K.kopukK); else if (v > -.1 && bayer(x, y) < 1.1 - u) s.p(x, y, saydam(K.sig, .75)); else if (bayer(x, y) < 1.05 - u) s.p(x, y, saydam(rk('174a6b'), .6)); } return s.tuval(); });
/* Dümen simidi. R: yarıçap (50 çizimin asıl boyu), f: 45 derecenin sekizde biri; baş sapı (kırmızı sargılı) ayrıca çizilir */
const simitGovde = sakla((f, R) => {
  const k = R / 50, n = 2 * Math.ceil(54 * k), m = n / 2, s = new Yuzey(n, n), g = new Yuzey(n, n), a0 = f / 8 * PI / 4;
  for (let i = 0; i < 8; i++) { const a = a0 + i * PI / 4 - PI / 2, c = Math.cos(a), d = Math.sin(a); for (let j = 7; j < 51; j += .4) { const r = j < 38 ? 2.2 : j < 41 ? 1.7 : 3.2 - Math.abs(j - 46) * .26; for (let q = -r; q <= r; q += .4) g.p(Math.round(m + (c * j - d * q) * k), Math.round(m + (d * j + c * q) * k), q < -r * .3 ? K.kupeste : q < r * .45 ? K.ahsapA : K.ahsap); } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (x + .5 - m) / k, dy = (y + .5 - m) / k, e = Math.hypot(dx, dy), isik = -dx * .5 - dy * .85; if (e < 39.5 && e > 29.5) g.p(x, y, e > 38 || e < 31 ? K.ahsapK : e > 34 && e < 35 ? K.ahsapK : isik > 16 ? K.kupeste : isik > -10 ? K.ahsapA : K.ahsap); if (e < 10.5) g.p(x, y, e > 9 ? K.altinK : e > 4.6 ? (isik > 0 ? K.altinA : K.altin) : e > 3.7 ? K.altinK : K.ahsapK); }
  s.bas(0, 0, g.cerceve(K.cizgi)); return s.tuval();
});
/* a: simidin açısı; kırmızı baş sapın ucundaki ok geminin gideceği yönü gösterir */
export function simitCiz(g, x, y, a, R = 50) {
  const k = R / 50, r0 = Math.round(56 * k); g.fillStyle = 'rgba(20,14,30,.34)'; for (let j = -r0; j <= r0; j++) { const n = Math.round(Math.sqrt(r0 * r0 - j * j)); g.fillRect(x - n, y + j, 2 * n, 1); } const u = ((a / (PI / 4)) % 1 + 1) % 1, s = simitGovde(Math.round(u * 8) % 8, R); g.drawImage(s, x - s.width / 2, y - s.height / 2);
  const c = Math.sin(a), d = -Math.cos(a); for (const [bas, son, r, renk] of [[41, 52, 4, '#2a1620'], [42, 51, 3, '#c93a3f'], [42, 51, 1, '#f58b78'], [40, 42, 4, '#f9c74c']]) { g.fillStyle = renk; for (let j = bas * k; j <= son * k; j += .7) g.fillRect(Math.round(x + c * j - (r === 1 ? d * -1.6 : 0)) - (r >> 1), Math.round(y + d * j - (r === 1 ? c * 1.6 : 0)) - (r >> 1), r, r); }
  yonOku(g, x + c * (r0 + 9), y + d * (r0 + 9), a, 8, '#f9c74c');
}
/* Ucu a yönüne bakan küçük ok */
export function yonOku(g, x, y, a, boy, renk) { const c = Math.sin(a), d = -Math.cos(a); for (const [k, b, r] of [[boy + 1.6, 1.2, '#2a1620'], [boy, 0, renk]]) { g.fillStyle = r; for (let i = -b; i <= k; i += .5) { const e = (k - i) * .72; for (let j = -e; j <= e; j += .5) g.fillRect(Math.round(x + c * i - d * j), Math.round(y + d * i + c * j), 1, 1); } } }
/* Tamir çekici: q 0-1 vuruş */
export const cekic = sakla(() => { const s = new Yuzey(18, 22); s.kutu(8, 7, 3, 14, K.ahsapA); s.kutu(8, 7, 1, 14, K.kupeste); s.kutu(2, 2, 14, 7, K.demirO); s.kutu(2, 2, 14, 2, K.demirI); s.kutu(2, 7, 14, 2, K.demir); return s.cerceve(K.cizgi).tuval(); });
/* Dönemeç uyarısı: 'u' geri dönen ok, 'zikzak' kırık ok; yon 1 sağa */
export const donemec = sakla((ad, yon) => {
  const s = new Yuzey(34, 34), c = K.yelkenA, ok = (x, y, dx, dy) => { for (let i = 0; i < 7; i++) for (let j = -i; j <= i; j++) s.p(Math.round(x - dx * i + dy * j), Math.round(y - dy * i - dx * j), c); };
  for (let y = 0; y < 34; y++) for (let x = 0; x < 34; x++) if (Math.abs(x - 16.5) + Math.abs(y - 16.5) < 17.5) s.p(x, y, Math.abs(x - 16.5) + Math.abs(y - 16.5) > 15.4 ? K.yelkenA : K.kirmizi);
  if (ad === 'u') { s.kutu(10, 13, 4, 12, c); for (let a = 0; a <= PI; a += .05) for (const r of [5, 6, 7, 8]) s.p(Math.round(17 - Math.cos(a) * r * .8), Math.round(14 - Math.sin(a) * r), c); s.kutu(21, 13, 3, 4, c); ok(22, 23, 0, 1); } else { s.cizgi(12, 26, 20, 20, c, 4); s.cizgi(20, 20, 12, 14, c, 4); s.cizgi(12, 14, 17, 11, c, 4); ok(23, 7, .7, -.7); }
  return (yon < 0 ? s.ayna() : s).cerceve(K.cizgi).tuval();
});

export class SuYolu {
  constructor(P) {
    this.P = P; this.parca = new Map(); this.desen = []; const { X, Y, A, uzun, donus, yer } = P, n = X.length, H = YARIS.yari - 10, uzak = (x, y) => { let e = 1e9; for (let i = 0; i < n; i += 2) { const a = X[i] - x, b = Y[i] - y, u = a * a + b * b; if (u < e) e = u; } return Math.sqrt(e); };
    this.agac = []; for (let s = 8, i = 0; s < uzun + 40; s += 15, i++) for (const y of [-1, 1]) { const u = YARIS.yari + 18 + kar(i, y, 5) * 58, p = yer(Math.min(s + kar(i, y, 7) * 12, uzun + 40), y * u / H); if (kar(i, y, 3) > .5 || uzak(p.x, p.y) < YARIS.yari + 15 || this.agac.some(a => (a.x - p.x) ** 2 + (a.y - p.y) ** 2 < 24 * 24)) continue; this.agac.push({ x: p.x, y: p.y, c: kar(i, y, 9) < .7 ? agac(i % 6) : cali(i % 2) }); }
    /* Tabelalar keskin dönüşlerin dış kıyısında durur */
    this.tabela = []; for (const b of donus) if (b.ad === 'u') for (let i = 0; i < 6; i++) { const s = b.bas + (b.son - b.bas) * (.16 + i * .135), q = yer(s, -b.yon * (YARIS.yari + 15) / H); if (uzak(q.x, q.y) > YARIS.yari + 9) this.tabela.push({ ...q, no: i }); }
    this.kutu = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)];
  }
  /* Bir kıyı parçası { c: resim, su, kara: içinde var mı }; suyun olduğu yer saydam. Kenarında bir piksel pay var, dönünce parçaların arası açılmaz. */
  parcaCiz(a, b) {
    const ad = a + ',' + b; if (this.parca.has(ad)) return this.parca.get(ad); const { X, Y } = this.P, S = N + 2, s = new Yuzey(S, S), x0 = a * N - 1, y0 = b * N - 1, R = YARIS.yari + GENIS, L = []; for (let i = 0; i < X.length; i++) if (X[i] > x0 - R && X[i] < x0 + S + R && Y[i] > y0 - R && Y[i] < y0 + S + R) L.push(i);
    const G = 8, W = Math.ceil(S / G) + 2, D = new Float32Array(W * W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { let e = R * R; const px = x0 + i * G, py = y0 + j * G; for (const k of L) { const u = X[k] - px, v = Y[k] - py, w = u * u + v * v; if (w < e) e = w; } D[j * W + i] = Math.sqrt(e); }
    const yesil = rk('4f8a3b'); let su = false, kara = false; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = x >> 3, j = y >> 3, u = (x & 7) / 8, v = (y & 7) / 8, q = j * W + i, wx = x0 + x, wy = y0 + y; let d = (D[q] * (1 - u) + D[q + 1] * u) * (1 - v) + (D[q + W] * (1 - u) + D[q + W + 1] * u) * v - YARIS.yari; if (d < GENIS - 6) d += (doku(wx / 9, wy / 9, 5) - .5) * 6; if (d < -9) { su = true; continue; } kara = true;
      if (d < 0) { su = true; if (d > -2 && kar(wx, wy, 2) > .25) s.p(x, y, K.kopuk); else if (bayer(wx, wy) < (d + 9) / 10) s.p(x, y, saydam(K.sig, .5)); continue; }
      const n = doku(wx / 11, wy / 11, 8) + (bayer(wx, wy) - .5) * .3; s.p(x, y, d < 5 ? (kar(wx, wy, 4) > .95 ? K.kumK : K.kum) : d < 7 ? K.kumK : d < 8.2 ? K.kumI : d < 9.5 ? K.otKK : n > .6 ? K.ot : n > .3 ? K.otK : yesil);
    }
    const o = { c: s.tuval(), su, kara }; this.parca.set(ad, o); return o;
  }
  /* Yol boyunca görünecek parçaları boş zamanda üretir */
  hazirla(durdu = () => false) { const G = new Set(), L = []; for (let i = 0; i < this.P.X.length; i += 12) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const p = Math.floor(this.P.X[i] / N) + a, q = Math.floor(this.P.Y[i] / N) + b, ad = p + ',' + q; if (!G.has(ad)) { G.add(ad); L.push(() => { if (!durdu()) this.parcaCiz(p, q); }); } } bosta(L); }

  /* kam: { x, y, a: bakış yönü, mx, my: geminin ekrandaki yeri, w, h } */
  kamera(kam) { this.k = kam; this.co = Math.cos(kam.a); this.si = Math.sin(kam.a); }
  /* Dünyadan ekrana */
  E(x, y) { const { k, co, si } = this, a = x - k.x, b = y - k.y; return [k.mx + a * co + b * si, k.my - a * si + b * co]; }
  gorunur(x, y, pay = 30) { const [a, b] = this.E(x, y); return a > -pay && a < this.k.w + pay && b > -pay && b < this.k.h + pay; }
  donuk(g, x, y, a, f) { const [ex, ey] = this.E(x, y); g.save(); g.translate(Math.round(ex), Math.round(ey)); g.rotate(a - this.k.a); f(); g.restore(); }
  /* Su, çizgiler, dümen suyu ve kıyı. alt(g): kıyıdan önce çizilecekler (izler, oklar). Su yalnız su olan parçalara çizilir: geniş ekranda işlemciyi yormasın */
  zemin(g, t, alt) {
    const { k, P } = this, { w, h } = k, R = Math.hypot(Math.max(k.mx, w - k.mx), Math.max(k.my, h - k.my)) + 4, f = Math.floor(t * 7) % 12, L = [], donuk = i => { g.save(); g.translate(k.mx, k.my); g.rotate(-k.a); g.translate(-k.x, -k.y); i(); g.restore(); }; g.imageSmoothingEnabled = false; let uret = 0;
    const x0 = Math.floor((k.x - R) / N), x1 = Math.floor((k.x + R) / N), y0 = Math.floor((k.y - R) / N), y1 = Math.floor((k.y + R) / N); for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) if (this.gorunur((a + .5) * N, (b + .5) * N, N * .72)) L.push([a * N, b * N, this.parca.has(a + ',' + b) || ++uret <= 6 ? this.parcaCiz(a, b) : null]);
    g.fillStyle = '#2b7ea9'; g.fillRect(-4, -4, w + 8, h + 8); this.desen[f] ||= (() => { const c = document.createElement('canvas'), u = C.su(f), q = c.getContext('2d'); c.width = u.width; c.height = u.height; q.fillStyle = '#2b7ea9'; q.fillRect(0, 0, c.width, c.height); q.drawImage(u, 0, 0); return g.createPattern(c, 'repeat'); })();
    donuk(() => { g.fillStyle = this.desen[f]; for (const [x, y, p] of L) if (p?.su) g.fillRect(x - 1, y - 1, N + 2, N + 2);
      for (const [s, tur] of [[14, 0], [P.uzun, 1]]) { const p = P.yer(s); if (Math.hypot(p.x - k.x, p.y - k.y) > R + 60) continue; g.save(); g.translate(p.x, p.y); g.rotate(p.a); const y = YARIS.yari; g.drawImage(M.damali(y * 2, 0), -y, -6); if (tur) g.drawImage(M.damali(y * 2, 4), -y, -18); g.restore(); } });
    alt?.(g); donuk(() => { for (const [x, y, p] of L) if (!p) { g.fillStyle = '#5f9a43'; g.fillRect(x, y, N, N); } else if (p.kara) g.drawImage(p.c, x - 1, y - 1); });
    for (const q of this.tabela) if (this.gorunur(q.x, q.y)) this.donuk(g, q.x, q.y, q.a, () => g.drawImage(tabela((Math.floor(t * 5) - q.no) % 6 === 0 ? 1 : 0), -10, -8));
  }
  /* Bayraklı bitiş direkleri ve ağaçlar: gemilerin üstünde kalır */
  ust(g, t) { const { P } = this; for (const a of this.agac) { const [x, y] = this.E(a.x, a.y); if (x > -24 && x < this.k.w + 24 && y > -24 && y < this.k.h + 24) g.drawImage(a.c, Math.round(x - a.c.width / 2), Math.round(y - a.c.height / 2)); } for (const y of [-1, 1]) { const p = P.yer(P.uzun, y * (YARIS.yari + 5) / (YARIS.yari - 10)); if (this.gorunur(p.x, p.y)) { const [a, b] = this.E(p.x, p.y); g.drawImage(C.bayrak(1, Math.floor(t * 6) % 4), Math.round(a) - 1, Math.round(b) - 16); } } }
  /* Gemi: bakış yönüne göre beş derecelik adımlarla döndürülmüş resim */
  gemi(g, x, y, a, renk, saydamlik = 1) { const [ex, ey] = this.E(x, y), d = Math.round((a - this.k.a) * 36 / PI), c = M.gemiDon(2, renk, ((d % 72) + 72) % 72), n = c.c.width >> 1; g.globalAlpha = saydamlik; g.drawImage(c.golge, Math.round(ex) - n + 2, Math.round(ey) - n + 2); g.drawImage(c.c, Math.round(ex) - n, Math.round(ey) - n); g.globalAlpha = 1; return [ex, ey]; }
  /* Küçük harita: yolun tamamı; noktalar her karede üstüne konur */
  kucuk(en = 46, boy = 104) { const { P, kutu: [x0, y0, x1, y1] } = this, q = Math.min((en - 10) / (x1 - x0), (boy - 10) / (y1 - y0)), w = Math.round((x1 - x0) * q) + 10, h = Math.round((y1 - y0) * q) + 10, s = new Yuzey(w, h); this.kq = v => [Math.round((v.x - x0) * q + 5), Math.round((v.y - y0) * q + 5)]; s.kutu(0, 0, w, h, saydam(K.kagit, .92)); for (const [r, c] of [[2.4, rk('8a5a34')], [1.4, rk('2b7ea9')]]) for (let i = 0; i * YARIS.adim < P.uzun; i += 2) { const [x, y] = this.kq({ x: P.X[i], y: P.Y[i] }); s.daire(x + .5, y + .5, r, c); } const [bx, by] = this.kq(P.yer(P.uzun)); s.kutu(bx - 2, by - 2, 5, 5, K.yelkenA); s.p(bx - 1, by - 1, K.siyah); s.p(bx + 1, by - 1, K.siyah); s.p(bx, by, K.siyah); s.p(bx - 1, by + 1, K.siyah); s.p(bx + 1, by + 1, K.siyah); return s.cerceve(K.cizgi, true).tuval(); }
}
