/* MAÇIN ÖZETİ — bitişte herkese bir unvan ve maçın en unutulmaz anı (TASARIM-NOTLARI.md §5: akılda en yoğun an ile bitiş kalır). Olayları dinler, oyunu etkilemez; olaylar her cihazda aynı olduğu için sonuç da aynıdır. */
import { GEMI_ADI } from './yakin.js';
import { MINI } from './mini-kural.js';
/* Unvanlar: simge, ad, ölçü, açıklama. Herkes, öteki kaptanlara göre en çok öne çıktığı işin unvanını alır; bir unvan bir kişiye gider. */
const UNVAN = [
  ['kesif', 'Keskin Nişancı', o => o.atis > 5 ? o.isabet / o.atis : 0, v => `attığının %${Math.round(v * 100)}’i isabet`, .1], ['kilic', 'Deniz Kurdu', o => o.batirdi, v => `${v} gemi batırdı`], ['tac', 'Oyun Ustası', o => o.birinci, v => `${v} oyunda birinci`],
  ['yuzen', 'Define Avcısı', o => o.sandik, v => `${v} yüzen sandık açtı`], ['kaydir', 'Kaypak Reis', o => o.kaydi, v => `gemisini ${v} kez kaçırdı`], ['kalkan', 'Kaya Gibi', o => o.sektirdi, v => `${v} topu sektirdi`], ['unlem', 'Kıl Payı Kaptan', o => o.yakin, v => `${v} topu yakına düştü`],
  ['hancer', 'Sırtı Hançerli', o => o.ihanet, v => `${v} kez ihanet etti`], ['kredi', 'Sandık Kurdu', o => o.odul, v => `${v} ödül topladı`], ['pusula', 'Denizlerin Ağası', o => o.alan, v => `${v} kareyle başladı`, 26]
], YEDEK = [['gemi', 'Yılmaz Kaptan', 'sonuna kadar pes etmedi'], ['hayalet', 'Huzursuz Hayalet', 'battı ama gitmedi'], ['zar', 'Kadersiz Reis', 'bugün şans yoktu'], ['saat', 'Sabırlı Miço', 'sırasını bekliyor']];
export function unvanlar(d) {
  const L = d.oyuncu, A = []; for (const [i, [, , f, , en = 0]] of UNVAN.entries()) { const V = L.map(f), ort = V.reduce((a, b) => a + b, 0) / V.length || 1, buyuk = Math.max(...V); V.forEach((v, no) => { if (v > en) A.push({ i, no, v, p: v / ort + (v === buyuk ? 1 : 0) - (i === 9 ? .6 : 0) }); }); }
  const S = {}, dolu = new Set(); for (const a of A.sort((x, y) => y.p - x.p || x.i - y.i || x.no - y.no)) if (!S[a.no] && !dolu.has(a.i)) { const [simge, ad, , yaz] = UNVAN[a.i]; S[a.no] = { simge, ad, yazi: yaz(a.v) }; dolu.add(a.i); } let y = 0;
  for (const o of L) if (!S[o.no]) { const [simge, ad, yazi] = o.elendi ? YEDEK[1] : YEDEK[[0, 2, 3][y++ % 3]]; S[o.no] = { simge, ad, yazi }; } return S;
}
export class Ozet {
  constructor(oyun) { this.o = oyun; this.en = null; }
  an(puan, simge, f) { if (!this.en || puan > this.en.puan) this.en = { puan, simge, f, tur: this.o.d.tur }; }
  olay(o) {
    const { d, } = this.o, ad = no => this.o.ad(no), hal = (no, t) => this.o.hal(no, t);
    if (o.tip === 'atislar') {
      for (const a of o.atislar) if (a.batan) { const g = GEMI_ADI[a.batan.boy], ek = a.batan.boy; if (a.yansima) this.an(100 + ek, 'ayna', () => `${hal(a.hedef, 'in')} topu aynadan döndü, kendi ${g} gemisini batırdı`); else if (a.barut) this.an(88 + ek, 'barut', () => `${hal(a.kim, 'in')} açtığı sandıktaki barut bir ${g} batırdı`); }
      const say = {}; for (const a of o.atislar) if (a.batan) say[a.kim] = (say[a.kim] || 0) + 1; for (const [no, n] of Object.entries(say)) if (n > 1) this.an(60 + n * 10, 'kilic', () => `${ad(+no)} tek turda ${n} gemi batırdı`); if (o.elenen.length > 1) this.an(84, 'hayalet', () => `${this.o.adlar(o.elenen)} aynı anda battı`);
    }
    if (o.tip === 'teklifler') for (const x of o.ihanet) this.an(66, 'hancer', () => `${ad(x.kim)} müttefiki ${hal(x.kime, 'e')} ihanet etti`);
    if (o.tip === 'mini-sonuc' && o.sira.length > 1 && !MINI[o.mini].turnuva) { const [a, b] = o.sira, f = Math.abs(a.deger - b.deger), s = MINI[o.mini].az && !['marti', 'refleks'].includes(o.mini); if (s && f < .3) this.an(74 - f * 40, 'saat', () => `${MINI[o.mini].ad}: ${ad(a.no)} yalnız ${f.toFixed(2).replace('.', ',')} saniye farkla kazandı`); }
    if (o.tip === 'duello-atis' && o.du.tur > 7) this.an(58 + o.du.tur, 'duello', () => `Son düello ${o.du.tur} atış sürdü`);
    if (o.tip === 'duello-atis' && o.once >= 0) this.an(95, 'tac', () => 'Son düelloda iki gemi aynı anda battı, topu önce varan kazandı');
  }
  yaz() { const { en } = this; return en ? { simge: en.simge, tur: en.tur, yazi: en.f() } : null; }
}
