// Kotak masuk kurasi terpadu (GET /api/admin/kotak, PUT/DELETE /api/admin/kotak/tugas) di D1 lokal nyata.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, minta } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";

let E, tutup;
const sesi = {}, id = {};
async function masuk(peran) {
  const r = await E.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)").bind(`${peran}@uji.test`, peran, peran, "a".repeat(32), "b".repeat(64)).run();
  const token = acak(32);
  await E.DB.prepare("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)").bind(await sha(token), r.meta.last_row_id, Math.floor(Date.now() / 1000) + 3600).run();
  id[peran] = r.meta.last_row_id; sesi[peran] = "sesi=" + token;
}
const panggil = async (jalur, metode, peran, badan) => {
  const res = await worker.fetch(minta(jalur, { metode, badan, cookie: peran ? sesi[peran] : undefined }), E, { waitUntil() {} });
  const t = await res.text();
  return { status: res.status, ...(t ? JSON.parse(t) : {}) };
};
before(async () => { ({ env: E, tutup } = await buatEnv()); for (const p of ["anggota", "pengurus", "kurator", "admin", "super"]) await masuk(p); });
after(async () => { await tutup?.(); });

test("hak: tamu 401, anggota/pengurus/kurator 403 di tiga rute kotak", async () => {
  for (const [m, j] of [["GET", "/api/admin/kotak"], ["PUT", "/api/admin/kotak/tugas"], ["DELETE", "/api/admin/kotak/tugas?jenis=koreksi&butir=k1"]]) {
    assert.equal((await panggil(j, m, null, m === "PUT" ? {} : undefined)).status, 401, "tamu " + j);
    for (const p of ["anggota", "pengurus", "kurator"]) assert.equal((await panggil(j, m, p, m === "PUT" ? {} : undefined)).status, 403, p + " " + j);
  }
});

const NOL = Object.fromEntries(["koreksi", "portal", "surel", "gantisurel", "pendaftaran", "lowongan", "setoran", "halaman", "surat", "diskusi", "suara", "bayar_acara", "sertifikat", "pokja", "saran", "eventusul", "tulisan", "isian", "minat_sponsor", "kerja_sama"].map((k) => [k, 0]));
test("kotak: kosong, lalu butir nyata dari semua tabel antrean dengan hitungan tepat", async () => {
  const nol = await panggil("/api/admin/kotak", "GET", "admin");
  assert.equal(nol.status, 200);
  assert.deepEqual(nol.hitung, NOL);
  await E.DB.prepare("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan) VALUES ('organisasi', 'meti', 'situs', 'https://a.id', 'pindah')").run();
  await E.DB.prepare("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan, status, diputus_pada, diputus_oleh) VALUES ('proyek', 'x1', 'nama', 'B', 'a', 'tolak', 1, ?)").bind(id.admin).run();
  await E.DB.prepare("INSERT INTO org_klaim (akun_id, organisasi_id) VALUES (?, 'meti')").bind(id.anggota).run();
  await E.DB.prepare("INSERT INTO surel_minta (akun_id, nama_lokal, alasan, organisasi) VALUES (?, 'budi.s', 'perlu', 'METI')").bind(id.anggota).run();
  await E.DB.prepare("INSERT INTO pendaftaran (token_hash, jenis, nama, surel, hp, setuju_pdp) VALUES (?, 'individu', 'Calon Satu', 'c1@uji.test', '0811111111', 1)").bind("9".repeat(64)).run();
  await E.DB.prepare("INSERT INTO lowongan (akun_id, organisasi_id, organisasi_nama, judul, teknologi, jenjang, tautan) VALUES (?, 'meti', 'METI', 'Teknisi surya', 'surya', 'pemula', 'https://k.example/1')").bind(id.anggota).run();
  const isi = (sql, ...v) => E.DB.prepare(sql).bind(...v).run();
  await isi("INSERT INTO setoran (akun_id, judul, jenis, topik, tahun, penerbit, uraian, kunci, tipe, ukuran, hak, berbagi) VALUES (?, 'Kajian surya', 'kajian', 'surya', 2026, 'Uji', 'uraian cukup panjang', 'setoran/uji-1', 'pdf', 10, 1, 'semua')", id.anggota);
  await isi("INSERT INTO halaman_draf (jenis, ref, isi, status, dikirim_pada) VALUES ('organisasi', 'meti', '{}', 'menunggu', 5)");
  await isi("INSERT INTO suara_acara (jenis, judul, uraian, pemilih, mulai, selesai, dibuat_oleh) VALUES ('jajak', 'Jajak uji', 'uraian cukup panjang', 'akun', 1, 99999, ?)", id.admin);
  await isi("INSERT INTO saran (akun_id, jenis, topik, judul, isi) VALUES (?, 'saran', 'fitur', 'Saran uji', 'isi yang cukup panjang')", id.anggota);
  await isi("INSERT INTO acara_bayar (event_id, akun_id, jumlah, kunci, tipe) VALUES ('ev1', ?, 1000, 'acara/uji', 'image/png')", id.anggota);
  await isi("INSERT INTO dir_sertifikat (akun_id, nama, penerbit, nomor) VALUES (?, 'Sertifikat uji', 'LSP', '1')", id.anggota);
  await isi("INSERT INTO pokja (id, nama, uraian, bidang, dibuat_oleh) VALUES (1, 'Pokja uji', 'uraian cukup panjang', 'umum', ?)", id.admin);
  await isi("INSERT INTO pokja_anggota (pokja_id, akun_id) VALUES (1, ?)", id.anggota);
  await isi("INSERT INTO event_usul (slug, akun_id, judul, jenis, tanggal, akhir, mode, lokasi, uraian) VALUES ('u-event-uji-1', ?, 'Event uji', 'seminar', '2099-01-01', '2099-01-01', 'tatap_muka', 'Jakarta', 'uraian cukup panjang')", id.anggota);
  await isi("UPDATE event_usul SET status = 'menunggu'");
  const cepat = await panggil("/api/admin/kotak?hitung=1", "GET", "admin");
  const r = await panggil("/api/admin/kotak", "GET", "super");
  assert.deepEqual(cepat.hitung, r.hitung, "lencana sidebar sama dengan isi kotak");
  assert.deepEqual(r.hitung, { ...NOL, koreksi: 1, portal: 1, surel: 1, pendaftaran: 1, lowongan: 1, setoran: 1, halaman: 1, suara: 1, saran: 1, bayar_acara: 1, sertifikat: 1, pokja: 1, eventusul: 1 }, "koreksi yang sudah diputus tidak ikut");
  assert.equal(r.butir.length, 13); assert.equal(r.saya, id.super);
  const k = r.butir.find((b) => b.jenis === "koreksi");
  assert.equal(k.ref, "organisasi:meti"); assert.equal(k.judul, "situs"); assert.ok(k.dibuat > 0);
  assert.equal(r.butir.find((b) => b.jenis === "portal").sub, "klaim");
  assert.ok(!JSON.stringify(r).includes("c1@uji.test"), "surel pendaftar tidak keluar");
});

test("tugas: ambil, tolak ambil alih (409), lepas oleh pemilik; jenis/butir tak sah 422; jejak tercatat", async () => {
  const badan = { jenis: "koreksi", butir: "k1" };
  assert.equal((await panggil("/api/admin/kotak/tugas", "PUT", "admin", badan)).status, 200);
  assert.equal((await panggil("/api/admin/kotak/tugas", "PUT", "admin", badan)).status, 200, "ambil ulang milik sendiri");
  assert.equal((await panggil("/api/admin/kotak/tugas", "PUT", "super", badan)).status, 409, "milik orang lain");
  assert.equal((await panggil("/api/admin/kotak/tugas", "PUT", "admin", { jenis: "ngawur", butir: "k1" })).status, 422);
  assert.equal((await panggil("/api/admin/kotak/tugas", "PUT", "admin", { jenis: "koreksi", butir: "a b;" })).status, 422);
  const r = await panggil("/api/admin/kotak", "GET", "super");
  assert.deepEqual(r.tugas.map((x) => [x.jenis, x.butir, x.nama]), [["koreksi", "k1", "admin"]]);
  assert.equal((await E.DB.prepare("SELECT count(*) AS n FROM jejak WHERE tabel = 'kotak_tugas'").first()).n, 2, "ambil + ambil ulang; penolakan tanpa jejak");
  assert.equal((await panggil("/api/admin/kotak/tugas?jenis=koreksi&butir=k1", "DELETE", "admin2x")).status, 401);
  await panggil("/api/admin/kotak/tugas", "PUT", "admin", { jenis: "statis", butir: "org:en_1" });
  assert.equal((await panggil("/api/admin/kotak/tugas?jenis=koreksi&butir=k1", "DELETE", "super")).status, 200, "super boleh melepas");
  assert.equal((await panggil("/api/admin/kotak/tugas?jenis=koreksi&butir=k1", "DELETE", "admin")).status, 404, "sudah lepas");
  assert.deepEqual((await panggil("/api/admin/kotak", "GET", "admin")).tugas.map((x) => x.butir), ["org:en_1"]);
});

test("label: setiap status yang bisa dikirim kotak punya kunci kt.s.* (zh jatuh ke en)", () => {
  const sql = readFileSync(new URL("../src/hak/kotak.js", import.meta.url), "utf8").match(/const KOTAK = \{[\s\S]*?\n\};/)[0];
  // literal dari "status = 'x'", "status IN ('x','y')", dan "'x' AS status"
  const status = new Set([...sql.matchAll(/status(?: = | IN \()((?:'\w+',?)+)|('\w+') AS status/g)].flatMap((m) => (m[1] || m[2]).match(/\w+/g)));
  assert.ok(status.size >= 8 && status.has("dikirim"), [...status].join());
  for (const b of ["id", "en"]) {
    const kamus = JSON.parse(readFileSync(new URL(`../public/i18n/${b}.json`, import.meta.url), "utf8"));
    assert.deepEqual([...status].filter((x) => !kamus[`kt.s.${x}`]), [], b);
  }
});
