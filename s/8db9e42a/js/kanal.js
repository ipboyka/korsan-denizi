/* SORU KANALI — hakemin soruları ve cevapları. Her sorunun anahtarı vardır ("3.hamle" ve oyuncu); bir anahtara ilk yazılan cevap herkeste geçerlidir.
   Hakem yalnız bu cevaplara bakar: aynı cevap defteri aynı oyunu verir. Bu yüzden her cihaz oyunu kendisi yürütür, ağdan yalnız cevaplar geçer; sayfası kapanan da defteri baştan hızlıca okuyup kaldığı yere döner.
   YerelKanal: botlara karşı oyun. Defter cihazda saklanır, yarım kalan maça dönülebilir. Çok oyunculusu: ag/oda-kanal.js */
export const SURUM = 4;                                               // kurallar değişince artar: eski defterle yeni kural karışmasın
export class YerelKanal {
  constructor({ defter = {}, sakla } = {}) { this.defter = { ...defter }; this.sakla = sakla; this.kalan = Object.keys(defter).length; }
  get lider() { return true; }                                         // botları bu cihaz yürütür
  /* Defterde okunmamış cevap varken gösterim atlanır. */
  get geride() { return this.kalan > 0; }
  hazir(a, no = -1) { return `${a}/${no}` in this.defter; }
  async sor(a, no, f) { const k = `${a}/${no}`; if (k in this.defter) { if (this.kalan > 0) this.kalan--; return this.defter[k]; } this.kalan = 0; const v = JSON.parse(JSON.stringify((await f()) ?? null)); this.defter[k] = v; this.sakla?.(this.defter); return v; }
  bulusma() {}
  yayin() {}
  /* Deniz kapmayı yerel saatle yürütür. */
  async kapma(Y, { bekle, hiz, goster, dinle }) { dinle(y => Y.girdi(this.ben ?? 0, Y.adim + 1, y)); while (Y.adim < Y.son) { await bekle(1000 / hiz); goster(Y.ilerle(), (Y.son - Y.adim) / hiz); } }
}
