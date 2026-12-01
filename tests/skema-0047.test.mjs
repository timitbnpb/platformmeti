// G45-702: skema 0047 (sikap_meti) di D1 LOKAL nyata: sikap hanya pada naskah SAH berjenis keputusan atau kajian, dua kunci (pengesah bukan pembuat, pengurus atau super),
// transisi, isi beku, penggantian oleh sistem, naskah ditarik menyembunyikan lewat kueri (RU gelombang-4 §2).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buatEnv, pecahSql } from "./_bantu.mjs";
import { buatAkun, buatNaskahSah } from "./fixture/gelombang4.mjs";

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");
const PERNYATAAN = "METI mendukung pengaturan yang jelas, terbuka, dan berbasis data untuk pengembangan energi terbarukan.";
let E, tutup, DB, adm, adm2, peng, sup, kur, ang, nSah, nKajian;
before(async () => {
  ({ env: E, tutup } = await buatEnv()); DB = E.DB;
  [adm, adm2, peng, sup, kur, ang] = [await buatAkun(E, "admin"), await buatAkun(E, "admin"), await buatAkun(E, "pengurus"), await buatAkun(E, "super"), await buatAkun(E, "kurator"), await buatAkun(E, "anggota")];
  nSah = await buatNaskahSah(E, adm, peng, { jenis: "keputusan" });
  nKajian = await buatNaskahSah(E, adm, peng, { jenis: "kajian" });
});
after(async () => { await tutup?.(); });

const q = (s, ...p) => DB.prepare(s).bind(...p);
const tolakSql = (s, ...p) => assert.rejects(() => q(s, ...p).run(), undefined, "harus ditolak: " + s.slice(0, 100));
let n = 0;
async function buat({ naskah = nSah.id, oleh = adm.id, menggantikan = null, isu = "ruu-ebet", judul, pernyataan = PERNYATAAN, dari = "2026-12-01", ulang = null, status } = {}) {
  const r = await q(`INSERT INTO sikap_meti (ref, isu, judul, pernyataan, naskah_id, berlaku_dari, tinjau_ulang, menggantikan, oleh${status ? ", status" : ""}) VALUES (?,?,?,?,?,?,?,?,?${status ? ", ?" : ""})`,
    `sk-${1000 + ++n}`, isu, judul ?? `Sikap uji ${n}`, pernyataan, naskah, dari, ulang, menggantikan, oleh, ...(status ? [status] : [])).run();
  return r.meta.last_row_id;
}
const setujui = (id, oleh = peng.id) => q("UPDATE sikap_meti SET status = 'berlaku', disetujui_oleh = ?, disetujui_pada = unixepoch(), diubah = unixepoch() WHERE id = ?", oleh, id).run();
const st = async (id) => (await q("SELECT status FROM sikap_meti WHERE id = ?", id).first()).status;
// naskah dengan status tertentu tanpa lewat pengesahan penuh
async function naskahStatus(status, jenis = "keputusan") {
  const r = await q("INSERT INTO naskah (ref, jenis, judul, tanggal, oleh) VALUES (?,?,?, '2026-11-01', ?)", `nk-${7000 + ++n}`, jenis, "Naskah uji status", adm.id).run();
  const id = r.meta.last_row_id;
  if (status !== "draf") await q("UPDATE naskah SET status = 'menunggu', diajukan = unixepoch() WHERE id = ?", id).run();
  return id;
}

test("0047 jalan dua kali tanpa galat", async () => {
  const f = readdirSync(MIG).find((x) => x.startsWith("0047_"));
  for (let i = 0; i < 2; i++) for (const s of pecahSql(readFileSync(join(MIG, f), "utf8"))) await q(s).run();
});

test("naskah sah keputusan atau kajian diterima; draf, menunggu, notulensi, ditarik DITOLAK", async () => {
  await buat({ naskah: nSah.id }); await buat({ naskah: nKajian.id });
  await assert.rejects(() => buat({ naskah: 999999 }), undefined, "naskah tak ada");
  const nDraf = await naskahStatus("draf"), nTunggu = await naskahStatus("menunggu");
  await assert.rejects(() => buat({ naskah: nDraf }), undefined, "draf");
  await assert.rejects(() => buat({ naskah: nTunggu }), undefined, "menunggu");
  const notul = await buatNaskahSah(E, adm, peng, { jenis: "notulensi" });
  await assert.rejects(() => buat({ naskah: notul.id }), undefined, "notulensi sah tetap ditolak: jenis");
  const lap = await buatNaskahSah(E, adm, peng, { jenis: "laporan" });
  await assert.rejects(() => buat({ naskah: lap.id }), undefined, "laporan ditolak: jenis");
  const tarik = await buatNaskahSah(E, adm, peng, { jenis: "keputusan" });
  await q("INSERT INTO naskah_catatan (naskah_id, versi, oleh, peran, jenis, isi) VALUES (?, 1, ?, 'admin', 'tarik', 'Ditarik untuk uji skema')", tarik.id, adm.id).run();
  await q("UPDATE naskah SET status = 'ditarik' WHERE id = ?", tarik.id).run();
  await assert.rejects(() => buat({ naskah: tarik.id }), undefined, "ditarik");
});

test("pembuat hanya admin atau super; status awal selalu draf", async () => {
  await buat({ oleh: sup.id });
  for (const a of [peng, kur, ang]) await assert.rejects(() => buat({ oleh: a.id }), undefined, a.nama);
  await assert.rejects(() => buat({ status: "berlaku" }), undefined, "sikap baru langsung berlaku");
  await tolakSql("INSERT INTO sikap_meti (ref, isu, judul, pernyataan, naskah_id, berlaku_dari, oleh, disetujui_oleh, disetujui_pada) VALUES ('sk-9001', 'x', 'Judul uji', ?, ?, '2026-12-01', ?, ?, 1)", PERNYATAAN, nSah.id, adm.id, peng.id);
});

test("CHECK kolom: ref, isu, judul 5..200, pernyataan 20..600, tanggal nyata, tinjau ulang tidak mendahului berlaku", async () => {
  const salah = (opsi, ket) => assert.rejects(() => buat(opsi), undefined, ket);
  await buat({ judul: "x".repeat(200) }); await buat({ judul: "lima!" }); await buat({ pernyataan: "x".repeat(600) }); await buat({ pernyataan: "x".repeat(20) }); // batas tepat
  await salah({ judul: "pdk" }, "judul pendek"); await salah({ judul: "x".repeat(201) }, "judul panjang");
  await salah({ pernyataan: "x".repeat(19) }, "pernyataan 19"); await salah({ pernyataan: "x".repeat(601) }, "pernyataan 601");
  await salah({ isu: "Isu Besar" }, "pola isu"); await salah({ isu: "" }, "isu kosong");
  await salah({ dari: "2026-02-30" }, "tanggal tak nyata"); await salah({ dari: "01-12-2026" }, "format");
  await salah({ dari: "2026-12-01", ulang: "2026-11-01" }, "tinjau ulang sebelum berlaku"); await buat({ dari: "2026-12-01", ulang: "2026-12-01" }); await buat({ ulang: "2027-12-01" });
  await tolakSql("INSERT INTO sikap_meti (ref, isu, judul, pernyataan, naskah_id, berlaku_dari, oleh) VALUES ('sk', 'x', 'Judul uji', ?, ?, '2026-12-01', ?)", PERNYATAAN, nSah.id, adm.id); // ref pendek
  await tolakSql("INSERT INTO sikap_meti (ref, isu, judul, pernyataan, naskah_id, berlaku_dari, oleh) VALUES ('xx-1234', 'x', 'Judul uji', ?, ?, '2026-12-01', ?)", PERNYATAAN, nSah.id, adm.id); // bukan sk-
  await tolakSql("INSERT INTO sikap_meti (ref, isu, judul, pernyataan, naskah_id, berlaku_dari, oleh) VALUES ('sk-1001', 'x', 'Judul uji', ?, ?, '2026-12-01', ?)", PERNYATAAN, nSah.id, adm.id); // ref ganda
});

test("dua kunci: pengurus atau super yang bukan pembuat; pembuat sendiri, admin, kurator, anggota DITOLAK", async () => {
  const id = await buat({ oleh: adm.id });
  for (const a of [adm, adm2, kur, ang]) await assert.rejects(() => setujui(id, a.id), undefined, "pengesah " + a.peran + (a.id === adm.id ? " (pembuat)" : ""));
  await assert.rejects(() => q("UPDATE sikap_meti SET status = 'berlaku', disetujui_pada = unixepoch() WHERE id = ?", id).run(), undefined, "tanpa pengesah");
  assert.equal(await st(id), "draf");
  await setujui(id, peng.id);
  assert.equal(await st(id), "berlaku");
  const dariSuper = await buat({ oleh: sup.id });
  await assert.rejects(() => setujui(dariSuper, sup.id), undefined, "super tidak mengesahkan buatannya sendiri");
  await setujui(dariSuper, peng.id);
  const dariAdm = await buat({ oleh: adm.id });
  await setujui(dariAdm, sup.id); // super bukan pembuat boleh
  assert.equal(await st(dariAdm), "berlaku");
});

test("transisi: draf -> berlaku -> dicabut sah; lompat, mundur, dan keluar dari status akhir DITOLAK", async () => {
  const a = await buat(), b = await buat();
  const ubah = (id, status, tambah = "") => q(`UPDATE sikap_meti SET status = ?${tambah} WHERE id = ?`, status, id).run();
  await assert.rejects(() => ubah(a, "dicabut", ", alasan_cabut = 'tidak berlaku lagi'"), undefined, "draf -> dicabut");
  await assert.rejects(() => ubah(a, "diganti"), undefined, "draf -> diganti");
  await setujui(a);
  await assert.rejects(() => ubah(a, "draf"), undefined, "berlaku -> draf");
  await assert.rejects(() => ubah(a, "diganti"), undefined, "diganti tanpa pengganti");
  await assert.rejects(() => ubah(a, "dicabut"), undefined, "dicabut tanpa alasan");
  await assert.rejects(() => ubah(a, "dicabut", ", alasan_cabut = 'pdk'"), undefined, "alasan 3 karakter");
  await ubah(a, "dicabut", ", alasan_cabut = 'Sudah tidak sesuai dengan keputusan pengurus'");
  assert.equal(await st(a), "dicabut");
  for (const s of ["berlaku", "draf", "diganti"]) await assert.rejects(() => ubah(a, s), undefined, "dicabut -> " + s);
  await assert.rejects(() => q("UPDATE sikap_meti SET alasan_cabut = 'diubah' WHERE id = ?", a).run(), undefined, "alasan cabut tetap");
  await assert.rejects(() => q("UPDATE sikap_meti SET alasan_cabut = 'alasan di draf' WHERE id = ?", b).run(), undefined, "alasan cabut hanya saat dicabut");
});

test("isi beku sesudah draf; draf boleh disunting; pembuat dan ref tetap; pengesahan tetap", async () => {
  const d = await buat();
  await q("UPDATE sikap_meti SET judul = 'Judul draf diubah', pernyataan = ? WHERE id = ?", PERNYATAAN + " (draf diubah)", d).run();
  await setujui(d);
  for (const [kol, nilai] of [["judul", "Judul diubah"], ["pernyataan", PERNYATAAN + " diubah"], ["isu", "isu-lain"], ["berlaku_dari", "2027-01-01"], ["tinjau_ulang", "2028-01-01"], ["regulasi_ref", "uu-1-2026"], ["konsultasi_id", "kons-x"]]) {
    await assert.rejects(() => q(`UPDATE sikap_meti SET ${kol} = ? WHERE id = ?`, nilai, d).run(), undefined, kol);
  }
  await assert.rejects(() => q("UPDATE sikap_meti SET naskah_id = ? WHERE id = ?", nKajian.id, d).run(), undefined, "naskah");
  await assert.rejects(() => q("UPDATE sikap_meti SET oleh = ? WHERE id = ?", adm2.id, d).run(), undefined, "pembuat");
  await assert.rejects(() => q("UPDATE sikap_meti SET ref = 'sk-77777' WHERE id = ?", d).run(), undefined, "ref");
  await assert.rejects(() => q("UPDATE sikap_meti SET disetujui_oleh = ? WHERE id = ?", sup.id, d).run(), undefined, "pengesah tetap");
});

test("penggantian: hanya atas sikap berlaku; baru berlaku = lama jadi diganti oleh sistem; satu penerus hidup", async () => {
  const lama = await buat({ isu: "tkdn-surya" });
  await assert.rejects(() => buat({ menggantikan: lama, isu: "tkdn-surya" }), undefined, "lama masih draf");
  await setujui(lama);
  const baru = await buat({ menggantikan: lama, isu: "tkdn-surya", judul: "Sikap pengganti" });
  assert.equal(await st(lama), "berlaku", "selama draf, lama tetap berlaku");
  await assert.rejects(() => buat({ menggantikan: lama, isu: "tkdn-surya" }), undefined, "dua penerus hidup untuk satu sikap");
  await setujui(baru);
  assert.equal(await st(lama), "diganti");
  assert.equal(await st(baru), "berlaku");
  await assert.rejects(() => buat({ menggantikan: lama }), undefined, "yang sudah diganti tak dapat digantikan lagi");
  await assert.rejects(() => q("UPDATE sikap_meti SET menggantikan = id WHERE id = ?", baru).run(), undefined, "menggantikan diri sendiri");
  // penerus yang dicabut membebaskan slot? yang sedang berlaku dicabut: lama tetap diganti (riwayat)
  await q("UPDATE sikap_meti SET status = 'dicabut', alasan_cabut = 'Dicabut untuk uji rantai' WHERE id = ?", baru).run();
  assert.equal(await st(lama), "diganti");
});

test("naskah ditarik sesudah sikap berlaku: baris tetap ada, kueri baca menyembunyikannya; sebelum disetujui: persetujuan DITOLAK", async () => {
  const tarik = await buatNaskahSah(E, adm, peng, { jenis: "keputusan" });
  const tampil = (extra = "") => q(`SELECT s.id FROM sikap_meti s JOIN naskah n ON n.id = s.naskah_id AND n.status = 'disahkan' WHERE s.status IN ('berlaku','diganti') AND s.naskah_id = ?${extra}`, tarik.id).all();
  const a = await buat({ naskah: tarik.id }), b = await buat({ naskah: tarik.id });
  await setujui(a);
  assert.equal((await tampil()).results.length, 1);
  await q("INSERT INTO naskah_catatan (naskah_id, versi, oleh, peran, jenis, isi) VALUES (?, 1, ?, 'admin', 'tarik', 'Ditarik untuk uji sikap')", tarik.id, adm.id).run();
  await q("UPDATE naskah SET status = 'ditarik' WHERE id = ?", tarik.id).run();
  assert.equal((await tampil()).results.length, 0, "tersembunyi lewat kueri");
  assert.equal((await q("SELECT COUNT(*) AS n FROM sikap_meti WHERE id = ?", a).first()).n, 1, "baris tidak dihapus");
  await assert.rejects(() => setujui(b), undefined, "naskah tidak lagi sah saat disetujui");
});

test("hapus: draf boleh, yang pernah berlaku DITOLAK", async () => {
  const d = await buat(), b = await buat();
  await setujui(b);
  await q("DELETE FROM sikap_meti WHERE id = ?", d).run();
  await assert.rejects(() => q("DELETE FROM sikap_meti WHERE id = ?", b).run());
});

test("EXPLAIN QUERY PLAN: daftar per isu dan rantai penggantian memakai indeks", async () => {
  const rencana = async (sql, ...p) => (await q("EXPLAIN QUERY PLAN " + sql, ...p).all()).results.map((r) => r.detail).join(" | ");
  assert.match(await rencana("SELECT id FROM sikap_meti WHERE status = 'berlaku' AND isu = ? ORDER BY berlaku_dari DESC", "x"), /USING (COVERING )?INDEX sikap_meti_isu/);
  assert.match(await rencana("SELECT id FROM sikap_meti WHERE menggantikan = ?", 1), /USING (COVERING )?INDEX sikap_meti_(ganti|penerus)/);
  assert.match(await rencana("SELECT id FROM sikap_meti WHERE ref = ?", "sk-1"), /USING (COVERING )?INDEX/);
});
