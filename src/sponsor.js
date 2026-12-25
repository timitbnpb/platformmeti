// sponsor.js: halaman sponsor (0078, docs/perencanaan/SISTEM-ISIAN.md I-9 dan §4). Tamu membaca yang terbit dan mengirim minat; admin mengisi dan menerbitkan. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { adaMetadata, disposisi, tglSah, tipeGambar } from "./agenda.js";
import { tautanSah } from "../public/inti/isian/spek.js";
import { acak, bacaBiner, bacaBody, Galat, gagal, ipHash, json, KATALOG, perlu, PRIVAT, RE_EMAIL, tipeBerkas } from "./util.js";

const ADM = ["admin", "super"];
const MAKS_LOGO = 2 * 1024 * 1024, MAKS_PROPOSAL = 20 * 1024 * 1024, BATAS_MINAT = 5; // minat per jam per koneksi (hash harian)
const RE_ID = /^\d{1,12}$/;
const CT = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };
const KONTROL = /[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/;
const salah = (medan) => json({ galat: KATALOG.masukan_salah[1], kode: "masukan_salah", medan }, 422, PRIVAT);
const lajuLewat = async (env, akun) => (await hak.catatLaju(env, "koreksi:sp" + akun.id, 3600)) > 240;

// Pemeriksa medan: nilai bersih, null = dikosongkan, undefined = tidak sah.
const teks = (min, maks, baris = false) => (v) => {
  if (v == null) return null;
  if (typeof v !== "string") return undefined;
  const s = v.replace(/\r\n?/g, "\n").trim();
  if (!s) return null;
  return s.length < min || s.length > maks || KONTROL.test(s) || (!baris && s.includes("\n")) ? undefined : s;
};
const angka = (min, maks) => (v) => (v == null || v === "" ? null : Number.isInteger(v) && v >= min && v <= maks ? v : undefined);
const pilih = (opsi) => (v) => (opsi.includes(v) ? v : undefined);
const id = angka(1, 999999999999);
const manfaat = (v) => {
  if (!Array.isArray(v) || v.length > 30) return undefined;
  const d = v.map(teks(1, 300));
  return d.includes(undefined) || d.includes(null) || new TextEncoder().encode(JSON.stringify(d)).length > 8192 ? undefined : d;
};
const situs = (v) => { if (v == null || v === "") return null; const u = tautanSah(v); return u && u.length <= 300 && !/\s/.test(u) ? u : undefined; };
const umum = { urutan: angka(0, 9999), status: pilih(hak.SPONSOR_STATUS) };
const MEDAN = {
  acara: { nama: teks(3, 160), tanggal: (v) => (v == null || v === "" ? null : tglSah(v) ? v : undefined), tempat: teks(1, 160), ringkas: teks(1, 1500, true), ...umum },
  paket: { acara_id: id, nama: teks(2, 120), harga_idr: angka(0, 1e11), catatan_harga: teks(1, 200), manfaat, kuota: angka(1, 1000), ...umum },
  logo: { nama: teks(2, 160), situs, acara_id: id, tahun: angka(1999, 2100), izin_catatan: teks(5, 500, true), ...umum },
};
const MINAT = { lembaga: teks(2, 160), nama: teks(2, 120), jabatan: teks(1, 120), acara_id: id, paket_id: id, bentuk: teks(1, 40), pesan: teks(1, 2000, true),
  surel: (v) => { const s = typeof v === "string" ? v.trim().toLowerCase() : ""; return s.length >= 5 && s.length <= 160 && !KONTROL.test(s) && RE_EMAIL.test(s) ? s : undefined; },
  telepon: (v) => { if (v == null || v === "") return null; const s = typeof v === "string" ? v.replace(/[\s().-]/g, "") : ""; return /^\+?\d{6,18}$/.test(s) ? s : undefined; } };
const TAK_KOSONG = ["nama", "lembaga", "izin_catatan", "urutan", "status"];
/** { d, medan }: d berisi medan yang dikirim (atau semua bila penuh), medan = nama yang tidak sah atau wajib tetapi kosong. */
function periksa(spek, b, { penuh = false, wajib = [] } = {}) {
  const d = {}, medan = [];
  for (const [k, f] of Object.entries(spek)) {
    if (!penuh && !(k in b) && !wajib.includes(k)) continue;
    d[k] = f(b[k]);
    if (d[k] === undefined || (d[k] === null && TAK_KOSONG.includes(k))) medan.push(k);
  }
  return { d, medan };
}
const tabelSah = (p, daftar) => Object.hasOwn(daftar, p.params.tabel);
const alamat = ({ ada, ...r }, medan, jalur) => ({ ...r, [medan]: ada ? jalur + r.id : null });
const berkasTamu = async (env, p, tabel) => {
  if (!RE_ID.test(p.params.id) || !env.BERKAS) return null;
  const r = await hak.sponsorBerkasTerbit(env, tabel, Number(p.params.id)), o = r && (await env.BERKAS.get(r.kunci));
  return o ? { badan: o.body, nama: r.nama, tipe: CT[r.kunci.split(".").pop()] } : null;
};
const AMAN = { "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" };

export const rute = {
  /* tamu: hanya yang terbit */
  "GET /api/sponsor": async (req, env) => {
    const r = await hak.sponsorTerbit(env);
    return json({ acara: r.acara.map((a) => alamat(a, "proposal_url", "/api/sponsor/proposal/")), paket: r.paket, logo: r.logo.map((l) => alamat(l, "logo_url", "/api/sponsor/logo/")) }, 200, PRIVAT);
  },
  "GET /api/sponsor/proposal/:id": async (req, env, ctx, p) => {
    const b = await berkasTamu(env, p, "acara");
    return b ? new Response(b.badan, { headers: { ...PRIVAT, ...AMAN, "content-type": b.tipe, "content-disposition": disposisi(b.nama || "proposal.pdf") } }) : gagal("tidak_ditemukan");
  },
  "GET /api/sponsor/logo/:id": async (req, env, ctx, p) => {
    const b = await berkasTamu(env, p, "logo");
    return b ? new Response(b.badan, { headers: { ...AMAN, "cache-control": "private, max-age=300", "content-type": b.tipe } }) : gagal("tidak_ditemukan");
  },
  // { lembaga, nama, jabatan?, surel, telepon?, acara_id?, paket_id?, bentuk?, pesan?, setuju: true, situs_web (jebakan, harus kosong) }
  "POST /api/sponsor/minat": async (req, env) => {
    const b = await bacaBody(req, 16000), ip = await ipHash(env, req);
    if ((await hak.sistem.catatLaju(env, "koreksi:sp-ip-" + ip, 3600)) > BATAS_MINAT) return gagal("laju_terlampaui");
    if (b.situs_web) return json({ ok: true }, 201, PRIVAT); // jebakan madu terisi = bot: pura-pura sukses, tidak ada yang disimpan
    const { d, medan } = periksa(MINAT, b, { penuh: true });
    if (b.setuju !== true) medan.push("setuju");
    if (medan.length) return salah(medan);
    return (await hak.sponsorMinatBaru(env, d, ip)) ? json({ ok: true }, 201, PRIVAT) : salah([d.paket_id ? "paket_id" : "acara_id"]);
  },

  /* admin */
  "GET /api/admin/sponsor": async (req, env, ctx, p) => {
    const r = await hak.sponsorAdmin(env, perlu(p, ADM));
    return json({ ...r, acara: r.acara.map((a) => ({ ...a, ada: !!a.ada })), logo: r.logo.map((l) => ({ ...l, ada: !!l.ada })) }, 200, PRIVAT);
  },
  // Medan yang tidak dikirim tidak berubah; :id = baru menambah.
  "PUT /api/admin/sponsor/:tabel/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), { tabel } = p.params, baru = p.params.id === "baru";
    if (!tabelSah(p, MEDAN) || !(baru || RE_ID.test(p.params.id))) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const b = await bacaBody(req, 32768), asing = Object.keys(b).filter((k) => !Object.hasOwn(MEDAN[tabel], k));
    const { d, medan } = periksa(MEDAN[tabel], b, { wajib: baru ? (tabel === "logo" ? ["nama", "izin_catatan"] : ["nama"]) : [] });
    if (asing.length || medan.length || !Object.keys(d).length) return salah([...medan, ...asing.map((k) => k.slice(0, 40))]);
    const r = await hak.sponsorSimpan(env, akun, tabel, baru ? null : Number(p.params.id), d);
    return r ? json(r, baru ? 201 : 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  // Badan mentah: acara = proposal PDF paling besar 20 MB (?nama=<nama berkas>), logo = JPEG, PNG, atau WebP paling besar 2 MB. Berkas lama digantikan.
  "POST /api/admin/sponsor/:tabel/:id/berkas": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), { tabel } = p.params, no = Number(p.params.id), acara = tabel === "acara";
    if (!tabelSah(p, hak.SPONSOR_BERKAS) || !RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (!env.BERKAS) return gagal("layanan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    if (!(await hak.sponsorAda(env, akun, tabel, no))) return gagal("tidak_ditemukan");
    const badan = await bacaBiner(req, acara ? MAKS_PROPOSAL : MAKS_LOGO);
    const tipe = acara ? (tipeBerkas(badan)?.[1] === "pdf" ? "pdf" : null) : tipeGambar(badan)?.[1];
    if (!tipe) return gagal("masukan_salah", 415);
    if (!acara && adaMetadata(badan, tipe)) return gagal("masukan_salah"); // EXIF atau GPS tidak boleh tersimpan
    const nama = (new URL(req.url).searchParams.get("nama") || "").replace(/[\u0000-\u001f\u007f/\\]/g, " ").replace(/\.[a-z0-9]{1,5}$/i, "").trim().slice(0, 120) || "proposal";
    const kunci = `sponsor/${acak(16)}.${tipe}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT[tipe] } });
    let r;
    try { r = await hak.sponsorBerkasPasang(env, akun, tabel, no, { kunci, nama: nama + ".pdf" }); }
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (!r) { await env.BERKAS.delete(kunci).catch(() => {}); return gagal("tidak_ditemukan"); }
    if (r.lama) await env.BERKAS.delete(r.lama).catch(() => {});
    return json({ ok: true }, 201, PRIVAT);
  },
  "POST /api/admin/sponsor/minat/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const b = await bacaBody(req, 8192);
    if (Object.keys(b).some((k) => !["status", "catatan"].includes(k))) throw new Galat("masukan_salah");
    const { d, medan } = periksa({ status: pilih(hak.SPONSOR_MINAT_STATUS), catatan: teks(1, 1000, true) }, b, { wajib: ["status"] });
    if (medan.length) return salah(medan);
    return (await hak.sponsorMinatUbah(env, akun, Number(p.params.id), d)) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
};
