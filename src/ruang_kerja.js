// ruang_kerja.js: manajemen organisasi (0067): tugas, KPI, linimasa, pendataan, verifikasi. Hak diputus di hak.js; di sini hanya bentuk masukan.
import * as hak from "./hak.js";
import { bukti, hanyaKunci, pilih, teks } from "./portal.js";
import { bacaBody, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const RE_ID = /^\d{1,12}$/;
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const SALAH = () => new Galat("masukan_salah", 422);
const T = (v, min, maks, baris = false) => { const s = teks(v, maks, { wajib: true, baris }); if (s.length < min) throw SALAH(); return s; };
const tgl = (v) => { if (typeof v !== "string" || !/^20\d{2}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)) || new Date(v + "T00:00:00Z").toISOString().slice(0, 10) !== v) throw SALAH(); return v; };
const idN = (v, wajib = true) => { if (v == null && !wajib) return null; if (!Number.isInteger(v) || v < 1) throw SALAH(); return v; };
const rentang = (b) => { const d = { mulai: tgl(b.mulai), tenggat: tgl(b.tenggat) }; if (d.tenggat < d.mulai) throw SALAH(); return d; };
const laju = async (env, akun) => (await hak.catatLaju(env, "koreksi:rk" + akun.id, 3600)) > 120;
const jadi = (r) => (!r ? NONAKTIF() : r.ada === false ? gagal("tidak_ditemukan") : json({ id: r.id }, 201, PRIVAT));
const ubah = (r) => (!r ? NONAKTIF() : r.ada === false ? gagal("tidak_ditemukan") : r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik"));

/** Murni, diekspor untuk uji: isian sesuai kolom pendataan; urutan nilai = urutan kolom. */
export function periksaIsian(kolom, isi) {
  if (!Array.isArray(isi) || isi.length !== kolom.length) throw SALAH();
  return kolom.map((k, i) => {
    const v = isi[i];
    if (v == null || v === "") { if (k.wajib) throw SALAH(); return null; }
    if (k.jenis === "angka") { if (typeof v !== "number" || !Number.isFinite(v)) throw SALAH(); return v; }
    if (k.jenis === "tanggal") return tgl(v);
    return k.jenis === "tautan" ? bukti(v, true) : teks(v, 500, { wajib: true });
  });
}
function bacaKolom(v) {
  if (!Array.isArray(v) || !v.length || v.length > 12) throw SALAH();
  const k = v.map((x) => { if (!x || typeof x !== "object") throw SALAH(); hanyaKunci(x, ["nama", "jenis", "wajib"]); return { nama: T(x.nama, 2, 80), jenis: pilih(x.jenis, hak.RK_KOLOM), wajib: x.wajib === true }; });
  if (new Set(k.map((x) => x.nama.toLowerCase())).size !== k.length) throw SALAH();
  return k;
}
const tulis = (fn) => async (req, env, ctx, p) => {
  const akun = perlu(p);
  if (p.params?.id !== undefined && !RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
  const b = await bacaBody(req, 16384);
  if (await laju(env, akun)) return gagal("laju_terlampaui");
  return fn(env, akun, b, p.params);
};

export const rute = {
  "GET /api/ruang-kerja": async (req, env, ctx, p) => { const r = await hak.rkRingkas(env, perlu(p)); return r ? json(r, 200, PRIVAT) : NONAKTIF(); },
  "POST /api/ruang-kerja/tugas": tulis(async (env, akun, b) => {
    hanyaKunci(b, ["judul", "uraian", "bidang", "akun_id", "kpi_id", "prioritas", "mulai", "tenggat"]);
    return jadi(await hak.rkTugasBaru(env, akun, { judul: T(b.judul, 3, 160), uraian: teks(b.uraian, 2000, { baris: true }), bidang: pilih(b.bidang, hak.BIDANG_METI, false), akun_id: idN(b.akun_id), kpi_id: idN(b.kpi_id, false), prioritas: pilih(b.prioritas, hak.RK_PRIORITAS), ...rentang(b) }));
  }),
  "POST /api/ruang-kerja/tugas/:id/maju": tulis(async (env, akun, b, { id }) => {
    hanyaKunci(b, ["status", "kemajuan", "isi", "bukti_url"]);
    if (!Number.isInteger(b.kemajuan) || b.kemajuan < 0 || b.kemajuan > 100) throw SALAH();
    return ubah(await hak.rkTugasMaju(env, akun, id, { status: pilih(b.status, hak.RK_STATUS), kemajuan: b.kemajuan, isi: teks(b.isi, 1000, { baris: true }), bukti_url: bukti(b.bukti_url, false) }));
  }),
  "GET /api/ruang-kerja/tugas/:id": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const r = await hak.rkTugasCatatan(env, akun, p.params.id);
    return r === null ? NONAKTIF() : r ? json({ baris: r }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "POST /api/ruang-kerja/kpi": tulis(async (env, akun, b) => {
    hanyaKunci(b, ["nama", "akun_id", "satuan", "sasaran", "arah", "mulai", "tenggat", "cara_ukur"]);
    if (typeof b.sasaran !== "number" || !(b.sasaran > 0) || b.sasaran > 1e15) throw SALAH();
    return jadi(await hak.rkKpiBaru(env, akun, { nama: T(b.nama, 3, 160), akun_id: idN(b.akun_id), satuan: T(b.satuan, 1, 40), sasaran: b.sasaran, arah: pilih(b.arah, ["naik", "turun"]), cara_ukur: T(b.cara_ukur, 5, 500, true), ...rentang(b) }));
  }),
  "POST /api/ruang-kerja/kpi/:id/capaian": tulis(async (env, akun, b, { id }) => {
    hanyaKunci(b, ["tanggal", "nilai", "bukti_url"]);
    if (typeof b.nilai !== "number" || !(b.nilai >= 0) || b.nilai > 1e15 || tgl(b.tanggal) > new Date(Date.now() + 86400e3).toISOString().slice(0, 10)) throw SALAH();
    return jadi(await hak.rkCapaianBaru(env, akun, id, { tanggal: b.tanggal, nilai: b.nilai, bukti_url: bukti(b.bukti_url, true) }));
  }),
  "POST /api/ruang-kerja/data": tulis(async (env, akun, b) => {
    hanyaKunci(b, ["judul", "petunjuk", "kolom", "sasaran", "tenggat"]);
    return jadi(await hak.rkDataBaru(env, akun, { judul: T(b.judul, 3, 160), petunjuk: T(b.petunjuk, 5, 1500, true), kolom: bacaKolom(b.kolom), sasaran: idN(b.sasaran, false), tenggat: tgl(b.tenggat) }));
  }),
  "POST /api/ruang-kerja/data/:id/tutup": tulis(async (env, akun, b, { id }) => ubah(await hak.rkDataTutup(env, akun, id))),
  "POST /api/ruang-kerja/data/:id/isian": tulis(async (env, akun, b, { id }) => {
    hanyaKunci(b, ["isi", "sumber_url"]);
    const kolom = await hak.rkDataKolom(env, akun, id);
    if (kolom === null) return NONAKTIF();
    if (!kolom) return gagal("tidak_ditemukan");
    return jadi(await hak.rkIsianBaru(env, akun, id, periksaIsian(kolom, b.isi), bukti(b.sumber_url, true)));
  }),
  "GET /api/ruang-kerja/data/:id/isian": async (req, env, ctx, p) => {
    const akun = perlu(p), q = new URL(req.url).searchParams, status = q.get("status") || "sah";
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (!["baru", "sah", "tolak"].includes(status)) throw SALAH();
    const r = await hak.rkIsianDaftar(env, akun, p.params.id, status, q.get("hal") ?? 1);
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },
  "POST /api/ruang-kerja/verifikasi/:jenis/:id": tulis(async (env, akun, b, { jenis, id }) => {
    if (!["capaian", "isian"].includes(jenis)) return gagal("tidak_ditemukan");
    hanyaKunci(b, ["aksi", "catatan"]);
    const aksi = pilih(b.aksi, ["sah", "tolak"]), catatan = teks(b.catatan, 500);
    if (aksi === "tolak" && (!catatan || catatan.length < 5)) throw SALAH();
    return ubah(await hak.rkPutus(env, akun, jenis, id, aksi, catatan));
  }),
};
