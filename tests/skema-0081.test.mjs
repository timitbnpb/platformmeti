// Skema 0081 di D1 LOKAL nyata: jalan ulang aman; CHECK dan indeks unik sendiri menolak yang salah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

let E, tutup, akun;
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  akun = (await E.DB.prepare("INSERT INTO akun (surel, nama, peran, status) VALUES ('karangan@uji.test','Orang Karangan','anggota','menunggu')").run()).meta.last_row_id;
});
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /CHECK|constraint|NOT NULL|UNIQUE/i, s);

test("0081 jalan ulang; CHECK basis, calon, angka, tagihan, teguran, calon pengurus", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0081_keanggotaan.sql", import.meta.url), "utf8"))) await q(s).run();
  await q("INSERT INTO anggota_basis (id, nama) VALUES ('am_karangan1', 'Orang Karangan')").run();
  await tolak("INSERT INTO anggota_basis (id, nama, status) VALUES ('x1', 'Uji', 'hilang')");
  await tolak("INSERT INTO anggota_basis (id, nama, iuran) VALUES ('x2', 'Uji', 'ya')");
  await tolak("INSERT INTO anggota_calon (nama, status) VALUES ('Calon Karangan', 'ditolak')");
  await tolak("INSERT INTO anggota_angka (tanggal, terdaftar, aktif, definisi) VALUES ('2026-12-25', 1, 2, 'definisi uji yang cukup panjang')");
  const T = "INSERT INTO iuran_tagihan (nomor, anggota_id, tahun, kategori, nominal) VALUES (?, 'am_karangan1', 2026, 'individu', ?)";
  await tolak(T, "TG-0", 0);
  await q(T, "TG-1", 1000).run();
  await tolak(T, "TG-2", 1000);
  await tolak("INSERT INTO iuran_teguran (anggota_id, tahun, ke, tanggal, cara) VALUES ('am_karangan1', 2025, 3, '2026-07-01', 'surel')");
  await tolak("INSERT INTO anggota_atur (kunci, nilai) VALUES ('hak_suara', 'matikan')");
  await tolak("INSERT INTO manfaat_mitra (judul, situs) VALUES ('Judul', 'javascript:alert(1)')");
  const C = "INSERT INTO calon_pengurus (akun_id, lingkup, jabatan, alasan, status) VALUES (?, 'pusat', 'Anggota', 'alasan karangan untuk uji', ?)";
  await q(C, akun, "diajukan").run();
  await tolak(C, akun, "ditinjau");
  await tolak(C, akun, "masuk_sk");
});
