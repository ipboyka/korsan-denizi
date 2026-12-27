/* Bir oyunun ekrandaki hâli: hakemi kurar, yaydığı olayları gösterir. ben: bu cihazdaki oyuncunun numarası.
   Botlara karşı oyunla çok oyunculu arasındaki tek fark soru kanalı (kanal.js, ag/oda-kanal.js) ve kaptan listesidir; ekran aynıdır. */
import { $, S, Bayrak, Sembol, Mektup, Resim, D, kat, sec, bant, giris, girisKapat, sureleriKapat, kac } from './el.js';
import * as C from './cizimler.js';
import * as G from './cizimler-giris.js';
import { RENK } from './piksel.js';
import { rastgele, karma, ek, bosta, zamanla, birakZaman } from './araclar.js';
import { haritaOku } from './harita.js';
import { HARITALAR } from './harita-veri.js';
import { Hakem, ODUL, krediler, turdaAtis } from './hakem.js';
import { CALMA } from './kapma.js';
import { GERI_SAYIM } from './kapma-yurut.js';
import { Bot, BOT_ADI } from './bot.js';
import { Insan, JOKER } from './insan.js';
import { Dunya } from './dunya.js';
import { MINI } from './mini-kural.js';
import { DuelloEkrani } from './duello.js';
import { canlar } from './duello-kural.js';
import { TabancaEkrani } from './mini/tabanca.js';
import { Giris } from './mini/giris.js';
import { gosteriBagla, gosteriKart } from './mini/gosteri.js';
import { ilkKez, parmak, parmakKapat } from './ogren.js';
import { Ozet, unvanlar } from './ozet.js';
import { Ara, BEKLEYIS, elKart } from './ara.js';
import { YakinPlan, yakinHazirla, havaTuru } from './yakin.js';
import { Sahne3, CESIT } from './sahne3.js';
import { Sohbet, YerelDepo, ozelKanal } from './sohbet.js';
import { YerelKanal } from './kanal.js';
import { Yaris } from './yaris.js';
import { Tepkiler, GUL, ALAY, BRAVO, SAS, KIZ, AGLA } from './tepki.js';
import { seviye } from './gecmis.js';
import { ses } from './ses.js';
const CIP = { i: ['iska', 'Iska'], v: ['isabet', 'İsabet'], k: ['seker', 'Kalkan'], b: ['batti', 'Battı'] }, DUR = new Promise(() => {}), CANLI = new Set(['bekleyen', 'ilerleme', 'bakis', 'isaret', 'mini-bitiren', 'tepki']), SEN = { e: 'sana', i: 'seni', in: 'senin', den: 'senden', le: 'seninle' };
/* Botlara karşı oyunun kaptanları: sen 0. koltuktasın, ötekiler kalan renklerden */
export const yerelOyuncular = ({ n, renk, ad, oto }, tohum) => [renk, ...rastgele(tohum).karistir(RENK.map((_, i) => i).filter(i => i !== renk)).slice(0, n - 1)].map((q, no) => ({ renk: q, ad: no ? BOT_ADI[q] : ad, bot: !!no || !!oto }));
export class Oyun {
  /* secim: { oyuncular: [{ ad, renk, bot, uid }], ben, tohum, zorluk, boy, kanal, sohbet, tempo, oto } */
  constructor(sahne, secim) {
    this.s = sahne; this.secim = secim; this.tempo = secim.tempo || 1; this.odak = -1; const { oyuncular, tohum, ben = 0 } = secim, n = oyuncular.length; this.ben = ben; this.tohum = tohum; this.insan = new Insan(this); this.kimlik = oyuncular.map((o, no) => o.uid || (no === ben && !o.bot ? 'ben' : 'bot' + no));
    const kanal = this.kanal = secim.kanal || new YerelKanal(); kanal.ben = ben;
    this.hakem = new Hakem({ harita: haritaOku(rastgele(karma(tohum, 'harita')).sec(HARITALAR[n])), tohum, seviye, kanal, ayar: { atis: turdaAtis(n, secim.boy) }, yay: o => this.yay(o), bekle: ms => this.bekle(ms), oyuncular: oyuncular.map((o, no) => ({ ...o, bot: !!o.bot, kaptan: no === ben && !secim.oto ? this.insan : new Bot(no, secim.zorluk || 'orta', rastgele(tohum * 31 + no)) })) });
    const d = this.d = this.hakem.d; this.dunya = new Dunya(sahne, d, ben, this.genis); this.bat = Array(n).fill(0); this.uc = new Sahne3(sahne); this.ara = new Ara(this); this.tepki = new Tepkiler(this); this.ozet = new Ozet(this); this.olaySay = {}; this.filmSay = 0; this.sessiz = false; sahne.dokun = {};
    this.sohbet = secim.sohbet || new Sohbet({ kisiler: () => [], ben: this.kimlik[ben], depo: new YerelDepo(secim.eskiSohbet, secim.sohbetSakla) }); Object.assign(this.sohbet, { kisiler: () => d.oyuncu.map(o => ({ id: this.kimlik[o.no], ad: o.ad, renk: o.renk, bot: o.bot })), ortak: () => { const o = d.ortak(ben); return o < 0 ? null : this.kimlik[o]; }, giden: m => this.soylendi(m) });
    this.hakem.mesaj = (no, hedef, metin) => { if (!this.iptal) this.sohbet.depo.gonder({ kanal: typeof hedef === 'number' ? ozelKanal(this.kimlik[no], this.kimlik[hedef]) : hedef, kim: this.kimlik[no], metin }); };
  }
  oyna() {
    this.s.ciz = (g, t) => this.dunya.ciz(g, t); this.boyutDegisti = this.s.degisti = () => { if (this.filmde) return this.filmde.olc(); if (this.ucte) return this.uc.olc(); if (this.dunya.yonel(this.genis)) this.s.son = this.dunya.kutu(); this.yan(this.yanda); this.yaris?.olc(); this.boslukOlc(); this.s.yeniden(); };
    return this.hakem.oyna();
  }
  cik() { this.birak?.(); this.iptal = true; this.tepki.kapat(); parmakKapat(); birakZaman(this.bekT); this.ara.kapat(); sureleriKapat(); this.yaris?.kapat(); this.filmde?.kapat(); this.filmde = null; this.tabancaEkrani?.kapat(); this.tabancaEkrani = null; this.giris = null; this.ucte = false; this.yan(false); document.body.classList.remove('sohbetsiz'); this.s.perde = null; this.s.dokun = {}; this.s.ciz = null; this.s.degisti = null; this.s.izle = null; for (const q of ['#ust', '#alt', '#bant', '#balonlar', '#sohbet', '#yazilar', '#bekleyen', '#tepkiler']) $(q).innerHTML = ''; $('#sohbet').className = ''; girisKapat(); kat.kapat(); }
  bekle(ms) { return this.kanal.geride ? Promise.resolve() : new Promise(r => zamanla(() => { if (!this.iptal) r(); }, ms / this.tempo)); }
  /* Defterde okunmamış cevap varken (yarım maça dönüş, odaya geri giriş) hiçbir şey gösterilmez; yetişince ekran bugünkü duruma kurulur. */
  async yay(o) { if (this.iptal) return DUR; this.ozet.olay(o); if (this.kanal.geride) { this.sessiz = true; return; } if (this.sessiz) this.canlan(); if (this.ara.konu?.startsWith('bekle') && !CANLI.has(o.tip)) this.ara.kapat(); await this['o_' + o.tip.replace(/-/g, '_')]?.(o); return this.iptal ? DUR : undefined; }
  canlan() { this.sessiz = false; const { d, hakem } = this; this.bat = d.oyuncu.map(o => o.batan.length); this.dunya.eslesin(hakem.gz[this.ben].filo); this.dunya.kubbe = d.kalkan.slice(); this.ara.kapat(); bosta(yakinHazirla(d.oyuncu.map(o => o.renk))); if (d.asama === 'duello') { this.yan(false); this.konusma(false); $('#ust').innerHTML = $('#alt').innerHTML = ''; ses.muzik('duello'); this.duelloEkrani = new DuelloEkrani(this, hakem.du); } else if (d.asama !== 'kapma') { this.harita('Kaldığın yerden devam'); ses.muzik(d.asama === 'savas' ? 'savas' : 'sakin'); } this.dondu?.(); }
  ad(no) { return no === this.ben ? 'Sen' : kac(this.d.oyuncu[no].ad); }
  /* "A, B ve C" */
  adlar(L) { const A = L.map(no => this.ad(no)); return A.length > 1 ? A.slice(0, -1).join(', ') + ' ve ' + A[A.length - 1] : A[0] || ''; }
  /* Ekli ad: hal(2, 'e') → "Barut Bey’e" ya da "sana" */
  hal(no, tur) { return no === this.ben ? SEN[tur] : kac(ek(this.d.oyuncu[no].ad, tur)); }
  gir(sembol, baslik, alt, sn = 2.4, acik = false) { ses.sembol(); return giris(sembol, baslik, { alt, sure: sn * 1000 / this.tempo, acik }).then(() => this.iptal ? DUR : undefined); }
  /* Kendi yazdığım mesaj botlara ulaşır: genelse hepsi, özelse o bot, gruptaysa gruptakiler duyar. */
  soylendi({ kanal, metin }) { const { d, hakem, ben } = this, t = kanal === 'genel' ? 'genel' : kanal[0] === 'g' ? 'grup' : 'ozel', L = t === 'genel' ? this.kimlik : t === 'grup' ? this.sohbet.grup[kanal]?.uye || [] : [this.sohbet.oteki(kanal)]; for (const o of d.oyuncu) if (o.bot && o.no !== ben && L.includes(this.kimlik[o.no])) hakem.kaptan[o.no].duydu(d, { kim: ben, tur: t, donus: t === 'ozel' ? ben : kanal, kac: L.length, metin }, hakem); }
  /* Geniş ekranda paneller yanlara geçer, harita bütün yüksekliği kullanır. */
  get genis() { return innerWidth >= 1000 && innerWidth > innerHeight * 1.3; }
  yan(acik) { this.yanda = acik; document.body.classList.toggle('yan', acik && this.genis); }
  boslukOlc() { const u = $('#ust'), a = $('#alt'); this.s.bosluk = document.body.classList.contains('yan') ? { ust: 6, alt: 6, sol: u.offsetWidth, sag: a.firstChild ? a.offsetWidth + 8 : 8 } : { ust: u.offsetHeight + 6, alt: a.offsetHeight + 4, sol: 0, sag: 0 }; }
  odaklan(no) { this.odak = no; this.ustCiz(); }
  /* Haritada dokunma: kısa dokunuş tik(p), tek parmak gezdirir, iki parmak (bilgisayarda tekerlek) büyütüp küçültür. */
  gez(tik) {
    const { s, dunya } = this; let b = null, z = null, ham = 0; const gezdir = p => { if (!b) return; if (!b.k && Math.hypot(p.cx - b.cx, p.cy - b.cy) < 9) return; if (!b.k) Object.assign(b, p, { k: true }); s.kaydir(b.kx + b.x - p.x, b.ky + b.y - p.y, dunya.kutu()); this.gezildi(); };
    return s.dokun = {
      bas: p => { b = { ...p, kx: s.kx, ky: s.ky, k: !!p.surdur }; }, surukle: gezdir, birak: p => { if (b && !b.k && !p.iptal) tik(p); b = null; },
      kistir: q => { if (q.bas) { const o = s.dpr / s.k; b = null; z = { k: s.k, u: q.u, x: q.cx * o + s.kx, y: q.cy * o + s.ky }; } else if (z) { s.yakinlastir(z.k * q.u / z.u, z.x, z.y, q.cx, q.cy, dunya.kutu()); requestAnimationFrame(() => this.gezildi()); } },
      tekerlek: (p, oran) => { if (Math.abs(ham - s.k) > .3) ham = s.k; ham = Math.max(1, ham * oran); s.yakinlastir(ham, p.x + s.kx, p.y + s.ky, p.cx, p.cy, dunya.kutu()); requestAnimationFrame(() => this.gezildi()); }
    };
  }
  /* Soru yokken de (beklerken, izlerken) harita gezilir, rakip kartına dokununca onun denizi açılır. */
  serbest() { this.gez(() => {}); this.rakipTik = no => { ses.dugme(); this.yakinlas(no); }; this.gezildi(); }
  get tamGorunum() { return this.s.k <= this.s.sigan(this.dunya.kutu()) + .01; }
  /* Pusula düğmesi yalnız harita yakınlaşmışken durur */
  gezildi() { const e = $('#uzak'); if (e && !this.iptal) e.style.display = this.tamGorunum ? 'none' : ''; }
  uzaklas() { ses.geri(); this.odaklan(-1); this.s.bak(this.dunya.kutu()); this.gezildi(); }
  get kucuk() { return this.s.k * C.T / this.s.dpr < (matchMedia('(pointer: fine)').matches ? 22 : 34); }      // kareler parmağa küçük geliyor mu
  yakinlas(no, kare) { this.odaklan(no); this.s.bak(this.dunya.yakinKutu(no, kare)); this.gezildi(); }
  konusma(acik) { document.body.classList.toggle('sohbetsiz', !acik); }  // sohbet düğmesi: minigame, film ve düelloda gizli
  /* Harita ekranına dönüş */
  harita(yazi = '', sure = 0) { this.ucte = false; this.giris = null; $('#yazilar').replaceChildren(); this.yan(true); this.konusma(true); this.odak = -1; this.ustCiz(); this.s.degisti = this.boyutDegisti; this.s.ciz = (g, t) => this.dunya.ciz(g, t); this.log(yazi); this.s.bak(this.dunya.kutu(), { sure }); this.serbest(); }

  /* Oyuna ait sahne (mini/giris.js): minigame'in açıklama kartı, eşleşmeleri ve sonuç listesi haritanın değil bunun üstünde durur. */
  girisKur(tip) { const { d, ben } = this, du = this.hakem.du?.kisi, rakip = du?.includes(ben) ? du.find(no => no !== ben) : d.oyuncu.find(o => o.no !== ben)?.no ?? 1; return this.giris = new Giris(this.s, tip, { renk: d.oyuncu[du && !du.includes(ben) ? du[0] : ben].renk, rakip: d.oyuncu[du && !du.includes(ben) ? du[1] : rakip].renk }); }
  miniFon(mini) { parmakKapat(); this.ucte = false; this.odak = -1; this.yan(false); this.konusma(false); $('#ust').innerHTML = $('#alt').innerHTML = ''; $('#yazilar').replaceChildren(); this.s.dokun = {}; this.rakipTik = null; if (this.giris?.tip !== mini) this.girisKur(mini); this.giris.fon(); }
  pip(no) { const o = this.d.oyuncu[no], n = Math.max(5, o.gemi); return `<span class="pip" style="--r:#${RENK[o.renk].ana}">${Array.from({ length: n }, (_, i) => `<i class="${i < n - this.bat[no] ? '' : 'b'}"></i>`).join('')}</span>`; }
  ustCiz() {                                                          // rakip kartları
    const { d, ben } = this, L = d.oyuncu.filter(o => o.no !== ben), genis = L.length < 4, el = no => this.hakem.gz[no].jokerler, elvar = L.some(o => el(o.no).length), guc = o => o.gemi - this.bat[o.no], sag = d.oyuncu.filter(o => !o.elendi), en = Math.max(...sag.map(guc)), tek = sag.filter(o => guc(o) === en).length === 1;
    $('#ust').innerHTML = `<div class="rakipler">${L.map(o => `<button type="button" class="rakip plaka ${o.no === this.odak ? 'sec' : ''} ${this.bat[o.no] >= o.gemi || (o.elendi && this.bat[o.no] >= 5) ? 'olu' : ''} ${this.kopuk?.has(o.no) ? 'kopuk' : ''} ${d.savasta(ben, o.no) && !o.elendi && !d.muttefik(ben, o.no) ? 'savasta' : ''}" data-no="${o.no}">${Bayrak(o.renk, genis ? 2 : 1)}${genis ? `<b>${kac(o.ad)}</b>` : ''}${this.pip(o.no)}${elvar ? `<span class="elde">${el(o.no).map(j => S(j, 1)).join('')}</span>` : ''}${this.dunya.kubbe.includes(o.no) ? S('kalkan', 1, 'rozet alt') : ''}${d.muttefik(ben, o.no) ? S('halka', genis ? 2 : 1, 'rozet') : d.savasta(ben, o.no) ? S('kilic', genis ? 2 : 1, 'rozet') : ''}${tek && guc(o) === en && !o.elendi ? S('tac', genis ? 2 : 1, 'rozet sol') : ''}</button>`).join('')}</div>`;
    $('#ust').querySelectorAll('.rakip').forEach(b => { b.onclick = () => this.rakipTik?.(+b.dataset.no); }); this.halYaz();
  }
  /* Rakip kartının köşesi: kararını veren tik, düşünen üç nokta alır */
  halYaz() { const b = this.bek; document.querySelectorAll('#ust .rakip[data-no]').forEach(e => { const no = +e.dataset.no; e.querySelector('.hal')?.remove(); if (!b || !b.hepsi.includes(no) || !/^(hamle|plan)$/.test(b.konu)) return; const i = document.createElement('i'); i.className = 'hal'; i.innerHTML = b.kalan.includes(no) ? '<i class="nokta"></i>' : S('tik', 1); e.append(i); }); }
  savasAlt(html) { $('#alt').innerHTML = `<div class="pano savas-alt dikey">${html}</div>`; this.boslukOlc(); }
  log(html) { const o = this.d.oyuncu[this.ben]; this.savasAlt(`<div class="sira" style="min-height:64px">${Bayrak(o.renk)}<span class="dikey" style="gap:7px">${this.pip(this.ben)}${this.kese(o.kredi)}</span><p class="esnek">${html}</p>${D('uzak', '', { simge: 'pusula', ek: 'aria-label="Bütün harita" style="display:none"' })}</div>`); $('#uzak').onclick = () => this.uzaklas(); this.gezildi(); }
  /* Kredi kesesi: altısı dolunca ödül */
  kese(n) { return `<span class="kese">${Array.from({ length: ODUL }, (_, i) => S('kredi', 1, i < n ? '' : 'bos')).join('')}</span>`; }
  /* Cevabı beklenen kaptanlar. Uzayan sorularda (ara.js › BEKLEYIS) kendi sahnesi açılır; ödül, joker ve oyun seçiminin ekranı ayrıdır (o_odul_basla …). */
  o_bekleyen({ konu, kalan, hepsi }) {
    const { ben, ara } = this, B = BEKLEYIS[konu], ad = 'bekle-' + konu, e = $('#bekleyen'), benim = kalan.includes(ben); birakZaman(this.bekT); this.bek = kalan.length ? { konu, kalan, hepsi } : null; this.halYaz();
    if (B) { e.innerHTML = ''; if (!kalan.length || benim) return; if (ara.konu === ad) { for (const no of hepsi) if (!kalan.includes(no) && !ara.yazildi.has(no)) { ara.yazildi.add(no); ara.karar(no, B[3], { sesi: 'tetik' }); } return; } this.bekT = zamanla(() => { if (this.iptal || this.bek?.konu !== konu) return; const { kalan } = this.bek; ara.yazildi = new Set(); ara.ac(ad, { sahne: B[0], baslik: B[1], kisiler: hepsi.filter(no => no !== ben).map(no => ({ no, durum: B[2] })), sohbet: true }); for (const no of hepsi) if (no !== ben && !kalan.includes(no)) { ara.yazildi.add(no); ara.karar(no, B[3], { sesi: 'tetik' }); } }, 650 / this.tempo); return; }
    if (!kalan.length || benim || /^(mini|kapma|tabanca|joker|hayalet)/.test(konu)) { e.innerHTML = ''; return; } this.bekleGoster(kalan);
  }
  bekleGoster(kalan) { birakZaman(this.bekT); const e = $('#bekleyen'); if (!kalan.length) { e.innerHTML = ''; return; } const ciz = () => { if (!this.iptal) e.innerHTML = `<div class="plaka">${kalan.slice(0, 5).map(no => Bayrak(this.d.oyuncu[no].renk, 1)).join('')}<span>${kalan.length === 1 ? this.ad(kalan[0]) + ' bekleniyor' : 'Kaptanlar bekleniyor'}</span></div>`; }; if (e.innerHTML) ciz(); else this.bekT = zamanla(ciz, 700); }

  /* SIRALAMA: ilk üç 3B kürsüde sırayla yerini alır. L: birinciden sonuncuya { no, yazi }. kart: maç sonundaki gibi, önce ilk üçün dışındakiler tabloda sondan başa açılır, sonunda sıralama kartı kalır. Minigame'de ikisi de yoktur, herkes kredi tablosunda görünür. */
  satirAc(e, x, sira) { const { d, ben } = this; e.className = `satir gel ${x.no === ben ? 'ben' : ''} ${sira === 1 ? 'birinci' : ''}`; e.innerHTML = `<span class="no">${sira === 1 ? S('tac') : sira}</span>${Bayrak(d.oyuncu[x.no].renk)}<span class="esnek">${this.ad(x.no)}${d.oyuncu[x.no].elendi ? ' ' + S('hayalet', 1) : ''}</span><span class="deger">${x.yazi || ''}</span>`; }
  async siralama(baslik, L, { hiz = 1.15, kart = true, son = true } = {}) {
    const { d, s, ben } = this, alt = L.slice(3), bas = L.slice(0, 3); this.siraNo = (this.siraNo || 0) + 1;
    if (alt.length && kart) {
      const cok = alt.length > 2, k = kat.ac(`<div class="pano kart"><h2>${baslik}</h2><div class="satirlar">${alt.map((_, i) => `<div class="satir kapali" id="s${i}"><span class="no">${i + 4}</span><span class="esnek">. . .</span></div>`).join('')}</div><p class="orta" id="merak">Sonuçlar geliyor…</p></div>`); await this.bekle(500);
      for (let i = alt.length - 1; i >= 0; i--) { ses.trampet(cok ? .3 : .5); await this.bekle(cok ? 300 : 520); this.satirAc(k.querySelector('#s' + i), alt[i], i + 4); ses.davul(); await this.bekle(cok ? 360 : 560); } k.querySelector('#merak').textContent = 'İlk üç kürsüye çıkıyor!'; ses.trampet(.8); await this.bekle(850);
    }
    await this.ucAc(baslik); const r = rastgele(karma(this.tohum, 'kursu', d.tur, this.siraNo)), yer = $('#yazilar');
    await this.uc.kursu(bas.map(x => ({ renk: d.oyuncu[x.no].renk })), r, i => { const x = bas[i - 1], e = document.createElement('div'); yer.querySelector('.kursu-ad')?.remove(); e.className = 'kursu-ad'; e.innerHTML = `<div class="plaka">${i === 1 ? S('tac') : `<span class="buyuk">${i}.</span>`}${Bayrak(d.oyuncu[x.no].renk)}<span class="esnek">${this.ad(x.no)}</span><span class="deger">${x.yazi || ''}</span></div>`; yer.append(e); if (i === 1 && x.no === ben) zamanla(() => ses.kazan(), 300); }, { hiz }); if (this.iptal) return DUR;
    yer.querySelector('.kursu-ad')?.remove(); if (!kart || !son) return; const k = kat.ac(`<div class="pano kart altta"><div class="satirlar">${bas.map((_, i) => `<div class="satir" id="s${i}"></div>`).join('')}</div><div id="ek" class="dikey"></div></div>`, { perde: false }); bas.forEach((x, i) => { this.satirAc(k.querySelector('#s' + i), x, i + 1); }); return k;
  }
  /* 3B sahneye geçiş: perde kapanır, yazılar temizlenir, sahne kurulunca açılır */
  async ucAc(baslik = '') { parmakKapat(); const { s } = this; await s.iris(false); if (this.iptal) return DUR; kat.kapat(); this.ucte = true; this.yan(false); this.konusma(false); $('#yazilar').replaceChildren(); $('#alt').innerHTML = ''; $('#ust').innerHTML = baslik ? `<div class="plaka film-ust"><p class="orta">${baslik}</p></div>` : ''; s.degisti = () => this.uc.olc(); s.iris(true, { sure: .4 }); }
  /* İttifak, savaş ilanı, ihanet: herkesin gördüğü kısa 3B sahne. Aynı oyunda çeşitler bitmeden tekrarlanmaz. */
  async olay(tur, a, b, ust, alt, hiz = 1) {
    const { d } = this, say = this.olaySay[tur] = (this.olaySay[tur] || 0) + 1, L = rastgele(karma(this.tohum, 'cesit', tur)).karistir(CESIT[tur]); await this.ucAc(); const e = document.createElement('div'); e.className = 'olay-yazi'; e.innerHTML = `<div class="sira">${Bayrak(d.oyuncu[a].renk)}${S({ ittifak: 'halka', savas: 'kilic', ihanet: 'hancer' }[tur])}${Bayrak(d.oyuncu[b].renk)}</div><p class="golgeli">${ust}</p><p class="dev golgeli">${alt}</p>`;
    const z = zamanla(() => { if (!this.iptal) $('#yazilar').append(e); }, 1100 / hiz / this.tempo); await this.uc.olay(tur, d.oyuncu[a].renk, d.oyuncu[b].renk, rastgele(karma(this.tohum, tur, say)), L[(say - 1) % L.length], { hiz }); birakZaman(z); if (this.iptal) return DUR;
  }
  async ucBitir(yazi) { await this.s.iris(false); if (this.iptal) return DUR; if (this.d.asama === 'diplomasi') this.masaFon(); else this.harita(yazi); await this.s.iris(true); }
  /* Diplomasi boyunca arkada harita değil mektup masası durur; sohbet açık kalır. */
  masaFon() { this.ara.kapat(); this.miniFon('ara-mektup'); this.konusma(true); this.yan(true); this.ustCiz(); }

  /* ---- deniz kapma ---- */
  async o_kapma_basla() {
    const { d, dunya, s, ben } = this; if (!this.kanal.gec?.('0.kapma')) { this.konusma(false); ses.muzik('mini'); $('#ust').innerHTML = $('#alt').innerHTML = ''; await this.girisKur('kapma').baslikli('Deniz Kapma', 'Denizini kap, gemilerini orada saklayacaksın', { hiz: this.tempo * .86 }); if (this.iptal) return; } this.giris = null; s.degisti = this.boyutDegisti; s.ciz = (g, t) => dunya.ciz(g, t); this.yan(true); this.konusma(false); ses.muzik('mini'); dunya.kapma = d.kapma.yer.map(k => ({ a: dunya.h.xy[k], b: dunya.h.xy[k], t0: 0, yon: 0 })); dunya.kirli = true;
    $('#ust').innerHTML = `<div class="rakipler">${d.oyuncu.map(o => `<div class="rakip plaka ${o.no === ben ? 'sec' : ''}">${Bayrak(o.renk, d.n < 5 ? 2 : 1)}<b class="${d.n < 7 ? 'buyuk' : ''}" id="kare${o.no}">${d.kapma.alan[o.no]}</b></div>`).join('')}</div><div class="sure dur" style="margin:6px 0 0"><i></i></div>`; $('#alt').innerHTML = '<div class="pano"><p class="orta">Kaydır, boş kareleri boya</p><p class="orta kucuk" style="margin-top:5px">Yanıp sönen rakip karesini de alabilirsin</p></div>'; dunya.kapmaHiz = this.hakem.ayar.kapmaHiz; this.boslukOlc(); s.bak(dunya.kutu(), { sure: 0, pay: 6 });
    this.birak = this.insan.yonDinle();
  }
  async o_kapma_say() { const { dunya, s } = this; if (!this.kanal.gec?.('0.kapma')) for (const m of ['3', '2', '1']) { if (this.iptal) return; ses.say(); const e = document.createElement('p'); e.className = 'gsay harita'; e.style.setProperty('--s', GERI_SAYIM / 3000 / this.tempo + 's'); e.textContent = m; $('#yazilar').append(e); await this.bekle(GERI_SAYIM / 3); e.remove(); } if (this.iptal) return; ses.basla(); $('#alt').innerHTML = ''; this.boslukOlc(); s.bak(dunya.kutu(), { sure: 200, pay: 6 }); bant('Yelken aç!', { sure: 700 }); { const b = this.ben, { renk } = this.d.oyuncu[b]; if (!this.secim.oto) parmak('kapma', () => { const o = dunya.kapma?.[b]; if (!o) return null; const [x, y] = s.ekrana((o.b[0] + .5) * C.T, (o.b[1] + .5) * C.T), [mx, my] = s.ekrana(dunya.h.gen * C.T / 2, dunya.h.yuk * C.T / 2), yatay = Math.abs(mx - x) > Math.abs(my - y); return [[x, y], yatay ? [x + Math.sign(mx - x) * 86, y] : [x, y + Math.sign(my - y) * 86]]; }, { renk, sure: 1.5, gecikme: .5 }); } $('#ust .sure').outerHTML = `<div class="sure" style="margin:6px 0 0"><i style="--s:${this.hakem.ayar.kapmaSure}s"></i></div>`; }
  alanYaz() { const { alan } = this.d.kapma, ben = alan[this.ben]; alan.forEach((a, p) => { const e = $('#kare' + p); if (!e) return; e.textContent = a; e.parentElement.classList.toggle('yanar', a - ben >= CALMA); }); }
  o_kapma_adim(o) { const { d, dunya, ben } = this; if (!dunya.kapma) return; dunya.kapmaAdim(o); if (o.kapilan.some(k => k.p === ben)) ses.kap(); if (o.kapilan.some(k => k.kimden === ben) || o.cevrilen.some(c => c.p !== ben && c.kareler.some(k => k.kimden === ben))) ses.calindi(); for (const { p, kareler } of o.cevrilen) { const n = kareler.length, [x, y] = kareler.reduce(([a, b], { k }) => [a + dunya.h.xy[k][0] / n, b + dunya.h.xy[k][1] / n], [0, 0]); dunya.yazi('+' + n, x, y, '#' + RENK[d.oyuncu[p].renk].acik); if (p === ben) { ses.fetih(n); ses.titre(30); } } this.alanYaz(); if (o.kalan < 5 && Math.abs(o.kalan % 1) < .01) ses.tik(); }
  o_kapma_duzelt() { this.dunya.kapmaDuzelt(); this.alanYaz(); }
  async o_kapma_bitti({ sira, eklenen }) {
    const { d, dunya, ben } = this; this.birak?.(); parmakKapat(); ses.davul(); dunya.kapma = null; dunya.kirli = true; ses.muzik(null); bosta(yakinHazirla(d.oyuncu.map(o => o.renk))); await bant('Süre doldu!', { sure: 900 / this.tempo }); if (this.iptal) return; $('#ust').innerHTML = $('#alt').innerHTML = '';
    const k = kat.ac(`<div class="pano kart altta paylas"><h2>Denizler paylaşıldı</h2><div class="satirlar">${sira.map((_, i) => `<div id="s${i}"></div>`).join('')}</div><div id="ek" class="dikey"></div></div>`, { perde: false }), e = k.querySelector('#ek'); sira.forEach((no, i) => { const r = k.querySelector('#s' + i); this.satirAc(r, { no, yazi: d.oyuncu[no].alan + ' kare' }, i + 1); r.style.animationDelay = i * 70 / this.tempo + 'ms'; }); ses.kazan(); e.innerHTML = `${eklenen.some(e => e.p === ben) ? `<p class="kucuk orta">Denizin küçük kalmıştı, ${d.kapma.enAz} kareye tamamlandı.</p>` : ''}${D('devam', 'Gemileri yerleştir', { renk: 'yesil' })}`; await Promise.race([sec(e, { devam: 1 }, ses), this.bekle(this.secim.oto ? 900 : 6000)]); kat.kapat(k);
  }
  o_yerlesim() { if (this.secim.oto) this.harita(); }
  async o_yerlesti() { this.dunya.filo = this.hakem.gz[this.ben].filo; const perde = !!this.giris; if (perde) { await this.s.iris(false); if (this.iptal) return; } this.harita('Herkes hazır', perde ? 0 : 260); if (perde) this.s.iris(true); ses.muzik('savas'); return this.bekle(350); }

  /* ---- müttefiklerin planı ---- */
  async o_plan({ ciftler }) {
    this.dunya.yuzen = this.d.yuzen.slice(); this.harita(); const c = ciftler.find(p => p.includes(this.ben)), { d } = this; if (c) { this.isaretCiz(); return this.gir('plan', 'Plan zamanı', `${this.ad(d.ortak(this.ben))} ile baş başasınız`, 1.6); }
    this.log(`${ciftler.map(([a, b]) => `${this.ad(a)} ile ${this.ad(b)}`).join(', ')} plan yapıyor`); await this.bekle(800);
  }
  o_isaret({ no }) { if (no === this.ben || this.d.ortak(this.ben) === no) { this.isaretCiz(); if (no !== this.ben) ses.muhur(); } }
  isaretCiz() { const { d, ben } = this, o = d.ortak(ben), A = d.plan[ben] || [], B = o >= 0 ? d.plan[o] || [] : []; this.dunya.plan = [...A.map(kare => ({ kare, renk: d.oyuncu[ben].renk, kay: B.includes(kare) ? -3 : 0 })), ...B.map(kare => ({ kare, renk: d.oyuncu[o].renk, kay: A.includes(kare) ? 3 : 0 }))]; }

  /* ---- savaş ---- */
  async o_tur({ tur }) { ses.muzik('savas'); Object.assign(this.dunya, { kubbe: [], aynali: [], yuzen: this.d.yuzen.slice() }); const olu = this.d.oyuncu[this.ben].elendi; this.harita(olu ? 'Hayaletsin, savaşı izliyorsun' : `${tur}. tur`); this.isaretCiz(); const S_ = olu ? [] : this.d.oyuncu.filter(o => !o.elendi && this.d.savasta(this.ben, o.no) && !this.d.muttefik(this.ben, o.no)), kim = S_.length > 2 ? S_.length + ' kaptan' : S_.map(o => kac(o.ad)).join(' ve '); await this.gir('savas', `${tur}. Tur`, olu ? 'Hayaletsin, savaşı izliyorsun' : S_.length ? `${kim} ile savaştasın. ${S_.length > 1 ? 'Her birine' : 'Ona'} özel bir topun daha var` : tur === 1 ? 'Savaş başlıyor!' : 'Toplar hazır, hedefini seç', S_.length ? 2.2 : 1.5); }
  /* Joker zamanı: jokeri olan karar verirken ötekiler onu masada görür; kimin ne kullandığı herkese açılır. */
  async o_joker_basla({ eller }) { this.joker = { eller, L: [] }; if (!(this.ben in eller)) await this.jokerAc(); }
  jokerAc() { const { eller, L } = this.joker, kim = Object.keys(eller).map(Number).filter(no => no !== this.ben), p = this.ara.ac('joker', { sahne: 'joker', baslik: 'Joker zamanı', alt: kim.length > 1 ? 'Kaptanlar ellerine bakıyor' : `${this.ad(kim[0])} eline bakıyor`, kisiler: kim.map(no => ({ no, orta: elKart(eller[no], kim.length), durum: 'Düşünüyor' })) }); for (const no of kim) p.then(() => { const k = this.ara.kutu.get(no); if (k) k.sec = eller[no].length; }); for (const x of L) this.jokerYaz(x); return p; }
  jokerYaz({ no, joker, hedef }) { if (no !== this.ben) this.ara.karar(no, joker === 'kesif' ? `<b>Keşif!</b> ${this.hal(hedef, 'in')} denizine` : joker === 'papagan' ? `<b>Papağan uçurdu!</b> ${this.hal(hedef, 'in')} denizine` : joker === 'ayna' ? '<b>Ayna tuttu!</b>' : joker === 'kalkan' ? '<b>Kalkan açtı!</b>' : joker === 'atis' ? '<b>+1 top kullandı!</b>' : 'Sonraya sakladı', { i: joker ? this.joker.eller[no].indexOf(joker) : -1, hal: joker ? 'sevin' : 'bekle', sesi: joker ? 'joker' : 'geri' }); }
  o_joker_secti(x) { this.joker?.L.push(x); if (!this.joker) return; if (x.no === this.ben) { if (Object.keys(this.joker.eller).length > 1) this.jokerAc(); } else if (this.ara.konu === 'joker') this.jokerYaz(x); }
  async o_joker_bitti({ L }) { const { ara, dunya } = this; if (ara.konu === 'joker') { await ara.sira; await ara.bekle(700); await this.s.iris(false); if (this.iptal) return; ara.kapat(); this.harita(''); this.s.iris(true); } dunya.kubbe = this.d.kalkan.slice(); dunya.aynali = this.d.ayna.slice(); this.ustCiz(); const yeni = t => L.filter(x => x.joker === t && x.no !== this.ben).map(x => x.no), k = yeni('kalkan'), a = yeni('ayna'); if (k.length || a.length) { ses.kalkan(); this.log([k.length && `${S('kalkan')} ${this.adlar(k)} bu tur kalkanlı: ilk vurduğun karesi korunur`, a.length && `${S('ayna')} ${this.adlar(a)} ayna tuttu: ilk top atana geri döner`].filter(Boolean).join('<br>')); await this.bekle(a.length && k.length ? 1500 : 900); } }
  /* Yüzen sandıktan çıkan kalkan, sonraki turun başında açılır */
  async o_hediye({ L }) { this.dunya.kubbe = L.slice(); this.ustCiz(); ses.kalkan(); this.log(`${S('kalkan')} Sandıktan çıkan kalkan: ${this.adlar(L)} bu tur korunuyor`); await this.bekle(900); }
  /* Papağan alanın üstünde uçar. Alanı herkes görür, bulduğu parçayı yalnız uçuran. */
  async o_papagan({ kim, hedef, kare, kareler, bulunan }) {
    const { dunya, s, ben, d } = this, benim = kim === ben; this.odaklan(d.n > 2 ? hedef : -1); s.bak(dunya.yakinKutu(hedef, kare, 7, 7)); this.log(`${S('papagan')} ${benim ? 'Papağanın uçuyor…' : hedef === ben ? `${this.ad(kim)} senin denizine papağan uçurdu!` : `${this.ad(kim)} ${this.hal(hedef, 'in')} denizine papağan uçurdu`}`); await this.bekle(350); dunya.tarama = { kareler, kare, t0: s.t, sure: 1.9 }; ses.papagan(); await this.bekle(1900);
    const [x, y] = dunya.h.xy[bulunan < 0 ? kare : bulunan]; if (benim) { if (bulunan >= 0) dunya.gorulen.add(bulunan); dunya.yazi(bulunan < 0 ? 'BOŞ' : 'GEMİ!', x, y, bulunan < 0 ? '#d9f4f2' : '#ffd54a'); ses[bulunan < 0 ? 'geri' : 'papagan'](); this.log(`${S('papagan')} ${bulunan < 0 ? 'Papağan orada gemi görmedi' : 'Papağan bir gemi parçası gördü. Yalnız sen biliyorsun'}`); } else if (hedef === ben) this.log(`${S('papagan')} Bu alan tarandı. İstersen bir topa bir gemini kaydır`); await this.bekle(benim ? 1200 : 900); dunya.tarama = null; this.odaklan(-1); s.bak(dunya.kutu());
  }
  async o_kesif({ kim, hedef, kareler }) {
    const { d, dunya, s, ben } = this; if (d.n > 2) { this.odaklan(hedef); s.bak(dunya.kutu(hedef)); } this.log(`${S('kesif')} ${kim !== ben ? `${this.ad(kim)} ${this.hal(hedef, 'in')} denizini keşfetti` : `${this.hal(hedef, 'in')} iki boş karesi açılıyor`}`); await this.bekle(500);
    for (const k of kareler) { const [x, y] = dunya.h.xy[k]; dunya.acik[k] = 'i'; dunya.olay.push({ tur: 'su', x, y, t0: s.t }); dunya.yazi('BOŞ', x, y, '#d9f4f2'); ses.su(); await this.bekle(420); } dunya.yakin = d.yakin.slice(); await this.bekle(450);
  }
  async o_kaydir({ kim, gemi, eski }) {
    const { dunya, s, d } = this; if (kim !== this.ben) { dunya.yakin = d.yakin.slice(); this.log(`${this.ad(kim)} bir topundan vazgeçip gemisini kaydırdı`); await this.bekle(700); return; }
    const g = this.hakem.gz[kim].filo.gemiler[gemi], a = dunya.h.xy[eski[0]], b = dunya.h.xy[g.kare[0]]; g.kay = { x: a[0] - b[0], y: a[1] - b[1], t0: s.t }; dunya.aday = null; ses.su(); await this.bekle(600); dunya.yakin = d.yakin.slice(); if (d.n > 2) s.bak(dunya.kutu());
  }
  /* Önce filmler: benim atışlarım, hemen ardından bana gelenler. Sonra harita: hepsinin sonucu ve rakiplerin birbirine attıkları. */
  async o_atislar({ atislar, elenen }) {
    const { d, dunya, s, ben } = this; dunya.isaret = []; dunya.plan = []; dunya.aday = null;
    /* Aynadan dönen top, onu döndüren atışın hemen ardından ve onun bölümünde gösterilir */
    const grup = []; for (const a of atislar) if (a.yansima) grup[grup.length - 1].push(a); else grup.push([a]); const al = f => grup.filter(([a]) => f(a)).flat(), benim = al(a => a.kim === ben), bana = al(a => a.hedef === ben), oteki = al(a => a.kim !== ben && a.hedef !== ben), yakin = d.n < 4 ? oteki.filter(a => a.batan) : [], uzak = oteki.filter(a => !yakin.includes(a));
    const ozet = L => { const A = L.filter(a => !a.yansima && !a.barut), y = A.filter(a => a.yakin && !a.sandik).length; return `${A.length} atış, ${L.filter(a => a.sonuc === 'v' && !a.yansima).length} isabet${y ? `, ${y} yakın` : ''}`; };
    const onem = a => a.batan ? 0 : a.sonuc !== 'i' ? 1 : a.sandik ? 1.5 : 2, secme = new Set(bana.slice().sort((a, b) => onem(a) - onem(b)).slice(0, 3)); for (const a of [...secme]) if (a.yansima) secme.add(grup.find(G_ => G_.includes(a))[0]);      // kalabalıkta bana gelenlerin en önemli üçü film olur, hepsi haritada görünür
    const F = [{ L: benim, ozet: `Senden ${ozet(benim)}` }, { L: bana.filter(a => secme.has(a)), hepsi: bana, ozet: `Sana ${ozet(bana)}`, bas: () => { ses.savasBoru(); bant(benim.length ? 'Şimdi sana ateş!' : 'Sana ateş!', { sure: 750 / this.tempo }); } }].filter(f => f.L.length); if (F.length) await this.film(F);
    if (oteki.length) { this.odaklan(-1); s.bak(dunya.kutu()); this.log('Rakipler birbirine ateş ediyor'); await this.bekle(300); await Promise.all(uzak.map((a, i) => dunya.atis(a, { gecikme: i * Math.min(.3, 1.7 / uzak.length) / this.tempo, ses }).then(() => { if (a.batan) { this.bat[a.hedef]++; this.ustCiz(); } }))); if (yakin.length) await this.film([{ L: yakin, ozet: `${yakin.map(a => this.hal(a.hedef, 'in')).join(' ve ')} gemisi battı`, kisa: true }]); }
    Object.assign(dunya, { kubbe: [], aynali: [], yakin: d.yakin.slice(), yuzen: d.yuzen.slice() }); this.odaklan(-1); s.bak(dunya.kutu()); await this.bekle(250);
    if (d.n > 2) for (const no of elenen) { const b = no === ben; ses[b ? 'kaybet' : 'davul'](); await this.gir('hayalet', b ? 'Filon battı!' : `${this.ad(no)} battı!`, b ? 'Hayalet olarak oyunda kalıyorsun' : 'Artık bir hayalet, tur sonu oyunlarında yine karşında', 1.9); }
  }
  /* Yakın plan: perde kapanır, atışlar tek tek film gibi gösterilir, sonra haritaya işlenir. F: ard arda bölümler [{ L: gösterilecek atışlar, hepsi: haritaya işlenecekler, ozet, bas(): bölüm açılırken, kisa: uçuş atlanır }]. Bana gelenlerde yalnız ilk top uçar. */
  async film(F) {
    const { d, dunya, s, ben } = this, yer = a => dunya.h.xy[a.kare], [x, y] = yer(F[0].L[0]); let f = null;
    for (const [n, { L, bas, kisa }] of F.entries()) {
      await s.iris(false, n ? {} : { x: (x + .5) * C.T - s.kx, y: (y + .5) * C.T - s.ky }); if (this.iptal) return DUR; if (!n) { this.konusma(false); this.yan(false); f = this.filmde = new YakinPlan(s, { hava: havaTuru(d.tur) }); f.ac(); } const sonuc = []; f.temizle();
      $('#alt').innerHTML = `<div class="pano"><div class="cipler"></div>${this.filmSay++ < 2 ? '<p class="kucuk orta" style="margin-top:4px">Hızlandırmak için ekrana dokun</p>' : ''}</div>`; const cip = () => { $('#alt .cipler').innerHTML = L.map((a, i) => { const c = sonuc[i]; return `<span class="cip ${c ? CIP[c][0] : ''}">${c ? CIP[c][1] : i + 1 + '. atış'}</span>`; }).join(''); }; cip(); s.iris(true); bas?.();
      for (const [i, a] of L.entries()) {
        $('#ust').innerHTML = `<div class="plaka film-ust"><div class="sira">${Bayrak(d.oyuncu[a.kim].renk)}<span>${this.ad(a.kim)}</span>${S('oyna')}${Bayrak(d.oyuncu[a.hedef].renk)}<span>${this.ad(a.hedef)}</span></div>${a.yansima ? `<p class="kucuk orta">${S('ayna', 1)} Aynadan dönen top</p>` : a.barut ? `<p class="kucuk orta">${S('barut', 1)} Barut yan kareyi de vurdu</p>` : ''}</div>`; const bana = a.hedef === ben;
        await f.goster(a, { atan: d.oyuncu[a.kim].renk, hedef: d.oyuncu[a.hedef].renk, kisa: kisa || (bana && i > 0), cabuk: i > 0, hiz: !i ? 1.45 : bana ? 2.15 : 1.95, gorundu: () => { sonuc[i] = a.batan ? 'b' : a.sonuc; cip(); this.atisTepki(a); } }); if (this.iptal) return DUR;
      }
    }
    await s.iris(false); if (this.iptal) return DUR; f.kapat(); this.filmde = null; const yazi = F.map(f => f.ozet).join('<br>'); this.harita(yazi); await s.iris(true);
    const hepsi = F.flatMap(f => f.hepsi || f.L); for (const a of hepsi) { dunya.sonuc(a, ...yer(a)); if (a.batan) this.bat[a.hedef]++; } this.ustCiz(); this.log(yazi); await this.bekle(hepsi.some(a => a.batan) ? 1250 : 800);
  }

  /* ---- diplomasi turu ---- */
  async o_diplomasi() { ses.muzik('sakin'); await this.s.iris(false); if (this.iptal) return; this.masaFon(); this.s.iris(true); await this.gir('diplomasi', 'Diplomasi turu', 'Dost mu olacaksınız, düşman mı?', 1.6, true); }
  async o_teklifler({ teklif, ihanet }) {
    const { d, ben } = this; for (const { kim, kime } of ihanet) await this.olay('ihanet', kim, kime, `${this.ad(kim)}, ${this.hal(kime, 'e')}`, kim === ben ? 'İHANET ETTİN!' : 'İHANET ETTİ!', 1.35); if (ihanet.length) await this.ucBitir('İttifak bozuldu');
    const L = d.oyuncu.filter(o => !o.elendi), say = Array(d.n).fill(0), hizli = teklif.length > 3, k = kat.ac(`<div class="pano kart"><h2>${teklif.length ? 'Teklifler yolda' : 'Teklif yok'}</h2><div class="masa" style="--n:${L.length > 6 ? 4 : L.length === 4 ? 2 : 3}">${L.map(o => `<div class="yer ${o.no === ben ? 'ben' : ''}" id="y${o.no}">${Bayrak(o.renk, L.length > 4 ? 2 : 3)}<span class="kucuk">${this.ad(o.no)}</span><span class="say" id="t${o.no}">&nbsp;</span></div>`).join('')}</div><p class="orta" id="haber">&nbsp;</p></div>`), haber = m => { k.querySelector('#haber').innerHTML = m; }; await this.bekle(350);
    for (const { kim, kime } of teklif) { haber(`${this.ad(kim)} → ${this.ad(kime)}`); await this.zarf(k.querySelector('.masa'), kim, kime, hizli ? 420 : 620); say[kime]++; const e = k.querySelector('#t' + kime); e.textContent = say[kime] + ' teklif'; e.className = 'say dolu'; void e.offsetWidth; e.classList.add('zipla'); await this.bekle(hizli ? 140 : 260); }
    for (const o of L) if (!say[o.no]) { const e = k.querySelector('#t' + o.no); e.textContent = d.ortak(o.no) >= 0 ? 'müttefiki var' : 'teklif yok'; } haber(!teklif.length ? 'Kimse teklif göndermedi' : d.oyuncu[ben].elendi || d.ortak(ben) >= 0 ? 'Cevaplar bekleniyor' : say[ben] ? `Sana ${say[ben]} teklif geldi!` : 'Sana teklif gelmedi'); await this.bekle(teklif.length ? 1300 : 900); kat.kapat(k);
  }
  async zarf(kok, a, b, ms) {                                          // mektup gönderenin bayrağından alıcınınkine uçar
    const r = kok.getBoundingClientRect(), yer = no => { const e = kok.querySelector('#y' + no).getBoundingClientRect(); return [e.left - r.left + e.width / 2 - 26, e.top - r.top + 14]; }, [x0, y0] = yer(a), [x1, y1] = yer(b), z = document.createElement('div'); z.className = 'zarf'; z.innerHTML = Mektup(this.d.oyuncu[a].renk); kok.append(z); ses.zarf(); const sn = ms / this.tempo;
    z.animate([{ transform: `translate(${x0}px,${y0}px) scale(.3)` }, { transform: `translate(${x0}px,${y0 - 16}px) scale(1.15)`, offset: .22 }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 26}px) scale(1.25)`, offset: .6 }, { transform: `translate(${x1}px,${y1}px) scale(.7)` }], { duration: sn, easing: 'steps(18)', fill: 'forwards' }); await this.bekle(ms); z.remove(); ses.mesaj();
  }
  async o_ittifak_sonuc({ sonuc }) {
    const { d, ben } = this, k = kat.ac(`<div class="pano kart"><h2>Cevaplar</h2><div class="satirlar">${sonuc.map((t, i) => `<div class="satir cevap ${t.kim === ben || t.kime === ben ? 'ben' : ''}" id="c${i}">${Bayrak(d.oyuncu[t.kim].renk)}<span class="mektup">${Mektup(d.oyuncu[t.kim].renk)}</span>${Bayrak(d.oyuncu[t.kime].renk)}<span class="esnek kucuk">${this.ad(t.kim)}<br>${this.hal(t.kime, 'e')}</span><span class="damga"></span></div>`).join('')}</div></div>`), birlik = sonuc.filter(t => t.kabul); await this.bekle(400);
    for (const [i, t] of sonuc.entries()) { const e = k.querySelector('#c' + i); ses.trampet(.4); await this.bekle(sonuc.length > 4 ? 260 : 430); const m = e.querySelector('.damga'); m.textContent = t.kabul ? 'KABUL' : 'RET'; m.classList.add(t.kabul ? 'evet' : 'hayir'); if (!t.kabul) e.querySelector('.mektup').innerHTML = Mektup(d.oyuncu[t.kim].renk, 1); ses.muhur(); await this.bekle(sonuc.length > 4 ? 200 : 340); }
    await this.bekle(650); kat.kapat(k); for (const t of birlik) { const b = t.kim === ben || t.kime === ben; await this.olay('ittifak', t.kim, t.kime, b ? `${this.ad(t.kim === ben ? t.kime : t.kim)} ile` : `${this.ad(t.kim)} ve ${this.ad(t.kime)}`, b ? 'MÜTTEFİK OLDUNUZ!' : 'MÜTTEFİK OLDU!', birlik.length > 1 ? 1.75 : 1.35); }
    if (birlik.length) await this.ucBitir(''); this.ustCiz(); if (birlik.some(t => t.kim === ben || t.kime === ben)) await this.gir('ittifak', this.ad(d.ortak(ben)), 'Artık birbirinize ateş edemezsiniz. Her turdan önce baş başa plan yaparsınız.', 2.2);
  }
  async o_savas_sonuc({ ilan }) {
    const { d, ben } = this, L = ilan.filter((x, i) => !ilan.some((y, j) => j < i && y.kim === x.kime && y.kime === x.kim)).sort((a, b) => [b.kim, b.kime].includes(ben) - [a.kim, a.kime].includes(ben)), hiz = L.length > 1 ? 1.75 : 1.35;    // karşılıklı ilan tek sahnede; en çok iki sahne, önce beni ilgilendiren
    for (const { kim, kime } of L.slice(0, 2)) { const ikisi = ilan.some(y => y.kim === kime && y.kime === kim), b = kim === ben; await this.olay('savas', kim, kime, !ikisi ? `${this.ad(kim)}, ${this.hal(kime, 'e')}` : b || kime === ben ? `${this.ad(b ? kime : kim)} ile sen` : `${this.ad(kim)} ve ${this.ad(kime)}`, ikisi ? 'KARŞILIKLI SAVAŞ!' : b ? 'SAVAŞ AÇTIN!' : 'SAVAŞ AÇTI!', hiz); } if (L.length) await this.ucBitir('');
    const k = kat.ac(`<div class="pano kart"><h2>${ilan.length ? 'Savaş ilanları' : 'Deniz sakin'}</h2>${ilan.length ? `<div class="satirlar">${ilan.map(({ kim, kime }) => `<div class="satir ${kim === ben || kime === ben ? 'ben' : ''}">${Bayrak(d.oyuncu[kim].renk)}${S('kilic')}${Bayrak(d.oyuncu[kime].renk)}<span class="esnek kucuk">${this.ad(kim)}<br>${this.hal(kime, 'e')} savaş açtı${kim === ben ? 'n' : ''}</span></div>`).join('')}</div><p class="kucuk orta">Bu kaptanların gelecek savaşta birer topu fazla olur. O top yalnız birbirlerine atılır.</p>` : '<p class="orta" style="margin-top:8px">Kimse savaş ilan etmedi</p>'}</div>`); await this.bekle(ilan.length ? 1500 : 850); kat.kapat(k); this.ustCiz();
  }

  /* ---- tur sonu oyunu ---- */
  async o_mini_basla({ mini }) {
    const m = MINI[mini], { s } = this; await s.iris(false); if (this.iptal) return; kat.kapat(); this.miniFon(mini); ses.muzik(m.turnuva ? 'duello' : 'mini'); s.iris(true); ses.sembol(); const yeni = ilkKez('mini-' + mini), pay = krediler(this.d.n), k = kat.ac(`<div class="tahta kart dikey"><h2>${m.ad}</h2>${gosteriKart(mini, yeni)}<p class="pay">${pay.map((v, i) => `<span>${i + 1}. <b>+${v}</b>${S('kredi', 1)}</span>`).join('')}</p>${D('basla', 'Hazırım', { renk: 'yesil', simge: 'oyna' })}</div>`, { perde: false }); gosteriBagla(k, mini, { renk: this.d.oyuncu[this.ben].renk, rakip: this.giris.rakip ?? 1 }); await Promise.race([sec(k, { basla: 1 }, ses), this.bekle(this.secim.oto ? 500 : yeni ? 12000 : 6000)]); kat.kapat(k);
  }
  /* 3 · 2 · 1 sayılırken oyunun üç sahnesi oynar; bitince arkada yine o oyunun sakin sahnesi kalır. */
  async o_mini_say({ mini }) { this.miniFon(mini); await this.giris.sayarak({ hiz: this.tempo }); if (this.iptal) return; this.giris.fon(); if (!MINI[mini].turnuva) this.yaris = new Yaris(this.d, MINI[mini].ad, '', this.ben); }
  o_ilerleme({ no, v }) { this.yaris?.ilerle(no, v); }
  o_mini_bitiren({ no, sira }) { if (no !== this.ben && !this.miniBitti && this.yaris) { this.yaris.biter(sira); ses.davul(); } }
  /* Tabanca turnuvası: eşleşmeler, benim düellom, sonuçlar. Öteki çiftler aynı anda kendi ekranlarında oynar. */
  es(a, b, orta) { const { d, ben } = this; return `<div class="satir gel ${a === ben || b === ben ? 'ben' : ''}">${Bayrak(d.oyuncu[a].renk)}<span class="esnek">${this.ad(a)}</span>${orta}<span class="esnek" style="text-align:right">${this.ad(b)}</span>${Bayrak(d.oyuncu[b].renk)}</div>`; }
  /* Kişi sayısı tek kalınca biri düello yapmadan üst tura çıkar: kim ve neden, herkese yazılır (kural: hakem.js › bayBul). */
  bayYaz(no, neden, haric) {
    const o = this.d.oyuncu[no], b = no === this.ben, kalan = o.elendi ? 0 : o.gemi - o.batan.length, N = { odul: `en az ödülü ${b ? 'sen kazandın' : 'o kazandı'}`, gemi: `en az ödül alanlar içinde en az gemi ${b ? 'sende' : 'onda'}`, kare: `ödülü ve gemisi en azlar içinde en az kare ${b ? 'sende' : 'onda'}`, kura: `ödülü, gemisi ve karesi eşit olan vardı, kura ${b ? 'sana' : 'ona'} çıktı` }[neden] || '';
    return `<div class="bay ${b ? 'ben' : ''}"><p class="kucuk">Kişi sayısı tek: düellosuz üst tura çıkan</p><div class="sira">${S('tac')}${Bayrak(o.renk)}<span class="esnek buyuk">${this.ad(no)}</span></div><p class="kucuk">Çünkü ${haric ? 'daha önce geçen dışında ' : ''}${N}.</p><p class="kucuk bays">Ödül ${o.odul} · Gemi ${kalan} · Kare ${o.alan}</p></div>`;
  }
  async o_tabanca_esler({ asama, cift, bay, neden, haric, son }) { ses.muzik('duello'); ses.davul(); this.miniFon('tabanca'); this.ciftim = cift.find(c => c.includes(this.ben)); this.izlenen = this.ciftim ? null : cift[0]; const k = kat.ac(`<div class="pano kart"><h2>${son ? 'Final' : asama + '. eşleşme'}</h2><div class="satirlar">${cift.map(([a, b]) => this.es(a, b, Sembol('tabanca', 34))).join('')}</div>${bay >= 0 ? this.bayYaz(bay, neden, haric) : ''}</div>`); await this.bekle(bay >= 0 ? 3000 : 1500); kat.kapat(k); }
  /* Ekranda ben hep altta dururum: düelloda ikinciysem olaylar ters çevrilir. */
  tersle(o) { const { du } = o; if (du.kisi[0] === this.ben) return o; const T = L => L && [L[1], L[0]]; return { ...o, du: { ...du, kisi: T(du.kisi), can: T(du.can), gecmis: T(du.gecmis), vurus: T(du.vurus) }, secim: T(o.secim), vur: T(o.vur) }; }
  /* Bu turda düellosu olmayan (elenen ya da düellosuz geçen) ilk çiftin düellosunu seyreder. */
  tabancaKur(du, izle = false) { this.yan(false); this.ucte = false; $('#ust').innerHTML = $('#alt').innerHTML = ''; return this.tabancaEkrani = new TabancaEkrani(this.s, (izle ? du.kisi : [this.ben, du.kisi.find(no => no !== this.ben)]).map(no => ({ ad: no === this.ben ? 'Sen' : this.d.oyuncu[no].ad, renk: this.d.oyuncu[no].renk })), izle ? du : this.tersle({ du }).du, { izle }); }
  izleniyor(du) { return !du.kisi.includes(this.ben) && this.izlenen?.join() === du.kisi.join(); }
  o_tabanca_basla({ du }) { const izle = this.izleniyor(du); if (!izle && !du.kisi.includes(this.ben)) return; this.tabancaKur(du, izle); return this.bekle(250); }
  async o_tabanca_atis(o) { const izle = this.izleniyor(o.du); if (!izle && !o.du.kisi.includes(this.ben)) return; await (this.tabancaEkrani || this.tabancaKur(o.du, izle)).atis(izle ? o : this.tersle(o)); if (!this.iptal && Math.min(...o.du.can) < 1) this.tabancaEkrani?.log('Öteki düellolar bekleniyor…'); }
  async o_tabanca_sonuc({ sonuc, son }) { const vardi = this.tabancaEkrani; vardi?.kapat(); this.tabancaEkrani = null; this.miniFon('tabanca'); if (son && vardi) return; const oteki = sonuc.filter(x => x.kaz !== this.ben && x.kay !== this.ben); if (!oteki.length) return; const k = kat.ac(`<div class="pano kart"><h2>${this.ciftim ? 'Öteki düellolar' : 'Düello sonuçları'}</h2><div class="satirlar">${oteki.map(x => `<div class="satir gel">${Bayrak(this.d.oyuncu[x.kaz].renk)}<span class="esnek">${this.ad(x.kaz)}, ${this.hal(x.kay, 'i')} vurdu</span></div>`).join('')}</div></div>`); ses.tabanca(); await this.bekle(1300); kat.kapat(k); }
  async o_mini_sonuc({ mini, sira, kazanc }) { this.miniBitti = false; this.yaris?.kapat(); this.yaris = null; this.s.dokun = {}; kat.kapat(); ses.muzik(null); this.miniFon(mini); this.tepki.bot(.7, sira[0].no, [GUL, ALAY, BRAVO], 2.6); this.tepki.bot(.5, sira[sira.length - 1].no, [AGLA, KIZ], 1.2); await this.siralama(MINI[mini].ad, sira, { kart: false, hiz: 1.6 }); if (!this.iptal) await this.krediTablosu(mini, sira, kazanc); }
  ekYaz(html) { let e = $('#ek'); if (!e) { $('#alt').innerHTML = ''; kat.ac('<div class="pano kart altta"><div id="ek" class="dikey"></div></div>', { perde: false }); e = $('#ek'); } e.innerHTML = html; return e; }
  /* KREDİ TABLOSU — her minigame'in sonunda: sıra, kazanılan kredi, altı yuvalı kese, o güne kadarki ödüller ve eldeki jokerler. Altınlar üçüncüden birinciye tek tek düşer; kesesi dolanın sandığı açılır, artanı kalır. */
  async krediTablosu(mini, sira, kazanc) {
    const { d, ben } = this, art = Object.fromEntries(kazanc.map(k => [k.no, k.art])), sikke = Resim('sikke', G.sikke, 1), odul = n => n ? `${Resim('sandikk', () => C.sandikK(), 1)}<b>${n}</b>` : '<b class="yok">–</b>';
    const k = kat.ac(`<div class="pano kart altta tablo ${d.n > 5 ? 'sik' : 'genis'}"><div class="tbas">${Sembol(mini, 44)}<div class="esnek"><h2>Kredi tablosu</h2><p class="kucuk">${ODUL} kredi = 1 ödül, artanı sonraya kalır</p></div></div>${sira.map((x, i) => { const o = d.oyuncu[x.no], n = o.kredi - (art[x.no] || 0); return `<div class="ksat ${x.no === ben ? 'ben' : ''}" id="kt${x.no}" style="animation-delay:${Math.round(i * 70 / this.tempo)}ms"><span class="mad m${i + 1}">${i + 1}</span><span class="kbay">${Bayrak(o.renk, d.n > 5 ? 1 : 2)}</span><span class="kadi">${this.ad(x.no)}${o.elendi ? S('hayalet', 1) : ''}${this.hakem.gz[x.no].jokerler.map(j => S(j, 1)).join('')}</span><span class="kdeg">${x.yazi || ''}</span><span class="art">${art[x.no] ? '+' + art[x.no] : ''}</span><span class="keseb">${Array.from({ length: ODUL }, (_, j) => `<i class="${j < n ? 'dolu' : ''}">${sikke}</i>`).join('')}</span><span class="kod">${odul(o.odul)}</span></div>`; }).join('')}${D('devam', 'Devam', { renk: 'yesil', simge: 'oyna' })}</div>`, { perde: false });
    let gec = false; const basildi = sec(k, { devam: 1 }, ses).then(() => { gec = true; }), bek = ms => gec ? Promise.resolve() : Promise.race([this.bekle(ms), basildi]); await bek(350 + sira.length * 50);
    for (const { no, art: a, toplam } of kazanc.slice().reverse()) {
      const r = k.querySelector('#kt' + no), Y = [...r.querySelectorAll('.keseb i')], m = r.querySelector('.art'); m.classList.add('dolu'); r.classList.add('aliyor'); await bek(130);
      for (let v = toplam - a + 1; v <= toplam; v++) { const i = (v - 1) % ODUL; if (v > ODUL && !i) Y.forEach(y => y.classList.remove('dolu')); Y[i].classList.add('dolu', 'dus'); if (!gec) ses.kredi(v); await bek(75); if (v === ODUL) { r.classList.add('odul'); r.querySelector('.kod').innerHTML = odul(d.oyuncu[no].odul + 1); if (!gec) ses.sandik(); await bek(420); if (toplam === ODUL) Y.forEach(y => y.classList.remove('dolu')); } }
      r.classList.remove('aliyor'); await bek(110);
    } if (kazanc.some(x => x.odul)) k.querySelector('.tbas .kucuk').textContent = `${this.adlar(kazanc.filter(x => x.odul).map(x => x.no))} ödül kazandı${kazanc.filter(x => x.odul).every(x => x.no === ben) ? 'n' : ''}!`; await bek(this.secim.oto ? 600 : 2600);
  }
  /* Ödül seçimi: seçen sandığın başındadır, ötekiler onu düşünürken ve neye baktığını görür; ne aldığı herkese açıktır (ek geminin yeri değil). */
  async o_odul_basla({ hak, uc }) { this.odul = { hak, uc, L: [] }; if (!hak.includes(this.ben)) return this.odulAc(); await this.s.iris(false); if (this.iptal) return; this.miniFon('ara-odul'); kat.kapat(); this.s.iris(true); }
  odulAc() {
    const { hak, uc, L } = this.odul, { d } = this, kim = hak.filter(no => no !== this.ben), p = this.ara.ac('odul', { sahne: 'odul', baslik: 'Ödül sandığı', alt: kim.length > 1 ? 'Kaptanlar ödüllerini seçiyor' : `${this.ad(kim[0])} ödülünü seçiyor`, kisiler: kim.map(no => ({ no, orta: uc[no] ? uc[no].map(j => `<span>${S(j, kim.length > 2 ? 1 : 2)}</span>`).join('') : S('hayalet', 2), durum: d.oyuncu[no].elendi ? 'Kime dokunacak' : 'Seçiyor' })) });
    for (const no of kim) p.then(() => { const k = this.ara.kutu.get(no); if (k) k.sec = uc[no]?.length || 0; }); for (const x of L) this.odulYaz(x); return p;
  }
  odulYaz({ kim, joker, kime, etki }) { if (kim === this.ben) return; this.ara.karar(kim, joker ? `<b>${JOKER[joker].ad}</b> aldı` : kime < 0 ? 'Kimseye dokunmadı' : `<b>${this.hal(kime, etki === 'destek' ? 'e' : 'den')}</b> ${etki === 'destek' ? '1 top verdi' : '1 top aldı'}`, { i: joker ? this.odul.uc[kim].indexOf(joker) : 0, sesi: joker ? 'sandik' : 'ihanet' }); }
  o_odul_secti(x) { if (!this.odul) return; this.odul.L.push(x); if (x.kim === this.ben) { if (this.odul.hak.length > 1) this.odulAc(); } else if (this.ara.konu === 'odul') this.odulYaz(x); }
  async o_oduller({ L = [] } = {}) { const { ara } = this; this.dunya.aday = null; this.onarilan = L.filter(x => x.kareler?.length); if (ara.konu === 'odul') { await ara.sira; await ara.bekle(850); } }
  /* Sıradaki oyunu sonuncu seçer: ilanlar herkesin ekranında, baktığı ilan canlı parlar. */
  o_oyun_sec({ kim, L }) { const b = kim === this.ben, { ara } = this, p = ara.ac('oyun', { sahne: 'oyun', renk: this.d.oyuncu[kim].renk, baslik: 'Sıradaki oyun', alt: b ? 'Sonuncu oldun, bu kez sen seçiyorsun' : `Sonuncu ${this.ad(kim)} seçiyor`, govde: ara.ilanlar(L, b) }); if (this.d.oyuncu[kim].bot) ara.gezin(L); return p; }
  async o_mini_secildi({ kim, mini, L }) {
    const { ara } = this, b = kim === this.ben; if (ara.konu !== 'oyun') await this.o_oyun_sec({ kim, L }); await ara.ilanSonuc(L.indexOf(mini), { benim: b, bot: this.d.oyuncu[kim].bot }); if (this.iptal) return; const e = $('#iek'); if (e) { e.innerHTML = `<p class="golgeli orta">Gelecek turun oyunu <b>${MINI[mini].ad}</b></p>${D('devam', 'Savaşa dön', { renk: 'yesil', simge: 'kilic' })}`; await Promise.race([sec(e, { devam: 1 }, ses), this.bekle(this.secim.oto ? 700 : 1400)]); } if (this.iptal) return; await this.s.iris(false); if (this.iptal) return; ara.kapat(); this.harita(''); await this.s.iris(true); if (!this.iptal) await this.onar();
  }
  /* Tamir jokerleri haritaya dönünce görünür: çekiç vurur, vurulan kareler yeniden kapanır, yerinde yama kalır */
  async onar() {
    const { dunya, s, d } = this, L = this.onarilan || []; this.onarilan = null; dunya.yakin = d.yakin.slice(); for (const { kim, kareler } of L) { this.log(`${S('tamir')} ${kim === this.ben ? 'Gemin onarıldı, yeri yeniden kapandı' : `${this.ad(kim)} yaralı gemisini onardı`}`); ses.cekic(); for (const k of kareler) { const [x, y] = dunya.h.xy[k]; dunya.acik[k] = null; dunya.yama.add(k); dunya.olay.push({ tur: 'tamir', x, y, t0: s.t }); } await this.bekle(1500); if (this.iptal) return; }
  }
  o_tepki({ no, i }) { if (no !== this.ben) this.tepki.goster(no, i); }
  /* Botlar atışlara yüzleriyle karşılık verir: vuran güler, vurulan kızar, kıl payı kurtulan şaşar */
  atisTepki(a) { const { tepki } = this, { kim, hedef } = a; if (a.ayna) { tepki.bot(.8, hedef, [GUL, ALAY]); tepki.bot(.6, kim, SAS, .9); } else if (a.batan) { tepki.bot(.8, hedef, [AGLA, KIZ], .5); tepki.bot(.6, kim, [GUL, ALAY], 1.1); } else if (a.sonuc === 'v') { tepki.bot(.4, hedef, [KIZ, SAS]); tepki.bot(.25, kim, [GUL, ALAY], .8); } else if (a.yakin) tepki.bot(.35, hedef, SAS); else if (a.sandik) tepki.bot(.4, kim, [GUL, BRAVO]); }
  o_bakis({ no, konu, i }) { if (no === this.ben || !(i >= 0 && i < 4)) return; if (konu === 'gemi') { if (this.ara.konu === 'odul') this.ara.bak(no, i, 'Gemisini saklıyor'); } else if (konu === 'oyun') this.ara.ilanBak(i); else if (konu === this.ara.konu) this.ara.bak(no, i); }

  /* ---- düello ve sonuç ---- */
  async o_duello_basla({ du }) { this.ucte = false; this.yan(false); this.konusma(false); kat.kapat(); ses.muzik('duello'); $('#alt').innerHTML = $('#ust').innerHTML = ''; const [a, b] = du.kisi, K = canlar(...du.gemi), x = K[0] - K[1], icinde = du.kisi.includes(this.ben), c = [x && `${Math.max(...du.gemi)} gemiye ${Math.min(...du.gemi)} gemi: ${this.hal(x > 0 ? a : b, 'e')} +${Math.abs(x)} can`, du.zafer && `Savaşta daha çok gemi batıran ${this.hal(du.zafer > 0 ? a : b, 'e')} +1 can`].filter(Boolean).join('<br>') || (icinde ? 'İkiniz de eşit canla başlıyorsunuz' : 'İkisi de eşit canla başlıyor'); await this.s.iris(false); if (this.iptal) return; const film = this.girisKur('duello'); this.s.iris(true); await film.baslikli('Kaptan Düellosu', `${this.ad(a)} ${a === this.ben ? 've' : 'ile'} ${this.ad(b)}`, { hiz: this.tempo * .86 }); if (this.iptal) return; this.giris = null; this.duelloEkrani = new DuelloEkrani(this, du); await this.gir('duello', 'Son iki kaptan', c, 3.2, true); }
  o_duello_tur({ du }) { return this.duelloEkrani.tur(du); }
  o_duello_atis(o) { return this.duelloEkrani.atis(o); }
  async o_sonuc({ sira }) {
    const { d, ben } = this, kaz = sira[0] === ben; ses.muzik(null); await this.duelloEkrani.bitti(sira[0]); if (this.iptal) return; this.kayitBitti?.(); ses[kaz ? 'kazan' : 'kaybet'](); ses.muzik('sakin');
    await this.siralama(kaz ? 'Son kaptan sensin!' : kac(d.oyuncu[sira[0]].ad) + ' kazandı', sira.map((no, i) => ({ no, yazi: i ? '' : 'Şampiyon' })), { son: false }); if (this.iptal) return;
    const U = unvanlar(d), an = this.ozet.yaz(); this.tepki.bot(.9, sira[0], [GUL, BRAVO, ALAY], 1); this.tepki.bot(.7, sira[sira.length - 1], [AGLA, KIZ], 2.2);
    const e = this.ekYaz(`<div class="unvanlar ${d.n > 4 ? 'cok' : ''}">${sira.map((no, i) => `<div class="unvan ${no === ben ? 'ben' : ''}" style="animation-delay:${(.2 + i * .3) / this.tempo}s"><span class="sirano">${i ? i + 1 : S('tac', 1)}</span>${Bayrak(d.oyuncu[no].renk, d.n > 4 ? 1 : 2)}<span class="esnek"><b>${U[no].ad}</b> ${S(U[no].simge, 1)}${d.n > 4 ? '' : `<br><span class="kucuk">${this.ad(no)}, ${U[no].yazi}</span>`}</span>${d.n > 4 ? `<span class="kucuk">${this.ad(no)}</span>` : ''}</div>`).join('')}</div>${an ? `<div class="anlik">${S(an.simge, 2)}<span class="esnek"><span class="kucuk">Maçın anı · ${an.tur}. tur</span><br>${an.yazi}</span></div>` : ''}<div class="sira">${D('ana', this.secim.oda ? 'Odadan çık' : 'Ana sayfa', { sinif: 'esnek' })}${D('rovans', this.secim.oda ? 'Odaya dön' : 'Rövanş', { renk: 'kirmizi', simge: 'kilic', sinif: 'esnek' })}</div>`); this.secilen = await sec(e, { ana: 'ana', rovans: 'rovans' }, ses);
  }
}
