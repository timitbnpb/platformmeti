// Admin METI Wilayah (0079, ADMIN-WILAYAH.md): wewenang pusat dibatasi satu provinsi. D1 lokal nyata, lewat worker.fetch utuh. R2 ditiru.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import * as hak from "../src/hak.js";
import { rute } from "../src/wilayah_admin.js";
import { semuaPeran, buatAkun, buatSesi, buatPendaftaran, panggil } from "./fixture/gelombang4.mjs";

let E, tutup, P, A, B, warga31, warga32, n = 0;
const W = "/api/wilayah/admin";
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (o, m, u, badan) => panggil(E, o?.cookie ?? null, u, { metode: m, badan });
const satu = async (s, ...b) => (await q(s, ...b).first());
async function orang(prov, kelola) {
  const a = await buatAkun(E); a.cookie = await buatSesi(E, a);
  await q("INSERT INTO profil (akun_id, kode_prov) VALUES (?, ?)", a.id, prov).run();
  if (kelola) await q("INSERT INTO wilayah_akun (akun_id, kode_prov) VALUES (?, ?)", a.id, prov).run();
  return a;
}
const id = async (s, ...b) => (await q(s, ...b).run()).meta.last_row_id;
const acara = async (o, prov) => { const x = await id("INSERT INTO event_usul (slug, akun_id, judul, jenis, tanggal, akhir, mode, lokasi, prov, uraian, status, dikirim_pada) VALUES (?, ?, 'Acara uji', 'seminar', '2099-01-01', '2099-01-01', 'tatap_muka', 'Gedung Uji', ?, 'Uraian acara uji', 'draf', NULL)", `u-acara-uji-${++n}-abcdef`, o.id, prov); await q("UPDATE event_usul SET status = 'menunggu', dikirim_pada = unixepoch() WHERE id = ?", x).run(); return x; };
const dokumen = (o, prov) => id("INSERT INTO setoran (akun_id, judul, jenis, topik, prov, tahun, penerbit, uraian, kunci, tipe, ukuran, hak, berbagi) VALUES (?, 'Dokumen uji', 'laporan', 'surya', ?, 2026, 'Penerbit', 'Uraian dokumen uji', ?, 'pdf', 10, 1, 'meti')", o.id, prov, `setoran/uji-${++n}.pdf`);
const lowongan = (o, prov) => id("INSERT INTO lowongan (akun_id, organisasi_id, organisasi_nama, judul, kode_prov, teknologi, jenjang, tautan) VALUES (?, 'pt-uji', 'PT Uji', 'Teknisi uji', ?, 'surya', 'pemula', 'https://uji.example/x')", o.id, prov);

before(async () => {
  ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E);
  E.BERKAS = { put: async () => {}, get: async () => ({ body: "isi" }), delete: async () => {} };
  A = await orang("31", true); B = await orang("32", true); warga31 = await orang("31"); warga32 = await orang("32");
});
after(async () => { await tutup?.(); });

test("tamu 401; anggota biasa, kurator, dan admin pusat tanpa provinsi 403 di semua rute", async () => {
  for (const k of Object.keys(rute)) {
    const [m, u] = k.split(" "), jalur = u.replace(":id", "1"), badan = m === "GET" ? undefined : {};
    assert.equal((await j(null, m, jalur, badan)).status, 401, k);
    for (const o of [warga31, P.kurator, P.admin]) assert.equal((await j(o, m, jalur, badan)).status, 403, k);
  }
});

test("fungsi bersama menolak provinsi yang tidak dibuktikan lingkupWilayah", async () => {
  const a = { ...A }, tanpa = { ...warga31 };
  await assert.rejects(hak.setoranAntrean(E, a, "menunggu", 1, "31"));
  assert.equal(await hak.lingkupWilayah(E, a), "31");
  await hak.setoranAntrean(E, a, "menunggu", 1, "31");
  for (const f of [(x) => hak.setoranAntrean(E, x, "menunggu", 1, "32"), (x) => hak.kerjaAntrean(E, x, "menunggu", 1, "32"), (x) => hak.eventUsulAdmin(E, x, "menunggu", 1, "32"), (x) => hak.pendaftaranDaftar(E, x, {}, "32"), (x) => hak.pendaftaranRincian(E, x, 1, "")]) await assert.rejects(f(a));
  await assert.rejects(hak.lingkupWilayah(E, tanpa));
});

test("antrean: hanya provinsinya; baris provinsi lain tidak terlihat, tidak terbaca, tidak terputus", async () => {
  const tabel = [
    ["acara", acara, "event_usul", { putusan: "setuju", versi: 1 }, "tayang"],
    ["dokumen", dokumen, "setoran", { aksi: "setuju" }, "disetujui"],
    ["lowongan", lowongan, "lowongan", { aksi: "terbit" }, "terbit"],
  ];
  for (const [jalur, buat, t, badan, jadi] of tabel) {
    const milikA = await buat(warga31, "31"), milikB = await buat(warga32, "32"), nasional = await buat(warga31, null), sendiri = await buat(A, "31");
    const d = await j(A, "GET", `${W}/${jalur}?prov=32`);
    assert.equal(d.status, 200, d.teks);
    const ids = d.json.baris.map((x) => x.id);
    assert.ok(ids.includes(milikA) && !ids.includes(milikB) && !ids.includes(nasional), jalur);
    for (const lain of [milikB, nasional]) {
      assert.ok([404, 409].includes((await j(A, "POST", `${W}/${jalur}/${lain}`, badan)).status), jalur);
      assert.equal((await satu(`SELECT status FROM ${t} WHERE id = ?`, lain)).status, "menunggu", jalur);
    }
    assert.ok([403, 409].includes((await j(A, "POST", `${W}/${jalur}/${sendiri}`, badan)).status), jalur + " milik sendiri");
    assert.equal((await satu(`SELECT status FROM ${t} WHERE id = ?`, sendiri)).status, "menunggu");
    const r = await j(A, "POST", `${W}/${jalur}/${milikA}`, badan);
    assert.equal(r.status, 200, jalur + r.teks);
    assert.equal((await satu(`SELECT status FROM ${t} WHERE id = ?`, milikA)).status, jadi);
    assert.equal((await satu("SELECT siapa FROM jejak WHERE tabel = ? AND baris_id = ? ORDER BY id DESC", t, String(milikA))).siapa, A.id);
  }
  const berkasB = await dokumen(warga32, "32"), berkasA = await dokumen(warga31, "31");
  assert.equal((await j(A, "GET", `${W}/dokumen/${berkasB}/berkas`)).status, 404);
  assert.equal((await j(A, "GET", `${W}/dokumen/${berkasA}/berkas`)).status, 200);
  assert.equal((await j(A, "GET", "/api/admin/setoran")).status, 403, "rute pusat tetap tertutup");
});

test("penjaga D1: acara provinsi lain tidak bisa ditayangkan admin wilayah walau lewat SQL langsung", async () => {
  const x = await acara(warga32, "32"), y = await acara(warga31, null);
  for (const v of [x, y]) await assert.rejects(q("UPDATE event_usul SET status = 'tayang', diputus_oleh = ?, diputus_pada = unixepoch() WHERE id = ?", A.id, v).run(), /persetujuan tidak sah/);
});

test("pendaftar: provinsi sendiri, lunas dulu baru setuju, membuka data tercatat", async () => {
  const lunas = await buatPendaftaran(E, { prov: "31", bayar: "lunas" }), belum = await buatPendaftaran(E, { prov: "31" }), lain = await buatPendaftaran(E, { prov: "32", bayar: "lunas" });
  const d = (await j(A, "GET", `${W}/pendaftaran?prov=32`)).json;
  assert.deepEqual(d.baris.map((x) => x.id).sort(), [lunas, belum].sort());
  assert.equal(d.hitung.menunggu, 2);
  assert.equal((await j(A, "GET", `${W}/pendaftaran/${lain}`)).status, 404);
  assert.equal((await j(A, "GET", `${W}/pendaftaran/${lunas}`)).status, 200);
  assert.equal((await satu("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'pendaftaran' AND siapa = ? AND baris_id = ?", A.id, String(lunas))).n, 1);
  for (const aksi of ["setujui", "tolak"]) assert.equal((await j(A, "POST", `${W}/pendaftaran/${lain}/${aksi}`, { catatan: "alasan uji" })).status, 404);
  const b = await j(A, "POST", `${W}/pendaftaran/${belum}/setujui`, {});
  assert.deepEqual([b.status, b.json.kode], [409, "belum_lunas"]);
  const s = await j(A, "POST", `${W}/pendaftaran/${lunas}/setujui`, {});
  assert.equal(s.status, 200, s.teks);
  assert.deepEqual(s.json, { ok: true, aktivasi: "pusat" }, "tautan aktivasi tidak sampai ke admin wilayah");
  assert.equal((await j(A, "POST", `${W}/pendaftaran/${belum}/tolak`, { catatan: "Data belum lengkap" })).status, 200);
  assert.equal((await satu("SELECT status FROM pendaftaran WHERE id = ?", lain)).status, "menunggu");

  // pusat tahu tautan belum dikirim: hanya yang disetujui admin wilayah; padam sesudah pusat membuat tautan baru
  const olehPusat = await buatPendaftaran(E, { prov: "32", bayar: "lunas" });
  assert.equal((await j(P.pengurus, "POST", `/api/admin/pendaftaran/${olehPusat}/setujui`, {})).status, 200);
  const perlu = async () => (await j(P.admin, "GET", "/api/admin/pendaftaran?status=disetujui")).json.baris.filter((x) => x.perlu_tautan).map((x) => x.id);
  const hitung = async () => (await j(P.admin, "GET", "/api/admin/ringkas")).json.antrean.perlu_tautan;
  assert.deepEqual(await perlu(), [lunas]);
  assert.equal(await hitung(), 1);
  const { akun_id } = await satu("SELECT akun_id FROM pendaftaran WHERE id = ?", lunas);
  const t = await j(P.admin, "POST", `/api/admin/akun/${akun_id}/aktivasi`);
  assert.equal(t.status, 200, t.teks);
  assert.deepEqual(await perlu(), []);
  assert.equal(await hitung(), 0);
});

test("data wilayah langsung terbit kecuali SK; tarik hanya provinsi sendiri", async () => {
  const r = await hak.wilayahAjuanBaru(E, A, { kode: "31", jenis: "sekretariat", isi: { alamat: "Jalan Uji" }, bukti: "https://uji.example/b", langsung: true });
  assert.equal(r.terbit, true);
  const sk = await hak.wilayahAjuanBaru(E, A, { kode: "31", jenis: "sk", isi: {}, berkas: { nama: "sk.pdf" }, berkasKunci: "wilayah/31/sk.pdf", langsung: true });
  assert.equal((await satu("SELECT status FROM wilayah_ajuan WHERE id = ?", sk.id)).status, "baru");
  await assert.rejects(hak.wilayahAjuanBaru(E, A, { kode: "32", jenis: "sekretariat", isi: {}, bukti: "https://uji.example/b", langsung: true }));
  assert.equal((await j(B, "POST", `${W}/data/${r.id}/tarik`, { alasan: "salah" })).status, 409);
  assert.equal((await j(A, "POST", `${W}/data/${r.id}/tarik`, {})).status, 422);
  assert.equal((await j(A, "POST", `${W}/data/${r.id}/tarik`, { alasan: "Alamat pindah" })).status, 200);
  assert.equal((await satu("SELECT status FROM wilayah_ajuan WHERE id = ?", r.id)).status, "tolak");
});

test("halaman provinsi: versi yang dilihat terbit, versi lain dan provinsi lain tidak", async () => {
  const isi = '{"blok":[{"jenis":"teks","isi":"Halo"}]}';
  for (const k of ["31", "32"]) await q("INSERT INTO halaman_draf (jenis, ref, isi, versi) VALUES ('wilayah', ?, ?, 3)", k, isi).run();
  assert.equal((await j(A, "POST", `${W}/halaman/terbit`, { versi: 2 })).status, 409);
  assert.equal((await j(A, "POST", `${W}/halaman/terbit`, { versi: 3 })).status, 200);
  assert.equal((await j(A, "POST", `${W}/halaman/terbit`, { versi: 3 })).status, 409, "sudah terbit");
  assert.deepEqual((await q("SELECT ref FROM halaman_terbit WHERE jenis = 'wilayah'").all()).results.map((x) => x.ref), ["31"]);
  // dicabut pusat: simpan ulang dan terbit langsung tertahan sampai pusat menyetujui
  const d = await satu("SELECT id FROM halaman_draf WHERE jenis = 'wilayah' AND ref = '31'");
  assert.equal((await hak.halamanLembagaPutus(E, P.admin, d.id, "cabut", { catatan: "Isi keliru" })).ubah, 1);
  await q("UPDATE halaman_draf SET status = 'draf', versi = 4, catatan = NULL WHERE id = ?", d.id).run();
  const t = await j(A, "POST", `${W}/halaman/terbit`, { versi: 4 });
  assert.deepEqual([t.status, t.json.kode], [409, "perlu_pusat"]);
  await q("UPDATE halaman_draf SET status = 'menunggu', pengirim = ?, penyunting = ? WHERE id = ?", A.id, A.id, d.id).run();
  assert.equal((await hak.halamanLembagaPutus(E, P.admin, d.id, "setuju", { versi: 4 })).ubah, 1);
  await q("UPDATE halaman_draf SET status = 'ditolak', versi = 5, catatan = 'Perbaiki' WHERE id = ?", d.id).run();
  assert.equal((await j(A, "POST", `${W}/halaman/terbit`, { versi: 5 })).status, 409, "draf yang ditolak pusat harus disunting dulu");
  await q("UPDATE halaman_draf SET status = 'draf', versi = 6 WHERE id = ?", d.id).run();
  assert.equal((await j(A, "POST", `${W}/halaman/terbit`, { versi: 6 })).status, 200, "sesudah disetujui pusat, terbit langsung berlaku lagi");
});

test("pengumuman provinsi hanya untuk provinsinya; nasional tetap untuk semua", async () => {
  const kini = Math.floor(Date.now() / 1000), isi = { judul: "Rapat provinsi", isi: "Rapat anggota provinsi pekan depan.", tingkat: "info", selesai: kini + 86400 };
  assert.equal((await j(A, "POST", `${W}/pengumuman`, { ...isi, wa: true })).status, 422, "WhatsApp milik pusat");
  const r = await j(A, "POST", `${W}/pengumuman`, isi);
  assert.equal(r.status, 201, r.teks);
  const nas = await j(P.admin, "POST", "/api/admin/pengumuman", { ...isi, judul: "Rapat nasional", sasaran: "semua", wa: false });
  assert.ok(nas.status < 300, nas.teks);
  const prov = Object.fromEntries((await hak.pengumumanAdmin(E, P.admin)).map((x) => [x.judul, x.kode_prov]));
  assert.deepEqual(prov, { "Rapat provinsi": "31", "Rapat nasional": null });
  const lihat = async (o) => (await hak.pengumumanAktif(E, o)).map((x) => x.judul).sort();
  for (const o of [warga31, A, P.wilayah, P.admin]) assert.deepEqual(await lihat(o), ["Rapat nasional", "Rapat provinsi"]);
  for (const o of [warga32, B, P.anggota]) assert.deepEqual(await lihat(o), ["Rapat nasional"]);
  assert.equal((await hak.pengumumanBaca(E, warga32, r.json.id)).ubah, 0);
  assert.deepEqual((await j(B, "GET", `${W}/pengumuman`)).json.baris, []);
  assert.equal((await j(B, "POST", `${W}/pengumuman/${r.json.id}/cabut`, {})).status, 409);
  assert.equal((await j(A, "POST", `${W}/pengumuman/${r.json.id}/cabut`, {})).status, 200);
  await assert.rejects(q("UPDATE pengumuman_prov SET kode_prov = '32'").run());
});

test("tim, anggota, jejak, ringkasan", async () => {
  assert.equal((await j(A, "POST", `${W}/tim`, { surel: warga32.surel })).status, 404, "profil provinsi lain");
  assert.equal((await j(A, "POST", `${W}/tim`, { surel: P.admin.surel })).status, 404);
  assert.equal((await j(A, "POST", `${W}/tim`, { surel: warga31.surel })).status, 201);
  assert.equal((await j(warga31, "GET", `${W}/ringkas`)).json.kode, "31");
  assert.equal((await j(A, "DELETE", `${W}/tim/${A.id}`)).status, 404, "tidak melepas diri sendiri");
  assert.equal((await j(A, "DELETE", `${W}/tim/${B.id}`)).status, 404);
  assert.equal((await j(warga31, "DELETE", `${W}/tim/${A.id}`)).status, 404, "rekan tidak bisa melepas admin yang menambahkannya");
  assert.equal((await j(A, "DELETE", `${W}/tim/${warga31.id}`)).status, 200);
  assert.equal((await j(warga31, "GET", `${W}/ringkas`)).status, 403, "hak hilang seketika");
  const g = await j(A, "GET", `${W}/anggota`);
  assert.deepEqual(g.json.baris.map((x) => x.id).sort(), [A.id, warga31.id].sort());
  assert.ok(!/surel|telepon|example\.org/.test(g.teks));
  await q("UPDATE profil SET instansi = 'PT Rahasia', jabatan = 'Kepala', kota = 'Kota Uji', privasi = '{\"pekerjaan\":\"admin\"}' WHERE akun_id = ?", warga31.id).run();
  const pr = (await j(A, "GET", `${W}/anggota`)).json.baris.find((x) => x.id === warga31.id);
  assert.deepEqual([pr.jabatan, pr.instansi, pr.kota], [null, null, "Kota Uji"], "privasi profil dihormati");
  assert.equal((await j(A, "GET", `${W}/anggota?q=rahasia`)).json.total, 0, "pencarian tidak membocorkan instansi tersembunyi");
  const sebelum = (await j(A, "GET", `${W}/ringkas`)).json.anggota;
  await q("UPDATE profil SET privasi = '{\"lokasi\":\"admin\"}' WHERE akun_id = ?", warga31.id).run();
  const tanpa = (await j(A, "GET", `${W}/anggota`)).json;
  assert.deepEqual([tanpa.total, tanpa.baris.map((x) => x.id)], [1, [A.id]], "lokasi tersembunyi tidak masuk daftar");
  assert.equal((await j(A, "GET", `${W}/ringkas`)).json.anggota, sebelum, "angka tetap menghitung semua");
  // jejak pelaku yang sama di provinsi lain tidak ikut
  const lain = await dokumen(warga32, "32");
  await q("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, 'anggota', 'tinjau', 'setoran', ?, '{\"ringkas\":\"setoran disetujui\"}')", A.id, String(lain)).run();
  const jejak = await j(A, "GET", `${W}/jejak`);
  assert.ok(!jejak.json.baris.some((x) => x.tabel === "setoran" && x.baris_id === String(lain)));
  for (const t of ["wilayah_ajuan", "wilayah_akun", "pendaftaran", "event_usul", "setoran", "lowongan", "pengumuman", "halaman_terbit"]) assert.ok(jejak.json.baris.some((x) => x.tabel === t), "jejak " + t);
  assert.ok(jejak.json.total > 0 && !jejak.json.baris.some((x) => x.nama === B.nama));
  const r = await j(P.wilayah, "GET", `${W}/ringkas`);
  assert.equal(r.json.kode, "31", "peran wilayah memakai cakupan_prov");
});

test("sebelum migrasi 0079: pengumuman nasional tetap tampil", async () => {
  const x = await buatEnv({ migrasi: true });
  try {
    await x.env.DB.prepare("DROP TABLE pengumuman_prov").run();
    const a = await buatAkun(x.env), s = await buatAkun(x.env, "admin"), kini = Math.floor(Date.now() / 1000);
    await x.env.DB.prepare("INSERT INTO pengumuman (judul, isi, mulai, selesai, dibuat_oleh) VALUES ('Nasional', 'Isi pengumuman nasional', ?, ?, ?)").bind(kini - 5, kini + 500, s.id).run();
    assert.equal((await hak.pengumumanAktif(x.env, a)).length, 1);
    assert.deepEqual((await hak.pengumumanAdmin(x.env, s)).map((p) => p.kode_prov), [null]);
  } finally { await x.tutup(); }
});
