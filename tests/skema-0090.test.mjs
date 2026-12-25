// Skema 0090 di D1 LOKAL nyata: jalan ulang aman; CHECK, indeks unik, dan trigger hanya-bertambah menolak yang salah.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup, admin;
before(async () => { ({ env: E, tutup } = await buatEnv()); admin = await buatAkun(E, "admin"); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /CHECK|constraint|NOT NULL|UNIQUE|hanya bertambah|berizin/i, s);

test("0090 jalan ulang; naskah: bawaan pandangan penulis, nomor seri unik, izin hanya bertambah", async () => {
  for (const s of pecahSql(readFileSync(new URL("../migrations/0090_pengetahuan_mitra.sql", import.meta.url), "utf8"))) await q(s).run();
  const N = "INSERT INTO naskah_kebijakan (judul, jenis, asal, penulis, oleh) VALUES (?, 'kajian', 'wilayah', 'Penulis Uji', ?)";
  const a = (await q(N, "Naskah satu", admin.id).run()).meta.last_row_id, b = (await q(N, "Naskah dua", admin.id).run()).meta.last_row_id;
  assert.deepEqual(await q("SELECT kedudukan, bahasa, status, diubah FROM naskah_kebijakan WHERE id = ?", a).first(), { kedudukan: "pandangan_penulis", bahasa: "id", status: "aktif", diubah: null });
  await tolak("INSERT INTO naskah_kebijakan (judul, jenis, asal, penulis, oleh) VALUES ('Naskah salah', 'opini', 'pusat', 'Penulis', ?)", admin.id);
  await tolak("INSERT INTO naskah_kebijakan (judul, jenis, asal, penulis, oleh) VALUES ('Naskah salah', 'kajian', 'kepri', 'Penulis', ?)", admin.id);
  await tolak("UPDATE naskah_kebijakan SET seri_tahun = 2026 WHERE id = ?", a); // tahun tanpa urut
  await tolak("UPDATE naskah_kebijakan SET berkas_kunci = 'k' WHERE id = ?", a); // kunci tanpa nama
  await q("UPDATE naskah_kebijakan SET seri_tahun = 2026, seri_urut = 1 WHERE id = ?", a).run();
  await tolak("UPDATE naskah_kebijakan SET seri_tahun = 2026, seri_urut = 1 WHERE id = ?", b);
  const Z = "INSERT INTO naskah_izin (naskah_id, status, bukti, tanggal, oleh) VALUES (?, ?, ?, ?, ?)";
  await q(Z, a, "diberikan", "surat tertulis", "2026-12-20", admin.id).run();
  await tolak(Z, a, "belum", "surat tertulis", "2026-12-20", admin.id);
  await tolak(Z, a, "diberikan", "x", "2026-12-20", admin.id);
  await tolak("UPDATE naskah_izin SET status = 'ditolak'");
  await tolak("DELETE FROM naskah_izin");
  await tolak("DELETE FROM naskah_kebijakan WHERE id = ?", a);
  await q("DELETE FROM naskah_kebijakan WHERE id = ?", b).run();
});

test("kliping: hanya tautan https, bukan antaranews, url unik", async () => {
  const K = "INSERT INTO kliping (judul, media, url, kegiatan, oleh) VALUES ('Judul berita uji', 'Media Uji', ?, 'Kegiatan uji', ?)";
  await q(K, "https://media.example/a", admin.id).run();
  await tolak(K, "https://media.example/a", admin.id);
  await tolak(K, "http://media.example/b", admin.id);
  await tolak(K, "https://www.AntaraNews.com/berita/1", admin.id);
  await tolak("INSERT INTO kliping (judul, media, url, kegiatan, acara, oleh) VALUES ('Judul berita uji', 'Media Uji', 'https://media.example/c', 'Kegiatan uji', 'Ada Spasi', ?)", admin.id);
});

test("mitra: logo wajib berizin; hubungan publik wajib berjenis dan terbukti; penjajakan boleh tanpa jenis", async () => {
  const id = (await q("INSERT INTO mitra (nama, kunci, oleh) VALUES ('Lembaga Uji', 'lembagauji', ?)", admin.id).run()).meta.last_row_id;
  assert.equal((await q("SELECT status FROM mitra WHERE id = ?", id).first()).status, "draf");
  await tolak("INSERT INTO mitra (nama, kunci, oleh) VALUES ('Lembaga  Uji', 'lembagauji', ?)", admin.id);
  await tolak("UPDATE mitra SET logo_kunci = 'mitra/a.png' WHERE id = ?", id);
  await q("UPDATE mitra SET logo_kunci = 'mitra/a.png', logo_izin = 'izin tertulis 2026' WHERE id = ?", id).run();
  const H = "INSERT INTO mitra_hubungan (mitra_id, jenis, status, bukti_url, sah, tampil, oleh) VALUES (?, ?, ?, ?, ?, ?, ?)";
  await q(H, id, null, "penjajakan", null, 0, "internal", admin.id).run();
  await tolak(H, id, null, "berjalan", null, 0, "internal", admin.id); // bukan penjajakan wajib berjenis
  await tolak(H, id, null, "penjajakan", "https://a.example/x", 0, "publik", admin.id); // publik wajib berjenis
  await tolak(H, id, "sponsor", "selesai", null, 0, "publik", admin.id); // publik wajib terbukti atau disahkan
  await tolak(H, id, "teman", "selesai", null, 1, "publik", admin.id);
  await tolak(H, id, "sponsor", "selesai", "https://antaranews.com/x", 0, "publik", admin.id);
  await q(H, id, "sponsor", "selesai", "https://a.example/x", 0, "publik", admin.id).run();
  await q(H, id, "nota_kesepahaman", "berjalan", null, 1, "publik", admin.id).run();
  await tolak("INSERT INTO mitra_hubungan (mitra_id, status, mulai, oleh) VALUES (?, 'penjajakan', 'Juni 2026', ?)", id, admin.id);
});

test("permintaan masuk: batas jawab bawaan 7 hari, persetujuan wajib, riwayat hanya bertambah", async () => {
  const M = "INSERT INTO mitra_masuk (lembaga, nama, surel, bentuk, pesan, setuju) VALUES ('Lembaga', 'Nama Uji', 'a@example.org', ?, 'Pesan ajakan kerja sama', ?)";
  const id = (await q(M, "lainnya", 1).run()).meta.last_row_id;
  const r = await q("SELECT status, batas_jawab - dibuat AS selang FROM mitra_masuk WHERE id = ?", id).first();
  assert.deepEqual(r, { status: "baru", selang: 7 * 86400 });
  await tolak(M, "lainnya", 0);
  await tolak(M, "pertemanan", 1);
  await q("INSERT INTO mitra_masuk_riwayat (masuk_id, status, batas_jawab) VALUES (?, 'baru', 1)", id).run();
  await tolak("UPDATE mitra_masuk_riwayat SET status = 'selesai'");
  await tolak("DELETE FROM mitra_masuk_riwayat");
});
