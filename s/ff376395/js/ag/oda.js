/* ODA — kurma, kodla ya da linkle katılma, kimlerin bağlı olduğu, ping, maçı başlatma, sohbetin durduğu yer. Hangi bağlantıyı (firebase.js ya da yerel.js) kullandığını bilmez.
   Veri: odalar/KOD/ bilgi · ayar · kisi/uid · var/uid (bağlı mı, ping) · mac/no (kurulum, cevap defteri, anlık bilgiler; bkz. oda-kanal.js) · sohbet/kanal · kutu/uid (gruplarım) */
import { ZAMAN } from './agac.js';
import { SURUM } from '../kanal.js';
import { BOT_ADI } from '../bot.js';
import { rastgele } from '../araclar.js';
import { Ozel } from './ozel.js';
const HARF = 'ABCDEFGHJKLMNPRSTUVYZ', NABIZ = 4000, SUS = 13000; /* Kod 4 harf; aktarıcıda (aktarma.js) kod aynı zamanda şifre anahtarı olduğu için 6 harf */ export const EN_COK = 8, ODA_SURUM = SURUM * 10 + 1;      // SUS: bu kadar süre ses gelmeyen kopmuş sayılır · ODA_SURUM: oyunun sürümü + bağlantı dilinin sürümü (biri değişince eski sayfayla yeni sayfa aynı odaya giremez)
/* Yapıştırılan link ya da davet yazısının içindeki kod da bulunur */
export const kodBul = m => { const s = String(m || ''), l = /oda=([a-z]{4,6})/i.exec(s) || /kodu?\s*:\s*([a-z]{4,6})(?![a-z])/i.exec(s); return kodDuzelt(l ? l[1] : s); };
export const kodDuzelt = m => [...String(m || '').toUpperCase()].filter(h => HARF.includes(h)).join('').slice(0, 6);
const hata = neden => Object.assign(new Error(neden), { neden }), gizliMi = () => !!globalThis.document?.hidden;
export class Oda {
  static async kur(ag, kim) {
    for (let i = 0; i < 9; i++) { const kod = Array.from({ length: ag.kodBoy || 4 }, () => HARF[Math.floor(Math.random() * HARF.length)]).join(''), im = Math.floor(Math.random() * 1e9), e = await ag.ilkYaz(`odalar/${kod}/bilgi`, { kurulus: ZAMAN, kurucu: ag.ben, surum: ODA_SURUM, durum: 'bekleme', mac: 0, im }); if (e?.im !== im) continue; const o = new Oda(ag, kod); o.bilgi = e; await o.gir(kim, {}); ag.kullan?.(kod); ag.temizle?.(); return o; } throw hata('kurulamadi');
  }
  /* sure: oda ne kadar aranacak (ekran üç dakika verir: kuran o an başka uygulamadaysa dönünce bulunur) */
  static async katil(ag, kod, kim, { sure } = {}) {
    if (ag.bul && !await ag.bul(kod, { sure })) throw hata('yok'); const b = await ag.oku(`odalar/${kod}/bilgi`); if (!b) throw hata('yok'); if (b.surum !== ODA_SURUM) throw hata(b.surum > ODA_SURUM ? 'benEski' : 'odaEski'); const K = await ag.oku(`odalar/${kod}/kisi`) || {}; if (!K[ag.ben] && Object.keys(K).length >= EN_COK) throw hata('dolu');
    const o = new Oda(ag, kod); o.bilgi = b; await o.gir(kim, K); return o;
  }
  constructor(ag, kod) { this.ag = ag; this.hiz = ag.hiz || 1; this.kod = kod; this.yol = 'odalar/' + kod; this.ben = ag.ben; this.bilgi = {}; this.ayar = { bot: 0, zorluk: 'orta' }; this.kisi = {}; this.var = {}; this.pingler = []; this.kayip = {}; this.bagli = true; this.F = new Set(); this.S = new Map(); this.sohbetF = null; this.dur = []; this.gelis = this.bas = Math.round(ag.simdi()); }
  dinle(f) { this.F.add(f); return () => this.F.delete(f); }
  haber() { const t = this.ag.simdi(); for (const uid of Object.keys(this.kisi)) { if (this.durumu(uid) === 'bagli') delete this.kayip[uid]; else this.kayip[uid] ??= t; } for (const f of [...this.F]) f(); }

  /* kim.donus: odaya geri dönen, içerideki adını ve bayrağını korur */
  async gir(kim, K) {
    if (kim.donus && K[this.ben]) kim = K[this.ben];
    const { ag, yol, ben } = this, dolu = new Set(Object.entries(K).filter(([u]) => u !== ben).map(([, k]) => k.renk)), renk = dolu.has(kim.renk) ? [...Array(8).keys()].find(r => !dolu.has(r)) ?? kim.renk : kim.renk;
    if (ag.tur === 'aktarma') this.ozel = await Ozel.ac(); const ek = this.ozel ? { a: this.ozel.acik } : {}; await ag.yaz(`${yol}/kisi/${ben}`, { ad: (kim.ad || 'Kaptan').slice(0, 12), renk, sira: K[ben]?.sira ?? ZAMAN, hazir: false, ...ek }); this.kisi = { ...K, [ben]: { ad: kim.ad || 'Kaptan', renk, sira: K[ben]?.sira ?? ag.simdi() } };
    const al = (ad, vars) => this.dur.push(ag.dinle(`${yol}/${ad}`, v => { this[ad] = v || vars; this.haber(); if (ad === 'kisi') this.kanallar(); })); al('bilgi', this.bilgi); al('ayar', { bot: 0, zorluk: 'orta' }); al('kisi', this.kisi); al('var', {}); this.dur.push(ag.dinle(`${yol}/var/${ben}/b`, b => { if (b > this.bas && !this.kapali) this.devral?.(); }));      // aynı kişi odayı başka sekmede açtı: son açılan sürdürür
    this.dur.push(ag.baglanti(b => { const once = this.bagli; this.bagli = b; if (b) { ag.kopunca(`${yol}/var/${ben}/acik`, false).catch(() => {}); this.nabiz(); } if (once !== b) this.haber(); })); this.sayac = setInterval(() => { this.nabiz(); this.haber(); }, NABIZ / this.hiz); this.gizF = () => this.nabiz(); globalThis.document?.addEventListener('visibilitychange', this.gizF);
  }
  /* Nabız: "buradayım" bilgisi; onayı gelene kadar geçen süre pingdir (son üç ölçümün ortancası). */
  async nabiz() { if (this.kapali || this.olcum) return; this.olcum = true; try { const ms = await this.ag.olc(`${this.yol}/var/${this.ben}`, { acik: true, gizli: gizliMi(), t: ZAMAN, ping: this.ping || 0, b: this.bas }); this.pingler = [...this.pingler, ms].slice(-3); } catch { /* yeniden bağlanınca sürer */ } this.olcum = false; }
  get ping() { const L = this.pingler.slice().sort((a, b) => a - b); return L[L.length >> 1] || 0; }
  /* bagli | arkada (başka uygulamada; telefon sayfayı uyuttuğu için iki dakika sesi çıkmayabilir) | koptu */
  durumu(uid) { if (uid === this.ben) return this.bagli ? 'bagli' : 'koptu'; const v = this.var[uid], sus = v ? this.ag.simdi() - v.t : 0; return !v || !v.acik || sus > (v.gizli ? 12e4 : SUS) / this.hiz ? 'koptu' : v.gizli ? 'arkada' : 'bagli'; }
  pingi(uid) { return uid === this.ben ? this.ping : this.var[uid]?.ping || 0; }
  /* Kaç milisaniyedir ortada yok */
  yokluk(uid) { return this.durumu(uid) === 'bagli' ? 0 : this.ag.simdi() - (this.kayip[uid] ?? this.ag.simdi()); }
  kisiler() { return Object.entries(this.kisi).filter(([, k]) => k?.ad).map(([uid, k]) => ({ uid, ...k, durum: this.durumu(uid), ping: this.pingi(uid) })).sort((a, b) => (a.sira || 0) - (b.sira || 0) || (a.uid < b.uid ? -1 : 1)); }
  /* Odayı kuran; ayrıldıysa ya da koptuysa sıradaki kişi */
  get kurucu() { const L = this.kisiler(), k = L.find(x => x.uid === this.bilgi.kurucu && x.durum !== 'koptu') || L.find(x => x.durum !== 'koptu') || L[0]; return k?.uid; }
  hazirla(v) { return this.ag.yaz(`${this.yol}/kisi/${this.ben}/hazir`, !!v); }
  ayarla(v) { return this.ag.yaz(`${this.yol}/ayar`, { ...this.ayar, ...v }); }
  cikar(uid) { return this.ag.guncelle({ [`${this.yol}/kisi/${uid}`]: null, [`${this.yol}/var/${uid}`]: null }); }

  /* Maç: kurucu başlatır. Koltuklar karışık dağılır, aynı bayrağı seçenlerden sonra gelene boş renk verilir. */
  async baslat() {
    const { ag, yol } = this, no = (this.bilgi.mac || 0) + 1, tohum = Math.floor(Math.random() * 1e9), bos = new Set([...Array(8).keys()]), K = this.kisiler().filter(k => k.durum !== 'koptu').slice(0, EN_COK).map(k => { const renk = bos.has(k.renk) ? k.renk : [...bos][0]; bos.delete(renk); return { ad: k.ad, renk, uid: k.uid }; }), r = rastgele(tohum), n = Math.max(K.length < 2 ? 1 : 0, Math.min(this.ayar.bot || 0, EN_COK - K.length)), B = r.karistir([...bos]).slice(0, n).map(renk => ({ ad: BOT_ADI[renk], renk, bot: true }));
    await ag.ilkYaz(`${yol}/mac/${no}/kur`, { tohum, zorluk: this.ayar.zorluk || 'orta', boy: this.ayar.boy || 'orta', oyuncular: r.karistir([...K, ...B]), t: ZAMAN }); await ag.guncelle({ [`${yol}/bilgi/mac`]: no, [`${yol}/bilgi/durum`]: 'oyun' }); ag.kullan?.(this.kod);
  }
  macKur(no) { return this.ag.oku(`${this.yol}/mac/${no}/kur`); }
  async macBitti(no) { await this.hazirla(false); if (this.bilgi.mac === no && this.bilgi.durum === 'oyun') await this.ag.yaz(`${this.yol}/bilgi/durum`, 'bekleme'); }

  /* Sohbet deposu (sohbet.js): her kanal ayrı yolda durur, özel konuşmayı kurallar yalnız iki kişiye okutur. */
  dinleSohbet(f) { this.sohbetF = f; this.uyeler = {}; this.cozum = Promise.resolve(); this.kanalAc('genel'); this.dur.push(this.ag.dinleEk(`${this.yol}/kutu/${this.ben}`, (id, g) => { this.uyeler[id] = Object.keys(g.uye); f({ tip: 'grup', id, ad: g.ad, uye: Object.keys(g.uye), kuran: g.kuran, eski: g.t < this.gelis }); this.kanalAc(id); })); this.kanallar(); }
  kanalAc(kanal) { if (!this.sohbetF || this.S.has(kanal)) return; this.S.set(kanal, this.ag.dinleEk(`${this.yol}/sohbet/${kanal}`, (k, v) => { const ver = metin => this.sohbetF({ tip: 'mesaj', m: { kanal, kim: v.kim, metin }, eski: v.t < this.gelis }); if (!v.x) return ver(v.metin); if (this.ozel && v.x[this.ben]) this.cozum = this.cozum.then(() => this.ozel.coz(v.x[this.ben], v.a)).then(ver).catch(() => {}); })); }
  /* Kanaldaki insanlar (özel mesajın kapatılacağı kişiler) */
  alicilar(kanal) { const L = kanal[0] === 'g' ? this.uyeler[kanal] || [] : kanal.slice(2).split('_'); return Object.fromEntries(L.filter(u => this.kisi[u]?.a).map(u => [u, this.kisi[u].a])); }
  async yolla(m) { const v = { kim: m.kim, t: ZAMAN }; if (this.ozel && m.kanal !== 'genel') Object.assign(v, { a: this.ozel.acik, x: await this.ozel.kapat(m.metin, this.alicilar(m.kanal)) }); else v.metin = m.metin; return this.ag.ekle(`${this.yol}/sohbet/${m.kanal}`, v); }
  kanallar(botlar = this.botlar || []) { this.botlar = botlar; for (const id of [...Object.keys(this.kisi), ...botlar]) if (id !== this.ben) this.kanalAc('o_' + [id, this.ben].sort().join('_')); }
  get depo() { const oda = this; return this._depo ||= { dinle: f => oda.dinleSohbet(f), gonder: m => { oda.yolla(m).catch(() => {}); }, grupKur(ad, uye) { const id = 'g_' + Math.random().toString(36).slice(2, 10); oda.uyeler[id] = uye; const g = { ad, uye: Object.fromEntries(uye.map(u => [u, true])), kuran: oda.ben, t: ZAMAN }; oda.ag.guncelle(Object.fromEntries(uye.filter(u => !u.startsWith('bot')).map(u => [`${oda.yol}/kutu/${u}/${id}`, g]))).catch(() => {}); return id; } }; }

  /* Sayfa kapanmadan ayrılma. kal: odadaki yeri durur (true), 'sessiz': yalnız dinlemeyi bırakır (başka sekme devraldı). */
  async cik(kal) { if (this.kapali) return; this.kapali = true; clearInterval(this.sayac); globalThis.document?.removeEventListener('visibilitychange', this.gizF); this.dur.forEach(f => f?.()); this.S.forEach(f => f?.()); this.F.clear(); if (kal === 'sessiz') return; try { await this.ag.kopuncaBirak(`${this.yol}/var/${this.ben}/acik`); if (kal) await this.ag.yaz(`${this.yol}/var/${this.ben}/acik`, false); else await this.cikar(this.ben); } catch { /* bağlantı yoksa sunucu kopunca halleder */ } }
}
