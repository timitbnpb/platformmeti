/* /panduan-proyek: baris rencana kerja untuk CSV (dimuat saat tombol unduh ditekan). Murni: L, t, dan status centang diberikan pemanggil. */

/** Baris [[jenis, komponen, butir, data, dokumen, pelaksana, status, lama tahap]] berawalan baris kepala.
 *  studi/konsorsium = data panduan; energi = energi/<id>.json; skala = indeks ukuran; centang = { studi: Set, kons: Set }. */
export function barisRencana({ studi, konsorsium, energi, skala = 0, centang, L, t }) {
  const s = energi.skala[Math.min(skala, energi.skala.length - 1)];
  const gabung = (a) => (a || []).map(L).join("; ");
  const bulan = (a) => (a[0] === a[1] ? t("pp.bulan1", { a: a[0] }) : t("pp.bulan", { a: a[0], b: a[1] }));
  const waktu = (y) => (y.lama_bulan[1] === 0 ? t("pp.tonggak", { r: bulan([y.akhir_bulan.min, y.akhir_bulan.maks]) }) : bulan(y.lama_bulan)); /* tonggak, bukan "0 bulan" */
  const lama = (ids) => s.tahap.filter((y) => y.tahap_karakter.some((x) => ids.includes(x))).map((y) => `${L(y.nama)}: ${waktu(y)}`).join("; ");
  const status = (set, id) => t(set.has(id) ? "pp.csv.sudah" : "pp.csv.belum");
  const out = [["pp.csv.jenis", "pp.csv.komponen", "pp.csv.butir", "pp.data", "pp.dokumen", "pp.siapa", "pp.csv.status", "pp.csv.lama"].map((k) => t(k))];
  for (const x of s.tahap) out.push([t("pp.tahap"), L(x.nama), "", "", "", "", "", waktu(x)]);
  for (const k of studi.komponen) for (const x of k.daftar_periksa) out.push([t("pp.tab.studi"), L(k.nama), L(x), gabung(k.data), gabung(k.dokumen), gabung(k.pelaksana), status(centang.studi, x.id), lama(k.tahap.tahap_karakter)]);
  for (const x of konsorsium.daftar_periksa) out.push([t("pp.tab.konsorsium"), "", L(x), "", "", "", status(centang.kons, x.id), ""]);
  return out;
}
