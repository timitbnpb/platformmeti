// Trafik per sesi (0069) di D1 lokal nyata: penggolongan, penjumlahan, hak baca, dan tidak ada data pribadi.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { buatEnv, minta } from "./_bantu.mjs";
import { semuaPeran, panggil } from "./fixture/gelombang4.mjs";
import { jenisSesi, periksaBeacon } from "../src/trafik.js";

let E, tutup, P;
const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36";
before(async () => { ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E); });
after(async () => { await tutup?.(); });
const isi = (x = {}) => ({ s: "a".repeat(16), v: 1, a: 20, t: 30, r: "h20d10", w: 0, k: 0, ...x });
const kirim = (badan, { cookie = P.anggota.cookie, ip = "203.0.113.9", ua = CHROME, origin } = {}) => worker.fetch(minta("/api/trafik", { metode: "POST", badan, ip, origin, header: { cookie, "user-agent": ua, "accept-language": "id" } }), E, { waitUntil() {} });

test("penggolongan hanya dari tanda yang bisa diperiksa", () => {
  const j = (ua, x = {}) => jenisSesi(ua, {}, "id", { w: false, k: false, ...x }).jenis;
  assert.equal(j(CHROME), "orang"); assert.equal(j(CHROME, { w: true }), "agen"); assert.equal(j(CHROME, { k: true }), "agen");
  assert.equal(j("Mozilla/5.0 HeadlessChrome/142.0"), "agen"); assert.equal(j("GPTBot/1.0"), "bot"); assert.equal(j("curl/8"), "bot");
});
test("beacon cacat ditolak", () => {
  assert.equal(periksaBeacon(isi({ a: 99 })).aktif, 30, "aktif tidak melebihi total");
  for (const x of [{ s: "x" }, { v: 2 }, { t: -1 }, { r: "z9" }, { t: 9999 }, { r: "h1".repeat(30) }]) assert.throws(() => periksaBeacon(isi(x)), /masukan_salah/, JSON.stringify(x));
});
test("sesi dijumlah, orang berubah agen tapi tidak sebaliknya, angka per jenis terpisah, hanya admin yang membaca", async () => {
  assert.equal((await kirim(isi())).status, 204);
  assert.equal((await kirim(isi({ v: 0, r: "h20" }))).status, 204);
  assert.equal((await kirim(isi({ s: "b".repeat(16), w: 1, r: "a30", a: 30 }), { ip: "203.0.113.10" })).status, 204);
  await kirim(isi({ s: "b".repeat(16), w: 0 }), { ip: "203.0.113.10" });
  assert.equal((await kirim({ s: 1 })).status, 422);
  assert.notEqual((await kirim(isi(), { origin: "https://lain.example" })).status, 204, "asal lain ditolak");
  for (const r of ["anggota", "pengurus", "kurator", "wilayah"]) assert.equal((await panggil(E, P[r].cookie, "/api/admin/trafik")).status, 403, r);
  assert.equal((await panggil(E, P.admin.cookie, "/api/admin/trafik?hari=5")).status, 422);
  const d = (await panggil(E, P.admin.cookie, "/api/admin/trafik?hari=7")).json, o = d.kini.find((x) => x.jenis === "orang"), g = d.kini.find((x) => x.jenis === "agen");
  assert.deepEqual([o.sesi, o.pengunjung, o.tampilan, o.aktif, o.total], [1, 1, 1, 40, 60]);
  assert.deepEqual([g.sesi, g.tampilan, d.alat[0].n], [1, 2, 1]);
  assert.equal(d.terbaru.find((x) => x.jenis === "orang").ruas, "h20d10h20");
  const kolom = (await E.DB.prepare("SELECT name FROM pragma_table_info('trafik_sesi')").all()).results.map((x) => x.name);
  for (const x of ["akun_id", "ip", "jalur"]) assert.ok(!kolom.includes(x), x);
});
test("tabel belum ada: beacon dan admin 503, bukan galat server", async () => {
  await E.DB.prepare("DROP TABLE trafik_sesi").run();
  assert.equal((await kirim(isi())).status, 503);
  assert.equal((await panggil(E, P.admin.cookie, "/api/admin/trafik")).status, 503);
});
