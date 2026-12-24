// src/hak/klaim.js: fungsi domain klaim di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { HALAMAN_ADM, RE_ID, gerbangAdm, gerbangMasuk, kini, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { JENIS_AJUAN, RE_ID_ORG, TABEL_ORG } from "./ikuti.js";
import { orgBerhak } from "./org.js";
import orangAlias from "../../public/data/orang_alias.json" with { type: "json" };
import { privasiPenuh, uraiP } from "./profil.js";

// Portal ---------------------------------------------------------------------------------------------------------------------------
export async function orgTerhubung(env, akun, organisasiId) {
  gerbangMasuk(akun);
  return tanpaTabel(() => orgBerhak(env, akun.id, organisasiId)); // klaim setuju ATAU anggota aktif pemilik/pengelola (0045)
}

export async function orgSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [k, a] = await env.DB.batch([
      env.DB.prepare("SELECT id, organisasi_id, jabatan, status, catatan_admin, dibuat, diputus_pada FROM org_klaim WHERE akun_id = ? ORDER BY id DESC LIMIT 50").bind(akun.id),
      env.DB.prepare("SELECT id, organisasi_id, jenis, proyek_id, isi, bukti_url, status, catatan_admin, dibuat, diputus_pada FROM org_ajuan WHERE akun_id = ? ORDER BY id DESC LIMIT 50").bind(akun.id),
    ]);
    return { klaim: k.results, ajuan: a.results.map((x) => ({ ...x, isi: uraiP(x.isi, {}) })) };
  });
}

export const jejakOrg = (env, akun, tabel, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', ?, CAST(last_insert_rowid() AS TEXT), ?)")
    .bind(akun.id, akun.peran, tabel, JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }));

export async function orgKlaimBaru(env, akun, { organisasiId, jabatan = null, bukti = null }) {
  gerbangMasuk(akun);
  if (!RE_ID_ORG.test(String(organisasiId))) throw salah("organisasi tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO org_klaim (akun_id, organisasi_id, jabatan, bukti_url) VALUES (?, ?, ?, ?)").bind(akun.id, organisasiId, jabatan, bukti),
        jejakOrg(env, akun, "org_klaim", "klaim organisasi " + organisasiId),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

// Hanya akun dengan klaim 'setuju' pada organisasi itu. isi = objek hasil validasi rute (tanpa data pribadi).
export async function orgAjuanBaru(env, akun, { organisasiId, jenis, proyekId = null, isi, bukti }) {
  gerbangMasuk(akun);
  if (!RE_ID_ORG.test(String(organisasiId)) || !JENIS_AJUAN.includes(jenis) || (proyekId !== null && !RE_ID_ORG.test(String(proyekId)))) throw salah("ajuan tidak sah");
  return tanpaTabel(async () => {
    if (!(await orgTerhubung(env, akun, organisasiId))) throw tolak("portal: akun belum terhubung ke organisasi ini");
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO org_ajuan (akun_id, organisasi_id, jenis, proyek_id, isi, bukti_url) VALUES (?, ?, ?, ?, ?, ?)").bind(akun.id, organisasiId, jenis, proyekId, JSON.stringify(isi), bukti),
        jejakOrg(env, akun, "org_ajuan", `ajuan ${jenis} ${organisasiId}`),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

export async function orgAntrean(env, akun, tipe, status, hal = 1) {
  gerbangAdm(akun);
  const tabel = TABEL_ORG[tipe];
  if (!tabel || !["baru", "setuju", "tolak"].includes(status)) throw salah("antrean tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  const kolom = tipe === "orang" ? "t.orang_id, t.bukti_url, a.surel AS pengaju_surel" : tipe === "klaim" ? "t.organisasi_id, t.jabatan, t.bukti_url" : tipe === "wilayah" ? "t.kode_prov AS organisasi_id, t.kode_prov, t.jenis, t.isi, t.bukti_url, t.berkas, t.persetujuan_foto" : "t.organisasi_id, t.jenis, t.proyek_id, t.isi, t.bukti_url";
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT t.id, ${kolom}, t.status, t.catatan_admin, t.dibuat, t.diputus_pada, a.nama AS pengaju FROM ${tabel} t LEFT JOIN akun a ON a.id = t.akun_id WHERE t.status = ? ORDER BY t.id DESC LIMIT ? OFFSET ?`)
        .bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM ${tabel} WHERE status = ?`).bind(status),
    ]);
    return { baris: b.results.map((x) => (x.isi ? { ...x, isi: uraiP(x.isi, {}), ...(x.berkas ? { berkas: uraiP(x.berkas, null) } : {}) } : x)), total: c.results[0].n };
  });
}

// Putus sekali (UPDATE hanya bila masih 'baru'); jejak hanya bila UPDATE mengubah baris.
export async function orgPutus(env, akun, tipe, id, aksi, catatan) {
  gerbangAdm(akun);
  const tabel = TABEL_ORG[tipe];
  if (!tabel || !["setuju", "tolak"].includes(aksi) || !RE_ID.test(String(id))) throw salah("putusan tidak sah");
  return tanpaTabel(async () => {
    // Semua tipe (termasuk super): penyetuju tidak boleh pemilik baris itu (KPV 1 butir 10). Baris tak ada = lanjut, UPDATE tak mengubah apa pun. Tolak oleh pemilik tetap boleh.
    if (aksi === "setuju") {
      const k = await env.DB.prepare(`SELECT akun_id FROM ${tabel} WHERE id = ?`).bind(Number(id)).first();
      if (k && k.akun_id === akun.id) throw tolak(`${tipe}: tidak boleh menyetujui milik sendiri`);
    }
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare(`UPDATE ${tabel} SET status = ?, catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'baru'`).bind(aksi, catatan ?? null, kini(), akun.id, Number(id)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', ?, ?, ? WHERE changes() > 0")
          .bind(akun.id, akun.peran, tabel, String(id), JSON.stringify({ ringkas: `${tipe} ${aksi}` })),
        // 0045: klaim organisasi yang BARU disetujui menjadi pemilik aktif; changes() > 0 = UPDATE di atas benar mengubah baris (putus ulang atas klaim lama tidak menghidupkan pemilik yang dicabut)
        ...(tipe === "klaim" && aksi === "setuju" ? [env.DB.prepare("INSERT OR IGNORE INTO org_anggota (organisasi_id, akun_id, peran_org, status) SELECT organisasi_id, akun_id, 'pemilik', 'aktif' FROM org_klaim WHERE id = ? AND status = 'setuju' AND changes() > 0").bind(Number(id))] : []),
      ]);
      return { ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

/* ========================= Klaim orang (0037, K19b): profil akun jadi lapisan di atas data panen ========================= */
// Orang ganda yang digabung: klaim lama masih menyimpan id lama. idBaru = id yang berlaku; idSetara = id itu beserta semua id lamanya.
const idBaru = (id) => orangAlias.alias[id] || id;
export const idSetara = (id) => JSON.stringify([idBaru(id), ...Object.keys(orangAlias.alias).filter((k) => orangAlias.alias[k] === idBaru(id))]);

export async function orangSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const k = await env.DB.prepare("SELECT id, orang_id, bukti_url, status, catatan_admin, dibuat, diputus_pada FROM orang_klaim WHERE akun_id = ? ORDER BY id DESC LIMIT 1").bind(akun.id).first();
    return { klaim: k ? { ...k, orang_id: idBaru(k.orang_id) } : null };
  });
}

export async function orangKlaimBaru(env, akun, { orangId, bukti = null }) {
  gerbangMasuk(akun);
  if (!RE_ID_ORG.test(String(orangId))) throw salah("orang tidak sah");
  const id = idBaru(orangId);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO orang_klaim (akun_id, orang_id, bukti_url) VALUES (?, ?, ?)").bind(akun.id, id, bukti),
        jejakOrg(env, akun, "orang_klaim", "klaim orang " + id),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

// Admin/super membatalkan klaim yang sudah disetujui (jadi 'tolak', catatan wajib dari rute). { ubah: 0 } bila bukan 'setuju'.
export async function orangCabut(env, akun, id, catatan) {
  gerbangAdm(akun);
  if (!RE_ID.test(String(id))) throw salah("putusan tidak sah");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE orang_klaim SET status = 'tolak', catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'setuju'").bind(catatan ?? null, kini(), akun.id, Number(id)),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'orang_klaim', ?, ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "cabut klaim orang" })),
    ]);
    return { ubah: u.meta.changes };
  });
}

// Lapisan profil klaim setuju untuk direktori. Tiap bagian ikut hanya bila privasi pemiliknya 'semua' (admin pun tidak diistimewakan: direktori seragam).
// Telepon dan surel tidak pernah ikut. Nilai kosong dibuang. Dua query tetap (klaim+profil, riwayat), bukan per akun.
export async function orangRevisi(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [k, r] = await env.DB.batch([
      env.DB.prepare(
        "SELECT c.orang_id, c.akun_id, a.nama, p.diubah, p.gelar, p.jabatan, p.instansi, p.organisasi_id, p.kota, p.kode_prov, p.bio, p.keahlian, p.tautan, p.foto_kunci, p.privasi " +
        "FROM orang_klaim c JOIN akun a ON a.id = c.akun_id AND a.status = 'aktif' LEFT JOIN profil p ON p.akun_id = c.akun_id WHERE c.status = 'setuju' ORDER BY c.id"),
      env.DB.prepare(
        "SELECT r.akun_id, r.jenis, r.isi FROM profil_riwayat r WHERE r.akun_id IN (SELECT c.akun_id FROM orang_klaim c JOIN akun a ON a.id = c.akun_id AND a.status = 'aktif' WHERE c.status = 'setuju') ORDER BY r.akun_id, r.jenis, r.urut, r.id"),
    ]);
    const riw = new Map();
    for (const x of r.results) {
      const m = riw.get(x.akun_id) ?? riw.set(x.akun_id, {}).get(x.akun_id);
      (m[x.jenis] ??= []).push(uraiP(x.isi, {}));
    }
    const baris = k.results.map((x) => {
      const pv = privasiPenuh(x.privasi), o = { orang_id: idBaru(x.orang_id), akun_id: x.akun_id, nama: x.nama };
      const taruh = (kunci, v) => { if (v != null && v !== "" && !(Array.isArray(v) && !v.length) && !(typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length)) o[kunci] = v; };
      if (x.diubah != null) taruh("diubah", x.diubah);
      if (pv.pekerjaan === "semua") for (const c of ["gelar", "jabatan", "instansi", "organisasi_id"]) taruh(c, x[c]);
      if (pv.lokasi === "semua") for (const c of ["kota", "kode_prov"]) taruh(c, x[c]);
      if (pv.bio === "semua") taruh("bio", x.bio);
      if (pv.keahlian === "semua") taruh("keahlian", uraiP(x.keahlian, []));
      if (pv.tautan === "semua") taruh("tautan", uraiP(x.tautan, {}));
      if (pv.foto === "semua" && x.foto_kunci) taruh("foto", x.diubah);
      if (pv.riwayat === "semua") taruh("riwayat", riw.get(x.akun_id));
      return o;
    });
    return { baris };
  });
}

// Lapisan "diperbarui oleh lembaga": ajuan yang disetujui untuk satu organisasi (jenis='organisasi') atau satu proyek (jenis='proyek', hanya status proyek).
export async function orgTerbit(env, akun, jenis, id) {
  gerbangMasuk(akun);
  if (!["organisasi", "proyek"].includes(jenis) || !RE_ID_ORG.test(String(id))) throw salah("terbit tidak sah");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(
      "SELECT id, organisasi_id, jenis, proyek_id, isi, bukti_url, diputus_pada AS tanggal FROM org_ajuan WHERE status = 'setuju' AND " +
      (jenis === "organisasi" ? "organisasi_id = ?" : "jenis = 'proyek_status' AND proyek_id = ?") + " ORDER BY diputus_pada DESC, id DESC LIMIT 100").bind(id).all();
    return r.results.map((x) => ({ ...x, isi: uraiP(x.isi, {}) }));
  });
}
