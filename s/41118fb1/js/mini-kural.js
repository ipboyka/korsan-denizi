/* Minigame'lerin ortak tanımı: adı, tek cümlelik anlatımı, sorusu (tohumdan; herkese aynı) ve sıralaması. az: küçük sonuç iyi.
   Hedef: bir minigame yaklaşık 20-35 saniye sürsün, rakiplerin ilerleyişi oynarken görünsün. */
import { rastgele, sinirla } from './araclar.js';
const sn = v => v.toFixed(1).replace('.', ',') + ' sn';
export const MINI = {
  matematik: { ad: 'Hızlı Matematik', acik: 'On iki soru, gittikçe zorlaşır. Yanlış cevap 3 saniye ekler.', az: true, yaz: sn, uret(r) {
    return { sorular: Array.from({ length: 12 }, (_, i) => {
      const kat = i < 4 ? 0 : i < 8 ? 1 : 2, tur = r(); let a, b, metin, cevap;
      if (tur < .56) { a = r.tam([7, 9, 11][kat]) + [2, 3, 4][kat]; b = r.tam([6, 8, 9][kat]) + [2, 3, 4][kat]; metin = `${a} × ${b}`; cevap = a * b; }
      else if (tur < .8) { a = r.tam([20, 45, 80][kat]) + [6, 14, 25][kat]; b = r.tam([15, 35, 60][kat]) + [4, 9, 17][kat]; metin = `${a} + ${b}`; cevap = a + b; }
      else { b = r.tam([9, 25, 45][kat]) + [3, 7, 16][kat]; a = b + r.tam([14, 40, 50][kat]) + [3, 8, 14][kat]; metin = `${a} − ${b}`; cevap = a - b; }
      const sik = i % 3 !== 2, s = new Set([cevap]); while (sik && s.size < 4) { const f = r.sec(tur < .56 ? [a, -a, b, -b, 10, -10, 1, -1, 2] : [1, -1, 10, -10, 2, -2, 9]) * (r() < .2 ? 2 : 1); if (cevap + f > 0) s.add(cevap + f); }
      return { metin, cevap, sik: sik ? r.karistir([...s]) : null, zor: kat * .45 + (cevap > 50 ? .35 : cevap > 20 ? .15 : 0) + (sik ? 0 : .35) };
    }) };
  } },
  sayi: { ad: 'Sıradaki Sayı', acik: '1’den 25’e sırayla dokun. En hızlı bitiren kazanır.', az: true, yaz: sn, uret: r => ({ dizi: r.karistir(Array.from({ length: 25 }, (_, i) => i + 1)) }) },
  refleks: { ad: 'Refleks', acik: 'Yalnız “ATEŞ!” yazınca dokun. Başka söze ya da erken dokunan ceza alır. Beş deneme.', az: true, yaz: v => Math.round(v * 1000) + ' ms', uret: r => ({ deneme: [0, 1, 2, 3, 4].map(i => ({ bekle: r.ara(1.4, 3.6), tuzak: i === 1 || i === 3 || (i === 4 && r() < .6) ? r.sec(['ATLA!', 'ATEŞ YOK!', 'AT ŞEKER!', 'ATKI!', 'BEKLE!']) : null })) }) },
  marti: { ad: 'Kaç Martı?', acik: 'Üç sürü geçecek, her biri daha kalabalık. Toplamda en az şaşan kazanır.', az: true, yaz: v => v === 0 ? 'hiç şaşmadı' : v + ' fark', uret: r => ({ turlar: [[7, 7], [13, 10], [21, 13]].map(([a, b]) => ({ n: a + r.tam(b), tohum: r.tam(1e9) })) }) },
  talim: { ad: 'Topçu Talimi', acik: 'Otuz saniye: düşman kayığı 1, altın gemi 3 puan. Beyaz bayraklıya dokunma!', az: false, sure: 30, yaz: v => v + ' puan', uret(r) {
    const L = []; let t = .6; while (t < 29) { const z = r(); L.push({ t, sira: r.tam(3), x: r.ara(.1, .9), yon: r() < .5 ? 1 : -1, tur: z < .13 ? 'altin' : z < .36 ? 'dost' : 'dusman', kal: r.ara(1.2, 2) * (1 - t / 95) }); t += r.ara(.4, .72) * (1.15 - t / 60); }
    const enCok = L.reduce((n, h) => n + (h.tur === 'altin' ? 3 : h.tur === 'dusman' ? 1 : 0), 0); return { liste: L, enCok, hedef: Math.round(enCok * .78) };   // hedef: yarış şeridinin sonu
  } },
  gemiyarisi: { ad: 'Gemi Yarışı', acik: 'Parmağını sağa sola kaydırıp dümeni kır. Kayaya çarpan yavaşlar, rüzgâr okundan geçen hızlanır.', az: true, yaz: sn, uret: r => parkur(r) },
  menzil: { ad: 'Uzun Menzil', acik: 'Parmağını yukarı aşağı kaydır: topun eğimi. Sağa sola: gücü. Gülle yolunun yalnız başı görünür. Kırk saniyede en çok hedefi vur.', az: false, sure: 40, yaz: v => v + ' hedef', uret: r => ({ hedefler: hedefDiz(r) }) },
  kart: { ad: 'Eş Kartlar', acik: 'Kartları ikişer ikişer çevir, aynı olanları eşleştir. En hızlı bitiren kazanır.', az: true, yaz: sn, uret(r) { const L = r.karistir(KARTLAR).slice(0, 8); return { kartlar: r.karistir([...L, ...L]) }; } },
  tabanca: { ad: 'Tabanca Düellosu', acik: 'İkişer ikişer düello. Nereye ateş edeceğini ve nereye kaçacağını gizlice seç. Kaçtığı yere ateş edersen vurursun.', az: false, turnuva: true, yaz: v => v + ' galibiyet', uret: () => ({}) },
  bilardo: { ad: 'Güverte Bilardosu', acik: 'Beş vuruşta en çok gülleyi deliğe sok. Eşitlikte hızlı olan kazanır.', az: false, yaz: v => v + ' gülle', uret: r => ({ tohum: r.tam(1e9), vurus: 5 }) }
};
export const TIPLER = Object.keys(MINI);
export const soruUret = (tip, tohum) => MINI[tip].uret(rastgele(tohum));
export function sirala(tip, sonuc, rnd) {                             // sonuc: [{ no, deger, sure }] → birinciden sonuncuya
  const s = MINI[tip].az ? 1 : -1; return sonuc.map(x => ({ ...x, z: rnd() })).sort((a, b) => s * (a.deger - b.deger) || (a.sure || 0) - (b.sure || 0) || a.z - b.z).map(({ z, ...x }) => ({ ...x, yazi: x.yazi || MINI[tip].yaz(x.deger) }));
}
/* Yarış şeridindeki yer (0-1): kaç adım bitti, bitenlerde ne kadar iyi gitti (kayip: 0 kusursuz, 1 kötü). */
export const yarisYeri = (biten, toplam, kayip) => Math.max(0, (biten - Math.min(.9, kayip)) / toplam);

export const KARTLAR = ['gemi', 'kesif', 'kalkan', 'kalp', 'saat', 'pusula', 'tac', 'hayalet', 'zar', 'halka', 'gulle', 'kilic', 'atis'];
/* GEMİ YARIŞI parkuru. s: yol (çizim pikseli), x: ekran ortasından uzaklık. Güvenli bir iz seçilir, kayalar hep onun dışına konur. */
export const YARIS = { uzun: 2900, hiz: 98, ruzgar: 156 };
function parkur(r) {
  const U = YARIS.uzun, f = [0, 1, 2].map(() => r.ara(0, 6.28)), orta = s => Math.sin(s / 236 + f[0]) * 19 + Math.sin(s / 101 + f[1]) * 8, yari = s => 63 + Math.sin(s / 170 + f[2]) * 6 - s / U * 7, iz = [[0, 0], [250, 0]], engel = [], ok = []; let u = 0, i = 0;
  for (let s = 330; s < U - 170; s += r.ara(80, 112) * (1.08 - .24 * s / U), i++) {
    u = sinirla(u + (r() < .5 + u * .4 ? -1 : 1) * r.ara(.3, .85), -.74, .74); iz.push([s, u]); const n = s < 700 ? 1 : 1 + r.tam(2) + (s > U * .6 && r() < .4 ? 1 : 0);
    for (let q = 0, t = 0; q < n && t < 30; t++) { const v = r.ara(-.97, .97), varil = r() < .28; if (Math.abs(v - u) < (varil ? .74 : .6) || engel.some(e => e.s === s && Math.abs(e.u - v) < .4)) continue; engel.push({ s, u: v, varil, faz: r.ara(0, 6.28), no: engel.length }); q++; } if (i % 3 === 1) ok.push({ s: s + 34, u: sinirla(u + r.ara(-.16, .16), -.8, .8) });
  }
  iz.push([U + 400, 0]); const izi = s => { let i = 1; while (i < iz.length - 1 && iz[i][0] < s) i++; const [a, b] = [iz[i - 1], iz[i]], q = sinirla((s - a[0]) / (b[0] - a[0]), 0, 1); return a[1] + (b[1] - a[1]) * q * q * (3 - 2 * q); };
  return { uzun: U, orta, yari, engel, ok, x: (s, u) => orta(s) + u * (yari(s) - 10), izX: s => orta(s) + izi(s) * (yari(s) - 10) };
}
/* UZUN MENZİL. Uzaklıklar namlunun döndüğü noktadan, çizim pikseli. */
export const MENZIL = { g: 150, enAz: 55, enCok: 232, yol: .42, yuk: 37, namlu: 24 };        // yol: görünen ilk kısım (saniye), yuk: namlunun denizden yüksekliği, namlu: uzunluğu
function hedefDiz(r) {                                                 // giderek zorlaşır: uzak, yüksek, hareketli, kayanın arkasında
  const K = (tur, x, y, ek = {}) => ({ tur, x, y, r: { kayik: 13, balon: 11, varil: 8, altin: 11 }[tur], ruzgar: 0, faz: r.ara(0, 6.28), ...ek });
  return [K('kayik', r.ara(72, 92), 0), K('kayik', r.ara(118, 142), 0), K('balon', r.ara(82, 112), r.ara(52, 74)), K('kayik', r.ara(98, 122), 0, { gx: 20, hiz: 1.5 }), K('kayik', r.ara(98, 112), 0, { kaya: { x: r.ara(56, 64), h: r.ara(48, 62) } }), K('varil', r.ara(128, 150), 0, { ruzgar: r.sec([-1, 1]) }), K('balon', r.ara(100, 128), r.ara(58, 80), { gy: 24, hiz: 1.8 }), K('kayik', r.ara(108, 128), 0, { gx: 26, hiz: 2.3, ruzgar: r.sec([-2, 2]) }), K('balon', r.ara(112, 134), r.ara(34, 50), { kaya: { x: r.ara(62, 72), h: r.ara(66, 80) } }), K('altin', r.ara(108, 126), 0, { gx: 32, hiz: 3, ruzgar: r.sec([-1, 1]) }), K('varil', r.ara(142, 158), 0, { ruzgar: r.sec([-2, 2]) }), K('altin', r.ara(110, 130), 0, { gx: 34, hiz: 3.4 })];
}
export const hedefYeri = (h, t) => [h.x + (h.gx ? Math.sin(t * h.hiz + h.faz) * h.gx : 0), h.y + (h.gy ? Math.sin(t * h.hiz + h.faz) * h.gy : 0) + (h.tur === 'balon' ? 0 : 9)];      // y: denizden yükseklik
export const menzilYol = (aci, guc, ruzgar, t) => { const v = MENZIL.enAz + guc * (MENZIL.enCok - MENZIL.enAz); return [Math.cos(aci) * v * t + ruzgar * 15 * t * t / 2, Math.sin(aci) * v * t - MENZIL.g * t * t / 2]; };
/* Atışın sonu, ateşlendiği anda bellidir: { tur: isabet | kaya | su, sure, x, y }. t0: hedefin hareketi için saat */
export function menzilSonuc(h, aci, guc, t0) {
  const x0 = Math.cos(aci) * MENZIL.namlu, y0 = MENZIL.yuk + Math.sin(aci) * MENZIL.namlu; for (let t = 1 / 120; ; t += 1 / 120) { const [a, b] = menzilYol(aci, guc, h.ruzgar, t), x = x0 + a, y = y0 + b, [hx, hy] = hedefYeri(h, t0 + t); if (Math.hypot(x - hx, y - hy) < h.r + 3) return { tur: 'isabet', sure: t, x, y }; if (h.kaya && Math.abs(x - h.kaya.x) < 9 && y < h.kaya.h) return { tur: 'kaya', sure: t, x, y }; if (y < 0 || t > 6) return { tur: 'su', sure: t, x, y: 0, uzun: x > hx }; }
}

/* TABANCA DÜELLOSU. İki kaptan aynı anda gizlice iki şey seçer: nişan (rakibin durabileceği yer) ve yer (kendi duracağı yer). 0 sol, 1 orta, 2 sağ; yönler iki ekranda da aynıdır, "sağa kaçtım" ile "sağa sıktım" aynı yerdir.
   Son canında ikisi birden vurulursa sayılmaz, yeniden seçilir. sor(taraf, du) → { nisan, yer } */
export async function tabancaCift({ kisi, can, sor, yay }) {
  const du = { kisi, can: [can, can], enCan: can, tur: 0, gecmis: [[], []], vurus: [0, 0] }; await yay?.({ tip: 'tabanca-basla', du });
  while (du.can[0] > 0 && du.can[1] > 0) {
    du.tur++; const S = await Promise.all([0, 1].map(t => sor(t, { ...du, taraf: t }))), vur = [S[0].nisan === S[1].yer, S[1].nisan === S[0].yer], berabere = vur[0] && vur[1] && du.can[0] === 1 && du.can[1] === 1;
    if (!berabere) for (const t of [0, 1]) if (vur[t]) { du.can[1 - t]--; du.vurus[t]++; } S.forEach((x, t) => du.gecmis[t].push(x)); await yay?.({ tip: 'tabanca-atis', du, secim: S, vur, berabere });
  }
  return { kaz: du.can[0] > 0 ? 0 : 1, du };
}
