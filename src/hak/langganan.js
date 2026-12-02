// src/hak/langganan.js: fungsi domain langganan di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { HALAMAN_ADM, gerbangAdm, ip16, salah, tanpaTabel, terjemah } from "./inti.js";

/* ========================= Langganan newsletter 0014 ========================= */
// Publik (tamu) boleh mendaftar dan berhenti; daftar dan CSV hanya admin. Hasil null = migrasi 0014 belum diterapkan (rute membalas 503).
// Tidak pernah mengembalikan apakah suatu surel sudah terdaftar kepada pemanggil publik.
export const MINAT_LANGGANAN = ["kebijakan", "proyek", "acara", "kajian", "lowongan"];
const jejakLg = (aksi, kunciSql) =>
  `INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) SELECT ?, ?, '${aksi}', 'langganan', CAST(id AS TEXT), ?, ? FROM langganan WHERE ${kunciSql} = ? AND changes() > 0`;
export async function langgananDaftar(env, akun, d) {
  return tanpaTabel(async () => {
    const peran = akun?.peran ?? "publik", ke = JSON.stringify({ ringkas: "langganan newsletter" });
    try {
      const [u] = await env.DB.batch([
        // surel sudah ada dan aktif: tidak diubah (data milik orang lain tak boleh ditimpa lewat formulir publik). Berhenti: diaktifkan lagi.
        env.DB.prepare("INSERT INTO langganan (surel, nama, instansi, minat, token_berhenti, akun_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6) " +
          "ON CONFLICT (surel) DO UPDATE SET status = 'aktif', nama = excluded.nama, instansi = excluded.instansi, minat = excluded.minat, token_berhenti = excluded.token_berhenti, " +
          "setuju_pada = unixepoch(), diubah = unixepoch(), akun_id = COALESCE(langganan.akun_id, excluded.akun_id) WHERE langganan.status = 'berhenti'")
          .bind(d.surel, d.nama, d.instansi ?? null, JSON.stringify(d.minat), d.token, akun?.id ?? null),
        env.DB.prepare(jejakLg("gabung", "surel")).bind(akun?.id ?? null, peran, ke, ip16(d.ipHash), d.surel),
      ]);
      return { baru: u.meta.changes > 0 };
    } catch (e) { throw terjemah(e); }
  });
}
// Berhenti lewat token (tautan) atau lewat akun masuk (surel akun). Idempoten: sudah berhenti tetap { ada: true }.
export async function langgananBerhenti(env, akun, token, ipHash = null) {
  const lewatAkun = token == null;
  if (lewatAkun ? !akun?.surel : !/^[0-9a-f]{64}$/.test(String(token))) return { ada: false };
  const kolom = lewatAkun ? "surel" : "token_berhenti", nilai = lewatAkun ? String(akun.surel).trim().toLowerCase() : token;
  const peran = akun?.peran ?? "publik", ke = JSON.stringify({ ringkas: "berhenti langganan" });
  return tanpaTabel(async () => {
    try {
      const [u, , s] = await env.DB.batch([
        env.DB.prepare(`UPDATE langganan SET status = 'berhenti', diubah = unixepoch() WHERE ${kolom} = ? AND status = 'aktif'`).bind(nilai),
        env.DB.prepare(jejakLg("cabut", kolom)).bind(akun?.id ?? null, peran, ke, ip16(ipHash), nilai),
        env.DB.prepare(`SELECT 1 AS x FROM langganan WHERE ${kolom} = ?`).bind(nilai),
      ]);
      return { ada: u.meta.changes > 0 || s.results.length > 0 };
    } catch (e) { throw terjemah(e); }
  });
}
// Status langganan akun yang masuk (untuk mengisi formulir dan tombol berhenti). Tanpa token.
export async function langgananSaya(env, akun) {
  if (!akun?.surel) return { terdaftar: false };
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT status, minat, instansi FROM langganan WHERE surel = ?").bind(String(akun.surel).trim().toLowerCase()).first();
    if (!r) return { terdaftar: false };
    let minat = []; try { minat = JSON.parse(r.minat); } catch { /* minat rusak = kosong */ }
    return { terdaftar: true, aktif: r.status === "aktif", minat, instansi: r.instansi };
  });
}
const BATAS_CSV = 20000;
export async function langgananAdmin(env, akun, { hal = 1, status, csv = false } = {}) {
  gerbangAdm(akun);
  if (status && !["aktif", "berhenti"].includes(status)) throw salah("status tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  const w = status ? " WHERE status = ?" : "", b = status ? [status] : [];
  const kolom = "id, surel, nama, instansi, minat, status, setuju_pada, dibuat, diubah, akun_id";
  return tanpaTabel(async () => {
    const ambil = csv
      ? env.DB.prepare(`SELECT ${kolom} FROM langganan${w} ORDER BY id LIMIT ?`).bind(...b, BATAS_CSV)
      : env.DB.prepare(`SELECT ${kolom} FROM langganan${w} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...b, HALAMAN_ADM, (h - 1) * HALAMAN_ADM);
    const [r, t, m] = await env.DB.batch([ambil,
      env.DB.prepare("SELECT COALESCE(SUM(status = 'aktif'), 0) AS aktif, COALESCE(SUM(status = 'berhenti'), 0) AS berhenti FROM langganan"),
      env.DB.prepare("SELECT j.value AS minat, COUNT(*) AS n FROM langganan l, json_each(l.minat) j WHERE l.status = 'aktif' GROUP BY j.value")]);
    const perMinat = Object.fromEntries(MINAT_LANGGANAN.map((k) => [k, 0]));
    for (const x of m.results) if (x.minat in perMinat) perMinat[x.minat] = x.n;
    const baris = r.results.map((x) => { let minat = []; try { minat = JSON.parse(x.minat); } catch { /* kosong */ } return { ...x, minat }; });
    if (csv) await env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', 'langganan', 'csv', ?)")
      .bind(akun.id, akun.peran, JSON.stringify({ ringkas: "unduh csv langganan, " + baris.length + " baris" })).run();
    return { baris, aktif: t.results[0].aktif, berhenti: t.results[0].berhenti, total: t.results[0].aktif + t.results[0].berhenti, per_minat: perMinat };
  });
}
