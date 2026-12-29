// src/hak/ruang_acara.js: pintu D1 ruang acara (0084, RUANG-ACARA-WILAYAH.md R-1..R-8). Rute di src/ruang_acara.js dan src/acara_sponsor.js; modul lain hanya mengimpor ../hak.js.
// Akses: ADM = semua; tim 'kelola' mengatur; tim 'keuangan' memegang sponsor, booth, nilai uang; tim 'lihat' membaca bagian panitia. Tidak boleh lihat = null (rute 404).
import { ADM_HAK, gerbangAdm, gerbangMasuk, jejakAdm, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { hadirCatat } from "./event.js";

// pesan RAISE dari trigger 0084 dijadikan kode galat yang bisa dijelaskan layar
const PEMICU = [[/ruang rapat bentrok/, "ruang_bentrok"], [/kriteria terkunci/, "kriteria_terkunci"], [/nilai tidak sah/, "nilai_tidak_sah"], [/mundur tidak sah/, "mundur_tidak_sah"]];
const jalan = (fn) => tanpaTabel(async () => { try { return await fn(); } catch (e) {
  const m = String(e?.message ?? e), p = PEMICU.find(([re]) => re.test(m));
  throw p ? mk(p[1], 409, m) : terjemah(e);
} });
const khususAdmin = () => mk("sponsor_lunas_admin", 403, "sponsor lunas: hanya admin");
const DALAM = ["pengurus", ...ADM_HAK];

/* anak ruang yang ditulis lewat satu pasang fungsi: kolom daftar putih, hak penulis, rujukan yang harus di ruang sama */
export const RUANG_ANAK = {
  tim: { hak: "adm", kolom: ["akun_id", "nama", "tugas", "hak"], urut: "id" },
  sesi: { hak: "kelola", kolom: ["mulai", "selesai", "judul", "jenis", "tempat", "moderator", "urut"], urut: "COALESCE(mulai, ''), urut, id" },
  pembicara: { hak: "kelola", kolom: ["sesi_id", "nama", "peran", "instansi", "status"], rujuk: { sesi_id: "acara_sesi" }, urut: "nama, id" },
  undangan: { hak: "kelola", kolom: ["kelompok", "akun_id", "nama", "instansi", "kode_prov", "jawaban", "wakil", "kursi_id", "ditahan", "syarat", "syarat_bukti"], rujuk: { kursi_id: "acara_kursi" }, urut: "kelompok, id" },
  tugas: { hak: "kelola", kolom: ["judul", "pj", "hari_sebelum", "tenggat", "status"], urut: "COALESCE(tenggat, '9'), id" },
  mou: { hak: "kelola", kolom: ["pihak", "perihal", "status", "tanggal_ttd", "bukti", "tindak_30", "tindak_90"], urut: "id" },
  rekomendasi: { hak: "kelola", kolom: ["sesi_id", "isi", "status", "urut"], rujuk: { sesi_id: "acara_sesi" }, urut: "urut, id" },
  sponsor: { hak: "uang", kolom: ["nama", "paket", "nilai_idr", "status", "kontak", "catatan"], urut: "status, nama, id" },
  booth: { hak: "uang", kolom: ["nomor", "ukuran", "nilai_idr", "status", "sponsor_id", "catatan"], rujuk: { sponsor_id: "acara_sponsor" }, urut: "nomor" },
  // butir 69 dan 76 (E-69): daftar diatur admin acara; isinya dibaca lewat ruangPenilaian dan ruangTemu, tidak pernah lewat ruangIsi
  kriteria: { hak: "kelola", kolom: ["nama", "bobot", "urut"], urut: "urut, id" },
  calon: { hak: "kelola", kolom: ["nama", "keterangan"], urut: "nama, id" },
  penilai: { hak: "kelola", kolom: ["akun_id"], urut: "id" },
  temu: { hak: "kelola", kolom: ["proyek", "proyek_akun", "pemodal", "pemodal_akun", "jadwal", "tempat", "hasil"], surel: { surel_proyek: "proyek_akun", surel_pemodal: "pemodal_akun" }, urut: "id" },
  kewajiban: { hak: "uang", kolom: ["sponsor_id", "uraian", "tenggat", "status", "bukti"], rujuk: { sponsor_id: "acara_sponsor" }, urut: "COALESCE(tenggat, '9'), id" },
};
export const RUANG_KOLOM = ["nama", "templat", "induk_id", "tema", "ringkas", "mulai", "selesai", "zona", "tempat", "ruang_rapat", "pilihan", "tautan_daring", "batas_jawab", "kuorum", "kuota_wilayah",
  "pasca_ringkasan", "pasca_tindak", "status", "akses", "bagian"];
const JSON_KOLOM = ["pilihan", "kuota_wilayah", "bagian"];
const urai = (r) => { if (r) for (const k of JSON_KOLOM) if (typeof r[k] === "string") r[k] = JSON.parse(r[k]); return r; };
const simpanNilai = (k, v) => (JSON_KOLOM.includes(k) ? JSON.stringify(v) : v);

/** Syarat "akun boleh melihat ruang r" (alias r). Nilai: ?adm, ?pengurus, ?akun tiga kali. */
export const LIHAT_RUANG = `(?1 = 1 OR EXISTS (SELECT 1 FROM acara_tim t WHERE t.ruang_id = r.id AND t.akun_id = ?3)
  OR (r.status <> 'rancangan' AND (r.akses IN ('semua','anggota') OR (r.akses = 'pengurus' AND ?2 = 1)
  OR EXISTS (SELECT 1 FROM acara_undangan u WHERE u.ruang_id = r.id AND u.akun_id = ?3 AND u.ditahan = 0)
  OR EXISTS (SELECT 1 FROM acara_penilai n WHERE n.ruang_id = r.id AND n.akun_id = ?3)
  OR EXISTS (SELECT 1 FROM acara_temu m WHERE m.ruang_id = r.id AND ?3 IN (m.proyek_akun, m.pemodal_akun)))))`;
export const nilaiLihat = (akun) => [ADM_HAK.includes(akun.peran) ? 1 : 0, DALAM.includes(akun.peran) ? 1 : 0, akun.id];

/** { r, adm, kelola, uang, panitia, undangan } atau null. */
export async function ruangHak(env, akun, kode) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const r = await env.DB.prepare(`SELECT * FROM acara_ruang r WHERE r.kode = ?4 AND ${LIHAT_RUANG}`).bind(...nilaiLihat(akun), kode).first();
    if (!r) return null;
    const [t, u, pn, tm] = await env.DB.batch([
      env.DB.prepare("SELECT hak FROM acara_tim WHERE ruang_id = ? AND akun_id = ?").bind(r.id, akun.id),
      env.DB.prepare("SELECT id, kelompok, jawaban, wakil, kursi_id FROM acara_undangan WHERE ruang_id = ? AND akun_id = ? AND ditahan = 0").bind(r.id, akun.id),
      env.DB.prepare("SELECT id FROM acara_penilai WHERE ruang_id = ? AND akun_id = ?").bind(r.id, akun.id),
      env.DB.prepare("SELECT 1 AS x FROM acara_temu WHERE ruang_id = ?1 AND ?2 IN (proyek_akun, pemodal_akun) LIMIT 1").bind(r.id, akun.id),
    ]);
    const adm = ADM_HAK.includes(akun.peran), hak = t.results[0]?.hak;
    return { r: urai(r), adm, kelola: adm || hak === "kelola", uang: adm || hak === "keuangan", panitia: adm || !!hak, undangan: u.results[0] ?? null, penilai: pn.results[0]?.id ?? null, temu: !!tm.results.length };
  });
}
const wajib = async (env, akun, kode, hak) => {
  const h = await ruangHak(env, akun, kode);
  if (h && !h[hak]) throw tolak("ruang acara: tidak berhak");
  return h;
};

export async function ruangDaftar(env, akun) {
  gerbangMasuk(akun);
  return jalan(async () => (await env.DB.prepare(`SELECT r.kode, r.nama, r.templat, r.tema, r.mulai, r.selesai, r.zona, r.tempat, r.status, r.akses, p.kode AS induk
    FROM acara_ruang r LEFT JOIN acara_ruang p ON p.id = r.induk_id WHERE ${LIHAT_RUANG} ORDER BY COALESCE(r.mulai, '9') DESC, r.id DESC LIMIT 300`).bind(...nilaiLihat(akun)).all()).results);
}

/** Buat ruang (admin) beserta tugas dari templat. tugas = [[judul, hari_sebelum]]. */
export async function ruangBuat(env, akun, d, tugas) {
  gerbangAdm(akun);
  return jalan(async () => {
    const k = ["kode", ...RUANG_KOLOM].filter((x) => d[x] !== undefined);
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO acara_ruang (${k.join(", ")}, oleh) VALUES (${k.map(() => "?").join(", ")}, ?)`).bind(...k.map((x) => simpanNilai(x, d[x])), akun.id),
      env.DB.prepare(`INSERT INTO acara_tugas (ruang_id, judul, hari_sebelum, tenggat) SELECT r.id, json_extract(j.value, '$[0]'), json_extract(j.value, '$[1]'),
        CASE WHEN r.mulai IS NOT NULL THEN date(substr(r.mulai, 1, 10), printf('%+d days', -json_extract(j.value, '$[1]'))) END
        FROM acara_ruang r, json_each(?1) j WHERE r.kode = ?2`).bind(JSON.stringify(tugas), d.kode),
      jejakAdm(env, akun, "tambah", "acara_ruang", d.kode, "buat ruang " + d.templat),
    ]);
    return { kode: d.kode };
  });
}

/** Sunting ruang (kelola). Jadwal berubah: tenggat tugas berjadwal mundur dihitung ulang dan pengingat ruang ini diulang. */
export async function ruangUbah(env, akun, kode, d) {
  const h = await wajib(env, akun, kode, "kelola");
  if (!h) return null;
  return jalan(async () => {
    const k = RUANG_KOLOM.filter((x) => d[x] !== undefined && x !== "templat");
    const geser = ["mulai", "zona"].some((x) => d[x] !== undefined && d[x] !== h.r[x]);
    // REKOMENDASI-150 57: penanda kabar peserta (dibaca src/hak/kabar.js). Hanya bila benar-benar batal, atau jadwal/tempat acara yang sudah diumumkan berubah.
    const status = d.status ?? h.r.status;
    const kabar = status === "batal" ? (h.r.status !== "batal" ? "batal" : null)
      : h.r.status !== "rancangan" && (h.r.status === "batal" || ["mulai", "selesai", "zona", "tempat"].some((x) => d[x] !== undefined && (d[x] || null) !== (h.r[x] ?? null))) ? "jadwal" : null;
    await env.DB.batch([
      ...(kabar ? [jejakAdm(env, akun, "ubah", "acara_kabar", "ruang-" + kode, kabar)] : []),
      env.DB.prepare(`UPDATE acara_ruang SET ${k.map((x) => x + " = ?").join(", ")}, diubah = unixepoch() WHERE id = ?`).bind(...k.map((x) => simpanNilai(x, d[x])), h.r.id),
      ...(geser ? [
        env.DB.prepare(`UPDATE acara_tugas SET tenggat = (SELECT date(substr(mulai, 1, 10), printf('%+d days', -acara_tugas.hari_sebelum)) FROM acara_ruang WHERE id = ?1)
          WHERE ruang_id = ?1 AND hari_sebelum IS NOT NULL AND status <> 'selesai'`).bind(h.r.id),
        env.DB.prepare("DELETE FROM pengingat WHERE sumber = 'ruang' AND sumber_id = ?").bind(h.r.id),
      ] : []),
      jejakAdm(env, akun, "ubah", "acara_ruang", kode, "ubah " + k.join(",")),
    ]);
    return { ok: true };
  });
}

/** Seluruh isi ruang yang boleh dilihat akun ini. */
export async function ruangIsi(env, akun, kode, unitPimpin = new Set()) {
  const h = await ruangHak(env, akun, kode);
  if (!h) return null;
  return jalan(async () => {
    const id = h.r.id, slug = "ruang-" + kode;
    const daftar = (await tanpaTabel(() => env.DB.prepare("SELECT 1 AS x FROM event_daftar WHERE event_id = ? AND akun_id = ? AND status = 'terdaftar'").bind(slug, akun.id).first(), true)) ?? null;
    const terdaftar = !!daftar || ["hadir", "wakil"].includes(h.undangan?.jawaban);
    const q = (sql, ...v) => env.DB.prepare(sql).bind(...v);
    const anak = (b) => q(`SELECT * FROM acara_${b} WHERE ruang_id = ? ORDER BY ${RUANG_ANAK[b].urut} LIMIT 2000`, id);
    const [sesi, pembicara, tugas, mou, rekom, undangan, tim, kursi, dok, risalah, sah, setoran, hitung] = await env.DB.batch([
      anak("sesi"),
      q(`SELECT * FROM acara_pembicara WHERE ruang_id = ?1 AND (?2 = 1 OR status IN ('pasti','hadir')) ORDER BY nama, id`, id, h.panitia ? 1 : 0),
      anak("tugas"), anak("mou"),
      q(`SELECT * FROM acara_rekomendasi WHERE ruang_id = ?1 AND (?2 = 1 OR status = 'disahkan') ORDER BY urut, id`, id, h.panitia ? 1 : 0),
      q(`SELECT u.*, COALESCE(u.nama, a.nama) AS nama_tampil, k.blok, k.nomor FROM acara_undangan u LEFT JOIN akun a ON a.id = u.akun_id LEFT JOIN acara_kursi k ON k.id = u.kursi_id
        WHERE u.ruang_id = ?1 AND (?2 = 1 OR (u.akun_id = ?3 AND u.ditahan = 0)) ORDER BY u.kelompok, u.id LIMIT 3000`, id, h.panitia ? 1 : 0, akun.id),
      q("SELECT t.id, t.akun_id, COALESCE(t.nama, a.nama) AS nama, t.tugas, t.hak FROM acara_tim t JOIN akun a ON a.id = t.akun_id WHERE t.ruang_id = ? ORDER BY t.id", id),
      q("SELECT k.id, k.blok, k.nomor, u.id AS undangan_id FROM acara_kursi k LEFT JOIN acara_undangan u ON u.kursi_id = k.id WHERE k.ruang_id = ?1 AND ?2 = 1 ORDER BY k.blok, k.nomor LIMIT 3000", id, h.panitia ? 1 : 0),
      q(`SELECT id, jenis, judul, versi, akses, nama, tipe, ukuran, dibuat FROM acara_dokumen WHERE ruang_id = ?1 AND (?2 = 1 OR akses = 'semua' OR (akses = 'peserta' AND ?3 = 1)) ORDER BY jenis, judul, versi DESC`, id, h.panitia ? 1 : 0, terdaftar ? 1 : 0),
      q(`SELECT r.id, r.revisi, r.isi, r.status, r.sidik, r.dibuat, r.sah_pada FROM acara_risalah r WHERE r.ruang_id = ?1
        AND (?2 = 1 OR r.status = 'sah' OR (r.status <> 'draf' AND EXISTS (SELECT 1 FROM acara_risalah_sah s WHERE s.risalah_id = r.id AND s.akun_id = ?3))) ORDER BY r.revisi DESC LIMIT 20`, id, h.panitia ? 1 : 0, akun.id),
      q(`SELECT s.risalah_id, s.akun_id, a.nama, s.putusan, s.alasan, s.waktu FROM acara_risalah_sah s JOIN acara_risalah r ON r.id = s.risalah_id LEFT JOIN akun a ON a.id = s.akun_id
        WHERE r.ruang_id = ?1 AND (?2 = 1 OR s.akun_id = ?3) ORDER BY a.nama`, id, h.panitia ? 1 : 0, akun.id),
      q("SELECT unit, status, catatan, diubah FROM acara_setoran WHERE ruang_id = ?", id),
      q(`SELECT (SELECT COUNT(*) FROM acara_undangan WHERE ruang_id = ?1 AND ditahan = 0) AS diundang,
        (SELECT COUNT(*) FROM acara_undangan WHERE ruang_id = ?1 AND ditahan = 0 AND jawaban IN ('hadir','wakil')) AS menjawab_hadir`, id),
    ]);
    const tercatat = (await tanpaTabel(() => env.DB.prepare("SELECT COUNT(*) AS n FROM event_hadir WHERE event_id = ?").bind(slug).first("n"), true)) ?? 0;
    // program kerja yang disetor memakai baris proker yang sama (R-5); usulan hanya untuk pengurus, admin, atau pimpinan unitnya
    const proker = (await tanpaTabel(async () => (await env.DB.prepare(`SELECT id, unit, judul, status, kemajuan FROM proker WHERE status <> 'batal'
      AND (status <> 'usulan' OR ?1 = 1 OR unit IN (SELECT value FROM json_each(?2))) ORDER BY unit, id LIMIT 1000`)
      .bind(DALAM.includes(akun.peran) || h.panitia ? 1 : 0, JSON.stringify([...unitPimpin])).all()).results, true)) ?? [];
    const { oleh, muatan_id, id: _id, induk_id, ...r } = h.r;
    if (!h.uang) r.pilihan = r.pilihan.map(({ biaya, ...x }) => x);
    if (!(h.panitia || terdaftar)) r.tautan_daring = null;
    if (!h.panitia) { delete r.pasca_tindak; delete r.kuota_wilayah; }
    const isiRisalah = risalah.results.map((x) => ({ ...x, putusan: sah.results.filter((s) => s.risalah_id === x.id).map(({ risalah_id, ...s }) => s) }));
    return {
      ruang: { ...r, induk: induk_id ? await env.DB.prepare("SELECT kode FROM acara_ruang WHERE id = ?").bind(induk_id).first("kode") : null },
      hak: { kelola: h.kelola, keuangan: h.uang, panitia: h.panitia, terdaftar, penilai: !!h.penilai, temu: h.temu }, saya: h.undangan, akun_id: akun.id,
      sesi: sesi.results, pembicara: pembicara.results, rekomendasi: rekom.results, undangan: undangan.results, dokumen: dok.results, risalah: isiRisalah,
      tugas: h.panitia ? tugas.results : [], mou: h.panitia ? mou.results : [], tim: h.panitia ? tim.results : [], kursi: kursi.results,
      setoran: setoran.results, proker, hitung: { ...hitung.results[0], hadir_tercatat: tercatat, kuorum: h.r.kuorum },
    };
  });
}

async function akunDariSurel(env, surel) {
  const id = await env.DB.prepare("SELECT id FROM akun WHERE lower(surel) = lower(?) AND status = 'aktif'").bind(surel).first("id");
  if (!id) throw salah("surel tidak punya akun");
  return id;
}
// kuota per wilayah (butir 55): jumlah yang menjawab hadir atau wakil di provinsi itu tidak melewati kuota
async function cekKuota(env, r, prov, kecuali) {
  const kuota = prov && r.kuota_wilayah?.[prov];
  if (!Number.isInteger(kuota)) return;
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM acara_undangan WHERE ruang_id = ? AND kode_prov = ? AND jawaban IN ('hadir','wakil') AND id <> ?").bind(r.id, prov, kecuali ?? 0).first("n");
  if (n >= kuota) throw mk("kuota_penuh", 409, "kuota wilayah penuh");
}

/** Tambah (rowId null) atau ubah satu baris anak. null = ruang atau baris tidak ada. */
export async function ruangAnakSimpan(env, akun, kode, bagian, rowId, d) {
  const spek = RUANG_ANAK[bagian];
  const h = await wajib(env, akun, kode, spek.hak);
  if (!h) return null;
  return jalan(async () => {
    for (const [s, kol] of Object.entries(spek.surel ?? { surel: "akun_id" })) { if (d[s]) d[kol] = await akunDariSurel(env, d[s]); delete d[s]; }
    for (const [kol, tabel] of Object.entries(spek.rujuk ?? {})) {
      if (d[kol] != null && !(await env.DB.prepare(`SELECT 1 AS x FROM ${tabel} WHERE id = ? AND ruang_id = ?`).bind(d[kol], h.r.id).first())) throw salah(kol + " bukan milik ruang ini");
    }
    const tabel = "acara_" + bagian;
    const lama = rowId == null ? null : await env.DB.prepare(`SELECT * FROM ${tabel} WHERE id = ? AND ruang_id = ?`).bind(rowId, h.r.id).first();
    if (rowId != null && !lama) return null;
    // sponsor lunas langsung terhitung di kas pusat (kas.js): menjadikan lunas serta mengubah nilai atau statusnya hanya admin; diubah = tanggal kas, hanya bergerak bila status berubah
    const sponsor = bagian === "sponsor" && lama;
    const jadiLunas = bagian === "sponsor" && d.status === "lunas" && lama?.status !== "lunas";
    const ubahLunas = sponsor && lama.status === "lunas" && ["status", "nilai_idr"].some((x) => d[x] !== undefined && d[x] !== lama[x]);
    if (!h.adm && (jadiLunas || ubahLunas)) throw khususAdmin();
    const diubah = sponsor && (d.status === undefined || d.status === lama.status) ? "diubah" : "unixepoch()";
    if (bagian === "undangan") {
      // butir 60: undangan bersyarat ditahan sampai ada bukti; yang ditahan belum bisa dijawab atau diberi kursi
      const b = { ...lama, ...d };
      if (rowId == null && d.ditahan === undefined && b.syarat && !b.syarat_bukti) { d.ditahan = 1; b.ditahan = 1; }
      if (!b.ditahan && b.syarat && !b.syarat_bukti) throw mk("syarat_belum", 409, "syarat undangan belum terbukti terpenuhi");
      if (b.ditahan && ((b.jawaban ?? "belum") !== "belum" || b.kursi_id != null)) throw mk("undangan_ditahan", 409, "undangan masih ditahan");
    }
    if (bagian === "undangan" && ["hadir", "wakil"].includes(d.jawaban ?? lama?.jawaban)) await cekKuota(env, h.r, d.kode_prov === undefined ? lama?.kode_prov : d.kode_prov, rowId);
    const k = spek.kolom.filter((x) => d[x] !== undefined);
    const jejak = (id) => jejakAdm(env, akun, rowId == null ? "tambah" : "ubah", tabel, id, `${kode} ${k.join(",")}`);
    if (rowId == null) {
      const r = await env.DB.prepare(`INSERT INTO ${tabel} (ruang_id, ${k.join(", ")}) VALUES (?, ${k.map(() => "?").join(", ")})`).bind(h.r.id, ...k.map((x) => d[x])).run();
      await jejak(r.meta.last_row_id).run();
      return { id: r.meta.last_row_id };
    }
    if (!k.length) throw salah("tidak ada yang diubah");
    await env.DB.batch([env.DB.prepare(`UPDATE ${tabel} SET ${k.map((x) => x + " = ?").join(", ")}, diubah = ${diubah} WHERE id = ?`).bind(...k.map((x) => d[x]), rowId), jejak(rowId)]);
    return { id: rowId };
  });
}
export async function ruangAnakHapus(env, akun, kode, bagian, rowId) {
  const h = await wajib(env, akun, kode, RUANG_ANAK[bagian].hak);
  if (!h) return null;
  return jalan(async () => {
    if (bagian === "sponsor" && !h.adm && (await env.DB.prepare("SELECT status FROM acara_sponsor WHERE id = ? AND ruang_id = ?").bind(rowId, h.r.id).first("status")) === "lunas") throw khususAdmin();
    const r = await env.DB.prepare(`DELETE FROM acara_${bagian} WHERE id = ? AND ruang_id = ?`).bind(rowId, h.r.id).run();
    if (!r.meta.changes) return null;
    await jejakAdm(env, akun, "hapus", "acara_" + bagian, rowId, kode).run();
    return { ok: true };
  });
}

/** Jawaban undangan milik sendiri. null = tidak diundang. */
export async function ruangJawab(env, akun, kode, jawaban, wakil) {
  const h = await ruangHak(env, akun, kode);
  if (!h?.undangan) return null;
  return jalan(async () => {
    if (["selesai", "batal"].includes(h.r.status)) throw mk("pendaftaran_tutup", 409, "acara sudah tutup");
    if (jawaban !== "tidak") await cekKuota(env, h.r, await env.DB.prepare("SELECT kode_prov FROM acara_undangan WHERE id = ?").bind(h.undangan.id).first("kode_prov"), h.undangan.id);
    await env.DB.batch([
      env.DB.prepare("UPDATE acara_undangan SET jawaban = ?, wakil = ?, diubah = unixepoch() WHERE id = ?").bind(jawaban, wakil, h.undangan.id),
      jejakAdm(env, akun, "kirim", "acara_undangan", h.undangan.id, "jawab " + jawaban),
    ]);
    return { ok: true, jawaban };
  });
}

export async function ruangKursiBuat(env, akun, kode, blok, dari, sampai) {
  const h = await wajib(env, akun, kode, "kelola");
  if (!h) return null;
  return jalan(async () => {
    const r = await env.DB.prepare(`WITH RECURSIVE n(x) AS (SELECT ?3 UNION ALL SELECT x + 1 FROM n WHERE x < ?4)
      INSERT OR IGNORE INTO acara_kursi (ruang_id, blok, nomor) SELECT ?1, ?2, x FROM n`).bind(h.r.id, blok, dari, sampai).run();
    await jejakAdm(env, akun, "tambah", "acara_kursi", kode, `blok ${blok} ${dari}-${sampai}`).run();
    return { baru: r.meta.changes };
  });
}

/** Butir 60: lepas semua undangan satu kelompok yang ditahan, dengan bukti syaratnya terpenuhi. */
export async function ruangUndanganLepas(env, akun, kode, kelompok, bukti) {
  const h = await wajib(env, akun, kode, "kelola");
  if (!h) return null;
  return jalan(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE acara_undangan SET ditahan = 0, syarat_bukti = ?3, diubah = unixepoch() WHERE ruang_id = ?1 AND kelompok = ?2 AND ditahan = 1").bind(h.r.id, kelompok, bukti),
      jejakAdm(env, akun, "ubah", "acara_undangan", kode, `lepas kelompok ${kelompok}`),
    ]);
    return { dilepas: u.meta.changes };
  });
}

/* ---------- penilaian (butir 69, E-69) ---------- */
// Admin acara: daftar dan kemajuan tiap penilai, tanpa nilai orang lain. Penilai: lembar miliknya sendiri. Skor gabungan hanya keluar sesudah semua lembar selesai.
export async function ruangPenilaian(env, akun, kode) {
  const h = await ruangHak(env, akun, kode);
  if (!h || !(h.kelola || h.penilai)) return null;
  return jalan(async () => {
    const id = h.r.id, q = (sql, ...v) => env.DB.prepare(sql).bind(...v);
    const [kr, cl, pn, nl, md, lg] = await env.DB.batch([
      q("SELECT id, nama, bobot, urut, dikunci FROM acara_kriteria WHERE ruang_id = ? ORDER BY urut, id", id),
      q("SELECT id, nama, keterangan FROM acara_calon WHERE ruang_id = ? ORDER BY nama, id", id),
      q(`SELECT p.id, a.nama, (SELECT COUNT(DISTINCT n.calon_id) FROM acara_nilai n WHERE n.penilai_id = p.id) AS dinilai FROM acara_penilai p JOIN akun a ON a.id = p.akun_id WHERE p.ruang_id = ?1 AND ?2 = 1 ORDER BY p.id`, id, h.kelola ? 1 : 0),
      q("SELECT calon_id, kriteria_id, skor FROM acara_nilai WHERE penilai_id = ?", h.penilai ?? 0),
      q(`SELECT m.penilai_id, m.calon_id, m.alasan, m.waktu FROM acara_mundur m JOIN acara_penilai p ON p.id = m.penilai_id WHERE p.ruang_id = ?1 AND (?2 = 1 OR m.penilai_id = ?3)`, id, h.kelola ? 1 : 0, h.penilai ?? 0),
      q(`SELECT (SELECT COUNT(*) FROM acara_penilai WHERE ruang_id = ?1) * (SELECT COUNT(*) FROM acara_calon WHERE ruang_id = ?1) AS perlu,
        (SELECT COUNT(*) FROM acara_mundur m JOIN acara_penilai p ON p.id = m.penilai_id WHERE p.ruang_id = ?1)
        + (SELECT COUNT(*) FROM (SELECT 1 FROM acara_nilai n JOIN acara_penilai p ON p.id = n.penilai_id WHERE p.ruang_id = ?1 GROUP BY n.penilai_id, n.calon_id)) AS selesai`, id),
    ]);
    const { perlu, selesai } = lg.results[0], lengkap = perlu > 0 && selesai >= perlu;
    // rata-rata tiap kriteria dari penilai yang tidak mundur, ditimbang bobotnya; calon tanpa penilai tersisa = null
    const hasil = lengkap ? (await q(`SELECT c.id AS calon_id, (SELECT COUNT(DISTINCT n.penilai_id) FROM acara_nilai n WHERE n.calon_id = c.id) AS penilai,
      (SELECT ROUND(SUM(k.bobot * (SELECT AVG(n.skor) FROM acara_nilai n WHERE n.kriteria_id = k.id AND n.calon_id = c.id)) / 100.0, 2) FROM acara_kriteria k WHERE k.ruang_id = ?1) AS skor
      FROM acara_calon c WHERE c.ruang_id = ?1 ORDER BY skor DESC, c.nama`, id).all()).results : null;
    return { kelola: h.kelola, penilai_id: h.penilai, kriteria: kr.results.map(({ dikunci, ...k }) => k), terkunci: kr.results.some((k) => k.dikunci), bobot: kr.results.reduce((n, k) => n + k.bobot, 0),
      calon: cl.results, penilai: pn.results, nilai: nl.results, mundur: md.results, perlu, selesai, lengkap, hasil };
  });
}
/** Satu lembar: skor semua kriteria untuk satu calon, tulis sekali. null = bukan penilai ruang ini. */
export async function ruangNilaiKirim(env, akun, kode, calonId, skor) {
  const h = await ruangHak(env, akun, kode);
  if (!h?.penilai) return null;
  return jalan(async () => {
    const kr = (await env.DB.prepare("SELECT id FROM acara_kriteria WHERE ruang_id = ?").bind(h.r.id).all()).results.map((k) => k.id);
    if (!(await env.DB.prepare("SELECT 1 AS x FROM acara_calon WHERE id = ? AND ruang_id = ?").bind(calonId, h.r.id).first())) return null;
    const kunci = Object.keys(skor).map(Number);
    if (!kr.length || kunci.length !== kr.length || kr.some((k) => !kunci.includes(k))) throw salah("lembar harus memuat semua kriteria");
    // kunci utama menolak lembar kedua (409); trigger menolak bobot bukan 100 atau penilai yang sudah mundur
    await env.DB.batch([
      ...kr.map((k) => env.DB.prepare("INSERT INTO acara_nilai (kriteria_id, penilai_id, calon_id, skor) VALUES (?, ?, ?, ?)").bind(k, h.penilai, calonId, skor[k])),
      jejakAdm(env, akun, "kirim", "acara_nilai", `${kode} calon ${calonId}`, "lembar nilai"),
    ]);
    return { ok: true };
  });
}
export async function ruangNilaiMundur(env, akun, kode, calonId, alasan) {
  const h = await ruangHak(env, akun, kode);
  if (!h?.penilai) return null;
  return jalan(async () => {
    if (!(await env.DB.prepare("SELECT 1 AS x FROM acara_calon WHERE id = ? AND ruang_id = ?").bind(calonId, h.r.id).first())) return null;
    await env.DB.batch([
      env.DB.prepare("INSERT INTO acara_mundur (penilai_id, calon_id, alasan) VALUES (?, ?, ?)").bind(h.penilai, calonId, alasan),
      jejakAdm(env, akun, "kirim", "acara_mundur", `${kode} calon ${calonId}`, "mundur dari penilaian"),
    ]);
    return { ok: true };
  });
}

/* ---------- temu proyek dan pemodal (butir 76, E-69) ---------- */
// Hanya admin acara dan kedua pihak baris itu. Pihak melihat label, jadwal, jawaban, dan hasil; tidak pernah surel atau id akun pihak lain.
export async function ruangTemu(env, akun, kode) {
  const h = await ruangHak(env, akun, kode);
  if (!h || !(h.kelola || h.temu)) return null;
  return jalan(async () => {
    const baris = (await env.DB.prepare(`SELECT m.id, m.proyek, m.pemodal, m.jadwal, m.tempat, m.jawab_proyek, m.jawab_pemodal, m.catatan_proyek, m.catatan_pemodal, m.hasil,
      CASE WHEN m.proyek_akun = ?3 THEN 'proyek' WHEN m.pemodal_akun = ?3 THEN 'pemodal' END AS pihak,
      CASE WHEN ?2 = 1 THEN a.nama END AS proyek_nama, CASE WHEN ?2 = 1 THEN b.nama END AS pemodal_nama
      FROM acara_temu m LEFT JOIN akun a ON a.id = m.proyek_akun LEFT JOIN akun b ON b.id = m.pemodal_akun
      WHERE m.ruang_id = ?1 AND (?2 = 1 OR ?3 IN (m.proyek_akun, m.pemodal_akun)) ORDER BY COALESCE(m.jadwal, '9'), m.id LIMIT 1000`).bind(h.r.id, h.kelola ? 1 : 0, akun.id).all()).results;
    return { kelola: h.kelola, zona: h.r.zona, baris };
  });
}
/** Jawaban pihak atas usulan jadwal. null = bukan pihak baris itu (rute 404). */
export async function ruangTemuJawab(env, akun, kode, id, jawaban, catatan) {
  const h = await ruangHak(env, akun, kode);
  if (!h) return null;
  return jalan(async () => {
    const m = await env.DB.prepare("SELECT proyek_akun, pemodal_akun, jadwal FROM acara_temu WHERE id = ? AND ruang_id = ?").bind(id, h.r.id).first();
    const sisi = m?.proyek_akun === akun.id ? "proyek" : m?.pemodal_akun === akun.id ? "pemodal" : null;
    if (!sisi) return null;
    if (!m.jadwal) throw mk("konflik", 409, "belum ada usulan jadwal");
    await env.DB.batch([
      env.DB.prepare(`UPDATE acara_temu SET jawab_${sisi} = ?, catatan_${sisi} = ?, diubah = unixepoch() WHERE id = ?`).bind(jawaban, catatan, id),
      jejakAdm(env, akun, "kirim", "acara_temu", id, `${kode} ${sisi} ${jawaban}`),
    ]);
    return { ok: true, jawaban };
  });
}

/** Butir 12 dan 50: jadwal ruang yang terlihat akun ini (jam, zona, ruang rapat) untuk kalender. */
export async function ruangJadwal(env, akun, dari, sampai) {
  gerbangMasuk(akun);
  return jalan(async () => (await env.DB.prepare(`SELECT r.kode, r.mulai, r.selesai, r.zona, r.ruang_rapat FROM acara_ruang r
    WHERE r.status IN ('dikonfirmasi','berlangsung','selesai') AND substr(r.mulai, 1, 10) <= ?5 AND substr(COALESCE(r.selesai, r.mulai), 1, 10) >= ?4 AND ${LIHAT_RUANG} LIMIT 2000`)
    .bind(...nilaiLihat(akun), dari, sampai).all()).results);
}

/* ---------- dokumen (bahan sidang, materi, laporan, foto) ---------- */
export async function ruangDokumenBoleh(env, akun, kode) { return !!(await wajib(env, akun, kode, "kelola")); }
export async function ruangDokumenBaru(env, akun, kode, d) {
  const h = await wajib(env, akun, kode, "kelola");
  if (!h) return null;
  return jalan(async () => {
    const r = await env.DB.prepare(`INSERT INTO acara_dokumen (ruang_id, jenis, judul, akses, kunci, nama, tipe, ukuran, oleh, versi)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, (SELECT COALESCE(MAX(versi), 0) + 1 FROM acara_dokumen WHERE ruang_id = ?1 AND judul = ?3))`)
      .bind(h.r.id, d.jenis, d.judul, d.akses, d.kunci, d.nama, d.tipe, d.ukuran, akun.id).run();
    await jejakAdm(env, akun, "tambah", "acara_dokumen", r.meta.last_row_id, kode).run();
    return { id: r.meta.last_row_id };
  });
}
const dokumenDan = async (env, akun, id) => {
  const d = await env.DB.prepare("SELECT d.*, r.kode FROM acara_dokumen d JOIN acara_ruang r ON r.id = d.ruang_id WHERE d.id = ?").bind(id).first();
  const h = d && (await ruangHak(env, akun, d.kode));
  return h ? { d, h } : null;
};
export async function ruangDokumenBerkas(env, akun, id) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const x = await dokumenDan(env, akun, id);
    if (!x) return null;
    const { d, h } = x;
    if (h.panitia || d.akses === "semua") return d;
    if (d.akses !== "peserta") return null;
    const ya = ["hadir", "wakil"].includes(h.undangan?.jawaban)
      || (await tanpaTabel(() => env.DB.prepare("SELECT 1 AS x FROM event_daftar WHERE event_id = ? AND akun_id = ? AND status = 'terdaftar'").bind("ruang-" + d.kode, akun.id).first(), true));
    return ya ? d : null;
  });
}
export async function ruangDokumenHapus(env, akun, id) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const x = await dokumenDan(env, akun, id);
    if (!x) return null;
    if (!x.h.kelola) throw tolak("ruang acara: tidak berhak");
    await env.DB.batch([env.DB.prepare("DELETE FROM acara_dokumen WHERE id = ?").bind(id), jejakAdm(env, akun, "hapus", "acara_dokumen", id, x.d.kode)]);
    return { kunci: x.d.kunci };
  });
}

/* ---------- risalah (R-6) ---------- */
export async function risalahBuat(env, akun, kode, isi) {
  const h = await wajib(env, akun, kode, "kelola");
  if (!h) return null;
  return jalan(async () => {
    // indeks unik parsial menolak (409) bila masih ada draf atau yang diajukan
    const r = await env.DB.prepare("INSERT INTO acara_risalah (ruang_id, isi, oleh, revisi) VALUES (?1, ?2, ?3, (SELECT COALESCE(MAX(revisi), 0) + 1 FROM acara_risalah WHERE ruang_id = ?1))")
      .bind(h.r.id, isi, akun.id).run();
    await jejakAdm(env, akun, "tambah", "acara_risalah", r.meta.last_row_id, kode).run();
    return { id: r.meta.last_row_id };
  });
}
const risalahDan = async (env, akun, id) => {
  const x = await env.DB.prepare("SELECT s.*, r.kode FROM acara_risalah s JOIN acara_ruang r ON r.id = s.ruang_id WHERE s.id = ?").bind(id).first();
  const h = x && (await ruangHak(env, akun, x.kode));
  return { x, h };
};
export async function risalahUbah(env, akun, id, isi) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const { x, h } = await risalahDan(env, akun, id);
    if (!h) return null;
    if (!h.kelola) throw tolak("risalah: tidak berhak");
    if (x.status !== "draf") throw mk("konflik", 409, "hanya draf yang bisa disunting");
    await env.DB.batch([env.DB.prepare("UPDATE acara_risalah SET isi = ? WHERE id = ? AND status = 'draf'").bind(isi, id), jejakAdm(env, akun, "ubah", "acara_risalah", id, x.kode)]);
    return { ok: true };
  });
}
/** sidikDari: fungsi hash isi (milik rute). penanda = id akun yang ditunjuk mengesahkan. */
export async function risalahAjukan(env, akun, id, penanda, sidikDari) {
  gerbangMasuk(akun);
  return jalan(async () => {
    const { x, h } = await risalahDan(env, akun, id);
    if (!h) return null;
    if (!h.kelola) throw tolak("risalah: tidak berhak");
    if (x.status !== "draf") throw mk("konflik", 409, "sudah diajukan");
    const ids = JSON.stringify(penanda);
    if ((await env.DB.prepare("SELECT COUNT(*) AS n FROM akun WHERE status = 'aktif' AND id IN (SELECT value FROM json_each(?))").bind(ids).first("n")) !== penanda.length) throw salah("penanda tangan tidak sah");
    const sidik = await sidikDari(x.isi);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO acara_risalah_sah (risalah_id, akun_id) SELECT ?1, value FROM json_each(?2) WHERE EXISTS (SELECT 1 FROM acara_risalah WHERE id = ?1 AND status = 'draf')").bind(id, ids),
      env.DB.prepare("UPDATE acara_risalah SET status = 'diajukan', sidik = ? WHERE id = ? AND status = 'draf' AND isi = ?").bind(sidik, id, x.isi),
      jejakAdm(env, akun, "kirim", "acara_risalah", id, `${x.kode} diajukan ke ${penanda.length}`),
    ]);
    return { status: "diajukan", sidik };
  });
}
/** Putusan milik sendiri atas teks bersidik itu. Keberatan membekukan revisi ini dan membuka draf revisi berikutnya; semua setuju = sah. */
export async function risalahPutus(env, akun, id, { putusan, alasan, sidik }) {
  gerbangMasuk(akun);
  return jalan(async () => {
    if (!(await env.DB.prepare("SELECT 1 AS x FROM acara_risalah_sah WHERE risalah_id = ? AND akun_id = ?").bind(id, akun.id).first())) return null;
    const u = await env.DB.prepare(`UPDATE acara_risalah_sah SET putusan = ?3, alasan = ?4, waktu = unixepoch() WHERE risalah_id = ?1 AND akun_id = ?2 AND putusan IS NULL
      AND EXISTS (SELECT 1 FROM acara_risalah WHERE id = ?1 AND status = 'diajukan' AND sidik = ?5)`).bind(id, akun.id, putusan, alasan, sidik).run();
    if (!u.meta.changes) throw mk("konflik", 409, "sudah diputus atau teks berubah");
    await env.DB.batch(putusan === "keberatan" ? [
      env.DB.prepare("UPDATE acara_risalah SET status = 'direvisi' WHERE id = ? AND status = 'diajukan'").bind(id),
      env.DB.prepare(`INSERT INTO acara_risalah (ruang_id, isi, oleh, revisi) SELECT ruang_id, isi, oleh, revisi + 1 FROM acara_risalah s WHERE id = ?1 AND status = 'direvisi'
        AND NOT EXISTS (SELECT 1 FROM acara_risalah t WHERE t.ruang_id = s.ruang_id AND t.revisi > s.revisi)`).bind(id),
      jejakAdm(env, akun, "tinjau", "acara_risalah", id, "keberatan"),
    ] : [
      env.DB.prepare("UPDATE acara_risalah SET status = 'sah', sah_pada = unixepoch() WHERE id = ?1 AND status = 'diajukan' AND NOT EXISTS (SELECT 1 FROM acara_risalah_sah WHERE risalah_id = ?1 AND putusan IS NOT 'setuju')").bind(id),
      jejakAdm(env, akun, "tinjau", "acara_risalah", id, "setuju"),
    ]);
    return { status: await env.DB.prepare("SELECT status FROM acara_risalah WHERE id = ?").bind(id).first("status") };
  });
}

/* ---------- setoran program kerja (R-5) ---------- */
export async function ruangSetoranSimpan(env, akun, pimpin, kode, unit, status, catatan) {
  const h = await ruangHak(env, akun, kode);
  if (!h) return null;
  return jalan(async () => {
    if (!h.kelola && !(pimpin.has(unit) && status === "disetor")) throw tolak("setoran: tidak berhak");
    if (status === "disetor" && !(await env.DB.prepare("SELECT 1 AS x FROM proker WHERE unit = ? AND status <> 'batal'").bind(unit).first())) throw salah("unit belum punya program kerja");
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO acara_setoran (ruang_id, unit, status, catatan, oleh) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT (ruang_id, unit) DO UPDATE SET status = excluded.status, catatan = excluded.catatan, oleh = excluded.oleh, diubah = unixepoch()`).bind(h.r.id, unit, status, catatan, akun.id),
      jejakAdm(env, akun, "ubah", "acara_setoran", kode + " " + unit, status),
    ]);
    return { ok: true };
  });
}

/* ---------- sambungan modul acara (event.js), id 'ruang-<kode>' ---------- */
const bentukAcara = (r) => r && { slug: "ruang-" + r.kode, judul: r.nama, tanggal: r.mulai?.slice(0, 10), akhir: (r.selesai ?? r.mulai)?.slice(0, 10), jenis: "ruang" };
export async function ruangAcara(env, akun, slug) {
  const h = await ruangHak(env, akun, String(slug).slice(6));
  return bentukAcara(h?.r) ?? null;
}
// tanpa sesi: hanya judul dan tanggal, dipanggil sesudah token sertifikat cocok
export async function ruangSertifikat(env, slug) {
  return jalan(async () => bentukAcara(await env.DB.prepare("SELECT kode, nama, mulai, selesai FROM acara_ruang WHERE kode = ?").bind(String(slug).slice(6)).first()) ?? null);
}
/** Panitia pengelola mencatat hadir pada event 'ruang-<kode>' milik ruangnya sendiri (R-3). null = ruang tidak terlihat; bukan pengelola = 403. */
export async function ruangHadirCatat(env, akun, daftarId, slug) {
  const h = await wajib(env, akun, String(slug).slice(6), "kelola");
  return h ? hadirCatat(env, akun, daftarId, slug) : null;
}
export async function ruangSlugTerlihat(env, akun) {
  gerbangMasuk(akun);
  return new Set(((await tanpaTabel(async () => (await env.DB.prepare(`SELECT 'ruang-' || r.kode AS s FROM acara_ruang r WHERE ${LIHAT_RUANG}`).bind(...nilaiLihat(akun)).all()).results, true)) ?? []).map((x) => x.s));
}

/* ---------- muat massal ---------- */
// bagian 'ruang' = ruang baru (status rancangan); selain itu baris anak pada satu ruang. Ruang atau bagian tak dikenal ditolak rute.
export async function ruangMuat(env, akun, m, bagian, kode, baris) {
  gerbangAdm(akun);
  return jalan(async () => {
    const tabel = "acara_" + bagian, ruang = bagian === "ruang" ? null : await env.DB.prepare("SELECT id FROM acara_ruang WHERE kode = ?").bind(kode).first("id");
    if (bagian !== "ruang" && !ruang) return null;
    const kol = bagian === "ruang" ? ["kode", "nama", "templat", "tema", "ringkas", "mulai", "selesai", "zona", "tempat", "akses", "bagian", "pilihan", "status", "induk_id"] : RUANG_ANAK[bagian].kolom.filter((k) => baris.some((b) => b[k] !== undefined));
    // kolom yang kosong di satu baris memakai nilai bawaan skema
    const bawaan = { jawaban: "'belum'", ditahan: "0", pilihan: "'[]'", status: { ruang: "'rancangan'", pembicara: "'diusulkan'", tugas: "'belum'", mou: "'belum_dipastikan'", rekomendasi: "'usulan'", sponsor: "'prospek'", booth: "'kosong'" }[bagian], urut: "0", zona: "'WIB'", akses: "'panitia'" };
    const ambil = kol.map((k) => (k === "induk_id" ? "(SELECT p.id FROM acara_ruang p WHERE p.kode = json_extract(value, '$.induk'))" : bawaan[k] ? `COALESCE(json_extract(value, '$.${k}'), ${bawaan[k]})` : `json_extract(value, '$.${k}')`));
    const MUAT = "(SELECT MAX(id) FROM muatan WHERE jenis = 'acara-ruang' AND oleh = ?2)";
    await env.DB.batch([
      env.DB.prepare("INSERT INTO muatan (jenis, nama_berkas, sha256, jumlah, status, oleh) VALUES ('acara-ruang', ?, ?, ?, 'aktif', ?)").bind(m.nama_berkas, m.sha256, baris.length, akun.id),
      env.DB.prepare(`INSERT INTO ${tabel} (${kol.join(", ")}, muatan_id${ruang ? ", ruang_id" : ", oleh"}) SELECT ${ambil.join(", ")}, ${MUAT}, ${ruang ? "?3" : "?2"} FROM json_each(?1)`)
        .bind(...[JSON.stringify(baris), akun.id, ...(ruang ? [ruang] : [])]),
      env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?1, ?2, 'impor', 'muatan', CAST(MAX(id) AS TEXT), ?3 FROM muatan WHERE jenis = 'acara-ruang' AND oleh = ?1`)
        .bind(akun.id, akun.peran, JSON.stringify({ ringkas: `muat ${bagian}: ${baris.length} baris` })),
    ]);
    return env.DB.prepare("SELECT MAX(id) AS id FROM muatan WHERE jenis = 'acara-ruang' AND oleh = ?").bind(akun.id).first("id");
  });
}
export async function ruangKodeAda(env, akun) {
  gerbangAdm(akun);
  return jalan(async () => (await env.DB.prepare("SELECT kode FROM acara_ruang").all()).results.map((r) => r.kode));
}
/** Daftar hapus untuk muatanUnitBatal: anak dulu; ruang hanya yang masih kosong dan belum ada pendaftarnya. */
export const RUANG_MUAT_HAPUS = [
  ...["sesi", "pembicara", "undangan", "tugas", "mou", "rekomendasi", "sponsor", "booth"].map((b) => ["acara_" + b]),
  ["acara_ruang", "AND " + ["sesi", "pembicara", "undangan", "tim", "mou", "sponsor", "risalah", "dokumen", "kriteria", "calon", "penilai", "temu"].map((b) => `NOT EXISTS (SELECT 1 FROM acara_${b} x WHERE x.ruang_id = acara_ruang.id)`).join(" AND ")
    + " AND NOT EXISTS (SELECT 1 FROM event_daftar d WHERE d.event_id = 'ruang-' || acara_ruang.kode)"],
];
