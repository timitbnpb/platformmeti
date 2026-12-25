// Butir 9, 43, 44, 46, 89, 94 (0088) dan 86, 98 lewat worker.fetch utuh, D1 lokal nyata. Semua data karangan.
// Rute: POST /api/proker-tugas, GET /api/proker-tugas, GET /api/proker-rapor, GET /api/percontohan, GET /api/percontohan/:id, POST /api/percontohan,
// POST /api/percontohan/:id/status, POST /api/admin/berita-draf, GET /api/tanya-pakar, GET /api/tanya-pakar/terjawab, POST /api/tanya-pakar,
// POST /api/tanya-pakar/:id/jawab, GET /api/admin/tanya-pakar, POST /api/admin/tanya-pakar/:id/teruskan, POST /api/admin/tanya-pakar/jawab/:id/putus, GET /api/admin/arsip/mirip
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { buatAkun, buatSesi, panggil, semuaPeran } from "./fixture/gelombang4.mjs";
import { hitungRapor, TANDA_DRAF } from "../src/tindak_lanjut.js";
import { kelompokMirip, kunciMirip, pilahBerkas } from "../public/inti/arsip_pilah.js";
import { rakit } from "../scripts/pipa/rujukan_pasal.mjs";

let E, tutup, P, ketua, pj, lain;
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  P = await semuaPeran(E);
  const akun = async (surel) => { const a = await buatAkun(E, "anggota", surel ? { surel } : {}); return { ...a, cookie: await buatSesi(E, a) }; };
  ketua = await akun(); pj = await akun("pj@example.org"); lain = await akun("lain@example.org");
  await E.DB.prepare("INSERT INTO unit_pimpinan (unit, akun_id, jabatan) VALUES ('data', ?, 'ketua')").bind(ketua.id).run();
});
after(async () => { await tutup?.(); });
const k = (siapa, jalur, badan) => panggil(E, siapa?.cookie, jalur, { metode: badan ? "POST" : "GET", badan });

test("tugas notulen: menjadi program kerja, hanya pimpinan atau admin, PJ melihat miliknya, orang lain tidak", async () => {
  const d = { unit: "data", judul: "Kirim data karangan", tenggat: "2020-01-31", pj: "Penanggung Karangan", pj_surel: "pj@example.org", sumber_jenis: "notulen", sumber_id: "rapat-1" };
  assert.equal((await k(null, "/api/proker-tugas", d)).status, 401);
  assert.equal((await k(lain, "/api/proker-tugas", d)).status, 403);
  assert.equal((await k(ketua, "/api/proker-tugas", { ...d, liar: 1 })).status, 422);
  assert.equal((await k(ketua, "/api/proker-tugas", { ...d, pj_surel: "tidakada@example.org" })).status, 422);
  const r = await k(ketua, "/api/proker-tugas", d);
  assert.deepEqual([r.status, r.json.status], [201, "usulan"]);
  assert.equal((await k(ketua, "/api/proker-tugas", d)).status, 409);
  assert.equal((await k(ketua, "/api/proker-tugas", { ...d, unit: "esg" })).status, 403);
  for (const [siapa, n] of [[pj, 1], [ketua, 1], [P.admin, 1], [P.pengurus, 1], [lain, 0], [P.kurator, 0]])
    assert.equal((await k(siapa, "/api/proker-tugas?sumber_jenis=notulen&sumber_id=rapat-1")).json.baris.length, n);
  const [t] = (await k(pj, "/api/proker-tugas?saya=1")).json.baris;
  assert.deepEqual([t.saya, t.terlambat, t.pj], [true, true, "Penanggung Karangan"]);
});

test("rapor: dihitung; bulan tanpa data bukan nol; tanpa bukti dan terlambat", async () => {
  const s = (tgl) => Date.parse(tgl + "T05:00:00Z") / 1000, kini = Date.parse("2026-12-25T05:00:00Z");
  const p = (id, x) => ({ id, unit: "data", judul: "Program " + id, selesai: null, bukti: 0, waktu: s("2026-10-01"), status: "berjalan", riwayat: [{ ke: "disahkan", waktu: s("2026-10-01") }], ...x });
  const program = [
    p(1, { status: "selesai", selesai: "2026-11-10", riwayat: [{ ke: "disahkan", waktu: s("2026-10-01") }, { ke: "selesai", waktu: s("2026-11-09") }] }),
    p(2, { selesai: "2026-11-20" }),
    p(3, { status: "usulan", selesai: "2026-11-01", riwayat: [{ ke: "usulan", waktu: s("2026-10-01") }] }),
  ];
  const n = hitungRapor(program, "2026-11", kini);
  assert.deepEqual(n.unit.map((u) => [u.selesai.map((x) => x.id), u.terlambat.map((x) => x.id), u.tanpa_bukti.map((x) => x.id)]), [[[1], [2], [1]]]);
  for (const bulan of ["2026-09", "2027-02"]) assert.deepEqual(hitungRapor(program, bulan, kini), { bulan, ada_data: false, unit: [] });
  const r = await k(lain, "/api/proker-rapor?bulan=2019-01");
  assert.deepEqual([r.status, r.json.ada_data], [200, false]);
  assert.equal((await k(lain, "/api/proker-rapor?bulan=2026-13")).status, 422);
});

test("percontohan: status urut, tolak beralasan, riwayat tidak bisa diubah, anggota lain tidak melihat", async () => {
  const id = (await k(pj, "/api/percontohan", { unit: "data", judul: "Uji karangan", uraian: "Uraian percontohan karangan." })).json.id;
  assert.equal((await k(lain, `/api/percontohan/${id}`)).status, 404);
  assert.equal((await k(lain, "/api/percontohan")).json.baris.length, 0);
  assert.equal((await k(lain, `/api/percontohan/${id}/status`, { status: "dinilai" })).status, 404);
  assert.equal((await k(pj, `/api/percontohan/${id}/status`, { status: "dinilai" })).status, 403, "pengaju bukan penilai");
  assert.equal((await k(ketua, `/api/percontohan/${id}/status`, { status: "selesai" })).status, 409, "lompat tahap");
  assert.equal((await k(ketua, `/api/percontohan/${id}/status`, { status: "ditolak" })).status, 422);
  assert.equal((await k(ketua, `/api/percontohan/${id}/status`, { status: "dinilai" })).status, 200);
  assert.equal((await k(ketua, `/api/percontohan/${id}/status`, { status: "ditolak", alasan: "Di luar lingkup karangan" })).status, 200);
  const r = (await k(pj, `/api/percontohan/${id}`)).json;
  assert.deepEqual([r.status, r.milik, r.riwayat.map((x) => x.status)], ["ditolak", true, ["diterima", "dinilai", "ditolak"]]);
  await assert.rejects(E.DB.prepare("UPDATE percontohan_riwayat SET alasan = 'x'").run(), /tidak boleh diubah/);
  await assert.rejects(E.DB.prepare("DELETE FROM percontohan_riwayat").run(), /tidak boleh dihapus/);
});

test("tanya pakar: pakar hanya yang ditujukan, jawaban tampil sesudah disetujui", async () => {
  const q = { isi: "Pertanyaan karangan tentang surya?", jenis: "isu", sasaran_id: "uji-1" };
  const id = (await k(pj, "/api/tanya-pakar", q)).json.id;
  const lihat = async () => [(await k(pj, "/api/tanya-pakar")).json.saya[0].jawaban, (await k(lain, "/api/tanya-pakar/terjawab?jenis=isu&sasaran_id=uji-1")).json.baris.length];
  assert.equal((await k(ketua, `/api/tanya-pakar/${id}/jawab`, { isi: "Jawaban sebelum diteruskan." })).status, 404);
  assert.equal((await k(pj, `/api/admin/tanya-pakar/${id}/teruskan`, { pakar_surel: "lain@example.org", batas: "2099-01-01" })).status, 403);
  assert.equal((await k(P.admin, `/api/admin/tanya-pakar/${id}/teruskan`, { pakar_surel: "pj@example.org", batas: "2099-01-01" })).status, 422);
  assert.equal((await k(P.admin, `/api/admin/tanya-pakar/${id}/teruskan`, { pakar_surel: "lain@example.org", batas: "2020-01-01" })).status, 422);
  assert.equal((await k(P.admin, `/api/admin/tanya-pakar/${id}/teruskan`, { pakar_surel: "lain@example.org", batas: "2099-01-01" })).status, 200);
  const tuju = (await k(lain, "/api/tanya-pakar")).json.untuk_saya;
  assert.deepEqual([tuju.length, "penanya" in tuju[0], "penanya_nama" in tuju[0]], [1, false, false]);
  assert.equal((await k(ketua, "/api/tanya-pakar")).json.untuk_saya.length, 0);
  assert.equal((await k(ketua, `/api/tanya-pakar/${id}/jawab`, { isi: "Bukan pakar yang dituju." })).status, 404);
  const j1 = (await k(lain, `/api/tanya-pakar/${id}/jawab`, { isi: "Jawaban pertama karangan." })).json.id;
  assert.equal((await k(lain, `/api/tanya-pakar/${id}/jawab`, { isi: "Jawaban ganda karangan." })).status, 409);
  assert.deepEqual(await lihat(), [null, 0], "menunggu tidak terlihat");
  assert.equal((await k(lain, `/api/admin/tanya-pakar/jawab/${j1}/putus`, { putusan: "setuju" })).status, 403);
  assert.equal((await k(P.admin, `/api/admin/tanya-pakar/jawab/${j1}/putus`, { putusan: "tolak" })).status, 422);
  assert.equal((await k(P.admin, `/api/admin/tanya-pakar/jawab/${j1}/putus`, { putusan: "tolak", alasan: "Perbaiki sumber" })).status, 200);
  assert.deepEqual(await lihat(), [null, 0], "ditolak tidak terlihat");
  const j2 = (await k(lain, `/api/tanya-pakar/${id}/jawab`, { isi: "Jawaban kedua karangan." })).json.id;
  assert.equal((await k(P.admin, `/api/admin/tanya-pakar/jawab/${j2}/putus`, { putusan: "setuju" })).status, 200);
  const [jawab, n] = await lihat();
  assert.deepEqual([jawab.isi, n], ["Jawaban kedua karangan.", 1]);
  assert.equal((await k(P.admin, "/api/admin/tanya-pakar")).json.baris[0].jawaban.length, 2);
  assert.equal((await k(lain, "/api/admin/tanya-pakar")).status, 403);
});

test("draf berita: hanya dari yang disetujui, tanpa isi internal, tidak terbit sendiri", async () => {
  const lap = (status) => E.DB.prepare("INSERT INTO wilayah_laporan (kode_prov, judul, tanggal, tempat, ringkasan, hasil, status) VALUES ('31', 'Temu karangan', '2026-03-01', 'Tempat rahasia', 'Ringkasan internal karangan.', 'Hasil internal', ?) RETURNING id").bind(status).first();
  const tunggu = await lap("menunggu"), sah = await lap("disetujui");
  assert.equal((await k(P.pengurus, "/api/admin/berita-draf", { sumber: "wilayah_laporan", id: sah.id })).status, 403);
  assert.equal((await k(P.admin, "/api/admin/berita-draf", { sumber: "wilayah_laporan", id: tunggu.id })).status, 404);
  const r = await k(P.admin, "/api/admin/berita-draf", { sumber: "wilayah_laporan", id: sah.id });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  assert.equal((await k(P.admin, "/api/admin/berita-draf", { sumber: "wilayah_laporan", id: sah.id })).json.ref, r.json.ref);
  const b = await E.DB.prepare("SELECT terbit, isi FROM berita_meti WHERE ref = ?").bind(r.json.ref).first();
  assert.equal(b.terbit, 0);
  assert.ok(b.isi.includes(TANDA_DRAF) && !/internal|rahasia/i.test(b.isi.replace(/isi rapat internal/, "")));
  assert.equal((await k(lain, `/api/berita-meti/${r.json.ref}`)).status, 404);
  const ubah = (badan) => panggil(E, P.admin.cookie, `/api/berita-meti/${r.json.ref}`, { metode: "PATCH", badan });
  assert.notEqual((await ubah({ terbit: 1 })).status, 200, "penanda draf masih ada");
  assert.equal((await ubah({ terbit: 1, isi: "Tulisan orang.", ringkasan: null })).status, 200);
});

test("nama hampir sama dan pemilah impor zip", async () => {
  assert.equal(kunciMirip("Laporan_Tahunan 2025 (1) FINAL.pdf"), kunciMirip("laporan tahunan 2025.docx"));
  assert.notEqual(kunciMirip("Laporan 2025"), kunciMirip("Laporan 2026"));
  assert.equal(kelompokMirip([{ id: 1, judul: "Profil Organisasi" }, { id: 2, judul: "profil organisasi rev2" }, { id: 3, judul: "Lain sekali" }]).length, 1);
  for (const [nama, alasan] of [["_chat.txt", "teks_obrolan"], ["Uji.vcf", "kontak"], ["scan_KTP.jpg", "identitas"], ["mutasi-bank.pdf", "rekening"], ["daftar hadir.xlsx", "kontak"], ["VID-1.mp4", "jenis_tidak_diterima"], ["materi webinar.pdf", null]])
    assert.deepEqual([pilahBerkas(nama).alasan, pilahBerkas(nama).tahan], [alasan, alasan !== null], nama);
  assert.equal((await k(lain, "/api/admin/arsip/mirip")).status, 403);
  assert.deepEqual((await k(P.admin, "/api/admin/arsip/mirip")).json, { kelompok: [] });
  const c = await k(P.admin, "/api/admin/arsip/cocok", { berkas: [{ nama: "Materi Rapat.pdf", sha256: "a".repeat(64) }, { nama: "materi rapat (2).pdf", sha256: "b".repeat(64) }] });
  assert.deepEqual(c.json.hasil[0].mirip_unggahan, ["materi rapat (2).pdf"]);
});

test("rujukan pasal: kutipan yang tidak ada di pasal ditolak", () => {
  const md = 'sumber: {"url":"https://example.org/a"}\n\n### Pasal 1\n\nWajib lapor setiap tahun.\n';
  const isi = (kutip, pasal = "1") => ({ kewajiban: [{ id: "x", regulasi_id: "uu-1-2000", pasal, kutip }] });
  assert.equal(rakit("kewajiban_regulasi", isi("lapor setiap tahun"), () => md).kewajiban[0].sumber_url, "https://example.org/a");
  assert.throws(() => rakit("kewajiban_regulasi", isi("lapor setiap bulan"), () => md), /kutipan tidak ada/);
  assert.throws(() => rakit("kewajiban_regulasi", isi("lapor setiap tahun", "2"), () => md), /kutipan tidak ada/);
});
