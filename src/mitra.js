// mitra.js: register mitra, kerja sama internasional, dan permintaan kerja sama masuk (0090, docs/perencanaan/PENGETAHUAN-MITRA.md K-10, K-11, K-12). D1 hanya lewat hak.js.
// Akun masuk membaca mitra terbit dan mengirim ajakan kerja sama; admin mengisi register, menunjuk penanggung jawab, dan mengatur batas jawab.
import * as hak from "./hak.js";
import { adaMetadata, tipeGambar } from "./agenda.js";
import { acak, bacaBiner, bacaBody, gagal, ipHash, json, perlu, PRIVAT, RE_EMAIL } from "./util.js";
import { ADM, bacaMuatan, balasMuatan, lajuLewat, periksa, periksaBaris, pilih, RE_ID, salahMedan, tanggal, tautan, teks } from "./unit.js";

const MAKS_LOGO = 2 * 1024 * 1024, BATAS_AJAKAN = 5; // ajakan per jam per koneksi (hash harian), sama dengan minat sponsor
const CT = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const AMAN = { "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" };
const KONTROL = /[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/;
const situs = (v) => { const u = tautan(v); return u && u.length > 300 ? undefined : u; };
const bukti = (v) => { const u = tautan(v); return u && /antaranews/i.test(u) ? undefined : u; };
const mulai = (v) => (v == null || v === "" ? null : typeof v === "string" && /^\d{4}(-\d\d(-\d\d)?)?$/.test(v) ? v : undefined);
const ya = (v) => ([true, 1].includes(v) ? 1 : [false, 0, null, undefined].includes(v) ? 0 : undefined);
const idAkun = (v) => (v == null || v === "" ? null : Number.isInteger(v) && v > 0 ? v : undefined);
const MITRA = { nama: teks(2, 160), negara: teks(2, 60), situs, ringkas: teks(1, 600, true), logo_izin: teks(5, 500, true), status: pilih(hak.MITRA_STATUS) };
const HUBUNGAN = { mitra_id: idAkun, jenis: (v) => (v == null || v === "" ? null : pilih(hak.MITRA_JENIS)(v)), lingkup: pilih(["nasional", "internasional"]), bentuk: teks(1, 600, true), tujuan: teks(1, 600, true),
  kegiatan: teks(1, 1000, true), mulai, status: pilih(hak.MITRA_HUBUNGAN_STATUS), bukti_url: bukti, bukti_catatan: teks(1, 500, true), bukti_periksa: tanggal, sah: ya, tampil: pilih(["publik", "internal"]) };
const SPEK = { mitra: MITRA, hubungan: HUBUNGAN };
const TAK_KOSONG = { mitra: ["nama", "status"], hubungan: ["mitra_id", "lingkup", "status", "sah", "tampil"] };
const AJAKAN = { lembaga: teks(2, 160), nama: teks(2, 120), jabatan: teks(1, 120), negara: teks(2, 60), bentuk: pilih(hak.MITRA_BENTUK_MASUK), pesan: teks(10, 2000, true),
  surel: (v) => { const s = typeof v === "string" ? v.trim().toLowerCase() : ""; return s.length >= 5 && s.length <= 160 && !KONTROL.test(s) && RE_EMAIL.test(s) ? s : undefined; },
  telepon: (v) => { if (v == null || v === "") return null; const s = typeof v === "string" ? v.replace(/[\s().-]/g, "") : ""; return /^\+?\d{6,18}$/.test(s) ? s : undefined; } };
// K-10: yang tampil publik wajib berjenis dan punya bukti terbuka atau pengesahan admin (CHECK 0090 menegakkan ulang).
const takTerbukti = (d) => (d.tampil === "publik" && (!d.jenis || !(d.bukti_url || d.sah)) ? ["tampil"] : !d.jenis && d.status && d.status !== "penjajakan" ? ["jenis"] : []);
const { mitra_id: _m, ...HUB_MUAT } = HUBUNGAN;
const MUAT = { nama: MITRA.nama, negara: MITRA.negara, situs, ...HUB_MUAT };
const BAWAAN = { lingkup: "nasional", status: "penjajakan", sah: 0, tampil: "internal" };
const kunciGanda = (x) => `${hak.kunciMitra(x.nama ?? x.kunci)}|${x.jenis ?? ""}|${x.mulai ?? ""}`;
const nomor = (s) => (RE_ID.test(s) ? Number(s) : null);

export const rute = {
  "GET /api/mitra": async (req, env, ctx, p) => {
    const r = await hak.mitraTerbit(env, perlu(p));
    return json({ mitra: r.mitra.map(({ ada_logo, ...m }) => ({ ...m, logo_url: ada_logo ? "/api/mitra/logo/" + m.id : null })), jenis: hak.MITRA_JENIS, bentuk: hak.MITRA_BENTUK_MASUK, batas_hari: hak.MITRA_BATAS_HARI }, 200, PRIVAT);
  },
  "GET /api/mitra/logo/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), id = nomor(p.params.id), kunci = id && env.BERKAS && (await hak.mitraLogo(env, akun, id)), o = kunci && (await env.BERKAS.get(kunci));
    return o ? new Response(o.body, { headers: { ...AMAN, "cache-control": "private, max-age=300", "content-type": CT[kunci.split(".").pop()] } }) : gagal("tidak_ditemukan");
  },
  // { lembaga, nama, jabatan?, surel, telepon?, negara?, bentuk, pesan, setuju: true, situs_web (jebakan, harus kosong) }. Penjagaan sama dengan POST /api/sponsor/minat.
  "POST /api/mitra/ajakan": async (req, env, ctx, p) => {
    const akun = perlu(p), b = await bacaBody(req, 16000), ip = await ipHash(env, req);
    if ((await hak.sistem.catatLaju(env, "koreksi:mt-ip-" + ip, 3600)) > BATAS_AJAKAN) return gagal("laju_terlampaui");
    if (b.situs_web) return json({ ok: true }, 201, PRIVAT); // jebakan madu terisi = bot: pura-pura sukses, tidak ada yang disimpan
    const { situs_web: _s, setuju, ...isi } = b;
    const { d, medan } = periksa(AJAKAN, isi, { wajib: ["lembaga", "nama", "surel", "bentuk", "pesan"] });
    if (setuju !== true) medan.push("setuju");
    if (medan.length) return salahMedan(medan);
    await hak.mitraAjakanBaru(env, { jabatan: null, telepon: null, negara: null, ...d }, ip, akun);
    return json({ ok: true, batas_hari: hak.MITRA_BATAS_HARI }, 201, PRIVAT);
  },

  /* admin */
  "GET /api/admin/mitra": async (req, env, ctx, p) => json(await hak.mitraAdmin(env, perlu(p, ADM)), 200, PRIVAT),
  // Medan yang tidak dikirim tidak berubah; :id = baru menambah. :tabel = mitra | hubungan.
  "PUT /api/admin/mitra/:tabel/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), { tabel } = p.params, baru = p.params.id === "baru", id = baru ? null : nomor(p.params.id);
    if (!Object.hasOwn(SPEK, tabel) || !(baru || id)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa(SPEK[tabel], await bacaBody(req, 32768), { wajib: baru ? (tabel === "mitra" ? ["nama"] : ["mitra_id"]) : [], takKosong: TAK_KOSONG[tabel] });
    if (tabel === "hubungan" && baru) medan.push(...takTerbukti({ ...BAWAAN, ...d }));
    if (medan.length || !Object.keys(d).length) return salahMedan(medan);
    const r = await hak.mitraSimpan(env, akun, tabel, id, d);
    return r ? json(r, baru ? 201 : 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  // Badan mentah JPEG, PNG, atau WebP paling besar 2 MB, tanpa EXIF. Ditolak bila izin logo belum tercatat.
  "POST /api/admin/mitra/:id/logo": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = nomor(p.params.id);
    if (!id) return gagal("tidak_ditemukan");
    if (!env.BERKAS) return gagal("layanan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const badan = await bacaBiner(req, MAKS_LOGO), tipe = tipeGambar(badan)?.[1];
    if (!tipe) return gagal("masukan_salah", 415);
    if (adaMetadata(badan, tipe)) return gagal("masukan_salah");
    const kunci = `mitra/${acak(16)}.${tipe}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT[tipe] } });
    let r;
    try { r = await hak.mitraLogoPasang(env, akun, id, kunci); }
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (!r) { await env.BERKAS.delete(kunci).catch(() => {}); return json({ galat: "Catat izin logo lebih dulu.", kode: "logo_tanpa_izin" }, 409, PRIVAT); }
    if (r.lama) await env.BERKAS.delete(r.lama).catch(() => {});
    return json({ ok: true }, 201, PRIVAT);
  },
  // { status?, penanggung_jawab?, batas_jawab? (YYYY-MM-DD), catatan? }
  "POST /api/admin/mitra/masuk/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = nomor(p.params.id);
    if (!id) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ status: pilih(hak.MITRA_MASUK_STATUS), penanggung_jawab: idAkun, batas_jawab: tanggal, catatan: teks(1, 1000, true) }, await bacaBody(req, 8192), { takKosong: ["status", "batas_jawab"] });
    if (medan.length || !Object.keys(d).length) return salahMedan(medan);
    if (d.batas_jawab) d.batas_jawab = Date.parse(d.batas_jawab + "T23:59:59+07:00") / 1000; // akhir hari WIB
    return (await hak.mitraMasukUbah(env, akun, id, d)) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  /* muat massal: satu baris = satu hubungan; mitranya dibuat bila belum ada */
  "GET /api/admin/muat/mitra": async (req, env, ctx, p) => json({ baris: await hak.muatanDaftar(env, perlu(p, ADM), "mitra") }, 200, PRIVAT),
  "POST /api/admin/muat/mitra": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), isi = await bacaMuatan(req);
    if (!isi) return salahMedan(["baris"]);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const ada = (await hak.mitraKunci(env, akun)).map(kunciGanda);
    const hasil = periksaBaris(isi.b.baris, MUAT, { wajib: ["nama"], takKosong: TAK_KOSONG.hubungan.filter((k) => k !== "mitra_id") }, kunciGanda, ada, (d) => takTerbukti({ ...BAWAAN, ...buang(d) }));
    return balasMuatan(isi.b, hasil, (sah) => hak.mitraMuat(env, akun, isi.m, sah.map((x) => ({ ...BAWAAN, ...buang(x) }))));
  },
  "POST /api/admin/muat/mitra/:id/batal": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = nomor(p.params.id);
    if (!id) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    return json(await hak.muatanUnitBatal(env, akun, "mitra", id, hak.MITRA_BATAL), 200, PRIVAT);
  },
};
function buang(x) { return Object.fromEntries(Object.entries(x).filter(([, v]) => v != null)); }
