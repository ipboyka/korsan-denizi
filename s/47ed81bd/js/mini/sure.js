/* TAM SÜRE — cep saati ilk üç saniye görünür, sonra kapağı kapanır; söylenen süreye en yakın anda durduran kazanır. İki deneme, şaşmalar toplanır.
   Kapak kapalıyken ekranda ve seste düzenli hiçbir şey yoktur: süreyi sayacak ipucu verilmez. */
import { $, D, kat } from '../el.js';
import { ses } from '../ses.js';
import * as G from '../cizimler-giris.js';
import { bekle, zaman } from '../araclar.js';
import { yarisYeri, ACIK_SURE } from '../mini-kural.js';
const iki = v => v.toFixed(2).replace('.', ',');
export async function sure({ hedefler }, { s, yaris, bildir }) {
  s.olcek(s.temel); const { SAAT } = G, alt = $('#alt'); alt.innerHTML = `<div class="pano">${D('dur', 'Durdur!', { renk: 'kirmizi', ek: 'disabled style="width:100%;min-height:86px;font-size:var(--y4)"' })}</div>`; const d = $('#dur'); let kapak = 0, hedefKapak = 0, ibre = 0, t0 = 0, kos = false, toplam = 0, sars = -9, Y = null; ses.muzik(null);
  const k = kat.ac('<div class="tsure"><p class="golgeli" id="ta"></p><p class="dev golgeli" id="th"></p><p class="golgeli" id="ts"></p><p class="golgeli" id="tf"></p></div>', { perde: false, gecir: true }), el = id => k.querySelector('#' + id), yaz = (id, m, renk = '') => { const e = el(id); if (e.textContent !== m) e.textContent = m; e.style.color = renk; }, gecen = an => (an - t0) / 1000 * zaman.hiz;
  /* Üst şerit ile alttaki düğme arasında: parşömen, üstünde hedef, ortasında saat */
  const olc = () => { const { w, h } = s, q = s.k / s.dpr, u = $('#ust').offsetHeight / q, a = alt.offsetHeight / q, bos = h - u - a, H = Math.round(Math.min(266, bos - 8)), W = Math.min(178, w - 12), py = Math.round(u + (bos - H) / 2), y = py + Math.round(Math.min(48, Math.max(22, H - SAAT.h - 24))), x = Math.round(w / 2 - SAAT.cx); Y = { w, h, H, W, py, x, y }; const koy = (id, v) => { el(id).style.top = Math.round(v * q) + 'px'; }; koy('ta', py + 7); koy('th', py + 20); koy('ts', y + SAAT.cy); koy('tf', Math.min(y + SAAT.h + 6, h - a - 22)); }; olc(); s.degisti = () => { s.olcek(s.temel); olc(); };
  s.ciz = (g, t, dt) => {
    const { w, h, H, W, py } = Y; G.masaCiz(g, t, w, h); g.drawImage(G.masaHarita(W, H), Math.round(w / 2 - W / 2), py); for (const [a, b] of [[.05, .12], [.13, .08], [.93, .86], [.86, .9], [.95, .93]]) g.drawImage(G.sikke(), Math.round(w / 2 + (a - .5) * W) - 6, Math.round(py + H * b));
    if (kos) { const v = gecen(performance.now()); ibre = v; hedefKapak = v >= ACIK_SURE ? 6 : 0; yaz('ts', v < ACIK_SURE ? v.toFixed(1).replace('.', ',') : ''); } if (kapak !== hedefKapak) { const once = kapak; kapak += Math.sign(hedefKapak - kapak) * Math.min(Math.abs(hedefKapak - kapak), dt * 26); if (once < 6 && kapak >= 6) { ses.kapak(); sars = t; } }
    const e = Math.max(0, 1 - (t - sars) * 7) * 2, x = Y.x + Math.round(Math.sin(t * 90) * e), y = Y.y + Math.round(Math.cos(t * 70) * e); g.fillStyle = 'rgba(30,12,18,.4)'; for (let j = -55; j <= 55; j++) { const n = Math.round(Math.sqrt(55 * 55 - j * j)); g.fillRect(x + SAAT.cx - n + 5, y + SAAT.cy + j + 6, 2 * n, 1); } g.drawImage(G.cepSaati(Math.round(kapak), Math.floor((ibre % 12) * 5) % 60), x, y);
  };
  s.izle = () => ({ sure: kos ? gecen(performance.now()) : -1, hedef: hedefler[Math.min(i, hedefler.length - 1)] }); let i = 0;      // testler için
  for (; i < hedefler.length; i++) {
    const hedef = hedefler[i]; ibre = 0; hedefKapak = 0; d.disabled = true; yaris.bilgi(`${i + 1}. deneme`); yaz('ta', 'Hedefin'); yaz('th', hedef + ' saniye', '#ffe58a'); yaz('ts', '0,0'); yaz('tf', ''); ses.say(); await bekle(1100); if (yaris.kapandi) break; ses.basla(); d.disabled = false; t0 = performance.now(); kos = true;
    const an = await new Promise(r => { const ver = e => { if (e.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault?.(); bit(e.timeStamp || performance.now()); }, bit = x => { clearTimeout(z); removeEventListener('keydown', ver); s.dokun = {}; r(x); }, z = setTimeout(() => bit(performance.now()), (hedef + 9) * 1000 / zaman.hiz); d.onpointerdown = ver; s.dokun = { bas: (p, e) => ver(e) }; addEventListener('keydown', ver); });
    const v = Math.max(0, gecen(an)), f = Math.round((v - hedef) * 1000) / 1000, u = Math.abs(f); kos = false; ibre = v; toplam += u; d.disabled = true; hedefKapak = 0; ses.tetik(); yaz('ts', ''); await bekle(420); if (yaris.kapandi) break;
    yaz('ts', iki(v)); yaz('tf', u < .05 ? 'Tam üstüne!' : `${iki(u)} saniye ${f > 0 ? 'geç' : 'erken'}`, u < .3 ? '#ffe58a' : u < 1 ? '#fff6e2' : '#ff8a6a'); ses[u < .3 ? 'sandik' : u < 1 ? 'dogru' : 'davul'](); yaris.skor(iki(toplam) + ' fark'); bildir(yarisYeri(i + 1, hedefler.length, toplam / 3)); await bekle(1500); if (yaris.kapandi) break;
  } s.degisti = null; return { deger: Math.round(toplam * 1000) / 1000 };
}
