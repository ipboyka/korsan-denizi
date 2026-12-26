/* ÖZEL YAZI — aktarıcıda (aktarma.js) odadaki herkes oda anahtarını bilir; bu yüzden özel konuşmalar ve gruplar ayrıca kişiye özel şifrelenir. Her cihazın bir anahtar çifti vardır (ECDH P-256), açık olanı odada durur.
   Mesaj her alıcı için ayrı kapatılır: yalnız gönderen ile o alıcının birlikte üretebildiği anahtarla (AES-GCM). Firebase'de gerekmez, orada kurallar korur. */
const AD = 'oyun-ozel', E = { name: 'ECDH', namedCurve: 'P-256' }, yaz64 = u => btoa(String.fromCharCode(...u)), oku64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export class Ozel {
  static async ac() {
    const o = new Ozel(), S = crypto.subtle; o.A = new Map(); try { const j = JSON.parse(localStorage.getItem(AD) || 'null'); if (j) { o.gizli = await S.importKey('jwk', j.g, E, false, ['deriveBits']); o.acik = j.a; return o; } } catch { /* saklanan yoksa ya da okunamazsa yenisi üretilir */ }
    const c = await S.generateKey(E, true, ['deriveBits']); o.gizli = c.privateKey; o.acik = yaz64(new Uint8Array(await S.exportKey('raw', c.publicKey))); try { localStorage.setItem(AD, JSON.stringify({ g: await S.exportKey('jwk', c.privateKey), a: o.acik })); } catch { /* özel pencere */ } return o;
  }
  ortak(acik) { if (!this.A.has(acik)) this.A.set(acik, (async () => { const S = crypto.subtle, b = await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', oku64(acik), E, false, []) }, this.gizli, 256); return S.importKey('raw', await S.digest('SHA-256', b), 'AES-GCM', false, ['encrypt', 'decrypt']); })()); return this.A.get(acik); }
  /* alicilar: { uid: açık anahtar } → { uid: kapalı metin } */
  async kapat(metin, alicilar) { const x = {}; for (const [uid, acik] of Object.entries(alicilar)) { if (!acik) continue; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.ortak(acik), new TextEncoder().encode(metin))), p = new Uint8Array(12 + c.length); p.set(iv); p.set(c, 12); x[uid] = yaz64(p); } return x; }
  async coz(kapali, yazanAcik) { const p = oku64(kapali); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.subarray(0, 12) }, await this.ortak(yazanAcik), p.subarray(12))); }
}
