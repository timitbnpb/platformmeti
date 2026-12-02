// src/hak/naskah.js: fungsi domain naskah di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { BARIS_SQL, RE_ID, boleh, kini, mk, peranEfektif, salah, susunJejak, terjemah, tolak } from "./inti.js";

/* ========================= Portal otorisasi (0036): perubahan status naskah, dua kunci ========================= */
// Satu pintu untuk ajukan/setujui/tolak/revisi/tarik: catatan + status + jejak dalam SATU batch. Trigger DB menegakkan ulang semua aturan di bawah.
const NASKAH_AKSI = {
  ajukan: { dari: ["draf", "revisi"], ke: "menunggu", peran: ["admin", "super"] },
  setujui: { dari: ["menunggu"], ke: "disahkan", peran: ["pengurus", "super"], putus: true },
  tolak: { dari: ["menunggu"], ke: "ditolak", peran: ["pengurus", "super"], putus: true, wajib: true },
  revisi: { dari: ["menunggu"], ke: "revisi", peran: ["pengurus", "super"], putus: true, wajib: true },
  tarik: { dari: ["disahkan"], ke: "ditarik", peran: ["admin", "super"], wajib: true },
};
export const AKSI_NASKAH = Object.keys(NASKAH_AKSI);
// naskahStatus(env, akun, id, aksi, catatan?) -> { id, status, versi }. Galat: 404 baris, 403 peran/pembuat, 422 catatan kosong, 409 status tak cocok.
export async function naskahStatus(env, akun, id, aksi, catatan = null) {
  const a = NASKAH_AKSI[aksi];
  if (!a) throw salah("aksi naskah tidak dikenal");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  const p = peranEfektif(akun);
  const pelaku = { ...(akun ?? {}), peran: p };
  const lama = await env.DB.prepare(BARIS_SQL.naskah).bind(Number(id)).first();
  if (!lama) throw mk("tidak_ditemukan", 404, "baris tidak ada");
  const izin = boleh(p, "tinjau", "naskah", lama, pelaku);
  if (!izin.ok) throw tolak(izin.alasan);
  if (!a.peran.includes(p)) throw tolak(`peran ${p} tidak boleh ${aksi} naskah`);
  if (a.putus && (lama.oleh === akun.id || lama.penyunting === akun.id)) throw tolak("pembuat naskah tidak boleh memutus naskahnya sendiri");
  if (!a.dari.includes(lama.status)) throw mk("konflik", 409, `status ${lama.status} tidak bisa ${aksi}`);
  const isi = catatan == null ? null : String(catatan).trim();
  if (isi !== null && isi.length > 4000) throw salah("catatan terlalu panjang");
  if (a.wajib && (!isi || isi.length < 3)) throw salah("catatan wajib");
  const versi = lama.status === "revisi" && aksi === "ajukan" ? lama.versi + 1 : lama.versi;
  const t = kini();
  const set = { status: a.ke, versi, diubah: t };
  if (aksi === "ajukan") set.diajukan = t;
  if (aksi === "setujui") { set.disahkan_oleh = akun.id; set.disahkan_pada = t; }
  const nama = Object.keys(set);
  const { dari, ke } = susunJejak({ tabel: "naskah", dari: { status: lama.status, versi: lama.versi }, ke: { status: a.ke, versi, catatan_panjang: isi ? isi.length : 0 } });
  const stmt = [
    env.DB.prepare("INSERT INTO naskah_catatan (naskah_id, versi, oleh, peran, jenis, isi) SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM naskah WHERE id = ? AND status = ?)")
      .bind(lama.id, versi, akun.id, p, aksi, isi || null, lama.id, lama.status),
    env.DB.prepare(`UPDATE naskah SET ${nama.map((k) => `${k} = ?`).join(", ")} WHERE id = ? AND status = ?`).bind(...nama.map((k) => set[k]), lama.id, lama.status),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, dari, ke) SELECT ?, ?, 'tinjau', 'naskah', ?, ?, ? WHERE EXISTS (SELECT 1 FROM naskah WHERE id = ? AND status = ?)")
      .bind(akun.id, p, String(lama.id), dari, ke, lama.id, a.ke),
  ];
  let hasil;
  try { hasil = await env.DB.batch(stmt); } catch (e) { throw terjemah(e); }
  if (!hasil[1].meta.changes) throw mk("konflik", 409, "status naskah berubah oleh pihak lain");
  return { id: lama.id, status: a.ke, versi };
}

// kontenStatus(env, akun, id, aksi, catatan?): setujui/tolak/revisi atas baris konten_otorisasi (berita/pustaka). Aturan sama dengan naskahStatus; trigger menegakkan ulang.
export async function kontenStatus(env, akun, id, aksi, catatan = null, versi = null) {
  const a = { setujui: ["disahkan", false], tolak: ["ditolak", true], revisi: ["revisi", true] }[aksi];
  if (!a) throw salah("aksi konten tidak dikenal");
  if (!RE_ID.test(String(id))) throw salah("id tidak sah");
  const p = peranEfektif(akun);
  const lama = await env.DB.prepare(BARIS_SQL.konten_otorisasi).bind(Number(id)).first();
  if (!lama) throw mk("tidak_ditemukan", 404, "baris tidak ada");
  const izin = boleh(p, "tinjau", "konten_otorisasi", lama, { ...(akun ?? {}), peran: p });
  if (!izin.ok) throw tolak(izin.alasan);
  if (!["pengurus", "super"].includes(p)) throw tolak(`peran ${p} tidak boleh ${aksi} konten`);
  if (lama.oleh === akun.id || lama.penyunting === akun.id) throw tolak("pembuat konten tidak boleh memutus kontennya sendiri");
  if (lama.status !== "menunggu") throw mk("konflik", 409, `status ${lama.status} tidak bisa ${aksi}`);
  if (!Number.isInteger(versi)) throw salah("versi yang dibaca wajib");
  if (versi !== lama.versi) throw mk("konflik", 409, "isi berubah sejak dibaca (versi beda)");
  const isi = catatan == null ? null : String(catatan).trim();
  if (isi !== null && isi.length > 4000) throw salah("catatan terlalu panjang");
  if (a[1] && (!isi || isi.length < 3)) throw salah("catatan wajib");
  const t = kini();
  const set = aksi === "setujui" ? { status: a[0], disahkan_oleh: akun.id, disahkan_pada: t, diubah: t } : { status: a[0], diubah: t };
  const nama = Object.keys(set);
  const { dari, ke } = susunJejak({ tabel: "konten_otorisasi", dari: { status: lama.status, versi: lama.versi }, ke: { status: a[0], versi: lama.versi, sumber: lama.sumber, ref: lama.ref } });
  const stmt = [
    env.DB.prepare("INSERT INTO naskah_catatan (otorisasi_id, versi, oleh, peran, jenis, isi) SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM konten_otorisasi WHERE id = ? AND status = 'menunggu' AND versi = ?)")
      .bind(lama.id, lama.versi, akun.id, p, aksi, isi || null, lama.id, versi),
    env.DB.prepare(`UPDATE konten_otorisasi SET ${nama.map((k) => `${k} = ?`).join(", ")} WHERE id = ? AND status = 'menunggu' AND versi = ?`).bind(...nama.map((k) => set[k]), lama.id, versi),
    env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, dari, ke) SELECT ?, ?, 'tinjau', 'konten_otorisasi', ?, ?, ? WHERE EXISTS (SELECT 1 FROM konten_otorisasi WHERE id = ? AND status = ?)")
      .bind(akun.id, p, String(lama.id), dari, ke, lama.id, a[0]),
  ];
  let hasil;
  try { hasil = await env.DB.batch(stmt); } catch (e) { throw terjemah(e); }
  if (!hasil[1].meta.changes) throw mk("konflik", 409, "status konten berubah oleh pihak lain");
  return { id: lama.id, status: a[0], versi: lama.versi };
}
