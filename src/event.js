// event.js: pendaftaran (RSVP) acara METI + pengaturan admin + peserta CSV. D1 hanya lewat hak.js (tabel event_atur, event_daftar).
// F65-201..204 (migrasi 0038): tiket ber-QR, pencatatan hadir, penutupan acara, sertifikat dengan verifikasi publik, survei pasca acara, laporan.
// Acara dikenali dari `slug` di public/data/kalender.json (bukan regulasi/tenggat) atau slug "u-..." event buatan anggota (event_usul.js); kuota dijaga rute DAN trigger (atomik).
import * as hak from "./hak.js";
import { bacaPotret, peringatSalt, bacaBody, Galat, gagal, ipHash, json, perlu, PRIVAT, samaTetap } from "./util.js";

const ADM = ["admin", "super"];
const RE_SLUG = /^[a-z0-9][a-z0-9-]{0,78}$/;
const RE_TGL = /^\d{4}-\d{2}-\d{2}$/;
const RE_TEL = /^[0-9+ -]{6,20}$/;
const RE_SUREL = /^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)+$/;
const BATAS_LAJU = 60;
const KOLOM_ATUR = ["id", "event_id", "terbuka", "kuota", "batas", "kontak_nama", "kontak_peran", "kontak_wa", "kontak_surel", "kontak_setuju"];

// WIB = UTC+7: "hari ini" untuk batas pendaftaran dan acara berlalu.
const hariWib = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

const KONTAK_BAWAAN = { nama: "Sekretariat METI", peran: null, wa: null, surel: "meti.ires@gmail.com" };
// Kontak pribadi hanya tampil bila admin menyetujui (kontak_setuju = 1); selain itu sekretariat.
export const kontakTampil = (a) => (a && a.kontak_setuju === 1 && (a.kontak_nama || a.kontak_wa || a.kontak_surel)
  ? { nama: a.kontak_nama ?? KONTAK_BAWAAN.nama, peran: a.kontak_peran ?? null, wa: a.kontak_wa ?? null, surel: a.kontak_surel ?? null }
  : KONTAK_BAWAAN);

// akun = yang bertanya: event buatan anggota hanya ada baginya bila tayang dan boleh ia lihat (selain itu null, rute menjawab 404).
export async function acara(env, req, slug, akun) {
  if (!RE_SLUG.test(slug)) return null;
  if (slug.startsWith("ruang-")) return akun ? hak.ruangAcara(env, akun, slug) : null;
  if (slug.startsWith("u-")) return (akun && (await hak.eventUsulLihat(env, akun, slug))?.[0]) ?? null;
  const k = await bacaPotret(env, req, "kalender");
  if (!k) throw new Galat("layanan");
  return (Array.isArray(k?.baris) ? k.baris : []).find((b) => b?.slug === slug && !["regulasi", "tenggat"].includes(b.jenis)) ?? null;
}
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
// Token tiket dan sertifikat: <id pendaftaran>.<32 hex HMAC(id|acara|waktu daftar)>, pola KTA. Kunci berawalan beda ("tiket|" dan "sert|")
// supaya kode tiket tidak bisa dipakai sebagai tautan sertifikat. Token dihitung, tidak disimpan; selalu di jalur URL, tidak di query string.
const RE_TOKEN = /^(\d{1,9})\.([0-9a-f]{32})$/;
const heksa = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function tokenEvent(env, jenis, d) {
  const r = env.EVENT_RAHASIA || env.KTA_RAHASIA || env.ICS_RAHASIA || env.IP_SALT;
  peringatSalt("EVENT_RAHASIA", env, r);
  if (!r) throw new Galat("layanan");
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(jenis + "|" + r), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `${d.id}.${heksa(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${d.id}|${d.event_id}|${d.waktu}`))).slice(0, 32)}`;
}
// Baris pendaftaran bila token sah (waktu tetap), selain itu null. Bentuk salah, id tak ada, dan HMAC salah tidak dibedakan.
async function daftarDariToken(env, jenis, token) {
  const m = typeof token === "string" ? token.match(RE_TOKEN) : null;
  if (!m) return null;
  const d = await hak.eventDaftarUntukToken(env, Number(m[1]));
  if (d === null) throw new Galat("layanan");
  const benar = d ? await tokenEvent(env, jenis, d) : "0." + "0".repeat(32);
  return samaTetap(benar, token) && d ? d : null;
}
// Pencatatan hadir punya kunci laju sendiri yang longgar: satu admin di pintu masuk memindai ratusan tamu per jam (tinjauan keamanan 15 Nov 2026).
const lajuHadir = async (env, akun) => (await hak.sistem.catatLaju(env, "kurasi:evh" + akun.id)) > 1200;
const lajuLewat = async (env, akun) => (await hak.sistem.catatLaju(env, "kurasi:ev" + akun.id)) > BATAS_LAJU;
const cariAtur = async (env, akun, id) => (await hak.baca(env, akun, "event_atur", { where: { event_id: id } }))[0] ?? null;
const cariDaftar = async (env, akun, id) => (await hak.baca(env, akun, "event_daftar", { where: { event_id: id, akun_id: akun.id } }))[0] ?? null;
const teksOp = (v, maks) => v == null || v === "" || (typeof v === "string" && v.trim().length <= maks);
const bersih = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
const tampilAtur = (a) => (a ? { terbuka: !!a.terbuka, kuota: a.kuota, batas: a.batas, kontak: kontakTampil(a) } : { terbuka: false, kuota: null, batas: null, kontak: KONTAK_BAWAAN });

// CSV aman rumus: sel berawalan = + - @ tab/CR diberi apostrof; tanda kutip digandakan; BOM agar Excel membaca UTF-8.
export const selCsv = (v) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const rute = {
  // Semua akun masuk: pengaturan tiap acara (publik: tanpa baris orang lain), jumlah terdaftar, dan pendaftaran milik sendiri.
  "GET /api/event": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const [semua, hitungSemua, saya, hadir, usul, tautan] = await Promise.all([
      hak.baca(env, akun, "event_atur", {}), hak.eventHitung(env, akun),
      hak.baca(env, akun, "event_daftar", { where: { akun_id: akun.id } }), hak.eventHadirSaya(env, akun), hak.eventUsulLihat(env, akun), hak.eventUsulTautan(env, akun),
    ]);
    const kelola = await hak.eventKelolaSaya(env, akun);
    // Event buatan anggota yang bukan untuk akun ini tidak boleh terlihat keberadaannya, juga lewat pengaturan dan jumlah pendaftar.
    const lihat = new Set((usul ?? []).map((x) => x.slug)), ruang = await hak.ruangSlugTerlihat(env, akun);
    const boleh = (id) => (id.startsWith("u-") ? lihat.has(id) : id.startsWith("ruang-") ? ruang.has(id) : true);
    const atur = semua.filter((a) => boleh(a.event_id)), hitung = Object.fromEntries(Object.entries(hitungSemua).filter(([id]) => boleh(id)));
    // hadir_pada dan URL verifikasi sertifikat (hadir + acara ditutup, sama dengan /tiket); selain itu null.
    const sert = async (d) => { const h = hadir[d.id]; return h?.disahkan && d.status === "terdaftar" ? new URL("/sertifikat/v/" + (await tokenEvent(env, "sert", h)), req.url).href : null; };
    // Acara berbayar: tautan rapat baru keluar sesudah lunas, sama seperti kode tiket.
    for (const id of Object.keys(tautan)) { const tg = await hak.acaraTagihan(env, id, akun.id); if (tg && !tg.lunas) delete tautan[id]; }
    return json({
      atur: Object.fromEntries(atur.map((a) => [a.event_id, { ...tampilAtur(a), terdaftar: hitung[a.event_id] ?? 0 }])),
      terdaftar: hitung,
      kelola,
      saya: await Promise.all(saya.map(async (d) => ({ event_id: d.event_id, jumlah: d.jumlah, instansi: d.instansi, telepon: d.telepon, catatan: d.catatan, status: d.status, waktu: d.waktu,
        hadir_pada: (d.status === "terdaftar" && hadir[d.id]?.hadir_pada) || null, sertifikat: await sert(d), tautan: tautan[d.event_id] ?? null }))),
      akun: { nama: akun.nama, surel: akun.surel },
    }, 200, PRIVAT);
  },

  // POST /api/event/:id/daftar {jumlah, instansi?, telepon?, catatan?}: daftar baru, sunting, atau aktifkan lagi setelah batal.
  "POST /api/event/:id/daftar": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const id = p.params.id;
    const b = await bacaBody(req, 4096);
    const jumlah = b.jumlah === undefined ? 1 : b.jumlah;
    if (!Number.isInteger(jumlah) || jumlah < 1 || jumlah > 20 || !teksOp(b.instansi, 120) || !teksOp(b.catatan, 500)
      || !(b.telepon == null || b.telepon === "" || (typeof b.telepon === "string" && RE_TEL.test(b.telepon.trim())))) return gagal("masukan_salah", 422);
    const ac = await acara(env, req, id, akun);
    if (!ac) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const atur = await cariAtur(env, akun, id);
    const akhir = ac.akhir ?? ac.tanggal;
    if (!atur || !atur.terbuka || (atur.batas && hariWib() > atur.batas) || hariWib() > akhir) return gagal("pendaftaran_tutup");
    const ada = await cariDaftar(env, akun, id);
    const dipakai = (await hak.eventHitung(env, akun))[id] ?? 0;
    const sisa = atur.kuota == null ? Infinity : atur.kuota - dipakai + (ada && ada.status === "terdaftar" ? ada.jumlah : 0);
    if (jumlah > sisa) return gagal("kuota_penuh");
    const data = { jumlah, instansi: bersih(b.instansi), telepon: bersih(b.telepon), catatan: bersih(b.catatan) };
    if (ada) {
      await hak.tulis(env, akun, "event_daftar", "ubah", { ...data, status: "terdaftar" }, ada.id);
      return json({ id: ada.id, status: "terdaftar", jumlah }, 200, PRIVAT);
    }
    const r = await hak.tulis(env, akun, "event_daftar", "tambah", { event_id: id, ...data });
    return json({ id: r.id, status: "terdaftar", jumlah }, 201, PRIVAT);
  },

  // DELETE /api/event/:id/daftar: batalkan pendaftaran sendiri (baris tetap, status batal; kuota terlepas).
  "DELETE /api/event/:id/daftar": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const id = p.params.id;
    if (!RE_SLUG.test(id)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const ada = await cariDaftar(env, akun, id);
    if (!ada) return gagal("tidak_ditemukan");
    if (ada.status === "terdaftar") await hak.tulis(env, akun, "event_daftar", "ubah", { status: "batal" }, ada.id);
    return json({ status: "batal" }, 200, PRIVAT);
  },

  // PUT /api/event/:id/atur: admin menetapkan buka/tutup, kuota, batas, dan contact person.
  "PUT /api/event/:id/atur": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const id = p.params.id;
    const b = await bacaBody(req, 4096);
    if (!(await acara(env, req, id, akun))) return gagal("tidak_ditemukan");
    const surel = bersih(b.kontak_surel), wa = bersih(b.kontak_wa), batas = bersih(b.batas);
    const kuota = b.kuota === null || b.kuota === undefined || b.kuota === "" ? null : b.kuota;
    if (typeof b.terbuka !== "boolean" || (kuota !== null && !(Number.isInteger(kuota) && kuota >= 1 && kuota <= 100000))
      || (batas && (!RE_TGL.test(batas) || Number.isNaN(Date.parse(batas)))) || (surel && !RE_SUREL.test(surel)) || (wa && !RE_TEL.test(wa))
      || !teksOp(b.kontak_nama, 120) || !teksOp(b.kontak_peran, 120)) return gagal("masukan_salah", 422);
    const dipakai = (await hak.eventHitung(env, akun))[id] ?? 0;
    if (kuota !== null && kuota < dipakai) return gagal("masukan_salah", 422);
    const data = { terbuka: b.terbuka, kuota, batas, kontak_nama: bersih(b.kontak_nama), kontak_peran: bersih(b.kontak_peran), kontak_wa: wa, kontak_surel: surel, kontak_setuju: !!b.kontak_setuju };
    const ada = await cariAtur(env, akun, id);
    if (ada) { await hak.tulis(env, akun, "event_atur", "ubah", data, ada.id); return json({ id: ada.id }, 200, PRIVAT); }
    const r = await hak.tulis(env, akun, "event_atur", "tambah", { event_id: id, ...data });
    return json({ id: r.id }, 201, PRIVAT);
  },

  // GET /api/event/:id/peserta (JSON) dan .csv: admin saja; unduhan tercatat di jejak.
  "GET /api/event/:id/peserta": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_SLUG.test(p.params.id)) return gagal("tidak_ditemukan");
    return json({ peserta: await hak.eventPeserta(env, akun, p.params.id) }, 200, PRIVAT);
  },
  "GET /api/event/:id/peserta.csv": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const id = p.params.id;
    if (!RE_SLUG.test(id)) return gagal("tidak_ditemukan");
    const baris = await hak.eventPeserta(env, akun, id, { unduh: true });
    const kepala = ["id", "nama", "surel", "instansi", "telepon", "jumlah", "catatan", "status", "waktu"];
    const csv = "﻿" + [kepala, ...baris.map((r) => [r.id, r.nama, r.surel, r.instansi, r.telepon, r.jumlah, r.catatan, r.status, new Date(r.waktu * 1000).toISOString()])]
      .map((r) => r.map(selCsv).join(",")).join("\r\n") + "\r\n";
    return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="peserta-${id}.csv"`, "x-content-type-options": "nosniff", ...PRIVAT } });
  },

  /* ---------- F65-201: tiket dan hadir ---------- */
  // Tiket milik akun yang masuk untuk satu acara: kode (isi QR), status hadir, dan apa yang sudah terbuka (sertifikat, survei).
  "GET /api/event/:id/tiket": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_SLUG.test(p.params.id)) return gagal("tidak_ditemukan");
    const d = await hak.eventTiketSaya(env, akun, p.params.id);
    if (d === null) return NONAKTIF();
    if (!d || d.status !== "terdaftar") return json({ terdaftar: false }, 200, PRIVAT);
    // acara berbayar: kode tiket baru keluar sesudah lunas (0072; tabel belum ada = null = seperti acara gratis)
    const tg = await hak.acaraTagihan(env, p.params.id, akun.id);
    if (tg && !tg.lunas) return json({ terdaftar: false, belum_lunas: true }, 200, PRIVAT);
    const selesai = !!d.hadir_pada && !!d.ditutup, sah = selesai && !!d.disahkan;
    return json({
      terdaftar: true, jumlah: d.jumlah, kode: await tokenEvent(env, "tiket", d), hadir_pada: d.hadir_pada ?? null, ditutup: !!d.ditutup,
      tinjauan: selesai && !sah,
      sertifikat: sah ? new URL("/sertifikat/v/" + (await tokenEvent(env, "sert", d)), req.url).href : null,
      survei: { boleh: selesai && !d.sudah_survei, sudah: !!d.sudah_survei, butir: hak.BUTIR_SURVEI_EVENT },
    }, 200, PRIVAT);
  },

  // POST /api/event/:id/hadir {kode}: admin memindai atau mengetik kode tiket. Dicatat sekali; pindai kedua mengembalikan jam pindai pertama (baru: false).
  // Kode salah, kode acara lain, dan pendaftaran yang dibatalkan = 404 seragam.
  // Selain admin: panitia pengelola ruang acara untuk event 'ruang-<kode>' ruangnya, atau pembuat event anggota 'u-...' yang tayang untuk acaranya sendiri
  // (diperiksa sebelum kode tiket disentuh). Pembuat tidak bisa menambah hadir sesudah acara ditutup (409).
  "POST /api/event/:id/hadir": async (req, env, ctx, p) => {
    const akun = perlu(p), adm = ADM.includes(akun.peran);
    const id = p.params.id;
    const b = await bacaBody(req, 512);
    if (!RE_SLUG.test(id)) return gagal("tidak_ditemukan");
    const pembuat = !adm && id.startsWith("u-");
    if (pembuat) { if (!(await hak.eventPembuat(env, akun, id))) return gagal("dilarang"); }
    else if (!adm) {
      if (!id.startsWith("ruang-")) return gagal("dilarang");
      const h = await hak.ruangHak(env, akun, id.slice(6));
      if (!h) return gagal("tidak_ditemukan");
      if (!h.kelola) return gagal("dilarang");
    }
    if (typeof b.kode !== "string" || b.kode.length > 60) return gagal("masukan_salah", 422);
    if (await lajuHadir(env, akun)) return gagal("laju_terlampaui");
    const d = await daftarDariToken(env, "tiket", b.kode.trim());
    if (!d || d.event_id !== id || d.status !== "terdaftar") return gagal("tidak_ditemukan");
    const tg = await hak.acaraTagihan(env, id, d.akun_id);
    if (tg && !tg.lunas) return json({ galat: "Pembayaran belum lunas.", kode: "belum_lunas" }, 409, PRIVAT);
    const catat = adm ? hak.eventHadirCatat : pembuat ? hak.eventHadirPembuat : hak.ruangHadirCatat;
    const r = await catat(env, akun, d.id, id);
    if (r === null) return NONAKTIF();
    if (!r) return gagal("tidak_ditemukan");
    if (r.ditutup) return gagal("konflik");
    return json({ baru: r.baru, hadir_pada: r.hadir_pada, nama: d.nama, jumlah: d.jumlah }, 200, PRIVAT);
  },

  // PUT /api/event/:id/tutup {tutup}: admin menutup acara (membuka sertifikat dan survei bagi yang hadir) atau membukanya lagi.
  // Pembuat event anggota yang tayang boleh menutup acaranya sendiri (survei terbuka), tetapi sertifikat baru terbit sesudah admin mengesahkan.
  "PUT /api/event/:id/tutup": async (req, env, ctx, p) => {
    const akun = perlu(p), adm = ADM.includes(akun.peran);
    if (!adm && !(p.params.id.startsWith("u-") && (await hak.eventPembuat(env, akun, p.params.id)))) return gagal("dilarang");
    const b = await bacaBody(req, 256);
    if (typeof b.tutup !== "boolean") return gagal("masukan_salah", 422);
    if (!(await acara(env, req, p.params.id, akun))) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const r = await (adm ? hak.eventTutupAtur : hak.eventTutupPembuat)(env, akun, p.params.id, b.tutup);
    if (r === null) return NONAKTIF();
    return r.dikunci ? gagal("konflik") : json({ ditutup: r.ditutup }, 200, PRIVAT);
  },

  /* ---------- F65-202: sertifikat kehadiran (verifikasi publik) ---------- */
  // Terbuka tanpa sesi. Hanya: nama acara, tanggal, nama peserta. Sah bila token cocok, peserta hadir, acara ditutup; selain itu 404 seragam.
  "GET /api/event/sertifikat/:token": async (req, env, ctx, p) => {
    if ((await hak.sistem.catatLaju(env, "koreksi:sv|" + (await ipHash(env, req)), 3600)) > 120) return gagal("laju_terlampaui");
    const d = await daftarDariToken(env, "sert", p.params.token);
    if (!d || d.status !== "terdaftar" || !d.hadir_pada || !d.disahkan) return gagal("tidak_ditemukan");
    // token sudah cocok: event buatan anggota dibaca tanpa sesi, hanya judul dan tanggalnya
    const ac = d.event_id.startsWith("u-") ? await hak.eventUsulSertifikat(env, d.event_id) : d.event_id.startsWith("ruang-") ? await hak.ruangSertifikat(env, d.event_id) : await acara(env, req, d.event_id);
    if (!ac) return gagal("tidak_ditemukan");
    return json({ acara: ac.judul, tanggal: ac.tanggal, nama: d.nama }, 200, PRIVAT);
  },

  /* ---------- F65-203: survei pasca acara ---------- */
  // POST /api/event/:id/survei { puas, relevan, selenggara, minat } bulat 1-5: hanya peserta hadir, sesudah acara ditutup, sekali.
  "POST /api/event/:id/survei": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const id = p.params.id;
    const b = await bacaBody(req, 512);
    if (!RE_SLUG.test(id)) return gagal("tidak_ditemukan");
    hak.periksaSurveiEvent(b);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const d = await hak.eventTiketSaya(env, akun, id);
    if (d === null) return NONAKTIF();
    if (!d || d.status !== "terdaftar" || !d.hadir_pada || !d.ditutup) return gagal("dilarang");
    if (d.sudah_survei) return gagal("konflik");
    const r = await hak.eventSurveiJawab(env, akun, id, b);
    return r === null ? NONAKTIF() : json({ ok: true }, 201, PRIVAT);
  },

  /* ---------- F65-203 dan F65-204: laporan admin (agregat saja) ---------- */
  // Pendaftaran, hadir, agregat survei (tanpa nilai bila n < ambang), dan kunjungan halaman acara. Tidak ada baris per orang.
  "GET /api/event/:id/laporan": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_SLUG.test(p.params.id)) return gagal("tidak_ditemukan");
    const r = await hak.eventLaporan(env, akun, p.params.id);
    return r === null ? NONAKTIF() : json({ ...r, butir: hak.BUTIR_SURVEI_EVENT, n_min: hak.N_MIN_KEYAKINAN }, 200, PRIVAT);
  },
};
