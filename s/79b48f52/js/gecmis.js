/* Cihazda duran minigame geçmişi: rekorlar ve insanın hızı. Botlar bu hıza yaklaşır ki yarış çekişmeli geçsin. */
import { MINI } from './mini-kural.js';
import { ortalama } from './bot.js';
import { sinirla } from './araclar.js';
const AD = 'oyun-mini'; let G = { rekor: {}, hiz: {} }; try { G = { ...G, ...JSON.parse(localStorage.getItem(AD) || '{}') }; } catch { /* özel pencere */ }
const yaz = () => { try { localStorage.setItem(AD, JSON.stringify(G)); } catch { /* özel pencere */ } };
export const rekor = tip => G.rekor[tip];
/* Sonucu işler; yeni rekorsa true döner. */
export function isle(tip, soru, deger) {
  const o = ortalama(tip, soru), oran = tip === 'marti' ? (deger + 2) / (o + 2) : tip === 'sure' ? (deger + .4) / (o + .4) : MINI[tip].az ? deger / o : o / Math.max(.5, deger), e = G.hiz[tip]; G.hiz[tip] = sinirla(e === undefined ? oran : e * .55 + oran * .45, .55, 1.6);
  const r = G.rekor[tip], yeni = r === undefined || (MINI[tip].az ? deger < r : deger > r); if (yeni) G.rekor[tip] = deger; yaz(); return yeni && r !== undefined;
}
/* 1: usta bot kadar; küçükse insan daha hızlı, botlar da hızlanır. İnsanın payı biraz önde kalsın diye fark tam kapatılmaz. */
export const seviye = tip => sinirla(1 + ((G.hiz[tip] ?? 1) - 1) * .8, .62, 1.45);
