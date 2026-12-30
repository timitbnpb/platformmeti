// src/hak/pendaftaran.js: fungsi domain pendaftaran di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { HALAMAN_ADM, RE_ID, boleh, gerbangAdm, gerbangLingkup, ip16, kini, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { acak } from "../util.js";
import { basisAda } from "./anggota_basis.js";

/* ========================= Pendaftaran anggota mandiri (0021) ========================= */
export const JENIS_DAFTAR = ["pelajar", "individu", "ngo", "usaha_kecil", "usaha_besar", "utama"];
export const KUNCI_ATUR_DAFTAR = ["iuran_pelajar", "iuran_individu", "iuran_ngo", "iuran_usaha_kecil", "iuran_usaha_besar", "iuran_utama", "rekening_bank", "rekening_nomor", "rekening_nama", "rekening_catatan"];
const gerbangPend = (akun) => { const i = boleh(akun?.peran, "ubah", "pendaftaran", undefined, akun); if (!i.ok) throw tolak(i.alasan); };
const KOLOM_LIST_DAFTAR = "id, jenis, status, nama, organisasi, kota, prov, bayar, tanpa_lunas, iuran, dibuat, diputus_pada";
// Disetujui admin wilayah (tautan aktivasi tidak ditampilkan kepadanya), akun masih menunggu, dan pusat belum membuat tautan sesudahnya. Dibaca dari jejak.
const SETUJU_WILAYAH = "pendaftaran setuju, tautan dari pusat";
export const PERLU_TAUTAN = `(status = 'disetujui' AND EXISTS (SELECT 1 FROM akun a JOIN jejak s ON s.tabel = 'pendaftaran' AND s.baris_id = CAST(pendaftaran.id AS TEXT) AND json_extract(s.ke, '$.ringkas') = '${SETUJU_WILAYAH}'
  WHERE a.id = pendaftaran.akun_id AND a.status = 'menunggu' AND NOT EXISTS (SELECT 1 FROM jejak t WHERE t.tabel = 'akun' AND t.baris_id = CAST(a.id AS TEXT) AND t.id > s.id AND json_extract(t.ke, '$.ringkas') LIKE 'tautan aktivasi baru%')))`;
// Disetujui tetapi akunnya belum membuat sandi: admin bisa mengirim ulang tautan aktivasi.
const BELUM_AKTIVASI = "(status = 'disetujui' AND EXISTS (SELECT 1 FROM akun a WHERE a.id = pendaftaran.akun_id AND a.status = 'menunggu'))";
// Bukti bayar dari surel yang sudah terdaftar tidak punya baris D1 (catatan bayangan di R2, src/daftar.js). Antreannya dibaca dari jejak:
// 'kirim' yang belum punya 'tinjau' untuk baris_id "<tokenHash>-<n>" yang sama.
export const BUKTI_BAYANGAN = "j.tabel = 'bukti_bayangan' AND j.aksi = 'kirim' AND NOT EXISTS (SELECT 1 FROM jejak k WHERE k.tabel = 'bukti_bayangan' AND k.baris_id = j.baris_id AND k.aksi = 'tinjau')";
// ponytail: 40 catatan tertua per muat (tiap catatan satu baca R2); sisanya muncul begitu yang tua diputus.
export const buktiBayanganAntre = async (env) => (await env.DB.prepare(`SELECT substr(j.baris_id, 1, 64) AS th FROM jejak j WHERE ${BUKTI_BAYANGAN} GROUP BY th ORDER BY MIN(j.id) LIMIT 40`).all()).results.map((r) => r.th);
const jejakPend = (env, siapa, peran, aksi, id, ke, kondisi = "") =>
  env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, 'pendaftaran', ?, ? ${kondisi}`).bind(siapa, peran, aksi, String(id), JSON.stringify(ke));

export async function pengaturanDaftarBaca(env) {
  const o = Object.fromEntries(KUNCI_ATUR_DAFTAR.map((k) => [k, ""]));
  try { for (const r of (await env.DB.prepare("SELECT kunci, nilai FROM pengaturan_daftar").all()).results) o[r.kunci] = r.nilai; } catch { /* tabel belum ada = kosong */ }
  return o;
}
export async function pengaturanDaftarAdmin(env, akun) { gerbangAdm(akun); return pengaturanDaftarBaca(env); }
export async function pengaturanDaftarSimpan(env, akun, nilai) {
  gerbangAdm(akun);
  const s = [];
  for (const [k, v] of Object.entries(nilai)) {
    if (!KUNCI_ATUR_DAFTAR.includes(k) || typeof v !== "string" || v.length > 300) throw salah("pengaturan tidak sah");
    if (k.startsWith("iuran_") && v !== "" && !/^\d{1,9}$/.test(v)) throw salah("iuran harus angka rupiah");
    s.push(v === "" ? env.DB.prepare("DELETE FROM pengaturan_daftar WHERE kunci = ?").bind(k)
      : env.DB.prepare("INSERT INTO pengaturan_daftar (kunci, nilai, diubah, diubah_oleh) VALUES (?, ?, unixepoch(), ?) ON CONFLICT (kunci) DO UPDATE SET nilai = excluded.nilai, diubah = excluded.diubah, diubah_oleh = excluded.diubah_oleh").bind(k, v, akun.id));
  }
  if (!s.length) throw salah("tidak ada pengaturan");
  s.push(jejakPend(env, akun.id, akun.peran, "ubah", "pengaturan", { kunci: Object.keys(nilai) }));
  try { await env.DB.batch(s); } catch (e) { throw terjemah(e); }
  return true;
}

// Publik; nilai sudah divalidasi rute. Surel yang sudah jadi akun atau sudah menunggu = konflik.
export async function pendaftaranBaru(env, d, tokenHash, ipHash = null, iuranBawaan = null) {
  const ada = await env.DB.prepare("SELECT 1 AS x FROM akun WHERE surel = ?").bind(d.surel).first();
  if (ada) throw mk("konflik", 409, "surel sudah terdaftar");
  const at = await pengaturanDaftarBaca(env), iuran = /^\d+$/.test(at["iuran_" + d.jenis]) ? Number(at["iuran_" + d.jenis]) : Number.isInteger(iuranBawaan) ? iuranBawaan : null;
  try {
    const r = await env.DB.batch([
      env.DB.prepare("INSERT INTO pendaftaran (token_hash, jenis, nama, surel, hp, organisasi, kota, prov, rinci, setuju_pdp, iuran) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)")
        .bind(tokenHash, d.jenis, d.nama, d.surel, d.hp, d.organisasi ?? null, d.kota ?? null, d.prov ?? null, JSON.stringify(d.rinci ?? {}), iuran),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke, ip_hash) VALUES (NULL, 'publik', 'tambah', 'pendaftaran', CAST(last_insert_rowid() AS TEXT), ?, ?)")
        .bind(JSON.stringify({ jenis: d.jenis }), ip16(ipHash))]);
    return { id: r[0].meta.last_row_id };
  } catch (e) { throw terjemah(e); }
}
export async function pendaftaranFotoSet(env, tokenHash, kunci) {
  const r = await env.DB.prepare("UPDATE pendaftaran SET foto_kunci = ? WHERE token_hash = ? AND foto_kunci IS NULL AND status = 'menunggu'").bind(kunci, tokenHash).run();
  return r.meta.changes === 1;
}
// Pendaftar melihat statusnya sendiri lewat token: tanpa HP/surel/rinci, hanya yang perlu untuk membayar.
export async function pendaftaranLacak(env, tokenHash) {
  const p = await env.DB.prepare("SELECT id, jenis, status, nama, bayar, iuran, catatan_admin, dibuat, diputus_pada, (SELECT status FROM akun WHERE akun.id = pendaftaran.akun_id) AS st_akun FROM pendaftaran WHERE token_hash = ?").bind(tokenHash).first();
  if (!p) return null;
  const [b, at] = [(await env.DB.prepare("SELECT id, status, catatan, tipe, dibuat FROM pendaftaran_bukti WHERE pendaftaran_id = ? ORDER BY id DESC").bind(p.id).all()).results, await pengaturanDaftarBaca(env)];
  const { id, catatan_admin, diputus_pada, st_akun, ...pub } = p;
  // Kunci tambahan hanya untuk yang disetujui: bentuk jawaban "menunggu" tetap sama dengan catatan bayangan.
  return { pendaftaran: { ...pub, catatan: p.status === "ditolak" ? catatan_admin : null, ...(p.status === "disetujui" && { diputus_pada, akun_aktif: st_akun === "aktif" }) }, bukti: b,
    rekening: { bank: at.rekening_bank, nomor: at.rekening_nomor, nama: at.rekening_nama, catatan: at.rekening_catatan }, _id: id };
}
export async function pendaftaranBuktiTambah(env, tokenHash, { kunci, tipe, ukuran }) {
  const [a] = await env.DB.batch([
    env.DB.prepare("INSERT INTO pendaftaran_bukti (pendaftaran_id, kunci_r2, tipe, ukuran) SELECT p.id, ?, ?, ? FROM pendaftaran p WHERE p.token_hash = ? AND p.status <> 'ditolak' AND p.bayar <> 'lunas' AND (SELECT COUNT(*) FROM pendaftaran_bukti WHERE pendaftaran_id = p.id AND status = 'menunggu') < 3")
      .bind(kunci, tipe, ukuran, tokenHash),
    env.DB.prepare("UPDATE pendaftaran SET bayar = 'menunggu' WHERE token_hash = ? AND bayar = 'belum' AND changes() = 1").bind(tokenHash)]);
  return a.meta.changes === 1;
}

export async function pendaftaranDaftar(env, akun, { status = "menunggu", jenis = "", prov = "", hal = 1, bukti = false } = {}, lingkup = null) {
  gerbangLingkup(akun, lingkup, gerbangPend);
  // Antrean bukti bayar lintas status (REKOMENDASI-150 nomor 117): bukti diputus di pusat, jadi admin wilayah tidak menerimanya.
  if (bukti && !lingkup) return tanpaTabel(async () => ({ baris: (await env.DB.prepare("SELECT b.id AS bid, p.id, p.nama, p.iuran, b.dibuat FROM pendaftaran_bukti b JOIN pendaftaran p ON p.id = b.pendaftaran_id WHERE b.status = 'menunggu' ORDER BY b.id LIMIT 500").all()).results }));
  if (lingkup) prov = lingkup;
  const w = ["status = ?"], b = [status];
  if (jenis) { w.push("jenis = ?"); b.push(jenis); }
  if (prov) { w.push("prov = ?"); b.push(prov); }
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  const kolom = lingkup ? KOLOM_LIST_DAFTAR : `${KOLOM_LIST_DAFTAR}, ${PERLU_TAUTAN} AS perlu_tautan, ${BELUM_AKTIVASI} AS belum_aktivasi`;
  return tanpaTabel(async () => {
    const [r, t, hit] = await env.DB.batch([
      env.DB.prepare(`SELECT ${kolom} FROM pendaftaran WHERE ${w.join(" AND ")} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...b, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM pendaftaran WHERE ${w.join(" AND ")}`).bind(...b),
      env.DB.prepare("SELECT status, COUNT(*) AS n FROM pendaftaran WHERE ?1 IS NULL OR prov = ?1 GROUP BY status").bind(lingkup)]);
    return { baris: lingkup ? r.results : r.results.map((x) => ({ ...x, perlu_tautan: !!x.perlu_tautan, belum_aktivasi: !!x.belum_aktivasi })), total: t.results[0].n, hitung: Object.fromEntries(hit.results.map((x) => [x.status, x.n])) };
  });
}
export async function pendaftaranRincian(env, akun, id, lingkup = null) {
  gerbangLingkup(akun, lingkup, gerbangPend);
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  const p = await env.DB.prepare(`SELECT id, jenis, status, nama, surel, hp, organisasi, kota, prov, rinci, foto_kunci IS NOT NULL AS ada_foto, bayar, iuran, tanpa_lunas, catatan_admin, akun_id, dibuat, diputus_pada, ${BELUM_AKTIVASI} AS belum_aktivasi FROM pendaftaran WHERE id = ?1 AND (?2 IS NULL OR prov = ?2)`).bind(Number(id), lingkup).first();
  if (!p) return null;
  if (lingkup) await jejakPend(env, akun.id, akun.peran, "tinjau", p.id, { ringkas: "admin wilayah membuka data pendaftar" }).run(); // memuat surel dan telepon
  let rinci = {}; try { rinci = JSON.parse(p.rinci); } catch { /* rusak = kosong */ }
  const bukti = (await env.DB.prepare("SELECT id, tipe, ukuran, status, catatan, dibuat FROM pendaftaran_bukti WHERE pendaftaran_id = ? ORDER BY id DESC").bind(p.id).all()).results;
  return { ...p, rinci, bukti };
}
export async function pendaftaranFotoKunci(env, akun, id) {
  gerbangPend(akun);
  return (await env.DB.prepare("SELECT foto_kunci FROM pendaftaran WHERE id = ?").bind(Number(id)).first())?.foto_kunci ?? null;
}
export async function pendaftaranBuktiKunci(env, akun, bid) {
  gerbangPend(akun);
  return env.DB.prepare("SELECT kunci_r2, tipe FROM pendaftaran_bukti WHERE id = ?").bind(Number(bid)).first();
}
// Satu baris basis per akun: tautkan baris bersurel sama (nama atau jenis cocok, supaya surel kantor bersama tidak salah tautan), kalau tidak ada sisipkan.
function tautBasis(env, id, oleh, n) {
  const DARI = "FROM pendaftaran p WHERE p.id = ?1 AND p.status = 'disetujui' AND p.diputus_oleh = ?2 AND p.diputus_pada = ?3 AND p.akun_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM anggota_basis x WHERE x.akun_id = p.akun_id)";
  const JENIS = "CASE p.jenis WHEN 'ngo' THEN 'organisasi' WHEN 'usaha_kecil' THEN 'perusahaan' WHEN 'usaha_besar' THEN 'perusahaan' WHEN 'utama' THEN 'utama' ELSE 'individu' END";
  return [
    env.DB.prepare(`UPDATE anggota_basis SET akun_id = d.akun_id FROM (SELECT p.akun_id, p.surel, p.nama, ${JENIS} AS jenis ${DARI}) d
      WHERE anggota_basis.id = (SELECT b.id FROM anggota_basis b, pendaftaran q WHERE q.id = ?1 AND b.surel = q.surel COLLATE NOCASE AND b.akun_id IS NULL AND (b.tanda IS NULL OR b.tanda <> 'hapus')
        AND (lower(b.nama) = lower(q.nama) OR b.jenis IS NULL OR b.jenis = d.jenis) ORDER BY lower(b.nama) = lower(q.nama) DESC, b.rowid LIMIT 1)`).bind(id, oleh, n),
    env.DB.prepare(`INSERT INTO anggota_basis (id, akun_id, nama, surel, jenis) SELECT ?4, p.akun_id, p.nama, p.surel, ${JENIS} ${DARI}`).bind(id, oleh, n, "am_" + acak(6)),
  ];
}
// lacak = tautan lacak baru dari pusat (yang lama langsung mati). Setujui: akun anggota 'menunggu' + tautan aktivasi (hash dari rute) dalam SATU batch; tanpa lunas = bertanda. Tolak: alasan wajib.
export async function pendaftaranPutus(env, akun, id, aksi, { catatan = null, aktivasiHash = null, aktivasiSampai = null, lacakHash = null } = {}, lingkup = null) {
  gerbangLingkup(akun, lingkup, gerbangPend);
  if (!["setuju", "tolak", "lacak"].includes(aksi) || (aksi === "lacak" && (lingkup || !lacakHash))) throw salah("aksi tidak dikenal");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  const n = kini();
  // Admin wilayah: hanya provinsinya, dan menyetujui hanya yang iurannya sudah dinyatakan lunas oleh pusat.
  if (lingkup) {
    const p = await env.DB.prepare("SELECT bayar FROM pendaftaran WHERE id = ? AND prov = ?").bind(Number(id), lingkup).first();
    if (!p) return { ubah: 0, tidakAda: true };
    if (aksi === "setuju" && p.bayar !== "lunas") return { ubah: 0, belumLunas: true };
  }
  try {
    if (aksi === "tolak") {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE pendaftaran SET status = 'ditolak', catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'menunggu'").bind(catatan, n, akun.id, Number(id)),
        jejakPend(env, akun.id, akun.peran, "tinjau", id, { ringkas: "pendaftaran tolak" }, "WHERE changes() > 0")]);
      return { ubah: u.meta.changes };
    }
    if (aksi === "lacak") {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE pendaftaran SET token_hash = ? WHERE id = ?").bind(lacakHash, Number(id)),
        jejakPend(env, akun.id, akun.peran, "tinjau", id, { ringkas: "tautan lacak baru" }, "WHERE changes() > 0")]);
      return { ubah: u.meta.changes };
    }
    if (!aktivasiHash) throw salah("tautan aktivasi wajib");
    // Basis anggota di D1: anggota baru ikut dihitung, bisa ditagih, dan bisa klaim KTA. Basis kosong atau belum ada = potret R2 masih dipakai, jangan disentuh.
    const basis = (await basisAda(env)) ? tautBasis(env, Number(id), akun.id, n) : [];
    const [, u] = await env.DB.batch([
      env.DB.prepare("INSERT INTO akun (surel, nama, peran, status, aktivasi_hash, aktivasi_sampai, dibuat_oleh) SELECT surel, nama, 'anggota', 'menunggu', ?, ?, ? FROM pendaftaran WHERE id = ? AND status = 'menunggu'")
        .bind(aktivasiHash, aktivasiSampai, akun.id, Number(id)),
      env.DB.prepare("UPDATE pendaftaran SET status = 'disetujui', akun_id = last_insert_rowid(), diputus_pada = ?, diputus_oleh = ?, catatan_admin = ?, tanpa_lunas = CASE WHEN bayar = 'lunas' THEN 0 ELSE 1 END WHERE id = ? AND status = 'menunggu' AND changes() = 1")
        .bind(n, akun.id, catatan, Number(id)),
      jejakPend(env, akun.id, akun.peran, "tinjau", id, { ringkas: lingkup ? SETUJU_WILAYAH : "pendaftaran setuju" }, "WHERE changes() > 0"),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tambah', 'akun', CAST(akun_id AS TEXT), ? FROM pendaftaran WHERE id = ? AND akun_id IS NOT NULL AND changes() > 0")
        .bind(akun.id, akun.peran, JSON.stringify({ peran: "anggota", dari: "pendaftaran" }), Number(id)),
      // Provinsi dan kota dari formulir masuk ke profil supaya anggota terbaca METI Wilayah; profil yang sudah ada tidak disentuh.
      env.DB.prepare(`INSERT INTO profil (akun_id, kota, kode_prov) SELECT p.akun_id, NULLIF(trim(p.kota), ''), p.prov FROM pendaftaran p WHERE p.id = ?1 AND p.status = 'disetujui' AND p.diputus_oleh = ?2 AND p.diputus_pada = ?3 AND p.akun_id IS NOT NULL
        AND (p.prov IS NOT NULL OR NULLIF(trim(p.kota), '') IS NOT NULL) ON CONFLICT (akun_id) DO NOTHING`).bind(Number(id), akun.id, n),
      ...basis]);
    return { ubah: u.meta.changes };
  } catch (e) { throw terjemah(e); }
}
export async function pendaftaranBuktiPutus(env, akun, bid, aksi, catatan = null) {
  gerbangPend(akun);
  if (!["terima", "tolak"].includes(aksi)) throw salah("aksi tidak dikenal");
  if (!RE_ID.test(String(bid))) throw salah("id tidak sah");
  const [u] = await env.DB.batch([
    env.DB.prepare("UPDATE pendaftaran_bukti SET status = ?, catatan = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'menunggu'").bind(aksi === "terima" ? "diterima" : "ditolak", catatan, kini(), akun.id, Number(bid)),
    env.DB.prepare(`UPDATE pendaftaran SET bayar = CASE WHEN EXISTS (SELECT 1 FROM pendaftaran_bukti WHERE pendaftaran_id = pendaftaran.id AND status = 'diterima') THEN 'lunas'
        WHEN EXISTS (SELECT 1 FROM pendaftaran_bukti WHERE pendaftaran_id = pendaftaran.id AND status = 'menunggu') THEN 'menunggu' ELSE 'belum' END,
      tanpa_lunas = CASE WHEN EXISTS (SELECT 1 FROM pendaftaran_bukti WHERE pendaftaran_id = pendaftaran.id AND status = 'diterima') THEN 0 ELSE tanpa_lunas END
      WHERE changes() = 1 AND id = (SELECT pendaftaran_id FROM pendaftaran_bukti WHERE id = ?)`).bind(Number(bid)),
    jejakPend(env, akun.id, akun.peran, "tinjau", bid, { ringkas: "bukti iuran " + aksi }, "WHERE changes() > 0")]);
  return { ubah: u.meta.changes };
}

// Midtrans (opsional): gross SELALU dari DB.
export async function onlineBuat(env, tokenHash, orderId) {
  const p = await env.DB.prepare("SELECT id, nama, surel, iuran, bayar, status FROM pendaftaran WHERE token_hash = ?").bind(tokenHash).first();
  if (!p || p.status === "ditolak" || p.bayar === "lunas" || !(p.iuran > 0)) return null;
  await env.DB.prepare("INSERT INTO pembayaran_online (order_id, pendaftaran_id, gross) VALUES (?, ?, ?)").bind(orderId, p.id, p.iuran).run();
  return { nama: p.nama, surel: p.surel, gross: p.iuran };
}
export const onlineBaca = (env, orderId) => env.DB.prepare("SELECT order_id, gross, status, pendaftaran_id FROM pembayaran_online WHERE order_id = ?").bind(orderId).first();
export async function onlineSelesai(env, orderId, lunas) {
  const [u] = await env.DB.batch([
    env.DB.prepare("UPDATE pembayaran_online SET status = ?, diubah = unixepoch() WHERE order_id = ? AND status = 'tertunda'").bind(lunas ? "lunas" : "gagal", orderId),
    env.DB.prepare("UPDATE pendaftaran SET bayar = 'lunas', tanpa_lunas = 0 WHERE ? = 1 AND changes() = 1 AND id = (SELECT pendaftaran_id FROM pembayaran_online WHERE order_id = ?)").bind(lunas ? 1 : 0, orderId),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT NULL, 'publik', 'ubah', 'pendaftaran', CAST(pendaftaran_id AS TEXT), ? FROM pembayaran_online WHERE order_id = ? AND ? = 1 AND changes() > 0")
      .bind(JSON.stringify({ ringkas: "iuran lunas via Midtrans" }), orderId, lunas ? 1 : 0)]);
  return u.meta.changes === 1;
}
