// src/hak/akun.js: kelola akun oleh admin, pengajuan ganti surel, riwayat masuk, usul surel METI, pemberitahuan (0075). Modul lain hanya mengimpor ../hak.js.
import { samarSurel } from "../util.js";
import { HALAMAN_ADM, gerbangAdm, gerbangMasuk, ip16, jagaSasaran, jejakAdm, kini, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { periksaNamaSurel } from "./surel.js";

// Pemegang jabatan menurut SK yang masih berjalan (sama dengan DPT pengurus di suara.js).
const JABATAN_AKTIF = "SELECT akun_id FROM pengurus_jabatan WHERE akun_id IS NOT NULL AND batal = 0 AND mulai <= date('now', '+7 hours') AND (selesai IS NULL OR selesai >= date('now', '+7 hours'))";
const HARI = 86400, MASA_SEMENTARA = 72 * 3600, SIMPAN_GAGAL = 90 * HARI;
const tabelTiada = (e) => /no such table/i.test(String(e?.message) + String(e?.cause?.message));
const jejakAkun = (env, akun, aksi, id, ringkas, syarat = "1", ...b) =>
  env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, 'akun', ?, ? WHERE ${syarat}`)
    .bind(akun.id, akun.peran, aksi, String(id), JSON.stringify({ ringkas: String(ringkas).slice(0, 300) }), ...b);

/* ---------- daftar akun ---------- */
export const URUT_AKUN = ["nama", "surel", "peran", "status", "masuk_terakhir", "dibuat"];
export async function akunDaftarAdmin(env, akun, { cari, peran, status, prov, tanpaJabatan, urut = "-dibuat", hal = 1 } = {}) {
  gerbangAdm(akun);
  const kolom = String(urut).replace(/^-/, "");
  if (!URUT_AKUN.includes(kolom)) throw salah("kolom urut di luar daftar putih");
  const h = Math.min(Math.max(parseInt(hal, 10) || 1, 1), 10000);
  const dasar = [], bd = [];
  if (akun.peran !== "super") dasar.push("a.peran <> 'super'");
  if (cari) {
    const teks = "%" + String(cari).slice(0, 100).replace(/[\\%_]/g, "\\$&") + "%";
    dasar.push("(a.surel LIKE ? ESCAPE '\\' OR a.nama LIKE ? ESCAPE '\\')"); bd.push(teks, teks);
  }
  if (tanpaJabatan) dasar.push(`a.peran = 'pengurus' AND a.status <> 'nonaktif' AND a.id NOT IN (${JABATAN_AKTIF})`);
  if (prov) { dasar.push("COALESCE(a.cakupan_prov, p.kode_prov) = ?"); bd.push(prov); }
  const dari = "FROM akun a LEFT JOIN profil p ON p.akun_id = a.id";
  const di = (xs) => (xs.length ? " WHERE " + xs.join(" AND ") : "");
  const saring = [...dasar], bs = [...bd];
  if (peran) { saring.push("a.peran = ?"); bs.push(peran); }
  if (status) { saring.push("a.status = ?"); bs.push(status); }
  const [baris, faset] = await env.DB.batch([
    env.DB.prepare("SELECT a.id, a.surel, a.nama, a.peran, a.cakupan_prov, a.bahasa, a.status, a.wajib_ganti, a.masuk_terakhir, a.dibuat, a.dibuat_oleh, p.kode_prov, " +
      `EXISTS (SELECT 1 FROM akun_totp t WHERE t.akun_id = a.id AND t.aktif = 1) AS dua_langkah ${dari}${di(saring)} ` +
      `ORDER BY a.${kolom} ${String(urut).startsWith("-") ? "DESC" : "ASC"}, a.id LIMIT ? OFFSET ?`).bind(...bs, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
    env.DB.prepare(`SELECT a.peran, a.status, COUNT(*) AS n ${dari}${di(dasar)} GROUP BY a.peran, a.status`).bind(...bd),
  ]);
  // chip saringan: hitungan peran mengikuti saringan status, hitungan status mengikuti saringan peran
  const hitungan = { peran: {}, status: {} };
  let total = 0;
  for (const r of faset.results) {
    const okP = !peran || r.peran === peran, okS = !status || r.status === status;
    if (okS) hitungan.peran[r.peran] = (hitungan.peran[r.peran] ?? 0) + r.n;
    if (okP) hitungan.status[r.status] = (hitungan.status[r.status] ?? 0) + r.n;
    if (okP && okS) total += r.n;
  }
  return { akun: baris.results, hal: h, per: HALAMAN_ADM, total, hitungan };
}

// Akun sasaran tanpa kolom rahasia. Tak ada = 404.
export async function akunSasaran(env, akun, id) {
  gerbangAdm(akun);
  if (!/^\d{1,12}$/.test(String(id))) throw salah("id tidak sah");
  const s = await env.DB.prepare("SELECT id, surel, peran, status, sandi IS NOT NULL AS ada_sandi FROM akun WHERE id = ?").bind(Number(id)).first();
  if (!s) throw mk("tidak_ditemukan", 404, "akun tidak ada");
  return s;
}
// Sasaran yang boleh diubah kredensialnya oleh pemanggil.
export async function akunSasaranKelola(env, akun, id) {
  const s = await akunSasaran(env, akun, id);
  jagaSasaran(akun, s);
  return s;
}

/* ---------- sandi sementara ---------- */
export async function akunSandiSementara(env, akun, id, { hash, garam, iterasi }, alasan) {
  const s = await akunSasaranKelola(env, akun, id);
  if (s.status === "nonaktif") throw mk("konflik", 409, "akun nonaktif: aktifkan dulu");
  const sampai = kini() + MASA_SEMENTARA;
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare("UPDATE akun SET sandi = ?, garam = ?, iterasi = ?, wajib_ganti = 1, status = 'aktif', aktivasi_hash = NULL, aktivasi_sampai = NULL WHERE id = ?").bind(hash, garam, iterasi, s.id),
        env.DB.prepare("INSERT INTO akun_sandi_sementara (akun_id, sampai) VALUES (?, ?) ON CONFLICT (akun_id) DO UPDATE SET sampai = excluded.sampai").bind(s.id, sampai),
        env.DB.prepare("DELETE FROM sesi WHERE akun_id = ?").bind(s.id),
        env.DB.prepare("DELETE FROM masuk_tiket WHERE akun_id = ?").bind(s.id),
        batalPengajuan(env, akun, s.id),
        jejakAkun(env, akun, "ganti-sandi", s.id, "sandi sementara: " + alasan),
      ]);
    } catch (e) { throw terjemah(e); }
    return { sampai };
  });
}
// Jalur sistem (masuk): true = sandi sementara sudah lewat masa berlakunya.
export async function sandiSementaraLewat(env, akunId) {
  try { return !!(await env.DB.prepare("SELECT 1 AS x FROM akun_sandi_sementara WHERE akun_id = ? AND sampai <= ?").bind(akunId, kini()).first()); }
  catch (e) { if (tabelTiada(e)) return false; throw e; }
}

/* ---------- ganti surel ---------- */
// Pernyataan ganti surel: cabut sesi, tautan aktivasi, tautan Google, tiket. syarat = klausa tambahan agar putusan pengajuan atomik.
const stmtGantiSurel = (env, id, surel, syarat = "1", ...b) => [
  env.DB.prepare(`UPDATE akun SET surel = ?, aktivasi_hash = NULL, aktivasi_sampai = NULL WHERE id = ? AND ${syarat}`).bind(surel, id, ...b),
  ...["sesi", "akun_google", "masuk_tiket"].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE akun_id = ? AND ${syarat}`).bind(id, ...b)),
];
const ringkasSurel = (lama, baru, alasan) => `ganti surel ${samarSurel(lama)} ke ${samarSurel(baru)}: ${alasan}`;
const batalPengajuan = (env, akun, id) =>
  env.DB.prepare("UPDATE ganti_surel SET status = 'batal', diputus_pada = ?, diputus_oleh = ? WHERE akun_id = ? AND status = 'baru'").bind(kini(), akun.id, id);

export async function akunGantiSurel(env, akun, id, surel, alasan) {
  const s = await akunSasaranKelola(env, akun, id);
  if (s.surel.toLowerCase() === surel) throw salah("surel sama dengan yang lama");
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([...stmtGantiSurel(env, s.id, surel), batalPengajuan(env, akun, s.id), jejakAkun(env, akun, "ubah", s.id, ringkasSurel(s.surel, surel, alasan))]);
    } catch (e) { throw terjemah(e); } // UNIQUE NOCASE = konflik
    return true;
  });
}

export async function gantiSurelSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, surel_baru, alasan, status, catatan, dibuat, diputus_pada FROM ganti_surel WHERE akun_id = ? ORDER BY id DESC LIMIT 10").bind(akun.id).all()).results);
}
// Surel yang sudah dipakai akun lain sengaja tidak diberitahukan di sini (tidak bisa dipakai menebak akun); ditolak saat disetujui.
export async function gantiSurelAjukan(env, akun, surel, alasan, sandiLama) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        // sandi yang baru diverifikasi rute: reset yang menyela menggugurkan pengajuan
        env.DB.prepare("INSERT INTO ganti_surel (akun_id, surel_baru, alasan) SELECT id, ?, ? FROM akun WHERE id = ? AND sandi = ?").bind(surel, alasan, akun.id, sandiLama),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'kirim', 'ganti_surel', ?, ? WHERE changes() > 0")
          .bind(akun.id, akun.peran, String(akun.id), JSON.stringify({ ringkas: "ajukan ganti surel " + samarSurel(surel) })),
      ]);
      return r.meta.changes ? { id: r.meta.last_row_id } : null;
    } catch (e) { throw terjemah(e); } // indeks unik (satu aktif) dan trigger batas = konflik
  });
}
export async function gantiSurelAntrean(env, akun, status, hal = 1) {
  gerbangAdm(akun);
  if (!["baru", "setuju", "tolak", "batal"].includes(status)) throw salah("antrean tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  const dari = "FROM ganti_surel g JOIN akun a ON a.id = g.akun_id WHERE g.status = ?" + (akun.peran === "super" ? "" : " AND a.peran <> 'super'");
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT g.id, g.akun_id, a.nama, a.surel, a.peran, g.surel_baru, g.alasan, g.status, g.catatan, g.dibuat, g.diputus_pada ${dari} ORDER BY g.id DESC LIMIT ? OFFSET ?`).bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n ${dari}`).bind(status),
    ]);
    return { baris: b.results, total: c.results[0].n };
  });
}
export async function gantiSurelPutus(env, akun, id, aksi, catatan = null) {
  gerbangAdm(akun);
  if (!["setuju", "tolak"].includes(aksi) || !/^\d{1,12}$/.test(String(id))) throw salah("putusan tidak sah");
  return tanpaTabel(async () => {
    const g = await env.DB.prepare("SELECT g.id, g.akun_id, g.surel_baru, g.alasan, a.surel FROM ganti_surel g JOIN akun a ON a.id = g.akun_id WHERE g.id = ? AND g.status = 'baru'").bind(Number(id)).first();
    if (!g) return { ubah: 0 };
    const s = await akunSasaranKelola(env, akun, g.akun_id);
    const syarat = "EXISTS (SELECT 1 FROM ganti_surel WHERE id = ? AND status = 'baru')";
    const putus = env.DB.prepare("UPDATE ganti_surel SET status = ?, catatan = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'baru'").bind(aksi, catatan, kini(), akun.id, g.id);
    const ringkas = aksi === "setuju" ? ringkasSurel(g.surel, g.surel_baru, g.alasan) : "tolak ganti surel: " + catatan;
    const jejak = jejakAkun(env, akun, "tinjau", s.id, ringkas, syarat, g.id);
    try {
      const r = await env.DB.batch([...(aksi === "setuju" ? stmtGantiSurel(env, s.id, g.surel_baru, syarat, g.id) : []), jejak, putus]);
      return { ubah: r[r.length - 1].meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

/* ---------- dua langkah milik orang lain ---------- */
export async function akunMatikanTotp(env, akun, id, alasan) {
  const s = await akunSasaranKelola(env, akun, id);
  return tanpaTabel(async () => {
    const ada = "EXISTS (SELECT 1 FROM akun_totp WHERE akun_id = ?)";
    const [, d] = await env.DB.batch([
      jejakAkun(env, akun, "cabut", s.id, "matikan dua langkah: " + alasan, ada, s.id),
      env.DB.prepare("DELETE FROM akun_totp WHERE akun_id = ?").bind(s.id),
      env.DB.prepare("DELETE FROM akun_totp_pulih WHERE akun_id = ?").bind(s.id),
      env.DB.prepare("DELETE FROM masuk_tiket WHERE akun_id = ?").bind(s.id),
    ]);
    return d.meta.changes === 1;
  });
}

/* ---------- riwayat masuk ---------- */
// Jalur sistem (masuk gagal): satu pernyataan yang sama untuk surel dikenal maupun tidak; tabel belum ada tidak menggagalkan masuk.
export async function gagalMasukCatat(env, surel, ipHash) {
  await env.DB.prepare("INSERT INTO masuk_gagal_akun (akun_id, ip_hash) SELECT id, ? FROM akun WHERE surel = ?").bind(ip16(ipHash), surel).run()
    .catch((e) => console.error("gagal-masuk", e?.message));
}
export const sapuGagalMasuk = (env, sekarang = kini()) =>
  env.DB.prepare("DELETE FROM masuk_gagal_akun WHERE kapan < ?").bind(sekarang - SIMPAN_GAGAL).run().catch(() => null);

export async function riwayatMasuk(env, akun, id) {
  const s = await akunSasaran(env, akun, id);
  if (s.peran === "super" && akun.peran !== "super") throw tolak("riwayat akun super hanya untuk super");
  const dari = kini() - SIMPAN_GAGAL;
  return tanpaTabel(async () => {
    const [ok, no] = await env.DB.batch([
      env.DB.prepare("SELECT kapan, tabel, ip_hash FROM jejak WHERE siapa = ? AND kapan >= ? AND aksi = 'masuk' ORDER BY kapan DESC LIMIT 200").bind(s.id, dari),
      env.DB.prepare("SELECT kapan, ip_hash FROM masuk_gagal_akun WHERE akun_id = ? AND kapan >= ? ORDER BY kapan DESC LIMIT 200").bind(s.id, dari),
    ]);
    const ip = (h) => (h ? h.slice(0, 8) : null);
    return { baris: [
      ...ok.results.map((x) => ({ waktu: x.kapan, hasil: "berhasil", lewat: x.tabel === "sesi_google" ? "google" : x.tabel === "akun_totp_pulih" ? "pemulihan" : "sandi", ip: ip(x.ip_hash) })),
      ...no.results.map((x) => ({ waktu: x.kapan, hasil: "gagal", lewat: "sandi", ip: ip(x.ip_hash) })),
    ].sort((a, b) => b.waktu - a.waktu) };
  });
}

/* ---------- usul surel METI atas nama anggota (surel_minta 0030) ---------- */
const GELAR = new Set(["dr", "drs", "dra", "ir", "prof", "h", "hj", "r", "rm", "drg", "st", "mt", "se", "mm", "sh", "msc", "phd", "mba"]);
export function saranNamaSurel(nama) {
  const k = String(nama).split(",")[0].normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .split(/\s+/).map((x) => x.replace(/[^a-z0-9]/g, "")).filter((x) => x && !GELAR.has(x));
  if (!k.length) return null;
  const n = (k.length > 1 ? `${k[0]}.${k[k.length - 1]}` : k[0]).slice(0, 29).replace(/\.+$/, ""); // 29: sisakan tempat akhiran bentrok
  return periksaNamaSurel(n) === "ok" ? n : null;
}
// butir: [{akun_id, nama?}] maks 50. Hasil { usul: [{akun_id, orang, nama}], dilewati: [{akun_id, sebab}] }; simpan=false = pratinjau.
export async function surelUsul(env, akun, butir, alasan, simpan) {
  gerbangAdm(akun);
  if (!Array.isArray(butir) || !butir.length || butir.length > 50) throw salah("1 sampai 50 anggota");
  const ids = butir.map((x) => x.akun_id);
  if (new Set(ids).size !== ids.length || ids.some((x) => !Number.isInteger(x) || x < 1)) throw salah("akun tidak sah");
  return tanpaTabel(async () => {
    const tanya = ids.map(() => "?").join(",");
    const [a, m] = await env.DB.batch([
      env.DB.prepare(`SELECT id, nama FROM akun WHERE status = 'aktif' AND id IN (${tanya})${akun.peran === "super" ? "" : " AND peran <> 'super'"}`).bind(...ids),
      env.DB.prepare("SELECT akun_id, COALESCE(alamat_final, nama_lokal) AS n FROM surel_minta WHERE status <> 'ditolak'"),
    ]);
    const orang = new Map(a.results.map((x) => [x.id, x.nama]));
    const punya = new Set(m.results.map((x) => x.akun_id)), dipakai = new Set(m.results.map((x) => x.n));
    const usul = [], dilewati = [];
    for (const { akun_id, nama } of butir) {
      const lewat = (sebab) => dilewati.push({ akun_id, sebab });
      if (!orang.has(akun_id)) { lewat("tidak_ada"); continue; }
      if (punya.has(akun_id)) { lewat("sudah_ada"); continue; }
      let n = nama ?? saranNamaSurel(orang.get(akun_id));
      if (!n || periksaNamaSurel(n) !== "ok") { lewat("nama_tidak_bisa"); continue; }
      if (nama == null) { const dasar = n; for (let i = 2; dipakai.has(n) && i < 100; i++) n = dasar + i; }
      if (dipakai.has(n)) { lewat("nama_terpakai"); continue; }
      dipakai.add(n);
      usul.push({ akun_id, orang: orang.get(akun_id), nama: n });
    }
    if (simpan && usul.length) {
      try {
        await env.DB.batch(usul.flatMap((u) => [
          env.DB.prepare("INSERT INTO surel_minta (akun_id, nama_lokal, alasan, organisasi) VALUES (?, ?, ?, 'METI')").bind(u.akun_id, u.nama, alasan),
          jejakAdm(env, akun, "tambah", "surel_minta", u.akun_id, "usul surel " + u.nama + " atas nama anggota"),
        ]));
      } catch (e) { throw terjemah(e); }
    }
    return { usul, dilewati };
  });
}
