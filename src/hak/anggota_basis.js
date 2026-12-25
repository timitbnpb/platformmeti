// src/hak/anggota_basis.js: basis anggota di D1, muatan, calon anggota, angka resmi, undangan akun massal (0081). Modul lain hanya mengimpor ../hak.js.
// Selain basisRingkas (tanpa kontak) semua pembacaan basis hanya admin dan super.
import { gerbangAdm, gerbangMasuk, jejakAdm, kini, mk, salah, tanpaTabel, terjemah } from "./inti.js";

export const KOLOM_BASIS = ["no_anggota", "nama", "gelar_depan", "gelar_belakang", "jenis", "status", "instansi", "jabatan", "surel", "telepon", "situs",
  "provinsi", "wilayah", "tahun_masuk", "iuran", "kirim", "tanda", "ganda_dari", "catatan"];

// false juga bila 0081 belum diterapkan: pemanggil memakai potret R2.
export async function basisAda(env) {
  if (!env.DB) return false;
  return !!(await tanpaTabel(async () => (await env.DB.prepare("SELECT 1 AS x FROM anggota_basis LIMIT 1").all()).results.length, true));
}
export async function basisSemua(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT id, ${KOLOM_BASIS.join(", ")}, akun_id, muatan_id, dijaga, diubah FROM anggota_basis ORDER BY rowid LIMIT 20000`).all()).results);
}
// Untuk pencarian klaim KTA oleh akun mana pun: tanpa surel dan telepon.
export async function basisRingkas(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, nama, instansi, jenis, status, tanda FROM anggota_basis WHERE tanda IS NULL OR tanda <> 'hapus' LIMIT 20000").all()).results);
}

/* ---------- sunting satu baris ---------- */
export async function basisSimpan(env, akun, id, data, tambah) {
  gerbangAdm(akun);
  const kolom = Object.keys(data).filter((k) => KOLOM_BASIS.includes(k));
  if (!kolom.length) throw salah("tidak ada perubahan");
  const nilai = kolom.map((k) => (k === "iuran" ? null : data[k] === "" ? null : data[k]));
  return tanpaTabel(async () => {
    try {
      // iuran digabung per tahun, bukan diganti utuh
      const atur = kolom.map((k) => (k === "iuran" ? "iuran = json_patch(iuran, ?)" : `${k} = ?`));
      kolom.forEach((k, i) => { if (k === "iuran") nilai[i] = JSON.stringify(data.iuran); });
      const s = tambah
        ? env.DB.prepare(`INSERT INTO anggota_basis (id, ${kolom.join(", ")}, diubah) VALUES (?, ${kolom.map(() => "?").join(", ")}, unixepoch())`).bind(id, ...nilai)
        : env.DB.prepare(`UPDATE anggota_basis SET ${atur.join(", ")}, diubah = unixepoch(), sebelum = NULL WHERE id = ?`).bind(...nilai, id);
      const [r] = await env.DB.batch([s, jejakAdm(env, akun, tambah ? "tambah" : "ubah", "anggota_basis", id, "kolom: " + kolom.join(", "))]);
      return r.meta.changes;
    } catch (e) { throw terjemah(e); }
  });
}
export async function basisAdaId(env, akun, id) {
  gerbangAdm(akun);
  return !!(await env.DB.prepare("SELECT 1 AS x FROM anggota_basis WHERE id = ? AND (tanda IS NULL OR tanda <> 'hapus')").bind(id).first());
}
export async function anggotaKtaId(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT anggota_id FROM kta").all()).results.map((r) => r.anggota_id), true);
}

/* ---------- muatan ---------- */
const muatanBaru = async (env, akun, jenis, m, jumlah) => {
  const r = await env.DB.prepare("INSERT INTO muatan (jenis, nama_berkas, sha256, jumlah, status, oleh) VALUES (?, ?, ?, ?, 'aktif', ?)").bind(jenis, m.nama_berkas, m.sha256, jumlah, akun.id).run();
  return r.meta.last_row_id;
};
const potong = (a, n = 400) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, (i + 1) * n));
// baris: objek lengkap {id, ...KOLOM_BASIS, dijaga}. Baris lama yang disunting atau dijaga tidak tersentuh.
export async function muatanAnggota(env, akun, m, baris) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const id = await muatanBaru(env, akun, "anggota", m, baris.length);
      const kol = ["id", ...KOLOM_BASIS, "dijaga"];
      const sql = `INSERT INTO anggota_basis (${kol.join(", ")}, muatan_id) SELECT ${kol.map((k) => `json_extract(value, '$.${k}')`).join(", ")}, ?2 FROM json_each(?1) WHERE true
        ON CONFLICT (id) DO UPDATE SET sebelum = json_object(${[...KOLOM_BASIS, "muatan_id"].map((k) => `'${k}', anggota_basis.${k}`).join(", ")}),
        ${[...KOLOM_BASIS, "muatan_id"].map((k) => `${k} = excluded.${k}`).join(", ")} WHERE anggota_basis.diubah IS NULL AND anggota_basis.dijaga = 0`;
      await env.DB.batch([...potong(baris).map((b) => env.DB.prepare(sql).bind(JSON.stringify(b), id)), jejakAdm(env, akun, "tambah", "muatan", id, `muat anggota, ${baris.length} baris`)]);
      return id;
    } catch (e) { throw terjemah(e); }
  });
}
export async function muatanCalon(env, akun, m, baris) {
  gerbangAdm(akun);
  const kol = ["nama", "gelar_depan", "gelar_belakang", "jabatan", "unit", "prioritas", "no_usulan", "surel", "telepon"];
  return tanpaTabel(async () => {
    try {
      const id = await muatanBaru(env, akun, "calon", m, baris.length);
      const sql = `INSERT INTO anggota_calon (${kol.join(", ")}, muatan_id) SELECT ${kol.map((k) => `json_extract(value, '$.${k}')`).join(", ")}, ?2 FROM json_each(?1)`;
      await env.DB.batch([...potong(baris).map((b) => env.DB.prepare(sql).bind(JSON.stringify(b), id)), jejakAdm(env, akun, "tambah", "muatan", id, `muat calon, ${baris.length} baris`)]);
      return id;
    } catch (e) { throw terjemah(e); }
  });
}
export async function muatanDaftar(env, akun, jenis) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT m.id, m.nama_berkas, m.jumlah, m.status, m.dibuat, m.dibatalkan, a.nama AS oleh_nama FROM muatan m LEFT JOIN akun a ON a.id = m.oleh WHERE m.jenis = ? ORDER BY m.id DESC LIMIT 100").bind(jenis).all()).results);
}
// Hapus baris baru dan pulihkan baris yang ditimpa, hanya yang belum disunting. Baris bertaut akun, tagihan, atau KTA baru tetap ada.
export async function muatanBatal(env, akun, jenis, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const m = await env.DB.prepare("SELECT status FROM muatan WHERE id = ? AND jenis = ?").bind(id, jenis).first();
    if (!m) throw mk("tidak_ditemukan", 404, "muatan tidak ada");
    if (m.status !== "aktif") throw mk("konflik", 409, "muatan sudah dibatalkan");
    const t = jenis === "anggota" ? "anggota_basis" : "anggota_calon";
    const hitung = () => env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE muatan_id = ?`).bind(id).first("n");
    const awal = await hitung();
    const s = jenis === "anggota"
      ? [env.DB.prepare(`UPDATE anggota_basis SET ${[...KOLOM_BASIS, "muatan_id"].map((k) => `${k} = json_extract(sebelum, '$.${k}')`).join(", ")}, sebelum = NULL WHERE muatan_id = ? AND diubah IS NULL AND sebelum IS NOT NULL`).bind(id),
        env.DB.prepare(`DELETE FROM anggota_basis WHERE muatan_id = ? AND diubah IS NULL AND sebelum IS NULL AND akun_id IS NULL
          AND NOT EXISTS (SELECT 1 FROM iuran_tagihan i WHERE i.anggota_id = anggota_basis.id)
          AND NOT (id LIKE 'am\\_%' ESCAPE '\\' AND EXISTS (SELECT 1 FROM kta k WHERE k.anggota_id = anggota_basis.id))`).bind(id)]
      : [env.DB.prepare("DELETE FROM anggota_calon WHERE muatan_id = ? AND diubah IS NULL AND status = 'menunggu'").bind(id)];
    await env.DB.batch([...s,
      env.DB.prepare("UPDATE muatan SET status = 'dibatalkan', dibatalkan = unixepoch() WHERE id = ?").bind(id),
      jejakAdm(env, akun, "cabut", "muatan", id, "batalkan muatan " + jenis)]);
    const tinggal = await hitung();
    return { dibatalkan: awal - tinggal, dipertahankan: tinggal };
  });
}

/* ---------- calon anggota ---------- */
const KOLOM_CALON = "id, nama, gelar_depan, gelar_belakang, jabatan, unit, prioritas, no_usulan, surel, telepon, status, alasan, tautan_sampai, pendaftaran_id, muatan_id, waktu";
export async function calonDaftar(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOLOM_CALON} FROM anggota_calon ORDER BY prioritas IS NULL, prioritas, id LIMIT 5000`).all()).results);
}
export async function calonUbah(env, akun, id, data) {
  gerbangAdm(akun);
  const kol = Object.keys(data).filter((k) => ["surel", "telepon", "status", "alasan"].includes(k));
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`UPDATE anggota_calon SET ${kol.map((k) => `${k} = ?`).join(", ")}, diubah = unixepoch() WHERE id = ? AND status <> 'terdaftar'`).bind(...kol.map((k) => data[k]), id),
        jejakAdm(env, akun, "ubah", "anggota_calon", id, "kolom: " + kol.join(", ")),
      ]);
      return r.meta.changes;
    } catch (e) { throw terjemah(e); }
  });
}
// Tautan baru mematikan tautan lama. Calon tanpa surel dan telepon belum bisa dikirimi (P-7).
export async function calonTaut(env, akun, id, hash, sampai) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE anggota_calon SET tautan_hash = ?, tautan_sampai = ?, status = CASE WHEN status = 'mengisi' THEN status ELSE 'dihubungi' END, diubah = unixepoch()
        WHERE id = ? AND status IN ('menunggu','dihubungi','mengisi') AND (surel IS NOT NULL OR telepon IS NOT NULL) RETURNING nama, surel, telepon`).bind(hash, sampai, id),
      jejakAdm(env, akun, "ubah", "anggota_calon", id, "tautan lengkapi data"),
    ]);
    return r.results[0] ?? null;
  });
}
// Tanpa sesi: hanya pemegang token (hash dicocokkan). Menandai 'mengisi'.
export async function calonBuka(env, hash) {
  return tanpaTabel(async () => env.DB.prepare(`UPDATE anggota_calon SET status = 'mengisi', diubah = unixepoch() WHERE tautan_hash = ? AND tautan_sampai > unixepoch() AND status IN ('dihubungi','mengisi')
    RETURNING nama, gelar_depan, gelar_belakang, jabatan, unit, surel, telepon`).bind(hash).first());
}
export async function calonTerdaftar(env, hash, pendaftaranId) {
  return tanpaTabel(async () => env.DB.prepare("UPDATE anggota_calon SET status = 'terdaftar', pendaftaran_id = ?, tautan_hash = NULL, diubah = unixepoch() WHERE tautan_hash = ? AND tautan_sampai > unixepoch() AND status IN ('dihubungi','mengisi')").bind(pendaftaranId, hash).run(), true);
}

/* ---------- angka resmi ---------- */
export async function angkaTerakhir(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT tanggal, terdaftar, aktif, rinci, definisi FROM anggota_angka ORDER BY id DESC LIMIT 1").first()) ?? false);
}
export async function angkaRiwayat(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT g.id, g.tanggal, g.terdaftar, g.aktif, g.definisi, a.nama AS oleh_nama FROM anggota_angka g LEFT JOIN akun a ON a.id = g.oleh ORDER BY g.id DESC LIMIT 50").all()).results);
}
export async function angkaLunas(env, akun, tahun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT anggota_id FROM iuran_tagihan WHERE status = 'lunas' AND tahun IN (?, ?)").bind(tahun, tahun - 1).all()).results.map((r) => r.anggota_id));
}
export async function angkaTayangkan(env, akun, a) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO anggota_angka (tanggal, terdaftar, aktif, rinci, definisi, oleh) VALUES (?, ?, ?, ?, ?, ?)").bind(a.tanggal, a.terdaftar, a.aktif, JSON.stringify(a.rinci), a.definisi, akun.id),
      jejakAdm(env, akun, "tambah", "anggota_angka", a.tanggal, `tayangkan ${a.terdaftar} terdaftar, ${a.aktif} aktif`),
    ]);
    return true;
  });
}

/* ---------- akun massal ---------- */
export async function massalSasaran(env, akun, ids) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT b.id, b.nama, b.surel, b.telepon, b.tanda, b.status, b.akun_id, (SELECT a.id FROM akun a WHERE a.surel = b.surel) AS akun_surel
    FROM anggota_basis b WHERE b.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all()).results);
}
export async function massalTaut(env, akun, anggotaId, akunId, undang) {
  gerbangAdm(akun);
  await env.DB.batch([
    env.DB.prepare("UPDATE anggota_basis SET akun_id = ? WHERE id = ? AND akun_id IS NULL").bind(akunId, anggotaId),
    ...(undang ? [env.DB.prepare("INSERT INTO anggota_undangan (akun_id, oleh) VALUES (?, ?) ON CONFLICT (akun_id) DO NOTHING").bind(akunId, akun.id)] : []),
    jejakAdm(env, akun, "ubah", "anggota_basis", anggotaId, "tautkan akun " + akunId),
  ]);
}
export async function massalDaftar(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT a.id AS akun_id, b.id AS anggota_id, a.nama, a.surel, b.telepon, u.dibuat, u.dikirim_pada, u.dibuka_pada, u.kali,
    CASE WHEN a.status = 'aktif' THEN 'aktif' WHEN u.dibuka_pada IS NOT NULL THEN 'dibuka' WHEN u.dikirim_pada IS NOT NULL THEN 'dikirim' ELSE 'belum dikirim' END AS status
    FROM anggota_undangan u JOIN akun a ON a.id = u.akun_id LEFT JOIN anggota_basis b ON b.akun_id = a.id ORDER BY u.dibuat DESC, a.id LIMIT 5000`).all()).results);
}
// Akun undangan yang belum aktif (untuk kirim ulang); null = bukan.
export async function massalMenunggu(env, akun, akunId) {
  gerbangAdm(akun);
  return tanpaTabel(async () => env.DB.prepare("SELECT a.nama, a.surel, b.telepon FROM anggota_undangan u JOIN akun a ON a.id = u.akun_id AND a.status = 'menunggu' AND a.peran = 'anggota' LEFT JOIN anggota_basis b ON b.akun_id = a.id WHERE u.akun_id = ?").bind(akunId).first());
}
// baru = tautan diterbitkan ulang: status kembali 'belum dikirim'.
export async function massalTandai(env, akun, akunId, baru) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(baru
    ? "UPDATE anggota_undangan SET dikirim_pada = NULL, dibuka_pada = NULL, kali = kali + 1 WHERE akun_id = ?"
    : "UPDATE anggota_undangan SET dikirim_pada = unixepoch() WHERE akun_id = ?").bind(akunId).run()).meta.changes);
}
// Tanpa sesi: pemegang token aktivasi yang masih berlaku.
export async function undanganDibuka(env, hash) {
  return tanpaTabel(async () => env.DB.prepare("UPDATE anggota_undangan SET dibuka_pada = ? WHERE dibuka_pada IS NULL AND akun_id = (SELECT id FROM akun WHERE aktivasi_hash = ? AND aktivasi_sampai > ?)").bind(kini(), hash, kini()).run(), true);
}
