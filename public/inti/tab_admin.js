/* Daftar tab /admin per peran: satu sumber untuk admin.js dan pencarian global. Server tetap hakimnya.
   Butir: [kunci, kunci i18n label, ikon, menu]. kurator hanya sebagian (tab Akun dan Jejak tidak ada). g4 = PERAN_TAB_G4 dari admin_umum.js. */
export const STAF = ["kurator", "admin", "super"];

export function tabAdmin(peran, g4) {
  if (!STAF.includes(peran)) return [];
  const adm = ["admin", "super"].includes(peran);
  const ad = (...x) => (adm ? x : []);
  const st = (...x) => (STAF.includes(peran) ? x : []), untuk = (boleh, ...x) => (boleh.includes(peran) ? x : []);
  return [
    ...ad(["hariini", "adm.hi.tab", "lonceng", "hariini"], ["kotak", "kt.tab", "daftar", "hariini"]),
    ...ad(["persetujuan", "pd.tab", "daftar", "anggota"], ["akun", "admin.tab.akun", "orang", "anggota"]), ...st(["anggota", "adm.anggota.tab", "daftar", "anggota"]),
    ...ad(["kta", "adm.kta.tab", "kartu", "anggota"], ["metiwilayah", "adm.mw.tab", "wilayah", "anggota"], ["portal", "ap.tab", "centang", "anggota"], ["kiriman", "akr.tab", "daftar", "anggota"], ["surel", "sm.ad.tab", "surel", "anggota"], ["keamanan", "kam.tab", "kunci", "anggota"], ["klub", "akb.tab", "petir", "anggota"]), ...untuk(g4.perkenalan, ["perkenalan", "apk.tab", "sambung", "anggota"]),
    ...ad(["beranda", "admin.tab.beranda", "beranda", "konten"], ["pustaka", "adm.pu.tab", "unduh", "konten"]), ...st(["agenda", "adm.agenda.tab", "kalender", "konten"]),
    ...ad(["event", "adm.event.tab", "kalender-bintang", "konten"], ["sosmed", "adm.so.tab", "tautan", "konten"], ["konsultasi", "kf.ad.tab", "palu", "konten"], ["metiberita", "adm.bm.tab", "berita", "konten"], ["dokpustaka", "adm.dp.tab", "buku", "konten"], ["rilis", "ari.tab", "bintang", "konten"]),
    ...st(["koreksi", "admin.tab.koreksi", "ubah", "data"]), ...untuk(g4.macet, ["macet", "amc.tab", "peringatan", "data"]), ...ad(["jejak", "admin.tab.jejak", "jejak", "data"]), ...st(["kesehatan", "admin.tab.kesehatan", "centang", "data"], ["kesegaran", "kes.tab", "jam", "data"]),
    ...ad(["pesan", "admin.tab.pesan", "info", "komunikasi"], ["langganan", "admin.tab.langganan", "berita", "komunikasi"], ["statistik", "admin.tab.statistik", "analisis", "analitik"]), ...untuk(g4.keanggotaan, ["keanggotaan", "kgt.tab", "kartu", "analitik"]),
  ];
}
