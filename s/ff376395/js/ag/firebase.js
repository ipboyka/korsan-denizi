/* FIREBASE BAĞLANTISI — gerçek çok oyunculu. Yalnız "Çok oyunculu" açılınca yüklenir; botlara karşı oyunda hiç indirilmez.
   Ayarı ayar.js bulur. Kurulum: oyun/KURULUM.md */
import { initializeApp, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator, signInAnonymously, getDatabase, connectDatabaseEmulator, ref, get, set, update, push, onValue, onChildAdded, onDisconnect, runTransaction } from '../kutuphane/firebase-13.5.1.js';
export class FirebaseAg {
  static async ac(ayar) {
    const app = initializeApp(ayar), auth = initializeAuth(app, { persistence: ayar.emulator && new URLSearchParams(location.search).get('ayri') ? undefined : [indexedDBLocalPersistence, browserLocalPersistence] }), db = getDatabase(app);
    if (ayar.emulator) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(db, '127.0.0.1', ayar.emulator); }
    await auth.authStateReady(); if (!auth.currentUser) await signInAnonymously(auth); return new FirebaseAg(db, auth.currentUser.uid);
  }
  constructor(db, uid) { this.tur = 'firebase'; this.db = db; this.ben = uid; this.fark = 0; onValue(ref(db, '.info/serverTimeOffset'), s => { this.fark = s.val() || 0; }); }
  simdi() { return Date.now() + this.fark; }
  async oku(yol) { return (await get(ref(this.db, yol))).val(); }
  yaz(yol, v) { return set(ref(this.db, yol), v); }
  guncelle(o) { return update(ref(this.db), o); }
  /* İlk yazan kazanır; dönen, sunucudaki geçerli değerdir. */
  async ilkYaz(yol, v) { const r = ref(this.db, yol); try { const s = await runTransaction(r, e => e === null ? v : undefined, { applyLocally: false }); if (s.snapshot.exists()) return s.snapshot.val(); } catch { /* başkası önce yazdı: kural ikinci yazmayı reddeder */ } return (await get(r)).val(); }
  async ekle(yol, v) { const r = push(ref(this.db, yol)); await set(r, v); return r.key; }
  dinle(yol, f, hata) { return onValue(ref(this.db, yol), s => f(s.val()), hata || (() => {})); }
  dinleEk(yol, f) { return onChildAdded(ref(this.db, yol), s => f(s.key, s.val()), () => {}); }
  kopunca(yol, v) { return onDisconnect(ref(this.db, yol)).set(v); }
  kopuncaBirak(yol) { return onDisconnect(ref(this.db, yol)).cancel(); }
  baglanti(f) { return onValue(ref(this.db, '.info/connected'), s => f(!!s.val())); }
  /* Gidiş dönüş süresi: yazdığını sunucunun onaylamasına kadar geçen zaman */
  async olc(yol, v) { const t = performance.now(); await this.yaz(yol, v); return Math.round(performance.now() - t); }
  /* Eski odaların temizliği (sunucu işlevi gerekmez): kullanılan oda o günün dizinine yazılır; iki günü geçen günlerin dizini okunabilir olur, bir oda kuran o odaları siler. */
  async kullan(kod) { const gun = Math.floor(this.simdi() / 864e5); try { await this.yaz('kullanim/' + kod, { '.sv': 'timestamp' }); await this.yaz(`dizin/${gun}/bitis`, (gun + 3) * 864e5).catch(() => {}); await this.yaz(`dizin/${gun}/oda/${kod}`, true); } catch { /* temizlik olmazsa oyun etkilenmez */ } }
  async temizle() { const gun = Math.floor(this.simdi() / 864e5); for (const g of [gun - 3, gun - 4, gun - 5 - Math.floor(Math.random() * 12)]) try { const L = Object.keys((await get(ref(this.db, `dizin/${g}/oda`))).val() || {}).slice(0, 25); for (const kod of L) { await this.yaz('odalar/' + kod, null).then(() => this.yaz('kullanim/' + kod, null)).catch(() => {}); await this.yaz(`dizin/${g}/oda/${kod}`, null); } if (L.length && L.length < 25) await this.yaz(`dizin/${g}/bitis`, null); } catch { /* o gün oda kurulmamış */ } }
}
