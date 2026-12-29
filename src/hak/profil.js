// src/hak/profil.js: fungsi domain profil di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { ADM_HAK, gerbangMasuk, jejakAdm, kini, mk, salah, tanpaTabel, terjemah } from "./inti.js";
/* ========================= Profil saya 0018: profil sendiri + lihat profil anggota lain sesuai privasi ========================= */
// Akun hanya menulis profil/riwayat/foto miliknya (akun_id selalu dari sesi, tak pernah dari badan). Anggota lain hanya melihat bagian yang diizinkan
// pemiliknya ("semua"); admin dan super melihat semuanya. Hasil null = migrasi 0018 belum diterapkan (rute membalas 503). Jejak hanya memuat NAMA bidang yang berubah (K20).
export const BAGIAN_PRIVASI = ["foto", "pekerjaan", "lokasi", "bio", "keahlian", "tautan", "riwayat", "kontak"];
export const PRIVASI_BAWAAN = { foto: "semua", pekerjaan: "semua", lokasi: "semua", bio: "semua", keahlian: "semua", tautan: "semua", riwayat: "semua", kontak: "admin" };
export const JENIS_RIWAYAT = ["pendidikan", "pengalaman", "sertifikasi", "publikasi"];
export const MAKS_RIWAYAT = 15; // per jenis
const KOLOM_PROFIL = ["gelar", "jabatan", "instansi", "organisasi_id", "kota", "kode_prov", "bio", "telepon"];
export const uraiP = (s, bawaan) => { try { const v = JSON.parse(s); return v && typeof v === "object" ? v : bawaan; } catch { return bawaan; } };
export const privasiPenuh = (s) => ({ ...PRIVASI_BAWAAN, ...Object.fromEntries(Object.entries(uraiP(s, {})).filter(([k, v]) => k in PRIVASI_BAWAAN && (v === "semua" || v === "admin"))) });

// Baris profil + instansi dan telepon dari akun_profil (Pustaka) selama kolomnya masih kosong: baris profil bisa dibuat pendaftaran atau foto, tanpa keduanya.
async function asalProfil(env, id, row) {
  const ap = await tanpaTabel(() => env.DB.prepare("SELECT instansi, telepon FROM akun_profil WHERE akun_id = ?").bind(id).first());
  return { ...row, instansi: row?.instansi ?? ap?.instansi ?? null, telepon: row?.telepon ?? ap?.telepon ?? null };
}

// Satu profil: { ada:false } bila akun tak ada/nonaktif. Bidang yang tak boleh dilihat peminta TIDAK ikut dikirim (bukan disamarkan).
export async function profilBaca(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const a = await env.DB.prepare("SELECT id, nama, surel, peran FROM akun WHERE id = ? AND status = 'aktif'").bind(id).first();
    if (!a) return { ada: false };
    const [p, r] = await env.DB.batch([
      env.DB.prepare("SELECT * FROM profil WHERE akun_id = ?").bind(id),
      env.DB.prepare("SELECT id, jenis, isi FROM profil_riwayat WHERE akun_id = ? ORDER BY jenis, urut, id").bind(id),
    ]);
    const row = p.results[0] ?? null;
    const kta = await tanpaTabel(() => env.DB.prepare("SELECT jenis, tahun_masuk, nomor_kta FROM kta WHERE akun_id = ? AND status = 'aktif'").bind(id).first());
    const asal = await asalProfil(env, id, row);
    const diri = a.id === akun.id, penuh = diri || ADM_HAK.includes(akun.peran);
    const pv = privasiPenuh(row?.privasi);
    const lihat = (b) => penuh || pv[b] === "semua";
    const o = { ada: true, id: a.id, nama: a.nama, diri, lengkap: penuh, kta: kta ? { jenis: kta.jenis, tahun_masuk: kta.tahun_masuk, ...(penuh ? { nomor: kta.nomor_kta } : {}) } : null };
    if (lihat("foto")) o.foto = row?.foto_kunci ? row.diubah : null;
    if (lihat("pekerjaan")) Object.assign(o, { gelar: row?.gelar ?? null, jabatan: row?.jabatan ?? null, instansi: asal.instansi ?? null, organisasi_id: row?.organisasi_id ?? null });
    if (lihat("lokasi")) Object.assign(o, { kota: row?.kota ?? null, kode_prov: row?.kode_prov ?? null });
    if (lihat("bio")) o.bio = row?.bio ?? null;
    if (lihat("keahlian")) o.keahlian = uraiP(row?.keahlian, []);
    if (lihat("tautan")) o.tautan = uraiP(row?.tautan, {});
    if (lihat("kontak")) o.kontak = { surel: a.surel, telepon: asal.telepon ?? null };
    const tam = await tanpaTabel(() => env.DB.prepare("SELECT bahasa, sampul FROM profil_tambah WHERE akun_id = ?").bind(id).first());
    if (lihat("foto")) o.sampul = tam?.sampul ?? null;
    if (lihat("riwayat")) {
      o.bahasa = uraiP(tam?.bahasa, []);
      o.riwayat = Object.fromEntries(JENIS_RIWAYAT.map((j) => [j, []]));
      for (const x of r.results) o.riwayat[x.jenis]?.push({ id: x.id, ...uraiP(x.isi, {}) });
    }
    if (penuh) { o.privasi = pv; o.peran = a.peran; }
    return o;
  });
}

// d = kunci sah saja (rute memvalidasi). Gabung ke baris lama lalu tulis utuh; instansi dan telepon disalin ke akun_profil (Pustaka) bila ikut berubah.
export async function profilSimpan(env, akun, d) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const lama = await env.DB.prepare("SELECT * FROM profil WHERE akun_id = ?").bind(akun.id).first();
    const dasar = await asalProfil(env, akun.id, lama);
    const b = { ...dasar, ...d };
    const kunci = Object.keys(d);
    // Nama akun: anti-peniruan, nama baru wajib berbagi minimal satu kata (>= 3 huruf, tanpa beda besar-kecil) dengan nama lama.
    let ubahNama = null;
    if ("nama" in d) {
      const kata = (t) => new Set(String(t).toLowerCase().match(/\p{L}{3,}/gu) ?? []);
      const lamaNama = (await env.DB.prepare("SELECT nama FROM akun WHERE id = ?").bind(akun.id).first())?.nama ?? "";
      const baru = kata(d.nama);
      if (![...kata(lamaNama)].some((w) => baru.has(w))) throw salah("nama baru harus memuat satu kata dari nama lama");
      ubahNama = [env.DB.prepare("UPDATE akun SET nama = ? WHERE id = ?").bind(d.nama, akun.id), jejakAdm(env, akun, "ubah", "akun", akun.id, "ubah nama")];
    }
    const privasi = JSON.stringify(privasiPenuh(JSON.stringify({ ...uraiP(lama?.privasi, {}), ...(d.privasi ?? {}) })));
    const js = (v, bawaan) => JSON.stringify(typeof v === "string" ? uraiP(v, bawaan) : v ?? bawaan); // baris lama = teks JSON, masukan baru = objek
    const nilai = [...KOLOM_PROFIL.map((k) => b[k] ?? null), js(b.keahlian, []), js(b.tautan, {}), privasi];
    const upsert = env.DB.prepare(
      "INSERT INTO profil (akun_id, " + KOLOM_PROFIL.join(", ") + ", keahlian, tautan, privasi, diubah) VALUES (?, " + "?, ".repeat(KOLOM_PROFIL.length + 3) + "unixepoch()) " +
      "ON CONFLICT (akun_id) DO UPDATE SET " + [...KOLOM_PROFIL, "keahlian", "tautan", "privasi"].map((k) => `${k} = excluded.${k}`).join(", ") + ", diubah = unixepoch()").bind(akun.id, ...nilai);
    const jej = jejakAdm(env, akun, "ubah", "profil", akun.id, "ubah profil: " + kunci.join(","));
    const salin = ("instansi" in d || "telepon" in d)
      ? env.DB.prepare("INSERT INTO akun_profil (akun_id, instansi, telepon, diubah) VALUES (?, ?, ?, unixepoch()) ON CONFLICT (akun_id) DO UPDATE SET instansi = excluded.instansi, telepon = excluded.telepon, diubah = unixepoch()")
        .bind(akun.id, b.instansi ? String(b.instansi).slice(0, 120) : null, b.telepon ?? null)
      : null;
    // bahasa dan sampul ada di profil_tambah (0019); baris lama dibaca dulu supaya kunci yang tak dikirim tidak terhapus.
    let tambah = null;
    if ("bahasa" in d || "sampul" in d) {
      const t0 = await tanpaTabel(() => env.DB.prepare("SELECT bahasa, sampul FROM profil_tambah WHERE akun_id = ?").bind(akun.id).first());
      tambah = env.DB.prepare("INSERT INTO profil_tambah (akun_id, bahasa, sampul, diubah) VALUES (?, ?, ?, unixepoch()) ON CONFLICT (akun_id) DO UPDATE SET bahasa = excluded.bahasa, sampul = excluded.sampul, diubah = unixepoch()")
        .bind(akun.id, JSON.stringify("bahasa" in d ? d.bahasa : uraiP(t0?.bahasa, [])), "sampul" in d ? d.sampul : t0?.sampul ?? null);
    }
    const aksiBatch = [upsert, ...(salin ? [salin] : []), ...(tambah ? [tambah] : []), ...(ubahNama ?? []), jej];
    try { await env.DB.batch(aksiBatch); }
    catch (e) {
      const m = String(e?.message) + String(e?.cause?.message);
      if (salin && /akun_profil/.test(m)) await env.DB.batch(aksiBatch.filter((x) => x !== salin)); // migrasi 0012 belum ada: lewati salinan
      else if (tambah && /profil_tambah/.test(m)) await env.DB.batch(aksiBatch.filter((x) => x !== tambah)); // migrasi 0019 belum ada: lewati bahasa/sampul
      else throw terjemah(e);
    }
    return { ok: true };
  });
}

// Siapa boleh melihat foto id: dirinya, admin, atau bila bagian "foto" bernilai "semua". { ada:false } bila tak boleh/tak ada (404 tak membedakan).
export async function profilFotoKunci(env, akun, id) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT p.foto_kunci, p.privasi, p.diubah FROM profil p JOIN akun a ON a.id = p.akun_id WHERE p.akun_id = ? AND a.status = 'aktif'").bind(id).first();
    if (!r?.foto_kunci) return { ada: false };
    if (!(id === akun.id || ADM_HAK.includes(akun.peran) || privasiPenuh(r.privasi).foto === "semua")) return { ada: false };
    return { ada: true, kunci: r.foto_kunci, v: r.diubah };
  });
}

export async function profilFotoSet(env, akun, kunci) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO profil (akun_id, foto_kunci) VALUES (?, ?) ON CONFLICT (akun_id) DO UPDATE SET foto_kunci = excluded.foto_kunci, diubah = unixepoch()").bind(akun.id, kunci),
        jejakAdm(env, akun, "ubah", "profil", akun.id, kunci ? "ganti foto profil" : "hapus foto profil"),
      ]);
    } catch (e) { throw terjemah(e); }
    return { ok: true };
  });
}

export async function profilRiwayatTambah(env, akun, jenis, isi) {
  gerbangMasuk(akun);
  if (!JENIS_RIWAYAT.includes(jenis)) throw salah("jenis riwayat tidak sah");
  return tanpaTabel(async () => {
    try {
      // Batas dan sisip dalam SATU pernyataan (tinjauan keamanan 15 Nov 2026): dua permintaan bersamaan tidak bisa melewati MAKS_RIWAYAT.
      const [r] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO profil_riwayat (akun_id, jenis, isi, urut) SELECT ?, ?, ?, (SELECT COALESCE(MAX(urut), 0) + 1 FROM profil_riwayat WHERE akun_id = ? AND jenis = ?)
          WHERE (SELECT COUNT(*) FROM profil_riwayat WHERE akun_id = ? AND jenis = ?) < ${MAKS_RIWAYAT}`).bind(akun.id, jenis, JSON.stringify(isi), akun.id, jenis, akun.id, jenis),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'tambah', 'profil_riwayat', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(akun.id), JSON.stringify({ ringkas: "tambah riwayat " + jenis })),
      ]);
      if (!r.meta.changes) throw mk("konflik", 409, "riwayat penuh");
      return { ada: true, id: r.meta.last_row_id };
    } catch (e) { throw terjemah(e); }
  });
}

export async function profilRiwayatUbah(env, akun, rid, jenis, isi) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    try {
      const [r] = await env.DB.batch([
        env.DB.prepare("UPDATE profil_riwayat SET isi = ?, diubah = unixepoch() WHERE id = ? AND akun_id = ? AND jenis = ?").bind(JSON.stringify(isi), rid, akun.id, jenis),
        jejakAdm(env, akun, "ubah", "profil_riwayat", akun.id, "ubah riwayat"),
      ]);
      return { ada: r.meta.changes === 1 };
    } catch (e) { throw terjemah(e); }
  });
}

export async function profilRiwayatHapus(env, akun, rid) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [r] = await env.DB.batch([
      env.DB.prepare("DELETE FROM profil_riwayat WHERE id = ? AND akun_id = ?").bind(rid, akun.id),
      jejakAdm(env, akun, "hapus", "profil_riwayat", akun.id, "hapus riwayat"),
    ]);
    return { ada: r.meta.changes === 1 };
  });
}

// Sesi aktif milik sendiri (tanpa hash; hanya penanda "perangkat ini") dan cabut semua sesi lain.
export async function sesiSayaDaftar(env, akun, idHashIni) {
  gerbangMasuk(akun);
  // sid = 16 hex pertama hash token (pegangan cabut per sesi; tak cukup untuk memalsukan sesi). Tabel sesi_info (0019) belum ada = tanpa info.
  const dasar = "SELECT s.id_hash, s.dibuat, s.sampai";
  const sql = (info) => dasar + (info ? ", i.perangkat, i.jenis, i.kota, i.wilayah, i.negara FROM sesi s LEFT JOIN sesi_info i ON i.id_hash = s.id_hash" : " FROM sesi s") + " WHERE s.akun_id = ? AND s.sampai > ? ORDER BY s.dibuat DESC LIMIT 20";
  let r;
  try { r = await env.DB.prepare(sql(true)).bind(akun.id, kini()).all(); }
  catch (e) { if (!/no such table/i.test(String(e?.message) + String(e?.cause?.message))) throw e; r = await env.DB.prepare(sql(false)).bind(akun.id, kini()).all(); }
  return r.results.map((s) => ({ ini: s.id_hash === idHashIni, sid: s.id_hash.slice(0, 16), dibuat: s.dibuat, sampai: s.sampai, perangkat: s.perangkat ?? null, jenis: s.jenis ?? null, kota: s.kota ?? null, wilayah: s.wilayah ?? null, negara: s.negara ?? null }));
}
// Cabut satu sesi LAIN milik akun sendiri menurut sid; sesi ini tidak bisa dicabut lewat jalur ini (pakai keluar).
export async function sesiSayaCabut(env, akun, idHashIni, sid) {
  gerbangMasuk(akun);
  if (!/^[0-9a-f]{16}$/.test(String(sid))) throw salah("sid tidak sah");
  const [r] = await env.DB.batch([
    env.DB.prepare("DELETE FROM sesi WHERE akun_id = ? AND substr(id_hash, 1, 16) = ? AND id_hash <> ?").bind(akun.id, sid, idHashIni),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'cabut', 'sesi', ?, ? WHERE changes() > 0").bind(akun.id, akun.peran, String(akun.id), JSON.stringify({ ringkas: "keluarkan satu perangkat" })),
  ]);
  return { dicabut: r.meta.changes };
}
export async function sesiSayaCabutLain(env, akun, idHashIni) {
  gerbangMasuk(akun);
  const [r] = await env.DB.batch([
    env.DB.prepare("DELETE FROM sesi WHERE akun_id = ? AND id_hash <> ?").bind(akun.id, idHashIni),
    jejakAdm(env, akun, "cabut", "sesi", akun.id, "keluar dari perangkat lain"),
  ]);
  return { dicabut: r.meta.changes };
}

/* Unduh data saya (REKOMENDASI-150 91; KEAMANAN-PRIVASI 3.3 portabilitas). DAFTAR PUTIH kolom: tanpa sandi, garam, hash, token, kunci R2, kunci TOTP,
   catatan internal dan id pemutus. Tiap pernyataan disaring akun sesi (?1); tidak ada id dari klien. Bagian baru = tambah baris di sini. */
const MILIK_ANGGOTA = "SELECT id FROM anggota_basis WHERE akun_id = ?1";
const UNDUH = {
  akun: "SELECT id, surel, nama, peran, bahasa, status, telepon, cakupan_prov, masuk_terakhir, dibuat FROM akun WHERE id = ?1",
  profil: "SELECT gelar, jabatan, instansi, organisasi_id, kota, kode_prov, bio, keahlian, tautan, telepon, privasi, diubah FROM profil WHERE akun_id = ?1",
  riwayat: "SELECT jenis, isi, urut, diubah FROM profil_riwayat WHERE akun_id = ?1 ORDER BY jenis, urut",
  direktori_anggota: "SELECT ikut, subsektor, keahlian, provinsi, peran, cari_peran, cari_subsektor, cari, diubah FROM dir_profil WHERE akun_id = ?1",
  kartu_anggota: "SELECT nomor_kta, tahun_masuk, jenis, nama_cetak, instansi, berlaku_sampai, status, dibuat FROM kta WHERE akun_id = ?1",
  pendaftaran: "SELECT jenis, status, nama, surel, hp, organisasi, kota, prov, rinci, setuju_pdp, bayar, iuran, dibuat, diputus_pada FROM pendaftaran WHERE akun_id = ?1",
  iuran_tagihan: `SELECT nomor, tahun, kategori, nominal, jatuh_tempo, status, dibayar_pada, dibuat FROM iuran_tagihan WHERE akun_id = ?1 OR anggota_id IN (${MILIK_ANGGOTA}) ORDER BY tahun`,
  iuran_bayar: "SELECT jalur, jenis, gross, status, berlaku_sampai, dibuat, diputus_pada FROM iuran_bayar WHERE akun_id = ?1 ORDER BY dibuat",
  pendaftaran_acara: "SELECT event_id, jumlah, instansi, telepon, catatan, status, waktu FROM event_daftar WHERE akun_id = ?1 ORDER BY waktu",
  survei_acara: "SELECT event_id, k_puas, k_relevan, k_selenggara, k_minat, dibuat FROM event_survei WHERE akun_id = ?1",
  bayar_acara: "SELECT event_id, jumlah, status, dibuat FROM acara_bayar WHERE akun_id = ?1",
  usulan_acara: "SELECT judul, jenis, tanggal, akhir, mode, lokasi, uraian, status, dibuat FROM event_usul WHERE akun_id = ?1",
  survei_tahunan: "SELECT tahun, kepuasan, rekomendasi, tantangan, manfaat, prioritas, dibuat FROM survei_tahunan WHERE akun_id = ?1",
  langganan: "SELECT surel, nama, instansi, minat, status, dibuat FROM langganan WHERE akun_id = ?1",
  ikuti: "SELECT jenis, ref, dibuat FROM ikuti WHERE akun_id = ?1 ORDER BY dibuat",
  ikuti_surel: "SELECT jenis, ref, dibuat FROM ikuti_surel WHERE akun_id = ?1 ORDER BY dibuat",
};
export async function dataSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.batch(Object.values(UNDUH).map((s) => env.DB.prepare(s).bind(akun.id)));
    return Object.fromEntries(Object.keys(UNDUH).map((k, i) => [k, r[i].results]));
  });
}
