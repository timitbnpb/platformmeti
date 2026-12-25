// event_usul.js (0074): event buatan anggota dan perusahaan, tayang sesudah disetujui admin, dengan undangan ke anggota. D1 hanya lewat hak.js.
// Pendaftaran, tiket, hadir, sertifikat, dan materi tetap di event.js dan acara_materi.js lewat slug "u-...". Undangan hanya tampil di situs, tidak lewat surel atau WhatsApp.
import * as hak from "./hak.js";
import { adaMetadata, tipeGambar } from "./agenda.js";
import { bukti, hanyaKunci, pilih, teks } from "./portal.js";
import { acak, bacaBiner, bacaBody, bacaPotret, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"], RE_ID = /^\d{1,12}$/, RE_ORG = /^[A-Za-z0-9_-]{2,60}$/, RE_JAM = /^([01]\d|2[0-3]):[0-5]\d$/, MAKS_POSTER = 5 * 1024 * 1024;
const JENIS = ["seminar", "konferensi", "audiensi", "lokakarya"], MODE = ["tatap_muka", "daring", "keduanya"], MAKS_HARI = 31;
const SALAH = () => new Galat("masukan_salah", 422);
const hariWib = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const laju = async (env, kunci, akun, detik, maks) => { if ((await hak.catatLaju(env, `koreksi:${kunci}${akun.id}`, detik)) > maks) throw new Galat("laju_terlampaui"); };
const idSah = (p) => { if (!RE_ID.test(p.params.id)) throw new Galat("tidak_ditemukan"); return Number(p.params.id); };
const kosong = (v) => (v == null || v === "" ? null : v);
const tgl = (v) => { if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || new Date(v + "T00:00:00Z").toJSON()?.slice(0, 10) !== v) throw SALAH(); return v; };
const jam = (v) => { if (kosong(v) === null) return null; if (typeof v !== "string" || !RE_JAM.test(v)) throw SALAH(); return v; };
const min = (s, n) => { if (s.length < n) throw SALAH(); return s; };
const hasil = (r, kode = 200) => (r.tidakAda ? gagal("tidak_ditemukan") : r.konflik || r.penuh ? gagal("konflik") : r.bukanPengelola || r.dilarang || r.sendiri ? gagal("dilarang") : r.kuotaKurang ? gagal("masukan_salah", 422) : json(r, kode, PRIVAT));

/** Isi event dari badan permintaan; melempar 422. Nama organisasi diisi rute dari data organisasi, bukan dari klien. */
export function periksaEventUsul(b) {
  hanyaKunci(b, ["organisasi_id", "judul", "jenis", "tanggal", "akhir", "jam_mulai", "jam_selesai", "mode", "lokasi", "prov", "tautan", "uraian", "terlihat", "kuota"]);
  const tanggal = tgl(b.tanggal), akhir = kosong(b.akhir) === null ? tanggal : tgl(b.akhir), mode = pilih(b.mode, MODE);
  if (akhir < tanggal || akhir < hariWib() || tanggal > "2100" || (Date.parse(akhir) - Date.parse(tanggal)) / 864e5 >= MAKS_HARI) throw SALAH();
  const jam_mulai = jam(b.jam_mulai), jam_selesai = jam(b.jam_selesai);
  if (jam_selesai && (!jam_mulai || (akhir === tanggal && jam_selesai <= jam_mulai))) throw SALAH();
  // Tautan rapat daring sering memuat nomor panjang, jadi lewat bukti() (bentuk https saja); tautan kontak pribadi tetap ditolak.
  const tautan = mode === "tatap_muka" ? null : bukti(b.tautan, true);
  if (tautan && /(^|\.)(wa\.me|whatsapp\.com|t\.me)$/.test(new URL(tautan).hostname)) throw SALAH();
  const organisasi_id = kosong(b.organisasi_id), prov = kosong(b.prov), kuota = kosong(b.kuota);
  if ((organisasi_id !== null && !(typeof organisasi_id === "string" && RE_ORG.test(organisasi_id))) || (prov !== null && !/^\d{2}$/.test(prov)) || (kuota !== null && !(Number.isInteger(kuota) && kuota >= 1 && kuota <= 100000))) throw SALAH();
  return { organisasi_id, organisasi_nama: null, judul: min(teks(b.judul, 140, { wajib: true }), 5), jenis: pilih(b.jenis, JENIS), tanggal, akhir, jam_mulai, jam_selesai, mode,
    lokasi: mode === "daring" ? null : min(teks(b.lokasi, 200, { wajib: true }), 3), prov: mode === "daring" ? null : prov, tautan, uraian: min(teks(b.uraian, 2000, { baris: true, wajib: true }), 10), terlihat: pilih(b.terlihat, ["akun", "undangan"]), kuota };
}
async function bacaIsi(req, env) {
  const d = periksaEventUsul(await bacaBody(req, 12288));
  if (d.organisasi_id) {
    const o = await bacaPotret(env, req, "organisasi");
    if (!o) throw new Galat("layanan");
    d.organisasi_nama = String(o.baris?.find((x) => x.id === d.organisasi_id)?.nama ?? "").slice(0, 160) || null;
    if (!d.organisasi_nama) throw SALAH();
  }
  return d;
}
const slugBaru = (judul) => `u-${judul.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48).replace(/-$/, "") || "event"}-${acak(5)}`;

// Dipakai rute pusat (prov null) dan admin wilayah (src/wilayah_admin.js).
export async function eventUsulPosterRute(env, akun, p, prov = null) {
  const f = await hak.eventUsulPoster(env, akun, idSah(p), prov), o = f && env.BERKAS && (await env.BERKAS.get(f.poster));
  return o ? new Response(o.body, { headers: { ...PRIVAT, "content-type": f.poster_tipe, "content-disposition": "inline", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } }) : gagal("tidak_ditemukan");
}
export async function eventUsulAntreanRute(req, env, akun, prov = null) {
  const q = new URL(req.url).searchParams;
  return json(await hak.eventUsulAdmin(env, akun, pilih(q.get("status") || "menunggu", hak.EVENT_USUL_STATUS), q.get("hal") ?? 1, prov), 200, PRIVAT);
}
// versi = versi yang dibaca admin di daftar.
export async function eventUsulPutusRute(req, env, akun, p, prov = null) {
  const id = idSah(p), b = await bacaBody(req, 2048);
  hanyaKunci(b, ["putusan", "alasan", "versi"]);
  const putusan = pilih(b.putusan, ["setuju", "tolak", "cabut"]), alasan = teks(b.alasan, 500, { baris: true });
  if (!Number.isInteger(b.versi) || (putusan !== "setuju" && !alasan)) throw SALAH();
  const r = await hak.eventUsulPutus(env, akun, id, { putusan, alasan: putusan === "setuju" ? null : alasan, versi: b.versi }, prov);
  return r.ubah === 0 ? gagal("konflik") : hasil(r.ubah ? { ok: true } : r);
}

export const rute = {
  // Event milik akun ini, semua status, dan organisasi yang ia kelola (pilihan "atas nama").
  "GET /api/event-usul": async (req, env, ctx, p) => {
    const akun = perlu(p), r = await hak.eventUsulMilik(env, akun, new URL(req.url).searchParams.get("hal") ?? 1);
    const kelola = new Set(await hak.orgKlaimSetuju(env, akun)), o = kelola.size ? await bacaPotret(env, req, "organisasi") : null;
    return json({ ...r, organisasi: (o?.baris ?? []).filter((x) => kelola.has(x.id)).map((x) => ({ id: x.id, nama: x.nama })) }, 200, PRIVAT);
  },
  "POST /api/event-usul": async (req, env, ctx, p) => {
    const akun = perlu(p), d = await bacaIsi(req, env);
    await laju(env, "eu", akun, 86400, 10);
    return hasil(await hak.eventUsulBuat(env, akun, slugBaru(d.judul), d), 201);
  },
  "PUT /api/event-usul/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), id = idSah(p), d = await bacaIsi(req, env);
    await laju(env, "ew", akun, 3600, 40);
    const { posterLama, ...r } = await hak.eventUsulUbah(env, akun, id, d);
    return hasil(r);
  },
  // Badan = berkas gambar mentah tanpa EXIF atau GPS. Mengganti poster event yang tayang mengembalikannya ke antrean.
  "PUT /api/event-usul/:id/poster": async (req, env, ctx, p) => {
    const akun = perlu(p), id = idSah(p);
    if (!env.BERKAS) throw new Galat("fitur_belum_aktif", 503);
    await laju(env, "ep", akun, 3600, 20);
    const data = new Uint8Array(await bacaBiner(req, MAKS_POSTER)), t = tipeGambar(data);
    if (!t) return gagal("masukan_salah", 415);
    if (adaMetadata(data, t[1])) return gagal("masukan_salah", 422);
    const kunci = `event/poster/${acak(16)}.${t[1]}`, buang = (k) => env.BERKAS.delete(k).catch(() => {});
    await env.BERKAS.put(kunci, data, { httpMetadata: { contentType: t[0] } });
    let r;
    try { r = await hak.eventUsulUbah(env, akun, id, { poster: kunci, poster_tipe: t[0] }); } catch (e) { await buang(kunci); throw e; }
    if (!r.status) await buang(kunci); else if (r.posterLama) await buang(r.posterLama);
    return hasil(r.status ? { status: r.status } : r);
  },
  "GET /api/event-usul/:id/poster": async (req, env, ctx, p) => {
    return eventUsulPosterRute(env, perlu(p), p);
  },
  "POST /api/event-usul/:id/kirim": async (req, env, ctx, p) => {
    const akun = perlu(p), id = idSah(p);
    await laju(env, "ek", akun, 86400, 20);
    return hasil(await hak.eventUsulKirim(env, akun, id));
  },
  "POST /api/event-usul/:id/batal": async (req, env, ctx, p) => { const akun = perlu(p); return hasil(await hak.eventUsulBatal(env, akun, idSah(p))); },
  "POST /api/event-usul/:id/undang": async (req, env, ctx, p) => {
    const akun = perlu(p), id = idSah(p), b = await bacaBody(req, 2048);
    hanyaKunci(b, ["akun"]);
    if (!Array.isArray(b.akun) || !b.akun.length || b.akun.length > 50 || b.akun.some((x) => !Number.isInteger(x) || x < 1)) throw SALAH();
    await laju(env, "ei", akun, 3600, 10);
    return hasil(await hak.eventUsulUndang(env, akun, id, b.akun));
  },
  // ?hitung=1: hanya jumlah yang belum dibaca (lencana). Tanpa itu: daftar undangan, lalu ditandai dibaca.
  "GET /api/event-usul/undangan": async (req, env, ctx, p) => {
    const akun = perlu(p), q = new URL(req.url).searchParams;
    return json(q.get("hitung") === "1" ? await hak.eventUsulUndanganBelum(env, akun) : await hak.eventUsulUndangan(env, akun, q.get("hal") ?? 1), 200, PRIVAT);
  },
  "POST /api/event-usul/:id/jawab": async (req, env, ctx, p) => {
    const akun = perlu(p), id = idSah(p), b = await bacaBody(req, 256);
    hanyaKunci(b, ["jawaban"]);
    const jawaban = pilih(b.jawaban, ["ikut", "tidak"]);
    await laju(env, "ej", akun, 3600, 60);
    return (await hak.eventUsulJawab(env, akun, id, jawaban)).ubah ? json({ jawaban }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  // Event tayang yang boleh dilihat akun ini, bentuk baris sama dengan kalender.json (digabung muatAcara di layar).
  "GET /api/event-usul/tayang": async (req, env, ctx, p) => {
    const baris = await hak.eventUsulLihat(env, perlu(p));
    if (!baris) throw new Galat("fitur_belum_aktif", 503);
    return json({ baris }, 200, PRIVAT);
  },
  "GET /api/event-usul/:id/peserta": async (req, env, ctx, p) => hasil(await hak.eventUsulPeserta(env, perlu(p), idSah(p))),
  "GET /api/admin/event-usul": async (req, env, ctx, p) => eventUsulAntreanRute(req, env, perlu(p, ADM)),
  "POST /api/admin/event-usul/:id": async (req, env, ctx, p) => eventUsulPutusRute(req, env, perlu(p, ADM), p),
};
