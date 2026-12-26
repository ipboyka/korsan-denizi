/* Kapak sahnesi: gün batımında yol alan kalyon. */
import * as C from './cizimler.js';
import { gokCiz, dalga, dalgaY } from './manzara.js';
export function kapakCiz(s, renk) {
  return (g, t) => {
    const { w, h } = s, ufuk = Math.round(h * .6); gokCiz(g, t, w, h, 'aksam', ufuk);
    g.fillStyle = '#5a3767'; for (let x = 0; x < w; x++) { const y = Math.max(0, Math.sin(x * .045 + 1) * 7 + Math.sin(x * .13) * 2.5 - 1); g.fillRect(x, ufuk - Math.round(y), 1, Math.round(y) + 1); }   // uzak kıyı
    dalga(g, t, { y: ufuk, w, alt: h, sira: 0, tur: 'aksam' }); g.fillStyle = '#ffd98a'; for (let i = 0; i < 26; i++) { const y = ufuk + 2 + i * 2, n = 3 + ((i * 7 + (t * 5 | 0)) % 9); g.fillRect(Math.round(w * .7 - n / 2 + Math.sin(i * 1.7 + t * 2) * 5), y, n, 1); }
    const uz = C.yanGemiC(1, 0, Math.floor(t * 5) % 4, 1), ux = Math.round(w * .24 - (t * 1.6) % 14), uy = Math.round(dalgaY(t, ux, ufuk + 12, 1)); g.globalAlpha = .92; g.drawImage(uz, ux - 26, uy - 33, 44, 39); g.globalAlpha = 1;
    dalga(g, t, { y: ufuk + 14, w, alt: h, sira: 1, tur: 'aksam' });
    const gx = Math.round(w * .54), gy = Math.round(dalgaY(t, gx, ufuk + Math.max(38, h * .12), 2) + Math.sin(t * 1.1) * 1.5), e = Math.sin(t * .9) * .035, c = C.yanGemiC(renk, 0, Math.floor(t * 6) % 4, 0), b = w > 230 ? 2 : 1.5; g.save(); g.imageSmoothingEnabled = false; g.translate(gx, gy); g.rotate(e); g.scale(b, b); g.drawImage(c, -C.YG.orta, -C.YG.su + 3); g.restore();
    dalga(g, t, { y: ufuk + Math.round(Math.max(38, h * .12)), w, alt: h, sira: 2, tur: 'aksam' }); dalga(g, t, { y: ufuk + Math.round(Math.max(66, h * .2)), w, alt: h, sira: 3, tur: 'aksam', boy: 1.2 });
    for (let i = 0; i < 4; i++) { const q = (t * .03 + i * .27) % 1; g.drawImage(C.marti(Math.floor(t * 7 + i) % 4), Math.round(-20 + q * (w + 40)), Math.round(ufuk * (.42 + i * .1) + Math.sin(q * 11 + i) * 8)); }
  };
}
