// Media tulisan pada worker.fetch utuh + D1 LOKAL nyata: tiap peran, yang salah DITOLAK.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { buatEnv } from "./_bantu.mjs";
import { buatAkun, buatSesi, panggil, semuaPeran } from "./fixture/gelombang4.mjs";
import { bersihIsi, isiHtml, susunDepan } from "../public/tulisan_isi.js";

let E, tutup, P, penulis, lain, netral;
before(async () => {
  ({ env: E, tutup } = await buatEnv());
  P = await semuaPeran(E);
  const orang = async () => { const a = await buatAkun(E, "anggota"); return { ...a, cookie: await buatSesi(E, a) }; };
  penulis = await orang(); lain = await orang();
  netral = await buatAkun(E, "kurator"); // pemutus yang tak pernah menulis, untuk mengosongkan antrean
});
after(async () => { await tutup?.(); });

const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (who, metode, jalur, badan) => panggil(E, who?.cookie ?? null, jalur, { metode, badan });
const B = (tambah = {}) => ({
  judul: "Surya atap di kampung nelayan", ringkasan: "Ringkasan uji yang panjangnya lebih dari empat puluh huruf.", rubrik: "kabar", topik: "surya", prov: "31",
  kepentingan: "Tidak ada.", bantuan_ai: false, isi: [{ t: "paragraf", teks: "Isi dengan [tautan](https://example.org/a) dan [internal](/media)." }],
  sumber: [{ judul: "Sumber uji", penerbit: "Penerbit uji", url: "https://example.org/a", tanggal: "2026-12-01" }], ...tambah,
});
const rev = async (id) => (await q("SELECT revisi FROM tulisan WHERE id = ?", id).first()).revisi;
const bersihLaju = () => q("DELETE FROM laju").run();
async function buat(who, tambah) {
  await bersihLaju();
  const r = await j(who, "POST", "/api/tulisan-saya", B(tambah));
  assert.equal(r.status, 201, r.teks);
  return r.json;
}
async function terkirim(who = penulis, tambah) {
  const t = await buat(who, tambah);
  const r = await j(who, "POST", `/api/tulisan-saya/${t.id}/kirim`, {});
  assert.equal(r.status, 200, r.teks);
  return t;
}
const putus = (who, id, aksi, versi = 1, alasan = "Alasan uji yang jelas") => j(who, "POST", `/api/redaksi/tulisan/${id}/putus`, aksi === "terbit" ? { aksi, versi } : { aksi, versi, alasan });
const status = async (id) => (await q("SELECT status FROM tulisan WHERE id = ?", id).first()).status;
const kosongkan = () => q("UPDATE tulisan SET status = 'perbaikan', diputus_oleh = ?, alasan = 'dikosongkan uji' WHERE status = 'dikirim'", netral.id).run();

test("tanpa sesi: semua rute 401 (D19)", async () => {
  for (const [m, u] of [["GET", "/api/tulisan"], ["GET", "/api/tulisan/abc-1"], ["GET", "/api/tulisan-saya"], ["POST", "/api/tulisan-saya"], ["GET", "/api/tulisan-saya/1"], ["PATCH", "/api/tulisan-saya/1"], ["POST", "/api/tulisan-saya/1/kirim"],
    ["GET", "/api/redaksi/tulisan"], ["GET", "/api/redaksi/tulisan/1"], ["PATCH", "/api/redaksi/tulisan/1"], ["POST", "/api/redaksi/tulisan/1/putus"], ["POST", "/api/redaksi/tulisan/1/koreksi"]])
    assert.equal((await j(null, m, u, m === "GET" ? undefined : {})).status, 401, m + " " + u);
});

test("blok tak dikenal, tautan javascript:, gambar tanpa kredit, sumber bukan https: 422 tanpa baris", async () => {
  const jahat = [
    { isi: [{ t: "html", teks: "<script>" }] }, { isi: [{ t: "paragraf", teks: "x", html: "<b>" }] }, { isi: [] }, { isi: "<p>x</p>" },
    { isi: [{ t: "paragraf", teks: "[klik](javascript:alert(1))" }] }, { isi: [{ t: "paragraf", teks: "[klik](JavaScript:x)" }] }, { isi: [{ t: "daftar", butir: ["[x](//jahat.example)"] }] },
    { isi: [{ t: "kutipan", teks: "[x](data:text/html,a)" }] }, { isi: [{ t: "gambar", src: "/img/a.webp", alt: "a", hak: "milik sendiri" }] },
    { isi: [{ t: "gambar", src: "https://jahat.example/a.png", alt: "a", kredit: "ab", hak: "abc" }] }, { isi: [{ t: "grafik", kode: "bebas" }] }, { isi: [{ t: "grafik", kode: "__proto__" }] },
    { sumber: [{ judul: "Sumber", penerbit: "Pn", url: "javascript:alert(1)", tanggal: "2026-12-01" }] }, { sumber: [{ judul: "Sumber", penerbit: "Pn", url: "https://a.example", tanggal: "2026-13-40" }] },
    { judul: "pendek" }, { rubrik: "iklan" }, { topik: "batubara" }, { prov: "00" }, { status: "terbit" }, { oleh: 1 },
  ];
  for (const x of jahat) { await bersihLaju(); assert.equal((await j(penulis, "POST", "/api/tulisan-saya", B(x))).status, 422, JSON.stringify(x)); }
  assert.equal((await q("SELECT COUNT(*) AS n FROM tulisan").first()).n, 0);
  assert.equal(isiHtml([{ t: "paragraf", teks: '<img src=x onerror=1> [a"<b](https://a.example/?q=1&x=2)' }]), '<p>&lt;img src=x onerror=1&gt; <a href="https://a.example/?q=1&amp;x=2" rel="noopener nofollow">a&quot;&lt;b</a></p>');
  assert.equal(isiHtml([{ t: "html", teks: "<script>" }]), "");
  assert.equal(bersihIsi([{ t: "gambar", src: "/img/beranda/a.webp", alt: "Panel", kredit: "Redaksi", hak: "milik sendiri" }]).length, 1);
});

test("draf hanya milik penulis: orang lain dan semua peran redaksi tidak bisa membaca atau mengubah", async () => {
  const t = await buat(penulis);
  for (const who of [lain, ...Object.values(P)]) {
    assert.equal((await j(who, "GET", `/api/tulisan-saya/${t.id}`)).status, 404, who.peran);
    assert.equal((await j(who, "PATCH", `/api/tulisan-saya/${t.id}`, { ...B({ judul: "Diambil orang lain" }), revisi: await rev(t.id) })).status, 404, who.peran);
    assert.equal((await j(who, "POST", `/api/tulisan-saya/${t.id}/kirim`, {})).status, 404, who.peran);
    assert.equal((await j(who, "GET", `/api/tulisan/${t.slug}`)).status, 404, who.peran);
  }
  for (const p of ["anggota", "wilayah"]) {
    assert.equal((await j(P[p], "GET", "/api/redaksi/tulisan")).status, 403, p);
    assert.equal((await j(P[p], "GET", `/api/redaksi/tulisan/${t.id}`)).status, 403, p);
  }
  for (const p of ["kurator", "admin", "pengurus", "super"]) {
    assert.equal((await j(P[p], "GET", `/api/redaksi/tulisan/${t.id}`)).status, 404, p);
    assert.equal((await j(P[p], "PATCH", `/api/redaksi/tulisan/${t.id}`, { ...B(), revisi: await rev(t.id) })).status, 404, p);
  }
  assert.equal((await q("SELECT judul FROM tulisan WHERE id = ?", t.id).first()).judul, B().judul);
  assert.equal((await j(lain, "GET", "/api/tulisan-saya")).json.baris.length, 0);
  await bersihLaju();
  assert.equal((await j(penulis, "PATCH", `/api/tulisan-saya/${t.id}`, { ...B({ judul: "Judul baru dari penulisnya", sumber: [] }), revisi: await rev(t.id) })).status, 200);
  assert.equal((await j(penulis, "GET", `/api/tulisan-saya/${t.id}`)).json.sumber.length, 0);
});

test("kirim: sumber wajib (dan opini berangka), kepentingan wajib, isi lalu beku", async () => {
  for (const [tambah, st] of [[{ sumber: [] }, 422], [{ kepentingan: "" }, 422], [{ rubrik: "opini", sumber: [], isi: [{ t: "paragraf", teks: "Naik 40 persen." }] }, 422], [{ rubrik: "opini", sumber: [] }, 200]]) {
    const t = await buat(penulis, tambah);
    const r = await j(penulis, "POST", `/api/tulisan-saya/${t.id}/kirim`, {});
    assert.equal(r.status, st, JSON.stringify(tambah) + r.teks);
  }
  const t = await terkirim();
  await bersihLaju();
  assert.equal((await j(penulis, "PATCH", `/api/tulisan-saya/${t.id}`, { ...B({ judul: "Diganti setelah dikirim" }), revisi: await rev(t.id) })).status, 409);
  assert.equal((await j(penulis, "POST", `/api/tulisan-saya/${t.id}/kirim`, {})).status, 409);
  for (const p of ["kurator", "admin", "pengurus", "super"]) assert.equal((await j(P[p], "PATCH", `/api/redaksi/tulisan/${t.id}`, { ...B(), revisi: await rev(t.id) })).status, 409, p + " menyunting yang dikirim");
  await kosongkan();
});

test("putusan per peran: anggota dan wilayah 403; admin hanya minta perbaikan; penulis tidak memutus miliknya", async () => {
  const t = await terkirim();
  for (const p of ["anggota", "wilayah"]) for (const a of ["terbit", "tolak", "perbaikan", "tarik"]) assert.equal((await putus(P[p], t.id, a)).status, 403, p + a);
  for (const a of ["terbit", "tolak", "tarik"]) assert.equal((await putus(P.admin, t.id, a)).status, 403, "admin " + a);
  assert.equal((await putus(penulis, t.id, "terbit")).status, 403);
  assert.equal((await putus(P.kurator, t.id, "tolak", 1, "")).status, 422, "tolak tanpa alasan");
  assert.equal((await putus(P.kurator, t.id, "terbit", 2)).status, 409, "versi lain");
  assert.equal((await putus(P.kurator, t.id, "tarik")).status, 409, "belum terbit");
  assert.equal(await status(t.id), "dikirim");
  for (const p of ["kurator", "pengurus", "super"]) {
    const milik = await terkirim(P[p]);
    assert.equal((await putus(P[p], milik.id, "terbit")).status, 403, p + " menerbitkan miliknya");
    assert.equal((await j(P[p], "PATCH", `/api/redaksi/tulisan/${milik.id}`, { ...B(), revisi: await rev(milik.id) })).status, 403, p + " menyunting miliknya lewat redaksi");
    assert.equal(await status(milik.id), "dikirim");
  }
  await kosongkan();
});

test("perbaikan, sunting redaksi, kirim ulang: penyunting tidak bisa menerbitkan; riwayat versi dan jejak", async () => {
  const t = await terkirim();
  assert.equal((await putus(P.admin, t.id, "perbaikan")).status, 200);
  const d = (await j(penulis, "GET", `/api/tulisan-saya/${t.id}`)).json;
  assert.equal(d.tulisan.status, "perbaikan");
  assert.equal(d.catatan[0].isi, "Alasan uji yang jelas");
  assert.equal((await j(P.kurator, "PATCH", `/api/redaksi/tulisan/${t.id}`, { ...B({ judul: "Judul hasil sunting kurator" }), revisi: await rev(t.id) })).status, 200);
  await bersihLaju();
  assert.equal((await j(penulis, "POST", `/api/tulisan-saya/${t.id}/kirim`, {})).json.versi, 2);
  assert.equal((await putus(P.kurator, t.id, "terbit", 2)).status, 403);
  assert.equal((await putus(P.pengurus, t.id, "terbit", 2)).status, 200);
  const r = (await j(P.kurator, "GET", `/api/redaksi/tulisan/${t.id}`)).json;
  assert.deepEqual(r.versi.map((v) => [v.versi, v.status, v.judul]), [[1, "dikirim", B().judul], [2, "dikirim", "Judul hasil sunting kurator"], [2, "terbit", "Judul hasil sunting kurator"]]);
  const jj = (await q("SELECT aksi FROM jejak WHERE tabel = 'tulisan' AND baris_id = ? ORDER BY id", String(t.id)).all()).results.map((x) => x.aksi);
  assert.deepEqual(jj, ["tambah", "kirim", "tinjau", "ubah", "kirim", "tinjau"]);
});

test("dua terbit serentak: hanya satu berhasil, satu jejak", async () => {
  const t = await terkirim();
  const r = await Promise.all([putus(P.kurator, t.id, "terbit"), putus(P.super, t.id, "terbit"), putus(P.pengurus, t.id, "terbit")]);
  assert.deepEqual(r.map((x) => x.status).sort(), [200, 409, 409]);
  assert.equal((await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'tulisan' AND baris_id = ? AND aksi = 'tinjau'", String(t.id)).first()).n, 1);
  assert.equal((await q("SELECT COUNT(*) AS n FROM tulisan_versi WHERE tulisan_id = ? AND status = 'terbit'", t.id).first()).n, 1);
});

test("terbit terbaca semua peran; koreksi tampil; lembaga mengikuti privasi; tarik menyembunyikan", async () => {
  await q("INSERT INTO profil (akun_id, instansi) VALUES (?, 'Lembaga Uji')", penulis.id).run();
  const t = await terkirim(penulis, { judul: "Tulisan yang akan diterbitkan" });
  assert.equal((await putus(P.kurator, t.id, "terbit")).status, 200);
  await bersihLaju();
  assert.equal((await j(penulis, "PATCH", `/api/tulisan-saya/${t.id}`, { ...B(), revisi: await rev(t.id) })).status, 409, "terbit tidak diganti diam-diam");
  for (const p of ["anggota", "admin"]) assert.equal((await j(P[p], "POST", `/api/redaksi/tulisan/${t.id}/koreksi`, { isi: "Angka keliru." })).status, 403, p);
  assert.equal((await j(P.pengurus, "POST", `/api/redaksi/tulisan/${t.id}/koreksi`, { isi: "Angka diperbaiki." })).status, 201);
  for (const who of [lain, ...Object.values(P)]) {
    const r = await j(who, "GET", `/api/tulisan/${t.slug}`);
    assert.equal(r.status, 200, who.peran);
    assert.equal(r.json.tulisan.lembaga, "Lembaga Uji");
    assert.equal(r.json.koreksi[0].isi, "Angka diperbaiki.");
    assert.equal(r.json.sumber.length, 1);
  }
  await q("UPDATE profil SET privasi = '{\"pekerjaan\":\"admin\"}' WHERE akun_id = ?", penulis.id).run();
  assert.equal((await j(lain, "GET", `/api/tulisan/${t.slug}`)).json.tulisan.lembaga, null);
  const daftar = (await j(lain, "GET", `/api/tulisan?rubrik=kabar&topik=surya&prov=31&penulis=${penulis.id}`)).json;
  assert.ok(daftar.baris.some((x) => x.id === t.id && x.menit === 1 && !("isi" in x)));
  assert.equal((await j(lain, "GET", "/api/tulisan?rubrik=opini")).json.jumlah, 0);
  assert.equal((await j(lain, "GET", "/api/tulisan?halaman=0")).status, 422);
  assert.equal((await putus(P.admin, t.id, "tarik")).status, 403);
  assert.equal((await putus(P.super, t.id, "tarik")).status, 200);
  assert.equal((await j(lain, "GET", `/api/tulisan/${t.slug}`)).status, 404);
});

test("batas: kiriman menunggu keenam 429; simpan draf ke-21 dalam 10 menit 429", async () => {
  await kosongkan();
  for (let i = 0; i < 5; i++) await terkirim(lain);
  const enam = await buat(lain);
  assert.equal((await j(lain, "POST", `/api/tulisan-saya/${enam.id}/kirim`, {})).status, 429);
  assert.equal(await status(enam.id), "draf");
  await bersihLaju();
  const hasil = [];
  for (let i = 0; i < 21; i++) hasil.push((await j(lain, "PATCH", `/api/tulisan-saya/${enam.id}`, { ...B(), revisi: await rev(enam.id) })).status);
  assert.deepEqual([hasil.slice(0, 20).every((s) => s === 200), hasil[20]], [true, 429]);
});

test("revisi: simpan atas naskah basi 409, suntingan redaksi dan sumbernya tidak tertimpa", async () => {
  await kosongkan();
  const t = await terkirim();
  assert.equal((await putus(P.kurator, t.id, "perbaikan")).status, 200);
  const dibaca = (await j(penulis, "GET", `/api/tulisan-saya/${t.id}`)).json.tulisan.revisi; // tab penulis dibuka sebelum redaksi menyunting
  const sumber = [{ ...B().sumber[0], judul: "Sumber dari redaksi" }];
  assert.equal((await j(P.kurator, "PATCH", `/api/redaksi/tulisan/${t.id}`, { ...B({ judul: "Judul hasil sunting redaksi", sumber }), revisi: dibaca })).json.revisi, dibaca + 1);
  await bersihLaju();
  for (const revisi of [dibaca, dibaca + 2]) assert.equal((await j(penulis, "PATCH", `/api/tulisan-saya/${t.id}`, { ...B(), revisi })).status, 409);
  for (const revisi of [undefined, "1", -1]) assert.equal((await j(penulis, "PATCH", `/api/tulisan-saya/${t.id}`, { ...B(), revisi })).status, 422);
  const d = (await j(penulis, "GET", `/api/tulisan-saya/${t.id}`)).json;
  assert.deepEqual([d.tulisan.judul, d.sumber.map((s) => s.judul)], ["Judul hasil sunting redaksi", ["Sumber dari redaksi"]]);
  assert.equal((await j(penulis, "PATCH", `/api/tulisan-saya/${t.id}`, { ...B(), revisi: d.tulisan.revisi })).status, 200);
});

test("halaman depan: tiap tulisan terbit tampil di salah satu halaman (14 di satu rubrik)", async () => {
  await kosongkan();
  for (let i = 0; i < 14; i++) assert.equal((await putus(P.kurator, (await terkirim()).id, "terbit")).status, 200);
  const satu = (await j(lain, "GET", "/api/tulisan")).json, tampil = new Set();
  const d = susunDepan(satu.baris, satu.kelompok);
  for (const b of [d.utama, ...d.terbaru, ...satu.kelompok, ...d.lain]) tampil.add(b.id);
  for (let h = 2; h <= Math.ceil(satu.jumlah / satu.per); h++) for (const b of (await j(lain, "GET", "/api/tulisan?halaman=" + h)).json.baris) tampil.add(b.id);
  assert.equal(tampil.size, satu.jumlah);
});
