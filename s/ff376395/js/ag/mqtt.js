/* Küçük MQTT 5 istemcisi (WebSocket üstünden). MQTT: herkese açık mesaj aktarıcılarının ortak dili — bir konuya yazılan mesaj, o konuyu dinleyenlere gider; "saklı" mesajı sonradan gelen de alır.
   Yalnız gereken kadarı: bağlan, dinle, yayınla (onaylı), nabız. Koparsa kendiliğinden yeniden bağlanır. */
const YAZI = new TextEncoder(), OKU = new TextDecoder(), boy = n => { const L = []; do { let b = n & 127; n >>>= 7; if (n) b |= 128; L.push(b); } while (n); return L; }, dizge = s => { const b = YAZI.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
/* MQTT 5 özellik listesi: numara → sayı (yalnız sayısal olanlar okunur) */
const ozellik = (g, j) => { let n = 0, k = 1; for (;; j++) { n += (g[j] & 127) * k; k *= 128; if (!(g[j] & 128)) break; } const son = ++j + n, O = {}; while (j < son) { const id = g[j++], b = { 0x11: 4, 0x27: 4, 0x02: 4, 0x21: 2, 0x22: 2, 0x13: 2, 0x24: 1, 0x25: 1, 0x28: 1, 0x29: 1, 0x2A: 1 }[id]; if (b) { let v = 0; for (let i = 0; i < b; i++) v = v * 256 + g[j++]; O[id] = v; } else for (let i = 0; i < (id === 0x26 ? 2 : 1); i++) j += 2 + ((g[j] << 8) | g[j + 1]); } return O; };
export class Mqtt {
  /* f: { acildi(), kapandi(), geldi(konu, bayt, sakli) } */
  constructor(adres, konu, f) { Object.assign(this, { adres, konu, f }); this.bekleyen = new Map(); this.sirada = []; this.enCok = 60; this.no = 0; this.deneme = 0; this.bagla(); }
  bagla() {
    if (this.bitti || this.w) return; let w; try { w = this.w = new WebSocket(this.adres, 'mqtt'); } catch { this.neden = 'açılmadı'; return this.sonra(); } w.binaryType = 'arraybuffer'; this.tampon = new Uint8Array(0); const t0 = Date.now(), sure = setTimeout(() => { this.neden = 'cevap yok'; this.birak(w); }, 9000); this.baslangic = t0;
    w.onopen = () => { const kim = 'kd' + Math.random().toString(36).slice(2, 14), g = [...dizge('MQTT'), 5, 2, 0, 90, 0, ...dizge(kim)]; w.send(new Uint8Array([0x10, ...boy(g.length), ...g])); };
    w.onmessage = e => { if (this.w !== w) return; const y = new Uint8Array(e.data), t = new Uint8Array(this.tampon.length + y.length); t.set(this.tampon); t.set(y, this.tampon.length); this.tampon = t; this.coz(sure); };
    w.onclose = e => { clearTimeout(sure); if (this.w === w && !this.acik) this.neden = 'kapandı ' + (e?.code || ''); this.dustu(w); }; w.onerror = () => {};
  }
  /* Bağlantı düştü sayılır, yenisi hemen sıraya girer. Tarayıcının kapanışı bitirmesi beklenmez: uyuyup uyanan telefonda ölü bağlantının kapanması dakikalar sürebilir. */
  dustu(w) { if (!w || this.w !== w) return; clearInterval(this.nabiz); const vardi = this.acik; this.acik = false; this.w = null; for (const r of this.bekleyen.values()) r(false); this.bekleyen.clear(); this.sirada.splice(0).forEach(s => s.r(false)); if (vardi) this.f.kapandi?.(); this.sonra(); }
  birak(w = this.w) { this.dustu(w); try { w?.close(); } catch { /* zaten kapalı */ } }
  sonra() { if (!this.bitti) this.z = setTimeout(() => this.bagla(), Math.min(this.deneme > 8 ? 20000 : 6000, 500 * 1.7 ** this.deneme++) * (.7 + Math.random() * .6)); }
  coz(sure) {
    for (;;) {
      const t = this.tampon; if (t.length < 2) return; let n = 0, k = 1, i = 1; for (;; i++) { if (i >= t.length) return; n += (t[i] & 127) * k; k *= 128; if (!(t[i] & 128)) break; } i++; if (t.length < i + n) return; const tur = t[0] >> 4, bayrak = t[0] & 15, g = t.subarray(i, i + n); this.tampon = t.slice(i + n); this.son = Date.now();
      if (tur === 2) { if (g[1] >= 128) { this.neden = 'kabul etmedi ' + g[1]; this.birak(); return; } const oz = ozellik(g, 2); this.enCok = Math.max(1, Math.min(60, oz[0x21] ?? 60)); this.saklar = oz[0x25] !== 0; this.onayli = oz[0x24] !== 0;      // aktarıcının sınırları: aynı anda kaç onaylı mesaj, saklama ve onay var mı
        const s = [0, 1, 0, ...dizge(this.konu), 4]; this.w.send(new Uint8Array([0x82, ...boy(s.length), ...s])); this.nabiz = setInterval(() => { const sus = Date.now() - this.son; if (sus > 15000 && !globalThis.document?.hidden) this.birak(); else if (sus > 7000) this.yokla(); }, 4000); }
      else if (tur === 9) { clearTimeout(sure); if (g[g.length - 1] >= 128) { this.neden = 'dinletmedi ' + g[g.length - 1]; this.birak(); return; } this.acik = true; this.deneme = 0; this.neden = ''; this.sure = Date.now() - this.baslangic; this.f.acildi?.(); }
      else if (tur === 3) { const m = (g[0] << 8) | g[1], konu = OKU.decode(g.subarray(2, 2 + m)); let j = 2 + m + ((bayrak >> 1) & 3 ? 2 : 0), o = 0, q = 1; for (;; j++) { o += (g[j] & 127) * q; q *= 128; if (!(g[j] & 128)) break; } this.f.geldi(konu, g.slice(j + 1 + o), !!(bayrak & 1)); }
      else if (tur === 4) { const no = (g[0] << 8) | g[1], r = this.bekleyen.get(no); this.bekleyen.delete(no); r?.(!(g[2] >= 128)); const s = this.sirada.shift(); if (s) this.yolla(s.konu, s.bayt, s.a).then(s.r); }
      else if (tur === 14) this.birak();
    }
  }
  /* sakli: sonradan gelen de alsın; omur: saniye sonra aktarıcıdan silinir. Söz: aktarıcı aldıysa true */
  yolla(konu, bayt, { sakli = false, omur = 3600 } = {}) {
    if (!this.acik) return Promise.resolve(false); if (this.bekleyen.size >= this.enCok) return new Promise(r => this.sirada.push({ konu, bayt, a: { sakli, omur }, r })); const { onayli } = this, no = this.no = this.no % 65000 + 1, on = [...dizge(konu), ...(onayli ? [no >> 8, no & 255] : []), 5, 2, omur >>> 24, omur >> 16 & 255, omur >> 8 & 255, omur & 255], b = [(onayli ? 0x32 : 0x30) | (sakli && this.saklar ? 1 : 0), ...boy(on.length + bayt.length)], p = new Uint8Array(b.length + on.length + bayt.length); p.set(b); p.set(on, b.length); p.set(bayt, b.length + on.length);
    if (!onayli) { this.w.send(p); return Promise.resolve(true); } return new Promise(r => { this.bekleyen.set(no, r); try { this.w.send(p); } catch { this.bekleyen.delete(no); r(false); } });
  }
  yokla() { try { this.w?.send(new Uint8Array([0xC0, 0])); } catch { /* kapanmak üzere */ } }
  /* Uygulamadan dönünce: uyurken ölen bağlantı beklenmeden yenilenir; yaşıyor gibi görünen yoklanır, cevap gelmezse o da yenilenir. */
  uyan() {
    if (this.bitti) return; const { w } = this, sus = Date.now() - (this.son || 0), tazele = () => { if (this.bitti || this.w) return; clearTimeout(this.z); this.deneme = 0; this.bagla(); };
    if (w && (w.readyState > 1 || (this.acik && sus > 25000))) this.birak(w); else if (this.acik && sus > 2500) { const { son } = this; this.yokla(); setTimeout(() => { if (this.w === w && this.son === son) { this.birak(w); tazele(); } }, 3000); } tazele();
  }
  kapat() { this.bitti = true; clearTimeout(this.z); clearInterval(this.nabiz); try { this.w?.send(new Uint8Array([0xE0, 0])); } catch { /* zaten kapalı */ } this.w?.close(); }
}
