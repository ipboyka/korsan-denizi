/* İnsan kaptan: hakemin sorularını ekranda sorar, cevabı söz olarak döndürür. Bot ile aynı işlevleri taşır (bkz. bot.js). Her ekranda tek soru vardır. */
import { $, S, Bayrak, Sembol, Resim, D, kat, sec, bant, sure, kac } from './el.js';
import * as C from './cizimler.js';
import { rastgele, YON, ek, simdi } from './araclar.js';
import { YAN_YON } from './harita.js';
import { Yaris } from './yaris.js';
import { ozelKanal } from './sohbet.js';
import { MINI } from './mini-kural.js';
import { miniOyna } from './mini/oyna.js';
import { isle } from './gecmis.js';
import { ses } from './ses.js';
import { parmak, parmakKapat, ogrendi, bilir, ilkKez } from './ogren.js';
import { EN_COK_JOKER } from './hakem.js';
const { T } = C;
export const JOKER = {
  gemi: { ad: 'Ekstra gemi', acik: 'Bir karelik bir gemi daha. Yerini sen seçersin, kimse görmez.', an: 'Hemen yerleştirirsin' }, kesif: { ad: 'Keşif', acik: 'Seçtiğin rakibin iki boş karesi açılır.', an: 'Savaşta kullanılır' },
  atis: { ad: 'Ekstra atış', acik: 'O tur bir atış fazla yaparsın.', an: 'Savaşta kullanılır' }, kalkan: { ad: 'Kalkan', acik: 'O tur sana gelen ilk top seker. O kareye başka top gelirse o da seker, oradaki gemi batmaz.', an: 'Savaşta kullanılır' },
  papagan: { ad: 'Papağan', acik: 'Seçtiğin 3 × 3 alanda uçar. Orada gemi varsa bir parçasını yalnız sana gösterir.', an: 'Savaşta kullanılır' }, ayna: { ad: 'Ayna', acik: 'O tur sana gelen ilk top, atanın denizine geri döner.', an: 'Savaşta kullanılır' },
  tamir: { ad: 'Tamir', acik: 'Yaralı gemin onarılır, vurulan yerleri yeniden kapanır. İstersen sonra kaydırırsın.', an: 'Hemen onarılır' }
};
const SORULAR = ['yerlestir', 'plan', 'joker', 'hamle', 'ittifak', 'teklifSec', 'savasIlan', 'mini', 'jokerSec', 'miniSec', 'hayalet', 'nisan', 'ruzgar', 'tabanca'];
export class Insan {
  constructor(oyun) {
    this.o = oyun; this.no = oyun.ben; this.bot = false; this.istenen = -1; this.gonder = null; this.rnd = rastgele(Math.random() * 1e9 | 0); const dur = new Promise(() => {});
    for (const ad of SORULAR) { const f = this[ad].bind(this); this[ad] = async (...a) => { if (oyun.iptal) return dur; if (oyun.sessiz) oyun.canlan(); ses.titre(12); const v = await f(...a); return oyun.iptal ? dur : v; }; }      // oyundan çıkıldıysa hiçbir soru ekrana gelmez
  }
  get filo() { return this.gz.filo; }
  get jokerler() { return this.gz.jokerler; }
  /* Deniz kapma başlayınca kanal buraya yön göndericiyi koyar. Yön her cihazda aynı olsun diye haritanın kendi yönüne çevrilir. */
  get yonGonder() { return this.gonder; }
  set yonGonder(f) { this.gonder = f; if (f && this.istenen >= 0) this.yonVer(this.istenen); }
  /* Haritadaki karenin ekrandaki ortası (CSS pikseli); el burayı gösterir */
  nokta(k, dx = 0, dy = 0) { const [x, y] = this.o.dunya.h.xy[k]; return this.o.s.ekrana((x + .5 + dx) * T, (y + .5 + dy) * T); }
  yonVer(y) { this.istenen = y; this.gonder?.(this.o.dunya.yatik ? YAN_YON[y] : y); }
  ad(no) { return kac(this.o.d.oyuncu[no].ad); }

  /* Oyuncu kartlarından biri seçilir, sonra onaylanır. Kimse seçilmezse -1. evet(ad): düğmenin yazısı */
  kisiSec({ baslik, metin = '', L, evet, hayir, sn = 14, renk = 'yesil', simge }) {
    const { d } = this.o, k = kat.ac(`<div class="pano kart dikey"><h2>${baslik}</h2><div class="sure" style="margin:0"></div>${metin ? `<p class="orta kucuk">${metin}</p>` : ''}<div class="kisiler ${L.length > 4 ? 'cok' : ''}">${L.map(({ no, durum = '', kapali }) => `<button type="button" class="kisi" data-no="${no}" ${kapali ? 'disabled' : ''} aria-pressed="false">${Bayrak(d.oyuncu[no].renk)}<span>${this.ad(no)}</span>${this.o.pip(no)}<span class="kucuk">${kac(durum)}</span></button>`).join('')}</div>${D('evet', evet(''), { renk, simge, ek: 'disabled' })}${D('hayir', hayir)}</div>`);
    return new Promise(r => {
      let v = -1; const bit = x => { dur(); kat.kapat(); r(x); }, dur = sure(k, sn, () => bit(v), ses), e = k.querySelector('#evet');
      k.querySelectorAll('.kisi').forEach(b => { b.onclick = () => { v = +b.dataset.no; ses.sec(); k.querySelectorAll('.kisi').forEach(x => x.setAttribute('aria-pressed', x === b)); e.disabled = false; e.querySelector('span').textContent = evet(d.oyuncu[v].ad); }; });
      e.onclick = () => { ses.sec(); bit(v); }; k.querySelector('#hayir').onclick = () => { ses.geri(); bit(-1); };
    });
  }
  /* Tek sorulu pencere: düğme id'si → cevap. varsayilan süre bitince döner. */
  sor(html, cevap, sn, varsayilan) { const k = kat.ac(html); return new Promise(r => { const bit = v => { dur(); kat.kapat(); r(v); }, dur = sure(k, sn, () => bit(varsayilan), ses); sec(k, Object.fromEntries(Object.entries(cevap).map(([id, v]) => [id, () => bit(v)])), ses); }); }
  async bilgi(baslik, metin, sn = 1.4) { kat.ac(`<div class="pano kart dikey"><h2>${baslik}</h2><p class="orta">${metin}</p></div>`); await this.o.bekle(sn * 1000); kat.kapat(); }

  /* ---- deniz kapma: parmağı kaydır, gemi o yöne gider ---- */
  yonDinle() {
    const s = this.o.s; let b = null; this.istenen = -1; const ver = (dx, dy) => { const y = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3; ogrendi('kapma'); if (y !== this.istenen) this.yonVer(y); };
    s.dokun = { bas: p => { b = { x: p.cx, y: p.cy, t: simdi(), k: false }; }, surukle: p => { if (!b) return; const dx = p.cx - b.x, dy = p.cy - b.y; if (Math.hypot(dx, dy) > 12) { ver(dx, dy); b = { x: p.cx, y: p.cy, t: b.t, k: true }; } }, birak: p => { if (b && !b.k && simdi() - b.t < 300) { const g = this.o.dunya.kapma?.[this.no]; if (g) { const [x, y] = s.ekrana((g.b[0] + .5) * T, (g.b[1] + .5) * T); ver(p.cx - x, p.cy - y); } } b = null; } };
    const tus = e => { const y = { ArrowRight: 0, d: 0, ArrowDown: 1, s: 1, ArrowLeft: 2, a: 2, ArrowUp: 3, w: 3 }[e.key]; if (y !== undefined && e.target.tagName !== 'INPUT') { if (y !== this.istenen) this.yonVer(y); e.preventDefault(); } }; addEventListener('keydown', tus); return () => { removeEventListener('keydown', tus); s.dokun = {}; this.gonder = null; };
  }

  /* ---- yerleştirme: gemiler dizili gelir; sürükle, dokununca döner ---- */
  async yerlestir(d) {
    const { o } = this, { dunya, s } = o, f = this.filo, cevir = ([x, y]) => dunya.yatik ? [y, x] : [x, y]; f.diz(this.rnd); if (o.ucte) { await s.iris(false); if (o.iptal) return null; o.harita(); s.iris(true); } else o.harita(); dunya.filo = f; ses.muzik('sakin'); o.konusma(true);
    $('#ust').innerHTML = ''; $('#alt').innerHTML = `<div class="pano dikey"><div class="sure"></div><p class="orta">Gemini sürükle, dokununca döner. Yerlerini kimse görmez.</p><div class="sira">${D('karistir', 'Karıştır', { simge: 'zar', sinif: 'esnek' })}${D('hazir', 'Hazırım', { renk: 'yesil', simge: 'tik', sinif: 'esnek' })}</div></div>`; o.boslukOlc(); s.bak(dunya.kutu(this.no));
    const gz = o.gez(() => {}); let tut = null; const kare = p => cevir([(p.x + s.kx) / T, (p.y + s.ky) / T]);      // haritanın kendi koordinatı (geniş ekranda harita yatık görünür)
    const yerBul = (g, x, y, dikey) => { const k = d.harita.no.get(Math.round(x) + ',' + Math.round(y)); if (k === undefined) return null; const L = f.kareler(k, g.boy, dikey); return f.sigar(L, g) ? L : null; };
    s.dokun = {
      kistir: gz.kistir, tekerlek: gz.tekerlek, bas: p => { if (p.surdur) { gz.bas(p); return; } const [x, y] = kare(p), k = d.harita.no.get(Math.floor(x) + ',' + Math.floor(y)), g = k !== undefined && f.dolu(k); if (!g) { gz.bas(p); return; } const [gx, gy] = d.harita.xy[g.kare[0]]; tut = { g, dx: x - gx, dy: y - gy, x: gx, y: gy, bx: p.cx, by: p.cy, oyna: false, i: g.kare.indexOf(k) }; ses.sec(); },
      surukle: p => { if (!tut) { gz.surukle(p); return; } if (!tut.oyna && Math.hypot(p.cx - tut.bx, p.cy - tut.by) < 9) return; tut.oyna = true; const [x, y] = kare(p), hx = x - tut.dx, hy = y - tut.dy, ilk = d.harita.no.get(Math.round(hx) + ',' + Math.round(hy)); [tut.x, tut.y] = cevir([hx, hy]); tut.yer = yerBul(tut.g, hx, hy, tut.g.dikey); dunya.tutulan = tut; dunya.sec = (tut.yer || (ilk === undefined ? [] : f.kareler(ilk, tut.g.boy, tut.g.dikey))).filter(k => k !== undefined).map(k => ({ kare: k, renk: tut.yer ? '#c8ff9a' : '#ff6a5a' })); },
      birak: p => {
        if (!tut) { gz.birak(p); return; } const { g } = tut;
        ogrendi('yerlestir'); if (p.iptal) { /* ikinci parmak indi: gemi yerinde kalır */ } else if (tut.oyna) { if (tut.yer) { g.kare = tut.yer; ses.dugme(); } else ses.yanlis(); }
        else if (g.boy > 1) { let yeni = null; const [x, y] = d.harita.xy[g.kare[tut.i]]; for (const i of [tut.i, 0, 1, 2]) { if (i >= g.boy || yeni) continue; yeni = yerBul(g, g.dikey ? x - i : x, g.dikey ? y : y - i, !g.dikey); } if (yeni) { g.kare = yeni; g.dikey = !g.dikey; ses.dugme(); } else ses.yanlis(); }
        tut = null; dunya.tutulan = null; dunya.sec = null;
      }
    };
    const ilk = f.gemiler[0]; parmak('yerlestir', () => ilk && !tut ? [this.nokta(ilk.kare[1]), this.nokta(ilk.kare[1], ilk.dikey ? 1.3 : .4, ilk.dikey ? .4 : 1.3)] : null, { renk: d.oyuncu[this.no].renk, sure: 2, gecikme: .6 });
    await new Promise(r => { const dur = sure($('#alt'), 40, r, ses); $('#karistir').onclick = () => { ses.dugme(); f.diz(this.rnd); }; $('#hazir').onclick = () => { ses.sec(); dur(); r(); }; }); parmakKapat(); o.serbest(); dunya.tutulan = null; dunya.sec = null; o.log('Gemilerin hazır'); return f.yaz();
  }

  /* ---- plan: müttefikler savaştan önce baş başa konuşur, haritada hedef işaretler ---- */
  async plan(d, ortak, h) {
    const { o } = this, { dunya, s } = o, p = d.oyuncu[ortak], ben = this.no, hak = h.hak(ben), rakip = no => no >= 0 && no !== ben && no !== ortak && !d.oyuncu[no].elendi, L = d.oyuncu.filter(r => rakip(r.no)); let isaret = [];
    $('#alt').innerHTML = `<div class="pano plan"><div class="sira">${Bayrak(p.renk)}<span class="esnek">${kac(p.ad)}</span>${D('uzak', '', { simge: 'pusula', ek: 'aria-label="Bütün harita"' })}${D('hazir', 'Hazırım', { renk: 'yesil' })}</div><div class="sure" style="margin:6px 0"></div><p class="kucuk" id="ipucu">Haritada hedef işaretle, müttefikin de görür</p><div id="psohbet"></div></div>`;
    o.sohbet.bagla($('#psohbet'), ozelKanal(o.kimlik[ben], o.kimlik[ortak]), [...L.map(r => ek(r.ad, 'e') + ' saldıralım'), 'Tamam', 'Sen işaretle, ben gelirim', 'Başkasını vuralım']); o.boslukOlc(); s.bak(dunya.kutu()); ses.muzik('sakin');
    const yakin = (no, k) => o.yakinlas(no, k), ipucu = m => { $('#ipucu').textContent = m; }; $('#uzak').onclick = () => o.uzaklas(); o.gezildi(); o.rakipTik = no => { ses.dugme(); yakin(no); };
    o.gez(p => {
      const k = dunya.kareBul(p), no = k === undefined ? -1 : d.sahip[k]; if (no < 0) return; if (o.kucuk) { ses.dugme(); yakin(rakip(no) ? no : -1, k); ipucu('Kareyi işaretle. Tek parmak gezdirir, iki parmak büyütür'); return; } if (!rakip(no)) { ses.geri(); ipucu(no === ben ? 'Burası senin denizin' : no === ortak ? 'Burası müttefikinin denizi' : `${d.oyuncu[no].ad} çoktan battı`); return; }
      if (dunya.acik[k]) { ses.geri(); ipucu('Bu kare zaten açık'); return; }
      isaret = isaret.includes(k) ? isaret.filter(x => x !== k) : [...isaret, k].slice(-hak); h.isaretle(ben, isaret); ses.muhur(); ipucu(isaret.length ? `İşaretin savaşta seçili gelecek (${isaret.length}/${hak})` : 'Haritada hedef işaretle, müttefikin de görür');
    });
    await new Promise(r => { const bit = () => { dur(); r(); }, dur = sure($('#alt'), h.ayar.planSure, bit, ses); $('#hazir').onclick = () => { ses.sec(); bit(); }; }); o.serbest(); o.sohbet.birak(); o.odaklan(-1); o.log('Plan tamam'); s.bak(dunya.kutu());
  }

  /* ---- joker: hedef seçmeden önce sorulur, etkisi hemen görünür ---- */
  async joker(d) {
    if (!this.jokerler.length) return null; const { o, no: ben } = this, { dunya, s } = o;
    const i = await this.sor(`<div class="tahta kart dikey"><h2>Joker kullanacak mısın?</h2><div class="sure" style="margin:0"></div>${this.jokerler.map((j, i) => `<div class="jokerk">${S(j, 3)}<div class="esnek"><p>${JOKER[j].ad}</p><p class="kucuk">${JOKER[j].acik}</p></div>${D('k' + i, 'Kullan', { renk: 'altin' })}</div>`).join('')}${D('sakla', 'Sonraya sakla')}</div>`, { sakla: -1, ...Object.fromEntries(this.jokerler.map((_, i) => ['k' + i, i])) }, 12, -1); if (i < 0) return null;
    const tip = this.jokerler[i]; let hedef = -1; if (tip === 'kesif') { const L = d.oyuncu.filter(r => r.no !== ben && !r.elendi && !d.muttefik(ben, r.no)); hedef = L.length === 1 ? L[0].no : await this.kisiSec({ baslik: 'Kimin denizi keşfedilsin?', metin: JOKER.kesif.acik, L: L.map(r => ({ no: r.no })), evet: ad => ad ? ek(ad, 'i') + ' keşfet' : 'Keşfet', hayir: 'Vazgeç', simge: 'kesif' }); if (hedef < 0) return null; }
    if (tip === 'papagan') { const kare = await this.papaganYeri(d); if (kare === undefined) return null; ses.joker(); return { tip, kare }; }
    ses.joker(); if (tip === 'kalkan') { dunya.kubbe = [ben]; o.log('Kalkanın açık. İlk vurulan karen bu tur korunur, kaç top gelirse gelsin'); s.bak(dunya.kutu(ben)); ses.kalkan(); await o.bekle(1200); s.bak(dunya.kutu()); } if (tip === 'ayna') { dunya.aynali = [ben]; o.log('Aynan hazır. İlk gelen top atana geri döner'); s.bak(dunya.kutu(ben)); ses.kalkan(); await o.bekle(1200); s.bak(dunya.kutu()); } if (tip === 'atis') await bant('+1 atış', { ust: S('atis', 6), alt: 'Bu tur bir atış fazla yapacaksın', sure: 1100 / o.tempo }); return { tip, hedef };
  }

  /* Papağanın uçacağı yer haritadan seçilir: dokunulan karenin çevresindeki 3 × 3 alan parlar */
  async papaganYeri(d) {
    const { o, no: ben } = this, { dunya, s } = o; await s.iris(false); if (o.iptal) return undefined; kat.kapat(); o.harita(''); o.savasAlt(`<div class="sure"></div><p class="orta" id="ipucu">Papağan nereye uçsun? Rakip denizine dokun</p><div class="sira">${D('vazgec', 'Vazgeç', { simge: 'geri', sinif: 'esnek' })}${D('ucur', 'Uçur', { renk: 'altin', simge: 'papagan', sinif: 'esnek', ek: 'disabled' })}</div>`); s.bak(dunya.kutu(), { sure: 0 }); s.iris(true); let kare;
    o.rakipTik = no => { ses.dugme(); o.yakinlas(no); }; o.gez(p => { const k = dunya.kareBul(p), no = k === undefined ? -1 : d.sahip[k]; if (no < 0) return; if (o.kucuk) { ses.dugme(); o.yakinlas(no === ben ? -1 : no, k); return; } const L = o.hakem.papaganAlani(ben, k); if (!L.length) { ses.geri(); $('#ipucu').textContent = no === ben ? 'Burası senin denizin' : 'Buraya uçamaz'; return; } kare = k; ses.sec(); dunya.sec = L.map(q => ({ kare: q, renk: '#ffe58a' })); $('#ucur').disabled = false; $('#ipucu').textContent = `${L.filter(q => !dunya.acik[q]).length} kapalı kareye bakacak`; });
    const v = await new Promise(r => { const dur = sure($('#alt'), 15, () => r(kare), ses); $('#ucur').onclick = () => { dur(); r(kare); }; $('#vazgec').onclick = () => { ses.geri(); dur(); r(undefined); }; }); dunya.sec = null; o.serbest(); return v;
  }

  /* ---- savaş hamlesi: hedefleri seç; istersen bir topundan vazgeçip bir gemini kaydır ----
     once: kaydırma ekranından dönünce seçimler ve kalan süre aynen sürer { secili, kayma, son } */
  async hamle(d, hak, once = {}) {
    const { o, no: ben } = this, { dunya, s } = o, savasli = d.oyuncu.filter(r => r.no !== ben && !r.elendi && d.savasta(ben, r.no) && !d.muttefik(ben, r.no)); dunya.savasYerle(savasli.map(r => r.no)); const kayma = once.kayma || null, son = once.son || simdi() + 25000; if (kayma) hak--; dunya.aday = kayma ? { ...this.filo.gemiler[kayma.gemi], kare: kayma.kare, vurulan: new Set(), solgun: true } : null;
    o.savasAlt(`<div class="sure"></div>${savasli.length > 2 ? '<p class="kucuk orta">Savaş topları: her biri yalnız o kaptana gider</p>' : ''}${savasli.length ? `<div class="savastop ${savasli.length > 2 ? 'cok' : ''}">${savasli.map(r => `<button type="button" id="st${r.no}">${S('kilic', 1)}${Bayrak(r.renk, 1)}<span class="esnek">${savasli.length > 2 ? '' : `Yalnız ${kac(ek(r.ad, 'e'))}`}</span><i></i></button>`).join('')}</div>` : ''}<p class="orta" id="ipucu"></p><div class="sira"><div class="gulleler" id="gulleler"></div><span class="esnek"></span>${D('uzak', '', { simge: 'pusula', ek: 'aria-label="Bütün harita"' })}${kayma ? D('kaydir', 'Kayma', { simge: 'carpi', ek: 'aria-label="Kaydırmaktan vazgeç"' }) : D('kaydir', 'Kaydır', { simge: 'kaydir', ek: 'aria-label="Bir topa bir gemini kaydır"' })}${D('ates', 'Ateş!', { renk: 'kirmizi' })}</div>`);
    const rakip = no => no >= 0 && no !== ben && !d.oyuncu[no].elendi && !d.muttefik(ben, no), fazla = no => d.savasta(ben, no) ? 1 : 0, say = (L, no) => L.filter(k => d.sahip[k] === no).length, harcanan = L => d.oyuncu.reduce((n, r) => n + Math.max(0, say(L, r.no) - fazla(r.no)), 0);      // savaş ilan edilen rakibe bir atış bedava
    const ekle = k => { secili.push(k); while (harcanan(secili) > hak) secili.splice(secili.findIndex((_, i) => harcanan(secili.filter((_, j) => j !== i)) < harcanan(secili)), 1); }, savastopu = () => savasli.filter(r => !say(secili, r.no)); let secili = []; for (const k of once.secili || d.plan[ben] || []) if (rakip(d.sahip[k]) && !dunya.acik[k]) ekle(k);
    const ipucu = m => { $('#ipucu').textContent = m; };
    const ciz = () => {
      const n = hak - harcanan(secili), bos = savastopu(); $('#gulleler').innerHTML = `${S('gulle', 2, n ? '' : 'bos')}<span class="buyuk">${n}</span>`; $('#ates').disabled = !secili.length && !kayma; o.gezildi(); dunya.isaret = secili.map(k => ({ kare: k })); dunya.vurgu = n < 1 && bos.length ? bos.map(r => r.no) : [];
      for (const r of savasli) { const b = $('#st' + r.no), dolu = !!say(secili, r.no); b.className = dolu ? 'dolu' : n < 1 ? 'sirada' : ''; b.lastElementChild.innerHTML = dolu ? S('tik', 1) : S('gulle', 2); }
      const kime = bos.map(r => ek(r.ad, 'e')).join(' ve '); ipucu(kayma && !n && !secili.length ? 'Gemin kayacak, bu tur topun kalmadı' : !secili.length ? (o.kucuk ? 'Rakibin denizine dokun ya da iki parmağınla yakınlaş' : `Vurmak istediğin ${n} kareye dokun${bos.length ? '. Savaş topun ayrı' : ''}`) : n > 0 ? `${n} topun daha var, istediğine at` : bos.length ? `Kalan top yalnız ${kime} gider` : 'Hazırsan ateş et!');
    };
    const yakin = (no, k) => { o.yakinlas(no, k); ciz(); }; o.rakipTik = no => { ses.dugme(); yakin(no); };
    o.gez(p => {
      const k = dunya.kareBul(p); if (k === undefined) return; const no = d.sahip[k]; if (o.kucuk) { ses.dugme(); yakin(rakip(no) ? no : -1, k); return; } if (no < 0) return;
      if (no === ben) { ses.geri(); ipucu('Burası senin denizin'); return; } if (d.oyuncu[no].elendi) { ses.geri(); ipucu(`${d.oyuncu[no].ad} çoktan battı`); return; } if (d.muttefik(ben, no)) { ses.geri(); ipucu(`${d.oyuncu[no].ad} müttefikin, ona ateş edemezsin`); return; }
      if (dunya.acik[k]) { ses.geri(); ipucu(dunya.acik[k] !== 'i' ? 'Bu kare zaten vuruldu' : dunya.yakin[k] ? 'Ünlem: bitişiğindeki karelerden birinde gemi var' : 'Bitişiğindeki kareler boş, buralara atma'); return; }
      if (secili.includes(k)) { secili = secili.filter(x => x !== k); ses.geri(); } else if (harcanan(secili) >= hak && savastopu().length && !savastopu().some(r => r.no === no)) { ses.geri(); ipucu(`Kalan top yalnız ${savastopu().map(r => ek(r.ad, 'e')).join(' ve ')} gider: savaştasınız`); $('.savastop').classList.remove('salla'); void $('.savastop').offsetWidth; $('.savastop').classList.add('salla'); return; } else { ekle(k); ogrendi('hedef'); ses.sec(); if (dunya.yuzen.includes(k)) { ciz(); ipucu('Sandığın altında gemi yok, içinden sürpriz çıkar'); return; } } ciz();
    });
    for (const r of savasli) $('#st' + r.no).onclick = () => { ses.dugme(); yakin(r.no); };
    o.odaklan(-1); s.bak(dunya.kutu()); ciz();
    /* Öğreten el: ilk maçta hemen, sonrakilerde ancak uzun süre hiçbir kareye dokunulmazsa; bütün toplar yerleşince ateş düğmesini gösterir */
    const { renk } = d.oyuncu[ben], hedefi = [...d.sahip.keys()].filter(k => rakip(d.sahip[k]) && !dunya.acik[k]).sort((a, b) => Math.hypot(dunya.h.xy[a][0] - dunya.h.gen / 2, dunya.h.xy[a][1] - dunya.h.yuk / 2) - Math.hypot(dunya.h.xy[b][0] - dunya.h.gen / 2, dunya.h.xy[b][1] - dunya.h.yuk / 2))[0], goster = () => { if (!secili.length) return hedefi === undefined ? null : [this.nokta(hedefi)]; const b = $('#ates'), q = b && !b.disabled && hak - harcanan(secili) < 1 && !savastopu().length && b.getBoundingClientRect(); return q ? [[q.left + q.width / 2, q.top + q.height / 2]] : null; };
    if (!bilir('hedef') || !bilir('ates')) parmak('ates', goster, { renk, gecikme: .8 }); else parmak('durgun', goster, { renk, gecikme: 10, hep: true });
    /* Yanındaki ünlem gemimi ele veriyorsa kaydırma düğmesi parlar */
    const tehlike = !kayma && this.filo.gemiler.some(g => !g.vurulan.size && g.kare.some(k => dunya.h.komsu[k].some(q => d.sahip[q] === ben && dunya.yakin[q]))); if (tehlike) $('#kaydir').classList.add('parla');
    if (tehlike && !bilir('kaydir')) ipucu('Ünlem gemini ele veriyor. Bir topa kaydırabilirsin'); else if (dunya.yuzen.some(k => rakip(d.sahip[k])) && ilkKez('sandik')) ipucu('Yüzen sandığı vur, içinden sürpriz çıksın');
    const sonuc = await new Promise(r => {
      const bitir = () => { dur(); r({ atis: secili.map(k => ({ hedef: d.sahip[k], kare: k })), ...(kayma && { kaydir: { gemi: kayma.gemi, yon: kayma.yon } }) }); }, dur = sure($('#alt'), Math.max(6, (son - simdi()) / 1000), bitir, ses);
      $('#ates').onclick = () => { ogrendi('ates'); ses.sec(); bitir(); }; $('#uzak').onclick = () => { o.uzaklas(); ciz(); };
      $('#kaydir').onclick = async () => { ogrendi('kaydir'); parmakKapat(); ses.sec(); dur(); o.rakipTik = null; const v = kayma ? null : await this.kaydir(d); r(this.hamle(d, kayma ? hak + 1 : hak, { secili, kayma: v, son })); };
    });
    parmakKapat(); o.serbest(); dunya.savasYerle([]); dunya.vurgu = []; o.log(sonuc.atis.length ? 'Toplar hazır' : sonuc.kaydir ? 'Gemin kayacak' : 'Ateş etmedin'); return sonuc;
  }
  async kaydir(d) {
    const { o } = this, { dunya, s } = o, f = this.filo; dunya.isaret = []; dunya.vurgu = []; o.odaklan(-1); o.savasAlt(`<div class="sure"></div><div class="sira"><p class="esnek">Bir topuna karşılık bir gemini kaydır. Vurulmamış gemine dokun, yönünü seç.</p><div class="yonler">${['', 3, '', 2, '', 0, '', 1, ''].map(y => y === '' ? '<span></span>' : `<button type="button" data-y="${y}" disabled style="opacity:.35">${S('oyna', 3)}</button>`).join('')}</div></div>${D('vazgec', 'Vazgeç', { simge: 'geri' })}`); s.bak(dunya.kutu(this.no));
    $('#alt').querySelectorAll('[data-y]').forEach(b => { b.firstChild.style.transform = `rotate(${b.dataset.y * 90}deg)`; });
    return new Promise(r => {
      let g = null; const yonu = b => dunya.yatik ? YAN_YON[b.dataset.y] : +b.dataset.y, bit = v => { dur(); o.serbest(); dunya.sec = null; r(v); }, dur = sure($('#alt'), 15, () => bit(null), ses), ciz = () => { dunya.sec = f.gemiler.filter(x => !x.vurulan.size).flatMap(x => x.kare.map(k => ({ kare: k, renk: x === g ? '#fff1b8' : '#9affc8' }))); $('#alt').querySelectorAll('[data-y]').forEach(b => { const v = g && f.kayabilir(g, YON[yonu(b)], dunya.acik), olur = v && !v.some(k => dunya.yuzen.includes(k)); b.disabled = !olur; b.style.opacity = olur ? 1 : .35; b.onclick = () => { ses.dugme(); bit({ gemi: f.gemiler.indexOf(g), yon: yonu(b), kare: v }); }; }); };
      o.gez(p => { const k = dunya.kareBul(p), m = k !== undefined && f.dolu(k); if (m && !m.vurulan.size) { g = m; ses.sec(); ciz(); } else if (m) ses.yanlis(); }); $('#vazgec').onclick = () => { ses.geri(); bit(null); }; ciz();
    });
  }

  /* ---- diplomasi turu: önce ittifak, sonra gelen teklifler, en son savaş ilanı ---- */
  async ittifak(d) {
    const ben = this.no, b = d.ortak(ben); if (b >= 0) return this.sor(`<div class="pano kart dikey"><h2>${this.ad(b)} müttefikin</h2><p class="orta">${Bayrak(d.oyuncu[ben].renk, 3)} ${S('halka', 3)} ${Bayrak(d.oyuncu[b].renk, 3)}</p><div class="sure" style="margin:0"></div><p class="orta">İttifak sürsün mü?</p>${D('surer', 'Birlikte devam', { renk: 'yesil', simge: 'halka' })}${D('boz', 'İhanet et', { renk: 'kirmizi', simge: 'hancer' })}<p class="kucuk orta">İhanet edersen ona ateş edebilirsin, ama bir süre kimse sana güvenmez.</p></div>`, { surer: null, boz: { boz: true } }, 12, null);
    const L = d.oyuncu.filter(r => r.no !== ben && !r.elendi); if (!L.some(r => d.ortak(r.no) < 0)) { await this.bilgi('Teklif edecek kimse yok', 'Öteki kaptanlar çoktan birlik olmuş.'); return null; }
    const no = await this.kisiSec({ baslik: 'Kiminle birlik olacaksın?', metin: 'Müttefikler birbirine ateş etmez, her turdan önce baş başa plan yapar.', L: L.map(r => ({ no: r.no, kapali: d.ortak(r.no) >= 0, durum: d.ortak(r.no) >= 0 ? 'müttefiki var' : r.hain ? 'ihanet etmişti' : '' })), evet: ad => ad ? ek(ad, 'e') + ' teklif et' : 'Teklif et', hayir: 'Kimseye teklif etme', simge: 'halka' }); return no >= 0 ? { teklif: no } : null;
  }
  teklifSec(d, gelen) {
    ses.joker(); if (gelen.length > 1) return this.kisiSec({ baslik: 'Teklifler geldi', metin: 'Birini kabul et ya da hepsini geri çevir.', L: gelen.map(no => ({ no, durum: d.oyuncu[no].hain ? 'ihanet etmişti' : '' })), evet: ad => ad ? ek(ad, 'i') + ' kabul et' : 'Kabul et', hayir: 'Hepsini reddet', simge: 'halka' });
    const [no] = gelen; return this.sor(`<div class="pano kart dikey"><h2>${ek(this.ad(no), 'den')} teklif var</h2><p class="orta">${Bayrak(d.oyuncu[no].renk, 4)}</p><div class="sure" style="margin:0"></div><p class="orta">Seninle birlik olmak istiyor.${d.oyuncu[no].hain ? ' Ama az önce müttefikine ihanet etti.' : ''}</p>${D('kabul', 'Kabul et', { renk: 'yesil', simge: 'tik' })}${D('ret', 'Reddet', { renk: 'kirmizi', simge: 'carpi' })}</div>`, { kabul: no, ret: -1 }, 12, -1);
  }
  async savasIlan(d) {
    const ben = this.no, L = d.oyuncu.filter(r => r.no !== ben && !r.elendi && !d.muttefik(ben, r.no)); if (!L.length) return -1; ses.savasBoru();
    return this.kisiSec({ baslik: 'Kime savaş açıyorsun?', metin: 'Gelecek savaşta birer topunuz fazla olur. O top yalnız birbirinize atılır.', L: L.map(r => ({ no: r.no, durum: r.no === d.oyuncu[ben].sonVuran ? 'son sana ateş eden' : '' })), evet: ad => ad ? ek(ad, 'e') + ' savaş aç' : 'Savaş aç', hayir: 'Kimseye', renk: 'kirmizi', simge: 'kilic' });
  }

  /* ---- minigame, joker sandığı, hayalet ---- */
  async mini(tip, soru, canli) {
    const { o, no: ben } = this; if (!o.yaris) { o.miniFon(tip); o.yaris = new Yaris(o.d, MINI[tip].ad, '', ben); }
    const r = await miniOyna(tip, soru, { s: o.s, yaris: o.yaris, renk: o.d.oyuncu[ben].renk, bildir: v => canli.bildir(ben, v) }); if (o.iptal) return r; const rekor = isle(tip, soru, r.deger); o.miniBitti = true; ses.basla();
    kat.ac(`<div class="tahta kart dikey"><h2>Bitirdin!</h2><p class="dev orta">${MINI[tip].yaz(r.deger)}</p>${rekor ? '<p class="orta" style="color:var(--altin)">Yeni rekorun!</p>' : ''}<p class="orta kucuk">Ötekilerin bitirmesi bekleniyor</p></div>`, { perde: false }); await o.bekle(900); return r;
  }
  async jokerSec(uc, d = this.o.d) {
    const { o } = this, sandik = a => Resim('sandik' + a, () => C.sandik(a), 4, 'sandik'), k = kat.ac(`<div class="tahta kart dikey"><h2>Sandık senin!</h2><div class="sure" style="margin:0"></div><p class="orta" id="sandik">${sandik(0)}</p><p class="orta kucuk" id="jbilgi">6 kredin doldu, bir ödül seç.${d.oyuncu[this.no].kredi ? ` Artan ${d.oyuncu[this.no].kredi} kredin sonraya kaldı.` : ''}${this.jokerler.length >= EN_COK_JOKER ? ` Elin dolu, ${JOKER[this.jokerler[0]].ad} gidecek.` : ''}</p><div class="uclu" id="uc" style="visibility:hidden">${uc.map((j, i) => `<button type="button" class="d secenek" id="j${i}" aria-pressed="false">${S(j, 3)}<span>${JOKER[j].ad}</span></button>`).join('')}</div>${D('al', 'Bunu al', { renk: 'yesil', simge: 'tik', ek: 'disabled' })}</div>`);
    await o.bekle(300); k.querySelector('#sandik').innerHTML = sandik(1); ses.davul(); await o.bekle(200); k.querySelector('#sandik').innerHTML = sandik(2); ses.sandik(); k.querySelector('#uc').style.visibility = '';
    const i = await new Promise(r => { let v = -1; const dur = sure(k, 15, () => r(Math.max(0, v)), ses), bit = () => { dur(); ses.joker(); r(v); }; uc.forEach((j, i) => { k.querySelector('#j' + i).onclick = () => { v = i; ses.sec(); o.hakem.bakis(this.no, 'odul', i); k.querySelectorAll('.secenek').forEach((b, q) => b.setAttribute('aria-pressed', q === i)); k.querySelector('#jbilgi').innerHTML = `${JOKER[j].acik}<br>${JOKER[j].an}.`; k.querySelector('#al').disabled = false; }; }); k.querySelector('#al').onclick = bit; });
    const j = uc[i]; let m = 'Savaş turu başlarken kullanabilirsin.'; const bos = j === 'gemi' ? [...this.filo.deniz].filter(q => !d.acik[q] && !this.filo.dolu(q)) : []; if (j === 'gemi') m = bos.length ? 'Kimse ateş etmeden yerini sen seç.' : 'Denizinde boş yer kalmamış.'; if (j === 'tamir') m = 'Yaralı gemin onarılıyor, vurulan yerleri yeniden kapanacak.'; kat.ac(`<div class="tahta kart dikey"><h2>${JOKER[j].ad}</h2><p class="orta kazanc">${S(j, 7)}</p><p class="orta">${m}</p></div>`); await o.bekle(950); if (o.iptal) return { i }; if (bos.length) o.hakem.bakis(this.no, 'gemi', i); return bos.length ? { i, kare: await this.gemiKoy(bos) } : (kat.kapat(), { i });
  }
  /* Ekstra gemi: ödül seçilir seçilmez, kimse ateş etmeden kendi denizinde istenen boş kareye konur. */
  async gemiKoy(bos) {
    const { o } = this, { dunya, s } = o; await s.iris(false); if (o.iptal) return undefined; kat.kapat(); o.harita(''); this.konuyor = true; o.savasAlt(`<div class="sure"></div><p class="orta" id="ipucu">Yeni gemini koyacağın kareye dokun</p><div class="sira">${D('rasgele', 'Rastgele', { simge: 'zar', sinif: 'esnek' })}${D('koy', 'Buraya koy', { renk: 'yesil', simge: 'tik', sinif: 'esnek', ek: 'disabled' })}</div>`); s.bak(dunya.kutu(this.no), { sure: 0 });
    let k = -1; const d_ = o.d, { xy } = dunya.h, ciz = () => { dunya.sec = bos.filter(q => q !== k).map(kare => ({ kare, renk: '#9affc8' })); dunya.aday = k < 0 ? null : { boy: 1, no: -1, kare: [k], dikey: true, vurulan: new Set() }; if (k >= 0) { $('#koy').disabled = false; $('#ipucu').textContent = dunya.h.komsu[k].some(q => d_.sahip[q] === this.no && dunya.acik[q] === 'i') ? 'Dikkat: açık karenin yanı, ünlem gemini ele verir' : 'Yerini kimse görmez. Başka kareye dokunup değiştirebilirsin'; } }, koy = q => { k = q; ses.su(); dunya.olay.push({ tur: 'su', x: xy[q][0], y: xy[q][1], t0: s.t }); ciz(); }; ciz(); s.iris(true);
    o.gez(p => { const X = (p.x + s.kx) / T - .5, Y = (p.y + s.ky) / T - .5, L = bos.map(q => [Math.hypot(xy[q][0] - X, xy[q][1] - Y), q]).sort((a, b) => a[0] - b[0]); if (L[0][0] < 1.3) koy(L[0][1]); else ses.geri(); });
    await new Promise(r => { const dur = sure($('#alt'), 15, r, ses); $('#rasgele').onclick = () => koy(this.rnd.sec(bos)); $('#koy').onclick = () => { ses.muhur(); dur(); r(); }; }); if (k < 0) koy(this.rnd.sec(bos)); o.serbest(); dunya.sec = null; this.konuyor = false; o.log('Yeni gemin saklandı'); await o.bekle(450); return k;
  }
  async miniSec(L) { const { o } = this; if (o.ara.konu !== 'oyun') await o.o_oyun_sec({ kim: this.no, L }); return o.ara.ilanSec(L); }
  async hayalet(d) {
    await this.o.gir('hayalet', 'Hayaletin gücü', '6 kredin doldu, savaşa karışabilirsin', 1.6); const L = d.oyuncu.filter(r => !r.elendi); return this.sor(`<div class="tahta kart dikey"><h2>Kime dokunacaksın?</h2><div class="sure" style="margin:0"></div><p class="orta kucuk">Birine gelecek tur bir atış ver ya da bir atışını al.</p><div class="satirlar">${L.map(r => `<div class="satir">${Bayrak(r.renk)}<span class="esnek">${kac(r.ad)}</span>${D('l' + r.no, '−1', { renk: 'kirmizi', simge: 'gulle' })}${D('d' + r.no, '+1', { renk: 'yesil', simge: 'gulle' })}</div>`).join('')}</div></div>`, Object.fromEntries(L.flatMap(r => [['l' + r.no, { kime: r.no, tip: 'lanet' }], ['d' + r.no, { kime: r.no, tip: 'destek' }]])), 12, { kime: L[0].no, tip: 'destek' });
  }
  tabanca(du) { const { o } = this; return (o.tabancaEkrani || o.tabancaKur(du)).sec(du); }
  nisan(du) { return this.o.duelloEkrani.nisan(du); }
  ruzgar(du) { return this.o.duelloEkrani.ruzgar(du); }
}
