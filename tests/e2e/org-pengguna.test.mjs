// G45-105: rute akun perusahaan multi-pengguna (fitur 65) pada worker.fetch utuh + D1 LOKAL nyata. Tujuh peran izin dan DITOLAK, alur undang/terima/kursi/eskalasi/pemilik terakhir,
// regresi hak organisasi lama (anggota hasil undangan mengajukan dana lewat rute lama, yang dicabut tidak), jejak tanpa token, respons tanpa surel.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, buatKta, buatKlaimSetuju, panggil, kunciTerlarang } from "../fixture/gelombang4.mjs";
import { sha } from "../../src/util.js";

let E, tutup, P, pemilik, ck;
const ORG = "org-uji-65";
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (m, jalur, c, badan) => panggil(E, c, jalur, { metode: m, badan });

async function orangBaru(nama) { const a = await buatAkun(E, "anggota", { nama }); return { ...a, cookie: await buatSesi(E, a) }; }
const idKeanggotaan = async (akunId, org = ORG) => (await q("SELECT id FROM org_anggota WHERE organisasi_id = ? AND akun_id = ? AND status IN ('aktif','tertahan')", org, akunId).first())?.id;
const dana = (c, proyek, org) => j("POST", `/api/proyek/${proyek}/dana`, c, { organisasi_id: org, jumlah: 1000000, mata_uang: "IDR", jenis: "hibah", uraian: "Kebutuhan dana uji organisasi" });

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  P = await semuaPeran(E);
  pemilik = await orangBaru("Pemilik Uji");
  await buatKlaimSetuju(E, pemilik, ORG, P.admin);
  await buatKta(E, pemilik, { jenis: "utama" });
  ck = (await q("SELECT COUNT(*) AS n FROM org_anggota WHERE organisasi_id = ? AND peran_org = 'pemilik'", ORG).first()).n;
});
after(async () => { await tutup?.(); });

test("klaim setuju otomatis menjadi tepat satu pemilik", () => assert.equal(ck, 1));

test("admin menyetujui klaim lewat rute portal: pemohon jadi pemilik; yang ditolak tidak", async () => {
  const a = await orangBaru("Pengklaim Setuju"), b = await orangBaru("Pengklaim Tolak");
  const k1 = await j("POST", "/api/portal/klaim", a.cookie, { organisasi_id: "org-klaim-baru" });
  const k2 = await j("POST", "/api/portal/klaim", b.cookie, { organisasi_id: "org-klaim-tolak" });
  assert.equal(k1.status, 201, k1.teks);
  assert.equal((await j("POST", `/api/admin/portal/klaim/${k1.json.id}`, P.admin.cookie, { aksi: "setuju" })).status, 200);
  assert.equal((await j("POST", `/api/admin/portal/klaim/${k2.json.id}`, P.admin.cookie, { aksi: "tolak", catatan: "belum cukup bukti" })).status, 200);
  assert.deepEqual((await j("GET", "/api/org/saya", a.cookie)).json.organisasi.map((o) => [o.organisasi_id, o.peran_org]), [["org-klaim-baru", "pemilik"]]);
  assert.deepEqual((await j("GET", "/api/org/saya", b.cookie)).json.organisasi, []);
});

test("tanpa sesi: semua rute organisasi 401 (D19)", async () => {
  for (const [m, u] of [["GET", "/api/org/saya"], ["GET", `/api/org/${ORG}/pengguna`], ["POST", `/api/org/${ORG}/undangan`], ["DELETE", `/api/org/${ORG}/undangan/1`], ["POST", "/api/org/undangan/terima"],
    ["PATCH", `/api/org/${ORG}/pengguna/1`], ["DELETE", `/api/org/${ORG}/pengguna/1`], ["POST", `/api/org/${ORG}/pemilik`], ["GET", "/api/admin/org"], ["PUT", `/api/admin/org/${ORG}/atur`]]) {
    assert.equal((await j(m, u, null, m === "GET" ? undefined : {})).status, 401, m + " " + u);
  }
});

test("rute admin: hanya admin dan super; peran lain 403 tanpa mengubah D1", async () => {
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah"]) {
    assert.equal((await j("GET", "/api/admin/org", P[peran].cookie)).status, 403, peran);
    assert.equal((await j("PUT", `/api/admin/org/${ORG}/atur`, P[peran].cookie, { kategori: "utama" })).status, 403, peran);
  }
  assert.equal((await q("SELECT COUNT(*) AS n FROM org_atur WHERE organisasi_id = ?", ORG).first()).n, 0, "ditolak = tak ada baris");
  for (const peran of ["admin", "super"]) assert.equal((await j("GET", "/api/admin/org", P[peran].cookie)).status, 200, peran);
  assert.equal((await j("PUT", `/api/admin/org/${ORG}/atur`, P.admin.cookie, { kategori: "bukan-kategori" })).status, 422);
});

test("tim: pemilik lengkap, admin dan super lengkap, peran lain bukan anggota 403 (bukan 404)", async () => {
  const r = await j("GET", `/api/org/${ORG}/pengguna`, pemilik.cookie);
  assert.equal(r.status, 200);
  assert.equal(r.json.lengkap, true);
  assert.equal(r.json.peran_saya, "pemilik");
  assert.equal(r.json.pengguna.length, 1);
  assert.deepEqual(kunciTerlarang(r.json, [...["surel", "telepon", "sandi", "garam", "token_hash", "surel_hash", "akun_id"]]), []);
  for (const peran of ["admin", "super"]) assert.equal((await j("GET", `/api/org/${ORG}/pengguna`, P[peran].cookie)).json.lengkap, true, peran);
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah"]) assert.equal((await j("GET", `/api/org/${ORG}/pengguna`, P[peran].cookie)).status, 403, peran);
  assert.equal((await j("GET", "/api/org/saya", pemilik.cookie)).json.organisasi[0].organisasi_id, ORG);
  assert.deepEqual((await j("GET", "/api/org/saya", P.anggota.cookie)).json.organisasi, []);
});

test("undang oleh bukan anggota organisasi 403 untuk semua peran, tanpa baris", async () => {
  for (const peran of ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"]) {
    const r = await j("POST", `/api/org/${ORG}/undangan`, P[peran].cookie, { surel: "x@example.org", peran: "anggota" });
    assert.equal(r.status, 403, peran);
  }
  assert.equal((await q("SELECT COUNT(*) AS n FROM org_undangan").first()).n, 0);
});

test("kursi bawaan 1: pemilik tidak bisa mengundang; admin mengisi kategori, kursi naik", async () => {
  const penuh = await j("POST", `/api/org/${ORG}/undangan`, pemilik.cookie, { surel: "orang@example.org", peran: "pengelola" });
  assert.equal(penuh.status, 409);
  assert.equal(penuh.json.kode, "kuota_penuh");
  const a = await j("PUT", `/api/admin/org/${ORG}/atur`, P.admin.cookie, { kategori: "usaha_kecil" });
  assert.deepEqual([a.status, a.json.kursi], [200, 5]);
  const l = await j("GET", `/api/org/${ORG}/pengguna`, pemilik.cookie);
  assert.deepEqual([l.json.kursi.efektif, l.json.kursi.terpakai, l.json.kursi.kategori], [5, 1, "usaha_kecil"]);
  const jj = (await q("SELECT aksi, tabel, ke FROM jejak WHERE tabel = 'org_atur'").all()).results;
  assert.equal(jj.length, 1);
});

test("undang, salin tautan, terima: hanya hash di D1, respons tanpa surel, token tidak di jejak", async () => {
  const tamuUndang = await orangBaru("Pengelola Uji");
  const u = await j("POST", `/api/org/${ORG}/undangan`, pemilik.cookie, { surel: tamuUndang.surel.toUpperCase(), peran: "pengelola" });
  assert.equal(u.status, 201);
  assert.match(u.json.token, /^[0-9a-f]{64}$/);
  assert.ok(u.json.tautan.includes("#undangan=" + u.json.token), "token di fragmen, bukan di jalur atau query");
  const baris = await q("SELECT * FROM org_undangan WHERE id = ?", u.json.id).first();
  assert.equal(baris.token_hash, await sha(u.json.token));
  assert.equal(baris.surel_hash, await sha(tamuUndang.surel.toLowerCase()));
  assert.ok(!JSON.stringify(baris).includes(tamuUndang.surel) && !JSON.stringify(baris).includes(u.json.token), "tidak ada surel mentah atau token mentah di D1");
  // akun lain (surel beda) ditolak netral
  const lain = await orangBaru("Penyusup");
  assert.equal((await j("POST", "/api/org/undangan/terima", lain.cookie, { token: u.json.token })).status, 404);
  assert.equal((await q("SELECT status FROM org_undangan WHERE id = ?", u.json.id).first()).status, "terbuka", "tetap terbuka");
  assert.equal((await j("POST", "/api/org/undangan/terima", P.anggota.cookie, { token: "a".repeat(64) })).status, 404, "token tak dikenal netral");
  assert.equal((await j("POST", "/api/org/undangan/terima", tamuUndang.cookie, { token: "pendek" })).status, 422);
  // yang diundang menerima
  const t = await j("POST", "/api/org/undangan/terima", tamuUndang.cookie, { token: u.json.token });
  assert.deepEqual([t.status, t.json.peran_org], [200, "pengelola"]);
  assert.equal((await j("POST", "/api/org/undangan/terima", tamuUndang.cookie, { token: u.json.token })).status, 404, "sekali pakai");
  // jejak: tindakan tercatat, tanpa token dan tanpa hash
  const jejak = (await q("SELECT aksi, tabel, dari, ke FROM jejak WHERE tabel IN ('org_undangan','org_anggota')").all()).results;
  assert.ok(jejak.some((x) => x.tabel === "org_undangan" && x.aksi === "tambah") && jejak.some((x) => x.tabel === "org_anggota" && x.aksi === "gabung"));
  const gabung = JSON.stringify(jejak);
  assert.ok(!gabung.includes(u.json.token) && !gabung.includes(baris.token_hash) && !gabung.includes(baris.surel_hash) && !gabung.includes("@"), "jejak bersih");
  globalThis.__pengelola = tamuUndang;
});

test("regresi hak lama: anggota hasil undangan (pengelola) mengajukan dana lewat rute lama; bukan anggota tidak", async () => {
  const pg = globalThis.__pengelola;
  const luar = await orangBaru("Orang Luar");
  assert.equal((await dana(luar.cookie, "proyek-uji-1", ORG)).status, 403, "bukan anggota organisasi");
  const ok = await dana(pg.cookie, "proyek-uji-1", ORG);
  assert.equal(ok.status, 201, ok.teks);
  const o = await j("GET", "/api/kiriman/saya", pg.cookie);
  assert.ok(o.status === 200 && o.json.klaim.includes(ORG), "rute lama melihat organisasi hasil undangan");
});

test("peran anggota tidak mendapat hak organisasi (hanya pemilik dan pengelola)", async () => {
  const biasa = await orangBaru("Anggota Biasa");
  const u = await j("POST", `/api/org/${ORG}/undangan`, pemilik.cookie, { surel: biasa.surel, peran: "anggota" });
  assert.equal((await j("POST", "/api/org/undangan/terima", biasa.cookie, { token: u.json.token })).status, 200);
  assert.equal((await dana(biasa.cookie, "proyek-uji-2", ORG)).status, 403, "anggota biasa tidak mengajukan atas nama organisasi");
  const daftar = await j("GET", `/api/org/${ORG}/pengguna`, biasa.cookie);
  assert.equal(daftar.status, 200);
  assert.equal(daftar.json.lengkap, false);
  // Kontrak layar 6d (sisa audit): id keanggotaan hanya pada baris diri sendiri (tombol Keluar); baris lain tetap hanya nama.
  assert.ok(daftar.json.pengguna.every((x) => Object.keys(x).every((k) => (x.saya ? ["id", "nama", "saya"] : ["nama", "saya"]).includes(k))), "anggota hanya melihat nama");
  assert.equal(daftar.json.pengguna.find((x) => x.saya)?.id, await idKeanggotaan(biasa.id), "id diri sendiri");
  assert.deepEqual(daftar.json.undangan, []);
  globalThis.__biasa = biasa;
});

test("eskalasi ditolak: pengelola tidak mengundang pengelola, tidak mengubah peran, tidak mencabut pemilik atau pengelola lain; mencabut anggota boleh", async () => {
  const pg = globalThis.__pengelola, biasa = globalThis.__biasa;
  const idPemilik = await idKeanggotaan(pemilik.id), idBiasa = await idKeanggotaan(biasa.id), idPg = await idKeanggotaan(pg.id);
  assert.equal((await j("POST", `/api/org/${ORG}/undangan`, pg.cookie, { surel: "n@example.org", peran: "pengelola" })).status, 403);
  assert.equal((await j("PATCH", `/api/org/${ORG}/pengguna/${idBiasa}`, pg.cookie, { peran: "pengelola" })).status, 403);
  assert.equal((await j("DELETE", `/api/org/${ORG}/pengguna/${idPemilik}`, pg.cookie)).status, 403);
  assert.equal((await j("POST", `/api/org/${ORG}/pemilik`, pg.cookie, { id: idBiasa })).status, 403);
  assert.equal((await q("SELECT peran_org FROM org_anggota WHERE id = ?", idBiasa).first()).peran_org, "anggota", "tidak berubah");
  assert.equal((await j("POST", `/api/org/${ORG}/undangan`, pg.cookie, { surel: "n@example.org", peran: "anggota" })).status, 201, "pengelola boleh mengundang anggota");
  // pengelola lain
  const pg2 = await orangBaru("Pengelola Dua");
  await j("PATCH", `/api/org/${ORG}/pengguna/${idBiasa}`, pemilik.cookie, { peran: "pengelola" }); // pemilik menaikkan
  assert.equal((await j("DELETE", `/api/org/${ORG}/pengguna/${idBiasa}`, pg.cookie)).status, 403, "pengelola tak mencabut pengelola lain");
  await j("PATCH", `/api/org/${ORG}/pengguna/${idBiasa}`, pemilik.cookie, { peran: "anggota" }); // kembali
  assert.equal((await j("DELETE", `/api/org/${ORG}/pengguna/${idBiasa}`, pg.cookie)).status, 200, "pengelola mencabut anggota");
  assert.equal((await q("SELECT status FROM org_anggota WHERE id = ?", idBiasa).first()).status, "dicabut");
  assert.ok(idPg && pg2);
});

test("yang dicabut kehilangan hak organisasi pada permintaan berikutnya", async () => {
  const pg = globalThis.__pengelola, idPg = await idKeanggotaan(pg.id);
  assert.equal((await dana(pg.cookie, "proyek-uji-3", ORG)).status, 201);
  assert.equal((await j("DELETE", `/api/org/${ORG}/pengguna/${idPg}`, pemilik.cookie)).status, 200);
  assert.equal((await dana(pg.cookie, "proyek-uji-4", ORG)).status, 403, "dicabut: ditolak");
  assert.equal((await j("GET", `/api/org/${ORG}/pengguna`, pg.cookie)).status, 403);
});

test("pemilik terakhir: tidak bisa keluar atau diturunkan; pindah kepemilikan lalu pemilik lama boleh keluar", async () => {
  const idPemilik = await idKeanggotaan(pemilik.id);
  const calon = await orangBaru("Calon Pemilik");
  const u = await j("POST", `/api/org/${ORG}/undangan`, pemilik.cookie, { surel: calon.surel, peran: "pengelola" });
  assert.equal((await j("POST", "/api/org/undangan/terima", calon.cookie, { token: u.json.token })).status, 200);
  assert.equal((await j("DELETE", `/api/org/${ORG}/pengguna/${idPemilik}`, pemilik.cookie)).status, 409, "pemilik terakhir tak bisa keluar");
  assert.equal((await j("PATCH", `/api/org/${ORG}/pengguna/${idPemilik}`, pemilik.cookie, { peran: "anggota" })).status, 409);
  assert.equal((await q("SELECT peran_org, status FROM org_anggota WHERE id = ?", idPemilik).first()).status, "aktif");
  const idCalon = await idKeanggotaan(calon.id);
  assert.equal((await j("POST", `/api/org/${ORG}/pemilik`, calon.cookie, { id: idPemilik })).status, 403, "calon belum pemilik");
  assert.equal((await j("POST", `/api/org/${ORG}/pemilik`, pemilik.cookie, { id: idCalon })).status, 200);
  assert.deepEqual((await q("SELECT peran_org FROM org_anggota WHERE id IN (?, ?) ORDER BY id", idPemilik, idCalon).all()).results.map((r) => r.peran_org), ["pengelola", "pemilik"]);
  assert.equal((await dana(pemilik.cookie, "proyek-uji-5", ORG)).status, 201, "pengelola (pemilik lama) masih punya hak organisasi");
  assert.equal((await j("DELETE", `/api/org/${ORG}/pengguna/${idPemilik}`, pemilik.cookie)).status, 200, "pemilik lama kini pengelola, boleh keluar");
  assert.equal((await q("SELECT status FROM org_anggota WHERE id = ?", idPemilik).first()).status, "keluar");
  assert.equal((await dana(pemilik.cookie, "proyek-uji-6", ORG)).status, 403, "keluar = hak organisasi hilang walau klaim lama masih 'setuju'");
  assert.equal((await j("GET", `/api/org/${ORG}/pengguna`, pemilik.cookie)).status, 403);
  assert.equal((await j("POST", `/api/org/${ORG}/undangan`, pemilik.cookie, { surel: "x@example.org", peran: "anggota" })).status, 403);
  // pemilik baru kini satu-satunya: tak bisa keluar
  assert.equal((await j("DELETE", `/api/org/${ORG}/pengguna/${idCalon}`, calon.cookie)).status, 409);
});

test("kursi penuh: undangan ditolak dan tempat undangan terbuka ikut dihitung; kursi turun menahan anggota terbaru", async () => {
  const pemilikBaru = (await q("SELECT a.id, a.surel FROM org_anggota o JOIN akun a ON a.id = o.akun_id WHERE o.organisasi_id = ? AND o.peran_org = 'pemilik' AND o.status = 'aktif'", ORG).first());
  const org2 = "org-kursi-65", ow = await orangBaru("Pemilik Dua");
  await buatKlaimSetuju(E, ow, org2, P.admin);
  await buatKta(E, ow, { jenis: "utama" });
  await j("PUT", `/api/admin/org/${org2}/atur`, P.admin.cookie, { kategori: "ngo" }); // kursi 2
  assert.equal((await j("POST", `/api/org/${org2}/undangan`, ow.cookie, { surel: "a1@example.org", peran: "anggota" })).status, 201);
  const penuh = await j("POST", `/api/org/${org2}/undangan`, ow.cookie, { surel: "a2@example.org", peran: "anggota" });
  assert.deepEqual([penuh.status, penuh.json.batas], [409, 2], "pemilik + satu undangan terbuka = penuh");
  // batalkan undangan membuka tempat
  const daftar = await j("GET", `/api/org/${org2}/pengguna`, ow.cookie);
  assert.equal(daftar.json.undangan.length, 1);
  assert.equal((await j("DELETE", `/api/org/${org2}/undangan/${daftar.json.undangan[0].id}`, ow.cookie)).status, 200);
  assert.equal((await j("POST", `/api/org/${org2}/undangan`, ow.cookie, { surel: "a2@example.org", peran: "anggota" })).status, 201);
  assert.ok(pemilikBaru);
});

test("kursi turun menahan anggota terbaru; kursi naik mengaktifkan lagi", async () => {
  const org4 = "org-tahan-65", ow = await orangBaru("Pemilik Tahan");
  await buatKlaimSetuju(E, ow, org4, P.admin);
  await buatKta(E, ow, { jenis: "utama" });
  await j("PUT", `/api/admin/org/${org4}/atur`, P.admin.cookie, { kategori: "usaha_kecil" }); // 5
  const lama = await orangBaru("Anggota Lama"), baru = await orangBaru("Anggota Baru");
  for (const a of [lama, baru]) {
    const u = await j("POST", `/api/org/${org4}/undangan`, ow.cookie, { surel: a.surel, peran: "anggota" });
    assert.equal((await j("POST", "/api/org/undangan/terima", a.cookie, { token: u.json.token })).status, 200);
  }
  await q("UPDATE org_anggota SET dibuat = dibuat - 1000 WHERE akun_id = ?", lama.id).run();
  assert.equal((await j("PUT", `/api/admin/org/${org4}/atur`, P.admin.cookie, { kategori: "ngo" })).json.kursi, 2); // 3 aktif -> 2 kursi
  const st = async (a) => (await q("SELECT status FROM org_anggota WHERE akun_id = ? AND organisasi_id = ?", a.id, org4).first()).status;
  assert.deepEqual([await st(lama), await st(baru)], ["aktif", "tertahan"], "yang terbaru ditahan");
  assert.equal((await j("GET", `/api/org/${org4}/pengguna`, baru.cookie)).status, 403, "tertahan: hak organisasi mati");
  await j("PUT", `/api/admin/org/${org4}/atur`, P.admin.cookie, { kategori: "usaha_kecil" });
  assert.equal(await st(baru), "aktif");
});

test("laju: undangan lebih dari 20 per jam per organisasi = 429", async () => {
  const org3 = "org-laju-65", ow = await orangBaru("Pemilik Laju");
  await buatKlaimSetuju(E, ow, org3, P.admin);
  let terakhir;
  for (let i = 0; i < 22; i++) terakhir = await j("POST", `/api/org/${org3}/undangan`, ow.cookie, { surel: `l${i}@example.org`, peran: "anggota" });
  assert.equal(terakhir.status, 429);
});

test("CSRF: tulis tanpa x-pb ditolak seperti rute lain", async () => {
  const { default: worker } = await import("../../src/worker.js");
  const { minta } = await import("../_bantu.mjs");
  const r = await worker.fetch(minta(`/api/org/${ORG}/undangan`, { metode: "POST", badan: {}, cookie: pemilik.cookie, header: { "x-pb": "" } }), E, { waitUntil() {} });
  assert.equal(r.status, 403);
});

test("sesi dicabut atau akun nonaktif: 401", async () => {
  const n = await orangBaru("Nonaktif");
  assert.equal((await j("GET", "/api/org/saya", n.cookie)).status, 200);
  await q("UPDATE akun SET status = 'nonaktif' WHERE id = ?", n.id).run();
  assert.equal((await j("GET", "/api/org/saya", n.cookie)).status, 401);
});
