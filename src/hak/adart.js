// src/hak/adart.js: pintu D1 untuk AD/ART, catatan pasal, dan kewajiban organisasi (0082). Rute di src/adart.js.
// Akun biasa hanya versi yang berlaku. Versi draf atau lama, catatan pasal, dan kewajiban hanya untuk pengurus, admin, super.
import { gerbangAdm, gerbangMasuk, jejakAdm, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { muatanUnitBaru } from "./unit.js";

const DALAM = ["pengurus", "admin", "super"];
const dalam = (akun) => { gerbangMasuk(akun); return DALAM.includes(akun.peran); };
const catatanUrai = (r) => ({ ...r, pasal: JSON.parse(r.pasal) });
const kwUrai = (r) => ({ ...r, aturan: JSON.parse(r.aturan) });

export async function adartBaca(env, akun, versiId = null) {
  const penuh = dalam(akun);
  return tanpaTabel(async () => {
    const versi = (await env.DB.prepare(`SELECT id, judul, tahun, status, keterangan FROM adart_versi ${penuh ? "" : "WHERE status = 'berlaku'"} ORDER BY status = 'berlaku' DESC, id DESC`).all()).results;
    const v = versiId ? versi.find((x) => x.id === versiId) : versi[0];
    if (!v) return { versi, aktif: null, pasal: [], catatan: [] };
    const pasal = (await env.DB.prepare("SELECT id, bagian, bab, pasal, judul, isi, urut FROM adart_pasal WHERE versi_id = ? ORDER BY bagian, urut, pasal").bind(v.id).all()).results;
    const catatan = penuh ? (await env.DB.prepare("SELECT id, judul, uraian, pasal, status, putusan FROM adart_catatan WHERE versi_id = ? ORDER BY status DESC, id").bind(v.id).all()).results.map(catatanUrai) : [];
    return { versi, aktif: v.id, pasal, catatan };
  });
}
export async function kewajibanDaftar(env, akun) {
  if (!dalam(akun)) throw tolak("kewajiban: hanya pengurus dan admin");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, kode, judul, dasar, aturan, tanggal, selesai, status, bukti FROM kewajiban ORDER BY tanggal IS NULL, tanggal, id LIMIT 500").all()).results.map(kwUrai));
}

const TABEL = {
  versi: ["adart_versi", ["judul", "tahun", "status", "keterangan"]],
  pasal: ["adart_pasal", ["versi_id", "bagian", "bab", "pasal", "judul", "isi", "urut"]],
  catatan: ["adart_catatan", ["versi_id", "judul", "uraian", "pasal", "status", "putusan"]],
  kewajiban: ["kewajiban", ["kode", "judul", "dasar", "aturan", "tanggal", "selesai", "status", "bukti"]],
};
const teksJson = (k, v) => (k === "aturan" || (k === "pasal" && Array.isArray(v)) ? JSON.stringify(v) : v);
// id null = baru. d sudah divalidasi rute. { id } | null. Versi yang dijadikan berlaku menurunkan versi berlaku lama.
export async function adartSimpan(env, akun, jenis, id, d) {
  gerbangAdm(akun);
  const [t, boleh] = TABEL[jenis] ?? [];
  const kol = Object.keys(d).filter((k) => boleh?.includes(k));
  if (!kol.length) throw salah("tidak ada perubahan");
  const nilai = kol.map((k) => teksJson(k, d[k]));
  return tanpaTabel(async () => {
    try {
      if (id != null && !(await env.DB.prepare(`SELECT 1 AS x FROM ${t} WHERE id = ?`).bind(id).first())) return null;
      const turun = jenis === "versi" && d.status === "berlaku"
        ? [env.DB.prepare("UPDATE adart_versi SET status = 'lama', diubah = unixepoch() WHERE status = 'berlaku' AND id IS NOT ?").bind(id)] : [];
      const tulis = id == null
        ? env.DB.prepare(`INSERT INTO ${t} (${kol.join(", ")}, diubah) VALUES (${kol.map(() => "?").join(", ")}, unixepoch())`).bind(...nilai)
        : env.DB.prepare(`UPDATE ${t} SET ${kol.map((k) => k + " = ?").join(", ")}, diubah = unixepoch() WHERE id = ?`).bind(...nilai, id);
      const r = await env.DB.batch([...turun, tulis, jejakAdm(env, akun, id == null ? "tambah" : "ubah", t, id ?? "baru", "kolom: " + kol.join(", "))]);
      return { id: id ?? r[turun.length].meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
// Pasal hanya boleh dihapus selama versinya masih draf.
export async function adartPasalHapus(env, akun, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT v.status FROM adart_pasal p JOIN adart_versi v ON v.id = p.versi_id WHERE p.id = ?").bind(id).first();
    if (!r) return false;
    if (r.status !== "draf") throw mk("konflik", 409, "pasal versi yang sudah dipakai tidak dihapus");
    await env.DB.batch([env.DB.prepare("DELETE FROM adart_pasal WHERE id = ?").bind(id), jejakAdm(env, akun, "hapus", "adart_pasal", id, "hapus pasal draf")]);
    return true;
  });
}

/* ---------- muatan ---------- */
const sisip = (env, t, kol, baris, muatan) => env.DB.prepare(`INSERT INTO ${t} (${kol.join(", ")}, muatan_id) SELECT ${kol.map((k) => `json_extract(value, '$.${k}')`).join(", ")}, ?2 FROM json_each(?1)`).bind(JSON.stringify(baris), muatan);
async function muat(env, akun, jenis, m, jumlah, susun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const id = await muatanUnitBaru(env, akun, jenis, m, jumlah);
      await env.DB.batch([...susun(id), jejakAdm(env, akun, "tambah", "muatan", id, `muat ${jenis}, ${jumlah} baris`)]);
      return id;
    } catch (e) { throw terjemah(e); }
  });
}
// Naskah baru selalu satu versi draf beserta pasalnya.
export const adartMuat = (env, akun, m, versi, baris) => muat(env, akun, "adart", m, baris.length, (id) => [
  env.DB.prepare("INSERT INTO adart_versi (judul, tahun, keterangan, muatan_id) VALUES (?, ?, ?, ?)").bind(versi.judul, versi.tahun, versi.keterangan, id),
  env.DB.prepare(`INSERT INTO adart_pasal (versi_id, bagian, bab, pasal, judul, isi, urut, muatan_id)
    SELECT (SELECT id FROM adart_versi WHERE muatan_id = ?2), ${["bagian", "bab", "pasal", "judul", "isi", "urut"].map((k) => `json_extract(value, '$.${k}')`).join(", ")}, ?2 FROM json_each(?1)`).bind(JSON.stringify(baris), id),
]);
export const catatanMuat = (env, akun, m, baris) => muat(env, akun, "catatan", m, baris.length, (id) => [sisip(env, "adart_catatan", ["versi_id", "judul", "uraian", "pasal"], baris, id)]);
export const kewajibanMuat = (env, akun, m, baris) => muat(env, akun, "kewajiban", m, baris.length, (id) => [sisip(env, "kewajiban", ["kode", "judul", "dasar", "aturan", "tanggal", "selesai", "bukti"], baris.map((b) => ({ ...b, aturan: JSON.stringify(b.aturan) })), id)]);
// Kunci yang sudah ada, untuk pratinjau dan penautan pasal.
export async function adartRujukan(env, akun, versiId) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [v, p, c] = await env.DB.batch([
      env.DB.prepare("SELECT 1 AS x FROM adart_versi WHERE id = ?").bind(versiId),
      env.DB.prepare("SELECT id, bagian, pasal FROM adart_pasal WHERE versi_id = ?").bind(versiId),
      env.DB.prepare("SELECT judul FROM adart_catatan WHERE versi_id = ?").bind(versiId),
    ]);
    return { ada: v.results.length > 0, pasal: p.results, catatan: c.results };
  });
}
export const ADART_BATAL = {
  adart: [["adart_pasal", "AND EXISTS (SELECT 1 FROM adart_versi v WHERE v.id = versi_id AND v.status = 'draf')"],
    ["adart_versi", "AND status = 'draf' AND NOT EXISTS (SELECT 1 FROM adart_pasal p WHERE p.versi_id = adart_versi.id) AND NOT EXISTS (SELECT 1 FROM adart_catatan c WHERE c.versi_id = adart_versi.id)"]],
  catatan: [["adart_catatan"]],
  kewajiban: [["kewajiban"]],
};
