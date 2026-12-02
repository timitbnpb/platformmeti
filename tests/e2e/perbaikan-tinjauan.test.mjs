// Perbaikan tinjauan keamanan 6622c14 (item 2, 3, 4, 7) pada worker.fetch utuh + D1 LOKAL nyata. Item 1 di statistik-anggota.test.mjs; item 5 dan 6 di perkenalan.test.mjs.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "../_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, buatKta, buatKlaimSetuju, buatNaskahSah, panggil } from "../fixture/gelombang4.mjs";

const ASSETS = { fetch: async () => new Response("tidak ada", { status: 404 }) };
let E, tutup, P, naskah;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (c, m, u, badan) => panggil(E, c, u, { metode: m, badan });
const jp = (peran, m, u, badan) => j(P[peran].cookie, m, u, badan);
async function orang(nama) { const a = await buatAkun(E, "anggota", { nama }); return { ...a, cookie: await buatSesi(E, a) }; }

before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { ASSETS } })); P = await semuaPeran(E);
  naskah = await buatNaskahSah(E, P.admin, P.pengurus, { jenis: "keputusan" });
});
after(async () => { await tutup?.(); });

// ---------- 2. orgPutus: putus ulang tidak menghidupkan pemilik yang dicabut ----------
test("putus 'setuju' ulang atas klaim lama tidak menghidupkan pemilik yang sudah dicabut", async () => {
  const a = await orang("Pengklaim Lama"), b = await orang("Pemilik Pengganti");
  const k = await j(a.cookie, "POST", "/api/portal/klaim", { organisasi_id: "org-putus-ulang" });
  assert.equal(k.status, 201, k.teks);
  assert.equal((await jp("admin", "POST", `/api/admin/portal/klaim/${k.json.id}`, { aksi: "setuju" })).status, 200);
  assert.equal((await q("SELECT status FROM org_anggota WHERE organisasi_id = 'org-putus-ulang' AND akun_id = ?", a.id).first()).status, "aktif");
  await q("INSERT INTO org_anggota (organisasi_id, akun_id, peran_org) VALUES ('org-putus-ulang', ?, 'pemilik')", b.id).run();
  await q("UPDATE org_anggota SET status = 'dicabut', selesai_pada = unixepoch() WHERE organisasi_id = 'org-putus-ulang' AND akun_id = ?", a.id).run();
  const jejakSebelum = (await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'org_klaim' AND baris_id = ?", String(k.json.id)).first()).n;
  await jp("admin", "POST", `/api/admin/portal/klaim/${k.json.id}`, { aksi: "setuju" }); // putus ulang
  const aktif = (await q("SELECT COUNT(*) AS n FROM org_anggota WHERE organisasi_id = 'org-putus-ulang' AND akun_id = ? AND status IN ('aktif','tertahan')", a.id).first()).n;
  assert.equal(aktif, 0, "pemilik yang dicabut tetap tidak aktif");
  assert.equal((await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'org_klaim' AND baris_id = ?", String(k.json.id)).first()).n, jejakSebelum, "putus ulang tidak menambah jejak");
});

// ---------- 3. sikap: pengesah bukan pembuat DAN bukan penyunting; stempel diubah ----------
const badan = (tambah = {}) => ({ isu: "lainnya", judul: "Sikap METI uji penyunting", pernyataan: "METI mendukung pengaturan yang jelas, terbuka, dan berbasis data untuk pengembangan energi terbarukan.", naskah_ref: naskah.ref, berlaku_dari: "2026-12-01", ...tambah });
const lihat = async (ref, peran = "pengurus") => (await jp(peran, "GET", `/api/sikap/${ref}`)).json;
const bagi = (ref, peran, diubah) => jp(peran, "POST", `/api/admin/sikap/${ref}/setujui`, { diubah });

test("pengesah yang pernah menyunting draf ditolak (fungsi 403 dan trigger); pembuat tetap ditolak", async () => {
  const ref = (await jp("admin", "POST", "/api/admin/sikap", badan())).json.ref;
  assert.equal((await jp("super", "PATCH", "/api/admin/sikap", { ref, ...badan({ judul: "Sikap METI uji disunting super" }) })).status, 200);
  assert.equal((await bagi(ref, "super", (await lihat(ref)).diubah)).status, 403, "penyunting tidak mengesahkan");
  assert.equal((await q("SELECT status FROM sikap_meti WHERE ref = ?", ref).first()).status, "draf");
  // trigger penjaga akhir, melewati fungsi
  await assert.rejects(() => q("UPDATE sikap_meti SET status = 'berlaku', disetujui_oleh = ?, disetujui_pada = unixepoch() WHERE ref = ?", P.super.id, ref).run(), undefined, "trigger 0051 menolak penyunting");
  assert.equal((await bagi(ref, "pengurus", (await lihat(ref)).diubah)).status, 200, "pengurus yang tidak menyunting boleh");
});

test("stempel diubah: draf disunting sesudah dilihat pengesah = 409; stempel wajib; stempel segar lolos", async () => {
  const ref = (await jp("admin", "POST", "/api/admin/sikap", badan({ judul: "Sikap METI uji stempel" }))).json.ref;
  const dilihat = (await lihat(ref)).diubah; // null: belum pernah disunting
  assert.equal(dilihat, null);
  assert.equal((await jp("admin", "PATCH", "/api/admin/sikap", { ref, ...badan({ judul: "Sikap METI uji stempel diganti" }) })).status, 200);
  assert.equal((await bagi(ref, "pengurus", dilihat)).status, 409, "stempel basi");
  assert.equal((await jp("pengurus", "POST", `/api/admin/sikap/${ref}/setujui`, {})).status, 422, "stempel wajib dikirim");
  assert.equal((await q("SELECT status FROM sikap_meti WHERE ref = ?", ref).first()).status, "draf");
  const segar = (await lihat(ref)).diubah;
  assert.ok(Number.isInteger(segar));
  // sunting dua kali dalam detik yang sama tetap menghasilkan stempel berbeda
  await jp("admin", "PATCH", "/api/admin/sikap", { ref, ...badan({ judul: "Sikap METI uji stempel lagi" }) });
  assert.notEqual((await lihat(ref)).diubah, segar);
  assert.equal((await bagi(ref, "pengurus", (await lihat(ref)).diubah)).status, 200);
});

// ---------- 4. sikapBaca: versi tidak membocorkan draf, naskah tak sah, atau yang dicabut ----------
test("versi non-staf hanya yang berlaku/diganti dan naskahnya sah; draf dan dicabut tersembunyi (kecuali riwayat)", async () => {
  const a = (await jp("admin", "POST", "/api/admin/sikap", badan({ judul: "Sikap METI versi satu" }))).json.ref;
  assert.equal((await bagi(a, "pengurus", null)).status, 200);
  const b = (await jp("admin", "POST", "/api/admin/sikap", badan({ judul: "Sikap METI versi dua draf", menggantikan_ref: a }))).json.ref;
  const refsAnggota = async (ref, qs = "") => (await j(P.anggota.cookie, "GET", `/api/sikap/${ref}${qs}`)).json.versi.map((v) => v.ref);
  assert.deepEqual(await refsAnggota(a), [a], "draf pengganti tidak bocor ke anggota");
  assert.deepEqual((await lihat(a)).versi.map((v) => v.ref).sort(), [a, b].sort(), "staf melihat draf");
  assert.equal((await bagi(b, "pengurus", (await lihat(b)).diubah)).status, 200);
  assert.deepEqual((await refsAnggota(a)).sort(), [a, b].sort(), "berlaku tampil");
  assert.equal((await jp("pengurus", "POST", `/api/admin/sikap/${b}/cabut`, { alasan: "dicabut karena uji" })).status, 200);
  assert.deepEqual(await refsAnggota(a), [a], "dicabut tersembunyi tanpa riwayat");
  assert.deepEqual((await refsAnggota(a, "?riwayat=1")).sort(), [a, b].sort(), "riwayat=1 memuat dicabut");
  // naskah ditarik: sikap pengganti hilang dari versi non-staf
  const n2 = await buatNaskahSah(E, P.admin, P.pengurus, { jenis: "kajian" });
  const c = (await jp("admin", "POST", "/api/admin/sikap", badan({ judul: "Sikap METI versi tiga", naskah_ref: n2.ref }))).json.ref;
  assert.equal((await bagi(c, "pengurus", null)).status, 200);
  await q("INSERT INTO naskah_catatan (naskah_id, versi, oleh, peran, jenis, isi) VALUES (?, 1, ?, 'admin', 'tarik', 'Ditarik untuk uji')", n2.id, P.admin.id).run();
  await q("UPDATE naskah SET status = 'ditarik' WHERE ref = ?", n2.ref).run();
  const d = (await q("SELECT ref FROM sikap_meti WHERE ref = ?", c).first()).ref;
  assert.equal((await j(P.anggota.cookie, "GET", `/api/sikap/${d}`)).status, 404, "naskah ditarik: sikap hilang");
});

// ---------- 7. undangan mati bila pengundang tidak lagi berhak ----------
async function siapkanOrg(oid) {
  const pemilik = await orang("Pemilik " + oid);
  await buatKlaimSetuju(E, pemilik, oid, P.admin);
  await buatKta(E, pemilik, { jenis: "utama" });
  assert.equal((await jp("admin", "PUT", `/api/admin/org/${oid}/atur`, { kategori: "usaha_kecil" })).status, 200);
  const pengelola = await orang("Pengelola " + oid);
  const u = await j(pemilik.cookie, "POST", `/api/org/${oid}/undangan`, { surel: pengelola.surel, peran: "pengelola" });
  assert.equal(u.status, 201, u.teks);
  assert.equal((await j(pengelola.cookie, "POST", "/api/org/undangan/terima", { token: u.json.token })).status, 200);
  const calon = await orang("Calon " + oid);
  const uu = await j(pengelola.cookie, "POST", `/api/org/${oid}/undangan`, { surel: calon.surel, peran: "anggota" });
  assert.equal(uu.status, 201, uu.teks);
  return { pemilik, pengelola, calon, token: uu.json.token, idUndangan: uu.json.id };
}
const idAnggota = async (oid, akunId) => (await q("SELECT id FROM org_anggota WHERE organisasi_id = ? AND akun_id = ? AND status = 'aktif'", oid, akunId).first()).id;

test("pengelola dicabut: undangan terbukanya dibatalkan dan tidak dapat diterima (404 seragam)", async () => {
  const o = await siapkanOrg("org-undang-cabut");
  const del = await j(o.pemilik.cookie, "DELETE", `/api/org/org-undang-cabut/pengguna/${await idAnggota("org-undang-cabut", o.pengelola.id)}`);
  assert.equal(del.status, 200, del.teks);
  assert.equal((await q("SELECT status FROM org_undangan WHERE id = ?", o.idUndangan).first()).status, "dibatalkan");
  assert.equal((await j(o.calon.cookie, "POST", "/api/org/undangan/terima", { token: o.token })).status, 404);
  assert.equal((await q("SELECT COUNT(*) AS n FROM org_anggota WHERE organisasi_id = 'org-undang-cabut' AND akun_id = ?", o.calon.id).first()).n, 0);
});

test("pengelola diturunkan menjadi anggota: undangannya dibatalkan; undangan pemilik tidak terganggu", async () => {
  const o = await siapkanOrg("org-undang-turun");
  const calon2 = await orang("Calon Pemilik");
  const up = await j(o.pemilik.cookie, "POST", "/api/org/org-undang-turun/undangan", { surel: calon2.surel, peran: "anggota" });
  assert.equal(up.status, 201, up.teks);
  assert.equal((await j(o.pemilik.cookie, "PATCH", `/api/org/org-undang-turun/pengguna/${await idAnggota("org-undang-turun", o.pengelola.id)}`, { peran: "anggota" })).status, 200);
  assert.equal((await j(o.calon.cookie, "POST", "/api/org/undangan/terima", { token: o.token })).status, 404, "undangan eks-pengelola mati");
  assert.equal((await j(calon2.cookie, "POST", "/api/org/undangan/terima", { token: up.json.token })).status, 200, "undangan pemilik tetap sah");
});

test("pengundang dicabut langsung di D1 (tanpa lewat rute): terima tetap ditolak karena pengundang tak lagi berhak", async () => {
  const o = await siapkanOrg("org-undang-sql");
  await q("UPDATE org_anggota SET status = 'dicabut', selesai_pada = unixepoch() WHERE organisasi_id = 'org-undang-sql' AND akun_id = ?", o.pengelola.id).run();
  assert.equal((await q("SELECT status FROM org_undangan WHERE id = ?", o.idUndangan).first()).status, "terbuka");
  assert.equal((await j(o.calon.cookie, "POST", "/api/org/undangan/terima", { token: o.token })).status, 404);
});
