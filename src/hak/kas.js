// src/hak/kas.js: buku kas (0071). Hanya admin dan super. Append-only.
// Iuran yang tercatat di situs (iuran_bayar, pembayaran_online) TIDAK disalin ke kas: dibaca langsung dan dilabeli sumbernya.
import { gerbangAdm, tanpaTabel, terjemah } from "./inti.js";

export const KAS_KATEGORI = ["iuran", "acara", "donasi", "hibah", "operasional", "honor", "sewa", "perjalanan", "lain"], KAS_ARAH = ["masuk", "keluar"];
const PER = 20;
const wib = (kol) => `date(${kol}, 'unixepoch', '+7 hours')`;
const SISTEM = `SELECT NULL AS id, ${wib("COALESCE(diputus_pada, dibuat)")} AS tanggal, 'masuk' AS arah, 'iuran' AS kategori, gross AS jumlah, NULL AS uraian, 0 AS ada_bukti, NULL AS balik_dari, NULL AS alasan, 0 AS dibalik, 'iuran' AS sumber, id AS urut FROM iuran_bayar WHERE status = 'lunas'
  UNION ALL SELECT NULL, ${wib("COALESCE(diubah, dibuat)")}, 'masuk', 'iuran', gross, NULL, 0, NULL, NULL, 0, 'daftar', rowid FROM pembayaran_online WHERE status = 'lunas'`;
const SEMUA = `SELECT k.id, k.tanggal, k.arah, k.kategori, k.jumlah, k.uraian, k.bukti_kunci IS NOT NULL AS ada_bukti, k.balik_dari, k.alasan, EXISTS (SELECT 1 FROM kas b WHERE b.balik_dari = k.id) AS dibalik, 'buku' AS sumber, k.id AS urut FROM kas k UNION ALL ${SISTEM}`;
const JEJAK = "INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, 'kas', CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0";

/** 12 bulan terakhir (YYYY-MM) berakhir di bulan `hari`. */
export function kasBulan(hari) {
  const [y, m] = hari.split("-").map(Number);
  return Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, m - 12 + i, 1)).toISOString().slice(0, 7));
}

export async function kasBaca(env, akun, { hal = 1, hari }) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
    const [b, n, r, k] = await env.DB.batch([
      env.DB.prepare(`SELECT * FROM (${SEMUA}) ORDER BY tanggal DESC, sumber, urut DESC LIMIT ${PER} OFFSET ?`).bind((h - 1) * PER),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM (${SEMUA})`),
      env.DB.prepare(`SELECT substr(tanggal, 1, 7) AS bulan, arah, SUM(jumlah) AS jumlah, SUM(CASE WHEN sumber <> 'buku' THEN jumlah ELSE 0 END) AS sistem FROM (${SEMUA}) GROUP BY 1, 2`),
      env.DB.prepare("SELECT COUNT(*) AS terbit, COALESCE(SUM(status = 'aktif' AND (berlaku_sampai IS NULL OR berlaku_sampai >= ?)), 0) AS berlaku FROM kta WHERE nomor_kta IS NOT NULL AND status <> 'dicabut'").bind(hari),
    ]);
    const bulan = kasBulan(hari), peta = new Map(bulan.map((x) => [x, { bulan: x, masuk: 0, keluar: 0, sistem: 0 }]));
    let saldo = 0; // saldo sebelum jendela 12 bulan
    for (const x of r.results) {
      const t = peta.get(x.bulan);
      if (t) { t[x.arah] += x.jumlah; t.sistem += x.sistem; } else if (x.bulan < bulan[0]) saldo += x.arah === "masuk" ? x.jumlah : -x.jumlah;
    }
    const ringkas = bulan.map((x) => { const t = peta.get(x); saldo += t.masuk - t.keluar; return { ...t, saldo }; });
    return { baris: b.results, total: n.results[0].n, per: PER, bulan: ringkas, patuh: k.results[0] };
  });
}
export async function kasCatat(env, akun, d) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO kas (tanggal, arah, kategori, jumlah, uraian, bukti_kunci, bukti_tipe, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(d.tanggal, d.arah, d.kategori, d.jumlah, d.uraian, d.kunci, d.tipe, akun.id),
        env.DB.prepare(JEJAK).bind(akun.id, akun.peran, "tambah", JSON.stringify({ ringkas: `${d.arah} ${d.kategori} ${d.jumlah}` })),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
export async function kasBalik(env, akun, id, alasan, hari) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const x = await env.DB.prepare("SELECT arah, kategori, jumlah, uraian, balik_dari FROM kas WHERE id = ?").bind(Number(id)).first();
    if (!x) return { tidakAda: true };
    if (x.balik_dari != null) return { konflik: true };
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("INSERT INTO kas (tanggal, arah, kategori, jumlah, uraian, balik_dari, alasan, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(hari, x.arah === "masuk" ? "keluar" : "masuk", x.kategori, x.jumlah, x.uraian, Number(id), alasan, akun.id),
        env.DB.prepare(JEJAK).bind(akun.id, akun.peran, "cabut", JSON.stringify({ ringkas: `balik kas ${id}` })),
      ]);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); } // UNIQUE(balik_dari): dibalik dua kali = 409
  });
}
export async function kasBukti(env, akun, id) {
  gerbangAdm(akun);
  return tanpaTabel(() => env.DB.prepare("SELECT bukti_kunci AS kunci, bukti_tipe AS tipe, tanggal FROM kas WHERE id = ? AND bukti_kunci IS NOT NULL").bind(Number(id)).first());
}
