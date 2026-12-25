// src/hak/naskah_kebijakan.js: satu-satunya pintu D1 untuk naskah kebijakan, izin penulisnya, dan kliping (0090, PENGETAHUAN-MITRA K-1, K-2). Rute di src/naskah_kebijakan.js.
// K-1: selain admin hanya menerima naskah aktif yang izin terakhirnya "diberikan". Naskah lain tidak ikut daftar, cari, hitungan, rincian, atau berkas.
// Jalur berkas di arsip sekretariat dan catatan izin hanya untuk admin. Izin hanya bertambah (trigger 0090).
import { ADM_HAK, gerbangAdm, gerbangMasuk, jejakAdm, mk, salah, tanpaTabel, terjemah } from "./inti.js";
import { muatanUnitBaru } from "./unit.js";

export const NK_JENIS = ["naskah_kebijakan", "kajian", "kertas_kerja"];
export const NK_ASAL = ["pusat", "bidang", "wilayah", "komite", "institute", "energi_muda"];
export const NK_KEDUDUKAN = ["pandangan_penulis", "posisi_resmi"];
export const NK_IZIN = ["diberikan", "ditolak", "dicabut"];
export const NK_KOLOM = ["judul", "jenis", "asal", "asal_rinci", "kode_prov", "penulis", "kedudukan", "ringkas", "tema", "bahasa", "tanggal", "berkas_jalur", "status"];
export const NK_PER = 20;
export const KLIPING_KOLOM = ["judul", "media", "url", "tanggal", "kegiatan", "acara", "status"];
export const KLIPING_PER = 20;

const IZIN = "(SELECT z.status FROM naskah_izin z WHERE z.naskah_id = n.id ORDER BY z.id DESC LIMIT 1)";
const SERI = "CASE WHEN n.seri_tahun IS NOT NULL THEN 'NK-METI/' || n.seri_tahun || '/' || printf('%03d', n.seri_urut) END AS nomor_seri";
const BACA = `n.id, n.judul, n.jenis, n.asal, n.asal_rinci, n.kode_prov, n.penulis, n.kedudukan, n.ringkas, n.tema, n.bahasa, n.tanggal, ${SERI}, n.berkas_kunci IS NOT NULL AS ada_berkas, n.berkas_nama, n.berkas_ukuran`;
const BACA_ADM = `${BACA}, n.berkas_jalur, n.status, n.muatan_id, n.dibuat, n.diubah, coalesce(${IZIN}, 'belum') AS izin`;
const adm = (akun) => ADM_HAK.includes(akun.peran);
// Satu klausa untuk daftar, hitungan, rincian, dan berkas.
function lihat(akun) {
  gerbangMasuk(akun);
  return adm(akun) ? "1" : `n.status = 'aktif' AND ${IZIN} = 'diberikan'`;
}
const rapi = (r) => ({ ...r, ada_berkas: !!r.ada_berkas });

export async function naskahKebijakanDaftar(env, akun, f = {}) {
  const syarat = [lihat(akun)], nilai = [];
  for (const k of ["jenis", "asal", "kode_prov", "kedudukan"]) if (f[k]) { syarat.push(`n.${k} = ?`); nilai.push(f[k]); }
  if (f.izin && adm(akun)) { syarat.push(`coalesce(${IZIN}, 'belum') = ?`); nilai.push(f.izin); }
  if (f.q) { syarat.push("instr(lower(n.judul || ' ' || n.penulis || ' ' || coalesce(n.tema, '') || ' ' || coalesce(n.asal_rinci, '')), lower(?)) > 0"); nilai.push(f.q); }
  const w = syarat.join(" AND "), hal = f.hal || 1;
  return tanpaTabel(async () => {
    const [n, b, a] = await env.DB.batch([
      env.DB.prepare(`SELECT COUNT(*) AS n FROM naskah_kebijakan n WHERE ${w}`).bind(...nilai),
      env.DB.prepare(`SELECT ${adm(akun) ? BACA_ADM : BACA} FROM naskah_kebijakan n WHERE ${w} ORDER BY coalesce(n.tanggal, '') DESC, n.id DESC LIMIT ${NK_PER} OFFSET ?`).bind(...nilai, (hal - 1) * NK_PER),
      env.DB.prepare(`SELECT n.asal AS k, COUNT(*) AS n FROM naskah_kebijakan n WHERE ${lihat(akun)} GROUP BY n.asal`),
    ]);
    return { total: n.results[0].n, per: NK_PER, baris: b.results.map(rapi), hitung: { asal: a.results } };
  });
}

// null = tidak ada atau belum boleh dilihat (rute membalas 404). Riwayat izin hanya untuk admin.
export async function naskahKebijakanRinci(env, akun, id) {
  const w = lihat(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT ${adm(akun) ? BACA_ADM : BACA} FROM naskah_kebijakan n WHERE n.id = ? AND ${w}`).bind(id).first();
    if (!r) return null;
    if (!adm(akun)) return rapi(r);
    const z = await env.DB.prepare("SELECT z.id, z.status, z.bukti, z.tanggal, z.dibuat, k.nama AS oleh_nama FROM naskah_izin z LEFT JOIN akun k ON k.id = z.oleh WHERE z.naskah_id = ? ORDER BY z.id DESC").bind(id).all();
    return { ...rapi(r), riwayat_izin: z.results };
  });
}

export async function naskahKebijakanBerkas(env, akun, id) {
  const w = lihat(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT n.berkas_kunci AS kunci, n.berkas_nama AS nama FROM naskah_kebijakan n WHERE n.id = ? AND n.berkas_kunci IS NOT NULL AND ${w}`).bind(id).first()) ?? null);
}

// id null = baru. d = kolom NK_KOLOM yang sudah divalidasi rute. { id } | null.
export async function naskahKebijakanSimpan(env, akun, id, d) {
  gerbangAdm(akun);
  const kol = Object.keys(d);
  if (!kol.length || kol.some((k) => !NK_KOLOM.includes(k))) throw salah("kolom tidak sah");
  return tanpaTabel(async () => {
    try {
      if (id == null) {
        const r = await env.DB.prepare(`INSERT INTO naskah_kebijakan (${kol.join(", ")}, oleh) VALUES (${kol.map(() => "?").join(", ")}, ?)`).bind(...kol.map((k) => d[k]), akun.id).run();
        await jejakAdm(env, akun, "tambah", "naskah_kebijakan", r.meta.last_row_id, "naskah kebijakan baru").run();
        return { id: r.meta.last_row_id };
      }
      const [r] = await env.DB.batch([
        env.DB.prepare(`UPDATE naskah_kebijakan SET ${kol.map((k) => k + " = ?").join(", ")}, diubah = unixepoch() WHERE id = ?`).bind(...kol.map((k) => d[k]), id),
        jejakAdm(env, akun, "ubah", "naskah_kebijakan", id, "ubah " + kol.join(",")),
      ]);
      return r.meta.changes ? { id } : null;
    } catch (e) { throw terjemah(e); }
  });
}

// { lama } = kunci R2 yang digantikan | null (naskah tidak ada).
export async function naskahKebijakanBerkasPasang(env, akun, id, { kunci, nama, ukuran }) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const [l, r] = await env.DB.batch([
        env.DB.prepare("SELECT berkas_kunci AS lama FROM naskah_kebijakan WHERE id = ?").bind(id),
        env.DB.prepare("UPDATE naskah_kebijakan SET berkas_kunci = ?, berkas_nama = ?, berkas_ukuran = ?, diubah = unixepoch() WHERE id = ?").bind(kunci, nama, ukuran, id),
        jejakAdm(env, akun, "ubah", "naskah_kebijakan", id, "pasang berkas"),
      ]);
      return r.meta.changes ? { lama: l.results[0]?.lama ?? null } : null;
    } catch (e) { throw terjemah(e); }
  });
}

// Catat izin penulis. "diberikan" pertama memberi nomor seri (satu deret per tahun pencatatan); nomor itu tetap walau izin kemudian dicabut.
// { izin, nomor_seri } | null (naskah tidak ada). 409 bila status sama dengan izin terakhir atau mencabut izin yang tidak sedang berlaku.
export async function naskahIzinCatat(env, akun, id, { status, bukti, tanggal }, tahun = new Date().getUTCFullYear()) {
  gerbangAdm(akun);
  if (!NK_IZIN.includes(status)) throw salah("status izin tidak sah");
  return tanpaTabel(async () => {
    const lama = await env.DB.prepare(`SELECT n.id, ${IZIN} AS izin FROM naskah_kebijakan n WHERE n.id = ?`).bind(id).first();
    if (!lama) return null;
    if (lama.izin === status || (status === "dicabut" && lama.izin !== "diberikan")) throw mk("konflik", 409, "izin tidak berubah");
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO naskah_izin (naskah_id, status, bukti, tanggal, oleh) VALUES (?, ?, ?, ?, ?)").bind(id, status, bukti, tanggal, akun.id),
        env.DB.prepare("UPDATE naskah_kebijakan SET seri_tahun = ?1, seri_urut = (SELECT coalesce(MAX(seri_urut), 0) + 1 FROM naskah_kebijakan WHERE seri_tahun = ?1) WHERE id = ?2 AND seri_tahun IS NULL AND ?3 = 'diberikan'").bind(tahun, id, status),
        jejakAdm(env, akun, "tinjau", "naskah_kebijakan", id, "izin penulis " + status),
      ]);
    } catch (e) { throw terjemah(e); }
    const r = await env.DB.prepare(`SELECT ${SERI} FROM naskah_kebijakan n WHERE n.id = ?`).bind(id).first();
    return { izin: status, nomor_seri: r.nomor_seri };
  });
}

/* ---------- kliping ---------- */
const KLIP = "k.id, k.judul, k.media, k.url, k.tanggal, k.kegiatan, k.acara";
export async function klipingDaftar(env, akun, f = {}) {
  gerbangMasuk(akun);
  const syarat = [adm(akun) ? "1" : "k.status = 'tayang'"], nilai = [];
  for (const x of ["kegiatan", "acara"]) if (f[x]) { syarat.push(`k.${x} = ?`); nilai.push(f[x]); }
  if (f.q) { syarat.push("instr(lower(k.judul || ' ' || k.media || ' ' || k.kegiatan), lower(?)) > 0"); nilai.push(f.q); }
  const w = syarat.join(" AND "), hal = f.hal || 1;
  return tanpaTabel(async () => {
    const [n, b, g] = await env.DB.batch([
      env.DB.prepare(`SELECT COUNT(*) AS n FROM kliping k WHERE ${w}`).bind(...nilai),
      env.DB.prepare(`SELECT ${KLIP}${adm(akun) ? ", k.status, k.muatan_id" : ""} FROM kliping k WHERE ${w} ORDER BY coalesce(k.tanggal, '') DESC, k.id DESC LIMIT ${KLIPING_PER} OFFSET ?`).bind(...nilai, (hal - 1) * KLIPING_PER),
      env.DB.prepare(`SELECT k.kegiatan AS k, COUNT(*) AS n, MAX(k.tanggal) AS terakhir FROM kliping k WHERE ${syarat[0]} GROUP BY k.kegiatan ORDER BY terakhir DESC, k LIMIT 200`),
    ]);
    return { total: n.results[0].n, per: KLIPING_PER, baris: b.results, kegiatan: g.results };
  });
}

export async function klipingSimpan(env, akun, id, d) {
  gerbangAdm(akun);
  const kol = Object.keys(d);
  if (!kol.length || kol.some((k) => !KLIPING_KOLOM.includes(k))) throw salah("kolom tidak sah");
  return tanpaTabel(async () => {
    try {
      if (id == null) {
        const r = await env.DB.prepare(`INSERT INTO kliping (${kol.join(", ")}, oleh) VALUES (${kol.map(() => "?").join(", ")}, ?)`).bind(...kol.map((k) => d[k]), akun.id).run();
        await jejakAdm(env, akun, "tambah", "kliping", r.meta.last_row_id, "kliping baru").run();
        return { id: r.meta.last_row_id };
      }
      const [r] = await env.DB.batch([
        env.DB.prepare(`UPDATE kliping SET ${kol.map((k) => k + " = ?").join(", ")}, diubah = unixepoch() WHERE id = ?`).bind(...kol.map((k) => d[k]), id),
        jejakAdm(env, akun, "ubah", "kliping", id, "ubah " + kol.join(",")),
      ]);
      return r.meta.changes ? { id } : null;
    } catch (e) { throw terjemah(e); }
  });
}

/* ---------- muat massal (tabel muatan, 0080) ---------- */
const MUAT = {
  "naskah-kebijakan": { tabel: "naskah_kebijakan", kol: NK_KOLOM.filter((k) => k !== "status"), kunci: "SELECT judul, penulis FROM naskah_kebijakan" },
  kliping: { tabel: "kliping", kol: KLIPING_KOLOM.filter((k) => k !== "status"), kunci: "SELECT url FROM kliping" },
};
// Baris yang sudah ada, untuk menandai ganda di pratinjau.
export async function pengetahuanKunci(env, akun, jenis) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(MUAT[jenis].kunci).all()).results);
}
// Naskah masuk tanpa catatan izin (belum ada izin), jadi tidak tampil ke selain admin. -> id muatan
export async function pengetahuanMuat(env, akun, jenis, m, baris) {
  gerbangAdm(akun);
  const { tabel, kol } = MUAT[jenis];
  return tanpaTabel(async () => {
    try {
      const id = await muatanUnitBaru(env, akun, jenis, m, baris.length);
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO ${tabel} (${kol.join(", ")}, muatan_id, oleh) SELECT ${kol.map((k) => `json_extract(value, '$.${k}')`).join(", ")}, ?2, ?3 FROM json_each(?1)`).bind(JSON.stringify(baris), id, akun.id),
        jejakAdm(env, akun, "tambah", "muatan", id, `muat ${jenis}, ${baris.length} baris`),
      ]);
      return id;
    } catch (e) { throw terjemah(e); }
  });
}
// Syarat tambahan pembatalan (teks tetap): naskah yang sudah punya catatan izin atau berkas tetap ada.
export const PENGETAHUAN_BATAL = {
  "naskah-kebijakan": [["naskah_kebijakan", "AND berkas_kunci IS NULL AND NOT EXISTS (SELECT 1 FROM naskah_izin z WHERE z.naskah_id = naskah_kebijakan.id)"]],
  kliping: [["kliping"]],
};
