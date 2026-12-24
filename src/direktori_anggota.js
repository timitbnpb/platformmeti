// direktori_anggota.js (0073): direktori anggota sukarela, kecocokan yang alasannya terbuka. Nomor HP dan surel tidak pernah keluar; kontak lewat /kotak-masuk.
import * as hak from "./hak.js";
import { hanyaKunci, pilih, teks, TEKNOLOGI } from "./portal.js";
import { bacaBody, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

export const KEAHLIAN = ["studi-kelayakan", "perancangan", "pengadaan", "konstruksi", "operasi-pemeliharaan", "pembiayaan", "perizinan", "lingkungan-sosial", "audit-energi", "riset", "pelatihan", "hukum"];
export const PERAN_PASAR = ["investor", "pengembang", "pemasok", "konsultan", "akademisi", "kontraktor", "teknisi"];
const ADM = ["admin", "super"], RE_ID = /^\d{1,12}$/, RE_PROV = /^\d{2}$/, PER = 20;
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const SALAH = () => new Galat("masukan_salah", 422);
const daftar = (v, sah, maks) => { if (!Array.isArray(v) || v.length > maks || v.some((x) => !sah.includes(x)) || new Set(v).size !== v.length) throw SALAH(); return v; };

// Skor terhadap profil pelihat; tiap angka punya alasan yang ditampilkan.
export function cocok(saya, r) {
  const alasan = [];
  if (!saya) return { skor: 0, alasan };
  const irisan = (a, b) => a.filter((x) => b.includes(x));
  const tambah = (k, nilai, bobot) => { if (nilai.length) alasan.push({ k, v: nilai, bobot: bobot * nilai.length }); };
  tambah("dicari", irisan(r.peran, saya.cari_peran), 3);
  tambah("mencari", irisan(r.cari_peran, saya.peran), 2);
  tambah("subsektor", irisan(r.subsektor, [...new Set([...saya.cari_subsektor, ...saya.subsektor])]), 2);
  tambah("wilayah", saya.provinsi && saya.provinsi === r.provinsi ? [r.provinsi] : [], 1);
  return { skor: alasan.reduce((a, x) => a + x.bobot, 0), alasan };
}

export const rute = {
  "GET /api/direktori-anggota": async (req, env, ctx, p) => {
    const akun = perlu(p), q = new URL(req.url).searchParams;
    const r = await hak.dirAnggotaDaftar(env, akun);
    if (!r) return NONAKTIF();
    if (r.dilarang) return gagal("dilarang");
    const saya = (await hak.dirAnggotaSaya(env, akun))?.profil;
    const f = ["subsektor", "keahlian", "peran"].map((k) => [k, q.get(k)]).filter(([, v]) => v), prov = q.get("provinsi");
    const isi = r.baris.filter((x) => x.akun_id !== akun.id && (!prov || x.provinsi === prov) && f.every(([k, v]) => x[k].includes(v)))
      .map((x) => ({ ...x, ...cocok(saya, x) })).sort((a, b) => b.skor - a.skor);
    const hal = Math.min(Math.max(Number(q.get("hal")) || 1, 1), 1000);
    return json({ baris: isi.slice((hal - 1) * PER, hal * PER), total: isi.length, per: PER }, 200, PRIVAT);
  },
  "GET /api/direktori-anggota/saya": async (req, env, ctx, p) => {
    const r = await hak.dirAnggotaSaya(env, perlu(p));
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },
  "PUT /api/direktori-anggota/saya": async (req, env, ctx, p) => {
    const akun = perlu(p), b = await bacaBody(req, 4096);
    hanyaKunci(b, ["ikut", "subsektor", "keahlian", "provinsi", "peran", "cari_peran", "cari_subsektor", "cari"]);
    if (typeof b.ikut !== "boolean" || (b.provinsi && !RE_PROV.test(b.provinsi))) throw SALAH();
    const d = { ikut: b.ikut, subsektor: daftar(b.subsektor, TEKNOLOGI, 9), keahlian: daftar(b.keahlian, KEAHLIAN, 12), peran: daftar(b.peran, PERAN_PASAR, 7),
      cari_peran: daftar(b.cari_peran, PERAN_PASAR, 7), cari_subsektor: daftar(b.cari_subsektor, TEKNOLOGI, 9), provinsi: b.provinsi || null, cari: teks(b.cari, 300) || null };
    if ((await hak.catatLaju(env, "koreksi:da" + akun.id, 3600)) > 30) return gagal("laju_terlampaui");
    const r = await hak.dirAnggotaSimpan(env, akun, d);
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },
  "POST /api/direktori-anggota/sertifikat": async (req, env, ctx, p) => {
    const akun = perlu(p), b = await bacaBody(req, 2048);
    hanyaKunci(b, ["nama", "penerbit", "nomor", "berlaku_sampai"]);
    const s = b.berlaku_sampai || null;
    if (s && !(/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)))) throw SALAH();
    // nomor sertifikat sering deret angka panjang: tidak lewat saringan data pribadi, hanya huruf, angka, dan pemisah
    const nomor = typeof b.nomor === "string" ? b.nomor.trim() : "";
    const d = { nama: teks(b.nama, 160, { wajib: true }), penerbit: teks(b.penerbit, 160, { wajib: true }), nomor, berlaku_sampai: s };
    if (d.nama.length < 3 || d.penerbit.length < 2 || !/^[A-Za-z0-9 ./-]{1,60}$/.test(nomor)) throw SALAH();
    if ((await hak.catatLaju(env, "koreksi:ds" + akun.id, 3600)) > 20) return gagal("laju_terlampaui");
    const r = await hak.dirAnggotaSertTambah(env, akun, d);
    return !r ? NONAKTIF() : r.penuh ? gagal("konflik") : json(r, 201, PRIVAT);
  },
  "DELETE /api/direktori-anggota/sertifikat/:id": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const r = await hak.dirAnggotaSertHapus(env, akun, p.params.id);
    return !r ? NONAKTIF() : r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "GET /api/admin/direktori-anggota/sertifikat": async (req, env, ctx, p) => {
    const r = await hak.dirAnggotaSertAntrean(env, perlu(p, ADM));
    return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF();
  },
  "POST /api/admin/direktori-anggota/sertifikat/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), b = await bacaBody(req, 256);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const r = await hak.dirAnggotaSertPutus(env, akun, p.params.id, pilih(b.status, ["diperiksa", "ditolak"]));
    if (!r) return NONAKTIF();
    return r.tidakAda ? gagal("tidak_ditemukan") : r.sendiri ? gagal("dilarang") : r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik");
  },
};
