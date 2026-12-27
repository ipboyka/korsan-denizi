/* ÖĞRETME — bu cihazda neyin ilk kez görüldüğünü ve hangi hareketin öğrenildiğini tutar. Bilene gösterilmez, bilmeyene gerektiği anda gösterilir (TASARIM-NOTLARI.md §8).
   Parmak: ekranda bir yere dokunan ya da kayan el; oyuncu hareketi kendisi yapınca kaybolur, bir daha çıkmaz. */
import { el } from './mini/gosteri.js';
import { simdi } from './araclar.js';
let L = new Set(); try { L = new Set(JSON.parse(localStorage.getItem('oyun-ogrendi') || '[]')); } catch { /* özel pencere */ }
const sakla = () => { try { localStorage.setItem('oyun-ogrendi', JSON.stringify([...L])); } catch { /* özel pencere */ } };
export const bilir = ad => L.has(ad);
export const ogrendi = ad => { if (!L.has(ad)) { L.add(ad); sakla(); } parmakKapat(ad); };
/* İlk kez mi? Sorulduğu anda görülmüş sayılır */
export const ilkKez = ad => { if (L.has(ad)) return false; L.add(ad); sakla(); return true; };
export const unut = () => { L.clear(); sakla(); };
let acik = null;
export function parmakKapat(ad) { if (acik && (!ad || acik.ad === ad)) { acik.e.remove(); acik = null; } }
/* yol(): [[x, y], …] ekrandaki noktalar (CSS pikseli); tek nokta: dokunur, çok nokta: o yolu izler. Harita gezilince yer değişsin diye her karede yeniden sorulur. */
export function parmak(ad, yol, { renk = 0, sure = 1.7, gecikme = 0, hep = false } = {}) {
  parmakKapat(); if (!hep && L.has(ad)) return; const e = document.createElement('div'), c = document.createElement('canvas'), k = el(renk); e.className = 'parmak'; c.width = k.width; c.height = k.height; c.getContext('2d').drawImage(k, 0, 0); e.append(c); acik = { ad, e }; document.body.append(e); const bu = acik, t0 = simdi() + gecikme * 1000;
  const don = () => { if (acik !== bu) return; requestAnimationFrame(don); const t = (simdi() - t0) / 1000, P = t >= 0 && yol(); e.style.visibility = P ? '' : 'hidden'; if (!P) return; const z = (t % sure) / sure, n = P.length - 1, q = Math.max(0, Math.min(1, (z - .18) / .6)) * n, i = Math.min(n, Math.floor(q)), j = Math.min(n, i + 1), u = q - i, x = P[i][0] + (P[j][0] - P[i][0]) * u, y = P[i][1] + (P[j][1] - P[i][1]) * u, basili = n ? z > .1 && z < .82 : z > .35 && z < .6; e.style.transform = `translate(${Math.round(x) - 14}px,${Math.round(y) - (basili ? 2 : 10)}px)`; e.style.opacity = z > .9 ? (1 - z) * 10 : Math.min(1, z * 10); e.classList.toggle('bas', basili); }; don();
}
