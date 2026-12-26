/* Deniz haritası: metinden okur, komşulukları hazırlar. */
/* Geniş ekranda harita yatay görünür. Yalnız gösterim değişir: kare numaraları her cihazda aynıdır, yoksa çok oyunculuda atışlar karışırdı. */
export const yatir = h => { const xy = h.xy.map(([x, y]) => [y, x]); return { ...h, xy, no: new Map(xy.map((p, i) => [p.join(), i])), gen: h.yuk, yuk: h.gen }; };
export const YAN_YON = [1, 0, 3, 2];                                    // yatık haritada ekrandaki yön → haritanın yönü
export function haritaOku(satir) {
  const xy = [], bas = []; satir.forEach((s, y) => [...s].forEach((h, x) => { if (h === '.') return; if (h !== '#') bas[+h - 1] = xy.length; xy.push([x, y]); }));
  const no = new Map(xy.map((p, i) => [p.join(), i])), yan = xy.map(([x, y]) => [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]].map(q => no.get(q.join()) ?? -1));
  return { xy, no, bas, yan, komsu: yan.map(L => L.filter(i => i >= 0)), gen: satir[0].length, yuk: satir.length };
}
