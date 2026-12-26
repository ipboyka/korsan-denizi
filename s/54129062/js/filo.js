/* Bir oyuncunun gizli filosu: yerleştirme, kaydırma, gelen atışa cevap. Gemilerin yeri yalnız sahibinin cihazında durur. */
import { FILO } from './araclar.js';
export class Filo {
  constructor(harita, kareler) { this.h = harita; this.deniz = new Set(kareler); this.gemiler = []; }
  dolu(k) { return this.gemiler.find(g => g.kare.includes(k)); }
  kareler(k, boy, dikey) { const [x, y] = this.h.xy[k]; return Array.from({ length: boy }, (_, i) => this.h.no.get((dikey ? [x, y + i] : [x + i, y]).join())); }
  sigar(kare, haric) { return kare.every(k => k !== undefined && this.deniz.has(k) && !this.gemiler.some(g => g !== haric && g.kare.includes(k))); }
  yerler(boy, haric) { const L = []; for (const k of this.deniz) for (const dikey of boy === 1 ? [true] : [true, false]) { const kare = this.kareler(k, boy, dikey); if (this.sigar(kare, haric)) L.push({ kare, dikey }); } return L; }
  /* Bütün filoyu rastgele dizer. Alan çok sıkışıksa büyük gemi iki küçüğe bölünür; kimse eksik kareyle başlamaz. */
  diz(rnd, boylar = FILO) {
    for (let t = 0; t < 120; t++) {
      this.gemiler = []; const L = t < 80 ? boylar : [2, 2, 1, 1, 1, 1, 1];
      if (L.every((boy, no) => { const y = this.yerler(boy); if (!y.length) return false; const s = rnd.sec(y); this.gemiler.push({ no, boy, kare: s.kare, dikey: s.dikey, vurulan: new Set() }); return true; })) return true;
    }
    return false;
  }
  yaz() { return this.gemiler.map(g => [g.boy, g.dikey ? 1 : 0, g.kare[0]]); }
  /* Gelen dizilişi kurar; kurala uymuyorsa false döner (o zaman hakem kendisi dizer). */
  oku(L) { this.gemiler = []; if (!Array.isArray(L) || L.reduce((n, g) => n + g[0], 0) !== FILO.reduce((a, b) => a + b)) return false; for (const [boy, dikey, k] of L) { if (this.h.xy[k] === undefined) return false; const kare = this.kareler(k, boy, !!dikey); if (!this.sigar(kare)) return false; this.gemiler.push({ no: this.gemiler.length, boy, kare, dikey: !!dikey, vurulan: new Set() }); } return true; }
  get kalan() { return this.gemiler.filter(g => g.vurulan.size < g.boy).length; }
  atesAl(k) {                                                         // { v: isabet mi, batan: { boy, kare, dikey } }
    const g = this.dolu(k); if (!g || g.vurulan.has(k)) return { v: false };
    g.vurulan.add(k); return g.vurulan.size === g.boy ? { v: true, batan: { boy: g.boy, kare: g.kare.slice(), dikey: g.dikey, no: g.no } } : { v: true };
  }
  bosKareler(adet, acik, rnd) { return rnd.karistir([...this.deniz].filter(k => !acik[k] && !this.dolu(k))).slice(0, adet); }
  ekGemi(acik, rnd, k) { const bos = [...this.deniz].filter(j => !acik[j] && !this.dolu(j)); const y = bos.includes(k) ? k : bos.length ? rnd.sec(bos) : undefined; if (y === undefined) return null; const g = { no: this.gemiler.length, boy: 1, kare: [y], dikey: true, vurulan: new Set(), ek: true }; this.gemiler.push(g); return g; }
  /* Pas: vurulmamış bir gemi bir kare kayar. Yeni kareler kendi denizinde, açılmamış ve boş olmalı. */
  kayabilir(g, [dx, dy], acik) { if (g.vurulan.size) return null; const kare = g.kare.map(k => { const [x, y] = this.h.xy[k]; return this.h.no.get([x + dx, y + dy].join()); }); return this.sigar(kare, g) && kare.every(k => !acik[k]) ? kare : null; }
}
