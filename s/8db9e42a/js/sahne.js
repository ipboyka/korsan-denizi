/* Tuval, ölçek ve döngü. Oyun küçük bir tuvale çizilir, tarayıcı büyütür: k = bir çizim pikselinin kapladığı cihaz pikseli (hep tam sayı). */
export class Sahne {
  constructor(tuval) {
    this.c = tuval; this.g = tuval.getContext('2d', { alpha: false }); this.kx = 0; this.ky = 0; this.k = 4; this.t = 0; this.bosluk = { ust: 0, alt: 0, sol: 0, sag: 0 }; this.ciz = null; this.dokun = {}; this.boyutla();
    addEventListener('resize', () => this.boyutla());
    const yer = e => { const r = this.c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * this.w, y: (e.clientY - r.top) / r.height * this.h, cx: e.clientX, cy: e.clientY }; };
    for (const [olay, ad] of [['pointerdown', 'bas'], ['pointermove', 'surukle'], ['pointerup', 'birak'], ['pointercancel', 'birak']]) tuval.addEventListener(olay, e => { if (olay === 'pointerdown') { try { tuval.setPointerCapture(e.pointerId); } catch { /* yapay dokunuş */ } } this.dokun[ad]?.(yer(e), e); });
    let son = 0; const don = ms => { requestAnimationFrame(don); const dt = Math.min(.05, (ms - son) / 1000 || 0); son = ms; const q = dt * (this.hiz || 1); this.t += q; this.g.setTransform(1, 0, 0, 1, 0, 0); this.ciz?.(this.g, this.t, q); if (this.perde) this.perdeCiz(this.g); }; requestAnimationFrame(don);
  }
  boyutla() { this.dpr = devicePixelRatio || 1; this.W = innerWidth * this.dpr; this.H = innerHeight * this.dpr; this.olcek(this.k); this.degisti?.(); }
  olcek(k) { this.k = Math.max(1, k); const w = Math.ceil(this.W / this.k), h = Math.ceil(this.H / this.k); if (this.w !== w || this.h !== h || this.sk !== this.k) { this.w = this.c.width = w; this.h = this.c.height = h; this.sk = this.k; this.c.style.width = w * this.k / this.dpr + 'px'; this.c.style.height = h * this.k / this.dpr + 'px'; } }
  /* Temel ölçek: telefonda bir çizim pikseli 2 CSS pikseli; büyük ekranda sahne yüksekliği korunur. */
  get temel() { return Math.max(1, Math.round(this.dpr * 2), Math.floor(Math.min(this.H / 400, this.W / 300))); }
  /* Panellerin arasında kalan boş alan (çizim pikseli) */
  get alan() { const u = this.bosluk.ust * this.dpr / this.k, a = this.bosluk.alt * this.dpr / this.k; return { y: u, h: this.h - u - a, w: this.w }; }
  /* Dünyadaki bir kutuyu (çizim pikseli) boş alana sığdırır. Ölçek tam sayıdır; sık pikselli ekranlarda ve harita yarı boyda kalacaksa çeyrek adımlarla büyür. sure > 0 ise yumuşak geçer. */
  bak({ x, y, w, h }, { sure = 260, enCok = this.temel, pay = 10 } = {}) {
    const { ust, alt, sol = 0, sag = 0 } = this.bosluk, bosH = this.H - (ust + alt) * this.dpr, bosW = this.W - (sol + sag) * this.dpr, ham = Math.min(bosW / (w + pay * 2), bosH / (h + pay * 2)), k = Math.max(1, Math.min(enCok, this.dpr >= 2 || (ham >= 1.25 && ham < 2) ? Math.floor(ham * 4) / 4 : Math.floor(ham))), e = { k: this.k, x: this.kx, y: this.ky }; this.olcek(k);
    const a = this.alan; this.kx = Math.round(x + w / 2 - (sol * this.dpr + bosW / 2) / k); this.ky = Math.round(y + h / 2 - (a.y + a.h / 2)); this.son = { x, y, w, h, enCok, pay };
    if (sure && this.c.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const r = e.k / k, q = 1 / this.dpr; this.c.animate([{ transformOrigin: '0 0', transform: `translate(${(this.kx - e.x) * e.k * q}px,${(this.ky - e.y) * e.k * q}px) scale(${r})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: sure, easing: 'cubic-bezier(.2,.7,.2,1)' }); }
  }
  /* Haritayı gezdirir: görünen alan kutunun dışına taşmaz, sığan yön ortada kalır. */
  kaydir(kx, ky, { x, y, w, h }, pay = 16) {
    const q = this.dpr / this.k, { ust, alt, sol = 0, sag = 0 } = this.bosluk, yon = (v, bas, son, a, u, tam) => { const g = tam * q - (bas + son) * q; return u + 2 * pay <= g ? a + u / 2 - g / 2 - bas * q : Math.max(a - pay, Math.min(a + u + pay - g, v + bas * q)) - bas * q; };
    this.kx = Math.round(yon(kx, sol, sag, x, w, this.W / this.dpr)); this.ky = Math.round(yon(ky, ust, alt, y, h, this.H / this.dpr));
  }
  /* Siyah perde: ac false iken (x, y) çevresinde daire olup kapanır, true iken açılır. Kapanan perde açılana dek siyah kalır. */
  iris(ac, { x = this.w / 2, y = this.h / 2, sure = .3 } = {}) { return new Promise(r => { this.perde = { ac, x: Math.round(x), y: Math.round(y), sure, t0: this.t, r }; }); }
  perdeCiz(g) {
    const p = this.perde, q = Math.min(1, (this.t - p.t0) / p.sure), { w, h } = this, R = Math.hypot(Math.max(p.x, w - p.x), Math.max(p.y, h - p.y)) * (p.ac ? q : 1 - q); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#140e1e';
    for (let y = 0; y < h; y += 2) { const e = R * R - (y + 1 - p.y) ** 2, n = e > 0 ? Math.round(Math.sqrt(e)) : 0; if (!n) g.fillRect(0, y, w, 2); else { if (p.x > n) g.fillRect(0, y, p.x - n, 2); if (p.x + n < w) g.fillRect(p.x + n, y, w - p.x - n, 2); } }
    if (q >= 1) { if (p.ac) this.perde = null; const { r } = p; p.r = null; r?.(); }
  }
  yeniden() { if (this.son) this.bak(this.son, { sure: 0, enCok: this.son.enCok, pay: this.son.pay }); }
  ekrana(x, y) { const q = this.k / this.dpr; return [(x - this.kx) * q, (y - this.ky) * q]; }
}
