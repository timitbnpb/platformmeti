// G45-1302: GET /api/beranda/saya (fitur 91) pada worker.fetch utuh + D1 LOKAL nyata. Tujuh peran, tiap respons hanya kunci modulnya, anggota tidak menerima hitungan antrean admin,
// angka sama dengan SQL manual, anggaran waktu dengan 2.000 baris KTA.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, buatAkun, buatKta, buatPendaftaran, panggil } from "../fixture/gelombang4.mjs";
import { BERANDA_KUNCI } from "../../src/hak.js";

let E, tutup, P;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const U = "/api/beranda/saya";
const j = (c) => panggil(E, c, U);
const tgl = (d) => new Date(Date.now() + 7 * 3600e3 + d * 86400e3).toISOString().slice(0, 10);

before(async () => {
  ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E);
  await buatKta(E, P.anggota, { berlaku_sampai: tgl(100) });
  await q("INSERT INTO kons_dokumen (id, judul, jenis, instansi, tenggat, status, bentuk) VALUES ('kd-dekat', 'Dokumen dekat', 'ruu', 'Kementerian Fiktif', ?, 'terbit', 'butir')", tgl(5)).run();
  await q("INSERT INTO kons_dokumen (id, judul, jenis, instansi, tenggat, status, bentuk) VALUES ('kd-jauh', 'Dokumen jauh', 'ruu', 'Kementerian Fiktif', ?, 'terbit', 'butir')", tgl(90)).run();
  await q("INSERT INTO kons_dokumen (id, judul, jenis, instansi, tenggat, status, bentuk) VALUES ('kd-draf', 'Dokumen draf', 'ruu', 'Kementerian Fiktif', ?, 'draf', 'butir')", tgl(3)).run();
  await buatPendaftaran(E, { status: "menunggu" }); await buatPendaftaran(E, { status: "menunggu" });
  await q("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan) VALUES ('organisasi', 'meti', 'situs', 'https://a.id', 'pindah')").run();
  await q("INSERT INTO wilayah_ajuan (akun_id, kode_prov, jenis, isi, bukti_url) VALUES (?, '31', 'sekretariat', '{}', 'https://x.example/b')", P.anggota.id).run();
  await q("INSERT INTO wilayah_ajuan (akun_id, kode_prov, jenis, isi, bukti_url) VALUES (?, '32', 'sekretariat', '{}', 'https://x.example/b')", P.anggota.id).run();
});
after(async () => { await tutup?.(); });

test("tanpa sesi 401 (D19)", async () => assert.equal((await j(null)).status, 401));

test("tujuh peran: tiap respons hanya memuat kunci modul perannya", async () => {
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"]) {
    const r = await j(P[peran].cookie);
    assert.equal(r.status, 200, peran);
    assert.deepEqual(Object.keys(r.json).sort(), [...BERANDA_KUNCI[peran]].filter((k) => k !== "antrean" || peran !== "anggota").sort(), peran);
    assert.equal(r.json.peran, peran);
  }
});

test("anggota tidak menerima hitungan antrean admin atau statistik; antrean dibatasi per peran", async () => {
  const a = (await j(P.anggota.cookie)).json;
  assert.ok(!("antrean" in a) && !("statistik" in a));
  const teks = JSON.stringify(a);
  for (const bocor of ["pendaftar", "koreksi", "klub", "portal", "ajuan_wilayah"]) assert.ok(!teks.includes(bocor), bocor);
  assert.deepEqual(Object.keys((await j(P.kurator.cookie)).json.antrean), ["koreksi"]);
  assert.deepEqual(Object.keys((await j(P.pengurus.cookie)).json.antrean).sort(), ["naskah", "pendaftar", "perkenalan"]);
  assert.deepEqual(Object.keys((await j(P.wilayah.cookie)).json.antrean), ["ajuan_wilayah"]);
  assert.deepEqual(Object.keys((await j(P.admin.cookie)).json.antrean).sort(), ["klub", "koreksi", "naskah", "pendaftar", "perkenalan", "portal"]);
});

test("angka sama dengan SQL manual: pendaftar, koreksi, ajuan provinsi wilayah (hanya provinsinya), KTA dan tenggat anggota", async () => {
  const man = async (s, ...b) => (await q(s, ...b).first()).n;
  const adm = (await j(P.admin.cookie)).json;
  assert.equal(adm.antrean.pendaftar, await man("SELECT COUNT(*) AS n FROM pendaftaran WHERE status = 'menunggu'"));
  assert.equal(adm.antrean.pendaftar, 2);
  assert.equal(adm.antrean.koreksi, 1);
  assert.equal((await j(P.wilayah.cookie)).json.antrean.ajuan_wilayah, 1, "wilayah 31 hanya melihat ajuan provinsinya");
  const a = (await j(P.anggota.cookie)).json;
  assert.deepEqual([a.kta.status, a.kta.jenis], ["aktif", "individu"]);
  const lama = (await q("SELECT berlaku_sampai FROM kta WHERE akun_id = ?", P.anggota.id).first()).berlaku_sampai;
  await q("UPDATE kta SET berlaku_sampai = '2020-12-31' WHERE akun_id = ?", P.anggota.id).run();
  assert.equal((await j(P.anggota.cookie)).json.kta.status, "kedaluwarsa", "kartu lewat tanggal tidak boleh tampil aktif");
  await q("UPDATE kta SET berlaku_sampai = ? WHERE akun_id = ?", lama, P.anggota.id).run();
  assert.deepEqual(a.tenggat.map((x) => x.id), ["kd-dekat"], "hanya terbit dan dalam 14 hari");
  assert.equal(a.tenggat[0].kelas, "dekat");
});

test("perkenalan masuk dan organisasi hanya milik akun sendiri", async () => {
  const t = P.pengurus;
  await q("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan, target_akun) VALUES (?, 'orang', 'o_fx', 'Fiktif', 'riset', 'Pesan perkenalan uji yang cukup panjang.', ?)", P.anggota.id, t.id).run();
  await q("UPDATE perkenalan SET status = 'ditinjau', diputus_oleh = ? WHERE target_akun = ?", P.admin.id, t.id).run();
  await q("UPDATE perkenalan SET status = 'menunggu_target' WHERE target_akun = ?", t.id).run();
  assert.equal((await j(t.cookie)).json.perkenalan_masuk, 1);
  assert.equal((await j(P.anggota.cookie)).json.perkenalan_masuk, 0);
  await q("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES ('org-beranda', ?, 'pemilik')", P.kurator.id).run();
  assert.deepEqual((await j(P.kurator.cookie)).json.org.map((x) => x.organisasi_id), ["org-beranda"]);
  assert.deepEqual((await j(P.anggota.cookie)).json.org, []);
});

test("statistik ringkas: sel kecil ditekan (satu KTA aktif < 5), tanpa nama", async () => {
  const s = (await j(P.admin.cookie)).json.statistik;
  assert.equal(s.aktif, null);
});

test("anggaran: dengan 2.000 baris KTA beranda admin tetap cepat dan terkendali", async () => {
  for (let i = 0; i < 2000; i++) await buatKta(E, null, { berlaku_sampai: tgl(100) });
  const t0 = performance.now();
  const r = await j(P.admin.cookie);
  const ms = performance.now() - t0;
  assert.equal(r.status, 200);
  assert.equal(r.json.statistik.aktif, 2001);
  assert.ok(ms < 1000, `beranda admin ${ms.toFixed(0)} ms (D1 lokal, gelombang sekali jalan)`);
});
