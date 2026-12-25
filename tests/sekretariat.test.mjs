// Sekretariat (0086) lewat worker.fetch utuh, D1 LOKAL nyata. Semua data karangan.
// Rute: /api/persuratan/{serial,tindakan,wewenang,persetujuan,urai,keluar/:id/kode}, /api/surat-verifikasi/:kode, /api/sekretariat/*
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { buatAkun, buatSesi, panggil, semuaPeran } from "./fixture/gelombang4.mjs";
import { uraiUndangan } from "../src/urai_undangan.js";
import { tampakRahasia } from "../src/sekretariat.js";

let E, tutup, P, A2, KETUM, WAKIL;
const hari = (n = 0) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
const akunBaru = async (peran) => { const a = await buatAkun(E, peran); return { ...a, cookie: await buatSesi(E, a) }; };
before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { IP_SALT: "garam-uji" } }));
  P = await semuaPeran(E);
  [A2, KETUM, WAKIL] = [await akunBaru("admin"), await akunBaru("pengurus"), await akunBaru("pengurus")];
});
after(async () => { await tutup?.(); });
const api = (siapa, jalur, metode = "GET", badan) => panggil(E, siapa?.cookie, "/api" + jalur, { metode, badan });
const sur = (siapa, jalur, metode, badan) => api(siapa, "/persuratan" + jalur, metode, badan);
const sek = (siapa, jalur, metode, badan) => api(siapa, "/sekretariat" + jalur, metode, badan);
const draf = (lain = {}) => ({ perihal: "Perihal karangan", kepada: ["Penerima Karangan"], isi: { badan: "Isi karangan." }, tanggal: hari(), ...lain });
const buat = async (lain) => { const r = await sur(P.admin, "/keluar", "POST", draf(lain)); assert.equal(r.status, 201, r.teks); return r.json.id; };
const aksi = async (siapa, id, nama, badan = {}) => { const versi = (await sur(P.admin, "/keluar/" + id)).json.versi; return sur(siapa, `/keluar/${id}/${nama}`, "POST", { versi, ...badan }); };
const versiDari = async (id) => (await sur(P.admin, "/keluar/" + id)).json.versi;

test("hak: tamu, anggota, dan peran lain tidak membaca atau menulis apa pun", async () => {
  const baca = ["/persuratan/serial", "/persuratan/serial/1", "/persuratan/tindakan", "/persuratan/wewenang", "/persuratan/persetujuan", "/sekretariat/perwakilan", "/sekretariat/barang", "/sekretariat/barang/1", "/sekretariat/laporan", "/sekretariat/laporan/rakit?tahun=2026&triwulan=4", "/sekretariat/ringkasan", "/sekretariat/akun-resmi"];
  const tulis = [["/persuratan/serial", "POST"], ["/persuratan/serial/1/tanggal", "PUT"], ["/persuratan/wewenang", "POST"], ["/persuratan/wewenang/1/cabut", "POST"], ["/persuratan/persetujuan/1", "POST"], ["/persuratan/keluar/1/kode", "POST"], ["/persuratan/urai", "POST"],
    ["/sekretariat/perwakilan", "POST"], ["/sekretariat/perwakilan/1", "PATCH"], ["/sekretariat/perwakilan/1/laporan", "POST"], ["/sekretariat/barang", "POST"], ["/sekretariat/barang/1/mutasi", "POST"], ["/sekretariat/laporan/2026/4", "PUT"], ["/sekretariat/akun-resmi", "POST"], ["/sekretariat/akun-resmi/1", "PATCH"]];
  for (const s of [null, P.anggota, P.kurator, P.wilayah]) {
    for (const j of baca) assert.equal((await api(s, j)).status, s ? 403 : 401, j);
    for (const [j, m] of tulis) assert.equal((await api(s, j, m, {})).status, s ? 403 : 401, j);
  }
  // pengurus bukan pemegang wewenang: tidak melihat antrean, barang, atau akun resmi
  for (const j of ["/persuratan/persetujuan", "/persuratan/wewenang", "/persuratan/tindakan", "/sekretariat/barang", "/sekretariat/akun-resmi", "/sekretariat/ringkasan"]) assert.equal((await api(P.pengurus, j)).status, 403, j);
});

test("serial: satu draf per penerima, tanggal hanya mengubah yang masih draf", async () => {
  const r = await sur(P.admin, "/serial", "POST", { ...draf(), kepada: undefined, penerima: [{ kepada: "Lembaga Satu" }, { kepada: "Lembaga Dua" }] });
  assert.equal(r.status, 201, r.teks); assert.equal(r.json.jumlah, 2);
  const baris = (await sur(P.admin, "/serial/" + r.json.id)).json.baris;
  assert.deepEqual(baris.map((x) => x.kepada), [["Lembaga Satu"], ["Lembaga Dua"]]);
  assert.equal((await aksi(A2, baris[0].id, "periksa")).status, 200);
  const t = await sur(P.admin, `/serial/${r.json.id}/tanggal`, "PUT", { tanggal: hari(3) });
  assert.deepEqual(t.json, { diubah: 1, dilewati: 1 });
  assert.equal((await sur(P.admin, "/serial", "POST", { ...draf(), penerima: [{ kepada: "" }] })).status, 422);
});

test("persetujuan Ketua Umum: wajib sebelum nomor, bukan surat sendiri, pengganti berbatas tanggal; verifikasi hanya empat hal", async () => {
  assert.equal((await sur(P.admin, "/wewenang", "POST", { jenis: "utama", akun_id: KETUM.id, mulai: hari(-1) })).status, 403, "utama hanya super");
  assert.equal((await sur(P.super, "/wewenang", "POST", { jenis: "utama", akun_id: P.anggota.id, mulai: hari(-1) })).status, 422, "anggota tidak bisa");
  assert.equal((await sur(P.super, "/wewenang", "POST", { jenis: "utama", akun_id: KETUM.id, mulai: hari(-1) })).status, 201);
  const id = await buat({ sifat: "rahasia", perihal: "Perihal rahasia karangan" });
  assert.equal((await aksi(A2, id, "periksa")).status, 200);
  const n0 = await aksi(P.admin, id, "nomor");
  assert.equal(n0.status, 409); assert.equal(n0.json.kode, "belum_disetujui");
  await assert.rejects(E.DB.prepare("UPDATE srt_keluar SET status = 'bernomor' WHERE id = ?").bind(id).run(), /disetujui/);
  const antre = await sur(KETUM, "/persetujuan");
  assert.equal(antre.status, 200); assert.ok(antre.json.baris.some((x) => x.id === id));
  const v = await versiDari(id);
  assert.equal((await sur(A2, "/persetujuan/" + id, "POST", { versi: v, putusan: "setuju" })).status, 403, "admin tanpa wewenang");
  // pengganti di luar rentang tidak sah
  assert.equal((await sur(KETUM, "/wewenang", "POST", { jenis: "pengganti", akun_id: WAKIL.id, mulai: hari(5) })).status, 422, "tanpa batas");
  assert.equal((await sur(KETUM, "/wewenang", "POST", { jenis: "pengganti", akun_id: WAKIL.id, mulai: hari(5), selesai: hari(6) })).status, 201);
  assert.equal((await sur(WAKIL, "/persetujuan/" + id, "POST", { versi: v, putusan: "setuju" })).status, 403, "belum berlaku");
  assert.equal((await sur(KETUM, "/persetujuan/" + id, "POST", { versi: v, putusan: "tolak" })).status, 422, "tolak butuh catatan");
  assert.equal((await sur(KETUM, "/persetujuan/" + id, "POST", { versi: v, putusan: "setuju" })).status, 200);
  assert.equal((await sur(KETUM, "/persetujuan/" + id, "POST", { versi: v, putusan: "setuju" })).status, 409);
  const n = await aksi(P.admin, id, "nomor");
  assert.equal(n.status, 200, n.teks);
  assert.ok(await E.DB.prepare("SELECT 1 FROM jejak WHERE tabel = 'srt_keluar' AND baris_id = ? AND aksi = 'tinjau' AND siapa = ?").bind(String(id), KETUM.id).first());
  // surat yang ditulis pemegang wewenang sendiri
  assert.equal((await sur(P.super, "/wewenang", "POST", { jenis: "utama", akun_id: P.admin.id, mulai: hari(-1) })).status, 201);
  const sendiri = await buat();
  assert.equal((await aksi(A2, sendiri, "periksa")).status, 200);
  const s = await sur(P.admin, "/persetujuan/" + sendiri, "POST", { versi: await versiDari(sendiri), putusan: "setuju" });
  assert.equal(s.status, 403); assert.equal(s.json.kode, "setujui_sendiri");
  // tolak mengembalikan ke draf
  assert.equal((await sur(KETUM, "/persetujuan/" + sendiri, "POST", { versi: await versiDari(sendiri), putusan: "tolak", catatan: "Perbaiki karangan" })).status, 200);
  assert.equal((await sur(P.admin, "/keluar/" + sendiri)).json.status, "draf");

  const k = await sur(P.admin, `/keluar/${id}/kode`, "POST", {});
  assert.equal(k.status, 200, k.teks); assert.match(k.json.kode, /^[0-9a-f]{32}$/);
  assert.equal((await sur(P.admin, `/keluar/${id}/kode`, "POST", {})).json.kode, k.json.kode);
  const pub = await api(null, "/surat-verifikasi/" + k.json.kode);
  assert.equal(pub.status, 200, pub.teks);
  assert.deepEqual(Object.keys(pub.json).sort(), ["nomor", "perihal", "status", "tanggal"]);
  assert.equal(pub.json.perihal, null); assert.equal(pub.json.nomor, n.json.nomor);
  assert.equal((await api(null, "/surat-verifikasi/" + "0".repeat(32))).status, 404);
  assert.equal((await sur(P.admin, `/keluar/${sendiri}/kode`, "POST", {})).status, 404, "belum bernomor");
});

test("urai undangan: usulan dari aturan biasa, tanggal surat dan batas jawab tidak dikira hari acara", async () => {
  const teks = "Jakarta, 2 Januari 2027\nPerihal: Undangan forum karangan\nHari/Tanggal: Selasa, 12 Januari 2027\nPukul 09.30 WIB - selesai\nTempat: Gedung Contoh\nMohon konfirmasi paling lambat 8 Januari 2027.";
  assert.deepEqual(uraiUndangan(teks), { perihal: "Undangan forum karangan", tanggal: "2027-01-12", selesai: null, jam: "09:30", zona: "WIB", tempat: "Gedung Contoh", batas_jawab: "2027-01-08", tanggal_lain: ["2027-01-02"] });
  assert.equal(uraiUndangan("tanpa apa pun").tanggal, null);
  const r = await sur(P.admin, "/urai", "POST", { teks });
  assert.equal(r.json.perlu_konfirmasi, true);
});

test("perwakilan: wakil hanya melihat tugasnya, melapor, dan masuk kalender", async () => {
  const id = (await sek(P.admin, "/perwakilan", "POST", { judul: "Forum karangan", tanggal: hari(2), wakil_akun: WAKIL.id, cadangan_nama: "Cadangan Karangan", status: "ditugaskan" })).json.id;
  assert.equal((await sek(P.admin, "/perwakilan", "POST", { judul: "Forum lain", tanggal: hari(2), tugas_id: 999999 })).status, 422);
  assert.equal((await sek(WAKIL, "/perwakilan")).json.baris.length, 1);
  assert.equal((await sek(P.pengurus, "/perwakilan")).json.baris.length, 0);
  assert.equal((await sek(P.pengurus, `/perwakilan/${id}/laporan`, "POST", { laporan: "Laporan orang lain." })).status, 404);
  assert.equal((await sek(WAKIL, `/perwakilan/${id}/laporan`, "POST", { laporan: "Hasil forum karangan." })).status, 200);
  const kal = (siapa) => api(siapa, `/kalender-gabungan?dari=${hari()}&sampai=${hari(10)}`);
  assert.match((await kal(WAKIL)).teks, /Forum karangan/);
  assert.doesNotMatch((await kal(P.anggota)).teks, /Forum karangan/);
});

test("barang: stok dari mutasi, tidak boleh minus", async () => {
  const id = (await sek(P.admin, "/barang", "POST", { nama: "Plakat karangan", satuan: "buah" })).json.id;
  assert.equal((await sek(P.admin, `/barang/${id}/mutasi`, "POST", { jenis: "masuk", jumlah: 3, tanggal: hari() })).status, 201);
  assert.equal((await sek(P.admin, `/barang/${id}/mutasi`, "POST", { jenis: "keluar", jumlah: 1, tanggal: hari() })).status, 422, "tanpa penerima");
  assert.equal((await sek(P.admin, `/barang/${id}/mutasi`, "POST", { jenis: "keluar", jumlah: 4, tanggal: hari(), penerima: "Tamu karangan" })).status, 409);
  assert.equal((await sek(P.admin, `/barang/${id}`)).json.barang.sisa, 3);
  assert.equal((await sek(P.admin, "/barang/999999/mutasi", "POST", { jenis: "masuk", jumlah: 1, tanggal: hari() })).status, 404);
});

test("akun resmi: sandi, kode pemulihan, dan token ditolak di medan maupun di teks", async () => {
  const dasar = { layanan: "Surel karangan", pengenal: "info@contoh.example.org", pemegang: "Sekretariat", dua_langkah: "aplikasi" };
  for (const lain of [{ sandi: "x" }, { password: "x" }, { kode_pemulihan: "x" }, { token: "x" }, { catatan: "password: Karangan123" }, { pemulihan: "kode pemulihan = 1234-5678" }, { pengenal: "Zk9Qw2Lm7Rt4Yv8Bn3Hs6Dj1" }, { url: "https://u:p@contoh.example.org" }]) {
    const r = await sek(P.admin, "/akun-resmi", "POST", { ...dasar, ...lain });
    assert.equal(r.status, 422, JSON.stringify(lain)); assert.equal(r.json.kode, "rahasia_ditolak");
  }
  assert.equal((await E.DB.prepare("SELECT COUNT(*) AS n FROM sek_akun").first("n")), 0);
  assert.equal(tampakRahasia("Sandi disimpan di pengelola sandi milik sekretariat."), false);
  const r = await sek(P.admin, "/akun-resmi", "POST", { ...dasar, url: "https://contoh.example.org/masuk", pemulihan: "Minta pemegang membuka pengelola sandi." });
  assert.equal(r.status, 201, r.teks);
  assert.equal((await sek(P.admin, "/akun-resmi/" + r.json.id, "PATCH", { aktif: false })).status, 200);
});

test("ringkasan dan laporan: surat rahasia dan nama orang tidak ikut; terbit tidak ditimpa", async () => {
  await sur(P.admin, "/masuk/baru", "PUT", { pengirim: "Orang Karangan", perihal: "Surat rahasia masuk", diterima: hari(), sifat: "rahasia" });
  const r = await sek(P.admin, "/ringkasan");
  assert.equal(r.status, 200, r.teks);
  assert.match(r.json.teks, /Surat keluar bernomor: 0/, "satu-satunya surat bernomor bersifat rahasia");
  assert.doesNotMatch(r.json.teks, /rahasia|Orang Karangan|Perihal/i);
  const t = Math.floor((Number(hari().slice(5, 7)) - 1) / 3) + 1, th = hari().slice(0, 4);
  const d = await sek(P.admin, `/laporan/rakit?tahun=${th}&triwulan=${t}`);
  assert.doesNotMatch(d.json.isi, /rahasia|Orang Karangan/i);
  assert.equal((await sek(P.admin, `/laporan/${th}/${t}`, "PUT", { isi: d.json.isi, status: "draf" })).status, 200);
  assert.equal((await sek(P.pengurus, "/laporan")).json.baris.length, 0, "draf hanya admin");
  assert.equal((await sek(P.admin, `/laporan/${th}/${t}`, "PUT", { isi: d.json.isi, status: "terbit" })).status, 200);
  assert.equal((await sek(P.admin, `/laporan/${th}/${t}`, "PUT", { isi: "Ditimpa karangan.", status: "draf" })).status, 409);
  assert.equal((await sek(P.pengurus, "/laporan")).json.baris.length, 1);
});

test("perlu tindakan: surat terkirim 7 hari belum dijawab", async () => {
  const id = await buat({ perlu_jawab: true, tanggal: hari(-9) });
  assert.equal((await aksi(A2, id, "periksa")).status, 200);
  assert.equal((await sur(KETUM, "/persetujuan/" + id, "POST", { versi: await versiDari(id), putusan: "setuju" })).status, 200);
  assert.equal((await aksi(P.admin, id, "nomor")).status, 200);
  assert.equal((await aksi(P.admin, id, "kirim", { tgl_kirim: hari(-8), cara_kirim: "surel" })).status, 200);
  const r = (await sur(P.admin, "/tindakan")).json;
  assert.ok(r.belum_dijawab.some((x) => x.id === id && x.hari >= 7), JSON.stringify(r));
});
