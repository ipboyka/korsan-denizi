/* YARIŞ ŞERİDİ — minigame sürerken herkesin ilerleyişi. Son düzlük sis altındadır: kimin kazandığı ancak sıralamada belli olur. */
import { $, Bayrak, kac } from './el.js';
export class Yaris {
  constructor(d, baslik, altBilgi = '', ben = 0) {                              // d yoksa (talim) yalnız başlık ve puan
    this.d = d; this.ben = ben; this.v = d ? d.oyuncu.map(() => 0) : []; document.body.classList.add('mini'); const L = d ? d.oyuncu : [], cok = L.length > 4;
    $('#ust').innerHTML = `<div class="plaka yaris ${cok ? 'cok' : ''}"><div class="sira"><span class="esnek" id="ybilgi">${baslik}</span><span class="buyuk" id="yskor"></span></div>${altBilgi ? `<p class="kucuk">${altBilgi}</p>` : ''}${d ? `<div class="kulvarlar">${L.map(o => `<div class="kulvar ${o.no === ben ? 'ben' : ''}" id="kl${o.no}">${cok ? '' : `<span class="kucuk kad">${o.no === ben ? 'Sen' : kac(o.ad)}</span>`}<span class="yol"><span class="yuzen">${Bayrak(o.renk, 1)}</span><i class="sis"></i></span></div>`).join('')}</div>` : ''}</div>`; this.olc();
  }
  olc() { document.documentElement.style.setProperty('--yaris', $('#ust').offsetHeight + 'px'); }
  bilgi(m) { if (this.kapandi) return; const e = $('#ybilgi'); if (e && e.textContent !== m) e.textContent = m; }
  skor(m) { if (this.kapandi) return; const e = $('#yskor'); if (e && e.textContent !== String(m)) e.textContent = m; }
  ilerle(no, v) { if (this.kapandi) return; this.v[no] = v; $('#kl' + no)?.style.setProperty('--v', Math.max(0, Math.min(1, v))); }
  biter(n) { this.bilgi(n + ' kaptan bitirdi!'); $('#ust .yaris')?.classList.add('acele'); }   // adı söylenmez, sıralamada açılır
  sis() { if (!this.kapandi) $('#ust .yaris')?.classList.add('kapali'); }                 // puanlı oyunların son saniyeleri bütünüyle sis altında
  kapat() { this.kapandi = true; document.body.classList.remove('mini'); $('#ust').innerHTML = ''; }
}
