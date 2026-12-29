// src/hak/kas.js: buku kas (0071). Hanya admin dan super. Append-only.
// Penerimaan yang tercatat di situs TIDAK disalin ke kas: dibaca langsung dan dilabeli sumbernya. Satu penerimaan satu baris:
// tagihan yang lunas lewat perpanjangan mandiri hanya dihitung di iuran_bayar; bukti pendaftaran hanya bila pendaftaran itu tidak lunas lewat pembayaran daring.
import { gerbangAdm, tanpaTabel, terjemah } from "./inti.js";
import { sudahBayarSql } from "./iuran.js";

export const KAS_KATEGORI = ["iuran", "acara", "donasi", "hibah", "operasional", "honor", "sewa", "perjalanan", "lain"], KAS_ARAH = ["masuk", "keluar"];
const PER = 20;
const wib = (kol) => `date(${kol}, 'unixepoch', '+7 hours')`;
const BUKTI_DAFTAR = `p.bayar = 'lunas' AND EXISTS (SELECT 1 FROM pendaftaran_bukti b WHERE b.pendaftaran_id = p.id AND b.status = 'diterima') AND NOT EXISTS (SELECT 1 FROM pembayaran_online o WHERE o.pendaftaran_id = p.id AND o.status = 'lunas')`;
const SISTEM_DASAR = `SELECT NULL AS id, ${wib("COALESCE(diputus_pada, dibuat)")} AS tanggal, 'masuk' AS arah, 'iuran' AS kategori, gross AS jumlah, NULL AS uraian, 0 AS ada_bukti, NULL AS balik_dari, NULL AS alasan, 0 AS dibalik, 'iuran' AS sumber, id AS urut FROM iuran_bayar WHERE status = 'lunas'
  UNION ALL SELECT NULL, ${wib("COALESCE(diubah, dibuat)")}, 'masuk', 'iuran', gross, NULL, 0, NULL, NULL, 0, 'daftar', rowid FROM pembayaran_online WHERE status = 'lunas'
  UNION ALL SELECT NULL, ${wib("COALESCE((SELECT MIN(b.diputus_pada) FROM pendaftaran_bukti b WHERE b.pendaftaran_id = p.id AND b.status = 'diterima'), p.diputus_pada, p.dibuat)")}, 'masuk', 'iuran', p.iuran, NULL, 0, NULL, NULL, 0, 'daftar_bukti', p.id FROM pendaftaran p
    WHERE p.iuran > 0 AND ${BUKTI_DAFTAR}
  UNION ALL SELECT NULL, COALESCE(t.dibayar_pada, ${wib("t.dibuat")}), 'masuk', 'iuran', t.nominal, t.nomor, 0, NULL, NULL, 0, 'tagihan', t.id FROM iuran_tagihan t WHERE t.status = 'lunas' AND (t.bayar_id = 0 OR (t.bayar_id IS NULL AND ${sudahBayarSql("t")} IS NULL))
  UNION ALL SELECT NULL, ${wib("COALESCE(diputus_pada, dibuat)")}, 'masuk', 'acara', jumlah, NULL, 0, NULL, NULL, 0, 'acara', id FROM acara_bayar WHERE status = 'setuju'`;
// Sponsor acara yang lunas (REKOMENDASI-150 nomor 122). Disarangkan karena D1 membatasi 5 suku.
// ponytail: tanggal = perubahan status terakhir baris sponsor (ruang_acara.js menjaganya); bila perlu tanggal bayar tetap, butuh kolom baru (migrasi).
const SISTEM = `SELECT * FROM (${SISTEM_DASAR}) UNION ALL SELECT NULL, COALESCE(${wib("s.diubah")}, ${wib("(SELECT MIN(j.kapan) FROM jejak j WHERE j.tabel = 'acara_sponsor' AND j.baris_id = CAST(s.id AS TEXT))")}, ${wib("(SELECT m.dibuat FROM muatan m WHERE m.id = s.muatan_id)")}, ${wib("r.dibuat")}), 'masuk', 'acara', s.nilai_idr, s.nama || ' (' || r.kode || ')', 0, NULL, NULL, 0, 'sponsor', s.id
  FROM acara_sponsor s JOIN acara_ruang r ON r.id = s.ruang_id WHERE s.status = 'lunas' AND s.nilai_idr > 0`;
// Catatan pengurus yang mungkin menyalin penerimaan situs: kategori dan jumlah sama, tanggal berselisih paling banyak 7 hari. Hanya peringatan.
const GANDA = `SELECT k.id FROM kas k WHERE k.arah = 'masuk' AND k.balik_dari IS NULL AND k.kategori IN ('iuran','acara') AND NOT EXISTS (SELECT 1 FROM kas b WHERE b.balik_dari = k.id)
  AND EXISTS (SELECT 1 FROM (${SISTEM}) s WHERE s.kategori = k.kategori AND s.jumlah = k.jumlah AND abs(julianday(s.tanggal) - julianday(k.tanggal)) <= 7) ORDER BY k.id DESC LIMIT 1000`;
const SEMUA = `SELECT k.id, k.tanggal, k.arah, k.kategori, k.jumlah, k.uraian, k.bukti_kunci IS NOT NULL AS ada_bukti, k.balik_dari, k.alasan, EXISTS (SELECT 1 FROM kas b WHERE b.balik_dari = k.id) AS dibalik, 'buku' AS sumber, k.id AS urut FROM kas k UNION ALL SELECT * FROM (${SISTEM})`; // disarangkan: D1 membatasi satu SELECT gabungan sampai 5 suku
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
    const [b, n, r, k, g, t] = await env.DB.batch([
      env.DB.prepare(`SELECT * FROM (${SEMUA}) ORDER BY tanggal DESC, sumber, urut DESC LIMIT ${PER} OFFSET ?`).bind((h - 1) * PER),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM (${SEMUA})`),
      env.DB.prepare(`SELECT substr(tanggal, 1, 7) AS bulan, arah, SUM(jumlah) AS jumlah, SUM(CASE WHEN sumber <> 'buku' THEN jumlah ELSE 0 END) AS sistem FROM (${SEMUA}) GROUP BY 1, 2`),
      env.DB.prepare("SELECT COUNT(*) AS terbit, COALESCE(SUM(status = 'aktif' AND (berlaku_sampai IS NULL OR berlaku_sampai >= ?)), 0) AS berlaku FROM kta WHERE nomor_kta IS NOT NULL AND status <> 'dicabut'").bind(hari),
      env.DB.prepare(GANDA),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM pendaftaran p WHERE COALESCE(p.iuran, 0) <= 0 AND ${BUKTI_DAFTAR}`),
    ]);
    const bulan = kasBulan(hari), peta = new Map(bulan.map((x) => [x, { bulan: x, masuk: 0, keluar: 0, sistem: 0 }]));
    let saldo = 0; // saldo sebelum jendela 12 bulan
    for (const x of r.results) {
      const t = peta.get(x.bulan);
      if (t) { t[x.arah] += x.jumlah; t.sistem += x.sistem; } else if (x.bulan < bulan[0]) saldo += x.arah === "masuk" ? x.jumlah : -x.jumlah;
    }
    const ringkas = bulan.map((x) => { const t = peta.get(x); saldo += t.masuk - t.keluar; return { ...t, saldo }; });
    const ganda = new Set(g.results.map((x) => x.id));
    return { baris: b.results.map((x) => ({ ...x, mungkin_ganda: ganda.has(x.id) })), ganda: ganda.size, tanpa_jumlah: t.results[0].n, total: n.results[0].n, per: PER, bulan: ringkas, patuh: k.results[0] };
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
