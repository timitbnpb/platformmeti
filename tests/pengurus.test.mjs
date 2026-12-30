// Jabatan, komitmen, usul kursi, nonaktif, pemeriksaan basis, suara pengurus (0087) lewat worker.fetch, D1 LOKAL nyata. Data karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { buatAkun, buatSesi, panggil, semuaPeran } from "./fixture/gelombang4.mjs";
import { periksaBasis } from "../src/pengurus.js";

let E, tutup, P, LAIN, SK;
const hari = (n = 0) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  P = await semuaPeran(E);
  const a = await buatAkun(E, "anggota"); LAIN = { ...a, cookie: await buatSesi(E, a) };
  SK = (await E.DB.prepare("INSERT INTO srt_keluar (deret, jenis, tanggal, perihal, kepada, isi, teks, status, nomor, urut, tahun, pembuat, penyunting) VALUES ('SK','sk','2027-01-01','SK karangan','[\"Pengurus\"]','{}','x','bernomor','0001/METI-SK/I/2027',1,2027,?1,?1)").bind(P.admin.id).run()).meta.last_row_id;
  await E.DB.prepare("INSERT INTO anggota_basis (id, nama, jenis, status, surel, akun_id) VALUES ('ag1','Anggota Karangan','individu','aktif','sama@contoh.example.org',?), ('ag2','Anggota Karangan','individu','aktif','sama@contoh.example.org',NULL)").bind(P.anggota.id).run();
});
after(async () => { await tutup?.(); });
const api = (siapa, jalur, metode = "GET", badan) => panggil(E, siapa?.cookie, "/api" + jalur, { metode, badan });

test("hak: tamu 401; anggota tidak membaca data orang lain", async () => {
  for (const j of ["/pengurus/bagan", "/pengurus/jabatan/saya", "/pengurus/usul/saya", "/keanggotaan/keputusan-saya"]) assert.equal((await api(null, j)).status, 401, j);
  for (const j of ["/pengurus/jabatan", "/pengurus/usul", "/admin/anggota-putusan", "/admin/anggota-basis/periksa"]) {
    for (const s of [null, P.anggota, P.pengurus]) assert.equal((await api(s, j)).status, s ? 403 : 401, j);
  }
  for (const [j, m] of [["/pengurus/jabatan", "POST"], ["/pengurus/jabatan/1", "PATCH"], ["/pengurus/usul/1", "PATCH"], ["/admin/anggota-putusan", "POST"], ["/admin/anggota-putusan/1", "PATCH"]]) assert.equal((await api(P.anggota, j, m, {})).status, 403, j);
});

test("jabatan menurut SK: bagan hari ini dengan kursi kosong, komitmen hanya oleh pemegangnya", async () => {
  const baris = [{ unit: "pusat", jabatan: "Ketua karangan", akun_id: P.anggota.id, mulai: hari(-5) }, { unit: "pusat", jabatan: "Kursi kosong karangan", mulai: hari(-5) },
    { unit: "pusat", jabatan: "Sudah lewat", nama: "Lama Karangan", mulai: hari(-30), selesai: hari(-1) }, { unit: "pusat", jabatan: "Belum berlaku", mulai: hari(3) }];
  assert.equal((await api(P.admin, "/pengurus/jabatan", "POST", { sk_id: 999999, baris })).status, 422);
  assert.equal((await api(P.admin, "/pengurus/jabatan", "POST", { sk_id: SK, baris })).status, 201);
  const bagan = (await api(LAIN, "/pengurus/bagan")).json.baris;
  assert.deepEqual(bagan.map((x) => [x.jabatan, !!x.nama]), [["Ketua karangan", true], ["Kursi kosong karangan", false]]);
  assert.ok(!Object.hasOwn(bagan[0], "akun_id"));
  const id = bagan[0].id;
  assert.equal((await api(LAIN, `/pengurus/jabatan/${id}/komitmen`, "POST", { setuju: true })).status, 409);
  assert.equal((await api(P.anggota, `/pengurus/jabatan/${id}/komitmen`, "POST", { setuju: true })).status, 200);
  assert.equal((await api(LAIN, "/pengurus/jabatan/saya")).json.baris.length, 0);
  assert.equal((await api(P.admin, "/pengurus/jabatan/" + id, "PATCH", { selesai: hari(-1) })).status, 200);
  assert.equal((await api(LAIN, "/pengurus/bagan")).json.baris.length, 1);
});

test("usul kursi: keputusan beralasan, orang lain tidak melihat atau menarik", async () => {
  const id = (await api(P.anggota, "/pengurus/usul", "POST", { jenis: "komite", nama: "Komite karangan", alasan: "Alasan karangan yang cukup." })).json.id;
  assert.equal((await api(LAIN, "/pengurus/usul/saya")).json.baris.length, 0);
  assert.equal((await api(LAIN, `/pengurus/usul/${id}/tarik`, "POST", {})).status, 409);
  assert.equal((await api(P.admin, "/pengurus/usul/" + id, "PATCH", { status: "ditolak" })).status, 422);
  assert.equal((await api(P.admin, "/pengurus/usul/" + id, "PATCH", { status: "ditolak", putusan: "Belum dibuka tahun ini." })).status, 200);
  assert.equal((await api(P.anggota, "/pengurus/usul/saya")).json.baris[0].putusan, "Belum dibuka tahun ini.");
});

test("nonaktif: tenggat keberatan, hanya pemiliknya yang melihat dan berkeberatan, lalu ditetapkan", async () => {
  const badan = { anggota_id: "ag1", jenis: "nonaktif", alasan: "Alasan karangan yang cukup.", batas_keberatan: hari(14) };
  assert.equal((await api(P.admin, "/admin/anggota-putusan", "POST", { ...badan, batas_keberatan: hari(2) })).status, 422);
  const id = (await api(P.admin, "/admin/anggota-putusan", "POST", badan)).json.id;
  assert.equal((await api(P.admin, "/admin/anggota-putusan", "POST", badan)).status, 409);
  assert.equal((await api(P.admin, "/admin/anggota-putusan/" + id, "PATCH", { status: "ditetapkan", putusan: "Ditetapkan karangan." })).status, 409, "masih masa keberatan");
  assert.deepEqual((await api(LAIN, "/keanggotaan/keputusan-saya")).json, { baris: [], anggota: false }); // tanpa keanggotaan: layar tidak menawarkan berhenti
  assert.equal((await api(P.anggota, "/keanggotaan/keputusan-saya")).json.anggota, true);
  assert.equal((await api(LAIN, `/keanggotaan/keputusan/${id}/keberatan`, "POST", { keberatan: "Bukan milik saya sama sekali." })).status, 409);
  assert.equal((await api(P.anggota, `/keanggotaan/keputusan/${id}/keberatan`, "POST", { keberatan: "Saya keberatan karena karangan." })).status, 200);
  assert.equal((await api(P.admin, "/admin/anggota-putusan/" + id, "PATCH", { status: "ditetapkan", putusan: "Ditetapkan karangan." })).status, 200);
  assert.equal(await E.DB.prepare("SELECT status FROM anggota_basis WHERE id = 'ag1'").first("status"), "nonaktif");
  assert.equal((await api(P.anggota, "/keanggotaan/berhenti", "POST", { alasan: "Ingin berhenti sendiri, karangan." })).status, 201);
  assert.equal((await api(LAIN, "/keanggotaan/berhenti", "POST", { alasan: "Tidak tercatat sebagai anggota." })).status, 404);
});

test("periksa basis: ganda, kosong, meragukan", async () => {
  const r = periksaBasis([{ id: "a", nama: "X Y", jenis: "individu", surel: "a@contoh.example.org", status: "aktif" }, { id: "b", nama: "x  y", jenis: "individu", status: "tidak-ditemukan" }]);
  assert.deepEqual(r.ganda, [{ dasar: "nama", id: ["a", "b"] }]);
  assert.equal(r.meragukan[0].id, "b");
  assert.ok(r.kosong[0].medan.includes("telepon"));
  const s = await api(P.admin, "/admin/anggota-basis/periksa");
  assert.ok(s.json.ganda.some((g) => g.dasar === "surel"), s.teks);
});

test("suara pengurus: hanya pengurus di daftar pemilih, satu suara per orang, hasil sesudah tutup", async () => {
  const t = Math.floor(Date.now() / 1000);
  const r = await api(P.admin, "/admin/suara", "POST", { jenis: "keputusan", judul: "Keputusan karangan", uraian: "Uraian karangan cukup panjang.", pemilih: "pengurus", mulai: t + 5, selesai: t + 3600, calon: [{ nama: "Setuju" }, { nama: "Tidak" }] });
  assert.equal(r.status, 201, r.teks);
  const id = r.json.id, a2 = await buatAkun(E, "admin"), c2 = await buatSesi(E, a2);
  assert.equal((await api(P.admin, `/admin/suara/${id}/dpt`, "POST", {})).status, 200);
  const dpt = (await E.DB.prepare("SELECT akun_id FROM suara_pemilih WHERE acara_id = ?").bind(id).all()).results.map((x) => x.akun_id);
  assert.ok(dpt.includes(P.pengurus.id));
  assert.ok(!dpt.includes(P.anggota.id) && !dpt.includes(LAIN.id), "jabatan yang sudah berakhir dan anggota biasa tidak ikut");
  assert.equal((await panggil(E, c2, `/api/admin/suara/${id}/sahkan`, { metode: "POST", badan: {} })).status, 200);
  await assert.rejects(E.DB.prepare("INSERT INTO suara_pemilih (acara_id, akun_id, anggota_kunci) VALUES (?, ?, 'akun:x')").bind(id, P.pengurus.id).run());
  const rinci = (await api(P.pengurus, "/suara/" + id)).json;
  assert.equal(rinci.pemilih, "pengurus"); assert.equal(rinci.hasil, null);
});
