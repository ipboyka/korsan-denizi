/* Minigame'ler. Herkes aynı soruyu kendi cihazında oynar; dönen { deger, sure } hakemde karşılaştırılır.
   Ortak nesne: { s: sahne, yaris: üstteki şerit, renk: rengim, bildir(v): 0-1 ilerleyişim }. Bir oyun 20-25 saniye sürer. */
import { D, kat, sure, Resim, ucan } from '../el.js';
import { ses } from '../ses.js';
import * as C from '../cizimler.js';
import { kartArka, kartOn } from '../cizimler-mini.js';
import { gokCiz, dalga } from '../manzara.js';
import { rastgele, bekle, sinirla, zaman } from '../araclar.js';
import { MINI, yarisYeri } from '../mini-kural.js';
import { bilardo } from './bilardo.js';
import { gemiyarisi } from './gemiyarisi.js';
import { menzil } from './menzil.js';
import { sure as tamSure } from './sure.js';
import { masaCiz } from '../cizimler-giris.js';
/* Oyun sırasında ekran boyu değişirse (telefon döner, adres çubuğu kaybolur) oyunun çizdiği alan bütünüyle görünür kalacak biçimde ölçek değişir. */
export async function miniOyna(tip, soru, o) { const { s } = o, ciz0 = s.ciz, deg0 = s.degisti, oyun = ({ matematik, sayi, refleks, marti, talim, bilardo, gemiyarisi, menzil, kart, sure: tamSure })[tip](soru, o), { w, h } = s; if (s.ciz !== ciz0 && s.degisti === deg0) s.degisti = () => { s.olcek(Math.min(s.W / w, s.H / h)); o.yaris.olc(); }; const r = await oyun; if (o.yaris.kapandi) return r; o.s.dokun = {}; o.s.izle = null; kat.kapat(); document.getElementById('alt').innerHTML = ''; return r; }
const yaz = v => v.toFixed(1).replace('.', ','), kron = (yaris, f) => { const z = setInterval(() => yaris.skor(yaz(f())), 100); return () => clearInterval(z); };

async function matematik({ sorular }, { yaris, bildir }) {
  const n = sorular.length, k = kat.ac(`<div class="tahta kart dikey"><div class="noktalar">${sorular.map(() => '<i></i>').join('')}</div><p class="dev orta" id="soru" style="padding:10px 0"></p><div id="cvp"></div></div>`, { perde: false }), t0 = performance.now(); let ceza = 0, seri = 0; const gecen = () => (performance.now() - t0) / 1000 + ceza, dur = kron(yaris, gecen), nk = k.querySelectorAll('.noktalar i'), c = k.querySelector('#cvp');
  for (const [i, q] of sorular.entries()) {
    k.querySelector('#soru').textContent = q.metin; nk[i].className = 'simdi'; const v = await new Promise(r => {
      const bit = setTimeout(() => r(NaN), 12000), ver = x => { clearTimeout(bit); removeEventListener('keydown', tus); r(x); }; let y = '';
      const goster = () => { const e = c.querySelector('.kutu'); if (e) e.textContent = y || '?'; }, bas = t => { if (t === 'sil') y = y.slice(0, -1); else if (t === 'tamam') { if (y) ver(+y); return; } else if (y.length < 4) y += t; ses.dugme(); goster(); };
      const tus = e => { if (q.sik) { const n = '1234'.indexOf(e.key); if (n >= 0) ver(q.sik[n]); } else if (/^\d$/.test(e.key)) bas(e.key); else if (e.key === 'Backspace') bas('sil'); else if (e.key === 'Enter') bas('tamam'); }; addEventListener('keydown', tus);
      if (q.sik) { c.innerHTML = `<div class="dortlu">${q.sik.map((s, j) => D('c' + j, s)).join('')}</div>`; q.sik.forEach((s, j) => { c.querySelector('#c' + j).onpointerdown = () => ver(s); }); }
      else { c.innerHTML = `<div class="dikey"><div class="kutu">?</div><div class="tuslar">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => D('t' + n, n)).join('')}${D('tsil', '', { simge: 'geri' })}${D('t0', 0)}${D('ttamam', '', { simge: 'tik', renk: 'yesil' })}</div></div>`; c.querySelectorAll('button').forEach(b => { b.onpointerdown = () => bas(b.id.slice(1)); }); }
    });
    const iyi = v === q.cevap, p = k.querySelector('#soru'); nk[i].className = iyi ? 't' : 'y'; seri = iyi ? seri + 1 : 0; ses[iyi ? 'dogru' : 'yanlis'](seri); const b = p.getBoundingClientRect(); if (iyi && seri > 2) ucan(seri + ' seri!', b.left + b.width / 2, b.top, '#ffe58a'); bildir((i + 1) / n); if (!iyi) { ceza += 3; ucan('+3 sn', b.left + b.width / 2, b.top, '#ff8a6a'); p.textContent = `${q.metin} = ${q.cevap}`; p.classList.add('salla'); await bekle(800); p.classList.remove('salla'); }
  }
  dur(); return { deger: gecen() };
}

async function sayi({ dizi }, { yaris, bildir }) {
  const n = dizi.length, k = kat.ac(`<div class="tahta kart dikey"><p class="orta">Sıradaki: <span class="buyuk" id="sir">1</span></p><div class="izgara">${dizi.map(n => D('n' + n, n)).join('')}</div></div>`, { perde: false }), t0 = performance.now(); let ceza = 0, sir = 1; const gecen = () => (performance.now() - t0) / 1000 + ceza, dur = kron(yaris, gecen);
  await new Promise(r => { const son = setTimeout(() => { ceza += (n + 1 - sir) * 1.5; r(); }, 45000); k.querySelectorAll('.izgara button').forEach(b => { b.onpointerdown = () => { if (+b.id.slice(1) !== sir) { ceza += 1; ses.yanlis(); b.classList.remove('salla'); void b.offsetWidth; b.classList.add('salla'); const e = b.getBoundingClientRect(); ucan('+1 sn', e.left + e.width / 2, e.top, '#ff8a6a'); return; } b.disabled = true; b.classList.add('yesil'); ses.dogru(sir % 5); bildir(sir / n); sir++; k.querySelector('#sir').textContent = Math.min(n, sir); if (sir > n) { clearTimeout(son); r(); } }; }); }); dur(); return { deger: gecen() };
}

async function refleks({ deneme }, { s, yaris, bildir }) {
  s.olcek(Math.round(s.temel * 1.5)); let hal = 'bekle', tA = 0, at = 0; const L = [], ort = () => L.reduce((x, y) => x + y, 0) / L.length, k = kat.ac('<div style="align-self:start;padding-top:4vh" class="orta"><p class="dev golgeli" id="m"></p><p class="golgeli" id="a"></p></div>', { perde: false, gecir: true }), m = k.querySelector('#m'), a = k.querySelector('#a');
  s.ciz = (g, t) => {
    const { w, h } = s, ufuk = Math.round(h * .5), cx = Math.round(w / 2 - 34), cy = Math.round(h * .62), gt = at ? Math.max(0, 1 - (t - at) * 3) : 0, c = C.top(); gokCiz(g, t, w, h, 'gunduz', ufuk); dalga(g, t, { y: ufuk, w, alt: h, sira: 0, tur: 'gunduz' }); dalga(g, t, { y: ufuk + 12, w, alt: h, sira: 1, tur: 'gunduz' });
    for (let y = cy + 30, i = 0; y < h; i++) { const b = 6 + i * 2; g.fillStyle = ['#c0935c', '#c99c63', '#b88950'][i % 3]; g.fillRect(0, y, w, b); g.fillStyle = '#97693f'; g.fillRect(0, y + b - 1, w, 1); const e = (i * 83 + 40) % (w + 30); g.fillRect(e, y, 1, b); g.fillStyle = '#6b4526'; g.fillRect(e - 3, y + (b >> 1), 1, 1); g.fillRect(e + 3, y + (b >> 1), 1, 1); y += b; }   // güverte: yakına geldikçe genişleyen uzun tahtalar
    g.fillStyle = '#55291b'; g.fillRect(0, cy + 22, w, 8); g.fillStyle = '#eeb562'; g.fillRect(0, cy + 22, w, 2); for (let x = 6; x < w; x += 22) { g.fillStyle = '#86452a'; g.fillRect(x, cy + 8, 5, 15); g.fillStyle = '#eeb562'; g.fillRect(x, cy + 8, 1, 15); }
    g.drawImage(c, cx - Math.round(gt * 7), cy); if (hal === 'bekle') { for (let i = 0; i < 5; i++) { g.fillStyle = ['#fff6c2', '#ffd54a', '#ff9130'][i % 3]; g.fillRect(cx + 13 + Math.round(Math.sin(t * 40 + i * 2) * 3), cy + 3 - Math.round((t * 30 + i * 3) % 7), 1, 1); } }
    if (at) { const f = Math.floor((t - at) * 17); if (f < C.PAT) g.drawImage(C.patlama(f), cx + 36, cy - 14); const q = (t - at) * 1.6; if (q < 1.2) { const b = C.gulle(9); g.drawImage(b, Math.round(cx + 52 + q * w * .7), Math.round(cy + 6 - Math.sin(q * 2.2) * 46)); } }
  };
  for (const [i, q] of deneme.entries()) {
    hal = 'bekle'; at = 0; m.textContent = 'Bekle…'; m.style.color = ''; a.textContent = `${i + 1}. deneme`; let cek; const bas = new Promise(r => { cek = r; }), dene = sn => Promise.race([bas, bekle(sn * 1000).then(() => 0)]); s.dokun = { bas: (p, e) => cek(e.timeStamp || performance.now()) }; const tus = e => { if (e.key === ' ' || e.key === 'Enter') cek(e.timeStamp); }; addEventListener('keydown', tus);
    let erken = await dene(q.bekle), kandi = false; if (!erken && q.tuzak) { m.textContent = q.tuzak; m.style.color = '#9beae6'; ses.say(); erken = await dene(.85); if (erken) kandi = true; else { m.textContent = 'Bekle…'; m.style.color = ''; erken = await dene(.45); } }
    if (erken) { L.push(.9); m.textContent = kandi ? 'Tuzaktı!' : 'Erken bastın!'; m.style.color = '#ff8a6a'; a.textContent = 'ceza 900 ms'; ses.yanlis(); }
    else { hal = 'ates'; m.textContent = 'ATEŞ!'; m.style.color = '#ffd54a'; ses.savasBoru(); await new Promise(requestAnimationFrame); tA = performance.now(); const z = await Promise.race([bas, bekle(1500).then(() => 0)]), v = z ? sinirla((z - tA) / 1000, .08, 1.5) : 1.5; L.push(v); at = s.t; ses.atis(); ses.patlama(); m.style.color = ''; m.textContent = z ? `${Math.round(v * 1000)} ms` : 'Geç kaldın'; a.textContent = v < .25 ? 'Şimşek gibi!' : v < .35 ? 'İyi!' : ''; }
    removeEventListener('keydown', tus); s.dokun = {}; yaris.skor(Math.round(ort() * 1000) + ' ms'); bildir(yarisYeri(i + 1, deneme.length, (ort() - .2) * 2.2)); await bekle(1000);
  }
  return { deger: ort() };
}

async function marti({ turlar }, { s, yaris, bildir }) {
  s.olcek(Math.round(s.temel * 1.25)); let fark = 0, sr = 0, suru = null; const { w, h } = s;
  s.ciz = (g, t) => { const ufuk = Math.round(h * .76); gokCiz(g, t, w, h, 'gunduz', ufuk); dalga(g, t, { y: ufuk, w, alt: h, sira: 0, tur: 'gunduz' }); dalga(g, t, { y: ufuk + 18, w, alt: h, sira: 1, tur: 'gunduz' }); dalga(g, t, { y: ufuk + 42, w, alt: h, sira: 2, tur: 'gunduz' }); if (!suru) return; const q = t - suru.t0, gir = Math.max(0, 1 - q / .35), cik = Math.max(0, (q - 2.35) / .5); if (cik < 1.4) for (const m of suru.yer) g.drawImage(C.martiKoyu(Math.floor(t * m.h + m.f) % 4), Math.round(m.x - 10 - gir * w + cik * cik * w * 1.3), Math.round(m.y + Math.sin(t * 2 + m.f) * 2 - cik * 20)); };
  for (const [i, { n, tohum }] of turlar.entries()) {
    yaris.bilgi(`${i + 1}. sürü geliyor`); yaris.skor(i ? fark + ' fark' : ''); const r = rastgele(tohum), sut = Math.max(4, Math.floor((w - 16) / 24)), sat = Math.max(Math.ceil(n / sut) + 2, 6), ust = Math.min(.3, 150 * s.dpr / s.k / h); await bekle(300);
    suru = { t0: s.t, yer: r.karistir(Array.from({ length: sut * sat }, (_, j) => j)).slice(0, n).map(j => ({ x: 10 + (j % sut + r.ara(.15, .85)) * (w - 20) / sut, y: h * ust + (Math.floor(j / sut) + r.ara(.15, .85)) * h * (.7 - ust) / sat, f: r.ara(0, 4), h: r.ara(5, 9) })) }; ses.marti(); bekle(700).then(ses.marti); bekle(1500).then(ses.marti); await bekle(2750); suru = null;
    let v = 10 + i * 9; const t1 = performance.now(), k = kat.ac(`<div class="tahta kart dikey" style="align-self:end"><h2>Kaç martı gördün?</h2><div class="sure" style="margin:0"></div><div class="sira" style="justify-content:center;gap:16px">${D('az', '−1')}<span class="dev orta" id="v" style="min-width:90px">${v}</span>${D('cok', '+1')}</div><input type="range" id="kaydirma" min="1" max="45" value="${v}" aria-label="Martı sayısı">${D('tamam', 'Tamam', { renk: 'yesil', simge: 'tik' })}</div>`, { perde: false }), g = x => { v = sinirla(x, 1, 45); k.querySelector('#v').textContent = v; k.querySelector('#kaydirma').value = v; ses.dugme(); };
    await new Promise(r => { const dur = sure(k, 9, r, ses); k.querySelector('#az').onclick = () => g(v - 1); k.querySelector('#cok').onclick = () => g(v + 1); k.querySelector('#kaydirma').oninput = e => g(+e.target.value); k.querySelector('#tamam').onclick = () => { ses.sec(); dur(); r(); }; }); sr += (performance.now() - t1) / 1000; const e = Math.abs(v - n); fark += e;
    kat.ac(`<div class="tahta kart dikey"><p class="orta">Sen ${v} dedin</p><h2 class="dev">${n} martı</h2><p class="orta">${e ? e + ' fark' : 'Tam isabet!'}</p></div>`, { perde: false }); ses[e ? 'davul' : 'sandik'](); yaris.skor(fark + ' fark'); bildir(yarisYeri(i + 1, turlar.length, fark / 14)); await bekle(1300); kat.kapat();
  }
  return { deger: fark, sure: sr };
}

async function talim({ liste, hedef }, { s, yaris, bildir }) {
  s.olcek(s.temel); const { w, h } = s, SURE = MINISURE, t0 = s.t, SY = [.46, .63, .8].map(v => Math.round(h * v)), L = liste.map(x => ({ ...x, vur: 0 })), pat = []; let puan = 0; yaris.skor(0); document.getElementById('alt').innerHTML = `<div class="pano"><div class="sure" style="margin:2px 0"><i style="--s:${SURE / zaman.hiz}s"></i></div></div>`;
  const konum = (x, t) => { const q = t - t0 - x.t; if (q < 0 || q > x.kal || x.vur) return null; const u = Math.min(1, q / .18, (x.kal - q) / .18); return { x: Math.round(x.x * w + x.yon * q * 13), y: Math.round(SY[x.sira] + 26 - u * 32) }; };
  s.ciz = (g, t) => { gokCiz(g, t, w, h, 'gunduz', Math.round(h * .36)); dalga(g, t, { y: Math.round(h * .36), w, alt: h, sira: 0, tur: 'gunduz' }); SY.forEach((y, i) => { for (const x of L) if (x.sira === i) { const p = konum(x, t); if (p) { const c = C.kayik(x.tur); if (x.yon < 0) { g.save(); g.translate(p.x + 15, p.y - 16); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); } else g.drawImage(c, p.x - 15, p.y - 16); } } dalga(g, t, { y: y + 2, w, alt: h, sira: Math.min(3, i + 1), tur: 'gunduz' }); }); for (const o of pat) { const f = Math.floor((t - o.t) * 17); if (f < C.PAT) g.drawImage(C.patlama(f), o.x - 24, o.y - 26); } };
  s.dokun = { bas: p => { ses.top(); for (let i = 2; i >= 0; i--) for (const x of L) { if (x.sira !== i) continue; const k = konum(x, s.t); if (!k || Math.abs(p.x - k.x) > 17 || Math.abs(p.y - k.y + 4) > 18) continue; x.vur = 1; const v = x.tur === 'altin' ? 3 : x.tur === 'dost' ? -2 : 1; puan = Math.max(0, puan + v); pat.push({ x: k.x, y: k.y, t: s.t }); ses[v < 0 ? 'yanlis' : v > 1 ? 'sandik' : 'patlama'](); yaris.skor(puan); bildir(Math.min(1, puan / hedef)); ucan((v > 0 ? '+' : '−') + Math.abs(v), p.cx, p.cy - 20, v < 0 ? '#ff8a6a' : '#ffe58a'); return; } } };
  await bekle((SURE - 8) * 1000); yaris.sis(); yaris.bilgi('Son 8 saniye!'); for (let i = 8; i > 0; i--) { if (i < 6) ses.tik(); await bekle(1000); } s.dokun = {}; ses.basla(); await bekle(500); return { deger: puan };
}
const MINISURE = MINI.talim.sure;

/* Eş Kartlar: aynı dizilişi herkes kendi ekranında açar. Üçüncü karta dokununca tutmayan ikisi hemen kapanır, beklenmez. */
async function kart({ kartlar }, { s, yaris, bildir }) {
  s.olcek(s.temel); s.ciz = (g, t) => masaCiz(g, t, s.w, s.h);
  const n = kartlar.length, on = ad => Resim('kon' + ad, () => kartOn(ad), 1), k = kat.ac(`<div class="kartlar">${kartlar.map((ad, i) => `<button type="button" class="kartk" data-i="${i}" aria-label="Kart ${i + 1}"><span class="ic">${Resim('karka', kartArka, 1)}${on(ad)}</span></button>`).join('')}</div>`, { perde: false }), B = [...k.querySelectorAll('.kartk')], t0 = performance.now(); let ceza = 0, acik = [], es = 0, z = 0; const gecen = () => (performance.now() - t0) / 1000 * zaman.hiz + ceza, dur = kron(yaris, gecen);
  await new Promise(r => {
    const son = setTimeout(() => { ceza += (n / 2 - es) * 4; r(); }, 55000), kapat = () => { clearTimeout(z); acik.forEach(i => B[i].classList.remove('acik')); acik = []; };
    B.forEach((b, i) => { b.onpointerdown = () => {
      if (b.classList.contains('acik')) return; if (acik.length === 2) kapat(); b.classList.add('acik'); ses.kart(); acik.push(i); if (acik.length < 2) return; const [x, y] = acik; if (kartlar[x] !== kartlar[y]) { z = setTimeout(() => { ses.geri(); kapat(); }, 850 / zaman.hiz); return; }
      acik = []; es++; bildir(es / (n / 2)); yaris.bilgi(`${es} / ${n / 2} çift`); setTimeout(() => { ses.dogru(es); for (const q of [x, y]) B[q].classList.add('es'); const e = B[y].getBoundingClientRect(); ucan('Eş!', e.left + e.width / 2, e.top + 10, '#ffe58a'); }, 200 / zaman.hiz); if (es === n / 2) { clearTimeout(son); r(); }
    }; });
  }); const deger = gecen(); dur(); yaris.skor(yaz(deger)); await bekle(900); return { deger };
}
