// Sisa audit 29: masuk dua langkah TOTP (opt-in) pada worker.fetch utuh + D1 LOKAL nyata (migrasi 0052). Fixture fiktif (example.org).
// Kode benar/salah/kedaluwarsa/dipakai ulang, pemulihan sekali pakai, laju per akun, matikan butuh bukti, tiket tak bisa ditebak, rahasia tidak tersimpan polos.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import worker from "../../src/worker.js";
import { base32, kodeTotp, langkahPada, normalPulih } from "../../src/totp.js";
import { hashSandi } from "../../src/sandi.js";
import { buatEnv, minta, ambilCookie } from "../_bantu.mjs";
import { buatSesi, panggil } from "../fixture/gelombang4.mjs";

let E, tutup, n = 0;
const SANDI = "sandi-uji-panjang-sekali-42";
const q = (s, ...b) => E.DB.prepare(s).bind(...b);
const kirim = (jalur, opsi) => worker.fetch(minta(jalur, { ip: `192.0.2.${(++n % 250) + 1}`, ...opsi }), E, { waitUntil() {} });
const isi = async (r) => { try { return await r.json(); } catch { return null; } };
const dariB32 = (s) => { let bit = 0, v = 0; const o = []; for (const c of s) { v = (v << 5) | "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c); bit += 5; if (bit >= 8) { o.push((v >>> (bit - 8)) & 255); bit -= 8; } } return Uint8Array.from(o); };

async function akunBaru() {
  const h = await hashSandi(SANDI);
  const surel = `totp${++n}@example.org`;
  const r = await q("INSERT INTO akun (surel, nama, peran, status, garam, sandi, iterasi) VALUES (?, 'Uji TOTP', 'anggota', 'aktif', ?, ?, ?)", surel, h.garam, h.hash, h.iterasi).run();
  const a = { id: r.meta.last_row_id, surel, peran: "anggota" };
  return { ...a, cookie: await buatSesi(E, a) };
}
// Akun dengan TOTP aktif; mengembalikan { ...akun, rahasia (byte), l0 (langkah aktivasi), pemulihan[] }. Kode l0 + 1 sah selama dua batas langkah berikutnya.
async function akunTotp() {
  const a = await akunBaru();
  const m = await panggil(E, a.cookie, "/api/profil/saya/totp/mulai", { metode: "POST", badan: {} });
  assert.equal(m.status, 200);
  const rahasia = dariB32(m.json.rahasia_base32), l0 = langkahPada();
  const k = await panggil(E, a.cookie, "/api/profil/saya/totp/aktifkan", { metode: "POST", badan: { kode: await kodeTotp(rahasia, l0) } });
  assert.equal(k.status, 200, k.teks);
  return { ...a, rahasia, l0, pemulihan: k.json.pemulihan };
}
const masukSandi = (a) => kirim("/api/masuk", { metode: "POST", badan: { surel: a.surel, sandi: SANDI } });
const langkah2 = (badan) => kirim("/api/masuk/totp", { metode: "POST", badan });

before(async () => { ({ env: E, tutup } = await buatEnv({ tambahan: { TOTP_RAHASIA: "rahasia-totp-uji-0123456789abcdef" } })); });
after(async () => { await tutup?.(); });

test("RFC 6238 SHA-1: vektor uji resmi (6 digit) dan Base32 RFC 4648", async () => {
  const k = new TextEncoder().encode("12345678901234567890");
  assert.equal(base32(k), "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  assert.equal(await kodeTotp(k, Math.floor(59 / 30)), "287082");
  assert.equal(await kodeTotp(k, Math.floor(1111111109 / 30)), "081804");
  assert.equal(await kodeTotp(k, Math.floor(1234567890 / 30)), "005924");
  assert.equal(await kodeTotp(k, Math.floor(2000000000 / 30)), "279037");
  assert.equal(normalPulih(" abcde-fghij "), "ABCDEFGHIJ");
});

test("penyiapan: tamu 401; status awal mati; mulai -> otpauth; kode salah 422; benar -> 10 kode pemulihan; mulai lagi 409; rahasia tidak polos di D1", async () => {
  assert.equal((await panggil(E, null, "/api/profil/saya/totp")).status, 401);
  assert.equal((await panggil(E, null, "/api/profil/saya/totp/mulai", { metode: "POST", badan: {} })).status, 401);
  const a = await akunBaru();
  assert.deepEqual((await panggil(E, a.cookie, "/api/profil/saya/totp")).json, { tersedia: true, aktif: false, sisa_pemulihan: 0 });
  assert.equal((await panggil(E, a.cookie, "/api/profil/saya/totp/aktifkan", { metode: "POST", badan: { kode: "123456" } })).status, 404, "belum mulai");
  const m = await panggil(E, a.cookie, "/api/profil/saya/totp/mulai", { metode: "POST", badan: {} });
  assert.equal(m.status, 200);
  assert.match(m.json.rahasia_base32, /^[A-Z2-7]{32}$/);
  assert.ok(m.json.otpauth_uri.startsWith("otpauth://totp/METI%3A") && m.json.otpauth_uri.includes("secret=" + m.json.rahasia_base32) && m.json.otpauth_uri.includes("period=30"));
  const baris = await q("SELECT rahasia_enc, aktif FROM akun_totp WHERE akun_id = ?", a.id).first();
  assert.equal(baris.aktif, 0);
  assert.ok(baris.rahasia_enc.startsWith("v1.") && !baris.rahasia_enc.includes(m.json.rahasia_base32), "rahasia terenkripsi");
  const rahasia = dariB32(m.json.rahasia_base32);
  assert.equal((await panggil(E, a.cookie, "/api/profil/saya/totp/aktifkan", { metode: "POST", badan: { kode: "12345" } })).status, 422, "bukan 6 digit");
  const salah = String((Number(await kodeTotp(rahasia, langkahPada())) + 1) % 1e6).padStart(6, "0");
  assert.equal((await panggil(E, a.cookie, "/api/profil/saya/totp/aktifkan", { metode: "POST", badan: { kode: salah } })).status, 422);
  const k = await panggil(E, a.cookie, "/api/profil/saya/totp/aktifkan", { metode: "POST", badan: { kode: await kodeTotp(rahasia, langkahPada()) } });
  assert.equal(k.status, 200);
  assert.equal(k.json.pemulihan.length, 10);
  assert.ok(k.json.pemulihan.every((x) => /^[A-Z2-7]{5}-[A-Z2-7]{5}$/.test(x)));
  const st = (await panggil(E, a.cookie, "/api/profil/saya/totp")).json;
  assert.deepEqual(st, { tersedia: true, aktif: true, sisa_pemulihan: 10 });
  assert.ok(!JSON.stringify(st).includes("rahasia"));
  const hp = (await q("SELECT kode_hash FROM akun_totp_pulih WHERE akun_id = ?", a.id).all()).results.map((x) => x.kode_hash);
  assert.equal(hp.length, 10);
  assert.ok(k.json.pemulihan.every((x) => !hp.includes(x)), "hanya hash tersimpan");
  assert.equal((await panggil(E, a.cookie, "/api/profil/saya/totp/mulai", { metode: "POST", badan: {} })).status, 409, "aktif: matikan dulu");
  assert.equal((await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'akun_totp' AND aksi = 'ubah' AND siapa = ?", a.id).first()).n, 1, "jejak aktifkan");
});

test("masuk: sandi benar tanpa sesi -> tiket; kode benar membuat sesi; kode dipakai ulang dan kode salah ditolak", async () => {
  const a = await akunTotp();
  const r = await masukSandi(a);
  const j = await isi(r);
  assert.equal(r.status, 200);
  assert.equal(j.perlu_totp, true);
  assert.match(j.tiket, /^[0-9a-f]{64}$/);
  assert.equal(ambilCookie(r), null, "belum ada sesi");
  assert.equal((await q("SELECT COUNT(*) AS n FROM masuk_tiket WHERE tiket_hash = ?", j.tiket).first()).n, 0, "tiket polos tidak tersimpan");
  // kode langkah aktivasi sudah terpakai: ditolak (pakai ulang)
  assert.equal((await langkah2({ tiket: j.tiket, kode: await kodeTotp(a.rahasia, a.l0) })).status, 401, "kode aktivasi dipakai ulang");
  const kode = await kodeTotp(a.rahasia, a.l0 + 1);
  const ok = await langkah2({ tiket: j.tiket, kode });
  assert.equal(ok.status, 200);
  assert.ok(ambilCookie(ok), "sesi dibuat");
  assert.equal((await isi(ok)).peran, "anggota");
  assert.equal((await kirim("/api/saya", { cookie: ambilCookie(ok) }).then(isi)).masuk, true);
  assert.equal((await langkah2({ tiket: j.tiket, kode })).status, 401, "tiket sekali pakai");
  const j2 = await isi(await masukSandi(a));
  assert.equal((await langkah2({ tiket: j2.tiket, kode })).status, 401, "kode sama di tiket baru = pakai ulang");
});

test("tiket: tebakan, bentuk salah, kedaluwarsa, dan akun nonaktif ditolak; dua bukti sekaligus 422", async () => {
  const a = await akunTotp();
  const kode = await kodeTotp(a.rahasia, a.l0 + 1);
  assert.equal((await langkah2({ tiket: "f".repeat(64), kode })).status, 401, "tiket tebakan");
  assert.equal((await langkah2({ tiket: "xyz", kode })).status, 422);
  const t = (await isi(await masukSandi(a))).tiket;
  assert.equal((await langkah2({ tiket: t, kode, pemulihan: a.pemulihan[0] })).status, 422);
  assert.equal((await langkah2({ tiket: t })).status, 422);
  const th = (await q("SELECT tiket_hash FROM masuk_tiket WHERE akun_id = ?", a.id).first()).tiket_hash;
  await q("UPDATE masuk_tiket SET sampai = unixepoch() - 1 WHERE tiket_hash = ?", th).run();
  assert.equal((await langkah2({ tiket: t, kode })).status, 401, "kedaluwarsa");
  const t2 = (await isi(await masukSandi(a))).tiket;
  await q("UPDATE akun SET status = 'nonaktif' WHERE id = ?", a.id).run();
  assert.equal((await langkah2({ tiket: t2, kode })).status, 401, "akun nonaktif");
});

test("kode pemulihan sekali pakai (strip dan huruf kecil diterima) + jejak", async () => {
  const a = await akunTotp();
  const t = (await isi(await masukSandi(a))).tiket;
  const r = await langkah2({ tiket: t, pemulihan: a.pemulihan[3].toLowerCase() });
  assert.equal(r.status, 200);
  assert.ok(ambilCookie(r));
  assert.equal((await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'akun_totp_pulih' AND aksi = 'masuk' AND siapa = ?", a.id).first()).n, 1);
  const t2 = (await isi(await masukSandi(a))).tiket;
  assert.equal((await langkah2({ tiket: t2, pemulihan: a.pemulihan[3] })).status, 401, "sudah dipakai");
  assert.equal((await panggil(E, a.cookie, "/api/profil/saya/totp")).json.sisa_pemulihan, 9);
});

test("laju per akun: percobaan keenam dalam 15 menit 429 walau kodenya benar", async () => {
  const a = await akunTotp();
  const t = (await isi(await masukSandi(a))).tiket;
  for (let i = 0; i < 4; i++) assert.equal((await langkah2({ tiket: t, kode: "999999" })).status, 401); // aktivasi sudah memakai 1 jatah
  const r = await langkah2({ tiket: t, kode: await kodeTotp(a.rahasia, a.l0 + 1) });
  assert.equal(r.status, 429);
  assert.equal(ambilCookie(r), null);
});

test("matikan butuh bukti: tanpa bukti 422, sandi salah 422, sandi benar -> masuk tanpa langkah kedua; matikan dengan kode juga jalan", async () => {
  const a = await akunTotp();
  const M = (badan) => panggil(E, a.cookie, "/api/profil/saya/totp/matikan", { metode: "POST", badan });
  assert.equal((await M({})).status, 422);
  assert.equal((await M({ sandi: "bukan-sandinya" })).status, 422);
  assert.equal((await q("SELECT aktif FROM akun_totp WHERE akun_id = ?", a.id).first()).aktif, 1);
  assert.equal((await M({ sandi: SANDI })).status, 200);
  assert.equal((await q("SELECT COUNT(*) AS n FROM akun_totp_pulih WHERE akun_id = ?", a.id).first()).n, 0);
  assert.equal((await q("SELECT COUNT(*) AS n FROM jejak WHERE tabel = 'akun_totp' AND aksi = 'cabut' AND siapa = ?", a.id).first()).n, 1);
  const r = await masukSandi(a);
  assert.ok(ambilCookie(r), "langsung bersesi");
  assert.equal((await isi(r)).perlu_totp, undefined);
  assert.equal((await M({ sandi: SANDI })).status, 404, "sudah mati");

  const b = await akunTotp();
  assert.equal((await panggil(E, b.cookie, "/api/profil/saya/totp/matikan", { metode: "POST", badan: { kode: await kodeTotp(b.rahasia, b.l0) } })).status, 422, "kode aktivasi dipakai ulang");
  assert.equal((await panggil(E, b.cookie, "/api/profil/saya/totp/matikan", { metode: "POST", badan: { kode: await kodeTotp(b.rahasia, b.l0 + 1) } })).status, 200);
});

test("TOTP_RAHASIA kosong: fitur mati (mulai 503, tersedia false); akun ber-TOTP tetap wajib langkah kedua, kode pemulihan tetap jalan", async () => {
  const a = await akunTotp();
  const kunci = E.TOTP_RAHASIA;
  delete E.TOTP_RAHASIA;
  try {
    const b = await akunBaru();
    assert.equal((await panggil(E, b.cookie, "/api/profil/saya/totp")).json.tersedia, false);
    assert.equal((await panggil(E, b.cookie, "/api/profil/saya/totp/mulai", { metode: "POST", badan: {} })).status, 503);
    const t = (await isi(await masukSandi(a))).tiket;
    assert.ok(t, "tetap fail-closed: tiket, bukan sesi");
    assert.equal((await langkah2({ tiket: t, kode: await kodeTotp(a.rahasia, a.l0 + 1) })).status, 503);
    assert.equal((await langkah2({ tiket: t, pemulihan: a.pemulihan[0] })).status, 200);
  } finally { E.TOTP_RAHASIA = kunci; }
});
