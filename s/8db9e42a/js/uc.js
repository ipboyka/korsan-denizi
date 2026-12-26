/* 3B MOTOR — ekran kartı istemez: küçük tuvale z tamponuyla dörtgen çizer, tarayıcı büyütür. Dokular koddan üretilir, gölge tonları noktalıdır; oyunun piksel görünümü bozulmaz.
   Birim: voksel (korsanın boyu 32). x sağ, y yukarı, z ileri. Dönüşüm 12 sayılık dizidir (3×3 döndürme + öteleme). */
import { bayer } from './piksel.js';
export const BIRIM = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
export const carp = (A, B) => { const C = new Array(12); for (let i = 0; i < 3; i++) { const a = A[i * 4], b = A[i * 4 + 1], c = A[i * 4 + 2]; for (let j = 0; j < 4; j++) C[i * 4 + j] = a * B[j] + b * B[4 + j] + c * B[8 + j] + (j === 3 ? A[i * 4 + 3] : 0); } return C; };
export const tasi = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const donX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; }, donY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; }, donZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
export const olcek3 = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
export const zincir = (...L) => L.reduce(carp);
export const nokta3 = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]];
const TON = 9, BY = new Float32Array(16); for (let i = 0; i < 16; i++) BY[i] = bayer(i & 3, i >> 2);
/* Doku: Yuzey ya da tek renk. Dokuz ışık tonu ilk kullanımda üretilir. 0 olan piksel saydamdır. */
export class Doku {
  constructor(y, { tekrar = false } = {}) { const tek = typeof y === 'number'; this.w = tek ? 1 : y.w; this.h = tek ? 1 : y.h; this.d = tek ? new Uint32Array([y]) : y.d; this.t = []; this.tekrar = tekrar; }
  ton(l) { return this.t[l] ||= (() => { const k = .34 + l * .0885, o = new Uint32Array(this.d.length); for (let i = 0; i < o.length; i++) { const c = this.d[i]; if (c) o[i] = ((c & 0xff000000) | (Math.min(255, (c >> 16 & 255) * (k * .94 + .06)) << 16) | (Math.min(255, (c >> 8 & 255) * k) << 8) | Math.min(255, (c & 255) * k)) >>> 0; } return o; })(); }
}
export class Uc {
  boyut(w, h) { if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.im = new ImageData(w, h); this.px = new Uint32Array(this.im.data.buffer); this.z = new Float32Array(w * h); this.xl = new Int32Array(h); this.xr = new Int32Array(h); this.gokAd = ''; }
  /* gok(x, y) → renk: sahne başına bir kez üretilir (yönü değişince yeniden). */
  kamera(goz, hedef, fov = 1, yatis = 0) {
    let fx = hedef[0] - goz[0], fy = hedef[1] - goz[1], fz = hedef[2] - goz[2], u = Math.hypot(fx, fy, fz) || 1; fx /= u; fy /= u; fz /= u; let rx = fz, rz = -fx; u = Math.hypot(rx, rz) || 1; rx /= u; rz /= u; const ux = fy * rz, uy = fz * rx - fx * rz, uz = -fy * rx, c = Math.cos(yatis), s = Math.sin(yatis);
    this.g = goz; this.F = [fx, fy, fz]; this.R = [rx * c + ux * s, uy * s, rz * c + uz * s]; this.U = [ux * c - rx * s, uy * c, uz * c - rz * s]; this.od = this.h / 2 / Math.tan(fov / 2) * Math.min(1, Math.max(.62, this.w / this.h * 1.25)); this.z.fill(0);
  }
  arka(ad, uret) { if (this.gokAd !== ad) { this.gokAd = ad; this.gokT = uret(this.w, this.h * 3); } const L = this.gokT, kay = Math.max(0, Math.min(this.h * 2, Math.round(this.h - this.F[1] / Math.max(.2, Math.hypot(this.F[0], this.F[2])) * this.od))); this.px.set(L.subarray(kay * this.w, (kay + this.h) * this.w)); }   // ufuk, gok resminin h*1.5 satırındadır
  izdus(p) { const x = p[0] - this.g[0], y = p[1] - this.g[1], z = p[2] - this.g[2], { R, U, F } = this, k = x * F[0] + y * F[1] + z * F[2]; return [this.w / 2 + (x * R[0] + y * R[1] + z * R[2]) / k * this.od, this.h / 2 - (x * U[0] + y * U[1] + z * U[2]) / k * this.od, k]; }
  /* P: dört köşe (dünya), sıra: sol üst, sağ üst, sağ alt, sol alt (dıştan bakınca). isik: çarpan */
  dort(P, doku, { isik = 1, cift = false, parlak = false, u = 1, v = 1 } = {}) {
    const { g, R, U, F, od, w, h } = this, [a, b, , d] = P, e0 = b[0] - a[0], e1 = b[1] - a[1], e2 = b[2] - a[2], f0 = d[0] - a[0], f1 = d[1] - a[1], f2 = d[2] - a[2]; let nx = e1 * f2 - e2 * f1, ny = e2 * f0 - e0 * f2, nz = e0 * f1 - e1 * f0; const yon = nx * (g[0] - a[0]) + ny * (g[1] - a[1]) + nz * (g[2] - a[2]); if (yon <= 0) { if (!cift) return; nx = -nx; ny = -ny; nz = -nz; } const nu = Math.hypot(nx, ny, nz) || 1;
    const L = this.gunes || [-.45, .75, -.48], par = parlak ? 1 : (.56 + .5 * Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / nu)) * isik, tw = doku.w, th = doku.h; let V = []; for (let i = 0; i < 4; i++) { const p = P[i], x = p[0] - g[0], y = p[1] - g[1], z = p[2] - g[2]; V.push([x * R[0] + y * R[1] + z * R[2], x * U[0] + y * U[1] + z * U[2], x * F[0] + y * F[1] + z * F[2], (i === 1 || i === 2 ? tw * u : 0), i > 1 ? th * v : 0]); }
    const YAK = .6; if (V.some(q => q[2] < YAK)) { const K = []; for (let i = 0; i < V.length; i++) { const p = V[i], q = V[(i + 1) % V.length], ip = p[2] >= YAK, iq = q[2] >= YAK; if (ip) K.push(p); if (ip !== iq) { const t = (YAK - p[2]) / (q[2] - p[2]); K.push(p.map((c, j) => c + (q[j] - c) * t)); } } V = K; if (V.length < 3) return; }
    const S = V.map(q => { const k = 1 / q[2]; return [w / 2 + q[0] * k * od, h / 2 - q[1] * k * od, k, q[3] * k, q[4] * k]; }); let y0 = h, y1 = -1; for (const q of S) { if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } const ya = Math.max(0, Math.ceil(y0 - .5)), yb = Math.min(h - 1, Math.ceil(y1 - .5) - 1); if (ya > yb) return;
    let en = 0, A = null; for (let i = 1; i < S.length - 1; i++) { const q = (S[i][0] - S[0][0]) * (S[i + 1][1] - S[0][1]) - (S[i + 1][0] - S[0][0]) * (S[i][1] - S[0][1]); if (Math.abs(q) > Math.abs(en)) { en = q; A = i; } } if (Math.abs(en) < .02) return; const p0 = S[0], p1 = S[A], p2 = S[A + 1], X1 = p1[0] - p0[0], Y1 = p1[1] - p0[1], X2 = p2[0] - p0[0], Y2 = p2[1] - p0[1], dz = n => { const q1 = p1[n] - p0[n], q2 = p2[n] - p0[n]; return [(q1 * Y2 - q2 * Y1) / en, (q2 * X1 - q1 * X2) / en]; }, [kx, ky] = dz(2), [sx, sy] = dz(3), [tx, ty] = dz(4);
    const { xl, xr } = this; for (let y = ya; y <= yb; y++) { xl[y] = w; xr[y] = -1; } for (let i = 0; i < S.length; i++) { let p = S[i], q = S[(i + 1) % S.length]; if (p[1] === q[1]) continue; if (p[1] > q[1]) { const r = p; p = q; q = r; } const e = (q[0] - p[0]) / (q[1] - p[1]), a0 = Math.max(ya, Math.ceil(p[1] - .5)), a1 = Math.min(yb, Math.ceil(q[1] - .5) - 1); for (let y = a0; y <= a1; y++) { const x = Math.ceil(p[0] + (y + .5 - p[1]) * e - .5); if (x < xl[y]) xl[y] = x; if (x > xr[y]) xr[y] = x; } }
    const lv = Math.max(0, Math.min(TON - 1.01, (par - .34) / .0885)), l0 = Math.floor(lv), fr = lv - l0, T0 = doku.ton(l0), T1 = doku.ton(l0 + 1), { px, z } = this, tek = tw * th === 1, tk = doku.tekrar, mw = tw - 1, mh = th - 1;
    for (let y = ya; y <= yb; y++) {
      const x0 = Math.max(0, xl[y]), x1 = Math.min(w, xr[y]); if (x0 >= x1) continue; const dx = x0 + .5 - p0[0], dy = y + .5 - p0[1], by = (y & 3) << 2; let iz = p0[2] + kx * dx + ky * dy, uz = p0[3] + sx * dx + sy * dy, vz = p0[4] + tx * dx + ty * dy, i = y * w + x0;
      if (tek) { const c0 = T0[0], c1 = T1[0]; for (let x = x0; x < x1; x++, i++, iz += kx) if (iz > z[i]) { z[i] = iz; px[i] = BY[by | (x & 3)] < fr ? c1 : c0; } }
      else for (let x = x0; x < x1; x++, i++, iz += kx, uz += sx, vz += tx) if (iz > z[i]) { const k = 1 / iz; let a = uz * k | 0, b = vz * k | 0; if (tk) { a &= mw; b &= mh; } else { if (a < 0) a = 0; else if (a > mw) a = mw; if (b < 0) b = 0; else if (b > mh) b = mh; } const c = (BY[by | (x & 3)] < fr ? T1 : T0)[b * tw + a]; if (c) { z[i] = iz; px[i] = c; } }
    }
  }
  /* Kutu: M dönüşümüyle, köşesi (x, y, z), boyu (a, b, c). D: { on, arka, sol, sag, ust, alt } ya da tek doku. on: -z yüzü (bakana dönük) */
  kutu(M, [x, y, z], [a, b, c], D, o) {
    const p = (i, j, k) => nokta3(M, x + i * a, y + j * b, z + k * c), A = p(0, 1, 0), B = p(1, 1, 0), C = p(1, 0, 0), E = p(0, 0, 0), F = p(0, 1, 1), G = p(1, 1, 1), H = p(1, 0, 1), I = p(0, 0, 1), y_ = ad => D instanceof Doku ? D : D[ad] || D.yan || D.on;
    this.dort([A, B, C, E], y_('on'), o); this.dort([G, F, I, H], y_('arka'), o); this.dort([F, A, E, I], y_('sol'), o); this.dort([B, G, H, C], y_('sag'), o); this.dort([F, G, B, A], y_('ust'), o); this.dort([E, C, H, I], y_('alt'), o);
  }
  /* Kameraya dönük resim (ağaç gibi) */
  pano(x, y, z, gen, boy, doku, o) { const { R } = this, u = Math.hypot(R[0], R[2]) || 1, a = R[0] / u * gen / 2, b = R[2] / u * gen / 2; this.dort([[x - a, y + boy, z - b], [x + a, y + boy, z + b], [x + a, y, z + b], [x - a, y, z - b]], doku, { cift: true, ...o }); }
  tane(p, boy, renk) { const [x, y, k] = this.izdus(p); if (k < 1) return; const n = Math.max(1, Math.round(boy / k * this.od)), iz = 1 / k, { w, h, px, z } = this, X = Math.round(x - n / 2), Y = Math.round(y - n / 2); for (let j = Math.max(0, Y); j < Math.min(h, Y + n); j++) for (let i = Math.max(0, X); i < Math.min(w, X + n); i++) { const q = j * w + i; if (iz > z[q]) { z[q] = iz; px[q] = renk; } } }
  golge(x, y, z, r) { const n = 10, P = []; for (let i = 0; i < n; i++) P.push([Math.cos(i / n * 6.283) * r, Math.sin(i / n * 6.283) * r * .8]); const [X, Y, k] = this.izdus([x, y, z]); if (k < 1) return; const { w, h, px, z: Z } = this, rx = r / k * this.od, ry = rx * Math.max(.12, Math.min(1, Math.abs(this.F[1]) + .06)), iz = 1 / k * 1.004; for (let j = Math.max(0, Math.round(Y - ry)); j < Math.min(h, Y + ry); j++) { const u = Math.sqrt(Math.max(0, 1 - ((j + .5 - Y) / ry) ** 2)) * rx; for (let i = Math.max(0, Math.round(X - u)); i < Math.min(w, X + u); i++) { const q = j * w + i; if (iz > Z[q] * .97 && (i + j) % 2 === 0) { const c = px[q]; px[q] = ((c & 0xff000000) | ((c >> 1) & 0x7f7f7f)) >>> 0; } } } }
  bas(g) { g.putImageData(this.im, 0, 0); }
}
