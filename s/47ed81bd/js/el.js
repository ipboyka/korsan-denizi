/* DOM yardımcıları: simgeler, düğmeler, panolar, süre çubuğu. */
import * as C from './cizimler.js';
import { zaman } from './araclar.js';
export const $ = s => document.querySelector(s);
export const kac = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const url = new Map(), resim = (ad, c, k, sinif = '') => { if (!url.has(ad)) url.set(ad, c().toDataURL()); const b = c(); return `<img class="s ${sinif}" src="${url.get(ad)}" width="${b.width * k}" height="${b.height * k}" alt="">`; };
export const S = (ad, k = 2, sinif) => resim('s' + ad, () => C.simge(ad), k, sinif);
export const Bayrak = (renk, k = 2) => resim('b' + renk, () => C.sancak(renk), k);
export const Resim = (ad, c, k = 2, sinif) => resim('r' + ad, c, k, sinif);
/* Bir noktada belirip yükselen kısa yazı */
export function ucan(metin, x, y, renk) { const e = document.createElement('span'); e.className = 'ucan-yazi'; e.textContent = metin; e.style.cssText = `left:${x}px;top:${y}px;color:${renk}`; $('#yazilar').append(e); setTimeout(() => e.remove(), 1100); }
export const Sembol = (ad, hedef = 96) => { const c = C.sembol(ad); return resim('m' + ad, () => c, Math.max(1, Math.round(hedef / Math.max(c.width, c.height))), 'sembol'); };
export const Mektup = (renk, yirtik, k = 2) => resim('z' + renk + (yirtik ? 'y' : ''), () => C.mektup(renk, yirtik), k);
export const D = (id, metin, { renk = '', simge, ek = '', sinif = '' } = {}) => `<button type="button" class="d ${renk} ${sinif}" id="${id}" ${ek}>${simge ? S(simge) : ''}${metin === '' ? '' : `<span>${metin}</span>`}</button>`;
export function cerceveler() { for (const c of ['kagit', 'ahsap', 'plaka', 'dugme', 'dugme-b', 'kirmizi', 'kirmizi-b', 'altin', 'altin-b', 'yesil', 'yesil-b', 'mavi', 'mavi-b']) document.documentElement.style.setProperty('--c-' + c, `url(${C.cerceve(c).toDataURL()})`); document.documentElement.style.setProperty('--c-sis', `url(${C.sisParca().toDataURL()})`); }
/* TUR GİRİŞİ: büyük sembol öne fırlar, adı yazılır, sonra çekilir. Dokununca beklemeden geçer. */
export function giris(ad, baslik, { alt = '', sure = 2400, acik = false } = {}) {
  const g = $('#giris'), ic = document.createElement('div'); ic.className = 'g-ic'; ic.innerHTML = `<i class="isinlar"></i>${Sembol(ad, Math.min(innerWidth * .62, innerHeight * .36))}<p class="dev golgeli">${baslik}</p>${alt ? `<p class="g-alt golgeli">${alt}</p>` : ''}`; g.replaceChildren(ic); g.className = 'acik' + (acik ? ' saydam' : '');
  return new Promise(r => { let bt = false; const bit = () => { if (bt || !ic.isConnected) return; bt = true; g.classList.add('cik'); setTimeout(() => { if (ic.isConnected) { g.className = ''; g.replaceChildren(); r(); } }, 300 / zaman.hiz); }; setTimeout(bit, Math.max(60, sure - 300)); g.onpointerdown = bit; });
}
export const girisKapat = () => { const g = $('#giris'); g.className = ''; g.replaceChildren(); };
/* Orta katman. ac() içeriğin kendi kabını döndürür: kapatılan bir oyunun geç kalan işleri yalnız kopuk kaba yazar, yeni ekrana karışmaz. */
export const kat = { ac(html, { perde = true, gecir = false } = {}) { const k = $('#kat'), i = document.createElement('div'); i.className = 'kic'; i.innerHTML = html; k.className = 'acik' + (perde ? ' perde' : '') + (gecir ? ' gecir' : ''); k.scrollTop = 0; k.replaceChildren(i); return i; }, kapat(i) { if (i && !i.isConnected) return; const k = $('#kat'); k.className = ''; k.replaceChildren(); } };
/* Tıklamayı söz olarak bekler: { düğme id'si: dönecek değer } */
export const sec = (kok, L, ses) => new Promise(r => { for (const [id, v] of Object.entries(L)) { const b = kok.querySelector('#' + id); if (b) b.onclick = () => { ses?.sec(); r(typeof v === 'function' ? v() : v); }; } });
export function bant(metin, { alt = '', sure = 1500, ust = '' } = {}) { const b = $('#bant'); b.innerHTML = `<div style="--s:${sure / 1000}s">${ust}<p class="dev golgeli">${metin}</p>${alt ? `<p class="golgeli">${alt}</p>` : ''}</div>`; return new Promise(r => setTimeout(() => { b.innerHTML = ''; r(); }, sure)); }
/* Süre çubuğu. Son 5 saniyede tıklar; bitince bitti() çağrılır. dur() ile kapatılır; oyundan çıkılınca sureleriKapat() hepsini durdurur. */
const acikSure = new Set(); export const sureleriKapat = () => { acikSure.forEach(clearTimeout); acikSure.clear(); };
export function sure(kok, sn, bitti, ses) { const c = kok.querySelector('.sure'); if (c) { c.innerHTML = `<i style="--s:${sn}s"></i>`; c.classList.remove('dur'); } const z = [setTimeout(bitti, sn * 1000)]; for (let i = 1; i <= 5 && i < sn; i++) z.push(setTimeout(() => ses?.tik(), (sn - i) * 1000)); z.forEach(x => acikSure.add(x)); return () => { z.forEach(x => { clearTimeout(x); acikSure.delete(x); }); c?.classList.add('dur'); }; }
