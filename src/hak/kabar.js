// src/hak/kabar.js: lonceng (GET /api/pemberitahuan). Semua sumber digabung jadi SATU SELECT supaya satu muat lonceng hemat kueri D1.
// Kabar pribadi selalu disaring ke akun itu sendiri (?1); alasan penolakan hanya ikut pada baris milik akun itu.
import { gerbangMasuk, kini, tanpaTabel } from "./inti.js";
import { ikutiPerubahan } from "./ikuti.js";
import { TULISAN_STAF } from "./tulisan.js";
import { SURAT_LONCENG } from "./surat.js";
import { kBoleh } from "./konsultasi.js";
import { BUKTI_BAYANGAN } from "./pendaftaran.js";

const HARI = 86400;

// D1 membatasi satu SELECT gabungan sampai 5 suku: kelompokkan bertingkat. Parameter: ?1 akun, ?2 sejak, ?3 sekarang, ?4 provinsi peran wilayah.
const gabungan = (suku) => (suku.length <= 5 ? suku.join(" UNION ALL ") : gabungan(Array.from({ length: Math.ceil(suku.length / 5) }, (_, i) => `SELECT * FROM (${suku.slice(i * 5, i * 5 + 5).join(" UNION ALL ")})`)));
/** Jalankan banyak SELECT berkolom sama sebagai satu kueri; hasil diberi nomor suku `i`. Bila ada tabel yang belum dimigrasi, ulangi satu per satu supaya sisanya tetap tampil. */
export async function kueriGabung(env, daftar, nilai) {
  if (!daftar.length) return [];
  const jalankan = (sql) => tanpaTabel(async () => {
    const n = Math.max(0, ...[...sql.matchAll(/\?(\d)/g)].map((m) => Number(m[1])));
    const s = env.DB.prepare(sql);
    return (await (n ? s.bind(...nilai.slice(0, n)) : s).all()).results;
  }, true);
  const suku = daftar.map((sql, i) => `SELECT ${i} AS i, * FROM (${sql})`);
  const semua = (await jalankan(gabungan(suku))) ?? (await Promise.all(suku.map(jalankan))).flatMap((r) => r ?? []);
  return semua.sort((a, b) => a.i - b.i);
}

// Bentuk tiap suku: jenis, n, w, x (pembeda kunci; NULL = jumlah), tautan, alasan.
const suku = (jenis, n, w, x, tautan, dari, alasan = "NULL") => `SELECT ${jenis} AS jenis, ${n} AS n, ${w} AS w, ${x} AS x, ${tautan} AS tautan, ${alasan} AS alasan FROM ${dari}`;
const teks = (s) => (s === null ? "NULL" : `'${s}'`);
// hitungan satu antrean; baru = kunci memuat waktu supaya kiriman baru berjumlah sama tidak dianggap sudah dibaca
const antre = (jenis, tautan, dari, w = "MAX(dibuat)", baru = false, n = "COUNT(*)") => suku(`'${jenis}'`, n, w, baru ? `${n} || ':' || COALESCE(${w}, 0)` : "NULL", teks(tautan), dari);

/* ---------- antrean kerja per peran ---------- */
const ANTRE = {
  koreksi: (t) => antre("koreksi", t, "koreksi_usul WHERE status = 'baru'", "MAX(dibuat_pada)"),
  pendaftaran: (t) => antre("pendaftaran", t, "pendaftaran WHERE status = 'menunggu'"),
  bukti: (t) => antre("bukti", t, `(SELECT id FROM pendaftaran_bukti WHERE status = 'menunggu' UNION ALL SELECT j.id FROM jejak j WHERE ${BUKTI_BAYANGAN})`, "NULL"),
  portal: (t) => antre("portal", t, "(SELECT dibuat FROM org_klaim WHERE status = 'baru' UNION ALL SELECT dibuat FROM org_ajuan WHERE status = 'baru' UNION ALL SELECT dibuat FROM wilayah_ajuan WHERE status = 'baru' UNION ALL SELECT dibuat FROM orang_klaim WHERE status = 'baru')"),
  surel: (t) => antre("surel", t, "surel_minta WHERE status = 'diajukan'"),
  // Admin tidak melihat (atau menghitung) pengajuan milik super, sama dengan antrean di tab Akun.
  gantisurel: (t, akun) => (akun.peran === "super" ? antre("gantisurel", t, "ganti_surel WHERE status = 'baru'")
    : antre("gantisurel", t, "ganti_surel g JOIN akun a ON a.id = g.akun_id WHERE g.status = 'baru' AND a.peran <> 'super'", "MAX(g.dibuat)")),
  pesan: (t) => antre("pesan", t, "pesan_utas WHERE status = 'baru'", "MAX(diubah)"),
  perkenalan: (t) => antre("perkenalan", t, "perkenalan WHERE status IN ('baru','ditinjau','disetujui_target','diteruskan')", "MAX(diubah)"),
  naskah: (t) => antre("naskah", t, "naskah WHERE status = 'menunggu'", "MAX(diubah)"),
  bukti_iuran: (t) => antre("bukti_iuran", t, "iuran_bayar WHERE jalur = 'bukti' AND status = 'menunggu'", "MAX(dibuat)", true),
  tagihan_bukti: (t) => antre("tagihan_bukti", t, "iuran_tagihan i WHERE status = 'menunggu'",
    "MAX((SELECT MAX(kapan) FROM jejak j WHERE j.tabel = 'iuran_tagihan' AND j.baris_id = CAST(i.id AS TEXT) AND j.aksi = 'ubah'))", true), // waktu kirim bukti
  klaim_kta: (t) => antre("klaim_kta", t, "kta WHERE status = 'tertunda' AND akun_id IS NOT NULL", "MAX(dibuat)", true),
  lowongan: (t) => antre("lowongan", t, "lowongan WHERE status = 'menunggu'", "MAX(dibuat)", true),
  usul_acara: (t) => antre("usul_acara", t, "event_usul WHERE status = 'menunggu'", "MAX(dikirim_pada)", true),
  minat_sponsor: (t) => antre("minat_sponsor", t, "sponsor_minat WHERE status = 'baru'", "MAX(dibuat)", true),
  ajakan_mitra: (t) => antre("ajakan_mitra", t, "mitra_masuk WHERE status = 'baru'", "MAX(dibuat)", true),
  lapor_diskusi: (t) => antre("lapor_diskusi", t, "diskusi_lapor WHERE selesai = 0", "MAX(dibuat)", true, "COUNT(DISTINCT komentar_id)"),
  minta_arsip: (t) => antre("minta_arsip", t, "arsip_minta WHERE status = 'baru'", "MAX(dibuat)", true),
  // Acara anggota yang ditutup pembuatnya: sertifikat tertahan sampai admin menutup lagi (syarat sama dengan DISAHKAN di event.js).
  event_tutup: (t) => antre("event_tutup", t, "event_tutup c JOIN event_usul u ON u.slug = c.event_id AND u.akun_id = c.oleh AND u.status = 'tayang' JOIN akun k ON k.id = u.akun_id WHERE k.peran NOT IN ('admin','super')", "MAX(c.ditutup)", true),
};
// Tujuan per peran (null = tanpa halaman; /admin hanya admin dan super).
const ADM_TUJU = { koreksi: "/admin?tab=koreksi", pendaftaran: "/admin?tab=persetujuan", bukti: "/admin?tab=persetujuan", portal: "/admin?tab=portal", surel: "/admin?tab=surel",
  gantisurel: "/admin?tab=akun", pesan: "/admin?tab=pesan", perkenalan: "/admin?tab=perkenalan", bukti_iuran: "/admin?tab=iuran", tagihan_bukti: "/admin?tab=iuran", klaim_kta: "/admin?tab=kta",
  lowongan: "/kerja?status=menunggu", usul_acara: "/admin?tab=eventusul", minat_sponsor: "/admin?tab=sponsor", ajakan_mitra: "/admin?tab=mitra", lapor_diskusi: "/admin?tab=diskusi", minta_arsip: "/admin?tab=arsip", event_tutup: "/admin?tab=event" };
const TUGAS_PERAN = { admin: ADM_TUJU, super: ADM_TUJU, pengurus: { pendaftaran: null, perkenalan: "/otorisasi#perkenalan", naskah: "/otorisasi#tunggu" }, kurator: { koreksi: "/otorisasi#koreksi" } };

/* ---------- kabar pribadi ---------- */
const PUTUS = (jenis, dari, tautan, alasan, w = "diputus_pada", x = "id") => `SELECT * FROM (${suku(jenis, 1, w, x, tautan, dari, alasan)} ORDER BY ${w} DESC LIMIT 5)`;
const RINGKAS = (j) => `json_extract(${j}.ke, '$.ringkas')`;
const KABAR = [
  suku("'surel_' || status", "COUNT(*)", "MAX(COALESCE(dibuat_pada, diputus_pada))", "NULL", "'/saya'", "surel_minta WHERE akun_id = ?1 AND status <> 'diajukan' AND COALESCE(dibuat_pada, diputus_pada) >= ?2 GROUP BY status"),
  suku("'gantisurel_' || status", "COUNT(*)", "MAX(diputus_pada)", "NULL", "'/saya'", "ganti_surel WHERE akun_id = ?1 AND status IN ('setuju','tolak') AND diputus_pada >= ?2 GROUP BY status"),
  suku("'ajuan_' || status", "COUNT(*)", "MAX(diputus_pada)", "NULL", "'/portal'", "org_ajuan WHERE akun_id = ?1 AND status <> 'baru' AND diputus_pada >= ?2 GROUP BY status"),
  suku("'pesan_balasan'", "COUNT(*)", "MAX(diubah)", "NULL", "'/saya#pesan'", "pesan_utas WHERE akun_id = ?1 AND dibaca_akun = 0 AND ?2 >= 0"),
  // Butir 15. Kunci memuat waktu supaya kejadian baru berjumlah sama tidak dianggap sudah dibaca.
  antre("perkenalan_masuk", "/saya?pkn=masuk#syPerkenalan", "perkenalan WHERE target_akun = ?1 AND status = 'menunggu_target' AND ?2 >= 0", "MAX(diubah)", true),
  antre("minat_lowongan", "/kerja#pasang", "kerja_minat m JOIN lowongan l ON l.id = m.lowongan_id WHERE l.akun_id = ?1 AND l.status = 'terbit' AND (l.batas IS NULL OR l.batas >= date('now')) AND m.dibuat >= ?2", "MAX(m.dibuat)", true),
  antre("mentor_minta", "/portal#mentorPortal", "mentor_minta q JOIN mentor m ON m.id = q.mentor_id WHERE m.akun_id = ?1 AND m.status = 'disetujui' AND q.status = 'disetujui' AND q.diputus_pada >= ?2", "MAX(q.diputus_pada)", true),
  // Putusan atas pembayaran dan pengajuan sendiri (51).
  PUTUS("CASE status WHEN 'lunas' THEN 'iuran_lunas' ELSE 'iuran_ditolak' END", "iuran_bayar WHERE akun_id = ?1 AND jalur = 'bukti' AND status IN ('lunas','ditolak') AND diputus_pada >= ?2", "'/kta#tagihan'", "CASE WHEN status = 'ditolak' THEN alasan END"),
  PUTUS(`CASE ${RINGKAS("j")} WHEN 'lunas' THEN 'iuran_lunas' ELSE 'iuran_ditolak' END`, `iuran_tagihan t JOIN jejak j ON j.tabel = 'iuran_tagihan' AND j.baris_id = CAST(t.id AS TEXT) AND j.aksi = 'tinjau' AND j.kapan >= ?2
    WHERE (t.akun_id = ?1 OR t.anggota_id IN (SELECT anggota_id FROM kta WHERE akun_id = ?1 AND status IN ('aktif','kedaluwarsa'))) AND j.siapa IS NOT ?1 AND (${RINGKAS("j")} = 'tolak' OR (${RINGKAS("j")} = 'lunas' AND t.bukti_kunci IS NOT NULL))`,
    "'/kta#tagihan'", `CASE WHEN ${RINGKAS("j")} = 'tolak' THEN t.catatan END`, "j.kapan", "j.id"),
  PUTUS("'klaim_setuju'", "kta k JOIN jejak j ON j.tabel = 'kta' AND j.baris_id = CAST(k.id AS TEXT) AND j.kapan >= ?2 WHERE k.akun_id = ?1 AND j.ke LIKE '%klaim disetujui%'", "'/kta'", "NULL", "j.kapan", "j.id"),
  // Klaim ditolak = baris KTA dihapus; pemiliknya dikenali dari jejak pengajuannya sendiri.
  PUTUS("'klaim_ditolak'", `jejak d WHERE d.aksi = 'hapus' AND d.tabel = 'kta' AND d.kapan >= ?2 AND d.ke LIKE '%klaim ditolak%'
    AND EXISTS (SELECT 1 FROM jejak a WHERE a.tabel = 'kta' AND a.baris_id = d.baris_id AND a.aksi = 'tambah' AND a.siapa = ?1 AND a.ke LIKE '%klaim keanggotaan%')`, "'/kta'", "NULL", "d.kapan", "d.id"),
  PUTUS("'lowongan_' || status", "lowongan WHERE akun_id = ?1 AND status IN ('terbit','tolak') AND diputus_oleh IS NOT ?1 AND diputus_pada >= ?2", "'/kerja#pasang'", "CASE WHEN status = 'tolak' THEN catatan_admin END"),
  PUTUS("'bayar_acara_' || status", "acara_bayar WHERE akun_id = ?1 AND status IN ('setuju','tolak') AND diputus_pada >= ?2",
    "CASE WHEN event_id LIKE 'ruang-%' THEN '/acara/' || substr(event_id, 7) ELSE '/kalender#acara-' || event_id END", "CASE WHEN status = 'tolak' THEN alasan END"),
  // Disposisi, tugas, perwakilan (52): hanya jenisnya yang disebut, tanpa perihal atau judul. "tenggat" = tinggal dua hari atau sudah lewat.
  antre("disposisi", "/persuratan", "srt_disposisi WHERE kepada_akun = ?1 AND status = 'baru'", "MAX(waktu)", true),
  antre("disposisi_tenggat", "/persuratan", "srt_disposisi WHERE kepada_akun = ?1 AND status <> 'selesai' AND batas <= date(?3, 'unixepoch', '+7 hours', '+2 days')", "MAX(waktu)", true),
  antre("tugas_baru", "/ruang-kerja", "rk_tugas WHERE akun_id = ?1 AND dibuat_oleh <> ?1 AND status = 'rencana'", "MAX(dibuat)", true),
  antre("tugas_tenggat", "/ruang-kerja", "rk_tugas WHERE akun_id = ?1 AND status IN ('rencana','jalan') AND tenggat <= date(?3, 'unixepoch', '+7 hours', '+2 days')", "MAX(dibuat)", true),
  suku("'wakil_tugas'", "COUNT(*)", "MAX(dibuat)", "COUNT(*) || ':' || MAX(id)", "'/sekretariat#perwakilan-' || MAX(id)",
    "srt_wakil WHERE (wakil_akun = ?1 OR cadangan_akun = ?1) AND status = 'ditugaskan' AND COALESCE(selesai, tanggal) >= date(?3, 'unixepoch', '+7 hours')"),
  suku("'wakil_tenggat'", "COUNT(*)", "MAX(dibuat)", "COUNT(*) || ':' || MAX(id)", "'/sekretariat#perwakilan-' || MAX(id)",
    `srt_wakil WHERE (wakil_akun = ?1 OR cadangan_akun = ?1) AND status = 'ditugaskan' AND COALESCE(selesai, tanggal) >= date(?3, 'unixepoch', '+7 hours')
    AND (tanggal <= date(?3, 'unixepoch', '+7 hours', '+2 days') OR batas_jawab BETWEEN date(?3, 'unixepoch', '+7 hours') AND date(?3, 'unixepoch', '+7 hours', '+2 days'))`),
  // Acara dibatalkan atau jadwalnya berubah (57): satu butir per acara per peserta, dari penanda jejak 'acara_kabar' terakhir (baris_id = event_daftar.event_id).
  `SELECT * FROM (${suku(`CASE ${RINGKAS("j")} WHEN 'batal' THEN 'acara_batal' ELSE 'acara_ubah' END`, 1, "j.kapan", "j.id", "e.tautan", `(
      SELECT 'ruang-' || r.kode AS ev, '/acara/' || r.kode AS tautan FROM acara_ruang r WHERE EXISTS (SELECT 1 FROM acara_undangan u WHERE u.ruang_id = r.id AND u.akun_id = ?1 AND u.jawaban IN ('hadir','wakil') AND u.ditahan = 0)
        OR EXISTS (SELECT 1 FROM event_daftar d WHERE d.event_id = 'ruang-' || r.kode AND d.akun_id = ?1 AND d.status = 'terdaftar')
      UNION ALL SELECT d.event_id, '/kalender#acara-' || d.event_id FROM event_daftar d WHERE d.akun_id = ?1 AND d.status = 'terdaftar' AND d.event_id LIKE 'u-%'
    ) e JOIN jejak j ON j.id = (SELECT MAX(id) FROM jejak WHERE tabel = 'acara_kabar' AND baris_id = e.ev) WHERE j.kapan >= ?2`)} ORDER BY j.kapan DESC LIMIT 10)`,
];

// REKOMENDASI-150 nomor 120: balasan atas komentar saya dan pesan kotak masuk, satu butir per utas; x = id terbaru supaya balasan baru muncul lagi.
const UTAS = (jenis, n, w, x, tautan, dari, grup) => `SELECT * FROM (${suku(`'${jenis}'`, n, `MAX(${w})`, `MAX(${x})`, tautan, dari)} GROUP BY ${grup} ORDER BY MAX(${w}) DESC LIMIT 10)`;
const DISKUSI = UTAS("diskusi_balas", "COUNT(*)", "b.dibuat", "b.id", "'/diskusi?jenis=' || b.jenis || '&id=' || b.sasaran_id",
  "diskusi_komentar b JOIN diskusi_komentar i ON i.id = b.induk_id WHERE i.akun_id = ?1 AND b.akun_id <> ?1 AND b.tersembunyi = 0 AND b.dihapus = 0 AND b.dibuat >= ?2", "b.jenis, b.sasaran_id");
const SURAT = UTAS("surat_baru", "COUNT(*)", "waktu", "pid", "'/kotak-masuk?c=' || id", `(${SURAT_LONCENG})`, "id");
// Putusan atas usulan konsultasi saya, hanya bila dokumennya masih boleh saya baca (sama dengan konsBaca).
const USUL = (akun) => (kBoleh(akun, "tambah", "konsultasi") ? [PUTUS("'usul_' || u.status", `kons_utas u JOIN kons_dokumen d ON d.id = u.dokumen_id WHERE u.akun_id = ?1 AND u.status IN ('diterima','ditolak','digabung')
  AND u.tersembunyi = 0 AND u.diputus_oleh <> ?1 AND u.diputus_pada >= ?2${kBoleh(akun, "ubah", "konsultasi_putus") ? "" : " AND d.status = 'terbit'"}`,
  "'/regulasi?kd=' || d.id || COALESCE('&kb=' || u.bagian_id, '') || '#konsultasi'", "u.putusan", "u.diputus_pada", "u.id || ':' || u.diputus_pada")] : []);

// Butir 12: antrean admin METI Wilayah, disaring provinsi akun itu dan bukan kirimannya sendiri. Bukan admin wilayah = provinsi NULL = nol.
const PROV = "COALESCE((SELECT kode_prov FROM wilayah_akun WHERE akun_id = ?1), ?4)";
const wil = (jenis, tab, dari, w = "MAX(dibuat)") => suku(`'${jenis}'`, "COUNT(*)", w, "NULL", `'/meti-wilayah/' || ${PROV} || '/kelola?tab=${tab}'`, dari);
const WILAYAH = [
  wil("wil_pendaftaran", "pendaftar", `pendaftaran WHERE status = 'menunggu' AND prov = ${PROV}`),
  wil("wil_acara", "acara", `event_usul WHERE status = 'menunggu' AND prov = ${PROV} AND akun_id <> ?1`, "MAX(dikirim_pada)"),
  wil("wil_dokumen", "dokumen", `setoran WHERE status = 'menunggu' AND prov = ${PROV} AND akun_id <> ?1`),
  wil("wil_lowongan", "lowongan", `lowongan WHERE status = 'menunggu' AND kode_prov = ${PROV} AND akun_id <> ?1`),
];
// Butir 13: hanya pemilih terdaftar yang belum memilih; tidak menyentuh isi kertas suara.
const TUTUP = "a.selesai - ?3 <= 86400";
export const SUARA_BELUM = "suara_acara a JOIN suara_pemilih p ON p.acara_id = a.id AND p.akun_id = ?1 WHERE a.status = 'sah' AND a.disahkan_pada IS NOT NULL AND p.sudah = 0 AND a.mulai <= ?3 AND a.selesai > ?3";
const SUARA = `SELECT * FROM (${suku(`CASE WHEN ${TUTUP} THEN 'suara_tutup' ELSE 'suara_buka' END`, 1, `CASE WHEN ${TUTUP} THEN a.selesai - 86400 ELSE a.mulai END`, "a.id", "'/pemungutan-suara'", SUARA_BELUM)} ORDER BY a.selesai LIMIT 20)`;
const TULISAN = suku("'tulisan_' || status", "COUNT(*)", "MAX(diubah)", "NULL", "'/media/tulis'", "tulisan WHERE oleh = ?1 AND status IN ('terbit','perbaikan','ditolak','ditarik') AND diubah >= ?2 GROUP BY status");
const TULISAN_ANTRE = antre("tulisan", "/otorisasi#redaksi", "tulisan WHERE status = 'dikirim' AND oleh <> ?1", "MAX(diubah)");

export async function pemberitahuan(env, akun, sejak, sekarang = kini()) {
  gerbangMasuk(akun);
  const dari = Math.min(Math.max(Math.floor(Number(sejak) || sekarang - 14 * HARI), sekarang - 30 * HARI), sekarang);
  const pusat = ["admin", "super"].includes(akun.peran); // admin pusat punya antreannya sendiri; yang lain dapat antrean provinsi bila ia admin METI Wilayah
  const daftar = [
    ...Object.entries(TUGAS_PERAN[akun.peran] ?? {}).map(([j, t]) => ANTRE[j](t, akun)),
    ...KABAR, DISKUSI, SURAT, ...USUL(akun), ...(pusat ? [] : WILAYAH), SUARA, TULISAN, ...(TULISAN_STAF.includes(akun.peran) ? [TULISAN_ANTRE] : []),
  ];
  const [baris, ikut] = await Promise.all([
    kueriGabung(env, daftar, [akun.id, dari, sekarang, (akun.peran === "wilayah" && akun.cakupan_prov) || null]),
    tanpaTabel(() => ikutiPerubahan(env, akun, dari), true).then((r) => r ?? []),
  ]);
  const butir = baris.filter((r) => r.n > 0).map((r) => ({ kunci: `${r.jenis}:${r.x ?? r.n}`, jenis: r.jenis, jumlah: r.n, tautan: r.tautan, waktu: r.w ?? null, ...(r.alasan ? { alasan: r.alasan } : {}) }));
  if (ikut.length) butir.push({ kunci: `ikuti:${ikut.length}`, jenis: "ikuti", jumlah: ikut.length, tautan: "/saya#diikuti", waktu: ikut[0].waktu ?? null });
  return { butir, jumlah: butir.reduce((a, x) => a + x.jumlah, 0), sejak: dari };
}
