/* GEMİ YARIŞI — kıvrılan su yolunda zikzaklar ve U dönüşleri. Kamera dönmez, yalnız gemiyi izler ve gittiği yana doğru kayıp önünü açar.
   Alttaki dümen simidi parmakla (bilgisayarda fareyle ya da ok tuşlarıyla) çevrilir: kırmızı sap nereyi gösterirse gemi o yöne döner, bırakınca o yönde gider. Kayaya ya da kıyıya hızla dalan kaza yapar, tamir bitene dek bekler;
   fıçı yavaşlatır, girdap gemiyi savurur, rüzgâr oku hızlandırır. Kural ve parkur: yaris-kural.js, çizimler: cizimler-yaris.js. Parkur herkese aynıdır; rakipler kendi ilerleyişlerine göre aynı suda görünür, birbirine değmezler. */
import { ses } from '../ses.js';
import * as C from '../cizimler.js';
import * as M from '../cizimler-mini.js';
import { SuYolu, simitCiz, yonOku, girdap, cekic, donemec } from '../cizimler-yaris.js';
import { YARIS, gemiKur, yarisAdim, yoneDumen, engelYeri, aciFark, kaptan } from '../yaris-kural.js';
import { bekle, sinirla } from '../araclar.js';
import { RENK } from '../piksel.js';
import { $, ucan } from '../el.js';
const renkCss = r => '#' + RENK[r].ana;
const SON = 2.36, ADIM = 1 / 90, SINIR = 75;                             // SON: simidin iki yana dönebildiği en büyük açı (radyan); gemi geriye dönmez
export async function gemiyarisi(P, { s, yaris, renk, bildir }) {
  /* Önünü görmek için sahne biraz uzaktan çizilir: telefonda ekranın eni en az 250 piksel. Dikey ekranda simit altta ortada, yatayda sağ altta */
  s.olcek(Math.max(Math.ceil(s.dpr * 1.25), Math.min(s.temel, Math.floor(s.W / 250)))); const { w, h } = s, yatay = w > h * 1.15, R = Math.round(Math.max(44, Math.min(70, 86 * s.dpr / s.k))), U = P.uzun, yol = new SuYolu(P), G = gemiKur(P), m = yatay ? w - R - 30 : Math.round(w / 2), sy = h - (yatay ? R + 26 : Math.round(R * .92)), kam = { x: G.x, y: G.y, a: 0, mx: 0, my: 0, w, h }, ileri = { x: 0, y: -90 }, rakip = (yaris.d?.oyuncu || []).filter(o => o.no !== yaris.ben).map(o => ({ no: o.no, renk: o.renk, p: 0, v: 0, hz: 0, a: 0, yan: ((o.no * 7) % 13 - 6) / 9 }));
  let dumen = 0, tut = null, gecen = 0, bitti = null, sars = -9, surt = 0, izT = 0, sert = 0, sonBildir = 0, ustBoy = 0, oto = false, dokundu = false, kazaT = -9; const parca = [], iz = [], kucuk = yol.kucuk(), tus = new Set(); yol.hazirla(() => bitti !== null);
  const hb = document.createElement('div'); hb.className = 'hizb'; hb.innerHTML = '<span>Hız</span><div><i></i></div>'; $('#ust').append(hb); const hy = hb.firstChild, hi = hb.querySelector('i'), hizYaz = () => { const r = G.kaza > 0 ? 'dur' : G.kayip > 44 ? 'sert' : G.ruzgar > 0 ? 'ruz' : ''; hb.className = 'hizb ' + r; hy.textContent = { dur: 'Tamirde', sert: 'Sert dönüş', ruz: 'Rüzgâr' }[r] || 'Hız'; hi.style.transform = `scaleX(${Math.min(1, G.v / YARIS.ruzgar).toFixed(3)})`; };
  const q0 = s.k / s.dpr, ipucu = document.createElement('p'); ipucu.className = 'yipucu golgeli'; ipucu.textContent = matchMedia('(pointer: fine)').matches ? 'Dümeni çevir ya da ok tuşlarına bas' : 'Dümeni çevir, gemi o yöne gitsin'; ipucu.style.top = Math.round((yatay ? h * .74 : sy - R - 34) * q0) + 'px'; $('#yazilar').append(ipucu);
  /* Dümen: parmağın simidin ortasına göre açısı izlenir */
  const aci = p => Math.atan2(p.y - sy, p.x - m); s.dokun = { bas: p => { tut = aci(p); }, surukle: p => { if (tut === null || Math.hypot(p.x - m, p.y - sy) < 9) return; const a = aci(p), once = dumen; dumen = sinirla(dumen + aciFark(a - tut), -SON, SON); tut = a; if (Math.round(once / .785) !== Math.round(dumen / .785)) ses.titre(6); if (!dokundu && Math.abs(dumen) > .3) { dokundu = true; ipucu.remove(); } }, birak: () => { tut = null; } };
  /* Ok tuşları doğrudan yön verir (iki tuş çapraz); aşağı yalnız sağ ya da solla birlikte işler */
  const YON = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] }, bas = e => { if (!YON[e.key] || e.target?.matches?.('input, textarea')) return; tus.add(e.key); dokundu = true; ipucu.remove(); e.preventDefault(); }, kalk = e => tus.delete(e.key); addEventListener('keydown', bas); addEventListener('keyup', kalk);
  const serp = (n, x, y, renkler, hz = 60) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = hz * (.35 + Math.random()); parca.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, c: renkler[i % renkler.length] }); } }, yaz = (m_, c) => { const [x, y] = yol.E(G.x, G.y); ucan(m_, sinirla(x * q0, 60, innerWidth - 60), (y - 68) * q0, c); };
  const olay = (o, t) => {
    if (o.tip === 'kaya' || o.tip === 'kara') { sars = kazaT = t; ses.titre([90, 40, 60]); ses.carpma(); ses.catirti(); serp(26, G.x, G.y, ['#a95e34', '#eeb562', '#86452a', '#eafaf5'], 90); yaz(o.tip === 'kaya' ? 'KAZA!' : 'KARAYA ÇARPTI!', '#ff8a6a'); }
    else if (o.tip === 'devam') { ses.basla(); yaz('Devam!', '#c8ff9a'); dumen = G.a; } else if (o.tip === 'varil') { sars = t; ses.catirti(); serp(12, G.x, G.y, ['#a95e34', '#eeb562']); yaz('Fıçı!', '#ff8a6a'); } else if (o.tip === 'girdap') { ses.su(); ses.titre(40); yaz('GİRDAP!', '#a5dfe2'); } else if (o.tip === 'ruzgar') ses.ruzgar();
    else if (o.tip === 'surt') { surt -= ADIM; if (surt < 0) { surt = .2; ses.top(); const p = P.yer(G.s, o.yan * 1.05); serp(4, p.x, p.y, ['#f6dd9f', '#eafaf5'], 40); } }
  };
  const adim = (dt, t) => {
    gecen += dt; if (tus.size) { let x = 0, y = 0; for (const k of tus) { x += YON[k][0]; y += YON[k][1]; } x = Math.sign(x); if (x || y < 0) dumen += sinirla(sinirla(Math.atan2(x, -y), -SON, SON) - dumen, -9 * dt, 9 * dt); }
    const x0 = G.x, y0 = G.y; for (const o of yarisAdim(P, G, oto ? kaptan(P, G) : yoneDumen(G, dumen), dt, t)) { olay(o, t); if (o.tip === 'devam') { ileri.x -= G.x - x0; ileri.y -= G.y - y0; } } if (oto) dumen = G.a;
    if (G.kayip > 34 && G.kaza <= 0) { sert += dt * G.kayip * .2; while (sert > 1) { sert--; const y = G.r > 0 ? -1 : 1, c = Math.cos(G.a), d = Math.sin(G.a), k = Math.random() * 16 - 8, hz = 30 + Math.random() * 60; parca.push({ x: G.x + c * y * 7 + d * k, y: G.y + d * y * 7 - c * k, vx: c * y * hz, vy: d * y * hz, t: 0, c: Math.random() < .5 ? '#eafaf5' : '#a5dfe2' }); } }      // sert dönüşte dış yana su fışkırır
    izT -= dt; if (izT < 0 && G.v > 24) { izT = 1 / 24; iz.push({ x: G.x - Math.sin(G.a) * 14, y: G.y + Math.cos(G.a) * 14, a: G.a, t }); if (iz.length > 36) iz.shift(); }
  };
  const rakipAdim = dt => { for (const r of rakip) { const y = (yaris.v[r.no] || 0) * U; if (y !== r.v) { r.hz = Math.max(20, (y - r.p) / .72); r.v = y; } r.p = Math.min(r.v + 14, r.p + r.hz * dt); r.a += aciFark(P.yer(Math.min(U + 30, r.p + 16)).a - r.a) * Math.min(1, dt * 7); } };
  s.izle = () => ({ P, G, U, oto: () => { oto = true; }, simit: [m, sy], dumen: () => dumen, kam });      // testler için
  await new Promise(son => {
    s.ciz = (g, t, dt) => {
      if (bitti === null) {
        for (let k = dt; k > 1e-6; k -= ADIM) adim(Math.min(k, ADIM), t); if (gecen - sonBildir > .12 || !ustBoy) { sonBildir = gecen; hizYaz(); ustBoy = Math.round($('#ust').offsetHeight * s.dpr / s.k); bildir(Math.min(1, Math.max(0, G.s / U))); yaris.skor(gecen.toFixed(1).replace('.', ',')); if (gecen > 5) ipucu.remove(); if (rakip.length) yaris.bilgi(G.kaza > 0 ? 'Gemi tamirde…' : `${1 + rakip.filter(r => r.p > G.s).length}. sıradasın`); }
        if (G.s >= U || gecen > SINIR) { bitti = G.s >= U ? gecen : SINIR + (1 - G.s / U) * 20; hb.remove(); ipucu.remove(); bildir(1); yaris.skor(bitti.toFixed(1).replace('.', ',')); ses.kazan(); serp(34, G.x, G.y, ['#f9c74c', '#e8604f', '#9beae6', '#9ad66a'], 120); bekle(1500).then(son); }
      } else { const q = P.yer(Math.min(U + 46, G.s + 30)); G.a += aciFark(q.a - G.a) * Math.min(1, dt * 4); G.f = G.a; G.v *= Math.exp(-dt * 2.2); G.x += Math.sin(G.a) * G.v * dt; G.y -= Math.cos(G.a) * G.v * dt; }
      rakipAdim(dt); const q = t - sars < .35 ? 1 - (t - sars) / .35 : 0;
      /* Kamera: üst şeritle simidin arasında kalan pencerenin ortası, geminin biraz ilerisine bakar; pencere kayar, hiç dönmez */
      const ust = ustBoy + 4, alt = yatay ? h - 14 : sy - R - 16, gen = yatay ? w - 2 * R - 40 : w, o = P.yer(Math.min(U + 40, G.s + 165)), hx = sinirla((o.x - G.x) * .62, 46 - gen / 2, gen / 2 - 46), hy_ = sinirla((o.y - G.y) * .7, 34 - (alt - ust) / 2, (alt - ust) / 2 - 34), e = Math.min(1, dt * 2.4); ileri.x += (hx - ileri.x) * e; ileri.y += (hy_ - ileri.y) * e;
      kam.x = Math.round(G.x + ileri.x); kam.y = Math.round(G.y + ileri.y); kam.mx = Math.round(gen / 2); kam.my = Math.round((ust + alt) / 2); yol.kamera(kam); g.translate(Math.round(Math.sin(t * 90) * 4 * q), Math.round(Math.cos(t * 77) * 3 * q));
      yol.zemin(g, t, g => {
        for (const o of iz) { const e = t - o.t, a = .62 - e * .45; if (a <= 0) continue; const n = 3 + e * 9, c = Math.cos(o.a), d = Math.sin(o.a); g.fillStyle = `rgba(234,250,245,${a.toFixed(2)})`; for (const y of [-1, 1]) { const [x_, y_] = yol.E(o.x + c * n * y, o.y + d * n * y); g.fillRect(Math.round(x_) - 1, Math.round(y_), 3, 2); } if (e < .5) { const [x_, y_] = yol.E(o.x, o.y); g.fillRect(Math.round(x_) - 1, Math.round(y_), 2, 2); } }      // dümen suyu, dönüşlerin izini taşır
        P.ok.forEach((o, k) => { if (!G.alinan.has(k) && yol.gorunur(o.x, o.y)) yol.donuk(g, o.x, o.y, o.a, () => g.drawImage(M.ruzgarOku(Math.floor(t * 8) % 3), -13, -15)); }); for (const e of P.engel) if (e.tur === 'girdap' && yol.gorunur(e.x, e.y)) { const [x_, y_] = yol.E(e.x, e.y); g.drawImage(girdap(Math.floor(t * 14) % 8), Math.round(x_) - 22, Math.round(y_) - 22); }
      });
      for (const e of P.engel) { if (e.tur === 'girdap' || !yol.gorunur(e.x, e.y) || (e.tur === 'varil' && G.kirik.has(e.no))) continue; const [x_, y_] = yol.E(...engelYeri(P, e, t)); if (e.tur === 'varil') g.drawImage(M.varil(Math.floor(t * 5) % 7), Math.round(x_) - 9, Math.round(y_) - 9 + Math.round(Math.sin(t * 3 + e.faz))); else g.drawImage(C.kayalar(e.no % 5, Math.floor(t * 3) % 4), Math.round(x_) - 12, Math.round(y_) - 13); }
      for (const r of rakip) { const o = P.yer(sinirla(r.p, 0, U + 40), sinirla(P.izi(r.p) * .6 + r.yan, -.9, .9)); if (yol.gorunur(o.x, o.y)) yol.gemi(g, o.x, o.y, r.a, r.renk, .82); }
      const tamir = G.kaza > 0, goster = G.bagisik <= 0 || Math.floor(t * 12) % 2 === 0; const [gx, gy] = yol.gemi(g, G.x, G.y, G.a + (tamir ? Math.sin(t * 9) * .12 : 0), renk, goster ? 1 : .35); if (tamir) { g.drawImage(C.yangin(Math.floor(t * 11) % C.YAN), Math.round(gx) - 12, Math.round(gy) - 20); }
      yol.ust(g, t); for (let i = parca.length - 1; i >= 0; i--) { const p = parca[i]; p.t += dt; if (p.t > .75) { parca.splice(i, 1); continue; } const [x_, y_] = yol.E(p.x + p.vx * p.t, p.y + p.vy * p.t); g.fillStyle = p.c; g.fillRect(Math.round(x_), Math.round(y_ - 40 * p.t + 90 * p.t * p.t), 2, 2); }
      if (G.ruzgar > 0 && !tamir) { g.fillStyle = 'rgba(255,250,240,.75)'; const c = Math.sin(G.f), d = -Math.cos(G.f); for (let i = 0; i < 12; i++) { const yan = (i * 37 % 60) - 30, k = 70 - (i * 53 + t * 420) % 150; for (let j = 0; j < 11; j++) g.fillRect(Math.round(gx + c * (k - j) - d * yan), Math.round(gy + d * (k - j) + c * yan), 1, 1); } }
      if (tamir) { const u = 1 - G.kaza / YARIS.kaza, x_ = Math.round(gx) - 24, y_ = Math.round(gy) - 42; g.fillStyle = '#2a1620'; g.fillRect(x_ - 2, y_ - 2, 52, 9); g.fillStyle = '#4b4858'; g.fillRect(x_, y_, 48, 5); g.fillStyle = '#f9c74c'; g.fillRect(x_, y_, Math.round(48 * u), 5); g.save(); g.translate(Math.round(gx) + 16, Math.round(gy) - 14); g.rotate(-.9 + Math.abs(Math.sin(t * 9)) * 1.1); g.drawImage(cekic(), -9, -20); g.restore(); }
      else if (bitti === null) yonOku(g, gx + Math.sin(dumen) * 27, gy - Math.cos(dumen) * 27, dumen, 6, '#fff1b8');      // dümenin gösterdiği yön
      hud(g, t); };
    /* Üstte dönemeç uyarısı ve küçük harita, altta dümen */
    const hud = (g, t) => {
      const u = ustBoy + 5; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(kucuk, w - kucuk.width - 5, u); const nokta = (v, c, b) => { const [x, y] = yol.kq(v); g.fillStyle = '#2a1620'; g.fillRect(w - kucuk.width - 5 + x - b, u + y - b, 2 * b + 1, 2 * b + 1); g.fillStyle = c; g.fillRect(w - kucuk.width - 4 + x - b, u + 1 + y - b, 2 * b - 1, 2 * b - 1); }; for (const r of rakip) nokta(P.yer(sinirla(r.p, 0, U)), renkCss(r.renk), 2); nokta(G, Math.floor(t * 4) % 2 ? '#fffaf0' : renkCss(renk), 3);
      const d = bitti === null && G.kaza <= 0 && P.donus.find(b => b.bas - G.s < 175 && b.bas - G.s > -30); if (d && Math.floor(t * 5) % 5) g.drawImage(donemec(d.ad, d.yon), kam.mx - 17, u + 4); if (bitti === null) simitCiz(g, m, sy, dumen, R);
      if (!dokundu && gecen < 5) { const a = -1.57 + Math.sin(t * 2.4) * .9, x = Math.round(m + Math.cos(a) * R * .88), y = Math.round(sy + Math.sin(a) * R * .88); g.fillStyle = 'rgba(255,250,240,.35)'; for (let j = -9; j <= 9; j++) { const n = Math.round(Math.sqrt(81 - j * j)); g.fillRect(x - n, y + j, 2 * n, 1); } g.fillStyle = '#fffaf0'; for (let j = -4; j <= 4; j++) { const n = Math.round(Math.sqrt(16 - j * j)); g.fillRect(x - n, y + j, 2 * n, 1); } }      // parmağın nasıl gezeceğini gösterir
    }; });
  s.dokun = {}; removeEventListener('keydown', bas); removeEventListener('keyup', kalk); ipucu.remove(); return { deger: Math.round(bitti * 100) / 100 };
}
