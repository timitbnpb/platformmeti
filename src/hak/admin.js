// src/hak/admin.js: fungsi domain admin di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { PROV } from "../../public/inti/prov_singkat.js";
import { HALAMAN_ADM, KURASI_HAK, gerbangAdm, gerbangMasuk, hitungSatu, jejakAdm, kini, mk, salah, tanpaTabel, terjemah } from "./inti.js";
import { USULAN_UTAS } from "./konsultasi.js";
import { HARI_MS, lalin24, tglLalin } from "./lalin.js";
import { PERLU_TAUTAN, BUKTI_BAYANGAN } from "./pendaftaran.js";

// Nilai sudah divalidasi rute; batas laju dipanggil rute. dok = { kunci, nama, tipe, ukuran } (0060), null hanya untuk catatan kebutuhan data.
export async function koreksiBaru(env, akun, d, dok = null) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const st = [env.DB.prepare("INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan, sumber_url) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(d.entitas, d.entitas_id, d.kolom, d.nilai_usulan, d.alasan, d.sumber_url ?? null)];
      // last_insert_rowid() tetap id usulan sepanjang batch: pendamping memakai id itu sebagai rowid-nya sendiri.
      if (dok) st.push(env.DB.prepare("INSERT INTO koreksi_bukti (koreksi_id, akun_id, kunci, nama, tipe, ukuran) VALUES (last_insert_rowid(), ?, ?, ?, ?, ?)").bind(akun.id, dok.kunci, dok.nama, dok.tipe, dok.ukuran));
      if (d.nilai_tampil) st.push(env.DB.prepare("INSERT INTO koreksi_dataset (koreksi_id, nilai_tampil) VALUES (last_insert_rowid(), ?)").bind(String(d.nilai_tampil).slice(0, 500)));
      st.push(env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', ?, CAST(last_insert_rowid() AS TEXT), ?)")
        .bind(akun.id, akun.peran, dok ? "koreksi_bukti" : "koreksi_dataset", JSON.stringify({ ringkas: "usulan koreksi" })));
      const [r] = await env.DB.batch(st);
      return { id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}
export async function koreksiDaftar(env, akun, status, hal = 1) {
  gerbangAdm(akun, KURASI_HAK);
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  return tanpaTabel(async () => {
    const [b, t] = await env.DB.batch([
      env.DB.prepare(`SELECT k.id, k.entitas, k.entitas_id, k.kolom, k.nilai_usulan, k.alasan, k.sumber_url, k.status, k.catatan_admin, k.dibuat_pada, k.diputus_pada, k.diputus_oleh,
        b.nama AS dokumen_nama, a.nama AS pengusul FROM koreksi_usul k LEFT JOIN koreksi_bukti b ON b.koreksi_id = k.id LEFT JOIN akun a ON a.id = b.akun_id WHERE k.status = ? ORDER BY k.id DESC LIMIT ? OFFSET ?`)
        .bind(status, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare("SELECT COUNT(*) AS n FROM koreksi_usul WHERE status = ?").bind(status),
    ]);
    // dataset (0056): nilai yang tampil saat diusulkan; hanya dibaca bila halaman memuat baris dataset (sebelum 0056 tidak mungkin ada).
    const ds = b.results.filter((x) => x.entitas === "dataset").map((x) => x.id);
    const nt = ds.length ? new Map((await env.DB.prepare(`SELECT koreksi_id, nilai_tampil FROM koreksi_dataset WHERE koreksi_id IN (${ds.map(() => "?").join(",")})`).bind(...ds).all()).results.map((x) => [x.koreksi_id, x.nilai_tampil])) : null;
    return { baris: nt ? b.results.map((x) => (x.entitas === "dataset" ? { ...x, nilai_tampil: nt.get(x.id) ?? null } : x)) : b.results, total: t.results[0].n };
  });
}
// Putus sekali: UPDATE hanya bila masih 'baru'; jejak hanya bila UPDATE mengubah baris (changes()), satu batch.
export async function koreksiPutus(env, akun, id, aksi, catatan) {
  gerbangAdm(akun, KURASI_HAK);
  if (!["setuju", "tolak"].includes(aksi)) throw salah("aksi tidak dikenal");
  if (!/^\d{1,12}$/.test(String(id))) throw salah("id tidak sah");
  return tanpaTabel(async () => {
    // tidak memutus usulan sendiri; diperiksa lagi di UPDATE supaya tidak ada celah di antara keduanya
    if (await env.DB.prepare("SELECT 1 AS x FROM koreksi_bukti WHERE koreksi_id = ? AND akun_id = ?").bind(Number(id), akun.id).first()) return { ubah: 0, sendiri: true };
    const [u] = await env.DB.batch([
      env.DB.prepare("UPDATE koreksi_usul SET status = ?, catatan_admin = ?, diputus_pada = ?, diputus_oleh = ? WHERE id = ? AND status = 'baru' AND NOT EXISTS (SELECT 1 FROM koreksi_bukti b WHERE b.koreksi_id = koreksi_usul.id AND b.akun_id = ?)")
        .bind(aksi, catatan ?? null, kini(), akun.id, Number(id), akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'koreksi_usul', ?, ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, String(id), JSON.stringify({ ringkas: "koreksi " + aksi })),
    ]);
    return { ubah: u.meta.changes };
  });
}
// Antrean pencocokan proyek: putusan peninjau langsung berstatus 'setuju' di koreksi_usul (kolom gabung_ke | beda), sekali per pasangan, dua arah.
koreksiPutus.pasangan = async (env, akun, { a, b, aksi, sumber_url, catatan }) => {
  gerbangAdm(akun, KURASI_HAK);
  if (!["gabung_ke", "beda"].includes(aksi)) throw salah("aksi tidak dikenal");
  if (!/^https:\/\//.test(sumber_url || "")) throw salah("sumber wajib");
  return tanpaTabel(async () => {
    const [u] = await env.DB.batch([
      env.DB.prepare(`INSERT INTO koreksi_usul (entitas, entitas_id, kolom, nilai_usulan, alasan, sumber_url, status, diputus_pada, diputus_oleh)
        SELECT 'proyek', ?1, ?2, ?3, ?4, ?5, 'setuju', ?6, ?7 WHERE NOT EXISTS (SELECT 1 FROM koreksi_usul WHERE entitas = 'proyek' AND status = 'setuju' AND kolom IN ('gabung_ke', 'beda')
        AND ((entitas_id = ?1 AND nilai_usulan = ?3) OR (entitas_id = ?3 AND nilai_usulan = ?1)))`)
        .bind(a, aksi, b, catatan || "Tinjauan antrean pencocokan proyek", sumber_url, kini(), akun.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tinjau', 'koreksi_usul', CAST(last_insert_rowid() AS TEXT), ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, JSON.stringify({ ringkas: "pasangan proyek " + aksi })),
    ]);
    return { ubah: u.meta.changes };
  });
};
// Tiga bacaan koreksi menumpang pada koreksiDaftar: daftar ekspor admin di hak.js disebut satu per satu, jadi tidak ada ekspor baru.
Object.assign(koreksiDaftar, {
  saya: (env, akun) => (gerbangMasuk(akun), tanpaTabel(async () => (await env.DB.prepare(`SELECT k.id, k.entitas, k.entitas_id, k.kolom, k.nilai_usulan, k.sumber_url, k.status, k.catatan_admin, k.dibuat_pada, k.diputus_pada, b.nama AS dokumen_nama
    FROM koreksi_bukti b JOIN koreksi_usul k ON k.id = b.koreksi_id WHERE b.akun_id = ? ORDER BY b.koreksi_id DESC LIMIT 100`).bind(akun.id).all()).results)),
  // undefined = tidak ada atau bukan haknya (rute membalas 404 seragam): hanya pengusul dan peninjau.
  dokumen: (env, akun, id) => (gerbangMasuk(akun), tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT akun_id, kunci, nama, tipe FROM koreksi_bukti WHERE koreksi_id = ?").bind(Number(id)).first();
    return r && (r.akun_id === akun.id || KURASI_HAK.includes(akun.peran)) ? r : undefined;
  })),
  // hanya yang disetujui dan berbukti; tanpa pengusul
  terbit: (env, akun, entitas, id) => (gerbangMasuk(akun), tanpaTabel(async () => (await env.DB.prepare(`SELECT k.kolom, k.nilai_usulan AS nilai, k.sumber_url, k.diputus_pada AS tanggal FROM koreksi_usul k JOIN koreksi_bukti b ON b.koreksi_id = k.id
    WHERE k.entitas = ? AND k.entitas_id = ? AND k.status = 'setuju' ORDER BY k.diputus_pada DESC, k.id DESC LIMIT 20`).bind(entitas, id).all()).results)),
});

export const BATAS_KATA_BARU = 500, MIN_UNIK_CARI = 3;
// unik = 1 bila koneksi ini baru bagi kunci hari ini (diputuskan pemanggil lewat laju). Kata cari baru dibatasi per hari.
/* Kata cari tanpa hasil (REKOMENDASI-150 116) = baris penanda kedua berkunci char(1)+kata, unik 0: tanpa kolom baru, tidak ikut daftar kata
   teratas maupun grafik (keduanya menagih unik), dan hanya ada bila baris katanya ada. Ambang privasi memakai unik baris katanya. */
export async function statistikHit(env, jenis, kunci, unik = 0, kosong = false) {
  return tanpaTabel(async () => {
    const tgl = new Date().toISOString().slice(0, 10);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO statistik_harian (tanggal, jenis, kunci, unik) SELECT ?1, ?2, ?3, ?4 WHERE ?2 <> 'cari' OR EXISTS (SELECT 1 FROM statistik_harian WHERE tanggal = ?1 AND jenis = 'cari' AND kunci = ?3) OR (SELECT COUNT(*) FROM statistik_harian WHERE tanggal = ?1 AND jenis = 'cari' AND substr(kunci, 1, 1) <> char(1)) < ?5 ON CONFLICT (tanggal, jenis, kunci) DO UPDATE SET jumlah = jumlah + 1, unik = unik + ?4")
        .bind(tgl, jenis, kunci, unik ? 1 : 0, BATAS_KATA_BARU),
      ...(kosong ? [env.DB.prepare("INSERT INTO statistik_harian (tanggal, jenis, kunci) SELECT ?1, 'cari', char(1) || ?2 WHERE EXISTS (SELECT 1 FROM statistik_harian WHERE tanggal = ?1 AND jenis = 'cari' AND kunci = ?2) ON CONFLICT (tanggal, jenis, kunci) DO UPDATE SET jumlah = jumlah + 1").bind(tgl, kunci)] : []),
    ]);
    return true;
  });
}
export async function statistikAdmin(env, akun, hari = 30) {
  gerbangAdm(akun);
  const dari = new Date(Date.now() - (Math.min(Math.max(Number(hari) || 30, 1), 90) - 1) * 86400000).toISOString().slice(0, 10);
  const top = (j) => env.DB.prepare("SELECT kunci, SUM(jumlah) AS jumlah FROM statistik_harian WHERE jenis = ? AND tanggal >= ? GROUP BY kunci HAVING ? = 'halaman' OR SUM(unik) >= ? ORDER BY jumlah DESC, kunci LIMIT 20").bind(j, dari, j, MIN_UNIK_CARI);
  return tanpaTabel(async () => {
    const [h, c, d, k] = await env.DB.batch([top("halaman"), top("cari"),
      env.DB.prepare("SELECT tanggal, SUM(CASE WHEN jenis = 'halaman' THEN jumlah ELSE 0 END) AS halaman, SUM(CASE WHEN jenis = 'cari' AND unik >= 3 THEN jumlah ELSE 0 END) AS cari FROM statistik_harian WHERE tanggal >= ? GROUP BY tanggal ORDER BY tanggal").bind(dari),
      env.DB.prepare("SELECT substr(m.kunci, 2) AS kunci, SUM(m.jumlah) AS jumlah FROM statistik_harian m WHERE m.jenis = 'cari' AND m.tanggal >= ?1 AND substr(m.kunci, 1, 1) = char(1) GROUP BY m.kunci HAVING (SELECT SUM(b.unik) FROM statistik_harian b WHERE b.jenis = 'cari' AND b.tanggal >= ?1 AND b.kunci = substr(m.kunci, 2)) >= ?2 ORDER BY jumlah DESC, kunci LIMIT 20").bind(dari, MIN_UNIK_CARI)]);
    return { halaman: h.results, cari: c.results, harian: d.results, kosong: k.results };
  });
}

const KUNCI_KONTEN = ["sorotan", "berita_pilihan", "agenda", "program"];
export async function kontenBaca(env) {
  return tanpaTabel(async () => {
    const o = Object.fromEntries(KUNCI_KONTEN.map((k) => [k, null]));
    for (const r of (await env.DB.prepare("SELECT kunci, isi FROM konten_beranda").all()).results) { try { o[r.kunci] = JSON.parse(r.isi); } catch { /* isi rusak = null */ } }
    return o;
  }, true);
}
export async function kontenSimpan(env, akun, kunci, isi) {
  gerbangAdm(akun);
  if (!KUNCI_KONTEN.includes(kunci)) throw salah("kunci tidak dikenal");
  const teks = JSON.stringify(isi);
  if (teks === undefined || teks.length > 20000) throw salah("isi tidak sah");
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO konten_beranda (kunci, isi, diubah_pada, diubah_oleh) VALUES (?, ?, ?, ?) ON CONFLICT (kunci) DO UPDATE SET isi = excluded.isi, diubah_pada = excluded.diubah_pada, diubah_oleh = excluded.diubah_oleh")
          .bind(kunci, teks, kini(), akun.id),
        jejakAdm(env, akun, "ubah", "konten_beranda", kunci, "konten beranda " + kunci),
      ]);
    } catch (e) { throw terjemah(e); }
    return true;
  });
}

// Daftar jejak untuk layar admin: bentuk {id, waktu, akun_id, akun_nama, peran, aksi, entitas, entitas_id, ringkas}. Tanpa ip_hash.
export async function jejakDaftar(env, akun, { tabel, baris, orang, aksi, dari, sampai, cari, hal = 1 } = {}) {
  gerbangAdm(akun);
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  const w = [], b = [];
  if (tabel) { w.push("j.tabel = ?"); b.push(tabel); }
  if (baris) { w.push("j.baris_id = ?"); b.push(baris); }
  const suka = (v) => "%" + String(v).slice(0, 80).replace(/[\\%_]/g, "\\$&") + "%";
  if (orang) {
    if (/^\d{1,12}$/.test(orang)) { w.push("j.siapa = ?"); b.push(Number(orang)); }
    else { w.push("a.nama LIKE ? ESCAPE '\\'"); b.push(suka(orang)); }
  }
  if (aksi) { w.push("j.aksi = ?"); b.push(aksi); }
  // sama dengan antrean dan lonceng: admin tidak membaca perubahan akun atau pengajuan surel milik super
  if (akun.peran !== "super") w.push("NOT (j.tabel IN ('akun', 'ganti_surel') AND COALESCE(j.baris_id, '') IN (SELECT CAST(id AS TEXT) FROM akun WHERE peran = 'super'))");
  // tanggal WIB
  for (const [t, op, geser] of [[dari, ">=", 0], [sampai, "<", 1]]) {
    if (!t) continue;
    if (!tglPeriodeSah(t)) throw salah("tanggal tidak sah");
    w.push(`j.kapan ${op} ?`); b.push(detikWib(tglGeser(t, geser)));
  }
  // hanya yang juga tampil di layar (ringkas), bukan isi ke yang disembunyikan
  if (cari) {
    w.push("(json_extract(j.ke, '$.ringkas') LIKE ? ESCAPE '\\' OR j.tabel LIKE ? ESCAPE '\\' OR j.baris_id LIKE ? ESCAPE '\\' OR a.nama LIKE ? ESCAPE '\\')");
    b.push(...Array(4).fill(suka(cari)));
  }
  const where = w.length ? " WHERE " + w.join(" AND ") : "";
  const [r, t] = await env.DB.batch([
    env.DB.prepare("SELECT j.id, j.kapan, j.siapa, a.nama AS akun_nama, j.peran, j.aksi, j.tabel, j.baris_id, j.ke FROM jejak j LEFT JOIN akun a ON a.id = j.siapa" + where + " ORDER BY j.id DESC LIMIT ? OFFSET ?")
      .bind(...b, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
    env.DB.prepare("SELECT COUNT(*) AS n FROM jejak j LEFT JOIN akun a ON a.id = j.siapa" + where).bind(...b),
  ]);
  const ringkas = (ke) => { if (!ke) return ""; try { const o = JSON.parse(ke); return String(o?.ringkas ?? (Array.isArray(o?.kolom) ? "kolom: " + o.kolom.join(", ") : "(rincian disembunyikan)")).slice(0, 300); } catch { return "(rincian disembunyikan)"; } };
  return { baris: r.results.map((x) => ({ id: x.id, waktu: x.kapan, akun_id: x.siapa, akun_nama: x.akun_nama ?? null, peran: x.peran, aksi: x.aksi, entitas: x.tabel, entitas_id: x.baris_id, tabel: x.tabel, baris_id: x.baris_id, ringkas: ringkas(x.ke) })), total: t.results[0].n };
}

// Periode dasbor (WIB). Salah = 400. Tanpa parameter = hari ini. Banding = jendela sama panjang tepat sebelumnya.
const RE_TGL = /^\d{4}-\d{2}-\d{2}$/;
const tglPeriodeSah = (t) => typeof t === "string" && RE_TGL.test(t) && !Number.isNaN(Date.parse(t + "T00:00:00Z")) && new Date(t + "T00:00:00Z").toISOString().slice(0, 10) === t;
const tglGeser = (t, hari) => new Date(Date.parse(t + "T00:00:00Z") + hari * 86400000).toISOString().slice(0, 10);
const detikWib = (t) => Date.parse(t + "T00:00:00Z") / 1000 - 7 * 3600; // awal hari WIB dalam epoch detik
const periodeAdm = (q, sekarang) => {
  const kini = tglLalin(sekarang);
  const dari = q?.dari ?? q?.sampai ?? kini, sampai = q?.sampai ?? dari;
  if (!tglPeriodeSah(dari) || !tglPeriodeSah(sampai) || sampai < dari) throw mk("masukan_salah", 400, "periode tidak sah");
  const len = (Date.parse(sampai) - Date.parse(dari)) / 86400000 + 1;
  if (len > 400) throw mk("masukan_salah", 400, "periode > 400 hari");
  return { dari, sampai, len, banding_dari: tglGeser(dari, -len), banding_sampai: tglGeser(dari, -1) };
};
// {n, banding} untuk satu tabel/kolom waktu (detik); satu pindai atas dua jendela. Tabel belum ada = null.
const hitungDua = (env, tabel, kolom, P) => tanpaTabel(async () => {
  const s = detikWib(P.dari), e = detikWib(tglGeser(P.sampai, 1)), bs = detikWib(P.banding_dari);
  const r = await env.DB.prepare(`SELECT COALESCE(SUM(${kolom} >= ?), 0) AS n, COALESCE(SUM(${kolom} < ?), 0) AS b FROM ${tabel} WHERE ${kolom} >= ? AND ${kolom} < ?`).bind(s, s, bs, e).first();
  return { n: r.n, banding: r.b };
});
const jumlahDua = (xs) => xs.every((x) => x == null) ? null : { n: xs.reduce((a, x) => a + (x?.n ?? 0), 0), banding: xs.reduce((a, x) => a + (x?.banding ?? 0), 0) };
const harianSql = (env, tabel, kolom, P) => tanpaTabel(async () => (await env.DB.prepare(`SELECT date(${kolom} + 25200, 'unixepoch') AS t, COUNT(*) AS n FROM ${tabel} WHERE ${kolom} >= ? AND ${kolom} < ? GROUP BY t`).bind(detikWib(P.dari), detikWib(tglGeser(P.sampai, 1))).all()).results);
const PULAU = (k) => { const a = +String(k)[0]; return a === 1 || +k === 21 ? "Sumatera" : a === 3 ? "Jawa" : a === 5 ? "Bali-Nusa Tenggara" : a === 6 ? "Kalimantan" : a === 7 ? "Sulawesi" : a === 8 ? "Maluku" : "Papua"; };

export async function ringkasAdmin(env, akun, sekarang = Date.now(), q = {}) {
  gerbangAdm(akun);
  const P = periodeAdm(q, sekarang);
  const n = Math.floor(sekarang / 1000);
  const usulan = USULAN_UTAS.map(() => "?").join(",");
  const [pendaftar, bukti, koreksi, klaim, ajuan, wilayah, orang, pesan, konsultasi, langganan, jam, perkenalan, perlu_tautan] = await Promise.all([
    hitungSatu(env, "SELECT COUNT(*) AS n FROM pendaftaran WHERE status = 'menunggu'"),
    hitungSatu(env, `SELECT (SELECT COUNT(*) FROM pendaftaran_bukti WHERE status = 'menunggu') + (SELECT COUNT(*) FROM jejak j WHERE ${BUKTI_BAYANGAN}) AS n`),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM koreksi_usul WHERE status = 'baru'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM org_klaim WHERE status = 'baru'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM org_ajuan WHERE status = 'baru'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM wilayah_ajuan WHERE status = 'baru'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM orang_klaim WHERE status = 'baru'"),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM pesan_utas WHERE status = 'baru'"),
    hitungSatu(env, `SELECT COUNT(*) AS n FROM kons_utas WHERE status = 'terbuka' AND tersembunyi = 0 AND jenis IN (${usulan})`, ...USULAN_UTAS),
    hitungSatu(env, "SELECT COUNT(*) AS n FROM langganan WHERE status = 'aktif' AND dibuat >= ?", n - 7 * 86400),
    tanpaTabel(async () => (await env.DB.prepare("SELECT tgl, kunci, n FROM lalin WHERE dim = 'jam' AND tgl >= ?").bind(tglLalin(sekarang - HARI_MS)).all()).results),
    // G45-207: perkenalan yang menunggu tindakan sekretariat (menunggu_target menunggu sasaran, bukan sekretariat); tabel 0046 belum ada = 0
    tanpaTabel(() => hitungSatu(env, "SELECT COUNT(*) AS n FROM perkenalan WHERE status IN ('baru','ditinjau','disetujui_target','diteruskan')"), true).then((n) => n ?? 0),
    hitungSatu(env, `SELECT COUNT(*) AS n FROM pendaftaran WHERE ${PERLU_TAUTAN}`),
  ]);
  const { total24 } = lalin24(jam ?? [], sekarang);
  const s30 = n - 30 * 86400;
  const [pend, kor, pes, kon, lang, k1, k2, k3, k4, aktif, lalinHari, hPend, hKor, hPes, wPend, wAjuan, wKeg, wAdm] = await Promise.all([
    hitungDua(env, "pendaftaran", "dibuat", P), hitungDua(env, "koreksi_usul", "dibuat_pada", P), hitungDua(env, "pesan_utas", "dibuat", P),
    hitungDua(env, "kons_utas", "dibuat", P), hitungDua(env, "langganan", "dibuat", P),
    hitungDua(env, "org_klaim", "dibuat", P), hitungDua(env, "org_ajuan", "dibuat", P), hitungDua(env, "wilayah_ajuan", "dibuat", P), hitungDua(env, "orang_klaim", "dibuat", P),
    tanpaTabel(() => env.DB.prepare("SELECT COUNT(*) AS n FROM akun WHERE status = 'aktif'").first().then((r) => r.n)),
    tanpaTabel(async () => (await env.DB.prepare("SELECT tgl, n FROM lalin WHERE dim = 'jenis' AND kunci = 'orang' AND tgl >= ? AND tgl <= ?").bind(P.banding_dari, P.sampai).all()).results),
    harianSql(env, "pendaftaran", "dibuat", P), harianSql(env, "koreksi_usul", "dibuat_pada", P), harianSql(env, "pesan_utas", "dibuat", P),
    tanpaTabel(async () => (await env.DB.prepare("SELECT prov, SUM(status = 'disetujui') AS anggota, SUM(status = 'menunggu') AS menunggu FROM pendaftaran WHERE prov IS NOT NULL GROUP BY prov").all()).results),
    tanpaTabel(async () => (await env.DB.prepare("SELECT kode_prov AS prov, COUNT(*) AS menunggu FROM wilayah_ajuan WHERE status = 'baru' GROUP BY kode_prov").all()).results),
    tanpaTabel(async () => (await env.DB.prepare("SELECT kode_prov AS prov, COUNT(*) AS n FROM wilayah_ajuan WHERE jenis = 'kegiatan' AND status = 'setuju' AND dibuat >= ? GROUP BY kode_prov").bind(s30).all()).results),
    tanpaTabel(async () => (await env.DB.prepare("SELECT kode_prov AS prov FROM wilayah_akun UNION SELECT cakupan_prov FROM akun WHERE peran = 'wilayah' AND status = 'aktif' AND cakupan_prov IS NOT NULL").all()).results),
  ]);
  // pengunjung: jumlah 'orang' per hari (dim 'jenis', disimpan permanen) dalam jendela periode dan banding.
  const jml = (a, b) => (lalinHari ?? []).filter((x) => x.tgl >= a && x.tgl <= b).reduce((t, x) => t + x.n, 0);
  const pengunjung = lalinHari == null ? null : { n: jml(P.dari, P.sampai), banding: jml(P.banding_dari, P.banding_sampai) };
  const mp = (xs) => Object.fromEntries((xs ?? []).map((x) => [x.t ?? x.tgl, x.n]));
  const mPend = mp(hPend), mKor = mp(hKor), mPes = mp(hPes), mLal = mp(lalinHari);
  const harian = [];
  for (let tgl = P.dari; tgl <= P.sampai; tgl = tglGeser(tgl, 1)) harian.push({ tgl, pendaftar_baru: hPend == null ? null : mPend[tgl] ?? 0, koreksi_masuk: hKor == null ? null : mKor[tgl] ?? 0, pesan_masuk: hPes == null ? null : mPes[tgl] ?? 0, pengunjung: lalinHari == null ? null : mLal[tgl] ?? 0 });
  const byProv = (xs) => Object.fromEntries((xs ?? []).map((x) => [x.prov, x]));
  const dP = byProv(wPend), dA = byProv(wAjuan), dK = byProv(wKeg), adm = new Set((wAdm ?? []).map((x) => x.prov));
  const papan_wilayah = Object.entries(PROV).map(([kode, [nama]]) => ({
    kode_prov: kode, nama, pulau: PULAU(kode),
    anggota: wPend == null ? null : dP[kode]?.anggota ?? 0,
    menunggu: wPend == null && wAjuan == null ? null : (dP[kode]?.menunggu ?? 0) + (dA[kode]?.menunggu ?? 0),
    kegiatan_30h: wKeg == null ? null : dK[kode]?.n ?? 0,
    admin_ada: adm.has(kode),
  }));
  return {
    antrean: { pendaftar, bukti, koreksi, portal: klaim + ajuan + wilayah + orang, portal_rinci: { klaim, ajuan, wilayah, orang }, pesan, konsultasi, langganan, perkenalan, perlu_tautan },
    pengunjung24: { orang: total24.orang, ai: total24.ai_jawab + total24.ai_crawl },
    waktu: n,
    periode: {
      dari: P.dari, sampai: P.sampai, banding_dari: P.banding_dari, banding_sampai: P.banding_sampai,
      angka: {
        pendaftar_baru: pend, anggota_aktif: aktif == null ? null : { n: aktif, banding: null }, koreksi_masuk: kor, pesan_masuk: pes,
        konsultasi_baru: kon, langganan_baru: lang, pengunjung, portal_masuk: jumlahDua([k1, k2, k3, k4]),
      },
    },
    harian, papan_wilayah,
    segar: null, // ponytail: kesegaran dataset dihitung layar (admin_kesegaran.js); server belum punya logikanya
  };
}
