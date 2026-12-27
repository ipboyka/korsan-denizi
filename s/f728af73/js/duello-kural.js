/* KAPTAN DÜELLOSU — kurallar ve fizik. Yalnız dört işlem kullanılır, hesap her telefonda bit bit aynı çıkar. Birim: çizim pikseli, saniye. y yukarı doğrudur, deniz 0.
   Arada engeller vardır: vurdukça yıkılan adalar, topu yavaşlatan martılar, değen topu patlatan barut balonu, püskürttüğü suyla topu yukarı atan balina.
   Sürpriz balonlar (kullanıcının isteği, 26.12.2026): içinde ne olduğu vurunca belli olur, topu önce değen kaptan alır, top yoluna devam eder. Düello uzarsa fırtına kopar, her isabet iki can götürür. */
import { sn, cs, sinirla } from './araclar.js';
export const DUELLO = { ara: 336, g: 150, enAz: 95, enCok: 330, ruzgar: 13, namluX: 30, namluY: 26, yariEn: 27, govde: 18, tepe: 54, taban: 3, enEk: 3, gorunen: .3, kolon: 4, krater: 15, firtina: 8 };      // gorunen: nişan alırken yolun görünen kısmı (saniye)
/* Can: ikisi de 3 ile başlar. Gemisi çok olana, gemi oranı kadar ek can: 5'e 3 → 1, 6'ya 3 → 2; en az 1, en çok 3. */
export function canlar(a, b) { const az = Math.max(1, Math.min(a, b)), ek = a === b ? 0 : sinirla(Math.floor(Math.max(a, b) / az), 1, DUELLO.enEk); return [DUELLO.taban + (a > b ? ek : 0), DUELLO.taban + (b > a ? ek : 0)]; }

/* Sürprizler. cift: ilk isabetin 2 can götürür · can: +1 can · kalkan: ilk isabet seker · uclu: sıradaki atışta üç top birden · durbun: sıradaki nişanda topun bütün yolu görünür.
   cift ve kalkan kullanılana kadar durur; hepsi alındığı atışta da geçerlidir (top balondan geçip gemiyi de vurursa 2 can). */
export const SURPRIZ = ['cift', 'can', 'kalkan', 'uclu', 'durbun'], EN_COK_CAN = 6;
/* Adalar düello boyunca kalır; boy: dörder piksellik kolonların yüksekliği */
export function adaKur(r) {
  const n = r() < .45 ? 1 : 2, ada = (x, w, tepe) => { const N = Math.round(w / DUELLO.kolon), t = r.ara(.36, .64), boy = []; let k = 0; for (let i = 0; i < N; i++) { const u = (i + .5) / N, v = u < t ? u / t : (1 - u) / (1 - t); k += r.ara(-3.4, 3.4); k *= .7; boy.push(Math.max(2, Math.round(tepe * v * (2 - v) * .92 + tepe * .08 + k * v))); } return { x: Math.round(x), w: N * DUELLO.kolon, boy, ilk: boy.slice(), no: r.tam(9) }; };
  return n === 1 ? [ada(r.ara(-34, 34), r.ara(74, 104), r.ara(78, 122))] : [ada(r.ara(-88, -52), r.ara(52, 76), r.ara(44, 92)), ada(r.ara(52, 88), r.ara(52, 76), r.ara(44, 92))];
}
/* Gökteki ve denizdeki engeller her atışta yeniden kurulur; tur ilerledikçe çoğalır. */
export function engelKur(r, tur, ada = []) {
  let balina = null; if (tur > 1 && r() < .5) for (let i = 0; i < 24 && !balina; i++) { const x = r.ara(-112, 112); if (ada.every(a => Math.abs(x - a.x) > a.w / 2 + 24)) balina = { x, t: r.ara(.4, 1.1), sure: 1.7 }; }      // balina adaların ve gemilerin arasındaki boş suda yüzer
  const marti = []; for (let s = 0, n = 1 + (tur > 1) + (tur > 3 && r() < .6); s < n; s++) { const x = r.ara(-100, 100), y = r.ara(74, 178), v = r.ara(-26, 26); for (let i = 0, k = 2 + r.tam(3); i < k; i++) marti.push({ x: x + (i - k / 2) * 17 + r.ara(-4, 4), y: y + Math.abs(i - k / 2) * 9 + r.ara(-3, 3), v, faz: r.ara(0, 6) }); }
  const balon = tur > 1 && r() < .55 ? { x: r.ara(-70, 70), y: r.ara(112, 196), faz: r.ara(0, 6) } : null, surpriz = [];
  for (let i = 0, n = 1 + (tur > 2 && r() < .4); i < n; i++) for (let k = 0; k < 24; k++) { const x = r.ara(-94, 94), y = r.ara(92, 196), faz = r.ara(0, 6), ne = r.sec(SURPRIZ); if (y < adaBoyu(ada, x) + 32 || (balon && (x - balon.x) ** 2 + (y - balon.y) ** 2 < 2400) || surpriz.some(o => Math.abs(o.x - x) < 52 || o.ne === ne)) continue; surpriz.push({ x, y, faz, ne }); break; }
  return { marti, balon, balina, surpriz };
}
export const martiYeri = (m, t) => [m.x + m.v * t, m.y + 5 * sn(t * 3 + m.faz)], balonYeri = (b, t) => [b.x + 6 * sn(t * .9 + b.faz), b.y + 4 * sn(t * 1.4 + b.faz)];      // sürpriz balonlar da böyle salınır
export const adaBoyu = (A, x) => { for (const a of A) { const i = Math.floor((x - a.x + a.w / 2) / DUELLO.kolon); if (i >= 0 && i < a.boy.length) return a.boy[i]; } return 0; };
/* Gülle adaya çarpınca krater açılır; ada vurdukça alçalır. */
export function kaz(A, x, y) { const R = DUELLO.krater; for (const a of A) a.boy = a.boy.map((h, i) => { const u = a.x - a.w / 2 + (i + .5) * DUELLO.kolon - x, q = R * R - u * u; if (q <= 0 || h < y - R) return h; const alt = y - Math.sqrt(q) * 1.15; return h > alt ? Math.max(0, Math.round(Math.max(alt, h - R * 1.7))) : h; }); }

/* Topun yolu. x: atan geminin yeri, yon: 1 sağa -1 sola, ruzgar: { x, y } (y artı: yukarı iter). sonuc: isabet | su | ada | balon | balina | kayip. olay: yolda çarpılan martılar, balina suyu, değilen sürpriz balonlar */
export function ucur({ x, yon, aci, guc, ruzgar, hedefX, ada = [], engel = {}, iz = true }) {
  const D = DUELLO, v = D.enAz + guc * (D.enCok - D.enAz), dt = 1 / 120, ax = ruzgar.x * D.ruzgar, ay = ruzgar.y * D.ruzgar - D.g, yol = [], olay = [], vurulan = []; let px = x + yon * D.namluX, py = D.namluY, vx = cs(aci) * v * yon, vy = sn(aci) * v, n = 0;
  const bit = sonuc => ({ yol, sure: n * dt, sonuc, isabet: sonuc === 'isabet', olay, son: [px, py], sapma: (px - hedefX) * yon });
  for (;;) {
    vx += ax * dt; vy += ay * dt; px += vx * dt; py += vy * dt; n++; const t = n * dt; if (iz && n % 2 === 1) yol.push([px, py]); const u = Math.abs(px - hedefX);
    if ((u < D.yariEn && py < D.govde && py > -2) || (u < D.yariEn * .62 && py < D.tepe && py >= D.govde)) return bit('isabet');
    const yer = adaBoyu(ada, px); if (yer > 0 && py < yer) return bit('ada'); if (py < 0) return bit('su'); if (n > 1080 || px > 460 || px < -460) return bit('kayip');
    if (engel.marti) for (let i = 0; i < engel.marti.length; i++) { if (vurulan.includes(i)) continue; const [a, b] = martiYeri(engel.marti[i], t), e = px - a, f = py - b; if (e * e + f * f < 110) { vurulan.push(i); vx *= .62; vy *= .62; olay.push({ t, tip: 'marti', no: i, x: a, y: b }); } }
    if (engel.surpriz) for (let i = 0; i < engel.surpriz.length; i++) { const [a, b] = balonYeri(engel.surpriz[i], t), e = px - a, f = py - b; if (e * e + f * f < 256 && !olay.some(o => o.tip === 'surpriz' && o.no === i)) olay.push({ t, tip: 'surpriz', no: i, x: a, y: b }); }
    if (engel.balon) { const [a, b] = balonYeri(engel.balon, t), e = px - a, f = py - b; if (e * e + f * f < 225) return bit('balon'); }
    const w = engel.balina; if (w && t > w.t && t < w.t + w.sure) { const e = Math.abs(px - w.x); if (e < 21 && py < 13) return bit('balina'); if (e < 10 && py < 132) { if (!olay.some(o => o.tip === 'balina')) olay.push({ t, tip: 'balina', x: px, y: py }); vy += 560 * dt; } }
  }
}
/* Düellonun akışı; hakem ve talim aynısını kullanır. du değişir, dönen: kazananın sırası (0 ya da 1).
   zar(tur): o atışın zarı · ruzgar(tur): izleyen hayaletlerin itişleri [{ x, y }] · nisan(du): iki atışın eğim ve gücü */
/* zafer: savaşta daha çok gemi batıranın tarafı (1: ilk kaptan, -1: ikinci, 0: eşit); ona bir can daha */
export const duelloKur = (kisi, gemi, r, zafer = 0) => { const can = canlar(...gemi); if (zafer) { const t = zafer > 0 ? 0 : 1; can[t] = Math.min(EN_COK_CAN, can[t] + 1); } return { kisi, can, enCan: can.slice(), gemi, zafer, tur: 0, x: [-DUELLO.ara / 2, DUELLO.ara / 2], ruzgar: { x: 0, y: 0 }, ada: adaKur(r), engel: {}, guc: [{}, {}], firtina: false }; };
export async function duelloAkis(du, { zar, ruzgar, nisan, yay }) {
  while (du.can[0] > 0 && du.can[1] > 0) {
    du.tur++; const r = zar(du.tur), it = await ruzgar(du.tur), oy = e => Math.sign(it.reduce((a, v) => a + (v?.[e] || 0), 0)), sin = v => sinirla(v, -3, 3) || 0;
    du.x = [-DUELLO.ara / 2 + Math.round(r.ara(-16, 16)), DUELLO.ara / 2 + Math.round(r.ara(-16, 16))]; du.ruzgar = { x: sin(Math.round(r.ara(-2.4, 2.4)) + oy('x')), y: sin(Math.round(r.ara(-2.4, 2.4)) + oy('y')) }; du.engel = engelKur(r, du.tur, du.ada); du.firtina = du.tur >= DUELLO.firtina; await yay({ tip: 'duello-tur', du });
    const atis = (await nisan(du)).map((a, t) => { a ||= { aci: .8, guc: .5 }; const at = aci => ucur({ x: du.x[t], yon: t ? -1 : 1, aci: sinirla(aci, .1, 1.5), guc: a.guc, ruzgar: du.ruzgar, hedefX: du.x[1 - t], ada: du.ada, engel: du.engel }); return { ...a, ...at(a.aci), ek: du.guc[t].uclu ? [at(a.aci + .07), at(a.aci - .07)] : [] }; }), toplar = atis.map(a => [a, ...a.ek]);
    du.guc.forEach(g => { delete g.uclu; delete g.durbun; });
    /* Balonu topu önce değen alır */
    const alan = du.engel.surpriz.map((o, no) => { let en = null; toplar.forEach((L, kim) => L.forEach(b => b.olay.forEach(e => { if (e.tip === 'surpriz' && e.no === no && (!en || e.t < en.t)) en = { t: e.t, kim, no, ne: o.ne, x: e.x, y: e.y }; }))); return en; }).filter(Boolean).sort((a, b) => a.t - b.t);
    for (const { kim, ne } of alan) if (ne === 'can') { du.can[kim] = Math.min(EN_COK_CAN, du.can[kim] + 1); du.enCan[kim] = Math.max(du.enCan[kim], du.can[kim]); } else du.guc[kim][ne] = true;
    /* hasar[t]: t'nin topunun götürdüğü can; seken: rakibin kalkanı tuttu. Üçlü topta biri değse yeter */
    const vurus = toplar.map(L => Math.min(...L.map(b => b.isabet ? b.sure : 1e9))), seken = vurus.map((v, t) => v < 1e9 && !!du.guc[1 - t].kalkan), hasar = vurus.map((v, t) => v < 1e9 && !seken[t] ? (du.guc[t].cift || du.firtina ? 2 : 1) : 0);
    hasar.forEach((h, t) => { if (seken[t]) delete du.guc[1 - t].kalkan; if (h) { du.can[1 - t] = Math.max(0, du.can[1 - t] - h); delete du.guc[t].cift; } }); toplar.flat().forEach(b => { if (b.sonuc === 'ada') kaz(du.ada, b.son[0], b.son[1]); });
    let once = -1; if (du.can[0] <= 0 && du.can[1] <= 0) { once = vurus[0] <= vurus[1] ? 0 : 1; du.can[once] = 1; }   // ikisi birden batarsa topu önce varan kazanır
    await yay({ tip: 'duello-atis', du, atis, once, alan, hasar, seken });
  }
  return du.can[0] > 0 ? 0 : 1;
}
