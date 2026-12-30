// Celah keamanan 24 Des 2026: jenis orang di /og dan /sematan, tebak surel lewat daftar+lacak, TOTP admin, EXIF foto profil,
// tautan aktivasi di fragmen, retensi pendaftaran ditolak. D1 lokal nyata.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buatEnv, minta } from "./_bantu.mjs";
import worker from "../src/worker.js";
import * as hak from "../src/hak.js";
import { sha, acak } from "../src/util.js";

const R2 = new Map();
// Seperti R2: etag per tulisan, put bersyarat mengembalikan null bila etag sudah berubah. Jeda supaya unggahan serentak berselingan.
let versi = 0;
const jeda = () => new Promise((r) => setTimeout(r, 15));
const BERKAS = {
  put: async (k, b, o) => { await jeda(); const e = o?.onlyIf?.etagMatches; if (e && R2.get(k)?.etag !== e) return null; R2.set(k, { b, uploaded: new Date(), etag: "v" + ++versi }); return { key: k }; },
  get: async (k) => { await jeda(); const x = R2.get(k); return x ? { body: new Blob([x.b]).stream(), etag: x.etag } : null; },
  delete: async (k) => { for (const x of [k].flat()) R2.delete(x); },
  list: async ({ prefix }) => ({ objects: [...R2].filter(([k]) => k.startsWith(prefix)).map(([key, o]) => ({ key, uploaded: o.uploaded })) }),
};
const ASSETS = { fetch: async (req) => {
  const p = new URL(req.url).pathname;
  if (p.startsWith("/data/")) { try { return new Response(readFileSync("public" + p)); } catch { return new Response("x", { status: 404 }); } }
  return new Response("aset:" + p);
} };
let E, tutup;
const CTX = { waitUntil() {} };
const sesi = {}, idAkun = {};
async function akun(nama, peran) {
  const r = await E.DB.prepare("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?,?,?, 'aktif', ?, ?, 100000)").bind(`${nama}@uji.test`, nama, peran, "a".repeat(32), "a".repeat(64)).run();
  const t = acak(32);
  await E.DB.prepare("INSERT INTO sesi (id_hash, akun_id, sampai) VALUES (?,?,?)").bind(await sha(t), r.meta.last_row_id, Math.floor(Date.now() / 1000) + 3600).run();
  idAkun[nama] = r.meta.last_row_id; sesi[nama] = "sesi=" + t;
}
let ip = 0;
const panggil = async (jalur, { metode = "GET", siapa, badan, env = {} } = {}) => {
  const res = await worker.fetch(minta(jalur, { metode, badan, cookie: sesi[siapa], ip: `198.51.100.${++ip}` }), { ...E, ...env }, CTX);
  return { status: res.status, ...(res.headers.get("content-type")?.includes("json") ? await res.json() : {}) };
};
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const unggah = async (jalur, token, byte) => {
  const fd = new FormData(); fd.set("token", token); fd.set("berkas", new Blob([byte]), "b.png");
  const mentah = new Response(fd), isi = new Uint8Array(await mentah.arrayBuffer());
  const res = await worker.fetch(new Request("https://uji.test" + jalur, { method: "POST", body: isi, headers: { "x-pb": "1", origin: "https://uji.test", "cf-connecting-ip": `198.51.100.${++ip}`, "content-type": mentah.headers.get("content-type"), "content-length": String(isi.length) } }), E, CTX);
  return { status: res.status, ...(await res.json()) };
};

before(async () => {
  ({ env: E, tutup } = await buatEnv({ tambahan: { BERKAS, ASSETS } }));
  await akun("anggota", "anggota"); await akun("admin", "admin"); await akun("super", "super");
});
after(async () => { await tutup?.(); });

test("surel terdaftar tak bisa ditebak: daftar, lacak, foto, bukti berperilaku sama; token acak tetap 404", async () => {
  const form = (surel) => ({ jenis: "individu", nama: "Budi Santoso", surel, hp: "081234567890", alasan: "Ingin berkontribusi pada jaringan.", setuju: true });
  const hasil = {};
  // bukti milik pendaftar lain dulu: id autoincrement baris asli tidak lagi mulai dari 1
  const lain = await panggil("/api/daftar", { metode: "POST", badan: form("lain@contoh.id") });
  await unggah("/api/daftar/bukti", lain.token, PNG);
  for (const [k, surel] of [["baru", "baru@contoh.id"], ["akun", "anggota@uji.test"]]) {
    const d = await panggil("/api/daftar", { metode: "POST", badan: form(surel) });
    assert.equal(d.status, 201); assert.match(d.token, /^[0-9a-f]{64}$/);
    const lacak = () => panggil("/api/daftar/lacak", { metode: "POST", badan: { token: d.token } });
    const awal = await lacak();
    const foto1 = await unggah("/api/daftar/foto", d.token, PNG), foto2 = await unggah("/api/daftar/foto", d.token, PNG);
    const bukti = [];
    for (let i = 0; i < 4; i++) bukti.push((await unggah("/api/daftar/bukti", d.token, PNG)).status);
    const akhir = await lacak();
    const bentuk = (r) => ({ ...r, pendaftaran: { ...r.pendaftaran, dibuat: typeof r.pendaftaran.dibuat }, bukti: r.bukti.map((b) => ({ ...b, dibuat: typeof b.dibuat })) });
    hasil[k] = { awal: bentuk(awal), foto: [foto1.status, foto2.status], bukti, akhir: bentuk(akhir) };
  }
  assert.equal(hasil.baru.awal.pendaftaran.status, "menunggu");
  assert.deepEqual(hasil.akun, hasil.baru);
  assert.equal((await E.DB.prepare("SELECT COUNT(*) AS n FROM pendaftaran").first()).n, 2, "surel terdaftar tidak membuat baris");
  assert.equal((await panggil("/api/daftar/lacak", { metode: "POST", badan: { token: acak(32) } })).status, 404);
});

test("unggah serentak lewat worker.fetch: surel terdaftar tak bisa dibedakan dari surel baru", async () => {
  const hasil = {};
  for (const [k, surel] of [["baru", "serentak@contoh.id"], ["akun", "admin@uji.test"]]) {
    const d = await panggil("/api/daftar", { metode: "POST", badan: { jenis: "individu", nama: "Budi Santoso", surel, hp: "081234567890", alasan: "Ingin berkontribusi pada jaringan.", setuju: true } });
    const serentak = async (jalur) => (await Promise.all([1, 2, 3, 4, 5].map(() => unggah(jalur, d.token, PNG)))).map((r) => r.status).sort();
    const foto = await serentak("/api/daftar/foto"), bukti = await serentak("/api/daftar/bukti");
    hasil[k] = { foto, bukti, lacak: (await panggil("/api/daftar/lacak", { metode: "POST", badan: { token: d.token } })).bukti.length };
  }
  assert.deepEqual(hasil.baru, { foto: [201, 404, 404, 404, 404], bukti: [201, 201, 201, 409, 409], lacak: 3 });
  assert.deepEqual(hasil.akun, hasil.baru);
});

test("admin dan super tanpa TOTP: ditandai di /api/saya, kelola akun ditolak, aktivasi TOTP tetap boleh", async () => {
  const env = { TOTP_RAHASIA: "r".repeat(32) };
  const baru = { surel: "x@contoh.id", nama: "X", peran: "anggota" };
  for (const siapa of ["admin", "super"]) {
    assert.equal((await panggil("/api/saya", { siapa, env })).perlu_totp, true);
    for (const [metode, jalur] of [["POST", "/api/admin/akun"], ["PATCH", `/api/admin/akun/${idAkun.anggota}`], ["POST", `/api/admin/akun/${idAkun.anggota}/aktivasi`], ["DELETE", `/api/admin/akun/${idAkun.anggota}/sesi`]]) {
      const r = await panggil(jalur, { metode, siapa, env, badan: baru });
      assert.equal(r.status, 403, jalur); assert.equal(r.kode, "totp_wajib", jalur);
    }
    assert.equal((await panggil("/api/admin/akun", { siapa, env })).status, 200, "membaca tetap boleh");
  }
  assert.equal((await panggil("/api/saya", { siapa: "anggota", env })).perlu_totp, undefined);
  assert.equal((await panggil("/api/profil/saya/totp/mulai", { metode: "POST", siapa: "admin", env, badan: {} })).status, 200);
  // TOTP_LONGGAR="1" atau tanpa TOTP_RAHASIA (tak bisa diaktifkan) = tidak dipaksa
  for (const e of [{ ...env, TOTP_LONGGAR: "1" }, {}]) assert.equal((await panggil("/api/saya", { siapa: "admin", env: e })).perlu_totp, undefined);
  const ok = await panggil("/api/admin/akun", { metode: "POST", siapa: "admin", env: { ...env, TOTP_LONGGAR: "1" }, badan: baru });
  assert.equal(ok.status, 201); assert.match(ok.tautan_aktivasi, /\/aktivasi#t=[0-9a-f]{64}$/);
  // sudah aktif = boleh
  await E.DB.prepare("UPDATE akun_totp SET aktif = 1, aktif_pada = unixepoch() WHERE akun_id = ?").bind(idAkun.admin).run();
  assert.equal((await panggil("/api/saya", { siapa: "admin", env })).perlu_totp, undefined);
  assert.equal((await panggil(`/api/admin/akun/${idAkun.anggota}/aktivasi`, { metode: "POST", siapa: "admin", env, badan: { alasan: "pemilik lupa sandi" } })).status, 200);
});

test("foto profil ber-EXIF ditolak", async () => {
  const kirim = async (byte) => (await worker.fetch(new Request("https://uji.test/api/profil/saya/foto", { method: "POST", body: byte, headers: { "x-pb": "1", origin: "https://uji.test", cookie: sesi.anggota, "content-length": String(byte.length) } }), E, CTX)).status;
  const exif = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x0a, ...new TextEncoder().encode("Exif\0\0ab"), 0xff, 0xd9]);
  assert.equal(await kirim(exif), 422);
  assert.ok(!R2.has(`profil/${idAkun.anggota}.webp`));
  assert.equal(await kirim(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x02, 0xff, 0xd9])), 201);
});

test("retensi: hanya pendaftaran ditolak lebih dari 90 hari yang dihapus, beserta objek R2-nya", async () => {
  R2.clear();
  const kini = Math.floor(Date.now() / 1000), lama = kini - 91 * 86400, baru = kini - 89 * 86400;
  const tambah = async (surel, status, diputus) => {
    const r = await E.DB.prepare("INSERT INTO pendaftaran (token_hash, jenis, nama, surel, hp, setuju_pdp, status, diputus_pada, foto_kunci) VALUES (?, 'individu', 'Uji', ?, '081234567', 1, ?, ?, ?)")
      .bind(acak(32), surel, status, diputus, `daftar/foto/${surel}`).run();
    await E.DB.prepare("INSERT INTO pendaftaran_bukti (pendaftaran_id, kunci_r2, tipe, ukuran) VALUES (?, ?, 'image/png', 1)").bind(r.meta.last_row_id, `daftar/bukti/${surel}`).run();
    for (const k of [`daftar/foto/${surel}`, `daftar/bukti/${surel}`]) await BERKAS.put(k, "x");
  };
  await tambah("a@contoh.id", "ditolak", lama);
  await tambah("b@contoh.id", "ditolak", baru);
  await tambah("c@contoh.id", "disetujui", lama);
  await tambah("d@contoh.id", "menunggu", null);
  await BERKAS.put("daftar/bayangan/lama.json", "{}"); R2.get("daftar/bayangan/lama.json").uploaded = new Date(lama * 1000);
  await BERKAS.put("daftar/bayangan/baru.json", "{}");
  // catatan tua yang punya bukti bayar: yang ditolak ikut dibuang beserta berkasnya, yang menunggu atau diterima tetap ada
  const TH = { ditolak: "1".repeat(64), menunggu: "2".repeat(64), diterima: "3".repeat(64) };
  for (const [st, th] of Object.entries(TH)) {
    await BERKAS.put(`daftar/bayangan/${th}.json`, "{}"); R2.get(`daftar/bayangan/${th}.json`).uploaded = new Date(lama * 1000);
    await BERKAS.put(`daftar/bukti-bayangan/${th}/a.png`, "x");
    await hak.jejakTulis({ DB: E.DB }, { aksi: "kirim", tabel: "bukti_bayangan", barisId: th + "-1", ringkas: "bukti iuran masuk" });
    if (st !== "menunggu") await hak.jejakTulis({ DB: E.DB }, { aksi: "tinjau", tabel: "bukti_bayangan", barisId: th + "-1", ringkas: `bukti iuran ${st === "ditolak" ? "tolak" : "terima"}` });
  }
  assert.equal((await hak.sistem.sapu({ DB: E.DB, BERKAS })).daftar.hapus, 0, "bawaan mati: tidak ada pendaftaran yang dihapus");
  assert.ok(R2.has("daftar/foto/a@contoh.id"));
  const r = await hak.sistem.sapu({ DB: E.DB, BERKAS, RETENSI_DAFTAR: "1" });
  assert.equal(r.daftar.hapus, 1);
  const sisa = (await E.DB.prepare("SELECT surel FROM pendaftaran WHERE surel LIKE '_@contoh.id' ORDER BY surel").all()).results.map((x) => x.surel);
  assert.deepEqual(sisa, ["b@contoh.id", "c@contoh.id", "d@contoh.id"]);
  assert.equal((await E.DB.prepare("SELECT COUNT(*) AS n FROM pendaftaran_bukti WHERE kunci_r2 = 'daftar/bukti/a@contoh.id'").first()).n, 0);
  assert.deepEqual([...R2.keys()].filter((k) => k.includes("a@") || k.includes("bayangan")).sort(), ["daftar/bayangan/baru.json",
    ...[TH.menunggu, TH.diterima].flatMap((th) => [`daftar/bayangan/${th}.json`, `daftar/bukti-bayangan/${th}/a.png`])].sort());
  assert.equal(R2.size, 11);
});
