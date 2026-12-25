// Ruang acara tahap 6 (RANCANGAN-INDUK-100 butir 12, 50, 60, 69, 76; E-69): bentrok ruang rapat, zona, undangan ditahan, penilaian, temu proyek dan pemodal.
// D1 nyata lokal lewat rute /api/acara-ruang, data karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import { buatAkun, buatSesi, semuaPeran } from "./fixture/gelombang4.mjs";
import { jamZona } from "../public/kalender_fmt.js";
import worker from "../src/worker.js";

let E, tutup, A;
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  A = await semuaPeran(E);
  const luar = await buatAkun(E, "anggota");   // akun yang tidak terkait dengan ruang mana pun
  A.luar = { ...luar, cookie: await buatSesi(E, luar) };
});
after(async () => { await tutup?.(); });

async function api(siapa, jalur, metode = "GET", badan) {
  const r = await worker.fetch(minta(jalur, { metode, badan, cookie: siapa ? A[siapa].cookie : undefined }), E, { waitUntil() {} });
  return { status: r.status, j: (r.headers.get("content-type") || "").includes("json") ? await r.json() : await r.text() };
}
const ok = async (siapa, jalur, metode, badan, status = 200) => { const r = await api(siapa, jalur, metode, badan); assert.equal(r.status, status, jalur + " " + JSON.stringify(r.j)); return r.j; };
const R = "/api/acara-ruang", K = R + "/konferensi-uji";
const buat = (kode, lain) => api("admin", R, "POST", { kode, nama: "Acara karangan " + kode, templat: "rapat", akses: "semua", ...lain });

test("butir 12: ruang rapat yang sama pada waktu beririsan ditolak server; jadwal untuk saringan kalender", async () => {
  assert.equal((await buat("rapat-a", { ruang_rapat: "Ruang Karangan 1", mulai: "2027-03-01T09:00", selesai: "2027-03-01T11:00", zona: "WITA", status: "dikonfirmasi" })).status, 201);
  const b = await buat("rapat-b", { ruang_rapat: " ruang karangan 1 ", mulai: "2027-03-01T10:30", selesai: "2027-03-01T12:00" });
  assert.deepEqual([b.status, b.j.kode], [409, "ruang_bentrok"]);
  assert.equal((await api("admin", R + "/rapat-b")).status, 404, "yang ditolak tidak tersimpan");
  // bersambung tepat, ruang lain, dan tanpa ruang rapat tidak bentrok
  assert.equal((await buat("rapat-b", { ruang_rapat: "Ruang Karangan 1", mulai: "2027-03-01T11:00", selesai: "2027-03-01T12:00" })).status, 201);
  assert.equal((await buat("rapat-c", { ruang_rapat: "Ruang Karangan 2", mulai: "2027-03-01T09:30" })).status, 201);
  assert.equal((await buat("rapat-d", { mulai: "2027-03-01T09:30" })).status, 201);
  // menggeser ke waktu yang terpakai, atau pindah ruang ke yang terpakai, ditolak; tanggal tanpa jam berarti sehari penuh
  assert.equal((await api("admin", R + "/rapat-b", "PUT", { mulai: "2027-03-01T10:00" })).j.kode, "ruang_bentrok");
  assert.equal((await api("admin", R + "/rapat-d", "PUT", { ruang_rapat: "Ruang Karangan 2", mulai: "2027-03-01" })).j.kode, "ruang_bentrok");
  // acara batal melepas ruangnya
  await ok("admin", R + "/rapat-a", "PUT", { status: "batal" });
  await ok("admin", R + "/rapat-b", "PUT", { mulai: "2027-03-01T10:00" });
  assert.equal((await api("admin", R + "/rapat-a", "PUT", { status: "dikonfirmasi" })).j.kode, "ruang_bentrok");

  await ok("admin", R + "/rapat-c", "PUT", { status: "dikonfirmasi", zona: "WIT" });
  assert.equal((await api(null, "/api/acara-ruang-jadwal?dari=2027-03-01&sampai=2027-03-31")).status, 401);
  assert.equal((await api("anggota", "/api/acara-ruang-jadwal?dari=2027-03-01")).status, 422);
  const j = (await ok("anggota", "/api/acara-ruang-jadwal?dari=2027-03-01&sampai=2027-03-31")).baris;
  assert.deepEqual(j, [{ kode: "rapat-c", mulai: "2027-03-01T09:30", selesai: null, zona: "WIT", ruang_rapat: "Ruang Karangan 2" }], "rancangan dan batal tidak ikut");
});

test("butir 50: jam tiga zona dari zona acara; tanpa jam atau tanpa zona tidak ditebak", () => {
  assert.deepEqual(jamZona("2027-03-01T09:30", "2027-03-01T11:00", "WITA"), [{ zona: "WIB", mulai: "08.30", selesai: "10.00", geser: 0 }, { zona: "WITA", mulai: "09.30", selesai: "11.00", geser: 0 }, { zona: "WIT", mulai: "10.30", selesai: "12.00", geser: 0 }]);
  assert.deepEqual(jamZona("2027-03-01T23:30", null, "WIB").map((x) => [x.zona, x.mulai, x.geser]), [["WIB", "23.30", 0], ["WITA", "00.30", 1], ["WIT", "01.30", 1]]);
  assert.deepEqual(jamZona("2027-03-01T00:15", null, "WIT").map((x) => x.geser), [-1, -1, 0]);
  // selesai di hari lain tidak dipasangkan dengan jam mulai
  assert.equal(jamZona("2027-03-01T09:00", "2027-03-02T10:00", "WIB")[0].selesai, "");
  for (const [m, z] of [["2027-03-01", "WIB"], ["2027-03-01T09:00", null], ["2027-03-01T09:00", undefined], ["2027-03-01T09:00", "UTC"], [null, "WIB"]]) assert.deepEqual(jamZona(m, null, z), []);
});

test("butir 60: undangan bersyarat ditahan sampai ada bukti, ditegakkan server", async () => {
  assert.equal((await buat("konferensi-uji", { templat: "konferensi", mulai: "2027-06-01T09:00", status: "dikonfirmasi", akses: "panitia" })).status, 201);
  const U = K + "/isi/undangan";
  // bersyarat tanpa bukti: otomatis ditahan; melepas tanpa bukti ditolak
  const u = await ok("admin", U, "POST", { kelompok: "peserta", akun_id: A.anggota.id, syarat: "Menunggu surat keputusan" }, 201);
  const lepas = await api("admin", U, "POST", { kelompok: "peserta", akun_id: A.pengurus.id, syarat: "Menunggu surat keputusan", ditahan: false });
  assert.deepEqual([lepas.status, lepas.j.kode], [409, "syarat_belum"]);
  assert.equal((await ok("admin", K)).undangan.find((x) => x.id === u.id).ditahan, 1);
  // yang ditahan: tidak melihat ruang, tidak bisa menjawab, tidak bisa diberi jawaban atau kursi oleh admin
  assert.equal((await api("anggota", K)).status, 404);
  assert.equal((await api("anggota", K + "/jawab", "POST", { jawaban: "hadir" })).status, 404);
  assert.equal((await api("admin", U + "/" + u.id, "PUT", { jawaban: "hadir" })).j.kode, "undangan_ditahan");
  assert.equal((await api("admin", U + "/" + u.id, "PUT", { ditahan: false })).j.kode, "syarat_belum");
  await assert.rejects(E.DB.prepare("UPDATE acara_undangan SET ditahan = 0 WHERE id = ?").bind(u.id).run(), /CHECK/, "skema juga menolak");
  // lepas per kelompok dengan bukti: hanya pengelola
  assert.equal((await api("pengurus", K + "/lepas", "POST", { kelompok: "peserta", bukti: "SK terbit" })).status, 404);
  assert.equal((await api("admin", K + "/lepas", "POST", { kelompok: "peserta" })).status, 422);
  assert.equal((await ok("admin", K + "/lepas", "POST", { kelompok: "peserta", bukti: "SK karangan terbit" })).dilepas, 1);
  assert.equal((await ok("anggota", K)).saya.jawaban, "belum");
  await ok("anggota", K + "/jawab", "POST", { jawaban: "hadir" });
  // menahan lagi yang sudah menjawab ditolak
  assert.equal((await api("admin", U + "/" + u.id, "PUT", { ditahan: true })).j.kode, "undangan_ditahan");
  const muat = await ok("admin", "/api/admin/muat/acara-ruang", "POST", { nama_berkas: "karangan.json", sha256: "d".repeat(64), bagian: "undangan", kode: "konferensi-uji",
    baris: [{ kelompok: "tamu", nama: "Tamu karangan satu", syarat: "Menunggu konfirmasi" }, { kelompok: "tamu", nama: "Tamu karangan dua", syarat: "Menunggu konfirmasi", ditahan: true }] });
  assert.deepEqual([muat.baru, muat.galat.map((g) => g.medan.join())], [1, ["ditahan"]]);
});

test("butir 69: kriteria berjumlah 100 dan terkunci, penilai hanya melihat nilainya, skor gabungan sesudah semua selesai", async () => {
  const I = K + "/isi/", P = K + "/penilaian";
  assert.equal((await api("kurator", I + "kriteria", "POST", { nama: "Dampak", bobot: 60 })).status, 404, "bukan pengelola dan ruang tertutup");
  const k1 = await ok("admin", I + "kriteria", "POST", { nama: "Dampak karangan", bobot: 60 }, 201);
  const k2 = await ok("admin", I + "kriteria", "POST", { nama: "Kelayakan karangan", bobot: 30 }, 201);
  const c1 = await ok("admin", I + "calon", "POST", { nama: "Calon karangan A" }, 201);
  const c2 = await ok("admin", I + "calon", "POST", { nama: "Calon karangan B" }, 201);
  assert.equal((await api("admin", I + "penilai", "POST", {})).status, 422);
  assert.equal((await api("admin", I + "penilai", "POST", { surel: "tidak-ada@example.org" })).status, 422);
  await ok("admin", I + "penilai", "POST", { akun_id: A.kurator.id }, 201);
  await ok("admin", I + "penilai", "POST", { surel: A.wilayah.surel }, 201);
  const N = (c) => `${K}/nilai/${c}`, lembar = (a, b) => ({ skor: { [k1.id]: a, [k2.id]: b } });

  // bukan penilai dan bukan admin acara: 404 di semua rute; rute ringkas tidak memuat apa pun
  for (const s of ["anggota", "pengurus", "luar"]) assert.equal((await api(s, P)).status, 404, s);
  assert.equal((await api("anggota", N(c1.id), "PUT", lembar(1, 1))).status, 404);
  assert.equal((await api("anggota", N(c1.id) + "/mundur", "POST", { alasan: "Tidak berhak" })).status, 404);
  assert.equal((await api("admin", N(c1.id), "PUT", lembar(1, 1))).status, 404, "admin acara bukan penilai");
  // bobot belum 100: nilai ditolak; sesudah 100 baru masuk
  assert.equal((await api("kurator", N(c1.id), "PUT", lembar(80, 70))).j.kode, "nilai_tidak_sah");
  await ok("admin", I + "kriteria/" + k2.id, "PUT", { bobot: 40 });
  assert.equal((await api("kurator", N(c1.id), "PUT", { skor: { [k1.id]: 80 } })).status, 422, "lembar harus lengkap");
  assert.equal((await api("kurator", N(c1.id), "PUT", { skor: { [k1.id]: 80, [k2.id]: 101 } })).status, 422);
  assert.equal((await api("kurator", N(999999), "PUT", lembar(80, 70))).status, 404);
  await ok("kurator", N(c1.id), "PUT", lembar(80, 70), 201);
  assert.equal((await api("kurator", N(c1.id), "PUT", lembar(100, 100))).status, 409, "tulis sekali");
  // terkunci begitu nilai pertama masuk: ubah, tambah, hapus kriteria ditolak
  assert.equal((await api("admin", I + "kriteria/" + k1.id, "PUT", { bobot: 50 })).j.kode, "kriteria_terkunci");
  assert.equal((await api("admin", I + "kriteria", "POST", { nama: "Kriteria susulan", bobot: 10 })).j.kode, "kriteria_terkunci");
  assert.equal((await api("admin", I + "kriteria/" + k1.id, "DELETE")).j.kode, "kriteria_terkunci");
  await assert.rejects(E.DB.prepare("UPDATE acara_nilai SET skor = 1").run(), /tidak boleh/);

  // penilai hanya melihat nilainya sendiri; admin acara melihat kemajuan, bukan nilai; skor gabungan belum keluar
  const w = await ok("wilayah", P);
  assert.deepEqual([w.nilai, w.penilai, w.hasil, w.lengkap, w.terkunci], [[], [], null, false, true]);
  const a = await ok("admin", P);
  assert.deepEqual([a.nilai, a.hasil, a.penilai.map((x) => x.dinilai), a.selesai, a.perlu], [[], null, [1, 0], 1, 4]);
  assert.equal(JSON.stringify(a).includes('"skor"'), false);
  assert.equal((await ok("kurator", P)).nilai.length, 2);
  // mundur dari satu calon: beralasan, tercatat, tidak bisa sesudah menilai, dan sesudah mundur tidak bisa menilai
  assert.equal((await api("kurator", N(c1.id) + "/mundur", "POST", { alasan: "Sudah menilai" })).j.kode, "mundur_tidak_sah");
  assert.equal((await api("kurator", N(c2.id) + "/mundur", "POST", {})).status, 422);
  await ok("kurator", N(c2.id) + "/mundur", "POST", { alasan: "Calon ini mitra kerja saya" }, 201);
  assert.equal((await api("kurator", N(c2.id), "PUT", lembar(1, 1))).j.kode, "nilai_tidak_sah");
  assert.equal((await ok("admin", P)).mundur[0].alasan, "Calon ini mitra kerja saya");
  assert.deepEqual((await ok("wilayah", P)).mundur, [], "alasan mundur penilai lain tidak tampak");
  await ok("wilayah", N(c1.id), "PUT", lembar(60, 50), 201);
  assert.equal((await ok("kurator", P)).hasil, null, "masih ada lembar yang belum selesai");
  await ok("wilayah", N(c2.id), "PUT", lembar(90, 100), 201);
  // A: 0,6 x 70 + 0,4 x 60 = 66; B: hanya satu penilai tersisa = 0,6 x 90 + 0,4 x 100 = 94
  const h = await ok("kurator", P);
  assert.equal(h.lengkap, true);
  assert.deepEqual(h.hasil, [{ calon_id: c2.id, penilai: 1, skor: 94 }, { calon_id: c1.id, penilai: 2, skor: 66 }]);
  assert.deepEqual((await ok("admin", P)).hasil, h.hasil);
  assert.equal(h.nilai.length, 2, "tetap hanya nilai sendiri");
  // penilai bukan panitia: masuk ruang, tetapi rute ringkas tidak membawa penilaian
  const ringkas = await ok("kurator", K);
  assert.deepEqual([ringkas.hak.penilai, ringkas.hak.panitia], [true, false]);
  for (const kata of ["kriteria", "bobot", "skor", "calon", "Calon karangan", "Calon ini mitra"]) assert.equal(JSON.stringify(ringkas).includes(kata), false, kata);
});

test("butir 76: temu proyek dan pemodal hanya untuk admin acara dan kedua pihak", async () => {
  const I = K + "/isi/temu", T = K + "/temu";
  const badan = { proyek: "Proyek karangan surya", surel_proyek: A.anggota.surel, pemodal: "Pemodal karangan", surel_pemodal: A.pengurus.surel };
  assert.equal((await api("anggota", I, "POST", badan)).status, 403);
  assert.equal((await api("admin", I, "POST", { ...badan, surel_pemodal: A.anggota.surel })).status, 422, "dua pihak harus berbeda");
  assert.equal((await api("admin", I, "POST", { proyek: "Tanpa pihak", pemodal: "Tanpa pihak" })).status, 422);
  const m = await ok("admin", I, "POST", badan, 201);
  const m2 = await ok("admin", I, "POST", { ...badan, proyek: "Proyek karangan bayu", surel_proyek: A.wilayah.surel, surel_pemodal: A.kurator.surel }, 201);
  const J = (id) => `${T}/${id}/jawab`;
  // belum ada usulan jadwal: belum bisa dijawab
  assert.equal((await api("anggota", J(m.id), "POST", { jawaban: "setuju" })).status, 409);
  await ok("admin", I + "/" + m.id, "PUT", { jadwal: "2027-06-01T13:00", tempat: "Meja karangan 3" });
  // pihak lain, pihak baris lain, dan orang luar: 404, dan tidak ada yang bocor
  for (const s of ["luar", "wilayah", "kurator", "admin"]) assert.equal((await api(s, J(m.id), "POST", { jawaban: "setuju" })).status, 404, s);
  assert.equal((await api("luar", T)).status, 404);
  assert.equal((await api("luar", K)).status, 404);
  const w = await ok("wilayah", T);
  assert.deepEqual([w.baris.length, w.baris[0].id, w.baris[0].pihak, w.kelola], [1, m2.id, "proyek", false]);
  assert.equal(JSON.stringify(w).includes("surya"), false);
  // tiap pihak menjawab atas namanya sendiri; surel dan nama akun pihak lain tidak ikut
  assert.equal((await api("anggota", J(m.id), "POST", { jawaban: "mungkin" })).status, 422);
  await ok("anggota", J(m.id), "POST", { jawaban: "setuju" });
  await ok("pengurus", J(m.id), "POST", { jawaban: "tolak", catatan: "Minta sesudah pukul tiga" });
  const p = await ok("anggota", T);
  assert.deepEqual([p.baris.length, p.baris[0].pihak, p.baris[0].jawab_proyek, p.baris[0].jawab_pemodal, p.baris[0].catatan_pemodal, p.baris[0].proyek_nama, p.baris[0].pemodal_nama],
    [1, "proyek", "setuju", "tolak", "Minta sesudah pukul tiga", null, null]);
  for (const kata of [A.pengurus.surel, A.anggota.surel, "proyek_akun", "pemodal_akun"]) assert.equal(JSON.stringify(p).includes(kata), false, kata);
  // jadwal diubah admin acara: jawaban kedua pihak kembali belum; hasil hanya ditulis admin acara
  await ok("admin", I + "/" + m.id, "PUT", { jadwal: "2027-06-01T15:30" });
  const a = await ok("admin", T);
  const baris = a.baris.find((x) => x.id === m.id);
  assert.deepEqual([a.baris.length, baris.jawab_proyek, baris.jawab_pemodal, baris.catatan_pemodal, typeof baris.proyek_nama], [2, "belum", "belum", null, "string"]);
  await ok("admin", I + "/" + m.id, "PUT", { hasil: "Sepakat bertukar dokumen." });
  assert.equal((await ok("pengurus", T)).baris[0].hasil, "Sepakat bertukar dokumen.");
  // tidak masuk rute ringkas ruang, daftar ruang, atau kalender
  const ringkas = await ok("anggota", K);
  assert.equal(ringkas.hak.temu, true);
  for (const s of [JSON.stringify(ringkas), JSON.stringify(await ok("anggota", R)), JSON.stringify(await ok("anggota", "/api/kalender-gabungan?dari=2027-05-01&sampai=2027-06-30"))])
    for (const kata of ["Proyek karangan", "Pemodal karangan", "Meja karangan", "Sepakat"]) assert.equal(s.includes(kata), false, kata);
});

test("templat: turnamen untuk arsip (butir 75), naskah demo dan daftar periksa di rakernas (butir 64)", async () => {
  const muat = await ok("admin", "/api/admin/muat/acara-ruang", "POST", { nama_berkas: "karangan.json", sha256: "e".repeat(64), pratinjau: false,
    baris: [{ kode: "turnamen-arsip", nama: "Turnamen karangan", templat: "turnamen", status: "selesai", mulai: "2026-08-01", akses: "semua" }] }, 201);
  assert.ok(muat.muatan_id);
  const t = (await ok("anggota", R + "/turnamen-arsip")).ruang;
  assert.deepEqual([t.templat, t.status, t.hitung_mundur], ["turnamen", "selesai", null]);
  assert.equal((await buat("rakernas-t6", { templat: "rakernas", mulai: "2027-09-10T09:00" })).status, 201);
  const tugas = (await ok("admin", R + "/rakernas-t6")).tugas;
  assert.equal(tugas.find((x) => x.judul === "acara.tugas.naskah_demo").tenggat, "2027-08-27");
  for (const k of ["periksa_akun", "periksa_isi", "gladi_demo", "periksa_cadangan"]) assert.ok(tugas.some((x) => x.judul === "acara.tugas." + k), k);
});
