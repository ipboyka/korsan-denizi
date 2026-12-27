/* YAKIN PLAN — bir atışın filmi: top namludan çıkar, kamera peşinden gider, top sise dalar; sis açılınca sonuç görünür.
   ıska: deniz fışkırır, yakına düştüyse siste bir gemi gölgesi sallanır · sandık: yüzen sandık parçalanır, içindeki yükselir · isabet: dalgalanan büyük bir yelken delinir (geminin boyu belli olmaz) · battı: bütün gemi görünür ve batar · kalkan: top seker, ayna geri yollar.
   Ekrana dokununca hızlanır. Hava oyunun turuna göre değişir: gündüz, gün batımı, gece. */
import * as C from './cizimler.js';
import { gok, gokCiz, bulut, dalga, dalgaY, sisKume, sisRengi } from './manzara.js';
import { K, RENK, kar } from './piksel.js';
import { SANDIKTAN } from './dunya.js';
import { ses } from './ses.js';
const SURE = { ucus: 1.15, sis: .55, iska: 1.45, isabet: 1.75, batti: 3.1, kalkan: 1.4, sandik: 2 }, DUSUS = .32;      // DUSUS: sonuç sahnesinde topun varış anı
const BULUT = { gunduz: ['ffffff', 'cfe6ee'], aksam: ['f7a07a', 'c9607a'], gece: ['4a5c92', '2c3a6c'] }, OLCU = { ucus: [165, 265], iska: [165, 265], sandik: [165, 265], isabet: [146, 212], kalkan: [146, 212], batti: [116, 186] }, YAZI = { iska: ['ISKA', '#d9f4f2'], isabet: ['İSABET!', '#ffd54a'], batti: ['BATTI!', '#ff8a6a'], kalkan: ['KALKAN!', '#ffe58a'] };
export const GEMI_ADI = { 1: 'Kayık', 2: 'Brik', 3: 'Kalyon' };
export const havaTuru = tur => tur < 4 ? 'gunduz' : tur < 8 ? 'aksam' : 'gece';
const kup = q => 1 - (1 - q) ** 3, sin_ = Math.sin, css = c => '#' + (c & 255).toString(16).padStart(2, '0') + (c >> 8 & 255).toString(16).padStart(2, '0') + (c >> 16 & 255).toString(16).padStart(2, '0');
export class YakinPlan {
  constructor(sahne, { hava = 'gunduz' } = {}) { this.s = sahne; this.hava = hava; this.z = 0; this.ad = null; this.O = document.createElement('canvas'); this.O.width = C.YELKEN.w; this.O.height = C.YELKEN.h; }
  olc() { const { s } = this, [w, h] = OLCU[this.boy || 'ucus']; s.olcek(Math.max(1, Math.round(Math.min(s.W / w, s.H / h)))); }      // her sahnenin yakınlığı ayrı: batan gemi en yakından
  ac() { document.querySelectorAll('.ucan-yazi').forEach(e => e.remove()); this.olc(); this.s.ciz = (g, t, dt) => this.ciz(g, t, dt); this.s.dokun = { bas: () => { this.hizli = true; } }; }
  temizle() { document.querySelectorAll('.film-yazi').forEach(e => e.remove()); }
  kapat() { this.s.dokun = {}; this.temizle(); }
  asama(ad, olaylar = [], boy = ad) { this.boy = boy; this.olc(); this.ad = ad; this.z = 0; this.dur = 0; this.olaylar = olaylar; this.s.hemen(); return new Promise(r => { this.bitti = r; }); }

  /* a: { sonuc: i | v | k, batan }, renkler: atan ve hedef. kisa: uçuş atlanır, cabuk: uçuş çok hızlı. Söz, sonuç göründüğünde `gorundu` çağırır, film bitince çözülür. */
  async goster(a, { atan, hedef, kisa = false, cabuk = false, hiz = 1, gorundu } = {}) {
    this.atan = atan; this.hedef = hedef; this.a = a; this.hizli = false; this.hiz = hiz; this.temizle(); const ad = a.sonuc === 'k' ? 'kalkan' : a.sandik ? 'sandik' : a.sonuc === 'i' ? 'iska' : a.batan ? 'batti' : 'isabet';
    if (!kisa) { ses.atis(); if (cabuk) this.hiz = 2.8; await this.asama('ucus', [[.55, () => ses.islik(cabuk ? .7 : 1.1)]]); this.hiz = hiz; }
    await this.asama('sis', [], ad); const yaz = [DUSUS + .1, () => { this.yazi(ad); gorundu?.(); }];
    await this.asama(ad, { iska: [[DUSUS, () => ses.su()], yaz, [DUSUS + .35, () => { if (a.yakin) { ses.catirti(); ses.titre(30); } else ses.marti(); }]], sandik: [[DUSUS, () => { this.vur(.07); ses.catirti(); ses.titre(50); }], [DUSUS + .18, () => ses.sandik()], [DUSUS + .3, yaz[1]]], isabet: [[DUSUS, () => { this.vur(.085); ses.patlama(); ses.yirtik(); ses.titre(60); }], yaz], kalkan: [[DUSUS, () => { this.vur(.06); ses.kalkan(); }], yaz],
      batti: [[DUSUS, () => { this.vur(.085); ses.patlama(); ses.titre([70, 60, 90]); }], [.62, () => { this.vur(); ses.patlama(); }], [.86, () => ses.catirti()], [.95, () => { this.vur(); ses.patlama(); this.yazi(ad); gorundu?.(); }], [1.35, () => ses.batma()]] }[ad]);
  }
  vur(dur = 0) { this.sars = this.z; this.dur = dur; }                 // sarsıntı ve çarpma anında kısa donma
  yazi(ad) { const { a } = this, [m, r] = ad === 'sandik' ? [SANDIKTAN[a.sandik][1], '#ffe58a'] : ad === 'kalkan' && a.ayna ? ['AYNA!', '#cdeef5'] : ad === 'iska' && a.yakin ? ['YAKIN!', '#ffd54a'] : YAZI[ad], alt = ad === 'batti' ? GEMI_ADI[a.batan.boy] + (a.ganimet ? ` · +${a.ganimet} kredi` : '') : ad === 'sandik' ? SANDIKTAN[a.sandik][2] : ad === 'iska' && a.yakin ? 'Bitişik karede gemi var' : ad === 'kalkan' && a.ayna ? 'Top geri dönüyor' : '', e = document.createElement('div'); this.temizle(); e.className = 'film-yazi'; e.innerHTML = `<p style="color:${r}">${m}</p>${alt ? `<p class="alt">${alt}</p>` : ''}`; document.getElementById('yazilar').append(e); setTimeout(() => e.remove(), 2600); }

  ciz(g, t, dt) {
    let q = dt * (this.hizli ? 4 : this.hiz || 1); if (this.dur > 0) { this.dur -= dt; q = 0; } this.z += q; const { z, ad } = this; if (!ad) { g.fillStyle = '#140e1e'; g.fillRect(0, 0, this.s.w, this.s.h); return; }
    while (this.olaylar.length && z >= this.olaylar[0][0]) this.olaylar.shift()[1]();
    const e = this.sars !== undefined && z >= this.sars ? 1 - (z - this.sars) / .42 : 0; if (e > 0 && e <= 1) g.translate(Math.round(sin_(t * 97) * 4 * e), Math.round(Math.cos(t * 83) * 4 * e));
    this['c_' + ad](g, t, Math.min(z, SURE[ad])); g.setTransform(1, 0, 0, 1, 0, 0);
    if (z >= SURE[ad] && this.bitti) { const b = this.bitti; this.bitti = null; this.sars = undefined; b(); }
  }

  /* ---- uçuş: kamera topu izler ---- */
  c_ucus(g, t, z) {
    const { w, h } = this.s, { hava } = this, q = z / SURE.ucus, yk = p => 26 + 640 * p * (1 - p), X = q * 620, Y = yk(q), bx = Math.round(w * (.56 - .24 * kup(Math.min(1, q * 2.6)) + q * .14)), by = Math.round(h * (.44 - sin_(q * 3.14) * .06)), uf = Math.round(by + Y), kx = X - bx;
    g.drawImage(gok(w, h, hava), 0, 0); const [r1, r2] = BULUT[hava];
    for (let i = 0; i < 7; i++) { const p = .22 + (i % 3) * .24, bw = 46 + (i % 4) * 16, n = w + bw * 2; g.drawImage(bulut(bw, 20 + (i % 3) * 5, i + 3, r1, r2), Math.round((((i * 143 - kx * p) % n) + n) % n - bw), Math.round(h * (.05 + i * .125) + (Y - 26) * p * .55)); }
    if (uf < h) { dalga(g, t, { y: uf, w, alt: h, sira: 0, tur: hava }); g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 16; i++) { const n = w + 30, y = uf + 7 + i * 8; g.fillRect(Math.round((((i * 61 - kx * (.7 + i * .06)) % n) + n) % n - 15), y, 5 + i, 1); } }
    const gx = Math.round(-38 - kx); if (gx > -90) { const c = C.yanGemiC(this.atan, 0, Math.floor(t * 7) % 4, 0), P = C.PROFIL[3]; g.drawImage(c, gx - P.orta, uf - P.su + 3); dalga(g, t, { y: uf + 4, w, alt: h, sira: 1, tur: hava }); }
    if (z < .5) { const f = Math.floor(z * 20); if (f < C.PAT) g.drawImage(C.patlama(f), Math.round(-kx) - 24, uf - 52); }
    for (let j = 9; j > 0; j--) { const p = q - j * .017; if (p < 0) continue; const c = C.puf(Math.max(4, 19 - j), 2, Math.max(1, 6 - (j >> 1))); g.drawImage(c, Math.round(bx + (p - q) * 620 - c.width / 2), Math.round(by - (yk(p) - Y) - c.height / 2)); }
    const c = C.gulle(21); g.drawImage(c, bx - (c.width >> 1), by - (c.height >> 1)); if (q > .7) this.sisCiz(g, t, Math.min(1, (q - .7) / .3), 1);
  }
  /* Sis: oran 1 iken ekranı kaplar. yon 1: sağdan gelir, 0: ortadan iki yana açılır. */
  sisCiz(g, t, oran, yon, kat = 0) {
    const { w, h } = this.s, e = 1 - oran; if (oran <= 0) return; if (oran >= 1 && !kat) { g.fillStyle = sisRengi(this.hava); g.fillRect(0, 0, w, h); }
    for (let r = 0, y = -34; y < h + 6; y += 34, r++) for (let c = 0, x = -56 + (r % 2) * 25; x < w + 10; x += 50, c++) { if (kat && (r + c) % 2) continue; const i = r * 7 + c * 3, s = sisKume(this.hava, i % 5), git = yon ? (w + 120) * e * (1 + kar(i, 1, 3) * .35) : (x + 56 < w / 2 ? -1 : 1) * e * e * (w * .8 + 70) * (.75 + kar(i, 2, 3) * .6); g.drawImage(s, Math.round(x + git + sin_(t * 1.6 + i) * 5), Math.round(y + Math.cos(t * 1.3 + i * 2) * 3)); }
  }
  c_sis(g, t, z) { const { w, h } = this.s, q = z / SURE.sis; this.sisCiz(g, t, 1, 0); const c = C.gulle(Math.round(21 - q * 5)), top = a => { g.globalAlpha = a; g.drawImage(c, Math.round(w * (.46 + q * .04) - c.width / 2), Math.round(h * (.36 + q * q * .2) - c.height / 2)); g.globalAlpha = 1; }; top(.8 - q * .4); this.sisCiz(g, t + 5, 1, 0, 1); top(.34 - q * .2); }

  /* ---- ıska ---- */
  c_iska(g, t, z) {
    const { w, h } = this.s, { hava } = this, uf = Math.round(h * .3), mx = Math.round(w / 2), my = Math.round(h * .66), s = z - DUSUS; gokCiz(g, t, w, h, hava, uf); dalga(g, t, { y: uf, w, alt: h, sira: 0, tur: hava }); if (this.a.yakin) this.golge(g, t, s, uf); [[14, 1], [Math.round(h * .16), 2], [Math.round(h * .4), 3]].forEach(([y, sira]) => dalga(g, t, { y: uf + y, w, alt: h, sira, tur: hava }));
    for (const [x, y, d] of [[.17, .5, -1], [.82, .46, 1]]) { const u = Math.max(0, s - .05), q = u * u; g.drawImage(C.martiKoyu(s < .05 ? 1 : Math.floor(t * 13 + x * 9) % 4), Math.round(w * x + d * q * 70) - 10, Math.round(h * y - u * 70 - q * 60 + sin_(t * 2 + x * 9) * 1.2) - 8); }
    if (s < 0) { const q = z / DUSUS, c = C.gulle(18), r = Math.round(3 + q * 9); g.fillStyle = 'rgba(10,30,56,.45)'; g.fillRect(mx - r, my - 1, 2 * r, 3); g.drawImage(c, Math.round(mx + 58 * (1 - q) - c.width / 2), Math.round(my - (1 - q * q) * h * .75 - c.height / 2)); }
    else {
      for (let r = 0; r < 4; r++) { const R = s * 78 - r * 17; if (R < 3) continue; g.fillStyle = r % 2 ? '#a5dfe2' : '#eafaf5'; for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283; if (kar(i, r, 3) > s * .7) g.fillRect(Math.round(mx + Math.cos(a) * R), Math.round(my + sin_(a) * R * .3), 2, 1); } }
      const su = (i, p) => { const a = -1.57 + (kar(i, 1, 5) - .5) * (i < 22 ? .55 : 2.1), v = (i < 22 ? 150 : 95) + kar(i, 2, 5) * 95; return [mx + Math.cos(a) * v * p, my + sin_(a) * v * p + 185 * p * p]; };
      for (let i = 0; i < 84; i++) for (let j = 7; j >= 0; j--) { const p = s - j * .022; if (p < 0) continue; const [x, y] = su(i, p); if (y > my + 3) continue; const b = Math.max(1, Math.round((i < 22 ? 6 : 4) * (1 - j * .08) * (1 - p * .7))); g.fillStyle = j > 4 ? '#6fd0cf' : j > 2 || i % 4 === 0 ? '#a5dfe2' : '#fffaf0'; g.fillRect(Math.round(x - b / 2), Math.round(y - b / 2), b, b + (j < 3 ? 2 : 0)); }   // fıskiye: her damlanın arkasında kuyruğu
      const n = Math.round(20 * Math.max(0, 1 - s * 1.1)); for (let j = 0; j < 7; j++) { g.fillStyle = j < 3 ? '#a5dfe2' : '#fffaf0'; g.fillRect(mx - n - 4 + j * 2, my + 3 - j, 2 * n + 8 - j * 4, 1); }
    }
    if (z < .34) this.sisCiz(g, t, 1 - z / .34, 0);
  }

  /* Yakın düşen topun dalgasıyla sallanan gemi gölgesi: yalnız iki direk ve yelken ucu görünür, hangi gemi olduğu anlaşılmaz */
  golge(g, t, s, uf) {
    const { w, h } = this.s, a = s < .1 ? 0 : Math.min(1, (s - .1) * 4), sal = sin_(t * 5) * .14 * Math.max(.25, 1.3 - s), x = Math.round(w * .74), y = uf + 24; if (!a) return; g.save(); g.globalAlpha = a * .55; g.translate(x, y + Math.round(sin_(t * 3) * 2)); g.rotate(sal); g.fillStyle = this.hava === 'gece' ? '#0a1430' : '#2a3a5c';
    for (const [dx, by, en] of [[-16, 62, 22], [14, 74, 26]]) { g.fillRect(dx - 1, -by, 3, by + 6); for (const [j, n] of [[.2, .7], [.5, 1]]) for (let i = 0; i < by * .24; i++) { const e = Math.round(en * n * .5 * (1 - .16 * sin_(i / (by * .24) * 3.14))); g.fillRect(dx - e, Math.round(-by * (1 - j) + i), 2 * e, 1); } g.fillRect(dx + 1, -by - 7, 9, 5); } g.restore(); g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) { const q = sisKume(this.hava, i); g.globalAlpha = .5; g.drawImage(q, Math.round(x - 70 + i * 26 + sin_(t + i) * 5), Math.round(y - 26 + (i % 2) * 9)); } g.globalAlpha = 1;
  }
  /* ---- yüzen sandık ---- */
  c_sandik(g, t, z) {
    const { w, h } = this.s, { hava } = this, uf = Math.round(h * .3), mx = Math.round(w / 2), my = Math.round(h * .62), s = z - DUSUS, c = C.yuzenBuyuk(); gokCiz(g, t, w, h, hava, uf); [[0, 0], [14, 1], [Math.round(h * .16), 2]].forEach(([y, sira]) => dalga(g, t, { y: uf + y, w, alt: h, sira, tur: hava })); const by = Math.round(my - 30 + sin_(t * 2.4) * 2);
    if (s < 0) { g.save(); g.translate(mx, by + 25); g.rotate(sin_(t * 1.9) * .06); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore(); }
    dalga(g, t, { y: my + 8, w, alt: h, sira: 3, tur: hava }); if (s < 0) { const q = z / DUSUS, k = C.gulle(18); g.drawImage(k, Math.round(mx + 58 * (1 - q) - k.width / 2), Math.round(by + 10 - (1 - q * q) * h * .7 - k.height / 2)); }
    else {
      const f = Math.floor(s * 20); for (let i = 0; i < 26; i++) { const a = -1.57 + (kar(i, 1, 6) - .5) * 3, v = 70 + kar(i, 2, 6) * 120, x = mx + Math.cos(a) * v * s * 1.2, y = by + 22 + sin_(a) * v * s + 190 * s * s; if (y > my + 26) continue; g.fillStyle = ['#a95e34', '#eeb562', '#86452a', '#55291b'][i % 4]; const d = Math.floor(t * 12 + i) % 2, n = 4 + i % 6; g.fillRect(Math.round(x), Math.round(y), d ? n : 3, d ? 3 : n); } if (f < C.PAT) g.drawImage(C.patlama(f), mx - 40, by - 18, 80, 80);
      const q = Math.min(1, Math.max(0, s - .12) * 2.6), e = kup(q), m = C.simge(SANDIKTAN[this.a.sandik][0]), k = 1 + Math.round(e * 3), yy = Math.round(by + 20 - e * h * .2 + sin_(t * 3) * 2); if (q > 0) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + t * .5, r1 = 30 + 6 * sin_(t * 4 + i), r2 = r1 + 14 * e; g.fillStyle = i % 2 ? 'rgba(255,229,138,.8)' : 'rgba(255,250,240,.7)'; for (let r = r1; r < r2; r += 2) g.fillRect(Math.round(mx + Math.cos(a) * r), Math.round(yy + sin_(a) * r), 2, 2); } g.imageSmoothingEnabled = false; g.drawImage(m, Math.round(mx - m.width * k / 2), Math.round(yy - m.height * k / 2), m.width * k, m.height * k); }
    }
    if (z < .34) this.sisCiz(g, t, 1 - z / .34, 0);
  }

  /* ---- yelken: isabet ve kalkan ---- */
  yelken(g, t, r, kor) {                                               // r: delik yarıçapı
    const { w, h } = this.s, Y = C.YELKEN, x = Math.round((w - Y.w) / 2) + 2, y = Math.round(h * .5 - Y.h * .46 + sin_(t * 1.3) * 2), o = this.O.getContext('2d'), f = Math.floor(t * (r ? 13 : 8)) % 8; o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, Y.w, Y.h); o.drawImage(C.yelkenYakin(this.hedef, f), 0, 0);
    if (r) { const m = C.DELIK / 2; o.globalCompositeOperation = 'destination-out'; o.drawImage(C.delikMaske(r), Y.dx - m, Y.dy - m); o.globalCompositeOperation = 'source-over'; o.drawImage(C.delikKenar(r, kor), Y.dx - m, Y.dy - m); }
    g.fillStyle = '#5e4034'; for (const [a, b, c, d] of [[x + 3, y + 12, -6, h * .02], [x + 118, y + 12, w + 6, h * .1], [x + 4, y + 121, -4, h * .98], [x + 117, y + 121, w + 4, h * .94]]) { const n = Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b))); for (let i = 0; i <= n; i++) g.fillRect(Math.round(a + (c - a) * i / n), Math.round(b + (d - b) * i / n), 1, 2); }   // halatlar
    g.fillStyle = '#55291b'; g.fillRect(x + 13, 0, 8, Math.max(0, y)); g.fillRect(x + 13, y + Y.h, 8, h); g.fillStyle = '#86452a'; g.fillRect(x + 14, 0, 5, Math.max(0, y)); g.fillRect(x + 14, y + Y.h, 5, h); g.fillStyle = '#a95e34'; g.fillRect(x + 15, 0, 2, Math.max(0, y)); g.fillRect(x + 15, y + Y.h, 2, h);
    g.drawImage(this.O, x, y); return [x + Y.dx, y + Y.dy];
  }
  arka(g, t) { const { w, h } = this.s, [r1, r2] = BULUT[this.hava]; g.drawImage(gok(w, h, this.hava), 0, 0); for (let i = 0; i < 5; i++) { const bw = 60 + i * 13, n = w + bw * 2; g.drawImage(bulut(bw, 24 + i * 3, i + 3, r1, r2), Math.round(w + bw - ((i * 101 + t * (26 + i * 9)) % n)), Math.round(h * (.04 + i * .2))); } }
  gelen(g, q, x, y) { const { w, h } = this.s, e = q * q, r = Math.round(46 - 34 * kup(q)), c = C.gulle(r), p = [w * .94 + (x - w * .94) * e, h * 1.05 + (y - h * 1.05) * kup(q)]; for (let j = 4; j > 0; j--) { const d = C.puf(Math.max(4, Math.round(r * (.8 - j * .1))), 2, 5 - j), u = Math.max(0, q - j * .07), v = u * u; g.drawImage(d, Math.round(w * .94 + (x - w * .94) * v - d.width / 2), Math.round(h * 1.05 + (y - h * 1.05) * kup(u) - d.height / 2)); } g.drawImage(c, Math.round(p[0] - c.width / 2), Math.round(p[1] - c.height / 2)); }
  c_isabet(g, t, z) {
    const { w, h } = this.s, s = z - DUSUS, R = RENK[this.hedef].p; this.arka(g, t); const [x, y] = this.yelken(g, t, s > 0 ? Math.max(1, Math.round(14 * kup(Math.min(1, s / .14)))) : 0, 1 + Math.floor(t * 9) % 4);
    if (s < 0) this.gelen(g, z / DUSUS, x, y);
    else {
      if (s > .12) for (const [a, b, k] of [[-19, 6, 0], [-6, 15, 3], [7, 9, 5]]) g.drawImage(C.yangin(Math.floor(t * 12 + k) % C.YAN), x + a, y + b - 19);
      for (let i = 0; i < 5; i++) { const q = (s * .8 + i / 5) % 1; if (s < q * .5) continue; const d = C.puf(Math.round(9 + q * 20), q < .5 ? 0 : 1, Math.max(1, Math.round((1 - q) * 6))); g.drawImage(d, Math.round(x + sin_(i * 2.4) * 8 + q * 22 - d.width / 2), Math.round(y - 6 - q * 66 - d.height / 2)); }
      const f = Math.floor(s * 19); if (f < C.PAT) g.drawImage(C.patlama(f), x - 52, y - 52, 104, 104); if (s < .05) { g.fillStyle = 'rgba(255,246,194,.5)'; g.fillRect(0, 0, w, h); }
      const renkler = [K.yelkenA, K.yelken, K.yelkenK, R.koyu, R.ana, K.ates2]; for (let i = 0; i < 40; i++) { const a = kar(i, 1, 8) * 6.283, v = 40 + kar(i, 2, 8) * 130, bx = x + Math.cos(a) * v * s * 1.1, by = y + sin_(a) * v * s - 36 * s + 170 * s * s; if (by > h) continue; const b = 2 + i % 3, don = Math.floor(t * 14 + i) % 2; g.fillStyle = css(renkler[i % 6]); g.fillRect(Math.round(bx), Math.round(by), don ? b + 1 : b, don ? b : b + 1); }   // yırtılan parçalar
    }
    if (z < .3) this.sisCiz(g, t, 1 - z / .3, 0);
  }
  c_kalkan(g, t, z) {
    const s = z - DUSUS, { ayna } = this.a, [r1, r2, r3] = ayna ? ['#8fd3e8', '#cdeef5', 'rgba(150,215,238,.3)'] : ['#f9c74c', '#ffe58a', 'rgba(249,199,76,.2)']; this.arka(g, t); const [x, y] = this.yelken(g, t, 0), R = 47 + (s > 0 ? sin_(Math.min(1, s * 5) * Math.PI) * 5 : 0), f = Math.floor(t * 9);
    for (let j = -Math.ceil(R); j <= R; j++) { const n = Math.sqrt(Math.max(0, R * R - j * j)); g.fillStyle = r3; g.fillRect(Math.round(x - n), y + j, Math.round(n * 2), 1); for (let q = -Math.round(n); q < n; q++) if ((q * 2 + j * 3 + f * 6 + 900) % 47 < 3) { g.fillStyle = 'rgba(255,250,240,.6)'; g.fillRect(x + q, y + j, 1, 1); } }
    for (let i = 0; i < 190; i++) { const a = i / 190 * 6.283; g.fillStyle = (i + f) % 7 < 2 ? '#fffaf0' : i % 2 ? r1 : r2; g.fillRect(Math.round(x + Math.cos(a) * R) - 1, Math.round(y + sin_(a) * R) - 1, 3, 3); }
    if (s < 0) this.gelen(g, z / DUSUS, x, y); else { const { w, h } = this.s, c = C.gulle(Math.round(Math.min(46, 13 + s * 60))); g.drawImage(c, Math.round(x - s * w * .75 - c.width / 2), Math.round(y - sin_(Math.min(1.6, s * 2.6)) * h * .18 + s * s * h * .95 - c.height / 2)); for (let r = 0; r < 2; r++) { const q = s * 1.7 - r * .16; if (q > 0 && q < 1) for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; if (kar(i, r, 6) > q) { g.fillStyle = '#fffaf0'; g.fillRect(Math.round(x + Math.cos(a) * (10 + q * 70)), Math.round(y + sin_(a) * (10 + q * 70)), 2, 2); } } } for (let i = 0; i < 26; i++) { const a = kar(i, 1, 9) * 6.283, v = 60 + kar(i, 2, 9) * 90; g.fillStyle = i % 3 ? r2 : '#fffaf0'; if (s < .7) g.fillRect(Math.round(x + Math.cos(a) * v * s), Math.round(y + sin_(a) * v * s + 90 * s * s), 2, 2); } }
    if (z < .3) this.sisCiz(g, t, 1 - z / .3, 0);
  }

  /* ---- battı: bütün gemi ---- */
  c_batti(g, t, z) {
    const { w, h } = this.s, { hava } = this, { boy } = this.a.batan, P = C.PROFIL[boy], b = 1, uf = Math.round(h * .5), su = Math.round(h * .66), mx = Math.round(w / 2), s = z - DUSUS, q = Math.max(0, Math.min(1, (z - 1.05) / 1.75)), gen = P.w * b;
    gokCiz(g, t, w, h, hava, uf); dalga(g, t, { y: uf, w, alt: h, sira: 0, tur: hava }); dalga(g, t, { y: uf + Math.round((su - uf) * .5), w, alt: h, sira: 1, tur: hava });
    const gy = dalgaY(t, mx, su, 2, .8), hx = mx + Math.round(gen * .04), hy = Math.round(gy - P.su * b * .34), c = C.yanGemiC(this.hedef, s < 0 ? (boy > 1 ? boy - 1 : 0) : 3, Math.floor(t * 8) % 4, 0, boy);
    g.save(); g.beginPath(); g.rect(0, 0, w, su + 9); g.clip(); g.translate(mx + (s > 0 && q < .1 ? Math.round(sin_(t * 60)) : 0), Math.round(gy + q * q * (P.su * b + 26) + q * 12)); g.rotate(sin_(t * 1.2) * .03 - q * .55); g.scale(b, b); g.drawImage(c, -P.orta - 4, -P.su + 3); g.restore();
    if (s > .1 && q < .62) for (const [a, e, k] of [[-.2, .1, 0], [.12, -.02, 3], [.3, .16, 6]]) { if (boy === 1 && k) continue; g.drawImage(C.yangin(Math.floor(t * 12 + k) % C.YAN), Math.round(mx + gen * a) - 12, Math.round(hy + P.h * b * e - 14 + q * P.h * b * .75)); }
    if (s > 0) for (let i = 0; i < 7; i++) { const p = (s * .55 + i / 7) % 1; if (s < p) continue; const d = C.puf(Math.round(10 + p * 26), p < .5 ? 0 : 1, Math.max(1, Math.round((1 - p) * 6 * (1 - q * .5)))); g.drawImage(d, Math.round(mx + sin_(i * 1.9) * gen * .25 + p * 26 - d.width / 2), Math.round(hy + q * 40 - p * h * .34 - d.height / 2)); }
    if (s < 0) { const p = z / DUSUS, d = C.gulle(17); for (let j = 4; j > 0; j--) { const u = p - j * .06; if (u < 0) continue; const e = C.puf(13 - j, 2, 5 - j); g.drawImage(e, Math.round(hx - (1 - u) * w * .55 - e.width / 2), Math.round(hy - (1 - u * u) * h * .5 - e.height / 2)); } g.drawImage(d, Math.round(hx - (1 - p) * w * .55 - d.width / 2), Math.round(hy - (1 - p * p) * h * .5 - d.height / 2)); }
    for (const [t0, a, e, n] of [[DUSUS, 0, 0, 92], [.62, -.24, .12, 62], [.95, .24, .05, 76], [1.3, -.05, .2, 54], [1.7, .16, .26, 46]]) { const f = Math.floor((z - t0) * 18); if (f >= 0 && f < C.PAT) g.drawImage(C.patlama(f), Math.round(hx + gen * a - n / 2), Math.round(hy + P.h * b * e - n / 2), n, n); } if (s > 0 && s < .05) { g.fillStyle = 'rgba(255,246,194,.45)'; g.fillRect(0, 0, w, h); }
    for (let i = 0; i < 26; i++) { const a = -1.57 + (kar(i, 1, 4) - .5) * 2.6, v = 70 + kar(i, 2, 4) * 110, x = hx + Math.cos(a) * v * s, y = hy + sin_(a) * v * s + 150 * s * s; if (s < 0 || y > su) continue; g.fillStyle = ['#86452a', '#a95e34', '#55291b', '#eeb562', '#f8e9c8'][i % 5]; g.fillRect(Math.round(x), Math.round(y), 2 + i % 4, 2 + i % 2); }
    dalga(g, t, { y: su + 2, w, alt: h, sira: 2, tur: hava, boy: .8 }); dalga(g, t, { y: su + Math.round(h * .16), w, alt: h, sira: 3, tur: hava, boy: .9 });
    if (q > .15) { g.fillStyle = '#eafaf5'; for (let i = 0; i < 30; i++) { const p = (t * 1.1 + kar(i, 3, 7)) % 1, x = mx + (kar(i, 1, 7) - .5) * gen * (.5 + q * .6), y = su + 3 + kar(i, 2, 7) * 12 - p * 5, r = 1 + Math.round(p * 2); if (kar(i, 5, 7) > q * 1.7) continue; g.fillRect(Math.round(x) - r, Math.round(y), 1, 1); g.fillRect(Math.round(x) + r, Math.round(y), 1, 1); g.fillRect(Math.round(x), Math.round(y) - r, 1, 1); g.fillRect(Math.round(x), Math.round(y) + r, 1, 1); } }
    if (q > .4) for (const [a, n, k] of [[-.3, 13, 0], [.06, 9, 1], [.33, 15, 2]]) { const e = Math.min(1, (q - .4) * 4), x = Math.round(mx + gen * a), y = Math.round(dalgaY(t, x, su + 9 + k * 4, 2, .8) + (1 - e) * 8); g.fillStyle = '#2a1620'; g.fillRect(x - 1, y - 1, n + 2, 5); g.fillStyle = '#a95e34'; g.fillRect(x, y, n, 3); g.fillStyle = '#eeb562'; g.fillRect(x, y, n, 1); }   // suda kalan tahtalar
    if (z < .3) this.sisCiz(g, t, 1 - z / .3, 0);
  }
}
/* Bir maçtaki renklerin yelkenleri boş zamanda önceden üretilir. */
export const yakinHazirla = renkler => [...renkler.flatMap(r => Array.from({ length: 8 }, (_, f) => () => C.yelkenYakin(r, f))), ...Array.from({ length: 14 }, (_, r) => () => { C.delikMaske(r + 1); for (let k = 1; k < 5; k++) C.delikKenar(r + 1, k); })];
