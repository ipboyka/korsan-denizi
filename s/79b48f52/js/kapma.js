/* Deniz kapma kuralları (oyunun başlangıcı; ilk sürümün mantığı, kullanıcının isteğiyle 26.12.2026'da geri geldi).
   1) Boş kareyi geçen boyar.
   2) Boyalı kare ancak sahibi senden en az CALMA kare büyükse boyanır. Böyle kareler o oyuncunun ekranında yanıp söner; geride kalan yetişir, öndeki sınırını kollar.
   3) Tek renkle kesintisiz çevrilen boş kareler çevirenin olur (boyalı olanlara dokunulmaz). */
import { karma, rastgele } from './araclar.js';
export const CALMA = 4;
export const enAzKare = (kare, n) => Math.round(kare / n * .74);         // süre bitince denizi bundan küçük kalana kare eklenir
export class Kapma {
  constructor(harita, n, tohum = 1, sure = Infinity) {
    this.h = harita; this.n = n; this.tohum = tohum; this.kalan = sure; this.adimNo = 0; this.enAz = enAzKare(harita.xy.length, n); this.rota = [];
    this.sahip = new Int8Array(harita.xy.length).fill(-1); this.yer = harita.bas.slice(0, n); this.alan = Array(n).fill(1); this.yer.forEach((k, p) => { this.sahip[k] = p; });
    const G = this.G = harita.gen + 2, Y = harita.yuk + 2; this.hucre = new Int16Array(G * Y).fill(-1); harita.xy.forEach(([x, y], k) => { this.hucre[(y + 1) * G + x + 1] = k; }); this.gez = new Uint8Array(G * Y); this.yigin = new Int16Array(G * Y);
  }
  al(p, k) { const s = this.sahip[k]; if (s === p) return false; if (s >= 0) this.alan[s]--; this.sahip[k] = p; this.alan[p]++; return true; }
  /* p bu kareyi şu an boyayabilir mi */
  alinir(p, k) { const s = this.sahip[k]; return s !== p && (s < 0 || this.alan[s] - this.alan[p] >= CALMA); }
  /* p'nin kesintisiz çevirdiği boş kareler: dışarıdan sekiz yöne yayılıp p'nin karelerinde duran sel, içeride kalanlara ulaşamaz. */
  cevrili(p, sahip = this.sahip) {
    const { G, hucre, gez, yigin } = this, N = hucre.length; gez.fill(0); gez[0] = 1; yigin[0] = 0; let u = 1;
    while (u) { const c = yigin[--u], x = c % G; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = c + dy * G + dx; if (q < 0 || q >= N || gez[q] || (x === 0 && dx < 0) || (x === G - 1 && dx > 0)) continue; const k = hucre[q]; if (k >= 0 && sahip[k] === p) continue; gez[q] = 1; yigin[u++] = q; } }
    const L = []; for (let q = 0; q < N; q++) if (!gez[q] && hucre[q] >= 0 && sahip[hucre[q]] < 0) L.push(hucre[q]); return L;
  }
  /* yonler[p]: 0-3 ya da -1 (dur). Herkes bir adım atar; aynı kareye varışta sırayı adımın kendi zarı belirler (her cihazda aynı). */
  adim(yonler) {
    const hareket = [], kapilan = [], cevrilen = []; this.kalan--; this.adimNo++;
    for (const p of rastgele(karma(this.tohum, this.adimNo)).karistir([...this.yer.keys()])) {
      const eski = this.yer[p], k = yonler[p] < 0 ? -1 : this.h.yan[eski][yonler[p]] ?? -1, yeni = k < 0 ? eski : k, kimden = this.sahip[yeni]; this.yer[p] = yeni; hareket.push({ p, eski, k: yeni });
      if (!this.alinir(p, yeni)) continue; this.al(p, yeni); kapilan.push({ p, k: yeni, kimden }); const L = this.cevrili(p); if (L.length) { cevrilen.push({ p, kareler: L.map(k => ({ k, kimden: this.sahip[k] })) }); L.forEach(k => this.al(p, k)); }
    }
    return { hareket, kapilan, cevrilen };
  }
  /* Anlık durumun kopyası ve geri yüklenmesi (geç gelen dokunuşta geri sarmak için) */
  kopya() { return { sahip: this.sahip.slice(), yer: this.yer.slice(), alan: this.alan.slice(), rota: this.rota.map(r => r && r.slice()), kalan: this.kalan, adimNo: this.adimNo }; }
  yukle(k) { this.sahip.set(k.sahip); this.yer = k.yer.slice(); this.alan = k.alan.slice(); this.rota = k.rota.map(r => r && r.slice()); this.kalan = k.kalan; this.adimNo = k.adimNo; }
  yaz() { return [...this.sahip].map(s => s < 0 ? '.' : s).join('') + '|' + this.yer.join(); }
  oku(m) { const [s, y] = m.split('|'); this.alan.fill(0); [...s].forEach((c, k) => { this.sahip[k] = c === '.' ? -1 : +c; if (c !== '.') this.alan[+c]++; }); this.yer = y.split(',').map(Number); }
  /* Süre bitince enAz kareye ulaşamayana sınırından kare eklenir: önce boş kareler, sonra kendinden büyük komşudan. Komşu da sınırın altına inerse o da kendi komşusundan alır; açık böylece büyük denizlere yayılır.
     Hiç karesi kalmayan durduğu yerden başlar. */
  tamamla() {
    const eski = this.sahip.slice(), ekle = (p, k) => this.al(p, k); this.alan.forEach((a, p) => { if (!a) ekle(p, this.yer[p]); });
    for (let t = 0; t < 1500; t++) {
      let en = null; for (const p of [...this.alan.keys()].filter(p => this.alan[p] < this.enAz).sort((a, b) => this.alan[a] - this.alan[b])) {
        this.sahip.forEach((s, k) => { if (s === p || (s >= 0 && this.alan[s] < this.alan[p] + 2)) return; const n = this.h.komsu[k].filter(j => this.sahip[j] === p).length; if (!n) return; const v = (s < 0 ? 1000 : this.alan[s]) + n * .2; if (!en || v > en.v) en = { v, p, k }; }); if (en) break;
      }
      if (!en) break; ekle(en.p, en.k);
    }
    const L = []; this.sahip.forEach((p, k) => { if (p !== eski[k]) L.push({ p, k }); }); return L;
  }
}
/* Bot yönü. usta (0-1): ne kadar büyük alan çevirmeyi göze alır; saskin: rastgele gitme ihtimali.
   Dikdörtgen bir tur planlar (üstünden geçilen + içeride kalan kare / adım en yüksek olan), bitince yenisini seçer; uygun tur yoksa en yakın boyayabileceği kareye gider. */
export function kapmaYonu(K, p, saskin, rnd, usta = .6) {
  const { h, sahip } = K, k = K.yer[p], [x, y] = h.xy[k], yollar = [0, 1, 2, 3].filter(q => h.yan[k][q] >= 0); if (rnd() < saskin) { K.rota[p] = null; return rnd.sec(yollar); }
  let R = K.rota[p]; if (R?.length && h.yan[k][R[0]] >= 0 && !(rnd() < .02)) return R.shift(); R = null; let en = 1.02 + .1 * rnd(); const enB = 3 + Math.round(usta * 4);
  for (let i = 0; i < 46; i++) {
    const w = 2 + rnd.tam(enB - 1), b = 2 + rnd.tam(enB - 1), adim = 2 * (w + b); if (adim > K.kalan) continue; const sx = rnd() < .5 ? 1 : -1, sy = rnd() < .5 ? 1 : -1, yatayOnce = rnd() < .5, L = []; let kx = x, ky = y, ok = true;
    for (const [n, dx, dy] of yatayOnce ? [[w, sx, 0], [b, 0, sy], [w, -sx, 0], [b, 0, -sy]] : [[b, 0, sy], [w, sx, 0], [b, 0, -sy], [w, -sx, 0]]) for (let q = 0; q < n && ok; q++) { kx += dx; ky += dy; if (!h.no.has(kx + ',' + ky)) ok = false; else L.push(dx > 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3); } if (!ok) continue;
    let kazanc = 0, ic = 0, kapali = true; for (let i = 0; i <= w; i++) for (let j = 0; j <= b; j++) { const q = h.no.get((x + sx * i) + ',' + (y + sy * j)), sinir = !i || !j || i === w || j === b; if (q === undefined || sahip[q] === p) continue; if (!sinir) { if (sahip[q] < 0) ic++; } else if (K.alinir(p, q)) kazanc += sahip[q] < 0 ? 1 : 1.12; else kapali = false; } if (kapali) kazanc += ic; const v = kazanc / adim * (1 - adim * .011) + rnd() * .12; if (v > en) { en = v; R = L; }
  }
  if (R) { K.rota[p] = R; return R.shift(); } K.rota[p] = null;
  const g = new Int16Array(h.xy.length).fill(-1); g[k] = k; for (let q = [k]; q.length;) { const s = []; for (const a of rnd.karistir(q)) for (const b of h.komsu[a]) if (g[b] < 0) { g[b] = a; if (K.alinir(p, b)) { let c = b; while (g[c] !== k) c = g[c]; return h.yan[k].indexOf(c); } s.push(b); } q = s; } return rnd.sec(yollar);
}
