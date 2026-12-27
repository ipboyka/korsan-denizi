/* DENİZ KAPMAYI YÜRÜTEN — herkes aynı oyunu kendi cihazında oynatır, ağdan yalnız yön değişimleri geçer ("4. adımdan sonra sağa").
   Bir yön geç gelirse oyun o adıma geri sarılıp yeniden oynatılır; ping yüksek olsa da kimse beklemez, ekranlar kendiliğinden aynı hâle gelir.
   Botlar da aynı zarla her cihazda aynı kararı verir, onlar için ağ gerekmez. */
import { rastgele, karma } from './araclar.js';
import { kapmaYonu } from './kapma.js';
const SAKLA = 40;                                                      // geri sarılabilecek adım sayısı (10 saniye)
export const GERI_SAYIM = 3000;                                        // haritada 3 · 2 · 1 (ms); ekran (oyun.js) ve ortak saat (ag/oda-kanal.js) aynı süreyi kullanır
export class KapmaYurut {
  constructor(K, { son, botlar = {} }) { this.K = K; this.son = son; this.botlar = botlar; this.adim = 0; this.G = Array.from({ length: K.n }, () => []); this.anlar = [K.kopya()]; this.geriSarma = 0; }
  yon(p, t) { const b = this.botlar[p]; if (b) return kapmaYonu(this.K, p, b.saskin, rastgele(karma(this.K.tohum, 'bot', p, t)), b.usta); const L = this.G[p]; let y = -1; for (const g of L) { if (g.t > t) break; y = g.y; } return y; }
  ilerle() { const t = ++this.adim, r = this.K.adim(this.K.yer.map((_, p) => this.yon(p, t))); this.anlar.push(this.K.kopya()); if (this.anlar.length > SAKLA) this.anlar.shift(); return r; }
  /* p, t. adımdan itibaren y yönünde. Adım geçmişte kaldıysa geri sarar ve true döner. */
  girdi(p, t, y) {
    const L = this.G[p]; if (L.some(g => g.t === t && g.y === y)) return false; const i = L.findIndex(g => g.t > t); L.splice(i < 0 ? L.length : i, 0, { t, y }); for (let j = L.length - 2; j >= 0; j--) if (L[j].t === L[j + 1].t) L.splice(j, 1); if (t > this.adim) return false;
    const simdi = this.adim, ilk = simdi - this.anlar.length + 1, don = Math.max(ilk, t - 1); this.K.yukle(this.anlar[don - ilk]); this.anlar.length = don - ilk + 1; this.adim = don; while (this.adim < simdi) this.ilerle(); this.geriSarma++; return true;
  }
}
