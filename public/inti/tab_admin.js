/* Daftar tab /admin per peran: satu sumber untuk admin.js dan pencarian global. Server tetap hakimnya.
   Butir: [kunci, kunci i18n label, ikon, menu]. kurator hanya sebagian (tab Akun dan Jejak tidak ada). g4 = PERAN_TAB_G4 dari admin_umum.js. */
export const STAF = ["kurator", "admin", "super"];

/** Tab sehari-hari, selalu terlihat di menu. Sisanya masuk "Lainnya" di kelompoknya sampai pernah dibuka atau punya antrean. */
export const UTAMA = new Set(["hariini", "persetujuan", "akun", "anggota", "kta", "iuran", "persuratan", "jabatan", "metiwilayah", "isian", "koreksi", "beranda", "agenda", "event", "metiberita", "pengumuman", "pesan", "statistik", "jejak"]);

export function tabAdmin(peran, g4) {
  if (!STAF.includes(peran)) return [];
  const adm = ["admin", "super"].includes(peran);
  const ad = (...x) => (adm ? x : []);
  const st = (...x) => (STAF.includes(peran) ? x : []), untuk = (boleh, ...x) => (boleh.includes(peran) ? x : []);
  return [
    // Kelompok meniru pusat admin Sistem Pabrik: perlu tindakan dulu, lalu orang, organisasi, isi situs, data, komunikasi, pemantauan.
    ...ad(["hariini", "adm.hi.tab", "lonceng", "hariini"]),
    ...ad(["persetujuan", "pd.tab", "centang", "anggota"], ["akun", "admin.tab.akun", "orang", "anggota"]), ...st(["anggota", "adm.anggota.tab", "direktori", "anggota"]),
    ...ad(["kta", "adm.kta.tab", "kartu", "anggota"], ["iuran", "ii.a.j", "kalender", "anggota"], ["manfaat", "amf.tab", "tag", "anggota"], ["sertifikat", "dang.a.j", "medali", "anggota"], ["pokja", "apk2.tab", "sambung", "organisasi"], ["kas", "aks.tab", "transaksi", "organisasi"], ["persuratan", "psr.tab", "surel", "organisasi"]), ...untuk(g4.keanggotaan, ["keanggotaan", "kgt.tab", "grafik", "anggota"]), ...ad(["surel", "sm.ad.tab", "surel", "anggota"], ["keamanan", "kam.tab", "kunci", "anggota"], ["putusan", "apt.tab", "palu", "anggota"], ["kotakaman", "aka.tab", "kunci", "anggota"]),
    ...ad(["suara", "asv.tab", "survei", "organisasi"], ["calonpengurus", "acp.tab", "piala", "organisasi"], ["jabatan", "apj.tab", "medali", "organisasi"], ["metiwilayah", "adm.mw.tab", "wilayah", "organisasi"], ["unit", "uad.tab", "gedung", "organisasi"], ["ruangacara", "aac.tab", "mikrofon", "organisasi"], ["portal", "ap.tab", "gedung", "organisasi"], ["mitra", "apm.mt.tab", "sambung", "organisasi"], ["halaman", "ahl.tab", "ubah", "organisasi"], ["klub", "akb.tab", "petir", "organisasi"]), ...untuk(g4.perkenalan, ["perkenalan", "apk.tab", "sambung", "organisasi"]),
    ...ad(["isian", "ais.ey", "tabel", "data"], ["imporchat", "icw.tab", "whatsapp", "data"], ["setoran", "ast.tab", "unggah", "data"]), ...st(["koreksi", "admin.tab.koreksi", "ubah", "data"]), ...ad(["kiriman", "akr.tab", "kamera", "data"]), ...untuk(g4.macet, ["macet", "amc.tab", "peringatan", "data"]), ...st(["kesehatan", "admin.tab.kesehatan", "perisai", "data"], ["kesegaran", "kes.tab", "jam", "data"]),
    ...ad(["beranda", "admin.tab.beranda", "beranda", "konten"], ["pustaka", "adm.pu.tab", "unduh", "konten"]), ...st(["agenda", "adm.agenda.tab", "kalender", "konten"]),
    ...ad(["event", "adm.event.tab", "kalender-bintang", "konten"], ["eventusul", "aeu.tab", "tiket", "konten"], ["sponsor", "adm.spo.ey", "berlian", "konten"], ["iklan", "aik.ey", "siaran", "konten"], ["metiberita", "adm.bm.tab", "berita", "konten"], ["dokpustaka", "adm.dp.tab", "buku", "konten"], ["arsip", "aar.tab", "salin", "konten"], ["naskahkebijakan", "apm.nk.tab", "kajian", "konten"], ["kliping", "apm.kl.tab", "berita", "konten"], ["galerialbum", "aga.tab", "kamera", "konten"], ["sosmed", "adm.so.tab", "tautan", "konten"], ["rilis", "ari.tab", "bintang", "konten"]),
    ...ad(["pengumuman", "apn.tab", "siaran", "komunikasi"], ["saran", "asr.tab", "kutip", "komunikasi"], ["pesan", "admin.tab.pesan", "info", "komunikasi"], ["surat", "asu.tab", "surel", "komunikasi"], ["diskusi", "adk.tab", "diskusi", "komunikasi"], ["konsultasi", "kf.ad.tab", "palu", "komunikasi"], ["langganan", "admin.tab.langganan", "berita", "komunikasi"]),
    ...ad(["trafik", "atr.tab", "globe", "analitik"], ["statistik", "admin.tab.statistik", "analisis", "analitik"], ["jejak", "admin.tab.jejak", "jejak", "analitik"], ["lapis", "lap.tab", "perisai", "analitik"]),
  ];
}
