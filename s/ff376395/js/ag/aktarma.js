/* AKTARMA — hesapsız ve kurulumsuz çok oyunculu. Telefonlar herkese açık, ücretsiz mesaj aktarıcıları (MQTT) üstünden konuşur; Firebase kurulursa onun yerine o kullanılır, oyun aynı kalır.
   · Her yazma bir işlemdir: { t: ortak saat, n, k: yazan, v } ve kendi yoluna "saklı" olarak yayınlanır. Herkes işlemleri kendi ağacına uygular; aynı yolda yeni olan kazanır, bir kez yazılanlarda (cevap, kurulum) ilk olan.
   · Mesajlar oda kodundan üretilen anahtarla şifrelenir (AES-GCM); aktarıcı ve başkaları içeriği göremez, konu adında da kod yazmaz. Saklı mesajlar birkaç saatte kendiliğinden silinir.
   · Bütün aktarıcılara birden yazılır: biri çökse, tıkansa ya da birinin ağında kapalı olsa oyun sürer; iki telefonun ortak tek bir aktarıcısı olması yeter.
   · Aktarıcının mesaj saklamasına güvenilmez (dolu olunca sessizce saklamıyorlar): gelen kapıyı çalar (kapi), içeridekilerden biri odanın bütün hâlini anlatır (tam). Kopup dönen de, eksiği olduğunu nabızdan anlayan da aynı yolla tamamlanır. */
import { Agac, zamanla, siraNo } from './agac.js';
import { Mqtt } from './mqtt.js';
const KIM = 'oyun-kim', YEDEK = 'oyun-oda-yedek', ILK = /\/(bilgi|kur)$|\/(cevap|basla)\/[^/]+$/, bic = L => [...L].map(b => b.toString(16).padStart(2, '0')).join(''), yeni = (a, b) => a.t - b.t || a.n - b.n || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0), bekle = ms => new Promise(r => setTimeout(r, ms)), hata = neden => Object.assign(new Error(neden), { neden });
/* Yolun aktarıcıda ne kadar saklanacağı (saniye); 0: saklanmaz, yalnız o an bağlı olanlara gider */
const omur = y => /\/(canli|soru|ozet)\//.test(y) || /^(saat|kapi|tam)\//.test(y) ? 0 : /^var\//.test(y) ? 150 : /\/yon\//.test(y) ? 400 : /^mac\//.test(y) ? 4 * 3600 : 8 * 3600;
export class AktarmaAg {
  static async ac(adresler, { hiz = 1, kim } = {}) { return new AktarmaAg(adresler, hiz, kim); }
  constructor(adresler, hiz, kim) {
    this.tur = 'aktarma'; this.kodBoy = 6; this.adresler = adresler; this.hiz = hiz; let ben = kim; try { ben ||= localStorage.getItem(KIM); } catch { /* özel pencere */ } ben ||= 'k' + bic(crypto.getRandomValues(new Uint8Array(8))); try { if (!kim) localStorage.setItem(KIM, ben); } catch { /* özel pencere */ } this.ben = ben; this.fark = 0; this.n = 0; this.H = new Set(); this.DF = new Set(); this.kopus = {}; this.sifirla();
    const dinle = (k, ad, f) => k?.addEventListener?.(ad, f), uyan = () => this.M.forEach(m => m.uyan()); dinle(globalThis, 'pagehide', () => { this.yedekle(); for (const [y, v] of Object.entries(this.kopus)) this.yaz(y, v).catch(() => {}); }); dinle(globalThis, 'online', uyan); dinle(globalThis, 'pageshow', uyan); dinle(globalThis.document, 'visibilitychange', () => { if (document.hidden) this.yedekle(); else uyan(); });
  }
  /* Odadan çıkınca bağlantılar kapanır (son mesajlar gitsin diye kısa süre sonra). */
  birak() { const { kod } = this; setTimeout(() => { if (this.kod === kod) this.sifirla(); }, 900); }
  sifirla() { clearTimeout(this.yz); clearTimeout(this.kz); this.C?.forEach(c => clearTimeout(c.z)); this.M?.forEach(m => m.kapat()); Object.assign(this, { M: [], agac: new Agac(), E: new Map(), G: new Map(), C: new Map(), T: new Map(), kuyruk: [], sira: Promise.resolve(), kod: null, odaSoz: null, icerde: false, esit: false, acilan: 0, anlatildi: 0, sonKapi: 0, yz: 0, kz: 0, esliyor: null }); }
  saat() { return Date.now() + (this.kay || 0); }                       // cihazın kendi saati (testler kaydırır)
  simdi() { return this.saat() + this.fark; }
  uyku(ms) { return new Promise(r => setTimeout(r, ms / this.hiz)); }
  get bagli() { return this.M.some(m => m.acik); }

  /* Ekran için: kaç aktarıcı açık (lamba: 0 kapalı, 1 bağlanıyor, 2 açık) ve takılırsa sebebi gösteren kısa döküm */
  hal() { return { acik: this.M.filter(m => m.acik).length, lamba: this.adresler.map((_, i) => this.M[i]?.acik ? 2 : this.M[i]?.w ? 1 : 0) }; }
  rapor() { return this.adresler.map((a, i) => { const m = this.M[i], ad = a.replace(/^\w+:\/\//, '').split(/[:/]/)[0].split('.').slice(-2, -1)[0]; return `${ad} ${m?.acik ? m.sure + ' ms' + (m.saklar ? '' : ' (saklamıyor)') : m?.neden || 'bağlanıyor'}`; }).join(' · '); }

  /* Odaya bağlanır: anahtar üretilir, aktarıcıların hepsi birden açılır. yeni_: oda şimdi kuruluyor, içeride kimse yok; ilk aktarıcı açılınca hazırdır. */
  oda(yol, yeni_) { const kod = yol.split('/')[1]; if (this.kod !== kod) { this.sifirla(); this.kod = kod; this.odaSoz = this.odaAc(kod, yeni_).catch(e => { if (this.kod === kod) this.sifirla(); throw e; }); } return this.odaSoz; }
  async odaAc(kod, yeni_) {
    const S = crypto.subtle, h = new TextEncoder(), a = await S.importKey('raw', h.encode(kod), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: h.encode('korsan-denizi/1'), iterations: 120000 }, a, 384)), anahtar = await S.importKey('raw', b.slice(16, 48), 'AES-GCM', false, ['encrypt', 'decrypt']); if (this.kod !== kod) throw hata('vazgecildi'); this.kok = 'kd1/' + bic(b.subarray(0, 16)) + '/'; this.anahtar = anahtar; if (!yeni_) this.yedekOku(kod);
    this.adresler.forEach((adres, i) => { const gor = new Map(), m = this.M[i] = new Mqtt(adres, this.kok + '#', { acildi: () => { this.acilan ||= Date.now(); this.durum(); if (this.icerde) { if (this.hal().acik === 1) this.esle(); else this.eksikSor(); } setTimeout(() => this.eksikTamamla(m, gor), 1500 / this.hiz); this.kuyrukBosalt(); }, kapandi: () => { gor.clear(); this.durum(); }, geldi: (konu, bayt, sakli) => { this.sira = this.sira.then(() => this.geldi(konu, bayt, gor, sakli)).catch(() => {}); } }); });
    if (yeni_) { const t0 = Date.now(); while (!this.bagli) { if (this.kod !== kod) throw hata('vazgecildi'); if (Date.now() - t0 > 20000) throw hata('baglanti'); await bekle(40); } this.esit = this.icerde = true; }
  }
  /* Odayı arar: kapıyı çala çala, bulunana ya da süre dolana kadar. Önce içeridekilerin anlattığına, kimse cevap vermiyorsa aktarıcıda saklı kalanlara ya da cihazdaki yedeğe bakılır. ilerle(hal): ekran için. Vazgeçmek: sifirla(). */
  async bul(kod, { sure = 8000 } = {}) {
    const no = this.araNo = (this.araNo || 0) + 1; await this.oda('odalar/' + kod); const t0 = Date.now(); let gordu = 0, kapi = 0;
    while (!this.icerde) {
      if (this.kod !== kod) throw hata('vazgecildi'); if (this.araNo !== no) return false; const t = Date.now();
      if (this.agac.al(`odalar/${kod}/bilgi`)) { gordu ||= t; if (this.bagli && (this.anlatildi || t - Math.max(gordu, this.acilan) > 1700)) { if (this.anlatildi) await this.esitle(); else if (!this.esit) this.fark = Math.max(this.fark, Math.max(0, ...[...this.E.values()].map(o => o.t)) + 1 - this.saat()); if (this.kod !== kod) throw hata('vazgecildi'); this.icerde = true; this.yedekle(); break; } } else if (t - t0 > sure) return false;
      if (this.bagli && t - kapi > 1100) { kapi = t; this.kapiCal(); } await bekle(40);
    }
    return true;
  }

  /* KAPI: "içeride kimse var mı?" oz: bendeki kayıtların özeti; cevap verende de aynıysa yalnız "eksiğin yok" denir. */
  kalici() { const mac = this.agac.al(`odalar/${this.kod}/bilgi/mac`) || 0; return [...this.E].filter(([y]) => { const m = /^mac\/(\d+)\//.exec(y); return omur(y) > 3000 && (!m || +m[1] === mac); }); }
  ozet() { const L = this.kalici(); let s = 0; for (const [, o] of L) s = (s + o.t % 1e9 + o.n * 7919) % 2147483647; return L.length + '.' + s; }
  kapiCal(kime) { this.sonKapi = Date.now(); return this.yayinla('kapi/' + this.ben, { no: Math.random().toString(36).slice(2, 9), oz: this.icerde ? this.ozet() : '', kime }); }
  /* Kopup dönünce ya da kayıtlar tutmayınca: eksikler istenir, gelene kadar (en çok 2 saniye) beklenir. kime: yalnız o cevaplasın */
  esle(kime) { return this.esliyor ||= (async () => { this.anlatildi = 0; for (let i = 0; i < 40 && !this.anlatildi && this.kod; i++) { if (i % 14 === 0) this.kapiCal(kime); await bekle(50); } await this.sira; })().finally(() => { this.esliyor = null; }); }
  eksikSor() { if (this.kz || Date.now() - this.sonKapi < 4000 / this.hiz) return; this.kz = setTimeout(() => { this.kz = 0; if (this.icerde) this.kapiCal(); }, 300 / this.hiz); }
  /* Önce odaya ilk giren cevaplar, o yoksa sıradaki; biri anlatınca ötekiler susar. */
  cevapla(kim, o) { const c = this.C.get(kim); if (c) { c.o = o; return; } const K = this.agac.al(`odalar/${this.kod}/kisi`) || {}, V = this.agac.al(`odalar/${this.kod}/var`) || {}, t = this.simdi(), L = Object.keys(K).filter(u => u === this.ben || (u !== kim && V[u]?.acik && !V[u].gizli && t - V[u].t < 9000 / this.hiz)).sort((a, b) => (K[a].sira || 0) - (K[b].sira || 0) || (a < b ? -1 : 1)), y = { o }; y.z = setTimeout(() => { this.C.delete(kim); this.anlat(kim, y.o); }, Math.max(0, L.indexOf(this.ben)) * 350 / this.hiz); this.C.set(kim, y); }
  async anlat(kim, { no, oz }) { const t = this.simdi(), ayni = oz === this.ozet(), S = new Set(this.kalici().map(([y]) => y)), L = ayni ? [] : [...this.E].filter(([y, o]) => S.has(y) || (omur(y) && omur(y) <= 3000 && t - o.t < omur(y) * 1000)), P = [[]]; let b = 0; for (const x of L) { const n = JSON.stringify(x).length; if (b + n > 20000) { P.push([]); b = 0; } P[P.length - 1].push(x); b += n; } for (let i = 0; i < P.length; i++) await this.yayinla('tam/' + kim, { no, k: this.ben, i, n: P.length, L: P[i] }); }
  anlatti(o) { for (const [y, q] of o.L) this.isle(y, q); const a = o.no + o.k, T = this.T.get(a) || new Set(); T.add(o.i); this.T.set(a, T); if (T.size >= o.n) { this.T.clear(); this.anlatildi = Date.now(); } }

  /* YEDEK: odanın son hâli cihazda da durur. Telefon arka plandaki sayfayı boşaltıp yeniden yüklerse (WhatsApp'tan link gönderirken sık olur) oda buradan geri kurulur. */
  yedekle() { clearTimeout(this.yz); this.yz = 0; if (!this.icerde) return; try { localStorage.setItem(YEDEK, JSON.stringify({ kod: this.kod, t: Date.now(), fark: this.fark, esit: this.esit, L: this.kalici() })); } catch { /* yer yok ya da özel pencere */ } }
  yedekOku(kod) { try { const y = JSON.parse(localStorage.getItem(YEDEK) || 'null'); if (y?.kod !== kod || Date.now() - y.t > 6 * 36e5) return; this.fark = y.fark || 0; this.esit = !!y.esit; for (const [a, o] of y.L) this.isle(a, o); } catch { /* yedek yok */ } }
  durum() { const b = this.bagli; clearTimeout(this.dz); if (b === this.sonDurum) return; const haber = () => { if (this.bagli !== this.sonDurum) { this.sonDurum = this.bagli; this.H.forEach(f => f(this.sonDurum)); } }; if (b) haber(); else this.dz = setTimeout(haber, 1500 / this.hiz); }

  /* ORTAK SAAT: telefonların saati birbirini tutmayabilir. Odaya giren, içeridekilere birkaç kez saat sorar; en hızlı cevaba göre kendi saatini kaydırır. Kuranın saati esastır (s: 1). Girişte kimse yoksa sonradan biri gelince yeniden sorulur. */
  async esitle() {
    if (this.esitliyor) return; this.esitliyor = true; const { kod } = this, B = new Map(), C = []; this.saatGeldi = o => { const t = B.get(o.no); if (!t) return; B.delete(o.no); const rtt = Date.now() - t; C.push({ rtt, s: o.s, fark: o.c + rtt / 2 - this.saat() }); };
    for (let i = 0; i < 6; i++) { const no = Math.random().toString(36).slice(2, 10); B.set(no, Date.now()); this.yayinla('saat/' + this.ben, { no }); await bekle(70); } const t0 = Date.now(); while (C.length < 4 && Date.now() - t0 < (C.length ? 1200 : 3000)) await bekle(20);
    this.saatGeldi = null; this.esitliyor = false; const en = C.sort((a, b) => b.s - a.s || a.rtt - b.rtt)[0]; if (this.kod === kod && en) { this.fark = Math.round(en.fark); this.esit = !!en.s; }
  }

  async sifrele(y, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), v = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(y) }, this.anahtar, new TextEncoder().encode(JSON.stringify(o)))), p = new Uint8Array(12 + v.length); p.set(iv); p.set(v, 12); return p; }
  async geldi(konu, bayt, gor, sakli) {
    if (!konu.startsWith(this.kok) || bayt.length < 29) return; const y = konu.slice(this.kok.length), iz = bayt.subarray(0, 12).join(); let o = this.G.get(iz); if (o) { if (omur(y)) gor.set(y, o); return; }      // aynı ileti öteki aktarıcıdan da geldi
    try { o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bayt.subarray(0, 12), additionalData: new TextEncoder().encode(y) }, this.anahtar, bayt.subarray(12)))); } catch { return; } this.G.set(iz, o); if (this.G.size > 900) for (const k of [...this.G.keys()].slice(0, 300)) this.G.delete(k);
    const [tur, kim] = y.split('/'); if (tur === 'saat') { if (o.c !== undefined) { if (kim === this.ben) this.saatGeldi?.(o); } else if (kim !== this.ben && this.icerde && (this.esit || this.ben < kim)) this.yayinla(y, { no: o.no, c: this.simdi(), s: this.esit ? 1 : 0 }); return; }
    if (tur === 'kapi') { if (kim !== this.ben && this.icerde && (!o.kime || o.kime === this.ben)) { if (o.kime) this.anlat(kim, o); else this.cevapla(kim, o); } return; } if (tur === 'tam') { if (kim === this.ben) this.anlatti(o); else { clearTimeout(this.C.get(kim)?.z); this.C.delete(kim); } return; }
    const g = gor.get(y); if (!g || yeni(o, g) > 0) gor.set(y, o); this.isle(y, o); if (sakli || o.k === this.ben || !this.icerde) return; if (!this.esit && Date.now() - (this.sonSaat || 0) > 8000) { this.sonSaat = Date.now(); this.esitle(); } if (tur === 'var' && o.v?.n > this.kalici().length) this.eksikSor();
  }
  /* Bir işlemi ağaca uygular. Üst yolda daha yeni bir yazma varsa etkisizdir; alt yollardaki daha yeniler üstüne yeniden konur. */
  isle(y, o) {
    const e = this.E.get(y), ilk = ILK.test('/' + y); if (e) { const s = yeni(o, e); if (!s) return; if (ilk ? s > 0 : s < 0) { if (ilk) this.savun(y, e); return; } } const p = y.split('/'); for (let i = p.length - 1; i > 0; i--) { const u = this.E.get(p.slice(0, i).join('/')); if (u && yeni(u, o) > 0) return; }
    this.E.set(y, o); if (this.icerde && !this.yz && omur(y) > 3000) this.yz = setTimeout(() => this.yedekle(), 4000); const kok = `odalar/${this.kod}/`, alt = [...this.E].filter(([a]) => a.startsWith(y + '/')).sort((a, b) => yeni(a[1], b[1])); this.agac.yaz(kok + y, o.v ?? null); for (const [a, q] of alt) if (yeni(q, o) > 0) this.agac.yaz(kok + a, q.v ?? null); else this.E.delete(a); if (e && ilk) this.DF.forEach(f => f(kok + y, o.v));
  }
  /* Bir kez yazılanlardan birinin değeri sonradan değişince (geç gelen daha eski yazma) haber verir; sabitle: tartışma bitsin diye değeri hepsinden önce yazılmış sayar (yalnız lider kullanır, oda-kanal.js). */
  degisince(f) { this.DF.add(f); return () => this.DF.delete(f); }
  sabitle(yol, v) { const y = yol.split('/').slice(2).join('/'), e = this.E.get(y); if (!e) return; const o = { t: e.t - 1, n: ++this.n, k: this.ben, v }; this.isle(y, o); this.yayinla(y, o); }
  /* Bir kez yazılan yola sonradan başka değer yazıldıysa, aktarıcıda saklı kalan da ilk değer olsun diye ilki yeniden yayınlanır. */
  savun(y, e) { this.S ||= new Set(); if (this.S.has(y)) return; this.S.add(y); setTimeout(() => { this.S.delete(y); this.yayinla(y, e); }, (100 + Math.random() * 900) / this.hiz); }

  /* Söz: en az bir aktarıcı aldı. Hiçbiri bağlı değilse sıraya girer, bağlanınca gider. */
  async yayinla(y, o, bir) { const s = omur(y), kok = this.kok, p = await this.sifrele(y, o); if (kok !== this.kok) return false; const L = this.M.filter(m => m.acik); if (!L.length) { if (!s || bir) return false; this.kuyruk = this.kuyruk.filter(k => k.y !== y); return new Promise(r => this.kuyruk.push({ y, o, r })); } return Promise.any(L.map(m => m.yolla(kok + y, p, { sakli: s > 0, omur: s || 30 }).then(v => v || Promise.reject()))).catch(() => s && !bir ? this.uyku(400).then(() => this.yayinla(y, o)) : false); }
  kuyrukBosalt() { const L = this.kuyruk; this.kuyruk = []; for (const k of L) this.yayinla(k.y, k.o).then(k.r); }
  /* Bir aktarıcıya sonradan (yeniden) bağlanınca, onda eksik kalan kendi yazdıklarım tamamlanır. */
  async eksikTamamla(m, gor) { await this.sira; for (const [y, o] of this.E) { if (o.k !== this.ben || !m.acik) continue; const s = omur(y), g = gor.get(y); if (s && (!g || yeni(o, g)) && this.simdi() - o.t < s * 1000) { m.yolla(this.kok + y, await this.sifrele(y, o), { sakli: true, omur: s }); gor.set(y, o); await this.uyku(15); } } }

  /* Odaya yalnız bilgi ya da kişi okunarak girilir; çıkılan odanın geç kalan işleri bağlantıyı yeniden açmaz. */
  acikMi(yol) { if (this.kod !== yol.split('/')[1]) throw new Error('oda kapalı'); }
  async oku(yol) { if (/\/(bilgi|kisi)(\/|$)/.test(yol)) { if (!this.icerde || this.kod !== yol.split('/')[1]) await this.bul(yol.split('/')[1]); } else this.acikMi(yol); await this.sira; const v = this.agac.al(yol); return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; }
  op(v) { const t = Math.round(this.simdi()); return { t, n: ++this.n, k: this.ben, v: zamanla(v, t) ?? null }; }
  async yaz(yol, v) { this.acikMi(yol); const y = yol.split('/').slice(2).join('/'), o = this.op(/^var\/[^/]+$/.test(y) && v ? { ...v, n: this.kalici().length } : v); this.isle(y, o); return this.yayinla(y, o); }
  guncelle(o) { return Promise.all(Object.entries(o).map(([y, v]) => this.yaz(y, v))); }
  /* İlk yazan kazanır: aktarıcı aldıktan sonra kısa bir an beklenir; bu sırada başkasının daha erken yazdığı görülürse onunki geçerlidir. Bağlantı yokken beklenir, dönünce önce eksikler tamamlanır: o arada yerine yazılmışsa geç kalan cevap hiç gönderilmez. */
  async ilkYaz(yol, v) {
    if (yol.endsWith('/bilgi')) await this.oda(yol, true); else { this.acikMi(yol); await this.odaSoz; } const y = yol.split('/').slice(2).join('/'), { kod } = this;
    while (this.kod === kod) { const e = this.agac.al(yol); if (e !== null) return e; if (this.bagli && !this.esliyor) { const o = this.op(v); if (await this.yayinla(y, o, true)) { await this.uyku(70); await this.sira; if (this.kod !== kod) return null; this.isle(y, o); return this.agac.al(yol); } } await bekle(40); } return null;
  }
  async ekle(yol, v) { const k = siraNo(Math.round(this.simdi())); await this.yaz(`${yol}/${k}`, v); return k; }
  dinle(yol, f) { return this.agac.dinle(yol, f); }
  dinleEk(yol, f) { return this.agac.dinle(yol, f, true); }
  async kopunca(yol, v) { this.kopus[yol] = v; }
  async kopuncaBirak(yol) { delete this.kopus[yol]; }
  baglanti(f) { this.H.add(f); f(this.bagli); return () => this.H.delete(f); }
  async olc(yol, v) { const t = performance.now(); await this.yaz(yol, v); return Math.max(1, Math.round((performance.now() - t) * this.hiz)); }
}
