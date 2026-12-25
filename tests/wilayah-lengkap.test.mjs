// METI Wilayah lengkap (0085, RUANG-ACARA-WILAYAH.md R-11 sampai R-13, RANCANGAN-INDUK-100 butir 53 dan 56). D1 lokal nyata lewat worker.fetch utuh; R2 ditiru. Data karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { buatEnv } from "./_bantu.mjs";
import * as hak from "../src/hak.js";
import { rute } from "../src/wilayah_lengkap.js";
import { semuaPeran, buatAkun, buatSesi, panggil } from "./fixture/gelombang4.mjs";

let E, tutup, P, A, B, warga, R2;
const W = "/api/meti-wilayah"; // rute lain yang diuji di sini: /api/meti-wilayah/ajuan/:id/syarat, /api/meti-wilayah/arsip/:id, /api/meti-wilayah/laporan/berkas/:id, /api/meti-wilayah/laporan/:id/berkas
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (o, m, u, badan) => panggil(E, o?.cookie ?? null, u, { metode: m, badan });
const satu = (s, ...b) => q(s, ...b).first();
async function orang(prov, kelola) {
  const a = await buatAkun(E); a.cookie = await buatSesi(E, a);
  await q("INSERT INTO profil (akun_id, kode_prov) VALUES (?, ?)", a.id, prov).run();
  if (kelola) await q("INSERT INTO wilayah_akun (akun_id, kode_prov) VALUES (?, ?)", a.id, prov).run();
  return a;
}
async function unggah(o, u, bita, tipe) {
  const r = await worker.fetch(new Request("https://uji.test" + u, { method: "POST", headers: { cookie: o.cookie, origin: "https://uji.test", "x-pb": "1", "cf-connecting-ip": "198.51.100.9", "content-type": tipe, "content-length": String(bita.length) }, body: bita }), E, { waitUntil() {} });
  const teks = await r.text(); let json = null; try { json = JSON.parse(teks); } catch { /* bukan JSON */ }
  return { status: r.status, json };
}
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const PDF = new TextEncoder().encode("%PDF-1.4\n%%EOF\n");
const hari = (n) => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);
const lap = { judul: "Seminar energi surya atap", tanggal: "2026-07-25", tempat: "Kampus contoh", ringkasan: "Seminar tentang energi surya atap bagi industri.", hasil: "Disepakati tiga tindak lanjut.", hadir: 120 };

before(async () => {
  ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E);
  R2 = new Map();
  E.BERKAS = { put: async (k, v) => { R2.set(k, v); }, get: async (k) => (R2.has(k) ? { body: R2.get(k) } : null), delete: async (k) => { R2.delete(k); } };
  A = await orang("31", true); B = await orang("32", true); warga = await orang("31");
});
after(async () => { await tutup?.(); });

test("tamu 401 di semua rute; anggota biasa dan admin wilayah provinsi lain 403 di semua rute tulis", async () => {
  for (const k of Object.keys(rute)) {
    const [m, u] = k.split(" "), jalur = u.replace(":kode", "31").replace(":id", "1") + (u.endsWith("/arsip") ? "?jenis=notulen&judul=Dokumen%20uji" : ""), badan = m === "GET" ? undefined : {};
    assert.equal((await j(null, m, jalur, badan)).status, 401, k);
    if (m === "GET" || u.includes("/laporan/:id/berkas")) continue;
    const sah = { jabatan: { nama: "Nama Karangan", jabatan: "Ketua", mulai: "2026-01-01" }, laporan: lap, angka: { nama: "Angka", nilai: 1, satuan: "MW", tahun: 2025, sumber_url: "https://contoh.example/a" },
      isu: { judul: "Isu karangan", uraian: "Uraian isu karangan", tanggal: "2026-08-01" }, putus: { aksi: "setuju" }, tarik: { alasan: "alasan uji" }, wilayah: { nama_berkas: "a.json", sha256: "a".repeat(64), baris: [{}] }, batal: {} };
    const b = sah[jalur.split("?")[0].split("/").filter((x) => !/^\d+$/.test(x)).pop()] ?? {};
    for (const o of [warga, B]) assert.equal((await j(o, m, jalur, m === "PATCH" ? (u.includes("/isu/") ? { judul: "Judul lain" } : { nama: "Nama Lain" }) : b)).status, 403, `${k} oleh ${o === B ? "wilayah lain" : "anggota"}`);
  }
});

test("alur pembentukan melanjutkan ajuan: syarat menahan tahap ditinjau, lalu peta menandai proses dan SK dihitung lama menunggunya", async () => {
  const a = await j(warga, "POST", `${W}/ajuan`, { kode: "14", ketua: "Ketua Karangan", sekretaris: "Sekretaris Karangan", bendahara: "Bendahara Karangan", sekretariat: "Gedung contoh, kota contoh", bidang: ["kebijakan"] });
  assert.equal(a.status, 201, a.teks);
  const id = a.json.id, tahap = (ke) => j(P.admin, "POST", `/api/admin/meti-wilayah/ajuan/${id}/tahap`, { ke });
  let s = await j(warga, "GET", `${W}/ajuan/${id}/syarat`);
  assert.equal(s.status, 200); assert.equal(s.json.lengkap, false); assert.equal(s.json.syarat.length, 5);
  assert.equal((await j(A, "GET", `${W}/ajuan/${id}/syarat`)).status, 404, "ajuan orang lain tidak terlihat");
  const t = await tahap("ditinjau");
  assert.equal(t.status, 409); assert.equal(t.json.kode, "syarat_belum_lengkap"); assert.equal(t.json.kurang.length, 5);
  assert.equal((await j(warga, "POST", `/api/admin/meti-wilayah/ajuan/${id}/syarat`, { kode: "ketua", status: "terpenuhi" })).status, 403);
  for (const kode of hak.SYARAT_MW) assert.equal((await j(P.admin, "POST", `/api/admin/meti-wilayah/ajuan/${id}/syarat`, { kode, status: "terpenuhi", bukti: "berkas ajuan" })).status, 200);
  let peta = (await j(warga, "GET", W)).json.peta.find((x) => x.kode === "14");
  assert.deepEqual(peta, { kode: "14", peta: "proses", tahap: "syarat_lengkap" });
  assert.equal((await tahap("ditinjau")).status, 200);
  await q("UPDATE meti_wilayah_ajuan SET waktu = unixepoch() - 40 * 86400 WHERE id = ?", id).run();
  const sk = (await j(warga, "GET", `${W}/14/lengkap`)).json.sk;
  assert.equal(sk.status, "menunggu"); assert.equal(sk.tahap, "ditinjau"); assert.ok(sk.menunggu_hari >= 39 && sk.menunggu_hari <= 41, String(sk.menunggu_hari));
  assert.equal((await tahap("sk_terbit")).status, 200);
  const r = await j(P.admin, "POST", `/api/admin/meti-wilayah/ajuan/${id}/tahap`, { ke: "pelantikan", sk_nomor: "001/SK/UJI/2026", sk_tanggal: "2026-08-01" });
  assert.equal(r.status, 200, r.teks);
  const sk2 = (await j(warga, "GET", `${W}/14/lengkap`)).json.sk;
  assert.equal(sk2.status, "terbit"); assert.equal(sk2.nomor, "001/SK/UJI/2026"); assert.equal(sk2.menunggu_hari, null);
  assert.equal((await j(warga, "GET", `${W}/36/lengkap`)).json.sk.status, "belum");
});

test("status SK tidak dibaca dari register surat: SK rahasia, draf, dan SK provinsi bernama mirip tidak bocor ke halaman wilayah", async () => {
  const surat = (perihal, sifat, status, nomor) => q(`INSERT INTO srt_keluar (jenis, nomor, tanggal, perihal, sifat, akses, status, asal, pembuat, penyunting) VALUES ('sk', ?, ?, ?, ?, 'admin', ?, 'lama', ?, ?)`, nomor, nomor ? "2026-09-01" : null, perihal, sifat, status, P.super.id, P.super.id).run();
  await surat("SK pengurus METI Wilayah Papua Barat", "biasa", "bernomor", "777/SK/UJI/2026");
  await surat("SK pengurus METI Wilayah Riau", "rahasia", "bernomor", "888/SK/RAHASIA/2026");
  await surat("Rancangan SK pengurus METI Wilayah Lampung", "biasa", "draf", null);
  for (const kode of ["91", "92", "14", "21", "18"]) { // Papua, Papua Barat, Riau, Kepulauan Riau, Lampung
    for (const o of [warga, P.admin]) {
      const r = await j(o, "GET", `${W}/${kode}/lengkap`);
      assert.equal(r.status, 200, r.teks);
      assert.ok(!/777\/SK|888\/SK/.test(r.teks), `nomor surat bocor di ${kode}`);
      if (["91", "92", "18"].includes(kode)) assert.equal(r.json.sk.status, "belum", kode);
      assert.notEqual(r.json.sk.tahap, "draf_sk");
    }
  }
});

test("pengurus: masa jabatan 3 tahun dihitung server, lingkup dari akun, dan fungsi pengingat membaca yang segera berakhir", async () => {
  const r = await j(A, "POST", `${W}/31/jabatan`, { nama: "Ketua Karangan", jabatan: "Ketua", mulai: "2026-07-25", akun_id: warga.id });
  assert.equal(r.status, 201, r.teks);
  assert.equal((await satu("SELECT selesai FROM wilayah_jabatan WHERE id = ?", r.json.id)).selesai, "2029-07-25");
  assert.equal((await j(A, "POST", `${W}/32/jabatan`, { nama: "Ketua Karangan", jabatan: "Ketua", mulai: "2026-07-25" })).status, 403, "kode di alamat tidak memberi hak");
  assert.equal((await j(A, "POST", `${W}/31/jabatan`, { nama: "Orang Luar", jabatan: "Wakil", mulai: "2026-07-25", akun_id: B.id })).status, 422, "akun provinsi lain tidak bisa ditautkan");
  assert.equal((await j(A, "POST", `${W}/31/jabatan`, { nama: "Salah Urut", jabatan: "Wakil", mulai: "2026-07-25", selesai: "2026-01-01" })).status, 422);
  const segera = await j(P.admin, "POST", `${W}/31/jabatan`, { nama: "Sekretaris Karangan", jabatan: "Sekretaris", mulai: hari(-1000), selesai: hari(90), akun_id: warga.id });
  assert.equal(segera.status, 201, segera.teks);
  const ingat = await hak.wilayahJabatanBerakhir(E);
  assert.deepEqual(ingat.map((x) => x.id), [segera.json.id]);
  assert.ok(ingat[0].penerima.includes(warga.id) && ingat[0].penerima.includes(A.id) && !ingat[0].penerima.includes(B.id));
  assert.equal((await hak.wilayahJabatanBerakhir(E, { hari: 30 })).length, 0);
  const d = (await j(warga, "GET", `${W}/31/lengkap`)).json;
  assert.equal(d.pengurus.length, 2); assert.ok(!("akun_id" in d.pengurus[0])); assert.equal(d.pengurus.find((x) => x.id === segera.json.id).segera_berakhir, true);
  assert.equal((await j(A, "PATCH", `${W}/31/jabatan/${segera.json.id}`, { tampil: false })).status, 200);
  assert.equal((await j(warga, "GET", `${W}/31/lengkap`)).json.pengurus.length, 1);
  assert.equal((await j(A, "GET", `${W}/31/kelola`)).json.pengurus.length, 2);
  assert.equal((await j(warga, "GET", `${W}/31/kelola`)).status, 403);
  assert.ok(await satu("SELECT 1 AS y FROM jejak WHERE tabel = 'wilayah_jabatan' AND aksi = 'ubah' AND siapa = ?", A.id));
});

test("laporan kegiatan: pengurus mengirim dan menunggu, pengelola memutus, foto wajib izin tayang dan lolos pemeriksaan isi berkas", async () => {
  assert.equal((await j(B, "POST", `${W}/31/laporan`, lap)).status, 403);
  const r = await j(warga, "POST", `${W}/31/laporan`, lap); // warga = pengurus aktif provinsi 31
  assert.equal(r.status, 201, r.teks); assert.equal(r.json.status, "menunggu");
  const id = r.json.id, u = `${W}/laporan/${id}/berkas`;
  assert.equal((await unggah(warga, `${u}?jenis=foto&nama=a.png`, PNG, "image/png")).json.kode, "persetujuan_wajib");
  assert.equal((await unggah(warga, `${u}?jenis=foto&nama=a.png&izin=1`, PDF, "image/png")).status, 422, "isi bukan gambar");
  assert.equal((await unggah(warga, `${u}?jenis=dokumen&nama=a.pdf`, PNG, "application/pdf")).status, 422, "isi bukan PDF");
  assert.equal((await unggah(B, `${u}?jenis=foto&nama=a.png&izin=1`, PNG, "image/png")).status, 404);
  const f = await unggah(warga, `${u}?jenis=foto&nama=a.png&izin=1`, PNG, "image/png");
  assert.equal(f.status, 201); assert.equal(R2.size, 1);
  assert.equal((await unggah(warga, `${u}?jenis=dokumen&nama=notulen.pdf`, PDF, "application/pdf")).status, 201);
  const orangLain = await orang("31");
  assert.equal((await j(orangLain, "GET", `${W}/31/lengkap`)).json.laporan.length, 0, "yang menunggu tidak tampil");
  assert.equal((await j(orangLain, "GET", `${W}/laporan/berkas/${f.json.id}`)).status, 404);
  assert.equal((await j(warga, "GET", `${W}/31/lengkap`)).json.laporan[0].milik_saya, true);
  assert.equal((await j(A, "POST", `${W}/31/laporan/${id}/putus`, { aksi: "tolak" })).status, 422, "menolak wajib beralasan");
  assert.equal((await j(B, "POST", `${W}/31/laporan/${id}/putus`, { aksi: "setuju" })).status, 403);
  assert.equal((await j(A, "POST", `${W}/31/laporan/${id}/putus`, { aksi: "setuju" })).status, 200);
  assert.equal((await j(A, "POST", `${W}/31/laporan/${id}/putus`, { aksi: "setuju" })).status, 409);
  const tampil = (await j(orangLain, "GET", `${W}/31/lengkap`)).json.laporan;
  assert.equal(tampil.length, 1); assert.equal(tampil[0].berkas.length, 2); assert.equal(tampil[0].hadir, 120);
  assert.equal((await j(orangLain, "GET", `${W}/laporan/berkas/${f.json.id}`)).status, 200);
  assert.deepEqual((await hak.wilayahLaporanTayang(E, warga, { kode: "31" })).map((x) => x.id), [id]);
  const milikA = await j(A, "POST", `${W}/31/laporan`, { ...lap, judul: "Rapat pengurus wilayah" });
  assert.equal(milikA.json.status, "disetujui", "laporan pengelola langsung tayang (AW-3)");
  assert.equal((await j(A, "POST", `${W}/31/laporan/${id}/putus`, { aksi: "tarik", alasan: "salah tanggal" })).status, 200);
  assert.equal((await j(orangLain, "GET", `${W}/31/lengkap`)).json.laporan.length, 1);
});

test("angka daerah wajib bersumber, dokumen wajib PDF dan SK hanya pusat, isu daerah bertahap; semuanya bisa ditarik dengan alasan", async () => {
  const angka = { nama: "Kapasitas surya terpasang", nilai: 12.5, satuan: "MW", tahun: 2025, sumber_url: "https://contoh.example/laporan" };
  assert.equal((await j(A, "POST", `${W}/31/angka`, { ...angka, sumber_url: undefined })).status, 422);
  const a1 = await j(A, "POST", `${W}/31/angka`, angka);
  assert.equal(a1.status, 201, a1.teks);
  assert.equal((await j(A, "POST", `${W}/31/angka`, { ...angka, nilai: 14 })).json.id, a1.json.id, "nama dan tahun sama menimpa");
  assert.equal((await j(B, "POST", `${W}/31/angka/${a1.json.id}/tarik`, { alasan: "uji" })).status, 403);
  const arsip = (jenis) => `${W}/31/arsip?jenis=${jenis}&judul=${encodeURIComponent("Dokumen karangan")}&tanggal=2026-07-25`;
  assert.equal((await unggah(A, arsip("sk"), PDF, "application/pdf")).status, 403, "SK diurus pusat");
  assert.equal((await unggah(A, arsip("notulen"), PNG, "application/pdf")).status, 422);
  const d1 = await unggah(A, arsip("notulen"), PDF, "application/pdf"), sk = await unggah(P.admin, arsip("sk"), PDF, "application/pdf");
  assert.equal(d1.status, 201); assert.equal(sk.status, 201);
  assert.equal((await j(warga, "GET", `${W}/arsip/${d1.json.id}`)).status, 200);
  assert.equal((await j(A, "POST", `${W}/31/arsip/${sk.json.id}/tarik`, { alasan: "uji" })).status, 409, "SK tidak ditarik wilayah");
  assert.equal((await j(A, "POST", `${W}/31/arsip/${d1.json.id}/tarik`, { alasan: "salah berkas" })).status, 200);
  assert.equal((await j(warga, "GET", `${W}/arsip/${d1.json.id}`)).status, 404);
  const isu = { judul: "Izin lokasi pembangkit surya", uraian: "Proses izin lokasi di daerah berjalan lama.", pihak: "Dinas energi provinsi", tanggal: "2026-08-01" };
  assert.equal((await j(A, "POST", `${W}/31/isu`, { ...isu, tahap: "dijawab" })).status, 422, "dijawab perlu jawaban");
  const i1 = await j(A, "POST", `${W}/31/isu`, isu);
  assert.equal(i1.status, 201, i1.teks);
  assert.equal((await j(A, "PATCH", `${W}/31/isu/${i1.json.id}`, { tahap: "selesai", jawaban: "Dinas menyanggupi." })).status, 422, "selesai perlu hasil (CHECK)");
  assert.equal((await j(A, "PATCH", `${W}/31/isu/${i1.json.id}`, { tahap: "audiensi", tgl_audiensi: "2026-08-20" })).status, 200);
  assert.equal((await j(A, "PATCH", `${W}/31/isu/${i1.json.id}`, { tahap: "selesai", jawaban: "Dinas menyanggupi.", hasil: "Izin terbit." })).status, 200);
  const d = (await j(warga, "GET", `${W}/31/lengkap`)).json;
  assert.equal(d.angka[0].nilai, 14); assert.equal(d.isu[0].tahap, "selesai"); assert.deepEqual(d.dokumen.map((x) => x.jenis), ["sk"]);
  assert.equal((await j(A, "POST", `${W}/31/angka/${a1.json.id}/tarik`, { alasan: "sumber dicabut" })).status, 200);
  assert.equal((await j(A, "POST", `${W}/31/isu/${i1.json.id}/tarik`, { alasan: "ganda" })).status, 200);
  const e = (await j(warga, "GET", `${W}/31/lengkap`)).json;
  assert.equal(e.angka.length + e.isu.length, 0);
  assert.equal((await j(A, "GET", `${W}/31/kelola`)).json.isu[0].status, "ditarik");
  for (const t of ["wilayah_angka", "wilayah_dokumen", "wilayah_isu"]) assert.ok(await satu("SELECT 1 AS y FROM jejak WHERE tabel = ? AND aksi = 'cabut'", t), t);
});

test("muat massal: pratinjau tidak menulis, simpan lewat tabel muatan, ulang dianggap ganda, batal memulihkan", async () => {
  const baris = [
    { jenis: "wilayah", kode_prov: "21", status: "berdiri", tgl_pelantikan: "2026-07-25", bidang: ["Kebijakan dan kemitraan", "Teknologi, riset, dan SDM"] },
    { jenis: "pengurus", kode_prov: "21", nama: "Ketua Karangan", jabatan: "Ketua", mulai: "2026-07-25" },
    { jenis: "pengurus", kode_prov: "21", nama: "Wakil Karangan", jabatan: "Wakil Ketua", mulai: "2026-07-25", selesai: "2028-07-25", tampil: false },
    { jenis: "kegiatan", kode_prov: "21", ...lap },
    { jenis: "dokumen", kode_prov: "21", jenis_dok: "sk", judul: "Rancangan SK pengurus (belum terbit)" },
    { jenis: "angka", kode_prov: "21", nama: "Rasio elektrifikasi", nilai: 99.1, satuan: "persen", tahun: 2025, sumber_url: "https://contoh.example/rasio" },
    { jenis: "isu", kode_prov: "21", judul: "Listrik pulau kecil", uraian: "Pulau kecil masih bergantung pada diesel.", tanggal: "2026-08-01" },
  ];
  const m = { nama_berkas: "wilayah.json", sha256: "b".repeat(64) }, U = "/api/admin/muat/wilayah";
  const lama = await satu("SELECT status, sekretariat, bidang, tgl_pelantikan FROM meti_wilayah WHERE kode_prov = '21'");
  const p = await j(P.admin, "POST", U, { ...m, baris: [...baris, { jenis: "angka", kode_prov: "21", nama: "Tanpa sumber", nilai: 1, satuan: "MW", tahun: 2025 }, { jenis: "pengurus", kode_prov: "99", nama: "Nama", jabatan: "Ketua", mulai: "2026-01-01" }] });
  assert.equal(p.status, 200, p.teks); assert.equal(p.json.pratinjau, true); assert.equal(p.json.baru, 7); assert.deepEqual(p.json.galat.map((x) => x.baris), [8, 9]);
  assert.equal((await satu("SELECT COUNT(*) AS n FROM muatan WHERE jenis = 'wilayah'")).n, 0);
  assert.equal((await j(A, "POST", U, { ...m, baris })).status, 403);
  const s = await j(P.admin, "POST", U, { ...m, pratinjau: false, baris });
  assert.equal(s.status, 201, s.teks);
  const w = await satu("SELECT status, sekretariat, bidang, tgl_pelantikan FROM meti_wilayah WHERE kode_prov = '21'");
  assert.equal(w.tgl_pelantikan, "2026-07-25"); assert.equal(w.sekretariat, lama.sekretariat, "kolom yang tidak diisi tidak ditimpa"); assert.equal(JSON.parse(w.bidang).length, 2);
  const d = (await j(warga, "GET", `${W}/21/lengkap`)).json;
  assert.equal(d.pengurus.length, 1, "pengurus bertanda tampil false tidak tayang"); assert.equal(d.pengurus[0].selesai, "2029-07-25"); assert.equal(d.laporan.length, 1); assert.equal(d.dokumen[0].ada_berkas, 0); assert.equal(d.angka.length, 1); assert.equal(d.isu.length, 1);
  assert.equal((await j(warga, "GET", `${W}/arsip/${d.dokumen[0].id}`)).status, 404, "dokumen tanpa berkas tidak bisa diunduh");
  const lagi = await j(P.admin, "POST", U, { ...m, baris });
  assert.equal(lagi.json.baru, 1); assert.equal(lagi.json.ganda.length, 6, "hanya baris provinsi yang selalu boleh diulang");
  assert.equal((await j(P.admin, "GET", U)).json.baris[0].jumlah, 7);
  const b = await j(P.admin, "POST", `${U}/${s.json.muatan_id}/batal`, {});
  assert.equal(b.status, 200, b.teks); assert.equal(b.json.dipertahankan, 0);
  assert.deepEqual(await satu("SELECT status, sekretariat, bidang, tgl_pelantikan FROM meti_wilayah WHERE kode_prov = '21'"), lama);
  const e = (await j(warga, "GET", `${W}/21/lengkap`)).json;
  assert.equal(e.pengurus.length + e.laporan.length + e.dokumen.length + e.angka.length + e.isu.length, 0);
  assert.equal((await j(P.admin, "POST", `${U}/${s.json.muatan_id}/batal`, {})).status, 409);
});

test("migrasi 0085 belum diterapkan: rute membalas 503 fitur_belum_aktif, alur ajuan lama tetap jalan", async () => {
  for (const t of ["wilayah_laporan_berkas", "wilayah_laporan", "wilayah_jabatan", "wilayah_dokumen", "wilayah_angka", "wilayah_isu", "wilayah_muat_asal", "wilayah_syarat"]) await q(`DROP TABLE ${t}`).run();
  for (const [o, m, u, b] of [[warga, "GET", `${W}/31/lengkap`], [A, "POST", `${W}/31/jabatan`, { nama: "Nama Karangan", jabatan: "Ketua", mulai: "2026-01-01" }], [A, "POST", `${W}/31/isu`, { judul: "Isu karangan", uraian: "Uraian isu karangan", tanggal: "2026-08-01" }]]) {
    const r = await j(o, m, u, b);
    assert.equal(r.status, 503, u); assert.equal(r.json.kode, "fitur_belum_aktif");
  }
  assert.equal((await hak.wilayahJabatanBerakhir(E)).length, 0);
  assert.equal((await j(warga, "GET", W)).status, 200);
});
