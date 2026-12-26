/* Veri ağacı: Firebase'in gerçek zamanlı veritabanının küçük bir benzeri (yol → değer). Sunucu yokken aynı cihazdaki sekmeler (yerel.js) ve testler bunu kullanır.
   Yazma işleri { yol, v } olarak uygulanır, dinleyenlere haber verilir. */
export const ZAMAN = { '.sv': 'timestamp' };
export const zamanla = (v, t) => Array.isArray(v) ? v.map(x => zamanla(x, t)) : v && typeof v === 'object' ? (v['.sv'] ? t : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, zamanla(x, t)]).filter(([, x]) => x !== null && x !== undefined))) : v;
const bol = yol => yol.split('/').filter(Boolean);
export class Agac {
  constructor(kok = {}) { this.kok = kok; this.D = new Set(); }
  al(yol) { let v = this.kok; for (const p of bol(yol)) { if (v === null || typeof v !== 'object') return null; v = v[p]; if (v === undefined) return null; } return v ?? null; }
  yaz(yol, v) { const L = bol(yol), son = L.pop(), iz = [this.kok]; let k = this.kok; for (const p of L) { if (!k[p] || typeof k[p] !== 'object') k[p] = {}; k = k[p]; iz.push(k); } if (v === null || v === undefined || (typeof v === 'object' && !Object.keys(v).length)) { delete k[son]; for (let i = L.length; i > 0 && !Object.keys(iz[i]).length; i--) delete iz[i - 1][L[i - 1]]; } else k[son] = v; this.haber(yol); }
  haber(yol) { const y = '/' + bol(yol).join('/') + '/'; for (const d of [...this.D]) if (y.startsWith(d.yol) || d.yol.startsWith(y)) d.bak(); }
  /* ek: false → f(değer) her değişimde · true → f(anahtar, değer) her yeni çocukta bir kez */
  dinle(yol, f, ek) { const gor = new Set(); let once; const d = { yol: '/' + bol(yol).join('/') + '/', bak: () => { const v = this.al(yol); if (ek) { for (const k of Object.keys(v || {}).sort()) if (!gor.has(k)) { gor.add(k); f(k, v[k]); } return; } const m = JSON.stringify(v); if (m !== once) { once = m; f(v); } } }; this.D.add(d); d.bak(); return () => this.D.delete(d); }
}
let sayac = 0; export const siraNo = t => t.toString(36).padStart(9, '0') + (sayac = (sayac + 1) % 1296).toString(36).padStart(2, '0') + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');      // zamana göre artan anahtar
