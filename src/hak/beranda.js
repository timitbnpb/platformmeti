// src/hak/beranda.js: fungsi domain beranda di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { tekanAngka, K_ANON_STAT } from "../anon.js";
import { gerbangMasuk, hitungSatu, tanpaTabel } from "./inti.js";
import { konsTenggatDaftar } from "./konsultasi.js";
import { wibTgl } from "./statistik.js";

/* ========================= Gelombang 5, fitur 91: beranda per peran (tanpa tabel baru) ========================= */
// Satu respons ringkas per peran. SERVER memutuskan kunci mana yang ada: peran lain tidak pernah menerima hitungan yang bukan haknya (anggota tidak melihat antrean admin).
// Hanya COUNT dan baris kecil yang sudah ada penghitungnya; tanpa pemindaian tabel besar. Modul tanpa data tidak disertakan oleh layar (kunci tetap ada = peran berhak).
// Kunci per peran (BERANDA_KUNCI) dijaga uji tests/e2e/beranda-saya.test.mjs.
export const BERANDA_KUNCI = {
  anggota: ["peran", "kta", "tenggat", "perkenalan_masuk", "org"],
  kurator: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "antrean"],
  pengurus: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "antrean", "statistik"],
  wilayah: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "antrean", "statistik"],
  admin: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "antrean", "statistik"],
  super: ["peran", "kta", "tenggat", "perkenalan_masuk", "org", "antrean", "statistik"],
};
const hn = (env, sql, ...b) => hitungSatu(env, sql, ...b);

export async function berandaSaya(env, akun, kini_ = Date.now()) {
  gerbangMasuk(akun);
  const peran = akun.peran, o = { peran };
  const hari = wibTgl(kini_), h14 = wibTgl(kini_ + 14 * 86400e3);
  const prov = peran === "wilayah" ? akun.cakupan_prov ?? null : null;
  const [kta, tenggat, masuk, org, antrean, aktif] = await Promise.all([
    tanpaTabel(async () => (await env.DB.prepare("SELECT jenis, status, berlaku_sampai FROM kta WHERE akun_id = ? ORDER BY id DESC LIMIT 1").bind(akun.id).first()) ?? null, true),
    konsTenggatDaftar(env, akun, { dari: hari, sampai: h14 }, kini_).then((r) => r ?? []),
    tanpaTabel(() => hn(env, "SELECT COUNT(*) AS n FROM perkenalan WHERE target_akun = ? AND status = 'menunggu_target'", akun.id), true).then((n) => n ?? 0),
    tanpaTabel(async () => (await env.DB.prepare("SELECT organisasi_id, peran_org, status FROM org_anggota WHERE akun_id = ? AND status IN ('aktif','tertahan') ORDER BY organisasi_id LIMIT 10").bind(akun.id).all()).results, true).then((r) => r ?? []),
    antreanBeranda(env, akun, prov),
    ["pengurus", "wilayah", "admin", "super"].includes(peran)
      ? tanpaTabel(() => hn(env, "SELECT COUNT(*) AS n FROM kta k LEFT JOIN profil p ON p.akun_id = k.akun_id WHERE k.status = 'aktif' AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= ?) AND (? IS NULL OR p.kode_prov = ?)", hari, prov, prov), true)
      : null,
  ]);
  o.kta = kta;
  o.tenggat = tenggat.slice(0, 3).map(({ id, judul, tenggat: t, sisa, kelas }) => ({ id, judul, tenggat: t, sisa, kelas }));
  o.perkenalan_masuk = masuk;
  o.org = org;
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
