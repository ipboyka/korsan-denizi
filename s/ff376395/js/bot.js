/* Bot kaptan: insanla aynı sorulara cevap verir (yön, yerleştirme, plan, joker, hamle, ittifak, savaş, minigame, nişan). Yalnız herkese açık bilgiyi görür. */
import { YON, ek, sinirla, zamanla, birakZaman } from './araclar.js';
import { Filo } from './filo.js';
import { ucur } from './duello-kural.js';
import { MINI, yarisYeri } from './mini-kural.js';
export const BOT_ADI = ['Mavi Dalga', 'Kızıl Reis', 'Altın Diş', 'Yosun Kaptan', 'Mor Kraken', 'Barut Bey', 'Pembe İnci', 'Gri Hayalet'];      // bayrak rengine göre
export const ZORLUK = { kolay: { saskin: .3, usta: .3, nisan: .5, hiz: 1.22, savrukluk: 1.7 }, orta: { saskin: .12, usta: .55, nisan: .82, hiz: 1.07, savrukluk: 1 }, zor: { saskin: .04, usta: .8, nisan: 1, hiz: .99, savrukluk: .55 } };
const SOZ = {
  plan: ['Bence $e yüklenelim.', '$e birlikte vuralım, sen de gel!', 'Hedefim $. Aynı yere ateş edersek çabuk batar.', '$i batırırsak rahatlarız.'], uy: ['Tamam, $e!', 'Anlaştık, topları $e çeviriyorum.', 'Olur kaptan, $ battı say.'], olur: ['Tamamdır.', 'Anlaştık kaptan.', 'Güzel fikir.'], olmaz: ['Peki, sen bilirsin.', 'Olsun, ben yine de $e ateş edeceğim.'], anlamadi: ['Sen hedefi haritada işaretle, ben gelirim.', 'Hangisine diyorsun kaptan?'],
  battim: ['Bunu ödeteceğim $!', 'Gemim! Unutmam bunu $.', 'Şanslı atıştı $.'], batirdim: ['Su nasıl $, soğuk mu?', 'Bir gemi daha dibe indi!', 'Topçularım formunda.'], izledim: ['Of, güzel atıştı.', '$ işi sıkı tutuyor.'], ihanetGordum: ['$ hainin teki, unutmayın!', 'Kimse $e güvenmesin.'], ihaneteUgradim: ['Sana güvenmiştim $!', 'Bunun hesabı sorulur $.'], ihanetEttim: ['Deniz acımasızdır dostum.', 'Ganimet tek kişiliktir.'], kazandim: ['Bu sandık benim!', 'Yetişebilen var mı?'], kaybettim: ['Bir dahakine $…', 'Elim kaydı, yoksa bendeydi.'], selam: ['Selam kaptan.', 'Rüzgârın bol olsun!', 'Konuşma da topuna bak!'],
  gel: ['Olur. Diplomasi turunda teklif et, kabul ederim.', 'Aklımda. Teklifini bekliyorum.', 'Güzel olur, birlikte güçlüyüz.'], doluyum: ['Benim müttefikim var, $.', 'Şimdilik $ ile birlikteyim.'], guvenmem: ['Sen dostunu sırtından vurdun, güvenmem.', 'Bir hainle iş yapmam.'], pazarlik: ['Sen bana dokunma, ben de sana dokunmam.', 'Belli olmaz, denizde söz tutulmaz.'], hedefli: ['$ güçlendi, ben ona yüklenirim.', 'Olur, $ benim de gözüme batıyor.'], hayaletim: ['Ben artık bir hayaletim kaptan…']
};
/* Usta botun ortalama sonucu; insanın kendi hızı bununla ölçülür (gecmis.js). */
export function ortalama(tip, soru) {
  switch (tip) {
    case 'matematik': return soru.sorular.reduce((n, q) => n + 1.25 + q.zor * 1.25, 0) * 1.07 + 2.1; case 'sayi': return soru.dizi.length * .94; case 'refleks': return .37;
    case 'marti': return soru.turlar.reduce((n, q) => n + q.n, 0) * .067; case 'talim': return soru.enCok * .51; case 'bilardo': return 3.9; case 'gemiyarisi': return soru.uzun * .0096; case 'menzil': return 6.1; case 'kart': return 30.7; case 'sure': return soru.hedefler.reduce((n, h) => n + (h - 3) * .07, 0);
  }
}
export class Bot {
  constructor(no, zorluk, rnd) { this.no = no; this.z = ZORLUK[zorluk]; this.rnd = rnd; this.bot = true; this.kapmaAyar = { saskin: this.z.saskin, usta: this.z.usta }; this.dost = {}; this.beceri = rnd.ara(.9, 1.13); this.planHedef = -1; }
  soz(tur, ad = '') { return this.rnd.sec(SOZ[tur]).replace(/\$(e|i)?(?![a-zçğıöşü])/g, (_, k) => ad ? (k ? ek(ad, k) : ad) : ''); }
  get filo() { return this.gz.filo; }
  async yerlestir(d) { const f = new Filo(d.harita, this.filo.deniz); f.diz(this.rnd); return f.yaz(); }
  dostu(d, no) { return this.dost[no] !== undefined && d.tur - this.dost[no] < 4; }      // özel konuşmada söz verdiği kaptan
  dusman(d) { return d.oyuncu.filter(o => o.no !== this.no && !o.elendi && !d.muttefik(this.no, o.no)); }
  guc(d, o) { return (o.gemi - o.batan.length) * 100 + d.sahip.reduce((n, s, k) => n + (s === o.no && !d.acik[k]), 0); }
  /* Bu tur kalkan ya da ayna açanı herkes görür: bot başka hedef varsa çoğu zaman ona ateş etmez. */
  hedefSec(d) {
    const { rnd } = this, H = this.dusman(d), A = H.filter(o => !d.kalkan.includes(o.no) && !d.ayna.includes(o.no)), L = A.length && A.length < H.length && rnd() < .75 ? A : H; if (!L.length) return null; const p = L.find(o => o.no === this.planHedef); if (p) return p; const s = L.find(o => d.savasta(this.no, o.no)); if (s && rnd() < .7) return s;
    const y = L.filter(o => this.yarali(d, o.no)), z = rnd(), en = Math.max(...L.map(o => this.guc(d, o))); return z < .4 && y.length ? rnd.sec(y) : z < .65 ? rnd.sec(L.filter(o => this.guc(d, o) === en)) : rnd.sec(L);      // yaralı gemi ganimet demektir; en güçlüye de yüklenilir
  }
  yarali(d, p) { return d.sahip.some((s, k) => s === p && d.acik[k] === 'v'); }
  hedefKare(d, p, haric) {                                            // vurulmuş ama batmamış geminin yanı, yoksa rastgele kapalı kare
    const kapali = []; d.sahip.forEach((s, k) => { if (s === p && !d.acik[k] && !haric.includes(k)) kapali.push(k); });
    const yakin = this.gordum?.hedef === p && kapali.includes(this.gordum.bulunan) ? [] : kapali.filter(k => d.harita.komsu[k].some(j => d.acik[j] === 'v' && d.sahip[j] === p)); if (yakin.length && this.rnd() < this.z.nisan) return this.rnd.sec(yakin);
    const R = this.gordum; if (R?.hedef === p) { if (kapali.includes(R.bulunan)) return R.bulunan; if (R.bulunan < 0) { const dis = kapali.filter(k => !R.kareler.includes(k)); if (dis.length) return this.rnd.sec(dis); } }
    /* Iskaların söylediği: "yakın" ıskanın yanı umutlu, yakın olmayanın yanı kesin boştur. Acemiler bunu çoğu zaman kaçırır. */
    if (d.yakin.length && this.rnd() < this.z.usta + .15) { const iz = k => d.harita.komsu[k].filter(j => d.sahip[j] === p && d.acik[j] === 'i'), umut = kapali.filter(k => iz(k).every(j => d.yakin[j])), isik = umut.filter(k => iz(k).length); if (isik.length && this.rnd() < .85) return this.rnd.sec(isik); if (umut.length) return this.rnd.sec(umut); }
    return this.rnd.sec(kapali);
  }

  /* ---- plan ve sohbet ---- */
  async plan(d, ortak, h) {
    this.planHedef = -1; const p = d.oyuncu[ortak]; if (p.bot) { const o = this.hedefSec(d); this.planHedef = d.plan[ortak]?.length ? d.sahip[d.plan[ortak][0]] : o ? o.no : -1; if (o) d.plan[this.no] = this.isaretler(d, this.planHedef); return; }
    const o = this.hedefSec(d); if (!o) return; h.bekle(1300).then(() => { if (d.asama !== 'plan' || d.plan[ortak]?.length) return; this.planHedef = o.no; h.isaretle(this.no, this.isaretler(d, o.no)); h.mesaj(this.no, ortak, this.soz('plan', o.ad)); });
  }
  isaretler(d, no) { const L = []; for (let i = 0; i < 2; i++) { const k = this.hedefKare(d, no, L); if (k !== undefined) L.push(k); } return L; }
  isaretGordu(d, kim, h) { const L = d.plan[kim] || []; if (!L.length || d.oyuncu[kim].bot) return; const no = d.sahip[L[L.length - 1]]; if (no === this.planHedef || !this.dusman(d).some(o => o.no === no)) return; this.planHedef = no; birakZaman(this.uyT); this.uyT = zamanla(() => { if (d.asama !== 'plan' || this.planHedef !== no) return; h.isaretle(this.no, this.isaretler(d, no)); h.mesaj(this.no, kim, this.soz('uy', d.oyuncu[no].ad)); }, 1100); }
  /* Sohbette duydukları. m.tur: genel | ozel | grup, m.donus: cevabın gideceği yer, m.kac: kaç kişi duydu */
  duydu(d, m, h) {
    const { rnd } = this, s = m.metin.toLocaleLowerCase('tr'), hedef = this.dusman(d).find(o => o.no !== m.kim && o.ad.toLocaleLowerCase('tr').split(' ').some(k => k.length > 3 && s.includes(k))), de = (metin, ms = 900 + rnd() * 900) => h.bekle(ms).then(() => h.mesaj(this.no, m.donus, metin)), soz = this.soz.bind(this);
    if (m.tur === 'ozel' && d.muttefik(this.no, m.kim)) {
      if (d.asama === 'plan') { const baska = /başka|sen işaretle|sen seç/.test(s) && this.dusman(d).filter(o => o.no !== this.planHedef || /işaretle|seç/.test(s)), o = hedef || (baska?.length ? rnd.sec(baska) : null); if (o) { h.bekle(900 + rnd() * 700).then(() => { if (d.asama !== 'plan') return; this.planHedef = o.no; h.isaretle(this.no, this.isaretler(d, o.no)); h.mesaj(this.no, m.donus, soz(hedef ? 'uy' : 'plan', o.ad)); }); return; } }
      de(/olmaz|hayır|yok|başka/.test(s) ? soz('olmaz', d.oyuncu[this.planHedef]?.ad || 'düşman') : /olur|tamam|evet|anlaş|gel/.test(s) ? soz('olur') : soz('anlamadi')); return;
    }
    if (m.tur === 'ozel') {
      if (/müttefik|ittifak|birlik|birlikte|anlaş|dost/.test(s)) { if (d.oyuncu[this.no].elendi) de(soz('hayaletim')); else if (d.ortak(this.no) >= 0) de(soz('doluyum', d.oyuncu[d.ortak(this.no)].ad)); else if (d.oyuncu[m.kim].hain) de(soz('guvenmem')); else { h.dostOl(this.no, m.kim); de(soz('gel')); } } else if (/(vur|ateş|saldır|dokun)/.test(s)) { const o = hedef || this.hedefSec(d); de(o && o.no !== m.kim ? soz('hedefli', o.ad) : soz('pazarlik')); } else de(soz('selam')); return;
    }
    if (rnd() < 1.1 / Math.max(1, m.kac - 1) || (!hedef && s.includes(d.oyuncu[this.no].ad.toLocaleLowerCase('tr').split(' ')[0]))) de(m.tur === 'grup' && hedef ? soz('hedefli', hedef.ad) : soz('selam'), 1100 + rnd() * 1500);
  }
  tepki(d, olay, v, h) {
    if (this.rnd() > .5) return; const ad = no => d.oyuncu[no].ad; let s;
    if (olay === 'batti') s = v.hedef === this.no ? this.soz('battim', ad(v.kim)) : v.kim === this.no ? this.soz('batirdim', ad(v.hedef)) : this.soz('izledim', ad(v.kim)); if (olay === 'ihanet') s = v.kim === this.no ? this.soz('ihanetEttim') : v.kime === this.no ? this.soz('ihaneteUgradim', ad(v.kim)) : this.soz('ihanetGordum', ad(v.kim)); if (olay === 'mini') s = v.kim === this.no ? this.soz('kazandim') : this.soz('kaybettim', ad(v.kim)); if (s) h.mesaj(this.no, 'genel', s);
  }

  /* ---- savaş ---- */
  async joker(d) {
    const { rnd } = this, E = this.gz.jokerler, i = E.findIndex(j => rnd() < (j === 'kalkan' || j === 'ayna' ? .35 + .5 * (this.filo.kalan < 3) : .62)); if (i < 0) return null; const tip = E[i], o = (tip === 'kesif' || tip === 'papagan') && this.hedefSec(d); if (tip === 'kesif') return o ? { tip, hedef: o.no } : null; if (tip !== 'papagan') return { tip }; if (!o) return null;
    /* Papağanı en çok kapalı karesi olan yere uçurur, gördüğüne göre ateş eder */
    const { xy } = d.harita, K = d.sahip.map((s, k) => s === o.no ? k : -1).filter(k => k >= 0), n = k => K.filter(j => !d.acik[j] && Math.abs(xy[j][0] - xy[k][0]) < 2 && Math.abs(xy[j][1] - xy[k][1]) < 2).length, en = Math.max(...K.map(n)); this.planHedef = o.no; return { tip, kare: rnd.sec(K.filter(k => n(k) === en)) };
  }
  papaganGordu(d, v) { this.gordum = v; this.planHedef = v.hedef; }
  async hamle(d, hak) {
    const { rnd } = this, p = this.dusman(d).find(o => o.no === d.sahip[(d.plan[this.no] || [])[0]]), h = p || this.hedefSec(d); if (!h) return { atis: [] };
    /* Yanına düşen top gemisini ele verdiyse arada bir topundan vazgeçip onu kaydırır */
    const f = this.filo, belli = g => g.kare.some(k => d.harita.komsu[k].some(j => d.yakin[j] && d.sahip[j] === this.no)); let kaydir = null; if (hak > 1) for (const g of rnd.karistir(f.gemiler)) if (!kaydir && !g.vurulan.size && rnd() < (belli(g) ? .22 : .015)) for (const y of rnd.karistir([0, 1, 2, 3])) if (!kaydir && f.kayabilir(g, YON[y], d.acik)) { kaydir = { gemi: f.gemiler.indexOf(g), yon: y }; hak--; }
    const atis = [], at = (no, k) => { if (k !== undefined) atis.push({ hedef: no, kare: k }); }; for (const k of d.plan[this.no] || []) if (atis.length < hak && d.sahip[k] === h.no && !d.acik[k]) at(h.no, k); const sandik = d.yuzen.filter(k => this.dusman(d).some(o => o.no === d.sahip[k])); if (atis.length < hak && sandik.length && rnd() < .45) { const k = rnd.sec(sandik); at(d.sahip[k], k); }
    while (atis.length < hak) { const k = this.hedefKare(d, h.no, atis.map(a => a.kare)); if (k === undefined) break; at(h.no, k); }
    for (const o of this.dusman(d)) if (d.savasta(this.no, o.no)) at(o.no, this.hedefKare(d, o.no, atis.map(a => a.kare)));   // savaş ilanı: o rakibe bir atış fazla
    this.planHedef = -1; this.gordum = null; return kaydir ? { atis, kaydir } : { atis };
  }

  /* ---- diplomasi ---- */
  async ittifak(d) {
    const { rnd } = this, b = d.ortak(this.no), kal = o => o.gemi - o.batan.length, sag = d.oyuncu.filter(o => !o.elendi && o.no !== this.no); if (b >= 0) return rnd() < (sag.length === 2 ? .3 : .12) + .1 * (kal(d.oyuncu[b]) > 3) ? { boz: true } : null;
    const lider = sag.slice().sort((x, y) => this.guc(d, y) - this.guc(d, x))[0], L = sag.filter(o => d.ortak(o.no) < 0 && !o.hain && (o !== lider || sag.length < 2)), s = sag.find(o => this.dostu(d, o.no) && d.ortak(o.no) < 0 && !o.hain); if (s && rnd() < .5) return { teklif: s.no }; return L.length && rnd() < .72 ? { teklif: rnd.sec(L).no } : null;
  }
  async teklifSec(d, gelen) { const { rnd } = this, L = gelen.filter(no => rnd() < (d.oyuncu[no].hain ? .1 : this.dostu(d, no) ? .97 : .78)); const s = L.find(no => this.dostu(d, no)); if (s !== undefined) return s; return L.length ? L.sort((a, b) => this.guc(d, d.oyuncu[a]) - this.guc(d, d.oyuncu[b]))[0] : -1; }
  async savasIlan(d) { const { rnd } = this, L = this.dusman(d); if (!L.length || rnd() > .42) return -1; const v = L.find(o => o.no === d.oyuncu[this.no].sonVuran); return (v && rnd() < .6 ? v : L.sort((a, b) => this.guc(d, b) - this.guc(d, a))[0]).no; }

  async jokerSec(uc) { return { i: this.rnd.tam(uc.length) }; }
  async miniSec(L) { return this.rnd.tam(L.length); }
  async hayalet(d) { const s = d.oyuncu.filter(o => !o.elendi); return { kime: this.rnd.sec(s).no, tip: this.rnd() < .5 ? 'destek' : 'lanet' }; }

  /* Minigame: gerçek zamanda ilerler, yarış şeridinde görünür. canli.seviye insanın kendi ortalamasına göre botları yaklaştırır (çekişmeli kalsın). */
  async mini(tip, soru, c) {
    const { rnd } = this, h = this.z.hiz * this.beceri * c.seviye, s = this.z.savrukluk; let t = 0; const adim = async (sn, v, yazi) => { t += sn; await c.bekle(sn * 1000); c.bildir(this.no, v, yazi); };
    switch (tip) {
      case 'matematik': { let ceza = 0; for (const [i, q] of soru.sorular.entries()) { await adim((.85 + q.zor * 1.25 + rnd() * .8) * h, (i + 1) / soru.sorular.length, i + 1); if (rnd() < .045 * s) ceza += 3; } return { deger: t + ceza }; }
      case 'sayi': { const n = soru.dizi.length; for (let i = 1; i <= n; i++) await adim((.45 + rnd() * .85) * h, i / n, i); return { deger: t + (rnd() < .25 * s ? 1 : 0) }; }
      case 'refleks': { const L = []; for (const [i, q] of soru.deneme.entries()) { const v = rnd() < .07 * s ? .9 : (.25 + rnd() * .16) * h; L.push(v); const o = L.reduce((a, b) => a + b, 0) / L.length; await adim(q.bekle + (q.tuzak ? 1.3 : 0) + v + 1, yarisYeri(i + 1, soru.deneme.length, (o - .2) * 2.2), Math.round(o * 1000)); } return { deger: L.reduce((a, b) => a + b, 0) / L.length }; }
      case 'marti': { let f = 0, sr = 0; for (const [i, q] of soru.turlar.entries()) { f += Math.round(Math.abs(rnd() + rnd() - 1) * q.n * .2 * s * c.seviye); const g = 2 + rnd() * 3; sr += g; await adim(3.05 + g + 1.3, yarisYeri(i + 1, 3, f / 14), f); } return { deger: f, sure: sr }; }
      case 'talim': { const hdf = Math.max(3, Math.round((soru.enCok * .55 + (rnd() + rnd() - 1) * 7) / h)); let p = 0; const T = MINI.talim.sure; while (t < T - 1) { const g = .8 + rnd() * 1.6; p = Math.min(hdf, Math.round(hdf * Math.min(1, (t + g) / (T - 1)) + (rnd() - .5) * 1.5)); await adim(Math.min(g, T - t), Math.min(1, Math.max(0, p) / soru.hedef), Math.max(0, p)); } return { deger: hdf }; }
      case 'gemiyarisi': { const n = 44; for (let i = 1; i <= n; i++) await adim((26 / n) * soru.uzun / 3165 * (.82 + rnd() * .36) * (.45 + .55 * h) + (rnd() < .036 * s ? 2.1 : 0), i / n, i); return { deger: t }; }      // arada bir kaza yapar
      case 'menzil': { let p = 0, son = 0; const T = MINI.menzil.sure; for (let i = 0; i < soru.hedefler.length; ) { const g = 1.9 + rnd() * 1.5; if (t + g > T) break; const v = rnd() < sinirla((.6 - i * .028) / h, .12, .95); if (v) { i++; p++; son = t + g; } await adim(g, Math.min(1, p / 10), p); } if (t < T) await adim(T - t, Math.min(1, p / 10), p); return { deger: p, sure: son }; }
      case 'kart': { const n = soru.kartlar.length / 2; for (let i = 1; i <= n; i++) await adim((i < 3 ? 4.6 : i < 6 ? 4.1 : 2.5) * (.6 + rnd() * .75) * h, i / n, i); return { deger: t }; }
      case 'sure': { let f = 0; for (const [i, x] of soru.hedefler.entries()) { const u = Math.abs(rnd() + rnd() + rnd() - 1.5) * .15 * (x - 3) * h * (.6 + .4 * s) + .03; f += u; await adim(1.1 + x + (rnd() < .5 ? u : -u) + 1.9, yarisYeri(i + 1, soru.hedefler.length, f / 3), i + 1); } return { deger: Math.round(f * 1000) / 1000 }; }
      case 'bilardo': { let p = 0; for (let i = 0; i < soru.vurus && p < 8; i++) { p = Math.min(8, p + (rnd() < .66 / h ? 1 + (rnd() < .28 / h) : 0)); await adim(5 + rnd() * 3.5, p / 8, p); } return { deger: p, sure: t }; }
    }
  }
  /* Tabanca: çoğunlukla rastgele; ustalar rakibin sık durduğu yere sıkar, kendi yerini tekrarlamaz. */
  async tabanca(du) {
    const { rnd } = this, O = du.gecmis[1 - du.taraf].map(x => x.yer), B = du.gecmis[du.taraf]; let nisan = rnd.tam(3), yer = rnd.tam(3); if (O.length && rnd() < 1 - this.z.savrukluk * .5) nisan = O[O.length - 1 - rnd.tam(Math.min(2, O.length))]; if (B.length && B[B.length - 1].yer === yer && rnd() < .5) yer = (yer + 1 + rnd.tam(2)) % 3; return { nisan, yer };
  }
  /* Düello: rüzgârı ve engelleri hesaba katıp vuran, arada bir sürpriz balondan da geçen bir eğim ve güç arar, becerisine göre sapar; atış yaptıkça düzelir, dürbünü varsa neredeyse şaşmaz. */
  async nisan(du) {
    const { rnd } = this, t = du.taraf, balonla = !!du.engel.surpriz?.length && rnd() < .45, dene = (aci, guc) => { const u = ucur({ x: du.x[t], yon: t ? -1 : 1, aci, guc, ruzgar: du.ruzgar, hedefX: du.x[1 - t], ada: du.ada, engel: du.engel, iz: false }); return { aci, guc, e: (u.isabet ? 0 : Math.abs(u.sapma) + (u.sonuc === 'su' ? 0 : 60)) + (!balonla || u.olay.some(o => o.tip === 'surpriz') ? 0 : 16) }; }; let en = null; for (let i = 0; i < 190 && !(en && en.e === 0); i++) { const v = i < 120 || !en ? dene(rnd.ara(.55, 1.32), rnd.ara(.35, 1)) : dene(en.aci + rnd.ara(-.08, .08), en.guc + rnd.ara(-.05, .05)); if (!en || v.e < en.e) en = v; }
    const s = .2 * this.z.savrukluk / (1 + du.tur * .13) * (du.guc[t].durbun ? .12 : 1), yuv = v => Math.round(v * 1e4) / 1e4; return { aci: yuv(Math.max(.15, Math.min(1.45, en.aci + (rnd() + rnd() - 1) * s))), guc: yuv(Math.max(.05, Math.min(1, en.guc + (rnd() + rnd() - 1) * s * .75))) };
  }
  async ruzgar() { const y = this.rnd.sec([[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]); return { x: y[0], y: y[1] }; }
}
