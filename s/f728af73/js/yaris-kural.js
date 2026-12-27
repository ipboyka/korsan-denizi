/* GEMİ YARIŞI kuralları — tepeden görünen, kıvrılan bir su yolu: düzlükler, zikzaklar, U dönüşleri. Ekran (mini/gemiyarisi.js), botların süresi ve denemeler aynı kuralı kullanır.
   Parkur tohumdan ve yalnız dört işlemle (sn, cs) üretilir, her telefonda aynıdır. Birim: çizim pikseli ve saniye. Açı 0 yukarı, artı sağa (saat yönü). */
import { sn, cs, sinirla } from './araclar.js';
/* don: tam kırılmış dümenin dönüş hızı (radyan/sn) · kayip: dönerken kaybedilen hız; dönüş hızıyla da gidiş hızıyla da artar · kay: geminin savrulması (küçük: daha çok kayar) · yari: su yolunun yarı eni · tut: geminin dümenin gösterdiği yöne dönme isteği
   carpma: kıyıya bundan hızlı dik giren kaza yapar, yavaşı sürtünür. Ayar, insan gibi geciken ve şaşıran kaptanlarla bulundu: orta oyuncu yarış başına yaklaşık bir, acemi bir iki kaza yapar, 26-40 saniyede bitirir (27.12.2026). */
export const YARIS = { adim: 4, uzun: 3200, yari: 54, hiz: 138, ruzgar: 196, don: 2.6, ivme: 1.25, kayip: .3, kay: 6, dumen: 12, tut: 2.4, kaza: 1.5, bagisik: 1.6, carpma: 95 };
/* Çarpışma: geminin başı ve kıçı birer daire [ileri uzaklık, yarıçap]; engellerin yarıçapı */
export const YARIS_DEGME = { gemi: [[12, 5], [-8, 5]], kaya: 7, varil: 5.5, girdap: 13 };
export const aciFark = a => a - 6.283185307179586 * Math.round(a / 6.283185307179586);

/* ---- parkur ---- */
/* Bölümler hedef yönlerle yazılır: [yön, yarıçap] o yöne döner (0 yukarı, artı sağa), [null, uzunluk] düz gider. Kamera dönmediği için yol hep tırmanır: yön yatayın altına inmez,
   yani sağa çevirmek hiçbir yerde ekranda ters görünmez. U dönüşleri sağa giden kolu sola giden kola bağlar. y: 1 önce sağa, -1 önce sola. */
const YAN = r => r.ara(1.42, 1.58), duzluk = (r, a, b) => [null, r.ara(a, b)];
const BOLUM = {
  zikzak: (r, y) => { const a = r.ara(.72, .9), R = r.ara(54, 62); return [[y * a, R], duzluk(r, 14, 34), [-y * a, R], duzluk(r, 14, 34), [y * a, R], duzluk(r, 14, 34), [0, R]]; },
  u: (r, y) => [[y * YAN(r), r.ara(66, 76)], duzluk(r, 34, 84), [-y * YAN(r), r.ara(60, 68)], duzluk(r, 34, 84), [0, r.ara(66, 76)]],
  yilan: (r, y) => [[y * YAN(r), r.ara(66, 76)], duzluk(r, 34, 74), [-y * YAN(r), r.ara(60, 68)], duzluk(r, 60, 104), [y * YAN(r), r.ara(60, 68)], duzluk(r, 34, 74), [0, r.ara(66, 76)]],
  yay: (r, y) => [[y * r.ara(.85, 1.15), r.ara(95, 130)], [0, r.ara(95, 130)]],
  s: (r, y) => { const a = r.ara(1, 1.25), R = r.ara(66, 84); return [[y * a, R], duzluk(r, 20, 50), [0, R]]; }
};
const SIRA = [['zikzak', 'yilan', 'yay', 'u'], ['u', 'zikzak', 'u', 'zikzak', 's'], ['yilan', 'zikzak', 'u', 's'], ['s', 'yilan', 'zikzak', 'u'], ['u', 'yay', 'zikzak', 'yilan'], ['zikzak', 'yilan', 'zikzak', 'u']];
/* donus: keskin dönüşler { ad: u | zikzak, yon, bas, son }; uyarı işareti ve tabelalar için */
function yolCiz(r) {
  const D = YARIS.adim, X = [], Y = [], A = [], donus = []; let x = 0, y = 0, a = 0, yon = r() < .5 ? 1 : -1; const nokta = () => { X.push(x); Y.push(y); A.push(a); }, git = w => { a += w * D / 2; x += sn(a) * D; y -= cs(a) * D; a += w * D / 2; nokta(); }, duz = L => { for (let i = 0; i < L / D; i++) git(0); };
  /* Dönüşün eğriliği yumuşak başlayıp biter (ilk ve son %30'u) */
  const don = (hedef, R) => { const aci = hedef - a, n = Math.max(4, Math.round(Math.abs(aci) * R / .7 / D)), P = Array.from({ length: n }, (_, i) => { const u = (i + .5) / n; return Math.min(1, u / .3, (1 - u) / .3); }), top = P.reduce((p, c) => p + c, 0); for (const p of P) git(aci * p / top / D); a = hedef; };
  nokta(); duz(r.ara(170, 200)); for (const ad of r.sec(SIRA)) { const bas = X.length * D; for (const [h, R] of BOLUM[ad](r, yon)) { if (h === null) { duz(R); continue; } const b = X.length * D, fark = h - a; don(h, R); if (Math.abs(fark) > 2.4) donus.push({ ad: 'u', yon: fark > 0 ? 1 : -1, bas: b, son: X.length * D }); } if (ad === 'zikzak') donus.push({ ad, yon, bas, son: X.length * D }); if (r() < .6) yon = -yon; duz(r.ara(50, 96)); } duz(150); return { X, Y, A, donus };
}
/* Su yolu kendine değmesin, bölümler arasında kara kalsın */
function temiz({ X, Y }) { const n = X.length, en = (2 * YARIS.yari + 20) ** 2; for (let i = 0; i < n; i += 4) for (let j = i + 62; j < n; j += 4) { const a = X[i] - X[j], b = Y[i] - Y[j]; if (a * a + b * b < en) return false; } return true; }
export function parkur(r) {
  let yol = null; for (let t = 0; t < 400; t++) { const y = yolCiz(r), L = (y.X.length - 1) * YARIS.adim; if (!yol) yol = y; if (L > YARIS.uzun * .95 && L < YARIS.uzun * 1.07 && temiz(y)) { yol = y; break; } }
  const D = YARIS.adim, { X, Y, A, donus } = yol, n = X.length, U = (n - 1) * D - 60, H = YARIS.yari - 10, egri = i => Math.abs(aciFark(A[Math.min(n - 1, i + 3)] - A[Math.max(0, i - 3)])) / (6 * D);
  /* Güvenli iz: kayalar hep onun dışına konur, yani her engelin yanından geçilir */
  const iz = [[0, 0], [230, 0]], engel = [], ok = []; let y = r() < .5 ? 1 : -1, i = 0; const izi = s => { let k = 1; while (k < iz.length - 1 && iz[k][0] < s) k++; const [a, b] = [iz[k - 1], iz[k]], q = sinirla((s - a[0]) / (b[0] - a[0]), 0, 1); return a[1] + (b[1] - a[1]) * q * q * (3 - 2 * q); };
  for (let s = 300; s < U - 130; s += r.ara(110, 152), i++) {
    const sert = Math.max(...[-10, 0, 10].map(j => egri(sinirla(Math.round(s / D) + j, 0, n - 1)))) > .0115; if (r() < .7) y = -y; const u = sert ? y * r.ara(0, .14) : y * r.ara(.2, .42); iz.push([s, u]); if (sert && r() < .6) continue;
    const z = r(), tur = z < .62 ? 'kaya' : z < .86 ? 'varil' : 'girdap', pay = { kaya: .7, varil: .58, girdap: .86 }[tur], v = u - y * (pay + r.ara(0, .16)); if (Math.abs(v) < 1) engel.push({ s, u: v, tur, faz: r.ara(0, 6.28), no: engel.length });
  }
  iz.push([U + 400, 0]);
  const yer = (s, u = 0) => { const q = sinirla(s / D, 0, n - 1.001), k = Math.floor(q), t = q - k, a = A[k] + (A[k + 1] - A[k]) * t, d = u * H; return { x: X[k] + (X[k + 1] - X[k]) * t + cs(a) * d, y: Y[k] + (Y[k + 1] - Y[k]) * t + sn(a) * d, a }; };
  for (let s = 250; s < U - 120; s += 24) if (ok.length < 7 && egri(Math.round(s / D)) < .002 && egri(Math.round(s / D) + 9) < .004 && !ok.some(o => s - o.s < 260) && !engel.some(e => Math.abs(e.s - s) < 40)) ok.push({ s, u: sinirla(izi(s), -.6, .6) });
  for (const e of [...engel, ...ok]) Object.assign(e, yer(e.s, e.u)); return { uzun: U, X, Y, A, donus, engel, ok, yer, izi };
}
/* (x, y) yolun neresinde: i önceki yer (yakınında aranır). d: ortadan uzaklık, artı sağda */
export function izdusum(P, x, y, i = 0) {
  const { X, Y, A } = P, n = X.length; let en = 1e9, k = i; for (let j = Math.max(0, i - 12); j <= Math.min(n - 1, i + 12); j++) { const a = x - X[j], b = y - Y[j], u = a * a + b * b; if (u < en) { en = u; k = j; } }
  const a = A[k], ex = x - X[k], ey = y - Y[k], ileri = ex * Math.sin(a) - ey * Math.cos(a); return { i: k, s: k * YARIS.adim + sinirla(ileri, -2, 2), d: ex * Math.cos(a) + ey * Math.sin(a), a };
}

/* ---- sürüş ---- */
export const gemiKur = P => ({ x: P.X[0], y: P.Y[0], a: 0, f: 0, v: 0, r: 0, i: 0, s: 0, d: 0, yolA: 0, kaza: 0, bagisik: 0, ruzgar: 0, girdap: 0, kirik: new Set(), alinan: new Set(), kayip: 0 });
/* Bir adım. dumen: -1 (tam sol) … 1 (tam sağ). Dönen: olan bitenler [{ tip: kaya | kara | varil | girdap | ruzgar | surt | devam, … }]
   Kayaya ya da kıyıya hızla dalan kaza yapar: gemi durur, tamir süresince bekler, sonra yolun ortasından devam eder. Kıyıya yandan sürtünen yalnız yavaşlar. */
export function yarisAdim(P, g, dumen, dt, t = 0) {
  const Y = YARIS, olay = [], L = Y.yari - 8;
  if (g.kaza > 0) { g.kaza -= dt; g.v = 0; if (g.kaza > 0) return olay; const s = Math.min(P.uzun - 8, g.s + 6), u = sinirla(P.izi(s), -.5, .5), q = P.yer(s, u); Object.assign(g, { x: q.x, y: q.y, a: q.a, f: q.a, yolA: q.a, s, d: u * (Y.yari - 10), r: 0, v: 24, i: Math.round(s / Y.adim), kaza: 0, bagisik: Y.bagisik }); olay.push({ tip: 'devam' }); return olay; }
  g.bagisik -= dt; g.ruzgar -= dt; g.girdap = Math.max(0, g.girdap - dt); g.r += (sinirla(dumen, -1, 1) - g.r) * Math.min(1, dt * Y.dumen);
  const w = g.r * Y.don * Math.min(1, .3 + g.v / 95) + (g.girdap > 0 ? g.girdapYon * 3.4 : 0), hv = g.girdap > 0 ? 62 : g.ruzgar > 0 ? Y.ruzgar : Y.hiz; g.a += w * dt; g.v += (hv - g.v) * Math.min(1, dt * (hv > g.v ? Y.ivme : 1.8)); g.kayip = Y.kayip * Math.abs(g.r * Y.don) * g.v; g.v = Math.max(18, g.v - g.kayip * dt);
  g.f += aciFark(g.a - g.f) * Math.min(1, dt * Y.kay); g.x += Math.sin(g.f) * g.v * dt; g.y -= Math.cos(g.f) * g.v * dt;
  let p = izdusum(P, g.x, g.y, g.i); const kaza = (tip, e) => { olay.push({ tip, e }); g.kaza = Y.kaza; g.v = 0; g.ruzgar = g.girdap = 0; };
  if (Math.abs(p.d) > L && p.s > 0) { const yan = Math.sign(p.d), nx = Math.cos(p.a) * yan, ny = Math.sin(p.a) * yan, vn = g.v * (Math.sin(g.f) * nx - Math.cos(g.f) * ny), tas = Math.abs(p.d) - L; g.x -= nx * tas; g.y -= ny * tas; if (vn > Y.carpma && g.bagisik <= 0) kaza('kara', { yan }); else { const ters = Math.cos(g.f - p.a) < 0 ? p.a + 3.14159265 : p.a; g.f += aciFark(ters - g.f) * Math.min(1, dt * 9); g.a += aciFark(ters - g.a) * Math.min(1, dt * 5); if (g.v > 58) g.v -= 170 * dt; olay.push({ tip: 'surt', yan }); } }
  if (g.kaza <= 0) for (const e of P.engel) {
    if (g.kirik.has(e.no) || Math.abs(e.s - p.s) > 40) continue; const R = YARIS_DEGME[e.tur], [ex, ey] = engelYeri(P, e, t); if (!YARIS_DEGME.gemi.some(([k, r]) => { const a = g.x + Math.sin(g.a) * k - ex, b = g.y - Math.cos(g.a) * k - ey; return a * a + b * b < (r + R) ** 2; })) continue; if (g.bagisik > 0 && e.tur !== 'varil') continue; g.kirik.add(e.no);
    if (e.tur === 'kaya') { if (g.v > 46) kaza('kaya', e); else { g.v = 18; olay.push({ tip: 'varil', e }); } break; } if (e.tur === 'varil') { g.v *= .5; olay.push({ tip: 'varil', e }); } else { g.girdap = .62; g.girdapYon = e.no % 2 ? 1 : -1; g.ruzgar = 0; olay.push({ tip: 'girdap', e }); }
  }
  for (const [k, o] of P.ok.entries()) if (!g.alinan.has(k) && (o.x - g.x) ** 2 + (o.y - g.y) ** 2 < 18 * 18) { g.alinan.add(k); g.ruzgar = 1.4; olay.push({ tip: 'ruzgar', o }); }
  p = izdusum(P, g.x, g.y, p.i); g.i = p.i; g.s = p.s; g.d = p.d; g.yolA = p.a; return olay;
}
/* Simidin açısı geminin gideceği yöndür (0 yukarı): gemi o yöne döner, simit durunca düz gider. İnsan modelinde bu, simidin dönüş hızını verdiği otomobil düzenine göre kazaları yarıya indirdi. */
export const yoneDumen = (g, yon) => sinirla(aciFark(yon - g.a) * YARIS.tut, -1, 1);
/* Fıçılar yolun enine salınır, ötekiler durur */
export const engelYeri = (P, e, t) => { const k = e.tur === 'varil' ? Math.sin(t * 1.3 + e.faz) * 5 : 0; return [e.x + Math.cos(e.a) * k, e.y + Math.sin(e.a) * k]; };
/* Güvenli izi izleyen kaptan (denemeler ve botların süresi): biraz ilerideki noktaya bakıp dümen kırar. titre: insan hatası */
export function kaptan(P, g, { titre = 0 } = {}) { const s = g.s + 26 + g.v * .2, h = P.yer(s, P.izi(s)), e = aciFark(Math.atan2(h.x - g.x, -(h.y - g.y)) - g.f), fark = e - (g.sapma ?? e); g.sapma = e; return sinirla(e * 3.4 + fark * 20 + titre, -1, 1); }      // dt 1/90 ile kullanılır
