// Event buatan anggota dan perusahaan (0074): buat, kirim, setuju, tampil, undang, daftar, dan semua penolakan haknya. D1 lokal nyata; R2 dan aset ditiru.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { buatEnv, minta } from "./_bantu.mjs";
import { semuaPeran, buatAkun, buatSesi, buatKta, buatKlaimSetuju, panggil } from "./fixture/gelombang4.mjs";

const hari = (n) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
const ISI = { judul: "Bincang surya atap", jenis: "seminar", tanggal: hari(10), jam_mulai: "09:00", jam_selesai: "11:00", mode: "keduanya", lokasi: "Jakarta, Gedung Uji", prov: "31", tautan: "https://rapat.example.org/j/123456789012", uraian: "Bincang santai soal surya atap untuk anggota.", terlihat: "akun", kuota: 2 };
const R2 = new Map(), PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
let E, tutup, P, A, B, C, umum;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const j = (o, m, u, badan) => panggil(E, o?.cookie ?? null, u, { metode: m, badan });
const U = "/api/event-usul";
async function orang(ikut) {
  const a = await buatAkun(E); a.cookie = await buatSesi(E, a);
  if (ikut) { await buatKta(E, a); await q("INSERT INTO dir_profil (akun_id, ikut) VALUES (?, 1)", a.id).run(); }
  return a;
}
async function poster(o, id, data) {
  const r = minta(`/api/event-usul/${id}/poster`, { metode: "PUT", cookie: o.cookie });
  return worker.fetch(new Request(r.url, { method: "PUT", headers: { ...Object.fromEntries(r.headers), "content-type": "application/octet-stream" }, body: data }), E, { waitUntil() {} });
}
const setuju = async (id, badan = {}, o = P.admin) => j(o, "POST", "/api/admin/event-usul/" + id, { putusan: "setuju", versi: (await q("SELECT versi FROM event_usul WHERE id = ?", id).first()).versi, ...badan });
async function tayang(o, isi = {}) {
  const r = await j(o, "POST", U, { ...ISI, ...isi });
  assert.equal(r.status, 201, r.teks);
  assert.equal((await j(o, "POST", `/api/event-usul/${r.json.id}/kirim`)).status, 200);
  assert.equal((await setuju(r.json.id)).status, 200);
  return r.json;
}
const lihat = async (o) => (await j(o, "GET", "/api/event-usul/tayang")).json.baris.map((b) => b.slug);
before(async () => {
  ({ env: E, tutup } = await buatEnv()); P = await semuaPeran(E);
  E.ASSETS = { fetch: async (req) => { const p = new URL(req.url).pathname; return p === "/data/kalender.json" ? new Response('{"baris":[]}') : p === "/data/organisasi.json" ? new Response(JSON.stringify({ baris: [{ id: "pt-uji", nama: "PT Uji" }, { id: "pt-lain", nama: "PT Lain" }] })) : new Response("x"); } };
  E.BERKAS = { put: async (k, v) => { R2.set(k, v); }, get: async (k) => (R2.has(k) ? { body: R2.get(k) } : null), delete: async (k) => { R2.delete(k); } };
  A = await orang(true); B = await orang(true); C = await orang(true); umum = await orang(false);
});
after(async () => { await tutup?.(); });

test("tamu 401 dan isi yang salah 422", async () => {
  for (const [m, u] of [["GET", ""], ["POST", ""], ["PUT", "/1"], ["PUT", "/1/poster"], ["GET", "/1/poster"], ["POST", "/1/kirim"], ["POST", "/1/batal"], ["POST", "/1/undang"], ["GET", "/undangan"], ["POST", "/1/jawab"], ["GET", "/tayang"], ["GET", "/1/peserta"]])
    assert.equal((await j(null, m, U + u, m === "GET" ? undefined : {})).status, 401, m + u);
  for (const [salah, ket] of [[{ tanggal: hari(-2) }, "lewat"], [{ akhir: hari(9) }, "akhir sebelum mulai"], [{ akhir: hari(90) }, "terlalu panjang"], [{ jam_selesai: "08:00" }, "jam terbalik"], [{ mode: "daring", tautan: "" }, "daring tanpa tautan"], [{ tautan: "http://a.example.org" }, "bukan https"],
    [{ tautan: "https://wa.me/628111" }, "tautan WA"], [{ uraian: "Hubungi budi@example.org segera ya" }, "surel di uraian"], [{ uraian: "Hubungi 0812 3456 7890 segera ya" }, "nomor di uraian"], [{ kuota: 0 }, "kuota"], [{ status: "tayang" }, "kunci asing"], [{ jenis: "regulasi" }, "jenis"], [{ organisasi_id: "tidak-ada" }, "organisasi asing"]])
    assert.equal((await j(A, "POST", U, { ...ISI, ...salah })).status, 422, ket);
});

test("buat, kirim, setuju, tampil, undang, jawab, daftar, peserta", async () => {
  const { id, slug } = (await j(A, "POST", U, ISI)).json;
  assert.match(slug, /^u-bincang-surya-atap-[0-9a-f]+$/);
  assert.deepEqual(await lihat(B), []);
  assert.equal((await j(B, "POST", `/api/event/${slug}/daftar`, { jumlah: 1 })).status, 404, "draf belum ada bagi siapa pun");
  assert.equal((await setuju(id)).status, 404, "draf tidak terlihat admin");
  assert.equal((await j(A, "POST", `/api/event-usul/${id}/undang`, { akun: [B.id] })).status, 409, "belum tayang");
  assert.equal((await j(A, "POST", `/api/event-usul/${id}/kirim`)).json.status, "menunggu");
  assert.equal((await j(A, "POST", `/api/event-usul/${id}/kirim`)).status, 409);

  assert.equal((await j(B, "POST", "/api/admin/event-usul/" + id, { putusan: "setuju", versi: 1 })).status, 403);
  assert.equal((await setuju(id, { versi: 99 })).status, 409, "isi yang belum dibaca");
  assert.equal((await setuju(id, { putusan: "tolak" })).status, 422, "tolak wajib alasan");
  assert.equal((await setuju(id)).status, 200);
  const b = (await j(B, "GET", "/api/event-usul/tayang")).json.baris[0];
  assert.deepEqual([b.slug, b.jam, b.penyelenggara, b.milik], [slug, "09.00-11.00 WIB", [A.nama], false]);
  assert.ok(!JSON.stringify(b).includes("rapat.example.org"), "tautan daring tidak ikut sebelum terdaftar");
  const at = (await j(B, "GET", "/api/event")).json.atur[slug];
  assert.deepEqual([at.terbuka, at.kuota], [true, 2]);

  assert.equal((await j(B, "POST", `/api/event-usul/${id}/undang`, { akun: [C.id] })).status, 404, "bukan pembuat");
  assert.equal((await j(A, "POST", `/api/event-usul/${id}/undang`, { akun: Array.from({ length: 51 }, (_, i) => i + 1) })).status, 422);
  assert.equal((await j(A, "POST", `/api/event-usul/${id}/undang`, { akun: [B.id, umum.id, A.id] })).json.diundang, 1, "hanya anggota yang tampil di direktori");
  assert.equal((await j(A, "POST", `/api/event-usul/${id}/undang`, { akun: [B.id] })).json.diundang, 0);
  assert.equal((await j(B, "GET", "/api/event-usul/undangan?hitung=1")).json.belum, 1);
  const und = (await j(B, "GET", "/api/event-usul/undangan")).json.baris;
  assert.deepEqual([und.length, und[0].slug, und[0].baru], [1, slug, true]);
  assert.equal((await j(B, "GET", "/api/event-usul/undangan?hitung=1")).json.belum, 0);
  assert.equal((await j(C, "GET", "/api/event-usul/undangan")).json.baris.length, 0);
  assert.equal((await j(C, "POST", `/api/event-usul/${id}/jawab`, { jawaban: "ikut" })).status, 404);

  assert.equal((await j(B, "POST", `/api/event/${slug}/daftar`, { jumlah: 1, instansi: "PT Uji", telepon: "081200000000", catatan: "rahasia kecil" })).status, 201);
  assert.equal((await j(B, "POST", `/api/event-usul/${id}/jawab`, { jawaban: "ikut" })).status, 200);
  assert.equal((await j(B, "GET", "/api/event")).json.saya[0].tautan, ISI.tautan);
  assert.ok((await j(B, "GET", `/api/event/${slug}/tiket`)).json.kode, "tiket jalan lewat modul acara");
  assert.equal((await j(C, "GET", `/api/event-usul/${id}/peserta`)).status, 404);
  assert.equal((await j(B, "GET", `/api/event-usul/${id}/peserta`)).status, 404, "peserta bukan pembuat");
  for (const o of [A, P.admin]) {
    const r = await j(o, "GET", `/api/event-usul/${id}/peserta`);
    assert.deepEqual(r.json.peserta, [{ nama: B.nama, instansi: "PT Uji", telepon: "081200000000", jumlah: 1 }]);
    assert.deepEqual(r.json.undangan, [{ nama: B.nama, jawaban: "ikut" }]);
    assert.ok(!r.teks.includes(B.surel) && !r.teks.includes("rahasia kecil"));
  }
});

test("menyunting: kuota langsung berlaku, isi lain kembali ke antrean; orang lain 404", async () => {
  const { id, slug } = await tayang(A);
  for (const [m, u, b] of [["PUT", "", ISI], ["POST", "/kirim"], ["POST", "/batal"]]) assert.equal((await j(B, m, `/api/event-usul/${id}${u}`, b ?? {})).status, 404);
  assert.equal((await poster(B, id, PNG)).status, 404);
  assert.equal(R2.size, 0, "poster yang ditolak dihapus dari R2");
  assert.equal((await j(A, "PUT", `/api/event-usul/${id}`, { ...ISI, kuota: 7 })).json.status, "tayang");
  assert.equal((await j(B, "GET", "/api/event")).json.atur[slug].kuota, 7);
  await j(B, "POST", `/api/event/${slug}/daftar`, { jumlah: 3 });
  assert.equal((await j(A, "PUT", `/api/event-usul/${id}`, { ...ISI, kuota: 2 })).status, 422, "kuota di bawah yang sudah terdaftar");
  assert.equal((await j(A, "PUT", `/api/event-usul/${id}`, { ...ISI, kuota: 7, judul: "Judul yang baru" })).json.status, "menunggu");
  assert.ok(!(await lihat(B)).includes(slug));
  assert.equal((await j(C, "POST", `/api/event/${slug}/daftar`, { jumlah: 1 })).status, 404);
  assert.equal((await j(C, "GET", "/api/event")).json.atur[slug], undefined);
  assert.equal((await setuju(id)).status, 200);
  assert.equal((await setuju(id, { putusan: "cabut", alasan: "Tempat tidak sesuai" })).status, 200);
  assert.ok(!(await lihat(B)).includes(slug));
  const m = (await j(A, "GET", U)).json.baris.find((x) => x.id === id);
  assert.deepEqual([m.status, m.alasan, m.terdaftar], ["ditolak", "Tempat tidak sesuai", 3]);
  assert.equal((await j(A, "POST", `/api/event-usul/${id}/batal`)).status, 200);
  assert.equal((await j(A, "PUT", `/api/event-usul/${id}`, ISI)).status, 409);
});

test("event undangan: yang tidak diundang mendapat 404 di semua pintu", async () => {
  const { id, slug } = await tayang(A, { terlihat: "undangan" });
  await poster(A, id, PNG); await setuju(id);
  await j(A, "POST", `/api/event-usul/${id}/undang`, { akun: [B.id] });
  assert.ok((await lihat(B)).includes(slug) && (await lihat(A)).includes(slug) && (await lihat(P.admin)).includes(slug));
  assert.ok(!(await lihat(C)).includes(slug));
  R2.set("acara/uji", PNG);
  const mat = (await q("INSERT INTO acara_materi (event_id, judul, jenis, kunci, nama, tipe, akses, oleh) VALUES (?, 'Slide', 'berkas', 'acara/uji', 'a.pdf', 'pdf', 'akun', ?) RETURNING id", slug, P.admin.id).first()).id;
  const e = await j(C, "GET", "/api/event");
  assert.ok(!e.teks.includes(slug), "keberadaannya tidak bocor di /api/event");
  for (const [m, u, b] of [["POST", `/api/event/${slug}/daftar`, { jumlah: 1 }], ["GET", `/api/acara/${slug}`], ["GET", `/api/event-usul/${id}/poster`], ["GET", `/api/event-usul/${id}/peserta`], ["GET", `/api/acara/materi/${mat}/berkas`], ["POST", `/api/event/${slug}/stan`, { organisasi: "PT Uji", ukuran: "3x3", kontak: "x" }]]) {
    assert.equal((await j(C, m, u, b)).status, 404, m + " " + u);
  }
  assert.equal((await j(B, "GET", `/api/acara/materi/${mat}/berkas`)).status, 200);
  assert.equal((await j(B, "GET", `/api/event-usul/${id}/poster`)).status, 200);
  assert.equal((await j(B, "POST", `/api/event/${slug}/daftar`, { jumlah: 1 })).status, 201);
  // memblokir pembuat atau menutup kotak masuk: undangan tidak tampil
  await q("INSERT INTO surat_pilihan (akun_id, terima) VALUES (?, 'tidak')", B.id).run();
  assert.equal((await j(B, "GET", "/api/event-usul/undangan")).json.total, 0);
  await q("DELETE FROM surat_pilihan").run();
  assert.ok((await j(B, "GET", "/api/event-usul/undangan")).json.total >= 1);
  // blokir menutup event undangannya juga di kalender
  await q("INSERT INTO surat_percakapan (pembuat, tujuan_akun, status) VALUES (?, ?, 'diblokir')", A.id, B.id).run();
  assert.ok(!(await lihat(B)).includes(slug), "pembuat yang diblokir tidak muncul di kalender");
  await q("DELETE FROM surat_percakapan").run();
});

test("tautan rapat event berbayar baru keluar sesudah lunas", async () => {
  const { slug } = await tayang(A);
  assert.equal((await j(B, "POST", `/api/event/${slug}/daftar`, { jumlah: 1 })).status, 201);
  const punyaku = async () => (await j(B, "GET", "/api/event")).json.saya.find((x) => x.event_id === slug).tautan;
  assert.equal(await punyaku(), ISI.tautan);
  await q("INSERT INTO acara_tarif (event_id, tarif_anggota, tarif_umum, oleh) VALUES (?, 50000, 100000, ?)", slug, P.admin.id).run();
  assert.equal(await punyaku(), null);
});

test("hak atas perusahaan dicabut saat menunggu: tidak bisa disetujui", async () => {
  await buatKlaimSetuju(E, C, "pt-uji", P.admin);
  const r = (await j(C, "POST", U, { ...ISI, organisasi_id: "pt-uji" })).json;
  await j(C, "POST", `/api/event-usul/${r.id}/kirim`);
  await q("DELETE FROM org_anggota WHERE akun_id = ?", C.id).run(); await q("DELETE FROM org_klaim WHERE akun_id = ?", C.id).run();
  assert.equal((await setuju(r.id)).status, 403);
});

test("admin tidak memutus eventnya sendiri; perusahaan hanya oleh pengelolanya; tanpa KTA tidak bisa mengundang", async () => {
  const r = (await j(P.admin, "POST", U, ISI)).json;
  await j(P.admin, "POST", `/api/event-usul/${r.id}/kirim`);
  assert.equal((await setuju(r.id)).status, 403);
  assert.equal((await setuju(r.id, {}, P.super)).status, 200);
  assert.equal((await j(A, "POST", U, { ...ISI, organisasi_id: "pt-uji" })).status, 403);
  await buatKlaimSetuju(E, A, "pt-uji", P.admin);
  assert.equal((await j(A, "POST", U, { ...ISI, organisasi_id: "pt-lain" })).status, 403);
  const o = await tayang(A, { organisasi_id: "pt-uji" });
  assert.deepEqual((await j(B, "GET", "/api/event-usul/tayang")).json.baris.find((x) => x.slug === o.slug).penyelenggara, ["PT Uji"]);
  const u = await tayang(umum);
  assert.equal((await j(umum, "POST", `/api/event-usul/${u.id}/undang`, { akun: [B.id] })).status, 403);
});

test("poster: hanya gambar tanpa metadata; jejak hanya memakai aksi yang dikenal", async () => {
  const { id } = (await j(C, "POST", U, ISI)).json;
  assert.equal((await poster(C, id, new TextEncoder().encode("<svg onload=1>"))).status, 415);
  assert.equal((await poster(C, id, PNG)).status, 200);
  const g = await j(C, "GET", `/api/event-usul/${id}/poster`);
  assert.equal(g.status, 200);
  assert.equal((await j(B, "GET", `/api/event-usul/${id}/poster`)).status, 404);
  const n = R2.size; await poster(C, id, PNG);
  assert.equal(R2.size, n, "poster lama dihapus");
  assert.ok((await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel IN ('event_usul','event_undang')").first()).n > 20);
});

test("kabar 'acara berubah' baru sampai ke pendaftar sesudah event disetujui ulang", async () => {
  const { id, slug } = await tayang(A);
  await j(B, "POST", `/api/event/${slug}/daftar`, { jumlah: 1 });
  const kabar = async () => (await j(B, "GET", "/api/pemberitahuan")).json.butir.filter((x) => x.jenis === "acara_ubah").map((x) => x.tautan);
  assert.equal((await j(A, "PUT", `/api/event-usul/${id}`, { ...ISI, lokasi: "Bandung, Gedung Uji" })).json.status, "menunggu");
  assert.deepEqual(await kabar(), [], "belum ditinjau");
  assert.equal((await setuju(id)).status, 200);
  assert.deepEqual(await kabar(), [`/kalender#acara-${slug}`]);
  const tanda = async () => (await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'acara_kabar' AND baris_id = ?", slug).first()).n;
  assert.equal((await j(A, "PUT", `/api/event-usul/${id}`, { ...ISI, lokasi: "Bandung, Gedung Uji", judul: "Judul lain" })).json.status, "menunggu");
  assert.equal((await setuju(id)).status, 200);
  assert.equal(await tanda(), 1, "judul saja: tidak ada kabar baru");
});

test("acara anggota yang ditutup pembuatnya masuk antrean lonceng admin sampai disahkan", async () => {
  const { slug } = await tayang(A);
  const antre = async () => (await j(P.admin, "GET", "/api/pemberitahuan")).json.butir.find((x) => x.jenis === "event_tutup");
  assert.equal(await antre(), undefined);
  await q("INSERT INTO event_tutup (event_id, oleh) VALUES (?, ?)", slug, A.id).run();
  const b = await antre();
  assert.deepEqual([b.jumlah, b.tautan, b.waktu > 1e9], [1, "/admin?tab=event", true]);
  await q("UPDATE event_tutup SET oleh = ? WHERE event_id = ?", P.admin.id, slug).run();
  assert.equal(await antre(), undefined);
});

test("tabel belum ada: 503 di rute baru, /api/event tetap jalan", async () => {
  await q("DROP TABLE event_undang").run(); await q("DROP TABLE event_usul").run();
  for (const u of ["", "/tayang", "/undangan", "/1/peserta"]) { const r = await j(A, "GET", U + u); assert.deepEqual([r.status, r.json.galat?.kode ?? r.json.kode ?? r.json.galat], [503, "fitur_belum_aktif"], u); }
  assert.equal((await j(A, "GET", "/api/event")).status, 200);
});
