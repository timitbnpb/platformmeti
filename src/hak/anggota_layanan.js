// src/hak/anggota_layanan.js: tagihan iuran, teguran, hak suara, manfaat mitra, peran anggota, calon pengurus dan SK (0081). Modul lain hanya mengimpor ../hak.js.
import { ADM_HAK, gerbangAdm, gerbangMasuk, jejakAdm, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { buktiMenungguSql, kategoriSql, PANJANG_SQL, sudahBayarSql, TAHUN_INI_SQL } from "./iuran.js";

/* ---------- hak suara (AD/ART menurut naskah) ----------
   Hilang hanya bila ada teguran pertama yang sah (sesudah 30 Juni tahun berikutnya) untuk tahun yang iurannya belum lunas. x = ekspresi SQL id anggota. */
export const hilangSuara = (x) => `EXISTS (SELECT 1 FROM iuran_teguran g WHERE g.anggota_id = ${x} AND g.ke = 1 AND g.tanggal > (g.tahun + 1) || '-06-30'
  AND NOT EXISTS (SELECT 1 FROM iuran_tagihan t WHERE t.anggota_id = g.anggota_id AND t.tahun = g.tahun AND t.status IN ('lunas','dibatalkan'))
  AND NOT EXISTS (SELECT 1 FROM anggota_basis b WHERE b.id = g.anggota_id AND json_extract(b.iuran, '$."' || g.tahun || '"') = '1'))`;
// Bawaan 'keterangan', juga bila 0081 belum diterapkan.
export async function modeHakSuara(env) {
  return (await tanpaTabel(async () => env.DB.prepare("SELECT nilai FROM anggota_atur WHERE kunci = 'hak_suara'").first("nilai"), true)) === "tegakkan" ? "tegakkan" : "keterangan";
}
export async function aturHakSuara(env, akun, nilai) {
  gerbangAdm(akun, ["super"]);
  return tanpaTabel(async () => {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO anggota_atur (kunci, nilai, oleh) VALUES ('hak_suara', ?, ?) ON CONFLICT (kunci) DO UPDATE SET nilai = excluded.nilai, oleh = excluded.oleh, diubah = unixepoch()").bind(nilai, akun.id),
      jejakAdm(env, akun, "ubah", "anggota_atur", "hak_suara", nilai),
    ]);
    return { mode: nilai };
  });
}
// Anggota tanpa hak suara menurut aturan (nama saja), untuk panitia.
export async function tanpaHakSuara(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT id, nama FROM anggota_basis WHERE ${hilangSuara("anggota_basis.id")} ORDER BY nama LIMIT 500`).all()).results, true);
}

/* ---------- tagihan ---------- */
// Milik akun: ditautkan langsung, lewat basis, atau lewat KTA yang sudah disetujui.
const MILIK = "SELECT id FROM anggota_basis WHERE akun_id = ?1 UNION SELECT anggota_id FROM kta WHERE akun_id = ?1 AND status IN ('aktif','kedaluwarsa')";
const KOLOM_TAGIHAN = "id, nomor, anggota_id, tahun, kategori, nominal, jatuh_tempo, status, dibayar_pada, catatan, bukti_kunci IS NOT NULL AS ada_bukti";
export async function tagihanSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [t, g, h] = await env.DB.batch([
      env.DB.prepare(`SELECT ${KOLOM_TAGIHAN}, (SELECT nama FROM anggota_basis b WHERE b.id = iuran_tagihan.anggota_id) AS nama FROM iuran_tagihan WHERE akun_id = ?1 OR anggota_id IN (${MILIK}) ORDER BY tahun DESC`).bind(akun.id),
      env.DB.prepare(`SELECT tahun, ke, tanggal, cara FROM iuran_teguran WHERE anggota_id IN (${MILIK}) ORDER BY tahun, ke`).bind(akun.id),
      env.DB.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(${hilangSuara("m.id")}), 0) AS hilang FROM (${MILIK}) m`).bind(akun.id),
    ]);
    const { n, hilang } = h.results[0];
    return { tagihan: t.results, teguran: g.results, anggota: n > 0, berhak: n > 0 ? hilang === 0 : null };
  });
}
export async function tagihanDaftar(env, akun, { tahun = null, status = null } = {}) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [t, g] = await env.DB.batch([
      env.DB.prepare(`SELECT ${KOLOM_TAGIHAN}, (SELECT nama FROM anggota_basis b WHERE b.id = iuran_tagihan.anggota_id) AS nama, ${buktiMenungguSql("iuran_tagihan")} AS bukti_menunggu,
        (SELECT json_extract(b.iuran, '$."' || iuran_tagihan.tahun || '"') FROM anggota_basis b WHERE b.id = iuran_tagihan.anggota_id) = '1' AS sudah_bayar FROM iuran_tagihan WHERE (?1 IS NULL OR tahun = ?1) AND (?2 IS NULL OR status = ?2) ORDER BY id DESC LIMIT 5000`).bind(tahun, status),
      env.DB.prepare("SELECT anggota_id, tahun, ke, tanggal, cara FROM iuran_teguran WHERE (?1 IS NULL OR tahun = ?1) LIMIT 10000").bind(tahun),
    ]);
    return { baris: t.results, teguran: g.results };
  });
}
// Bahan kategori tagihan per anggota: jenis di basis, jenis pendaftaran yang tertaut (daftar), kategori tagihan terakhir (lalu). Map id -> baris.
export async function tagihanKategori(env, akun, ids) {
  gerbangAdm(akun);
  const AKUN = "COALESCE(b.akun_id, (SELECT k.akun_id FROM kta k WHERE k.anggota_id = b.id AND k.status IN ('aktif','kedaluwarsa')))";
  return tanpaTabel(async () => new Map((await env.DB.prepare(`SELECT b.id, b.jenis, ${kategoriSql(AKUN, "b.id")} FROM anggota_basis b WHERE b.id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all()).results.map((r) => [r.id, r])));
}
// butir: [{anggota_id, kategori, nominal}]. Yang sudah punya tagihan tahun itu atau sudah lunas di basis dilewati.
export async function tagihanBuat(env, akun, tahun, jatuhTempo, butir) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    if (!butir.length) return 0;
    const s = env.DB.prepare(`INSERT INTO iuran_tagihan (nomor, anggota_id, akun_id, tahun, kategori, nominal, jatuh_tempo)
      SELECT 'TG-' || ?1 || '-' || printf('%05d', (SELECT COUNT(*) FROM iuran_tagihan WHERE tahun = ?1) + 1), b.id, b.akun_id, ?1, ?3, ?4, ?5 FROM anggota_basis b
      WHERE b.id = ?2 AND COALESCE(json_extract(b.iuran, '$."' || ?1 || '"'), '0') <> '1' ON CONFLICT (anggota_id, tahun) DO NOTHING`);
    const r = await env.DB.batch([...butir.map((b) => s.bind(tahun, b.anggota_id, b.kategori, b.nominal, jatuhTempo)), jejakAdm(env, akun, "tambah", "iuran_tagihan", tahun, `tagihan ${tahun}`)]);
    return r.slice(0, -1).reduce((n, x) => n + (x.meta.changes ? 1 : 0), 0);
  });
}
// aksi: lunas | tolak (menunggu kembali terbuka) | batal | kategori (koreksi kategori dan jumlah tagihan yang belum lunas). { ubah, kta_sampai }.
// Lunas: SATU batch; langkah berikutnya hanya jalan bila tagihannya memang baru berubah. Tagihan tahun berjalan atau sesudahnya memperpanjang KTA anggota itu (aturan sama
// dengan perpanjangan mandiri), kecuali tahun itu sudah dibayar lewat perpanjangan mandiri. Tagihan milik peninjau sendiri tidak bisa ia lunasi.
// Selama anggota itu punya bukti perpanjangan yang belum diputus, lunas ditolak (iuran_bukti_menunggu): satu transfer tidak boleh dihitung dua kali.
export async function tagihanAksi(env, akun, id, aksi, { catatan = null, dibayar_pada = null, kategori = null, nominal = null } = {}) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const s = {
        lunas: env.DB.prepare(`UPDATE iuran_tagihan SET status = 'lunas', dibayar_pada = COALESCE(?3, date('now', '+7 hours')), catatan = COALESCE(?4, catatan), bayar_id = COALESCE(${sudahBayarSql("iuran_tagihan")}, 0) WHERE id = ?2 AND status IN ('terbuka','menunggu')
          AND akun_id IS NOT ?1 AND anggota_id NOT IN (${MILIK}) AND NOT ${buktiMenungguSql("iuran_tagihan")}`).bind(akun.id, id, dibayar_pada, catatan),
        kategori: env.DB.prepare("UPDATE iuran_tagihan SET kategori = ?, nominal = ? WHERE id = ? AND status IN ('terbuka','menunggu')").bind(kategori, nominal, id),
        tolak: env.DB.prepare("UPDATE iuran_tagihan SET status = 'terbuka', catatan = ? WHERE id = ? AND status = 'menunggu'").bind(catatan, id),
        batal: env.DB.prepare("UPDATE iuran_tagihan SET status = 'dibatalkan', catatan = ? WHERE id = ? AND status IN ('terbuka','menunggu')").bind(catatan, id),
      }[aksi];
      const jejak = (tabel, baris, ringkas, b) => env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', '${tabel}', ${baris}, ? WHERE changes() > 0`).bind(akun.id, akun.peran, ...b, JSON.stringify({ ringkas }));
      const [r, , k] = await env.DB.batch([s, jejak("iuran_tagihan", "?", aksi === "kategori" ? `kategori ${kategori}, ${nominal}` : aksi, [String(id)]),
        ...(aksi === "lunas" ? [
          env.DB.prepare(`UPDATE kta SET berlaku_sampai = ${PANJANG_SQL}, status = 'aktif', diubah = unixepoch() WHERE changes() > 0 AND status IN ('aktif','kedaluwarsa') AND berlaku_sampai IS NOT NULL
            AND anggota_id = (SELECT x.anggota_id FROM iuran_tagihan x WHERE x.id = ? AND x.tahun >= ${TAHUN_INI_SQL} AND x.bayar_id = 0) RETURNING berlaku_sampai`).bind(id),
          jejak("kta", "(SELECT CAST(k.id AS TEXT) FROM kta k JOIN iuran_tagihan x ON x.anggota_id = k.anggota_id WHERE x.id = ?)", "diperpanjang dari tagihan iuran", [id]),
          env.DB.prepare(`UPDATE anggota_basis SET iuran = json_set(iuran, '$."' || (SELECT tahun FROM iuran_tagihan WHERE id = ?1) || '"', '1'), diubah = unixepoch(), sebelum = NULL
          WHERE id = (SELECT anggota_id FROM iuran_tagihan WHERE id = ?1 AND status = 'lunas')`).bind(id)] : [])]);
      if (aksi === "lunas" && !r.meta.changes && (await env.DB.prepare(`SELECT 1 AS x FROM iuran_tagihan t WHERE t.id = ? AND t.status IN ('terbuka','menunggu') AND ${buktiMenungguSql("t")}`).bind(id).first())) throw mk("iuran_bukti_menunggu", 409, "bukti perpanjangan belum diputus");
      return { ubah: r.meta.changes, kta_sampai: k?.results[0]?.berlaku_sampai ?? null };
    } catch (e) { throw terjemah(e); }
  });
}
// Tagihan yang boleh disentuh pemanggil: admin semua, selain itu miliknya. undefined = tidak ada.
export async function tagihanSatu(env, akun, id) {
  gerbangMasuk(akun);
  const adm = ADM_HAK.includes(akun.peran);
  return tanpaTabel(async () => env.DB.prepare(`SELECT id, status, bukti_kunci FROM iuran_tagihan WHERE id = ?2 ${adm ? "" : `AND (akun_id = ?1 OR anggota_id IN (${MILIK}))`}`)
    .bind(...(adm ? [null, id] : [akun.id, id])).first().then((r) => r ?? undefined));
}
export async function tagihanBukti(env, akun, id, kunci) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE iuran_tagihan SET status = 'menunggu', bukti_kunci = ? WHERE id = ? AND status IN ('terbuka','menunggu')").bind(kunci, id),
      jejakAdm(env, akun, "ubah", "iuran_tagihan", id, "unggah bukti bayar"),
    ]);
    return r.meta.changes;
  });
}
export async function teguranCatat(env, akun, d) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const b = await env.DB.prepare(`SELECT (SELECT json_extract(iuran, '$."' || ?2 || '"') FROM anggota_basis WHERE id = ?1) AS bayar, (SELECT 1 FROM anggota_basis WHERE id = ?1) AS ada,
      (SELECT status FROM iuran_tagihan WHERE anggota_id = ?1 AND tahun = ?2) AS tagihan, (SELECT MAX(ke) FROM iuran_teguran WHERE anggota_id = ?1 AND tahun = ?2) AS ke,
      (SELECT 1 FROM (SELECT id AS anggota_id, akun_id FROM anggota_basis WHERE id = ?1) a WHERE ${buktiMenungguSql("a")}) AS bukti`).bind(d.anggota_id, d.tahun).first();
    if (!b.ada) throw mk("tidak_ditemukan", 404, "anggota tidak ada");
    if (b.bayar === "1" || ["lunas", "dibatalkan"].includes(b.tagihan)) throw mk("konflik", 409, "iuran tahun itu sudah lunas atau dibatalkan");
    if (b.bukti) throw mk("konflik", 409, "bukti perpanjangan anggota ini belum diputus");
    const ke = (b.ke ?? 0) + 1;
    if (ke > 2) throw mk("konflik", 409, "sudah dua teguran");
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO iuran_teguran (anggota_id, tahun, ke, tanggal, cara, oleh) VALUES (?, ?, ?, ?, ?, ?)").bind(d.anggota_id, d.tahun, ke, d.tanggal, d.cara, akun.id),
        jejakAdm(env, akun, "tambah", "iuran_teguran", d.anggota_id, `teguran ${ke} iuran ${d.tahun}`),
      ]);
      return { ke };
    } catch (e) { throw terjemah(e); }
  });
}

/* ---------- manfaat dan mitra ---------- */
export const KOLOM_MANFAAT = ["nama", "situs", "jenis", "judul", "isi", "potongan", "syarat", "cara_pakai", "mulai", "selesai", "status"];
export async function manfaatDaftar(env, akun, semua = false) {
  gerbangMasuk(akun);
  if (semua) gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT id, ${KOLOM_MANFAAT.join(", ")}, logo_kunci IS NOT NULL AS ada_logo FROM manfaat_mitra
    ${semua ? "" : "WHERE status = 'terbit' AND (mulai IS NULL OR mulai <= date('now')) AND (selesai IS NULL OR selesai >= date('now'))"} ORDER BY nama, judul LIMIT 500`).all()).results);
}
export async function manfaatSimpan(env, akun, id, d) {
  gerbangAdm(akun);
  const kol = KOLOM_MANFAAT.filter((k) => k in d);
  return tanpaTabel(async () => {
    try {
      const s = id === null
        ? env.DB.prepare(`INSERT INTO manfaat_mitra (${kol.join(", ")}) VALUES (${kol.map(() => "?").join(", ")})`).bind(...kol.map((k) => d[k]))
        : env.DB.prepare(`UPDATE manfaat_mitra SET ${kol.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`).bind(...kol.map((k) => d[k]), id);
      const r = await s.run();
      const baris = id ?? r.meta.last_row_id;
      await jejakAdm(env, akun, id === null ? "tambah" : "ubah", "manfaat_mitra", baris, d.judul ?? "ubah").run();
      return r.meta.changes ? baris : null;
    } catch (e) { throw terjemah(e); }
  });
}
export async function manfaatLogo(env, akun, id, kunci) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([env.DB.prepare("UPDATE manfaat_mitra SET logo_kunci = ? WHERE id = ?").bind(kunci, id), jejakAdm(env, akun, "ubah", "manfaat_mitra", id, "logo")]);
    return r.meta.changes;
  });
}
export async function manfaatLogoKunci(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => env.DB.prepare(`SELECT logo_kunci FROM manfaat_mitra WHERE id = ?${ADM_HAK.includes(akun.peran) ? "" : " AND status = 'terbit'"}`).bind(id).first("logo_kunci"));
}

/* ---------- peran dan keahlian anggota ---------- */
export async function peranSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT peran, uraian, teknologi, wilayah, mencari, tampil FROM anggota_peran WHERE akun_id = ? ORDER BY peran").bind(akun.id).all()).results);
}
export async function peranSimpan(env, akun, baris) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM anggota_peran WHERE akun_id = ?").bind(akun.id),
        ...baris.map((b) => env.DB.prepare("INSERT INTO anggota_peran (akun_id, peran, uraian, teknologi, wilayah, mencari, tampil) VALUES (?, ?, ?, ?, ?, ?, ?)")
          .bind(akun.id, b.peran, b.uraian, JSON.stringify(b.teknologi), JSON.stringify(b.wilayah), b.mencari, b.tampil ? 1 : 0)),
        jejakAdm(env, akun, "ubah", "anggota_peran", akun.id, baris.map((b) => b.peran).join(", ") || "kosongkan"),
      ]);
      return true;
    } catch (e) { throw terjemah(e); }
  });
}
// Hanya yang memilih tampil; nama dan instansi saja. Kontak lewat profil dan kotak masuk yang sudah ada.
export async function peranDaftar(env, akun, { peran = null, teknologi = null, prov = null } = {}) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT p.akun_id, a.nama, (SELECT b.instansi FROM anggota_basis b WHERE b.akun_id = a.id LIMIT 1) AS instansi, p.peran, p.uraian, p.teknologi, p.wilayah, p.mencari
    FROM anggota_peran p JOIN akun a ON a.id = p.akun_id AND a.status = 'aktif' WHERE p.tampil = 1 AND (?1 IS NULL OR p.peran = ?1)
    AND (?2 IS NULL OR EXISTS (SELECT 1 FROM json_each(p.teknologi) WHERE value = ?2)) AND (?3 IS NULL OR EXISTS (SELECT 1 FROM json_each(p.wilayah) WHERE value = ?3))
    ORDER BY a.nama LIMIT 1000`).bind(peran, teknologi, prov).all()).results);
}

/* ---------- calon pengurus dan SK ---------- */
const KOLOM_CP = "c.id, c.lingkup, c.unit, c.kode_prov, c.jabatan, c.alasan, c.komitmen, c.status, c.catatan, c.sk_id, c.waktu";
const SK_SAH = "EXISTS (SELECT 1 FROM srt_keluar s WHERE s.id = ? AND s.jenis = 'sk' AND s.status IN ('bernomor','terkirim','dijawab'))";
export async function cpSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [c, s] = await env.DB.batch([
      env.DB.prepare(`SELECT ${KOLOM_CP} FROM calon_pengurus c WHERE c.akun_id = ? ORDER BY c.id DESC`).bind(akun.id),
      env.DB.prepare("SELECT o.id, o.sk_id, o.nama, o.jabatan, o.unit, o.mulai, o.selesai, o.komitmen_pada, k.nomor, k.tanggal, k.perihal FROM sk_orang o LEFT JOIN srt_keluar k ON k.id = o.sk_id WHERE o.akun_id = ? ORDER BY o.id DESC").bind(akun.id),
    ]);
    return { ajuan: c.results, sk: s.results };
  });
}
export async function cpAjukan(env, akun, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const r = await env.DB.prepare("INSERT INTO calon_pengurus (akun_id, lingkup, unit, kode_prov, jabatan, alasan, komitmen) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(akun.id, d.lingkup, d.unit, d.kode_prov, d.jabatan, d.alasan, d.komitmen).run();
      await jejakAdm(env, akun, "tambah", "calon_pengurus", r.meta.last_row_id, d.lingkup + " " + d.jabatan).run();
      return r.meta.last_row_id;
    } catch (e) { throw terjemah(e); }
  });
}
export async function cpTarik(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("UPDATE calon_pengurus SET status = 'ditarik' WHERE id = ? AND akun_id = ? AND status IN ('diajukan','ditinjau','diterima')").bind(id, akun.id).run();
    if (r.meta.changes) await jejakAdm(env, akun, "cabut", "calon_pengurus", id, "ditarik").run();
    return r.meta.changes;
  });
}
export async function cpDaftar(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${KOLOM_CP}, c.akun_id, a.nama FROM calon_pengurus c JOIN akun a ON a.id = c.akun_id ORDER BY c.id DESC LIMIT 2000`).all()).results);
}
// masuk_sk: sk_id harus surat SK bernomor; nama orangnya ditambahkan ke sk_orang dalam satu batch.
export async function cpPutus(env, akun, id, status, catatan, skId) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      if (status !== "masuk_sk") {
        const r = await env.DB.prepare("UPDATE calon_pengurus SET status = ?, catatan = COALESCE(?, catatan) WHERE id = ? AND status IN ('diajukan','ditinjau','diterima')").bind(status, catatan, id).run();
        if (r.meta.changes) await jejakAdm(env, akun, "tinjau", "calon_pengurus", id, status).run();
        return r.meta.changes;
      }
      const [r] = await env.DB.batch([
        env.DB.prepare(`UPDATE calon_pengurus SET status = 'masuk_sk', catatan = COALESCE(?, catatan), sk_id = ? WHERE id = ? AND status = 'diterima' AND ${SK_SAH}`).bind(catatan, skId, id, skId),
        env.DB.prepare("INSERT OR IGNORE INTO sk_orang (sk_id, nama, akun_id, jabatan, unit) SELECT c.sk_id, a.nama, c.akun_id, c.jabatan, c.unit FROM calon_pengurus c JOIN akun a ON a.id = c.akun_id WHERE c.id = ? AND c.status = 'masuk_sk'").bind(id),
        jejakAdm(env, akun, "tinjau", "calon_pengurus", id, "masuk SK " + skId),
      ]);
      return r.meta.changes;
    } catch (e) { throw terjemah(e); }
  });
}
export async function skOrang(env, akun, skId) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, nama, akun_id, jabatan, unit, mulai, selesai, komitmen_pada FROM sk_orang WHERE sk_id = ? ORDER BY id").bind(skId).all()).results);
}
export async function skTambah(env, akun, skId, orang) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    if (!(await env.DB.prepare(`SELECT ${SK_SAH} AS x`).bind(skId).first("x"))) throw salah("sk_id bukan surat SK bernomor");
    try {
      const s = env.DB.prepare("INSERT OR IGNORE INTO sk_orang (sk_id, nama, akun_id, jabatan, unit, mulai, selesai) VALUES (?, ?, ?, ?, ?, ?, ?)");
      const r = await env.DB.batch([...orang.map((o) => s.bind(skId, o.nama, o.akun_id, o.jabatan, o.unit, o.mulai, o.selesai)), jejakAdm(env, akun, "tambah", "sk_orang", skId, `${orang.length} orang`)]);
      return r.slice(0, -1).reduce((n, x) => n + x.meta.changes, 0);
    } catch (e) { throw terjemah(e); }
  });
}
export async function skKomitmen(env, akun, id) {
  gerbangMasuk(akun);
  if (!akun.id) throw tolak("komitmen: wajib masuk");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("UPDATE sk_orang SET komitmen_pada = unixepoch() WHERE id = ? AND akun_id = ? AND komitmen_pada IS NULL").bind(id, akun.id).run();
    if (r.meta.changes) await jejakAdm(env, akun, "ubah", "sk_orang", id, "komitmen").run();
    return r.meta.changes;
  });
}
