// REKOMENDASI-150 nomor 117, 119, 120, 122: antrean bukti bayar, syarat teguran sekaligus, kabar lonceng per utas, sponsor di kas dan sisa kuota.
// worker.fetch utuh + D1 lokal nyata; tiap kabar diuji juga TIDAK sampai ke akun lain.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, panggil } from "./fixture/gelombang4.mjs";
import { calonTegur } from "../public/inti/tegur.js";

let E, tutup, P, lain;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const isi = async (s, ...b) => (await q(s, ...b).run()).meta.last_row_id;
const api = async (a, jalur, metode, badan) => { const r = await panggil(E, a?.cookie ?? null, jalur, { metode, badan }); return { ...(r.json ?? {}), status: r.status }; };
const baru = async () => { const a = await buatAkun(E, "anggota"); a.cookie = await buatSesi(E, a); return a; };
const lonceng = async (a, jenis) => (await api(a, "/api/pemberitahuan")).butir.filter((x) => x.jenis.startsWith(jenis));

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  P = await semuaPeran(E);
  lain = await baru();
});
after(async () => { await tutup?.(); });

test("117: daftar bukti pendaftaran yang menunggu lintas status; anggota dan tamu ditolak", async () => {
  const p = await isi("INSERT INTO pendaftaran (jenis, status, nama, surel, hp, rinci, iuran, token_hash, setuju_pdp, diputus_pada) VALUES ('individu', 'disetujui', 'Calon Uji', 'c@uji.test', '0800000000', '{}', 1000, ?, 1, unixepoch())", "a".repeat(64));
  const b = await isi("INSERT INTO pendaftaran_bukti (pendaftaran_id, kunci_r2, tipe, ukuran) VALUES (?, 'pendaftaran/uji', 'image/png', 10)", p);
  const r = await api(P.admin, "/api/admin/pendaftaran?bukti=menunggu");
  assert.equal(r.status, 200);
  assert.deepEqual(r.baris.map((x) => [x.bid, x.id, x.nama, x.iuran]), [[b, p, "Calon Uji", 1000]]);
  assert.equal((await api(P.anggota, "/api/admin/pendaftaran?bukti=menunggu")).status, 403);
  assert.equal((await api(null, "/api/admin/pendaftaran?bukti=menunggu")).status, 401);
  await q("UPDATE pendaftaran_bukti SET status = 'ditolak', diputus_pada = unixepoch() WHERE id = ?", b).run();
  assert.deepEqual((await api(P.admin, "/api/admin/pendaftaran?bukti=menunggu")).baris, []);
});

test("119: hanya tagihan terbuka lewat 30 Juni tahun berikutnya, belum dua teguran, belum ditegur pada tanggal itu", () => {
  const t = (anggota_id, tahun, status = "terbuka") => ({ anggota_id, tahun, status });
  const baris = [t("a", 2025), t("b", 2026), t("c", 2025, "menunggu"), t("d", 2025), t("e", 2025), t("f", 2025, "lunas"), { ...t("g", 2025), bukti_menunggu: 1 }, { ...t("h", 2025), sudah_bayar: 1 }];
  const g = [{ anggota_id: "d", tahun: 2025, tanggal: "2026-08-01" }, { anggota_id: "d", tahun: 2025, tanggal: "2026-09-01" }, { anggota_id: "e", tahun: 2025, tanggal: "2026-12-29" }];
  assert.deepEqual(calonTegur(baris, g, "2026-12-29").map((x) => [x.anggota_id, x.ke]), [["a", 1]]);
  assert.deepEqual(calonTegur(baris, g, "2026-06-30"), []);
});

test("120: balasan diskusi ke pemilik komentar saja, satu butir per utas; balasan tersembunyi tidak", async () => {
  const a = P.anggota;
  const induk = await isi("INSERT INTO diskusi_komentar (jenis, sasaran_id, akun_id, isi) VALUES ('isu', 'isu-uji', ?, 'komentar saya')", a.id);
  const balas = (oleh, tersembunyi = 0) => isi("INSERT INTO diskusi_komentar (jenis, sasaran_id, akun_id, induk_id, isi, tersembunyi) VALUES ('isu', 'isu-uji', ?, ?, 'balasan', ?)", oleh.id, induk, tersembunyi);
  await balas(a); await balas(lain, 1);
  assert.deepEqual(await lonceng(a, "diskusi_balas"), []);
  await balas(lain); const n = await balas(lain);
  const [k] = await lonceng(a, "diskusi_balas");
  assert.deepEqual([k.jumlah, k.tautan, k.kunci], [2, "/diskusi?jenis=isu&id=isu-uji", `diskusi_balas:${n}`]);
  assert.deepEqual(await lonceng(lain, "diskusi_balas"), []);
});

test("120: putusan usulan ke pengusul saja, dan hilang bila dokumennya tidak lagi terbit", async () => {
  const dok = "masukan-meti-ruu-ebet";
  await q("UPDATE kons_dokumen SET status = 'terbit' WHERE id = ?", dok).run();
  const u = await isi("INSERT INTO kons_utas (dokumen_id, jenis, teks_ganti, isi, akun_id) VALUES (?, 'butir_baru', 'butir', 'alasan usulan', ?)", dok, P.anggota.id);
  assert.equal((await api(P.admin, `/api/konsultasi/utas/${u}/putus`, "POST", { aksi: "ditolak", catatan: "Sudah diatur" })).status, 200);
  const [k] = await lonceng(P.anggota, "usul_");
  assert.deepEqual([k.jenis, k.alasan, k.tautan], ["usul_ditolak", "Sudah diatur", `/regulasi?kd=${dok}#konsultasi`]);
  assert.deepEqual(await lonceng(lain, "usul_"), []);
  await q("UPDATE kons_dokumen SET status = 'arsip' WHERE id = ?", dok).run();
  assert.deepEqual(await lonceng(P.anggota, "usul_"), []);
});

test("120: pesan kotak masuk hanya ke peserta penerima, hilang sesudah utasnya dibaca", async () => {
  const a = await baru(), b = await baru();
  const c = await isi("INSERT INTO surat_percakapan (pembuat, tujuan_akun, status) VALUES (?, ?, 'aktif')", a.id, b.id);
  await isi("INSERT INTO surat_pesan (percakapan_id, akun_id, sisi, isi) VALUES (?, ?, 'pembuat', 'halo')", c, a.id);
  const [k] = await lonceng(b, "surat_baru");
  assert.deepEqual([k.jumlah, k.tautan], [1, `/kotak-masuk?c=${c}`]);
  for (const x of [a, lain, P.admin]) assert.deepEqual(await lonceng(x, "surat_baru"), []);
  assert.equal((await api(b, `/api/surat/${c}`)).status, 200);
  assert.deepEqual(await lonceng(b, "surat_baru"), []);
});

test("122: sponsor lunas masuk kas sekali dengan sumbernya; sisa kuota turun saat sepakat dan tidak dihitung ganda", async () => {
  const acara = async () => (await api(P.admin, "/api/admin/kas")).baris.filter((x) => x.sumber === "sponsor");
  const ruang = await isi("INSERT INTO acara_ruang (kode, nama, templat) VALUES ('uji-spo', 'Acara sponsor', 'seminar')");
  const paket = await isi("INSERT INTO sponsor_paket (nama, manfaat, kuota, status, oleh) VALUES ('Emas', '[]', 2, 'terbit', ?)", P.admin.id);
  const minat = await isi("INSERT INTO sponsor_minat (lembaga, nama, surel, setuju, paket_id) VALUES ('PT Uji', 'Narahubung', 'n@uji.test', 1, ?)", paket);
  const sisa = async () => (await api(null, "/api/sponsor")).paket.find((x) => x.id === paket).sisa;
  assert.equal(await sisa(), 2);
  await q("UPDATE sponsor_minat SET status = 'sepakat' WHERE id = ?", minat).run();
  assert.equal(await sisa(), 1);
  const s = await isi("INSERT INTO acara_sponsor (ruang_id, nama, nilai_idr, status, minat_id, diubah) VALUES (?, 'PT Uji', 5000, 'pasti', ?, unixepoch())", ruang, minat);
  assert.equal(await sisa(), 1, "minat sepakat dan sponsor pasti = satu kursi");
  assert.deepEqual(await acara(), [], "belum lunas tidak masuk kas");
  await q("UPDATE acara_sponsor SET status = 'lunas' WHERE id = ?", s).run();
  const k = await acara();
  assert.deepEqual(k.map((x) => [x.jumlah, x.kategori, x.arah, x.uraian]), [[5000, "acara", "masuk", "PT Uji (uji-spo)"]]);
  assert.match(k[0].tanggal, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal((await api(P.anggota, "/api/admin/kas")).status, 403);
  // impor massal: tanpa diubah dan jejak per baris, ruang tanpa jadwal atau berjadwal jauh ke depan: tanggal = dibuat ruang
  const depan = await isi("INSERT INTO acara_ruang (kode, nama, templat, mulai) VALUES ('uji-depan', 'Acara depan', 'seminar', '2099-01-01')");
  for (const r of [ruang, depan]) await q("INSERT INTO acara_sponsor (ruang_id, nama, nilai_idr, status) VALUES (?, 'PT Impor', 7, 'lunas')", r).run();
  const { hari } = await q("SELECT date('now', '+7 hours') AS hari").first();
  assert.deepEqual((await acara()).filter((x) => x.jumlah === 7).map((x) => x.tanggal), [hari, hari]);
});

test("119: tagihan yang tahunnya sudah ditandai lunas di basis anggota bukan calon teguran", async () => {
  for (const [id, iuran] of [["tg-lunas", '{"2024":"1"}'], ["tg-belum", '{"2024":"0"}']]) {
    await q("INSERT INTO anggota_basis (id, nama, jenis, iuran) VALUES (?, ?, 'individu', ?)", id, id, iuran).run();
    await q("INSERT INTO iuran_tagihan (nomor, anggota_id, tahun, kategori, nominal, jatuh_tempo) VALUES (?, ?, 2024, 'individu', 1000, '2024-03-31')", "TG-" + id, id).run();
  }
  const d = await api(P.admin, "/api/iuran-tagihan/admin?status=terbuka");
  assert.deepEqual(calonTegur(d.baris, d.teguran, "2026-12-29").map((x) => x.anggota_id), ["tg-belum"]);
});
