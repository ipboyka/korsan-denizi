/* ARA EKRANLAR — başkaları seçim yaparken görünen canlı sahneler: ödül sandığı, sıradaki oyunun ilan panosu, joker masası, diplomasi masası, sisli deniz (çizimleri mini/film-3.js).
   Her kaptanın portresi düşünür, baktığı seçenek parlar, karar verince kutusuna yazılır. Kararlar çok hızlı gelirse (botlar) sıraya girer, tek tek açılır. Ekrana dokununca hızlanır. */
import { $, S, Bayrak, Resim, Sembol, D, kat, sure } from './el.js';
import * as M from './cizimler-mini.js';
import * as G from './cizimler-giris.js';
import { MINI } from './mini-kural.js';
import { ses } from './ses.js';
/* Uzayan sorular: sahne, başlık, düşünürken ve bitince kutudaki yazı */
export const BEKLEYIS = {
  yerlestir: ['sis', 'Gemiler saklanıyor', 'Gemilerini saklıyor', 'Hazır'], ittifak: ['mektup', 'Mektuplar yazılıyor', 'Mektup yazıyor', 'Mührünü bastı'],
  teklif: ['mektup', 'Teklifler okunuyor', 'Teklifi okuyor', 'Cevabını yolladı'], savasilan: ['mektup', 'Savaş kararları', 'Haritaya bakıyor', 'Kararını verdi']
};
const nokta = '<i class="nokta"></i>', simdi = () => performance.now();
export class Ara {
  constructor(oyun) { this.o = oyun; this.konu = null; this.kutu = new Map(); this.sira = this.hazir = Promise.resolve(); this.cabuk = 1; }
  bekle(ms) { return this.o.bekle(ms / this.cabuk); }
  /* konu: ekranın adı · kisiler: [{ no, orta: seçenekler, durum }] · govde: kutular yerine konacak içerik · renk: sahnedeki portrenin rengi */
  ac(konu, { sahne, baslik, alt = '', kisiler = [], govde = '', renk, sohbet = false }) {
    const { o } = this, { s } = o, bu = {}; this.kapat(); this.konu = konu; this.bu = bu; this.cabuk = 1; this.ib = -1; this.sira = Promise.resolve();
    return this.hazir = (async () => {
      kat.kapat(); const kapan = s.iris(false), { perde } = s; await kapan; if (o.iptal) return; if (this.bu !== bu) { if (s.perde === perde) s.iris(true); return; } kat.kapat(); o.miniFon('ara-' + sahne); o.konusma(sohbet); Object.assign(o.giris.F, { sec: -1, bitti: false }, renk === undefined ? {} : { renk });
      const n = kisiler.length, sut = n < 4 ? n || 1 : n === 4 ? 2 : n < 7 ? 3 : 4, en = Math.min(innerWidth - 16, 620) / sut - 8, b = Math.max(.5, Math.min(1.3, Math.floor(Math.min((en - 20) / 132, innerHeight * (n > 3 ? .13 : .24) / 160) * 10) / 10));
      this.el = kat.ac(`<div class="ara"><p class="ara-bas golgeli">${baslik}</p>${alt ? `<p class="ara-alt golgeli">${alt}</p>` : ''}${govde || `<div class="akutular ${sut > 3 ? 'cok' : ''}" style="--n:${sut}">${kisiler.map(({ no, orta = '', durum }) => `<div class="plaka akutu ${no === o.ben ? 'ben' : ''}" data-no="${no}"><canvas class="yuzc"></canvas><p class="aad">${Bayrak(o.d.oyuncu[no].renk, 1)}<span>${o.ad(no)}</span></p>${orta ? `<div class="asec">${orta}</div>` : ''}<p class="adur kucuk">${durum}${nokta}</p></div>`).join('')}</div>`}</div>`, { perde: false, gecir: true });
      this.kutu = new Map(kisiler.map(({ no }) => [no, { el: this.el.querySelector(`[data-no="${no}"]`), hal: 'dusun', bak: -1, son: '' }])); this.b = b; this.t0 = simdi(); s.dokun = { bas: () => { this.cabuk = 3; } }; this.portre(); this.zs = setInterval(() => this.portre(), 90); s.iris(true); ses.davul();
    })();
  }
  kapat() { clearInterval(this.zs); this.bu = null; this.konu = null; this.kutu.clear(); if (this.el) kat.kapat(this.el); this.el = null; }
  /* Portreler: düşünen sağa sola bakar, seçeneğine bakan gözünü ona indirir, karar veren güler. Botlar baktıkları seçeneği kendileri gezdirir. */
  portre() {
    const { o } = this; for (const [no, k] of this.kutu) {
      const c = k.el.querySelector('.yuzc'), p = o.d.oyuncu[no], t = simdi() / 1000 + no * 1.7, q = v => Math.round(v * 2) / 2; let goz = 'acik', bx = 0, by = 0, agiz = 'kapali';
      if (k.hal === 'dusun') { const a = Math.floor(t * 1.35) % 6; bx = [-1.5, 0, 1.5, 1.5, 0, -1.5][a]; by = [-1, -1.5, -1, 1, 1.5, 1][a]; if (k.bak >= 0) { bx = (k.bak - 1) * 1.5; by = 1.5; } if (t % 2.7 < .13) goz = 'kapali'; agiz = Math.floor(t * .7) % 4 === 3 ? 'sik' : 'kapali'; if (p.bot && k.sec > 1 && simdi() - (k.sonBak || 0) > 420) { k.sonBak = simdi(); this.bak(no, (k.bak + 1 + Math.floor(Math.random() * (k.sec - 1))) % k.sec); } }
      else { agiz = k.hal === 'sevin' ? 'sirit' : 'kapali'; goz = t % 2.4 < .3 && k.hal === 'sevin' ? 'kirp' : t % 3.1 < .13 ? 'kapali' : 'acik'; }
      const ad = [goz, bx, by, agiz].join(); if (k.son === ad) continue; k.son = ad; const r = G.yuz(p.renk, goz, q(bx), q(by), agiz, this.b), g = c.getContext('2d'); if (c.width !== r.width) { c.width = r.width; c.height = r.height; c.style.width = r.width * 2 + 'px'; } g.clearRect(0, 0, r.width, r.height); g.drawImage(r, 0, 0); if (p.elendi) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(190,228,245,.5)'; g.fillRect(0, 0, r.width, r.height); g.globalCompositeOperation = 'source-over'; }
    }
  }
  /* no'lu kaptan i'inci seçeneğe bakıyor (henüz karar vermedi) */
  bak(no, i, yazi) { const k = this.kutu.get(no); if (!k || k.hal !== 'dusun') return; if (yazi) k.el.querySelector('.adur').innerHTML = yazi + nokta; k.bak = i; k.el.querySelectorAll('.asec>*').forEach((e, j) => e.classList.toggle('bak', j === i)); }
  /* Karar: en az bir saniye düşünür görünür, kararlar arasında yarım saniye olur. i: seçilen seçenek (-1 hiçbiri) */
  karar(no, yazi, { i = -1, hal = 'sevin', sesi = 'muhur' } = {}) {
    const { bu } = this; return this.sira = this.sira.then(async () => {
      await this.hazir; const g = this.t0 + 1150 / this.o.tempo - simdi(); if (g > 0) await this.o.bekle(g * this.o.tempo / this.cabuk); const k = this.kutu.get(no); if (this.bu !== bu || !k) return;
      k.hal = hal; k.el.classList.add(hal === 'sevin' ? 'karar' : 'pas'); k.el.querySelectorAll('.asec>*').forEach((e, j) => { e.classList.remove('bak'); e.classList.add(j === i ? 'secili' : 'soluk'); }); k.el.querySelector('.adur').innerHTML = yazi; ses[sesi]?.(); await this.bekle(560);
    });
  }

  /* ---- sıradaki oyunun ilanları ---- */
  ilanlar(L, secen) { return `<div class="ilanlar">${L.map((t, i) => `<button type="button" class="pano ilan" id="m${i}" ${secen ? '' : 'disabled'}>${Sembol(t, innerWidth < 480 ? 64 : 96)}<span>${MINI[t].ad}</span></button>`).join('')}</div><div id="iek" class="dikey"></div>`; }
  ilanBak(i) { if (this.konu !== 'oyun' || !this.el) return; this.ib = i; this.o.giris.F.sec = i; this.el.querySelectorAll('.ilan').forEach((e, j) => e.classList.toggle('bak', j === i)); }
  /* Seçen benim: ilana dokun, onayla. Dokunduğum ilan ötekilerin ekranında da parlar. */
  async ilanSec(L, sn = 20) {
    await this.hazir; if (!this.el) return 0; const { o } = this, e = this.el.querySelector('#iek'); e.innerHTML = `<div class="sure"></div>${D('msec', 'Bu oyun olsun', { renk: 'yesil', simge: 'tik', ek: 'disabled' })}`; let v = -1;
    return new Promise(r => { const bit = () => { dur(); e.innerHTML = ''; this.el?.querySelectorAll('.ilan').forEach(b => { b.disabled = true; }); r(Math.max(0, v)); }, dur = sure(e, sn, bit, ses); L.forEach((_, i) => { this.el.querySelector('#m' + i).onclick = () => { v = i; ses.sec(); this.ilanBak(i); o.hakem.bakis(o.ben, 'oyun', i); $('#msec').disabled = false; }; }); $('#msec').onclick = () => { ses.sec(); bit(); }; });
  }
  /* Bot seçerken ilanlar sırayla parlar. İnsan seçerken yalnız gerçekten dokunduğu ilan parlar (canlı bakış). */
  gezin(L) { const { bu } = this; let son = 0; const don = () => { if (this.bu !== bu || this.durdu) return; if (simdi() - son > 460) { son = simdi(); this.ilanBak((Math.max(0, this.ib ?? 0) + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length); ses.tik(); } setTimeout(don, 120); }; this.durdu = false; this.hazir.then(don); }
  async ilanSonuc(i, { benim, bot }) {
    await this.hazir; const { bu } = this; if (!benim) { const g = this.t0 + 1500 / this.o.tempo - simdi(); if (g > 0) await this.o.bekle(g * this.o.tempo / this.cabuk); this.durdu = true; const n = this.el?.querySelectorAll('.ilan').length || 1; let j = this.ib ?? 0; for (const ms of bot ? [90, 110, 140, 190, 260] : []) { if (this.bu !== bu) return; j = (j + 1) % n; this.ilanBak(j); ses.tik(); await this.bekle(ms); } }
    if (this.bu !== bu) return; this.durdu = true; this.ilanBak(i); this.o.giris.F.bitti = true; this.el.querySelectorAll('.ilan').forEach((e, j) => { e.classList.remove('bak'); e.classList.add(j === i ? 'secili' : 'soluk'); }); ses.muhur(); ses.dogru(4); await this.bekle(900);
  }
}
/* Kaptanın elindeki jokerler: az kişide kart, çok kişide simge */
export const elKart = (L, n) => L.map(j => n > 4 ? S(j, 2) : Resim('kon' + j, () => M.kartOn(j), 1)).join('');
