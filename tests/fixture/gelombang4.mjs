// Fixture gelombang 4 (G45-002): semua FIKTIF (surel example.org, nama rekaan), tanpa data nyata (K15, repo publik).
// Dipakai uji D1 lokal nyata (tests/_bantu.mjs buatEnv). Menulis langsung ke D1 uji lewat env.DB; sesi lewat hak.catatSesi supaya sama dengan jalur produksi.
import worker from "../../src/worker.js";
import * as hak from "../../src/hak.js";
import { sha } from "../../src/util.js";
import { minta } from "../_bantu.mjs";

export const PERAN_G4 = ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"];
let nomor = 0;
const HEX = (n) => n.toString(16).padStart(64, "0");

/** Akun fiktif aktif. peran salah satu PERAN_G4; wilayah otomatis berprovinsi "31". */
export async function buatAkun(env, peran = "anggota", { nama, prov, surel } = {}) {
  const n = ++nomor;
  const s = surel ?? `fx${n}-${peran}@example.org`;
  const cakupan = peran === "wilayah" ? (prov ?? "31") : null;
  const nm = nama ?? `Orang ${peran} ${n}`;
  const r = await env.DB.prepare("INSERT INTO akun (surel, nama, peran, cakupan_prov, status, garam, sandi, iterasi) VALUES (?,?,?,?, 'aktif', ?, ?, 100000)")
    .bind(s, nm, peran, cakupan, "a".repeat(32), "a".repeat(64)).run();
  return { id: r.meta.last_row_id, surel: s, peran, nama: nm, cakupan_prov: cakupan };
}

let sesiN = 0;
/** Cookie sesi sah untuk akun. */
export async function buatSesi(env, akun) {
  const token = HEX(1000 + ++sesiN);
  await hak.catatSesi(env, { idHash: await sha(token), akunId: akun.id, peran: akun.peran, sampai: Math.floor(Date.now() / 1000) + 3600, ipHash: "h" });
  return `sesi=${token}`;
}

/** { anggota: {...akun, cookie}, pengurus, ... super } */
export async function semuaPeran(env) {
  const h = {};
  for (const p of PERAN_G4) { const a = await buatAkun(env, p); h[p] = { ...a, cookie: await buatSesi(env, a) }; }
  return h;
}

let ipN = 0;
/** Memanggil worker.fetch utuh; kembalikan { status, json, teks }. cookie null = tanpa sesi. */
export async function panggil(env, cookie, jalur, { metode = "GET", badan } = {}) {
  const res = await worker.fetch(minta(jalur, { metode, badan, cookie: cookie ?? undefined, ip: `198.51.100.${(++ipN % 250) + 1}` }), env, { waitUntil() {} });
  const teks = await res.text();
  let j = null; try { j = JSON.parse(teks); } catch { /* bukan JSON */ }
  return { status: res.status, json: j, teks };
}

/** Klaim organisasi yang sudah disetujui admin (baris org_klaim setuju). */
export async function buatKlaimSetuju(env, akun, organisasiId, admin) {
  const [r] = await env.DB.batch([
    env.DB.prepare("INSERT INTO org_klaim (akun_id, organisasi_id, status, diputus_pada, diputus_oleh) VALUES (?,?, 'setuju', unixepoch(), ?)").bind(akun.id, organisasiId, admin.id),
    env.DB.prepare("INSERT OR IGNORE INTO org_anggota (organisasi_id, akun_id, peran_org, status) VALUES (?, ?, 'pemilik', 'aktif')").bind(organisasiId, akun.id), // seperti hak.orgPutus
  ]);
  return r.meta.last_row_id;
}

let ktaN = 0;
/** KTA fiktif. status 'aktif' + berlaku_sampai (bawaan setahun ke depan). */
export async function buatKta(env, akun, { jenis = "individu", status = "aktif", berlaku_sampai, tahun_masuk = 2024, dibuat } = {}) {
  const n = ++ktaN;
  const sampai = berlaku_sampai === undefined ? new Date(Date.now() + 365 * 86400e3).toISOString().slice(0, 10) : berlaku_sampai;
  const kta = "METI-" + String(2000 + n).padStart(4, "0") + "-" + String(n % 1000).padStart(3, "0") + "-" + String(n).padStart(5, "0"); // CHECK 0017: 19 karakter, strip di posisi 10 dan 14
  const r = await env.DB.prepare("INSERT INTO kta (akun_id, anggota_id, nomor_kta, tahun_masuk, jenis, nama_cetak, berlaku_sampai, status, nonce, dibuat) VALUES (?,?,?,?,?,?,?,?,?, COALESCE(?, unixepoch()))")
    .bind(akun?.id ?? null, `fx-ang-${n}`, kta, tahun_masuk, jenis, `Nama Cetak ${n}`, sampai, status, String(n).padStart(16, "0"), dibuat ?? null).run();
  return r.meta.last_row_id;
}

let daftarN = 0;
/** Pendaftaran fiktif (token_hash unik). */
export async function buatPendaftaran(env, { status = "menunggu", jenis = "individu", akunId = null, pengurus = null, bayar = "belum", prov = "31", dibuat } = {}) {
  const n = ++daftarN;
  const putus = status === "menunggu" ? [null, null] : [Math.floor(Date.now() / 1000), pengurus?.id ?? null];
  const r = await env.DB.prepare("INSERT INTO pendaftaran (token_hash, jenis, status, nama, surel, hp, prov, setuju_pdp, bayar, akun_id, dibuat, diputus_pada, diputus_oleh) VALUES (?,?,?,?,?,?,?,1,?,?, COALESCE(?, unixepoch()),?,?)")
    .bind(HEX(5000 + n), jenis, status, `Pendaftar ${n}`, `daftar${n}@example.org`, "0800000" + String(n).padStart(4, "0"), prov, bayar, akunId, dibuat ?? null, putus[0], putus[1]).run();
  return r.meta.last_row_id;
}

let naskahN = 0;
/** Naskah berstatus disahkan lewat jalur dua kunci (pembuat admin, pengesah pengurus). Hasil { id, ref }. */
export async function buatNaskahSah(env, pembuat, pengesah, { jenis = "keputusan", judul } = {}) {
  const n = ++naskahN, ref = `nk-${9000 + n}`;
  const r = await env.DB.prepare("INSERT INTO naskah (ref, jenis, judul, tanggal, oleh) VALUES (?,?,?, '2026-11-01', ?)").bind(ref, jenis, judul ?? `Naskah uji ${n}`, pembuat.id).run();
  const id = r.meta.last_row_id;
  await env.DB.prepare("UPDATE naskah SET status = 'menunggu', diajukan = unixepoch() WHERE id = ?").bind(id).run();
  await env.DB.prepare("UPDATE naskah SET status = 'disahkan', disahkan_oleh = ?, disahkan_pada = unixepoch() WHERE id = ?").bind(pengesah.id, id).run();
  return { id, ref };
}

/** Kunci terlarang yang ditemukan di objek JSON (RU §3 butir 5). */
export function kunciTerlarang(obj, daftar = ["surel", "telepon", "sandi", "garam", "token_hash", "surel_hash", "aktivasi_hash"]) {
  const ada = new Set();
  const jalan = (v) => { if (Array.isArray(v)) v.forEach(jalan); else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (daftar.includes(k)) ada.add(k); jalan(x); } };
  jalan(obj);
  return [...ada];
}
