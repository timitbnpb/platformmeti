// src/hak/lalin.js: fungsi domain lalin di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { gerbangAdm, kini, salah, tanpaTabel } from "./inti.js";

/* ========================= Lalu lintas orang vs AI (0020) ========================= */
export const HARI_MS = 86400000, WIB_MS = 7 * 3600e3;
export const tglLalin = (ms) => new Date(ms + WIB_MS).toISOString().slice(0, 10);
const GUARD = "INSERT INTO lalin (tgl, dim, kunci, n) SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM lalin WHERE tgl = ?1 AND dim = ?2 AND kunci = ?3) OR (SELECT COUNT(*) FROM lalin WHERE tgl = ?1 AND dim = ?2) < 80 ON CONFLICT (tgl, dim, kunci) DO UPDATE SET n = n + ?4";
const PASTI = "INSERT INTO lalin (tgl, dim, kunci, n) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (tgl, dim, kunci) DO UPDATE SET n = n + ?4";
const JIKA_BARU = "INSERT INTO lalin (tgl, dim, kunci, n) SELECT ?1, ?2, ?3, 1 WHERE changes() = 1 ON CONFLICT (tgl, dim, kunci) DO UPDATE SET n = n + 1";
let GARAM_LALIN = null, RENTANG_LALIN = null;

// Garam harian: dibuat saat pertama dipakai; hari baru = garam lama dan hash tamu lama dimusnahkan (retensi dirawat di sini).
export async function lalinGaram(env, tgl) {
  if (GARAM_LALIN?.tgl === tgl) return GARAM_LALIN.garam;
  const baru = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const ins = await env.DB.prepare("INSERT OR IGNORE INTO lalin_garam (tgl, garam) VALUES (?, ?)").bind(tgl, baru).run();
  const g = (await env.DB.prepare("SELECT garam FROM lalin_garam WHERE tgl = ?").bind(tgl).first()).garam;
  if (ins.meta.changes === 1) {
    const sekarang = Date.parse(tgl + "T00:00:00Z");
    await env.DB.batch([
      env.DB.prepare("DELETE FROM lalin_garam WHERE tgl < ?").bind(tgl),
      env.DB.prepare("DELETE FROM lalin_tamu WHERE tgl < ?").bind(tgl),
      env.DB.prepare("DELETE FROM lalin WHERE dim = 'jam' AND tgl < ?").bind(tglLalin(sekarang - 3 * HARI_MS)),
      env.DB.prepare("DELETE FROM lalin WHERE dim <> 'jenis' AND tgl < ?").bind(tglLalin(sekarang - 120 * HARI_MS))]);
  }
  GARAM_LALIN = { tgl, garam: g };
  return g;
}
// -> { operator: [[net, n, bits]] }, cache isolat 6 jam; tabel belum ada = kosong (semua tak terverifikasi).
export async function lalinRentang(env, kini, cidrKe) {
  if (RENTANG_LALIN && kini - RENTANG_LALIN.dimuat < 6 * 3600e3) return RENTANG_LALIN.op;
  const op = {};
  try {
    for (const x of (await env.DB.prepare("SELECT operator, cidr FROM lalin_ip").all()).results) op[x.operator] = JSON.parse(x.cidr).map(cidrKe).filter(Boolean);
  } catch { /* tabel belum ada */ }
  RENTANG_LALIN = { dimuat: kini, op };
  return op;
}
export async function lalinSimpanRentang(env, operator, cidr, kini) {
  await env.DB.prepare("INSERT INTO lalin_ip (operator, cidr, diambil) VALUES (?, ?, ?) ON CONFLICT (operator) DO UPDATE SET cidr = excluded.cidr, diambil = excluded.diambil")
    .bind(operator, JSON.stringify(cidr), Math.floor(kini / 1000)).run();
  RENTANG_LALIN = null;
}
export const lalinRentangUsang = async (env, kini) => {
  const r = await tanpaTabel(() => env.DB.prepare("SELECT COUNT(*) AS n, MIN(diambil) AS tertua FROM lalin_ip").first());
  return !r || r.n === 0 || r.tertua < kini / 1000 - 26 * 3600;
};
// rencana.bobot = kunjungan yang diwakili satu catatan (perayap disampel 1 dari N, jadi bobot N; orang selalu 1).
// rencana = keluaran lalin.rencanaHit; tamu = { h, hjam } (hash bergaram), jalur untuk "sedang membaca".
export async function lalinTulis(env, rencana, tamu = null) {
  const { tgl, jam, jenis, dim, bobot = 1 } = rencana, s = [];
  const d = (kunci) => s.push(env.DB.prepare(PASTI).bind(tgl, "jenis", kunci, bobot));
  const j = (kunci) => s.push(env.DB.prepare(PASTI).bind(tgl, "jam", `${kunci}|${jam}`, bobot));
  if (jenis === "manusia") {
    s.push(env.DB.prepare("INSERT OR IGNORE INTO lalin_tamu (tgl, h) VALUES (?, ?)").bind(tgl, tamu.h));
    s.push(env.DB.prepare(JIKA_BARU).bind(tgl, "jenis", "orang"));
    d("tampilan"); j("tampilan");
    s.push(env.DB.prepare("INSERT OR IGNORE INTO lalin_tamu (tgl, h) VALUES (?, ?)").bind(tgl, tamu.hjam));
    s.push(env.DB.prepare(JIKA_BARU).bind(tgl, "jam", `orang|${jam}`));
    if (rencana.klik_ai) { d("klik_ai"); j("klik_ai"); }
    s.push(env.DB.prepare("INSERT INTO lalin_kini (h, waktu, jalur) VALUES (?, ?, ?) ON CONFLICT (h) DO UPDATE SET waktu = excluded.waktu, jalur = excluded.jalur")
      .bind(tamu.h.slice(0, 8), tamu.kini, String(rencana.jalur).slice(0, 80)));
    s.push(env.DB.prepare("DELETE FROM lalin_kini WHERE waktu < ?").bind(tamu.kini - 10 * 60000));
  } else { d(jenis); j(jenis); }
  for (const [dm, kunci] of dim) s.push(env.DB.prepare(GUARD).bind(tgl, dm, String(kunci).replace(/[\u0000-\u001F<>"\\]/g, "").slice(0, 120) || "-", bobot));
  await env.DB.batch(s);
}

// "Sedang membaca": satu baris per pengunjung dalam 5 menit terakhir.
const ringkasKini = (baris) => {
  const buka = {};
  for (const x of baris) buka[x.jalur] = (buka[x.jalur] || 0) + 1;
  return { online: baris.length, buka: Object.entries(buka).sort((a, b) => b[1] - a[1]).slice(0, 10) };
};
const kiniLalin = (env, sekarang) => env.DB.prepare("SELECT h, jalur FROM lalin_kini WHERE waktu > ? ORDER BY waktu DESC").bind(sekarang - 5 * 60000);
// Penyegaran berkala layar admin: hanya satu bacaan kecil, bukan seluruh laporan.
export async function lalinKini(env, akun, sekarang = Date.now()) {
  gerbangAdm(akun);
  return tanpaTabel(async () => ringkasKini((await kiniLalin(env, sekarang).all()).results));
}

const RENTANG_ADM = { "24j": 1, "7h": 7, "30h": 30, semua: 0 };
const JENIS_LALIN = ["orang", "tampilan", "ai_jawab", "ai_crawl", "mesin_cari", "tak", "klik_ai"];
// 24 jam terakhir dari penghitung per jam (tgl + HH WIB); baris = [{ tgl, kunci: "jenis|HH", n }].
export function lalin24(baris, sekarang) {
  const hari = tglLalin(sekarang), kemarin = tglLalin(sekarang - HARI_MS);
  const jamKini = Number(new Date(sekarang + WIB_MS).toISOString().slice(11, 13));
  const nilai = Object.fromEntries(baris.map((x) => [`${x.tgl}|${x.kunci}`, x.n]));
  const per_jam = [], total24 = Object.fromEntries(JENIS_LALIN.map((k) => [k, 0]));
  for (let i = 23; i >= 0; i--) {
    const h = (jamKini - i + 24) % 24, tgl = jamKini - i < 0 ? kemarin : hari, HH = String(h).padStart(2, "0");
    const v = (k) => nilai[`${tgl}|${k}|${HH}`] || 0, b = { jam: HH, tgl };
    for (const k of JENIS_LALIN) { b[k] = v(k); total24[k] += b[k]; }
    per_jam.push(b);
  }
  return { per_jam, total24 };
}
export async function lalinAdmin(env, akun, r = "7h", sekarang = Date.now()) {
  gerbangAdm(akun);
  if (!(r in RENTANG_ADM)) throw salah("rentang tidak sah");
  const hari = tglLalin(sekarang), kemarin = tglLalin(sekarang - HARI_MS);
  const dari = r === "semua" ? "0000-00-00" : r === "24j" ? kemarin : tglLalin(sekarang - (RENTANG_ADM[r] - 1) * HARI_MS);
  return tanpaTabel(async () => {
    const [kini, jam, semua, seri, dim, ip] = await env.DB.batch([
      kiniLalin(env, sekarang),
      env.DB.prepare("SELECT tgl, kunci, n FROM lalin WHERE dim = 'jam' AND tgl >= ?").bind(kemarin),
      env.DB.prepare("SELECT kunci, SUM(n) AS n, MIN(tgl) AS mulai FROM lalin WHERE dim = 'jenis' GROUP BY kunci"),
      env.DB.prepare("SELECT tgl, kunci, n FROM lalin WHERE dim = 'jenis' AND tgl >= ? ORDER BY tgl").bind(dari),
      env.DB.prepare(`WITH d AS (SELECT dim, kunci, SUM(n) AS n FROM lalin WHERE dim NOT IN ('jenis','jam') AND tgl >= ? GROUP BY dim, kunci)
        SELECT dim, kunci, n FROM (SELECT *, row_number() OVER (PARTITION BY dim ORDER BY n DESC, kunci) AS r FROM d) WHERE r <= 100 ORDER BY dim, n DESC, kunci`).bind(dari),
      env.DB.prepare("SELECT MAX(diambil) AS diambil, COUNT(*) AS operator FROM lalin_ip")]);
    const { per_jam, total24 } = lalin24(jam.results, sekarang);
    const sejak = Object.fromEntries(JENIS_LALIN.map((k) => [k, 0])); let mulai = hari;
    for (const x of semua.results) { sejak[x.kunci] = x.n; if (x.mulai < mulai) mulai = x.mulai; }
    const peta = {};
    for (const x of seri.results) (peta[x.tgl] ||= { tgl: x.tgl, ...Object.fromEntries(JENIS_LALIN.map((k) => [k, 0])) })[x.kunci] = x.n;
    const D = {};
    for (const x of dim.results) (D[x.dim] ||= []).push([x.kunci, x.n]);
    return { rentang: r, hari, ...ringkasKini(kini.results), orang_hari_ini: peta[hari]?.orang || 0,
      total24, sejak, mulai, seri: Object.values(peta), per_jam: r === "24j" ? per_jam : null, dim: D,
      rentang_ip: { operator: ip.results[0]?.operator || 0, diambil: ip.results[0]?.diambil || null } };
  });
}

// Laporan halaman tak terpakai (sisa audit 98): kunjungan ORANG per halaman dalam `hari` (30 atau 90) hari terakhir WIB.
// peta = [{ berkas, kunci: [...] }] dari src/lalin.js petaHalaman(). Hasil urut naik (0 dulu). null = tabel belum ada.
// Batas: dimensi halaman dibatasi 80 kunci berbeda per hari (GUARD di atas) dan disimpan 120 hari; halaman langka di hari ramai bisa tak tercatat.
export async function lalinTakTerpakai(env, akun, hari, peta, sekarang = Date.now()) {
  gerbangAdm(akun);
  if (![30, 90].includes(hari)) throw salah("rentang tidak sah");
  const dari = tglLalin(sekarang - (hari - 1) * HARI_MS);
  return tanpaTabel(async () => {
    const [r, m] = await env.DB.batch([
      env.DB.prepare("SELECT kunci, SUM(n) AS n FROM lalin WHERE dim = 'halaman' AND tgl >= ? GROUP BY kunci").bind(dari),
      env.DB.prepare("SELECT MIN(tgl) AS mulai FROM lalin WHERE dim = 'halaman'"),
    ]);
    const n = new Map(r.results.map((x) => [x.kunci, x.n]));
    const baris = peta.map((h) => ({ berkas: h.berkas, halaman: h.kunci[0], kunjungan: h.kunci.reduce((a, k) => a + (n.get(k) ?? 0), 0) }))
      .sort((a, b) => a.kunjungan - b.kunjungan || (a.berkas < b.berkas ? -1 : 1));
    return { hari, dari, data_mulai: m.results[0]?.mulai ?? null, nol: baris.filter((x) => !x.kunjungan).length, baris };
  });
}
