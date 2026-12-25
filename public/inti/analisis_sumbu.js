/* Hitungan murni milik analisis_grafik.js (tanpa DOM, tanpa impor), supaya bisa diuji langsung. */
/* Label sumbu X: di tengah titiknya, dijepit di dalam grafik, dan yang menabrak tetangganya dilewati. Didahulukan dari kanan supaya label terakhir selalu ada.
   Lebar huruf dilebihkan dari W1: angka di layar lebih lebar daripada rata-rata huruf. */
export function jarangkanLabel(label, W) {
  const out = [];
  let batas = Infinity;
  for (const [cx, s] of label.toReversed()) {
    const w = s.length * 3.6, x = Math.max(w, Math.min(cx, W - w - 2));
    if (x + w + 6 > batas) continue;
    out.unshift([x, s]); batas = x - w;
  }
  return out;
}
/* kartu ringkas: 8 baris; bila baris yang dibicarakan angka besar ada di bawahnya, ia menggantikan baris kedelapan */
export const delapan = (rows, i) => (i < 8 ? rows.slice(0, 8) : [...rows.slice(0, 7), rows[i]]);
/* Nilai yang semuanya jauh dari nol diwarnai mulai dari yang terendah, supaya bedanya terlihat; legendanya menyebut itu. */
export const dasarPanas = (nilai) => { const min = Math.min(...nilai); return min > 0 && min >= Math.max(...nilai) * 0.4 ? min : 0; };
