// Skema 0084 di D1 lokal nyata: idempoten, risalah beku, pengingat unik, syarat R-8, dan aturan tahap 6 (ruang rapat, undangan bersyarat, penilaian, temu).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";

test("0084: jalan ulang, trigger risalah, pengingat unik, MoU dan kewajiban wajib bukti", async () => {
  const { env, tutup } = await buatEnv();
  try {
    const DB = env.DB, run = (s, ...v) => DB.prepare(s).bind(...v).run();
    for (const s of pecahSql(readFileSync(new URL("../migrations/0084_ruang_acara.sql", import.meta.url), "utf8"))) await run(s);
    await run("INSERT INTO akun (id, surel, nama, peran) VALUES (1, 'a@example.org', 'Uji (contoh)', 'anggota')");
    await run("INSERT INTO acara_ruang (id, kode, nama, templat) VALUES (1, 'uji', 'Acara karangan', 'rapat')");
    await assert.rejects(run("UPDATE acara_ruang SET status = 'dikonfirmasi' WHERE id = 1"), /CHECK/);
    await assert.rejects(run("INSERT INTO acara_mou (ruang_id, pihak, status) VALUES (1, 'Pihak karangan', 'ditandatangani')"), /CHECK/);
    await run("INSERT INTO acara_risalah (id, ruang_id, revisi, isi) VALUES (1, 1, 1, 'isi risalah karangan')");
    await assert.rejects(run("INSERT INTO acara_risalah (ruang_id, revisi, isi) VALUES (1, 2, 'draf kedua karangan')"), /UNIQUE/);
    await run("UPDATE acara_risalah SET status = 'diajukan', sidik = ? WHERE id = 1", "a".repeat(64));
    await assert.rejects(run("UPDATE acara_risalah SET isi = 'diganti diam-diam' WHERE id = 1"), /tidak boleh/);
    await run("UPDATE acara_risalah SET status = 'sah' WHERE id = 1");
    await assert.rejects(run("UPDATE acara_risalah SET status = 'draf' WHERE id = 1"), /tidak boleh/);
    await assert.rejects(run("DELETE FROM acara_risalah WHERE id = 1"), /tidak boleh/);
    const p = "INSERT INTO pengingat (akun_id, sumber_id, jenis, saluran, status, kirim_pada) VALUES (1, 1, 'h1', 'situs', 'terkirim', 1)";
    await run(p);
    await assert.rejects(run(p), /UNIQUE/);
    // tahap 6: ruang rapat bentrok, undangan bersyarat, kriteria terkunci, nilai tulis sekali, temu dua pihak berbeda
    await run("UPDATE acara_ruang SET ruang_rapat = 'Ruang karangan', mulai = '2027-02-01T09:00', selesai = '2027-02-01T10:00' WHERE id = 1");
    await assert.rejects(run("INSERT INTO acara_ruang (kode, nama, templat, ruang_rapat, mulai) VALUES ('uji-2', 'Acara karangan dua', 'turnamen', ' RUANG KARANGAN ', '2027-02-01T09:30')"), /bentrok/);
    await run("INSERT INTO acara_ruang (id, kode, nama, templat, ruang_rapat, mulai) VALUES (2, 'uji-2', 'Acara karangan dua', 'turnamen', 'Ruang karangan', '2027-02-01T10:00')");
    await assert.rejects(run("UPDATE acara_ruang SET mulai = '2027-02-01' WHERE id = 2"), /bentrok/);
    await assert.rejects(run("INSERT INTO acara_undangan (ruang_id, kelompok, nama, syarat) VALUES (1, 'tamu', 'Tamu karangan', 'Menunggu surat')"), /CHECK/);
    await assert.rejects(run("INSERT INTO acara_undangan (ruang_id, kelompok, nama, ditahan, jawaban) VALUES (1, 'tamu', 'Tamu karangan', 1, 'hadir')"), /CHECK/);
    await run("INSERT INTO acara_undangan (ruang_id, kelompok, nama, syarat, syarat_bukti) VALUES (1, 'tamu', 'Tamu karangan', 'Menunggu surat', 'Surat karangan terbit')");
    await run("INSERT INTO acara_kriteria (id, ruang_id, nama, bobot) VALUES (1, 1, 'Kriteria karangan', 60)");
    await run("INSERT INTO acara_calon (id, ruang_id, nama) VALUES (1, 1, 'Calon karangan')");
    await run("INSERT INTO acara_calon (id, ruang_id, nama) VALUES (2, 2, 'Calon ruang lain')");
    await run("INSERT INTO acara_penilai (id, ruang_id, akun_id) VALUES (1, 1, 1)");
    const nilai = "INSERT INTO acara_nilai (kriteria_id, penilai_id, calon_id, skor) VALUES (1, 1, ?, 80)";
    await assert.rejects(run(nilai, 1), /nilai tidak sah/, "bobot belum 100");
    await run("UPDATE acara_kriteria SET bobot = 100 WHERE id = 1");
    await assert.rejects(run(nilai, 2), /nilai tidak sah/, "calon ruang lain");
    await run(nilai, 1);
    await assert.rejects(run(nilai, 1), /UNIQUE/);
    await assert.rejects(run("UPDATE acara_nilai SET skor = 90"), /tidak boleh/);
    for (const q of ["UPDATE acara_kriteria SET bobot = 50 WHERE id = 1", "DELETE FROM acara_kriteria WHERE id = 1", "INSERT INTO acara_kriteria (ruang_id, nama, bobot) VALUES (1, 'Kriteria susulan', 10)"]) await assert.rejects(run(q), /terkunci/, q);
    await assert.rejects(run("INSERT INTO acara_mundur (penilai_id, calon_id, alasan) VALUES (1, 1, 'Sudah menilai')"), /mundur tidak sah/);
    await assert.rejects(run("INSERT INTO acara_temu (ruang_id, proyek, proyek_akun, pemodal, pemodal_akun) VALUES (1, 'Proyek karangan', 1, 'Pemodal karangan', 1)"), /CHECK/);
  } finally { await tutup(); }
});
