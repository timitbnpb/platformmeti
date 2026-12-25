// src/hak/wilayah.js: fungsi domain wilayah di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { ADM_HAK, RE_ID, gerbangAdm, gerbangMasuk, jejakAdm, kodeWilayah, kini, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { jejakOrg } from "./klaim.js";
import { uraiP } from "./profil.js";

// METI Wilayah ----------------------------------------------------------------------------------------------------------------------
// Pengurus wilayah = akun yang ditautkan admin ke satu provinsi (tabel wilayah_akun). Hanya provinsinya sendiri yang bisa diajukan.
export const JENIS_WILAYAH = ["sk", "sekretariat", "pengurus", "bidang", "keanggotaan", "kegiatan", "proyek_potensi"];
export async function wilayahKode(env, akun) {
  return kodeWilayah(env, akun); // false = bukan pengurus wilayah
}
export async function wilayahAkunDaftar(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT w.akun_id, w.kode_prov, w.dibuat, a.nama, a.surel FROM wilayah_akun w JOIN akun a ON a.id = w.akun_id ORDER BY w.kode_prov, a.nama LIMIT 500").all()).results);
}
// Tautkan (atau pindahkan) akun aktif ke satu provinsi. akunId atau surel.
export async function wilayahAkunTaut(env, akun, { akunId = null, surel = null, kode }) {
  gerbangAdm(akun);
  if (!/^\d{2}$/.test(String(kode)) || (akunId === null) === (surel === null)) throw salah("tautan tidak sah");
  return tanpaTabel(async () => {
    const a = await (akunId !== null ? env.DB.prepare("SELECT id FROM akun WHERE id = ? AND status = 'aktif'").bind(akunId) : env.DB.prepare("SELECT id FROM akun WHERE surel = ? AND status = 'aktif'").bind(String(surel).trim().toLowerCase())).first();
    if (!a) return { ada: false };
    await env.DB.batch([
      env.DB.prepare("INSERT INTO wilayah_akun (akun_id, kode_prov, oleh) VALUES (?, ?, ?) ON CONFLICT (akun_id) DO UPDATE SET kode_prov = excluded.kode_prov, oleh = excluded.oleh").bind(a.id, kode, akun.id),
      jejakAdm(env, akun, "ubah", "wilayah_akun", a.id, "tautkan pengurus ke provinsi " + kode),
    ]);
    return { ada: true, akun_id: a.id };
  });
}
export async function wilayahAkunLepas(env, akun, akunId) {
  gerbangAdm(akun);
  if (!RE_ID.test(String(akunId))) throw salah("akun tidak sah");
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("DELETE FROM wilayah_akun WHERE akun_id = ?").bind(Number(akunId)),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'hapus', 'wilayah_akun', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(akunId), JSON.stringify({ ringkas: "lepas pengurus wilayah" })),
    ]);
    return { dicabut: r.meta.changes };
  });
}
// isi sudah divalidasi rute. Kode HARUS provinsi tautan akun (bukan dari badan).
export async function wilayahAjuanBaru(env, akun, { kode, jenis, isi, bukti = null, berkas = null, berkasKunci = null, persetujuanFoto = 0, langsung = false }) {
  gerbangMasuk(akun);
  if (!JENIS_WILAYAH.includes(jenis)) throw salah("jenis tidak sah");
  return tanpaTabel(async () => {
    const milik = await kodeWilayah(env, akun);
    if (!milik || milik !== kode) throw tolak("wilayah: akun bukan pengurus provinsi ini");
    // langsung: admin wilayah menerbitkan data provinsinya sendiri (K23). SK tidak pernah langsung, diputus pusat.
    const terbit = langsung && jenis !== "sk";
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO wilayah_ajuan (akun_id, kode_prov, jenis, isi, bukti_url, berkas, berkas_kunci, persetujuan_foto, status, diputus_pada, diputus_oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
          .bind(akun.id, kode, jenis, JSON.stringify(isi), bukti, berkas ? JSON.stringify(berkas) : null, berkasKunci, persetujuanFoto ? 1 : 0, terbit ? "setuju" : "baru", terbit ? kini() : null, terbit ? akun.id : null),
        jejakOrg(env, akun, "wilayah_ajuan", `${terbit ? "terbitkan" : "ajuan"} ${jenis} wilayah ${kode}`),
      ]);
      return { id: r.meta.last_row_id, ada: true, terbit };
    } catch (e) { throw terjemah(e); }
  });
}
// Ajuan provinsi akun sendiri (semua status) untuk layar kelola.
export async function wilayahSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const kode = (await kodeWilayah(env, akun)) || null;
    if (!kode) return { kode: null, ajuan: [] };
    const r = await env.DB.prepare("SELECT id, jenis, isi, bukti_url, berkas, status, catatan_admin, dibuat, diputus_pada FROM wilayah_ajuan WHERE kode_prov = ? ORDER BY id DESC LIMIT 100").bind(kode).all();
    return { kode, ajuan: r.results.map((x) => ({ ...x, isi: uraiP(x.isi, {}), berkas: x.berkas ? uraiP(x.berkas, null) : null })) };
  });
}
// Lapisan publik wilayah (semua akun masuk): hanya yang disetujui.
export async function wilayahTerbit(env, akun, kode) {
  gerbangMasuk(akun);
  if (!/^\d{2}$/.test(String(kode))) throw salah("kode tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, jenis, isi, bukti_url, berkas, persetujuan_foto, diputus_pada AS tanggal FROM wilayah_ajuan WHERE kode_prov = ? AND status = 'setuju' ORDER BY diputus_pada DESC, id DESC LIMIT 200").bind(kode).all())
    .results.map((x) => ({ ...x, isi: uraiP(x.isi, {}), berkas: x.berkas ? uraiP(x.berkas, null) : null })), true);
}
// Kunci R2 sebuah berkas: yang disetujui boleh dilihat akun masuk; yang belum hanya pengurus provinsinya dan admin.
export async function wilayahBerkas(env, akun, id) {
  gerbangMasuk(akun);
  if (!RE_ID.test(String(id))) return { ada: false };
  return tanpaTabel(async () => {
    const x = await env.DB.prepare("SELECT kode_prov, status, berkas, berkas_kunci FROM wilayah_ajuan WHERE id = ? AND berkas_kunci IS NOT NULL").bind(Number(id)).first();
    if (!x) return { ada: false };
    if (x.status !== "setuju" && !ADM_HAK.includes(akun.peran) && (await kodeWilayah(env, akun)) !== x.kode_prov) return { ada: false };
    return { ada: true, kunci: x.berkas_kunci, berkas: uraiP(x.berkas, null) };
  });
}
