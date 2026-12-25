// Keanggotaan sisi server (0081) lewat worker.fetch utuh dan D1 lokal nyata. Semua nama, surel, dan nomor di sini karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";
import { cocokkan, periksaBaris, hitungAngka } from "../src/anggota_basis.js";

const DASAR = { lapis: "pengurus", baris: [
  { id: "m_aaaaaaaa", no_anggota: "9000.0001", nama: "Karangan Satu", jenis: "individu", surel: "satu@karangan.test" },
  { id: "m_bbbbbbbb", nama: "Karangan Dua", jenis: "individu" },
  { id: "m_cccccccc", nama: "Karangan Lama", jenis: "individu" },
] };
const BERKAS = new Map();
const R2 = {
  get: async (k) => (k === "potret/pengurus/anggota_meti.json" ? { json: async () => DASAR } : BERKAS.has(k) ? { body: BERKAS.get(k), httpMetadata: {} } : null),
  put: async (k, v) => { BERKAS.set(k, new Uint8Array(await new Response(v).arrayBuffer())); },
  delete: async (k) => { BERKAS.delete(k); },
};
const KEANGGOTAAN = { kategori: [{ kode: "individu", iuran_tahunan: 350000 }] };

let E, tutup;
const sesi = {}, id = {};
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
async function masuk(nama, peran) {
  id[nama] = (await q("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)", `${nama}@uji.test`, nama, peran, "a".repeat(32), "a".repeat(64)).run()).meta.last_row_id;
  const token = acak(32);
  await q("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)", await sha(token), id[nama], Math.floor(Date.now() / 1000) + 3600).run();
  sesi[nama] = "sesi=" + token;
}
async function panggil(orang, metode, jalur, badan) {
  const biner = badan instanceof Uint8Array;
  let req = minta(jalur, { metode, cookie: orang ? sesi[orang] : undefined, badan: biner || metode === "GET" ? undefined : badan ?? {} });
  if (biner) req = new Request(req.url, { method: metode, headers: req.headers, body: badan });
  const res = await worker.fetch(req, E, { waitUntil() {} });
  const j = (res.headers.get("content-type") || "").includes("json") ? await res.json() : null;
  return { status: res.status, j };
}
const muat = (baris, lebih = {}) => panggil("adm", "POST", "/api/admin/muat/anggota", { nama_berkas: "karangan.xlsx", sha256: "a".repeat(64), baris, ...lebih });

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  E.BERKAS = R2;
  E.ASSETS = { fetch: async () => new Response(JSON.stringify(KEANGGOTAAN)) };
  for (const [n, p] of [["ang", "anggota"], ["peng", "pengurus"], ["adm", "admin"], ["sup", "super"]]) await masuk(n, p);
});
after(async () => { await tutup?.(); });

test("pencocokan: nomor, surel, nama; yang meragukan ditanyakan", () => {
  const lama = [{ id: "a", nama: "Karangan Satu", no_anggota: "1" }, { id: "b", nama: "Kembar Karangan" }, { id: "c", nama: "Kembar Karangan" }];
  const m = (kunci, data) => ({ kunci, data });
  const r = cocokkan([m("0", { nama: "Karangan Satu", no_anggota: "1" }), m("1", { nama: "Kembar Karangan" }), m("2", { nama: "Orang Baru" })], lama);
  assert.equal(r.hasil.get("0"), "a");
  assert.equal(r.hasil.get("2"), "baru");
  assert.deepEqual(r.ragu.get("1").map((x) => x.id), ["b", "c"]);
  assert.equal(cocokkan([m("0", { nama: "Nama Lain Sekali", no_anggota: "1" })], lama).ragu.size, 1);
  assert.equal(cocokkan([m("1", { nama: "Kembar Karangan" })], lama, { 1: "c" }).hasil.get("1"), "c");
  assert.deepEqual(periksaBaris({ nama: "Uji", surel: "a@b.test; c@d.test", telepon: "rusak" }).masalah, ["telepon"]);
  assert.equal(hitungAngka([{ id: "a", iuran: { 2025: "1" } }, { id: "b", status: "wafat" }, { id: "c", wilayah: "Jawa Karangan" }], new Set(), 2026).aktif, 1);
});

test("penolakan: tamu 401, anggota dan pengurus 403 pada rute admin; hak suara hanya super", async () => {
  for (const [m, j] of [["GET", "/api/admin/anggota-basis"], ["PATCH", "/api/admin/anggota-basis/x"], ["POST", "/api/admin/muat/anggota"], ["GET", "/api/admin/muat/anggota"], ["POST", "/api/admin/muat/calon"],
    ["GET", "/api/admin/anggota-calon"], ["POST", "/api/admin/anggota-calon/1/tautan"], ["GET", "/api/admin/akun-massal"], ["POST", "/api/admin/akun-massal"], ["POST", "/api/admin/akun-massal/1/ulang"],
    ["POST", "/api/anggota-angka"], ["GET", "/api/anggota-angka/hitung"], ["GET", "/api/iuran-tagihan/admin"], ["POST", "/api/iuran-tagihan/buat"], ["POST", "/api/iuran-tagihan/teguran"], ["PATCH", "/api/iuran-tagihan/1"],
    ["POST", "/api/manfaat"], ["PATCH", "/api/manfaat/1"], ["GET", "/api/calon-pengurus"], ["PATCH", "/api/calon-pengurus/1"], ["GET", "/api/calon-pengurus/sk/1"], ["POST", "/api/calon-pengurus/sk/1"]]) {
    assert.equal((await panggil(null, m, j)).status, 401, j);
    for (const o of ["ang", "peng"]) assert.equal((await panggil(o, m, j)).status, 403, `${o} ${m} ${j}`);
  }
  assert.equal((await panggil("adm", "PUT", "/api/iuran-tagihan/hak-suara", { mode: "tegakkan" })).status, 403);
});

let idBaru;
test("muat pertama: id lama dipertahankan, ragu menahan, baris bersunting dan berkartu tidak hilang", async () => {
  await panggil("adm", "PATCH", "/api/admin/anggota-meti/m_bbbbbbbb", { jabatan: "Suntingan admin" });
  await q("INSERT INTO kta (anggota_id, jenis, nama_cetak, nonce) VALUES ('m_cccccccc','individu','Karangan Lama','aaaaaaaaaaaaaaaa')").run();
  const baris = [{ no_anggota: "9000.0001", nama: "Karangan Satu", jenis: "individu", surel: "satu@karangan.test", telepon: "0800-000-001", iuran: { 2026: true } },
    { nama: "Karangan Dua", jenis: "individu", jabatan: "Dari berkas" }, { nama: "Karangan Tiga", jenis: "individu", surel: "tiga@karangan.test" }];
  const pra = await muat(baris);
  assert.equal(pra.status, 200);
  assert.deepEqual([pra.j.ringkas.baru, pra.j.ringkas.ubah, pra.j.ringkas.dijaga, pra.j.ringkas.dipertahankan, pra.j.ragu.length], [1, 1, 1, 1, 0]);
  assert.equal((await q("SELECT COUNT(*) AS n FROM anggota_basis").first("n")), 0);
  assert.equal((await muat(baris, { pratinjau: false })).status, 201);
  const r = (await panggil("adm", "GET", "/api/admin/anggota-meti")).j;
  assert.equal(r.basis, "d1");
  const per = Object.fromEntries(r.baris.map((x) => [x.nama, x]));
  assert.equal(per["Karangan Satu"].id, "m_aaaaaaaa");
  assert.equal(per["Karangan Dua"].jabatan, "Suntingan admin");
  assert.equal(per["Karangan Lama"].id, "m_cccccccc");
  idBaru = per["Karangan Tiga"].id;
  const ragu = await muat([{ no_anggota: "9000.0001", nama: "Nama Lain Sekali" }], { pratinjau: false });
  assert.equal(ragu.status, 409);
  assert.equal(ragu.j.kode, "ragu_belum_dijawab");
});

test("muat ulang tidak menimpa suntingan; pembatalan memulihkan yang belum disunting", async () => {
  assert.equal((await panggil("adm", "PATCH", `/api/admin/anggota-basis/${idBaru}`, { instansi: "Instansi suntingan", tanda: "ganda", ganda_dari: "m_aaaaaaaa" })).status, 200);
  const r = await muat([{ no_anggota: "9000.0001", nama: "Karangan Satu", instansi: "Instansi muat kedua" }, { nama: "Karangan Tiga", instansi: "Instansi berkas" }, { nama: "Karangan Empat" }], { pratinjau: false });
  assert.equal(r.status, 201, JSON.stringify(r.j));
  const inst = async (i) => q("SELECT instansi FROM anggota_basis WHERE id = ?", i).first("instansi");
  assert.equal(await inst(idBaru), "Instansi suntingan");
  assert.equal(await inst("m_aaaaaaaa"), "Instansi muat kedua");
  const batal = await panggil("adm", "POST", `/api/admin/muat/anggota/${r.j.muatan_id}/batal`);
  assert.equal(batal.status, 200);
  assert.equal(await inst("m_aaaaaaaa"), null);
  assert.equal(await q("SELECT COUNT(*) AS n FROM anggota_basis WHERE nama = 'Karangan Empat'").first("n"), 0);
  assert.equal((await panggil("adm", "GET", "/api/admin/muat/anggota")).j.baris[0].status, "dibatalkan");
  assert.equal((await panggil("adm", "POST", `/api/admin/muat/anggota/${r.j.muatan_id}/batal`)).status, 409);
  await panggil("adm", "PATCH", `/api/admin/anggota-basis/${idBaru}`, { tanda: null });
});

test("akun massal: TOTP, 50 per kali, status undangan, kirim ulang, dibuka", async () => {
  E.TOTP_RAHASIA = "rahasia-uji-karangan";
  assert.equal((await panggil("adm", "POST", "/api/admin/akun-massal", { ids: [idBaru] })).j.kode, "totp_wajib");
  await q("INSERT INTO akun_totp (akun_id, rahasia_enc, aktif, aktif_pada) VALUES (?, ?, 1, unixepoch())", id.adm, "x".repeat(60)).run();
  assert.equal((await panggil("adm", "POST", "/api/admin/akun-massal", { ids: Array.from({ length: 51 }, (_, i) => "x" + i) })).status, 422);
  await panggil("adm", "PATCH", `/api/admin/anggota-basis/${idBaru}`, { telepon: "0800-000-003" });
  const r = await panggil("adm", "POST", "/api/admin/akun-massal", { ids: [idBaru, "m_bbbbbbbb", "tidak_ada"] });
  assert.equal(r.status, 201, JSON.stringify(r.j));
  assert.deepEqual(r.j.hasil.map((h) => h.status), ["dibuat", "tanpa_surel", "tidak_ada"]);
  const akunId = r.j.hasil[0].akun_id;
  assert.equal(await q("SELECT peran FROM akun WHERE id = ?", akunId).first("peran"), "anggota");
  assert.match(r.j.hasil[0].url_wa, /^https:\/\/wa\.me\/62800000003\?text=/);
  const status = async () => (await panggil("adm", "GET", "/api/admin/akun-massal")).j.baris[0].status;
  assert.equal(await status(), "belum dikirim");
  await panggil("adm", "POST", `/api/admin/akun-massal/${akunId}/dikirim`);
  assert.equal(await status(), "dikirim");
  await panggil(null, "POST", "/api/aktivasi/dibuka", { token: r.j.hasil[0].tautan.split("#t=")[1] });
  assert.equal(await status(), "dibuka");
  const u = await panggil("adm", "POST", `/api/admin/akun-massal/${akunId}/ulang`);
  assert.equal(u.status, 200, JSON.stringify(u.j));
  assert.notEqual(u.j.tautan, r.j.hasil[0].tautan);
  assert.equal(await status(), "belum dikirim");
  assert.equal((await panggil("adm", "POST", "/api/admin/akun-massal", { ids: [idBaru] })).j.hasil[0].status, "sudah_punya_akun");
  delete E.TOTP_RAHASIA;
});

test("angka resmi, tagihan, teguran, hak suara", async () => {
  assert.equal((await panggil("ang", "GET", "/api/anggota-angka")).j.angka, null);
  const a = await panggil("adm", "POST", "/api/anggota-angka", {});
  assert.equal(a.status, 201, JSON.stringify(a.j));
  assert.equal((await panggil("ang", "GET", "/api/anggota-angka")).j.angka.terdaftar, a.j.terdaftar);

  await q("UPDATE anggota_basis SET akun_id = ? WHERE id = ?", id.ang, idBaru).run(); // tautkan ke akun uji
  const b = await panggil("adm", "POST", "/api/iuran-tagihan/buat", { tahun: 2025, butir: [{ anggota_id: idBaru }] });
  assert.deepEqual([b.status, b.j.dibuat], [201, 1]);
  const saya = (await panggil("ang", "GET", "/api/iuran-tagihan")).j;
  assert.deepEqual([saya.tagihan[0].nominal, saya.berhak, saya.mode], [350000, true, "keterangan"]);
  const t = saya.tagihan[0].id;
  assert.equal((await panggil("peng", "PUT", `/api/iuran-tagihan/${t}/bukti`, new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))).status, 404);
  assert.equal((await panggil("ang", "PUT", `/api/iuran-tagihan/${t}/bukti`, new Uint8Array([1, 2, 3, 4, 5]))).status, 422);
  assert.equal((await panggil("ang", "PUT", `/api/iuran-tagihan/${t}/bukti`, new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))).status, 200);
  assert.equal((await panggil("peng", "GET", `/api/iuran-tagihan/${t}/bukti`)).status, 404);
  assert.equal((await panggil("adm", "POST", "/api/iuran-tagihan/teguran", { anggota_id: idBaru, tahun: 2025, tanggal: "2026-07-02", cara: "surel" })).status, 201);
  assert.equal((await panggil("ang", "GET", "/api/iuran-tagihan")).j.berhak, false);
  assert.equal((await panggil("sup", "PUT", "/api/iuran-tagihan/hak-suara", { mode: "tegakkan" })).status, 200);
  assert.equal((await panggil("adm", "GET", "/api/iuran-tagihan/hak-suara")).j.tanpa_hak.length, 1);
  assert.equal((await panggil("adm", "PATCH", `/api/iuran-tagihan/${t}`, { aksi: "lunas" })).status, 200);
  assert.equal((await panggil("ang", "GET", "/api/iuran-tagihan")).j.berhak, true);
  assert.equal((await panggil("adm", "GET", "/api/iuran-tagihan/admin")).j.baris[0].status, "lunas");
});

test("calon anggota: muat, tautan butuh kontak, pendaftaran menandai terdaftar", async () => {
  const m = await panggil("adm", "POST", "/api/admin/muat/calon", { nama_berkas: "calon.xlsx", sha256: "b".repeat(64), pratinjau: false, baris: [{ nama: "Calon Karangan", prioritas: "A" }] });
  assert.equal(m.status, 201);
  const c = (await panggil("adm", "GET", "/api/admin/anggota-calon")).j.baris[0];
  assert.equal((await panggil("adm", "POST", `/api/admin/anggota-calon/${c.id}/tautan`)).status, 409);
  assert.equal((await panggil("adm", "PATCH", `/api/admin/anggota-calon/${c.id}`, { telepon: "0800-000-002" })).status, 200);
  const t = await panggil("adm", "POST", `/api/admin/anggota-calon/${c.id}/tautan`);
  assert.match(t.j.url_wa, /^https:\/\/wa\.me\/62800000002\?text=/);
  const u = new URL(t.j.tautan);
  assert.equal(u.search, "", "token tidak di query string (tercatat di log server)");
  const token = new URLSearchParams(u.hash.slice(1)).get("undangan");
  assert.equal((await panggil(null, "POST", "/api/daftar/undangan", { token })).j.nama, "Calon Karangan");
  assert.equal((await panggil(null, "POST", "/api/daftar/undangan", { token: "0".repeat(64) })).status, 404);
  const d = await panggil(null, "POST", "/api/daftar", { jenis: "individu", nama: "Calon Karangan", surel: "calon@karangan.test", hp: "0800000002", alasan: "alasan karangan untuk uji", setuju: true, undangan: token });
  assert.equal(d.status, 201);
  assert.equal(await q("SELECT status FROM anggota_calon WHERE id = ?", c.id).first("status"), "terdaftar");
  assert.equal((await panggil(null, "POST", "/api/aktivasi/dibuka", { token })).status, 200);
});

test("pendaftaran disetujui masuk basis anggota: disisipkan sekali, atau ditautkan ke baris bersurel sama", async () => {
  const pid = await q("SELECT id FROM pendaftaran WHERE surel = 'calon@karangan.test'").first("id");
  assert.equal((await panggil("adm", "POST", `/api/admin/pendaftaran/${pid}/setujui`, {})).status, 200);
  const baris = async (s) => (await q("SELECT b.id, b.nama, b.jenis, b.akun_id = a.id AS tertaut FROM anggota_basis b LEFT JOIN akun a ON a.surel = b.surel WHERE b.surel = ?", s).all()).results;
  const b = await baris("calon@karangan.test");
  assert.deepEqual(b.map((x) => [x.nama, x.jenis, x.tertaut]), [["Calon Karangan", "individu", 1]]);
  assert.equal((await panggil("adm", "POST", `/api/admin/pendaftaran/${pid}/setujui`, {})).status, 409);
  assert.equal((await baris("calon@karangan.test")).length, 1);

  await q("INSERT INTO anggota_basis (id, nama, surel, jenis) VALUES ('m_lamalama', 'Lama Karangan', 'Lama@karangan.test', 'individu')").run();
  await panggil(null, "POST", "/api/daftar", { jenis: "individu", nama: "Lama Karangan", surel: "lama@karangan.test", hp: "0800000003", alasan: "alasan karangan untuk uji", setuju: true });
  const p2 = await q("SELECT id FROM pendaftaran WHERE surel = 'lama@karangan.test'").first("id");
  assert.equal((await panggil("adm", "POST", `/api/admin/pendaftaran/${p2}/setujui`, {})).status, 200);
  assert.deepEqual((await baris("Lama@karangan.test")).map((x) => [x.id, x.tertaut]), [["m_lamalama", 1]]);
});

test("teguran sebelum 1 Juli tahun berikutnya dan tanggal yang tidak sah atau di masa depan ditolak", async () => {
  const tegur = async (tanggal) => (await panggil("adm", "POST", "/api/iuran-tagihan/teguran", { anggota_id: "m_lamalama", tahun: 2025, tanggal, cara: "surel" })).status;
  for (const t of ["2025-01-15", "2026-06-30", "2099-01-01", "2026-13-45", "2026-09-31"]) assert.equal(await tegur(t), 422, t);
  assert.equal(await tegur("2026-07-01"), 201);
  assert.equal((await panggil("adm", "PATCH", "/api/iuran-tagihan/1", { aksi: "lunas", dibayar_pada: "2099-01-01" })).status, 422);
  assert.equal((await panggil("adm", "POST", "/api/iuran-tagihan/buat", { tahun: 2027, jatuh_tempo: "2027-02-30", butir: [{ anggota_id: "m_lamalama" }] })).status, 422);
});

test("manfaat, peran, calon pengurus", async () => {
  const m = await panggil("adm", "POST", "/api/manfaat", { judul: "Diskon karangan", nama: "Mitra Karangan", status: "draf" });
  assert.equal(m.status, 201);
  assert.equal((await panggil("ang", "GET", "/api/manfaat")).j.baris.length, 0);
  assert.equal((await panggil("ang", "GET", "/api/manfaat?semua=1")).status, 403);
  await panggil("adm", "PATCH", `/api/manfaat/${m.j.id}`, { status: "terbit" });
  assert.equal((await panggil("ang", "GET", "/api/manfaat")).j.baris.length, 1);
  assert.equal((await panggil("adm", "PUT", `/api/manfaat/${m.j.id}/logo`, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0]))).status, 200);
  assert.equal((await panggil("ang", "GET", `/api/manfaat/${m.j.id}/logo`)).status, 200);
  const exif = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0, 10, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x47, 0x50, 0xff, 0xda, 0, 2, 0xff, 0xd9]);
  assert.equal((await panggil("adm", "PUT", `/api/manfaat/${m.j.id}/logo`, exif)).status, 422, "logo ber-EXIF ditolak");

  assert.equal((await panggil("ang", "PUT", "/api/anggota-peran/saya", { baris: [{ peran: "periset", teknologi: ["surya"], tampil: true }] })).status, 200);
  assert.deepEqual((await panggil("ang", "GET", "/api/anggota-peran/saya")).j.baris[0].teknologi, ["surya"]);
  const daftar = (await panggil("peng", "GET", "/api/anggota-peran?peran=periset&teknologi=surya")).j.baris;
  assert.equal(daftar.length, 1);
  assert.ok(!("surel" in daftar[0]) && !("telepon" in daftar[0]));

  const c = await panggil("ang", "POST", "/api/calon-pengurus", { lingkup: "pusat", jabatan: "Anggota bidang", alasan: "alasan karangan untuk uji" });
  assert.equal(c.status, 201);
  assert.equal((await panggil("adm", "PATCH", `/api/calon-pengurus/${c.j.id}`, { status: "diterima" })).status, 200);
  assert.equal((await panggil("adm", "PATCH", `/api/calon-pengurus/${c.j.id}`, { status: "masuk_sk", sk_id: 999 })).status, 409);
  const sk = (await q("INSERT INTO srt_keluar (jenis, perihal, tanggal, nomor, status, asal, pembuat, penyunting) VALUES ('sk','SK karangan','2026-12-01','0001/SK/UJI','bernomor','lama',?,?)", id.adm, id.adm).run()).meta.last_row_id;
  assert.equal((await panggil("adm", "PATCH", `/api/calon-pengurus/${c.j.id}`, { status: "masuk_sk", sk_id: sk })).status, 200);
  const saya = (await panggil("ang", "GET", "/api/calon-pengurus/saya")).j;
  assert.equal(saya.sk.length, 1);
  assert.equal((await panggil("peng", "POST", `/api/calon-pengurus/komitmen/${saya.sk[0].id}`)).status, 409);
  assert.equal((await panggil("ang", "POST", `/api/calon-pengurus/komitmen/${saya.sk[0].id}`)).status, 200);
  assert.equal((await panggil("adm", "POST", `/api/calon-pengurus/sk/${sk}`, { orang: [{ nama: "Orang Karangan", jabatan: "Ketua" }] })).status, 201);
  assert.equal((await panggil("adm", "GET", `/api/calon-pengurus/sk/${sk}`)).j.baris.length, 2);
});

test("kartu: basis D1 dipakai untuk klaim, tanpa surel dan telepon; baris ganda tidak bisa diklaim", async () => {
  const r = await panggil("peng", "GET", "/api/kta/anggota?cari=karangan");
  assert.equal(r.status, 200);
  assert.ok(r.j.baris.some((x) => x.id === idBaru));
  assert.ok(r.j.baris.every((x) => !("surel" in x) && !("telepon" in x)));
  await panggil("adm", "PATCH", `/api/admin/anggota-basis/${idBaru}`, { tanda: "ganda" });
  assert.ok(!(await panggil("peng", "GET", "/api/kta/anggota?cari=karangan")).j.baris.some((x) => x.id === idBaru));
});
