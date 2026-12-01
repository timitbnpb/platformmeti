// G45-604: kalender.ics memuat tenggat konsultasi TERBIT (fitur 84) lewat worker.fetch utuh + D1 LOKAL nyata. Draf dan arsip tidak masuk, token lama tetap sah,
// token dicabut atau akun nonaktif ditolak (D19), tanpa sesi 401, butir lonceng tenggat pada sisa 14, 7, 3, 1 hanya bagi pengikut.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../../src/worker.js";
import { buatEnv, minta } from "../_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, panggil } from "../fixture/gelombang4.mjs";
import { ringkasanMingguan } from "../../src/ikuti.js";
import { sisipTenggat, eventTenggat, lipat } from "../../src/kalender_ics.js";

const ICS = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//METI//UJI//ID\r\nBEGIN:VEVENT\r\nUID:statis-1@meti\r\nDTSTAMP:20261107T000000Z\r\nDTSTART;VALUE=DATE:20261201\r\nDTEND;VALUE=DATE:20261202\r\nSUMMARY:Acara statis\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
const ASSETS = { fetch: async (req) => (new URL(req.url).pathname === "/kalender.ics" ? new Response(ICS, { headers: { "content-type": "text/calendar; charset=utf-8" } }) : new Response("x", { status: 404 })) };
let E, tutup, P;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const hari = (d) => new Date(Date.now() + 7 * 3600e3 + d * 86400e3).toISOString().slice(0, 10);
const dok = (id, status, tenggat, judul = "Dokumen " + id) => q("INSERT INTO kons_dokumen (id, judul, jenis, instansi, tenggat, status, bentuk) VALUES (?, ?, 'ruu', 'Kementerian Fiktif', ?, ?, 'butir')", id, judul, tenggat, status).run();
const ambil = (jalur, cookie) => worker.fetch(minta(jalur, { cookie, ip: "198.51.100.9" }), E, { waitUntil() {} });
const tautan = async (cookie) => new URL((await panggil(E, cookie, "/api/kalender/tautan")).json.url);

before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS, ICS_RAHASIA: "rahasia-uji-ics" } })); P = await semuaPeran(E);
  await dok("kons-terbit", "terbit", hari(7), "Revisi RUU, EBT; (usulan) baru");
  await dok("kons-draf", "draf", hari(8)); await dok("kons-arsip", "arsip", hari(9)); await dok("kons-tanpa", "terbit", null);
});
after(async () => { await tutup?.(); });

test("tanpa sesi dan tanpa token: 401", async () => assert.equal((await ambil("/kalender.ics")).status, 401));

test("dengan sesi: berkas statis tetap utuh + tenggat konsultasi terbit; draf, arsip, tanpa tenggat tidak masuk", async () => {
  const r = await ambil("/kalender.ics", P.anggota.cookie);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("cache-control"), /no-store/);
  const t = await r.text();
  assert.ok(t.includes("UID:statis-1@meti"), "acara statis tetap ada");
  assert.ok(t.includes("UID:kons-kons-terbit@meti"));
  assert.ok(!t.includes("kons-draf") && !t.includes("kons-arsip") && !t.includes("kons-tanpa"));
  assert.ok(t.includes(`DTSTART;VALUE=DATE:${hari(7).replaceAll("-", "")}`));
  assert.ok(t.includes("SUMMARY:Tenggat masukan: Revisi RUU\\, EBT\\; (usulan) baru"), "karakter khusus di-escape (RFC 5545)");
  assert.ok(t.trimEnd().endsWith("END:VCALENDAR") && t.split("END:VCALENDAR").length === 2, "satu VCALENDAR");
  assert.equal(t.split("BEGIN:VEVENT").length, t.split("END:VEVENT").length, "VEVENT seimbang");
});

test("token ics: sah mendapat tenggat; token lama (versi 0) tetap sah; dicabut = 401; akun nonaktif = 401 (D19)", async () => {
  const u = await tautan(P.kurator.cookie);
  const sah = await ambil("/kalender.ics" + u.search);
  assert.equal(sah.status, 200);
  assert.ok((await sah.text()).includes("UID:kons-kons-terbit@meti"));
  // token format lama (versi 0): id.hmac, dihitung ulang dengan kunci yang sama lewat rute yang ada saat versi masih 0
  assert.equal(await (await q("SELECT COUNT(*) AS n FROM akun_ics WHERE akun_id = ?", P.kurator.id).first()).n, 0, "belum pernah dicabut = versi 0 = format lama");
  assert.match(u.searchParams.get("t"), /^\d+\.[0-9a-f]{64}$/);
  assert.equal((await ambil("/kalender.ics?t=" + u.searchParams.get("t").slice(0, -1) + "0")).status, 401, "token palsu");
  // dicabut
  await panggil(E, P.kurator.cookie, "/api/kalender/tautan/cabut", { metode: "POST", badan: {} });
  assert.equal((await ambil("/kalender.ics" + u.search)).status, 401, "tautan lama mati sesudah dicabut");
  // nonaktif
  const lain = await buatAkun(E, "anggota"), ck = await buatSesi(E, lain), ul = await tautan(ck);
  assert.equal((await ambil("/kalender.ics" + ul.search)).status, 200);
  await q("UPDATE akun SET status = 'nonaktif' WHERE id = ?", lain.id).run();
  assert.equal((await ambil("/kalender.ics" + ul.search)).status, 401, "akun nonaktif");
  assert.equal((await ambil("/kalender.ics", ck)).status, 401, "sesi akun nonaktif");
});

test("penyisipan murni: tanpa dokumen tidak berubah; pemisah baris mengikuti berkas; lipat 75 oktet", () => {
  assert.equal(sisipTenggat(ICS, [], "https://x.test"), ICS);
  const lf = ICS.replaceAll("\r\n", "\n");
  const out = sisipTenggat(lf, [{ id: "a", judul: "J", instansi: null, tenggat: "2026-12-31", sumber_url: null, waktu: 1700000000 }], "https://x.test");
  assert.ok(!out.includes("\r"), "berkas LF tetap LF");
  assert.ok(out.includes("DTEND;VALUE=DATE:20270101"), "akhir eksklusif lintas tahun");
  assert.ok(out.includes("URL:https://x.test/kebijakan"));
  const panjang = eventTenggat({ id: "b", judul: "Judul sangat panjang ".repeat(8), instansi: "I", tenggat: "2026-12-31", sumber_url: "http://tidak-https.test", waktu: 1700000000 }, "https://x.test");
  for (const baris of panjang.split("\r\n")) assert.ok(new TextEncoder().encode(baris).length <= 75, baris.length + " " + baris);
  assert.ok(panjang.includes("URL:https://x.test/kebijakan"), "sumber bukan https diganti tautan situs");
  assert.equal(lipat("pendek"), "pendek");
});

test("butir lonceng tenggat: hanya pengikut dan hanya pada sisa 14, 7, 3, 1", async () => {
  const pengikut = await buatAkun(E, "anggota"), bukan = await buatAkun(E, "anggota");
  await dok("kons-lonceng", "terbit", "2027-01-31");
  await q("INSERT INTO ikuti (akun_id, jenis, ref) VALUES (?, 'regulasi', 'kons:kons-lonceng')", pengikut.id).run();
  await q("INSERT INTO ikuti (akun_id, jenis, ref) VALUES (?, 'regulasi', 'kons:kons-draf')", pengikut.id).run(); // draf diikuti tidak menghasilkan butir
  const akhir = Date.parse("2027-01-31T23:59:00+07:00");
  const butir = async (akun, sisa, selisihMs = 60e3) => (await ringkasanMingguan(E, akun, akhir - sisa * 86400e3 + selisihMs)).item.filter((x) => x.tipe === "tenggat");
  for (const n of [14, 7, 3, 1]) {
    const b = await butir(pengikut, n);
    assert.equal(b.length, 1, "sisa " + n);
    assert.deepEqual([b[0].ref, b[0].sisa, b[0].tenggat], ["kons:kons-lonceng", n, "2027-01-31"]);
    assert.ok(b[0].waktu <= Math.floor((akhir - n * 86400e3 + 60e3) / 1000), "waktu butir = awal hari sisa itu");
  }
  for (const n of [15, 13, 10, 8, 6, 5, 4, 2]) assert.equal((await butir(pengikut, n)).length, 0, "sisa " + n + " tanpa butir");
  assert.equal((await butir(pengikut, 0)).length, 0, "tepat tenggat");
  assert.equal((await butir(bukan, 7)).length, 0, "bukan pengikut");
});
