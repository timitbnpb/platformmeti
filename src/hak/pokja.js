// src/hak/pokja.js: kelompok kerja (0070). Daftar terbuka bagi semua akun masuk; isi ruang hanya anggota aktif dan admin (lainnya null = 404).
import { ADM_HAK, gerbangAdm, gerbangMasuk, tanpaTabel, terjemah } from "./inti.js";

export const POKJA_BIDANG = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir", "kebijakan", "jaringan", "pembiayaan", "umum"];
export const POKJA_PERAN = ["ketua", "sekretaris", "anggota"];
const JEJAK = "INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ?, ? WHERE changes() > 0";
const jejak = (env, akun, aksi, tabel, id, ringkas) => env.DB.prepare(JEJAK).bind(akun.id, akun.peran, aksi, tabel, id == null ? "baru" : String(id), JSON.stringify({ ringkas: String(ringkas).slice(0, 200) }));
// tulis + jejak dalam satu batch; -> meta tulisan
const tulis = async (env, st, j) => { try { return (await env.DB.batch([st, j]))[0].meta; } catch (e) { throw terjemah(e); } };

/** null = pokja tidak ada atau akun bukan anggota aktif/admin. */
async function ruang(env, akun, id) {
  gerbangMasuk(akun);
  const r = await env.DB.prepare("SELECT p.id, p.nama, p.uraian, p.bidang, p.aktif, a.peran, a.status FROM pokja p LEFT JOIN pokja_anggota a ON a.pokja_id = p.id AND a.akun_id = ? WHERE p.id = ?").bind(akun.id, Number(id)).first();
  const admin = ADM_HAK.includes(akun.peran), peran = r?.status === "aktif" ? r.peran : null;
  return r && (admin || peran) ? { pokja: { id: r.id, nama: r.nama, uraian: r.uraian, bidang: r.bidang, aktif: !!r.aktif }, admin, peran, ketua: peran === "ketua", penulis: peran === "ketua" || peran === "sekretaris" } : null;
}

export async function pokjaDaftar(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT p.id, p.nama, p.uraian, p.bidang,
    (SELECT COUNT(*) FROM pokja_anggota a WHERE a.pokja_id = p.id AND a.status = 'aktif') AS anggota,
    s.status, s.peran FROM pokja p LEFT JOIN pokja_anggota s ON s.pokja_id = p.id AND s.akun_id = ?1
    WHERE p.aktif = 1 OR s.status = 'aktif' ORDER BY p.nama`).bind(akun.id).all()).results);
}
export async function pokjaRuang(env, akun, id) {
  return tanpaTabel(async () => {
    const u = await ruang(env, akun, id);
    if (!u) return { tidakAda: true };
    const q = (s) => env.DB.prepare(s).bind(Number(id));
    const [a, d, r] = await env.DB.batch([
      q("SELECT a.akun_id, k.nama, a.peran, a.status FROM pokja_anggota a JOIN akun k ON k.id = a.akun_id WHERE a.pokja_id = ? ORDER BY a.status, a.peran = 'anggota', a.peran, k.nama"),
      q("SELECT d.id, d.judul, d.tipe, d.ukuran, d.dibuat, k.nama FROM pokja_dok d JOIN akun k ON k.id = d.akun_id WHERE d.pokja_id = ? ORDER BY d.id DESC LIMIT 200"),
      q("SELECT r.id, r.tanggal, r.hadir, r.isi, r.keputusan, r.sah_pada, k.nama AS penulis, s.nama AS pengesah FROM pokja_rapat r JOIN akun k ON k.id = r.penulis LEFT JOIN akun s ON s.id = r.sah_oleh WHERE r.pokja_id = ? ORDER BY r.tanggal DESC, r.id DESC LIMIT 100"),
    ]);
    const kelola = u.admin || u.ketua;
    return { ...u, anggota: a.results.filter((x) => kelola || x.status === "aktif"), dokumen: d.results, rapat: r.results };
  });
}
export async function pokjaGabung(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    if (!(await env.DB.prepare("SELECT 1 AS x FROM pokja WHERE id = ? AND aktif = 1").bind(Number(id)).first())) return { tidakAda: true };
    const m = await tulis(env, env.DB.prepare("INSERT OR IGNORE INTO pokja_anggota (pokja_id, akun_id) VALUES (?, ?)").bind(Number(id), akun.id), jejak(env, akun, "kirim", "pokja_anggota", id, "minta bergabung"));
    return { ubah: m.changes };
  });
}
/** aksi: setujui | tolak | keluarkan (ketua atau admin), ketua | sekretaris | anggota (admin saja). Tidak pernah untuk diri sendiri. */
export async function pokjaAtur(env, akun, id, sasaran, aksi) {
  return tanpaTabel(async () => {
    const u = await ruang(env, akun, id);
    if (!u) return { tidakAda: true };
    const peranBaru = POKJA_PERAN.includes(aksi);
    if (Number(sasaran) === akun.id || !(u.admin || (u.ketua && !peranBaru))) return { dilarang: true };
    const b = [Number(id), Number(sasaran)], W = "WHERE pokja_id = ? AND akun_id = ?";
    const x = await env.DB.prepare(`SELECT status, peran FROM pokja_anggota ${W}`).bind(...b).first();
    if (!x) return { tidakAda: true };
    if (aksi === "keluarkan" && !u.admin && x.peran === "ketua") return { dilarang: true };
    const st = aksi === "setujui" ? env.DB.prepare(`UPDATE pokja_anggota SET status = 'aktif', diputus_oleh = ? ${W} AND status = 'minta'`).bind(akun.id, ...b)
      : aksi === "tolak" ? env.DB.prepare(`DELETE FROM pokja_anggota ${W} AND status = 'minta'`).bind(...b)
      : aksi === "keluarkan" ? env.DB.prepare(`DELETE FROM pokja_anggota ${W} AND status = 'aktif'`).bind(...b)
      : env.DB.prepare(`UPDATE pokja_anggota SET peran = ?, diputus_oleh = ? ${W} AND status = 'aktif'`).bind(aksi, akun.id, ...b);
    const m = await tulis(env, st, jejak(env, akun, aksi === "keluarkan" ? "cabut" : "tinjau", "pokja_anggota", `${id}:${sasaran}`, aksi));
    return { ubah: m.changes };
  });
}
export async function pokjaBolehUnggah(env, akun, id) {
  return tanpaTabel(() => ruang(env, akun, id));
}
// Jatah simpan: tanpa ini satu anggota bisa memenuhi R2 (tinjauan keamanan 25 Des 2026). Dijaga di INSERT supaya unggahan bersamaan tidak lolos.
export const POKJA_JATAH = { dok: 200, byte: 500 * 1024 * 1024, dokAkun: 60 };
export async function pokjaDokBuat(env, akun, id, d) {
  if (!(await pokjaBolehUnggah(env, akun, id))) return { tidakAda: true };
  return tanpaTabel(async () => {
    const m = await tulis(env, env.DB.prepare(`INSERT INTO pokja_dok (pokja_id, akun_id, judul, kunci, tipe, ukuran) SELECT ?1, ?2, ?3, ?4, ?5, ?6
      WHERE (SELECT COUNT(*) < ${POKJA_JATAH.dok} AND COALESCE(SUM(ukuran), 0) + ?6 <= ${POKJA_JATAH.byte} AND COALESCE(SUM(akun_id = ?2), 0) < ${POKJA_JATAH.dokAkun} FROM pokja_dok WHERE pokja_id = ?1)`)
      .bind(Number(id), akun.id, d.judul, d.kunci, d.tipe, d.ukuran), jejak(env, akun, "tambah", "pokja_dok", id, d.judul));
    return m.changes ? { id: m.last_row_id } : { penuh: true };
  });
}
export async function pokjaDokBerkas(env, akun, id, dok) {
  return tanpaTabel(async () => (await ruang(env, akun, id)) && env.DB.prepare("SELECT judul, kunci, tipe FROM pokja_dok WHERE id = ? AND pokja_id = ?").bind(Number(dok), Number(id)).first());
}
/** rid null = baru. Hanya ketua atau sekretaris; yang sah beku. */
export async function pokjaRapatSimpan(env, akun, id, rid, d) {
  return tanpaTabel(async () => {
    const u = await ruang(env, akun, id);
    if (!u) return { tidakAda: true };
    if (!u.penulis) return { dilarang: true };
    const v = [d.tanggal, d.hadir, d.isi, d.keputusan];
    if (rid == null) {
      const m = await tulis(env, env.DB.prepare("INSERT INTO pokja_rapat (tanggal, hadir, isi, keputusan, penulis, pokja_id) VALUES (?, ?, ?, ?, ?, ?)").bind(...v, akun.id, Number(id)), jejak(env, akun, "tambah", "pokja_rapat", id, "notulen " + d.tanggal));
      return { id: m.last_row_id };
    }
    if (!(await env.DB.prepare("SELECT 1 AS x FROM pokja_rapat WHERE id = ? AND pokja_id = ?").bind(Number(rid), Number(id)).first())) return { tidakAda: true };
    const m = await tulis(env, env.DB.prepare("UPDATE pokja_rapat SET tanggal = ?, hadir = ?, isi = ?, keputusan = ?, penulis = ? WHERE id = ? AND sah_pada IS NULL").bind(...v, akun.id, Number(rid)), jejak(env, akun, "ubah", "pokja_rapat", rid, "notulen " + d.tanggal));
    return m.changes ? { id: Number(rid) } : { beku: true };
  });
}
export async function pokjaRapatSahkan(env, akun, id, rid) {
  return tanpaTabel(async () => {
    const u = await ruang(env, akun, id);
    if (!u) return { tidakAda: true };
    if (!u.ketua) return { dilarang: true };
    if (!(await env.DB.prepare("SELECT 1 AS x FROM pokja_rapat WHERE id = ? AND pokja_id = ?").bind(Number(rid), Number(id)).first())) return { tidakAda: true };
    const m = await tulis(env, env.DB.prepare("UPDATE pokja_rapat SET sah_oleh = ?, sah_pada = unixepoch() WHERE id = ? AND sah_pada IS NULL").bind(akun.id, Number(rid)), jejak(env, akun, "tinjau", "pokja_rapat", rid, "notulen disahkan"));
    return { ubah: m.changes };
  });
}
/** Semua pokja dengan keaktifan 90 hari, untuk admin. */
export async function pokjaAdmin(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT p.id, p.nama, p.uraian, p.bidang, p.aktif,
    (SELECT COUNT(*) FROM pokja_anggota a WHERE a.pokja_id = p.id AND a.status = 'aktif') AS anggota,
    (SELECT COUNT(*) FROM pokja_anggota a WHERE a.pokja_id = p.id AND a.status = 'minta') AS minta,
    (SELECT COUNT(*) FROM pokja_rapat r WHERE r.pokja_id = p.id AND r.tanggal >= date('now', '-90 days')) AS rapat90,
    (SELECT COUNT(*) FROM pokja_dok d WHERE d.pokja_id = p.id AND d.dibuat >= unixepoch() - 7776000) AS dok90
    FROM pokja p ORDER BY p.aktif DESC, p.nama`).all()).results);
}
export async function pokjaSimpan(env, akun, id, d) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const v = [d.nama, d.uraian, d.bidang, d.aktif ? 1 : 0];
    const st = id == null ? env.DB.prepare("INSERT INTO pokja (nama, uraian, bidang, aktif, dibuat_oleh) VALUES (?, ?, ?, ?, ?)").bind(...v, akun.id)
      : env.DB.prepare("UPDATE pokja SET nama = ?, uraian = ?, bidang = ?, aktif = ? WHERE id = ?").bind(...v, Number(id));
    const m = await tulis(env, st, jejak(env, akun, id == null ? "tambah" : "ubah", "pokja", id, d.nama));
    return m.changes ? { id: id == null ? m.last_row_id : Number(id) } : { tidakAda: true };
  });
}
