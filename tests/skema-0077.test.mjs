// Skema 0077 di D1 LOKAL nyata: jalan ulang aman; ubahan salah pada tabel uang dan akses DITOLAK, ubahan yang dipakai kode tetap jalan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { totpSiapkan } from "../src/hak/totp.js";

let E, tutup, A, B, KTA, DAFTAR;
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const jalan = (s, ...p) => q(s, ...p).run();
const id = async (s, ...p) => (await jalan(s, ...p)).meta.last_row_id;
const tolak = (s, ...p) => assert.rejects(() => jalan(s, ...p), /tidak boleh/, s);
const HEX = (c) => c.repeat(64);

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  A = await id("INSERT INTO akun (surel, nama) VALUES ('a@uji.test', 'A')");
  B = await id("INSERT INTO akun (surel, nama) VALUES ('b@uji.test', 'B')");
});
after(async () => { await tutup?.(); });

test("0077 jalan ulang aman", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0077_pelindung_uang_akses.sql", import.meta.url), "utf8"))) await jalan(s);
});

test("kas: ubah, hapus, dan timpa ditolak", async () => {
  const k = await id("INSERT INTO kas (tanggal, arah, kategori, jumlah, uraian, dibuat_oleh) VALUES ('2026-12-25', 'masuk', 'iuran', 1000, 'iuran uji', ?)", A);
  await tolak("UPDATE kas SET jumlah = 1 WHERE id = ?", k);
  await tolak("DELETE FROM kas WHERE id = ?", k);
  await tolak("INSERT OR REPLACE INTO kas (id, tanggal, arah, kategori, jumlah, uraian, dibuat_oleh) VALUES (?, '2026-12-25', 'masuk', 'iuran', 5, 'timpa', ?)", k, A);
  assert.equal((await q("SELECT jumlah FROM kas WHERE id = ?", k).first()).jumlah, 1000);
});

test("iuran_bayar: putus sekali; nominal dan pemilik tetap; lunas tidak dihapus", async () => {
  KTA = await id("INSERT INTO kta (akun_id, anggota_id, jenis, nama_cetak, nonce) VALUES (?, 'ag_uji', 'individu', 'A', '0123456789abcdef')", A);
  const i = await id("INSERT INTO iuran_bayar (akun_id, kta_id, jalur, order_id, jenis, gross) VALUES (?, ?, 'midtrans', 'IU-uji-00001', 'individu', 500000)", A, KTA);
  await tolak("UPDATE iuran_bayar SET gross = 1 WHERE id = ?", i);
  await tolak("UPDATE iuran_bayar SET akun_id = ? WHERE id = ?", B, i);
  await jalan("UPDATE iuran_bayar SET status = 'lunas', diputus_pada = unixepoch(), diputus_oleh = ? WHERE id = ?", B, i);
  await jalan("UPDATE iuran_bayar SET berlaku_sampai = '2027-12-31' WHERE id = ?", i);
  await tolak("UPDATE iuran_bayar SET status = 'menunggu' WHERE id = ?", i);
  await tolak("UPDATE iuran_bayar SET status = 'gagal' WHERE id = ?", i);
  await tolak("UPDATE iuran_bayar SET berlaku_sampai = '2030-12-31' WHERE id = ?", i);
  await tolak("DELETE FROM iuran_bayar WHERE id = ?", i);
  const timpa = "INSERT OR REPLACE INTO iuran_bayar (id, akun_id, kta_id, jalur, order_id, jenis, gross) VALUES (?, ?, ?, 'midtrans', ?, 'individu', 1)";
  await tolak(timpa, i, A, KTA, "IU-uji-00002");
  await tolak(timpa, i + 1, A, KTA, "IU-uji-00001");
});

test("pembayaran_online: putus sekali; nominal tetap; lunas tidak dihapus, hapus induk tetap jalan", async () => {
  DAFTAR = await id("INSERT INTO pendaftaran (token_hash, jenis, nama, surel, hp, setuju_pdp, iuran) VALUES (?, 'individu', 'Dodi', 'd@uji.test', '0812345678', 1, 500000)", HEX("2"));
  await jalan("INSERT INTO pembayaran_online (order_id, pendaftaran_id, gross) VALUES ('order-uji-1', ?, 500000)", DAFTAR);
  await tolak("UPDATE pembayaran_online SET gross = 1");
  await jalan("UPDATE pembayaran_online SET status = 'lunas', diubah = unixepoch()");
  await tolak("UPDATE pembayaran_online SET status = 'gagal'");
  await tolak("DELETE FROM pembayaran_online");
  await tolak("INSERT OR REPLACE INTO pembayaran_online (order_id, pendaftaran_id, gross) VALUES ('order-uji-1', ?, 1)", DAFTAR);
  await jalan("DELETE FROM pendaftaran WHERE id = ?", DAFTAR);
  assert.equal((await q("SELECT COUNT(*) AS n FROM pembayaran_online").first()).n, 0);
});

test("acara_bayar: putus sekali; jumlah tetap; yang disetujui tidak dihapus", async () => {
  const b = await id("INSERT INTO acara_bayar (event_id, akun_id, jumlah, kunci, tipe) VALUES ('e1', ?, 100000, 'k1', 'application/pdf')", A);
  await tolak("UPDATE acara_bayar SET jumlah = 1 WHERE id = ?", b);
  await jalan("UPDATE acara_bayar SET status = 'setuju', diputus_pada = unixepoch(), diputus_oleh = ? WHERE id = ?", B, b);
  await tolak("UPDATE acara_bayar SET status = 'tolak' WHERE id = ?", b);
  await tolak("DELETE FROM acara_bayar WHERE id = ?", b);
  await tolak("INSERT OR REPLACE INTO acara_bayar (id, event_id, akun_id, jumlah, kunci, tipe) VALUES (?, 'e1', ?, 1, 'k2', 'application/pdf')", b, A);
});

test("sesi: tidak bisa dipindah atau diperpanjang; dipendekkan dan dihapus boleh", async () => {
  await jalan("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?, ?, unixepoch() + 100)", HEX("1"), A);
  await tolak("UPDATE sesi SET akun_id = ? WHERE id_hash = ?", B, HEX("1"));
  await tolak("UPDATE sesi SET sampai = sampai + 1000 WHERE id_hash = ?", HEX("1"));
  await tolak("INSERT OR REPLACE INTO sesi (id_hash, akun_id, sampai) VALUES (?, ?, unixepoch() + 9999)", HEX("1"), B);
  await jalan("UPDATE sesi SET dibuat = 1, sampai = 2 WHERE id_hash = ?", HEX("1"));
  await jalan("DELETE FROM sesi WHERE id_hash = ?", HEX("1"));
});

test("akun_totp aktif: tidak bisa dimatikan, diganti rahasia, atau diputar ulang", async () => {
  await jalan("INSERT INTO akun_totp (akun_id, rahasia_enc) VALUES (?, ?)", A, "x".repeat(60));
  await jalan("UPDATE akun_totp SET aktif = 1, aktif_pada = unixepoch(), langkah_terakhir = 10 WHERE akun_id = ?", A);
  await tolak("UPDATE akun_totp SET aktif = 0 WHERE akun_id = ?", A);
  await tolak("UPDATE akun_totp SET rahasia_enc = ? WHERE akun_id = ?", "y".repeat(60), A);
  await tolak("UPDATE akun_totp SET langkah_terakhir = 1 WHERE akun_id = ?", A);
  await jalan("UPDATE akun_totp SET langkah_terakhir = 11 WHERE akun_id = ?", A);
  await tolak("INSERT OR REPLACE INTO akun_totp (akun_id, rahasia_enc) VALUES (?, ?)", A, "z".repeat(60));
  assert.deepEqual(await totpSiapkan(E, { id: A, peran: "anggota" }, "z".repeat(60)), { sudah: true });
  await jalan("DELETE FROM akun_totp WHERE akun_id = ?", A);
});

for (const [tabel, kolom] of [["org_klaim", "organisasi_id"], ["orang_klaim", "orang_id"]]) {
  test(`${tabel}: tidak menyetujui milik sendiri, tidak pindah, tolak final`, async () => {
    const k = await id(`INSERT INTO ${tabel} (akun_id, ${kolom}) VALUES (?, 'x_01')`, A);
    const putus = (s, oleh) => [`UPDATE ${tabel} SET status = '${s}', diputus_pada = unixepoch(), diputus_oleh = ? WHERE id = ?`, oleh, k];
    await tolak(...putus("setuju", A));
    await tolak(`UPDATE ${tabel} SET akun_id = ? WHERE id = ?`, B, k);
    await tolak(`UPDATE ${tabel} SET ${kolom} = 'x_02' WHERE id = ?`, k);
    await tolak(`INSERT INTO ${tabel} (akun_id, ${kolom}, status, diputus_pada, diputus_oleh) VALUES (?, 'x_03', 'setuju', unixepoch(), ?)`, B, B);
    await jalan(...putus("setuju", B));
    await tolak(`UPDATE ${tabel} SET diputus_oleh = akun_id WHERE id = ?`, k);
    await tolak(`INSERT OR REPLACE INTO ${tabel} (id, akun_id, ${kolom}) VALUES (?, ?, 'x_01')`, k, A);
    await jalan(...putus("tolak", B));
    await tolak(...putus("setuju", B));
    await tolak(`UPDATE ${tabel} SET status = 'baru' WHERE id = ?`, k);
  });
}
