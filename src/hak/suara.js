// src/hak/suara.js: pemungutan suara satu orang satu suara (0066). Kerahasiaan: tidak ada catatan jejak, waktu, atau log yang menghubungkan akun dengan pilihannya;
// partisipasi hanya ditandai di suara_pemilih. Hasil tidak keluar untuk siapa pun (termasuk admin) sebelum masa memilih selesai.
import { RE_ID, gerbangAdm, gerbangMasuk, jejakAdm, kini, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { hilangSuara, modeHakSuara } from "./anggota_layanan.js";

export const JENIS_SUARA = ["pemilu", "keputusan", "jajak"], PEMILIH_SUARA = ["anggota", "akun", "pengurus"];
export const MIN_KERTAS_TAMPIL = 3; // di bawah ini hasil bisa membuka pilihan orang
const KOLOM = "a.id, a.jenis, a.judul, a.uraian, a.pemilih, a.maks_pilihan, a.kuorum, a.mulai, a.selesai, a.status, a.alasan, a.dpt_pada";
/** Tahap dari status dan waktu: draf, terjadwal, berjalan, selesai, batal. */
export const tahapSuara = (a, w = kini()) => (a.status !== "sah" ? a.status : w < a.mulai ? "terjadwal" : w < a.selesai ? "berjalan" : "selesai");
const AKTIF_KTA = "k.status = 'aktif' AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= date('now'))";

// "pengurus" disimpan sebagai 'akun' + baris suara_lingkup (0087); 0087 belum ada = tidak ada acara pengurus.
const lingkupPengurus = async (env) => new Set(((await tanpaTabel(async () => (await env.DB.prepare("SELECT acara_id FROM suara_lingkup").all()).results, true)) ?? []).map((r) => r.acara_id));
const bentuk = (set, a) => (set.has(a.id) ? { ...a, pemilih: "pengurus" } : a);

export async function suaraDaftar(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT ${KOLOM}, p.sudah, (p.akun_id IS NOT NULL) AS terdaftar FROM suara_acara a LEFT JOIN suara_pemilih p ON p.acara_id = a.id AND p.akun_id = ? WHERE a.disahkan_pada IS NOT NULL ORDER BY a.selesai DESC LIMIT 100`).bind(akun.id).all();
    const set = await lingkupPengurus(env);
    return r.results.map((a) => ({ ...bentuk(set, a), terdaftar: !!a.terdaftar, sudah: !!a.sudah, tahap: tahapSuara(a) }));
  });
}
async function hasilSuara(env, a) {
  const [k, n, c] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS n, SUM(json_array_length(pilihan) = 0) AS abstain FROM suara_kertas WHERE acara_id = ?").bind(a.id),
    env.DB.prepare("SELECT COUNT(*) AS dpt, COALESCE(SUM(sudah), 0) AS memilih FROM suara_pemilih WHERE acara_id = ?").bind(a.id),
    env.DB.prepare("SELECT c.id, (SELECT COUNT(*) FROM suara_kertas s, json_each(s.pilihan) j WHERE s.acara_id = c.acara_id AND j.value = c.id) AS suara FROM suara_calon c WHERE c.acara_id = ? ORDER BY c.urut").bind(a.id),
  ]);
  const kertas = k.results[0].n, { dpt, memilih } = n.results[0], persen = dpt ? (memilih / dpt) * 100 : 0;
  const dasar = { dpt, memilih, kertas, cocok: kertas === memilih, partisipasi: persen, kuorum_tercapai: a.kuorum == null ? null : persen >= a.kuorum };
  return kertas < MIN_KERTAS_TAMPIL ? { ...dasar, terlalu_sedikit: true } : { ...dasar, abstain: k.results[0].abstain ?? 0, calon: c.results };
}
/** Satu acara yang sudah disahkan. undefined = tidak ada (draf juga dianggap tidak ada). */
export async function suaraRinci(env, akun, id) {
  gerbangMasuk(akun);
  if (!RE_ID.test(String(id))) return undefined;
  return tanpaTabel(async () => {
    const [a, c] = await env.DB.batch([
      env.DB.prepare(`SELECT ${KOLOM}, p.sudah, (p.akun_id IS NOT NULL) AS terdaftar FROM suara_acara a LEFT JOIN suara_pemilih p ON p.acara_id = a.id AND p.akun_id = ? WHERE a.id = ? AND a.disahkan_pada IS NOT NULL`).bind(akun.id, Number(id)),
      env.DB.prepare("SELECT id, urut, nama, uraian FROM suara_calon WHERE acara_id = ? ORDER BY urut").bind(Number(id)),
    ]);
    const x = a.results[0];
    if (!x) return undefined;
    const tahap = tahapSuara(x);
    return { ...bentuk(await lingkupPengurus(env), x), terdaftar: !!x.terdaftar, sudah: !!x.sudah, tahap, calon: c.results, hasil: tahap === "selesai" ? await hasilSuara(env, x) : null };
  });
}
/** Memberi suara: tandai pemilih dan masukkan kertas dalam SATU transaksi. kode = kunci acak dari rute. { tanpaHak } | { sudah } | { kode }. */
export async function suaraPilih(env, akun, id, pilihan, kode) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const p = await env.DB.prepare("SELECT sudah FROM suara_pemilih WHERE acara_id = ? AND akun_id = ?").bind(Number(id), akun.id).first();
    if (!p) return { tanpaHak: true };
    if (p.sudah) return { sudah: true };
    try {
      // UPDATE mengunci satu suara (pemicu menolak yang kedua); kertas hanya masuk bila UPDATE benar mengubah satu baris. Gagal salah satu = keduanya batal.
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE suara_pemilih SET sudah = 1 WHERE acara_id = ? AND akun_id = ? AND sudah = 0").bind(Number(id), akun.id),
        env.DB.prepare("INSERT INTO suara_kertas (kode, acara_id, pilihan) SELECT ?, ?, ? WHERE changes() = 1").bind(kode, Number(id), JSON.stringify(pilihan)),
      ]);
      return u.meta.changes ? { kode } : { sudah: true };
    } catch (e) { throw terjemah(e); }
  });
}
/** Bukti kertas ikut terhitung: hanya ada atau tidak, tidak pernah isi pilihannya. Baru dijawab sesudah selesai. */
export async function suaraCek(env, akun, id, kode) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const a = await env.DB.prepare("SELECT status, mulai, selesai FROM suara_acara WHERE id = ? AND disahkan_pada IS NOT NULL").bind(Number(id)).first();
    if (!a || tahapSuara(a) !== "selesai") return { belum: true };
    return { ada: !!(await env.DB.prepare("SELECT 1 AS x FROM suara_kertas WHERE kode = ? AND acara_id = ?").bind(kode, Number(id)).first()) };
  });
}

/* ---------- admin ---------- */
export async function suaraAdminDaftar(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [a, c] = await env.DB.batch([
      env.DB.prepare(`SELECT ${KOLOM}, a.dibuat_oleh, a.disahkan_pada, x.nama AS pembuat, y.nama AS pengesah, (SELECT COUNT(*) FROM suara_pemilih p WHERE p.acara_id = a.id) AS dpt, (SELECT COUNT(*) FROM suara_pemilih p WHERE p.acara_id = a.id AND p.sudah = 1) AS memilih FROM suara_acara a LEFT JOIN akun x ON x.id = a.dibuat_oleh LEFT JOIN akun y ON y.id = a.disahkan_oleh ORDER BY a.id DESC LIMIT 200`),
      env.DB.prepare("SELECT acara_id, id, urut, nama, uraian FROM suara_calon ORDER BY acara_id, urut LIMIT 6000"),
    ]);
    const set = await lingkupPengurus(env);
    return a.results.map((x) => ({ ...bentuk(set, x), milik_saya: x.dibuat_oleh === akun.id, tahap: tahapSuara(x), calon: c.results.filter((y) => y.acara_id === x.id) }));
  });
}
export async function suaraBuat(env, akun, d) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const pengurus = d.pemilih === "pengurus";
    if (pengurus) await env.DB.prepare("SELECT 1 FROM suara_lingkup LIMIT 1").all(); // gagal sebelum acara terbuat bila 0087 belum ada
    try {
      const { meta } = await env.DB.prepare("INSERT INTO suara_acara (jenis, judul, uraian, pemilih, maks_pilihan, kuorum, mulai, selesai, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(d.jenis, d.judul, d.uraian, pengurus ? "akun" : d.pemilih, d.maks_pilihan, d.kuorum, d.mulai, d.selesai, akun.id).run();
      const id = meta.last_row_id;
      await env.DB.batch([
        ...d.calon.map((c, i) => env.DB.prepare("INSERT INTO suara_calon (acara_id, urut, nama, uraian) VALUES (?, ?, ?, ?)").bind(id, i + 1, c.nama, c.uraian)),
        ...(pengurus ? [env.DB.prepare("INSERT INTO suara_lingkup (acara_id, lingkup) VALUES (?, 'pengurus')").bind(id)] : []),
        jejakAdm(env, akun, "tambah", "suara_acara", id, `${d.jenis}: ${d.judul}`),
      ]);
      return { id };
    } catch (e) { throw terjemah(e); }
  });
}
/** Pemeriksaan data anggota yang menentukan siapa boleh memilih. Hanya id dan nama, tanpa surel atau telepon. */
export async function suaraPeriksa(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const q = (s) => env.DB.prepare(s);
    const [n, tanpaKta, tanpaAkun, lewat, mirip, beda] = await env.DB.batch([
      q(`SELECT (SELECT COUNT(*) FROM akun WHERE status = 'aktif') AS akun_aktif, (SELECT COUNT(*) FROM kta k JOIN akun a ON a.id = k.akun_id AND a.status = 'aktif' WHERE ${AKTIF_KTA}) AS kta_aktif`),
      q(`SELECT a.id, a.nama FROM akun a WHERE a.status = 'aktif' AND NOT EXISTS (SELECT 1 FROM kta k WHERE k.akun_id = a.id AND k.status = 'aktif') ORDER BY a.nama LIMIT 500`),
      q(`SELECT k.id, k.nama_cetak AS nama, k.anggota_id FROM kta k LEFT JOIN akun a ON a.id = k.akun_id AND a.status = 'aktif' WHERE ${AKTIF_KTA} AND a.id IS NULL ORDER BY k.nama_cetak LIMIT 500`),
      q("SELECT k.id, k.nama_cetak AS nama, k.berlaku_sampai FROM kta k WHERE k.status = 'kedaluwarsa' OR (k.status = 'aktif' AND k.berlaku_sampai < date('now')) ORDER BY k.nama_cetak LIMIT 500"),
      q(`SELECT MIN(k.id) AS id, MIN(k.nama_cetak) AS nama, COUNT(DISTINCT k.akun_id) AS n FROM kta k JOIN akun a ON a.id = k.akun_id AND a.status = 'aktif' WHERE ${AKTIF_KTA} GROUP BY lower(replace(replace(trim(k.nama_cetak), '.', ''), ' ', '')) HAVING COUNT(DISTINCT k.akun_id) > 1 LIMIT 500`),
      q(`SELECT a.id, a.nama || ' / ' || k.nama_cetak AS nama FROM kta k JOIN akun a ON a.id = k.akun_id AND a.status = 'aktif' WHERE ${AKTIF_KTA} AND lower(trim(a.nama)) <> lower(trim(k.nama_cetak)) ORDER BY a.nama LIMIT 500`),
    ]);
    return { ...n.results[0], mirip: mirip.results, kedaluwarsa: lewat.results, kta_tanpa_akun: tanpaAkun.results, akun_tanpa_kta: tanpaKta.results, nama_beda: beda.results };
  });
}
/** Susun ulang daftar pemilih acara draf. Satu keanggotaan satu akun dijamin dua kali: indeks unik kta (0017) dan UNIQUE (acara_id, anggota_kunci). */
export async function suaraDpt(env, akun, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const a = await env.DB.prepare("SELECT pemilih FROM suara_acara WHERE id = ? AND status = 'draf'").bind(Number(id)).first();
    if (!a) return { ada: false };
    // Hak suara menurut iuran hanya mengurangi daftar bila super sudah menegakkannya (P-9); bawaannya keterangan saja.
    const tegakkan = a.pemilih !== "akun" && (await modeHakSuara(env)) === "tegakkan";
    // Pengurus: akun aktif berperan pengurus atau sedang memegang jabatan menurut SK.
    const isi = (await lingkupPengurus(env)).has(Number(id))
      ? `INSERT INTO suara_pemilih (acara_id, akun_id, anggota_kunci) SELECT ?1, id, 'akun:' || id FROM akun WHERE status = 'aktif' AND (peran = 'pengurus' OR id IN
          (SELECT akun_id FROM pengurus_jabatan WHERE akun_id IS NOT NULL AND batal = 0 AND mulai <= date('now', '+7 hours') AND (selesai IS NULL OR selesai >= date('now', '+7 hours'))))`
      : a.pemilih === "akun"
      ? "INSERT INTO suara_pemilih (acara_id, akun_id, anggota_kunci) SELECT ?1, id, 'akun:' || id FROM akun WHERE status = 'aktif'"
      : `INSERT INTO suara_pemilih (acara_id, akun_id, anggota_kunci) SELECT ?1, k.akun_id, MIN(k.anggota_id) FROM kta k JOIN akun a ON a.id = k.akun_id AND a.status = 'aktif'
         WHERE ${AKTIF_KTA}${tegakkan ? ` AND NOT ${hilangSuara("k.anggota_id")}` : ""} GROUP BY k.akun_id`;
    try {
      const r = await env.DB.batch([
        env.DB.prepare("DELETE FROM suara_pemilih WHERE acara_id = ?").bind(Number(id)),
        env.DB.prepare(isi).bind(Number(id)),
        env.DB.prepare("UPDATE suara_acara SET dpt_pada = unixepoch() WHERE id = ? AND status = 'draf'").bind(Number(id)),
        jejakAdm(env, akun, "ubah", "suara_acara", id, "susun daftar pemilih"),
        env.DB.prepare("SELECT COUNT(*) AS n FROM suara_pemilih WHERE acara_id = ?").bind(Number(id)),
      ]);
      return { ada: true, dpt: r[4].results[0].n };
    } catch (e) { throw terjemah(e); }
  });
}
/** Daftar pemilih untuk diperiksa panitia; TANPA tanda sudah memilih. */
export async function suaraDptDaftar(env, akun, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT p.akun_id, a.nama, p.anggota_kunci FROM suara_pemilih p JOIN akun a ON a.id = p.akun_id WHERE p.acara_id = ? ORDER BY a.nama LIMIT 20000").bind(Number(id)).all()).results);
}
export async function suaraSahkan(env, akun, id) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const a = await env.DB.prepare("SELECT dibuat_oleh, selesai, dpt_pada, (SELECT COUNT(*) FROM suara_pemilih WHERE acara_id = suara_acara.id) AS dpt, (SELECT COUNT(*) FROM suara_calon WHERE acara_id = suara_acara.id) AS calon FROM suara_acara WHERE id = ? AND status = 'draf'").bind(Number(id)).first();
    if (!a) return { ubah: 0 };
    if (a.dibuat_oleh === akun.id) throw tolak("suara: pengesah harus admin lain");
    if (!a.dpt_pada || !a.dpt || !a.calon || a.selesai <= kini()) throw salah("suara: daftar pemilih kosong atau masa sudah lewat");
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE suara_acara SET status = 'sah', disahkan_pada = unixepoch(), disahkan_oleh = ? WHERE id = ? AND status = 'draf'").bind(akun.id, Number(id)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'suara_acara', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: `sahkan, ${a.dpt} pemilih` })),
      ]);
      return { ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}
export async function suaraBatal(env, akun, id, alasan) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE suara_acara SET status = 'batal', alasan = ? WHERE id = ? AND status IN ('draf','sah')").bind(alasan, Number(id)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'suara_acara', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "batal: " + alasan.slice(0, 200) })),
      ]);
      return { ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}
