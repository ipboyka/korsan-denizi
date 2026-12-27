/* HAKEM — oyunun akışı ve kuralları. Ekranı ve ağı bilmez:
   · kaptanlara soru sorar; cevaplar soru kanalından gelir (kanal.js). Aynı cevaplar aynı oyunu verir: çok oyunculuda her cihaz kendi hakemini yürütür, sayfası kapanan defteri okuyup kaldığı yere döner.
   · bunun için zarlar konuya bağlıdır (zar('savas')), soruların cevaplanma sırası sonucu değiştirmez.
   · olan biteni yay(olay) ile duyurur ve gösterimin bitmesini bekler.
   Bir tur: [plan] → savaş (joker, hedef, atışlar) → [iki turda bir diplomasi] → tur sonu oyunu. */
import { rastgele, karma, FILO, YON } from './araclar.js';
import { Kapma } from './kapma.js';
import { KapmaYurut } from './kapma-yurut.js';
import { Filo } from './filo.js';
import { YerelKanal } from './kanal.js';
import { MINI, TIPLER, soruUret, sirala, tabancaCift } from './mini-kural.js';
import { duelloKur, duelloAkis } from './duello-kural.js';

/* yakin: ıskanın yanında gemi varsa belli olur · ganimet: gemi batıranın kredisi · yuzen: yüzen sürpriz sandıklar · manevra: gemi kaydırmanın bedeli (top) · zafer: düelloda, savaşta daha çok batırana ek can */
export const AYAR = { kapmaSure: 16, kapmaHiz: 4, diplomasiHer: 2, miniHer: 1, hainlik: 4, planSure: 18, enCokTur: 60, yakin: 1, ganimet: 1, yuzen: 1, manevra: 1, zafer: 1 };
/* Yüzen sandığın içi, vurunca belli olur. gulle: gelecek tur bir top fazla · altin: 2 kredi · barut: patlar, yandaki kapalı bir kareyi de vurur · harita: o denizin iki boş karesi açılır · kalkan: gelecek tur kalkanın açık başlar */
export const SANDIK = ['gulle', 'altin', 'barut', 'harita', 'kalkan'];
/* Az top, çok tur: araya daha çok minigame girer (kullanıcı, 26.12.2026). boy: oyunu kuranın seçtiği maç boyu; kısa maçta bir top fazla, uzunda bir top az */
export const turdaAtis = (n, boy = 'orta') => (n > 5 ? 4 : 3) + ({ kisa: 1, uzun: -1 }[boy] || 0);
/* Minigame kredisi, birinciden başlayarak. Az kişide kaybeden az alır, yoksa kaybeden de çok ödül topluyordu (kullanıcı, 26.12.2026). ODUL kredi bir ödül, artanı sonraya kalır. */
export const krediler = n => n === 2 ? [6, 1] : n === 3 ? [6, 2] : [6, 3, 2], ODUL = 6;
/* gemi ve tamir alınır alınmaz işler, ötekiler elde durur. gemi maçta bir kez; tamir yalnız yaralı gemisi olana çıkar. */
export const JOKERLER = ['gemi', 'kesif', 'atis', 'kalkan', 'papagan', 'ayna', 'tamir'], EN_COK_JOKER = 2;

export class Hakem {
  constructor({ oyuncular, harita, tohum, yay, bekle, ayar = {}, seviye, kanal }) {
    this.tohum = tohum; this.yay = yay; this.bekle = bekle; this.ayar = { ...AYAR, ...ayar }; this.seviye = seviye || (() => 1); this.kaptan = oyuncular.map(o => o.kaptan); this.kanal = kanal || new YerelKanal(); this.kanal.hakem = this; this.kalkan = []; this.ayna = []; this.korunan = {}; this.ekAtis = []; this.hediye = [];
    this.gz = oyuncular.map(() => ({ filo: null, jokerler: [] })); this.kaptan.forEach((k, no) => { k.gz = this.gz[no]; });      // gizli bilgiler: filolar ve jokerler. Ekran yalnız kendininkini gösterir
    const d = this.d = {
      n: oyuncular.length, harita, tur: 0, asama: 'kapma', kalkan: [], ayna: [], sahip: null, acik: Array(harita.xy.length).fill(null), ittifak: [], savas: [], yuzen: [], yakin: [], plan: {}, kapma: null,
      oyuncu: oyuncular.map((o, no) => ({ no, ad: o.ad, renk: o.renk, bot: o.bot ?? !!o.kaptan.bot, gemi: FILO.length, batan: [], elendi: 0, ek: 0, hain: 0, sonHedef: -1, sonVuran: -1, atis: 0, isabet: 0, batirdi: 0, birinci: 0, ihanet: 0, sandik: 0, yakin: 0, kaydi: 0, sektirdi: 0, alan: 1, kredi: 0, odul: 0 })),
      ortak: no => { const c = d.ittifak.find(p => p.includes(no)); return c ? (c[0] === no ? c[1] : c[0]) : -1; }, muttefik: (a, b) => a !== b && d.ortak(a) === b,
      savasta: (a, b) => d.savas.some(s => (s.kim === a && s.kime === b) || (s.kim === b && s.kime === a))
    };
  }
  zar(konu) { return rastgele(karma(this.tohum, this.d.tur, konu)); }
  kalan(no) { return this.gz[no].filo.kalan; }
  get sag() { return this.d.oyuncu.filter(o => !o.elendi); }
  hak(no) { return Math.max(1, (this.ayar.atis || turdaAtis(this.d.n)) + this.d.oyuncu[no].ek) + (this.ekAtis[no] ? 1 : 0); }
  /* konu: soru adı; kimler: sorulanlar (-1: oyunun ortak sorusu, tek cihaz cevaplar). gelince(no, cevap): cevaplar tek tek geldikçe */
  async sor(konu, kimler, f, gelince) { const L = {}, a = `${this.d.tur}.${konu}`, kalan = new Set(kimler), duyur = () => { if (kimler[0] >= 0) this.yay({ tip: 'bekleyen', konu, kalan: [...kalan], hepsi: kimler }); }; if (kimler.length) duyur(); await Promise.all(kimler.map(async no => { L[no] = await this.kanal.sor(a, no, () => f(this.kaptan[no], no)); kalan.delete(no); gelince?.(no, L[no]); duyur(); })); return L; }
  isaretle(no, kareler) { this.kanal.yayin('isaret', { no, kareler }); this.isaretGeldi(no, kareler); }
  isaretGeldi(no, kareler) { const { d } = this; if (d.asama !== 'plan') return; d.plan[no] = kareler; this.yay({ tip: 'isaret', no }); const o = d.ortak(no); if (o >= 0 && d.oyuncu[o].bot && this.kanal.lider) this.kaptan[o].isaretGordu?.(d, no, this); }
  /* Özel konuşmada anlaşılan bot, sıradaki diplomasi turunda o kaptana sıcak davranır. */
  dostOl(no, kim) { this.kanal.yayin('dost', { no, kim }); this.dostGeldi(no, kim); }
  dostGeldi(no, kim) { const { dost } = this.kaptan[no]; if (dost) dost[kim] = this.d.tur; }
  /* Seçim yaparken bakılan, henüz onaylanmamış seçenek: öteki ekranlarda canlı görünür, oyunu etkilemez. konu: odul | oyun | gemi (ek gemisini yerleştiriyor) */
  bakis(no, konu, i) { this.kanal.yayin('bakis', { no, konu, i }); }
  /* Tepki: kaptanın bir anlık yüzü (tepki.js). Oyunu etkilemez; z aynı tepkinin art arda gönderilebilmesi için */
  tepkiVer(no, i) { this.kanal.yayin('tepki', { no, i, z: Date.now() % 1e7 }); }
  /* Öteki cihazlardan gelen anlık bilgiler (çok oyunculu) */
  yayinGeldi(tip, v) { if (tip === 'isaret') this.isaretGeldi(v.no, v.kareler || []); else if (tip === 'dost') this.dostGeldi(v.no, v.kim); else if (tip === 'ilerleme' || tip === 'bakis' || tip === 'tepki') this.yay({ tip, ...v }); }
  mesaj() {}                                                            // botların yazdıkları; sohbeti ekran bağlar (oyun.js)
  /* Botların sohbet tepkisi; oyunun gidişini etkilemez. */
  tepki(olay, v) { if (this.kanal.geride || !this.kanal.lider) return; const b = this.kaptan.filter((k, no) => k.tepki && this.d.oyuncu[no].bot); if (b.length) b[Math.floor(Math.random() * b.length)].tepki(this.d, olay, v, this); }

  async oyna() {
    const { d } = this;
    await this.kapma(); await this.yerlesim();
    for (;;) {
      d.tur++; this.kanal.denetle?.(d.tur, this.ozet()); this.sandikKoy(); await this.planla(); d.asama = 'savas'; await this.yay({ tip: 'tur', tur: d.tur });
      await this.jokerler(); await this.savas();
      if (this.duelloMu()) break;
      if (d.n > 2) await this.diplomasi();
      if (d.tur % this.ayar.miniHer === 0) await this.minigame();
    }
    return this.duello();
  }

  async kapma() {
    const { d, ayar, kanal } = this, son = ayar.kapmaSure * ayar.kapmaHiz, K = d.kapma = new Kapma(d.harita, d.n, karma(this.tohum, 'kapma'), son); d.sahip = K.sahip; let Y = null;
    if (!kanal.hazir('0.kapma')) {
      await this.yay({ tip: 'kapma-basla' }); await kanal.bulusma('0.kapma'); await this.yay({ tip: 'kapma-say' });
      Y = new KapmaYurut(K, { son, botlar: Object.fromEntries(d.oyuncu.filter(o => o.bot).map(o => [o.no, this.kaptan[o.no].kapmaAyar])) });
      await kanal.kapma(Y, { bekle: this.bekle, hiz: ayar.kapmaHiz, dinle: f => { for (const k of this.kaptan) if (k.yonGonder !== undefined) k.yonGonder = f; }, goster: (r, kalan) => this.yay({ tip: 'kapma-adim', ...r, kalan }), duzelt: () => this.yay({ tip: 'kapma-duzelt' }) });
    }
    K.oku((await this.sor('kapma', [-1], () => K.yaz()))[-1]); const eklenen = K.tamamla(); d.oyuncu.forEach(o => { o.alan = K.alan[o.no]; });
    await this.yay({ tip: 'kapma-bitti', eklenen, sira: d.oyuncu.slice().sort((a, b) => b.alan - a.alan || a.no - b.no).map(o => o.no) });
  }

  async yerlesim() {
    const { d } = this, hepsi = d.oyuncu.map(o => o.no); d.asama = 'yerlesim'; hepsi.forEach(no => { this.gz[no].filo = new Filo(d.harita, d.sahip.reduce((L, p, k) => (p === no && L.push(k), L), [])); }); await this.yay({ tip: 'yerlesim' });
    const F = await this.sor('yerlestir', hepsi, k => k.yerlestir(d)); for (const no of hepsi) if (!this.gz[no].filo.oku(F[no])) this.gz[no].filo.diz(this.zar('filo' + no)); await this.yay({ tip: 'yerlesti' });
  }

  /* Müttefikler savaştan önce baş başa konuşur, haritada hedef işaretler. */
  async planla() {
    const { d } = this; d.plan = {}; if (!d.ittifak.length) return; d.asama = 'plan'; await this.yay({ tip: 'plan', ciftler: d.ittifak });
    await this.sor('plan', d.ittifak.flat(), (k, no) => k.plan(d, d.ortak(no), this)); await this.yay({ tip: 'plan-bitti' });
  }

  /* Papağanın uçtuğu yer: rakip denizindeki bir karenin çevresindeki 3 × 3 alanın o denize ait kareleri */
  papaganAlani(no, kare) { const { d } = this, p = d.sahip[kare], { xy } = d.harita; if (!(p >= 0) || p === no || d.oyuncu[p].elendi || d.muttefik(no, p)) return []; const [x, y] = xy[kare]; return xy.map(([a, b], k) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2 && d.sahip[k] === p ? k : -1).filter(k => k >= 0); }
  /* Joker, hedef seçmeden önce kullanılır; keşif hemen açar. Turda bir tane. Kimin elinde ne olduğu ve kimin ne kullandığı herkese açıktır (kullanıcı, 26.12.2026). */
  async jokerler() {
    const { d } = this, eller = Object.fromEntries(this.sag.filter(o => this.gz[o.no].jokerler.length).map(o => [o.no, this.gz[o.no].jokerler.slice()])), kim = Object.keys(eller).map(Number); this.kalkan = Array(d.n).fill(0); d.kalkan = []; this.ayna = Array(d.n).fill(0); d.ayna = []; this.hediye.forEach((v, no) => { if (v && !d.oyuncu[no].elendi) { this.kalkan[no] = 1; d.kalkan.push(no); } }); this.hediye = []; if (d.kalkan.length) await this.yay({ tip: 'hediye', L: d.kalkan.slice() }); this.korunan = {}; this.ekAtis = Array(d.n).fill(0); if (!kim.length) return;
    const coz = (no, j) => ({ no, joker: j && eller[no].includes(j.tip) && (j.tip !== 'kesif' || this.gz[j.hedef]) && (j.tip !== 'papagan' || this.papaganAlani(no, j.kare).length) ? j.tip : null, hedef: j?.tip === 'papagan' ? d.sahip[j.kare] ?? -1 : j?.hedef ?? -1, kare: j?.kare }); await this.yay({ tip: 'joker-basla', eller });
    const J = await this.sor('joker', kim, k => k.joker(d), (no, j) => this.yay({ tip: 'joker-secti', ...coz(no, j) })), L = kim.map(no => coz(no, J[no])).filter(x => x.joker);
    for (const { no, joker } of L) { const E = this.gz[no].jokerler; E.splice(E.indexOf(joker), 1); if (joker === 'kalkan') { this.kalkan[no]++; if (!d.kalkan.includes(no)) d.kalkan.push(no); } if (joker === 'ayna') { this.ayna[no] = 1; d.ayna.push(no); } if (joker === 'atis') this.ekAtis[no] = 1; } await this.yay({ tip: 'joker-bitti', L });
    for (const { no, joker, hedef } of L) if (joker === 'kesif') { const kareler = this.gz[hedef].filo.bosKareler(2, d.acik, this.zar('kesif' + no)); kareler.forEach(k => { d.acik[k] = 'i'; }); this.yakinla(); await this.yay({ tip: 'kesif', kim: no, hedef, kareler }); }
    for (const { no, joker, hedef, kare } of L) if (joker === 'papagan') { const kareler = this.papaganAlani(no, kare), G = kareler.filter(k => !d.acik[k] && this.gz[hedef].filo.dolu(k)), bulunan = G.length ? this.zar('papagan' + no).sec(G) : -1; this.kaptan[no].papaganGordu?.(d, { hedef, kareler, bulunan }); await this.yay({ tip: 'papagan', kim: no, hedef, kare, kareler, bulunan }); }      // alan herkese, bulunan parça yalnız kullanana görünür
  }

  /* Açılmış boş karenin (çapraz değil) yanında, aynı denizde hâlâ kapalı bir gemi parçası varsa o kare "yakın" sayılır. Bilgi herkese açıktır ve hep bugünkü durumu gösterir: yandaki parça vurulunca ya da gemi kayınca söner. */
  yakinMi(k) { const { d } = this, p = d.sahip[k], f = this.ayar.yakin && this.gz[p]?.filo; return !!f && d.harita.komsu[k].some(j => d.sahip[j] === p && !d.acik[j] && !!f.dolu(j)); }
  yakinla() { const { d } = this; if (this.ayar.yakin) d.yakin = d.acik.map((a, k) => a === 'i' && this.yakinMi(k)); }
  /* Yüzen sandık: her tur bir denizde (5 ve daha çok kişide iki denizde), altında gemi olmayan kapalı bir karede durur; yerini herkes görür. İlk vuran içindekini alır, kimse vurmazsa başka denize sürüklenir. Denizler sırayla gezilir ki herkesin payı eşit olsun. */
  sandikKoy() { const { d } = this; d.yuzen = []; if (!this.ayar.yuzen) return; const r = this.zar('yuzen'), S = this.sag.map(o => o.no), L = [...S.filter(no => !this.sandikli?.includes(no)), ...S.filter(no => this.sandikli?.includes(no))]; if (!this.sandikli) r() < .5 && L.reverse(); this.sandikli = []; for (const no of d.n > 2 ? [...r.karistir(L.slice(0, -1)), L[L.length - 1]] : L) { if (d.yuzen.length >= (d.n > 4 ? 2 : 1)) break; const [k] = this.gz[no].filo.bosKareler(1, d.acik, r); if (k !== undefined) { d.yuzen.push(k); this.sandikli.push(no); } } }
  /* Müttefike, batmışa, kendine ateş edilemez; hak aşılamaz. Savaşta olunan rakibe ilk atış haktan düşmez. */
  gecerli(no, atis, hak) {
    const { d } = this, ilk = new Set(), L = []; let harcanan = 0; for (const a of atis || []) { const h = d.oyuncu[a.hedef]; if (!h || a.hedef === no || h.elendi || d.muttefik(no, a.hedef) || d.sahip[a.kare] !== a.hedef || L.some(x => x.kare === a.kare)) continue; if (d.savasta(no, a.hedef) && !ilk.has(a.hedef)) ilk.add(a.hedef); else if (harcanan++ >= hak) continue; L.push({ hedef: a.hedef, kare: a.kare }); } return L;
  }
  kaydir(no, { gemi, yon }) { const f = this.gz[no].filo, g = f.gemiler[gemi], y = YON[yon], v = g && y && f.kayabilir(g, y, this.d.acik); if (!v || v.some(k => this.d.yuzen.includes(k))) return null; const eski = g.kare; g.kare = v; return { gemi, eski }; }
  async savas() {
    const { d } = this, sag = this.sag, hak = d.oyuncu.map(o => this.hak(o.no)), H = await this.sor('hamle', sag.map(o => o.no), (k, no) => k.hamle(d, hak[no])), A = {};
    for (const o of sag) { const h = H[o.no] || {}, v = h.kaydir ? this.kaydir(o.no, h.kaydir) : null; A[o.no] = this.gecerli(o.no, h.atis, v ? Math.max(0, hak[o.no] - this.ayar.manevra) : hak[o.no]); o.ek = 0; if (v) { o.kaydi++; this.yakinla(); await this.yay({ tip: 'kaydir', kim: o.no, ...v }); } }
    const sira = this.zar('sira').karistir(sag.map(o => o.no)), atislar = [], enCok = Math.max(0, ...sira.map(p => A[p].length)); for (let i = 0; i < enCok; i++) for (const p of sira) if (A[p][i]) atislar.push({ kim: p, ...A[p][i] });
    for (const a of atislar) {
      const o = d.oyuncu[a.kim], h = d.oyuncu[a.hedef]; o.sonHedef = a.hedef; h.sonVuran = a.kim; if (!a.barut && !a.yansima) o.atis++;
      /* Kalkan ilk gelen topu seker ve o kareyi tur bitene kadar korur: aynı kareye kaç top gelirse gelsin seker, o karesi vurulmayan gemi de batmaz. Korunan yalnız o karedir; geminin öteki kareleri de sekseydi yeri belli olurdu. */
      if (this.korunan[a.hedef] === a.kare) { a.sonuc = 'k'; h.sektirdi++; continue; } if (this.kalkan[a.hedef] > 0) { h.sektirdi++; this.kalkan[a.hedef]--; this.korunan[a.hedef] = a.kare; a.sonuc = 'k'; continue; }
      /* Ayna ilk gelen topu atanın denizinde kapalı bir kareye geri yollar; yansıyan top yeniden yansımaz */
      if (this.ayna[a.hedef] > 0 && !a.yansima) { this.ayna[a.hedef]--; h.sektirdi++; a.sonuc = 'k'; a.ayna = true; const geri = d.acik.map((v, k) => !v && d.sahip[k] === a.kim && !atislar.some(x => x.kare === k) ? k : -1).filter(k => k >= 0); if (geri.length) atislar.splice(atislar.indexOf(a) + 1, 0, { kim: a.hedef, hedef: a.kim, kare: this.zar('ayna' + a.kare).sec(geri), yansima: true }); continue; }
      if (d.acik[a.kare]) { a.sonuc = d.acik[a.kare] === 'i' ? 'i' : 'v'; a.tekrar = true; continue; }
      const r = this.gz[a.hedef].filo.atesAl(a.kare); a.sonuc = d.acik[a.kare] = r.v ? 'v' : 'i';
      if (r.v) o.isabet++; else { a.yakin = this.yakinMi(a.kare); if (a.yakin && !a.yansima) o.yakin++; if (d.yuzen.includes(a.kare)) this.sandikAc(a, atislar); }
      if (r.batan) { a.batan = r.batan; h.batan.push(r.batan); if (h.batan.length > h.gemi) h.gemi = h.batan.length; o.batirdi++; if (this.ayar.ganimet) { a.ganimet = this.ayar.ganimet; o.kredi += a.ganimet; } r.batan.kare.forEach(k => { d.acik[k] = 'b'; }); }
    }
    this.yakinla();
    this.dusen = sag.filter(o => this.kalan(o.no) === 0); this.dusen.forEach(o => { o.elendi = d.tur; });
    await this.yay({ tip: 'atislar', atislar, elenen: this.dusen.map(o => o.no) });
    const b = atislar.find(a => a.batan); if (b) this.tepki('batti', b); d.savas = []; d.ittifak = d.ittifak.filter(([a, b]) => !d.oyuncu[a].elendi && !d.oyuncu[b].elendi);   // savaş ilanı yalnız bir savaş turu sürer
  }

  sandikAc(a, atislar) {
    const { d } = this, r = this.zar('sandik' + a.kare), o = d.oyuncu[a.kim], kapali = L => L.filter(k => d.sahip[k] === a.hedef && !d.acik[k] && !atislar.some(x => x.kare === k)); d.yuzen = d.yuzen.filter(k => k !== a.kare); o.sandik++; a.sandik = r.sec(SANDIK); let yan = kapali(d.harita.komsu[a.kare]); if (a.sandik === 'barut' && !yan.length) a.sandik = 'gulle';
    if (a.sandik === 'gulle') o.ek++; else if (a.sandik === 'altin') o.kredi += 2; else if (a.sandik === 'kalkan') this.hediye[a.kim] = 1; else if (a.sandik === 'barut') atislar.splice(atislar.indexOf(a) + 1, 0, { kim: a.kim, hedef: a.hedef, kare: r.sec(yan), barut: true }); else { a.acilan = r.karistir(kapali([...this.gz[a.hedef].filo.deniz]).filter(k => !this.gz[a.hedef].filo.dolu(k))).slice(0, 2); a.acilan.forEach(k => { d.acik[k] = 'i'; }); }
  }

  duelloMu() { const { d, sag } = this; return d.tur >= this.ayar.enCokTur || (d.n === 2 ? d.oyuncu.some(o => this.kalan(o.no) <= 1) : sag.length <= 2); }

  /* Diplomasi turu: 1) herkes aynı anda teklif gönderir (ya da ihanet eder)  2) teklifler görünür  3) teklif alan birini seçer  4) sonuç  5) savaş ilanı  6) sonuç */
  async diplomasi() {
    const { d, ayar } = this; d.oyuncu.forEach(o => { if (o.hain) o.hain--; }); if (this.sag.length < 3 || d.tur % ayar.diplomasiHer) return;
    d.asama = 'diplomasi'; await this.yay({ tip: 'diplomasi' }); const sag = this.sag.map(o => o.no), I = await this.sor('ittifak', sag, k => k.ittifak(d)), ihanet = [], uygun = no => sag.includes(no) && d.ortak(no) < 0;
    for (const kim of sag) if (I[kim]?.boz && d.ortak(kim) >= 0) { const kime = d.ortak(kim); d.ittifak = d.ittifak.filter(p => !p.includes(kim)); d.oyuncu[kim].hain = ayar.hainlik; d.oyuncu[kim].ihanet++; ihanet.push({ kim, kime }); }
    const teklif = sag.filter(kim => I[kim]?.teklif !== undefined && I[kim].teklif !== kim && uygun(kim) && uygun(I[kim].teklif)).map(kim => ({ kim, kime: I[kim].teklif }));
    await this.yay({ tip: 'teklifler', teklif, ihanet }); if (ihanet.length) this.tepki('ihanet', ihanet[0]);
    if (teklif.length) {
      const gelen = no => teklif.filter(t => t.kime === no).map(t => t.kim), C = await this.sor('teklif', sag.filter(no => gelen(no).length), (k, no) => k.teklifSec(d, gelen(no))), sonuc = teklif.map(t => ({ ...t, kabul: false }));
      // birinin teklifini kabul edenin kendi teklifi düşer; bir kişi tek ittifakta olur
      for (const t of this.zar('teklif').karistir(sonuc)) if (C[t.kime] === t.kim && !(C[t.kim] >= 0 && C[t.kim] !== t.kime) && uygun(t.kim) && uygun(t.kime)) d.ittifak.push([t.kim, t.kime]);
      sonuc.forEach(t => { t.kabul = d.muttefik(t.kim, t.kime); }); await this.yay({ tip: 'ittifak-sonuc', sonuc });
    }
    const S = await this.sor('savasilan', sag, k => k.savasIlan(d)), ilan = sag.filter(kim => S[kim] >= 0 && S[kim] !== kim && sag.includes(S[kim]) && !d.muttefik(kim, S[kim])).map(kim => ({ kim, kime: S[kim] })); d.savas = ilan; await this.yay({ tip: 'savas-sonuc', ilan });
  }

  async minigame() {
    const { d } = this, r = this.zar('mini'), tip = this.siradaki || r.sec(TIPLER), soru = soruUret(tip, r.tam(1e9)), hepsi = d.oyuncu.map(o => o.no); d.asama = 'mini'; let biten = 0, sonuc;
    await this.yay({ tip: 'mini-basla', mini: tip }); await this.kanal.bulusma(`${d.tur}.mini`); await this.yay({ tip: 'mini-say', mini: tip }); if (MINI[tip].turnuva) sonuc = await this.turnuva(); else {
      const canli = { hiz: 1, seviye: this.seviye(tip), bekle: ms => this.bekle(ms / canli.hiz), bildir: (no, v) => { this.kanal.yayin('ilerleme', { no, v }); this.yay({ tip: 'ilerleme', no, v }); } };
      /* insanların hepsi bitirince botlar hızlanır, kimse uzun beklemez */
      const insan = new Set(d.oyuncu.filter(o => !o.bot).map(o => o.no)), S = await this.sor('mini', hepsi, k => k.mini(tip, soru, canli), no => { insan.delete(no); if (!insan.size) canli.hiz = 2.5; this.yay({ tip: 'mini-bitiren', no, sira: ++biten }); }); sonuc = hepsi.map(no => ({ no, ...(S[no] || { deger: MINI[tip].az ? 999 : 0 }) }));
    }
    const sira = sirala(tip, sonuc, this.zar('esit')), bir = d.oyuncu[sira[0].no]; bir.birinci++; const pay = krediler(d.n), kazanc = sira.slice(0, pay.length).map((x, i) => { const o = d.oyuncu[x.no]; o.kredi += pay[i]; return { no: x.no, art: pay[i], toplam: o.kredi, odul: o.kredi >= ODUL }; });
    await this.yay({ tip: 'mini-sonuc', mini: tip, sira, soru, kazanc }); this.tepki('mini', { kim: bir.no });
    /* 6 kredisi dolan herkes aynı anda ödülünü seçer: yaşayan joker, hayalet bir dokunuş. Ne seçtiği herkese görünür; ek geminin yeri görünmez. */
    const hak = d.oyuncu.filter(o => o.kredi >= ODUL).map(o => o.no), uc = {}; for (const no of hak) { const o = d.oyuncu[no]; o.kredi -= ODUL; o.odul++; if (!o.elendi) uc[no] = this.zar('odul' + no).karistir(JOKERLER.filter(j => j === 'gemi' ? !o.ekGemi : j === 'tamir' ? this.yarali(no) : true)).slice(0, 3); }
    if (hak.length) {
      const coz = (no, v) => !uc[no] ? { kim: no, kime: this.sag.some(o => o.no === v?.kime) ? v.kime : -1, etki: v?.tip === 'destek' ? 'destek' : 'lanet' } : { kim: no, joker: uc[no][v?.i ?? 0] || uc[no][0], kare: v?.kare }, secti = (no, v) => { const { kare, ...x } = coz(no, v); return this.yay({ tip: 'odul-secti', ...x }); }; await this.yay({ tip: 'odul-basla', hak, uc });
      const [J, H] = await Promise.all([this.sor('jokersec', hak.filter(no => uc[no]), (k, no) => k.jokerSec(uc[no], d), secti), this.sor('hayalet', hak.filter(no => !uc[no]), k => k.hayalet(d), secti)]), L = hak.map(no => coz(no, (uc[no] ? J : H)[no]));
      for (const x of L) { const { kim, joker, kare, kime, etki } = x;
        const o = d.oyuncu[kim], gz = this.gz[kim]; if (etki) { if (kime >= 0) d.oyuncu[kime].ek += etki === 'destek' ? 1 : -1; } else if (joker === 'gemi') { o.ekGemi = true; if (gz.filo.ekGemi(d.acik, this.zar('ekgemi' + kim), kare)) o.gemi++; } else if (joker === 'tamir') x.kareler = this.tamir(kim); else { gz.jokerler.push(joker); if (gz.jokerler.length > EN_COK_JOKER) gz.jokerler.shift(); }
      } this.yakinla(); await this.yay({ tip: 'oduller', L: L.map(({ kare, ...x }) => x) });
    }
    const son = sira[sira.length - 1].no, secenek = r.karistir(TIPLER.filter(t => t !== tip)).slice(0, 3); await this.yay({ tip: 'oyun-sec', kim: son, L: secenek }); this.siradaki = secenek[(await this.sor('minisec', [son], k => k.miniSec(secenek)))[son]] || secenek[0];
    await this.yay({ tip: 'mini-secildi', kim: son, mini: this.siradaki, L: secenek });
  }
  /* Tamir: en çok vurulmuş, batmamış gemi onarılır; vurulan kareleri yeniden kapanır. Yerini gören unutmaz, ama gemi yeniden kaydırılabilir. */
  yarali(no) { return this.gz[no].filo.gemiler.filter(g => g.vurulan.size && g.vurulan.size < g.boy).sort((a, b) => b.vurulan.size - a.vurulan.size || b.boy - a.boy || a.no - b.no)[0]; }
  tamir(no) { const g = this.yarali(no); if (!g) return []; const L = [...g.vurulan]; L.forEach(k => { this.d.acik[k] = null; }); g.vurulan.clear(); this.yakinla(); return L; }
  /* Kişi sayısı tek kalınca bir kaptan o turu maç yapmadan geçer: en az ödül kazanan; eşitse en az gemisi, o da eşitse en az karesi olan, o da eşitse kura. Bir kez geçen, başka aday varken yeniden geçmez. */
  bayBul(L, gecen, asama) {
    const { d } = this, z = this.zar('bay' + asama), olc = no => { const o = d.oyuncu[no]; return [o.odul, o.elendi ? 0 : o.gemi - o.batan.length, o.alan]; }, A = L.filter(no => !gecen.has(no)), S = (A.length ? A : L).map(no => ({ no, o: olc(no), z: z() })).sort((a, b) => a.o[0] - b.o[0] || a.o[1] - b.o[1] || a.o[2] - b.o[2] || a.z - b.z), [x, y] = S; gecen.add(x.no);
    return { no: x.no, haric: !!A.length && A.length < L.length, neden: !y ? 'odul' : ['odul', 'gemi', 'kare'][x.o.findIndex((v, i) => v !== y.o[i])] || 'kura' };
  }
  /* Tabanca Düellosu: ikişer ikişer, kaybeden elenir. Finalde (iki kişide tek düelloda) iki can, önceki eşleşmelerde bir can: kalabalıkta turnuva uzamasın. Eşler aynı anda düello yapar; her ekran kendi düellosunu gösterir. */
  async turnuva() {
    const { d } = this, K = d.oyuncu.map(o => ({ no: o.no, asama: 0, vurus: 0, zafer: 0 })), gecen = new Set(); let L = this.zar('eslesme').karistir(K.map(k => k.no)), asama = 0;
    while (L.length > 1) {
      asama++; const by = L.length % 2 ? this.bayBul(L, gecen, asama) : null, bay = by ? by.no : -1, E = L.filter(no => no !== bay), cift = []; for (let i = 0; i + 1 < E.length; i += 2) cift.push([E[i], E[i + 1]]); const son = cift.length === 1 && bay < 0, can = son ? 2 : 1; await this.yay({ tip: 'tabanca-esler', asama, cift, bay, neden: by?.neden, haric: by?.haric, son });
      const S = await Promise.all(cift.map(async kisi => { const { kaz, du } = await tabancaCift({ kisi, can, yay: o => this.yay(o), sor: async (t, du) => (await this.sor(`tabanca${asama}-${kisi.join('-')}.${du.tur}`, [kisi[t]], k => k.tabanca(du)))[kisi[t]] || { nisan: 1, yer: 1 } }); kisi.forEach((no, t) => { K[no].vurus += du.vurus[t]; }); K[kisi[kaz]].zafer++; K[kisi[1 - kaz]].asama = asama; return { kaz: kisi[kaz], kay: kisi[1 - kaz] }; }));
      L = [...(bay >= 0 ? [bay] : []), ...S.map(s => s.kaz)]; await this.yay({ tip: 'tabanca-sonuc', asama, sonuc: S, bay, son });
    }
    K[L[0]].asama = asama + 1; return K.map(k => ({ no: k.no, deger: k.asama * 100 + k.zafer * 10 + Math.min(9, k.vurus), yazi: k.asama > asama ? 'ayakta kaldı' : k.asama === asama ? 'finalde vuruldu' : `${k.asama}. turda vuruldu` }));
  }

  async duello() {
    const { d } = this, L = this.sag.sort((a, b) => this.kalan(b.no) - this.kalan(a.no) || a.no - b.no); d.ittifak = []; d.tur++;
    for (const o of (this.dusen || []).slice().sort((a, b) => b.isabet - a.isabet || a.no - b.no)) if (L.length < 2 && !L.includes(o)) L.push(o);   // aynı turda batanlar düelloya çıkar
    const kisi = L.slice(0, 2).map(o => o.no), izleyen = d.oyuncu.filter(o => !kisi.includes(o.no)).map(o => o.no), zafer = this.ayar.zafer && d.n > 2 ? Math.sign(d.oyuncu[kisi[0]].batirdi - d.oyuncu[kisi[1]].batirdi) : 0, du = this.du = duelloKur(kisi, kisi.map(no => this.kalan(no)), this.zar('ada'), zafer); d.asama = 'duello'; await this.yay({ tip: 'duello-basla', du });
    const kaz = await duelloAkis(du, { zar: t => this.zar('duello' + t), ruzgar: async t => Object.values(await this.sor(`ruzgar${t}`, izleyen, k => k.ruzgar(du))), nisan: async du => { const N = await this.sor(`nisan${du.tur}`, kisi, (k, no) => k.nisan({ ...du, taraf: kisi.indexOf(no) })); return kisi.map(no => N[no]); }, yay: o => this.yay(o) });
    const sira = [kisi[kaz], kisi[1 - kaz], ...d.oyuncu.filter(o => izleyen.includes(o.no)).sort((a, b) => b.elendi - a.elendi || b.isabet - a.isabet || a.no - b.no).map(o => o.no)];
    d.asama = 'sonuc'; await this.yay({ tip: 'sonuc', sira, du }); return sira;
  }
  /* Durumun özeti: çok oyunculuda cihazlar bunu karşılaştırır, ayrışan defteri baştan okur. */
  ozet() { const { d } = this; return karma(d.tur, d.sahip?.join(''), d.acik.map(a => a || '.').join(''), d.oyuncu.map(o => [o.elendi, o.ek, o.isabet, o.birinci, o.kredi, o.odul, o.batan.length].join()).join(';'), JSON.stringify(d.ittifak), this.gz.map(g => (g.filo?.gemiler || []).map(x => x.kare.join('.')).join() + g.jokerler.join()).join('|')); }
}
