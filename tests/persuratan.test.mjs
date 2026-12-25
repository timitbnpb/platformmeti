// Persuratan (0080) lewat worker.fetch utuh, D1 LOKAL nyata, R2 tiruan. Semua data karangan.
// Rute: GET /api/persuratan, PUT /api/persuratan/deret/:kode, /api/persuratan/keluar*, /api/persuratan/masuk*, /api/persuratan/disposisi*,
// GET /api/persuratan/berkas/:id, POST /api/persuratan/templat, GET /api/persuratan/arsip, GET /api/persuratan/arsip.csv, /api/admin/muat/surat*
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { buatEnv } from "./_bantu.mjs";
import { buatAkun, buatSesi, panggil, semuaPeran } from "./fixture/gelombang4.mjs";
import { isiTemplat, medanKurang } from "../public/inti/surat_templat.js";
import { TEMPLAT, templatBawaan } from "../src/surat_templat_isi.js";

const R2 = new Map();
const BERKAS = { put: async (k, b) => { R2.set(k, b); }, get: async (k) => (R2.has(k) ? { body: R2.get(k) } : null), delete: async (k) => { R2.delete(k); } };
const PDF = new TextEncoder().encode("%PDF-1.4\nuji");
let E, tutup, P, A2;
before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS } }));
  P = await semuaPeran(E);
  const a = await buatAkun(E, "admin"); A2 = { ...a, cookie: await buatSesi(E, a) };
});
after(async () => { await tutup?.(); });
const api = (siapa, jalur, metode = "GET", badan) => panggil(E, siapa?.cookie, "/api/persuratan" + jalur, { metode, badan });
const muat = (siapa, badan, jalur = "", metode = "POST") => panggil(E, siapa?.cookie, "/api/admin/muat/surat" + jalur, { metode, badan });
const unggah = (siapa, jalur, badan, nama = "uji.pdf") => worker.fetch(new Request(`https://uji.test/api/persuratan/${jalur}/berkas?nama=${nama}&label=surat`, { method: "POST", headers: { cookie: siapa.cookie, origin: "https://uji.test", "x-pb": "1", "content-type": "application/octet-stream" }, body: badan }), E, { waitUntil() {} });
const unduh = (siapa, id) => worker.fetch(new Request("https://uji.test/api/persuratan/berkas/" + id, { headers: siapa ? { cookie: siapa.cookie } : {} }), E, { waitUntil() {} });
const draf = (lain = {}) => ({ perihal: "Perihal karangan", kepada: ["Penerima Karangan"], isi: { badan: "Isi karangan." }, tanggal: "2026-12-25", ...lain });
const buat = async (lain, siapa = P.admin) => { const r = await api(siapa, "/keluar", "POST", draf(lain)); assert.equal(r.status, 201, r.teks); return r.json.id; };
const aksi = async (siapa, id, nama, badan = {}) => { const versi = (await api(P.admin, "/keluar/" + id)).json.versi; return api(siapa, `/keluar/${id}/${nama}`, "POST", { versi, ...badan }); };
const nomori = async (id) => { assert.equal((await aksi(A2, id, "periksa")).status, 200); return aksi(P.admin, id, "nomor"); };

test("templat bawaan: semua medan wajib dilaporkan, baris kosong opsional dibuang", () => {
  for (const t of TEMPLAT) for (const x of t.medan) assert.ok(t.isi.includes(`{{${x.id}}}`) || x.id === "tentang", `${t.kode}.${x.id} tidak dipakai`);
  const t = templatBawaan("undangan_rapat");
  assert.deepEqual(medanKurang(t, {}), ["nama_rapat", "hari_tanggal", "waktu", "tempat", "agenda"]);
  const s = isiTemplat(t, { nama_rapat: "Rapat Karangan", hari_tanggal: "2027-01-05", waktu: "10.00 WIB", tempat: "Ruang Uji", agenda: ["Satu", "Dua"] });
  assert.match(s, /Selasa, 5 Januari 2027/); assert.match(s, /1\. Satu\n2\. Dua/); assert.doesNotMatch(s, /Narahubung|konfirmasi|\{\{|\.\.\.\./);
  assert.deepEqual(medanKurang(templatBawaan("notulen"), { tindak: [{ tugas: "a", pic: "", tenggat: "" }] }).includes("tindak"), true);
});

test("hak: tamu dan peran lain ditolak; pengurus tidak menulis", async () => {
  const tulis = [["/keluar", "POST"], ["/keluar/1", "PUT"], ["/keluar/1/periksa", "POST"], ["/keluar/1/kembalikan", "POST"], ["/keluar/1/nomor", "POST"], ["/keluar/1/kirim", "POST"], ["/keluar/1/dijawab", "POST"], ["/keluar/1/batal", "POST"], ["/keluar/1/berkas", "POST"],
    ["/masuk/baru", "PUT"], ["/masuk/1/selesai", "POST"], ["/masuk/1/disposisi", "POST"], ["/masuk/1/berkas", "POST"], ["/templat", "POST"], ["/deret/KU", "PUT"]];
  const baca = ["", "/keluar", "/keluar/1", "/masuk", "/masuk/1", "/disposisi", "/berkas/1", "/arsip", "/arsip.csv"];
  for (const s of [null, P.anggota, P.kurator, P.wilayah]) {
    for (const j of baca) assert.equal((await api(s, j)).status, s ? 403 : 401, j);
    for (const [j, m] of [...tulis, ["/disposisi/1", "POST"]]) assert.equal((await api(s, j, m, {})).status, s ? 403 : 401, j);
  }
  for (const [j, m] of tulis) assert.equal((await api(P.pengurus, j, m, {})).status, 403, j);
  for (const s of [null, P.pengurus, P.kurator]) {
    for (const [j, m] of [["", "GET"], ["", "POST"], ["/1/batal", "POST"]]) assert.equal((await muat(s, m === "GET" ? undefined : {}, j, m)).status, s ? 403 : 401, j);
  }
  assert.equal((await api(P.admin, "/deret/KU", "PUT", { tahun: 2026, terakhir: 5 })).status, 403);
  const r = (await api(P.pengurus, "")).json;
  assert.equal(r.peran, "pengurus"); assert.equal(r.deret, undefined); assert.equal(r.templat, undefined);
});

test("alur nomor: diperiksa admin lain, deret dilanjutkan, beku, kirim, jawab, batal hangus", async () => {
  assert.equal((await api(P.super, "/deret/KU", "PUT", { tahun: 2026, terakhir: 180 })).status, 200);
  assert.equal((await api(P.super, "/deret/KU", "PUT", { tahun: 2026, terakhir: 100 })).status, 409, "tidak pernah turun");
  const id = await buat();
  assert.equal((await aksi(P.admin, id, "nomor")).status, 409, "belum diperiksa");
  const sendiri = await aksi(P.admin, id, "periksa");
  assert.equal(sendiri.status, 403); assert.equal(sendiri.json.kode, "periksa_sendiri");
  assert.equal((await aksi(A2, id, "periksa")).status, 200);
  const v = (await api(P.admin, "/keluar/" + id)).json.versi;
  assert.equal((await api(P.admin, "/keluar/" + id, "PUT", { ...draf({ isi: { badan: "Panjang. ".repeat(800) } }), versi: v })).status, 200);
  assert.equal((await api(P.admin, "/keluar/" + id)).json.status, "draf", "ubahan membatalkan pemeriksaan");
  const n = await nomori(id);
  assert.equal(n.status, 200, n.teks); assert.equal(n.json.nomor, "0181/METI-KU/XII/2026");
  assert.equal((await aksi(P.admin, id, "nomor")).status, 409);
  assert.equal((await api(P.admin, "/keluar/" + id, "PUT", { ...draf({ perihal: "Lain" }), versi: n.json.versi })).status, 409);
  assert.equal((await aksi(P.admin, id, "kirim", { tgl_kirim: "2026-12-26" })).status, 422, "tanpa cara kirim");
  assert.equal((await aksi(P.admin, id, "kirim", { tgl_kirim: "2026-12-26", cara_kirim: "surel" })).status, 200);
  const masuk = (await api(P.admin, "/masuk/baru", "PUT", { pengirim: "Lembaga Karangan", perihal: "Balasan karangan", diterima: "2026-12-28" })).json.id;
  assert.equal((await aksi(P.admin, id, "dijawab", { jawaban_id: masuk })).status, 200);
  assert.equal((await aksi(P.admin, id, "batal")).status, 422);
  assert.equal((await aksi(P.admin, id, "batal", { alasan: "salah isi" })).status, 200);
  const dua = await buat();
  assert.equal((await nomori(dua)).json.nomor, "0182/METI-KU/XII/2026", "nomor batal hangus");
});

test("balapan: dua permintaan nomor bersamaan tidak menggandakan atau melompati", async () => {
  const ids = [];
  for (let i = 0; i < 8; i++) { const id = await buat({ deret: "EXE" }); assert.equal((await aksi(A2, id, "periksa")).status, 200); ids.push(id); }
  const versi = (await api(P.admin, "/keluar/" + ids[0])).json.versi;
  const ganda = await Promise.all([1, 2, 3].map(() => api(P.admin, `/keluar/${ids[0]}/nomor`, "POST", { versi })));
  assert.deepEqual(ganda.map((r) => r.status).sort(), [200, 409, 409]);
  const semua = await Promise.all(ids.slice(1).map((id) => api(P.admin, `/keluar/${id}/nomor`, "POST", { versi })));
  const nomor = [ganda.find((r) => r.status === 200), ...semua].map((r) => r.json.nomor).sort();
  assert.deepEqual(nomor, ids.map((_, i) => `000${i + 1}/METI-EXE/XII/2026`));
});

test("templat: isian wajib ditagih sebelum diperiksa; salinan berversi; SK berderet SK", async () => {
  const id = (await api(P.admin, "/keluar", "POST", { templat: "sk_pengurus", perihal: "SK karangan", tanggal: "2026-12-25", isi: { tentang: "Susunan karangan" } })).json.id;
  const r = await aksi(A2, id, "periksa");
  assert.equal(r.status, 422); assert.ok(r.json.medan.includes("isi.susunan"));
  assert.equal((await api(P.admin, "/keluar", "POST", draf({ templat: "disposisi" }))).status, 422);
  assert.equal((await api(P.admin, "/keluar", "POST", draf({ deret: "SK" }))).status, 422);
  assert.equal((await api(P.admin, "/keluar", "POST", draf({ isi: { asing: "x" } }))).status, 422);
  const salinan = { kode: "undangan_rapat", jenis: "undangan", judul: "Salinan", isi: "Halo {{nama}}", medan: [{ id: "nama", label: "Nama", jenis: "teks", wajib: true }] };
  assert.equal((await api(P.admin, "/templat", "POST", salinan)).json.versi, 1);
  assert.equal((await api(P.admin, "/templat", "POST", { ...salinan, isi: "Hai {{nama}}" })).json.versi, 2);
  const x = await api(P.admin, "/keluar", "POST", draf({ templat: "undangan_rapat:1", isi: { nama: "Uji" } }));
  assert.equal(x.status, 201, x.teks);
  const d = (await api(P.admin, "/keluar/" + x.json.id)).json;
  assert.equal(d.teks, "Halo Uji"); assert.equal(d.deret, "KU");
});

test("surat Rahasia, disposisi, berkas, arsip: hanya yang berhak; CSV aman rumus", async () => {
  const lain = await buatAkun(E, "pengurus"), L = { ...lain, cookie: await buatSesi(E, lain) };
  const m = await api(P.admin, "/masuk/baru", "PUT", { pengirim: "=HYPERLINK(\"x\")", perihal: "Perkara rahasia karangan", diterima: "2026-12-20", sifat: "rahasia", akses: "pengurus", perlu_jawab: true });
  assert.equal(m.status, 201, m.teks);
  const id = m.json.id;
  assert.match((await api(P.admin, "/masuk/" + id)).json.agenda, /^\d{4}\/AGD\/2026$/);
  const up = await unggah(P.admin, "masuk/" + id, PDF);
  assert.equal(up.status, 201);
  const berkas = (await up.json()).id;
  assert.equal((await unggah(P.admin, "masuk/" + id, new TextEncoder().encode("<script>"), "a.pdf")).status, 415);
  assert.equal(R2.size, 1);

  for (const s of [P.pengurus, L]) {
    assert.equal((await api(s, "/masuk/" + id)).status, 404);
    assert.equal((await unduh(s, berkas)).status, 404);
    assert.equal((await api(s, "/masuk")).json.total, 0);
    assert.equal((await api(s, "/arsip?cari=rahasia")).json.total, 0);
  }
  assert.equal((await api(P.admin, `/masuk/${id}/disposisi`, "POST", { kepada_akun: P.anggota.id, isi: "tolong" })).status, 409, "anggota bukan penerima");
  const d = await api(P.admin, `/masuk/${id}/disposisi`, "POST", { kepada_akun: P.pengurus.id, isi: "Mohon ditanggapi" });
  assert.equal(d.status, 201, d.teks); assert.match(d.json.nomor, /^0001 DISP KU\/\d{4}$/);

  const lihat = await api(P.pengurus, "/masuk/" + id);
  assert.equal(lihat.status, 200); assert.equal(lihat.json.disposisi.length, 1);
  const u = await unduh(P.pengurus, berkas);
  assert.equal(u.status, 200); assert.equal(u.headers.get("content-type"), "application/pdf"); assert.match(u.headers.get("content-security-policy"), /sandbox/);
  assert.equal((await api(P.pengurus, "/arsip?cari=rahasia")).json.total, 2);
  assert.equal((await api(L, "/masuk/" + id)).status, 404);
  assert.equal((await unduh(L, berkas)).status, 404);
  assert.equal((await unduh(null, berkas)).status, 401);
  assert.equal((await api(L, "/disposisi/" + d.json.id, "POST", { status: "selesai", hasil: "x" })).status, 404);
  assert.equal((await api(P.pengurus, "/disposisi")).json.total, 1);
  assert.equal((await api(P.pengurus, "/disposisi/" + d.json.id, "POST", { status: "selesai" })).status, 422);
  assert.equal((await api(P.pengurus, "/disposisi/" + d.json.id, "POST", { status: "selesai", hasil: "sudah" })).status, 200);
  assert.equal((await api(P.admin, `/masuk/${id}/selesai`, "POST", { hasil: "beres" })).status, 409, "perlu balasan");

  // surat keluar Rahasia berakses pengurus tetap tertutup bagi pengurus
  const rahasia = await buat({ sifat: "rahasia", akses: "pengurus", perihal: "Keluar tertutup" });
  const terbuka = await buat({ akses: "pengurus", perihal: "Keluar terbuka" });
  await nomori(rahasia); await nomori(terbuka);
  const bk = (await (await unggah(P.admin, "keluar/" + rahasia, PDF)).json()).id;
  assert.equal((await api(P.pengurus, "/keluar/" + rahasia)).status, 404);
  assert.equal((await unduh(P.pengurus, bk)).status, 404);
  assert.equal((await api(P.pengurus, "/keluar/" + terbuka)).status, 200);
  assert.equal((await api(P.pengurus, "/arsip?cari=Keluar&sumber=keluar")).json.total, 1);
  assert.equal((await api(P.admin, "/arsip?cari=Keluar&sumber=keluar")).json.total, 2);

  const csv = (await api(P.admin, "/arsip.csv?sumber=masuk")).teks;
  assert.match(csv, /'=HYPERLINK/); assert.doesNotMatch(csv, /(^|,)"?=HYPERLINK/m);
});

test("muat surat lama: pratinjau, simpan tanpa makan deret, batal hanya yang belum disentuh", async () => {
  const sebelum = (await E.DB.prepare("SELECT SUM(terakhir) AS n FROM srt_nomor").first()).n;
  const baris = [
    { arah: "keluar", nomor: "001/LAMA/I/2020", tanggal: "2020-01-05", perihal: "Lama satu", kepada: "Penerima" },
    { arah: "keluar", nomor: "002/LAMA/I/2020", tanggal: "2020-01-06", perihal: "Lama dua" },
    { arah: "masuk", pengirim: "Pengirim Karangan", perihal: "Lama masuk", tanggal: "2020-02-01" },
  ];
  const salah = await muat(P.admin, { nama_berkas: "lama.json", baris: [...baris, { arah: "keluar", nomor: "001/LAMA/I/2020", tanggal: "x", perihal: "" }], simpan: true });
  assert.equal(salah.status, 422); assert.deepEqual(salah.json.ditolak.map((x) => x.baris), [4]);
  const pra = await muat(P.admin, { nama_berkas: "lama.json", baris });
  assert.equal(pra.status, 200); assert.deepEqual([pra.json.keluar, pra.json.masuk, pra.json.ditolak], [2, 1, []]);
  const s = await muat(P.admin, { nama_berkas: "lama.json", baris, simpan: true });
  assert.equal(s.status, 201, s.teks);
  assert.equal((await muat(P.admin, { nama_berkas: "lama.json", baris })).json.ditolak.length, 2, "nomor sudah ada");
  assert.equal((await E.DB.prepare("SELECT SUM(terakhir) AS n FROM srt_nomor").first()).n, sebelum);
  const a = (await api(P.admin, "/arsip?cari=Lama")).json;
  assert.equal(a.total, 3); assert.ok(a.baris.every((r) => r.asal === "lama"));
  const satu = a.baris.find((r) => r.perihal === "Lama satu");
  assert.equal((await unggah(P.admin, "keluar/" + satu.id, PDF)).status, 201);
  const b = await muat(P.admin, {}, `/${s.json.id}/batal`);
  assert.deepEqual(b.json, { dibatalkan: 2, dipertahankan: 1 });
  assert.equal((await muat(P.admin, {}, `/${s.json.id}/batal`)).status, 409);
});

test("pembuat tidak memeriksa suratnya sendiri, juga sesudah admin lain menyuntingnya", async () => {
  const id = await buat();
  const versi = (await api(P.admin, "/keluar/" + id)).json.versi;
  assert.equal((await api(A2, "/keluar/" + id, "PUT", draf({ versi, perihal: "Disunting admin lain" }))).status, 200);
  const r = await aksi(P.admin, id, "periksa");
  assert.deepEqual([r.status, r.json.kode], [403, "periksa_sendiri"]);
});

test("surat lama di atas pencacah deret aktif ditolak; super menaikkan pencacah, tidak pernah turun", async () => {
  const lama = (nomor, tanggal = "2026-12-01") => muat(P.admin, { nama_berkas: "deret.json", baris: [{ arah: "keluar", nomor, tanggal, perihal: "Arsip berpola deret" }] });
  const n = "0005/NTL/METI/XII/2026";
  assert.deepEqual((await lama(n)).json.ditolak, [{ baris: 1, medan: ["nomor"] }], "tahun berjalan tanpa pencacah");
  assert.deepEqual((await lama("0005/NTL/METI/I/2020", "2020-01-05")).json.ditolak, [], "tahun lampau yang tidak bisa dinomori");
  const deret = async (terakhir) => (await api(P.super, "/deret/NTL", "PUT", { tahun: 2026, terakhir })).status;
  assert.equal(await deret(3), 200);
  assert.equal((await lama(n)).json.ditolak.length, 1, "di atas pencacah");
  assert.equal(await deret(5), 200, "boleh naik");
  assert.equal(await deret(4), 409);
  assert.equal(await deret(5), 409);
  assert.deepEqual((await lama(n)).json.ditolak, []);
});

test("surat bertanggal tahun lalu hanya dinomori bila deret tahun itu sudah diisi super", async () => {
  const id = await buat({ deret: "ACARA", tanggal: "2025-01-05" });
  const r = await nomori(id);
  assert.deepEqual([r.status, r.json.kode], [422, "deret_tahun_lalu"], r.teks);
  assert.equal((await api(P.super, "/deret/ACARA", "PUT", { tahun: 2025, terakhir: 40 })).status, 200);
  assert.equal((await aksi(P.admin, id, "nomor")).json.nomor, "0041/METI-INDOEBTKE/I/2025");
});
