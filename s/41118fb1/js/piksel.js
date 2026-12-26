/* Piksel yüzeyi ve renkler. Oyundaki her çizim buradan, koddan üretilir; indirilen resim yok. */
export const rk = h => { const n = parseInt(h, 16); return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
export const K = Object.fromEntries(Object.entries({
  cizgi: '2a1620', ahsapK: '55291b', ahsap: '86452a', ahsapA: 'a95e34', kupeste: 'eeb562', kupesteK: 'b87a3c',
  guverte: 'dfb87f', guverteA: 'f0d3a0', guverteK: 'c0935c', guverteG: '97693f', kosk: 'b46a3a', koskA: 'cb8148', koskK: '8f4e2b', ambar: '35201c',
  demir: '34323f', demirO: '4b4858', demirA: '77768c', demirI: 'b3b2c4', yelkenA: 'fffaf0', yelken: 'f8e9c8', yelkenK: 'dcc398', yelkenKK: 'b99a70', yelkenC: '5e4034',
  kirmiziA: 'e8604f', kirmizi: 'c93a3f', kirmiziK: '93293a', altinA: 'ffe58a', altin: 'f9c74c', altinK: 'c9822a', siyah: '231b2e', siyahA: '42364f', kemik: 'fbf1da',
  kum: 'f6dd9f', kumK: 'dfb970', kumI: 'b98d52', ot: '93c153', otK: '5f9a43', otKK: '37693a', yaprak: '4f9a4a', yaprakA: '8fce5a', yaprakK: '24533a',
  tas: '8b8d9b', tasA: 'bfc2c9', tasK: '585a6c', kopuk: 'eafaf5', kopukK: 'a5dfe2', sig: '6fd0cf', kagit: 'f3e0b5', kagitK: 'e2c68b', kagitKK: 'c49f62', kagitA: 'fdf2d3',
  ates0: 'fff6c2', ates1: 'ffd54a', ates2: 'ff9130', ates3: 'e2492c', ates4: '8f2836', duman1: '3d3846', duman2: '5f5a69', duman3: '8d8996', golge: '0a2540', yesil: '5fae4c', yesilK: '3a7a3e', yesilA: '9ad66a'
}).map(([k, v]) => [k, rk(v)]));
/* Oyuncu renkleri: ana renk, koyusu, açığı ve boyanmış denizi. Renk seçemeyenler için her birinin ayrı bayrak işareti var. */
export const RENK = [
  { ad: 'Turkuaz', ana: '3cc3cf', koyu: '1c7f96', acik: '9beae6', deniz: '2f9dbb', isaret: 'kurukafa' },
  { ad: 'Kırmızı', ana: 'dc474c', koyu: '8f2438', acik: 'f58b78', deniz: 'b2505f', isaret: 'kilic' },
  { ad: 'Sarı', ana: 'f5c643', koyu: 'b57d23', acik: 'ffe89a', deniz: 'c3a54c', isaret: 'dis' },
  { ad: 'Yeşil', ana: '5fbb4c', koyu: '2f7442', acik: 'a8e07a', deniz: '4f9e62', isaret: 'capa' },
  { ad: 'Mor', ana: '9f63d6', koyu: '5b3591', acik: 'cda3f0', deniz: '7d5fae', isaret: 'ahtapot' },
  { ad: 'Turuncu', ana: 'f28b34', koyu: 'a84e1c', acik: 'ffc37a', deniz: 'c47c45', isaret: 'bomba' },
  { ad: 'Pembe', ana: 'f083b4', koyu: 'a94079', acik: 'ffbfd8', deniz: 'bd739d', isaret: 'inci' },
  { ad: 'Gri', ana: 'd4d2cc', koyu: '7c7c8a', acik: 'f6f4ee', deniz: '8b98a8', isaret: 'hayalet' }
].map(r => ({ ...r, p: { ana: rk(r.ana), koyu: rk(r.koyu), acik: rk(r.acik), deniz: rk(r.deniz) } }));
export const kar = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const yum = t => t * t * (3 - 2 * t);
export const doku = (x, y, s, tur) => { const m = v => tur ? ((v % tur) + tur) % tur : v, a = Math.floor(x), b = Math.floor(y), u = yum(x - a), v = yum(y - b); return (kar(m(a), m(b), s) * (1 - u) + kar(m(a + 1), m(b), s) * u) * (1 - v) + (kar(m(a), m(b + 1), s) * (1 - u) + kar(m(a + 1), m(b + 1), s) * u) * v; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export const koyult = (c, k) => ((c & 0xff000000) | (((c >> 16 & 255) * k) << 16) | (((c >> 8 & 255) * k) << 8) | ((c & 255) * k)) >>> 0;
export const karis = (c, e, k) => (0xff000000 | (((c >> 16 & 255) * (1 - k) + (e >> 16 & 255) * k) << 16) | (((c >> 8 & 255) * (1 - k) + (e >> 8 & 255) * k) << 8) | ((c & 255) * (1 - k) + (e & 255) * k)) >>> 0;
export const saydam = (c, a) => ((c & 0xffffff) | (Math.round(a * 255) << 24)) >>> 0;
export class Yuzey {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  p(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  al(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x]; }
  kutu(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); }
  daire(cx, cy, r, c) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) this.p(x, y, typeof c === 'function' ? c(x, y) : c); }
  cizgi(x0, y0, x1, y1, c, k = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = (k - 1) >> 1; for (let i = 0; i <= n; i++) this.kutu(Math.round(x0 + (x1 - x0) * i / n) - o, Math.round(y0 + (y1 - y0) * i / n) - o, k, k, c); }
  desen(x, y, satir, c) { satir.forEach((s, j) => [...s].forEach((h, i) => { if (h === '#') this.p(x + i, y + j, c); })); }
  bas(x, y, o) { for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const c = o.d[j * o.w + i]; if (c) this.p(x + i, y + j, c); } }
  cerceve(c, ic) { const m = this.d.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x; if (ic ? m[i] : !m[i]) { const k = (a, b) => a >= 0 && b >= 0 && a < this.w && b < this.h ? m[b * this.w + a] : 0; if (ic ? !(k(x - 1, y) && k(x + 1, y) && k(x, y - 1) && k(x, y + 1)) : k(x - 1, y) || k(x + 1, y) || k(x, y - 1) || k(x, y + 1)) this.d[i] = c; } } return this; }
  don() { const s = new Yuzey(this.h, this.w); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) s.d[x * s.w + s.w - 1 - y] = this.d[y * this.w + x]; return s; }   // saat yönünde
  ayna() { const s = new Yuzey(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) s.d[y * this.w + this.w - 1 - x] = this.d[y * this.w + x]; return s; }
  tuval() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer.slice(0)), this.w, this.h), 0, 0); return c; }
}
export const kabuk = (m, W, H) => {                                  // maskenin kenardan içeri uzaklığı (1: en dış piksel)
  const d = new Int16Array(W * H); let q = [];
  for (let i = 0; i < d.length; i++) if (m[i]) { const x = i % W, y = (i / W) | 0; if (!x || !y || x === W - 1 || y === H - 1 || !m[i - 1] || !m[i + 1] || !m[i - W] || !m[i + W]) { d[i] = 1; q.push(i); } }
  for (let n = 2; q.length; n++) { const y = []; for (const i of q) for (const j of [i - 1, i + 1, i - W, i + W]) if (m[j] && !d[j]) { d[j] = n; y.push(j); } q = y; }
  return d;
};
/* Harfli küçük resim: her harf bir renk. */
const HARF = { k: 'cizgi', w: 'yelkenA', s: 'yelken', S: 'yelkenK', y: 'altin', Y: 'altinK', h: 'altinA', r: 'kirmizi', R: 'kirmiziK', o: 'kirmiziA', b: 'ahsapA', B: 'ahsapK', m: 'ahsap', l: 'kupeste', g: 'demirA', G: 'demir', i: 'demirI', c: 'kopukK', C: 'sig', n: 'siyah', e: 'yesil', E: 'yesilK', a: 'yesilA', t: 'tas', T: 'tasK', u: 'ates2' };
export const resim = (satir, ek = {}) => { const s = new Yuzey(Math.max(...satir.map(x => x.length)), satir.length); satir.forEach((r, y) => [...r].forEach((h, x) => { const c = ek[h] ?? K[HARF[h]]; if (h !== '.' && h !== ' ' && c) s.p(x, y, c); })); return s; };
