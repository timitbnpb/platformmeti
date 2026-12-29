// src/hak/ikuti.js: fungsi domain ikuti di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { NAMA_TEKNOLOGI } from "../util.js";
import { gerbangMasuk, kini, salah, tanpaTabel, terjemah } from "./inti.js";
import { kBoleh, konsKabar } from "./konsultasi.js";

/* ========================= Ikuti + Portal pembaruan 0019 ========================= */
// ikuti: preferensi pribadi akun (akun_id selalu dari sesi), tanpa jejak (log audit hanya tulisan kurasi, R11 2.16). Portal: klaim organisasi dan ajuan
// dikurasi admin; tiap tulis = batch([tulis, jejak]); jejak memuat jenis/id saja, bukan isi. Hasil null = migrasi 0019 belum diterapkan (rute membalas 503).
export const JENIS_IKUTI = ["proyek", "organisasi", "provinsi", "regulasi", "tender", "topik", "teknologi"]; // teknologi: 0053, ref = kode NAMA_TEKNOLOGI
export const JENIS_AJUAN = ["profil", "proyek_baru", "proyek_status"];
export const RE_REF_IKUTI = /^[A-Za-z0-9_.:-]{1,80}$/, RE_ID_ORG = /^[A-Za-z0-9_-]{2,60}$/;
export const TABEL_ORG = { klaim: "org_klaim", ajuan: "org_ajuan", wilayah: "wilayah_ajuan", orang: "orang_klaim" };
const sahIkuti = (jenis, ref) => {
  if (!JENIS_IKUTI.includes(jenis) || typeof ref !== "string" || !RE_REF_IKUTI.test(ref) || (jenis === "provinsi" && !/^\d{2}$/.test(ref))
    || (jenis === "teknologi" && !Object.hasOwn(NAMA_TEKNOLOGI, ref))) throw salah("ikuti tidak sah");
};

export async function ikutiDaftar(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [b, l] = await env.DB.batch([
      env.DB.prepare("SELECT jenis, ref, dibuat FROM ikuti WHERE akun_id = ? ORDER BY dibuat DESC, ref LIMIT 200").bind(akun.id),
      env.DB.prepare("SELECT waktu FROM ikuti_lihat WHERE akun_id = ?").bind(akun.id),
    ]);
    // pilihan pengingat surel per hal (0041); tabel belum ada = semua mati
    const pilih = await tanpaTabel(async () => (await env.DB.prepare("SELECT jenis, ref FROM ikuti_surel WHERE akun_id = ?").bind(akun.id).all()).results);
    const hidup = new Set((pilih ?? []).map((x) => x.jenis + "|" + x.ref));
    return { baris: b.results.map((x) => ({ ...x, surel: hidup.has(x.jenis + "|" + x.ref) })), lihat: l.results[0]?.waktu ?? 0 };
  });
}

export async function ikutiSet(env, akun, jenis, ref, ikut) {
  gerbangMasuk(akun);
  sahIkuti(jenis, ref);
  return tanpaTabel(async () => {
    try {
      // Mengikuti dokumen konsultasi: hanya yang terbit (staf konsultasi_putus boleh semua).
      if (ikut && jenis === "regulasi" && ref.startsWith("kons:") && !kBoleh(akun, "ubah", "konsultasi_putus")) {
        const d = await env.DB.prepare("SELECT 1 AS x FROM kons_dokumen WHERE id = ? AND status = 'terbit'").bind(ref.slice(5)).first();
        if (!d) return { ubah: 0 };
      }
      const r = await (ikut
        ? env.DB.prepare("INSERT INTO ikuti (akun_id, jenis, ref) VALUES (?, ?, ?) ON CONFLICT DO NOTHING")
        : env.DB.prepare("DELETE FROM ikuti WHERE akun_id = ? AND jenis = ? AND ref = ?")).bind(akun.id, jenis, ref).run();
      if (!ikut) await tanpaTabel(() => env.DB.prepare("DELETE FROM ikuti_surel WHERE akun_id = ? AND jenis = ? AND ref = ?").bind(akun.id, jenis, ref).run()); // berhenti mengikuti = pengingatnya ikut mati
      return { ubah: r.meta.changes };
    } catch (e) { throw terjemah(e); }
  });
}

// Pilihan "kirimi saya surel" untuk SATU hal yang sedang diikuti (F65-215). Bawaan mati; hanya bisa dinyalakan untuk hal yang benar-benar diikuti akun ini.
export async function ikutiSurelSet(env, akun, jenis, ref, aktif) {
  gerbangMasuk(akun);
  sahIkuti(jenis, ref);
  if (jenis === "teknologi") throw salah("pengingat surel teknologi belum ada"); // ikuti_surel (0041) tidak menerima jenis ini
  if (typeof aktif !== "boolean") throw salah("pilihan tidak sah");
  return tanpaTabel(async () => {
    const r = await (aktif
      ? env.DB.prepare("INSERT OR IGNORE INTO ikuti_surel (akun_id, jenis, ref) SELECT akun_id, jenis, ref FROM ikuti WHERE akun_id = ? AND jenis = ? AND ref = ?")
      : env.DB.prepare("DELETE FROM ikuti_surel WHERE akun_id = ? AND jenis = ? AND ref = ?")).bind(akun.id, jenis, ref).run();
    const ada = aktif ? !!(await env.DB.prepare("SELECT 1 AS x FROM ikuti_surel WHERE akun_id = ? AND jenis = ? AND ref = ?").bind(akun.id, jenis, ref).first()) : true;
    return { ubah: r.meta.changes, ada };
  });
}

export async function ikutiLihat(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    await env.DB.prepare("INSERT INTO ikuti_lihat (akun_id, waktu) VALUES (?, unixepoch()) ON CONFLICT (akun_id) DO UPDATE SET waktu = excluded.waktu").bind(akun.id).run();
    return { ok: true };
  });
}

// Perubahan sejak `sejak` (detik) pada entitas yang diikuti, dari D1: ajuan portal yang disetujui dan koreksi publik yang disetujui. Urut terbaru; maks `batas`.
export async function ikutiPerubahan(env, akun, sejak, batas = 60) {
  gerbangMasuk(akun);
  const dari = Math.max(0, Math.floor(Number(sejak) || 0)), n = Math.min(Math.max(Number(batas) || 60, 1), 100);
  return tanpaTabel(async () => {
    const portal = await env.DB.prepare(
      "SELECT 'portal' AS tipe, a.id, a.organisasi_id, a.jenis, a.proyek_id, a.diputus_pada AS waktu FROM org_ajuan a WHERE a.status = 'setuju' AND a.diputus_pada >= ? AND " +
      "(EXISTS (SELECT 1 FROM ikuti i WHERE i.akun_id = ? AND i.jenis = 'organisasi' AND i.ref = a.organisasi_id) OR " +
      "(a.proyek_id IS NOT NULL AND EXISTS (SELECT 1 FROM ikuti i WHERE i.akun_id = ? AND i.jenis = 'proyek' AND i.ref = a.proyek_id))) ORDER BY a.diputus_pada DESC, a.id DESC LIMIT ?")
      .bind(dari, akun.id, akun.id, n).all();
    const koreksi = await tanpaTabel(() => env.DB.prepare(
      "SELECT 'koreksi' AS tipe, k.id, k.entitas, k.entitas_id, k.kolom, k.diputus_pada AS waktu FROM koreksi_usul k WHERE k.status = 'setuju' AND k.kolom NOT IN ('gabung_ke', 'beda') AND k.diputus_pada >= ? AND " +
      "EXISTS (SELECT 1 FROM ikuti i WHERE i.akun_id = ? AND i.jenis = k.entitas AND i.ref = k.entitas_id) ORDER BY k.diputus_pada DESC, k.id DESC LIMIT ?")
      .bind(dari, akun.id, n).all(), true);
    const kons = (await konsKabar(env, akun, dari, n)) ?? [];
    // Perubahan status regulasi yang diikuti (0054, dicatat cron dari potret regulasi).
    const regst = await tanpaTabel(() => env.DB.prepare(
      "SELECT 'regstatus' AS tipe, r.ref, r.status, r.status_lama, r.berubah_pada AS waktu FROM regulasi_status r WHERE r.berubah_pada >= ? AND " +
      "EXISTS (SELECT 1 FROM ikuti i WHERE i.akun_id = ? AND i.jenis = 'regulasi' AND i.ref = r.ref) ORDER BY r.berubah_pada DESC LIMIT ?")
      .bind(dari, akun.id, n).all(), true);
    return [...portal.results, ...(koreksi?.results ?? []), ...kons, ...(regst?.results ?? [])].sort((a, b) => b.waktu - a.waktu).slice(0, n);
  }, true);
}

// Jalur sistem (cron, 0054): bandingkan status regulasi di potret dengan status tercatat, HANYA untuk regulasi yang diikuti seseorang.
// peta: Map(ref -> status) dari potret regulasi. Baris baru = garis dasar (tanpa butir); status beda = status_lama + berubah_pada (butir lonceng).
// Hasil { dasar, berubah } | null (tabel belum ada).
export async function regulasiStatusCatat(env, peta, sekarang = kini()) {
  return tanpaTabel(async () => {
    const ikut = (await env.DB.prepare("SELECT DISTINCT i.ref, r.status FROM ikuti i LEFT JOIN regulasi_status r ON r.ref = i.ref WHERE i.jenis = 'regulasi' AND i.ref NOT LIKE 'kons:%' LIMIT 5000").all()).results;
    const s = [];
    let dasar = 0, berubah = 0;
    for (const x of ikut) {
      const st = peta.get(x.ref);
      if (typeof st !== "string" || !st || st.length > 30) continue;
      if (x.status == null) { dasar++; s.push(env.DB.prepare("INSERT OR IGNORE INTO regulasi_status (ref, status, diperiksa) VALUES (?, ?, ?)").bind(x.ref, st, sekarang)); }
      else if (x.status !== st) { berubah++; s.push(env.DB.prepare("UPDATE regulasi_status SET status_lama = status, status = ?, berubah_pada = ?, diperiksa = ? WHERE ref = ? AND status <> ?").bind(st, sekarang, sekarang, x.ref, st)); }
    }
    for (let i = 0; i < s.length; i += 100) await env.DB.batch(s.slice(i, i + 100));
    return { dasar, berubah };
  });
}
