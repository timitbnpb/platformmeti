// perkenalan.js (G45-204, fitur 68, migrasi 0046): permintaan perkenalan lewat sekretariat. Tidak ada kontak di respons mana pun; platform hanya mencatat status.
// Nama sasaran diambil SERVER dari potret publik (orang.json, organisasi.json); id di luar potret (termasuk yang disaring daftar tolak D14 oleh pipa) tidak dapat dituju.
import * as hak from "./hak.js";
import { teks } from "./portal.js";
import { bacaBody, gagal, json, perlu, PRIVAT } from "./util.js";
import orangAlias from "../public/data/orang_alias.json" with { type: "json" };

const RE_REF = /^[A-Za-z0-9_-]{2,60}$/, RE_ID = /^\d{1,12}$/;
const SEKRETARIAT = ["pengurus", "admin", "super"];
const salah = () => gagal("masukan_salah", 422);
const hanyaKunci = (b, kunci) => Object.keys(b).every((k) => kunci.includes(k));
const TIDAK_TERSEDIA = () => json({ galat: "Perkenalan ke pihak ini tidak dapat diajukan.", kode: "konflik", sebab: "tidak_tersedia" }, 409, PRIVAT);
const kuotaPenuh = (sebab) => json({ galat: sebab === "kuota_aktif" ? "Permintaan perkenalan yang berjalan sudah mencapai batas." : "Permintaan perkenalan bulan ini sudah mencapai batas.", kode: "kuota_penuh", sebab }, 409, PRIVAT);

// Cari nama sasaran di potret publik tanpa mengurai JSON besar (CPU): potret dibangun pipa dengan JSON ringkas, id lalu nama berdampingan.
const BERKAS = { orang: "orang", organisasi: "organisasi" };
export async function namaSasaran(env, req, jenis, ref) {
  try {
    const r = await env.ASSETS.fetch(new Request(new URL(`/data/${BERKAS[jenis]}.json`, req.url)));
    if (!r.ok) return null;
    const t = await r.text();
    const i = t.indexOf(`"id":"${ref}","nama":"`);
    if (i < 0) return null;
    const m = t.slice(i, i + 600).match(/^"id":"[^"]*","nama":"((?:[^"\\]|\\.)*)"/);
    return m ? String(JSON.parse(`"${m[1]}"`)).slice(0, 120) : null;
  } catch { return null; }
}

export const rute = {
  // Kirim permintaan: {jenis: orang|organisasi, ref, tujuan, pesan, rujukan?}. Laju 5 per jam per akun.
  "POST /api/perkenalan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 2048);
    if (!hanyaKunci(b, ["jenis", "ref", "tujuan", "pesan", "rujukan"]) || !["orang", "organisasi"].includes(b.jenis) || typeof b.ref !== "string" || !RE_REF.test(b.ref)
      || !hak.TUJUAN_PERKENALAN.includes(b.tujuan) || (b.rujukan != null && (typeof b.rujukan !== "string" || !RE_REF.test(b.rujukan)))) return salah();
    const pesan = teks(b.pesan, 500, { baris: true, wajib: true }); // menolak surel, telepon, dan kata kunci data pribadi
    if (pesan.length < 20) return salah();
    if ((await hak.catatLaju(env, "koreksi:pk" + akun.id, 3600)) > 5) return gagal("laju_terlampaui");
    const ref = (b.jenis === "orang" && orangAlias.alias[b.ref]) || b.ref; // id orang lama dialihkan
    const nama = await namaSasaran(env, req, b.jenis, ref);
    if (!nama) return TIDAK_TERSEDIA();
    const r = await hak.perkenalanBuat(env, akun, { jenis: b.jenis, ref, nama, tujuan: b.tujuan, rujukan: b.rujukan ?? null, pesan });
    if (r.tolak === "kuota_aktif" || r.tolak === "kuota_bulan") return kuotaPenuh(r.tolak);
    if (r.tolak) return TIDAK_TERSEDIA();
    return json({ id: r.id, status: "baru" }, 201, PRIVAT);
  },

  // Permintaan saya (keluar) + sisa kuota.
  "GET /api/perkenalan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return json(await hak.perkenalanSaya(env, akun), 200, PRIVAT);
  },

  // Perkenalan masuk (saya sebagai sasaran), hanya yang sudah ditanyakan sekretariat.
  "GET /api/perkenalan/masuk": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return json({ baris: await hak.perkenalanMasuk(env, akun) }, 200, PRIVAT);
  },

  "GET /api/perkenalan/pilihan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return json(await hak.perkenalanPilihan(env, akun), 200, PRIVAT);
  },

  "PUT /api/perkenalan/pilihan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 128);
    if (!hanyaKunci(b, ["terima"]) || typeof b.terima !== "boolean") return salah();
    return json(await hak.perkenalanPilihan(env, akun, b.terima), 200, PRIVAT);
  },

  // Tarik (pemohon).
  "DELETE /api/perkenalan/:id": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id)) return salah();
    const r = await hak.perkenalanTarik(env, akun, p.params.id);
    return r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // Sasaran menjawab {ya}.
  "POST /api/perkenalan/:id/jawab": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id)) return salah();
    const b = await bacaBody(req, 128);
    if (!hanyaKunci(b, ["ya"]) || typeof b.ya !== "boolean") return salah();
    const r = await hak.perkenalanJawab(env, akun, p.params.id, b.ya);
    return r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // Sekretariat.
  "GET /api/admin/perkenalan": async (req, env, ctx, p) => {
    const akun = perlu(p, SEKRETARIAT);
    return json({ baris: await hak.perkenalanAntrean(env, akun) }, 200, PRIVAT);
  },

  // aksi: tinjau | tanya | tolak | teruskan | selesai. tolak: {alasan}; tanya pada sasaran tanpa akun: {ya, jawab_via}.
  "POST /api/admin/perkenalan/:id/:aksi": async (req, env, ctx, p) => {
    const akun = perlu(p, SEKRETARIAT);
    if (!RE_ID.test(p.params.id) || !["tinjau", "tanya", "tolak", "teruskan", "selesai"].includes(p.params.aksi)) return salah();
    const b = await bacaBody(req, 1024);
    if (!hanyaKunci(b, ["alasan", "ya", "jawab_via"])) return salah();
    const r = await hak.perkenalanPutus(env, akun, p.params.id, p.params.aksi, b);
    return r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik");
  },
};
