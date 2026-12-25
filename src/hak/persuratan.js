// src/hak/persuratan.js: satu-satunya pintu D1 persuratan (0080). Rute di src/persuratan.js.
// P-5: surat dan disposisi untuk admin dan super. Pengurus hanya disposisi miliknya dan dokumen berakses pengurus; Rahasia hanya admin, super, dan penerima disposisi.
// Tiap tulisan satu batch (= satu transaksi) dengan jejak; isi surat, perihal, dan nama tidak pernah masuk jejak.
import { HALAMAN_ADM, gerbangAdm, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";

const PEMBACA = ["pengurus", "admin", "super"];
const adm = (akun) => akun?.peran === "admin" || akun?.peran === "super";
const gerbangBaca = (akun) => gerbangAdm(akun, PEMBACA);
const jalan = (fn) => tanpaTabel(async () => { try { return await fn(); } catch (e) { throw terjemah(e); } });
// Jejak hanya bila pernyataan sebelumnya mengubah baris. id null = baris yang baru disisipkan.
const jejak = (env, akun, aksi, tabel, id, ringkas) => env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, ${id == null ? "CAST(last_insert_rowid() AS TEXT)" : "?"}, ? WHERE changes() > 0`)
  .bind(...[akun.id, akun.peran, aksi, tabel, id == null ? undefined : String(id), JSON.stringify({ ringkas })].filter((x) => x !== undefined));

/* Syarat lihat (dipakai daftar, rincian, arsip, unduh). ?1 = 1 bila admin, ?2 = id akun. */
const LIHAT_K = "(?1 = 1 OR (k.akses = 'pengurus' AND k.sifat <> 'rahasia' AND k.nomor IS NOT NULL))";
const LIHAT_M = "(?1 = 1 OR (m.akses = 'pengurus' AND m.sifat <> 'rahasia') OR EXISTS (SELECT 1 FROM srt_disposisi x WHERE x.masuk_id = m.id AND x.kepada_akun = ?2))";
const LIHAT_D = "(?1 = 1 OR d.kepada_akun = ?2)";
const lihat = (akun) => [adm(akun) ? 1 : 0, akun.id];

const KELUAR = "k.id, k.deret, k.jenis, k.nomor, k.urut, k.tahun, k.tanggal, k.perihal, k.kepada, k.tembusan, k.isi, k.teks, k.templat, k.penanda, k.sifat, k.akses, k.acara, k.unit, k.status, k.perlu_jawab, k.batas_jawab, k.jawaban_id, k.asal, k.muatan_id, k.versi, k.alasan_batal, k.pembuat, k.penyunting, k.pemeriksa, k.diperiksa_pada, k.bernomor_pada, k.tgl_kirim, k.cara_kirim, k.dijawab_pada, k.dibatalkan_pada, k.dibuat, k.diubah";
const MASUK = "m.id, m.agenda, m.pengirim, m.nomor, m.tanggal, m.diterima, m.perihal, m.jenis, m.sifat, m.ringkas, m.perlu_jawab, m.batas_jawab, m.status, m.balasan_id, m.hasil, m.akses, m.muatan_id, m.dibuat, m.diubah";
const DISP = "d.id, d.masuk_id, d.nomor, d.kepada_akun, d.kepada_nama, d.isi, d.batas, d.status, d.hasil, d.waktu, d.diubah";
const uraiK = (r) => r && { ...r, kepada: JSON.parse(r.kepada), tembusan: JSON.parse(r.tembusan), isi: JSON.parse(r.isi), penanda: JSON.parse(r.penanda) };
const berkasDari = (env, induk, id) => env.DB.prepare("SELECT id, nama, tipe, ukuran, label, versi, waktu FROM srt_berkas WHERE induk = ? AND induk_id = ? ORDER BY id").bind(induk, id);
const hal1 = (v) => Math.min(Math.max(parseInt(v, 10) || 1, 1), 10000);
const halaman = async (env, { kolom, dari, w, b, urut, hal }) => {
  const di = `${dari} WHERE ${w.join(" AND ")}`;
  const [r, c] = await env.DB.batch([
    env.DB.prepare(`SELECT ${kolom} ${di} ORDER BY ${urut} LIMIT ${HALAMAN_ADM} OFFSET ${(hal1(hal) - 1) * HALAMAN_ADM}`).bind(...b),
    env.DB.prepare(`SELECT COUNT(*) AS n ${di}`).bind(...b),
  ]);
  return { baris: r.results, total: c.results[0].n, hal: hal1(hal), per: HALAMAN_ADM };
};
// Saringan bernomor: tiap syarat memakai "?" bernomor sesudah ?1 dan ?2.
const saring = (awal, b) => {
  const w = [...awal];
  return { w, b, tambah: (sql, v) => { b.push(v); w.push(sql.replaceAll("?", "?" + b.length)); } };
};

/* ---------- ringkas dan deret ---------- */
export async function surRingkas(env, akun) {
  gerbangBaca(akun);
  return jalan(async () => {
    const disposisi = (await env.DB.prepare("SELECT COUNT(*) AS n FROM srt_disposisi WHERE kepada_akun = ? AND status <> 'selesai'").bind(akun.id).first()).n;
    if (!adm(akun)) return { peran: "pengurus", disposisi };
    const [d, n, p, a] = await env.DB.batch([
      env.DB.prepare("SELECT kode, nama, pola, lebar FROM srt_deret WHERE aktif = 1 ORDER BY kode"),
      env.DB.prepare("SELECT kode, tahun, terakhir FROM srt_nomor ORDER BY tahun DESC, kode"),
      env.DB.prepare("SELECT id, nama, peran FROM akun WHERE status = 'aktif' AND peran IN ('pengurus','admin','super') ORDER BY nama, id"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM akun WHERE status = 'aktif' AND peran IN ('admin','super')"),
    ]);
    return { peran: "admin", disposisi, deret: d.results, nomor: n.results, penerima: p.results, satu_admin: a.results[0].n <= 1 };
  });
}
// Nomor deret: super mengisi nomor awal, dan sesudahnya hanya boleh menaikkannya (trigger srt_nomor_maju juga menjaga tidak mundur).
export async function surDeretAwal(env, akun, kode, tahun, terakhir) {
  gerbangAdm(akun, ["super"]);
  return jalan(async () => {
    if (!(await env.DB.prepare("SELECT 1 AS x FROM srt_deret WHERE kode = ?").bind(kode).first())) return null;
    const [r] = await env.DB.batch([
      env.DB.prepare("INSERT INTO srt_nomor (kode, tahun, terakhir) VALUES (?, ?, ?) ON CONFLICT (kode, tahun) DO UPDATE SET terakhir = excluded.terakhir WHERE excluded.terakhir > srt_nomor.terakhir").bind(kode, tahun, terakhir),
      jejak(env, akun, "tambah", "srt_nomor", `${kode}-${tahun}`, `nomor awal ${terakhir}`),
    ]);
    return r.meta.changes > 0;
  });
}

/* ---------- surat keluar ---------- */
export async function surKeluarAmbil(env, akun, id) {
  gerbangBaca(akun);
  return jalan(async () => {
    const r = await env.DB.prepare(`SELECT ${KELUAR}, p.nama AS pembuat_nama, q.nama AS pemeriksa_nama FROM srt_keluar k LEFT JOIN akun p ON p.id = k.pembuat LEFT JOIN akun q ON q.id = k.pemeriksa WHERE k.id = ?3 AND ${LIHAT_K}`).bind(...lihat(akun), id).first();
    return r ? { ...uraiK(r), berkas: (await berkasDari(env, "keluar", id).all()).results } : null;
  });
}
export async function surKeluarDaftar(env, akun, { status, jenis, cari, hal } = {}) {
  gerbangBaca(akun);
  return jalan(async () => {
    const s = saring([LIHAT_K, "?2 = ?2"], lihat(akun));
    if (status) s.tambah("k.status = ?", status);
    if (jenis) s.tambah("k.jenis = ?", jenis);
    if (cari) s.tambah("instr(lower(COALESCE(k.nomor, '') || ' ' || k.perihal || ' ' || k.kepada), lower(?)) > 0", cari);
    const r = await halaman(env, { kolom: "k.id, k.jenis, k.deret, k.nomor, k.tanggal, k.perihal, k.kepada, k.sifat, k.akses, k.status, k.asal, k.versi, k.perlu_jawab, k.batas_jawab", dari: "FROM srt_keluar k", ...s, urut: "k.id DESC", hal });
    r.baris = r.baris.map((x) => ({ ...x, kepada: JSON.parse(x.kepada) }));
    return r;
  });
}
// d sudah divalidasi rute. id null = draf baru; ubah hanya draf/diperiksa dan kembali menjadi draf.
export async function surKeluarSimpan(env, akun, id, d, versi) {
  gerbangAdm(akun);
  const kol = ["deret", "jenis", "tanggal", "perihal", "kepada", "tembusan", "isi", "teks", "templat", "penanda", "sifat", "akses", "acara", "unit", "perlu_jawab", "batas_jawab"];
  const nilai = kol.map((k) => (["kepada", "tembusan", "isi", "penanda"].includes(k) ? JSON.stringify(d[k]) : d[k] ?? null));
  return jalan(async () => {
    const [r] = await env.DB.batch([
      id == null
        ? env.DB.prepare(`INSERT INTO srt_keluar (${kol.join(", ")}, pembuat, penyunting) VALUES (${kol.map(() => "?").join(", ")}, ?, ?)`).bind(...nilai, akun.id, akun.id)
        : env.DB.prepare(`UPDATE srt_keluar SET ${kol.map((k) => k + " = ?").join(", ")}, status = 'draf', pemeriksa = NULL, diperiksa_pada = NULL, penyunting = ?, versi = versi + 1, diubah = unixepoch()
            WHERE id = ? AND versi = ? AND status IN ('draf','diperiksa')`).bind(...nilai, akun.id, id, versi),
      jejak(env, akun, id == null ? "tambah" : "ubah", "srt_keluar", id, "draf surat"),
    ]);
    return r.meta.changes ? { id: id ?? r.meta.last_row_id, versi: id == null ? 1 : versi + 1 } : null;
  });
}
// Semua perpindahan status memakai versi: false = status atau versi sudah berubah.
const pindah = (env, akun, id, versi, { set, b = [], syarat, sb = [], aksi = "ubah", ringkas }) => jalan(async () => {
  const [r] = await env.DB.batch([
    env.DB.prepare(`UPDATE srt_keluar SET ${set}, versi = versi + 1 WHERE id = ? AND versi = ? AND ${syarat}`).bind(...b, id, versi, ...sb),
    jejak(env, akun, aksi, "srt_keluar", id, ringkas),
  ]);
  return r.meta.changes > 0;
});
// Pembuat dan penulis isi terakhir tidak memeriksa sendiri, kecuali admin aktif hanya satu.
export async function surPeriksa(env, akun, id, versi) {
  gerbangAdm(akun);
  return pindah(env, akun, id, versi, {
    set: "status = 'diperiksa', pemeriksa = ?, diperiksa_pada = unixepoch()", b: [akun.id],
    syarat: "status = 'draf' AND ((pembuat <> ? AND penyunting <> ?) OR (SELECT COUNT(*) FROM akun WHERE status = 'aktif' AND peran IN ('admin','super')) <= 1)", sb: [akun.id, akun.id],
    aksi: "tinjau", ringkas: "diperiksa",
  });
}
export async function surKembalikan(env, akun, id, versi) {
  gerbangAdm(akun);
  return pindah(env, akun, id, versi, { set: "status = 'draf', pemeriksa = NULL, diperiksa_pada = NULL", syarat: "status = 'diperiksa'", aksi: "tinjau", ringkas: "dikembalikan ke draf" });
}
// Nomor diambil dan dipasang dalam SATU batch: pencacah hanya naik bila surat ini benar-benar masih diperiksa pada versi itu,
// jadi dua permintaan bersamaan tidak bisa menghabiskan atau menggandakan nomor. Bentrok dengan nomor arsip lama menggagalkan seluruh batch.
export async function surNomori(env, akun, id, versi, { tanggal, romawi }) {
  gerbangAdm(akun);
  const tahun = Number(tanggal.slice(0, 4));
  return jalan(async () => {
    const [, r] = await env.DB.batch([
      env.DB.prepare(`INSERT INTO srt_nomor (kode, tahun, terakhir) SELECT deret, ?, 1 FROM srt_keluar WHERE id = ? AND versi = ? AND status = 'diperiksa'
        ON CONFLICT (kode, tahun) DO UPDATE SET terakhir = terakhir + 1`).bind(tahun, id, versi),
      env.DB.prepare(`UPDATE srt_keluar SET urut = n.terakhir, tahun = n.tahun, tanggal = ?, status = 'bernomor', bernomor_pada = unixepoch(), versi = versi + 1,
          nomor = replace(replace(replace(d.pola, '{urut}', printf('%0*d', d.lebar, n.terakhir)), '{romawi}', ?), '{tahun}', CAST(n.tahun AS TEXT))
        FROM srt_deret d, srt_nomor n WHERE d.kode = srt_keluar.deret AND n.kode = d.kode AND n.tahun = ? AND srt_keluar.id = ? AND srt_keluar.versi = ? AND srt_keluar.status = 'diperiksa'`)
        .bind(tanggal, romawi, tahun, id, versi),
      jejak(env, akun, "tinjau", "srt_keluar", id, "diberi nomor"),
    ]);
    return r.meta.changes ? (await env.DB.prepare("SELECT nomor, tanggal FROM srt_keluar WHERE id = ?").bind(id).first()) : null;
  });
}
export async function surKirim(env, akun, id, versi, { tgl_kirim, cara_kirim }) {
  gerbangAdm(akun);
  return pindah(env, akun, id, versi, { set: "status = 'terkirim', tgl_kirim = ?, cara_kirim = ?", b: [tgl_kirim, cara_kirim], syarat: "status = 'bernomor' AND tanggal <= ?", sb: [tgl_kirim], aksi: "kirim", ringkas: "terkirim" });
}
export async function surDijawab(env, akun, id, versi, jawabanId) {
  gerbangAdm(akun);
  const ok = await pindah(env, akun, id, versi, {
    set: "status = 'dijawab', jawaban_id = ?, dijawab_pada = unixepoch()", b: [jawabanId],
    syarat: "status = 'terkirim' AND EXISTS (SELECT 1 FROM srt_masuk WHERE id = ?)", sb: [jawabanId], ringkas: "dijawab",
  });
  if (ok) await jalan(() => env.DB.prepare("UPDATE srt_masuk SET diubah = unixepoch() WHERE id = ?").bind(jawabanId).run());
  return ok;
}
export async function surBatal(env, akun, id, versi, alasan) {
  gerbangAdm(akun);
  return pindah(env, akun, id, versi, { set: "status = 'batal', alasan_batal = ?, dibatalkan_pada = unixepoch()", b: [alasan], syarat: "status <> 'batal'", aksi: "cabut", ringkas: "dibatalkan" });
}

/* ---------- surat masuk dan disposisi ---------- */
export async function surMasukAmbil(env, akun, id) {
  gerbangBaca(akun);
  return jalan(async () => {
    const m = await env.DB.prepare(`SELECT ${MASUK} FROM srt_masuk m WHERE m.id = ?3 AND ${LIHAT_M}`).bind(...lihat(akun), id).first();
    if (!m) return null;
    const [d, b] = await env.DB.batch([
      env.DB.prepare(`SELECT ${DISP} FROM srt_disposisi d WHERE d.masuk_id = ?3 AND ${LIHAT_D} ORDER BY d.id`).bind(...lihat(akun), id),
      berkasDari(env, "masuk", id),
    ]);
    return { ...m, disposisi: d.results, berkas: b.results };
  });
}
export async function surMasukDaftar(env, akun, { status, cari, hal } = {}) {
  gerbangBaca(akun);
  return jalan(async () => {
    const s = saring([LIHAT_M, "?1 = ?1"], lihat(akun));
    if (status) s.tambah("m.status = ?", status);
    if (cari) s.tambah("instr(lower(COALESCE(m.nomor, '') || ' ' || m.perihal || ' ' || m.pengirim || ' ' || COALESCE(m.agenda, '')), lower(?)) > 0", cari);
    return halaman(env, { kolom: "m.id, m.agenda, m.pengirim, m.nomor, m.tanggal, m.diterima, m.perihal, m.jenis, m.sifat, m.akses, m.status, m.perlu_jawab, m.batas_jawab", dari: "FROM srt_masuk m", ...s, urut: "m.diterima DESC, m.id DESC", hal });
  });
}
const KOL_MASUK = ["pengirim", "nomor", "tanggal", "diterima", "perihal", "jenis", "sifat", "ringkas", "perlu_jawab", "batas_jawab", "akses"];
// Agenda diberi server (deret AGD, tahun diterima), satu batch dengan barisnya.
export async function surMasukSimpan(env, akun, id, d) {
  gerbangAdm(akun);
  const nilai = KOL_MASUK.map((k) => d[k] ?? null), tahun = Number(d.diterima.slice(0, 4));
  return jalan(async () => {
    if (id != null) {
      const [r] = await env.DB.batch([
        env.DB.prepare(`UPDATE srt_masuk SET ${KOL_MASUK.map((k) => k + " = ?").join(", ")}, diubah = unixepoch() WHERE id = ? AND status <> 'selesai'`).bind(...nilai, id),
        jejak(env, akun, "ubah", "srt_masuk", id, "surat masuk"),
      ]);
      return r.meta.changes ? { id } : null;
    }
    const [, r] = await env.DB.batch([
      env.DB.prepare("INSERT INTO srt_nomor (kode, tahun, terakhir) VALUES ('AGD', ?, 1) ON CONFLICT (kode, tahun) DO UPDATE SET terakhir = terakhir + 1").bind(tahun),
      env.DB.prepare(`INSERT INTO srt_masuk (${KOL_MASUK.join(", ")}, pembuat, agenda) SELECT ${KOL_MASUK.map(() => "?").join(", ")}, ?,
          replace(replace(d.pola, '{urut}', printf('%0*d', d.lebar, n.terakhir)), '{tahun}', CAST(n.tahun AS TEXT)) FROM srt_deret d JOIN srt_nomor n ON n.kode = d.kode WHERE d.kode = 'AGD' AND n.tahun = ?`)
        .bind(...nilai, akun.id, tahun),
      jejak(env, akun, "tambah", "srt_masuk", null, "surat masuk"),
    ]);
    return { id: r.meta.last_row_id };
  });
}
// Bila perlu dijawab, balasan wajib surat keluar yang sudah bernomor.
export async function surMasukSelesai(env, akun, id, { hasil, balasan_id }) {
  gerbangAdm(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE srt_masuk SET status = 'selesai', hasil = ?1, balasan_id = ?2, diubah = unixepoch() WHERE id = ?3 AND status <> 'selesai'
        AND (?2 IS NULL OR EXISTS (SELECT 1 FROM srt_keluar WHERE id = ?2 AND status IN ('bernomor','terkirim','dijawab'))) AND (perlu_jawab = 0 OR ?2 IS NOT NULL)`).bind(hasil, balasan_id, id),
      jejak(env, akun, "tinjau", "srt_masuk", id, "selesai"),
      env.DB.prepare("UPDATE srt_keluar SET diubah = unixepoch() WHERE id = ? AND asal = 'lama' AND changes() > 0").bind(balasan_id),
    ]);
    return r.meta.changes > 0;
  });
}
// Penerima berupa akun (pengurus, admin, super aktif) atau nama. null = surat tidak ada/selesai, atau akun tidak sah.
export async function surDisposisiBuat(env, akun, masukId, { kepada_akun, kepada_nama, isi, batas }, tanggal) {
  gerbangAdm(akun);
  const tahun = Number(tanggal.slice(0, 4));
  const SYARAT = "EXISTS (SELECT 1 FROM srt_masuk WHERE id = ?1 AND status <> 'selesai') AND (?2 IS NULL OR EXISTS (SELECT 1 FROM akun WHERE id = ?2 AND status = 'aktif' AND peran IN ('pengurus','admin','super')))";
  return jalan(async () => {
    const [, r] = await env.DB.batch([
      env.DB.prepare(`INSERT INTO srt_nomor (kode, tahun, terakhir) SELECT 'DISP', ?3, 1 WHERE ${SYARAT} ON CONFLICT (kode, tahun) DO UPDATE SET terakhir = terakhir + 1`).bind(masukId, kepada_akun, tahun),
      env.DB.prepare(`INSERT INTO srt_disposisi (masuk_id, kepada_akun, kepada_nama, isi, batas, oleh, nomor)
          SELECT ?1, ?2, COALESCE((SELECT nama FROM akun WHERE id = ?2), ?4), ?5, ?6, ?7, replace(replace(d.pola, '{urut}', printf('%0*d', d.lebar, n.terakhir)), '{tahun}', CAST(n.tahun AS TEXT))
          FROM srt_deret d JOIN srt_nomor n ON n.kode = d.kode WHERE d.kode = 'DISP' AND n.tahun = ?3 AND ${SYARAT}`).bind(masukId, kepada_akun, tahun, kepada_nama, isi, batas, akun.id),
      jejak(env, akun, "tambah", "srt_disposisi", null, "disposisi surat masuk " + masukId),
      env.DB.prepare("UPDATE srt_masuk SET status = 'didisposisi', diubah = unixepoch() WHERE id = ? AND status <> 'selesai' AND changes() > 0").bind(masukId),
    ]);
    return r.meta.changes ? env.DB.prepare(`SELECT ${DISP} FROM srt_disposisi d WHERE d.id = ?`).bind(r.meta.last_row_id).first() : null;
  });
}
export async function surDisposisiSaya(env, akun, { status, hal } = {}) {
  gerbangBaca(akun);
  return jalan(async () => {
    const s = saring(["d.kepada_akun = ?1"], [akun.id]);
    if (status) s.tambah("d.status = ?", status);
    return halaman(env, { kolom: `${DISP}, m.perihal, m.pengirim, m.sifat`, dari: "FROM srt_disposisi d JOIN srt_masuk m ON m.id = d.masuk_id", ...s, urut: "d.status = 'selesai', d.id DESC", hal });
  });
}
// Penerima atau admin; maju saja (baru, dikerjakan, selesai).
export async function surDisposisiUbah(env, akun, id, { status, hasil }) {
  gerbangBaca(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE srt_disposisi SET status = ?1, hasil = COALESCE(?2, hasil), diubah = unixepoch() WHERE id = ?3 AND status <> 'selesai' AND (?4 = 1 OR kepada_akun = ?5)").bind(status, hasil, id, ...lihat(akun)),
      jejak(env, akun, "ubah", "srt_disposisi", id, "status " + status),
    ]);
    return r.meta.changes > 0;
  });
}

/* ---------- berkas ---------- */
export async function surIndukAda(env, akun, induk, id) {
  gerbangAdm(akun);
  return jalan(async () => !!(await env.DB.prepare(`SELECT 1 AS x FROM srt_${induk === "masuk" ? "masuk" : "keluar"} WHERE id = ?`).bind(id).first()));
}
export async function surBerkasPasang(env, akun, induk, id, b) {
  gerbangAdm(akun);
  return jalan(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare(`INSERT INTO srt_berkas (induk, induk_id, kunci, nama, tipe, ukuran, sha256, label, versi, oleh)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, (SELECT COUNT(*) + 1 FROM srt_berkas WHERE induk = ?1 AND induk_id = ?2 AND label = ?8), ?9)`).bind(induk, id, b.kunci, b.nama, b.tipe, b.ukuran, b.sha256, b.label, akun.id),
      jejak(env, akun, "tambah", "srt_berkas", null, `berkas ${induk} ${id}`),
      env.DB.prepare(`UPDATE srt_${induk === "masuk" ? "masuk" : "keluar"} SET diubah = unixepoch() WHERE id = ?`).bind(id),
    ]);
    return r.meta.last_row_id;
  });
}
// Berkas mengikuti hak lihat induknya. null = tidak ada atau tidak boleh (dibalas sama).
export async function surBerkasAmbil(env, akun, id) {
  gerbangBaca(akun);
  return jalan(() => env.DB.prepare(`SELECT b.kunci, b.nama, b.tipe FROM srt_berkas b WHERE b.id = ?3 AND (
      (b.induk = 'keluar' AND EXISTS (SELECT 1 FROM srt_keluar k WHERE k.id = b.induk_id AND ${LIHAT_K}))
      OR (b.induk = 'masuk' AND EXISTS (SELECT 1 FROM srt_masuk m WHERE m.id = b.induk_id AND ${LIHAT_M})))`).bind(...lihat(akun), id).first());
}

/* ---------- templat salinan ---------- */
export async function surTemplatDaftar(env, akun) {
  gerbangAdm(akun);
  return jalan(async () => (await env.DB.prepare("SELECT kode, jenis, judul, isi, medan, versi, status, dibuat FROM srt_templat t WHERE versi = (SELECT MAX(versi) FROM srt_templat WHERE kode = t.kode) ORDER BY kode").all()).results.map((r) => ({ ...r, medan: JSON.parse(r.medan) })));
}
export async function surTemplatVersi(env, akun, kode, versi) {
  gerbangAdm(akun);
  return jalan(async () => {
    const r = await env.DB.prepare("SELECT kode, jenis, judul, isi, medan, versi FROM srt_templat WHERE kode = ? AND versi = ?").bind(kode, versi).first();
    return r && { ...r, medan: JSON.parse(r.medan) };
  });
}
export async function surTemplatSimpan(env, akun, d) {
  gerbangAdm(akun);
  return jalan(async () => {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO srt_templat (kode, jenis, judul, isi, medan, status, oleh, versi) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, (SELECT COALESCE(MAX(versi), 0) + 1 FROM srt_templat WHERE kode = ?1))")
        .bind(d.kode, d.jenis, d.judul, d.isi, JSON.stringify(d.medan), d.status, akun.id),
      jejak(env, akun, "tambah", "srt_templat", null, "templat " + d.kode),
    ]);
    return (await env.DB.prepare("SELECT MAX(versi) AS v FROM srt_templat WHERE kode = ?").bind(d.kode).first()).v;
  });
}

/* ---------- arsip ---------- */
const ARSIP = (risalah) => `WITH a AS (
  SELECT 'keluar' AS sumber, k.id, NULL AS induk, k.jenis, k.nomor, k.tanggal, k.perihal, (SELECT group_concat(value, '; ') FROM json_each(k.kepada)) AS pihak, k.status, k.sifat, k.akses, k.asal
    FROM srt_keluar k WHERE k.nomor IS NOT NULL AND ${LIHAT_K}
  UNION ALL SELECT 'masuk', m.id, NULL, 'surat', m.nomor, m.diterima, m.perihal, m.pengirim, m.status, m.sifat, m.akses, CASE WHEN m.muatan_id IS NULL THEN 'sistem' ELSE 'lama' END
    FROM srt_masuk m WHERE ${LIHAT_M}
  UNION ALL SELECT 'disposisi', d.id, d.masuk_id, 'disposisi', d.nomor, date(d.waktu, 'unixepoch', '+7 hours'), m.perihal, d.kepada_nama, d.status, m.sifat, m.akses, 'sistem'
    FROM srt_disposisi d JOIN srt_masuk m ON m.id = d.masuk_id WHERE ${LIHAT_D}
  UNION ALL SELECT 'notulen', r.id, r.pokja_id, 'notulen', NULL, r.tanggal, 'Notulen ' || p.nama, p.nama, 'sah', 'biasa', 'admin', 'sistem'
    FROM pokja_rapat r JOIN pokja p ON p.id = r.pokja_id WHERE ?1 = 1 AND r.sah_pada IS NOT NULL${risalah ? `
  UNION ALL SELECT 'notulen', s.id, NULL, 'notulen', NULL, date(s.sah_pada, 'unixepoch', '+7 hours'), 'Risalah ' || x.nama || ' (revisi ' || s.revisi || ')', x.nama, 'sah', 'biasa', 'admin', 'sistem'
    FROM acara_risalah s JOIN acara_ruang x ON x.id = s.ruang_id WHERE ?1 = 1 AND s.status = 'sah'` : ""}
)`;
const KOL_ARSIP = "sumber, id, induk, jenis, nomor, tanggal, perihal, pihak, status, sifat, akses, asal";
const URUT_ARSIP = "tanggal DESC, sumber, id DESC";
export const ARSIP_MAKS_CSV = 5000;
export async function surArsip(env, akun, { cari, sumber, jenis, status, tahun, dari, sampai, hal } = {}, { csv = false } = {}) {
  gerbangBaca(akun);
  return jalan(async () => {
    // 0084 belum diterapkan: arsip surat tetap jalan tanpa risalah acara
    const arsip = ARSIP(!!(await env.DB.prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'acara_risalah'").first()));
    const s = saring(["?1 = ?1 AND ?2 = ?2"], lihat(akun));
    if (cari) s.tambah("instr(lower(COALESCE(nomor, '') || ' ' || perihal || ' ' || COALESCE(pihak, '')), lower(?)) > 0", cari);
    if (sumber) s.tambah("sumber = ?", sumber);
    if (jenis) s.tambah("jenis = ?", jenis);
    if (status) s.tambah("status = ?", status);
    if (tahun) s.tambah("substr(tanggal, 1, 4) = ?", tahun);
    if (dari) s.tambah("tanggal >= ?", dari);
    if (sampai) s.tambah("tanggal <= ?", sampai);
    if (!csv) {
      const di = `FROM a WHERE ${s.w.join(" AND ")}`;
      const [r, c] = await env.DB.batch([
        env.DB.prepare(`${arsip} SELECT ${KOL_ARSIP} ${di} ORDER BY ${URUT_ARSIP} LIMIT ${HALAMAN_ADM} OFFSET ${(hal1(hal) - 1) * HALAMAN_ADM}`).bind(...s.b),
        env.DB.prepare(`${arsip} SELECT COUNT(*) AS n ${di}`).bind(...s.b),
      ]);
      return { baris: r.results, total: c.results[0].n, hal: hal1(hal), per: HALAMAN_ADM };
    }
    const r = await env.DB.prepare(`${arsip} SELECT ${KOL_ARSIP} FROM a WHERE ${s.w.join(" AND ")} ORDER BY ${URUT_ARSIP} LIMIT ${ARSIP_MAKS_CSV}`).bind(...s.b).all();
    await env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tinjau', 'srt_arsip', 'csv', ?)").bind(akun.id, akun.peran, JSON.stringify({ ringkas: `unduh arsip, ${r.results.length} baris` })).run();
    return { baris: r.results };
  });
}

/* ---------- muat massal surat lama (P-4): tidak memakan deret ---------- */
export async function surNomorAda(env, akun, daftar) {
  gerbangAdm(akun);
  return jalan(async () => new Set((await env.DB.prepare("SELECT nomor FROM srt_keluar WHERE nomor IN (SELECT value FROM json_each(?))").bind(JSON.stringify(daftar)).all()).results.map((r) => r.nomor)));
}
export async function surMuat(env, akun, m, keluar, masuk) {
  gerbangAdm(akun);
  const MUAT = "(SELECT MAX(id) FROM muatan WHERE jenis = 'surat' AND oleh = ?2)";
  const ambil = (kol) => kol.map((k) => `json_extract(value, '$.${k}')`).join(", ");
  const kk = ["jenis", "nomor", "tanggal", "perihal", "kepada", "sifat", "akses", "acara"];
  const km = ["pengirim", "nomor", "tanggal", "diterima", "perihal", "jenis", "sifat", "ringkas", "akses", "hasil"];
  return jalan(async () => {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO muatan (jenis, nama_berkas, sha256, jumlah, oleh) VALUES ('surat', ?, ?, ?, ?)").bind(m.nama_berkas, m.sha256, keluar.length + masuk.length, akun.id),
      env.DB.prepare(`INSERT INTO srt_keluar (${kk.join(", ")}, asal, status, muatan_id, pembuat, penyunting) SELECT ${ambil(kk)}, 'lama', 'terkirim', ${MUAT}, ?2, ?2 FROM json_each(?1)`).bind(JSON.stringify(keluar), akun.id),
      env.DB.prepare(`INSERT INTO srt_masuk (${km.join(", ")}, status, muatan_id, pembuat) SELECT ${ambil(km)}, 'selesai', ${MUAT}, ?2 FROM json_each(?1)`).bind(JSON.stringify(masuk), akun.id),
      env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?1, ?2, 'impor', 'muatan', CAST(MAX(id) AS TEXT), ?3 FROM muatan WHERE jenis = 'surat' AND oleh = ?1`)
        .bind(akun.id, akun.peran, JSON.stringify({ ringkas: `muat surat lama, ${keluar.length + masuk.length} baris` })),
    ]);
    return (await env.DB.prepare("SELECT MAX(id) AS id FROM muatan WHERE jenis = 'surat' AND oleh = ?").bind(akun.id).first()).id;
  });
}
export async function surMuatDaftar(env, akun) {
  gerbangAdm(akun);
  return jalan(async () => (await env.DB.prepare("SELECT m.id, m.nama_berkas, m.jumlah, m.status, m.dibuat, m.dibatalkan, a.nama AS oleh_nama FROM muatan m LEFT JOIN akun a ON a.id = m.oleh WHERE m.jenis = 'surat' ORDER BY m.id DESC LIMIT 100").all()).results);
}
// Hanya baris yang belum disentuh sejak dimuat (tanpa ubahan, berkas, disposisi, atau tautan) yang dihapus.
export async function surMuatBatal(env, akun, id) {
  gerbangAdm(akun);
  return jalan(async () => {
    const m = await env.DB.prepare("SELECT status, jumlah FROM muatan WHERE id = ? AND jenis = 'surat'").bind(id).first();
    if (!m) throw mk("tidak_ditemukan", 404, "muatan tidak ada");
    if (m.status !== "aktif") throw mk("konflik", 409, "muatan sudah dibatalkan");
    await env.DB.batch([
      env.DB.prepare("DELETE FROM srt_keluar WHERE muatan_id = ?1 AND asal = 'lama' AND diubah IS NULL AND status = 'terkirim' AND NOT EXISTS (SELECT 1 FROM sk_orang o WHERE o.sk_id = srt_keluar.id)").bind(id),
      env.DB.prepare("DELETE FROM srt_masuk WHERE muatan_id = ?1 AND diubah IS NULL AND NOT EXISTS (SELECT 1 FROM srt_keluar k WHERE k.jawaban_id = srt_masuk.id)").bind(id),
      env.DB.prepare("UPDATE muatan SET status = 'dibatalkan', dibatalkan = unixepoch() WHERE id = ?").bind(id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'cabut', 'muatan', ?, ?)").bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "batalkan muatan surat" })),
    ]);
    const sisa = (await env.DB.prepare("SELECT (SELECT COUNT(*) FROM srt_keluar WHERE muatan_id = ?1) + (SELECT COUNT(*) FROM srt_masuk WHERE muatan_id = ?1) AS n").bind(id).first()).n;
    return { dibatalkan: m.jumlah - sisa, dipertahankan: sisa };
  });
}
