/* Cihazda duran minigame geçmişi: rekorlar ve insanın hızı. Botlar bu hıza yaklaşır ki yarış çekişmeli geçsin. */
import { MINI } from './mini-kural.js';
import { ortalama } from './bot.js';
import { sinirla } from './araclar.js';
/* Oyunların boyu iki kez değişti (26.12.2026): 'oyun-mini' ilk boylar, 'oyun-mini2' kısa sürüm. Boyu ilk hâline dönenlerin rekoru ilk kayıttan geri gelir; hız ayarı en yeni kayıttan taşınır. */
const AD = 'oyun-mini3', oku = ad => { try { return JSON.parse(localStorage.getItem(ad) || 'null'); } catch { return null; } }; let G = { rekor: {}, hiz: {} };
{ const v = oku(AD), ilk = oku('oyun-mini') || {}, kisa = oku('oyun-mini2') || {}; if (v) G = { ...G, ...v }; else { for (const t of ['matematik', 'sayi', 'refleks', 'marti', 'talim', 'kart', 'bilardo']) if (ilk.rekor?.[t] !== undefined) G.rekor[t] = ilk.rekor[t]; if (G.rekor.marti === undefined && kisa.rekor?.marti !== undefined) G.rekor.marti = kisa.rekor.marti; G.hiz = { ...ilk.hiz, ...kisa.hiz }; delete G.hiz.gemiyarisi; } }
const yaz = () => { try { localStorage.setItem(AD, JSON.stringify(G)); } catch { /* özel pencere */ } };
export const rekor = tip => G.rekor[tip];
/* Sonucu işler; yeni rekorsa true döner. */
export function isle(tip, soru, deger) {
  const o = ortalama(tip, soru), oran = tip === 'marti' ? (deger + 2) / (o + 2) : tip === 'sure' ? (deger + .4) / (o + .4) : MINI[tip].az ? deger / o : o / Math.max(.5, deger), e = G.hiz[tip]; G.hiz[tip] = sinirla(e === undefined ? oran : e * .55 + oran * .45, .55, 1.6);
  const r = G.rekor[tip], yeni = r === undefined || (MINI[tip].az ? deger < r : deger > r); if (yeni) G.rekor[tip] = deger; yaz(); return yeni && r !== undefined;
}
/* 1: usta bot kadar; küçükse insan daha hızlı, botlar da hızlanır. İnsanın payı biraz önde kalsın diye fark tam kapatılmaz. */
export const seviye = tip => sinirla(1 + ((G.hiz[tip] ?? 1) - 1) * .8, .62, 1.45);
