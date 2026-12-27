/* Dünya haritasının çizimi: denizler, sınırlar, gemiler, atışlar, batışlar. Yalnız gösterir; kuralı bilmez, gördüğünü olaylardan öğrenir. */
import { ses } from './ses.js';
import { RENK, rk, kar } from './piksel.js';
import * as C from './cizimler.js';
import { rastgele, zamanla } from './araclar.js';
import { yatir } from './harita.js';
const { T } = C, ACIK = '#1d5580', BOS = '#2a6d9b';
const UCUS = .85, BATMA = 2.4;
/* Yüzen sandıktan çıkanlar: simge, haritadaki kısa yazı, filmdeki açıklama */
export const SANDIKTAN = { gulle: ['atis', '+1 TOP!', 'Gelecek tur bir top fazla'], altin: ['kredi', '+2 KREDİ!', 'İki kredi keseye'], barut: ['barut', 'BARUT!', 'Yandaki kareyi de vuruyor'], harita: ['harita', 'HARİTA!', 'İki boş kare açılıyor'], kalkan: ['kalkan', 'KALKAN!', 'Gelecek tur kalkanın açık'] };
export class Dunya {
  constructor(sahne, d, ben, yatik) {
    this.s = sahne; this.d = d; this.ben = ben; this.acik = d.acik.slice(); this.batik = []; this.ucan = []; this.olay = []; this.batan = []; this.isaret = []; this.plan = []; this.kubbe = []; this.sec = null; this.savas = []; this.vurgu = []; this.savasYer = new Map(); this.aday = null; this.filo = null; this.kapma = null; this.kapan = []; this.kapmaHiz = 3;
    /* yakin: yanında gemi olan ıskalar · yuzen: yüzen sandıklar · aynali: aynası açık denizler · gorulen: papağanımın gördüğü parçalar · yama: onarılmış geminin eski yaraları · tarama: papağan uçuyor */
    Object.assign(this, { yakin: [], yuzen: [], aynali: [], gorulen: new Set(), yama: new Set(), tarama: null }); this.yonel(yatik);
  }
  /* h: ekrandaki harita. Geniş ekranda yan yatar, kare numaraları değişmez. */
  yonel(yatik) {
    if (this.h && !!yatik === this.yatik) return false; this.yatik = !!yatik; const { d } = this, h = this.h = yatik ? yatir(d.harita) : d.harita, r = rastgele(h.gen * 97 + h.yuk * 31 + d.n), uzak = (x, y) => Math.min(...h.xy.map(([a, b]) => Math.hypot(a + .5 - x, b + .5 - y))); this.adalar = []; this.kirli = true; this.dostYer = null; if (this.kapma) this.kapma.forEach((o, p) => Object.assign(o, { a: h.xy[d.kapma.yer[p]], b: h.xy[d.kapma.yer[p]] }));   // adalar haritanın çevresindeki boşluğa
    for (let i = 0; i < 260 && this.adalar.length < 7; i++) { const rx = r.ara(.75, 1.55), ry = rx * r.ara(.68, .85), x = r.ara(-4, h.gen + 4), y = r.ara(-5, h.yuk + 5); if (uzak(x, y) > rx * 1.25 + .75 && !this.adalar.some(a => Math.hypot(a.x - x, a.y - y) < a.rx + rx + 1.4)) this.adalar.push({ x, y, rx: Math.round(rx * 20) / 20, ry: Math.round(ry * 20) / 20, t: 1 + r.tam(9), agac: rx > 1.15 ? 2 : 1, hazine: rx > 1.2 && r() < .6 ? 1 : 0 }); } return true;
  }
  /* Haritayı oyunun bugünkü durumuna getirir (yarım maça dönünce, geride kalınca). */
  eslesin(filo) { const { d } = this; this.acik = d.acik.map(a => a === 'b' ? 'v' : a); this.batik = d.oyuncu.flatMap(o => o.batan.map(b => ({ ...b, p: o.no }))); this.batan = []; this.ucan = []; this.olay = []; this.kapan = []; this.kapma = null; this.isaret = []; this.filo = filo?.gemiler.length ? filo : null; this.kirli = true; this.yakin = d.yakin.slice(); this.yuzen = d.yuzen.slice(); this.aynali = d.ayna.slice(); this.tarama = null; }
  kutu(p) {                                                           // bir oyuncunun denizi ya da bütün harita
    const { xy } = this.h; if (p === undefined) return { x: 0, y: 0, w: this.h.gen * T, h: this.h.yuk * T };
    let a = 99, b = 99, c = -1, e = -1; this.d.sahip.forEach((s, k) => { if (s === p) { const [x, y] = xy[k]; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); e = Math.max(e, y); } }); return { x: a * T, y: b * T, w: (c - a + 1) * T, h: (e - b + 1) * T };
  }
  /* Bir oyuncunun karelerinin en sık olduğu yer; denizler parçalı olabildiği için yakın bakış buraya ya da dokunulan kareye açılır. */
  sikKare(p) { const { xy } = this.h, L = []; this.d.sahip.forEach((s, k) => { if (s === p) L.push(k); }); let en = L[0], enP = -1; for (const k of L) { const n = L.reduce((n, j) => n + (Math.max(Math.abs(xy[j][0] - xy[k][0]), Math.abs(xy[j][1] - xy[k][1])) < 4 ? (this.acik[j] ? .4 : 1) : 0), 0) - L.reduce((n, j) => n + Math.abs(xy[j][0] - xy[k][0]) + Math.abs(xy[j][1] - xy[k][1]), 0) * .002; if (n > enP) { enP = n; en = k; } } return en; }
  yakinKutu(p, kare = this.sikKare(p), en = 7, boy = 8) { const { h } = this, [x, y] = h.xy[kare], yer = (v, n, t) => n >= t ? 0 : Math.max(0, Math.min(t - n, v - (n - 1) / 2)); return { x: yer(x, en, h.gen) * T, y: yer(y, boy, h.yuk) * T, w: Math.min(en, h.gen) * T, h: Math.min(boy, h.yuk) * T }; }
  kareBul(p) { return this.h.no.get(Math.floor((p.x + this.s.kx) / T) + ',' + Math.floor((p.y + this.s.ky) / T)); }
  katman() {                                                          // değişmeyen katmanlar; sahiplik değişince yenilenir
    const { h } = this, { sahip, oyuncu } = this.d, W = (h.gen + 2) * T, H = (h.yuk + 2) * T, yap = (c, f) => { c ||= document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.translate(T, T); f(g); return c; };
    const sah = (x, y) => { const k = h.no.get(x + ',' + y); return k === undefined ? -2 : sahip ? sahip[k] : -1; };
    this.alt = yap(this.alt, g => h.xy.forEach(([x, y], k) => { const s = sah(x, y); g.fillStyle = s < 0 ? BOS : '#' + RENK[oyuncu[s].renk].deniz; g.fillRect(x * T, y * T, T, T); }));
    this.ust = yap(this.ust, g => {
      const kose = new Map();
      for (const [x, y] of h.xy) {
        const s = sah(x, y), bizim = s === this.ben; g.fillStyle = bizim ? 'rgba(240,253,250,.5)' : 'rgba(235,248,252,.26)'; g.fillRect(x * T - 2, y * T, 5, 1); g.fillRect(x * T, y * T - 2, 1, 5);
        g.fillStyle = bizim ? 'rgba(235,252,250,.24)' : 'rgba(235,252,250,.13)'; for (let i = 5; i < T - 3; i += 4) { if (sah(x, y - 1) === s) g.fillRect(x * T + i, y * T, 2, 1); if (sah(x - 1, y) === s) g.fillRect(x * T, y * T + i, 1, 2); }
      }
      const kenar = (x, y, a, b, dikey) => { const o = a >= 0 && (b < 0 || a === this.ben || (b !== this.ben && a < b)) ? a : b >= 0 ? b : a; if (o < 0) { g.fillStyle = 'rgba(230,245,250,.35)'; for (let i = 0; i < T; i += 6) dikey ? g.fillRect(x * T, y * T + i, 1, 2) : g.fillRect(x * T + i, y * T, 2, 1); return; } g.drawImage(C.halat(oyuncu[o].renk, dikey ? 1 : 0), dikey ? x * T - 1 : x * T, dikey ? y * T : y * T - 1); for (const [i, j] of dikey ? [[x, y], [x, y + 1]] : [[x, y], [x + 1, y]]) if (!kose.has(i + ',' + j) || o === this.ben) kose.set(i + ',' + j, o); };
      for (let y = 0; y <= h.yuk; y++) for (let x = 0; x <= h.gen; x++) { const s = sah(x, y), l = sah(x - 1, y), u = sah(x, y - 1); if (s !== l && (s > -2 || l > -2)) kenar(x, y, l, s, true); if (s !== u && (s > -2 || u > -2)) kenar(x, y, u, s, false); }
      this.sam = [...kose].map(([k, o]) => [...k.split(',').map(Number), oyuncu[o].renk]);
    });
    this.kirli = false;
  }

  /* ---- olaylar ---- */
  kapmaAdim({ hareket, kapilan, cevrilen }) { const t = this.s.t; for (const { p, eski, k } of hareket) { const a = this.h.xy[eski], b = this.h.xy[k], o = this.kapma[p]; if (a[0] !== b[0] || a[1] !== b[1]) o.yon = b[0] > a[0] ? 1 : b[0] < a[0] ? 3 : b[1] > a[1] ? 2 : 0; Object.assign(o, { a, b, t0: t }); } for (const { p, k } of kapilan) this.kapan.push({ k, p, t0: t + .08 }); for (const { p, kareler } of cevrilen) { const [ax, ay] = this.h.xy[this.d.kapma.yer[p]]; for (const { k } of kareler) { const [x, y] = this.h.xy[k]; this.kapan.push({ k, p, t0: t + .1 + (Math.abs(x - ax) + Math.abs(y - ay)) * .035, buyuk: true }); } } if (kapilan.length) this.kirli = true; }
  kapmaDuzelt() { const t = this.s.t; this.kapma?.forEach((o, p) => { const b = this.h.xy[this.d.kapma.yer[p]], q = Math.min(1, (t - o.t0) * this.kapmaHiz), a = [o.a[0] + (o.b[0] - o.a[0]) * q, o.a[1] + (o.b[1] - o.a[1]) * q]; if (o.b !== b) Object.assign(o, { a, b, t0: t }); }); this.kirli = true; }
  /* Bir atışı uçurur, düşünce sonucunu gösterir. Söz: gösterim bitince çözülür. */
  atis(a, { gecikme = 0, ses } = {}) {
    return new Promise(bitti => {
      const [x, y] = this.h.xy[a.kare], kim = this.merkez(a.kim), t0 = this.s.t + gecikme, u = Math.hypot(kim[0] - x, kim[1] - y) || 1, m = Math.min(u, 9);
      this.ucan.push({ x, y, sx: x + .5 + (kim[0] - x) / u * m, sy: y + .5 + (kim[1] - y) / u * m, t0, ses, dustu: () => { this.sonuc(a, x, y, ses); zamanla(bitti, (a.batan ? 2500 : a.sonuc === 'v' ? 620 : 380) / (this.s.hiz || 1)); } });
    });
  }
  sonuc(a, x, y, ses) {
    const t = this.s.t;
    if (a.sonuc === 'k') { this.olay.push({ tur: 'kalkan', x, y, t0: t, ayna: a.ayna }); this.yazi(a.ayna ? 'AYNA!' : 'KALKAN!', x, y, a.ayna ? '#cdeef5' : '#ffe58a'); ses?.kalkan(); return; } this.gorulen.delete(a.kare); this.yama.delete(a.kare);
    if (a.sonuc === 'i') {
      if (!a.tekrar) { this.acik[a.kare] = 'i'; this.yakin[a.kare] = a.yakin; } this.olay.push({ tur: 'su', x, y, t0: t }); ses?.su(); if (!a.sandik) { this.yazi(a.yakin ? 'YAKIN!' : 'ISKA', x, y, a.yakin ? '#ffd54a' : '#d9f4f2'); return; }
      const [ad, m] = SANDIKTAN[a.sandik]; this.yuzen = this.yuzen.filter(k => k !== a.kare); this.olay.push({ tur: 'sandik', ad, x, y, t0: t + .12 }); this.yazi(m, x, y - .4, '#ffe58a'); ses?.sandik(); for (const [i, k] of (a.acilan || []).entries()) { this.acik[k] = 'i'; const [bx, by] = this.h.xy[k]; this.olay.push({ tur: 'su', x: bx, y: by, t0: t + .5 + i * .2 }); } return;
    }
    if (!a.tekrar) this.acik[a.kare] = 'v'; this.olay.push({ tur: 'pat', x, y, t0: t }); ses?.patlama(); this.sars = t; if (ses) ses.titre(40);
    if (!a.batan) { this.yazi(a.tekrar ? 'YİNE!' : 'İSABET!', x, y, '#ffd54a'); return; }
    this.yazi('BATTI!', x, y, '#ff8a6a'); a.batan.kare.forEach((k, i) => { this.acik[k] = 'v'; const [bx, by] = this.h.xy[k]; this.olay.push({ tur: 'pat', x: bx, y: by, t0: t + .25 + i * .15 }); }); this.batan.push({ ...a.batan, p: a.hedef, t0: t + .5 }); zamanla(() => ses?.batma(), 500);
  }
  merkez(p) { const b = this.kutu(p); return [(b.x + b.w / 2) / T - .5, (b.y + b.h / 2) / T - .5]; }
  yazi(metin, x, y, renk) { const [sx, sy] = this.s.ekrana((x + .5) * T, y * T), e = document.createElement('span'); e.className = 'ucan-yazi'; e.textContent = metin; e.style.cssText = `left:${sx}px;top:${sy}px;color:${renk}`; document.getElementById('yazilar').append(e); zamanla(() => e.remove(), 1100); }

  /* ---- çizim ---- */
  ciz(g, t) {
    const { s, d, h } = this, { w, h: H } = s; if (this.kirli) this.katman();
    let { kx, ky } = s; if (this.sars !== undefined && t - this.sars < .28) { const q = 1 - (t - this.sars) / .28; kx += Math.round(Math.sin(t * 90) * 2 * q); ky += Math.round(Math.cos(t * 77) * 2 * q); }
    g.fillStyle = ACIK; g.fillRect(0, 0, w, H); g.drawImage(this.alt, -T - kx, -T - ky);
    const N = 6 * T, dk = C.su(Math.floor(t * 7) % 12); for (let y = -(((ky % N) + N) % N); y < H; y += N) for (let x = -(((kx % N) + N) % N); x < w; x += N) g.drawImage(dk, x, y);
    g.drawImage(this.ust, -T - kx, -T - ky); g.translate(-kx, -ky);
    if (d.sahip && !this.kapma) this.bayrakCiz(g, t);
    const f4 = Math.floor(t * 3) % 4, gor = (x, y, p = 3) => x * T > kx - p * T && x * T < kx + w + p * T && y * T > ky - p * T && y * T < ky + H + p * T;
    for (const a of this.adalar) if (gor(a.x, a.y, 4)) { const c = C.ada(a.rx, a.ry, a.t, a.agac, a.hazine, f4); g.drawImage(c, Math.round(a.x * T) - (c.width >> 1), Math.round(a.y * T) - (c.height >> 1)); }
    if (d.sahip && !this.kapma) d.sahip.forEach((p, k) => { if (p < 0) { const [x, y] = h.xy[k]; if (gor(x, y)) g.drawImage(C.kayalar(k % 5, f4), x * T, y * T); } });
    this.acik.forEach((a, k) => {
      if (a !== 'i') return; const [x, y] = h.xy[k]; if (!gor(x, y)) return; const mx = (x + .5) * T, my = (y + .5) * T, halka = (r, n, c, dolu) => { g.fillStyle = c; for (let i = 0; i < n; i++) if ((i + (t * 4 | 0)) % 5 < dolu) g.fillRect(Math.floor(mx + Math.cos(i / n * 6.283) * r), Math.floor(my + Math.sin(i / n * 6.283) * r * .86), 1, 1); }; g.fillStyle = 'rgba(8,30,56,.3)'; g.fillRect(x * T + 1, y * T + 1, T - 1, T - 1);
      if (!this.yakin[k]) { halka(5 + .5 * Math.sin(t * 2.5 + x), 26, '#b9dfe6', 3); g.fillRect(mx - 1, my - 1, 2, 2); return; }
      /* Yakın düşüş: dışarı yayılan iki altın halka ve ünlem; yanındaki dört kareden birinde gemi var */
      const q = (t * .7 + x * .13) % 1; halka(4 + q * 6, 40, `rgba(255,213,74,${(1 - q * .75).toFixed(2)})`, 4); halka(9.6, 44, 'rgba(255,213,74,.55)', 2); g.fillStyle = '#2a1620'; g.fillRect(mx - 2, my - 6, 4, 12); g.fillStyle = '#ffd54a'; g.fillRect(mx - 1, my - 5, 2, 6); g.fillRect(mx - 1, my + 3, 2, 2);
    });
    for (const k of this.yama) if (!this.acik[k]) { const [x, y] = h.xy[k]; if (gor(x, y)) this.yamaCiz(g, x, y); }
    for (const k of this.yuzen) { const [x, y] = h.xy[k]; if (gor(x, y)) this.yuzenCiz(g, t, x, y, k); }
    for (const [x, y, r] of this.sam) if (gor(x, y)) g.drawImage(C.samandira(r), x * T - 4, y * T - 4 + Math.round(Math.sin(t * 2.1 + x * 2 + y) * .55));
    for (const b of this.batik) b.kare.forEach((k, i) => { const [x, y] = h.xy[k]; if (gor(x, y)) g.drawImage(C.enkaz((i + b.kare[0]) % 4), x * T, y * T + Math.round(Math.sin(t * 1.7 + x + i) * .6)); });
    if (this.kapma) this.kapmaCiz(g, t);
    if (this.filo) this.filo.gemiler.forEach((m, i) => { if (this.batan.some(b => b.p === this.ben && b.no === m.no) || this.batik.some(b => b.p === this.ben && b.no === m.no)) return; if (this.tutulan?.oyna && this.tutulan.g === m) return; this.gemiCiz(g, t, m, this.ben, i); });
    this.batan = this.batan.filter(b => { const q = (t - b.t0) / BATMA; if (q >= 1) { this.batik.push(b); return false; } this.batisCiz(g, t, b, q); return true; });
    this.acik.forEach((a, k) => { if (a === 'v' && !this.batik.some(b => b.kare.includes(k)) && !this.batan.some(b => b.kare.includes(k) && t > b.t0 + BATMA * .45)) { const [x, y] = h.xy[k]; if (gor(x, y)) this.atesCiz(g, t, x, y); } });
    const dost = this.kapma ? -1 : d.ortak(this.ben); if (dost >= 0) this.dostCiz(g, t, dost); if (this.savas.length) this.savasCiz(g, t); for (const p of this.kubbe) this.kubbeCiz(g, t, p); for (const p of this.aynali) this.kubbeCiz(g, t, p, 1); for (const k of this.gorulen) if (!this.acik[k]) this.gorulenCiz(g, t, k); for (const p of this.plan) this.planCiz(g, t, p); this.isaret.forEach((m, i) => this.nisanCiz(g, t, m.kare, m.renk || '#fff1b8', i)); if (this.sec) this.secCiz(g, t);
    if (this.aday) this.gemiCiz(g, t, this.aday, this.ben, 9, { solgun: this.aday.solgun });
    if (this.tutulan?.oyna) this.gemiCiz(g, t, this.tutulan.g, this.ben, 0, { x: this.tutulan.x, y: this.tutulan.y, kaldir: true });   // parmağın ucundaki gemi
    this.kapan = this.kapan.filter(q => { const e = (t - q.t0) / (q.buyuk ? .55 : .3); if (e < 0) return true; if (e > 1) return false; const [x, y] = h.xy[q.k]; g.globalAlpha = (q.buyuk ? .95 : .75) * (1 - e); g.fillStyle = q.buyuk ? '#' + RENK[d.oyuncu[q.p].renk].acik : '#ffffff'; const i = Math.round(e * 8); g.fillRect(x * T + i, y * T + i, T - 2 * i, T - 2 * i); g.globalAlpha = 1; return true; });
    this.olay = this.olay.filter(o => { const q = t - o.t0; if (q < 0) return true; if (o.tur === 'pat') { const f = Math.floor(q * 17); if (f >= C.PAT) return false; g.drawImage(C.patlama(f), (o.x - .5) * T, (o.y - .5) * T); return true; } return o.tur === 'su' ? this.suCiz(g, o, q) : o.tur === 'sandik' ? this.sandiktanCiz(g, o, q) : o.tur === 'tamir' ? this.tamirCiz(g, o, q) : this.kalkanCiz(g, o, q); }); if (this.tarama) this.taramaCiz(g, t);
    this.ucan = this.ucan.filter(u => { const q = (t - u.t0) / UCUS; if (q >= 1) { u.dustu(); return false; } if (q < 0) return true; if (!u.cal) { u.cal = 1; u.ses?.atis(); } this.topCiz(g, u, q); return true; });
    for (let i = 0; i < 3; i++) { const q = (t * .035 + i * .37) % 1, x = -4 + q * (h.gen + 8), y = h.yuk * (.12 + i * .32) + Math.sin(q * 9 + i) * .8; g.globalAlpha = .22; g.fillStyle = '#0a2540'; g.fillRect(Math.round(x * T) - 3, Math.round((y + .75) * T), 7, 1); g.globalAlpha = 1; g.drawImage(C.marti(Math.floor(t * 7 + i) % 4), Math.round(x * T) - 8, Math.round(y * T) - 6); }
  }
  gemiCiz(g, t, m, p, i = 0, { x, y, kaldir, solgun } = {}) {
    const [kx, ky] = this.h.xy[m.kare[0]] || [0, 0], c = C.gemi(m.boy, this.d.oyuncu[p].renk, m.dikey !== this.yatik ? 0 : 1); let px = (x ?? kx) * T, py = (y ?? ky) * T;
    if (m.kay) { const q = Math.min(1, (t - m.kay.t0) / .7), e = 1 - (1 - q) ** 2; px += (m.kay.x * T) * (1 - e); py += (m.kay.y * T) * (1 - e); if (q >= 1) m.kay = null; }
    const sal = kaldir ? -4 : Math.round(Math.sin(t * 1.5 + i * 1.9) * .75); px = Math.round(px) - C.PAY; py = Math.round(py) - C.PAY + sal; if (solgun) g.globalAlpha = .55;
    g.drawImage(c.golge, px + (kaldir ? 5 : 2), py + (kaldir ? 9 : 2)); if (!kaldir) g.drawImage(c.kopuk[Math.floor(t * 3 + i) % 3], px, py); g.drawImage(c.c, px, py);
    if (c.bayrak) { const b = C.bayrak(this.d.oyuncu[p].renk, Math.floor(t * 6 + i) % 4), dk = m.dikey !== this.yatik, bx = dk ? px + C.PAY + T / 2 : px + C.PAY + (m.boy - c.bayrak) * T, by = dk ? py + C.PAY + c.bayrak * T : py + C.PAY + T / 2; g.drawImage(b, Math.round(bx), Math.round(by) - b.height + 1); } g.globalAlpha = 1;
  }
  batisCiz(g, t, b, q) {
    const [kx, ky] = this.h.xy[b.kare[0]], dk = b.dikey !== this.yatik, c = C.gemi(b.boy, this.d.oyuncu[b.p].renk, dk ? 0 : 1), x = kx * T - C.PAY + (q > 0 ? Math.round(Math.sin(t * 19) * .5) : 0), y = ky * T - C.PAY; if (q <= 0) { g.drawImage(c.golge, x + 2, y + 2); g.drawImage(c.c, x, y); return; }
    g.drawImage(C.batis(c, q, !dk, rk(RENK[this.d.oyuncu[b.p].renk].deniz)), x, y + Math.round(q * 1.5));
    for (let i = 0; i < 9 * b.boy; i++) if (kar(i, 4, 6) < q * 1.6) { const e = (t * 1.3 + kar(i, 1, 6)) % 1, bx = (kx + (dk ? .16 + kar(i, 2, 6) * .68 : kar(i, 2, 6) * b.boy)) * T, by = (ky + (dk ? kar(i, 3, 6) * b.boy : .16 + kar(i, 3, 6) * .68)) * T, r = Math.max(1, Math.round(e * 1.8)); g.fillStyle = e < .6 ? '#eafaf5' : '#a5dfe2'; for (const [u, v] of [[-r, 0], [r, 0], [0, -r], [0, r]]) g.fillRect(Math.round(bx + u), Math.round(by + v), 1, 1); }
  }
  atesCiz(g, t, x, y) {
    g.drawImage(C.yanik(), x * T, y * T); g.drawImage(C.yangin(Math.floor(t * 11 + x * 3) % C.YAN), x * T, Math.round((y - .42) * T));
    for (let i = 0; i < 4; i++) { const q = (t * .52 + i / 4 + kar(x, y, 2)) % 1, s = C.puf(Math.round(T * (.09 + .15 * q) * 2), q < .45 ? 0 : 1, Math.max(1, Math.round(Math.min(1, (1 - q) * 1.5) * 6))); g.drawImage(s, Math.round((x + .5 + q * .42 + Math.sin(q * 7 + i) * .05) * T - s.width / 2), Math.round((y + .18 - q * 1.25) * T - s.height / 2)); }
  }
  topCiz(g, u, q) {
    const X = u.sx + (u.x + .5 - u.sx) * q, Y = u.sy + (u.y + .5 - u.sy) * q, yk = Math.sin(q * Math.PI) * 1.5, r2 = Math.round(T * (.085 + .06 * Math.sin(q * Math.PI)) * 2), c = C.gulle(r2);
    g.fillStyle = 'rgba(10,37,64,.4)'; g.fillRect(Math.round(X * T) - (r2 >> 1), Math.round(Y * T), r2, 2);
    for (let i = 3; i > 0; i--) { const e = q - i * .035; if (e < 0) continue; const s = C.puf(Math.max(2, Math.round(r2 * (1 - i * .16))), 2, 4 - i); g.drawImage(s, Math.round((u.sx + (u.x + .5 - u.sx) * e) * T - s.width / 2), Math.round((u.sy + (u.y + .5 - u.sy) * e - Math.sin(e * Math.PI) * 1.5) * T - s.height / 2)); }
    g.drawImage(c, Math.round(X * T - c.width / 2), Math.round((Y - yk) * T - c.height / 2));
  }
  suCiz(g, o, s) {
    const q = s / .85; if (q >= 1) return false; const mx = (o.x + .5) * T, my = (o.y + .56) * T, hh = Math.sin(Math.min(1, q * 1.25) * Math.PI) * T * .72, e = T * (.13 - .05 * q);
    g.fillStyle = '#d9f4f2'; for (let r = 0; r < 2; r++) { const R = T * (.14 + .42 * q - r * .14); if (R > 0) for (let i = 0; i < 38; i++) { const a = i / 38 * 6.283; if (kar(i, r, 3) > q * .9) g.fillRect(Math.floor(mx + Math.cos(a) * R), Math.floor(my + Math.sin(a) * R * .55), 1, 1); } }
    if (hh > 1) for (let j = 0; j < hh; j++) { const n = e * (1 - j / hh * .55) + Math.sin(j * .9 + s * 30) * .5, l = Math.round(mx - n); g.fillStyle = '#a5dfe2'; g.fillRect(l, Math.round(my - j), Math.round(n * 2), 1); g.fillStyle = '#fffaf0'; g.fillRect(l, Math.round(my - j), Math.max(1, Math.round(n * 1.15)), 1); }
    g.fillStyle = '#fffaf0'; for (let i = 0; i < 9; i++) { const a = -1.57 + (i / 8 - .5) * 2.5, v = T * (.75 + .4 * kar(i, 5, 5)); g.fillRect(Math.round(mx + Math.cos(a) * v * q), Math.round(my + Math.sin(a) * v * q * 1.5 + q * q * T * 1.25), 1, 1); } return true;
  }
  kalkanCiz(g, o, s) {                                                // altın kubbe parlar, top seker
    const q = s / .75; if (q >= 1) return false; const mx = (o.x + .5) * T, my = (o.y + .5) * T, r = T * (.62 + q * .35); for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283; if (kar(i, Math.floor(s * 14), 8) > q) { g.fillStyle = i % 3 ? (o.ayna ? '#8fd3e8' : '#f9c74c') : '#fffaf0'; g.fillRect(Math.round(mx + Math.cos(a) * r), Math.round(my + Math.sin(a) * r), 2, 2); } }
    g.globalAlpha = .4 * (1 - q); g.fillStyle = o.ayna ? '#cdeef5' : '#ffe58a'; for (let y = -r | 0; y < r; y++) { const n = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); g.fillRect(Math.round(mx) - n, Math.round(my) + y, 2 * n, 1); } g.globalAlpha = 1; const c = C.gulle(5); g.drawImage(c, Math.round(mx + q * T * 1.5), Math.round(my - Math.sin(q * 3) * T * 1.1)); return true;
  }
  nisanCiz(g, t, k, renk, i) {
    const [x, y] = this.h.xy[k], X = x * T, Y = y * T, a = 6, o = 2 + (Math.sin(t * 6 + i) > 0 ? 1 : 0); for (const [kr, c] of [[1, '#2a1620'], [0, renk]]) { g.fillStyle = c; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.fillRect(u ? X + T - o - a - kr : X + o - kr, v ? Y + T - o - 1 - kr : Y + o - kr, a + 1 + 2 * kr, 1 + 2 * kr); g.fillRect(u ? X + T - o - 1 - kr : X + o - kr, v ? Y + T - o - a - kr : Y + o - kr, 1 + 2 * kr, a + 1 + 2 * kr); } g.fillRect(X + T / 2 - 1 - kr, Y + T / 2 - 1 - kr, 2 + 2 * kr, 2 + 2 * kr); }
  }
  planCiz(g, t, { kare, renk, kay = 0 }) {                            // müttefiklerin haritaya çizdiği çarpı; ikisi aynı kareyi işaretlerse yan yana durur
    const [x, y] = this.h.xy[kare], X = x * T + 7 + kay, Y = y * T + 7 + Math.abs(kay) + (Math.sin(t * 5 + kare) > .3 ? -1 : 0), c = RENK[renk]; for (const [n, r] of [[2, '#2a1620'], [0, '#' + c.ana]]) { g.fillStyle = r; for (let i = 0; i < 10; i++) { g.fillRect(X + i - (n >> 1), Y + i - (n >> 1), 2 + n, 2 + n); g.fillRect(X + 9 - i - (n >> 1), Y + i - (n >> 1), 2 + n, 2 + n); } } g.fillStyle = '#' + c.acik; for (let i = 0; i < 4; i++) g.fillRect(X + i, Y + i, 1, 1);
  }
  /* Her denizin ortasında sahibinin bayrağı silik durur: kimin denizi olduğu yalnız renkten anlaşılmasın (renk ayırt edemeyenler için) */
  bayrakCiz(g, t) { const { xy } = this.h; if (this.bayrakYeri?.h !== this.h || this.bayrakYeri.n !== this.acik.filter(a => a).length) { const L = new Map(); for (const o of this.d.oyuncu) if (o.no !== this.ben && !o.elendi) { const K = [...this.d.sahip.keys()].filter(k => this.d.sahip[k] === o.no && !this.acik[k]); if (K.length) L.set(o.no, K.reduce((e, k) => { const n = K.filter(j => Math.abs(xy[j][0] - xy[k][0]) < 2 && Math.abs(xy[j][1] - xy[k][1]) < 2).length; return n > e[1] ? [k, n] : e; }, [K[0], 0])[0]); } this.bayrakYeri = { h: this.h, n: this.acik.filter(a => a).length, L }; } g.globalAlpha = .6; for (const [no, k] of this.bayrakYeri.L) { if (this.yuzen.includes(k)) continue; const c = C.sancak(this.d.oyuncu[no].renk), [x, y] = xy[k]; g.drawImage(c, Math.round((x + .5) * T - c.width / 2), Math.round((y + .5) * T - c.height / 2 + Math.sin(t * 1.6 + no))); } g.globalAlpha = 1; }
  /* Müttefikin denizi: altın çizgili örtü ve ortasında halka. Buraya ateş edilemez. */
  dostCiz(g, t, p) { const { xy } = this.h, c = C.dostOrtu(); this.d.sahip.forEach((s, k) => { if (s === p) g.drawImage(c, xy[k][0] * T, xy[k][1] * T); }); if (this.dostYer?.p !== p) this.dostYer = { p, k: this.sikKare(p) }; const [x, y] = xy[this.dostYer.k], h = C.simge('halka'); g.drawImage(h, x * T + 4, y * T + 5 + Math.round(Math.sin(t * 2.4))); }
  /* Savaşta olduğum rakibin denizinde çapraz kılıç sallanır. Yalnız ona atılabilecek top kaldıysa (vurgu) öteki denizler kararır. */
  savasYerle(L) { this.savas = L; this.savasYer = new Map(L.map(p => [p, this.sikKare(p)])); }
  savasCiz(g, t) {
    const { xy } = this.h, { vurgu } = this; if (vurgu.length) { const n = (.1 + .1 * Math.sin(t * 6)).toFixed(2); this.d.sahip.forEach((s, k) => { g.fillStyle = vurgu.includes(s) ? `rgba(255,196,120,${n})` : 'rgba(14,10,26,.55)'; g.fillRect(xy[k][0] * T, xy[k][1] * T, T, T); }); }
    const c = C.simge('kilic'); for (const [, k] of this.savasYer) { const X = xy[k][0] * T + 4, Y = xy[k][1] * T + 4 + Math.round(Math.sin(t * 3)); g.fillStyle = 'rgba(147,41,58,.72)'; for (let j = -3; j < 19; j++) { const e = Math.round(Math.sqrt(Math.max(0, 121 - (j - 7.5) ** 2))); g.fillRect(X + 8 - e, Y + j, 2 * e, 1); } g.drawImage(c, X, Y); }
  }
  /* Yüzen sandık: dalgada sallanır, arada bir parlar */
  yuzenCiz(g, t, x, y, k) { const X = x * T + 4, Y = y * T + 5 + Math.round(Math.sin(t * 2.2 + k) * 1.3), c = C.simge('yuzen'), n = Math.round(9 + Math.sin(t * 2.2 + k)); g.fillStyle = 'rgba(8,30,56,.35)'; g.fillRect(X - 1, Y + 11, 18, 3); g.drawImage(c, X, Y); g.fillStyle = '#eafaf5'; g.fillRect(X + 8 - n, Y + 13, 5, 1); g.fillRect(X + 3 + n, Y + 13, 5, 1); g.fillRect(X + 4, Y + 14, 8, 1); const q = (t * .6 + k * .37) % 1; if (q < .22) { const r = Math.round(Math.sin(q / .22 * 3.14) * 4); g.fillStyle = '#fffaf0'; g.fillRect(X + 13 - r, Y + 2, 2 * r + 1, 1); g.fillRect(X + 13, Y + 2 - r, 1, 2 * r + 1); } }
  /* Sandıktan çıkan: simge yükselir, tahtalar saçılır */
  sandiktanCiz(g, o, s) { const q = s / 1.25; if (q >= 1) return false; const mx = (o.x + .5) * T, my = (o.y + .5) * T, c = C.simge(o.ad); g.fillStyle = '#a95e34'; for (let i = 0; i < 12; i++) { const a = kar(i, 1, 6) * 6.283, v = T * (.7 + kar(i, 2, 6)), u = Math.min(1, s * 1.6); if (u < 1) g.fillRect(Math.round(mx + Math.cos(a) * v * u), Math.round(my + Math.sin(a) * v * u * .8 + u * u * 10 - u * 8), 3, 2); } const yy = Math.round(my - 8 - T * .7 * (1 - (1 - Math.min(1, q * 2)) ** 3)); g.globalAlpha = q > .8 ? (1 - q) * 5 : 1; g.fillStyle = 'rgba(255,229,138,.35)'; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + s * 2; g.fillRect(Math.round(mx + Math.cos(a) * 14) - 1, Math.round(yy + 8 + Math.sin(a) * 14) - 1, 3, 3); } g.drawImage(c, Math.round(mx - c.width / 2), yy); g.globalAlpha = 1; return true; }
  /* Tamir: çekiç iner kalkar, kıvılcım saçılır; geride tahta yama kalır (yerini gören unutmasın) */
  tamirCiz(g, o, s) { const q = s / 1.5; if (q >= 1) return false; const mx = (o.x + .5) * T, my = (o.y + .5) * T, a = Math.abs(Math.sin(s * 9)), c = C.simge('tamir'); g.drawImage(c, Math.round(mx - 8), Math.round(my - 10 - a * 7)); if (a < .3) { g.fillStyle = '#ffe58a'; for (let i = 0; i < 6; i++) g.fillRect(Math.round(mx + (kar(i, Math.floor(s * 3), 2) - .5) * 20), Math.round(my + 4 - kar(i, 3, Math.floor(s * 3)) * 9), 2, 2); } return true; }
  yamaCiz(g, x, y) { const X = x * T + 5, Y = y * T + 8; g.fillStyle = '#2a1620'; g.fillRect(X - 1, Y - 1, 16, 10); g.fillStyle = '#a95e34'; g.fillRect(X, Y, 14, 8); g.fillStyle = '#eeb562'; g.fillRect(X, Y, 14, 1); g.fillRect(X, Y + 4, 14, 1); g.fillStyle = '#55291b'; for (const [i, j] of [[1, 2], [12, 2], [1, 6], [12, 6]]) g.fillRect(X + i, Y + j, 1, 1); }
  /* Papağanın gördüğü gemi parçası; yalnız papağanı uçuran görür */
  gorulenCiz(g, t, k) { const [x, y] = this.h.xy[k], n = Math.sin(t * 7) > 0 ? 1 : 0, X = x * T, Y = y * T, c = C.simge('papagan'); g.fillStyle = `rgba(232,96,79,${n ? .5 : .3})`; g.fillRect(X + 1, Y + 1, T - 1, T - 1); g.drawImage(c, X + 4, Y + 4 - n); }
  /* Papağan alanın üstünde üç geçiş yapar */
  taramaCiz(g, t) {
    const { xy } = this.h, { kareler, kare, t0, sure } = this.tarama, q = (t - t0) / sure, [cx, cy] = xy[kare], p = Math.floor(t * 6) % 2; g.fillStyle = p ? '#ffe58a' : '#f9c74c'; for (const k of kareler) { const [x, y] = xy[k], ic = (a, b) => kareler.includes(this.h.no.get((x + a) + ',' + (y + b))); for (let i = 0; i < T; i += 4) { if (!ic(0, -1)) g.fillRect(x * T + i, y * T, 2, 2); if (!ic(0, 1)) g.fillRect(x * T + i, y * T + T - 1, 2, 2); if (!ic(-1, 0)) g.fillRect(x * T, y * T + i, 2, 2); if (!ic(1, 0)) g.fillRect(x * T + T - 1, y * T + i, 2, 2); } g.fillStyle = 'rgba(255,229,138,.16)'; g.fillRect(x * T, y * T, T, T); g.fillStyle = p ? '#ffe58a' : '#f9c74c'; }
    if (q < 0 || q > 1) return; const w = q * 3, i = Math.min(2, Math.floor(w)), u = w - i, sola = i % 2 === 1, X = (cx + .5 + (sola ? 1 : -1) * (2.6 - u * 5.2)) * T, Y = (cy - .5 + i) * T - 10 + Math.round(Math.sin(t * 9) * 2), c = C.papaganUcan(Math.floor(t * 9) % 2, sola); g.fillStyle = 'rgba(10,37,64,.35)'; g.fillRect(Math.round(X) - 7, Math.round((cy + i) * T + 6), 14, 3); g.drawImage(c, Math.round(X - c.width / 2), Math.round(Y - c.height / 2));
  }
  /* Bu tur kalkan açan kaptanların denizi altın, ayna açanlarınki gümüş ışıkla parlar; herkes görür */
  kubbeCiz(g, t, p, ayna) { const { xy } = this.h, f = Math.floor(t * 5); this.d.sahip.forEach((s, k) => { if (s !== p) return; const [x, y] = xy[k]; g.fillStyle = ayna ? 'rgba(160,220,240,.17)' : 'rgba(249,199,76,.13)'; g.fillRect(x * T, y * T, T, T); for (let i = 0; i < 3; i++) if (kar(k * 3 + i, f, 9) > .8) { g.fillStyle = i ? (ayna ? '#8fd3e8' : '#f9c74c') : '#fffaf0'; const a = Math.floor(kar(k, i, 4) * (T - 4)), b = Math.floor(kar(i, k, 5) * (T - 4)); g.fillRect(x * T + a, y * T + b + 1, 3, 1); g.fillRect(x * T + a + 1, y * T + b, 1, 3); } }); }
  secCiz(g, t) { const k = Math.sin(t * 5) > 0; for (const { kare, renk } of this.sec) { const [x, y] = this.h.xy[kare]; g.fillStyle = renk; g.globalAlpha = k ? .34 : .22; g.fillRect(x * T + 1, y * T + 1, T - 1, T - 1); } g.globalAlpha = 1; }
  kapmaCiz(g, t) {
    /* Benden epeyce büyük olanın kareleri yanıp söner: şu an onları boyayabilirim (kapma.js › alinir). */
    const K = this.d.kapma, yan = .5 + .5 * Math.sin(t * 8), L = []; if (K && this.ben >= 0) K.sahip.forEach((s, k) => { if (s >= 0 && K.alinir(this.ben, k)) L.push(this.h.xy[k]); });
    if (L.length) { g.fillStyle = `rgba(255,246,200,${(.08 + .46 * yan).toFixed(2)})`; for (const [x, y] of L) g.fillRect(x * T + 1, y * T + 1, T - 1, T - 1); if (yan > .3) { g.fillStyle = '#fffaf0'; for (const [x, y] of L) for (const [i, j, a, b] of [[3, 3, 3, 3], [T - 7, 3, T - 5, 3], [3, T - 5, 3, T - 7], [T - 7, T - 5, T - 5, T - 7]]) { g.fillRect(x * T + i, y * T + j, 5, 2); g.fillRect(x * T + a, y * T + b, 2, 5); } } }
    this.kapma.forEach((o, p) => {
      const q = Math.min(1, (t - o.t0) * this.kapmaHiz), x = (o.a[0] + (o.b[0] - o.a[0]) * q) * T, y = (o.a[1] + (o.b[1] - o.a[1]) * q) * T, c = C.gemi(1, this.d.oyuncu[p].renk, o.yon), dx = [0, 1, 0, -1][o.yon], dy = [-1, 0, 1, 0][o.yon];
      for (let i = 1; i < 5; i++) { g.fillStyle = `rgba(234,250,245,${.7 - i * .14})`; const n = i + 1, b = i * 3 + 9; g.fillRect(Math.round(x + T / 2 - dx * b - (dy ? n : 0)), Math.round(y + T / 2 - dy * b - (dx ? n : 0)), dy ? 2 * n : 1, dx ? 2 * n : 1); }
      const X = Math.round(x) - C.PAY, Y = Math.round(y) - C.PAY + Math.round(Math.sin(t * 6 + p) * .6); g.drawImage(c.golge, X + 2, Y + 2); g.drawImage(c.c, X, Y);
      if (p === this.ben) { const yy = Math.round(y) - 13 + Math.round(Math.sin(t * 5) * 1.5); g.fillStyle = '#2a1620'; for (let i = 0; i < 6; i++) g.fillRect(Math.round(x) + 6 + i, yy + i, 12 - 2 * i, 2); g.fillStyle = '#fff1b8'; for (let i = 0; i < 4; i++) g.fillRect(Math.round(x) + 8 + i, yy + 1 + i, 8 - 2 * i, 1); }
    });
  }
}
