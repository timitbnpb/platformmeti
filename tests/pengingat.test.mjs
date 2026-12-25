// Pengingat acara (0084, R-9, R-10) di D1 nyata lokal: jendela waktu, setuju, paling banyak sekali (juga cron bertumpuk), WhatsApp diklaim sekali, ICS bertoken.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import { semuaPeran } from "./fixture/gelombang4.mjs";
import worker from "../src/worker.js";
import { jalankanPengingatAcara, rentang } from "../src/pengingat.js";

let E, tutup, A;
before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { WA_RAHASIA: "rahasia-uji" } }));
  A = await semuaPeran(E);
});
after(async () => { await tutup?.(); });

const api = async (siapa, jalur, metode = "GET", badan, header) => {
  const r = await worker.fetch(minta(jalur, { metode, badan, header, cookie: siapa ? A[siapa].cookie : undefined }), E, { waitUntil() {} });
  return { status: r.status, j: (r.headers.get("content-type") || "").includes("json") ? await r.json() : await r.text() };
};
const semua = async (sql) => (await E.DB.prepare(sql).all()).results;
// mulai 10 Mei 2027 09.00 WIB
const MULAI = Date.parse("2027-05-10T02:00:00Z"), JAM = 3600e3, HARI = 24 * JAM;

test("h-7, h-1, 2 jam, dan batas jawab: sekali saja, hanya yang menjawab hadir", async () => {
  assert.equal((await api("admin", "/api/acara-ruang", "POST", { kode: "rapat-uji", nama: "Rapat karangan", templat: "rapat", mulai: "2027-05-10T09:00", batas_jawab: "2027-05-05", akses: "semua", status: "dikonfirmasi" })).status, 201);
  for (const [s, jawaban] of [["anggota", "hadir"], ["pengurus", "belum"], ["kurator", "tidak"]])
    assert.equal((await api("admin", "/api/acara-ruang/rapat-uji/isi/undangan", "POST", { kelompok: "pengurus", akun_id: A[s].id, jawaban })).status, 201);
  assert.equal((await api("anggota", "/api/pengingat", "PUT", { wa: true })).status, 422);
  assert.equal((await api("anggota", "/api/pengingat", "PUT", { wa: true, nomor_wa: "081200000000" })).status, 200);

  await jalankanPengingatAcara(E, MULAI - 30 * HARI);
  assert.equal((await semua("SELECT * FROM pengingat")).length, 0);
  await Promise.all([jalankanPengingatAcara(E, MULAI - 6 * HARI), jalankanPengingatAcara(E, MULAI - 6 * HARI)]);
  await jalankanPengingatAcara(E, MULAI - 6 * HARI);
  assert.deepEqual((await semua("SELECT akun_id, jenis, saluran FROM pengingat ORDER BY saluran")).map((x) => [x.akun_id, x.jenis, x.saluran]),
    [[A.anggota.id, "h7", "situs"], [A.pengurus.id, "jawab", "situs"], [A.anggota.id, "h7", "wa"]]); // 4 Mei: batas jawab 5 Mei
  assert.deepEqual((await semua("SELECT akun_id FROM pengingat WHERE jenis = 'jawab'")).map((x) => x.akun_id), [A.pengurus.id]);
  await jalankanPengingatAcara(E, MULAI - 20 * HARI);
  await jalankanPengingatAcara(E, MULAI - 12 * HARI);
  await jalankanPengingatAcara(E, MULAI - 3 * HARI);
  await jalankanPengingatAcara(E, MULAI - 20 * HARI / 24);
  await jalankanPengingatAcara(E, MULAI - JAM);
  await jalankanPengingatAcara(E, MULAI - JAM / 2);
  await jalankanPengingatAcara(E, MULAI + JAM);
  assert.deepEqual((await semua("SELECT jenis FROM pengingat WHERE saluran = 'situs' AND akun_id = " + A.anggota.id + " ORDER BY id")).map((x) => x.jenis), ["h7", "h1", "j2"]);
});

test("WhatsApp: hanya dengan rahasia bot, tiap baris keluar sekali; basi tidak dikirim", async () => {
  await E.DB.prepare("UPDATE pengingat SET kirim_pada = unixepoch() WHERE saluran = 'wa' AND jenis = 'h7'").run();
  assert.equal((await api(null, "/api/wa/pengingat", "POST", {})).status, 401);
  const h = { authorization: "Bearer rahasia-uji" };
  const a = await api(null, "/api/wa/pengingat", "POST", {}, h);
  assert.equal(a.status, 200, JSON.stringify(a.j));
  assert.deepEqual([a.j.baris.length, a.j.baris[0].nomor], [1, "6281200000000"]);
  assert.match(a.j.baris[0].teks, /Rapat karangan/);
  assert.equal((await api(null, "/api/wa/pengingat", "POST", {}, h)).j.baris.length, 0);
});

test("jadwal diubah: pengingat diulang; lonceng memuatnya; situs bisa dimatikan", async () => {
  assert.equal((await api("admin", "/api/acara-ruang/rapat-uji", "PUT", { mulai: "2027-06-10T09:00" })).status, 200);
  assert.equal((await semua("SELECT * FROM pengingat")).length, 0);
  await api("anggota", "/api/pengingat", "PUT", { situs: false, wa: false });
  await jalankanPengingatAcara(E, Date.parse("2027-06-09T02:00:00Z"));
  assert.equal((await semua("SELECT * FROM pengingat")).length, 0);
  await api("anggota", "/api/pengingat", "PUT", { situs: true });
  await jalankanPengingatAcara(E, Date.now()); // di luar jendela: tidak ada apa-apa
  await E.DB.prepare("INSERT INTO pengingat (akun_id, sumber_id, jenis, saluran, status, kirim_pada) SELECT ?, id, 'h1', 'situs', 'terkirim', unixepoch() FROM acara_ruang").bind(A.anggota.id).run();
  assert.ok((await api("anggota", "/api/pemberitahuan")).j.butir.some((b) => b.jenis === "acara_ingat" && b.tautan === "/acara/rapat-uji"));
  assert.equal((await api("anggota", "/api/pengingat")).j.kabar[0].kode, "rapat-uji");
});

test("cron tiap jam tidak menjalankan tugas harian", async () => {
  await E.DB.prepare("INSERT INTO sesi (id_hash, akun_id, dibuat, sampai) VALUES (?, ?, 0, 1)").bind("f".repeat(64), A.anggota.id).run();
  const jalan = async (cron) => { const t = []; await worker.scheduled({ cron }, E, { waitUntil: (p) => t.push(p) }); await Promise.all(t); return (await semua("SELECT * FROM sesi WHERE sampai = 1")).length; };
  assert.equal(await jalan("0 * * * *"), 1);
  assert.equal(await jalan("0 18 * * *"), 0);
});

test("langganan ICS: token sekali tampil, hanya hash tersimpan, ganti = mati; alarm, tanpa tautan rapat", async () => {
  await api("admin", "/api/acara-ruang/rapat-uji", "PUT", { tautan_daring: "https://rapat.example.org/rahasia" });
  const u = new URL((await api("anggota", "/api/pengingat/langganan", "POST", {})).j.url).pathname;
  assert.ok(u.startsWith("/api/pengingat/ics/"));
  const token = u.match(/([0-9a-f]{64})\.ics$/)[1];
  assert.equal(JSON.stringify(await semua("SELECT * FROM pengingat_atur")).includes(token), false);
  const r = await api(null, u);
  assert.equal(r.status, 200);
  assert.match(r.j, /TRIGGER:-PT2H/);
  assert.match(r.j, /DTSTART:20270610T020000Z/);
  assert.equal(r.j.includes("rapat.example.org"), false);
  const k = (await api("anggota", "/api/acara-ruang/rapat-uji/kalender")).j;
  assert.match(k.google, /^https:\/\/calendar\.google\.com\/.*20270610T020000Z/);
  assert.equal((await api("anggota", k.ics)).status, 200);
  await api("anggota", "/api/pengingat/langganan", "DELETE");
  assert.equal((await api(null, u)).status, 404);
  assert.deepEqual(rentang({ mulai: "2027-06-10", zona: "WIB" }), { harian: true, mulai: "20270610", selesai: "20270611" });
});
