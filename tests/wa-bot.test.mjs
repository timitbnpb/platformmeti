// Bot WhatsApp tanpa WhatsApp: mesin perintah, rute bersecret, dan sisi Mac mini (nomor terdaftar, langganan).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buatEnv, minta as permintaan } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { rute, jawabPerintah, rangkai, MAKS_WA, BATAS_NOMOR, BATAS_GAGAL } from "../src/wa.js";
import { buatBot, klienWorker, normalWa } from "../scripts/wa/perintah.mjs";

const PUB = new URL("../public", import.meta.url).href;
const RAHASIA = "rahasia-uji";
let E, tutup, rumah;
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  E.ASSETS = { fetch: async (r) => { try { return new Response(readFileSync(new URL(PUB + new URL(r.url).pathname))); } catch { return new Response("", { status: 404 }); } } };
  rumah = mkdtempSync(join(tmpdir(), "wa-"));
});
after(async () => { await tutup?.(); rmSync(rumah, { recursive: true, force: true }); });

const minta = (badan, rahasia = RAHASIA, env = E) => rute["POST /api/wa/tanya"](new Request("https://uji.test/api/wa/tanya", { method: "POST",
  headers: { "content-type": "application/json", authorization: "Bearer " + rahasia }, body: JSON.stringify(badan) }), env);
const DARI = "a".repeat(32);

test("rute: tanpa secret 503, secret salah 401, masukan salah ditolak", async () => {
  await assert.rejects(() => minta({ teks: "bantu", dari: DARI }), (e) => e.status === 503);
  E.WA_RAHASIA = RAHASIA;
  await assert.rejects(() => minta({ teks: "bantu", dari: DARI }, "salah"), (e) => e.status === 401);
  for (const b of [{ teks: "", dari: DARI }, { teks: "bantu" }, { teks: "x".repeat(301), dari: DARI }]) await assert.rejects(() => minta(b), (e) => e.kode === "masukan_salah");
});

test("lewat worker.fetch tanpa sesi: tanpa header dan header salah 401, secret kosong 503, benar 200; tebakan dibatasi", async () => {
  const kirim = async (authorization, env = {}, ip = "203.0.113.50") => (await worker.fetch(permintaan("/api/wa/tanya", { metode: "POST", ip, badan: { teks: "bantu", dari: "b".repeat(32) },
    header: authorization == null ? {} : { authorization } }), { ...E, ...env }, { waitUntil() {} })).status;
  assert.equal(await kirim(null), 401);
  assert.equal(await kirim("Bearer salah"), 401);
  assert.equal(await kirim(RAHASIA), 401);
  for (const kosong of ["", "  ", undefined]) assert.equal(await kirim("Bearer " + (kosong ?? ""), { WA_RAHASIA: kosong }), 503);
  assert.equal(await kirim("Bearer " + RAHASIA), 200);
  let s; for (let i = 0; i <= BATAS_GAGAL; i++) s = await kirim("Bearer salah", {}, "203.0.113.51");
  assert.equal(s, 429);
  assert.equal(await kirim("Bearer " + RAHASIA, {}, "203.0.113.51"), 429, "lewat batas, secret tidak diperiksa: tebakan benar tidak terbedakan");
  for (let i = 0; i <= BATAS_GAGAL; i++) assert.equal(await kirim("Bearer " + RAHASIA, {}, "203.0.113.52"), 200, "secret benar tidak menghabiskan jatah");
});

test("kalimat yang diawali kata perintah diteruskan ke Tanya data", () => {
  for (const t of ["provinsi mana yang rasio elektrifikasinya paling rendah?", "proyek apa yang terbesar di Jawa?", "angka berapa kapasitas surya", "regulasi apakah yang mengatur PLTS atap", "provinsi Jawa Barat penduduknya berapa?"])
    assert.equal(jawabPerintah({ wilayah: [] }, t), null, t);
  assert.match(jawabPerintah({ wilayah: [] }, "provinsi Atlantis"), /tidak dikenali/);
});

const dataAsli = () => Object.fromEntries(Object.entries({ angka: ["angka_kunci", "angka"], wilayah: ["wilayah"], proyek: ["proyek_terpadu"], regulasi: ["regulasi"] })
  .map(([k, [f, kunci = "baris"]]) => [k, JSON.parse(readFileSync(new URL(`${PUB}/data/${f}.json`)))[kunci]]));

test("proyek dan regulasi: tidak paham = diteruskan ke Tanya data, bukan 'belum ada'", () => {
  const d = dataAsli();
  for (const t of ["proyek surya di atas 100 MW", "proyek surya belum beroperasi", "proyek surya di luar Jawa", "regulasi energi surya sebelum 2020"]) assert.equal(jawabPerintah(d, t), null, t);
  assert.match(jawabPerintah(d, "proyek surya Jawa Barat"), /Tercatat/);
});

test("pengingat agenda dan tenggat: H-14, H-7, H-3, H-1; terjadwal kosong bila tidak ada", () => {
  const d = { kalender: [{ tanggal: "2027-01-08", judul: "Seminar A" }, { tanggal: "2027-01-02", judul: "Seminar B" }], konsultasi: [{ tenggat: "2027-01-04", judul: "RUU X" }, { tenggat: null, judul: "RUU Y" }] };
  const kini = Date.parse("2027-01-01T02:00:00Z"), t = jawabPerintah(d, "pengingat", { kini });
  assert.match(t, /Tenggat 3 hari lagi \(2027-01-04\): RUU X/); assert.match(t, /Agenda 7 hari lagi: 2027-01-08: Seminar A/); assert.match(t, /Agenda 1 hari lagi/); assert.ok(!t.includes("RUU Y"));
  assert.equal(jawabPerintah({}, "pengingat hari ini", { kini }), "");
  assert.match(jawabPerintah({}, "pengingat", { kini }), /Tidak ada/);
});

test("tiap perintah membalas maksimal 900 huruf dengan tautan", async () => {
  for (const [i, teks] of ["angka", "angka surya", "proyek panas bumi Jawa Barat", "provinsi NTT", "regulasi PLTS atap", "agenda", "berita", "ringkasan pekan", "Berapa rasio elektrifikasi Indonesia?"].entries()) {
    const { balasan } = await (await minta({ teks, dari: String(i).repeat(32) })).json();
    assert.ok(balasan.length <= MAKS_WA, teks); assert.match(balasan, /https:\/\/uji\.test\//, teks);
  }
  assert.match((await (await minta({ teks: "bantu", dari: DARI })).json()).balasan, /provinsi <nama>/);
  assert.ok(rangkai("j", Array(50).fill("x".repeat(100)), "https://a/b").length <= MAKS_WA);
  assert.equal(jawabPerintah({}, "siapa pemasok surya terbesar?"), null);
});

test("laju per nomor", async () => {
  await assert.rejects(async () => { for (let i = 0; i <= BATAS_NOMOR; i++) await minta({ teks: "bantu", dari: "f".repeat(32) }); }, (e) => e.status === 429);
});

test("Mac mini: nomor tak terdaftar diam, langganan lokal, ringkasan hanya Senin pagi sekali", async () => {
  assert.equal(normalWa("+62 812-3456"), "628123456"); assert.equal(normalWa("08123456"), "628123456"); assert.equal(normalWa("628123456:3@s.whatsapp.net"), "628123456");
  const panggil = [];
  const bot = buatBot({ rumah, tanya: async (t) => { panggil.push(t); return "ok " + t; } });
  assert.equal(await bot.jawab("08000001", "angka"), null);
  writeFileSync(join(rumah, "nomor.json"), '["08000001"]');
  assert.equal(await bot.jawab("628000001", "angka"), "ok angka");
  assert.equal(await bot.jawab("628000002", "angka"), null);
  assert.match(await bot.jawab("628000001", "langganan ringkasan"), /aktif/);
  const kirim = [], k = async (n, t) => kirim.push([n, t]);
  assert.equal(await bot.kirimRingkasan(k, Date.parse("2026-12-29T03:00:00Z")), 0);   // Selasa
  assert.equal(await bot.kirimRingkasan(k, Date.parse("2026-12-28T02:00:00Z")), 1);   // Senin 09.00 WIB
  assert.equal(await bot.kirimRingkasan(k, Date.parse("2026-12-28T05:00:00Z")), 0);
  assert.deepEqual(kirim, [["628000001", "ok ringkasan pekan"]]);
  assert.match(await bot.jawab("628000001", "berhenti langganan"), /dihentikan/);
  assert.equal(await bot.kirimRingkasan(k, Date.parse("2027-01-04T02:00:00Z")), 0);
  assert.equal(panggil.length, 2);
});

test("pengingat terjadwal: pelanggan yang sama, sekali sehari, kosong tidak dikirim", async () => {
  const rumah2 = mkdtempSync(join(tmpdir(), "wa-p-"));
  writeFileSync(join(rumah2, "nomor.json"), '["0800"]'); writeFileSync(join(rumah2, "langganan.json"), '["62800"]');
  const kirim = [], k = async (n, t) => kirim.push([n, t]), pagi = Date.parse("2026-12-29T02:00:00Z");
  let isi = "";
  const bot = buatBot({ rumah: rumah2, tanya: async () => isi });
  assert.equal(await bot.kirimPengingat(k, pagi), 0);
  isi = "Pengingat"; assert.equal(await bot.kirimPengingat(k, pagi + 3600e3), 0, "tanggal yang sama sudah diperiksa");
  assert.equal(await bot.kirimPengingat(k, pagi + 864e5), 1);
  assert.deepEqual(kirim, [["62800", "Pengingat"]]);
  rmSync(rumah2, { recursive: true, force: true });
});

test("klien Worker: satu rute, secret di header; galat jadi pesan biasa", async () => {
  let dapat;
  const t = klienWorker({ url: "https://uji.test/apa", rahasia: "s", fetch: async (u, o) => { dapat = { u, o }; return new Response('{"balasan":"hai"}'); } });
  assert.equal(await t("bantu", DARI), "hai");
  assert.equal(dapat.u, "https://uji.test/api/wa/tanya"); assert.equal(dapat.o.headers.authorization, "Bearer s"); assert.equal(dapat.o.headers["x-pb"], "1");
  writeFileSync(join(rumah, "nomor.json"), '["0800"]');
  const bot = buatBot({ rumah, tanya: klienWorker({ url: "https://uji.test", rahasia: "s", fetch: async () => new Response("", { status: 503 }) }) });
  assert.match(await bot.jawab("0800", "angka"), /belum bisa dihubungi/);
  // 429: pesan ramah untuk penanya; ringkasan Senin batal (tidak dikirim, tidak ditandai) lalu dicoba lagi
  const sibuk = buatBot({ rumah, tanya: klienWorker({ url: "https://uji.test", rahasia: "s", fetch: async () => new Response("", { status: 429 }) }) });
  assert.match(await sibuk.jawab("0800", "angka"), /Terlalu banyak/);
  writeFileSync(join(rumah, "nomor.json"), '["0800"]'); writeFileSync(join(rumah, "langganan.json"), '["62800"]'); rmSync(join(rumah, "ringkasan.json"), { force: true });
  const kirim = [], senin = Date.parse("2026-12-28T02:00:00Z"), k = async (n, x) => kirim.push(x);
  await assert.rejects(() => sibuk.kirimRingkasan(k, senin), /429/);
  assert.equal(kirim.length, 0);
  assert.equal(await buatBot({ rumah, tanya: async () => "isi" }).kirimRingkasan(k, senin), 1);
});

test("pengingat acara: gateway memanggil /api/wa/pengingat dan mengirim tiap baris sekali; nomor tak sah dilewati", async () => {
  const jalur = [], terkirim = [];
  const tanya = klienWorker({ url: "https://uji.test", rahasia: "s", fetch: async (u, o) => { jalur.push([new URL(u).pathname, o.headers.authorization]);
    return Response.json({ baris: [{ nomor: "6281200000001", teks: "Besok: Acara karangan" }, { nomor: "abc", teks: "x" }, { nomor: "6281200000002", teks: "" }] }); } });
  const bot = buatBot({ rumah: mkdtempSync(join(tmpdir(), "wa-ingat-")), tanya });
  assert.equal(await bot.kirimPengingatAcara(async (n, teks) => { terkirim.push([n, teks]); }), 1);
  assert.deepEqual(jalur, [["/api/wa/pengingat", "Bearer s"]]);
  assert.deepEqual(terkirim, [["6281200000001", "Besok: Acara karangan"]]);
  // bot tanpa klien Worker (uji lama) tidak melempar
  assert.equal(await buatBot({ rumah: mkdtempSync(join(tmpdir(), "wa-ingat-")), tanya: async () => "x" }).kirimPengingatAcara(async () => {}), 0);
});
