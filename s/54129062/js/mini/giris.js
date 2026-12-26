/* GİRİŞ FİLMLERİ — her oyun başlamadan önce "3 · 2 · 1" sayılırken o oyunun üç kısa sahnesi peş peşe oynar; her sayıda kadraj değişir, arada eğik perde geçer.
   Açıklama kartı dururken ve kartlı oyunlar (matematik, sayı) oynanırken arkada aynı oyunun sakin sahnesi (fon) döner; harita görünmez.
   Ara ekranların sahneleri de (film-3.js) aynı biçimdedir, onların yalnız fon'u vardır.
   Sahne: { olcu: [en az genişlik, yükseklik] (yakınlığı belirler), ciz(g, z, F), ses: [[saniye, iş]] }. z: sahnenin saniyesi. F: { w, h, cx, cy, t, renk, rk2 } — renk oyuncunun, rk2 bir rakibin rengi. */
import { RENK } from '../piksel.js';
import { bosta } from '../araclar.js';
import { kutu } from './film-ortak.js';
import { ses } from '../ses.js';
import { FILM1 } from './film-1.js';
import { FILM2 } from './film-2.js';
import { FILM3 } from './film-3.js';
export const SURE = 1, GECIS = .1, FILM = { ...FILM1, ...FILM2, ...FILM3 };
const { max, min, round } = Math;
/* Eğik perde: p .5 iken ekranı kaplar */
function perde(g, w, h, p, renk, yon) {
  const e = h * .4, gen = w + 2 * e + 30, X = w + 10 - p * (w + 10 + gen), R = RENK[renk]; for (let y = 0; y < h; y += 2) { const a = X + y / h * e; for (const [b, n, c] of [[0, gen, '#140e1e'], [0, 4, '#f9c74c'], [4, 7, '#' + R.ana], [gen - 11, 7, '#' + R.ana], [gen - 4, 4, '#f9c74c']]) { const x = round(yon ? a + b : w - a - b - n); g.fillStyle = c; g.fillRect(x, y, round(n), 2); } }
}
export class Giris {
  constructor(sahne, tip, { renk = 0, rakip = 1 } = {}) { this.s = sahne; this.tip = tip; this.film = FILM[tip]; this.F = { renk, rk2: rakip === renk ? (renk + 1) % 8 : rakip }; this.z = 0; this.olay = []; this.isit(); }
  boy(k) { const { s } = this, [w, h] = k.olcu || [160, 250], b = max(1, round(min(s.W / w, s.H / h))); return { b, w: Math.ceil(s.W / b), h: Math.ceil(s.H / b) }; }
  /* Kart okunurken üç sahne görünmeyen bir tuvale birer kez çizilir: çizimler hazır olur, film takılmaz. */
  isit() { const c = document.createElement('canvas'), L = []; for (const k of this.film.kareler) for (const z of [.12, .5, .9]) L.push(() => { if (this.bitti) return; const { w, h } = this.boy(k); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; k.ciz(g, z, { ...this.F, w, h, cx: round(w / 2), cy: round(h / 2), t: z }); }); bosta(L); }
  kare(k) { this.k = k; this.z = 0; this.olay = (k.ses || []).slice(); this.olc(); }
  olc() { const { b, w, h } = this.boy(this.k); this.s.olcek(b); Object.assign(this.F, { w, h, cx: round(w / 2), cy: round(h / 2) }); }
  ciz(g, t) { g.imageSmoothingEnabled = false; this.F.t = t; this.k.ciz(g, this.z, this.F); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }
  /* Oyunun sakin sahnesi: açıklama kartının ve kartlı oyunların arkasında döner */
  fon() { this.kare(this.film.fon || this.film.kareler[0]); this.olay = []; this.s.degisti = () => this.olc(); this.s.ciz = (g, t, dt) => { this.z += dt; this.ciz(g, t); }; }
  /* Büyük 3 · 2 · 1 ile oynatır */
  async sayarak({ hiz = 1 } = {}) { let e = null; await this.oyna({ hiz, say: n => { e?.remove(); e = document.createElement('p'); e.className = 'gsay'; e.style.setProperty('--s', SURE / hiz / (this.s.hiz || 1) + 's'); e.textContent = n; document.getElementById('yazilar').append(e); ses.say(); } }); e.remove(); ses.basla(); }
  /* Sayı yerine başlıkla oynatır: deniz kapma, kaptan düellosu */
  async baslikli(baslik, alt = '', { hiz = 1 } = {}) { const e = document.createElement('div'); e.className = 'olay-yazi'; e.innerHTML = `<p class="dev golgeli">${baslik}</p>${alt ? `<p class="golgeli">${alt}</p>` : ''}`; document.getElementById('yazilar').append(e); ses.davul(); await this.oyna({ hiz, say: n => { if (n < 3) ses.davul(); } }); e.remove(); }
  /* Üç sahne; her birinin başında say(3 | 2 | 1) çağrılır. Söz, son sahne bitince çözülür. */
  oyna({ hiz = 1, say = () => {} } = {}) {
    const L = this.film.kareler; let i = 0; this.kare(L[0]); this.s.degisti = () => this.olc(); say(3); return new Promise(son => {
      this.s.ciz = (g, t, dt) => {
        this.z += dt * hiz; while (this.olay.length && this.z >= this.olay[0][0]) this.olay.shift()[1](); if (this.z >= SURE && i < L.length - 1) { i++; this.kare(L[i]); say(L.length - i); } const bit = this.z >= SURE; if (bit) this.z = SURE; this.ciz(g, t);
        const { z } = this, { w, h, renk } = this.F, p = i < L.length - 1 && z > SURE - GECIS ? (z - SURE + GECIS) / GECIS * .5 : i && z < GECIS ? .5 + z / GECIS * .5 : -1; if (p >= 0) perde(g, w, h, p, renk, z < GECIS ? i % 2 : (i + 1) % 2); if (i === L.length - 1 && z > SURE - .14) kutu(g, 0, 0, w, h, `rgba(255,250,235,${((z - SURE + .14) / .14).toFixed(2)})`); if (bit && son) { const f = son; son = null; this.bitti = true; f(); }
      };
    });
  }
}
