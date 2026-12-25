/* Di mana listrik surya lebih murah daripada biaya listrik setempat. Murni (tanpa DOM, tanpa fetch).
   Biaya surya per kWh = (modal x faktor pengembalian modal + operasi) / hasil panel per kWp setahun; bagian yang disimpan menambah biaya baterai.
   Lawannya biaya pokok penyediaan (BPP) pembangkitan tiap sistem PLN, tahun terbaru yang ditetapkan. Belum memuat biaya jaringan, lahan, dan cadangan. */
/** Faktor pengembalian modal: bagian modal yang harus kembali tiap tahun. bunga pecahan. */
export const fpm = (bunga, umur) => (bunga > 0 ? bunga / (1 - (1 + bunga) ** -umur) : 1 / umur);

/** Biaya Rp/kWh. p: {capex USD/kWp, opex USD/kWp/tahun, umur, bateraiKwh USD/kWh, bateraiUmur, dod 0..1, efisiensi 0..1, kurs, bunga 0..1, simpan 0..1} */
export function biayaSurya(pvout, p) {
  const surya = (p.capex * fpm(p.bunga, p.umur) + p.opex) / pvout; // USD/kWh dari panel
  const pakai = 1 - p.simpan + p.simpan * p.efisiensi; // sebagian hilang saat disimpan
  const baterai = (p.bateraiKwh * fpm(p.bunga, p.bateraiUmur)) / (365 * p.dod); // USD per kWh yang masuk ke baterai
  return ((surya + p.simpan * baterai) / pakai) * p.kurs;
}

/** Tiap sistem: BPP lawan biaya surya, terurut dari yang paling hemat. */
export function lokasi(sistem, atlas, p) {
  const pv = new Map(atlas.map((x) => [x.kode, x.pvout_kwh_per_kwp_tahun]));
  return sistem.map((s) => {
    const hasil = s.provinsi.map((k) => pv.get(k)).filter(Boolean), tahun = Object.keys(s.rp_kwh).toSorted().at(-1);
    if (!hasil.length || !tahun) return null;
    const surya = biayaSurya(hasil.reduce((a, b) => a + b, 0) / hasil.length, p), bpp = s.rp_kwh[tahun];
    return { nama: s.nama.replace(/ \(.*\)$/, ""), kunci: s.kunci, tahun, bpp, surya, hemat: bpp - surya };
  }).filter(Boolean).toSorted((a, b) => b.hemat - a.hemat);
}

/** Pemenang satu kriteria antara dua energi: "a", "b", "sama", atau null bila salah satunya tidak berangka. */
export function menang(kriteria, a, b) {
  const x = kriteria.nilai[a]?.angka, y = kriteria.nilai[b]?.angka;
  if (x == null || y == null) return null;
  if (x === y) return "sama";
  return x > y === (kriteria.arah === "tinggi") ? "a" : "b";
}
