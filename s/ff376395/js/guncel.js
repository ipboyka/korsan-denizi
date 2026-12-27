/* GÜNCEL Mİ — site her yenilendiğinde dosyalar yeni bir sürüm klasörüne konur (araclar/github-yayin.cjs: s/<özet>/…). Çok oyunculuda herkes aynı sürümde olmalı: ekran açılırken sitedeki sürüme bakılır, eskiyse sayfa bir kez kendini yeniler. */
const BU = /\/s\/([0-9a-f]{8})\//.exec(import.meta.url)?.[1], AD = 'oyun-yenilendi', DEVAM = 'oyun-devam';
export async function guncelle(zorla) {
  if (!BU) return false; try { const r = await Promise.race([fetch(location.pathname, { cache: 'reload' }), new Promise((_, h) => setTimeout(h, 6000))]), y = /\bs\/([0-9a-f]{8})\/js\/ana\.js/.exec(await r.text())?.[1]; if (!y || y === BU || (!zorla && sessionStorage.getItem(AD) === y)) return false; sessionStorage.setItem(AD, y); sessionStorage.setItem(DEVAM, '1'); location.reload(); return true; } catch { return false; }
}
/* Kendini yeniledikten sonra çok oyunculu ekranı kaldığı yerden açılsın */
export const devamMi = () => { try { const v = sessionStorage.getItem(DEVAM); sessionStorage.removeItem(DEVAM); return !!v; } catch { return false; } };
