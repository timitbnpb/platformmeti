// src/hak/kiriman.js: fungsi domain kiriman di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { ADM_HAK, HALAMAN_ADM, RE_ID, gDaftar, gerbangAdm, gerbangMasuk, kini, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { RE_REF_KIRIM } from "./akademi.js";
import { ORG_HAK_SQL, orgBerhak } from "./org.js";

// ---- tiga kiriman yang ditinjau admin: satu alur (menunggu -> disetujui | ditolak; pengirim boleh menarik). Nama tabel dan kolom HANYA dari peta tetap ini.
const KIRIMAN = {
  foto:  { tabel: "proyek_foto", kolom: ["organisasi_id", "proyek_id", "kunci", "tipe", "ukuran", "keterangan"], lihat: "id, organisasi_id, proyek_id, keterangan, status, alasan, dibuat, diputus_pada", klaim: true, batas: true },
  hijau: { tabel: "permintaan_hijau", kolom: ["perusahaan", "prov", "mwh_tahun", "tahun_mulai", "catatan"], lihat: "id, perusahaan, prov, mwh_tahun, tahun_mulai, catatan, status, alasan, dibuat, diputus_pada", klaim: false },
  dana:  { tabel: "proyek_dana", kolom: ["organisasi_id", "proyek_id", "jumlah", "mata_uang", "jenis", "uraian"], lihat: "id, organisasi_id, proyek_id, jumlah, mata_uang, jenis, uraian, status, alasan, dibuat, diputus_pada", klaim: true },
  // F65-211 (0040): pendaftaran mentor dan permintaan mentor memakai alur yang sama. Trigger mentor_minta_sah menolak mentor yang belum disetujui dan diri sendiri.
  mentor: { tabel: "mentor", kolom: ["bidang", "uraian"], lihat: "id, bidang, uraian, status, alasan, dibuat, diputus_pada", klaim: false },
  minta:  { tabel: "mentor_minta", kolom: ["mentor_id", "pesan"], lihat: "id, mentor_id, pesan, status, alasan, dibuat, diputus_pada", klaim: false },
  // F65-213, 214 (0041): lencana verifikasi organisasi (hanya akun berklaim) dan laporan warga atas proyek.
  lencana: { tabel: "lencana", kolom: ["organisasi_id", "jenis", "bukti_url", "uraian"], lihat: "id, organisasi_id, jenis, bukti_url, uraian, status, alasan, dibuat, diputus_pada", klaim: true },
  laporan: { tabel: "laporan_warga", kolom: ["proyek_id", "isi"], lihat: "id, proyek_id, isi, status, alasan, dibuat, diputus_pada", klaim: false, batas: true },
  // F65-303, 302, 306 (0042): papan minat REC dan karbon, minat stan pameran, klaim untuk cek fakta. Ketiganya dibatasi MAKS_MENUNGGU per akun.
  // unit: organisasi_id opsional (hanya bila pengirim memilih menampilkan nama organisasinya) dan, bila diisi, wajib klaim yang disetujui.
  unit:  { tabel: "minat_unit", kolom: ["jenis", "arah", "volume", "rujukan", "prov", "uraian", "organisasi_id"], lihat: "id, jenis, arah, volume, rujukan, prov, uraian, organisasi_id, status, alasan, dibuat, diputus_pada", klaim: "opsional", batas: true },
  stan:  { tabel: "event_stan", kolom: ["event_id", "organisasi", "kebutuhan"], lihat: "id, event_id, organisasi, kebutuhan, status, alasan, dibuat, diputus_pada", klaim: false, batas: true },
  // fakta: 'disetujui' = sudah diputus redaksi (faktaPutus), bukan sekadar disetujui; pengirim hanya boleh menarik selama masih menunggu.
  fakta: { tabel: "cek_fakta", kolom: ["kutipan", "penutur", "sumber_url", "tanggal"], lihat: "id, kutipan, penutur, sumber_url, tanggal, status, alasan, putusan, penjelasan, sumber, dibuat, diputus_pada", klaim: false, batas: true, tarik: "('menunggu')" },
};
export const JENIS_KIRIMAN = Object.keys(KIRIMAN);
export const STATUS_KIRIMAN = ["menunggu", "disetujui", "ditolak", "ditarik"];
export const MAKS_FOTO_MENUNGGU = 5; // foto tonggak berstatus menunggu per akun (tinjauan keamanan): membatasi isi R2 yang belum ditinjau
export const N_MIN_HIJAU = 3; // privasi: agregat sebuah provinsi tidak keluar bila pengirim yang disetujui kurang dari ini
const kir = (jenis) => { const k = KIRIMAN[jenis]; if (!k) throw salah("jenis kiriman tidak sah"); return k; };

// Organisasi yang klaimnya atas nama akun ini disetujui admin (portal, 0019). [] = belum punya; null = tabel belum ada.
export async function orgKlaimSetuju(env, akun) {
  if (!akun) throw tolak("belum masuk");
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT organisasi_id FROM (${ORG_HAK_SQL}) ORDER BY organisasi_id`).bind(akun.id, akun.id).all()).results.map((r) => r.organisasi_id)); // klaim setuju UNION org_anggota aktif pemilik/pengelola (0045, G-8)
}

// d = nilai kolom yang SUDAH divalidasi rute. Untuk foto dan dana, organisasi_id wajib salah satu klaim akun yang disetujui (diperiksa di sini, bukan dipercaya dari rute).
// Hasil: { id } | { tanpaKlaim: true } | { aktif: true } (sudah ada kiriman aktif) | { penuh: true } (foto menunggu sudah MAKS_FOTO_MENUNGGU); null = tabel belum ada.
export async function kirimanBuat(env, akun, jenis, d) {
  const k = kir(jenis); gDaftar(akun, k.tabel);
  if (k.kolom.some((c) => d[c] === undefined)) throw salah("kiriman tidak lengkap");
  return tanpaTabel(async () => {
    if (k.klaim && (k.klaim !== "opsional" || d.organisasi_id != null) && !(await orgBerhak(env, akun.id, d.organisasi_id))) return { tanpaKlaim: true };
    try {
      // foto: sisip hanya bila yang menunggu milik akun ini masih di bawah batas (satu pernyataan, jadi dua kiriman bersamaan tidak bisa melewatinya)
      // laporan warga ikut dibatasi (tinjauan keamanan 15 Nov 2026): satu akun tidak bisa membanjiri antrean admin dengan laporan ke banyak proyek
      const batas = k.batas ? ` WHERE (SELECT COUNT(*) FROM ${k.tabel} WHERE akun_id = ? AND status = 'menunggu') < ${MAKS_FOTO_MENUNGGU}` : "";
      const ins = env.DB.prepare(`INSERT INTO ${k.tabel} (akun_id, ${k.kolom.join(", ")}) SELECT ?, ${k.kolom.map(() => "?").join(", ")}${batas}`).bind(akun.id, ...k.kolom.map((c) => d[c] ?? null), ...(batas ? [akun.id] : []));
      const [r] = await env.DB.batch([ins,
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'kirim', ?, CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0").bind(akun.id, akun.peran, k.tabel, JSON.stringify({ ringkas: "kiriman " + jenis })),
      ]);
      if (!r.meta.changes) return { penuh: true };
      return { id: r.meta.last_row_id };
    } catch (e) {
      if (/UNIQUE/i.test(String(e?.message) + String(e?.cause?.message))) return { aktif: true };
      throw terjemah(e);
    }
  });
}
export async function kirimanSaya(env, akun) {
  if (!akun) throw tolak("belum masuk");
  return tanpaTabel(async () => {
    const h = await env.DB.batch(JENIS_KIRIMAN.map((j) => env.DB.prepare(`SELECT ${KIRIMAN[j].lihat} FROM ${KIRIMAN[j].tabel} WHERE akun_id = ? ORDER BY id DESC LIMIT 50`).bind(akun.id)));
    return Object.fromEntries(JENIS_KIRIMAN.map((j, i) => [j, h[i].results]));
  });
}
// Pengirim menarik miliknya (menunggu atau disetujui). Hasil { ubah, kunci? }: kunci R2 foto dikembalikan supaya rute menghapus berkasnya.
export async function kirimanTarik(env, akun, jenis, id) {
  const k = kir(jenis); gDaftar(akun, k.tabel, "ubah");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    const lama = jenis === "foto" ? await env.DB.prepare("SELECT kunci FROM proyek_foto WHERE id = ? AND akun_id = ? AND status IN ('menunggu','disetujui')").bind(Number(id), akun.id).first() : null;
    const [u] = await env.DB.batch([
      env.DB.prepare(`UPDATE ${k.tabel} SET status = 'ditarik' WHERE id = ? AND akun_id = ? AND status IN ${k.tarik || "('menunggu','disetujui')"}`).bind(Number(id), akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', ?, ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, k.tabel, String(id), JSON.stringify({ ringkas: "tarik kiriman " + jenis })),
    ]);
    return { ubah: u.meta.changes, kunci: u.meta.changes ? lama?.kunci ?? null : null };
  });
}
export async function kirimanAntrean(env, akun, jenis, status, hal = 1) {
  gerbangAdm(akun);
  const k = kir(jenis);
  if (!STATUS_KIRIMAN.includes(status)) throw salah("antrean tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT t.${k.lihat.split(", ").join(", t.")}, a.nama AS pengirim FROM ${k.tabel} t LEFT JOIN akun a ON a.id = t.akun_id WHERE t.status = ? ORDER BY t.id DESC LIMIT ? OFFSET ?`).bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM ${k.tabel} WHERE status = ?`).bind(status),
    ]);
    return { baris: b.results, total: c.results[0].n, per: HALAMAN_ADM };
  });
}
// aksi: setuju | tolak (alasan wajib). Hanya dari 'menunggu'; jejak hanya bila baris berubah.
export async function kirimanPutus(env, akun, jenis, id, aksi, alasan = null) {
  gerbangAdm(akun);
  const k = kir(jenis);
  if (!["setuju", "tolak"].includes(aksi) || !RE_ID.test(String(id))) throw salah("putusan tidak sah");
  if (jenis === "fakta" && aksi === "setuju") throw salah("cek fakta diputus lewat faktaPutus"); // putusan wajib membawa penjelasan dan sumber
  if (aksi === "tolak" && (typeof alasan !== "string" || alasan.trim().length < 3 || alasan.length > 500)) throw salah("alasan wajib");
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare(`UPDATE ${k.tabel} SET status = ?, alasan = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'menunggu'`).bind(aksi === "setuju" ? "disetujui" : "ditolak", aksi === "tolak" ? alasan.trim() : null, kini(), akun.id, Number(id)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', ?, ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, k.tabel, String(id), JSON.stringify({ ringkas: `kiriman ${jenis} ${aksi}` })),
      ]);
      // foto yang ditolak: kunci R2 dikembalikan supaya rute menghapus berkasnya (baris tetap ada sebagai catatan putusan)
      const kunci = u.meta.changes && jenis === "foto" && aksi === "tolak" ? (await env.DB.prepare("SELECT kunci FROM proyek_foto WHERE id = ?").bind(Number(id)).first())?.kunci ?? null : null;
      return { ubah: u.meta.changes, kunci };
    } catch (e) { throw terjemah(e); }
  });
}

// Acara sudah ditutup admin? (tinjauan keamanan: minat stan ditolak untuk acara yang sudah ditutup). null = tabel belum ada.
export async function eventSudahTutup(env, akun, eventId) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => !!(await env.DB.prepare("SELECT 1 AS x FROM event_tutup WHERE event_id = ?").bind(String(eventId)).first()));
}
// ---- F65-303: papan minat REC dan karbon. Hanya yang disetujui; tanpa akun pengirim; organisasi_id hanya ada bila pengirim memilih menampilkannya.
export async function unitDaftar(env, akun) {
  gDaftar(akun, "minat_unit", "baca");
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT m.id, m.jenis, m.arah, m.volume, m.rujukan, m.prov, m.uraian, m.dibuat,
    CASE WHEN EXISTS (SELECT 1 FROM org_klaim c WHERE c.akun_id = m.akun_id AND c.organisasi_id = m.organisasi_id AND c.status = 'setuju') THEN m.organisasi_id END AS organisasi_id
    FROM minat_unit m WHERE m.status = 'disetujui' ORDER BY m.id DESC LIMIT 200`).all()).results);
}
// ---- F65-306: cek fakta. Daftar hanya klaim yang SUDAH DIPUTUS redaksi; tanpa akun pengaju. Berpaginasi.
export const PUTUSAN_FAKTA = ["benar", "sebagian", "keliru", "tidak_pasti"];
export const HALAMAN_FAKTA = 10;
export async function faktaDaftar(env, akun, hal = 1) {
  gDaftar(akun, "cek_fakta", "baca");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare("SELECT id, kutipan, penutur, sumber_url, tanggal, putusan, penjelasan, sumber, diputus_pada FROM cek_fakta WHERE status = 'disetujui' ORDER BY diputus_pada DESC, id DESC LIMIT ? OFFSET ?").bind(HALAMAN_FAKTA, (h - 1) * HALAMAN_FAKTA),
      env.DB.prepare("SELECT COUNT(*) AS n FROM cek_fakta WHERE status = 'disetujui'"),
    ]);
    return { baris: b.results.map((r) => ({ ...r, sumber: JSON.parse(r.sumber) })), total: c.results[0].n, per: HALAMAN_FAKTA };
  });
}
// Putusan redaksi (admin, super). d = { putusan, penjelasan, sumber[] } yang SUDAH divalidasi rute; diperiksa lagi di sini. Hanya dari 'menunggu'.
export async function faktaPutus(env, akun, id, d) {
  gerbangAdm(akun);
  if (!RE_ID.test(String(id)) || !PUTUSAN_FAKTA.includes(d?.putusan) || typeof d.penjelasan !== "string" || d.penjelasan.length < 20 || d.penjelasan.length > 1500
    || !Array.isArray(d.sumber) || d.sumber.length < 1 || d.sumber.length > 5 || d.sumber.some((u) => typeof u !== "string" || !/^https:\/\//.test(u) || u.length > 600)) throw salah("putusan cek fakta tidak sah");
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE cek_fakta SET status = 'disetujui', putusan = ?, penjelasan = ?, sumber = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'menunggu'").bind(d.putusan, d.penjelasan, JSON.stringify(d.sumber), kini(), akun.id, Number(id)),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'cek_fakta', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "putusan cek fakta " + d.putusan })),
      ]);
      return { ubah: u.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// ---- yang tampil ke pengguna lain: hanya 'disetujui'.
export async function proyekFotoDaftar(env, akun, proyekId) {
  gDaftar(akun, "proyek_foto", "baca");
  if (!RE_REF_KIRIM.test(String(proyekId))) throw salah("proyek tidak sah");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, organisasi_id, keterangan, dibuat FROM proyek_foto WHERE proyek_id = ? AND status = 'disetujui' ORDER BY id DESC LIMIT 40").bind(proyekId).all()).results);
}
// Berkas foto: disetujui = semua akun masuk; menunggu = hanya pengirim dan admin; ditarik dan ditolak = tidak ada (berkasnya dihapus). undefined = tak terlihat (rute membalas 404 seragam).
export async function proyekFotoBerkas(env, akun, id) {
  gDaftar(akun, "proyek_foto", "baca");
  if (!RE_ID.test(String(id))) return undefined;
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT akun_id, kunci, tipe, status FROM proyek_foto WHERE id = ?").bind(Number(id)).first();
    if (!r || r.status === "ditarik" || r.status === "ditolak") return undefined; // berkas yang ditarik atau ditolak sudah dihapus dari R2
    if (r.status !== "disetujui" && r.akun_id !== akun.id && !ADM_HAK.includes(akun.peran)) return undefined;
    return { kunci: r.kunci, tipe: r.tipe };
  });
}
export async function proyekDanaDaftar(env, akun) {
  gDaftar(akun, "proyek_dana", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, organisasi_id, proyek_id, jumlah, mata_uang, jenis, uraian, dibuat FROM proyek_dana WHERE status = 'disetujui' ORDER BY id DESC LIMIT 200").all()).results);
}
/** Murni (diekspor untuk uji): jumlah MWh -> rentang kasar { mwh_min, mwh_maks } per orde besaran; mwh_maks null = tanpa batas atas. */
export function rentangMwh(n) {
  const tepi = [0, 1000, 10000, 100000, 1000000, 10000000];
  const i = tepi.findLastIndex((x) => n >= x);
  return { mwh_min: tepi[i], mwh_maks: tepi[i + 1] ?? null };
}
// Agregat minat listrik hijau per provinsi. Provinsi dengan pengirim disetujui < N_MIN_HIJAU tidak keluar sama sekali (bukan dinolkan); nama perusahaan tidak pernah keluar.
export async function hijauAgregat(env, akun) {
  gDaftar(akun, "permintaan_hijau", "baca");
  return tanpaTabel(async () => {
    const r = (await env.DB.prepare("SELECT prov, COUNT(*) AS n, SUM(mwh_tahun) AS mwh FROM permintaan_hijau WHERE status = 'disetujui' GROUP BY prov HAVING COUNT(*) >= ? ORDER BY mwh DESC").bind(N_MIN_HIJAU).all()).results;
    // Jumlah tepat tidak pernah keluar: selisih antar-laporan saat pengirim bertambah akan membuka angka satu perusahaan. Yang keluar hanya rentang per orde besaran.
    return { baris: r.map((x) => ({ prov: x.prov, n: x.n, ...rentangMwh(x.mwh) })), ambang: N_MIN_HIJAU };
  });
}
