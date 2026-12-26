/* SOHBET — herkese açık kanal, kişiye özel konuşmalar ve gruplar. Alttan açılan pencere, plan ekranına gömülen hâli, yeni mesajın balonu.
   Kanal adı: 'genel' · 'o_<kişi>_<kişi>' (ikiniz) · 'g_<no>' (grup). Müttefikinle konuşman, onunla özel konuşmandır.
   Mesajların durduğu yer (depo) ayrıdır: botlara karşı oyunda YerelDepo, çok oyunculuda oda (ag/oda.js). Oda beklerken de aynı pencere kullanılır. */
import { $, S, Bayrak, D, kac } from './el.js';
import { ses } from './ses.js';
const HAZIR = { genel: ['Selam!', 'İyi atıştı', 'Bana dokunma', 'Sıradaki sensin!', 'Haha!'], ozel: ['Müttefik olalım mı?', 'Kime saldıralım?', 'Bana ateş etme', 'Tamam', 'Olmaz'], muttefik: ['Tamam', 'Sen işaretle, ben gelirim', 'Başkasını vuralım', 'Dikkat et kendine'], grup: ['Lidere yüklenelim', 'Kime saldıralım?', 'Tamam', 'Aramızda kalsın'] };
export const ozelKanal = (a, b) => 'o_' + [a, b].sort().join('_');
export class YerelDepo {
  constructor(eski, sakla) { this.mesaj = eski?.mesaj || []; this.grup = eski?.grup || {}; this.sakla = sakla; this.f = () => {}; }
  dinle(f) { this.f = f; for (const [id, g] of Object.entries(this.grup)) f({ tip: 'grup', id, ...g }); for (const m of this.mesaj) f({ tip: 'mesaj', m, eski: true }); }
  gonder(m) { this.mesaj.push(m); if (this.mesaj.length > 160) this.mesaj.shift(); this.f({ tip: 'mesaj', m }); this.sakla?.({ mesaj: this.mesaj, grup: this.grup }); }
  grupKur(ad, uye) { const id = 'g_' + Object.keys(this.grup).length + uye.length; this.grup[id] = { ad, uye }; this.f({ tip: 'grup', id, ad, uye }); this.sakla?.({ mesaj: this.mesaj, grup: this.grup }); return id; }
}
export class Sohbet {
  /* kisiler(): [{ id, ad, renk, bot, gitti }], ben: kendi id'm, ortak(): müttefikimin id'si ya da null, giden(m): kendi yazdığım mesaj (botlar cevap versin diye) */
  constructor({ kisiler, ben, depo, ortak = () => null, giden }) { Object.assign(this, { kisiler, ben, depo, ortak, giden }); this.L = {}; this.grup = {}; this.yeni = {}; this.acikOzel = new Set(); this.kanal = 'genel'; this.gorunen = null; depo.dinle(o => { if (o.tip === 'grup') this.grupGeldi(o); else this.geldi(o.m, o.eski); }); }
  kisi(id) { return this.kisiler().find(k => k.id === id) || { id, ad: 'Ayrılan kaptan', renk: 7 }; }
  oteki(kanal) { return kanal.startsWith('o_') ? kanal.slice(2).split('_').find(x => x !== this.ben) : null; }
  tur(kanal) { return kanal === 'genel' ? 'genel' : kanal[0] === 'g' ? 'grup' : this.ortak() === this.oteki(kanal) ? 'muttefik' : 'ozel'; }
  kanalAdi(kanal) { return kanal === 'genel' ? 'Herkes' : this.grup[kanal]?.ad ?? this.kisi(this.oteki(kanal)).ad; }
  gorur(kanal) { return kanal === 'genel' || (kanal[0] === 'g' ? !!this.grup[kanal]?.uye.includes(this.ben) : kanal.slice(2).split('_').includes(this.ben)); }
  yaz(kanal, metin) { metin = String(metin).trim().slice(0, 140); if (!metin) return; const m = { kanal, kim: this.ben, metin }; this.depo.gonder(m); this.giden?.(m); }
  /* Yeni konuşma: tek kişi seçildiyse özel, çok kişi seçildiyse grup */
  baslat(uye, ad) { if (uye.length === 1) { const k = ozelKanal(this.ben, uye[0]); this.acikOzel.add(k); return k; } const g = { ad: (ad || '').trim().slice(0, 14) || 'Grup ' + (Object.keys(this.grup).length + 1), uye: [this.ben, ...uye] }, id = this.depo.grupKur(g.ad, g.uye); this.grup[id] ||= g; return id; }
  grupGeldi({ id, ad, uye, kuran, eski }) { const yeni = !this.grup[id]; this.grup[id] = { ad, uye }; if (yeni && !eski && kuran && kuran !== this.ben) this.balon(id, this.kisi(kuran).renk, `Seni ${kac(ad)} grubuna ekledi`); this.sekmeYenile(); }

  satir(m) { const ben = m.kim === this.ben, k = this.kisi(m.kim); return `<div class="mesaj ${ben ? 'ben' : ''}">${ben ? '' : Bayrak(k.renk, 1)}<p>${ben ? '' : `<b>${kac(k.ad)}</b> `}${kac(m.metin)}</p></div>`; }
  /* Bir kaba mesaj listesi, hazır sözler ve yazma kutusu koyar. hazir: o ana özel sözler (plan ekranında hedef adları) */
  bagla(kok, kanal, hazir) {
    const t = this.tur(kanal), H = hazir || HAZIR[t], L = (this.L[kanal] || []).slice(-50), kim = t === 'genel' ? 'Yazdığını herkes görür.' : t === 'grup' ? `Yalnız gruptakiler görür: ${this.grup[kanal].uye.map(id => id === this.ben ? 'sen' : kac(this.kisi(id).ad)).join(', ')}` : `Yalnız ${kac(this.kanalAdi(kanal))} ve sen görürsün.`;
    kok.innerHTML = `<div class="mesajlar"><p class="kucuk orta bos">${kim}</p>${L.map(m => this.satir(m)).join('')}</div><div class="hazir">${H.map((h, i) => `<button type="button" data-i="${i}">${kac(h)}</button>`).join('')}</div><form class="sira yaz"><input type="text" maxlength="140" autocomplete="off" enterkeyhint="send" placeholder="${t === 'genel' ? 'Herkese yaz' : t === 'grup' ? 'Gruba yaz' : kac(this.kanalAdi(kanal)) + ' için yaz'}" aria-label="Mesaj">${D('gonder', '', { renk: 'yesil', simge: 'gonder', ek: 'aria-label="Gönder"' })}</form>`;
    const yolla = m => { if (m.trim()) { this.yaz(kanal, m); ses.sec(); } }, g = kok.querySelector('input'); kok.querySelectorAll('.hazir button').forEach(b => { b.onclick = () => yolla(H[+b.dataset.i]); }); kok.querySelector('#gonder').onclick = e => { e.preventDefault(); yolla(g.value); g.value = ''; }; kok.querySelector('form').onsubmit = e => { e.preventDefault(); yolla(g.value); g.value = ''; };
    this.gorunen = { kok, kanal, hazir }; this.kanal = kanal; this.yeni[kanal] = 0; this.rozet(); this.asagi();
  }
  birak() { this.gorunen = null; }
  asagi() { const m = this.gorunen?.kok.querySelector('.mesajlar'); if (m) m.scrollTop = m.scrollHeight; }
  geldi(m, eski) {
    if (!this.gorur(m.kanal)) return; const L = this.L[m.kanal] ||= []; L.push(m); if (L.length > 120) L.shift(); if (eski) return; const g = this.gorunen, benim = m.kim === this.ben;
    if (g && g.kok.isConnected && g.kanal === m.kanal) { g.kok.querySelector('.mesajlar').insertAdjacentHTML('beforeend', this.satir(m)); this.asagi(); if (!benim) ses.mesaj(); return; }
    if (benim) return; this.yeni[m.kanal] = (this.yeni[m.kanal] || 0) + 1; this.rozet(); this.sekmeYenile(); ses.mesaj(); const t = this.tur(m.kanal); this.balon(m.kanal, this.kisi(m.kim).renk, `${t === 'genel' ? '' : S(t === 'muttefik' ? 'halka' : t === 'grup' ? 'grup' : 'ozel', 1) + ' '}${kac(m.metin)}`);
  }
  balon(kanal, renk, html) { if ($('#sohbet').className) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'balon'; b.innerHTML = `${Bayrak(renk, 1)}<span>${html}</span>`; b.onclick = () => { b.remove(); this.ac(kanal); }; const y = $('#balonlar'); y.append(b); while (y.children.length > 1) y.firstChild.remove(); setTimeout(() => b.remove(), 4200); }
  get toplam() { return Object.values(this.yeni).reduce((a, b) => a + b, 0); }
  rozet() { const n = this.toplam; document.querySelectorAll('.srozet').forEach(e => { e.textContent = n || ''; e.hidden = !n; }); }

  /* Sekmeler: herkes, müttefik, özel konuşmalar, gruplar, yeni */
  sekmeler() { const L = ['genel'], o = this.ortak(); if (o) L.push(ozelKanal(this.ben, o)); for (const k of [...Object.keys(this.grup).filter(k => this.gorur(k)), ...Object.keys(this.L), ...this.acikOzel]) if (!L.includes(k) && this.gorur(k)) L.push(k); return L; }
  sekmeYenile() { const e = $('#sohbet .sekmeler'); if (!e) return; const x = e.scrollLeft; e.innerHTML = this.sekmeler().map(k => { const t = this.tur(k), n = this.yeni[k]; return `<button type="button" class="d sekme ${k === this.kanal && !this.secimde ? 'altin' : ''}" data-k="${k}">${t === 'genel' ? '' : t === 'grup' ? S('grup', 1) : t === 'muttefik' ? S('halka', 1) : Bayrak(this.kisi(this.oteki(k)).renk, 1)}<span>${kac(this.kanalAdi(k))}</span>${n ? `<i class="srz">${n}</i>` : ''}</button>`; }).join('') + `<button type="button" class="d sekme ${this.secimde ? 'altin' : ''}" id="syeni">${S('arti', 1)}<span>Yeni</span></button>`; e.scrollLeft = x; e.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { ses.dugme(); this.ac(b.dataset.k); }; }); e.querySelector('#syeni').onclick = () => { ses.dugme(); this.yeniKonusma(); }; }
  ac(kanal) {
    const o = this.ortak(), ok = o && ozelKanal(this.ben, o); kanal ??= Object.keys(this.yeni).find(k => this.yeni[k] && this.gorur(k)) || (ok && this.yeni[ok] ? ok : this.gorur(this.kanal) ? this.kanal : 'genel'); const k = $('#sohbet'); if (!k.className) this.onceki = this.gorunen; this.secimde = false; k.className = 'acik'; $('#balonlar').replaceChildren(); this.kanal = kanal;
    k.innerHTML = `<div class="pano kart"><div class="sira" style="margin-bottom:8px"><div class="sekmeler"></div>${D('skapat', '', { simge: 'carpi', ek: 'aria-label="Sohbeti kapat"' })}</div><div class="syer"></div></div>`; this.bagla(k.querySelector('.syer'), kanal); this.sekmeYenile(); const a = k.querySelector('.sekme.altin'); if (a) a.parentElement.scrollLeft = a.offsetLeft - a.parentElement.offsetLeft - 8;
    k.querySelector('#skapat').onclick = () => { ses.geri(); this.kapat(); }; k.onpointerdown = e => { if (e.target === k) this.kapat(); };
  }
  yeniKonusma() {
    const y = $('#sohbet .syer'), L = this.kisiler().filter(k => k.id !== this.ben); if (!y) return; this.secimde = true; this.gorunen = null; let sec = []; this.sekmeYenile();
    y.innerHTML = `<p class="orta">Kiminle konuşacaksın?</p><p class="orta kucuk" style="margin:4px 0 8px">Bir kişi seçersen özel konuşma, birkaç kişi seçersen grup olur.</p><div class="kisiler cok ksec">${L.map(k => `<button type="button" class="kisi" data-id="${k.id}" aria-pressed="false">${Bayrak(k.renk)}<span>${kac(k.ad)}</span></button>`).join('')}</div><div class="sira" style="margin-top:8px"><input type="text" id="grupad" maxlength="14" autocomplete="off" placeholder="Grubun adı" aria-label="Grubun adı" style="visibility:hidden">${D('kbasla', 'Başlat', { renk: 'yesil', ek: 'disabled style="flex:none"' })}</div>`;
    const b = y.querySelector('#kbasla'), g = y.querySelector('#grupad'); y.querySelectorAll('.kisi').forEach(e => { e.onclick = () => { const { id } = e.dataset; sec = sec.includes(id) ? sec.filter(x => x !== id) : [...sec, id]; e.setAttribute('aria-pressed', sec.includes(id)); ses.sec(); b.disabled = !sec.length; b.querySelector('span').textContent = sec.length > 1 ? 'Grup kur' : 'Başlat'; g.style.visibility = sec.length > 1 ? '' : 'hidden'; }; }); b.onclick = () => { ses.sec(); this.ac(this.baslat(sec, g.value)); };
  }
  kapat() { const k = $('#sohbet'), e = this.onceki; k.className = ''; k.replaceChildren(); this.onceki = null; this.gorunen = null; this.secimde = false; if (e?.kok.isConnected) this.bagla(e.kok, e.kanal, e.hazir); }
}
/* Telefon klavyesi açılınca alttaki pencereler onun üstüne çıkar. */
if (window.visualViewport) { const f = () => { const v = visualViewport, b = innerHeight - v.height - v.offsetTop; document.documentElement.style.setProperty('--klavye', (b > 90 ? Math.round(b) : 0) + 'px'); }; visualViewport.addEventListener('resize', f); visualViewport.addEventListener('scroll', f); }
