// Skema 0093 di D1 LOKAL nyata, tanpa lewat rute: jalan ulang aman; CHECK dan trigger sendiri menolak yang salah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup, admin;
before(async () => { ({ env: E, tutup } = await buatEnv()); admin = await buatAkun(E, "admin"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /CHECK|constraint|NOT NULL|boleh|UNIQUE/i, s);
const I = "INSERT INTO iklan (judul, pemasang, alt, tautan, letak, mulai, selesai, status, gambar_kunci, oleh) VALUES (?,?,?,?,?,?,?,?,?,?)";
const sah = ["Iklan uji", "Lembaga uji", "Gambar iklan uji", "https://uji.example.org/a", "samping", "2027-01-01", "2027-01-31", "draf", null];

test("0093 jalan ulang; iklan bawaan draf; isian rusak, tayang tanpa gambar, dan hapus ditolak", async () => {
  const id = (await q(I, ...sah, admin.id).run()).meta.last_row_id;
  for (const s of pecahSql(readFileSync(new URL("../migrations/0093_iklan_baca.sql", import.meta.url), "utf8"))) await q(s).run();
  assert.equal((await q("SELECT status FROM iklan WHERE id = ?", id).first()).status, "draf");
  const ubah = (i, v) => sah.map((x, n) => (n === i ? v : x));
  for (const t of ["http://uji.example.org", "javascript:alert(1)", "https://uji.example.org/a b", "//uji.example.org"]) await tolak(I, ...ubah(3, t), admin.id);
  await tolak(I, ...ubah(4, "atas"), admin.id);
  await tolak(I, ...ubah(5, "besok"), admin.id);
  await tolak(I, ...ubah(6, "2026-12-31"), admin.id); // selesai sebelum mulai
  await tolak(I, ...ubah(7, "aktif"), admin.id);
  await tolak(I, ...ubah(7, "tayang"), admin.id); // tayang wajib bergambar
  await tolak(I, ...ubah(2, "  "), admin.id); // teks alternatif wajib
  await tolak(I, ...ubah(8, "sponsor/abc.png"), admin.id);
  await tolak("UPDATE iklan SET status = 'tayang' WHERE id = ?", id);
  await q("UPDATE iklan SET gambar_kunci = 'iklan/abc.png', status = 'tayang' WHERE id = ?", id).run();
  await tolak("UPDATE iklan SET gambar_kunci = NULL WHERE id = ?", id);
  await tolak(I, ...ubah(8, "iklan/abc.png"), admin.id); // kunci gambar unik
  await tolak("DELETE FROM iklan WHERE id = ?", id);
  await q("INSERT INTO iklan_hitung (iklan_id, tgl, tayang) VALUES (?, '2027-01-02', 3)", id).run();
  await tolak("INSERT INTO iklan_hitung (iklan_id, tgl, tayang) VALUES (?, '2027-01-02', 1)", id);
  await tolak("INSERT INTO iklan_hitung (iklan_id, tgl, klik) VALUES (?, '2027-01-03', -1)", id);
  await tolak("INSERT INTO iklan_hitung (iklan_id, tgl) VALUES (?, 'kemarin')", id);
});

test("jumlah dibaca: id artikel berpola, angka tidak negatif; sidik hanya tanggal dan 16 hex, tanpa kolom identitas", async () => {
  await q("INSERT INTO baca_artikel (artikel, n) VALUES ('sp-2026-01', 1)").run();
  await tolak("INSERT INTO baca_artikel (artikel, n) VALUES ('sp-2026-01', 1)");
  await tolak("INSERT INTO baca_artikel (artikel, n) VALUES ('a', 1)");
  await tolak("INSERT INTO baca_artikel (artikel, n) VALUES ('sp 2026', 1)");
  await tolak("INSERT INTO baca_artikel (artikel, n) VALUES ('sp/../x', 1)");
  await tolak("UPDATE baca_artikel SET n = -1 WHERE artikel = 'sp-2026-01'");
  await q("INSERT INTO baca_sidik (tgl, h) VALUES ('2027-01-01', '0123456789abcdef')").run();
  await tolak("INSERT INTO baca_sidik (tgl, h) VALUES ('2027-01-01', '0123456789abcdef')");
  await tolak("INSERT INTO baca_sidik (tgl, h) VALUES ('2027-01-01', 'surel@example.org')");
  await tolak("INSERT INTO baca_sidik (tgl, h) VALUES ('2027-01-01', '0123456789ABCDEF')");
  await tolak("INSERT INTO baca_sidik (tgl, h) VALUES ('hari ini', '0123456789abcdef')");
  const kolom = async (t) => (await q(`SELECT name FROM pragma_table_info('${t}')`).all()).results.map((x) => x.name).join(" ");
  assert.equal(await kolom("baca_sidik"), "tgl h");
  assert.equal(await kolom("baca_artikel"), "artikel n diubah");
  assert.equal(await kolom("iklan_hitung"), "iklan_id tgl tayang klik");
});
