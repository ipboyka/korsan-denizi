/* ODA KANALI — çok oyunculunun soru kanalı (yereli: ../kanal.js). Herkes hakemi kendi cihazında yürütür; buradan yalnız cevaplar geçer.
   · Bir soruya ilk yazılan cevap geçerlidir (kural sunucuda). Cevap defteri aynı olduğu için oyun da herkeste aynıdır.
   · Lider: maçtaki bağlı insanların ilki. Botların cevaplarını o yazar; biri kopar, uygulamadan çıkar ya da süresini çok aşarsa onun yerine de botça cevap yazar. Lider koparsa görev kendiliğinden sıradakine geçer.
   · Gösterim herkesin kendi hızında akar, ping onu durdurmaz. Yalnız deniz kapma ve minigame'ler ortak saatle aynı anda başlar.
   · Yerine oynanan ya da geride kalan cihaz oyunu defterden baştan hızlıca kurar (geriKur), kaldığı yere döner. */
import { ZAMAN } from './agac.js';
import { rastgele, karma } from '../araclar.js';
import { GERI_SAYIM } from '../kapma-yurut.js';
const YOK = 12000, GERI = 40000, SURE = { yerlestir: 42, plan: 20, joker: 30, hamle: 42, ittifak: 16, teklif: 15, savasilan: 16, mini: 80, jokersec: 36, minisec: 12, hayalet: 16, nisan: 17, ruzgar: 8, tabanca: 10 };      // saniye; bu kadar + pay kadar beklenir
const anahtar = (a, no) => (no === undefined ? a : `${a}/${no}`).replace(/[./]/g, '_'), konuAdi = a => a.split('.')[1].replace(/[\d-].*$/, '');
/* Defter hafifçe karıştırılarak yazılır: konsolda ya da ağ kaydında filolar göz önünde durmaz. Uğraşan biri çözebilir; arkadaşlar arası oyun için yeterli. */
const karistir = (m, tohum, k) => { const r = rastgele(karma(tohum, k)); return String.fromCharCode(...[...m].map(h => h.charCodeAt(0) ^ (r.tam(127) + 1))); }, gizle = (v, tohum, k) => btoa(karistir(encodeURIComponent(JSON.stringify(v ?? null)), tohum, k)), ac = (m, tohum, k) => JSON.parse(decodeURIComponent(karistir(atob(m), tohum, k)));
export class OdaKanal {
  /* kur: { tohum, oyuncular }, ben: koltuk no, hiz: testlerde süreleri kısaltır, geriKur(neden): oyunu defterden yeniden kur, bekliyor(uidler): buluşmada kimler bekleniyor */
  constructor({ oda, no, kur, ben, hiz = oda.hiz, geriKur = () => {}, bekliyor = () => {} }) { Object.assign(this, { oda, ag: oda.ag, no, kur, ben, hiz, geriKur, bekliyor }); this.yol = `${oda.yol}/mac/${no}`; this.uid = oda.ben; this.defter = {}; this.ham = {}; this.sabit = {}; this.kim = {}; this.kalan = 0; this.B = new Map(); this.sorular = new Map(); this.basla = {}; this.hazirlar = {}; this.canli = {}; this.dur = []; this.sonYayin = {}; this.ozetler = {}; this.yedek = new Set(); this.zamani = {}; this.gorulen = new Set(); }
  async ac() {
    const { ag, yol } = this, al = (k, v) => { if (k in this.defter) return; this.defter[k] = ac(v.v, this.kur.tohum, k); this.ham[k] = v.v; this.kim[k] = v.kim; this.zamani[k] = v.t; for (const f of this.B.get(k) || []) f(); this.B.delete(k); }; for (const [k, v] of Object.entries(await ag.oku(yol + '/cevap') || {})) al(k, v); this.okunmamis = new Set(Object.keys(this.defter)); this.kalan = this.okunmamis.size; this.basla = await ag.oku(yol + '/basla') || {};
    this.al = al; this.dur.push(ag.dinleEk(yol + '/cevap', al), ag.dinle(yol + '/basla', v => { this.basla = v || {}; for (const f of this.B.get('basla') || []) f(); this.B.delete('basla'); }), ag.dinle(yol + '/hazir', v => { this.hazirlar = v || {}; this.nobet(); }), ag.dinle(yol + '/canli', v => this.canliGeldi(v || {})), ag.dinle(yol + '/ozet', v => { this.ozetler = v || {}; this.karsilastir(); }), this.oda.dinle(() => this.nobet())); if (ag.degisince) this.dur.push(ag.degisince((y, v) => this.celisti(y, v))); this.sayac = setInterval(() => this.nobet(), 1000 / this.hiz); return this;
  }
  kapat() { this.kapali = true; clearInterval(this.sayac); this.dur.forEach(f => f()); this.dur = []; }
  get geride() { return this.kalan > 0; }
  get lider() { return this.liderUid === this.uid; }
  get liderUid() { return (this.kur.oyuncular.find(o => o.uid && this.oda.durumu(o.uid) === 'bagli') || this.kur.oyuncular.find(o => o.uid === this.uid))?.uid; }
  hazir(a, no = -1) { return anahtar(a, no) in this.defter; }
  uyku(ms) { return new Promise(r => setTimeout(r, Math.max(0, ms) / this.hiz)); }
  bekle(ad) { return new Promise(r => { const L = this.B.get(ad); if (L) L.push(r); else this.B.set(ad, [r]); }); }

  async sor(a, no, f) {
    const k = anahtar(a, no); this.gorulen.add(k); if (k in this.defter) { if (this.okunmamis.delete(k)) this.kalan = this.okunmamis.size; return this.defter[k]; } this.okunmamis.clear(); this.kalan = 0; const gelen = this.bekle(k), S = { a, no, f, k, t: this.ag.simdi() }; this.sorular.set(k, S);
    if (no === this.ben) { S.benim = true; this.ag.yaz(`${this.yol}/soru/${no}`, { k, t: ZAMAN }).catch(() => {}); Promise.resolve(f()).then(v => { if (!this.kapali && !(k in this.defter)) return this.yaz(k, v); }).catch(e => console.error('soru', a, e)); } else setTimeout(() => this.nobet());      // aynı sorunun öteki kaptanları da sorulmuş olsun
    await gelen; this.sorular.delete(k); if (S.benim && this.kim[k] !== this.uid && !this.kapali) { this.geriKur('yerine'); return new Promise(() => {}); } return this.defter[k];
  }
  async yaz(k, v) { const e = await this.ag.ilkYaz(`${this.yol}/cevap/${k}`, { v: gizle(v, this.kur.tohum, k), kim: this.uid, t: ZAMAN }); if (e) this.al(k, e); }

  /* Sunucusuz bağlantıda aynı soruya iki cevap çakışabilir (geç kalanınki ile yerine yazılan). Liderin bildiği geçerlidir: o kendininkini sabitler, uymayan defterden yeniden kurar. */
  celisti(y, v) { const on = this.yol + '/cevap/', k = y.slice(on.length); if (this.kapali || !y.startsWith(on) || !(k in this.ham) || this.ham[k] === v?.v) return; if (this.lider) { if ((this.sabit[k] = (this.sabit[k] || 0) + 1) < 4) this.ag.sabitle(y, { v: this.ham[k], kim: this.kim[k], t: this.zamani[k] }); return; } setTimeout(async () => { if (this.kapali || this.lider) return; const e = await this.ag.oku(y); if (!this.kapali && e && e.v !== this.ham[k]) this.geriKur('celiski'); }, 900 / this.hiz); }

  /* Liderin nöbeti: botların ve ortada olmayanların sorularını cevaplar, buluşmaları başlatır. */
  async nobet() {
    if (this.kapali || this.geride || !this.oda.bagli) return; const t = this.ag.simdi(); if (!globalThis.document?.hidden && Object.keys(this.defter).some(k => !this.gorulen.has(k) && (t - this.zamani[k]) * this.hiz > GERI)) { this.geriKur('geride'); return; }      // ötekiler çoktan ilerledi
    if (this.lider) for (const S of this.sorular.values()) {
      if (S.benim || S.yazildi) continue; const o = this.kur.oyuncular[S.no]; if (!o || o.bot) { S.yazildi = true; this.cevapla(S); continue; }
      const yok = this.oda.yokluk(o.uid) * this.hiz, bek = (t - S.t) * this.hiz, sn = (SURE[konuAdi(S.a)] || 30) * 1000; if (yok > YOK) { S.yazildi = true; this.cevapla(S, true); continue; } if (bek < sn + 12000 || S.bakiyor) continue;
      S.bakiyor = true; this.ag.oku(`${this.yol}/soru/${S.no}`).then(q => { S.bakiyor = false; if ((q?.k === S.k && (this.ag.simdi() - q.t) * this.hiz > sn + 12000) || bek > sn + 75000) { S.yazildi = true; this.cevapla(S, true); } }).catch(() => { S.bakiyor = false; });      // soruya geç varana süresi kadar daha zaman tanınır
    }
    const b = this.bulusan; if (b && !(b.k in this.basla)) { const L = this.kur.oyuncular.filter(o => o.uid && o.uid !== this.uid && this.oda.durumu(o.uid) === 'bagli' && !this.hazirlar[b.k]?.[o.uid]).map(o => o.uid); if ((t - b.t) * this.hiz > 700) this.bekliyor(L); if (this.lider && !b.yazildi && (!L.length || (t - b.t) * this.hiz > 20000)) { b.yazildi = true; this.ag.ilkYaz(`${this.yol}/basla/${b.k}`, this.ag.simdi() + 700 / this.hiz).catch(() => { b.yazildi = false; }); } }
  }
  async cevapla(S, yerine) { try { if (yerine) this.yedek.add(S.no); const v = yerine && konuAdi(S.a) === 'mini' ? null : await (S.a === '0.kapma' ? this.uyku(1300).then(S.f) : S.f()); if (!this.kapali && !(S.k in this.defter)) await this.yaz(S.k, v); } catch (e) { S.yazildi = false; console.error('cevap', S.a, e); } }

  /* Buluşma: herkes hazır olunca (ya da 20 saniye geçince) ortak bir an belirlenir, o an gelene kadar beklenir. */
  async bulusma(a) { const k = anahtar(a); if (!(k in this.basla)) { this.bulusan = { k, t: this.ag.simdi() }; this.ag.yaz(`${this.yol}/hazir/${k}/${this.uid}`, true).catch(() => {}); this.nobet(); while (!(k in this.basla) && !this.kapali) await this.bekle('basla'); this.bulusan = null; this.bekliyor([]); } const b = (this.basla[k] - this.ag.simdi()) * this.hiz; if (b > 0) await this.uyku(b); }
  /* Buluşma çoktan geçti mi (sonradan giren geri sayımı izlemez) */
  gec(a) { const b = this.basla[anahtar(a)]; return !!b && (this.ag.simdi() - b) * this.hiz > 1500; }

  /* Deniz kapma ortak saatle yürür. Yönler adım numarasıyla gider; geç gelen yön geri sarılıp uygulanır, kimsenin ekranı durmaz. */
  async kapma(Y, { hiz, goster, dinle, duzelt }) {
    const { ag, yol, ben } = this, T0 = this.basla['0_kapma'] + (GERI_SAYIM + 200) / this.hiz, adim = 1000 / hiz / this.hiz, simdi = () => Math.min(Y.son, Math.floor((ag.simdi() - T0) / adim)); for (const v of Object.values(await ag.oku(yol + '/yon') || {})) Y.girdi(v.n, v.t, v.y);
    const dur = ag.dinleEk(yol + '/yon', (_, v) => { if (v.n !== ben || !Y.G[ben].some(g => g.t === v.t)) { if (Y.girdi(v.n, v.t, v.y)) duzelt(); } }); dinle(y => { const t = Math.max(Y.adim, simdi()) + 1; if (t > Y.son) return; if (Y.girdi(ben, t, y)) duzelt(); ag.ekle(yol + '/yon', { n: ben, t, y }).catch(() => {}); });
    while (Y.adim < Y.son && !this.kapali) { const h = simdi(); if (h - Y.adim > 6) { while (Y.adim < h) Y.ilerle(); duzelt(); } while (Y.adim < h) goster(Y.ilerle(), (Y.son - Y.adim) / hiz); await new Promise(r => setTimeout(r, Math.max(4, T0 + (Y.adim + 1) * adim - ag.simdi()))); }
    await this.uyku(600); dur();
  }

  /* Anlık bilgiler: plan işaretleri, minigame ilerleyişi, botla anlaşma. Kaybolsa oyun etkilenmez. */
  yayin(tip, v) { const id = tip === 'dost' ? `${v.no}_${v.kim}` : v.no, tur = this.hakem.d.tur, y = `${this.yol}/canli/${tip}/${id}`, m = { ...v, tur, kim: v.kim ?? null }, s = this.sonYayin[y] ||= {}; s.v = m; if (s.z) return; const yolla = () => { s.z = null; if (this.kapali || s.v === s.giden) return; s.giden = s.v; this.ag.yaz(y, s.v).catch(() => {}); s.z = setTimeout(yolla, tip === 'ilerleme' ? 350 : 60); }; yolla(); }
  canliGeldi(o) { if (!this.hakem || this.geride) return; for (const [tip, L] of Object.entries(o)) for (const [id, v] of Object.entries(L || {})) { const k = tip + id, m = JSON.stringify(v); if (!v || this.canli[k] === m) continue; this.canli[k] = m; if (v.tur !== this.hakem.d.tur || this.sonYayin[`${this.yol}/canli/${tip}/${id}`]) continue; this.hakem.yayinGeldi(tip, v); } }

  /* Her turun başında durumun özeti karşılaştırılır; lidere uymayan defterden yeniden kurulur. */
  denetle(tur, ozet) { this.ozetim = { tur, ozet }; if (!this.geride) this.ag.yaz(`${this.yol}/ozet/${this.ben}`, { tur, ozet }).catch(() => {}); this.karsilastir(); }
  async karsilastir() {
    const m = this.ozetim, l = this.kur.oyuncular.findIndex(o => o.uid === this.liderUid), v = this.ozetler[l]; if (!m || this.lider || !v || v.tur !== m.tur || v.ozet === m.ozet || this.duzelen === m.tur) return; this.duzelen = m.tur;
    const A = this.oda.ayrisan ||= {}, ad = this.no + '.' + m.tur, kere = A[ad] = (A[ad] || 0) + 1; if (kere > 6) return; console.warn('ayrışma, defterden kuruluyor', m.tur); await this.ag.esle?.(this.liderUid); if (kere > 1) await this.uyku(1500 * kere); if (!this.kapali) this.geriKur('ayrisma');      // önce liderin kayıtları istenir; düzelmiyorsa seyrek denenir, oyun kilitlenmez
  }
}
