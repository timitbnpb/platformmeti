// Pemungutan suara (0066) di D1 lokal nyata: satu orang satu suara, rahasia, dua kunci, beku, hasil tertutup sampai selesai.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, panggil } from "./fixture/gelombang4.mjs";
import { periksaAcara } from "../src/suara.js";

let E, tutup, P, admin2, orang = [];
const w = () => Math.floor(Date.now() / 1000);
const j = (c, m, u, badan) => panggil(E, c, u, { metode: m, badan });
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
let nK = 0;
const kta = (akun, anggota, status = "aktif") => q("INSERT INTO kta (akun_id, anggota_id, jenis, nama_cetak, status, nonce) VALUES (?, ?, 'individu', ?, ?, ?)", akun.id, anggota, akun.nama, status, String(++nK).padStart(16, "0")).run();
const acara = (x = {}) => ({ jenis: "pemilu", judul: "Pemilihan ketua fiktif", uraian: "Uraian pemilihan untuk uji.", pemilih: "anggota", maks_pilihan: 1, mulai: w(), selesai: w() + 3600, calon: [{ nama: "Calon A" }, { nama: "Calon B" }], ...x });
// geser masa memilih lewat tabel (pemicu beku dilepas sebentar, hanya di D1 uji) supaya tidak menunggu satu jam
async function selesaikan(id) {
  const t = await q("SELECT sql FROM sqlite_master WHERE name = 'suara_acara_beku'").first();
  await q("DROP TRIGGER suara_acara_beku").run();
  await q("UPDATE suara_acara SET mulai = 1, selesai = 2 WHERE id = ?", id).run();
  await E.DB.prepare(t.sql).run();
}
before(async () => {
  ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E);
  const a = await buatAkun(E, "admin"); admin2 = { ...a, cookie: await buatSesi(E, a) };
  for (let i = 0; i < 5; i++) { const x = await buatAkun(E, "anggota"); orang.push({ ...x, cookie: await buatSesi(E, x) }); }
  for (let i = 0; i < 4; i++) await kta(orang[i], "ag" + i);
  await kta(orang[4], "ag4", "dicabut");
});
after(async () => { await tutup?.(); });

test("masukan acara diperiksa", () => {
  assert.equal(periksaAcara(acara()).calon.length, 2);
  for (const x of [{ calon: [{ nama: "satu" }] }, { calon: [{ nama: "A" }, { nama: "a" }] }, { maks_pilihan: 3 }, { selesai: w() + 60 }, { mulai: w() - 9000 }, { pemilih: "akun" }, { asing: 1 }])
    assert.throws(() => periksaAcara(acara(x)), /masukan_salah/);
});

let id, calon;
test("hanya admin; pengesah wajib admin lain; daftar pemilih wajib disusun", async () => {
  assert.equal((await j(null, "GET", "/api/suara")).status, 401);
  for (const r of ["anggota", "pengurus", "kurator", "wilayah"]) assert.equal((await j(P[r].cookie, "POST", "/api/admin/suara", acara())).status, 403, r);
  const b = await j(P.admin.cookie, "POST", "/api/admin/suara", acara());
  assert.equal(b.status, 201); id = b.json.id;
  assert.equal((await j(admin2.cookie, "POST", `/api/admin/suara/${id}/sahkan`, {})).status, 422, "daftar pemilih belum disusun");
  assert.equal((await j(orang[0].cookie, "GET", `/api/suara/${id}`)).status, 404, "draf tidak terlihat");
  const d = await j(P.admin.cookie, "POST", `/api/admin/suara/${id}/dpt`, {});
  assert.equal(d.json.dpt, 4, "KTA dicabut dan akun tanpa KTA tidak masuk");
  assert.equal((await j(P.admin.cookie, "POST", `/api/admin/suara/${id}/sahkan`, {})).status, 403, "penyusun sendiri");
  assert.equal((await j(admin2.cookie, "POST", `/api/admin/suara/${id}/sahkan`, {})).status, 200);
  assert.equal((await j(admin2.cookie, "POST", `/api/admin/suara/${id}/sahkan`, {})).status, 409);
  assert.equal((await j(P.admin.cookie, "POST", `/api/admin/suara/${id}/dpt`, {})).status, 409, "daftar beku");
  calon = (await j(orang[0].cookie, "GET", `/api/suara/${id}`)).json.calon;
});

test("satu orang satu suara, juga saat diklik bersamaan; bukan pemilih 404", async () => {
  const kirim = (o, c) => j(o.cookie, "POST", `/api/suara/${id}/pilih`, { calon: c });
  assert.equal((await kirim(orang[4], [calon[0].id])).status, 404);
  assert.equal((await kirim(orang[0], [calon[0].id, calon[1].id])).status, 409, "melebihi batas pilihan");
  assert.equal((await kirim(orang[0], [999999])).status, 409, "calon asing");
  assert.equal((await q("SELECT sudah FROM suara_pemilih WHERE akun_id = ? AND acara_id = ?", orang[0].id, id).first()).sudah, 0, "gagal tidak menghabiskan hak suara");
  const r = await Promise.all([1, 2, 3, 4].map(() => kirim(orang[0], [calon[0].id])));
  assert.equal(r.filter((x) => x.status === 201).length, 1);
  assert.ok(r.every((x) => [201, 409].includes(x.status)));
  assert.equal((await kirim(orang[1], [calon[0].id])).status, 201);
  assert.equal((await kirim(orang[2], [])).status, 201, "abstain");
  assert.equal((await q("SELECT COUNT(*) AS n FROM suara_kertas WHERE acara_id = ?", id).first()).n, 3);
});

test("rahasia: hasil tertutup untuk semua sebelum selesai; tidak ada jejak yang menghubungkan akun dengan pilihan", async () => {
  assert.equal((await j(orang[0].cookie, "GET", `/api/suara/${id}`)).json.hasil, null);
  const adm = (await j(P.admin.cookie, "GET", "/api/admin/suara")).teks;
  assert.ok(!/"suara":/.test(adm));
  assert.ok(!(await j(P.admin.cookie, "GET", `/api/admin/suara/${id}/pemilih`)).teks.includes("sudah"));
  assert.equal((await q("SELECT COUNT(*) AS n FROM jejak WHERE siapa = ? AND tabel LIKE 'suara%'", orang[0].id).first()).n, 0);
  const kolom = (await q("SELECT name FROM pragma_table_info('suara_kertas')").all()).results.map((x) => x.name);
  assert.deepEqual(kolom, ["kode", "acara_id", "pilihan"]);
});

test("beku di basis data: kertas, pemilih, calon, dan acara tidak bisa diubah atau dihapus", async () => {
  for (const s of ["UPDATE suara_kertas SET pilihan = '[]'", "DELETE FROM suara_kertas", "UPDATE suara_pemilih SET sudah = 0", "DELETE FROM suara_pemilih", "UPDATE suara_calon SET nama = 'x'", "DELETE FROM suara_acara", "UPDATE suara_acara SET selesai = selesai + 1",
    `INSERT INTO suara_kertas (kode, acara_id, pilihan) VALUES ('${"a".repeat(24)}', ${id}, '[]')`, `INSERT INTO suara_pemilih (acara_id, akun_id, anggota_kunci) VALUES (${id}, ${P.admin.id}, 'x')`])
    await assert.rejects(() => q(s).run(), /tidak boleh/, s);
});

test("sesudah selesai: hasil terbuka dan cocok, kode kertas bisa dicek tanpa membuka pilihan, memilih ditolak", async () => {
  const k = await j(orang[3].cookie, "POST", `/api/suara/${id}/pilih`, { calon: [calon[1].id] });
  assert.equal((await j(orang[3].cookie, "GET", `/api/suara/${id}/kertas/${k.json.kode}`)).status, 409, "belum selesai");
  await selesaikan(id);
  const h = (await j(P.anggota.cookie, "GET", `/api/suara/${id}`)).json.hasil;
  assert.deepEqual([h.dpt, h.memilih, h.kertas, h.cocok, h.abstain], [4, 4, 4, true, 1]);
  assert.deepEqual(h.calon.map((c) => c.suara), [2, 1]);
  assert.deepEqual((await j(orang[3].cookie, "GET", `/api/suara/${id}/kertas/${k.json.kode}`)).json, { ada: true });
  assert.deepEqual((await j(orang[3].cookie, "GET", `/api/suara/${id}/kertas/${"0".repeat(24)}`)).json, { ada: false });
  assert.equal((await j(P.admin.cookie, "POST", `/api/admin/suara/${id}/batal`, { alasan: "coba batalkan hasil" })).status, 409);
});

test("satu keanggotaan tidak bisa dipegang dua akun; nama kembar dilaporkan untuk diperiksa panitia", async () => {
  await assert.rejects(() => kta(orang[4], "ag0"), /UNIQUE/);
  const kembar = await buatAkun(E, "anggota", { nama: orang[0].nama + "." });
  await kta(kembar, "ag9");
  const p = (await j(P.admin.cookie, "GET", "/api/admin/suara/periksa")).json;
  assert.equal(p.mirip.length, 1); assert.equal(p.mirip[0].n, 2);
  assert.ok(p.akun_tanpa_kta.some((x) => x.id === orang[4].id));
  assert.ok(!/@/.test(JSON.stringify(p)), "tanpa surel");
});

test("jajak semua akun; kurang dari tiga kertas tidak membuka hasil; tabel belum ada 503", async () => {
  const b = await j(P.admin.cookie, "POST", "/api/admin/suara", acara({ jenis: "jajak", pemilih: "akun", judul: "Jajak fiktif" }));
  await j(P.admin.cookie, "POST", `/api/admin/suara/${b.json.id}/dpt`, {});
  await j(admin2.cookie, "POST", `/api/admin/suara/${b.json.id}/sahkan`, {});
  assert.equal((await j(P.anggota.cookie, "POST", `/api/suara/${b.json.id}/pilih`, { calon: [] })).status, 201);
  await selesaikan(b.json.id);
  const h = (await j(P.anggota.cookie, "GET", `/api/suara/${b.json.id}`)).json.hasil;
  assert.equal(h.terlalu_sedikit, true); assert.equal(h.calon, undefined);
  const { env: K, tutup: t2 } = await buatEnv();
  const Q = await semuaPeran(K);
  for (const t of ["suara_kertas", "suara_pemilih", "suara_calon"]) await K.DB.prepare("DROP TABLE " + t).run();
  await K.DB.prepare("DROP TABLE suara_acara").run();
  assert.equal((await panggil(K, Q.anggota.cookie, "/api/suara")).status, 503);
  await t2();
});
