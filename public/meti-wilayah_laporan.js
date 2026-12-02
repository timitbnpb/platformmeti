/* Templat laporan kegiatan METI Wilayah (butir 88). Murni, tanpa impor (diuji tests/meti-wilayah-laporan.test.mjs).
   Rute POST /api/wilayah/kelola hanya menerima { judul, tanggal, ringkasan <= 600 huruf } untuk jenis "kegiatan", jadi isian terstruktur
   (lokasi, peserta, hasil) dirangkai menjadi ringkasan berlabel tetap. Label berbahasa Indonesia karena ikut tersimpan sebagai data. */
export const MAKS_RINGKASAN = 600, MAKS_LOKASI = 120, MAKS_HASIL = 420, MAKS_PESERTA = 999999;

const satuBaris = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

/** { lokasi, peserta, hasil } -> "Lokasi: ...\nPeserta: 40 orang\nHasil: ..."; bagian kosong dilewati; peserta bukan bilangan bulat positif dilewati. */
export function ringkasanLaporan({ lokasi = "", peserta = "", hasil = "" } = {}) {
  const n = String(peserta ?? "").trim() === "" ? NaN : Number(peserta);
  const bagian = [
    satuBaris(lokasi) && "Lokasi: " + satuBaris(lokasi).slice(0, MAKS_LOKASI),
    Number.isInteger(n) && n > 0 && n <= MAKS_PESERTA && `Peserta: ${n} orang`,
    satuBaris(hasil) && "Hasil: " + satuBaris(hasil).slice(0, MAKS_HASIL),
  ].filter(Boolean);
  return bagian.join("\n").slice(0, MAKS_RINGKASAN);
}
