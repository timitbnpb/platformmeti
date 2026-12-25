// wilayah_admin.js: rute admin METI Wilayah (docs/perencanaan/ADMIN-WILAYAH.md). Tiap rute mulai dari lingkup(): provinsi dibaca dari akun di D1,
// bukan dari alamat, badan, atau query. Antrean pendaftaran, acara, dokumen, dan lowongan memakai handler pusat dengan provinsi itu.
import * as hak from "./hak.js";
import { pendaftaranAntreanRute, pendaftaranRinciRute, pendaftaranSetujuiRute, pendaftaranTolakRute } from "./daftar.js";
import { eventUsulAntreanRute, eventUsulPosterRute, eventUsulPutusRute } from "./event_usul.js";
import { kerjaAntreanRute, kerjaPutusRute } from "./kerja.js";
import { NAMA_PROV } from "./meti_wilayah.js";
import { periksaPengumuman } from "./pengumuman.js";
import { hanyaKunci, teks } from "./portal.js";
import { setoranAntreanRute, setoranBerkasRute, setoranPutusRute } from "./setoran.js";
import { bacaBody, Galat, gagal, json, perlu, PRIVAT, RE_EMAIL } from "./util.js";

const lingkup = async (env, p) => { const akun = perlu(p); return { akun, prov: await hak.lingkupWilayah(env, akun) }; };
// Penjaga tulis: lingkup dan batas laju bersama untuk semua tindakan admin wilayah.
const tulis = async (env, p) => {
  const l = await lingkup(env, p);
  if ((await hak.catatLaju(env, "koreksi:wa" + l.akun.id, 3600)) > 300) throw new Galat("laju_terlampaui");
  return l;
};
const ubah = (r) => (r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik"));
const hal = (req) => new URL(req.url).searchParams.get("hal") ?? 1;

export const rute = {
  "GET /api/wilayah/admin/ringkas": async (req, env, ctx, p) => {
    const { akun } = await lingkup(env, p), r = await hak.wilayahRingkas(env, akun);
    return json({ ...r, nama: NAMA_PROV.get(r.kode) ?? null }, 200, PRIVAT);
  },
  "GET /api/wilayah/admin/anggota": async (req, env, ctx, p) => {
    const { akun } = await lingkup(env, p), q = new URL(req.url).searchParams;
    return json(await hak.wilayahAnggota(env, akun, { cari: (q.get("q") || "").trim() || null, hal: hal(req) }), 200, PRIVAT);
  },
  "GET /api/wilayah/admin/jejak": async (req, env, ctx, p) => json(await hak.wilayahJejak(env, (await lingkup(env, p)).akun, hal(req)), 200, PRIVAT),

  "GET /api/wilayah/admin/tim": async (req, env, ctx, p) => json({ baris: await hak.wilayahTim(env, (await lingkup(env, p)).akun), maks: hak.WILAYAH_TIM_MAKS }, 200, PRIVAT),
  "POST /api/wilayah/admin/tim": async (req, env, ctx, p) => {
    const { akun } = await tulis(env, p), b = await bacaBody(req, 512);
    hanyaKunci(b, ["surel"]);
    if (typeof b.surel !== "string" || b.surel.length > 120 || !RE_EMAIL.test(b.surel.trim())) return gagal("masukan_salah", 422);
    if ((await hak.catatLaju(env, "koreksi:wt" + akun.id, 3600)) > 20) return gagal("laju_terlampaui"); // surel tidak boleh dicoba satu per satu
    const r = await hak.wilayahTimTambah(env, akun, b.surel);
    return r.penuh ? gagal("konflik") : r.ada ? json({ ok: true }, 201, PRIVAT) : gagal("tidak_ditemukan");
  },
  "DELETE /api/wilayah/admin/tim/:id": async (req, env, ctx, p) => {
    const { akun } = await tulis(env, p);
    return (await hak.wilayahTimLepas(env, akun, p.params.id)).dicabut ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  "POST /api/wilayah/admin/data/:id/tarik": async (req, env, ctx, p) => {
    const { akun } = await tulis(env, p), b = await bacaBody(req, 2048);
    hanyaKunci(b, ["alasan"]);
    return ubah(await hak.wilayahAjuanTarik(env, akun, p.params.id, teks(b.alasan, 500, { wajib: true })));
  },
  "POST /api/wilayah/admin/halaman/terbit": async (req, env, ctx, p) => {
    const { akun } = await tulis(env, p), b = await bacaBody(req, 256);
    hanyaKunci(b, ["versi"]);
    if (!Number.isInteger(b.versi)) return gagal("masukan_salah", 422);
    const r = await hak.wilayahHalamanTerbit(env, akun, b.versi);
    return r.ditahan ? json({ galat: "Halaman ini dicabut METI Pusat. Kirim untuk ditinjau agar bisa tayang lagi.", kode: "perlu_pusat" }, 409, PRIVAT) : ubah(r);
  },

  "GET /api/wilayah/admin/pendaftaran": async (req, env, ctx, p) => { const l = await lingkup(env, p); return pendaftaranAntreanRute(req, env, l.akun, l.prov); },
  "GET /api/wilayah/admin/pendaftaran/:id": async (req, env, ctx, p) => { const l = await lingkup(env, p); return pendaftaranRinciRute(env, l.akun, p, l.prov); },
  "POST /api/wilayah/admin/pendaftaran/:id/setujui": async (req, env, ctx, p) => { const l = await tulis(env, p); return pendaftaranSetujuiRute(req, env, l.akun, p, l.prov); },
  "POST /api/wilayah/admin/pendaftaran/:id/tolak": async (req, env, ctx, p) => { const l = await tulis(env, p); return pendaftaranTolakRute(req, env, l.akun, p, l.prov); },

  "GET /api/wilayah/admin/acara": async (req, env, ctx, p) => { const l = await lingkup(env, p); return eventUsulAntreanRute(req, env, l.akun, l.prov); },
  "GET /api/wilayah/admin/acara/:id/poster": async (req, env, ctx, p) => { const l = await lingkup(env, p); return eventUsulPosterRute(env, l.akun, p, l.prov); },
  "POST /api/wilayah/admin/acara/:id": async (req, env, ctx, p) => { const l = await tulis(env, p); return eventUsulPutusRute(req, env, l.akun, p, l.prov); },

  "GET /api/wilayah/admin/dokumen": async (req, env, ctx, p) => { const l = await lingkup(env, p); return setoranAntreanRute(req, env, l.akun, l.prov); },
  "GET /api/wilayah/admin/dokumen/:id/berkas": async (req, env, ctx, p) => { const l = await lingkup(env, p); return setoranBerkasRute(env, l.akun, p, l.prov); },
  "POST /api/wilayah/admin/dokumen/:id": async (req, env, ctx, p) => { const l = await tulis(env, p); return setoranPutusRute(req, env, l.akun, p, l.prov); },

  "GET /api/wilayah/admin/lowongan": async (req, env, ctx, p) => { const l = await lingkup(env, p); return kerjaAntreanRute(req, env, l.akun, l.prov); },
  "POST /api/wilayah/admin/lowongan/:id": async (req, env, ctx, p) => { const l = await tulis(env, p); return kerjaPutusRute(req, env, l.akun, p, l.prov); },

  "GET /api/wilayah/admin/pengumuman": async (req, env, ctx, p) => json({ baris: await hak.wilayahPengumuman(env, (await lingkup(env, p)).akun) }, 200, PRIVAT),
  "POST /api/wilayah/admin/pengumuman": async (req, env, ctx, p) => {
    const { akun } = await tulis(env, p);
    return json(await hak.wilayahPengumumanBuat(env, akun, periksaPengumuman(await bacaBody(req, 16384), true)), 201, PRIVAT);
  },
  "POST /api/wilayah/admin/pengumuman/:id/cabut": async (req, env, ctx, p) => ubah(await hak.wilayahPengumumanCabut(env, (await tulis(env, p)).akun, p.params.id)),
};
