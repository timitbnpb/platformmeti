/* angka_resmi.js (K-8 PENGETAHUAN-MITRA): aturan murni lembar angka resmi, tanpa DOM dan tanpa fetch. Diuji tests/angka-resmi.test.mjs.
   Masukan: butir public/data/angka_kunci.json. Kartu di layar dan teks yang disalin dibangun dari butirAngka() yang sama.
   f = { angka(n, { desimal, bahasa }), tanggal(iso, { bahasa }), satuan(s, bahasa), kata(kunci, param) }. */
const desimalDari = (n) => Math.min(2, (String(n).split(".")[1] || "").length);
const bulat = (n, d) => Math.round(n * 10 ** d) / 10 ** d;
const HARI_BASI = 180;

/** Angka dari sumber luar (bukan hitungan direktori sendiri): hanya ini yang masuk lembar angka resmi. */
export const dariSumberLuar = (a) => /^https:\/\//.test(a?.sumber?.url || "");
/** Sumber lain untuk tahun yang sama yang nilainya berbeda sesudah dibulatkan ke ketelitian angka utama. */
export const sumberBerbeda = (a) => (a.pembanding || []).filter((p) => p.tahun === a.tahun && bulat(p.nilai, desimalDari(a.nilai)) !== a.nilai);
/** "berbeda" (ada sumber lain setahun yang menulis lain), "periksa" (bukan dokumen resmi langsung, atau pemeriksaan lebih dari 180 hari), selain itu "cocok". */
export function statusAngka(a, kini) {
  if (sumberBerbeda(a).length) return "berbeda";
  const umur = (Date.parse(kini) - Date.parse(a.sumber.tanggal_periksa)) / 864e5;
  return a.tingkat_bukti !== "resmi" || !(umur <= HARI_BASI) ? "periksa" : "cocok";
}
const nilaiTeks = (n, satuan, b, f, maks) => {
  const sat = f.satuan(satuan, b), satu = (x) => f.angka(x, { desimal: desimalDari(x), bahasa: b });
  return (maks != null ? `${satu(n)}-${satu(maks)}` : satu(n)) + (sat === "%" ? "%" : sat ? " " + sat : "");
};
/** Butir siap tampil dalam bahasa b ("id" | "en"). banding memuat semua sumber lain; setahun = tahunnya sama dengan angka utama. */
export function butirAngka(a, b, f, kini) {
  const beda = new Set(sumberBerbeda(a));
  return {
    id: a.id, nama: a.nama?.[b] ?? a.nama?.id ?? a.id, definisi: a.definisi?.[b] ?? a.definisi?.id ?? "", tahun: a.tahun,
    nilai: nilaiTeks(a.nilai, a.satuan, b, f, a.nilai_maks), bukti: a.tingkat_bukti, status: statusAngka(a, kini),
    sumber: a.sumber.nama, url: a.sumber.url, tanggal: f.tanggal(a.sumber.tanggal_periksa, { bahasa: b }),
    banding: (a.pembanding || []).map((p) => ({ nama: p.nama, nilai: nilaiTeks(p.nilai, a.satuan, b, f), tahun: p.tahun, catatan: p.catatan || "", url: p.url || "", setahun: p.tahun === a.tahun, beda: beda.has(p) })),
  };
}
/** Teks yang disalin untuk satu angka: nilai, tahun, sumber, tanggal periksa, sumber lain yang berbeda beserta sebabnya, dan cara mengutip. */
export function kutipanAngka(a, b, f, kini, alamat) {
  const x = butirAngka(a, b, f, kini);
  return [
    f.kata("angka", { nama: x.nama, nilai: x.nilai, tahun: x.tahun }),
    f.kata("sumber", { sumber: x.sumber, url: x.url, tgl: x.tanggal }),
    ...x.banding.filter((p) => p.beda).map((p) => f.kata("lain", { sumber: p.nama, nilai: p.nilai, tahun: p.tahun, catatan: p.catatan })),
    f.kata("via", { alamat }),
  ].join("\n");
}
