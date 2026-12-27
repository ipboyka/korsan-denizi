/* Açılış: kapak, oyun kurma, çok oyunculuya geçiş (cok.js), talim (minigame'leri tek tek deneme), nasıl oynanır, ses ayarı. */
import { $, S, Bayrak, Sembol, D, kat, sec, cerceveler, kac } from './el.js';
import { Sahne } from './sahne.js';
import { kapakCiz } from './kapak.js';
import { Oyun, yerelOyuncular } from './oyun.js';
import { YerelKanal, SURUM } from './kanal.js';
import { RENK } from './piksel.js';
import * as C from './cizimler.js';
import { MINI, TIPLER, soruUret, tabancaCift } from './mini-kural.js';
import { TabancaEkrani } from './mini/tabanca.js';
import { miniOyna } from './mini/oyna.js';
import { Giris } from './mini/giris.js';
import { gosteriBagla, gosteriKart } from './mini/gosteri.js';
import { DuelloEkrani } from './duello.js';
import { Bot } from './bot.js';
import { Yaris } from './yaris.js';
import { isle, rekor } from './gecmis.js';
import { rastgele, karma, bosta, zaman, duraklat, duruyor } from './araclar.js';
import { duelloKur, duelloAkis } from './duello-kural.js';
import { ses } from './ses.js';
import { BOY, boySec } from './boy.js';
import { unut } from './ogren.js';
import { cokAc, sonOda, linktekiKod, macTablosu, mactanAyril, denemeIcin } from './cok.js';
import { devamMi } from './guncel.js';
cerceveler(); const sahne = new Sahne($('#tuval')), secim = { ad: '', renk: 0, n: 3, zorluk: 'orta', boy: 'orta' }; try { Object.assign(secim, JSON.parse(localStorage.getItem('oyun-secim') || '{}')); } catch { /* özel pencere */ }
const sakla = () => { try { localStorage.setItem('oyun-secim', JSON.stringify(secim)); } catch { /* özel pencere */ } }; let oyun = null;
addEventListener('pointerdown', () => ses.ac(), { capture: true }); addEventListener('keydown', () => ses.ac(), { capture: true });
document.fonts?.load('28px J10', 'Ağış').catch(() => {});

/* Duraklatma (yalnız botlara karşı): sayaçlar, sahne, ekrandaki hareketler ve ses durur. Çok oyunculuda menü maçı durdurmaz. */
let donan = []; function dur(v) { if (v === duruyor()) return; if (v) { donan = document.getAnimations().filter(a => a.playState === 'running' && !a.effect?.target?.closest?.('#menu')); donan.forEach(a => a.pause()); } else { donan.forEach(a => { if (a.playState === 'paused') a.play(); }); donan = []; } duraklat(v); ses.beklet(v); }
document.addEventListener('visibilitychange', () => { if (document.hidden && oyun && !oyun.secim.oda && !oyun.iptal && !oyun.secim.oto && $('#menu').className !== 'acik') menuAc(); });
/* Oyun içi menü (solda) ve sohbet düğmesi (sağda): rakip kartlarının altında */
function menuDugme() { dur(false); const m = $('#menu'); m.className = ''; m.innerHTML = `<button type="button" class="ac" aria-label="Menü">${S('menu')}${oyun?.secim.oda ? '<i class="sinyal"></i>' : ''}</button><button type="button" class="ac soh" aria-label="Sohbet">${S('sohbet')}<i class="srozet" hidden></i></button><button type="button" class="ac tep" aria-label="Tepki ver">${S('yuzlu')}</button>`; const b = m.firstChild, yer = () => { if (!b.isConnected) return; document.documentElement.style.setProperty('--menuy', (document.body.classList.contains('yan') ? 10 : Math.max($('#ust').offsetHeight + 6, 10)) + 'px'); const kr = $('#kat .kart'), alt = b.getBoundingClientRect().bottom; m.classList.toggle('alttan', !!kr && kr.getBoundingClientRect().top < alt && kr.getBoundingClientRect().left < 70); setTimeout(() => requestAnimationFrame(yer), 150); }; yer(); b.onclick = () => { ses.sec(); menuAc(); }; m.querySelector('.soh').onclick = () => { ses.sec(); oyun?.sohbet.ac(); }; m.querySelector('.tep').onclick = () => { ses.sec(); oyun?.tepki.ac(); }; oyun?.sohbet.rozet(); }
function menuAc() {
  const m = $('#menu'), od = !!oyun?.secim.oda; oyun?.tepki.kapat(); if (!od) dur(true); m.className = 'acik'; m.innerHTML = `<div class="pano kart dikey"><h2>${od ? 'Menü' : 'Duraklatıldı'}</h2>${od ? `<div class="satirlar" id="baglar">${macTablosu()}</div>` : ''}${D('mdevam', 'Oyuna dön', { renk: 'yesil', simge: 'oyna' })}${D('mses', `Efektler: ${ses.kayit.ses ? 'açık' : 'kapalı'}`, { simge: ses.kayit.ses ? 'ses' : 'sessiz' })}${D('mmuzik', `Müzik: ${ses.kayit.muzik ? 'açık' : 'kapalı'}`, { simge: ses.kayit.muzik ? 'ses' : 'sessiz' })}${D('mtep', `Tepkiler: ${ses.kayit.tepki === false ? 'kapalı' : 'açık'}`, { simge: 'yuzlu' })}${D('mcik', od ? 'Maçtan ayrıl' : 'Kapağa dön', { renk: 'kirmizi', simge: 'geri' })}<p class="kucuk orta">${od ? 'Yerine bot oynar. Kapaktan ya da linkten geri dönebilirsin.' : 'Maç saklanır, kapaktan kaldığın yere dönebilirsin.'}</p></div>`; if (od) { const z = setInterval(() => { const e = m.querySelector('#baglar'); if (!e) return clearInterval(z); e.innerHTML = macTablosu(); }, 1500); }
  const b = (id, f) => { m.querySelector('#' + id).onclick = () => { f(); ses.sec(); }; }; b('mdevam', menuDugme); b('mses', () => { ses.ayarla('ses', !ses.kayit.ses); menuAc(); }); b('mmuzik', () => { ses.ayarla('muzik', !ses.kayit.muzik); menuAc(); }); b('mtep', () => { ses.ayarla('tepki', ses.kayit.tepki === false); menuAc(); }); b('mcik', od ? mactanAyril : kapakAc);
}
/* Çizimler ilk görüldükleri an takılma yapmasın diye boş zamanda önceden üretilir. */
function isin() {
  const L = [...Array.from({ length: 12 }, (_, f) => () => C.su(f)), ...Array.from({ length: C.PAT }, (_, f) => () => C.patlama(f)), ...Array.from({ length: C.YAN }, (_, f) => () => C.yangin(f)), () => C.yanik(), ...[0, 1, 2, 3].flatMap(i => [() => C.enkaz(i), () => C.marti(i)])]; for (let r = 0; r < 8; r++) L.push(...[1, 2, 3].flatMap(b => [0, 1].map(y => () => C.gemi(b, r, y))), () => C.halat(r, 0), () => C.halat(r, 1), () => C.samandira(r)); for (let i = 0; i < 5; i++) for (let f = 0; f < 4; f++) L.push(() => C.kayalar(i, f)); bosta(L);
}

/* Çok oyunculu ekranlarının ihtiyaç duyduğu kapı: aynı sahne, aynı menü */
const COK = { sahne, secim, sakla: () => sakla(), kapak: () => kapakAc(), oyunKoy(o) { oyun?.cik(); oyun = o; if (o) { window.oyunDurum = o; menuDugme(); return; } $('#menu').className = ''; $('#menu').innerHTML = ''; sahne.dokun = {}; sahne.degisti = () => sahne.olcek(sahne.temel); sahne.olcek(sahne.temel); sahne.ciz = kapakCiz(sahne, secim.renk); } };
function kapakAc() {
  dur(false);
  oyun?.cik(); oyun = null; $('#menu').className = ''; $('#menu').innerHTML = ''; $('#ust').innerHTML = $('#alt').innerHTML = ''; sahne.dokun = {}; sahne.degisti = () => sahne.olcek(sahne.temel); sahne.olcek(sahne.temel); sahne.ciz = kapakCiz(sahne, secim.renk); ses.muzik('sakin');
  const k = kat.ac(`<div class="kapak"><h1><span>Korsan</span><span>Denizi</span></h1><span></span><div class="dikey">${yarim() ? D('yarimdon', `Yarım maça dön (${yarim().tur || 1}. tur)`, { renk: 'yesil', simge: 'oyna' }) : ''}${D('oyna', 'Botlara karşı', { renk: 'kirmizi', simge: 'kilic' })}${sonOda() ? D('odadon', `${sonOda()} odasına dön`, { renk: 'yesil', simge: 'grup' }) : ''}${D('cok', 'Çok oyunculu', { renk: 'altin', simge: 'grup' })}${D('talim', 'Talim', { simge: 'gulle' })}<div class="sira">${D('nasil', 'Nasıl oynanır', { sinif: 'esnek', ek: 'style="min-height:48px;font-size:var(--y2)"' })}${D('sesler', '', { simge: ses.kayit.ses || ses.kayit.muzik ? 'ses' : 'sessiz', ek: 'aria-label="Ayarlar" style="min-height:48px"' })}</div></div></div>`, { perde: false }); sec(k, { yarimdon: () => baslat({}, yarim()), oyna: kurulum, cok: () => cokAc(COK), odadon: () => cokAc(COK, sonOda()), talim, nasil, sesler }, ses);
}
function kurulum() {
  const ciz = () => {
    const k = kat.ac(`<div class="pano kart dikey"><h2>Mürettebat</h2><label><span class="kucuk">Kaptanın adı</span><input type="text" id="ad" maxlength="12" autocomplete="off" placeholder="Kaptan" value="${kac(secim.ad)}"></label><div><span class="kucuk">Bayrağın</span><div class="renkler">${RENK.map((r, i) => `<button type="button" id="r${i}" aria-label="${r.ad}" aria-pressed="${i === secim.renk}">${Bayrak(i, 1.5)}</button>`).join('')}</div></div><div><span class="kucuk">Kaç kişi (ötekiler bot)</span><div class="renkler" style="grid-template-columns:repeat(7,minmax(0,1fr))">${[2, 3, 4, 5, 6, 7, 8].map(n => `<button type="button" id="n${n}" aria-pressed="${n === secim.n}">${n}</button>`).join('')}</div></div><div><span class="kucuk">Botlar</span><div class="renkler" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[['kolay', 'Acemi'], ['orta', 'Usta'], ['zor', 'Kurt']].map(([z, a]) => `<button type="button" id="z${z}" aria-pressed="${z === secim.zorluk}">${a}</button>`).join('')}</div></div>${boySec(secim.n, secim.boy)}<div class="sira">${D('geri', '', { simge: 'geri', ek: 'aria-label="Geri"' })}${D('basla', 'Denize açıl', { renk: 'kirmizi', simge: 'oyna', sinif: 'esnek' })}</div></div>`, { perde: false });
    const al = () => { secim.ad = k.querySelector('#ad').value.trim(); sakla(); }; k.querySelector('#ad').onchange = al; const sc = (ad, v) => () => { al(); secim[ad] = v; sakla(); ses.sec(); if (ad === 'renk') sahne.ciz = kapakCiz(sahne, v); ciz(); };
    RENK.forEach((_, i) => { k.querySelector('#r' + i).onclick = sc('renk', i); }); for (let n = 2; n < 9; n++) k.querySelector('#n' + n).onclick = sc('n', n); for (const z of ['kolay', 'orta', 'zor']) k.querySelector('#z' + z).onclick = sc('zorluk', z); for (const z in BOY) k.querySelector('#b' + z).onclick = sc('boy', z);
    k.querySelector('#geri').onclick = () => { al(); ses.geri(); kapakAc(); }; k.querySelector('#basla').onclick = () => { al(); ses.sec(); baslat(); };
  }; ciz();
}
/* Yarım kalan maç: cevap defteri her cevapta cihaza yazılır, sayfa kapansa da kaldığı yerden sürer. */
const YARIM = 'oyun-yarim', yarim = () => { try { const y = JSON.parse(localStorage.getItem(YARIM) || 'null'); return y?.surum === SURUM ? y : null; } catch { return null; } }, yarimYaz = v => { try { v ? localStorage.setItem(YARIM, JSON.stringify(v)) : localStorage.removeItem(YARIM); } catch { /* özel pencere */ } };
async function baslat(ek = {}, eski = null) {
  kat.kapat(); oyun?.cik(); $('#menu').className = ''; const S_ = eski?.secim || { ...secim, ad: secim.ad || 'Kaptan', ...ek }, tohum = eski?.tohum ?? S_.tohum ?? (Math.random() * 1e9 | 0), kayit = { surum: SURUM, secim: S_, tohum, defter: eski?.defter || {}, sohbet: eski?.sohbet }, yaz = () => { if (oyun === o && !S_.oto) yarimYaz(kayit); };
  const o = oyun = new Oyun(sahne, { ...S_, tohum, oyuncular: yerelOyuncular(S_, tohum), kanal: new YerelKanal({ defter: kayit.defter, sakla: d => { kayit.defter = d; kayit.tur = o.d.tur; yaz(); } }), eskiSohbet: eski?.sohbet, sohbetSakla: v => { kayit.sohbet = v; yaz(); } }); o.kayitBitti = () => { yarimYaz(null); kayit.surum = 0; }; window.oyunDurum = o; menuDugme();
  await o.oyna(); if (oyun !== o) return; yarimYaz(null); o.secilen === 'rovans' ? baslat(ek) : kapakAc();
}
function talim() {
  const k = kat.ac(`<div class="pano kart dikey"><h2>Talim</h2><p class="orta kucuk">Tek başına çalış, rekorunu geç.</p><div class="uclu talimler">${[...TIPLER, 'duello'].map(t => `<button type="button" class="d secenek ${t === 'duello' ? 'altin' : ''}" id="t${t}">${Sembol(t, 48)}<span>${MINI[t]?.ad || 'Kaptan Düellosu'}</span></button>`).join('')}</div>${D('geri', 'Geri', { simge: 'geri' })}</div>`, { perde: false }); sec(k, { geri: kapakAc, tduello: talimDuello, ...Object.fromEntries(TIPLER.map(t => ['t' + t, () => talimOyna(t)])) }, ses);
}
const talimGiris = tip => { const G = new Giris(sahne, tip, { renk: secim.renk, rakip: secim.renk === 1 ? 4 : 1 }); G.fon(); return G; };
async function talimOyna(tip) {
  if (MINI[tip].turnuva) return talimTabanca(tip);
  const m = MINI[tip], R = rekor(tip), soru = soruUret(tip, Math.random() * 1e9 | 0), G = talimGiris(tip); let k = kat.ac(`<div class="tahta kart dikey"><h2>${m.ad}</h2>${gosteriKart(tip, true)}${D('basla', 'Hazırım', { renk: 'yesil', simge: 'oyna' })}</div>`, { perde: false }); gosteriBagla(k, tip, { renk: secim.renk, rakip: secim.renk === 1 ? 4 : 1 }); await sec(k, { basla: 1 }, ses); kat.kapat(); ses.muzik('mini'); await G.sayarak(); G.fon(); const yaris = new Yaris(null, m.ad, R === undefined ? '' : `Rekorun: ${m.yaz(R)}`), r = await miniOyna(tip, soru, { s: sahne, yaris, renk: secim.renk, bildir() {} }), yeni = isle(tip, soru, r.deger); yaris.kapat();
  sahne.degisti = () => sahne.olcek(sahne.temel); sahne.olcek(sahne.temel); sahne.ciz = kapakCiz(sahne, secim.renk); ses.kazan(); ses.muzik('sakin'); k = kat.ac(`<div class="pano kart dikey"><h2>${m.ad}</h2><p class="dev orta">${m.yaz(r.deger)}</p>${yeni ? '<p class="orta">Yeni rekor!</p>' : ''}<div class="sira">${D('geri', 'Talim', { simge: 'geri', sinif: 'esnek' })}${D('tekrar', 'Yeniden', { renk: 'yesil', simge: 'oyna', sinif: 'esnek' })}</div></div>`, { perde: false }); sec(k, { geri: talim, tekrar: () => talimOyna(tip) }, ses);
}
async function talimTabanca(tip) {
  const m = MINI[tip], G = talimGiris(tip); let k = kat.ac(`<div class="tahta kart dikey"><h2>${m.ad}</h2>${gosteriKart(tip, true)}${D('basla', 'Hazırım', { renk: 'yesil', simge: 'oyna' })}</div>`, { perde: false }); gosteriBagla(k, tip, { renk: secim.renk, rakip: secim.renk === 1 ? 4 : 1 }); await sec(k, { basla: 1 }, ses); kat.kapat(); ses.muzik('duello'); await G.sayarak(); let E; const bot = new Bot(1, secim.zorluk, rastgele(Math.random() * 1e9 | 0));
  const { kaz } = await tabancaCift({ kisi: [0, 1], can: 2, sor: (t, du) => t ? bot.tabanca(du) : E.sec(du), yay: o => { if (o.tip === 'tabanca-basla') { E = new TabancaEkrani(sahne, [{ ad: 'Sen', renk: secim.renk }, { ad: 'Talim Botu', renk: secim.renk === 1 ? 4 : 1 }], o.du); return; } return E.atis(o); } });
  E.kapat(); $('#ust').innerHTML = $('#alt').innerHTML = ''; sahne.degisti = () => sahne.olcek(sahne.temel); sahne.olcek(sahne.temel); sahne.ciz = kapakCiz(sahne, secim.renk); ses[kaz ? 'kaybet' : 'kazan'](); ses.muzik('sakin'); k = kat.ac(`<div class="pano kart dikey"><h2>${kaz ? 'Bot kazandı' : 'Kazandın!'}</h2><div class="sira">${D('geri', 'Talim', { simge: 'geri', sinif: 'esnek' })}${D('tekrar', 'Yeniden', { renk: 'yesil', simge: 'oyna', sinif: 'esnek' })}</div></div>`, { perde: false }); sec(k, { geri: talim, tekrar: () => talimOyna(tip) }, ses);
}
async function talimDuello() {
  kat.kapat(); ses.muzik('duello'); await talimGiris('duello').baslikli('Kaptan Düellosu'); const tohum = Math.random() * 1e9 | 0, bot = new Bot(1, secim.zorluk, rastgele(tohum)), d = { oyuncu: [{ no: 0, ad: secim.ad || 'Kaptan', renk: secim.renk }, { no: 1, ad: 'Talim Botu', renk: secim.renk === 1 ? 4 : 1 }] }, du = duelloKur([0, 1], [3, 3], rastgele(karma(tohum, 'ada'))), E = new DuelloEkrani({ s: sahne, d, ben: 0, ad: no => no ? 'Talim Botu' : 'Sen', bekle: ms => new Promise(c => setTimeout(c, ms)) }, du);
  const kaz = await duelloAkis(du, { zar: t => rastgele(karma(tohum, t)), ruzgar: async () => [], nisan: du => Promise.all([E.nisan({ ...du, taraf: 0 }), bot.nisan({ ...du, taraf: 1 })]), yay: o => o.tip === 'duello-tur' ? E.tur(du) : E.atis(o) });
  await E.bitti(kaz); ses[kaz ? 'kaybet' : 'kazan'](); const k = kat.ac(`<div class="pano kart dikey"><h2>${kaz ? 'Bot kazandı' : 'Kazandın!'}</h2><div class="sira">${D('geri', 'Talim', { simge: 'geri', sinif: 'esnek' })}${D('tekrar', 'Yeniden', { renk: 'yesil', simge: 'oyna', sinif: 'esnek' })}</div></div>`); sec(k, { geri: () => { kapakAc(); talim(); }, tekrar: talimDuello }, ses);
}
function nasil() {
  const L = [['pusula', 'Denizini kap', 'Kaydır, boş kareleri boya. Çepeçevre döndüğün yerin içi de senin.'], ['gemi', 'Gemilerini sakla', 'Beş gemini yerleştir, yerlerini kimse görmez.'], ['gulle', 'Ateş et', 'Her tur herkes aynı anda, gizlice nişan alır. Batırdığın gemi 1 kredi.'], ['unlem', 'Ünlemi oku', 'Iskada ünlem varsa bitişik karede gemi vardır. Yoksa bitişiği boştur.'], ['yuzen', 'Sandığı vur', 'İçinden top, kredi, barut, harita ya da kalkan çıkar.'], ['kaydir', 'Kaydır', 'Bir topundan vazgeç, vurulmamış gemini bir kare kaydır.'], ['saat', 'Tur sonu oyunu', 'Kazanan en çok krediyi alır. 6 kredi bir ödül, artanı kalır.'], ['papagan', 'Jokerler', 'Savaşın başında kullanılır. Kimin elinde ne var, herkes görür.'], ['halka', 'Birlik ol ya da savaş aç', 'Üç ve daha çok kişide, iki turda bir. İhanet serbest.'], ['hayalet', 'Batarsan bitmez', 'Hayalet olursun, tur sonu oyunlarında kalırsın.'], ['kilic', 'Kaptan Düellosu', 'Son iki kaptan uzaktan top atar. Çok gemisi kalanın canı fazladır.'], ['grup', 'Arkadaşlarınla', 'Oda kur, linki yolla. Boş yerleri botlar doldurur.']];
  const k = kat.ac(`<div class="pano kart dikey"><h2>Nasıl oynanır</h2>${L.map(([s, b, m]) => `<div class="sira" style="align-items:flex-start;gap:10px"><span class="orta" style="flex:0 0 34px">${S(s)}</span><div class="esnek"><p>${b}</p><p class="kucuk">${m}</p></div></div>`).join('')}${D('geri', 'Anladım', { renk: 'yesil', simge: 'tik' })}</div>`, { perde: false }); sec(k, { geri: kapakAc }, ses);
}
/* Ayarlar: ses, müzik, titreşim (destekleyen cihazda), tepkiler; öğreten eli yeniden açma */
function sesler() {
  const L = [['ses', 'Efektler', 'ses'], ['muzik', 'Müzik', 'ses'], ...(navigator.vibrate ? [['titres', 'Titreşim', 'kaydir']] : []), ['tepki', 'Tepkiler', 'yuzlu']], ac = v => ses.kayit[v] !== false, c = () => { const k = kat.ac(`<div class="pano kart dikey"><h2>Ayarlar</h2>${L.map(([v, ad, sim]) => D('a' + v, `${ad}: ${ac(v) ? 'açık' : 'kapalı'}`, { simge: sim === 'ses' && !ac(v) ? 'sessiz' : sim })).join('')}${D('ogret', 'Öğreten eli yeniden göster', { simge: 'oyna' })}${D('geri', 'Tamam', { renk: 'yesil', simge: 'tik' })}</div>`, { perde: false }); for (const [v] of L) k.querySelector('#a' + v).onclick = () => { ses.ayarla(v, !ac(v)); ses.sec(); ses.titre(20); c(); }; k.querySelector('#ogret').onclick = e => { unut(); ses.sec(); e.currentTarget.querySelector('span').textContent = 'Sıradaki maçta görünecek'; }; k.querySelector('#geri').onclick = () => { ses.sec(); kapakAc(); }; }; c();
}
window.oyunTest = { baslat, secim, sahne, talimOyna, talimDuello, ses, cok: COK, oda: denemeIcin, hizla(h) { sahne.hiz = zaman.hiz = h; } }; /* testler: localhost'ta ?hiz=20 oyunu hızlandırır */
{ const h = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && +new URLSearchParams(location.search).get('hiz'); if (h) { window.oyunTest.hizla(h); COK.tempo = h; } }
{ const kod = linktekiKod(), surer = devamMi(); kapakAc(); if (kod || surer) cokAc(COK, kod); } isin();
