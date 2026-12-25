// src/hak/proker.js: pintu D1 untuk program kerja (0082). Rute di src/proker.js.
// Akun biasa hanya melihat program yang sudah disahkan; usulan, batal, bukti, dan riwayat hanya untuk pengurus, admin, dan pimpinan unitnya.
import { gerbangAdm, gerbangMasuk, jejakAdm, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { muatanUnitBaru } from "./unit.js";
import { PROKER_JALAN } from "../../public/inti/unit.js";

const DALAM = ["pengurus", "admin", "super"];
const ADM = ["admin", "super"];
const KOLOM = "p.id, p.unit, p.judul, p.target, p.ukuran, p.mulai, p.selesai, p.status, p.kemajuan, p.catatan, p.waktu, p.diubah";
const jalanSql = PROKER_JALAN.map((s) => `'${s}'`).join(",");
const lihat = (akun, pimpin) => [`(?1 = 1 OR p.status IN (${jalanSql}) OR p.unit IN (SELECT value FROM json_each(?2)))`, DALAM.includes(akun.peran) ? 1 : 0, JSON.stringify([...pimpin])];
const bolehUbah = (akun, pimpin, unit) => ADM.includes(akun.peran) || pimpin.has(unit);

export async function prokerDaftar(env, akun, pimpin, { unit = null, status = null, dari = null, sampai = null } = {}) {
  gerbangMasuk(akun);
  const [syarat, a, b] = lihat(akun, pimpin);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOLOM}, (SELECT COUNT(*) FROM proker_bukti x WHERE x.proker_id = p.id) AS jumlah_bukti FROM proker p
    WHERE ${syarat} AND (?3 IS NULL OR p.unit = ?3) AND (?4 IS NULL OR p.status = ?4)
    AND (?5 IS NULL OR COALESCE(p.selesai, p.mulai) >= ?5) AND (?6 IS NULL OR COALESCE(p.mulai, p.selesai) <= ?6)
    ORDER BY p.unit, p.mulai IS NULL, p.mulai, p.id LIMIT 1000`).bind(a, b, unit, status, dari, sampai).all()).results
    .map((r) => { const boleh = bolehUbah(akun, pimpin, r.unit); if (!boleh && !DALAM.includes(akun.peran)) delete r.jumlah_bukti; return { ...r, boleh }; }));
}
async function ambil(env, akun, pimpin, id) {
  const [syarat, a, b] = lihat(akun, pimpin);
  return env.DB.prepare(`SELECT ${KOLOM} FROM proker p WHERE ${syarat} AND p.id = ?3`).bind(a, b, id).first();
}
export async function prokerSatu(env, akun, pimpin, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await ambil(env, akun, pimpin, id);
    if (!r) return null;
    const boleh = bolehUbah(akun, pimpin, r.unit);
    if (!boleh && !DALAM.includes(akun.peran)) return { ...r, boleh };
    const [b, h] = await env.DB.batch([
      env.DB.prepare("SELECT b.id, b.jenis, b.url, b.nama, b.tanggal, b.keterangan, b.dibuat, a.nama AS oleh_nama FROM proker_bukti b LEFT JOIN akun a ON a.id = b.oleh WHERE b.proker_id = ? ORDER BY b.id").bind(id),
      env.DB.prepare("SELECT h.dari, h.ke, h.kemajuan, h.catatan, h.waktu, a.nama AS oleh_nama FROM proker_riwayat h LEFT JOIN akun a ON a.id = h.oleh WHERE h.proker_id = ? ORDER BY h.id").bind(id),
    ]);
    return { ...r, boleh, bukti: b.results, riwayat: h.results };
  });
}

const BEBAS = ["unit", "judul", "target", "ukuran", "mulai", "selesai", "status", "kemajuan", "catatan"];
const TERKUNCI_SAH = ["unit", "judul", "target", "ukuran", "mulai", "selesai"]; // isi yang disahkan hanya diubah admin
const riwayat = (env, akun, id, dari) => env.DB.prepare(`INSERT INTO proker_riwayat (proker_id, dari, ke, kemajuan, catatan, oleh)
  SELECT id, ?, status, kemajuan, catatan, ? FROM proker WHERE id = ${id == null ? "last_insert_rowid()" : "?"} AND changes() > 0`).bind(...(id == null ? [dari, akun.id] : [dari, akun.id, id]));

// id null = baru. d sudah divalidasi rute. { id } | null (tidak ada atau tidak terlihat).
export async function prokerSimpan(env, akun, pimpin, id, d) {
  gerbangMasuk(akun);
  const admin = ADM.includes(akun.peran);
  const kol = Object.keys(d).filter((k) => BEBAS.includes(k));
  if (!kol.length) throw salah("tidak ada perubahan");
  return tanpaTabel(async () => {
    const lama = id == null ? null : await ambil(env, akun, pimpin, id);
    if (id != null && !lama) return null;
    if (!admin) {
      const unit = lama?.unit ?? d.unit;
      if (!pimpin.has(unit) || (d.unit !== undefined && d.unit !== unit)) throw tolak("proker: bukan pimpinan unit ini");
      const sah = lama && PROKER_JALAN.includes(lama.status);
      if (d.status !== undefined && d.status !== lama?.status && !(sah ? PROKER_JALAN.filter((s) => s !== "disahkan") : ["usulan", "batal"]).includes(d.status)) throw tolak("proker: pengesahan hanya admin");
      if (lama?.status === "batal") throw tolak("proker: program batal hanya diubah admin");
      if (sah && kol.some((k) => TERKUNCI_SAH.includes(k) && d[k] !== lama[k])) throw tolak("proker: isi yang sudah disahkan hanya diubah admin");
    }
    const nilai = kol.map((k) => d[k]);
    try {
      if (id == null) {
        const [r] = await env.DB.batch([
          env.DB.prepare(`INSERT INTO proker (${kol.join(", ")}, oleh, diubah) VALUES (${kol.map(() => "?").join(", ")}, ?, unixepoch())`).bind(...nilai, akun.id),
          riwayat(env, akun, null, null),
          env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id) SELECT ?, ?, 'tambah', 'proker', CAST(proker_id AS TEXT) FROM proker_riwayat WHERE id = last_insert_rowid() AND changes() > 0").bind(akun.id, akun.peran),
        ]);
        return { id: r.meta.last_row_id };
      }
      const berubah = ["status", "kemajuan", "catatan"].some((k) => d[k] !== undefined && d[k] !== lama[k]);
      // WHERE status = lama: keputusan admin yang terjadi di antara baca dan tulis tidak tertimpa
      const ubah = env.DB.prepare(`UPDATE proker SET ${kol.map((k) => k + " = ?").join(", ")}, diubah = unixepoch(), oleh = ? WHERE id = ? AND status = ?`).bind(...nilai, akun.id, id, lama.status);
      const [r] = await env.DB.batch([ubah, ...(berubah ? [riwayat(env, akun, id, lama.status)] : []), jejakAdm(env, akun, "ubah", "proker", id, "kolom: " + kol.join(", "))]);
      if (!r.meta.changes) throw mk("konflik", 409, "proker berubah di tangan orang lain");
      return { id };
    } catch (e) { throw terjemah(e); }
  });
}

// Program yang boleh ditulis akun ini; null = tidak ada, 403 = bukan unitnya.
export async function prokerBolehTulis(env, akun, pimpin, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await ambil(env, akun, pimpin, id);
    if (r && !bolehUbah(akun, pimpin, r.unit)) throw tolak("proker: bukan pimpinan unit ini");
    return r;
  });
}
export async function prokerBuktiTambah(env, akun, pimpin, id, d) {
  if (!(await prokerBolehTulis(env, akun, pimpin, id))) return null;
  try {
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT INTO proker_bukti (proker_id, jenis, url, kunci, nama, tanggal, keterangan, oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(id, d.jenis, d.url ?? null, d.kunci ?? null, d.nama, d.tanggal ?? null, d.keterangan ?? null, akun.id),
      jejakAdm(env, akun, "tambah", "proker_bukti", id, "bukti " + d.jenis),
    ]);
    return { id: r.meta.last_row_id };
  } catch (e) { throw terjemah(e); }
}
// Untuk unduh: hanya yang boleh melihat bukti (pengurus, admin, pimpinan unit).
export async function prokerBerkas(env, akun, pimpin, buktiId) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT b.kunci, b.nama, p.unit FROM proker_bukti b JOIN proker p ON p.id = b.proker_id WHERE b.id = ? AND b.kunci IS NOT NULL").bind(buktiId).first();
    return r && (DALAM.includes(akun.peran) || pimpin.has(r.unit)) ? r : null;
  });
}
// Hapus bukti: admin, atau pimpinan unit yang menaruhnya sendiri. { kunci } | null.
export async function prokerBuktiHapus(env, akun, pimpin, buktiId) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT b.kunci, b.oleh, p.unit FROM proker_bukti b JOIN proker p ON p.id = b.proker_id WHERE b.id = ?").bind(buktiId).first();
    if (!r) return null;
    if (!ADM.includes(akun.peran) && !(pimpin.has(r.unit) && r.oleh === akun.id)) throw tolak("proker: bukti hanya dihapus pengunggahnya atau admin");
    await env.DB.batch([env.DB.prepare("DELETE FROM proker_bukti WHERE id = ?").bind(buktiId), jejakAdm(env, akun, "hapus", "proker_bukti", buktiId, "hapus bukti")]);
    return { kunci: r.kunci };
  });
}

/* ---------- muatan ---------- */
export async function prokerKunci(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT unit, judul FROM proker WHERE status <> 'batal'").all()).results);
}
export async function prokerMuat(env, akun, m, baris) {
  gerbangAdm(akun);
  const kol = ["unit", "judul", "target", "ukuran", "mulai", "selesai"];
  return tanpaTabel(async () => {
    try {
      const id = await muatanUnitBaru(env, akun, "proker", m, baris.length);
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO proker (${kol.join(", ")}, muatan_id) SELECT ${kol.map((k) => `json_extract(value, '$.${k}')`).join(", ")}, ?2 FROM json_each(?1)`).bind(JSON.stringify(baris), id),
        jejakAdm(env, akun, "tambah", "muatan", id, `muat proker, ${baris.length} baris`),
      ]);
      return id;
    } catch (e) { throw terjemah(e); }
  });
}
