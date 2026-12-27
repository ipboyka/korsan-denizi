/* Ortak küçük araçlar. Rastgelelik tohumludur: aynı tohum her cihazda aynı soruyu, aynı masayı üretir. */
export function rastgele(tohum) {
  let t = tohum | 0;
  const f = () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  f.tam = n => Math.floor(f() * n);
  f.ara = (a, b) => a + f() * (b - a);
  f.sec = d => d[Math.floor(f() * d.length)];
  f.karistir = d => { const y = d.slice(); for (let i = y.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [y[i], y[j]] = [y[j], y[i]]; } return y; };
  return f;
}
export const zaman = { hiz: 1 };                                     // testler oyunu hızlandırmak için büyütür
/* OYUN SAATİ — botlara karşı maç duraklatılabilir: menü açılınca ya da başka uygulamaya geçilince bütün sayaçlar durur, dönünce kaldığı yerden sürer.
   Oyunun içinde setTimeout yerine zamanla / birakZaman, performance.now yerine simdi kullanılır. olayAni(e): dokunuşun aynı saatteki anı */
const isler = new Map(); let isNo = 0, durdu = 0, kayan = 0;
export const simdi = () => (durdu || performance.now()) - kayan, olayAni = e => (e?.timeStamp || performance.now()) - kayan, duruyor = () => !!durdu;
export function zamanla(f, ms = 0) { const no = ++isNo, is = { son: simdi() + ms, kur() { is.z = setTimeout(() => { isler.delete(no); f(); }, Math.max(0, is.son - simdi())); } }; isler.set(no, is); if (!durdu) is.kur(); return no; }
export const birakZaman = no => { const is = isler.get(no); if (is) { clearTimeout(is.z); isler.delete(no); } };
export function duraklat(v) { if (v && !durdu) { durdu = performance.now(); for (const is of isler.values()) clearTimeout(is.z); } else if (!v && durdu) { kayan += performance.now() - durdu; durdu = 0; for (const is of isler.values()) is.kur(); } }
export const bekle = ms => new Promise(r => zamanla(r, ms / zaman.hiz));
/* İşleri tarayıcının boş anlarında sırayla yapar (çizimleri önceden üretmek için). */
export function bosta(L) { const bos = globalThis.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 6 }), 30)), don = z => { do L.shift()?.(); while (L.length && z.timeRemaining() > 4); if (L.length) bos(don); }; bos(don); }
export const sinirla = (x, a, b) => Math.max(a, Math.min(b, x));
export const YON = [[1, 0], [0, 1], [-1, 0], [0, -1]];              // sağ, aşağı, sol, yukarı
export const FILO = [3, 2, 2, 1, 1];
/* Özel ada Türkçe ek: ek('Barut Bey', 'e') → Barut Bey’e. tur: e (yönelme), i (belirtme), in (tamlayan), den (ayrılma), le (birliktelik) */
export function ek(ad, tur) {
  const h = [...String(ad).toLocaleLowerCase('tr')], son = h[h.length - 1] || '', v = h.filter(c => 'aıoueiöüâîû'.includes(c)).pop() || 'e', ince = 'eiöüâîû'.includes(v), acik = 'aıoueiöüâîû'.includes(son), A = ince ? 'e' : 'a', I = 'aıâ'.includes(v) ? 'ı' : 'ou'.includes(v) ? 'u' : 'öü'.includes(v) ? 'ü' : 'i', sert = 'fstkçşhp'.includes(son);
  return ad + '’' + { e: (acik ? 'y' : '') + A, i: (acik ? 'y' : '') + I, in: (acik ? 'n' : '') + I + 'n', den: (sert ? 't' : 'd') + A + 'n', le: (acik ? 'y' : '') + 'l' + A }[tur];
}
/* Metinden sayı: aynı anahtar her cihazda aynı tohumu verir. Hakemin zarları bununla konuya bağlanır, soruların cevaplanma sırası sonucu değiştirmez. */
export const karma = (...a) => { let h = 2166136261; const s = a.join('|'); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h | 0; };
/* Yalnız dört işlemle sinüs ve kosinüs: tarayıcıların kendi sinüsü son hanede farklı olabilir, düelloda her telefon aynı isabeti görmeli. */
export const sn = x => { const T = 6.283185307179586, Y = 3.141592653589793, C = 1.5707963267948966; x -= T * Math.floor(x / T + .5); if (x > C) x = Y - x; else if (x < -C) x = -Y - x; const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110))))); };
export const cs = x => sn(x + 1.5707963267948966);
