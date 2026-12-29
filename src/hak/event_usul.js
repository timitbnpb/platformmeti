// src/hak/event_usul.js: event buatan anggota dan perusahaan (0074) serta undangannya. Pembuat memegang miliknya; akun lain hanya yang tayang dan boleh dilihatnya; admin memutus.
// Bukan milik dan bukan untuk akun itu = seolah tidak ada. Tabel belum ada = galat 503 fitur_belum_aktif, kecuali pembaca lunak eventUsulLihat (null).
import { gerbangLingkup, gerbangMasuk, tanpaTabel, terjemah } from "./inti.js";
import { dirAnggotaDaftar } from "./direktori_anggota.js";
import { orgBerhak } from "./org.js";

export const EVENT_USUL_STATUS = ["menunggu", "tayang", "ditolak", "batal"], EVENT_USUL_MAKS_UNDANG = 200;
export const EVENT_USUL_ISI = ["organisasi_id", "organisasi_nama", "judul", "jenis", "tanggal", "akhir", "jam_mulai", "jam_selesai", "mode", "lokasi", "prov", "tautan", "uraian", "terlihat"];
const PER = 20, hal1 = (h) => Math.min(Math.max(Number(h) || 1, 1), 10000), adm = (akun) => (["admin", "super"].includes(akun.peran) ? 1 : 0);
const HARI_INI = "date('now', '+7 hours')"; // WIB
const jejak = (env, akun, aksi, tabel, id, ringkas) => env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, ?, ?, COALESCE(?, CAST(last_insert_rowid() AS TEXT)), ? WHERE changes() > 0")
  .bind(akun.id, akun.peran, aksi, tabel, id == null ? null : String(id), JSON.stringify({ ringkas }));
// ?1 = akun, ?2 = admin (1/0). Blokir di kotak masuk juga menutup event undangan dari orang itu, supaya undangan tidak jadi jalan lain untuk mengganggu.
const TANPA_BLOKIR = "NOT EXISTS (SELECT 1 FROM surat_percakapan c WHERE c.status = 'diblokir' AND ((c.pembuat = ?1 AND (c.tujuan_akun = u.akun_id OR c.tujuan_org = u.organisasi_id)) OR (c.pembuat = u.akun_id AND c.tujuan_akun = ?1)))";
const TERLIHAT = `u.status = 'tayang' AND (u.terlihat = 'akun' OR u.akun_id = ?1 OR ?2 = 1 OR EXISTS (SELECT 1 FROM event_undang g WHERE g.event_usul_id = u.id AND g.akun_id = ?1 AND ${TANPA_BLOKIR}))`;
const jamTeks = (r) => (r.jam_mulai ? `${r.jam_mulai.replace(":", ".")}${r.jam_selesai ? "-" + r.jam_selesai.replace(":", ".") : ""} WIB` : null);
// Bentuk baris sama dengan public/data/kalender.json; `usul` dan `mode` menandai event buatan anggota. Tautan daring tidak pernah ikut di sini.
const bentukAcara = (r) => ({ id: r.slug, slug: r.slug, tanggal: r.tanggal, akhir: r.akhir, judul: r.judul, jenis: r.jenis, jam: jamTeks(r), lokasi: r.lokasi, prov: r.prov, deskripsi: r.uraian, sumber: [],
  penyelenggara: [r.organisasi_nama ?? r.nama], keterbukaan: r.terlihat === "undangan" ? "undangan" : null, poster: r.poster ? { file: `/api/event-usul/${r.id}/poster?v=${r.versi}`, hak: r.organisasi_nama ?? r.nama } : null,
  usul: r.id, mode: r.mode, organisasi_id: r.organisasi_id, milik: !!r.milik });

/** Event tayang yang boleh dilihat akun ini, bentuk kalender. Dengan slug: paling banyak satu. null = tabel belum ada.
    ponytail: 500 terbaru; di atas itu perlu saringan tanggal dari layar. */
export async function eventUsulLihat(env, akun, slug = null) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT u.*, a.nama, u.akun_id = ?1 AS milik FROM event_usul u JOIN akun a ON a.id = u.akun_id WHERE ${TERLIHAT} AND (?3 IS NULL OR u.slug = ?3) ORDER BY u.tanggal DESC, u.id DESC LIMIT 500`)
    .bind(akun.id, adm(akun), slug).all()).results.map(bentukAcara), true);
}
/** Judul dan tanggal untuk sertifikat publik. Tanpa sesi: rute WAJIB sudah mencocokkan token sertifikat lebih dulu. */
export async function eventUsulSertifikat(env, slug) {
  return tanpaTabel(() => env.DB.prepare("SELECT judul, tanggal FROM event_usul WHERE slug = ? AND status = 'tayang'").bind(slug).first(), true);
}
/** { slug: tautan daring } untuk event tayang yang diikuti akun ini (sudah terdaftar). */
export async function eventUsulTautan(env, akun) {
  gerbangMasuk(akun);
  const r = await tanpaTabel(() => env.DB.prepare("SELECT u.slug, u.tautan FROM event_usul u JOIN event_daftar d ON d.event_id = u.slug AND d.akun_id = ? AND d.status = 'terdaftar' WHERE u.status = 'tayang' AND u.tautan IS NOT NULL").bind(akun.id).all(), true);
  return Object.fromEntries((r?.results ?? []).map((x) => [x.slug, x.tautan]));
}

const milikku = (env, akun, id) => env.DB.prepare(`SELECT *, akhir < ${HARI_INI} AS lewat FROM event_usul WHERE id = ? AND akun_id = ?`).bind(Number(id), akun.id).first();
const HITUNG_DAFTAR = "(SELECT coalesce(sum(jumlah), 0) FROM event_daftar d WHERE d.event_id = u.slug AND d.status = 'terdaftar') AS terdaftar, (SELECT COUNT(*) FROM event_undang g WHERE g.event_usul_id = u.id) AS diundang";
const tampil = ({ poster, poster_tipe, akun_id, diputus_oleh, ...r }) => ({ ...r, poster: poster ? `/api/event-usul/${r.id}/poster?v=${r.versi}` : null });

export async function eventUsulMilik(env, akun, hal = 1) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT u.*, u.akhir < ${HARI_INI} AS lewat, ${HITUNG_DAFTAR} FROM event_usul u WHERE u.akun_id = ? ORDER BY u.id DESC LIMIT ${PER} OFFSET ?`).bind(akun.id, (hal1(hal) - 1) * PER),
      env.DB.prepare("SELECT COUNT(*) AS n FROM event_usul WHERE akun_id = ?").bind(akun.id),
    ]);
    return { baris: b.results.map(tampil), total: c.results[0].n, per: PER };
  });
}
const bolehOrg = async (env, akun, d) => !d.organisasi_id || orgBerhak(env, akun.id, d.organisasi_id);

export async function eventUsulBuat(env, akun, slug, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    if (!(await bolehOrg(env, akun, d))) return { bukanPengelola: true };
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO event_usul (slug, akun_id, kuota, ${EVENT_USUL_ISI.join(", ")}) VALUES (${Array(EVENT_USUL_ISI.length + 3).fill("?").join(", ")})`).bind(slug, akun.id, d.kuota, ...EVENT_USUL_ISI.map((k) => d[k])),
        jejak(env, akun, "tambah", "event_usul", null, "draf event"),
      ]);
      return { id: r.meta.last_row_id, slug, status: "draf" };
    } catch (e) { throw terjemah(e); }
  });
}
// d berisi EVENT_USUL_ISI + kuota, atau { poster, poster_tipe }. Isi berubah: tayang -> menunggu, ditolak -> draf. Hanya kuota berubah: status tetap.
export async function eventUsulUbah(env, akun, id, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const u = await milikku(env, akun, id);
    if (!u) return { tidakAda: true };
    if (u.status === "batal" || (u.status === "tayang" && u.lewat)) return { konflik: true };
    const n = { ...u, ...d };
    if (!(await bolehOrg(env, akun, n))) return { bukanPengelola: true };
    const kolom = [...EVENT_USUL_ISI, "poster", "poster_tipe"], berubah = kolom.some((k) => n[k] !== u[k]);
    if (n.kuota !== u.kuota && n.kuota !== null && (await env.DB.prepare("SELECT coalesce(sum(jumlah), 0) AS n FROM event_daftar WHERE event_id = ? AND status = 'terdaftar'").bind(u.slug).first()).n > n.kuota) return { kuotaKurang: true };
    const status = !berubah ? u.status : u.status === "tayang" ? "menunggu" : u.status === "ditolak" ? "draf" : u.status;
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare(`UPDATE event_usul SET ${kolom.map((k) => k + " = ?").join(", ")}, kuota = ?, status = ?, versi = versi + ?, dikirim_pada = CASE WHEN ? = 'menunggu' THEN unixepoch() ELSE dikirim_pada END, diubah = unixepoch() WHERE id = ? AND status = ? AND versi = ?`)
          .bind(...kolom.map((k) => n[k]), n.kuota, status, berubah ? 1 : 0, status, u.id, u.status, u.versi),
        jejak(env, akun, "ubah", "event_usul", u.id, status === u.status ? "event disunting" : "event disunting, " + status),
        // REKOMENDASI-150 57: jadwal atau tempat berubah = kabar ke pendaftar (WHERE changes() > 0 di jejak(), jadi mengikuti UPDATE).
        env.DB.prepare("UPDATE event_atur SET kuota = ?, diubah = unixepoch() WHERE event_id = ? AND ? = 'tayang' AND changes() > 0").bind(n.kuota, u.slug, status),
        jejak(env, akun, "ubah", "event_atur", u.slug, "kuota dari pembuat event"),
        // REKOMENDASI-150 57: jadwal atau tempat event yang PERNAH tayang (punya event_atur) berubah = ditandai; kabarnya dikirim saat admin
        // menyetujui ulang (eventUsulPutus), supaya pendaftar tidak diarahkan ke event yang sedang tidak tampil.
        ...(["tanggal", "akhir", "jam_mulai", "jam_selesai", "mode", "lokasi", "tautan"].some((k) => (n[k] ?? null) !== (u[k] ?? null)) ? [env.DB.prepare(
          "INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?1, ?2, 'ubah', 'acara_tunda', ?3, '{\"ringkas\":\"jadwal\"}' WHERE EXISTS (SELECT 1 FROM event_atur WHERE event_id = ?3) AND EXISTS (SELECT 1 FROM event_usul WHERE id = ?4 AND versi = ?5)")
          .bind(akun.id, akun.peran, u.slug, u.id, u.versi + 1)] : []),
      ]);
      return r.meta.changes ? { status, posterLama: u.poster !== n.poster ? u.poster : null } : { konflik: true };
    } catch (e) { throw terjemah(e); }
  });
}
export async function eventUsulKirim(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const u = await milikku(env, akun, id);
    if (!u) return { tidakAda: true };
    if (!["draf", "ditolak"].includes(u.status) || u.lewat) return { konflik: true };
    if (!(await bolehOrg(env, akun, u))) return { bukanPengelola: true };
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE event_usul SET status = 'menunggu', alasan = NULL, dikirim_pada = unixepoch(), diubah = unixepoch() WHERE id = ? AND status = ?").bind(u.id, u.status),
      jejak(env, akun, "kirim", "event_usul", u.id, "event dikirim untuk ditinjau"),
    ]);
    return r.meta.changes ? { status: "menunggu" } : { konflik: true };
  });
}
export async function eventUsulBatal(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const u = await milikku(env, akun, id);
    if (!u) return { tidakAda: true };
    if (u.status === "batal" || (u.status === "tayang" && u.lewat)) return { konflik: true };
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE event_usul SET status = 'batal', diubah = unixepoch() WHERE id = ? AND status = ?").bind(u.id, u.status),
      jejak(env, akun, "cabut", "event_usul", u.id, "event dibatalkan pembuat"),
      jejak(env, akun, "cabut", "acara_kabar", u.slug, "batal"),
    ]);
    return r.meta.changes ? { status: "batal" } : { konflik: true };
  });
}
/** Poster: pembuat dan admin kapan saja, akun lain hanya bila event tayang untuknya. false = tidak ada. */
export async function eventUsulPoster(env, akun, id, prov = null) {
  gerbangMasuk(akun);
  if (prov !== null) gerbangLingkup(akun, prov);
  return tanpaTabel(async () => (await env.DB.prepare(`SELECT u.poster, u.poster_tipe FROM event_usul u WHERE u.id = ?3 AND u.poster IS NOT NULL AND (u.akun_id = ?1 OR ?2 = 1 OR (u.prov = ?4 AND u.status <> 'draf') OR (${TERLIHAT}))`).bind(akun.id, adm(akun), Number(id), prov).first()) ?? false);
}

/* ---------- undangan ---------- */
// Yang bisa diundang = yang terlihat pembuat di direktori anggota (ikut serta sukarela, KTA berlaku). Pembuat yang tidak boleh membuka direktori itu tidak bisa mengundang.
export async function eventUsulUndang(env, akun, id, ids) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const u = await milikku(env, akun, id);
    if (!u) return { tidakAda: true };
    if (u.status !== "tayang" || u.lewat) return { konflik: true };
    const dir = await dirAnggotaDaftar(env, akun);
    if (dir.dilarang) return { dilarang: true };
    const ada = new Set((await env.DB.prepare("SELECT akun_id FROM event_undang WHERE event_usul_id = ?").bind(u.id).all()).results.map((x) => x.akun_id));
    const bisa = new Set(dir.baris.map((x) => x.akun_id)), baru = [...new Set(ids)].filter((x) => x !== akun.id && bisa.has(x) && !ada.has(x));
    if (ada.size + baru.length > EVENT_USUL_MAKS_UNDANG) return { penuh: true };
    if (baru.length) {
      try {
        await env.DB.batch([
          env.DB.prepare("INSERT OR IGNORE INTO event_undang (event_usul_id, akun_id) SELECT ?, value FROM json_each(?)").bind(u.id, JSON.stringify(baru)),
          jejak(env, akun, "kirim", "event_undang", u.id, baru.length + " undangan event"),
        ]);
      } catch (e) { throw terjemah(e); }
    }
    return { diundang: baru.length, total: ada.size + baru.length };
  });
}
// Undangan yang tampil untuk akun ini. Yang memblokir (atau diblokir) pembuat di kotak masuk, dan yang menutup kotak masuknya, tidak melihatnya; pembuat tidak diberi tahu.
const UNTUKKU = `g.akun_id = ?1 AND u.akhir >= ${HARI_INI} AND COALESCE((SELECT terima FROM surat_pilihan WHERE akun_id = ?1), 'semua') <> 'tidak'
  AND ${TANPA_BLOKIR}`;
export async function eventUsulUndanganBelum(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => ({ belum: (await env.DB.prepare(`SELECT COUNT(*) AS n FROM event_undang g JOIN event_usul u ON u.id = g.event_usul_id WHERE ${UNTUKKU} AND u.status = 'tayang' AND g.dibaca IS NULL`).bind(akun.id).first()).n }));
}
// Daftar undangan, lalu ditandai dibaca. Event yang dibatalkan tetap tampil supaya yang diundang tahu.
export async function eventUsulUndangan(env, akun, hal = 1) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const dari = `FROM event_undang g JOIN event_usul u ON u.id = g.event_usul_id JOIN akun a ON a.id = u.akun_id WHERE ${UNTUKKU} AND u.status IN ('tayang','batal')`;
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT u.*, a.nama, g.jawaban, g.dibaca, g.dibuat AS diundang_pada, EXISTS (SELECT 1 FROM event_daftar d WHERE d.event_id = u.slug AND d.akun_id = ?1 AND d.status = 'terdaftar') AS terdaftar ${dari} ORDER BY u.tanggal, u.id LIMIT ${PER} OFFSET ?2`).bind(akun.id, (hal1(hal) - 1) * PER),
      env.DB.prepare(`SELECT COUNT(*) AS n ${dari}`).bind(akun.id),
    ]);
    if (b.results.some((x) => !x.dibaca)) await env.DB.prepare("UPDATE event_undang SET dibaca = unixepoch() WHERE akun_id = ? AND dibaca IS NULL").bind(akun.id).run();
    return { baris: b.results.map((r) => ({ ...bentukAcara(r), id: r.id, status: r.status, jawaban: r.jawaban, baru: !r.dibaca, terdaftar: !!r.terdaftar, diundang_pada: r.diundang_pada })), total: c.results[0].n, per: PER };
  });
}
export async function eventUsulJawab(env, akun, id, jawaban) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE event_undang SET jawaban = ?, dibaca = COALESCE(dibaca, unixepoch()) WHERE event_usul_id = ? AND akun_id = ? AND EXISTS (SELECT 1 FROM event_usul u WHERE u.id = event_usul_id AND u.status = 'tayang')").bind(jawaban, Number(id), akun.id),
      jejak(env, akun, "ubah", "event_undang", id, "jawaban undangan"),
    ]);
    return { ubah: r.meta.changes };
  });
}
// Peserta untuk pembuat atau admin: nama, instansi, telepon yang diisi peserta. Tanpa surel dan catatan. Pembacaan dijejak karena memuat data pribadi.
export async function eventUsulPeserta(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const u = await env.DB.prepare("SELECT id, slug FROM event_usul WHERE id = ? AND (akun_id = ? OR ? = 1)").bind(Number(id), akun.id, adm(akun)).first();
    if (!u) return { tidakAda: true };
    const [p, g] = await env.DB.batch([
      env.DB.prepare("SELECT a.nama, d.instansi, d.telepon, d.jumlah FROM event_daftar d JOIN akun a ON a.id = d.akun_id WHERE d.event_id = ? AND d.status = 'terdaftar' ORDER BY d.id").bind(u.slug),
      env.DB.prepare("SELECT a.nama, g.jawaban FROM event_undang g JOIN akun a ON a.id = g.akun_id WHERE g.event_usul_id = ? ORDER BY a.nama").bind(u.id),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'tinjau', 'event_daftar', ?, ?)").bind(akun.id, akun.peran, u.slug, JSON.stringify({ ringkas: "peserta event buatan anggota" })),
    ]);
    return { peserta: p.results, undangan: g.results };
  });
}

/* ---------- admin ---------- */
export async function eventUsulAdmin(env, akun, status, hal = 1, prov = null) {
  gerbangLingkup(akun, prov);
  return tanpaTabel(async () => {
    const [b, c] = await env.DB.batch([
      env.DB.prepare(`SELECT u.*, a.nama, u.akun_id = ?1 AS milik, u.akhir < ${HARI_INI} AS lewat, ${HITUNG_DAFTAR} FROM event_usul u JOIN akun a ON a.id = u.akun_id WHERE u.status = ?2 AND (?4 IS NULL OR u.prov = ?4) ORDER BY ${status === "menunggu" ? "u.dikirim_pada, " : ""}u.id DESC LIMIT ${PER} OFFSET ?3`).bind(akun.id, status, (hal1(hal) - 1) * PER, prov),
      env.DB.prepare("SELECT status, COUNT(*) AS n FROM event_usul WHERE status <> 'draf' AND (?1 IS NULL OR prov = ?1) GROUP BY status").bind(prov),
    ]);
    return { baris: b.results.map(tampil), per: PER, hitung: Object.fromEntries(c.results.map((x) => [x.status, x.n])) };
  });
}
// putusan: setuju dan tolak dari menunggu, cabut dari tayang. versi = yang dibaca admin; isi yang berubah sesudahnya = konflik. Setuju membuka pendaftaran (event_atur) dalam batch yang sama.
export async function eventUsulPutus(env, akun, id, { putusan, alasan, versi }, prov = null) {
  gerbangLingkup(akun, prov);
  return tanpaTabel(async () => {
    const u = await env.DB.prepare(`SELECT akun_id, slug, organisasi_id, status, versi, akhir < ${HARI_INI} AS lewat FROM event_usul WHERE id = ?1 AND status <> 'draf' AND (?2 IS NULL OR prov = ?2)`).bind(Number(id), prov).first();
    if (!u) return { tidakAda: true };
    if (u.akun_id === akun.id) return { sendiri: true };
    if (u.versi !== versi || (putusan === "setuju" && u.lewat)) return { konflik: true };
    if (putusan === "setuju" && !(await bolehOrg(env, { id: u.akun_id }, u))) return { bukanPengelola: true }; // hak atas perusahaan bisa dicabut selama menunggu
    const q = [
      env.DB.prepare("UPDATE event_usul SET status = ?, alasan = ?, diputus_oleh = ?, diputus_pada = unixepoch() WHERE id = ? AND status = ? AND versi = ?").bind(putusan === "setuju" ? "tayang" : "ditolak", alasan, akun.id, Number(id), putusan === "cabut" ? "tayang" : "menunggu", versi),
      jejak(env, akun, putusan === "cabut" ? "cabut" : "tinjau", "event_usul", id, "event " + putusan),
    ];
    if (putusan === "setuju") q.push(
      env.DB.prepare(`INSERT INTO event_atur (event_id, terbuka, kuota, kontak_nama, kontak_setuju, oleh) SELECT u.slug, 1, u.kuota, substr(COALESCE(u.organisasi_nama, a.nama), 1, 120), 1, ?1 FROM event_usul u JOIN akun a ON a.id = u.akun_id WHERE u.id = ?2 AND changes() > 0
        ON CONFLICT (event_id) DO UPDATE SET terbuka = 1, kuota = excluded.kuota, diubah = unixepoch()`).bind(akun.id, Number(id)),
      jejak(env, akun, "ubah", "event_atur", u.slug, "pendaftaran dibuka saat event disetujui"),
      // Persetujuan pertama sesudah jadwal berubah (hanya persetujuan barusan yang lebih baru dari penandanya).
      env.DB.prepare(`INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?1, ?2, 'ubah', 'acara_kabar', ?3, '{"ringkas":"jadwal"}' WHERE changes() > 0
        AND (SELECT COUNT(*) FROM jejak WHERE tabel = 'event_usul' AND baris_id = ?4 AND ke = '{"ringkas":"event setuju"}'
          AND id > (SELECT MAX(id) FROM jejak WHERE tabel = 'acara_tunda' AND baris_id = ?3)) = 1`).bind(akun.id, akun.peran, u.slug, String(Number(id))));
    try { return { ubah: (await env.DB.batch(q))[0].meta.changes }; } catch (e) { throw terjemah(e); }
  });
}
