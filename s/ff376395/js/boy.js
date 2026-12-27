/* MAÇ BOYU — oyunu kuran seçer: kısa maçta turda bir top fazla, uzunda bir top az (hakem.js › turdaAtis). Süreler ölçülmüş tahmindir (test/zaman.cjs, test/saglik.js). */
export const BOY = { kisa: 'Kısa', orta: 'Orta', uzun: 'Uzun' };
const DK = { kisa: [0, 0, 8, 11, 14, 16, 16, 17, 18], orta: [0, 0, 10, 13, 17, 20, 18, 19, 20], uzun: [0, 0, 13, 17, 22, 23, 21, 22, 23] };
export const macSuresi = (n, boy = 'orta') => (DK[boy] || DK.orta)[n];
export const boySec = (n, boy) => `<div><span class="kucuk">Maç boyu</span><div class="renkler" style="grid-template-columns:repeat(3,minmax(0,1fr))">${Object.entries(BOY).map(([b, a]) => `<button type="button" id="b${b}" aria-pressed="${b === boy}">${a}<br><span class="kucuk">~${macSuresi(n, b)} dk</span></button>`).join('')}</div></div>`;
