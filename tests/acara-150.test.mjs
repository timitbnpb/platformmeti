// REKOMENDASI-150 nomor 49, 54, 55, 58, 59, 105: rute dan SQL lewat worker.fetch di D1 lokal NYATA; modul cetak peramban diimpor dengan peta "/..." ke public/.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { buatEnv } from "./_bantu.mjs";
import { buatAkun, buatSesi, semuaPeran, panggil } from "./fixture/gelombang4.mjs";
import { jalankanPengingatAcara } from "../src/pengingat.js";

const tgl = (n) => new Date(Date.now() + 7 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
// Acara mulai 09.00 WIB dan H-1 berlaku 24 jam sebelumnya. Sebelum jam 9 pagi, acara dalam 24 jam ke depan jatuh hari ini, bukan besok (RANJAU-DEPLOY.md R-12).
const BESOK = tgl(15 / 24);
const KALENDER = { baris: [{ slug: "forum-besok", judul: "Forum besok", jenis: "seminar", tanggal: BESOK }, { slug: "tenggat-besok", judul: "Tenggat", jenis: "tenggat", tanggal: BESOK }] };
let E, tutup, P, pembuat, lain, tamu;
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const semua = async (s, ...b) => (await q(s, ...b).all()).results;
const j = (o, m, u, badan) => panggil(E, o?.cookie ?? null, u, { metode: m, badan });
const orang = async () => { const a = await buatAkun(E); a.cookie = await buatSesi(E, a); return a; };
let n = 0;
async function eventAnggota(akun, isi = {}) {
  const d = { slug: `u-uji-karangan-${++n}`, akun_id: akun.id, judul: "Bincang uji " + n, jenis: "seminar", tanggal: BESOK, akhir: BESOK, mode: "tatap_muka", lokasi: "Jakarta", uraian: "Uraian karangan acara.", terlihat: "akun", ...isi };
  const { sampai, ...baris } = d, k = Object.keys(baris);
  await q(`INSERT INTO event_usul (${k.join(",")}) VALUES (${k.map(() => "?").join(",")})`, ...k.map((x) => baris[x])).run();
  for (const st of ["menunggu", "tayang"].slice(0, isi.sampai ?? 2)) await q("UPDATE event_usul SET status = ?, diputus_oleh = ?, diputus_pada = unixepoch() WHERE slug = ?", st, st === "tayang" ? P.admin.id : null, d.slug).run();
  await q("INSERT OR IGNORE INTO event_atur (event_id, terbuka) VALUES (?, 1)", d.slug).run();
  return d.slug;
}
const daftar = async (o, slug) => assert.equal((await j(o, "POST", `/api/event/${slug}/daftar`, { jumlah: 1 })).status, 201);

before(async () => {
  ({ env: E, tutup } = await buatEnv());
  E.ASSETS = { fetch: async (req) => (new URL(req.url).pathname === "/data/kalender.json" ? new Response(JSON.stringify(KALENDER)) : new Response("x", { status: 404 })) };
  P = await semuaPeran(E); pembuat = await orang(); lain = await orang(); tamu = await orang();
});
after(async () => { await tutup?.(); });

test("54: pendaftar acara kalender dan event anggota besok diingatkan sekali; batal, tenggat, dan yang mematikan situs tidak", async () => {
  const slug = await eventAnggota(pembuat);
  await daftar(tamu, slug);
  await q("INSERT INTO event_atur (event_id, terbuka) VALUES ('forum-besok', 1), ('tenggat-besok', 1)").run();
  await daftar(tamu, "forum-besok");
  await q("INSERT INTO event_daftar (event_id, akun_id) VALUES ('tenggat-besok', ?)", tamu.id).run();
  await daftar(lain, "forum-besok");
  assert.equal((await j(lain, "DELETE", "/api/event/forum-besok/daftar")).status, 200);
  await daftar(pembuat, "forum-besok");
  assert.equal((await j(pembuat, "PUT", "/api/pengingat", { situs: false })).status, 200);
  await jalankanPengingatAcara(E);
  await jalankanPengingatAcara(E);
  assert.deepEqual((await semua("SELECT akun_id, jenis, saluran FROM pengingat ORDER BY id")).map((x) => [x.akun_id, x.jenis, x.saluran]), [[tamu.id, "h1", "situs"], [tamu.id, "h1", "situs"]]);
  const kabar = (await j(tamu, "GET", "/api/pengingat")).json.kabar;
  assert.deepEqual(kabar.map((k) => [k.slug, k.nama, k.jenis]).sort(), [["forum-besok", "Forum besok", "h1"], [slug, "Bincang uji 1", "h1"]]);
  assert.deepEqual((await j(lain, "GET", "/api/pengingat")).json.kabar, []);
  const lonceng = (await j(tamu, "GET", "/api/pemberitahuan")).teks;
  assert.match(lonceng, /\/event\/forum-besok/);
});

test("55: pembuat mencatat hadir dan menutup acaranya sendiri; sertifikat menunggu pengesahan METI", async () => {
  const slug = await eventAnggota(pembuat), punyaLain = await eventAnggota(lain), draf = await eventAnggota(pembuat, { sampai: 1 });
  await daftar(tamu, slug);
  const kode = (await j(tamu, "GET", `/api/event/${slug}/tiket`)).json.kode;
  const hadir = (o, id) => j(o, "POST", `/api/event/${id}/hadir`, { kode });
  assert.equal((await hadir(lain, slug)).status, 403, "bukan pembuat");
  assert.equal((await hadir(pembuat, punyaLain)).status, 403, "acara orang lain");
  assert.equal((await hadir(pembuat, draf)).status, 403, "belum tayang");
  assert.equal((await j(lain, "PUT", `/api/event/${slug}/tutup`, { tutup: true })).status, 403);
  assert.equal((await j(pembuat, "PUT", `/api/event/${punyaLain}/tutup`, { tutup: true })).status, 403);
  assert.equal((await j(pembuat, "GET", `/api/event/${slug}/peserta`)).status, 403, "pembuat tetap tidak melihat daftar lewat rute admin");
  assert.equal((await hadir(pembuat, slug)).status, 200);
  assert.equal((await j(pembuat, "PUT", `/api/event/${slug}/tutup`, { tutup: true })).status, 200);
  assert.equal((await j(pembuat, "GET", "/api/event")).json.kelola[slug].disahkan, false);

  let t = (await j(tamu, "GET", `/api/event/${slug}/tiket`)).json;
  assert.deepEqual([t.sertifikat, t.tinjauan], [null, true]);
  assert.equal((await j(tamu, "GET", "/api/event")).json.saya.find((x) => x.event_id === slug).sertifikat, null);
  assert.equal((await j(P.admin, "GET", `/api/event/${slug}/laporan`)).json.tinjauan, true);

  assert.equal((await j(P.admin, "PUT", `/api/event/${slug}/tutup`, { tutup: true })).status, 200);
  t = (await j(tamu, "GET", `/api/event/${slug}/tiket`)).json;
  assert.ok(t.sertifikat);
  const token = t.sertifikat.split("/").pop();
  assert.equal((await j(null, "GET", `/api/event/sertifikat/${token}`)).status, 200);
  assert.equal((await j(pembuat, "PUT", `/api/event/${slug}/tutup`, { tutup: false })).status, 409, "pengesahan METI tidak bisa dibuka pembuat");

  await daftar(P.pengurus, slug);
  const k2 = (await j(P.pengurus, "GET", `/api/event/${slug}/tiket`)).json.kode;
  assert.equal((await j(pembuat, "POST", `/api/event/${slug}/hadir`, { kode: k2 })).status, 409, "tidak menambah hadir sesudah disahkan");
  assert.equal((await q("SELECT count(*) AS n FROM event_hadir WHERE event_id = ?", slug).first()).n, 1);
});

test("55: token sertifikat ditolak selagi penutupan hanya dari pembuat", async () => {
  const slug = await eventAnggota(pembuat);
  await daftar(tamu, slug);
  const kode = (await j(tamu, "GET", `/api/event/${slug}/tiket`)).json.kode;
  assert.equal((await j(pembuat, "POST", `/api/event/${slug}/hadir`, { kode })).status, 200);
  await j(P.admin, "PUT", `/api/event/${slug}/tutup`, { tutup: true });
  const token = (await j(tamu, "GET", `/api/event/${slug}/tiket`)).json.sertifikat.split("/").pop();
  await j(P.admin, "PUT", `/api/event/${slug}/tutup`, { tutup: false });
  assert.equal((await j(pembuat, "PUT", `/api/event/${slug}/tutup`, { tutup: true })).status, 200);
  assert.equal((await j(null, "GET", `/api/event/sertifikat/${token}`)).status, 404);
});

test("58: minta foto diturunkan masuk antrean saran; foto yang disembunyikan tidak dikirim dan tidak bisa diminta", async () => {
  await q("INSERT INTO galeri_album (judul, oleh) VALUES ('Rapat uji', ?)", P.admin.id).run();
  const sisip = async (izin, h) => (await q("INSERT INTO galeri_foto (album_id, kunci, kunci_kecil, sha256, lebar, tinggi, izin, oleh) VALUES (1, ?, ?, ?, 10, 10, ?, ?)", "galeri/" + h, "galeri/k" + h, h.repeat(64), izin, P.admin.id).run()).meta.last_row_id;
  const a = await sisip("tayang", "a"), b = await sisip("belum", "b");
  const minta = (o, id, badan = { alasan: "Saya ada di foto ini." }) => j(o, "POST", `/api/galeri/foto/${id}/turunkan`, badan);
  assert.equal((await minta(null, a)).status, 401);
  assert.equal((await minta(tamu, a, { alasan: "ya" })).status, 422);
  assert.equal((await minta(tamu, a, { alasan: "Saya ada di foto ini.", izin: "ditolak" })).status, 422);
  assert.equal((await minta(tamu, b)).status, 404, "foto belum tayang");
  assert.equal((await minta(tamu, a)).status, 201);
  const antre = (await j(P.admin, "GET", "/api/admin/saran?status=baru")).json.baris;
  assert.equal(antre.length, 1);
  assert.match(antre[0].isi, new RegExp(`Foto #${a} .*#album-1`));
  assert.equal((await q("SELECT izin FROM galeri_foto WHERE id = ?", a).first()).izin, "tayang", "permintaan tidak menyembunyikan sendiri");
  assert.equal((await j(P.admin, "POST", "/api/admin/galeri/foto", { ids: [a], izin: "ditolak" })).status, 200);
  assert.equal((await j(tamu, "GET", `/api/galeri/foto/${a}`)).status, 404);
  assert.equal((await minta(tamu, a)).status, 404);
});

/* ---------- modul cetak dan tiket di perangkat ---------- */
const palsu = (s) => ({ url: "data:text/javascript," + encodeURIComponent(s), shortCircuit: true });
registerHooks({ resolve(spec, ctx, next) {
  if (spec === "/i18n.js") return palsu("export const t=(k,v)=>k+(v?JSON.stringify(v):''), tanggal=(x)=>String(x), tanggalDariUnix=(x)=>String(x), jam=()=>'', angka=(x)=>String(x), bahasa=()=>'id';");
  if (spec === "/inti/umum.js") return palsu("export const esc=(x)=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/\"/g,'&quot;'), rupiah=(x)=>'Rp'+x;");
  if (spec.startsWith("/")) return { url: new URL("../public" + spec, import.meta.url).href, shortCircuit: true };
  return next(spec, ctx);
} });

test("49: tagihan milik sendiri membawa nama; surat tagihan dan kuitansi bernomor, penanda tangan dan alamat kosong", async () => {
  await q("INSERT INTO anggota_basis (id, nama, jenis, akun_id) VALUES ('m_1', 'PT Karangan', 'utama', ?)", tamu.id).run();
  await q("INSERT INTO iuran_tagihan (nomor, anggota_id, akun_id, tahun, kategori, nominal) VALUES ('TG-2026-00001', 'm_1', ?, 2026, 'utama', 5000000)", tamu.id).run();
  const r = (await j(tamu, "GET", "/api/iuran-tagihan")).json.tagihan[0];
  assert.equal(r.nama, "PT Karangan");
  assert.deepEqual((await j(lain, "GET", "/api/iuran-tagihan")).json.tagihan, []);
  const { dokumenTagihanHtml } = await import("../public/tagihan_cetak.js");
  const surat = dokumenTagihanHtml(r, { bank: "Bank Uji", nomor: "000111", nama: "METI" });
  for (const x of ["tc.surat", "TG-2026-00001", "PT Karangan", "Rp5000000", "lima juta", "000111", "(....."]) assert.ok(surat.includes(x), x);
  assert.ok(!surat.includes("tc.kuitansi"));
  const kw = dokumenTagihanHtml({ ...r, status: "lunas", dibayar_pada: "2026-03-01", nama: "<b>x</b>" });
  for (const x of ["tc.kuitansi", "KW-2026-00001", "TG-2026-00001", "2026-03-01", "&lt;b>x"]) assert.ok(kw.includes(x), x);
});

test("59: berita acara memuat DPT, partisipasi, kuorum, perolehan, dan kolom tanda tangan kosong; tanpa data per orang", async () => {
  const { beritaAcaraHtml } = await import("../public/suara_cetak.js");
  const a = { judul: "Pemilihan uji", jenis: "pemilu", mulai: 1, selesai: 2, kuorum: 50, calon: [{ id: 1, nama: "Calon A" }, { id: 2, nama: "Calon B" }],
    hasil: { dpt: 40, memilih: 30, kertas: 30, cocok: true, partisipasi: 75, kuorum_tercapai: true, abstain: 0, calon: [{ id: 1, suara: 10 }, { id: 2, suara: 20 }] } };
  const h = beritaAcaraHtml(a);
  for (const x of ["40", "30", "75%", "sv.kuorum_ya", "Calon A", "sv.ba.penyusun", "sv.ba.pengesah", "(....."]) assert.ok(h.includes(x), x);
  assert.ok(h.indexOf("Calon B") < h.indexOf("Calon A"), "urut perolehan");
  const sedikit = beritaAcaraHtml({ ...a, hasil: { ...a.hasil, calon: undefined, abstain: undefined, terlalu_sedikit: true } });
  assert.ok(sedikit.includes("sv.sedikit") && !sedikit.includes("Calon A"));
});

test("105: tiket tersimpan per acara, yang sudah lewat tidak tampil, dan bisa dihapus", async () => {
  const isi = new Map();
  const req = (result) => ({ result });
  const toko = { put: (v, k) => { isi.set(k, v); return req(k); }, delete: (k) => { isi.delete(k); return req(); }, getAll: (r) => req([...isi].filter(([k]) => k >= r.a && k <= r.b).map(([, v]) => v)) };
  globalThis.IDBKeyRange = { bound: (a, b) => ({ a, b }) };
  globalThis.indexedDB = { open() { const r = {}; queueMicrotask(() => { r.result = { close() {}, transaction: () => { const tx = { objectStore: () => toko }; queueMicrotask(() => tx.oncomplete()); return tx; } }; r.onsuccess(); }); return r; } };
  const { simpanTiket, bacaTiket, hapusTiket } = await import("../public/kta_dompet.js");
  await simpanTiket({ slug: "a", akhir: tgl(0) }); await simpanTiket({ slug: "lama", akhir: tgl(-2) });
  isi.set("saya", { nama_cetak: "KTA" });
  assert.deepEqual((await bacaTiket()).map((x) => x.slug), ["a"]);
  await hapusTiket("a");
  assert.deepEqual(await bacaTiket(), []);
  delete globalThis.indexedDB; delete globalThis.IDBKeyRange;
});
