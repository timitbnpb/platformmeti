// G45-202: skema 0046 (perkenalan, perkenalan_pilihan) di D1 LOKAL nyata. Tiap transisi sah diterima dan tiap yang tidak sah DITOLAK; ditolak tanpa alasan, kuota empat, isi beku (RU gelombang-4 §2).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun } from "./fixture/gelombang4.mjs";

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
const PESAN = "Pesan perkenalan uji yang cukup panjang.";
let E, tutup, DB, pemohon, sekre;
before(async () => { ({ env: E, tutup } = await buatEnv()); DB = E.DB; pemohon = await buatAkun(E, "anggota"); sekre = await buatAkun(E, "pengurus"); });
after(async () => { await tutup?.(); });

const q = (s, ...p) => DB.prepare(s).bind(...p);
const tolakSql = (s, ...p) => assert.rejects(() => q(s, ...p).run(), undefined, "harus ditolak: " + s.slice(0, 90));
let n = 0;
// baris baru; akun pemohon bawaan dibatasi kuota 3, jadi tiap uji memakai pemohon sendiri
async function baru(dari = pemohon.id, { ref, status } = {}) {
  const r = await q("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan) VALUES (?, 'organisasi', ?, 'Sasaran Fiktif', 'kerja_sama', ?)").bind(dari, ref ?? `sasaran-${++n}`, PESAN).run();
  return r.meta.last_row_id;
}
const ubah = (id, status, tambah = "") => q(`UPDATE perkenalan SET status = ?, diputus_oleh = ?${tambah} WHERE id = ?`, status, sekre.id, id).run();
const status = async (id) => (await q("SELECT status FROM perkenalan WHERE id = ?", id).first()).status;
const pemohonBaru = async () => (await buatAkun(E, "anggota")).id;

test("0046 jalan dua kali tanpa galat", async () => {
  const f = readdirSync(MIG).find((x) => x.startsWith("0046_"));
  for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run();
});

test("CHECK kolom: jenis, tujuan, pola ref, panjang pesan 20..500, status, jawab_via", async () => {
  const ins = (kolom, nilai) => q(`INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan${kolom}) VALUES (?, 'orang', ?, 'Nama', 'riset', ?${nilai.map(() => ", ?").join("")})`);
  const p = await pemohonBaru();
  await ins("", []).bind(p, "o_abc123", PESAN).run(); // terima
  await tolakSql("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan) VALUES (?, 'lembaga', 'o_x1', 'N', 'riset', ?)", p, PESAN);
  await tolakSql("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan) VALUES (?, 'orang', 'o_x1', 'N', 'jual_beli', ?)", p, PESAN);
  await tolakSql("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan) VALUES (?, 'orang', 'o x1', 'N', 'riset', ?)", p, PESAN);
  await tolakSql("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan) VALUES (?, 'orang', 'o_x2', 'N', 'riset', ?)", p, "terlalu pendek");
  await tolakSql("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan) VALUES (?, 'orang', 'o_x3', 'N', 'riset', ?)", p, "x".repeat(501));
  await q("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan) VALUES (?, 'orang', 'o_x4', 'N', 'riset', ?)", p, "x".repeat(500)).run(); // batas tepat 500
  await tolakSql("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan, status) VALUES (?, 'orang', 'o_x5', 'N', 'riset', ?, 'ditinjau')", p, PESAN); // baru wajib berstatus baru
  const id = await baru(await pemohonBaru());
  await tolakSql("UPDATE perkenalan SET jawab_via = 'merpati' WHERE id = ?", id);
  await q("UPDATE perkenalan SET jawab_via = 'tatap_muka' WHERE id = ?", id).run();
});

test("transisi sah diterima (peta ALUR 2)", async () => {
  const jalur = [
    ["baru", "ditinjau", "menunggu_target", "disetujui_target", "diteruskan", "selesai"],
    ["baru", "ditinjau", "menunggu_target", "ditolak_target"],
    ["baru", "ditinjau", "disetujui_target"], ["baru", "ditinjau", "ditolak_target"], // sasaran tanpa akun, dicatat sekretariat
    ["baru", "ditinjau", "ditolak"], ["baru", "ditolak"], ["baru", "ditarik"], ["baru", "kedaluwarsa"],
    ["baru", "ditinjau", "menunggu_target", "ditolak"], ["baru", "ditinjau", "menunggu_target", "ditarik"], ["baru", "ditinjau", "menunggu_target", "kedaluwarsa"],
    ["baru", "ditinjau", "menunggu_target", "disetujui_target", "ditarik"], ["baru", "ditinjau", "menunggu_target", "disetujui_target", "kedaluwarsa"],
    ["baru", "ditinjau", "menunggu_target", "disetujui_target", "diteruskan", "kedaluwarsa"],
  ];
  for (const j of jalur) {
    const id = await baru(await pemohonBaru());
    for (const s of j.slice(1)) await ubah(id, s, s === "ditolak" ? ", alasan = 'Belum memenuhi syarat'" : "");
    assert.equal(await status(id), j[j.length - 1], j.join(">"));
  }
});

test("transisi tidak sah DITOLAK (lompat, mundur, keluar dari status akhir)", async () => {
  const tidak = [
    ["baru", "menunggu_target"], ["baru", "disetujui_target"], ["baru", "diteruskan"], ["baru", "selesai"], ["baru", "ditolak_target"],
    ["ditinjau", "diteruskan"], ["ditinjau", "selesai"], ["ditinjau", "baru"],
    ["menunggu_target", "diteruskan"], ["menunggu_target", "ditinjau"], ["menunggu_target", "selesai"],
    ["disetujui_target", "selesai"], ["disetujui_target", "ditolak_target"], ["disetujui_target", "menunggu_target"],
    ["diteruskan", "ditarik"], ["diteruskan", "ditinjau"],
    ["selesai", "baru"], ["selesai", "ditarik"], ["ditolak", "ditinjau"], ["ditarik", "baru"], ["kedaluwarsa", "baru"], ["ditolak_target", "disetujui_target"],
  ];
  const sampai = { ditinjau: ["ditinjau"], menunggu_target: ["ditinjau", "menunggu_target"], disetujui_target: ["ditinjau", "menunggu_target", "disetujui_target"], diteruskan: ["ditinjau", "menunggu_target", "disetujui_target", "diteruskan"],
    selesai: ["ditinjau", "menunggu_target", "disetujui_target", "diteruskan", "selesai"], ditolak: ["ditolak"], ditarik: ["ditarik"], kedaluwarsa: ["kedaluwarsa"], ditolak_target: ["ditinjau", "ditolak_target"], baru: [] };
  for (const [dari, ke] of tidak) {
    const id = await baru(await pemohonBaru());
    for (const s of sampai[dari]) await ubah(id, s, s === "ditolak" ? ", alasan = 'Belum memenuhi syarat'" : "");
    await assert.rejects(() => ubah(id, ke), undefined, `${dari} -> ${ke} harus ditolak`);
    assert.equal(await status(id), dari);
  }
});

test("ditolak tanpa alasan DITOLAK; dengan alasan diterima", async () => {
  const id = await baru(await pemohonBaru());
  await ubah(id, "ditinjau");
  await assert.rejects(() => ubah(id, "ditolak"));
  await assert.rejects(() => ubah(id, "ditolak", ", alasan = '  '"));
  await ubah(id, "ditolak", ", alasan = 'Tidak sesuai tujuan'");
  assert.equal(await status(id), "ditolak");
});

test("status selain awal wajib punya yang memutus (CHECK); tarik, sapuan, menunggu_target tidak", async () => {
  const id = await baru(await pemohonBaru());
  await assert.rejects(() => q("UPDATE perkenalan SET status = 'ditinjau' WHERE id = ?", id).run(), undefined, "ditinjau tanpa diputus_oleh");
  await q("UPDATE perkenalan SET status = 'ditarik' WHERE id = ?", id).run();
  const k = await baru(await pemohonBaru());
  await q("UPDATE perkenalan SET status = 'kedaluwarsa' WHERE id = ?", k).run();
});

test("pesan, pemohon, sasaran, tujuan, rujukan beku sesudah 'baru'; sebelumnya boleh", async () => {
  const p = await pemohonBaru(), id = await baru(p);
  await q("UPDATE perkenalan SET pesan = ? WHERE id = ?", "Pesan diubah selagi masih baru oleh pemohon.", id).run(); // masih baru: boleh
  await ubah(id, "ditinjau");
  for (const [kol, nilai] of [["pesan", "Pesan diubah sesudah ditinjau, harus ditolak."], ["ke_ref", "lain-ref"], ["tujuan", "riset"], ["dari_akun", sekre.id], ["ke_jenis", "orang"], ["rujukan", "proyek-x"]]) {
    await assert.rejects(() => q(`UPDATE perkenalan SET ${kol} = ? WHERE id = ?`, nilai, id).run(), undefined, kol);
  }
  await q("UPDATE perkenalan SET alasan = 'catatan' WHERE id = ?", id).run(); // kolom proses tetap boleh
});

test("kuota aktif: tiga diterima, keempat DITOLAK; yang selesai membuka slot", async () => {
  const p = await pemohonBaru();
  const [a, b] = [await baru(p), await baru(p)];
  await baru(p);
  await assert.rejects(() => baru(p), undefined, "keempat harus ditolak");
  await q("UPDATE perkenalan SET status = 'ditarik' WHERE id = ?", a).run();
  await baru(p); // slot terbuka
  await assert.rejects(() => baru(p));
  assert.ok(b);
  // pemohon lain tidak terpengaruh
  await baru(await pemohonBaru());
});

test("satu permintaan hidup per pemohon dan sasaran; sesudah berakhir boleh lagi", async () => {
  const p = await pemohonBaru();
  const id = await baru(p, { ref: "sasaran-sama" });
  await assert.rejects(() => baru(p, { ref: "sasaran-sama" }), undefined, "ganda ditolak");
  await q("UPDATE perkenalan SET status = 'ditarik' WHERE id = ?", id).run();
  await baru(p, { ref: "sasaran-sama" });
});

test("perkenalan_pilihan: 0 dan 1 diterima, nilai lain DITOLAK; hapus akun menghapus semuanya", async () => {
  const a = await buatAkun(E);
  await q("INSERT INTO perkenalan_pilihan (akun_id, terima) VALUES (?, 0)", a.id).run();
  await q("UPDATE perkenalan_pilihan SET terima = 1 WHERE akun_id = ?", a.id).run();
  await tolakSql("UPDATE perkenalan_pilihan SET terima = 2 WHERE akun_id = ?", a.id);
  const dari = await buatAkun(E);
  await baru(dari.id);
  await q("DELETE FROM akun WHERE id = ?", a.id).run();
  await q("DELETE FROM akun WHERE id = ?", dari.id).run();
  assert.equal((await q("SELECT COUNT(*) AS n FROM perkenalan_pilihan WHERE akun_id = ?", a.id).first()).n, 0);
  assert.equal((await q("SELECT COUNT(*) AS n FROM perkenalan WHERE dari_akun = ?", dari.id).first()).n, 0, "pemohon hilang = permintaan hilang");
});

test("target_akun SET NULL saat akun sasaran dihapus", async () => {
  const t = await buatAkun(E), p = await pemohonBaru();
  const id = await baru(p);
  await q("UPDATE perkenalan SET target_akun = ? WHERE id = ?", t.id, id).run();
  await q("DELETE FROM akun WHERE id = ?", t.id).run();
  assert.equal((await q("SELECT target_akun FROM perkenalan WHERE id = ?", id).first()).target_akun, null);
});

test("EXPLAIN QUERY PLAN: antrean, kotak masuk, dan kuota memakai indeks", async () => {
  const rencana = async (sql, ...p) => (await q("EXPLAIN QUERY PLAN " + sql, ...p).all()).results.map((r) => r.detail).join(" | ");
  assert.match(await rencana("SELECT id FROM perkenalan WHERE dari_akun = ? AND status IN ('baru','ditinjau')", 1), /USING (COVERING )?INDEX perkenalan_/);
  assert.match(await rencana("SELECT id FROM perkenalan WHERE target_akun = ? AND status = 'menunggu_target'", 1), /USING (COVERING )?INDEX perkenalan_target/);
  assert.match(await rencana("SELECT id FROM perkenalan WHERE status IN ('baru','ditinjau') ORDER BY diubah"), /USING (COVERING )?INDEX perkenalan_/);
});
