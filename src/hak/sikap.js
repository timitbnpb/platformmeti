// src/hak/sikap.js: fungsi domain sikap di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { gDaftar, gerbangAdm, mk, salah, tanpaTabel, terjemah, tolak } from "./inti.js";
import { tglSah } from "./kta.js";
import { jejakOrgA } from "./org.js";

/* ========================= Gelombang 4, fitur 85 (migrasi 0047): sikap resmi METI ========================= */
// Dua kunci ditegakkan trigger (0047): admin atau super memasukkan, pengurus atau super BUKAN pembuat menyetujui dan mencabut. Hanya ringkasan; berkas naskah tetap lewat rute naskah.
// Baca ("B sah"): semua yang masuk melihat sikap berstatus berlaku dan diganti (dicabut bila riwayat) YANG naskahnya masih 'disahkan'; naskah ditarik = sikap hilang dari tampilan.
// Staf (pengurus, admin, super) melihat juga draf dan sikap dengan naskah yang tidak lagi sah (ditandai naskah_sah: false).
export const STATUS_SIKAP = ["draf", "berlaku", "diganti", "dicabut"];
const STAF_SIKAP = ["pengurus", "admin", "super"];
const RE_ISU = /^[a-z0-9_-]{1,60}$/, RE_REF_SIKAP = /^sk-\d{1,20}$/, RE_REF_NASKAH = /^nk-\d{1,20}$/;
const SIKAP_PILIH = `s.ref, s.isu, s.judul, s.pernyataan, s.berlaku_dari, s.tinjau_ulang, s.status, s.regulasi_ref, s.konsultasi_id, s.disetujui_pada, s.dibuat, s.diubah,
  CASE WHEN s.status = 'dicabut' THEN s.alasan_cabut END AS alasan_cabut, n.ref AS naskah_ref, n.judul AS naskah_judul, n.jenis AS naskah_jenis, (n.status = 'disahkan') AS naskah_sah, g.ref AS menggantikan_ref`;
const SIKAP_DARI = "FROM sikap_meti s JOIN naskah n ON n.id = s.naskah_id LEFT JOIN sikap_meti g ON g.id = s.menggantikan";
const bentukSikap = (x) => ({ ...x, naskah_sah: !!x.naskah_sah });

// opsi: { isu, status ('draf'|'berlaku'|'diganti'|'dicabut'|'semua'; hanya staf), riwayat (memuat dicabut) }
export async function sikapDaftar(env, akun, { isu = null, status = null, riwayat = false } = {}) {
  gDaftar(akun, "sikap_meti", "baca");
  if (isu !== null && !RE_ISU.test(isu)) throw salah("isu tidak sah");
  if (status !== null && status !== "semua" && !STATUS_SIKAP.includes(status)) throw salah("status tidak sah");
  const staf = STAF_SIKAP.includes(akun.peran);
  const boleh_ = staf ? (status === "semua" ? STATUS_SIKAP : status ? [status] : ["berlaku", "diganti"]) : riwayat ? ["berlaku", "diganti", "dicabut"] : ["berlaku", "diganti"];
  return tanpaTabel(async () => (await env.DB.prepare(
    `SELECT ${SIKAP_PILIH} ${SIKAP_DARI} WHERE s.status IN (${boleh_.map(() => "?").join(",")}) AND (? IS NULL OR s.isu = ?)${staf ? "" : " AND n.status = 'disahkan'"} ORDER BY s.isu, s.berlaku_dari DESC, s.id DESC LIMIT 300`)
    .bind(...boleh_, isu, isu).all()).results.map(bentukSikap));
}

// Satu sikap + rantai versinya (yang digantikan dan penggantinya, urut berlaku_dari). null = tidak ada atau tidak boleh dilihat peminta (404 seragam).
export async function sikapBaca(env, akun, ref, { riwayat = false } = {}) {
  gDaftar(akun, "sikap_meti", "baca");
  if (!RE_REF_SIKAP.test(String(ref))) throw salah("ref tidak sah");
  const staf = STAF_SIKAP.includes(akun.peran);
  return tanpaTabel(async () => {
    const s = await env.DB.prepare(`SELECT ${SIKAP_PILIH}, s.id ${SIKAP_DARI} WHERE s.ref = ?`).bind(ref).first();
    if (!s || (!staf && (s.status === "draf" || !s.naskah_sah || (s.status === "dicabut" && !riwayat)))) return null;
    const [mundur, maju] = await env.DB.batch([
      env.DB.prepare("WITH RECURSIVE r(id, d) AS (SELECT menggantikan, 1 FROM sikap_meti WHERE id = ? AND menggantikan IS NOT NULL UNION ALL SELECT s.menggantikan, r.d + 1 FROM sikap_meti s JOIN r ON s.id = r.id WHERE s.menggantikan IS NOT NULL AND r.d < 20) SELECT s.ref, s.judul, s.status, s.berlaku_dari FROM sikap_meti s JOIN r ON s.id = r.id JOIN naskah n ON n.id = s.naskah_id WHERE ? = 1 OR (s.status <> 'draf' AND n.status = 'disahkan' AND (s.status <> 'dicabut' OR ? = 1))").bind(s.id, staf ? 1 : 0, riwayat ? 1 : 0),
      env.DB.prepare("WITH RECURSIVE r(id, d) AS (SELECT id, 1 FROM sikap_meti WHERE menggantikan = ? UNION ALL SELECT s.id, r.d + 1 FROM sikap_meti s JOIN r ON s.menggantikan = r.id WHERE r.d < 20) SELECT s.ref, s.judul, s.status, s.berlaku_dari FROM sikap_meti s JOIN r ON s.id = r.id JOIN naskah n ON n.id = s.naskah_id WHERE ? = 1 OR (s.status <> 'draf' AND n.status = 'disahkan' AND (s.status <> 'dicabut' OR ? = 1))").bind(s.id, staf ? 1 : 0, riwayat ? 1 : 0),
    ]);
    const lihat = () => true; // penyaringan non-staf ada di kueri rekursif (draf, naskah tak sah, dicabut tanpa riwayat tidak pernah keluar)
    const versi = [...mundur.results, { ref: s.ref, judul: s.judul, status: s.status, berlaku_dari: s.berlaku_dari, ini: true }, ...maju.results].filter(lihat).sort((a, b) => (a.berlaku_dari < b.berlaku_dari ? -1 : a.berlaku_dari > b.berlaku_dari ? 1 : 0));
    const { id, ...tanpaId } = s; void id;
    return { ...bentukSikap(tanpaId), versi };
  });
}

// d (sudah divalidasi rute): { isu, judul, pernyataan, naskah_ref, regulasi_ref?, konsultasi_id?, berlaku_dari, tinjau_ulang?, menggantikan_ref? }. Admin atau super. Hasil { ref }.
// ref baru dihitung di sini (server). Trigger menolak naskah tak sah, penggantian atas sikap yang tidak berlaku, dan penerus ganda.
export async function sikapSimpan(env, akun, d, ref = null) {
  gDaftar(akun, "sikap_meti", ref ? "ubah" : "tambah");
  if (!RE_ISU.test(String(d?.isu)) || !RE_REF_NASKAH.test(String(d?.naskah_ref)) || !tglSah(d?.berlaku_dari)) throw salah("sikap tidak sah");
  if (typeof d.judul !== "string" || d.judul.length < 5 || d.judul.length > 200 || typeof d.pernyataan !== "string" || d.pernyataan.length < 20 || d.pernyataan.length > 600) throw salah("sikap tidak sah");
  if (d.tinjau_ulang != null && (!tglSah(d.tinjau_ulang) || d.tinjau_ulang < d.berlaku_dari)) throw salah("tinjau ulang tidak sah");
  if (d.regulasi_ref != null && !/^[A-Za-z0-9_.:-]{1,80}$/.test(String(d.regulasi_ref))) throw salah("regulasi tidak sah");
  if (d.konsultasi_id != null && !/^[a-z0-9-]{2,60}$/.test(String(d.konsultasi_id))) throw salah("konsultasi tidak sah");
  if (d.menggantikan_ref != null && !RE_REF_SIKAP.test(String(d.menggantikan_ref))) throw salah("penggantian tidak sah");
  if (ref !== null && !RE_REF_SIKAP.test(String(ref))) throw salah("ref tidak sah");
  return tanpaTabel(async () => {
    const nk = await env.DB.prepare("SELECT id FROM naskah WHERE ref = ?").bind(d.naskah_ref).first();
    if (!nk) throw salah("naskah tidak ada");
    const gt = d.menggantikan_ref ? await env.DB.prepare("SELECT id FROM sikap_meti WHERE ref = ?").bind(d.menggantikan_ref).first() : null;
    if (d.menggantikan_ref && !gt) throw salah("sikap yang digantikan tidak ada");
    try {
      if (ref === null) {
        const baru = "sk-" + Date.now() + String(Math.floor(Math.random() * 1000)).padStart(3, "0");
        await env.DB.batch([
          env.DB.prepare("INSERT INTO sikap_meti (ref, isu, judul, pernyataan, naskah_id, regulasi_ref, konsultasi_id, berlaku_dari, tinjau_ulang, menggantikan, oleh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(baru, d.isu, d.judul, d.pernyataan, nk.id, d.regulasi_ref ?? null, d.konsultasi_id ?? null, d.berlaku_dari, d.tinjau_ulang ?? null, gt?.id ?? null, akun.id),
          env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tambah', 'sikap_meti', ?, ?)").bind(akun.id, akun.peran, baru, JSON.stringify({ ringkas: `sikap draf isu ${d.isu}` })),
        ]);
        return { ref: baru };
      }
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE sikap_meti SET isu = ?, judul = ?, pernyataan = ?, naskah_id = ?, regulasi_ref = ?, konsultasi_id = ?, berlaku_dari = ?, tinjau_ulang = ?, menggantikan = ?, diubah = MAX(unixepoch(), COALESCE(diubah, 0) + 1) WHERE ref = ? AND status = 'draf'")
          .bind(d.isu, d.judul, d.pernyataan, nk.id, d.regulasi_ref ?? null, d.konsultasi_id ?? null, d.berlaku_dari, d.tinjau_ulang ?? null, gt?.id ?? null, ref),
        jejakOrgA(env, akun, "ubah", "sikap_meti", ref, "ubah draf sikap"),
        // penyunting tercatat (0051): ia tidak boleh mengesahkan draf ini; changes() > 0 = jejak di atas terisi = UPDATE benar mengubah baris
        env.DB.prepare("INSERT OR IGNORE INTO sikap_penyunting (sikap_id, oleh) SELECT id, ? FROM sikap_meti WHERE ref = ? AND changes() > 0").bind(akun.id, ref),
      ]);
      return u.meta.changes ? { ref } : null; // null = bukan draf atau tidak ada
    } catch (e) { throw terjemah(e); }
  });
}

// pengurus atau super yang BUKAN pembuat dan BUKAN penyunting draf itu (trigger 0051 penjaga akhir). `diubah` = stempel draf yang dilihat pengesah (null bila belum pernah disunting);
// bila draf disunting sesudahnya, stempel berbeda = { ubah: 0, basi: true } (rute 409) dan pengesah harus membaca ulang. { ubah } 0 = bukan draf.
export async function sikapSetujui(env, akun, ref, diubah) {
  gDaftar(akun, "sikap_meti", "baca");
  gerbangAdm(akun, ["pengurus", "super"]);
  if (!RE_REF_SIKAP.test(String(ref))) throw salah("ref tidak sah");
  if (diubah !== null && !Number.isInteger(diubah)) throw salah("stempel diubah wajib (angka atau null)");
  return tanpaTabel(async () => {
    const s = await env.DB.prepare("SELECT s.id, s.oleh, s.status, s.diubah, EXISTS (SELECT 1 FROM sikap_penyunting x WHERE x.sikap_id = s.id AND x.oleh = ?) AS penyunting FROM sikap_meti s WHERE s.ref = ?").bind(akun.id, ref).first();
    if (!s) throw mk("tidak_ditemukan", 404, "sikap tidak ada");
    if (s.oleh === akun.id || s.penyunting) throw tolak("sikap: pengesah tidak boleh pembuat atau penyunting sikap itu");
    if ((s.diubah ?? null) !== diubah) return { ubah: 0, basi: true };
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE sikap_meti SET status = 'berlaku', disetujui_oleh = ?, disetujui_pada = unixepoch(), diubah = unixepoch() WHERE ref = ? AND status = 'draf' AND diubah IS ?").bind(akun.id, ref, diubah),
        jejakOrgA(env, akun, "tinjau", "sikap_meti", ref, "setujui sikap"),
      ]);
      return { ubah: u.meta.changes ? 1 : 0 };
    } catch (e) { throw terjemah(e); }
  });
}

// Cabut sikap yang berlaku, alasan 5..500 wajib. pengurus atau super. { ubah } 0 = bukan berlaku.
export async function sikapCabut(env, akun, ref, alasan) {
  gDaftar(akun, "sikap_meti", "baca");
  gerbangAdm(akun, ["pengurus", "super"]);
  if (!RE_REF_SIKAP.test(String(ref))) throw salah("ref tidak sah");
  const a = typeof alasan === "string" ? alasan.trim() : "";
  if (a.length < 5 || a.length > 500) throw salah("alasan wajib 5 sampai 500 karakter");
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare("UPDATE sikap_meti SET status = 'dicabut', alasan_cabut = ?, diubah = unixepoch() WHERE ref = ? AND status = 'berlaku'").bind(a, ref),
        jejakOrgA(env, akun, "cabut", "sikap_meti", ref, "cabut sikap"),
      ]);
      return { ubah: u.meta.changes ? 1 : 0 };
    } catch (e) { throw terjemah(e); }
  });
}
