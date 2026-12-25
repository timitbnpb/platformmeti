// Sisa audit 72, 83, 69, 98 dan kontrak layar 6a-6d pada worker.fetch utuh + D1 LOKAL nyata (migrasi 0053-0056). Fixture fiktif (example.org), potret tiruan lewat ASSETS.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import worker from "../../src/worker.js";
import { catatStatusRegulasi } from "../../src/ikuti.js";
import { HALAMAN_SITUS, HALAMAN_BUKAN_ISI } from "../../src/lalin.js";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, buatKlaimSetuju, panggil, kunciTerlarang } from "../fixture/gelombang4.mjs";

let E, tutup, P;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (c, m, u, badan) => panggil(E, c, u, { metode: m, badan });
const hariIni = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
// Potret tiruan: isi dapat diganti per uji.
const DATA = {
  regulasi: { baris: [
    { id: "permen-uji-1", judul: "Permen uji satu", status: "berlaku", tanggal_ditetapkan: "2020-01-01", topik: ["jaringan"] },
    { id: "permen-uji-2", judul: "Permen uji surya", status: "berlaku", tanggal_ditetapkan: hariIni, topik: ["surya"] },
    { id: "permen-uji-3", judul: "Permen uji panas bumi", status: "berlaku", tanggal_ditetapkan: hariIni, topik: ["panas_bumi"] },
  ] },
  proyek_peristiwa: { baris: [{ proyek_id: "pj_9001", proyek_nama: "PLTS Fiktif", peristiwa: "groundbreaking", tanggal: hariIni, sumber_url: "https://contoh.example/a" }] },
  proyek: { baris: [{ id: "pj_9001", teknologi: "surya" }, { id: "pj_9002", teknologi: "bayu" }] },
  proyek_macet: { dibangun_pada: hariIni, baris: [{ id: "pj_9002", nama: "PLTB Fiktif", teknologi: "bayu", naik: true, kelas: "waspada" }] },
  katalog_data: { berkas: [{ berkas: "air_energi.json" }, { berkas: "cari/berita.json" }] },
  kalender: { baris: [{ slug: "acara-uji-a", judul: "Acara Uji A", tanggal: "2026-11-01", jenis: "acara" }] },
};
const ASSETS = { fetch: async (req) => {
  const m = new URL(req.url).pathname.match(/^\/data\/(.+)\.json$/);
  return m && DATA[m[1]] ? new Response(JSON.stringify(DATA[m[1]]), { headers: { "content-type": "application/json" } }) : new Response("tidak ada", { status: 404 });
} };

before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS, BERKAS: { put: async () => {}, delete: async () => {} } } })); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });

/* ---------- 72: Ikuti per teknologi ---------- */
test("ikuti teknologi: kode NAMA_TEKNOLOGI diterima, lain 422; pengingat surel teknologi 422; hapus jalan", async () => {
  const c = P.anggota.cookie;
  assert.equal((await j(null, "POST", "/api/ikuti", { jenis: "teknologi", ref: "surya" })).status, 401);
  assert.equal((await j(c, "POST", "/api/ikuti", { jenis: "teknologi", ref: "batubara" })).status, 422);
  assert.equal((await j(c, "POST", "/api/ikuti", { jenis: "teknologi", ref: "surya" })).status, 201);
  assert.ok((await j(c, "GET", "/api/ikuti")).json.baris.some((x) => x.jenis === "teknologi" && x.ref === "surya"));
  assert.equal((await j(c, "PUT", "/api/ikuti/surel", { jenis: "teknologi", ref: "surya", aktif: true })).status, 422);
  assert.equal((await j(c, "DELETE", "/api/ikuti/teknologi/surya")).status, 200);
  assert.equal((await j(c, "DELETE", "/api/ikuti/teknologi/batubara")).status, 422);
  assert.equal((await q("SELECT COUNT(*) AS n FROM ikuti WHERE akun_id = ? AND jenis = 'teknologi'", P.anggota.id).first()).n, 0);
});

test("ringkasan teknologi: regulasi bertopik (termasuk peta panas-bumi -> panas_bumi), peristiwa proyek, macet naik; teknologi tak diikuti tidak muncul", async () => {
  const a = await buatAkun(E, "anggota"), c = await buatSesi(E, a);
  for (const ref of ["surya", "panas-bumi", "bayu"]) assert.equal((await j(c, "POST", "/api/ikuti", { jenis: "teknologi", ref })).status, 201);
  const it = (await j(c, "GET", "/api/ikuti/ringkasan")).json.item.filter((x) => x.jenis === "teknologi");
  const kunci = it.map((x) => `${x.tipe}|${x.ref}|${x.regulasi_id ?? x.proyek_id}`).sort();
  assert.deepEqual(kunci, ["macet|bayu|pj_9002", "peristiwa|surya|pj_9001", "regulasi|panas-bumi|permen-uji-3", "regulasi|surya|permen-uji-2"]);
  const b = await buatAkun(E, "anggota"), cb = await buatSesi(E, b);
  await j(cb, "POST", "/api/ikuti", { jenis: "teknologi", ref: "nuklir" });
  assert.equal((await j(cb, "GET", "/api/ikuti/ringkasan")).json.item.filter((x) => x.jenis === "teknologi").length, 0);
});

/* ---------- 83: perubahan status regulasi ---------- */
test("status regulasi: cron mencatat garis dasar (tanpa butir), perubahan jadi butir lonceng hanya bagi pengikut; regulasi tak diikuti tidak dicatat", async () => {
  const a = await buatAkun(E, "anggota"), c = await buatSesi(E, a);
  const b = await buatAkun(E, "anggota"), cb = await buatSesi(E, b);
  assert.equal((await j(c, "POST", "/api/ikuti", { jenis: "regulasi", ref: "permen-uji-1" })).status, 201);
  assert.deepEqual(await catatStatusRegulasi(E), { dasar: 1, berubah: 0 });
  assert.equal((await q("SELECT COUNT(*) AS n FROM regulasi_status").first()).n, 1, "hanya yang diikuti");
  const nol = (await j(c, "GET", "/api/ikuti/ringkasan")).json.item.filter((x) => x.tipe === "regulasi_status");
  assert.equal(nol.length, 0, "garis dasar bukan perubahan");
  assert.deepEqual(await catatStatusRegulasi(E), { dasar: 0, berubah: 0 }, "status sama: tanpa tulis");
  DATA.regulasi.baris[0].status = "dicabut";
  try {
    assert.deepEqual(await catatStatusRegulasi(E), { dasar: 0, berubah: 1 });
    const r = (await j(c, "GET", "/api/ikuti/ringkasan")).json.item.filter((x) => x.tipe === "regulasi_status");
    assert.deepEqual(r.map((x) => [x.ref, x.dari, x.ke]), [["permen-uji-1", "berlaku", "dicabut"]]);
    assert.ok((await j(c, "GET", "/api/ikuti")).json.baru >= 1, "lonceng menghitung");
    assert.equal((await j(cb, "GET", "/api/ikuti/ringkasan")).json.item.filter((x) => x.tipe === "regulasi_status").length, 0, "bukan pengikut");
    assert.deepEqual(await catatStatusRegulasi(E), { dasar: 0, berubah: 0 }, "perubahan dicatat sekali");
  } finally { DATA.regulasi.baris[0].status = "berlaku"; }
});

/* ---------- 69: survei anggota tahunan ---------- */
const JAWAB = { kepuasan: 4, rekomendasi: 9, tantangan: "perizinan", manfaat: ["jejaring", "data"], prioritas: ["advokasi"] };
test("survei tahunan: isi satu baris per akun per tahun (ubah = upsert), validasi ketat, jejak tanpa nilai", async () => {
  const c = P.anggota.cookie;
  assert.equal((await j(null, "GET", "/api/survei-tahunan")).status, 401);
  const g = (await j(c, "GET", "/api/survei-tahunan")).json;
  assert.equal(g.jawaban, null);
  assert.ok(g.tahun >= 2026 && g.pilihan.manfaat.includes("jejaring"));
  for (const salah of [{ ...JAWAB, kepuasan: 6 }, { ...JAWAB, rekomendasi: 11 }, { ...JAWAB, tantangan: "cuaca" }, { ...JAWAB, manfaat: ["data", "data"] },
    { ...JAWAB, manfaat: [] }, { ...JAWAB, prioritas: ["a", "b", "c", "d"] }, { ...JAWAB, catatan: "teks bebas" }, { kepuasan: 3 }]) {
    assert.equal((await j(c, "POST", "/api/survei-tahunan", salah)).status, 422, JSON.stringify(salah));
  }
  assert.equal((await j(c, "POST", "/api/survei-tahunan", JAWAB)).status, 200);
  assert.equal((await j(c, "POST", "/api/survei-tahunan", { ...JAWAB, kepuasan: 5 })).status, 200);
  assert.equal((await q("SELECT COUNT(*) AS n FROM survei_tahunan WHERE akun_id = ?", P.anggota.id).first()).n, 1);
  assert.equal((await j(c, "GET", "/api/survei-tahunan")).json.jawaban.kepuasan, 5);
  const jj = await q("SELECT ke FROM jejak WHERE tabel = 'survei_tahunan' AND siapa = ? ORDER BY id DESC", P.anggota.id).first();
  assert.ok(!jj.ke.includes("perizinan"), "jejak tanpa isi");
});

test("agregat survei: hanya pengurus, admin, super; tahun < 5 penjawab tersembunyi; sel kecil ditekan; tanpa id akun", async () => {
  for (const peran of ["anggota", "kurator", "wilayah"]) assert.equal((await j(P[peran].cookie, "GET", "/api/survei-tahunan/agregat")).status, 403, peran);
  assert.equal((await j(null, "GET", "/api/survei-tahunan/agregat")).status, 401);
  assert.equal((await j(P.pengurus.cookie, "GET", "/api/survei-tahunan/agregat?tahun=20x")).status, 422);
  const sedikit = (await j(P.pengurus.cookie, "GET", "/api/survei-tahunan/agregat")).json;
  assert.deepEqual({ n: sedikit.n, tersembunyi: sedikit.tersembunyi }, { n: null, tersembunyi: true });
  for (let i = 0; i < 6; i++) {
    const a = await buatAkun(E, "anggota"), c = await buatSesi(E, a);
    assert.equal((await j(c, "POST", "/api/survei-tahunan", { ...JAWAB, kepuasan: i === 0 ? 1 : 4, tantangan: i < 5 ? "pendanaan" : "harga" })).status, 200);
  }
  for (const peran of ["pengurus", "admin", "super"]) assert.equal((await j(P[peran].cookie, "GET", "/api/survei-tahunan/agregat")).status, 200, peran);
  const r = (await j(P.admin.cookie, "GET", "/api/survei-tahunan/agregat")).json;
  assert.equal(r.n, 7);
  assert.equal(r.tersembunyi, false);
  const sel = (b, k) => r[b].sel.find((x) => x.kunci === String(k));
  assert.equal(sel("kepuasan", 1).n, null, "1 penjawab ditekan");
  assert.equal(sel("kepuasan", 1).tekan, true);
  assert.equal(sel("tantangan", "pendanaan").n, 5);
  assert.deepEqual(kunciTerlarang(r, ["akun_id", "surel", "nama"]), []);
});

/* ---------- 98: halaman tak terpakai ---------- */
test("halaman tak terpakai: daftar halaman sinkron dengan public/*.html", () => {
  const berkas = readdirSync(new URL("../../public/", import.meta.url)).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)).sort();
  assert.deepEqual([...HALAMAN_SITUS, ...HALAMAN_BUKAN_ISI].sort(), berkas, "tambah halaman baru ke HALAMAN_SITUS (src/lalin.js)");
});

test("halaman tak terpakai: admin dan super; kunjungan dijumlah per halaman (termasuk jalur turunan), urut naik, 30 vs 90 hari", async () => {
  const tgl = (h) => new Date(Date.now() + 7 * 3600e3 - h * 86400e3).toISOString().slice(0, 10);
  for (const [t, k, n] of [[0, "/berita", 5], [0, "/", 3], [1, "/wilayah/*", 2], [60, "/peta", 4], [100, "/kalender", 9]]) {
    await q("INSERT INTO lalin (tgl, dim, kunci, n) VALUES (?, 'halaman', ?, ?)", tgl(t), k, n).run();
  }
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah"]) assert.equal((await j(P[peran].cookie, "GET", "/api/admin/lalin/tak-terpakai")).status, 403, peran);
  assert.equal((await j(null, "GET", "/api/admin/lalin/tak-terpakai")).status, 401);
  assert.equal((await j(P.admin.cookie, "GET", "/api/admin/lalin/tak-terpakai?hari=7")).status, 422);
  const r = (await j(P.admin.cookie, "GET", "/api/admin/lalin/tak-terpakai")).json;
  assert.equal(r.hari, 30);
  assert.equal(r.baris.length, HALAMAN_SITUS.length);
  const k = (b) => r.baris.find((x) => x.berkas === b).kunjungan;
  assert.deepEqual([k("berita.html"), k("index.html"), k("wilayah.html"), k("peta.html"), k("kalender.html")], [5, 3, 2, 0, 0]);
  assert.equal(r.nol, HALAMAN_SITUS.length - 3);
  assert.ok(r.baris.every((x, i) => i === 0 || r.baris[i - 1].kunjungan <= x.kunjungan), "urut naik");
  const r90 = (await j(P.super.cookie, "GET", "/api/admin/lalin/tak-terpakai?hari=90")).json;
  assert.equal(r90.baris.find((x) => x.berkas === "peta.html").kunjungan, 4);
  assert.equal(r90.baris.find((x) => x.berkas === "kalender.html").kunjungan, 0, "di luar 90 hari");
});

/* ---------- 6a: koreksi dataset ---------- */
// Sejak 0060: multipart beserta dokumen bukti.
const usul = async (cookie, badan) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(badan)) f.set(k, v);
  f.set("dokumen", new File(["%PDF-1.4 uji"], "bukti.pdf"));
  const r = await worker.fetch(new Request("https://uji.test/api/koreksi", { method: "POST", headers: { cookie, origin: "https://uji.test", "x-pb": "1" }, body: f }), E, { waitUntil() {} });
  const teks = await r.text();
  return { status: r.status, json: JSON.parse(teks), teks };
};
test("koreksi dataset: berkas katalog + kolom + nilai_tampil tersimpan dan terbaca kurator; berkas di luar katalog 404; nilai_tampil wajib hanya untuk dataset", async () => {
  const c = P.anggota.cookie;
  const dasar = { entitas: "dataset", entitas_id: "air_energi.json", kolom: "mw", nilai_usulan: "160", alasan: "angka di sumber 160", nilai_tampil: "156", sumber_url: "https://contoh.example/angka" };
  const r = await usul(c, dasar);
  assert.equal(r.status, 201, r.teks);
  assert.equal((await q("SELECT nilai_tampil FROM koreksi_dataset WHERE koreksi_id = ?", r.json.id).first()).nilai_tampil, "156");
  assert.equal((await usul(c, { ...dasar, entitas_id: "cari/berita.json" })).status, 201, "berkas berjalur");
  assert.equal((await usul(c, { ...dasar, entitas_id: "rahasia.json" })).status, 404);
  assert.equal((await usul(c, { ...dasar, entitas_id: "../x.json" })).status, 422);
  const tanpa = { ...dasar }; delete tanpa.nilai_tampil;
  assert.equal((await usul(c, tanpa)).status, 422);
  assert.equal((await usul(c, { ...dasar, entitas: "organisasi", entitas_id: "org_x" })).status, 422, "nilai_tampil hanya dataset");
  const d = (await j(P.kurator.cookie, "GET", "/api/admin/koreksi")).json.baris.find((x) => x.id === r.json.id);
  assert.deepEqual({ entitas: d.entitas, entitas_id: d.entitas_id, kolom: d.kolom, nilai_tampil: d.nilai_tampil }, { entitas: "dataset", entitas_id: "air_energi.json", kolom: "mw", nilai_tampil: "156" });
});

/* ---------- 6b: event saya ---------- */
test("event saya: hadir_pada dan URL sertifikat hanya bila hadir dan acara ditutup; selain itu null", async () => {
  const a = await buatAkun(E, "anggota"), c = await buatSesi(E, a);
  for (const ev of ["acara-uji-a", "acara-uji-b", "acara-uji-c"]) await q("INSERT INTO event_atur (event_id, terbuka, oleh) VALUES (?, 1, ?)", ev, P.admin.id).run();
  const d1 = (await q("INSERT INTO event_daftar (event_id, akun_id) VALUES ('acara-uji-a', ?)", a.id).run()).meta.last_row_id;
  const d2 = (await q("INSERT INTO event_daftar (event_id, akun_id) VALUES ('acara-uji-b', ?)", a.id).run()).meta.last_row_id;
  await q("INSERT INTO event_daftar (event_id, akun_id) VALUES ('acara-uji-c', ?)", a.id).run();
  await q("INSERT INTO event_hadir (daftar_id, event_id, oleh) VALUES (?, 'acara-uji-a', ?)", d1, P.admin.id).run();
  await q("INSERT INTO event_hadir (daftar_id, event_id, oleh) VALUES (?, 'acara-uji-b', ?)", d2, P.admin.id).run();
  await q("INSERT INTO event_tutup (event_id, oleh) VALUES ('acara-uji-a', ?)", P.admin.id).run();
  const s = Object.fromEntries((await j(c, "GET", "/api/event")).json.saya.map((x) => [x.event_id, x]));
  assert.ok(s["acara-uji-a"].hadir_pada > 0);
  assert.match(s["acara-uji-a"].sertifikat, new RegExp(`^https://uji\\.test/sertifikat/v/${d1}\\.[0-9a-f]{32}$`));
  assert.ok(s["acara-uji-b"].hadir_pada > 0);
  assert.equal(s["acara-uji-b"].sertifikat, null, "belum ditutup");
  assert.deepEqual([s["acara-uji-c"].hadir_pada, s["acara-uji-c"].sertifikat], [null, null]);
  const tok = s["acara-uji-a"].sertifikat.split("/").pop();
  const v = await j(null, "GET", "/api/event/sertifikat/" + tok);
  assert.equal(v.status, 200, "URL sertifikat sah di rute verifikasi publik");
  assert.equal(v.json.nama, a.nama);
});

/* ---------- 6c: kegiatan wilayah ---------- */
test("kegiatan wilayah: lokasi, jumlah_peserta, hasil diterima dan tersimpan di isi; kunci asing dan jumlah tak sah 422", async () => {
  await q("INSERT INTO wilayah_akun (akun_id, kode_prov) VALUES (?, '31')", P.wilayah.id).run();
  const kirim = (isi) => {
    const fd = new FormData();
    fd.set("data", JSON.stringify({ jenis: "kegiatan", isi, bukti_url: "https://contoh.example/kegiatan" }));
    return worker.fetch(new Request("https://uji.test/api/wilayah/kelola", { method: "POST", body: fd, headers: { cookie: P.wilayah.cookie, origin: "https://uji.test", "x-pb": "1", "cf-connecting-ip": "198.51.100.77" } }), E, { waitUntil() {} });
  };
  const isi = { judul: "Lokakarya surya", tanggal: "2026-11-20", lokasi: "Gedung Fiktif", jumlah_peserta: 45, hasil: "Tiga rekomendasi kebijakan." };
  const r = await kirim(isi);
  assert.equal(r.status, 201, await r.clone().text());
  const id = (await r.json()).id;
  assert.deepEqual(JSON.parse((await q("SELECT isi FROM wilayah_ajuan WHERE id = ?", id).first()).isi), isi);
  assert.equal((await kirim({ ...isi, peserta_nama: "x" })).status, 422);
  assert.equal((await kirim({ ...isi, jumlah_peserta: -1 })).status, 422);
  assert.equal((await kirim({ ...isi, jumlah_peserta: "banyak" })).status, 422);
});

/* ---------- 6d: id keanggotaan diri sendiri ---------- */
test("org pengguna: anggota biasa menerima id keanggotaannya sendiri saja (tombol Keluar), bukan id anggota lain", async () => {
  const pemilik = await buatAkun(E, "anggota");
  await buatKlaimSetuju(E, pemilik, "org_uji_6d", P.admin);
  await q("INSERT OR IGNORE INTO org_atur (organisasi_id, kategori, kursi) VALUES ('org_uji_6d', 'utama', 20)").run();
  const ang = await buatAkun(E, "anggota"), c = await buatSesi(E, ang);
  const idSaya = (await q("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES ('org_uji_6d', ?, 'anggota')", ang.id).run()).meta.last_row_id;
  const r = (await j(c, "GET", "/api/org/org_uji_6d/pengguna")).json;
  assert.equal(r.lengkap, false);
  const saya = r.pengguna.filter((x) => x.saya), lain = r.pengguna.filter((x) => !x.saya);
  assert.deepEqual(saya, [{ id: idSaya, nama: ang.nama, saya: true }]);
  assert.ok(lain.length >= 1 && lain.every((x) => !("id" in x)), "id anggota lain tidak terbuka");
  assert.equal((await j(c, "DELETE", `/api/org/org_uji_6d/pengguna/${idSaya}`)).status, 200, "id itu cukup untuk keluar");
});
