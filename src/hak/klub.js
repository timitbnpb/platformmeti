// src/hak/klub.js: fungsi domain klub di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { tekan } from "../../public/inti/anon.js";
import { K_ANON_KLUB, tekanAngka } from "../anon.js";
import { RE_ID, gDaftar, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { ORG_HAK_SQL, jejakOrgA, orgBerhak, sahOid } from "./org.js";

/* ========================= Gelombang 5, fitur 80 (migrasi 0048): Klub Pembeli Hijau ========================= */
// Keanggotaan per ORGANISASI; yang mendaftar harus punya hak organisasi (orgBerhak: pemilik atau pengelola). Tanpa transaksi, harga, atau kontrak.
// Agregat dihitung di SINI dengan supresi (public/inti/anon.js, K_ANON_KLUB = 3): sel (provinsi, tahun mulai) dengan 0 < pembeli < 3 tidak diberi angka, komplementer, total disembunyikan bila tak aman.
// Nama organisasi hanya keluar bila baris klub aktifnya tampil_nama = 1. Versi syarat 0 = draf (Q-04).
export const SYARAT_KLUB_VERSI = 0;
const KLUB_ADM = ["admin", "super"];
const KLUB_PEMBELI_SQL = `SELECT p.id, p.prov, p.tahun_mulai, p.mwh_tahun, MIN(k.organisasi_id) AS org
  FROM permintaan_hijau p
  JOIN (SELECT akun_id, organisasi_id FROM org_anggota WHERE status = 'aktif' UNION SELECT akun_id, organisasi_id FROM klub_anggota WHERE status = 'aktif') m ON m.akun_id = p.akun_id
  JOIN klub_anggota k ON k.organisasi_id = m.organisasi_id AND k.status = 'aktif'
  WHERE p.status = 'disetujui' GROUP BY p.id`;

// Daftar gabung: d = { tampilNama: boolean, setuju: true }. Hasil { id } | { tanpaHak: true } | { sudah: true } (sudah menunggu atau aktif).
export async function klubGabung(env, akun, oid, d) {
  gDaftar(akun, "klub_anggota", "tambah");
  sahOid(oid);
  if (d?.setuju !== true || typeof d.tampilNama !== "boolean") throw salah("persetujuan syarat wajib");
  return tanpaTabel(async () => {
    if (!(await orgBerhak(env, akun.id, oid))) return { tanpaHak: true };
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO klub_anggota (organisasi_id, akun_id, tampil_nama, syarat_versi) VALUES (?, ?, ?, ?)").bind(oid, akun.id, d.tampilNama ? 1 : 0, SYARAT_KLUB_VERSI),
        jejakOrgA(env, akun, "gabung", "klub_anggota", oid, "gabung klub (menunggu)"),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) {
      if (/UNIQUE/i.test(String(e?.message ?? e) + String(e?.cause?.message ?? ""))) return { sudah: true };
      throw terjemah(e);
    }
  });
}

// Keluar kapan saja (menunggu atau aktif). Hanya pemilik atau pengelola organisasi itu. { ubah } 0 = tidak ada baris hidup.
export async function klubKeluar(env, akun, oid) {
  gDaftar(akun, "klub_anggota", "tambah");
  sahOid(oid);
  return tanpaTabel(async () => {
    if (!(await orgBerhak(env, akun.id, oid))) return { tanpaHak: true };
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE klub_anggota SET status = 'keluar' WHERE organisasi_id = ? AND status IN ('menunggu','aktif')").bind(oid),
      jejakOrgA(env, akun, "cabut", "klub_anggota", oid, "keluar klub"),
    ]);
    return { ubah: r.meta.changes };
  });
}

// Status klub untuk organisasi yang bisa diurus akun ini: baris terakhir tiap organisasi. Tanpa akun_id.
export async function klubSaya(env, akun) {
  gDaftar(akun, "klub_anggota", "baca");
  return tanpaTabel(async () => {
    const baris = (await env.DB.prepare(`SELECT k.organisasi_id, k.status, k.tampil_nama, k.syarat_versi, k.alasan, k.dibuat FROM klub_anggota k
      WHERE k.organisasi_id IN (SELECT organisasi_id FROM (${ORG_HAK_SQL})) AND k.id = (SELECT MAX(id) FROM klub_anggota x WHERE x.organisasi_id = k.organisasi_id) ORDER BY k.organisasi_id LIMIT 50`).bind(akun.id, akun.id).all()).results;
    const orgs = (await env.DB.prepare(`SELECT organisasi_id FROM (${ORG_HAK_SQL}) ORDER BY organisasi_id LIMIT 50`).bind(akun.id, akun.id).all()).results.map((x) => x.organisasi_id);
    return { syarat_versi: SYARAT_KLUB_VERSI, organisasi: orgs, baris: baris.map((b) => ({ ...b, tampil_nama: !!b.tampil_nama, alasan: b.status === "ditolak" ? b.alasan : null })) };
  });
}

// Agregat bagi anggota klub aktif (organisasi yang bisa diurus akun ini punya baris aktif) dan admin, super. Selain itu 403.
// Sel = (prov, tahun_mulai) dari permintaan_hijau disetujui milik anggota organisasi klub aktif; pembeli = organisasi unik (satu permintaan dihitung ke satu organisasi).
export async function klubAgregat(env, akun) {
  gDaftar(akun, "klub_agregat", "baca");
  return tanpaTabel(async () => {
    if (!KLUB_ADM.includes(akun.peran)) {
      const ok = await env.DB.prepare(`SELECT 1 AS x FROM klub_anggota WHERE status = 'aktif' AND organisasi_id IN (SELECT organisasi_id FROM (${ORG_HAK_SQL})) LIMIT 1`).bind(akun.id, akun.id).first();
      if (!ok) throw tolak("klub: bukan anggota klub aktif");
    }
    const [sel, nama, cacah, tot] = await env.DB.batch([
      env.DB.prepare(`SELECT prov, tahun_mulai, COUNT(DISTINCT org) AS n, SUM(mwh_tahun) AS mwh FROM (${KLUB_PEMBELI_SQL}) GROUP BY prov, tahun_mulai ORDER BY prov, tahun_mulai LIMIT 500`),
      env.DB.prepare("SELECT organisasi_id FROM klub_anggota WHERE status = 'aktif' AND tampil_nama = 1 ORDER BY organisasi_id LIMIT 500"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM klub_anggota WHERE status = 'aktif'"),
      env.DB.prepare(`SELECT COUNT(DISTINCT org) AS n FROM (${KLUB_PEMBELI_SQL})`),
    ]);
    const n = sel.results.map((x) => x.n), mwh = sel.results.map((x) => x.mwh);
    const h = tekan(n, mwh, K_ANON_KLUB);
    return {
      k: K_ANON_KLUB, anggota_klub: tekanAngka(cacah.results[0].n, K_ANON_KLUB),
      sel: sel.results.map((x, i) => (h.sel[i].tampil ? { prov: x.prov, tahun_mulai: x.tahun_mulai, pembeli: x.n, mwh_tahun: x.mwh, tekan: false } : { prov: x.prov, tahun_mulai: x.tahun_mulai, pembeli: null, mwh_tahun: null, tekan: true })),
      // total (pembeli unik lintas sel dan MWh) hanya bila supresi sel aman; selain itu disembunyikan supaya selisih tidak membuka sel.
      total: h.totalTampil ? { pembeli: tot.results[0].n, mwh_tahun: h.total } : null,
      anggota: nama.results.map((x) => x.organisasi_id),
    };
  });
}

export async function klubAntrean(env, akun, status = "menunggu") {
  gDaftar(akun, "klub_anggota", "ubah");
  if (!["menunggu", "aktif", "ditolak", "keluar"].includes(status)) throw salah("status tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT k.id, k.organisasi_id, a.nama AS pendaftar, k.status, k.tampil_nama, k.syarat_versi, k.alasan, k.dibuat, k.diputus_pada
     FROM klub_anggota k JOIN akun a ON a.id = k.akun_id WHERE k.status = ? ORDER BY k.id DESC LIMIT 200`).bind(status).all()).results.map((x) => ({ ...x, tampil_nama: !!x.tampil_nama })));
}

// aksi: setujui (menunggu -> aktif) | tolak (menunggu -> ditolak, alasan wajib) | cabut (aktif -> keluar, alasan opsional). { ubah } 0 = status tidak cocok (rute 409).
export async function klubPutus(env, akun, id, aksi, d = {}) {
  gDaftar(akun, "klub_anggota", "ubah");
  if (!RE_ID.test(String(id)) || !["setujui", "tolak", "cabut"].includes(aksi)) throw salah("aksi tidak sah");
  const alasan = typeof d.alasan === "string" && d.alasan.trim() ? d.alasan.trim() : null;
  if (alasan !== null && (alasan.length < 3 || alasan.length > 500)) throw salah("alasan 3 sampai 500 karakter");
  if (aksi === "tolak" && alasan === null) throw salah("alasan wajib");
  const dasar = "diputus_oleh = ?, diputus_pada = unixepoch()";
  const [sql, bind] = aksi === "setujui" ? [`UPDATE klub_anggota SET status = 'aktif', ${dasar} WHERE id = ? AND status = 'menunggu'`, [akun.id, Number(id)]]
    : aksi === "tolak" ? [`UPDATE klub_anggota SET status = 'ditolak', alasan = ?, ${dasar} WHERE id = ? AND status = 'menunggu'`, [alasan, akun.id, Number(id)]]
    : [`UPDATE klub_anggota SET status = 'keluar', alasan = ?, ${dasar} WHERE id = ? AND status = 'aktif'`, [alasan, akun.id, Number(id)]];
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([env.DB.prepare(sql).bind(...bind), jejakOrgA(env, akun, aksi === "cabut" ? "cabut" : "tinjau", "klub_anggota", id, `klub ${aksi}`)]);
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}
