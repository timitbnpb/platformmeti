// Skema 0079 di D1 LOKAL nyata: jalan ulang aman, provinsi pengumuman terkunci, dan admin wilayah hanya menayangkan acara provinsinya.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });
const q = (s, ...p) => E.DB.prepare(s).bind(...p);
const tolak = (s, ...p) => assert.rejects(() => q(s, ...p).run(), /constraint|tidak boleh/i, s);
const ulang = async () => { for (const s of pecahSql(readFileSync(new URL("../migrations/0079_wilayah_admin.sql", import.meta.url), "utf8"))) await q(s).run(); };

test("0079 pengumuman provinsi: kode dua angka, tidak bisa dipindah, jalan ulang tidak menghapus", async () => {
  const s = await buatAkun(E, "super");
  const id = (await q("INSERT INTO pengumuman (judul, isi, mulai, selesai, dibuat_oleh) VALUES ('Judul uji', 'Isi pengumuman uji', 1, 2, ?)", s.id).run()).meta.last_row_id;
  for (const k of ["3", "3a", "310"]) await tolak("INSERT INTO pengumuman_prov VALUES (?, ?)", id, k);
  await q("INSERT INTO pengumuman_prov VALUES (?, '31')", id).run();
  await tolak("UPDATE pengumuman_prov SET kode_prov = '32'");
  await ulang();
  assert.equal((await q("SELECT kode_prov FROM pengumuman_prov WHERE pengumuman_id = ?", id).first()).kode_prov, "31");
});

test("0079 acara: admin wilayah lain dan pembuat sendiri ditolak, admin wilayah setempat dan pusat boleh", async () => {
  const a = await buatAkun(E), w31 = await buatAkun(E, "wilayah", { prov: "31" }), w32 = await buatAkun(E, "wilayah", { prov: "32" }), pusat = await buatAkun(E, "admin");
  const buat = async (slug, akun, prov) => {
    await q("INSERT INTO event_usul (slug, akun_id, judul, jenis, tanggal, akhir, mode, lokasi, uraian, status, prov) VALUES (?, ?, 'Event uji', 'seminar', '2099-01-01', '2099-01-02', 'tatap_muka', 'Jakarta', 'uraian cukup panjang', 'draf', ?)", slug, akun, prov).run();
    await q("UPDATE event_usul SET status = 'menunggu' WHERE slug = ?", slug).run();
  };
  const T = "UPDATE event_usul SET status = 'tayang', diputus_oleh = ? WHERE slug = ?";
  await buat("u-event-uji-1", a.id, "31"); await buat("u-event-uji-2", a.id, "32"); await buat("u-event-uji-3", w31.id, "31"); await buat("u-event-uji-4", a.id, null);
  await tolak(T, w32.id, "u-event-uji-1");
  await tolak(T, a.id, "u-event-uji-1");
  await tolak(T, w31.id, "u-event-uji-3");
  await tolak(T, w31.id, "u-event-uji-4"); // acara tanpa provinsi hanya untuk pusat
  await q(T, w31.id, "u-event-uji-1").run();
  await q(T, pusat.id, "u-event-uji-2").run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM event_usul WHERE status = 'tayang'").first()).n, 2);
});
