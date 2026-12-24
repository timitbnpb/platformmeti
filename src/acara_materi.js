// acara_materi.js (0072): tarif anggota dan umum, bukti bayar peserta, materi dan rekaman acara. D1 hanya lewat hak.js.
// Tidak ada pembayaran otomatis: bukti diunggah peserta, disetujui admin.
import * as hak from "./hak.js";
import { CT_DOK, disposisi, tipeDokumen } from "./agenda.js";
import { acara } from "./event.js";
import { hanyaKunci, pilih, teks, url } from "./portal.js";
import { acak, bacaBiner, bacaBody, formTerbatas, gagal, Galat, json, perlu, PRIVAT, tipeBerkas } from "./util.js";

const ADM = ["admin", "super"], RE_ID = /^\d{1,12}$/, MAKS_BUKTI = 5 * 1024 * 1024, MAKS_MATERI = 20 * 1024 * 1024;
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const SALAH = () => new Galat("masukan_salah", 422);
const lajuLewat = async (env, kunci, n) => (await hak.catatLaju(env, kunci, 3600)) > n;
const tarif = (v) => { if (v === null) return null; if (Number.isInteger(v) && v >= 0 && v <= 100000000) return v; throw SALAH(); };
const sajikan = (o, kepala) => new Response(o.body, { headers: { ...PRIVAT, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox", ...kepala } });

export const rute = {
  // Tarif, tagihan milik akun ini, dan materi (judul + syarat selalu terlihat; isi hanya bila berhak).
  "GET /api/acara/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), id = p.params.id;
    if (!(await acara(env, req, id, akun))) return gagal("tidak_ditemukan");
    const t = await hak.acaraTagihan(env, id, akun.id);
    if (!t) return NONAKTIF();
    const materi = (await hak.acaraMateriDaftar(env, akun, id)).map((m) => ({ id: m.id, judul: m.judul, jenis: m.jenis, akses: m.akses, boleh: m.boleh, url: m.boleh ? m.url : null }));
    return json({ ...t, materi }, 200, PRIVAT);
  },
  "PUT /api/acara/:id/tarif": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), b = await bacaBody(req, 512);
    hanyaKunci(b, ["anggota", "umum"]);
    const a = tarif(b.anggota ?? null), u = tarif(b.umum ?? null);
    if (!(await acara(env, req, p.params.id, akun))) return gagal("tidak_ditemukan");
    const r = await hak.acaraTarifAtur(env, akun, p.params.id, a, u);
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },
  // Badan = berkas mentah. Jumlah tagihan dihitung server.
  "POST /api/acara/:id/bayar": async (req, env, ctx, p) => {
    const akun = perlu(p), id = p.params.id;
    if (!env.BERKAS) return NONAKTIF();
    if (!(await acara(env, req, id, akun))) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, "koreksi:ab" + akun.id, 10)) return gagal("laju_terlampaui");
    const t = await hak.acaraTagihan(env, id, akun.id);
    if (!t) return NONAKTIF();
    if (!t.orang) return gagal("tidak_ditemukan");
    if (!t.kurang || t.bayar?.status === "baru") return gagal("konflik");
    const badan = new Uint8Array(await bacaBiner(req, MAKS_BUKTI)), jenis = tipeBerkas(badan);
    if (!jenis) return gagal("masukan_salah", 415);
    const kunci = `acara/bukti/${acak(16)}.${jenis[1]}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: jenis[0] } });
    try {
      const r = await hak.acaraBayarKirim(env, akun, id, { jumlah: t.kurang, kunci, tipe: jenis[0] });
      return json(r, 201, PRIVAT);
    } catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
  },
  "GET /api/acara/bayar/:id/bukti": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id) || !env.BERKAS) return gagal("tidak_ditemukan");
    const f = await hak.acaraBayarBerkas(env, akun, p.params.id);
    if (f === null) return NONAKTIF();
    const o = f && (await env.BERKAS.get(f.kunci));
    return o ? sajikan(o, { "content-type": f.tipe }) : gagal("tidak_ditemukan");
  },
  "GET /api/admin/acara-bayar": async (req, env, ctx, p) => {
    const r = await hak.acaraBayarAntrean(env, perlu(p, ADM));
    return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF();
  },
  "POST /api/admin/acara-bayar/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), b = await bacaBody(req, 2048);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    hanyaKunci(b, ["aksi", "alasan"]);
    const aksi = pilih(b.aksi, ["setuju", "tolak"]), alasan = teks(b.alasan, 300);
    if (aksi === "tolak" && !alasan) throw SALAH();
    const r = await hak.acaraBayarPutus(env, akun, p.params.id, aksi, alasan || null);
    if (!r) return NONAKTIF();
    return r.tidakAda ? gagal("tidak_ditemukan") : r.sendiri ? gagal("dilarang") : r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik");
  },
  // multipart: judul, akses, lalu berkas (PDF atau PPTX, 20 MB) atau url video https.
  "POST /api/acara/:id/materi": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = p.params.id;
    if (!(await acara(env, req, id, akun))) return gagal("tidak_ditemukan");
    if (!/^multipart\/form-data/i.test(req.headers.get("content-type") || "")) return gagal("masukan_salah", 415);
    const f = await formTerbatas(req, MAKS_MATERI + 65536);
    const m = { event_id: id, judul: teks(f.get("judul"), 160, { wajib: true }), akses: pilih(f.get("akses"), ["peserta", "anggota", "akun"]) };
    if (m.judul.length < 3) throw SALAH();
    const b = f.get("berkas");
    if (!b || typeof b === "string" || !b.size) {
      const r = await hak.acaraMateriTambah(env, akun, { ...m, jenis: "video", url: url(f.get("url"), 300, { wajib: true }) });
      return r ? json(r, 201, PRIVAT) : NONAKTIF();
    }
    if (!env.BERKAS) return NONAKTIF();
    if (b.size > MAKS_MATERI) return gagal("terlalu_besar");
    const data = new Uint8Array(await b.arrayBuffer()), nama = String(b.name || "").split(/[\\/]/).pop().slice(-120);
    const tipe = tipeDokumen(data, nama);
    if (tipe !== "pdf" && tipe !== "pptx") return gagal("masukan_salah", 415);
    const kunci = `acara/materi/${acak(16)}.${tipe}`;
    await env.BERKAS.put(kunci, data, { httpMetadata: { contentType: CT_DOK[tipe] } });
    try {
      const r = await hak.acaraMateriTambah(env, akun, { ...m, jenis: "berkas", kunci, nama, tipe });
      if (!r) { await env.BERKAS.delete(kunci).catch(() => {}); return NONAKTIF(); }
      return json(r, 201, PRIVAT);
    } catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
  },
  "DELETE /api/acara/materi/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const r = await hak.acaraMateriHapus(env, akun, p.params.id);
    if (!r) return NONAKTIF();
    if (!r.ada) return gagal("tidak_ditemukan");
    if (r.kunci && env.BERKAS) await env.BERKAS.delete(r.kunci).catch(() => {});
    return json({ ok: true }, 200, PRIVAT);
  },
  "GET /api/acara/materi/:id/berkas": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id) || !env.BERKAS) return gagal("tidak_ditemukan");
    const r = await hak.acaraMateriDaftar(env, akun, null, p.params.id);
    if (r === null) return NONAKTIF();
    const m = r[0];
    if (m?.event_id.startsWith("u-") && !(await acara(env, req, m.event_id, akun))) return gagal("tidak_ditemukan"); // materi event undangan hanya bagi yang boleh melihat eventnya
    const o = m?.boleh && m.jenis === "berkas" && (await env.BERKAS.get(m.kunci));
    return o ? sajikan(o, { "content-type": CT_DOK[m.tipe], "content-disposition": disposisi(m.nama) }) : gagal("tidak_ditemukan");
  },
};
