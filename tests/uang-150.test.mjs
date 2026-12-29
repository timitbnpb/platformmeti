// Alur uang rekomendasi 1, 3, 4, 5, 6, 8, 9: lewat worker.fetch utuh dan D1 lokal nyata. Semua nama dan nomor karangan.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, panggil } from "./fixture/gelombang4.mjs";
import * as hak from "../src/hak.js";
import { kategoriTagihan } from "../src/anggota_layanan.js";

const TARIF = { pelajar: 200000, individu: 350000, ngo: 500000, usaha_kecil: 1000000, usaha_besar: 2000000, utama: 5000000 };
const TH = Number(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 4)), PDF = "%PDF-1.4 uji";
let E, tutup, P, n = 0;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const satu = (s, ...b) => q(s, ...b).first();
const j = (o, m, u, badan) => panggil(E, o?.cookie ?? null, u, { metode: m, badan });
const hari = (x) => new Date(Date.now() + x * 864e5).toISOString().slice(0, 10);
const plus1 = (tgl) => { const d = new Date(tgl + "T00:00:00Z"); d.setUTCFullYear(d.getUTCFullYear() + 1); return d.toISOString().slice(0, 10); };
const orang = async () => { const a = await buatAkun(E); return { ...a, cookie: await buatSesi(E, a) }; };
// anggota berakun: baris basis + KTA
async function anggota({ jenis = "individu", ktaJenis = "individu", sampai = hari(20), taut = true } = {}) {
  const a = await orang(), aid = `m_uang${++n}`;
  await q("INSERT INTO anggota_basis (id, nama, jenis, akun_id) VALUES (?, ?, ?, ?)", aid, "Karangan " + n, jenis, taut ? a.id : null).run();
  const k = await q("INSERT INTO kta (akun_id, anggota_id, nomor_kta, jenis, nama_cetak, berlaku_sampai, status, nonce) VALUES (?, ?, ?, ?, 'Karangan', ?, 'aktif', 'aaaaaaaaaaaaaaaa')", a.id, aid, `METI-2020-IND-${String(n).padStart(5, "0")}`, ktaJenis, sampai).run();
  return { ...a, aid, kta: k.meta.last_row_id };
}
const sampai = async (a) => (await satu("SELECT berlaku_sampai AS s FROM kta WHERE id = ?", a.kta)).s;
const tagih = async (a, tahun, butir = {}) => {
  const r = await j(P.admin, "POST", "/api/iuran-tagihan/buat", { tahun, butir: [{ anggota_id: a.aid, ...butir }] });
  assert.equal(r.status, 201, r.teks);
  return satu("SELECT * FROM iuran_tagihan WHERE anggota_id = ? AND tahun = ?", a.aid, tahun);
};
const patch = (o, id, badan) => j(o, "PATCH", `/api/iuran-tagihan/${id}`, badan);
const bayarSendiri = async (a) => {
  const r = await q("INSERT INTO iuran_bayar (akun_id, kta_id, jalur, order_id, jenis, gross) VALUES (?, ?, 'midtrans', ?, 'individu', ?)", a.id, a.kta, `IU-uang-${++n}`, (await j(a, "GET", "/api/iuran")).json.tarif).run();
  return satu("SELECT * FROM iuran_bayar WHERE id = ?", r.meta.last_row_id);
};
const kas = async () => (await j(P.admin, "GET", "/api/admin/kas")).json;
const jejak = async (tabel, id) => (await satu("SELECT COUNT(*) AS n FROM jejak WHERE tabel = ? AND baris_id = ?", tabel, String(id))).n;

before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: {
    ASSETS: { fetch: async () => new Response(JSON.stringify({ kategori: Object.entries(TARIF).map(([kode, iuran_tahunan]) => ({ kode, iuran_tahunan, iuran_awal: iuran_tahunan })) })) },
    BERKAS: { put: async () => {}, get: async () => ({ body: PDF }), delete: async () => {} },
  } }));
  P = await semuaPeran(E);
});
after(async () => { await tutup?.(); });

test("1: tagihan terbuka membawa rekening; kosong = null; tanpa tagihan terbuka tidak dikirim", async () => {
  const a = await anggota(), t = await tagih(a, TH);
  assert.equal((await j(a, "GET", "/api/iuran-tagihan")).json.rekening, null);
  await q("INSERT INTO pengaturan_daftar (kunci, nilai) VALUES ('rekening_bank','Bank Uji'), ('rekening_nomor','000111'), ('rekening_nama','METI Uji')").run();
  assert.deepEqual((await j(a, "GET", "/api/iuran-tagihan")).json.rekening, { bank: "Bank Uji", nomor: "000111", nama: "METI Uji", catatan: "" });
  assert.equal((await patch(P.admin, t.id, { aksi: "batal", catatan: "uji batal" })).status, 200);
  assert.equal((await j(a, "GET", "/api/iuran-tagihan")).json.rekening, null);
  assert.equal((await j(null, "GET", "/api/iuran-tagihan")).status, 401);
});

test("3: tagihan tahun berjalan lunas memperpanjang KTA sekali; ulang 409; batal dan tahun lama tidak mengubah; milik sendiri ditolak", async () => {
  const a = await anggota(), lama = await sampai(a), t = await tagih(a, TH);
  assert.equal((await patch(a, t.id, { aksi: "lunas" })).status, 403);
  const r = await patch(P.admin, t.id, { aksi: "lunas" });
  assert.deepEqual([r.status, r.json.kta_sampai], [200, plus1(lama)]);
  assert.equal(await sampai(a), plus1(lama));
  assert.deepEqual([await jejak("iuran_tagihan", t.id), await jejak("kta", a.kta)], [1, 1]);
  assert.equal((await patch(P.admin, t.id, { aksi: "lunas" })).status, 409);
  assert.equal(await sampai(a), plus1(lama), "dua kali lunas tidak memperpanjang dua kali");
  assert.deepEqual([await jejak("iuran_tagihan", t.id), await jejak("kta", a.kta)], [1, 1]);

  const b = await anggota(), awal = await sampai(b), usang = await tagih(b, TH - 1), kini = await tagih(b, TH);
  const u = await patch(P.admin, usang.id, { aksi: "lunas" });
  assert.deepEqual([u.status, u.json.kta_sampai], [200, null]);
  assert.equal((await patch(P.admin, kini.id, { aksi: "batal", catatan: "uji batal" })).status, 200);
  assert.equal(await sampai(b), awal);
  assert.equal((await patch(P.admin, kini.id, { aksi: "lunas" })).status, 409, "yang dibatalkan tidak bisa dilunasi");

  const c = await anggota({ sampai: hari(-400) });
  assert.equal((await patch(P.admin, (await tagih(c, TH)).id, { aksi: "lunas" })).json.kta_sampai, plus1(hari(0)), "sudah lewat: dari hari ini");
  const d = await anggota();
  await q("UPDATE kta SET status = 'dicabut' WHERE id = ?", d.kta).run();
  assert.equal((await patch(P.admin, (await tagih(d, TH)).id, { aksi: "lunas" })).json.kta_sampai, null, "KTA dicabut tidak hidup lagi");

  await q("INSERT INTO anggota_basis (id, nama, jenis, akun_id) VALUES ('m_adm', 'Admin Uji', 'individu', ?)", P.admin.id).run();
  const sendiri = await tagih({ aid: "m_adm" }, TH);
  assert.equal((await patch(P.admin, sendiri.id, { aksi: "lunas" })).status, 409, "tagihan sendiri tidak dilunasi sendiri");
  assert.equal((await patch(P.super, sendiri.id, { aksi: "lunas" })).status, 200);
});

test("4: bayar mandiri menutup tagihan tahun berjalan dan menandai basis, sekali; tagihan tahun lampau tetap terbuka", async () => {
  const a = await anggota(), lama = await sampai(a), usang = await tagih(a, TH - 1), kini = await tagih(a, TH, { nominal: 360000 });
  const lihat = (await j(a, "GET", "/api/iuran")).json;
  assert.deepEqual([lihat.tarif, lihat.kta.tahun_iuran], [360000, TH], "jumlah mengikuti tagihan yang akan ditutup");
  const b = await bayarSendiri(a);
  assert.deepEqual(await hak.sistem.iuranOnlineSelesai(E, b.order_id, true), { ubah: 1 });
  const t = await satu("SELECT status, bayar_id FROM iuran_tagihan WHERE id = ?", kini.id);
  assert.deepEqual(t, { status: "lunas", bayar_id: b.id });
  assert.equal((await satu("SELECT status FROM iuran_tagihan WHERE id = ?", usang.id)).status, "terbuka");
  assert.deepEqual(JSON.parse((await satu("SELECT iuran FROM anggota_basis WHERE id = ?", a.aid)).iuran), { [TH]: "1" });
  assert.equal(await sampai(a), plus1(lama));
  // notifikasi berulang, juga sesudah tagihan baru terbit: tidak menutup dan tidak memperpanjang
  const depan = await tagih(a, TH + 1);
  assert.deepEqual(await hak.sistem.iuranOnlineSelesai(E, b.order_id, true), { ubah: 0 });
  assert.equal((await satu("SELECT status FROM iuran_tagihan WHERE id = ?", depan.id)).status, "terbuka");
  assert.equal(await sampai(a), plus1(lama));
  assert.equal((await patch(P.admin, kini.id, { aksi: "lunas" })).status, 409, "tagihan yang sudah tertutup tidak memperpanjang lagi");
  // tagihan tahun berikutnya adalah pembayaran lain
  assert.equal((await patch(P.admin, depan.id, { aksi: "lunas" })).json.kta_sampai, plus1(plus1(lama)));
});

test("4: jumlah kurang tidak menutup tagihan; gagal tidak mengubah apa pun; hak suara kembali bila tahun yang ditegur dibayar", async () => {
  const a = await anggota(), b = await bayarSendiri(a), t = await tagih(a, TH, { nominal: 900000 });
  await hak.sistem.iuranOnlineSelesai(E, b.order_id, true);
  assert.equal((await satu("SELECT status FROM iuran_tagihan WHERE id = ?", t.id)).status, "terbuka");
  assert.equal((await satu("SELECT iuran FROM anggota_basis WHERE id = ?", a.aid)).iuran, "{}");

  const c = await anggota(), tc = await tagih(c, TH), g = await bayarSendiri(c);
  await hak.sistem.iuranOnlineSelesai(E, g.order_id, false);
  assert.equal((await satu("SELECT status FROM iuran_tagihan WHERE id = ?", tc.id)).status, "terbuka");
  // teguran tahun berjalan baru sah sesudah 30 Juni tahun depan; tanggalnya disisipkan langsung
  await q("INSERT INTO iuran_teguran (anggota_id, tahun, ke, tanggal, cara) VALUES (?, ?, 1, ?, 'surel')", c.aid, TH, `${TH + 1}-07-02`).run();
  assert.equal((await j(c, "GET", "/api/iuran-tagihan")).json.berhak, false);
  // bukti transfer lewat rute admin
  await q("INSERT INTO iuran_bayar (akun_id, kta_id, jalur, bukti_kunci, bukti_tipe, jenis, gross) VALUES (?, ?, 'bukti', 'iuran/bukti/uji.pdf', 'application/pdf', 'individu', 350000)", c.id, c.kta).run();
  const id = (await satu("SELECT id FROM iuran_bayar WHERE akun_id = ? AND jalur = 'bukti'", c.id)).id;
  assert.equal((await j(P.admin, "POST", `/api/admin/iuran/${id}`, { aksi: "setuju" })).status, 200);
  assert.equal((await j(c, "GET", "/api/iuran-tagihan")).json.berhak, true);
});

test("5: pelajar yang disetujui ditagih dan memperpanjang dengan tarif pelajar; anggota lama bisa dikoreksi", async () => {
  await q("INSERT INTO pendaftaran (token_hash, jenis, nama, surel, hp, kota, prov, setuju_pdp, iuran) VALUES (?, 'pelajar', 'Pelajar Karangan', 'pelajar@karangan.test', '0800000001', 'Bandung', '32', 1, 100000)", "c".repeat(64)).run();
  const pid = (await satu("SELECT id FROM pendaftaran WHERE surel = 'pelajar@karangan.test'")).id;
  assert.equal((await j(P.admin, "POST", `/api/admin/pendaftaran/${pid}/setujui`, {})).status, 200);
  const b = await satu("SELECT id, jenis, akun_id FROM anggota_basis WHERE surel = 'pelajar@karangan.test'");
  assert.equal(b.jenis, "individu");
  const t = await tagih({ aid: b.id }, TH);
  assert.deepEqual([t.kategori, t.nominal], ["pelajar", 200000]);
  await q("INSERT INTO kta (akun_id, anggota_id, nomor_kta, jenis, nama_cetak, berlaku_sampai, status, nonce) VALUES (?, ?, 'METI-2020-IND-99999', 'individu', 'Pelajar Karangan', ?, 'aktif', 'aaaaaaaaaaaaaaaa')", b.akun_id, b.id, hari(10)).run();
  await q("UPDATE akun SET status = 'aktif', garam = ?, sandi = ?, iterasi = 100000 WHERE id = ?", "a".repeat(32), "a".repeat(64), b.akun_id).run();
  await patch(P.admin, t.id, { aksi: "batal", catatan: "uji batal" });
  const pel = { id: b.akun_id }; pel.cookie = await buatSesi(E, pel);
  assert.equal((await j(pel, "GET", "/api/iuran")).json.tarif, 200000, "perpanjangan mandiri juga tarif pelajar");
  const ingat = (await j(P.admin, "GET", "/api/admin/iuran-ingat")).json.baris.find((x) => x.nama === "Pelajar Karangan");
  assert.equal(ingat.tarif, 200000);

  const lama = await anggota(), tl = await tagih(lama, TH);
  assert.deepEqual([tl.kategori, tl.nominal], ["individu", 350000], "tanpa pendaftaran: seperti sebelumnya");
  assert.equal((await patch(lama, tl.id, { aksi: "kategori", kategori: "pelajar" })).status, 403);
  assert.equal((await patch(P.admin, tl.id, { aksi: "kategori", kategori: "gratis" })).status, 422);
  assert.equal((await patch(P.admin, tl.id, { aksi: "kategori", kategori: "pelajar", nominal: 1 })).status, 200);
  assert.deepEqual(await satu("SELECT kategori, nominal FROM iuran_tagihan WHERE id = ?", tl.id), { kategori: "pelajar", nominal: 200000 });
  assert.equal((await tagih(lama, TH + 1)).kategori, "pelajar", "koreksi terbawa ke tahun berikutnya");
  await patch(P.admin, tl.id, { aksi: "lunas" });
  assert.equal((await patch(P.admin, tl.id, { aksi: "kategori", kategori: "individu" })).status, 409, "yang lunas tidak diubah");
});

test("5: urutan kategori: koreksi tagihan lalu atas pendaftaran, pilihan admin per jenis, tagihan lalu, bawaan; jenis basis yang diubah admin menang", () => {
  const k = (jenis, daftar, lalu, cadangan) => kategoriTagihan({ jenis, daftar, lalu }, cadangan);
  assert.equal(k("perusahaan", "usaha_besar", null, "usaha_kecil"), "usaha_besar");
  assert.equal(k("perusahaan", null, "usaha_besar", "usaha_kecil"), "usaha_kecil");
  assert.equal(k("perusahaan", null, null), null);
  assert.equal(k("utama", "pelajar", null), "utama");
  assert.equal(k("individu", "pelajar", "individu"), "individu", "bekas pelajar yang dikoreksi admin");
  assert.equal(k("perusahaan", "usaha_kecil", "usaha_besar", "usaha_kecil"), "usaha_besar");
  assert.equal(k("utama", "utama", "individu"), "utama", "tagihan lalu yang tidak cocok jenis basis diabaikan");
  assert.equal(k("organisasi", null, null), "ngo");
  assert.equal(kategoriTagihan(undefined), null);
});

const kirimBukti = async (a) => (await q("INSERT INTO iuran_bayar (akun_id, kta_id, jalur, bukti_kunci, bukti_tipe, jenis, gross) VALUES (?, ?, 'bukti', 'iuran/bukti/uji.pdf', 'application/pdf', 'individu', 350000)", a.id, a.kta).run()).meta.last_row_id;
const putus = (id, badan) => j(P.admin, "POST", `/api/admin/iuran/${id}`, badan);
const totalKas = async () => (await kas()).bulan.reduce((s, x) => s + x.sistem, 0);

test("cacat 1: satu transfer yang dikirim lewat dua pintu hanya sekali memperpanjang KTA dan sekali masuk kas", async () => {
  const a = await anggota(), lama = await sampai(a), t = await tagih(a, TH), k0 = await totalKas();
  await q("UPDATE iuran_tagihan SET status = 'menunggu', bukti_kunci = 'tagihan/bukti/uji.pdf' WHERE id = ?", t.id).run();
  const id = await kirimBukti(a), r = await patch(P.admin, t.id, { aksi: "lunas" });
  assert.deepEqual([r.status, r.json.kode], [409, "iuran_bukti_menunggu"]);
  assert.deepEqual([(await satu("SELECT status FROM iuran_tagihan WHERE id = ?", t.id)).status, await sampai(a), await jejak("iuran_tagihan", t.id), await totalKas()], ["menunggu", lama, 0, k0]);
  assert.equal((await putus(id, { aksi: "setuju" })).status, 200);
  const u = await patch(P.admin, t.id, { aksi: "lunas" });
  assert.deepEqual([u.status, u.json.kode], [409, "konflik"], "tagihan sudah tertutup oleh bukti itu");
  assert.deepEqual([await sampai(a), await totalKas()], [plus1(lama), k0 + 350000]);

  // bukti ditolak: tagihan bisa dilunasi lagi, tetap sekali
  const b = await anggota(), lamaB = await sampai(b), tb = await tagih(b, TH), idB = await kirimBukti(b), k1 = await totalKas();
  assert.equal((await patch(P.admin, tb.id, { aksi: "lunas" })).status, 409);
  assert.equal((await putus(idB, { aksi: "tolak", alasan: "sudah lewat tagihan" })).status, 200);
  assert.equal((await patch(P.admin, tb.id, { aksi: "lunas" })).json.kta_sampai, plus1(lamaB));
  assert.equal(await totalKas(), k1 + 350000);

  // pesanan daring yang ditinggalkan tidak mengunci tagihan; bila uangnya benar masuk, itu pembayaran kedua dan dihitung
  const c = await anggota(), lamaC = await sampai(c), tc = await tagih(c, TH), o = await bayarSendiri(c), k2 = await totalKas();
  assert.equal((await patch(P.admin, tc.id, { aksi: "lunas" })).status, 200);
  await hak.sistem.iuranOnlineSelesai(E, o.order_id, true);
  assert.deepEqual([await sampai(c), await totalKas()], [plus1(plus1(lamaC)), k2 + 700000]);
});

test("cacat 2: tagihan yang dilunasi admin tetap di kas walau sesudahnya ada perpanjangan mandiri untuk tahun yang sama; pembayaran yang mendahului tagihan tidak dihitung dua kali", async () => {
  const mulai = (tgl) => { const d = new Date(tgl + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.getUTCFullYear(); };
  const a = await anggota({ sampai: hari(-30) }), k0 = await totalKas(), sesudah = plus1(hari(0));
  const t = await tagih(a, mulai(sesudah));
  assert.equal((await patch(P.admin, t.id, { aksi: "lunas" })).json.kta_sampai, sesudah);
  assert.equal(await totalKas(), k0 + 350000);
  await hak.sistem.iuranOnlineSelesai(E, (await bayarSendiri(a)).order_id, true);
  assert.deepEqual([await sampai(a), await totalKas()], [plus1(sesudah), k0 + 700000]);

  // pembayaran lama (basis belum ditandai), lalu tagihan tahun yang sama dilunasi: uang yang sama
  const b = await anggota({ sampai: hari(-30) }), k1 = await totalKas();
  await hak.sistem.iuranOnlineSelesai(E, (await bayarSendiri(b)).order_id, true);
  await q("UPDATE anggota_basis SET iuran = '{}' WHERE id = ?", b.aid).run();
  const kini = await sampai(b), tb = await tagih(b, mulai(hari(0))), r = await patch(P.admin, tb.id, { aksi: "lunas" });
  assert.deepEqual([r.status, r.json.kta_sampai, await sampai(b), await totalKas()], [200, null, kini, k1 + 350000]);
});

test("cacat 3: bekas pelajar yang dikoreksi admin tetap individu; pelajar dengan tagihan lama individu bisa dikoreksi kembali", async () => {
  const pelajar = async (h) => {
    const a = await anggota();
    await q("INSERT INTO pendaftaran (token_hash, jenis, nama, surel, hp, setuju_pdp, status, diputus_pada, akun_id) VALUES (?, 'pelajar', 'Pelajar', ?, '0800000003', 1, 'disetujui', unixepoch(), ?)", h.repeat(64), h + "@pelajar.test", a.id).run();
    return a;
  };
  const tarif = async (a) => (await j(a, "GET", "/api/iuran")).json.tarif;
  const a = await pelajar("1"), t = await tagih(a, TH);
  assert.equal(t.kategori, "pelajar");
  assert.equal((await patch(P.admin, t.id, { aksi: "kategori", kategori: "individu" })).status, 200);
  assert.equal((await patch(P.admin, t.id, { aksi: "lunas" })).status, 200);
  assert.equal(await tarif(a), 350000);
  assert.deepEqual(((x) => [x.kategori, x.nominal])(await tagih(a, TH + 1)), ["individu", 350000]);

  // tagihan lama yang terlanjur individu dan sudah lunas: satu koreksi di tagihan berikutnya cukup
  const b = await pelajar("2"), lama = await tagih(b, TH, { kategori: "individu" });
  await patch(P.admin, lama.id, { aksi: "lunas" });
  const depan = await tagih(b, TH + 1);
  assert.equal((await patch(P.admin, depan.id, { aksi: "kategori", kategori: "pelajar" })).status, 200);
  assert.equal((await patch(P.admin, depan.id, { aksi: "lunas" })).status, 200);
  assert.equal(await tarif(b), 200000);
  assert.equal((await tagih(b, TH + 2)).kategori, "pelajar");
  // tagihan yang dibatalkan tidak ikut menentukan
  const c = await pelajar("3"), batal = await tagih(c, TH, { kategori: "individu" });
  await patch(P.admin, batal.id, { aksi: "batal", catatan: "uji batal" });
  assert.equal(await tarif(c), 200000);
});

test("6: tiap jalur penerimaan muncul tepat sekali di kas dan saldo cocok; catatan manual serupa hanya diperingatkan", async () => {
  const awal = await kas(), saldo0 = awal.bulan.at(-1).saldo;
  // 1 perpanjangan mandiri yang menutup tagihan, 2 tagihan lunas, 3 pendaftaran daring (juga berbukti), 4 bukti pendaftaran, 5 acara
  const a = await anggota(); await tagih(a, TH); await hak.sistem.iuranOnlineSelesai(E, (await bayarSendiri(a)).order_id, true);
  const b = await anggota(); await patch(P.admin, (await tagih(b, TH, { nominal: 351000 })).id, { aksi: "lunas" });
  const daftar = async (iuran, h) => (await q("INSERT INTO pendaftaran (token_hash, jenis, nama, surel, hp, setuju_pdp, bayar, iuran) VALUES (?, 'individu', 'Daftar', ?, '0800000002', 1, 'lunas', ?)", h.repeat(64), h + "@karangan.test", iuran).run()).meta.last_row_id;
  const bukti = (id) => q("INSERT INTO pendaftaran_bukti (pendaftaran_id, kunci_r2, tipe, ukuran, status, diputus_pada) VALUES (?, 'daftar/x.pdf', 'application/pdf', 10, 'diterima', unixepoch())", id).run();
  const d1 = await daftar(452000, "d"), d2 = await daftar(453000, "e"), d3 = await daftar(null, "f");
  await bukti(d1); await bukti(d2); await bukti(d2); await bukti(d3);
  await q("INSERT INTO pembayaran_online (order_id, pendaftaran_id, gross, status, diubah) VALUES ('DF-uji-0001', ?, 452000, 'lunas', unixepoch())", d1).run();
  await q("INSERT INTO acara_bayar (event_id, akun_id, jumlah, kunci, tipe, status, diputus_pada) VALUES ('acara-uji', ?, 75000, 'acara/x.pdf', 'application/pdf', 'setuju', unixepoch()), ('acara-uji', ?, 76000, 'acara/y.pdf', 'application/pdf', 'tolak', unixepoch())", a.id, b.id).run();
  const r = await kas(), rp = 350000 + 351000 + 452000 + 453000 + 75000;
  assert.equal(r.total - awal.total, 5);
  assert.equal(r.bulan.at(-1).saldo - saldo0, rp);
  const hitung = async (sumber, jumlah) => (await kasSemua()).filter((x) => x.sumber === sumber && x.jumlah === jumlah).length;
  for (const [s, jml] of [["tagihan", 351000], ["daftar", 452000], ["daftar_bukti", 453000], ["acara", 75000]]) assert.equal(await hitung(s, jml), 1, s);
  assert.equal(await hitung("acara", 76000), 0, "bukti yang ditolak tidak masuk");
  assert.equal(r.tanpa_jumlah, 1);
  assert.equal(r.ganda, 0);
  const catat = (jumlah, kategori) => q("INSERT INTO kas (tanggal, arah, kategori, jumlah, uraian, dibuat_oleh) VALUES (?, 'masuk', ?, ?, 'Catatan uji', ?)", hari(-2), kategori, jumlah, P.admin.id).run();
  await catat(351000, "iuran"); await catat(351000, "donasi"); await catat(123, "iuran");
  const g = await kas();
  assert.equal(g.ganda, 1);
  assert.deepEqual((await kasSemua()).filter((x) => x.mungkin_ganda).map((x) => [x.sumber, x.kategori, x.jumlah]), [["buku", "iuran", 351000]]);
  assert.equal(g.bulan.reduce((s, x) => s + x.masuk, 0) - r.bulan.reduce((s, x) => s + x.masuk, 0), 351000 * 2 + 123, "peringatan tidak menghapus catatan");
});
async function kasSemua() {
  const h = [];
  for (let i = 1; ; i++) { const r = (await j(P.admin, "GET", "/api/admin/kas?hal=" + i)).json; h.push(...r.baris); if (h.length >= r.total) return h; }
}

test("8: masa berlaku massal hanya menaikkan, melewati yang kedaluwarsa kecuali diminta, dan pratinjau tidak menulis", async () => {
  await q("UPDATE kta SET status = 'dicabut'").run();
  const jauh = await anggota({ sampai: hari(900) }), dekat = await anggota({ sampai: hari(30) }), lewat = await anggota({ sampai: hari(-30) }), tgl = hari(400);
  const masa = (badan, o = P.admin) => j(o, "POST", "/api/admin/kta/masa", { berlaku_sampai: tgl, ...badan });
  assert.equal((await masa({}, jauh)).status, 403);
  assert.equal((await masa({ lewat: "ya" })).status, 422);
  const p = (await masa({ pratinjau: true })).json;
  assert.deepEqual([p.diubah, p.lewat], [1, 1]);
  assert.equal((await masa({ pratinjau: true, lewat: true })).json.diubah, 2);
  assert.equal(await sampai(dekat), hari(30), "pratinjau tidak menulis");
  assert.equal((await masa({})).json.diubah, 1);
  assert.deepEqual([await sampai(jauh), await sampai(dekat), await sampai(lewat)], [hari(900), tgl, hari(-30)]);
  assert.equal((await masa({ lewat: true })).json.diubah, 1);
  assert.equal(await sampai(lewat), tgl);
});

test("9: provinsi dan kota pendaftar masuk profil dan terlihat admin wilayahnya saja; lokasi tersembunyi tidak tampil; isian pustaka tetap", async () => {
  const kelola = async (prov) => { const a = await orang(); await q("INSERT INTO wilayah_akun (akun_id, kode_prov) VALUES (?, ?)", a.id, prov).run(); return a; };
  const jabar = await kelola("32"), jakarta = await kelola("31");
  const { akun_id: id } = await satu("SELECT akun_id FROM pendaftaran WHERE surel = 'pelajar@karangan.test'");
  assert.deepEqual(await satu("SELECT kota, kode_prov FROM profil WHERE akun_id = ?", id), { kota: "Bandung", kode_prov: "32" });
  const ada = async (o) => (await j(o, "GET", "/api/wilayah/admin/anggota")).json.baris.some((x) => x.id === id);
  assert.deepEqual([await ada(jabar), await ada(jakarta)], [true, false]);
  await q("UPDATE profil SET privasi = '{\"lokasi\":\"admin\"}' WHERE akun_id = ?", id).run();
  assert.equal(await ada(jabar), false);
  // baris profil dari pendaftaran belum berisi telepon: isian pustaka tetap terbaca dan tidak terhapus saat profil disimpan
  await q("INSERT INTO akun_profil (akun_id, instansi, telepon) VALUES (?, 'Kampus Uji', '0800000009')", id).run();
  const akun = { id, peran: "anggota" };
  await hak.profilSimpan(E, akun, { bio: "Bio uji", instansi: "Kampus Baru" });
  assert.deepEqual(await satu("SELECT instansi, telepon FROM akun_profil WHERE akun_id = ?", id), { instansi: "Kampus Baru", telepon: "0800000009" });
  const tanpa = await satu("SELECT COUNT(*) AS n FROM pendaftaran p JOIN profil f ON f.akun_id = p.akun_id WHERE p.prov IS NULL");
  assert.equal(tanpa.n, 0);
});

test("119: anggota dengan bukti perpanjangan yang belum diputus tidak ditegur, per baris maupun sekaligus", async () => {
  const a = await anggota();
  await tagih(a, TH - 2);
  await kirimBukti(a);
  const tegur = () => j(P.admin, "POST", "/api/iuran-tagihan/teguran", { anggota_id: a.aid, tahun: TH - 2, tanggal: `${TH - 1}-07-02`, cara: "surel" });
  const d = (await j(P.admin, "GET", "/api/iuran-tagihan/admin?status=terbuka")).json;
  assert.equal(d.baris.find((r) => r.anggota_id === a.aid).bukti_menunggu, 1);
  assert.equal((await tegur()).status, 409);
  assert.equal((await satu("SELECT COUNT(*) AS n FROM iuran_teguran WHERE anggota_id = ?", a.aid)).n, 0);
  await q("UPDATE iuran_bayar SET status = 'ditolak', diputus_pada = unixepoch(), alasan = 'uji' WHERE akun_id = ?", a.id).run();
  assert.equal((await tegur()).status, 201);
});
