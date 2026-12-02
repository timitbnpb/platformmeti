// G45-1104: klub pembeli hijau (fitur 80) pada worker.fetch utuh + D1 LOKAL nyata. Sel di bawah 3 tidak muncul, selisih total tidak membuka sel,
// nama hanya bila tampil_nama, bukan anggota klub ditolak, tujuh peran, gabung hanya pengelola organisasi.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, buatKlaimSetuju, panggil } from "../fixture/gelombang4.mjs";

let E, tutup, P;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (c, m, u, badan) => panggil(E, c, u, { metode: m, badan });
const AGR = "/api/klub/agregat";
const orang = {}; // org -> { akun, cookie }

// pembeli: akun anggota organisasi (org_anggota) dengan satu permintaan_hijau disetujui di sel (prov, tahun)
async function beli(org, prov, tahun, mwh) {
  const a = await buatAkun(E, "anggota");
  await q("INSERT OR IGNORE INTO org_atur (organisasi_id, kategori, kursi) VALUES (?, 'utama', 20)", org).run();
  await q("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES (?, ?, 'anggota')", org, a.id).run();
  await q("INSERT INTO permintaan_hijau (akun_id, perusahaan, prov, mwh_tahun, tahun_mulai, status, diputus_pada, diputus_oleh) VALUES (?, 'PT Fiktif', ?, ?, ?, 'disetujui', unixepoch(), ?)", a.id, prov, mwh, tahun, P.admin.id).run();
}
async function buatOrg(org) {
  const a = await buatAkun(E, "anggota");
  await buatKlaimSetuju(E, a, org, P.admin);
  orang[org] = { akun: a, cookie: await buatSesi(E, a) };
}
const gabung = (org, extra = {}) => j(orang[org].cookie, "POST", "/api/klub/gabung", { organisasi_id: org, tampil_nama: false, setuju: true, ...extra });
const idKlub = async (org) => (await q("SELECT id FROM klub_anggota WHERE organisasi_id = ? AND status IN ('menunggu','aktif') ORDER BY id DESC", org).first()).id;
const setujui = async (org) => j(P.admin.cookie, "POST", `/api/admin/klub/${await idKlub(org)}/setujui`, {});
const agregat = async (c) => (await j(c, "GET", AGR)).json;
const sel = (r, prov, tahun) => r.sel.find((x) => x.prov === prov && x.tahun_mulai === tahun);

before(async () => {
  ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E);
  for (const o of ["org_a", "org_b", "org_c", "org_d"]) await buatOrg(o);
});
after(async () => { await tutup?.(); });

test("tanpa sesi 401; gabung oleh bukan pengelola organisasi 403; persetujuan syarat wajib; badan asing 422", async () => {
  assert.equal((await j(null, "GET", "/api/klub/saya")).status, 401);
  assert.equal((await j(null, "POST", "/api/klub/gabung", {})).status, 401);
  assert.equal((await j(P.anggota.cookie, "POST", "/api/klub/gabung", { organisasi_id: "org_a", tampil_nama: false, setuju: true })).status, 403, "bukan pengelola org_a");
  assert.equal((await j(orang.org_a.cookie, "POST", "/api/klub/gabung", { organisasi_id: "org_b", tampil_nama: false, setuju: true })).status, 403, "pemilik org lain");
  assert.equal((await gabung("org_a", { setuju: false })).status, 422);
  assert.equal((await gabung("org_a", { tampil_nama: "ya" })).status, 422);
  assert.equal((await gabung("org_a", { akun_id: 1 })).status, 422);
  assert.equal((await q("SELECT COUNT(*) n FROM klub_anggota").first()).n, 0, "semua penolakan tidak menulis");
});

test("alur gabung: menunggu, ganda 409, admin setujui, agregat baru terbuka sesudah aktif", async () => {
  assert.equal((await gabung("org_a", { tampil_nama: true })).status, 201);
  assert.equal((await gabung("org_a")).status, 409, "ganda");
  assert.equal((await j(orang.org_a.cookie, "GET", AGR)).status, 403, "menunggu belum anggota klub");
  const s = (await j(orang.org_a.cookie, "GET", "/api/klub/saya")).json;
  assert.equal(s.baris[0].status, "menunggu"); assert.ok(!JSON.stringify(s).includes("akun_id"));
  assert.equal((await setujui("org_a")).status, 200);
  assert.equal((await setujui("org_a")).status, 409, "bukan menunggu lagi");
  assert.equal((await j(orang.org_a.cookie, "GET", AGR)).status, 200);
  for (const o of ["org_b", "org_c"]) { assert.equal((await gabung(o)).status, 201); assert.equal((await setujui(o)).status, 200); }
  assert.equal((await gabung("org_d")).status, 201, "org_d tetap menunggu");
});

test("tujuh peran: antrean dan putusan hanya admin dan super; agregat hanya anggota klub aktif, admin, super", async () => {
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah"]) {
    assert.equal((await j(P[peran].cookie, "GET", "/api/admin/klub")).status, 403, peran);
    assert.equal((await j(P[peran].cookie, "POST", "/api/admin/klub/1/setujui", {})).status, 403, peran);
    assert.equal((await j(P[peran].cookie, "GET", AGR)).status, 403, peran + " bukan anggota klub");
    assert.equal((await j(P[peran].cookie, "GET", "/api/klub/saya")).status, 200, peran);
  }
  assert.equal((await j(orang.org_d.cookie, "GET", AGR)).status, 403, "org_d masih menunggu");
  for (const peran of ["admin", "super"]) { assert.equal((await j(P[peran].cookie, "GET", "/api/admin/klub")).status, 200); assert.equal((await j(P[peran].cookie, "GET", AGR)).status, 200); }
  const a = (await j(P.admin.cookie, "GET", "/api/admin/klub?status=menunggu")).json.baris;
  assert.deepEqual(a.map((x) => x.organisasi_id), ["org_d"]); assert.ok(!JSON.stringify(a).includes("akun_id") && !JSON.stringify(a).includes("@"));
  assert.equal((await j(P.admin.cookie, "GET", "/api/admin/klub?status=lain")).status, 422);
});

test("sel di bawah 3 tidak muncul; pembeli org menunggu tidak dihitung; nama hanya bila tampil_nama", async () => {
  await beli("org_a", "31", 2027, 1000); await beli("org_b", "31", 2027, 2000); await beli("org_c", "31", 2027, 4000);   // 3 pembeli: tampil
  await beli("org_a", "32", 2027, 500);                                                                                 // 1 pembeli
  await beli("org_a", "33", 2028, 300); await beli("org_b", "33", 2028, 200);                                           // 2 pembeli
  await beli("org_d", "31", 2027, 99999);                                                                               // org menunggu: tidak dihitung
  const r = await agregat(orang.org_a.cookie);
  assert.equal(r.k, 3);
  assert.deepEqual(sel(r, "31", 2027), { prov: "31", tahun_mulai: 2027, pembeli: 3, mwh_tahun: 7000, tekan: false });
  for (const [p, t] of [["32", 2027], ["33", 2028]]) assert.deepEqual(sel(r, p, t), { prov: p, tahun_mulai: t, pembeli: null, mwh_tahun: null, tekan: true });
  assert.deepEqual(r.anggota, ["org_a"], "hanya org_a yang tampil_nama");
  const teks = JSON.stringify(r);
  for (const bocor of ["akun_id", "PT Fiktif", "@", "org_d", "99999", "\"mwh_tahun\":500", "\"mwh_tahun\":300", "\"mwh_tahun\":200"]) assert.ok(!teks.includes(bocor), bocor);
});

test("selisih total tidak membuka sel: total dikurangi sel tampil bukan nilai satu sel tertekan; sel kecil tunggal menekan pendampingnya", async () => {
  const r = await agregat(P.admin.cookie);
  const tampil = r.sel.filter((x) => !x.tekan).reduce((a, x) => a + x.mwh_tahun, 0);
  assert.ok(r.total, "dua sel tertekan: total aman tampil");
  const selisih = r.total.mwh_tahun - tampil;
  assert.equal(selisih, 500 + 300 + 200, "selisih = jumlah dua sel tertekan (bukan satu)");
  assert.ok(![500, 300, 200].includes(selisih), "tidak membuka satu sel");
  // hanya SATU sel kecil (32,2027): pendamping tampil terbesar ikut ditekan
  await q("UPDATE permintaan_hijau SET status = 'ditarik' WHERE prov = '33'").run();
  const r2 = await agregat(P.admin.cookie);
  assert.equal(r2.sel.filter((x) => x.tekan).length, 2, "satu sel kecil + satu pendamping komplementer");
  assert.equal(sel(r2, "31", 2027).tekan, true, "pendamping komplementer = sel tampil terbesar");
  // satu sel saja dan kecil: total disembunyikan
  await q("UPDATE permintaan_hijau SET status = 'ditarik' WHERE prov = '31'").run();
  const r3 = await agregat(P.admin.cookie);
  assert.equal(r3.sel.length, 1); assert.equal(r3.sel[0].tekan, true); assert.equal(r3.total, null);
});

test("keluar mengurangi anggota klub; admin cabut; tolak butuh alasan; tidak dapat mengeluarkan org lain", async () => {
  assert.equal((await j(orang.org_a.cookie, "POST", "/api/klub/keluar", { organisasi_id: "org_b" })).status, 403);
  assert.equal((await j(orang.org_c.cookie, "POST", "/api/klub/keluar", { organisasi_id: "org_c" })).status, 200);
  assert.equal((await j(orang.org_c.cookie, "POST", "/api/klub/keluar", { organisasi_id: "org_c" })).status, 404, "tidak ada baris hidup");
  assert.equal((await j(orang.org_c.cookie, "GET", AGR)).status, 403, "sudah bukan anggota klub");
  assert.equal((await j(P.admin.cookie, "POST", `/api/admin/klub/${await idKlub("org_d")}/tolak`, {})).status, 422, "alasan wajib");
  assert.equal((await j(P.admin.cookie, "POST", `/api/admin/klub/${await idKlub("org_d")}/tolak`, { alasan: "belum memenuhi syarat" })).status, 200);
  assert.equal((await j(orang.org_d.cookie, "GET", "/api/klub/saya")).json.baris[0].alasan, "belum memenuhi syarat");
  assert.equal((await j(P.super.cookie, "POST", `/api/admin/klub/${await idKlub("org_b")}/cabut`, { alasan: "melanggar syarat" })).status, 200);
  assert.equal((await q("SELECT status FROM klub_anggota WHERE organisasi_id = 'org_b' ORDER BY id DESC").first()).status, "keluar");
  const jej = (await q("SELECT COUNT(*) n FROM jejak WHERE tabel = 'klub_anggota'").first()).n;
  assert.ok(jej >= 7, "tiap tulis tercatat di jejak: " + jej);
});

test("izin tampil_nama ditarik: gabung ulang tanpa tampil_nama, nama hilang pada permintaan berikutnya", async () => {
  assert.deepEqual((await agregat(orang.org_a.cookie)).anggota, ["org_a"]);
  await j(orang.org_a.cookie, "POST", "/api/klub/keluar", { organisasi_id: "org_a" });
  assert.equal((await gabung("org_a", { tampil_nama: false })).status, 201);
  assert.equal((await setujui("org_a")).status, 200);
  assert.deepEqual((await agregat(orang.org_a.cookie)).anggota, []);
});
