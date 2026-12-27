/* TEPKİLER — kaptanın kendi yüzüyle tek dokunuşluk duygu: kahkaha, kızgın, şaşkın, üzgün, göz kırpma, bravo. Film, sonuç ve düelloda da açıktır (sohbet düğmesi oralarda gizlenir).
   Yalnız gösterimdir, oyunu etkilemez. Çok oyunculuda canlı kanaldan gider (hakem.js › tepkiVer). Botlar olan bitene ve sana tepki verir. */
import { $, Bayrak, kac } from './el.js';
import * as G from './cizimler-giris.js';
import { ses } from './ses.js';
export const TEPKI = [['gul', 'Kahkaha'], ['alay', 'Göz kırp'], ['bravo', 'Bravo'], ['sas', 'Şaşkın'], ['kiz', 'Kızgın'], ['agla', 'Üzgün']];
export const GUL = 0, ALAY = 1, BRAVO = 2, SAS = 3, KIZ = 4, AGLA = 5;
const YUZ = { gul: [['kapali', 'acik'], ['kapali', 'sirit']], alay: [['kirp', 'sirit'], ['acik', 'sirit']], bravo: [['acik', 'sirit'], ['iri', 'sirit']], sas: [['iri', 'acik'], ['iri', 'acik']], kiz: [['kisik', 'sik'], ['kisik', 'sik']], agla: [['kapali', 'sik'], ['kapali', 'kapali']] }, B = .62;
/* f: kare sayacı (saniyede 8); yüzün iki hâli dönüşümlü, üstüne gözyaşı, buhar, yıldız */
function ciz(c, renk, tur, f) {
  const [goz, agiz] = YUZ[tur][(f >> 1) % 2], y = G.yuz(renk, goz, 0, 0, agiz, B), w = y.width + 16, h = y.height + 10; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; c.style.width = w * 1.5 + 'px'; c.style.height = h * 1.5 + 'px'; } const g = c.getContext('2d'), n = (a, b, e, d, r) => { g.fillStyle = r; g.fillRect(Math.round(a), Math.round(b), e, d); }; g.clearRect(0, 0, w, h);
  const zip = { gul: [0, -2, -3, -1][f % 4], bravo: [0, -2, 0, -1][f % 4], sas: f < 3 ? -4 : 0, kiz: 0, alay: 0, agla: f % 4 < 2 ? 0 : 1 }[tur], sars = tur === 'kiz' ? (f % 2 ? 1 : -1) : 0; g.drawImage(y, 8 + sars, 8 + zip); const m = w / 2;
  if (tur === 'agla') for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = (f * 2 + i * 6 + (s > 0 ? 3 : 0)) % 26; n(m + s * 6 - 1, 30 + q, 3, 4, q % 3 ? '#6fd0cf' : '#eafaf5'); }
  if (tur === 'gul') for (const s of [-1, 1]) { const q = f % 6; n(m + s * (13 + q), 24 + q, 3, 3, '#a5dfe2'); }
  if (tur === 'kiz') { g.globalAlpha = .22; g.globalCompositeOperation = 'source-atop'; n(0, 12, w, h, '#e2492c'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = (f + i * 3) % 9, r = 2 + (q >> 1); n(m + s * (17 + q) - r / 2, 16 - q, r, r, q < 5 ? '#fffaf0' : '#bfc2c9'); } }
  if (tur === 'sas') for (const x of [-20, 18]) { const a = f % 4 < 2 ? 0 : 1; n(m + x - 1, 7 - a, 5, 14, '#2a1620'); n(m + x, 8 - a, 3, 7, '#ffd54a'); n(m + x, 17 - a, 3, 3, '#ffd54a'); }
  if (tur === 'bravo') for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + f * .22, x = m + Math.cos(a) * 22, yy = 26 + Math.sin(a) * 20, r = 2 + (f + i) % 2; n(x - r, yy, 2 * r + 1, 1, '#ffe58a'); n(x, yy - r, 1, 2 * r + 1, '#ffe58a'); }
  if (tur === 'alay') { const q = f % 8; if (q < 5) { const r = q < 3 ? q : 5 - q; n(m - 14 - r, 24, 2 * r + 1, 1, '#fffaf0'); n(m - 14, 24 - r, 1, 2 * r + 1, '#fffaf0'); } }
}
export class Tepkiler {
  constructor(oyun) { this.o = oyun; this.son = 0; this.yer = $('#tepkiler'); this.yer.replaceChildren(); }
  get acik() { return ses.kayit.tepki !== false; }
  /* Seçim kutusu: altı yüz, senin renginde */
  ac() {
    if (this.kutu) return this.kapat(); const { o } = this, k = this.kutu = document.createElement('div'); k.id = 'tepkisec'; k.className = 'pano'; k.innerHTML = TEPKI.map(([t, ad], i) => `<button type="button" data-i="${i}" aria-label="${ad}"><canvas></canvas><span>${ad}</span></button>`).join(''); document.body.append(k); const renk = o.d.oyuncu[o.ben].renk, C = [...k.querySelectorAll('canvas')]; let f = 0; const don = () => { if (!k.isConnected) return; C.forEach((c, i) => ciz(c, renk, TEPKI[i][0], f)); f++; setTimeout(don, 125); }; don();
    k.querySelectorAll('button').forEach(b => { b.onclick = () => { this.kapat(); this.yolla(+b.dataset.i); }; }); this.disi = e => { if (!k.contains(e.target) && !e.target.closest?.('.tep')) this.kapat(); }; setTimeout(() => addEventListener('pointerdown', this.disi, true), 0);
  }
  kapat() { this.kutu?.remove(); this.kutu = null; if (this.disi) removeEventListener('pointerdown', this.disi, true); this.disi = null; }
  yolla(i) { const t = performance.now(); if (t - this.son < 900) return; this.son = t; const { o } = this; this.goster(o.ben, i); o.hakem.tepkiVer(o.ben, i); this.karsilik(i); }
  /* Benimki sağdan, ötekilerinki soldan yükselir; aynı anda en çok dört */
  goster(no, i) {
    const p = this.o.d.oyuncu[no]; if (!this.acik || !p || !TEPKI[i]) return; const benim = no === this.o.ben, e = document.createElement('div'), n = benim ? 0 : (this.sira = ((this.sira ?? -1) + 1) % 3); e.className = 'tepki ' + (benim ? 'benim' : ''); e.style.setProperty('--x', n * 84 + 'px'); e.innerHTML = `<canvas></canvas><span>${Bayrak(p.renk, 1)}${kac(benim ? 'Sen' : p.ad)}</span>`; while (this.yer.children.length > 3) this.yer.firstChild.remove(); this.yer.append(e); const c = e.firstChild; let f = 0; const don = () => { if (!e.isConnected) return; ciz(c, p.renk, TEPKI[i][0], f++); setTimeout(don, 125); }; don(); setTimeout(() => e.remove(), 2600); ses.tepki?.(i);
  }
  /* Bot tepkileri: olasılık, kaptan, seçenekler, gecikme (sn) */
  bot(olasilik, no, secenek, bekle = .3) { const { o } = this, p = o.d.oyuncu[no]; if (!p?.bot || no === o.ben || Math.random() > olasilik) return; const L = [].concat(secenek); setTimeout(() => { if (!o.iptal) this.goster(no, L[Math.floor(Math.random() * L.length)]); }, bekle * 1000 / o.tempo); }
  karsilik(i) { const L = this.o.d.oyuncu.filter(p => p.bot && p.no !== this.o.ben), k = { [GUL]: [KIZ, GUL, SAS], [ALAY]: [KIZ, ALAY], [BRAVO]: [BRAVO, ALAY], [SAS]: [GUL, ALAY], [KIZ]: [GUL, ALAY, SAS], [AGLA]: [GUL, SAS] }[i]; if (L.length) this.bot(.6, L[Math.floor(Math.random() * L.length)].no, k, .9 + Math.random() * .8); }
}
