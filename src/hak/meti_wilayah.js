// src/hak/meti_wilayah.js: fungsi domain meti_wilayah di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { ADM_HAK, gerbangAdm, gerbangMasuk, salah, tanpaTabel, terjemah } from "./inti.js";

/* ========================= METI Wilayah 0015 ========================= */
// Semua akun masuk membaca status/profil (hanya kontak RESMI kantor; tidak ada kolom nomor pribadi). Tulis: akun masuk mengajukan, admin menyunting dan menyetujui tahap.
// Hasil null = migrasi 0015 belum diterapkan (rute membalas 503).
export const STATUS_MW = ["berdiri", "segera", "rencana", "belum"];
export const TAHAP_MW = ["diajukan", "ditinjau", "sk_terbit", "pelantikan", "berdiri"];
const KOLOM_MW = ["status", "ketua", "sekretaris", "bendahara", "sekretariat", "kontak_surel", "kontak_telp", "sk_nomor", "sk_tanggal", "masa_bakti", "tgl_pelantikan", "bidang", "sumber", "status_per"];
const MW_PUBLIK = "kode_prov, status, ketua, sekretaris, bendahara, sekretariat, kontak_surel, kontak_telp, sk_nomor, sk_tanggal, masa_bakti, tgl_pelantikan, bidang, sumber, status_per, diubah";
const BUKA_MW = "('diajukan','ditinjau','sk_terbit','pelantikan')";
const urai = (s, bawaan) => { try { const v = JSON.parse(s); return v ?? bawaan; } catch { return bawaan; } };
const bidangMw = (r) => { const b = urai(r.bidang, []); return { ...r, bidang: Array.isArray(b) ? b : [] }; };
const jejakMw = (aksi, tabel, idSql, kondisi = "changes() > 0") =>
  `INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, '${aksi}', '${tabel}', ${idSql}, ? WHERE ${kondisi}`;
const ringkasJ = (s) => JSON.stringify({ ringkas: String(s).slice(0, 300) });

export async function metiWilayahDaftar(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT ${MW_PUBLIK} FROM meti_wilayah ORDER BY kode_prov`).all()).results.map(bidangMw));
}
export async function metiWilayahBaca(env, akun, kode) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [r, a] = await env.DB.batch([
      env.DB.prepare(`SELECT ${MW_PUBLIK} FROM meti_wilayah WHERE kode_prov = ?`).bind(kode),
      env.DB.prepare("SELECT id, status, catatan, waktu, diubah, json_array_length(berkas) AS n_berkas FROM meti_wilayah_ajuan WHERE kode_prov = ? AND akun_id = ? ORDER BY id DESC LIMIT 5").bind(kode, akun.id),
    ]);
    return { wilayah: r.results[0] ? bidangMw(r.results[0]) : null, ajuan_saya: a.results };
  });
}
// Satu ajuan terbuka per akun per provinsi, maks 3 terbuka per akun, tidak untuk provinsi yang sudah berdiri. null = tabel belum ada; false = ditolak aturan.
export async function metiWilayahAjuanBaru(env, akun, { kode, isi }) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [ins] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO meti_wilayah_ajuan (kode_prov, akun_id, isi) SELECT ?1, ?2, ?3
          WHERE NOT EXISTS (SELECT 1 FROM meti_wilayah WHERE kode_prov = ?1 AND status = 'berdiri')
          AND NOT EXISTS (SELECT 1 FROM meti_wilayah_ajuan WHERE kode_prov = ?1 AND akun_id = ?2 AND status IN ${BUKA_MW})
          AND (SELECT COUNT(*) FROM meti_wilayah_ajuan WHERE akun_id = ?2 AND status IN ${BUKA_MW}) < 3`).bind(kode, akun.id, JSON.stringify(isi)),
        env.DB.prepare(jejakMw("tambah", "meti_wilayah_ajuan", "CAST(last_insert_rowid() AS TEXT)")).bind(akun.id, akun.peran, ringkasJ("ajuan METI Wilayah " + kode)),
      ]);
      return ins.meta.changes > 0 ? { id: ins.meta.last_row_id } : false;
    } catch (e) { throw terjemah(e); }
  });
}
export async function metiWilayahBerkasTambah(env, akun, id, meta) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare(`UPDATE meti_wilayah_ajuan SET berkas = json_insert(berkas, '$[#]', json(?)), diubah = unixepoch()
          WHERE id = ? AND akun_id = ? AND status IN ('diajukan','ditinjau') AND json_array_length(berkas) < 5`).bind(JSON.stringify(meta), id, akun.id),
        env.DB.prepare(jejakMw("tambah", "meti_wilayah_ajuan", "?"))
          .bind(akun.id, akun.peran, String(id), ringkasJ("berkas ajuan " + id)),
      ]);
      return u.meta.changes > 0;
    } catch (e) { throw terjemah(e); }
  });
}
// Pemilik atau admin. Admin dan pemilik melihat isi (memuat kontak pengaju); respons publik tidak pernah lewat sini.
export async function metiWilayahAjuanBaca(env, akun, id) {
  gerbangMasuk(akun);
  const adm = ADM_HAK.includes(akun.peran);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT id, kode_prov, akun_id, isi, berkas, status, catatan, waktu, diubah FROM meti_wilayah_ajuan WHERE id = ?" + (adm ? "" : " AND akun_id = ?"))
      .bind(...(adm ? [id] : [id, akun.id])).first();
    return r ? { ...r, isi: urai(r.isi, {}), berkas: urai(r.berkas, []) } : false;
  });
}
export async function metiWilayahAjuanSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT id, kode_prov, status, catatan, waktu, diubah, json_array_length(berkas) AS n_berkas FROM meti_wilayah_ajuan WHERE akun_id = ? ORDER BY id DESC LIMIT 20").bind(akun.id).all()).results);
}
export async function metiWilayahAdmin(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    const [w, a] = await env.DB.batch([
      env.DB.prepare(`SELECT ${MW_PUBLIK} FROM meti_wilayah ORDER BY kode_prov`),
      env.DB.prepare("SELECT a.id, a.kode_prov, a.status, a.catatan, a.waktu, a.diubah, a.isi, a.berkas, a.akun_id, k.nama AS akun_nama, k.surel AS akun_surel FROM meti_wilayah_ajuan a LEFT JOIN akun k ON k.id = a.akun_id ORDER BY a.id DESC LIMIT 100"),
    ]);
    return { wilayah: w.results.map(bidangMw), ajuan: a.results.map((x) => ({ ...x, isi: urai(x.isi, {}), berkas: urai(x.berkas, []) })) };
  });
}
// Sunting langsung oleh admin: hanya kolom daftar putih; nilai null mengosongkan. Jejak mencatat nama kolom, bukan isi.
export async function metiWilayahUbah(env, akun, kode, data) {
  gerbangAdm(akun);
  const kol = Object.keys(data).filter((k) => KOLOM_MW.includes(k));
  if (!kol.length) throw salah("tidak ada kolom sah");
  if (data.status !== undefined && !STATUS_MW.includes(data.status)) throw salah("status tidak sah");
  const nilai = kol.map((k) => (k === "bidang" ? JSON.stringify(data[k] ?? []) : data[k] ?? null));
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO meti_wilayah (kode_prov, ${kol.join(", ")}, diubah_oleh) VALUES (?, ${kol.map(() => "?").join(", ")}, ?)
          ON CONFLICT (kode_prov) DO UPDATE SET ${kol.map((k) => `${k} = excluded.${k}`).join(", ")}, diubah = unixepoch(), diubah_oleh = excluded.diubah_oleh`).bind(kode, ...nilai, akun.id),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'ubah', 'meti_wilayah', ?, ?)").bind(akun.id, akun.peran, kode, JSON.stringify({ kolom: kol })),
      ]);
      return true;
    } catch (e) { throw terjemah(e); }
  });
}
const PERINGKAT = "(CASE %s WHEN 'berdiri' THEN 3 WHEN 'segera' THEN 2 WHEN 'rencana' THEN 1 ELSE 0 END)";
const STATUS_TAHAP = { ditinjau: "rencana", sk_terbit: "segera", pelantikan: "segera", berdiri: "berdiri" };
// Admin menyetujui tahap berikutnya (atau menolak). Atomik: semua pernyataan bersyarat pada status ajuan sebelumnya. true = pindah; false = status tak cocok.
export async function metiWilayahTahap(env, akun, id, ke, d = {}) {
  gerbangAdm(akun);
  const ditolak = ke === "ditolak", urut = TAHAP_MW.indexOf(ke);
  if (!ditolak && urut < 1) throw salah("tahap tidak sah");
  const prev = ditolak ? null : TAHAP_MW[urut - 1], tgl = new Date().toISOString().slice(0, 10);
  const syarat = ditolak ? `status IN ${BUKA_MW}` : "status = ?";
  const ringkas = ringkasJ(`ajuan ${id}: ${ke}`);
  const s = [];
  if (!ditolak) {
    const timpa = ke === "berdiri" ? 1 : 0, pilih = (k) => `CASE WHEN ?11 = 1 THEN COALESCE(excluded.${k}, meti_wilayah.${k}) ELSE COALESCE(meti_wilayah.${k}, excluded.${k}) END`;
    s.push(env.DB.prepare(`INSERT INTO meti_wilayah (kode_prov, status, ketua, sekretaris, bendahara, sekretariat, bidang, sk_nomor, sk_tanggal, masa_bakti, tgl_pelantikan, sumber, status_per, diubah, diubah_oleh)
      SELECT a.kode_prov, ?1, json_extract(a.isi, '$.ketua'), json_extract(a.isi, '$.sekretaris'), json_extract(a.isi, '$.bendahara'), json_extract(a.isi, '$.sekretariat'), COALESCE(json_extract(a.isi, '$.bidang'), '[]'),
        ?2, ?3, ?4, ?5, ?6, ?7, unixepoch(), ?8 FROM meti_wilayah_ajuan a WHERE a.id = ?9 AND a.status = ?10
      ON CONFLICT (kode_prov) DO UPDATE SET
        status = CASE WHEN ${PERINGKAT.replace("%s", "excluded.status")} > ${PERINGKAT.replace("%s", "meti_wilayah.status")} THEN excluded.status ELSE meti_wilayah.status END,
        ketua = ${pilih("ketua")}, sekretaris = ${pilih("sekretaris")}, bendahara = ${pilih("bendahara")}, sekretariat = ${pilih("sekretariat")},
        bidang = CASE WHEN (?11 = 1 AND excluded.bidang <> '[]') OR meti_wilayah.bidang = '[]' THEN excluded.bidang ELSE meti_wilayah.bidang END,
        sk_nomor = COALESCE(excluded.sk_nomor, meti_wilayah.sk_nomor), sk_tanggal = COALESCE(excluded.sk_tanggal, meti_wilayah.sk_tanggal),
        masa_bakti = COALESCE(excluded.masa_bakti, meti_wilayah.masa_bakti), tgl_pelantikan = COALESCE(excluded.tgl_pelantikan, meti_wilayah.tgl_pelantikan),
        sumber = excluded.sumber, status_per = excluded.status_per, diubah = unixepoch(), diubah_oleh = excluded.diubah_oleh`)
      .bind(STATUS_TAHAP[ke], d.sk_nomor ?? null, d.sk_tanggal ?? null, d.masa_bakti ?? null, d.tgl_pelantikan ?? null, `Pengajuan ${id} disetujui admin (${ke})`, tgl, akun.id, id, prev, timpa));
    s.push(env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'meti_wilayah', a.kode_prov, ? FROM meti_wilayah_ajuan a WHERE a.id = ? AND a.status = ? AND changes() > 0")
      .bind(akun.id, akun.peran, ringkas, id, prev));
  }
  s.push(env.DB.prepare(`UPDATE meti_wilayah_ajuan SET status = ?, catatan = COALESCE(?, catatan), diubah = unixepoch() WHERE id = ? AND ${syarat}`).bind(ke, d.catatan ?? null, id, ...(ditolak ? [] : [prev])));
  s.push(env.DB.prepare(jejakMw("tinjau", "meti_wilayah_ajuan", "?")).bind(akun.id, akun.peran, String(id), ringkas));
  return tanpaTabel(async () => {
    try { const r = await env.DB.batch(s); return r[r.length - 2].meta.changes > 0; } catch (e) { throw terjemah(e); }
  });
}

/* ---------- syarat pembentukan (0085, R-11): langkah "syarat lengkap" di antara diajukan dan ditinjau ---------- */
export const SYARAT_MW = ["anggota", "cakupan", "ketua", "sekretaris", "bendahara"];
const N_LENGKAP = `(SELECT COUNT(*) FROM wilayah_syarat s WHERE s.ajuan_id = a.id AND s.status = 'terpenuhi')`;

// Pemilik ajuan atau admin. false = ajuan tak terlihat; null = migrasi belum diterapkan.
export async function metiWilayahSyarat(env, akun, id) {
  const a = await metiWilayahAjuanBaca(env, akun, id);
  if (!a) return a;
  return tanpaTabel(async () => {
    const r = (await env.DB.prepare("SELECT kode, status, bukti FROM wilayah_syarat WHERE ajuan_id = ?").bind(id).all()).results;
    const syarat = SYARAT_MW.map((kode) => r.find((x) => x.kode === kode) ?? { kode, status: "belum", bukti: null });
    return { ajuan_id: a.id, kode_prov: a.kode_prov, status: a.status, lengkap: syarat.every((x) => x.status === "terpenuhi"), syarat };
  });
}
export async function metiWilayahSyaratSimpan(env, akun, id, { kode, status, bukti }) {
  gerbangAdm(akun);
  return tanpaTabel(async () => {
    try {
      const [u] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO wilayah_syarat (ajuan_id, kode, status, bukti, oleh) SELECT id, ?2, ?3, ?4, ?5 FROM meti_wilayah_ajuan WHERE id = ?1 AND status IN ${BUKA_MW}
          ON CONFLICT (ajuan_id, kode) DO UPDATE SET status = excluded.status, bukti = excluded.bukti, oleh = excluded.oleh, diubah = unixepoch()`).bind(id, kode, status, bukti, akun.id),
        env.DB.prepare(jejakMw("tinjau", "meti_wilayah_ajuan", "?")).bind(akun.id, akun.peran, String(id), ringkasJ(`syarat ${kode}: ${status}`)),
      ]);
      return u.meta.changes > 0;
    } catch (e) { throw terjemah(e); }
  });
}
// Syarat yang menahan ajuan "diajukan" pindah ke "ditinjau". Tabel 0085 belum ada = tidak menahan (alur lama).
export async function metiWilayahSyaratKurang(env, akun, id) {
  gerbangAdm(akun);
  return (await tanpaTabel(async () => {
    const r = await env.DB.prepare(`SELECT json_group_array(s.kode) AS ada FROM meti_wilayah_ajuan a LEFT JOIN wilayah_syarat s ON s.ajuan_id = a.id AND s.status = 'terpenuhi' WHERE a.id = ? AND a.status = 'diajukan' GROUP BY a.id`).bind(id).first();
    return r ? SYARAT_MW.filter((k) => !JSON.parse(r.ada).includes(k)) : [];
  }, true)) ?? [];
}
// Peta: tahap terjauh ajuan terbuka per provinsi. Hanya kode provinsi dan tahap, tanpa data pengaju.
export async function metiWilayahProses(env, akun) {
  gerbangMasuk(akun);
  const q = (n) => env.DB.prepare(`SELECT a.kode_prov, a.status, ${n} AS n FROM meti_wilayah_ajuan a WHERE a.status IN ${BUKA_MW}`).all();
  const baris = (await tanpaTabel(async () => (await q(N_LENGKAP)).results, true)) ?? (await tanpaTabel(async () => (await q("0")).results));
  const urut = ["diajukan", "syarat_lengkap", ...TAHAP_MW.slice(1)], hasil = new Map();
  for (const b of baris) {
    const t = b.status === "diajukan" && b.n === SYARAT_MW.length ? "syarat_lengkap" : b.status;
    if (urut.indexOf(t) > urut.indexOf(hasil.get(b.kode_prov))) hasil.set(b.kode_prov, t);
  }
  return hasil;
}
