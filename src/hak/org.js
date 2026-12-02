// src/hak/org.js: fungsi domain org di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { ADM_HAK, RE_ID, gDaftar, gerbangMasuk, kini, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { RE_ID_ORG } from "./ikuti.js";

/* ========================= Gelombang 4, fitur 65 (migrasi 0045): akun perusahaan multi-pengguna ========================= */
// Hak organisasi = org_klaim 'setuju' UNION org_anggota aktif berperan pemilik atau pengelola (G-8: SATU titik; foto, dana, lencana, ajuan, lowongan, klub mengikuti).
// Tidak ada pewarisan tier (Q-01 bawaan): yang didapat pengguna tambahan hanya hak organisasi. Identitas anggota ke klien = id keanggotaan (org_anggota.id), BUKAN akun_id,
// dan surel tidak pernah dikembalikan (undangan hanya menyimpan hash). Tiap tulis = batch([tulis, jejak]).
export const PERWAKILAN = { pelajar: 1, individu: 1, ngo: 2, usaha_kecil: 5, usaha_besar: 5, utama: 20 }; // diselaraskan dengan public/data/keanggotaan.json oleh tests/skema-0045.test.mjs
export const PERAN_ORG = ["pemilik", "pengelola", "anggota"];
export const MASA_UNDANGAN = 72 * 3600;
// Klaim setuju yang SUDAH punya baris keanggotaan (dari migrasi atau persetujuan) tidak lagi menjadi sumber hak sendiri: dicabut atau keluar harus benar-benar kehilangan hak.
// Klaim tanpa baris sama sekali = jaring pengaman data lama.
export const ORG_HAK_SQL = "SELECT k.organisasi_id FROM org_klaim k WHERE k.akun_id = ? AND k.status = 'setuju' AND NOT EXISTS (SELECT 1 FROM org_anggota x WHERE x.organisasi_id = k.organisasi_id AND x.akun_id = k.akun_id) UNION SELECT organisasi_id FROM org_anggota WHERE akun_id = ? AND status = 'aktif' AND peran_org IN ('pemilik','pengelola')";
export const orgBerhak = async (env, akunId, oid) => !!(await env.DB.prepare(`SELECT 1 AS x FROM (${ORG_HAK_SQL}) WHERE organisasi_id = ?`).bind(akunId, akunId, oid).first());
export const sahOid = (oid) => { if (!RE_ID_ORG.test(String(oid))) throw salah("organisasi tidak sah"); };
export const jejakOrgA = (env, akun, aksi, tabel, barisId, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ?, ? WHERE changes() > 0")
    .bind(akun.id, akun.peran, aksi, tabel, String(barisId).slice(0, 80), JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }));

// Peran organisasi akun ini: pemilik | pengelola | anggota | null. Klaim setuju tanpa baris org_anggota dihitung pemilik (jaring pengaman; trigger 0045 biasanya sudah membuatnya).
export async function orgPeran(env, akun, oid) {
  if (!akun) throw tolak("belum masuk");
  sahOid(oid);
  return tanpaTabel(async () => {
    const m = await env.DB.prepare("SELECT peran_org FROM org_anggota WHERE organisasi_id = ? AND akun_id = ? AND status = 'aktif'").bind(oid, akun.id).first();
    if (m) return m.peran_org;
    if (await env.DB.prepare("SELECT 1 AS x FROM org_anggota WHERE organisasi_id = ? AND akun_id = ?").bind(oid, akun.id).first()) return null; // punya riwayat keanggotaan tetapi tidak aktif (dicabut, keluar, tertahan)
    return (await env.DB.prepare("SELECT 1 AS x FROM org_klaim WHERE akun_id = ? AND organisasi_id = ? AND status = 'setuju'").bind(akun.id, oid).first()) ? "pemilik" : null;
  });
}

// Kursi efektif (ALGORITMA 7): perwakilan(kategori) hanya bila admin mengisi kategori DAN salah satu pemilik punya KTA aktif; selain itu 1.
async function orgKursi(env, oid) {
  const [atur, terpakai, buka, kta] = await env.DB.batch([
    env.DB.prepare("SELECT kategori, kursi FROM org_atur WHERE organisasi_id = ?").bind(oid),
    env.DB.prepare("SELECT COUNT(*) AS n FROM org_anggota WHERE organisasi_id = ? AND status = 'aktif'").bind(oid),
    env.DB.prepare("SELECT COUNT(*) AS n FROM org_undangan WHERE organisasi_id = ? AND status = 'terbuka' AND kedaluwarsa > unixepoch()").bind(oid),
    env.DB.prepare("SELECT 1 AS x FROM kta k JOIN org_anggota m ON m.akun_id = k.akun_id WHERE m.organisasi_id = ? AND m.status = 'aktif' AND m.peran_org = 'pemilik' AND k.status = 'aktif' AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= date('now')) LIMIT 1").bind(oid),
  ]);
  const kategori = atur.results[0]?.kategori ?? null;
  const batas = atur.results[0]?.kursi ?? 1;
  return { kategori, efektif: kategori && kta.results.length ? Math.min(batas, PERWAKILAN[kategori] ?? 1) : 1, terpakai: terpakai.results[0].n, undangan_terbuka: buka.results[0].n };
}

// Daftar organisasi milik akun ini (aktif atau tertahan), dengan peran dan kursi.
export async function orgSayaDaftar(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const baris = (await env.DB.prepare("SELECT organisasi_id, peran_org, status FROM org_anggota WHERE akun_id = ? AND status IN ('aktif','tertahan') ORDER BY organisasi_id LIMIT 50").bind(akun.id).all()).results;
    const hasil = [];
    for (const b of baris) {
      const k = await orgKursi(env, b.organisasi_id);
      hasil.push({ organisasi_id: b.organisasi_id, peran_org: b.peran_org, status: b.status, kursi: { efektif: k.efektif, terpakai: k.terpakai } });
    }
    return hasil;
  });
}

// Tim satu organisasi. pemilik/pengelola/admin/super: lengkap (peran, status, undangan terbuka); anggota: hanya nama. Selain itu 403 (seragam, bukan 404).
export async function orgDaftar(env, akun, oid) {
  gDaftar(akun, "org_anggota", "baca");
  sahOid(oid);
  return tanpaTabel(async () => {
    const staf = ADM_HAK.includes(akun.peran);
    const peran = staf ? "admin" : await orgPeran(env, akun, oid);
    if (!peran) throw tolak("organisasi: bukan anggota organisasi ini");
    const lengkap = peran !== "anggota";
    const [m, u] = await env.DB.batch([
      env.DB.prepare("SELECT o.id, a.nama, o.peran_org, o.status, o.dibuat, (o.akun_id = ?) AS saya FROM org_anggota o JOIN akun a ON a.id = o.akun_id WHERE o.organisasi_id = ? AND o.status IN ('aktif','tertahan') ORDER BY CASE o.peran_org WHEN 'pemilik' THEN 0 WHEN 'pengelola' THEN 1 ELSE 2 END, o.id LIMIT 200").bind(akun.id, oid),
      env.DB.prepare("SELECT id, peran_org, dibuat, kedaluwarsa FROM org_undangan WHERE organisasi_id = ? AND status = 'terbuka' AND kedaluwarsa > unixepoch() ORDER BY id DESC LIMIT 100").bind(oid),
    ]);
    const kursi = await orgKursi(env, oid);
    return {
      organisasi_id: oid, peran_saya: peran === "admin" ? null : peran, lengkap,
      kursi: { efektif: kursi.efektif, terpakai: kursi.terpakai, kategori: kursi.kategori },
      // Anggota biasa hanya melihat nama; id keanggotaan hanya untuk barisnya sendiri (tombol Keluar, kontrak layar 6d), bukan id anggota lain.
      pengguna: m.results.map((x) => (lengkap ? { id: x.id, nama: x.nama, peran_org: x.peran_org, status: x.status, dibuat: x.dibuat, saya: !!x.saya } : x.saya ? { id: x.id, nama: x.nama, saya: true } : { nama: x.nama, saya: false })),
      undangan: lengkap ? u.results : [],
    };
  });
}

// Undangan: d = { surelHash, tokenHash, peran } dihitung rute (surel mentah tidak sampai ke sini). Pemilik mengundang pengelola atau anggota; pengelola hanya anggota.
// Hasil { id } | { penuh: true }. Kursi menghitung anggota aktif + undangan terbuka (tempat dipesan).
export async function orgUndang(env, akun, oid, d, kini_ = kini()) {
  gDaftar(akun, "org_undangan", "tambah");
  sahOid(oid);
  if (!["pengelola", "anggota"].includes(d?.peran) || !/^[0-9a-f]{64}$/.test(d?.surelHash ?? "") || !/^[0-9a-f]{64}$/.test(d?.tokenHash ?? "")) throw salah("undangan tidak sah");
  return tanpaTabel(async () => {
    const peran = await orgPeran(env, akun, oid);
    if (!peran || peran === "anggota") throw tolak("organisasi: hanya pemilik atau pengelola yang mengundang");
    if (peran === "pengelola" && d.peran !== "anggota") throw tolak("organisasi: pengelola hanya mengundang anggota");
    const k = await orgKursi(env, oid);
    if (k.terpakai + k.undangan_terbuka >= k.efektif) return { penuh: true, batas: k.efektif };
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO org_undangan (organisasi_id, surel_hash, peran_org, token_hash, dibuat_oleh, dibuat, kedaluwarsa) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(oid, d.surelHash, d.peran, d.tokenHash, akun.id, kini_, kini_ + MASA_UNDANGAN),
        jejakOrgA(env, akun, "tambah", "org_undangan", oid, `undang ${d.peran}`),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

// Batalkan undangan terbuka milik organisasi ini (pemilik atau pengelola). { ubah }.
export async function orgBatalUndangan(env, akun, oid, id) {
  gDaftar(akun, "org_undangan", "ubah");
  sahOid(oid);
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    const peran = await orgPeran(env, akun, oid);
    if (!peran || peran === "anggota") throw tolak("organisasi: hanya pemilik atau pengelola");
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE org_undangan SET status = 'dibatalkan' WHERE id = ? AND organisasi_id = ? AND status = 'terbuka'").bind(Number(id), oid),
      jejakOrgA(env, akun, "cabut", "org_undangan", id, "batalkan undangan"),
    ]);
    return { ubah: r.meta.changes };
  });
}

// Terima undangan: token dan surel akun sudah di-hash rute. Semua kegagalan (token salah, kedaluwarsa, surel beda, sudah dipakai) = { ok: false } seragam (tidak membocorkan akun).
// Hasil { ok: true, organisasi_id, peran_org } | { ok: false } | { penuh: true }.
export async function orgTerima(env, akun, { tokenHash, surelHash }, kini_ = kini()) {
  gDaftar(akun, "org_anggota", "tambah");
  if (!/^[0-9a-f]{64}$/.test(tokenHash ?? "") || !/^[0-9a-f]{64}$/.test(surelHash ?? "")) return { ok: false };
  return tanpaTabel(async () => {
    const u = await env.DB.prepare("SELECT id, organisasi_id, peran_org, dibuat_oleh FROM org_undangan WHERE token_hash = ? AND surel_hash = ? AND status = 'terbuka' AND kedaluwarsa > ?").bind(tokenHash, surelHash, kini_).first();
    if (!u) return { ok: false };
    // pengundang harus MASIH pemilik atau pengelola aktif (dicabut atau diturunkan = undangannya mati, galat seragam 404)
    if (u.dibuat_oleh == null || !(await orgBerhak(env, u.dibuat_oleh, u.organisasi_id))) return { ok: false };
    try {
      const [p] = await env.DB.batch([
        env.DB.prepare("UPDATE org_undangan SET status = 'diterima', diterima_oleh = ? WHERE id = ? AND status = 'terbuka'").bind(akun.id, u.id),
        env.DB.prepare("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org, status, diundang_oleh, dibuat, diubah) SELECT ?, ?, ?, 'aktif', ?, ?, ? WHERE changes() > 0").bind(u.organisasi_id, akun.id, u.peran_org, u.dibuat_oleh, kini_, kini_),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'gabung', 'org_anggota', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, u.organisasi_id, JSON.stringify({ ringkas: `terima undangan sebagai ${u.peran_org}` })),
      ]);
      if (!p.meta.changes) return { ok: false };
      return { ok: true, organisasi_id: u.organisasi_id, peran_org: u.peran_org };
    } catch (e) {
      const m = String(e?.message) + String(e?.cause?.message);
      if (/kursi/i.test(m)) return { penuh: true };
      if (/UNIQUE/i.test(m)) return { ok: false }; // sudah anggota hidup
      throw terjemah(e);
    }
  });
}

// Satu pintu untuk perubahan keanggotaan. Hasil { ubah }; bukan pemilik/pengelola/diri = 403; baris tak ada = 404.
async function orgBarisTarget(env, oid, memId) {
  if (!RE_ID.test(String(memId))) throw salah("id tidak sah");
  const t = await env.DB.prepare("SELECT id, akun_id, peran_org, status FROM org_anggota WHERE id = ? AND organisasi_id = ?").bind(Number(memId), oid).first();
  if (!t || !["aktif", "tertahan"].includes(t.status)) throw mk("tidak_ditemukan", 404, "anggota organisasi tidak ada");
  return t;
}

// Ubah peran (hanya pemilik): pengelola <-> anggota. 'pemilik' hanya lewat orgPindahPemilik. Trigger menjaga pemilik terakhir.
export async function orgUbahPeran(env, akun, oid, memId, peranBaru) {
  gDaftar(akun, "org_anggota", "ubah");
  sahOid(oid);
  if (!["pengelola", "anggota"].includes(peranBaru)) throw salah("peran tidak sah");
  return tanpaTabel(async () => {
    if ((await orgPeran(env, akun, oid)) !== "pemilik") throw tolak("organisasi: hanya pemilik yang mengubah peran");
    const t = await orgBarisTarget(env, oid, memId);
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("UPDATE org_anggota SET peran_org = ?, diubah = unixepoch() WHERE id = ? AND organisasi_id = ? AND status IN ('aktif','tertahan')").bind(peranBaru, t.id, oid),
        jejakOrgA(env, akun, "ubah", "org_anggota", t.id, `peran ${t.peran_org} menjadi ${peranBaru}`),
        // turun menjadi anggota = tidak berhak mengundang lagi: undangan terbukanya dibatalkan
        env.DB.prepare("UPDATE org_undangan SET status = 'dibatalkan' WHERE organisasi_id = ? AND dibuat_oleh = ? AND status = 'terbuka' AND EXISTS (SELECT 1 FROM org_anggota WHERE id = ? AND peran_org = 'anggota')").bind(oid, t.akun_id, t.id),
      ]);
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Cabut anggota lain, atau keluar sendiri (memId = keanggotaan sendiri). pemilik mencabut siapa pun; pengelola hanya anggota; admin dan super siapa pun (tercatat).
export async function orgCabut(env, akun, oid, memId) {
  gDaftar(akun, "org_anggota", "ubah");
  sahOid(oid);
  return tanpaTabel(async () => {
    const t = await orgBarisTarget(env, oid, memId);
    const sendiri = t.akun_id === akun.id;
    if (!sendiri && !ADM_HAK.includes(akun.peran)) {
      const peran = await orgPeran(env, akun, oid);
      if (peran !== "pemilik" && !(peran === "pengelola" && t.peran_org === "anggota")) throw tolak("organisasi: tidak berhak mencabut anggota ini");
    }
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("UPDATE org_anggota SET status = ?, selesai_pada = unixepoch(), diubah = unixepoch() WHERE id = ? AND organisasi_id = ? AND status IN ('aktif','tertahan')").bind(sendiri ? "keluar" : "dicabut", t.id, oid),
        jejakOrgA(env, akun, "cabut", "org_anggota", t.id, sendiri ? "keluar sendiri" : `cabut ${t.peran_org}`),
        // yang dicabut atau keluar tidak berhak mengundang lagi: undangan terbukanya dibatalkan
        env.DB.prepare("UPDATE org_undangan SET status = 'dibatalkan' WHERE organisasi_id = ? AND dibuat_oleh = ? AND status = 'terbuka' AND EXISTS (SELECT 1 FROM org_anggota WHERE id = ? AND status IN ('dicabut','keluar'))").bind(oid, t.akun_id, t.id),
      ]);
      return { ubah: r.meta.changes, keluar: sendiri };
    } catch (e) { throw terjemah(e); }
  });
}
export const orgKeluar = (env, akun, oid, memId) => orgCabut(env, akun, oid, memId);

// Pindah kepemilikan: target jadi pemilik, pemilik lama jadi pengelola, satu batch (target dulu supaya trigger pemilik terakhir tidak menolak).
export async function orgPindahPemilik(env, akun, oid, memId) {
  gDaftar(akun, "org_anggota", "ubah");
  sahOid(oid);
  return tanpaTabel(async () => {
    if ((await orgPeran(env, akun, oid)) !== "pemilik") throw tolak("organisasi: hanya pemilik yang memindahkan kepemilikan");
    const t = await orgBarisTarget(env, oid, memId);
    if (t.akun_id === akun.id || t.peran_org === "pemilik" || t.status !== "aktif") throw salah("target tidak sah");
    try {
      const [a] = await env.DB.batch([
        env.DB.prepare("UPDATE org_anggota SET peran_org = 'pemilik', diubah = unixepoch() WHERE id = ? AND organisasi_id = ? AND status = 'aktif'").bind(t.id, oid),
        env.DB.prepare("UPDATE org_anggota SET peran_org = 'pengelola', diubah = unixepoch() WHERE organisasi_id = ? AND akun_id = ? AND status = 'aktif' AND peran_org = 'pemilik'").bind(oid, akun.id),
        jejakOrgA(env, akun, "ubah", "org_anggota", t.id, "pindah kepemilikan"),
      ]);
      return { ubah: a.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Admin: organisasi yang dikenal (klaim setuju atau punya anggota), kategori dan kursi. maks 200.
export async function orgAdminDaftar(env, akun) {
  gDaftar(akun, "org_atur", "ubah");
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT o.organisasi_id, t.kategori, COALESCE(t.kursi, 1) AS kursi,
       (SELECT COUNT(*) FROM org_anggota m WHERE m.organisasi_id = o.organisasi_id AND m.status = 'aktif') AS aktif
     FROM (SELECT organisasi_id FROM org_klaim WHERE status = 'setuju' UNION SELECT organisasi_id FROM org_anggota) o
     LEFT JOIN org_atur t ON t.organisasi_id = o.organisasi_id ORDER BY o.organisasi_id LIMIT 200`).all()).results);
}

// Admin mengisi kategori (atau null). Kursi turunan disimpan untuk trigger; bila kursi turun, anggota terbaru melewati batas jadi 'tertahan'; bila naik, yang tertahan terlama aktif lagi.
export async function orgAturKategori(env, akun, oid, kategori) {
  gDaftar(akun, "org_atur", "ubah");
  sahOid(oid);
  if (kategori !== null && !Object.hasOwn(PERWAKILAN, kategori)) throw salah("kategori tidak sah");
  const kursi = kategori ? PERWAKILAN[kategori] : 1;
  return tanpaTabel(async () => {
    const [a, t] = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS n FROM org_anggota WHERE organisasi_id = ? AND status = 'aktif'").bind(oid),
      env.DB.prepare("SELECT COUNT(*) AS n FROM org_anggota WHERE organisasi_id = ? AND status = 'tertahan'").bind(oid),
    ]);
    const lebih = Math.max(0, a.results[0].n - kursi), longgar = Math.max(0, kursi - a.results[0].n);
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO org_atur (organisasi_id, kategori, kursi, diatur_oleh, diubah) VALUES (?, ?, ?, ?, unixepoch()) ON CONFLICT (organisasi_id) DO UPDATE SET kategori = excluded.kategori, kursi = excluded.kursi, diatur_oleh = excluded.diatur_oleh, diubah = unixepoch()").bind(oid, kategori, kursi, akun.id),
        env.DB.prepare("UPDATE org_anggota SET status = 'tertahan', diubah = unixepoch() WHERE id IN (SELECT id FROM org_anggota WHERE organisasi_id = ? AND status = 'aktif' AND peran_org <> 'pemilik' ORDER BY dibuat DESC, id DESC LIMIT ?)").bind(oid, lebih),
        env.DB.prepare("UPDATE org_anggota SET status = 'aktif', diubah = unixepoch() WHERE id IN (SELECT id FROM org_anggota WHERE organisasi_id = ? AND status = 'tertahan' ORDER BY dibuat ASC, id ASC LIMIT ?)").bind(oid, Math.min(longgar, t.results[0].n)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'ubah', 'org_atur', ?, ?)").bind(akun.id, akun.peran, oid, JSON.stringify({ ringkas: `kategori ${kategori ?? "kosong"}, kursi ${kursi}` })),
      ]);
      return { kategori, kursi };
    } catch (e) { throw terjemah(e); }
  });
}
