// src/hak/beranda.js: fungsi domain beranda di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { tekanAngka, K_ANON_STAT } from "../anon.js";
import { gerbangMasuk, hitungSatu, tanpaTabel } from "./inti.js";
import { kueriGabung, SUARA_BELUM } from "./kabar.js";
import { konsTenggatDaftar } from "./konsultasi.js";
import { STATUS_EF } from "./kta.js";
import { wibTgl } from "./statistik.js";

/* ========================= Gelombang 5, fitur 91: beranda per peran (tanpa tabel baru) ========================= */
// Satu respons ringkas per peran. SERVER memutuskan kunci mana yang ada: peran lain tidak pernah menerima hitungan yang bukan haknya (anggota tidak melihat antrean admin).
// Hanya COUNT dan baris kecil yang sudah ada penghitungnya; tanpa pemindaian tabel besar. Modul tanpa data tidak disertakan oleh layar (kunci tetap ada = peran berhak).
// Kunci per peran (BERANDA_KUNCI) dijaga uji tests/e2e/beranda-saya.test.mjs.
export const BERANDA_KUNCI = {
  anggota: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "menunggu"],
  kurator: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "menunggu", "antrean"],
  pengurus: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "menunggu", "antrean", "statistik"],
  wilayah: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "menunggu", "antrean", "statistik"],
  admin: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "menunggu", "antrean", "statistik"],
  super: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "menunggu", "antrean", "statistik"],
};
const hn = (env, sql, ...b) => hitungSatu(env, sql, ...b);

// REKOMENDASI-150 53: "Yang menunggu Anda", milik akun ini saja, satu kueri. ?1 akun, ?2 hari ini (WIB), ?3 sekarang, ?4 tujuh hari lagi.
// Tagihan iuran tidak di sini: layar sudah membacanya dari /api/iuran-tagihan.
const tunggu = (jenis, nama, tgl, tautan, dari, lain = "") => `SELECT * FROM (SELECT '${jenis}' AS jenis, ${nama} AS nama, ${tgl} AS tgl, ${tautan} AS tautan FROM ${dari} ${lain})`;
const MENUNGGU = [
  tunggu("acara", "r.nama", "substr(r.mulai, 1, 10)", "'/acara/' || r.kode", `acara_ruang r WHERE r.status IN ('dikonfirmasi','berlangsung') AND substr(r.mulai, 1, 10) <= ?4 AND substr(COALESCE(r.selesai, r.mulai), 1, 10) >= ?2 AND (
    EXISTS (SELECT 1 FROM acara_undangan u WHERE u.ruang_id = r.id AND u.akun_id = ?1 AND u.jawaban IN ('hadir','wakil') AND u.ditahan = 0)
    OR EXISTS (SELECT 1 FROM event_daftar d WHERE d.event_id = 'ruang-' || r.kode AND d.akun_id = ?1 AND d.status = 'terdaftar'))`, "ORDER BY r.mulai LIMIT 3"),
  tunggu("acara", "e.judul", "e.tanggal", "'/kalender#acara-' || e.slug", "event_daftar d JOIN event_usul e ON e.slug = d.event_id AND e.status = 'tayang' WHERE d.akun_id = ?1 AND d.status = 'terdaftar' AND e.tanggal <= ?4 AND e.akhir >= ?2", "ORDER BY e.tanggal LIMIT 3"),
  tunggu("undangan", "r.nama", "r.batas_jawab", "'/acara/' || r.kode", `acara_undangan u JOIN acara_ruang r ON r.id = u.ruang_id AND r.status IN ('dikonfirmasi','berlangsung') WHERE u.akun_id = ?1 AND u.jawaban = 'belum' AND u.ditahan = 0
    AND substr(COALESCE(r.selesai, r.mulai), 1, 10) >= ?2`, "ORDER BY r.mulai LIMIT 3"),
  tunggu("suara", "a.judul", "date(a.selesai, 'unixepoch', '+7 hours')", "'/pemungutan-suara'", SUARA_BELUM, "ORDER BY a.selesai LIMIT 3"),
  tunggu("tugas", "judul", "tenggat", "'/ruang-kerja'", "rk_tugas WHERE akun_id = ?1 AND status IN ('rencana','jalan')", "ORDER BY tenggat LIMIT 3"),
];

export async function berandaSaya(env, akun, kini_ = Date.now()) {
  gerbangMasuk(akun);
  const peran = akun.peran, o = { peran };
  const hari = wibTgl(kini_), h14 = wibTgl(kini_ + 14 * 86400e3);
  const prov = peran === "wilayah" ? akun.cakupan_prov ?? null : null;
  const [kta, tenggat, masuk, org, antrean, aktif, menunggu] = await Promise.all([
    tanpaTabel(async () => (await env.DB.prepare(`SELECT jenis, nomor_kta, ${STATUS_EF} AS status, berlaku_sampai FROM kta WHERE akun_id = ? ORDER BY id DESC LIMIT 1`).bind(akun.id).first()) ?? null, true),
    konsTenggatDaftar(env, akun, { dari: hari, sampai: h14 }, kini_).then((r) => r ?? []),
    tanpaTabel(() => hn(env, "SELECT COUNT(*) AS n FROM perkenalan WHERE target_akun = ? AND status = 'menunggu_target'", akun.id), true).then((n) => n ?? 0),
    tanpaTabel(async () => (await env.DB.prepare("SELECT organisasi_id, peran_org, status FROM org_anggota WHERE akun_id = ? AND status IN ('aktif','tertahan') ORDER BY organisasi_id LIMIT 10").bind(akun.id).all()).results, true).then((r) => r ?? []),
    antreanBeranda(env, akun, prov),
    ["pengurus", "wilayah", "admin", "super"].includes(peran)
      ? tanpaTabel(() => hn(env, "SELECT COUNT(*) AS n FROM kta k LEFT JOIN profil p ON p.akun_id = k.akun_id WHERE k.status = 'aktif' AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= ?) AND (? IS NULL OR p.kode_prov = ?)", hari, prov, prov), true)
      : null,
    kueriGabung(env, MENUNGGU, [akun.id, hari, Math.floor(kini_ / 1000), wibTgl(kini_ + 7 * 86400e3)]),
  ]);
  o.kta = kta;
  o.tenggat = tenggat.slice(0, 3).map(({ id, judul, tenggat: t, sisa, kelas }) => ({ id, judul, tenggat: t, sisa, kelas }));
  o.perkenalan_masuk = masuk;
  o.org = org;
  o.menunggu = menunggu.map(({ i, ...x }) => x);
  if (antrean) o.antrean = antrean;
  // statistik ringkas = satu angka (aktif) dengan supresi sel kecil; rinciannya hanya lewat /api/admin/keanggotaan/statistik
  if (peran !== "anggota" && peran !== "kurator") o.statistik = { aktif: aktif === null || (peran === "wilayah" && !prov) ? null : tekanAngka(aktif, K_ANON_STAT) };
  return o;
}

// Antrean menurut peran: kurator hanya koreksi; pengurus pendaftaran, perkenalan, naskah menunggu; wilayah ajuan provinsinya; admin dan super semuanya.
async function antreanBeranda(env, akun, prov) {
  const peran = akun.peran;
  if (peran === "anggota") return null;
  const q = {
    koreksi: () => hn(env, "SELECT COUNT(*) AS n FROM koreksi_usul WHERE status = 'baru'"),
    pendaftar: () => hn(env, "SELECT COUNT(*) AS n FROM pendaftaran WHERE status = 'menunggu'"),
    perkenalan: () => hn(env, "SELECT COUNT(*) AS n FROM perkenalan WHERE status IN ('baru','ditinjau','disetujui_target','diteruskan')"),
    naskah: () => hn(env, "SELECT COUNT(*) AS n FROM naskah WHERE status = 'menunggu'"),
    ajuan_wilayah: () => (prov ? hn(env, "SELECT COUNT(*) AS n FROM wilayah_ajuan WHERE status = 'baru' AND kode_prov = ?", prov) : 0),
    klub: () => hn(env, "SELECT COUNT(*) AS n FROM klub_anggota WHERE status = 'menunggu'"),
    portal: () => hn(env, "SELECT (SELECT COUNT(*) FROM org_klaim WHERE status = 'baru') + (SELECT COUNT(*) FROM org_ajuan WHERE status = 'baru') AS n"),
  };
  const pilih = { kurator: ["koreksi"], pengurus: ["pendaftar", "perkenalan", "naskah"], wilayah: ["ajuan_wilayah"], admin: ["koreksi", "pendaftar", "perkenalan", "naskah", "klub", "portal"], super: ["koreksi", "pendaftar", "perkenalan", "naskah", "klub", "portal"] }[peran] ?? [];
  const hasil = await Promise.all(pilih.map((k) => tanpaTabel(q[k], true).then((n) => [k, n ?? 0])));
  return Object.fromEntries(hasil);
}
