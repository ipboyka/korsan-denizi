/* GEMİ YARIŞI — iki kıyı arasında yarış. Parmak sağa sola kayınca dümen kırılır; kayaya çarpan durur, fıçıya çarpan yavaşlar, rüzgâr okundan geçen hızlanır.
   Parkur herkese aynıdır. Rakipler kendi ilerleyişlerine göre aynı suda görünür, birbirine değmezler. */
import { ses } from '../ses.js';
import * as C from '../cizimler.js';
import * as M from '../cizimler-mini.js';
import { YARIS } from '../mini-kural.js';
import { bekle, sinirla, bosta } from '../araclar.js';
import { ucan } from '../el.js';
export async function gemiyarisi(P, { s, yaris, renk, bildir }) {
  s.olcek(s.temel); const { w, h } = s, U = P.uzun, m = w / 2, by = Math.round(h * .76), rakip = (yaris.d?.oyuncu || []).filter(o => o.no).map(o => ({ no: o.no, renk: o.renk, p: 0, v: 0, hz: 0, x: P.orta(0) + (o.no % 2 ? 1 : -1) * (14 + o.no * 3) })), parcalar = new Map(), parca = no => { if (!parcalar.has(no)) parcalar.set(no, M.kiyi(P, w, no)); return parcalar.get(no); };
  let x = P.orta(0), hedef = x, vx = 0, yol = 0, v = 0, ruzgar = 0, sersem = 0, gecen = 0, sars = -9, b = null, tus = 0, sonBildir = 0, surt = 0, bitti = null; const alinan = new Set(), kirik = new Set(), su = [], enPar = Math.ceil((U + h) / M.KIYI); for (let i = -1; i <= Math.ceil(by / M.KIYI); i++) parca(i); const isler = []; for (let i = 0; i <= enPar; i++) isler.push(() => bitti === null && parca(i)); bosta(isler);
  const engelX = (e, t) => P.x(e.s, e.u) + (e.varil ? Math.sin(t * 1.3 + e.faz) * 5 : 0), serp = (n, px, y, c) => { for (let i = 0; i < n; i++) su.push({ x: px, y, vx: (Math.random() - .5) * 90, vy: -30 - Math.random() * 60, t: 0, c }); };
  s.dokun = { bas: p => { b = { p: p.x, h: hedef }; }, surukle: p => { if (b) hedef = b.h + (p.x - b.p) * 1.45; }, birak: () => { b = null; } };
  const bas = e => { if (e.key === 'ArrowLeft' || e.key === 'a') tus = -1; if (e.key === 'ArrowRight' || e.key === 'd') tus = 1; }, kalk = () => { tus = 0; }; addEventListener('keydown', bas); addEventListener('keyup', kalk);
  const adim = (dt, t) => {
    gecen += dt; ruzgar -= dt; sersem -= dt; const hv = sersem > 0 ? 34 : ruzgar > 0 ? YARIS.ruzgar : YARIS.hiz; v += (hv - v) * Math.min(1, dt * (hv > v ? 2.3 : 5)); yol += v * dt; hedef += tus * 170 * dt; const sol = P.orta(yol) - P.yari(yol) + 8, sag = P.orta(yol) + P.yari(yol) - 8; hedef = sinirla(hedef, sol - 2, sag + 2);
    vx += (sinirla((hedef - x) * 9, -180, 180) - vx) * Math.min(1, dt * 13); x += vx * dt; if (x < sol || x > sag) { x = sinirla(x, sol, sag); if (v > 60) v -= 190 * dt; surt -= dt; if (surt < 0) { surt = .22; ses.top(); serp(4, x + (x <= sol ? -7 : 7), by - 4, '#f6dd9f'); } }
    for (const e of P.engel) { if (Math.abs(e.s - yol) > 34 || kirik.has(e.no)) continue; const ex = engelX(e, t); if (![[13, 5.5], [-10, 6.5]].some(([dy, r]) => Math.hypot(ex - x, e.s - yol - dy) < r + (e.varil ? 6 : 7.5))) continue; kirik.add(e.no); sars = t; navigator.vibrate?.(50); if (e.varil) { sersem = .3; ses.catirti(); serp(10, ex, by - (e.s - yol), '#a95e34'); } else { sersem = .8; v = 14; hedef = x = x + (x < ex ? -11 : 11); vx = 0; ses.carpma(); serp(12, ex, by - (e.s - yol), '#eafaf5'); } const q = s.k / s.dpr; ucan(e.varil ? 'Fıçı!' : 'Kaya!', (m + x) * q, (by - 40) * q, '#ff8a6a'); }
    for (const o of P.ok) if (!alinan.has(o) && Math.abs(o.s - yol) < 15 && Math.abs(P.x(o.s, o.u) - x) < 17) { alinan.add(o); ruzgar = 1.4; ses.ruzgar(); }
    for (const r of rakip) { const y = (yaris.v[r.no] || 0) * U; if (y !== r.v) { r.hz = Math.max(20, (y - r.p) / .72); r.v = y; } r.p = Math.min(r.v + 14, r.p + r.hz * dt); r.x += (P.izX(r.p) + ((r.no * 7) % 13 - 6) - r.x) * Math.min(1, dt * 3); }
  };
  const gemiCiz = (g, t, px, y, rk, egim, saydam) => { const c = C.gemi(2, rk, 0); g.save(); g.globalAlpha = saydam ? .8 : 1; g.translate(Math.round(px), Math.round(y)); for (let i = 1; i < 8; i++) { g.fillStyle = `rgba(234,250,245,${.6 - i * .07})`; g.fillRect(-Math.round(4 + i * 1.7), 20 + i * 5, 3, 1); g.fillRect(Math.round(2 + i * 1.7), 20 + i * 5, 3, 1); g.fillRect(-1 + Math.round(Math.sin(t * 9 + i) * 2), 22 + i * 6, 2, 2); } g.rotate(egim); g.drawImage(c.golge, -c.c.width / 2 + 2, -c.c.height / 2 + 2); g.drawImage(c.kopuk[Math.floor(t * 5) % 3], -c.c.width / 2, -c.c.height / 2); g.drawImage(c.c, -c.c.width / 2, -c.c.height / 2); g.restore(); };
  s.izle = () => ({ x, yol, v, m, P, git: q => { hedef = q; } });      // testler için
  await new Promise(son => {
    s.ciz = (g, t, dt) => {
      if (bitti === null) { for (let k = dt; k > 0; k -= 1 / 90) adim(Math.min(k, 1 / 90), t); if (gecen - sonBildir > .25) { sonBildir = gecen; bildir(Math.min(1, yol / U)); yaris.skor(gecen.toFixed(1).replace('.', ',')); if (rakip.length) yaris.bilgi(`${1 + rakip.filter(r => r.p > yol).length}. sıradasın`); } if (yol >= U || gecen > 90) { bitti = gecen; bildir(1); yaris.skor(gecen.toFixed(1).replace('.', ',')); ses.kazan(); serp(26, x, by, '#f9c74c'); bekle(1500).then(son); } } else { yol += v * dt; v *= 1 - dt * 1.4; for (const r of rakip) r.p = Math.min(r.v + 14, r.p + r.hz * dt); }
      const q = t - sars < .3 ? 1 - (t - sars) / .3 : 0; g.translate(Math.round(Math.sin(t * 90) * 3 * q), Math.round(Math.cos(t * 77) * 2 * q)); const Y = p => by - (p - yol), gor = p => Y(p) > -40 && Y(p) < h + 50;
      g.fillStyle = '#2b7ea9'; g.fillRect(-4, -4, w + 8, h + 8); const N = 6 * C.T, dk = C.su(Math.floor(t * 7) % 12); for (let y = (Math.round(yol) % N) - N; y < h; y += N) for (let xx = -(Math.round(m) % N); xx < w; xx += N) g.drawImage(dk, xx, y);
      for (const [p, tur] of [[0, 0], [U, 1]]) if (gor(p)) { const c = P.orta(p), y = P.yari(p); g.drawImage(M.damali(Math.round(y * 2), 0), Math.round(m + c - y), Math.round(Y(p)) - 6); if (tur) for (const k of [-1, 1]) g.drawImage(C.bayrak(1, Math.floor(t * 6) % 4), Math.round(m + c + k * (y + 5)) - 1, Math.round(Y(p)) - 16); }
      for (const o of P.ok) if (gor(o.s) && !alinan.has(o)) g.drawImage(M.ruzgarOku(Math.floor(t * 8) % 3), Math.round(m + P.x(o.s, o.u)) - 13, Math.round(Y(o.s)) - 15);
      for (const e of P.engel) if (gor(e.s) && !(e.varil && kirik.has(e.no))) { const ex = Math.round(m + engelX(e, t)), ey = Math.round(Y(e.s)); if (e.varil) g.drawImage(M.varil(Math.floor(t * 5) % 7), ex - 9, ey - 9 + Math.round(Math.sin(t * 3 + e.faz))); else g.drawImage(C.kayalar(e.no % 5, Math.floor(t * 3) % 4), ex - 12, ey - 13); }
      for (const r of rakip) if (gor(r.p)) gemiCiz(g, t + r.no, m + r.x, Y(r.p), r.renk, 0, 1); gemiCiz(g, t, m + x, by, renk, sinirla(vx / 420, -.36, .36), 0); if (ruzgar > 0) { g.fillStyle = 'rgba(255,250,240,.7)'; for (let i = 0; i < 14; i++) g.fillRect(Math.round(m + x + (i * 37 % 60) - 30), Math.round((i * 53 + t * 560) % h), 1, 12); }
      for (let i = Math.floor((yol - (h - by)) / M.KIYI); Y(i * M.KIYI) > 0; i++) if (i >= -3) g.drawImage(parca(i), 0, Math.round(Y((i + 1) * M.KIYI)));
      for (let i = su.length - 1; i >= 0; i--) { const p = su[i]; p.t += dt; if (p.t > .7) { su.splice(i, 1); continue; } g.fillStyle = p.c; g.fillRect(Math.round(m + p.x + p.vx * p.t), Math.round(p.y + p.vy * p.t + 150 * p.t * p.t), 2, 2); }
      const ox = sinirla(m + x, 10, w - 10); g.fillStyle = '#fff1b8'; for (let i = 0; i < 4; i++) g.fillRect(Math.round(ox) - 4 + i, by - 38 + i + Math.round(Math.sin(t * 6)), 8 - 2 * i, 1);
    };
  });
  removeEventListener('keydown', bas); removeEventListener('keyup', kalk); return { deger: bitti };
}
