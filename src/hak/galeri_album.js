// src/hak/galeri_album.js: satu-satunya pintu D1 untuk album foto acara (0091). Rute di src/galeri_album.js.
// Selain admin hanya melihat foto berizin tayang di album aktif (G-7).
import { ADM_HAK, gerbangAdm, gerbangMasuk, jejakAdm, salah, tanpaTabel, terjemah } from "./inti.js";

export const ALBUM_KOLOM = ["judul", "acara", "unit", "kode_prov", "tanggal", "kategori", "status"];
export const ALBUM_KATEGORI = ["pelantikan", "seminar", "pameran", "rapat", "kunjungan", "publikasi", "lainnya"];
export const JARAK_MIRIP = 8; // jarak Hamming pada sidik gambar 64 bit
const FOTO = "f.id, f.album_id, f.lebar, f.tinggi, f.keterangan, f.kredit, f.urutan";
const FOTO_ADM = `${FOTO}, f.izin, f.izin_catatan, f.kembar_dari, f.sidik_gambar, f.dibuat`;
const adm = (akun) => { gerbangMasuk(akun); return ADM_HAK.includes(akun.peran); };

export function jarakSidik(a, b) {
  let x = BigInt("0x" + a) ^ BigInt("0x" + b), n = 0;
  for (; x; x &= x - 1n) n++;
  return n;
}

export async function albumDaftar(env, akun) {
  const a = adm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT g.id, g.judul, g.acara, g.unit, g.kode_prov, g.tanggal, g.kategori, g.status,
    COUNT(f.id) AS jumlah${a ? ", SUM(f.izin = 'belum') AS belum, SUM(f.kembar_dari IS NOT NULL) AS kembar" : ""},
    (SELECT c.id FROM galeri_foto c WHERE c.album_id = g.id AND c.izin = 'tayang' ORDER BY c.urutan, c.id LIMIT 1) AS sampul
    FROM galeri_album g ${a ? "LEFT JOIN galeri_foto f ON f.album_id = g.id" : "JOIN galeri_foto f ON f.album_id = g.id AND f.izin = 'tayang' WHERE g.status = 'aktif'"}
    GROUP BY g.id ORDER BY coalesce(g.tanggal, '') DESC, g.id DESC LIMIT 200`).all()).results); // ponytail: 200 album; paginasi bila terlewati
}

export async function albumRinci(env, akun, id) {
  const a = adm(akun);
  return tanpaTabel(async () => {
    const g = await env.DB.prepare(`SELECT id, ${ALBUM_KOLOM.join(", ")} FROM galeri_album WHERE id = ?`).bind(id).first();
    if (!g || (!a && g.status !== "aktif")) return null;
    const foto = (await env.DB.prepare(`SELECT ${a ? FOTO_ADM : FOTO} FROM galeri_foto f WHERE f.album_id = ? ${a ? "" : "AND f.izin = 'tayang'"} ORDER BY f.urutan, f.id LIMIT 1000`).bind(id).all()).results;
    return !a && !foto.length ? null : { ...g, foto };
  });
}

export async function fotoBerkas(env, akun, id, kecil) {
  const a = adm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT f.${kecil ? "kunci_kecil" : "kunci"} AS kunci, f.album_id FROM galeri_foto f JOIN galeri_album g ON g.id = f.album_id WHERE f.id = ? ${a ? "" : "AND f.izin = 'tayang' AND g.status = 'aktif'"}`).bind(id).first()) ?? null);
}

export async function albumSimpan(env, akun, id, d) {
  gerbangAdm(akun);
  const kol = ALBUM_KOLOM.filter((k) => d[k] !== undefined);
  return tanpaTabel(async () => {
    try {
      if (id == null) {
        const r = await env.DB.prepare(`INSERT INTO galeri_album (${kol.join(", ")}, oleh) VALUES (${kol.map(() => "?").join(", ")}, ?)`).bind(...kol.map((k) => d[k]), akun.id).run();
        await jejakAdm(env, akun, "tambah", "galeri_album", r.meta.last_row_id, "album baru").run();
        return { id: r.meta.last_row_id };
      }
      if (!kol.length) throw salah("tidak ada perubahan");
      const r = await env.DB.prepare(`UPDATE galeri_album SET ${kol.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`).bind(...kol.map((k) => d[k]), id).run();
      if (!r.meta.changes) return null;
      await jejakAdm(env, akun, "ubah", "galeri_album", id, "ubah " + kol.join(",")).run();
      return { id };
    } catch (e) { throw terjemah(e); }
  });
}

// { ada: false } album tidak ada; { ganda: baris } sudah tersimpan persis; { } boleh disimpan.
export async function fotoPeriksa(env, akun, albumId, sha256) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    if (!(await env.DB.prepare("SELECT 1 FROM galeri_album WHERE id = ?").bind(albumId).first())) return { ada: false };
    const g = await env.DB.prepare("SELECT id, album_id FROM galeri_foto WHERE sha256 = ?").bind(sha256).first();
    return g ? { ganda: g } : {};
  });
}

// Mirip hanya ditandai (G-6); kembar_dari menunjuk foto pertama di kelompoknya.
export async function fotoTambah(env, akun, d) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    let kembar = null;
    if (d.sidik_gambar) { // ponytail: banding linier atas 5000 sidik terbaru; indeks per potongan sidik bila galeri melebihi itu
      const lain = (await env.DB.prepare("SELECT id, sidik_gambar, kembar_dari FROM galeri_foto WHERE sidik_gambar IS NOT NULL ORDER BY id DESC LIMIT 5000").all()).results;
      let dekat = null, jarak = JARAK_MIRIP + 1;
      for (const x of lain) { const j = jarakSidik(x.sidik_gambar, d.sidik_gambar); if (j < jarak) { dekat = x; jarak = j; } }
      if (dekat) kembar = dekat.kembar_dari ?? dekat.id;
    }
    const isi = { ...d, kembar_dari: kembar, oleh: akun.id }, kol = Object.keys(isi);
    try {
      const r = await env.DB.prepare(`INSERT INTO galeri_foto (${kol.join(", ")}) VALUES (${kol.map(() => "?").join(", ")})`).bind(...kol.map((k) => isi[k])).run();
      await jejakAdm(env, akun, "tambah", "galeri_foto", r.meta.last_row_id, "unggah foto").run();
      return { id: r.meta.last_row_id, kembar_dari: kembar };
    } catch (e) { throw terjemah(e); }
  });
}

// Izin tayang massal (G-7) atau isian satu foto.
export async function fotoUbah(env, akun, ids, d) {
  gerbangAdm(akun);
  const kol = ["keterangan", "kredit", "urutan", "izin", "izin_catatan", "kembar_dari"].filter((k) => d[k] !== undefined);
  if (!kol.length) throw salah("tidak ada perubahan");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`UPDATE galeri_foto SET ${kol.map((k) => `${k} = ?`).join(", ")} WHERE id IN (SELECT value FROM json_each(?))`).bind(...kol.map((k) => d[k]), JSON.stringify(ids)).run();
    await env.DB.batch(ids.map((id) => jejakAdm(env, akun, d.izin ? "tinjau" : "ubah", "galeri_foto", id, d.izin ? "izin " + d.izin : "ubah " + kol.join(","))));
    return { jumlah: r.meta.changes };
  });
}

// Admin membuang foto yang tidak disimpan. Mengembalikan kunci R2; null = tidak ada.
export async function fotoHapus(env, akun, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT kunci, kunci_kecil FROM galeri_foto WHERE id = ?").bind(id).first();
    if (!r) return null;
    await env.DB.batch([
      env.DB.prepare("UPDATE galeri_foto SET kembar_dari = NULL WHERE kembar_dari = ?").bind(id),
      env.DB.prepare("DELETE FROM galeri_foto WHERE id = ?").bind(id),
      jejakAdm(env, akun, "hapus", "galeri_foto", id, "buang foto"),
    ]);
    return r;
  });
}
