// REKOMENDASI-150 butir 11 sampai 16: kabar lonceng, antrean wilayah, tutup/turunkan lowongan, akun pengurus tanpa jabatan. worker.fetch utuh + D1 lokal nyata.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv, minta } from "./_bantu.mjs";
import worker from "../src/worker.js";
import { sha, acak } from "../src/util.js";
import { tautanWa } from "../public/inti/hubungi_admin.js";

let E, tutup, ipn = 0, n = 0;
const id = {}, sesi = {};
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const isi = async (s, ...b) => (await q(s, ...b).run()).meta.last_row_id;
const satu = (s, ...b) => q(s, ...b).first();
async function buat(k, peran, prov = null) {
  id[k] = await isi("INSERT INTO akun (surel, nama, peran, cakupan_prov, status, garam, sandi, iterasi) VALUES (?,?,?,?,'aktif',?,?,100000)", `${k}@uji.test`, k, peran, prov, "a".repeat(32), "a".repeat(64));
  const token = acak(32);
  await q("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)", await sha(token), id[k], Math.floor(Date.now() / 1000) + 3600).run();
  sesi[k] = "sesi=" + token;
}
async function panggil(jalur, metode, k, badan) {
  const res = await worker.fetch(minta(jalur, { metode, badan, cookie: k ? sesi[k] : undefined, ip: `203.0.113.${++ipn % 250}` }), E, { waitUntil() {} });
  const t = await res.text();
  return { status: res.status, ...(t ? JSON.parse(t) : {}) };
}
const lonceng = async (k) => (await panggil("/api/pemberitahuan", "GET", k)).butir;
const jenis = async (k) => (await lonceng(k)).map((x) => x.jenis);
const lowongan = async (akun, prov, status = "terbit") => isi(
  "INSERT INTO lowongan (akun_id, organisasi_id, organisasi_nama, judul, kode_prov, teknologi, jenjang, tautan, status, diputus_pada, diputus_oleh) VALUES (?, 'org-uji', 'Org Uji', 'Teknisi surya', ?, 'surya', 'pemula', 'https://uji.test', ?, 1, ?)",
  id[akun], prov, status, id.admin);

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  for (const [k, p, v] of [["anggota", "anggota"], ["lain", "anggota"], ["wil31", "wilayah", "31"], ["wil32", "wilayah", "32"], ["pengurus", "pengurus"], ["pengurusAktif", "pengurus"], ["admin", "admin"], ["admin2", "admin"], ["super", "super"]]) await buat(k, p, v);
});
after(async () => { await tutup?.(); });

test("11: nomor WhatsApp dinormalkan ke 62, nomor tak sah ditolak", () => {
  for (const hp of ["0812-3456-789", "812 3456 789", "+62 812 3456 789", "0062 812 3456 789", "+62 (0)812 3456 789"]) {
    assert.equal(tautanWa(hp, "a b&c"), "https://wa.me/628123456789?text=a%20b%26c", hp);
  }
  assert.ok(tautanWa("+65 9123 4567", "x").startsWith("https://wa.me/6591234567?"));
  for (const hp of ["", null, "abc", "0812", "1".repeat(20)]) assert.equal(tautanWa(hp, "x"), null, String(hp));
});

test("12: antrean hanya provinsi milik admin wilayah, provinsi lain tidak bocor", async () => {
  await isi("INSERT INTO pendaftaran (token_hash, jenis, nama, surel, hp, prov, setuju_pdp) VALUES (?, 'individu', 'Pendaftar Uji', 'p@uji.test', '08123456789', '31', 1)", "a".repeat(64));
  await lowongan("anggota", "31", "menunggu");
  await lowongan("wil31", "31", "menunggu"); // kiriman sendiri tidak dihitung
  const ev = await isi("INSERT INTO event_usul (slug, akun_id, judul, jenis, tanggal, akhir, mode, lokasi, prov, uraian) VALUES ('u-acara-uji-1-abcdef', ?, 'Acara uji', 'seminar', '2099-01-01', '2099-01-01', 'tatap_muka', 'Gedung Uji', '31', 'Uraian acara uji')", id.anggota);
  await q("UPDATE event_usul SET status = 'menunggu', dikirim_pada = unixepoch() WHERE id = ?", ev).run();
  await isi("INSERT INTO setoran (akun_id, judul, jenis, topik, prov, tahun, penerbit, uraian, kunci, tipe, ukuran, hak, berbagi) VALUES (?, 'Laporan uji', 'laporan', 'surya', '31', 2026, 'Uji', 'uraian cukup panjang', 'setoran/uji-000001', 'pdf', 10, 1, 'semua')", id.anggota);

  const a = (await lonceng("wil31")).filter((x) => x.jenis.startsWith("wil_"));
  assert.deepEqual(a.map((x) => [x.jenis, x.jumlah]), [["wil_pendaftaran", 1], ["wil_acara", 1], ["wil_dokumen", 1], ["wil_lowongan", 1]]);
  assert.equal(a[0].tautan, "/meti-wilayah/31/kelola?tab=pendaftar");
  for (const k of ["wil32", "anggota", "lain"]) assert.ok(!(await jenis(k)).some((j) => j.startsWith("wil_")), k);
});

test("13: kabar suara untuk yang belum memilih saja, ganti jenis 24 jam sebelum tutup", async () => {
  const kini = Math.floor(Date.now() / 1000);
  const acara = async (selesai, judul) => {
    const a = await isi("INSERT INTO suara_acara (jenis, judul, uraian, pemilih, mulai, selesai, dibuat_oleh) VALUES ('jajak', ?, 'uraian cukup panjang', 'akun', ?, ?, ?)", judul, kini - 60, selesai, id.admin);
    for (const k of ["anggota", "lain"]) await q("INSERT INTO suara_pemilih (acara_id, akun_id, anggota_kunci) VALUES (?, ?, ?)", a, id[k], "akun:" + id[k]).run();
    await q("UPDATE suara_acara SET status = 'sah', dpt_pada = ?1, disahkan_pada = ?1, disahkan_oleh = ?2 WHERE id = ?3", kini, id.admin2, a).run();
    return a;
  };
  const jauh = await acara(kini + 7 * 86400, "Jajak jauh"), dekat = await acara(kini + 3600, "Jajak dekat");
  const suara = async (k) => (await lonceng(k)).filter((x) => x.jenis.startsWith("suara_")).map((x) => x.kunci).sort();
  assert.deepEqual(await suara("anggota"), [`suara_buka:${jauh}`, `suara_tutup:${dekat}`]);
  await q("UPDATE suara_pemilih SET sudah = 1 WHERE akun_id = ? AND acara_id = ?", id.anggota, dekat).run();
  assert.deepEqual(await suara("anggota"), [`suara_buka:${jauh}`]);
  assert.equal((await suara("lain")).length, 2);
  assert.deepEqual(await suara("wil32"), [], "bukan pemilih terdaftar");
});

test("14: hanya pemasang menutup, hanya admin pusat menurunkan", async () => {
  const l = await lowongan("anggota", "31"), terbit = async () => (await panggil("/api/kerja", "GET", "lain")).baris.map((x) => x.id);
  assert.equal((await panggil(`/api/kerja/${l}/tutup`, "POST", null, {})).status, 401);
  for (const k of ["lain", "admin", "wil31"]) assert.equal((await panggil(`/api/kerja/${l}/tutup`, "POST", k, {})).status, 404, k);
  assert.ok((await terbit()).includes(l));
  assert.equal((await panggil(`/api/kerja/${l}/tutup`, "POST", "anggota", {})).status, 200);
  assert.ok(!(await terbit()).includes(l));
  assert.equal((await panggil(`/api/kerja/${l}/tutup`, "POST", "anggota", {})).status, 404, "sudah tutup");

  const m = await lowongan("anggota", "31"), turun = { aksi: "turunkan", catatan: "tautan mati" };
  for (const k of ["anggota", "lain", "pengurus"]) assert.equal((await panggil(`/api/admin/kerja/${m}`, "POST", k, turun)).status, 403, k);
  assert.equal((await panggil(`/api/wilayah/admin/lowongan/${m}`, "POST", "wil31", turun)).status, 422);
  assert.equal((await panggil(`/api/admin/kerja/${m}`, "POST", "admin", { aksi: "turunkan" })).status, 422, "alasan wajib");
  assert.ok((await terbit()).includes(m));
  assert.equal((await panggil(`/api/admin/kerja/${m}`, "POST", "admin", turun)).status, 200);
  assert.ok(!(await terbit()).includes(m));
  assert.deepEqual(await satu("SELECT status, catatan_admin FROM lowongan WHERE id = ?", m), { status: "tolak", catatan_admin: "tautan mati" });
});

test("15: perkenalan, peminat, dan permintaan mentor hanya muncul pada akun yang dituju", async () => {
  const pk = await isi("INSERT INTO perkenalan (dari_akun, ke_jenis, ke_ref, ke_nama, tujuan, pesan, target_akun, dibuat, diubah) VALUES (?, 'orang', 'orang-uji', 'Sasaran', 'riset', 'pesan uji yang cukup panjang', ?, unixepoch(), unixepoch())", id.lain, id.anggota);
  // lewat rute sekretariat: belum ditanyakan = belum ada kabar
  assert.ok(!(await jenis("anggota")).includes("perkenalan_masuk"));
  for (const aksi of ["tinjau", "tanya"]) assert.equal((await panggil(`/api/admin/perkenalan/${pk}/${aksi}`, "POST", "admin", {})).status, 200, aksi);
  const l = await lowongan("anggota", "31");
  await isi("INSERT INTO kerja_minat (lowongan_id, akun_id) VALUES (?, ?)", l, id.lain);
  const m = await isi("INSERT INTO mentor (akun_id, bidang, uraian, status, diputus_pada, diputus_oleh) VALUES (?, 'data', 'uraian mentor yang cukup panjang', 'disetujui', unixepoch(), ?)", id.anggota, id.admin);
  const minta_ = await isi("INSERT INTO mentor_minta (akun_id, mentor_id, pesan) VALUES (?, ?, 'pesan permintaan mentor yang cukup panjang')", id.lain, m);
  const baru = ["perkenalan_masuk", "minat_lowongan", "mentor_minta"];
  assert.ok(!(await jenis("anggota")).includes("mentor_minta"), "belum disetujui admin");
  await q("UPDATE mentor_minta SET status = 'disetujui', diputus_pada = unixepoch(), diputus_oleh = ? WHERE id = ?", id.admin, minta_).run();
  const b = (await lonceng("anggota")).filter((x) => baru.includes(x.jenis));
  assert.deepEqual(b.map((x) => x.jenis), baru);
  assert.deepEqual(b.map((x) => x.tautan), ["/saya?pkn=masuk#syPerkenalan", "/kerja#pasang", "/portal#mentorPortal"]);
  for (const x of b) assert.match(x.kunci, new RegExp(`^${x.jenis}:1:\\d+$`));
  for (const k of ["lain", "admin", "pengurus", "wil32"]) assert.ok(!(await jenis(k)).some((j) => baru.includes(j)), k);
});

test("16: daftar pengurus tanpa jabatan aktif; turunkan lewat PATCH; diri sendiri dan super terakhir ditolak", async () => {
  const sk = await isi("INSERT INTO srt_keluar (jenis, perihal, tanggal, nomor, status, asal, pembuat, penyunting) VALUES ('sk','SK karangan','2026-01-01','0001/SK/UJI','bernomor','lama',?,?)", id.admin, id.admin);
  await isi("INSERT INTO pengurus_jabatan (sk_id, unit, jabatan, akun_id, mulai) VALUES (?, 'pusat', 'Ketua karangan', ?, '2026-01-01')", sk, id.pengurusAktif);
  await isi("INSERT INTO pengurus_jabatan (sk_id, unit, jabatan, akun_id, mulai, selesai) VALUES (?, 'pusat', 'Bekas ketua', ?, '2020-01-01', '2021-01-01')", sk, id.pengurus);
  const daftar = async (k) => panggil("/api/admin/akun?tanpa_jabatan=1", "GET", k);
  for (const k of ["anggota", "pengurus", "wil31"]) assert.equal((await daftar(k)).status, 403, k);
  assert.deepEqual((await daftar("admin")).akun.map((x) => x.nama), ["pengurus"]);

  assert.equal((await panggil(`/api/admin/akun/${id.admin}`, "PATCH", "admin", { peran: "anggota" })).status, 403);
  assert.notEqual((await panggil(`/api/admin/akun/${id.super}`, "PATCH", "super", { peran: "anggota" })).status, 200);
  assert.equal((await panggil(`/api/admin/akun/${id.pengurus}`, "PATCH", "admin", { peran: "anggota" })).status, 200);
  assert.deepEqual((await daftar("admin")).akun, []);

  // sesudah diturunkan tidak masuk DPT pengurus
  const kini = Math.floor(Date.now() / 1000);
  const a = await panggil("/api/admin/suara", "POST", "admin", { jenis: "keputusan", judul: "Keputusan pengurus", uraian: "uraian cukup panjang", pemilih: "pengurus", maks_pilihan: 1, mulai: kini + 3600, selesai: kini + 86400, calon: [{ nama: "Setuju" }, { nama: "Tidak" }] });
  assert.ok(a.id, JSON.stringify(a));
  assert.equal((await panggil(`/api/admin/suara/${a.id}/dpt`, "POST", "admin", {})).status, 200);
  assert.deepEqual((await q("SELECT akun_id FROM suara_pemilih WHERE acara_id = ?", a.id).all()).results.map((x) => x.akun_id), [id.pengurusAktif]);
});
