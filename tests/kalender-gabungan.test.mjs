// Kalender gabungan: aturan murni (bentrok, tanpa ganda, batas kewajiban) dan rute GET /api/kalender-gabungan di D1 lokal nyata. Data karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { panggil, semuaPeran } from "./fixture/gelombang4.mjs";
import { batasKewajiban, tandaiBentrok, tanpaGanda } from "../public/inti/unit.js";

const b = (id, mulai, lain = {}) => ({ id, judul: id, mulai, selesai: mulai, unit: null, kegiatan: true, besar: false, ...lain });

test("bentrok: beda unit sehari, atau dua besar dalam tujuh hari", () => {
  const r = tandaiBentrok([b("a", "2027-01-04", { unit: "esg" }), b("c", "2027-01-04", { unit: "data" }), b("d", "2027-01-04", { unit: "data", kegiatan: false }),
    b("e", "2027-02-01", { besar: true, unit: "esg" }), b("f", "2027-02-08", { besar: true, unit: "esg" }), b("g", "2027-02-16", { besar: true })]);
  assert.deepEqual(r.map((x) => x.bentrok), [["c"], ["a"], [], ["f"], ["e"], []]);
  assert.deepEqual(tandaiBentrok([b("a", "2027-01-04", { unit: "esg" }), b("c", "2027-01-04", { unit: "esg" })])[0].bentrok, []);
});
test("tanpa ganda: judul dan hari sama jadi satu, unit dilengkapi", () => {
  const r = tanpaGanda([b("a", "2027-01-04", { judul: "Rapat Uji!" }), b("c", "2027-01-04", { judul: "rapat uji", unit: "data" }), b("d", "2027-01-05", { judul: "rapat uji" })]);
  assert.deepEqual(r.map((x) => [x.id, x.unit]), [["a", "data"], ["d", null]]);
});
test("batas kewajiban: berulang, dan siklus yang sudah dijadwalkan atau dipenuhi hilang", () => {
  const tahunan = { aturan: { tiap: "tahun", bulan: 3, hari: 1 } };
  assert.deepEqual(batasKewajiban(tahunan, "2027-01-01", "2028-12-31"), ["2027-03-01", "2028-03-01"]);
  assert.deepEqual(batasKewajiban({ ...tahunan, selesai: "2027-02-10" }, "2027-01-01", "2028-12-31"), ["2028-03-01"]);
  assert.deepEqual(batasKewajiban({ aturan: { tiap: "triwulan", lewat_hari: 30 } }, "2027-01-01", "2027-12-31"), ["2027-01-30", "2027-04-30", "2027-07-30", "2027-10-30"]);
  assert.deepEqual(batasKewajiban({ aturan: { batas: "2028-05-01" } }, "2027-01-01", "2027-12-31"), []);
});

let E, tutup, P;
const KALENDER = { baris: [{ id: "kd_karangan", tanggal: "2027-03-02", judul: "Acara luar karangan", jenis: "seminar" }] };
before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS: { fetch: async () => Response.json(KALENDER) } } }));
  P = await semuaPeran(E);
  const q = (s, ...v) => E.DB.prepare(s).bind(...v).run(), adm = P.admin.id;
  await q("INSERT INTO agenda_kegiatan (ref, judul, tanggal, jenis, oleh) VALUES ('k-1', 'Kegiatan karangan', '2027-03-02', 'rapat', ?)", adm);
  const pk = (await q("INSERT INTO pokja (nama, uraian, bidang, dibuat_oleh) VALUES ('Pokja karangan', 'Uraian karangan', 'umum', ?)", adm)).meta.last_row_id;
  await q("INSERT INTO pokja_anggota (pokja_id, akun_id, status) VALUES (?, ?, 'aktif')", pk, P.anggota.id);
  await q("INSERT INTO pokja_rapat (pokja_id, tanggal, hadir, isi, penulis) VALUES (?, '2027-03-09', 'hadir karangan', 'isi notulen karangan', ?)", pk, adm);
  await q("INSERT INTO proker (unit, judul, mulai, status) VALUES ('data', 'Program sah karangan', '2027-04-01', 'disahkan'), ('data', 'Program usulan karangan', '2027-04-02', 'usulan')");
  await q("INSERT INTO kewajiban (kode, judul, aturan, tanggal) VALUES ('pleno', 'Pleno karangan', '{\"tiap\":\"tahun\"}', '2027-03-02')");
});
after(async () => { await tutup?.(); });
const ambil = async (siapa, q = "") => (await panggil(E, siapa.cookie, "/api/kalender-gabungan?dari=2027-01-01&sampai=2027-12-31" + q)).json;

test("satu bentuk butir, akses dihormati, bentrok ditandai", async () => {
  const semua = await ambil(P.admin);
  assert.deepEqual(semua.belum_aktif, []);
  assert.deepEqual(Object.keys(semua.butir[0]).sort(), ["akses", "bentrok", "besar", "id", "jenis", "judul", "mulai", "selesai", "sumber", "tautan", "unit"]);
  const judul = async (siapa) => (await ambil(siapa)).butir.map((x) => x.judul);
  assert.deepEqual(await judul(P.kurator), ["Acara luar karangan", "Kegiatan karangan", "Program sah karangan"]);
  assert.ok((await judul(P.anggota)).includes("Rapat Pokja karangan"), "anggota pokja melihat rapatnya");
  assert.ok((await judul(P.pengurus)).includes("Pleno karangan"));
  assert.ok((await judul(P.pengurus)).includes("Program usulan karangan"));
  const keg = semua.butir.find((x) => x.judul === "Kegiatan karangan"), pleno = semua.butir.find((x) => x.judul === "Pleno karangan");
  assert.deepEqual(keg.bentrok, [pleno.id]);
  assert.deepEqual(semua.butir.find((x) => x.judul === "Acara luar karangan").bentrok, [], "acara luar tidak dihitung");
  assert.deepEqual((await ambil(P.admin, "&unit=data&jenis=program")).butir.map((x) => x.unit), ["data", "data"]);
});
test("tamu 401, parameter salah 422", async () => {
  assert.equal((await panggil(E, null, "/api/kalender-gabungan")).status, 401);
  assert.equal((await panggil(E, P.anggota.cookie, "/api/kalender-gabungan?dari=2027-02-30")).status, 422);
  assert.equal((await panggil(E, P.anggota.cookie, "/api/kalender-gabungan?unit=entah")).status, 422);
  assert.equal((await panggil(E, P.anggota.cookie, "/api/kalender-gabungan")).status, 200);
});
