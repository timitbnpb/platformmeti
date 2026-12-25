// Naskah kebijakan dan kliping (0090, PENGETAHUAN-MITRA K-1, K-2) di D1 lokal nyata: naskah dan ringkasannya tidak keluar ke selain admin sebelum izin penulis tercatat,
// izin hanya bertambah, nomor seri diberi server, berkas dicek dari isinya, muat massal bisa dipratinjau dan dibatalkan, kliping hanya tautan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import { panggil, semuaPeran } from "./fixture/gelombang4.mjs";
import worker from "../src/worker.js";

let E, tutup, P;
const R2 = new Map();
const BERKAS = { put: async (k, v) => { R2.set(k, new Uint8Array(v)); }, get: async (k) => (R2.has(k) ? { body: new Response(R2.get(k)).body } : null), delete: async (k) => { R2.delete(k); } };
before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } })); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const adm = (jalur, badan, metode = "POST") => panggil(E, P.admin.cookie, jalur, { metode, badan });
const LAIN = ["anggota", "pengurus", "kurator", "wilayah"];
const NASKAH = { judul: "Strategi surya kepulauan rahasia", jenis: "naskah_kebijakan", asal: "wilayah", asal_rinci: "Kepulauan Riau", kode_prov: "21", penulis: "Penulis Uji",
  ringkas: "Ringkasan rahasia yang belum boleh tampil", tema: "surya", bahasa: "en", tanggal: "2026-08-22", berkas_jalur: "kepri/00003563.pdf" };
const TAHUN = new Date().getUTCFullYear();
const unggah = (id, badan, siapa = P.admin) => worker.fetch(new Request(`https://uji.test/api/admin/naskah-kebijakan/${id}/berkas?nama=Naskah%20uji.pdf`, { method: "POST", body: badan, headers: { origin: "https://uji.test", "x-pb": "1", cookie: siapa.cookie } }), E, { waitUntil() {} });
const PDF = new TextEncoder().encode("%PDF-1.4 naskah uji");
let ID;

test("rute admin: tamu 401, selain admin 403; isian salah 422", async () => {
  for (const [j, m] of [["/api/admin/naskah-kebijakan", "POST"], ["/api/admin/naskah-kebijakan/1", "PATCH"], ["/api/admin/naskah-kebijakan/1/izin", "POST"], ["/api/admin/kliping", "POST"], ["/api/admin/kliping/1", "PATCH"],
    ["/api/admin/muat/naskah-kebijakan", "GET"], ["/api/admin/muat/naskah-kebijakan", "POST"], ["/api/admin/muat/naskah-kebijakan/1/batal", "POST"], ["/api/admin/muat/kliping", "GET"], ["/api/admin/muat/kliping", "POST"], ["/api/admin/muat/kliping/1/batal", "POST"]]) {
    assert.equal((await panggil(E, null, j, { metode: m, badan: m === "GET" ? undefined : {} })).status, 401, j);
    for (const p of LAIN) assert.equal((await panggil(E, P[p].cookie, j, { metode: m, badan: m === "GET" ? undefined : {} })).status, 403, p + " " + j);
  }
  for (const p of LAIN) assert.equal((await unggah(1, PDF, P[p])).status, 403);
  assert.equal((await panggil(E, null, "/api/naskah-kebijakan")).status, 401);
  assert.equal((await panggil(E, null, "/api/kliping")).status, 401);
  assert.deepEqual((await adm("/api/admin/naskah-kebijakan", { ...NASKAH, asal: "kepri" })).json.medan, ["asal"]);
  assert.deepEqual((await adm("/api/admin/naskah-kebijakan", { judul: "Tanpa penulis sama sekali", jenis: "kajian", asal: "pusat" })).json.medan, ["penulis"]);
  assert.equal((await adm("/api/admin/naskah-kebijakan", { ...NASKAH, izin: "diberikan" })).status, 422, "izin tidak bisa dititipkan lewat isian");
});

test("sebelum izin penulis tercatat: naskah, ringkasan, hitungan, rincian, dan berkas hanya untuk admin", async () => {
  const r = await adm("/api/admin/naskah-kebijakan", NASKAH);
  assert.equal(r.status, 201); ID = r.json.id;
  assert.equal((await unggah(ID, new TextEncoder().encode("MZ bukan pdf"))).status, 415);
  assert.equal(R2.size, 0);
  assert.equal((await unggah(ID, PDF)).status, 201);
  assert.equal((await unggah(9999, PDF)).status, 404); assert.equal(R2.size, 1, "objek yatim dibuang");
  for (const p of LAIN) {
    const d = await panggil(E, P[p].cookie, "/api/naskah-kebijakan");
    assert.deepEqual([d.status, d.json.total, d.json.baris, d.json.hitung.asal], [200, 0, [], []], p);
    assert.doesNotMatch(d.teks, /rahasia|Penulis Uji|00003563/);
    assert.equal((await panggil(E, P[p].cookie, "/api/naskah-kebijakan?q=surya")).json.total, 0);
    assert.equal((await panggil(E, P[p].cookie, `/api/naskah-kebijakan/${ID}`)).status, 404);
    assert.equal((await panggil(E, P[p].cookie, `/api/naskah-kebijakan/${ID}/berkas`)).status, 404);
  }
  for (const p of ["admin", "super"]) {
    const d = (await panggil(E, P[p].cookie, "/api/naskah-kebijakan")).json;
    assert.deepEqual([d.total, d.baris[0].izin, d.baris[0].nomor_seri, d.baris[0].berkas_jalur, d.baris[0].ada_berkas], [1, "belum", null, "kepri/00003563.pdf", true]);
  }
  assert.equal((await panggil(E, P.admin.cookie, "/api/naskah-kebijakan?izin=belum")).json.total, 1);
  assert.equal((await panggil(E, P.admin.cookie, "/api/naskah-kebijakan?izin=diberikan")).json.total, 0);
});

test("izin tercatat: nomor seri dari server, naskah tampil tanpa jalur berkas dan tanpa riwayat izin; dicabut = hilang lagi, nomor tetap", async () => {
  const izin = (badan, id = ID) => adm(`/api/admin/naskah-kebijakan/${id}/izin`, badan);
  assert.deepEqual((await izin({ status: "diberikan", tanggal: "2026-12-20" })).json.medan, ["bukti"]);
  assert.equal((await izin({ status: "disetujui", bukti: "surat tertulis", tanggal: "2026-12-20" })).status, 422);
  assert.equal((await izin({ status: "dicabut", bukti: "surat tertulis", tanggal: "2026-12-20" })).status, 409, "belum ada izin yang bisa dicabut");
  assert.equal((await izin({ status: "diberikan", bukti: "surat tertulis", tanggal: "2026-12-20" }, 9999)).status, 404);
  const r = await izin({ status: "diberikan", bukti: "Surat tertulis penulis, 20 Desember 2026", tanggal: "2026-12-20" });
  assert.deepEqual([r.status, r.json], [201, { izin: "diberikan", nomor_seri: `NK-METI/${TAHUN}/001` }]);
  assert.equal((await izin({ status: "diberikan", bukti: "surat kedua", tanggal: "2026-12-21" })).status, 409, "status sama dengan izin terakhir");
  for (const p of LAIN) {
    const d = await panggil(E, P[p].cookie, "/api/naskah-kebijakan?asal=wilayah&kode_prov=21&q=kepulauan");
    assert.equal(d.json.total, 1, p);
    assert.deepEqual([d.json.baris[0].nomor_seri, d.json.baris[0].kedudukan, d.json.baris[0].ringkas], [`NK-METI/${TAHUN}/001`, "pandangan_penulis", NASKAH.ringkas]);
    assert.doesNotMatch(d.teks, /00003563|berkas_jalur|"izin"|muatan_id/);
    const s = await panggil(E, P[p].cookie, `/api/naskah-kebijakan/${ID}`);
    assert.equal(s.status, 200); assert.doesNotMatch(s.teks, /riwayat_izin|Surat tertulis|00003563/);
    const b = await worker.fetch(minta(`/api/naskah-kebijakan/${ID}/berkas`, { cookie: P[p].cookie }), E, { waitUntil() {} });
    assert.deepEqual([b.status, b.headers.get("content-type"), b.headers.get("x-content-type-options"), await b.text()], [200, "application/pdf", "nosniff", "%PDF-1.4 naskah uji"]);
    assert.match(b.headers.get("content-disposition"), /^attachment/);
  }
  assert.equal((await panggil(E, P.admin.cookie, `/api/naskah-kebijakan/${ID}`)).json.riwayat_izin.length, 1);
  // naskah kedua mendapat nomor berikutnya
  const dua = (await adm("/api/admin/naskah-kebijakan", { ...NASKAH, judul: "Naskah kedua untuk nomor seri", kedudukan: "posisi_resmi" })).json.id;
  assert.equal((await izin({ status: "diberikan", bukti: "keputusan rapat pengurus", tanggal: "2026-12-22" }, dua)).json.nomor_seri, `NK-METI/${TAHUN}/002`);
  // cabut: hilang dari selain admin, nomor seri tetap; diberikan lagi memakai nomor yang sama
  assert.equal((await izin({ status: "dicabut", bukti: "penulis menarik izin", tanggal: "2026-12-23" })).json.nomor_seri, `NK-METI/${TAHUN}/001`);
  for (const p of LAIN) {
    assert.deepEqual((await panggil(E, P[p].cookie, "/api/naskah-kebijakan")).json.baris.map((x) => x.id), [dua], p);
    assert.equal((await panggil(E, P[p].cookie, `/api/naskah-kebijakan/${ID}/berkas`)).status, 404);
  }
  assert.equal((await izin({ status: "diberikan", bukti: "izin baru tertulis", tanggal: "2026-12-24" })).json.nomor_seri, `NK-METI/${TAHUN}/001`);
  assert.deepEqual((await q("SELECT status FROM naskah_izin WHERE naskah_id = ? ORDER BY id", ID).all()).results.map((x) => x.status), ["diberikan", "dicabut", "diberikan"], "izin hanya bertambah");
  // ditarik admin = hilang walau berizin
  assert.equal((await adm(`/api/admin/naskah-kebijakan/${dua}`, { status: "ditarik" }, "PATCH")).status, 200);
  assert.deepEqual((await panggil(E, P.anggota.cookie, "/api/naskah-kebijakan")).json.baris.map((x) => x.id), [ID]);
  const jejak = (await q("SELECT aksi, ke FROM jejak WHERE tabel = 'naskah_kebijakan'").all()).results;
  assert.ok(jejak.some((j) => j.aksi === "tinjau" && /izin penulis diberikan/.test(j.ke)));
  assert.doesNotMatch(JSON.stringify(jejak), /Surat tertulis|rahasia/);
});

const muatan = (baris, pratinjau) => ({ nama_berkas: "naskah-kebijakan.json", sha256: "a".repeat(64), ...(pratinjau === false ? { pratinjau: false } : {}), baris });
test("muat massal naskah: pratinjau tidak menulis, simpan tanpa izin, ganda dilewati, batal menyisakan yang sudah berizin", async () => {
  const baris = [
    { judul: "Air dulu, pertumbuhan digital kemudian", jenis: "naskah_kebijakan", asal: "wilayah", asal_rinci: "Kepulauan Riau", kode_prov: "21", penulis: "Penulis Muat", bahasa: "en", tanggal: "2026-08-01", berkas_jalur: "kepri/00003246.pdf" },
    { judul: "Kajian energi terbarukan Oktober", jenis: "kajian", asal: "pusat", penulis: "Tim penyusun" },
    { judul: NASKAH.judul, jenis: "naskah_kebijakan", asal: "wilayah", penulis: NASKAH.penulis },
    { judul: "Baris salah", jenis: "opini", asal: "pusat", penulis: "X" },
  ];
  const n = async () => (await q("SELECT COUNT(*) AS n FROM naskah_kebijakan").first()).n, awal = await n();
  const p = await adm("/api/admin/muat/naskah-kebijakan", muatan(baris));
  assert.deepEqual([p.status, p.json.pratinjau, p.json.baru, p.json.ganda, p.json.galat], [200, true, 2, [3], [{ baris: 4, medan: ["jenis", "penulis"] }]]);
  assert.equal(await n(), awal, "pratinjau tidak menulis");
  assert.equal((await adm("/api/admin/muat/naskah-kebijakan", muatan(baris, false))).status, 422, "ada baris galat = tidak disimpan");
  const s = await adm("/api/admin/muat/naskah-kebijakan", muatan(baris.slice(0, 3), false));
  assert.deepEqual([s.status, s.json.baru], [201, 2]); assert.equal(await n(), awal + 2);
  const dimuat = (await q("SELECT id, kedudukan, bahasa FROM naskah_kebijakan WHERE muatan_id = ? ORDER BY id", s.json.muatan_id).all()).results;
  assert.deepEqual(dimuat.map((x) => [x.kedudukan, x.bahasa]), [["pandangan_penulis", "en"], ["pandangan_penulis", "id"]]);
  assert.equal((await q("SELECT COUNT(*) AS n FROM naskah_izin WHERE naskah_id IN (?, ?)", dimuat[0].id, dimuat[1].id).first()).n, 0, "dimuat tanpa izin");
  assert.equal((await panggil(E, P.anggota.cookie, "/api/naskah-kebijakan")).json.total, 1, "yang dimuat belum tampil");
  assert.equal((await panggil(E, P.admin.cookie, "/api/admin/muat/naskah-kebijakan")).json.baris[0].jumlah, 2);
  await adm(`/api/admin/naskah-kebijakan/${dimuat[0].id}/izin`, { status: "diberikan", bukti: "surat tertulis penulis", tanggal: "2026-12-24" });
  const b = await adm(`/api/admin/muat/naskah-kebijakan/${s.json.muatan_id}/batal`, {});
  assert.deepEqual([b.status, b.json], [200, { dibatalkan: 1, dipertahankan: 1 }]);
  assert.equal((await adm(`/api/admin/muat/naskah-kebijakan/${s.json.muatan_id}/batal`, {})).status, 409);
  assert.equal((await adm("/api/admin/muat/naskah-kebijakan/9999/batal", {})).status, 404);
});

test("kliping: hanya tautan https bukan antaranews; dikelompokkan per kegiatan; sembunyi tidak tampil; muat dan batal", async () => {
  const K = { judul: "METI siapkan rekomendasi percepatan energi terbarukan", media: "CNN Indonesia", url: "https://www.cnnindonesia.example/ekonomi/1", tanggal: "2026-09-04", kegiatan: "IndoEBTKE ConEx 2026", acara: "indoebtke-conex-2026" };
  assert.deepEqual((await adm("/api/admin/kliping", { ...K, url: "https://www.antaranews.com/berita/1" })).json.medan, ["url"]);
  assert.deepEqual((await adm("/api/admin/kliping", { ...K, url: "http://tanpa-tls.example/1" })).json.medan, ["url"]);
  assert.deepEqual((await adm("/api/admin/kliping", { ...K, isi: "salinan isi berita" })).json.medan, ["isi"], "isi berita tidak punya tempat");
  const a = (await adm("/api/admin/kliping", K)).json.id;
  assert.equal((await adm("/api/admin/kliping", K)).status, 409, "tautan sama");
  const m = await adm("/api/admin/muat/kliping", { nama_berkas: "kliping.json", sha256: "b".repeat(64), pratinjau: false, baris: [
    { judul: "Liputan pelantikan wilayah", media: "Media Daerah", url: "https://daerah.example/pelantikan", tanggal: "2026-12-12", kegiatan: "Pelantikan METI Sumatera Utara" },
    { judul: "Liputan kedua ConEx", media: "Media Energi", url: "https://energi.example/conex", kegiatan: "IndoEBTKE ConEx 2026", acara: "indoebtke-conex-2026" },
    { judul: "Tautan yang sudah ada", media: "CNN Indonesia", url: K.url, kegiatan: "IndoEBTKE ConEx 2026" },
  ] });
  assert.deepEqual([m.status, m.json.baru, m.json.ganda], [201, 2, [3]]);
  const d = (await panggil(E, P.anggota.cookie, "/api/kliping")).json;
  assert.equal(d.total, 3);
  assert.deepEqual(d.kegiatan.map((x) => [x.k, x.n]), [["Pelantikan METI Sumatera Utara", 1], ["IndoEBTKE ConEx 2026", 2]]);
  assert.deepEqual(Object.keys(d.baris[0]).sort(), ["acara", "id", "judul", "kegiatan", "media", "tanggal", "url"]);
  assert.equal((await panggil(E, P.wilayah.cookie, "/api/kliping?acara=indoebtke-conex-2026")).json.total, 2);
  assert.equal((await adm(`/api/admin/kliping/${a}`, { status: "sembunyi" }, "PATCH")).status, 200);
  assert.equal((await panggil(E, P.pengurus.cookie, "/api/kliping?acara=indoebtke-conex-2026")).json.total, 1);
  assert.equal((await panggil(E, P.admin.cookie, "/api/kliping?acara=indoebtke-conex-2026")).json.total, 2);
  assert.deepEqual((await adm(`/api/admin/muat/kliping/${m.json.muatan_id}/batal`, {})).json, { dibatalkan: 2, dipertahankan: 0 });
  assert.equal((await panggil(E, P.admin.cookie, "/api/kliping")).json.total, 1);
});

test("tabel belum ada: 503 fitur_belum_aktif, bukan galat mentah", async () => {
  await q("DROP TABLE kliping").run();
  const r = await panggil(E, P.anggota.cookie, "/api/kliping");
  assert.deepEqual([r.status, r.json.kode], [503, "fitur_belum_aktif"]);
});
