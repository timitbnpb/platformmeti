// src/hak/kalender_gabungan.js: baca saja, semua sumber D1 kalender gabungan, sudah disaring menurut akun. Rute di src/kalender_gabungan.js.
// Sumber yang tabelnya belum ada dilewati dan dilaporkan (kalender tetap tampil).
import { ADM_HAK, gerbangMasuk, tanpaTabel } from "./inti.js";
import { LIHAT_RUANG, nilaiLihat } from "./ruang_acara.js";

const DALAM = ["pengurus", "admin", "super"];

export async function kalenderSumber(env, akun, dari, sampai) {
  gerbangMasuk(akun);
  const adm = ADM_HAK.includes(akun.peran) ? 1 : 0, dalam = DALAM.includes(akun.peran) ? 1 : 0;
  const q = {
    agenda_kegiatan: ["SELECT ref, judul, tanggal AS mulai, COALESCE(tanggal_selesai, tanggal) AS selesai FROM agenda_kegiatan WHERE tanggal <= ?2 AND COALESCE(tanggal_selesai, tanggal) >= ?1", []],
    event_usul: [`SELECT slug, judul, jenis, tanggal AS mulai, akhir AS selesai, terlihat FROM event_usul e WHERE status = 'tayang' AND tanggal <= ?2 AND akhir >= ?1
      AND (terlihat = 'akun' OR ?3 = 1 OR akun_id = ?4 OR EXISTS (SELECT 1 FROM event_undang u WHERE u.event_usul_id = e.id AND u.akun_id = ?4))`, [adm, akun.id]],
    sponsor_acara: ["SELECT id, nama AS judul, tanggal AS mulai, tanggal AS selesai FROM sponsor_acara WHERE status = 'terbit' AND tanggal BETWEEN ?1 AND ?2", []],
    wilayah_laporan: ["SELECT id, judul, tanggal AS mulai, tanggal AS selesai FROM wilayah_laporan WHERE status = 'disetujui' AND tanggal BETWEEN ?1 AND ?2", []],
    pokja_rapat: [`SELECT r.id, r.pokja_id, 'Rapat ' || p.nama AS judul, r.tanggal AS mulai, r.tanggal AS selesai FROM pokja_rapat r JOIN pokja p ON p.id = r.pokja_id
      WHERE r.tanggal BETWEEN ?1 AND ?2 AND (?3 = 1 OR EXISTS (SELECT 1 FROM pokja_anggota a WHERE a.pokja_id = r.pokja_id AND a.akun_id = ?4 AND a.status = 'aktif'))`, [adm, akun.id]],
    proker: [`SELECT id, unit, judul, COALESCE(mulai, selesai) AS mulai, COALESCE(selesai, mulai) AS selesai, status FROM proker
      WHERE COALESCE(mulai, selesai) <= ?2 AND COALESCE(selesai, mulai) >= ?1 AND status <> 'batal'
      AND (status <> 'usulan' OR ?3 = 1 OR unit IN (SELECT unit FROM unit_pimpinan WHERE akun_id = ?4))`, [dalam, akun.id]],
    // perwakilan (0086): admin semua; selain itu hanya yang menugaskan dirinya
    perwakilan: ["SELECT id, judul, tanggal AS mulai, COALESCE(selesai, tanggal) AS selesai FROM srt_wakil WHERE status <> 'batal' AND tanggal <= ?2 AND COALESCE(selesai, tanggal) >= ?1 AND (?3 = 1 OR wakil_akun = ?4 OR cadangan_akun = ?4)", [adm, akun.id]],
  };
  // ruang acara berjadwal pasti, menurut akses ruangnya (?1 ?2 ?3 milik LIHAT_RUANG, ?4 dan ?5 rentang)
  q.acara_ruang = [`SELECT r.kode, r.nama AS judul, r.templat, substr(r.mulai, 1, 10) AS mulai, substr(COALESCE(r.selesai, r.mulai), 1, 10) AS selesai, r.akses FROM acara_ruang r
    WHERE r.status IN ('dikonfirmasi','berlangsung','selesai') AND substr(r.mulai, 1, 10) <= ?5 AND substr(COALESCE(r.selesai, r.mulai), 1, 10) >= ?4 AND ${LIHAT_RUANG}`, null];
  const hasil = { belum_aktif: [] };
  await Promise.all(Object.entries(q).map(async ([nama, [sql, sisa]]) => {
    const nilai = sisa ? [dari, sampai, ...sisa] : [...nilaiLihat(akun), dari, sampai];
    const r = await tanpaTabel(async () => (await env.DB.prepare(sql + " LIMIT 2000").bind(...nilai).all()).results, true);
    if (!r) hasil.belum_aktif.push(nama);
    hasil[nama] = r ?? [];
  }));
  // kewajiban tidak disaring tanggal: batas berulang dihitung di rute
  const kw = dalam ? await tanpaTabel(async () => (await env.DB.prepare("SELECT id, kode, judul, aturan, tanggal, selesai, status FROM kewajiban WHERE status <> 'batal' LIMIT 500").all()).results, true) : [];
  if (!kw) hasil.belum_aktif.push("kewajiban");
  hasil.kewajiban = (kw ?? []).map((r) => ({ ...r, aturan: JSON.parse(r.aturan) }));
  return hasil;
}
