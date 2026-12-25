// Ruang kerja organisasi (0067) di D1 lokal nyata: hak per peran, tugas, KPI, pendataan, verifikasi orang kedua.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, panggil } from "./fixture/gelombang4.mjs";
import { periksaIsian } from "../src/ruang_kerja.js";

let E, tutup, P, budi;
const U = "/api/ruang-kerja", B = "https://contoh.example/bukti";
const j = (c, m, u, badan) => panggil(E, c, U + u, { metode: m, badan });
before(async () => { ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E); const a = await buatAkun(E, "anggota"); budi = { ...a, cookie: await buatSesi(E, a) }; });
after(async () => { await tutup?.(); });
const tugas = (x = {}) => ({ judul: "Susun naskah", akun_id: budi.id, prioritas: "tinggi", mulai: "2027-01-01", tenggat: "2027-01-31", ...x });

let tid;
test("tugas: dibuat pengelola, dilihat pemiliknya, orang lain tidak", async () => {
  assert.equal((await j(null, "GET", "")).status, 401);
  for (const r of ["anggota", "kurator", "wilayah"]) assert.equal((await j(P[r].cookie, "POST", "/tugas", tugas())).status, 403, r);
  for (const x of [{ tenggat: "2026-01-01" }, { mulai: "2027-02-30" }, { akun_id: "1" }, { bidang: "asing" }, { judul: "hubungi a@b.co.id" }]) assert.equal((await j(P.pengurus.cookie, "POST", "/tugas", tugas(x))).status, 422, JSON.stringify(x));
  const r = await j(P.pengurus.cookie, "POST", "/tugas", tugas()); assert.equal(r.status, 201); tid = r.json.id;
  assert.equal((await j(budi.cookie, "GET", "")).json.tugas.length, 1);
  const lain = (await j(P.anggota.cookie, "GET", "")).json;
  assert.equal(lain.tugas.length, 0); assert.equal(lain.orang.length, 0, "daftar orang hanya untuk pengelola");
  assert.equal((await j(P.anggota.cookie, "GET", `/tugas/${tid}`)).status, 404);
  assert.equal((await j(P.anggota.cookie, "POST", `/tugas/${tid}/maju`, { status: "jalan", kemajuan: 5 })).status, 404);
});
test("tugas: penanggung jawab sampai tinjau, selesai oleh pengelola lain, catatan tidak bisa diubah", async () => {
  assert.equal((await j(budi.cookie, "POST", `/tugas/${tid}/maju`, { status: "tinjau", kemajuan: 90, isi: "Draf siap", bukti_url: B })).status, 200);
  assert.equal((await j(budi.cookie, "POST", `/tugas/${tid}/maju`, { status: "selesai", kemajuan: 100 })).status, 403);
  assert.equal((await j(P.kurator.cookie, "POST", `/tugas/${tid}/maju`, { status: "jalan", kemajuan: 1 })).status, 403);
  assert.equal((await j(P.pengurus.cookie, "POST", `/tugas/${tid}/maju`, { status: "selesai", kemajuan: 90 })).status, 200);
  const t = (await j(budi.cookie, "GET", "")).json.tugas[0]; assert.deepEqual([t.status, t.kemajuan], ["selesai", 100]);
  assert.equal((await j(budi.cookie, "POST", `/tugas/${tid}/maju`, { status: "jalan", kemajuan: 10 })).status, 409);
  assert.equal((await j(budi.cookie, "GET", `/tugas/${tid}`)).json.baris.length, 2);
  await assert.rejects(() => E.DB.prepare("DELETE FROM rk_catatan").run(), /tidak boleh/);
  const milik = await j(P.pengurus.cookie, "POST", "/tugas", tugas({ akun_id: P.pengurus.id }));
  assert.equal((await j(P.pengurus.cookie, "POST", `/tugas/${milik.json.id}/maju`, { status: "selesai", kemajuan: 100 })).status, 403, "menyelesaikan tugas sendiri");
});
test("KPI: capaian butuh bukti dan pengesahan orang lain", async () => {
  const k = await j(P.admin.cookie, "POST", "/kpi", { nama: "Anggota baru", akun_id: budi.id, satuan: "orang", sasaran: 100, arah: "naik", mulai: "2026-01-01", tenggat: "2026-12-31", cara_ukur: "Jumlah kartu anggota aktif" });
  assert.equal(k.status, 201);
  const u = `/kpi/${k.json.id}/capaian`, isi = { tanggal: "2026-12-01", nilai: 40, bukti_url: B };
  assert.equal((await j(P.anggota.cookie, "POST", u, isi)).status, 404, "bukan KPI miliknya");
  assert.equal((await j(budi.cookie, "POST", u, { ...isi, bukti_url: "" })).status, 422);
  const c = await j(budi.cookie, "POST", u, isi); assert.equal(c.status, 201);
  const v = `/verifikasi/capaian/${c.json.id}`;
  assert.equal((await j(budi.cookie, "POST", v, { aksi: "sah" })).status, 403);
  assert.equal((await j(P.kurator.cookie, "POST", v, { aksi: "tolak" })).status, 422, "tolak wajib beralasan");
  assert.equal((await j(P.kurator.cookie, "POST", v, { aksi: "sah" })).status, 200);
  assert.equal((await j(P.admin.cookie, "POST", v, { aksi: "sah" })).status, 409, "sekali putus");
  const s = await j(P.admin.cookie, "POST", u, isi);
  assert.equal((await j(P.admin.cookie, "POST", `/verifikasi/capaian/${s.json.id}`, { aksi: "sah" })).status, 403, "mengesahkan milik sendiri");
});
test("pendataan: isian sesuai kolom, wajib sumber, tampil ke umum hanya yang sah, ditutup berarti berhenti", async () => {
  const kolom = [{ nama: "Nama desa", jenis: "teks", wajib: true }, { nama: "Kapasitas kWp", jenis: "angka", wajib: false }];
  assert.deepEqual(periksaIsian(kolom, ["Desa A", null]), ["Desa A", null]);
  for (const x of [["", 1], ["Desa", "1"], ["Desa"], [null, null]]) assert.throws(() => periksaIsian(kolom, x));
  assert.equal((await j(budi.cookie, "POST", "/data", { judul: "Desa surya", petunjuk: "Isi per desa", kolom, tenggat: "2027-03-01" })).status, 403);
  const d = await j(P.kurator.cookie, "POST", "/data", { judul: "Desa surya", petunjuk: "Isi per desa", kolom, sasaran: 10, tenggat: "2027-03-01" }); assert.equal(d.status, 201);
  const u = `/data/${d.json.id}/isian`;
  assert.equal((await j(budi.cookie, "POST", u, { isi: ["Desa A", 12] })).status, 422, "tanpa sumber");
  const i = await j(budi.cookie, "POST", u, { isi: ["Desa A", 12], sumber_url: B }); assert.equal(i.status, 201);
  assert.equal((await j(P.anggota.cookie, "GET", u + "?status=baru")).json.total, 0);
  assert.equal((await j(budi.cookie, "GET", u + "?status=baru")).json.total, 1);
  assert.equal((await j(P.pengurus.cookie, "POST", `/verifikasi/isian/${i.json.id}`, { aksi: "sah" })).status, 200);
  assert.equal((await j(P.anggota.cookie, "GET", u)).json.total, 1);
  assert.equal((await j(P.kurator.cookie, "POST", `/data/${d.json.id}/tutup`, {})).status, 200);
  assert.equal((await j(budi.cookie, "POST", u, { isi: ["Desa B", 1], sumber_url: B })).status, 404);
});
test("tabel belum ada: 503, bukan mati", async () => {
  for (const t of ["rk_isian", "rk_data", "rk_catatan", "rk_tugas", "rk_capaian", "rk_kpi"]) { await E.DB.prepare(`DROP TRIGGER IF EXISTS ${t}_utuh`).run(); await E.DB.prepare("DROP TABLE " + t).run(); }
  assert.equal((await j(P.admin.cookie, "GET", "")).status, 503);
});
