/* AKTARMA — hesapsız ve kurulumsuz çok oyunculu. Telefonlar herkese açık, ücretsiz mesaj aktarıcıları (MQTT) üstünden konuşur; Firebase kurulursa onun yerine o kullanılır, oyun aynı kalır.
   · Her yazma bir işlemdir: { t: ortak saat, n, k: yazan, v } ve kendi yoluna "saklı" olarak yayınlanır. Herkes işlemleri kendi ağacına uygular; aynı yolda yeni olan kazanır, bir kez yazılanlarda (cevap, kurulum) ilk olan.
   · Mesajlar oda kodundan üretilen anahtarla şifrelenir (AES-GCM); aktarıcı ve başkaları içeriği göremez, konu adında da kod yazmaz. Saklı mesajlar birkaç saatte kendiliğinden silinir.
   · Aynı anda iki aktarıcıya yazılır: biri çökse, tıkansa ya da birinin ağında kapalı olsa oyun sürer. */
import { Agac, zamanla, siraNo } from './agac.js';
import { Mqtt } from './mqtt.js';
const KIM = 'oyun-kim', ILK = /\/(bilgi|kur)$|\/(cevap|basla)\/[^/]+$/, bic = L => [...L].map(b => b.toString(16).padStart(2, '0')).join(''), yeni = (a, b) => a.t - b.t || a.n - b.n || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
/* Yolun aktarıcıda ne kadar saklanacağı (saniye); 0: saklanmaz, yalnız o an bağlı olanlara gider */
const omur = y => /\/(canli|soru|ozet)\//.test(y) || y.startsWith('saat') ? 0 : /\/var\//.test('/' + y) ? 90 : /\/yon\//.test(y) ? 400 : /^mac\//.test(y) ? 4 * 3600 : 8 * 3600;
export class AktarmaAg {
  static async ac(adresler, { hiz = 1, kim } = {}) { return new AktarmaAg(adresler, hiz, kim); }
  constructor(adresler, hiz, kim) {
    this.tur = 'aktarma'; this.kodBoy = 6; this.adresler = adresler; this.hiz = hiz; let ben = kim; try { ben ||= localStorage.getItem(KIM); } catch { /* özel pencere */ } ben ||= 'k' + bic(crypto.getRandomValues(new Uint8Array(8))); try { if (!kim) localStorage.setItem(KIM, ben); } catch { /* özel pencere */ } this.ben = ben; this.fark = 0; this.n = 0; this.H = new Set(); this.kopus = {}; this.sifirla();
    globalThis.addEventListener?.('pagehide', () => { for (const [y, v] of Object.entries(this.kopus)) this.yaz(y, v).catch(() => {}); }); globalThis.addEventListener?.('online', () => this.M.forEach(m => m.uyan())); globalThis.document?.addEventListener('visibilitychange', () => { if (!document.hidden) this.M.forEach(m => m.uyan()); });
  }
  /* Odadan çıkınca bağlantılar kapanır (son mesajlar gitsin diye kısa süre sonra). */
  birak() { const { kod } = this; setTimeout(() => { if (this.kod === kod) this.sifirla(); }, 900); }
  sifirla() { this.M?.forEach(m => m.kapat()); this.M = []; this.agac = new Agac(); this.E = new Map(); this.kuyruk = []; this.sira = Promise.resolve(); this.kod = null; this.odaSoz = null; }
  saat() { return Date.now() + (this.kay || 0); }                       // cihazın kendi saati (testler kaydırır)
  simdi() { return this.saat() + this.fark; }
  uyku(ms) { return new Promise(r => setTimeout(r, ms / this.hiz)); }
  get bagli() { return this.M.some(m => m.acik); }

  /* Odaya bağlanır: anahtar üretilir, aktarıcılar dinlenir, saklı mesajlar gelene kadar beklenir, saat ötekilere eşitlenir. */
  oda(yol, yeni_) { const kod = yol.split('/')[1]; if (this.kod !== kod) { this.sifirla(); this.kod = kod; this.odaSoz = this.odaAc(kod, yeni_).catch(e => { this.sifirla(); throw e; }); } return this.odaSoz; }
  /* yeni_: oda şimdi kuruluyor, içeride kimse yok; beklemeye ve saat sormaya gerek kalmaz */
  async odaAc(kod, yeni_) {
    const S = crypto.subtle, h = new TextEncoder(), a = await S.importKey('raw', h.encode(kod), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: h.encode('korsan-denizi/1'), iterations: 120000 }, a, 384)); this.kok = 'kd1/' + bic(b.subarray(0, 16)) + '/'; this.anahtar = await S.importKey('raw', b.slice(16, 48), 'AES-GCM', false, ['encrypt', 'decrypt']);
    let sonMesaj = 0, acilan = 0, kurulan = 0; const kur = adres => { const i = kurulan++, gor = new Map(), m = new Mqtt(adres, this.kok + '#', { acildi: () => { acilan ||= Date.now(); this.durum(); setTimeout(() => this.eksikTamamla(m, gor), 1500 / this.hiz); this.kuyrukBosalt(); }, kapandi: () => { gor.clear(); this.durum(); }, geldi: (konu, bayt) => { sonMesaj = Date.now(); this.sira = this.sira.then(() => this.geldi(konu, bayt, gor)).catch(() => {}); } }); this.M[i] = m; }; const [x, y, ...yedek] = this.adresler; kur(x); if (y) kur(y);
    setTimeout(() => { if (this.kod === kod && yedek.length && this.M.filter(m => m.acik).length < 2) kur(yedek[0]); }, 7000); const t0 = Date.now(); while (!acilan) { if (Date.now() - t0 > 15000) throw new Error('aktarıcıya bağlanılamadı'); await this.uyku(40); }
    while (Date.now() - acilan < 500 || (Date.now() - Math.max(acilan, sonMesaj) < 350 && Date.now() - acilan < 5000)) await new Promise(r => setTimeout(r, 40)); await this.sira; if (yeni_) { this.esit = true; return; } for (let i = 0; i < 14 && !this.agac.al(`odalar/${kod}/bilgi`); i++) await new Promise(r => setTimeout(r, 90)); if (this.agac.al(`odalar/${kod}/bilgi`)) await this.esitle();
  }
  durum() { const b = this.bagli; clearTimeout(this.dz); if (b === this.sonDurum) return; const haber = () => { if (this.bagli !== this.sonDurum) { this.sonDurum = this.bagli; this.H.forEach(f => f(this.sonDurum)); } }; if (b) haber(); else this.dz = setTimeout(haber, 1500 / this.hiz); }

  /* ORTAK SAAT: telefonların saati birbirini tutmayabilir. Odaya giren, içeridekilere dört kez saat sorar; en hızlı cevaba göre kendi saatini kaydırır. İlk giren kendi saatini kullanır. */
  async esitle() { let en = null; for (let i = 0; i < 5 && !(i > 1 && !en); i++) { const no = this.ben + i + Math.random().toString(36).slice(2, 6), t0 = Date.now(), c = new Promise(r => { this.saatBekle = { no, r }; }); this.yayinla('saat/' + this.ben, { no }); const s = await Promise.race([c, new Promise(r => setTimeout(r, 1300))]); if (s === undefined) continue; const rtt = Date.now() - t0; if (!en || rtt < en.rtt) en = { rtt, fark: s + rtt / 2 - this.saat() }; } this.saatBekle = null; if (en) this.fark = Math.round(en.fark); else { const son = Math.max(0, ...[...this.E.values()].map(o => o.t)); this.fark = Math.max(0, son + 1 - this.saat()); } this.esit = true; }

  async sifrele(y, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), v = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(y) }, this.anahtar, new TextEncoder().encode(JSON.stringify(o)))), p = new Uint8Array(12 + v.length); p.set(iv); p.set(v, 12); return p; }
  async geldi(konu, bayt, gor) {
    if (!konu.startsWith(this.kok) || bayt.length < 29) return; const y = konu.slice(this.kok.length); let o; try { o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bayt.subarray(0, 12), additionalData: new TextEncoder().encode(y) }, this.anahtar, bayt.subarray(12)))); } catch { return; }
    if (y.startsWith('saat/')) { const kim = y.slice(5); if (o.c !== undefined) { if (kim === this.ben && this.saatBekle?.no === o.no) this.saatBekle.r(o.c); } else if (kim !== this.ben && this.esit) this.yayinla(y, { no: o.no, c: this.simdi() }); return; } const g = gor.get(y); if (!g || yeni(o, g) > 0) gor.set(y, o); this.isle(y, o);
  }
  /* Bir işlemi ağaca uygular. Üst yolda daha yeni bir yazma varsa etkisizdir; alt yollardaki daha yeniler üstüne yeniden konur. */
  isle(y, o) {
    const e = this.E.get(y), ilk = ILK.test('/' + y); if (e) { const s = yeni(o, e); if (!s) return; if (ilk ? s > 0 : s < 0) { if (ilk) this.savun(y, e); return; } } const p = y.split('/'); for (let i = p.length - 1; i > 0; i--) { const u = this.E.get(p.slice(0, i).join('/')); if (u && yeni(u, o) > 0) return; }
    this.E.set(y, o); const kok = `odalar/${this.kod}/`, alt = [...this.E].filter(([a]) => a.startsWith(y + '/')).sort((a, b) => yeni(a[1], b[1])); this.agac.yaz(kok + y, o.v ?? null); for (const [a, q] of alt) if (yeni(q, o) > 0) this.agac.yaz(kok + a, q.v ?? null); else this.E.delete(a);
  }
  /* Bir kez yazılan yola sonradan başka değer yazıldıysa, aktarıcıda saklı kalan da ilk değer olsun diye ilki yeniden yayınlanır. */
  savun(y, e) { this.S ||= new Set(); if (this.S.has(y)) return; this.S.add(y); setTimeout(() => { this.S.delete(y); this.yayinla(y, e); }, (100 + Math.random() * 900) / this.hiz); }

  /* Söz: en az bir aktarıcı aldı. Hiçbiri bağlı değilse sıraya girer, bağlanınca gider. */
  async yayinla(y, o) { const s = omur(y), kok = this.kok, p = await this.sifrele(y, o); if (kok !== this.kok) return false; const L = this.M.filter(m => m.acik); if (!L.length) { if (!s) return false; this.kuyruk = this.kuyruk.filter(k => k.y !== y); return new Promise(r => this.kuyruk.push({ y, o, r })); } return Promise.any(L.map(m => m.yolla(kok + y, p, { sakli: s > 0, omur: s || 30 }).then(v => v || Promise.reject()))).catch(() => s ? this.uyku(400).then(() => this.yayinla(y, o)) : false); }
  kuyrukBosalt() { const L = this.kuyruk; this.kuyruk = []; for (const k of L) this.yayinla(k.y, k.o).then(k.r); }
  /* Bir aktarıcıya sonradan (yeniden) bağlanınca, onda eksik kalan kendi yazdıklarım tamamlanır. */
  async eksikTamamla(m, gor) { await this.sira; for (const [y, o] of this.E) { if (o.k !== this.ben || !m.acik) continue; const s = omur(y), g = gor.get(y); if (s && (!g || yeni(o, g)) && this.simdi() - o.t < s * 1000) { m.yolla(this.kok + y, await this.sifrele(y, o), { sakli: true, omur: s }); gor.set(y, o); await this.uyku(15); } } }

  /* Odaya yalnız bilgi ya da kişi okunarak girilir; çıkılan odanın geç kalan işleri bağlantıyı yeniden açmaz. */
  acikMi(yol) { if (this.kod !== yol.split('/')[1]) throw new Error('oda kapalı'); }
  async oku(yol) { if (/\/(bilgi|kisi)(\/|$)/.test(yol)) await this.oda(yol); else this.acikMi(yol); await this.sira; const v = this.agac.al(yol); return v && typeof v === 'object' ? structuredClone(v) : v; }
  op(v) { const t = Math.round(this.simdi()); return { t, n: ++this.n, k: this.ben, v: zamanla(v, t) ?? null }; }
  async yaz(yol, v) { this.acikMi(yol); const y = yol.split('/').slice(2).join('/'), o = this.op(v); this.isle(y, o); return this.yayinla(y, o); }
  guncelle(o) { return Promise.all(Object.entries(o).map(([y, v]) => this.yaz(y, v))); }
  /* İlk yazan kazanır: aktarıcı aldıktan sonra kısa bir an beklenir; bu sırada başkasının daha erken yazdığı görülürse onunki geçerlidir. */
  async ilkYaz(yol, v) { if (yol.endsWith('/bilgi')) await this.oda(yol, true); else { this.acikMi(yol); await this.odaSoz; } const y = yol.split('/').slice(2).join('/'), var_ = this.agac.al(yol); if (var_ !== null) return var_; const o = this.op(v); await this.yayinla(y, o); await this.uyku(70); await this.sira; this.isle(y, o); return this.agac.al(yol); }
  async ekle(yol, v) { const k = siraNo(Math.round(this.simdi())); await this.yaz(`${yol}/${k}`, v); return k; }
  dinle(yol, f) { return this.agac.dinle(yol, f); }
  dinleEk(yol, f) { return this.agac.dinle(yol, f, true); }
  async kopunca(yol, v) { this.kopus[yol] = v; }
  async kopuncaBirak(yol) { delete this.kopus[yol]; }
  baglanti(f) { this.H.add(f); f(this.bagli); return () => this.H.delete(f); }
  async olc(yol, v) { const t = performance.now(); await this.yaz(yol, v); return Math.max(1, Math.round((performance.now() - t) * this.hiz)); }
}
