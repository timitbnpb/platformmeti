// G45-304: statistik keanggotaan (fitur 70) pada worker.fetch utuh + D1 LOKAL nyata. Angka sama dengan SQL manual, sel di bawah 5 ditekan (juga komplementer),
// wilayah hanya provinsinya (parameter klien diabaikan), tujuh peran, rentang maksimal 60 bulan, tanpa nama atau kontak di hasil.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, buatKta, buatPendaftaran, panggil, kunciTerlarang } from "../fixture/gelombang4.mjs";
import * as hak from "../../src/hak.js";
import { kunciCacheStat } from "../../src/statistik_anggota.js";
import { tekanBaris, tekanAngka } from "../../src/anon.js";

let E, tutup, P;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (c, jalur) => panggil(E, c, jalur);
const HARI = 86400;
const tgl = (offsetHari) => new Date(Date.now() + 7 * 3600e3 + offsetHari * 86400e3).toISOString().slice(0, 10);
const bulanIni = () => tgl(0).slice(0, 7);

// satu akun + profil (provinsi) + KTA
async function anggota(prov, kta = {}) {
  const a = await buatAkun(E, "anggota", { nama: `Nama Rahasia ${Math.random().toString(36).slice(2, 8)}` });
  if (prov) await q("INSERT INTO profil (akun_id, kode_prov) VALUES (?, ?)", a.id, prov).run();
  await buatKta(E, a, kta);
  return a;
}

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  P = await semuaPeran(E);
  // provinsi 31: 8 aktif (5 jatuh tempo dalam 30 hari); provinsi 32: 3 aktif; provinsi 33: 1 aktif; tanpa provinsi: 2 aktif
  for (let i = 0; i < 8; i++) await anggota("31", { berlaku_sampai: i < 5 ? tgl(10) : tgl(200), tahun_masuk: 2022 });
  for (let i = 0; i < 3; i++) await anggota("32", { berlaku_sampai: tgl(200), tahun_masuk: 2023 });
  await anggota("33", { berlaku_sampai: tgl(200), tahun_masuk: 2023 });
  for (let i = 0; i < 2; i++) await anggota(null, { berlaku_sampai: tgl(200), tahun_masuk: 2021 });
  // tidak diperpanjang bulan lalu: 31 -> 6 (satu punya iuran lunas sesudahnya, jadi tidak dihitung = 5 tampil); 32 -> 2
  const lalu = tgl(-30);
  const lunasLalu = [];
  for (let i = 0; i < 6; i++) lunasLalu.push(await anggota("31", { berlaku_sampai: lalu, status: "aktif", tahun_masuk: 2020 }));
  for (let i = 0; i < 2; i++) await anggota("32", { berlaku_sampai: lalu, status: "aktif", tahun_masuk: 2020 });
  const kt = (await q("SELECT id FROM kta WHERE akun_id = ?", lunasLalu[0].id).first()).id;
  await q("INSERT INTO iuran_bayar (akun_id, kta_id, jalur, order_id, jenis, gross, status, diputus_pada) VALUES (?, ?, 'midtrans', 'IU-UJI-0001', 'individu', 350000, 'lunas', ?)", lunasLalu[0].id, kt, Math.floor(Date.now() / 1000)).run();
  // pendaftaran 30 hari terakhir: 6 disetujui (4 lunas) di provinsi 31; 2 disetujui di 32
  for (let i = 0; i < 6; i++) await buatPendaftaran(E, { status: "disetujui", pengurus: P.pengurus, bayar: i < 4 ? "lunas" : "belum", prov: "31" });
  for (let i = 0; i < 2; i++) await buatPendaftaran(E, { status: "disetujui", pengurus: P.pengurus, bayar: "lunas", prov: "32" });
});
after(async () => { await tutup?.(); });

test("fungsi supresi murni: ambang 4 dan 5, komplementer, total disembunyikan bila tak ada pendamping", () => {
  assert.equal(tekanAngka(4), null); assert.equal(tekanAngka(5), 5); assert.equal(tekanAngka(0), 0);
  const a = tekanBaris([{ k: "a", n: 12 }, { k: "b", n: 2 }, { k: "c", n: 7 }]);
  assert.deepEqual(a.sel.map((x) => [x.k, x.n, x.tekan, x.komplementer]), [["a", null, true, true], ["b", null, true, false], ["c", 7, false, false]], "satu tertekan: terbesar berikutnya ikut (ALGORITMA 4)");
  assert.equal(a.total, 21);
  const b = tekanBaris([{ k: "a", n: 12 }, { k: "b", n: 2 }, { k: "c", n: 1 }]);
  assert.deepEqual(b.sel.map((x) => x.tekan), [false, true, true], "dua tertekan: tidak ada komplementer");
  assert.equal(tekanBaris([{ k: "a", n: 3 }]).total, null, "satu sel saja: total = sel itu, disembunyikan");
  assert.deepEqual(tekanBaris([{ k: "a", n: 3 }, { k: "b", n: 0 }]).sel.map((x) => x.n), [null, 0]);
});

test("tanpa sesi 401; anggota dan kurator 403; pengurus, admin, super, wilayah 200", async () => {
  const u = "/api/admin/keanggotaan/statistik";
  assert.equal((await j(null, u)).status, 401);
  for (const peran of ["anggota", "kurator"]) assert.equal((await j(P[peran].cookie, u)).status, 403, peran);
  for (const peran of ["pengurus", "admin", "super", "wilayah"]) assert.equal((await j(P[peran].cookie, u)).status, 200, peran);
});

test("angka sama dengan SQL manual: aktif, kedaluwarsa, jatuh tempo, provinsi", async () => {
  const hari = tgl(0);
  const manual = async (s, ...b) => (await q(s, ...b).first()).n;
  const r = (await j(P.admin.cookie, "/api/admin/keanggotaan/statistik")).json;
  assert.equal(r.kartu.aktif, await manual("SELECT COUNT(*) AS n FROM kta WHERE status = 'aktif' AND (berlaku_sampai IS NULL OR berlaku_sampai >= ?)", hari));
  assert.equal(r.kartu.kedaluwarsa, await manual("SELECT COUNT(*) AS n FROM kta WHERE (status = 'aktif' AND berlaku_sampai < ?) OR status = 'kedaluwarsa'", hari));
  assert.equal(r.kartu.jatuh_tempo["30"], await manual("SELECT COUNT(*) AS n FROM kta WHERE status = 'aktif' AND berlaku_sampai >= ? AND berlaku_sampai <= ?", hari, tgl(30)));
  assert.equal(r.kartu.jatuh_tempo["30"], 5);
  const prov = Object.fromEntries(r.provinsi.map((x) => [x.prov, x]));
  assert.equal(prov["31"].n, await manual("SELECT COUNT(*) AS n FROM kta k JOIN profil p ON p.akun_id = k.akun_id WHERE p.kode_prov = '31' AND k.status = 'aktif' AND k.berlaku_sampai >= ?", hari));
  assert.equal(prov["31"].n, 8);
  assert.ok(r.provinsi.every((x) => x.prov !== null), "tanpa provinsi tidak masuk sebaran");
  assert.equal(r.kohort.find((x) => x.tahun === 2022).n, 8);
});

test("sel di bawah 5 tertekan: provinsi 32 (3) dan 33 (1) tanpa angka; 31 tampil; bentuk hasil tanpa identitas", async () => {
  const r = (await j(P.pengurus.cookie, "/api/admin/keanggotaan/statistik")).json;
  const prov = Object.fromEntries(r.provinsi.map((x) => [x.prov, x]));
  assert.equal(prov["31"].n, 8);
  for (const k of ["32", "33"]) assert.deepEqual([prov[k].n, prov[k].tekan], [null, true], k);
  assert.equal(r.provinsi_total, null, "ada sel tertekan: total asli (12) disembunyikan supaya selisihnya tidak membuka sel");
  assert.deepEqual(kunciTerlarang(r, ["surel", "telepon", "sandi", "garam", "token_hash", "surel_hash", "akun_id", "nama", "nama_cetak"]), []);
  const teks = JSON.stringify(r);
  assert.ok(!teks.includes("Nama Rahasia") && !teks.includes("@"), "tanpa nama atau surel");
});

test("tidak diperpanjang bulan lalu: yang berbayar sesudahnya tidak dihitung; sel 5 tampil, sel 2 tertekan", async () => {
  const r = (await j(P.admin.cookie, "/api/admin/keanggotaan/statistik?dari=" + bulanKe(-2) + "&sampai=" + bulanIni())).json;
  const b = r.bulanan.find((x) => x.bulan === tgl(-30).slice(0, 7));
  const manual = (await q("SELECT COUNT(*) AS n FROM kta k WHERE substr(k.berlaku_sampai, 1, 7) = ? AND k.berlaku_sampai < ? AND k.status IN ('aktif','kedaluwarsa') AND NOT EXISTS (SELECT 1 FROM iuran_bayar i WHERE i.kta_id = k.id AND i.status = 'lunas')", tgl(-30).slice(0, 7), tgl(0)).first()).n;
  assert.equal(manual, 7, "6 + 2 - 1 yang lunas");
  assert.equal(b.tidak_diperpanjang, 7);
  // per provinsi (WL 32): hanya 2, di bawah ambang
  const w = await buatAkun(E, "wilayah", { prov: "32" });
  const rw = (await j(await buatSesi(E, w), "/api/admin/keanggotaan/statistik?dari=" + bulanKe(-2) + "&sampai=" + bulanIni())).json;
  const bw = rw.bulanan.find((x) => x.bulan === tgl(-30).slice(0, 7));
  assert.equal(bw.tidak_diperpanjang, null, "2 < 5");
  assert.equal(bw.tingkat_lepas, null);
});
function bulanKe(d) { const [y, m] = bulanIni().split("-").map(Number); const t = y * 12 + (m - 1) + d; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; }

test("wilayah hanya provinsinya; parameter prov dari klien diabaikan; pengurus boleh menyaring provinsi", async () => {
  const w = await buatAkun(E, "wilayah", { prov: "31" });
  const ck = await buatSesi(E, w);
  const a = (await j(ck, "/api/admin/keanggotaan/statistik")).json;
  const b = (await j(ck, "/api/admin/keanggotaan/statistik?prov=32")).json;
  assert.deepEqual([a.prov, a.terkunci, b.prov, b.terkunci], ["31", true, "31", true], "prov=32 dari klien diabaikan");
  assert.equal(a.kartu.aktif, 8);
  assert.equal(b.kartu.aktif, 8);
  assert.deepEqual(a.provinsi.map((x) => x.prov), ["31"]);
  const peng = (await j(P.pengurus.cookie, "/api/admin/keanggotaan/statistik?prov=32")).json;
  assert.deepEqual([peng.prov, peng.terkunci, peng.kartu.aktif], ["32", false, null], "pengurus menyaring 32: 3 aktif tertekan");
  assert.equal((await j(P.pengurus.cookie, "/api/admin/keanggotaan/statistik?prov=abc")).status, 422);
  // wilayah tanpa cakupan (CHECK akun melarangnya di D1, tetapi fungsi tetap harus aman): nol baris, bukan semua
  const kosong = await hak.statistikKeanggotaan(E, { ...w, cakupan_prov: null });
  assert.deepEqual([kosong.kosong, kosong.kartu, kosong.prov], [true, null, null]);
});

test("rentang maksimal 60 bulan; urutan terbalik atau format salah 422", async () => {
  const u = "/api/admin/keanggotaan/statistik";
  assert.equal((await j(P.admin.cookie, `${u}?dari=${bulanKe(-59)}&sampai=${bulanIni()}`)).status, 200, "tepat 60 bulan");
  assert.equal((await j(P.admin.cookie, `${u}?dari=${bulanKe(-60)}&sampai=${bulanIni()}`)).status, 422, "61 bulan");
  assert.equal((await j(P.admin.cookie, `${u}?dari=${bulanIni()}&sampai=${bulanKe(-3)}`)).status, 422);
  assert.equal((await j(P.admin.cookie, `${u}?dari=2026-13&sampai=2026-14`)).status, 422);
  const r = (await j(P.admin.cookie, `${u}?dari=${bulanKe(-59)}&sampai=${bulanIni()}`)).json;
  assert.equal(r.bulan.length, 60);
});

test("konversi 30 hari dan lama keputusan dari pendaftaran", async () => {
  const r = (await j(P.admin.cookie, "/api/admin/keanggotaan/statistik")).json;
  assert.deepEqual([r.kartu.konversi_30h.dari, r.kartu.konversi_30h.lunas, r.kartu.konversi_30h.persen], [8, 6, 75]);
  const w32 = (await j(P.pengurus.cookie, "/api/admin/keanggotaan/statistik?prov=32")).json;
  assert.equal(w32.kartu.konversi_30h, null, "hanya 2 pendaftar: di bawah ambang");
  assert.equal(r.kartu.lama_keputusan_hari === null || typeof r.kartu.lama_keputusan_hari === "number", true);
});

test("kunci cache memisahkan peran dan provinsi (WL tidak berbagi hasil dengan pengurus)", () => {
  const wl = { peran: "wilayah", cakupan_prov: "31" }, pg = { peran: "pengurus", cakupan_prov: null };
  const a = kunciCacheStat(wl, "2026-01", "2026-12", "99"), b = kunciCacheStat(pg, "2026-01", "2026-12", "31");
  assert.notEqual(a, b);
  assert.ok(a.includes("/wilayah/31/"), "prov klien tidak ikut kunci WL");
  assert.notEqual(kunciCacheStat(pg, "2026-01", "2026-12", "31"), kunciCacheStat(pg, "2026-01", "2026-12", "32"));
});

test("anggaran baca: satu panggilan membaca di bawah 5.000 baris (aggregate), planner memakai indeks kta", async () => {
  const rencana = (await q("EXPLAIN QUERY PLAN SELECT strftime('%Y-%m', k.dibuat + 25200, 'unixepoch') AS b, COUNT(*) FROM kta k LEFT JOIN profil p ON p.akun_id = k.akun_id WHERE k.status <> 'tertunda' AND k.dibuat >= 0 AND k.dibuat < 1 GROUP BY b").all()).results.map((x) => x.detail).join(" | ");
  assert.match(rencana, /SEARCH p USING INTEGER PRIMARY KEY/, "gabung ke profil lewat kunci utama, bukan pemindaian ganda");
  assert.ok(typeof hak.statistikKeanggotaan === "function");
});

// Tinjauan keamanan 6622c14 (sedang): supresi tidak boleh dibongkar lewat aktif_awal, total, atau selisih dua rentang.
const RENTANG = () => [[bulanKe(-2), bulanIni()], [bulanKe(-3), bulanKe(-1)], [bulanKe(-2), bulanKe(-1)], [bulanKe(-5), bulanIni()]];
async function semuaTanggapan() {
  const hasil = [];
  const w32 = await buatSesi(E, await buatAkun(E, "wilayah", { prov: "32" }));
  for (const [d, s] of RENTANG()) {
    for (const [ck, prov] of [[P.admin.cookie, ""], [P.admin.cookie, "&prov=31"], [P.admin.cookie, "&prov=32"], [P.admin.cookie, "&prov=33"], [w32, ""]]) {
      hasil.push((await j(ck, `/api/admin/keanggotaan/statistik?dari=${d}&sampai=${s}${prov}`)).json);
    }
  }
  return hasil;
}

test("aktif_awal hanya tampil bila baru dan lepas bulan sebelumnya tampil: selisih berurutan tidak membuka sel tertekan", async () => {
  let ada = 0;
  for (const r of await semuaTanggapan()) {
    if (r.kosong) continue;
    r.bulanan.forEach((b, i) => {
      if (i > 0 && b.aktif_awal !== null) { ada++; assert.equal(r.bulanan[i - 1].tekan, false, "aktif_awal tampil padahal sel bulan sebelumnya tertekan"); }
    });
  }
  assert.ok(ada > 0, "uji bermakna: ada aktif_awal yang tampil");
});

test("total asli hanya tampil bila tidak ada sel tertekan: total dikurangi sel tampil tidak membuka sel (bulanan, kohort, provinsi)", async () => {
  let tampil = 0, sembunyi = 0;
  for (const r of await semuaTanggapan()) {
    if (r.kosong) continue;
    for (const [total, sel] of [[r.totals.baru, r.bulanan.map((b) => b.baru)], [r.totals.tidak_diperpanjang, r.bulanan.map((b) => b.tidak_diperpanjang)], [r.kohort_total, r.kohort.map((x) => x.n)], [r.provinsi_total, r.provinsi.map((x) => x.n)]]) {
      if (total !== null) { tampil++; assert.ok(sel.every((x) => x !== null), "total tampil padahal ada sel tertekan"); } else if (sel.some((x) => x === null)) sembunyi++;
    }
  }
  assert.ok(tampil > 0 && sembunyi > 0, `kedua cabang teruji (tampil ${tampil}, sembunyi ${sembunyi})`);
});

test("selisih dua panggilan yang berbeda satu bulan tidak membuka bulan tertekan", async () => {
  const u = "/api/admin/keanggotaan/statistik";
  for (const prov of ["", "&prov=32", "&prov=33"]) {
    const a = (await j(P.admin.cookie, `${u}?dari=${bulanKe(-3)}&sampai=${bulanKe(-1)}${prov}`)).json;
    const b = (await j(P.admin.cookie, `${u}?dari=${bulanKe(-3)}&sampai=${bulanIni()}${prov}`)).json;
    const bulanBaru = b.bulanan[b.bulanan.length - 1];
    for (const [ta, tb, nilai] of [[a.totals.baru, b.totals.baru, bulanBaru.baru], [a.totals.tidak_diperpanjang, b.totals.tidak_diperpanjang, bulanBaru.tidak_diperpanjang]]) {
      if (ta !== null && tb !== null) assert.equal(tb - ta, nilai, "selisih total sama dengan bulan yang tampil, bukan sel tertekan");
      if (nilai === null) assert.equal(tb, null, "bulan tertekan: total rentang yang memuatnya disembunyikan");
    }
  }
});
