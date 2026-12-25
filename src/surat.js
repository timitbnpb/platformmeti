// surat.js: kontak langsung dan kotak masuk (migrasi 0063). Akun hanya menyentuh percakapan yang diikutinya (selain itu 404); admin hanya pesan yang dilaporkan beserta sekitarnya.
import * as hak from "./hak.js";
import { adaMetadata } from "./agenda.js";
import { denganLampiran, namaAman, sniff } from "./pesan.js";
import { acak, bacaBody, formTerbatas, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const TOLAK = (kode, status) => json({ galat: kode, kode }, status, PRIVAT);
const RE_ID = /^\d{1,12}$/, RE_REF = /^[A-Za-z0-9_-]{2,60}$/;
const KONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const MAKS_LAMPIRAN = 5 * 1024 * 1024;
export const BATAS_BARU_HARI = 10, BATAS_PESAN_JAM = 60;
const LAMPIRAN_TIPE = ["image/png", "image/jpeg", "image/webp", "application/pdf"];

const teksSah = (v, min, maks) => (typeof v === "string" && v.trim().length >= min && v.trim().length <= maks && !KONTROL.test(v) ? v.trim() : null);
/** "akun:12" | "org:ix_arko" | "orang:o_1" -> { jenis, ref } atau null */
export const bacaKe = (v) => { const [jenis, ref, lebih] = String(v ?? "").split(":"); return lebih === undefined && ["akun", "org", "orang"].includes(jenis) && (jenis === "akun" ? RE_ID : RE_REF).test(ref ?? "") ? { jenis, ref } : null; };

// multipart (isi, ke?, berkas?) atau JSON tanpa berkas
async function bacaMasukan(req) {
  const ct = req.headers.get("content-type") || "";
  if (/^application\/json/i.test(ct)) return { f: await bacaBody(req, 8192), berkas: null };
  if (!/^multipart\/form-data/i.test(ct)) throw new Galat("masukan_salah", 415);
  const fd = await formTerbatas(req, MAKS_LAMPIRAN + 65536);
  const f = { isi: fd.get("isi"), ke: fd.get("ke") }, b = fd.get("berkas");
  if (typeof b === "string") throw new Galat("masukan_salah", 415);
  if (b == null || b.size === 0) return { f, berkas: null };
  if (b.size > MAKS_LAMPIRAN) throw new Galat("terlalu_besar");
  const data = new Uint8Array(await b.arrayBuffer()), tipe = sniff(data);
  if (!LAMPIRAN_TIPE.includes(tipe)) throw new Galat("masukan_salah", 415);
  if (tipe !== "application/pdf" && adaMetadata(data, tipe === "image/jpeg" ? "jpg" : tipe.slice(6))) return { f, berkas: null, metadata: true };
  return { f, berkas: { data, tipe, nama: namaAman(b.name) } };
}

// Penjaga bersama dua rute kirim: hak kirim, laju per jam, isi, lampiran. Hasil { res } bila ditolak.
async function siapKirim(req, env, akun) {
  const h = await hak.suratHenti(env, akun);
  if (!h) return { res: NONAKTIF() };
  if (h.sampai) return { res: TOLAK("kirim_dihentikan", 403) };
  if ((await hak.catatLaju(env, "koreksi:sp" + akun.id, 3600)) > BATAS_PESAN_JAM) return { res: gagal("laju_terlampaui") };
  const m = await bacaMasukan(req);
  if (m.metadata) return { res: TOLAK("foto_bermetadata", 422) };
  const isi = teksSah(m.f.isi, 1, 2000);
  if (!isi) return { res: gagal("masukan_salah", 422) };
  return { f: m.f, isi, berkas: m.berkas };
}
// kunci R2 acak dari server; tulis D1 yang gagal atau ditolak membuang objeknya
const kirim = (env, berkas, tulis) => {
  const kunci = "surat/" + acak(16);
  return denganLampiran(env, berkas, kunci, async (meta) => {
    const r = await tulis(meta && { ...meta, kunci });
    return r && { ...r, ada: !!r.pid };
  });
};

async function layani(env, r) {
  if (!r) return NONAKTIF();
  const m = r.lampiran, o = m && env.BERKAS && (await env.BERKAS.get(m.kunci));
  if (!o) return gagal("tidak_ditemukan");
  const nama = namaAman(m.nama).replace(/[^A-Za-z0-9._ -]/g, "_");
  return new Response(o.body, { headers: { ...PRIVAT, "content-type": m.tipe, "content-disposition": `${m.tipe.startsWith("image/") ? "inline" : "attachment"}; filename="${nama}"`, "content-security-policy": "default-src 'none'; sandbox", "x-content-type-options": "nosniff" } });
}
const ids = (p, ...n) => n.every((k) => RE_ID.test(p.params[k]));
const hasil = (r, status = 200) => {
  if (!r) return NONAKTIF();
  if (r.tidakAda) return gagal("tidak_ditemukan");
  if (r.konflik) return TOLAK("konflik", 409);
  return json(r, status, PRIVAT);
};

export const rute = {
  "GET /api/surat": async (req, env, ctx, p) => {
    const akun = perlu(p), q = new URL(req.url).searchParams, kotak = q.get("kotak") || "masuk";
    if (!hak.SURAT_KOTAK.includes(kotak)) return gagal("masukan_salah", 422);
    return hasil(await hak.suratDaftar(env, akun, kotak, q.get("hal") ?? 1));
  },
  "GET /api/surat/belum": async (req, env, ctx, p) => hasil(await hak.suratBelum(env, perlu(p))),
  "GET /api/surat/tujuan": async (req, env, ctx, p) => {
    const akun = perlu(p), ke = bacaKe(new URL(req.url).searchParams.get("ke"));
    return ke ? hasil(await hak.suratTujuan(env, akun, ke)) : gagal("masukan_salah", 422);
  },
  "GET /api/surat/pilihan": async (req, env, ctx, p) => hasil(await hak.suratPilihan(env, perlu(p))),
  "POST /api/surat/pilihan": async (req, env, ctx, p) => {
    const akun = perlu(p), b = await bacaBody(req, 256);
    return hak.SURAT_TERIMA.includes(b.terima) ? hasil(await hak.suratPilihan(env, akun, b.terima)) : gagal("masukan_salah", 422);
  },

  // percakapan baru: { ke, isi, berkas? }
  "POST /api/surat": async (req, env, ctx, p) => {
    const akun = perlu(p), m = await siapKirim(req, env, akun);
    if (m.res) return m.res;
    const ke = bacaKe(m.f.ke);
    if (!ke) return gagal("masukan_salah", 422);
    const t = await hak.suratTujuan(env, akun, ke);
    if (!t) return NONAKTIF();
    // percakapan yang sudah ada tidak memakan jatah 10 per hari
    if (t.bisa === "langsung" && (await hak.catatLaju(env, "koreksi:sk" + akun.id, 86400)) > BATAS_BARU_HARI) return gagal("laju_terlampaui");
    const r = await kirim(env, m.berkas, (lampiran) => hak.suratMulai(env, akun, ke, { isi: m.isi, lampiran }));
    if (!r) return NONAKTIF();
    if (r.lama) return json({ galat: "percakapan_ada", kode: "percakapan_ada", id: r.lama }, 409, PRIVAT);
    if (r.bisa === "tidak") return gagal("tidak_ditemukan"); // sama dengan akun tanpa kotak masuk
    if (r.bisa === "sekretariat") return TOLAK("lewat_sekretariat", 409);
    if (r.bisa === "diri") return gagal("masukan_salah", 422);
    return json({ id: r.id, pesan_id: r.pid }, 201, PRIVAT);
  },

  "GET /api/surat/:id": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!ids(p, "id")) return gagal("tidak_ditemukan");
    const r = await hak.suratBuka(env, akun, p.params.id);
    if (!r) return NONAKTIF();
    return r.percakapan ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "POST /api/surat/:id": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!ids(p, "id")) return gagal("tidak_ditemukan");
    const m = await siapKirim(req, env, akun);
    if (m.res) return m.res;
    const r = await kirim(env, m.berkas, (lampiran) => hak.suratBalas(env, akun, p.params.id, { isi: m.isi, lampiran }));
    if (!r) return NONAKTIF();
    if (r.tidakAda) return gagal("tidak_ditemukan");
    if (r.menunggu) return TOLAK("menunggu_diterima", 409);
    if (r.tertutup) return TOLAK("percakapan_tertutup", 409);
    return json({ pesan_id: r.pid }, 201, PRIVAT);
  },
  "POST /api/surat/:id/sikap": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!ids(p, "id")) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, 256);
    return ["terima", "tolak", "blokir"].includes(b.aksi) ? hasil(await hak.suratSikap(env, akun, p.params.id, b.aksi)) : gagal("masukan_salah", 422);
  },
  "POST /api/surat/:id/arsip": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!ids(p, "id")) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, 256);
    return typeof b.arsip === "boolean" ? hasil(await hak.suratArsip(env, akun, p.params.id, b.arsip)) : gagal("masukan_salah", 422);
  },
  "POST /api/surat/:id/lapor/:pid": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!ids(p, "id", "pid")) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, 4096), alasan = teksSah(b.alasan, 3, 500);
    if (!alasan) return gagal("masukan_salah", 422);
    if ((await hak.catatLaju(env, "koreksi:sl" + akun.id, 3600)) > 10) return gagal("laju_terlampaui");
    const r = await hak.suratLapor(env, akun, p.params.id, p.params.pid, alasan);
    if (r?.ganda) return TOLAK("konflik", 409);
    return hasil(r, 201);
  },
  "GET /api/surat/:id/berkas/:pid": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return ids(p, "id", "pid") ? layani(env, await hak.suratLampiran(env, akun, p.params.id, p.params.pid)) : gagal("tidak_ditemukan");
  },

  // ---------------- admin ----------------
  "GET /api/admin/surat": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), q = new URL(req.url).searchParams, status = q.get("status") || "baru";
    return hak.SURAT_STATUS_LAPOR.includes(status) ? hasil(await hak.suratLaporDaftar(env, akun, status, q.get("hal") ?? 1)) : gagal("masukan_salah", 422);
  },
  "GET /api/admin/surat/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!ids(p, "id")) return gagal("tidak_ditemukan");
    const r = await hak.suratLaporBuka(env, akun, p.params.id);
    if (!r) return NONAKTIF();
    return r.laporan ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "POST /api/admin/surat/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!ids(p, "id")) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, 512), tutup = b.tutup === true, hari = b.hari ?? 0;
    if (!["tindak", "abaikan"].includes(b.aksi) || !Number.isInteger(hari) || hari < 0 || hari > 90 || (b.aksi === "tindak") !== (tutup || hari > 0)) return gagal("masukan_salah", 422);
    return hasil(await hak.suratLaporPutus(env, akun, p.params.id, { aksi: b.aksi, tutup, hari }));
  },
  "GET /api/admin/surat/:id/berkas/:pid": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    return ids(p, "id", "pid") ? layani(env, await hak.suratLaporLampiran(env, akun, p.params.id, p.params.pid)) : gagal("tidak_ditemukan");
  },
};
