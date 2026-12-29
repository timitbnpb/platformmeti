// src/hak/sponsor.js: satu-satunya pintu D1 untuk sponsor (0078). Rute di src/sponsor.js.
// Tamu hanya menerima yang terbit, tanpa izin_catatan, pengisi, atau minat. Isi minat (nama, surel, telepon, pesan, catatan) tidak pernah masuk jejak.
import { gerbangAdm, ip16, salah, tanpaTabel, terjemah } from "./inti.js";

export const SPONSOR_KOLOM = {
  acara: ["nama", "tanggal", "tempat", "ringkas", "urutan", "status"],
  paket: ["acara_id", "nama", "harga_idr", "catatan_harga", "manfaat", "kuota", "urutan", "status"],
  logo: ["nama", "situs", "acara_id", "tahun", "izin_catatan", "urutan", "status"],
};
export const SPONSOR_BERKAS = { acara: "proposal_kunci", logo: "logo_kunci" };
export const SPONSOR_STATUS = ["draf", "terbit", "arsip"];
export const SPONSOR_MINAT_STATUS = ["baru", "dihubungi", "sepakat", "tidak"];
const URUT = "ORDER BY urutan, id";
const ACARA_TERBIT = (id) => `EXISTS (SELECT 1 FROM sponsor_acara a WHERE a.id = ${id} AND a.status = 'terbit')`;
const PAKET_TERBIT = `p.status = 'terbit' AND (p.acara_id IS NULL OR ${ACARA_TERBIT("p.acara_id")})`; // paket milik acara draf ikut tersembunyi
// Sisa kuota: satu minat dihitung sekali, bila sepakat atau sponsor acara turunannya sudah pasti/lunas. NULL = paket tanpa kuota.
const SISA = (p) => `CASE WHEN ${p}.kuota IS NOT NULL THEN MAX(${p}.kuota - (SELECT COUNT(*) FROM sponsor_minat m WHERE m.paket_id = ${p}.id
  AND (m.status = 'sepakat' OR EXISTS (SELECT 1 FROM acara_sponsor s WHERE s.minat_id = m.id AND s.status IN ('pasti','lunas')))), 0) END AS sisa`;
const paketUrai = (r) => ({ ...r, manfaat: JSON.parse(r.manfaat) });
const jejak = (env, akun, aksi, tabel, id, ringkas) => env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ${id == null ? "CAST(last_insert_rowid() AS TEXT)" : "?"}, ? WHERE changes() > 0`)
  .bind(...[akun.id, akun.peran, aksi, tabel, id == null ? undefined : String(id), JSON.stringify({ ringkas })].filter((x) => x !== undefined));

/* ---- tamu ---- */
export async function sponsorTerbit(env) {
  return tanpaTabel(async () => {
    const [a, p, l] = await env.DB.batch([
      env.DB.prepare(`SELECT id, nama, tanggal, tempat, ringkas, CASE WHEN proposal_kunci IS NOT NULL THEN proposal_nama END AS proposal_nama, proposal_kunci IS NOT NULL AS ada FROM sponsor_acara WHERE status = 'terbit' ${URUT}`),
      env.DB.prepare(`SELECT p.id, p.acara_id, p.nama, p.harga_idr, p.catatan_harga, p.manfaat, p.kuota, ${SISA("p")} FROM sponsor_paket p WHERE ${PAKET_TERBIT} ORDER BY p.urutan, p.id`),
      env.DB.prepare(`SELECT id, nama, situs, tahun, CASE WHEN ${ACARA_TERBIT("sponsor_logo.acara_id")} THEN acara_id END AS acara_id, logo_kunci IS NOT NULL AS ada FROM sponsor_logo WHERE status = 'terbit' ${URUT}`),
    ]);
    return { acara: a.results, paket: p.results.map(paketUrai), logo: l.results };
  });
}
// { kunci, nama } berkas milik acara atau logo yang terbit; null = tidak ada atau belum terbit.
export async function sponsorBerkasTerbit(env, tabel, id) {
  const kol = SPONSOR_BERKAS[tabel];
  if (!kol) throw salah("tabel tidak sah");
  return tanpaTabel(() => env.DB.prepare(`SELECT ${kol} AS kunci, ${tabel === "acara" ? "proposal_nama" : "nama"} AS nama FROM sponsor_${tabel} WHERE id = ? AND status = 'terbit' AND ${kol} IS NOT NULL`).bind(id).first());
}
// d sudah divalidasi rute. false = acara atau paket yang dipilih tidak terbit atau tidak sepasang (tanpa membedakan sebabnya).
export async function sponsorMinatBaru(env, d, ipHash = null) {
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO sponsor_minat (lembaga, nama, jabatan, surel, telepon, bentuk, pesan, ip_hash, acara_id, paket_id, setuju)
          SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 1 WHERE (?9 IS NULL OR ${ACARA_TERBIT("?9")})
            AND (?10 IS NULL OR EXISTS (SELECT 1 FROM sponsor_paket p WHERE p.id = ?10 AND ${PAKET_TERBIT} AND (?9 IS NULL OR p.acara_id IS NULL OR p.acara_id = ?9)))`)
          .bind(d.lembaga, d.nama, d.jabatan, d.surel, d.telepon, d.bentuk, d.pesan, ip16(ipHash), d.acara_id, d.paket_id),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ip_hash) SELECT NULL, 'publik', 'kirim', 'sponsor_minat', CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0").bind(ip16(ipHash)),
      ]);
      return r.meta.changes > 0;
    } catch (e) { throw terjemah(e); }
  });
}

/* ---- admin ---- */
export async function sponsorAdmin(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [a, p, l, m] = await env.DB.batch([
      env.DB.prepare(`SELECT id, nama, tanggal, tempat, ringkas, proposal_nama, proposal_kunci IS NOT NULL AS ada, urutan, status, diubah FROM sponsor_acara ${URUT}`),
      env.DB.prepare(`SELECT id, acara_id, nama, harga_idr, catatan_harga, manfaat, kuota, ${SISA("sponsor_paket")}, urutan, status, diubah FROM sponsor_paket ${URUT}`),
      env.DB.prepare(`SELECT id, nama, situs, acara_id, tahun, izin_catatan, logo_kunci IS NOT NULL AS ada, urutan, status, diubah FROM sponsor_logo ${URUT}`),
      // ponytail: 500 minat terbaru, paginasi server bila melewatinya
      env.DB.prepare("SELECT m.id, m.lembaga, m.nama, m.jabatan, m.surel, m.telepon, m.acara_id, m.paket_id, m.bentuk, m.pesan, m.status, m.catatan, m.dibuat, m.diubah, k.nama AS penangan FROM sponsor_minat m LEFT JOIN akun k ON k.id = m.oleh ORDER BY m.id DESC LIMIT 500"),
    ]);
    return { acara: a.results, paket: p.results.map(paketUrai), logo: l.results, minat: m.results };
  });
}
// id null = baris baru. d hanya berisi kolom SPONSOR_KOLOM yang sudah divalidasi rute. { id } | null (tidak ada).
export async function sponsorSimpan(env, akun, tabel, id, d) {
  gerbangAdm(akun);
  const kol = Object.keys(d);
  if (!SPONSOR_KOLOM[tabel] || !kol.length || kol.some((k) => !SPONSOR_KOLOM[tabel].includes(k))) throw salah("kolom tidak sah");
  const nilai = kol.map((k) => (k === "manfaat" ? JSON.stringify(d[k]) : d[k])), t = "sponsor_" + tabel;
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        id == null
          ? env.DB.prepare(`INSERT INTO ${t} (${kol.join(", ")}, oleh) VALUES (${kol.map(() => "?").join(", ")}, ?)`).bind(...nilai, akun.id)
          : env.DB.prepare(`UPDATE ${t} SET ${kol.map((k) => k + " = ?").join(", ")}, diubah = unixepoch(), oleh = ? WHERE id = ?`).bind(...nilai, akun.id, id),
        jejak(env, akun, id == null ? "tambah" : "ubah", t, id, d.status ? `status ${d.status}` : "ubah isi"),
      ]);
      return r.meta.changes ? { id: id ?? r.meta.last_row_id } : null;
    } catch (e) { throw terjemah(e); }
  });
}
export async function sponsorAda(env, akun, tabel, id) {
  gerbangAdm(akun);
  if (!SPONSOR_KOLOM[tabel]) throw salah("tabel tidak sah");
  return tanpaTabel(async () => !!(await env.DB.prepare(`SELECT 1 AS x FROM sponsor_${tabel} WHERE id = ?`).bind(id).first()));
}
// Pasang berkas baru; { lama } = kunci R2 yang digantikan (dihapus rute) | null (barisnya tidak ada).
export async function sponsorBerkasPasang(env, akun, tabel, id, { kunci, nama }) {
  gerbangAdm(akun);
  const kol = SPONSOR_BERKAS[tabel], t = "sponsor_" + tabel;
  if (!kol) throw salah("tabel tidak sah");
  return tanpaTabel(async () => {
    try {
      const [l, r] = await env.DB.batch([
        env.DB.prepare(`SELECT ${kol} AS lama FROM ${t} WHERE id = ?`).bind(id),
        env.DB.prepare(`UPDATE ${t} SET ${kol} = ?${tabel === "acara" ? ", proposal_nama = ?" : ""}, diubah = unixepoch(), oleh = ? WHERE id = ?`).bind(...[kunci, ...(tabel === "acara" ? [nama] : []), akun.id, id]),
        jejak(env, akun, "ubah", t, id, "pasang berkas"),
      ]);
      return r.meta.changes ? { lama: l.results[0]?.lama ?? null } : null;
    } catch (e) { throw terjemah(e); }
  });
}
// catatan undefined = tidak diubah. Jejak hanya memuat status.
export async function sponsorMinatUbah(env, akun, id, { status, catatan }) {
  gerbangAdm(akun);
  if (!SPONSOR_MINAT_STATUS.includes(status)) throw salah("status tidak sah");
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("UPDATE sponsor_minat SET status = ?, catatan = CASE WHEN ? THEN ? ELSE catatan END, diubah = unixepoch(), oleh = ? WHERE id = ?").bind(status, catatan === undefined ? 0 : 1, catatan ?? null, akun.id, id),
        jejak(env, akun, "tinjau", "sponsor_minat", id, `status ${status}`),
      ]);
      return r.meta.changes > 0;
    } catch (e) { throw terjemah(e); }
  });
}
