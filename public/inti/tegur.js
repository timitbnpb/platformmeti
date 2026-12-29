/* Syarat tampilan teguran sekaligus (REKOMENDASI-150 nomor 119). Server tetap yang memutuskan (POST /api/iuran-tagihan/teguran). Tanpa impor supaya bisa diuji. */
/** Tagihan terbuka yang boleh ditegur pada tanggal itu: sesudah 30 Juni tahun berikutnya, belum dua teguran, dan belum ditegur pada atau sesudah tanggal itu, tanpa bukti perpanjangan yang belum diputus, dan belum ditandai lunas di basis anggota. */
export function calonTegur(baris, teguran, tgl) {
  return baris.flatMap((r) => {
    const g = teguran.filter((x) => x.anggota_id === r.anggota_id && x.tahun === r.tahun);
    return r.status === "terbuka" && !r.bukti_menunggu && !r.sudah_bayar && tgl > `${r.tahun + 1}-06-30` && g.length < 2 && !g.some((x) => x.tanggal >= tgl) ? [{ ...r, ke: g.length + 1 }] : [];
  });
}
