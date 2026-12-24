// src/hak/halaman_lembaga.js: fungsi domain halaman lembaga di balik pintu D1 hak.js. Hak sunting: organisasi = orgBerhak; wilayah = tautan akun provinsi.
// "Bukan milik" dikembalikan sebagai undefined supaya rute membalas 404 seragam.
import { ADM_HAK, HALAMAN_ADM, RE_ID, gerbangAdm, gerbangMasuk, kini, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { orgBerhak } from "./org.js";
import { wilayahKode } from "./wilayah.js";

export const HALAMAN_LEMBAGA_MAKS_BERKAS = 60;
export const HALAMAN_LEMBAGA_STATUS = ["menunggu", "terbit", "ditolak"];
const RE_REF = { organisasi: /^[A-Za-z0-9_-]{2,60}$/, wilayah: /^\d{2}$/ };
export const halamanLembagaSah = (jenis, ref) => Object.hasOwn(RE_REF, jenis) && RE_REF[jenis].test(String(ref));

const berhak = async (env, akun, jenis, ref) => (jenis === "organisasi" ? orgBerhak(env, akun.id, ref) : (await wilayahKode(env, akun)) === ref);
const jejak = (env, akun, aksi, tabel, barisId, ringkas) =>
  env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ?, ? WHERE changes() > 0")
    .bind(akun.id, akun.peran, aksi, tabel, String(barisId).slice(0, 80), JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }));
const BERKAS_KOLOM = "id, tipe, ukuran, nama";
const berkasHalaman = async (env, jenis, ref) => (await env.DB.prepare(`SELECT ${BERKAS_KOLOM} FROM halaman_berkas WHERE jenis = ? AND ref = ? ORDER BY id`).bind(jenis, ref).all()).results;
/** id berkas yang dipakai sebuah isi (teks JSON): kunci "gambar" dan "berkas". */
const dipakai = (teksIsi) => new Set([...String(teksIsi ?? "").matchAll(/"(?:gambar|berkas)":(\d+)/g)].map((m) => Number(m[1])));
const terbitBaris = (env, jenis, ref) => env.DB.prepare("SELECT isi, terbit_pada FROM halaman_terbit WHERE jenis = ? AND ref = ?").bind(jenis, ref).first();
const keluarTerbit = (t) => (t ? { ...JSON.parse(t.isi), terbit_pada: t.terbit_pada } : null);

// Versi terbit untuk semua akun masuk; kelola = akun ini pengelola halaman itu.
export async function halamanLembagaBaca(env, akun, jenis, ref) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const t = await terbitBaris(env, jenis, ref);
    const semua = t ? await berkasHalaman(env, jenis, ref) : [], pakai = dipakai(t?.isi);
    return { terbit: keluarTerbit(t), berkas: semua.filter((b) => pakai.has(b.id)), kelola: await berhak(env, akun, jenis, ref) };
  });
}

export async function halamanLembagaKelola(env, akun, jenis, ref) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    if (!(await berhak(env, akun, jenis, ref))) return undefined;
    const d = await env.DB.prepare("SELECT isi, status, versi, catatan, diubah FROM halaman_draf WHERE jenis = ? AND ref = ?").bind(jenis, ref).first();
    const t = await terbitBaris(env, jenis, ref);
    return { draf: d ? { ...d, isi: JSON.parse(d.isi) } : null, terbit: keluarTerbit(t), berkas: await berkasHalaman(env, jenis, ref) };
  });
}

// isi = { blok } yang SUDAH divalidasi rute. Berkas yang dirujuk wajib milik halaman ini dan jenisnya cocok. Menyimpan menarik draf dari antrean.
export async function halamanLembagaSimpan(env, akun, jenis, ref, isi) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    if (!(await berhak(env, akun, jenis, ref))) return undefined;
    const tipe = new Map((await berkasHalaman(env, jenis, ref)).map((b) => [b.id, b.tipe]));
    const s = JSON.stringify(isi);
    for (const m of s.matchAll(/"(gambar|berkas)":(\d+)/g)) {
      const t = tipe.get(Number(m[2]));
      if (!t || (m[1] === "gambar" && !t.startsWith("image/"))) throw salah("berkas bukan milik halaman ini");
    }
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO halaman_draf (jenis, ref, isi, penyunting) VALUES (?, ?, ?, ?)
          ON CONFLICT (jenis, ref) DO UPDATE SET isi = excluded.isi, penyunting = excluded.penyunting, status = 'draf', versi = versi + 1, catatan = NULL, diubah = unixepoch()
          RETURNING versi`).bind(jenis, ref, s, akun.id),
        jejak(env, akun, "ubah", "halaman_draf", `${jenis}:${ref}`, "simpan draf halaman"),
      ]);
      return { versi: u.results[0].versi };
    } catch (e) { throw terjemah(e); }
  });
}

// { ubah: 0 } = tidak ada draf yang bisa dikirim (belum disimpan, atau sudah menunggu).
export async function halamanLembagaKirim(env, akun, jenis, ref) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    if (!(await berhak(env, akun, jenis, ref))) return undefined;
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE halaman_draf SET status = 'menunggu', pengirim = ?, dikirim_pada = ?, catatan = NULL WHERE jenis = ? AND ref = ? AND status IN ('draf','ditolak') AND isi <> '{\"blok\":[]}'").bind(akun.id, kini(), jenis, ref),
      jejak(env, akun, "kirim", "halaman_draf", `${jenis}:${ref}`, "kirim halaman untuk ditinjau"),
    ]);
    return { ubah: u.meta.changes };
  });
}

// Hak diperiksa SEBELUM rute menulis ke R2. { penuh } bila jumlah berkas sudah maksimum.
export async function halamanLembagaBolehUnggah(env, akun, jenis, ref) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    if (!(await berhak(env, akun, jenis, ref))) return undefined;
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM halaman_berkas WHERE jenis = ? AND ref = ?").bind(jenis, ref).first();
    return { penuh: r.n >= HALAMAN_LEMBAGA_MAKS_BERKAS };
  });
}
export async function halamanLembagaBerkasBaru(env, akun, jenis, ref, b) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    if (!(await berhak(env, akun, jenis, ref))) throw tolak("halaman: bukan pengelola");
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO halaman_berkas (jenis, ref, akun_id, kunci, tipe, ukuran, nama) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(jenis, ref, akun.id, b.kunci, b.tipe, b.ukuran, b.nama),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tambah', 'halaman_berkas', CAST(last_insert_rowid() AS TEXT), ?)").bind(akun.id, akun.peran, JSON.stringify({ ringkas: `unggah ${jenis}:${ref}` })),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
// Dipakai versi terbit: semua akun masuk. Selain itu hanya pengelola dan admin. undefined = 404.
export async function halamanLembagaBerkas(env, akun, id) {
  gerbangMasuk(akun);
  if (!RE_ID.test(String(id))) return undefined;
  return tanpaTabel(async () => {
    const b = await env.DB.prepare("SELECT id, jenis, ref, kunci, tipe, nama FROM halaman_berkas WHERE id = ?").bind(Number(id)).first();
    if (!b) return undefined;
    if (ADM_HAK.includes(akun.peran) || dipakai((await terbitBaris(env, b.jenis, b.ref))?.isi).has(b.id)) return b;
    return (await berhak(env, akun, b.jenis, b.ref)) ? b : undefined;
  });
}
// Hanya berkas yang tidak dipakai draf maupun versi terbit. { dipakai: true } = masih dipakai.
export async function halamanLembagaBerkasHapus(env, akun, id) {
  gerbangMasuk(akun);
  if (!RE_ID.test(String(id))) return undefined;
  return tanpaTabel(async () => {
    const b = await env.DB.prepare("SELECT id, jenis, ref, kunci FROM halaman_berkas WHERE id = ?").bind(Number(id)).first();
    if (!b || !(await berhak(env, akun, b.jenis, b.ref))) return undefined;
    const d = await env.DB.prepare("SELECT isi FROM halaman_draf WHERE jenis = ? AND ref = ?").bind(b.jenis, b.ref).first();
    if (dipakai(d?.isi).has(b.id) || dipakai((await terbitBaris(env, b.jenis, b.ref))?.isi).has(b.id)) return { dipakai: true };
    await env.DB.batch([
      env.DB.prepare("DELETE FROM halaman_berkas WHERE id = ?").bind(b.id),
      jejak(env, akun, "hapus", "halaman_berkas", b.id, `hapus berkas ${b.jenis}:${b.ref}`),
    ]);
    return { kunci: b.kunci };
  });
}

// ---- admin
const SARING = {
  menunggu: "d.status = 'menunggu'",
  ditolak: "d.status = 'ditolak'",
  terbit: "EXISTS (SELECT 1 FROM halaman_terbit t WHERE t.jenis = d.jenis AND t.ref = d.ref)",
};
export async function halamanLembagaAntrean(env, akun, status, hal = 1) {
  gerbangAdm(akun);
  if (!Object.hasOwn(SARING, status)) throw salah("antrean tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT d.id, d.jenis, d.ref, d.status, d.versi, d.catatan, d.dikirim_pada, d.diputus_pada, a.nama AS pengirim FROM halaman_draf d LEFT JOIN akun a ON a.id = d.pengirim
        WHERE ${SARING[status]} ORDER BY d.dikirim_pada DESC, d.id DESC LIMIT ? OFFSET ?`).bind(HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM halaman_draf d WHERE ${SARING[status]}`),
    ]);
    return { baris: b.results, total: c.results[0].n, per: HALAMAN_ADM };
  });
}
export async function halamanLembagaRinci(env, akun, id) {
  gerbangAdm(akun);
  if (!RE_ID.test(String(id))) return undefined;
  return tanpaTabel(async () => {
    const d = await env.DB.prepare("SELECT id, jenis, ref, isi, status, versi FROM halaman_draf WHERE id = ?").bind(Number(id)).first();
    if (!d) return undefined;
    return { ...d, isi: JSON.parse(d.isi), terbit: keluarTerbit(await terbitBaris(env, d.jenis, d.ref)), berkas: await berkasHalaman(env, d.jenis, d.ref) };
  });
}
// setuju | tolak: hanya dari 'menunggu' dengan versi yang sama (putus sekali). cabut: hapus versi terbit. Penyetuju bukan penyunting atau pengirim.
export async function halamanLembagaPutus(env, akun, id, aksi, { versi = null, catatan = null } = {}) {
  gerbangAdm(akun);
  if (!RE_ID.test(String(id)) || !["setuju", "tolak", "cabut"].includes(aksi)) throw salah("putusan tidak sah");
  if (aksi !== "cabut" && !Number.isInteger(versi)) throw salah("versi wajib");
  return tanpaTabel(async () => {
    const d = await env.DB.prepare("SELECT id, jenis, ref, penyunting, pengirim FROM halaman_draf WHERE id = ?").bind(Number(id)).first();
    if (!d) return undefined;
    if (aksi === "setuju" && (d.pengirim === akun.id || d.penyunting === akun.id)) throw tolak("halaman: tidak boleh menyetujui kiriman sendiri");
    try {
      if (aksi === "cabut") {
        // catatan ditulis hanya selagi masih terbit (sebelum DELETE): cabut kedua tidak menimpa catatan pertama
        const [, u] = await env.DB.batch([
          env.DB.prepare("UPDATE halaman_draf SET status = CASE status WHEN 'disetujui' THEN 'draf' ELSE status END, catatan = ? WHERE id = ? AND EXISTS (SELECT 1 FROM halaman_terbit t WHERE t.jenis = halaman_draf.jenis AND t.ref = halaman_draf.ref)").bind(catatan, d.id),
          env.DB.prepare("DELETE FROM halaman_terbit WHERE jenis = ? AND ref = ?").bind(d.jenis, d.ref),
          jejak(env, akun, "cabut", "halaman_terbit", `${d.jenis}:${d.ref}`, catatan),
        ]);
        return { ubah: u.meta.changes };
      }
      const putus = env.DB.prepare("UPDATE halaman_draf SET status = ?, catatan = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'menunggu' AND versi = ?")
        .bind(aksi === "setuju" ? "disetujui" : "ditolak", catatan, kini(), akun.id, d.id, versi);
      const catat = jejak(env, akun, "tinjau", "halaman_draf", d.id, `halaman ${d.jenis}:${d.ref} ${aksi}`);
      if (aksi === "tolak") return { ubah: (await env.DB.batch([putus, catat]))[0].meta.changes };
      // salin ke terbit dalam batch yang sama, dengan syarat yang sama dengan UPDATE (dijalankan sebelum status berubah)
      const [, u] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO halaman_terbit (jenis, ref, isi, disetujui_oleh) SELECT jenis, ref, isi, ? FROM halaman_draf WHERE id = ? AND status = 'menunggu' AND versi = ?
          ON CONFLICT (jenis, ref) DO UPDATE SET isi = excluded.isi, terbit_pada = unixepoch(), disetujui_oleh = excluded.disetujui_oleh`).bind(akun.id, d.id, versi),
        putus, catat,
      ]);
      return { ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}
