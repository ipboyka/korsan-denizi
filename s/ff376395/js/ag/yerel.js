/* YEREL BAĞLANTI — sunucu kurulmadan denemek için: aynı cihazda, aynı tarayıcının sekmeleri arasında çalışır. Veri localStorage'da durur, değişen yollar BroadcastChannel ile duyurulur.
   Arayüz firebase.js ile birebir aynıdır; oda ve oyun hangisinin kullanıldığını bilmez. */
import { Agac, zamanla, siraNo } from './agac.js';
const AD = 'oyun-ag', KIM = 'oyun-ag-ben', depo = (() => { try { localStorage.setItem(AD + '-dene', '1'); localStorage.removeItem(AD + '-dene'); return localStorage; } catch { return null; } })(); let bellek = {};
/* Depolama kapalıysa (gömülü önizleme) oda yalnız bu sayfada yaşar: botlarla denenir, başka sekme katılamaz. */
const kilit = async f => { if (depo && navigator.locks) try { return await navigator.locks.request(AD, f); } catch (e) { if (e?.name !== 'SecurityError' && e?.name !== 'InvalidStateError') throw e; } return f(); }, saklanan = () => { if (!depo) return bellek; try { return JSON.parse(depo.getItem(AD) || '{}'); } catch { return {}; } }, sakla = kok => { if (depo) depo.setItem(AD, JSON.stringify(kok)); else bellek = kok; };
export class YerelAg {
  static async ac() { const a = new YerelAg(); await a.temizle(); return a; }
  constructor() {
    this.tur = 'yerel'; let ben = null; try { ben = sessionStorage.getItem(KIM); } catch { /* depolama kapalı */ } ben ||= 'y' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem(KIM, ben); } catch { /* depolama kapalı */ } this.ben = ben; this.agac = new Agac(saklanan()); this.kopus = {}; try { this.kanal = new BroadcastChannel(AD); } catch { this.kanal = { postMessage() {} }; }
    this.kanal.onmessage = ({ data }) => { this.agac.kok = saklanan(); for (const y of data) this.agac.haber(y); }; addEventListener('pagehide', () => { const L = Object.entries(this.kopus); if (!L.length) return; const k = new Agac(saklanan()); for (const [y, v] of L) k.yaz(y, v); sakla(k.kok); this.kanal.postMessage(L.map(([y]) => y)); });
  }
  simdi() { return Date.now(); }
  isle(f) { return kilit(() => { const k = new Agac(saklanan()), L = [], r = f(k, (y, v) => { k.yaz(y, zamanla(v, Date.now())); L.push(y); }); if (L.length) { sakla(k.kok); this.agac.kok = k.kok; this.kanal.postMessage(L); queueMicrotask(() => L.forEach(y => this.agac.haber(y))); } return r; }); }
  async oku(yol) { return kilit(() => new Agac(saklanan()).al(yol)); }
  yaz(yol, v) { return this.isle((k, y) => y(yol, v)); }
  guncelle(o) { return this.isle((k, y) => { for (const [yol, v] of Object.entries(o)) y(yol, v); }); }
  ilkYaz(yol, v) { return this.isle((k, y) => { const e = k.al(yol); if (e !== null) return e; y(yol, v); return k.al(yol); }); }
  ekle(yol, v) { const k = siraNo(Date.now()); return this.yaz(`${yol}/${k}`, v).then(() => k); }
  dinle(yol, f) { return this.agac.dinle(yol, f); }
  dinleEk(yol, f) { return this.agac.dinle(yol, f, true); }
  async kopunca(yol, v) { this.kopus[yol] = v; }
  async kopuncaBirak(yol) { delete this.kopus[yol]; }
  baglanti(f) { f(true); return () => {}; }
  async olc(yol, v) { const t = performance.now(); await this.yaz(yol, v); return Math.max(1, Math.round(performance.now() - t)); }
  /* Bir günden eski odaları siler. */
  temizle() { return this.isle((k, y) => { for (const [kod, o] of Object.entries(k.al('odalar') || {})) if (!(o.bilgi?.kurulus > Date.now() - 864e5)) y('odalar/' + kod, null); }); }
}
