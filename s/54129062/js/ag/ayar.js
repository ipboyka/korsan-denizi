/* Sunucu ayarı. Siteyi Firebase Hosting yayınlıyorsa kendiliğinden bulunur (/__/firebase/init.json), başka yerde yayınlanırsa firebase-ayar.js'ten okunur. Ayar yoksa null: sunucu henüz kurulmadı demektir.
   localhost'ta ?emulator=1 Firebase'in yerel deneme sunucusuna bağlanır (testler; sayı büyükse veritabanının kapısıdır). */
import elle from './firebase-ayar.js';
const yerelDeneme = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('emulator');
/* Ayar yoksa null: "sunucu henüz bağlı değil" demektir. */
/* Hesapsız mesaj aktarıcılarının adresleri (aktarma.js). localhost'ta yalnız ?aktarma=ws://… verilirse kullanılır. */
export async function aktariciBul() { const yerel = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), q = new URLSearchParams(location.search).get('aktarma'); if (yerel) return q ? q.split(',') : null; return location.protocol === 'https:' ? (await import('./aktarma-ayar.js')).default : null; }
export async function ayarBul() {
  const e = +yerelDeneme(); if (e) { const kapi = e > 1 ? e : 9000; return { apiKey: 'deneme', projectId: 'demo-korsan', databaseURL: `http://127.0.0.1:${kapi}?ns=demo-korsan-default-rtdb`, emulator: kapi }; } if (elle) return elle;
  try { const r = await fetch('/__/firebase/init.json', { cache: 'no-store' }); if (!r.ok) return null; const a = await r.json(); return a?.apiKey && a?.databaseURL ? a : null; } catch { return null; }
}
