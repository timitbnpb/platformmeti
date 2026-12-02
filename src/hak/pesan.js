// src/hak/pesan.js: fungsi domain pesan di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { HALAMAN_ADM, gerbangAdm, gerbangMasuk, jejakAdm, salah, tanpaTabel, terjemah } from "./inti.js";

/* ========================= Pesan 0016: chat akun ke admin ========================= */
// Akun hanya menyentuh utas miliknya (WHERE akun_id = ?); admin dan super melihat semua. Hasil null = migrasi 0016 belum diterapkan (rute membalas 503).
// Tiap tulis = batch([tulis, jejak]); jejak hanya memuat panjang isi, bukan isinya (data pribadi, K20).
export const TOPIK_PESAN = ["umum", "koreksi", "keanggotaan", "kerja_sama", "wilayah", "teknis"];
export const STATUS_PESAN = ["baru", "dibalas", "selesai"];
const bacaLampiran = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const SEL_PESAN = "SELECT id, dari, isi, lampiran, waktu FROM pesan WHERE utas_id = ? ORDER BY waktu, rowid LIMIT 500";

export async function pesanDaftarSaya(env, akun) {
  gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [u, b] = await env.DB.batch([
      env.DB.prepare("SELECT u.id, u.topik, u.status, u.dibuat, u.diubah, u.dibaca_akun, " +
        "(SELECT substr(isi, 1, 120) FROM pesan WHERE utas_id = u.id ORDER BY waktu DESC, rowid DESC LIMIT 1) AS terakhir, " +
        "(SELECT dari FROM pesan WHERE utas_id = u.id ORDER BY waktu DESC, rowid DESC LIMIT 1) AS terakhir_dari " +
        "FROM pesan_utas u WHERE u.akun_id = ? ORDER BY u.diubah DESC LIMIT 50").bind(akun.id),
      env.DB.prepare("SELECT COUNT(*) AS n FROM pesan_utas WHERE akun_id = ? AND dibaca_akun = 0").bind(akun.id),
    ]);
    return { utas: u.results, belum: b.results[0].n };
  });
}

// Buka satu utas dan tandai dibaca oleh pembukanya. Akun: hanya miliknya (bukan miliknya = null = 404, tidak membedakan "ada" dan "milik orang lain").
export async function pesanBuka(env, akun, id, { admin = false } = {}) {
  if (admin) gerbangAdm(akun); else gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const [u, m] = await env.DB.batch([
      admin
        ? env.DB.prepare("SELECT u.id, u.topik, u.status, u.dibuat, u.diubah, u.dibaca_admin, u.akun_id, a.nama, a.surel FROM pesan_utas u LEFT JOIN akun a ON a.id = u.akun_id WHERE u.id = ?").bind(id)
        : env.DB.prepare("SELECT id, topik, status, dibuat, diubah, dibaca_admin FROM pesan_utas WHERE id = ? AND akun_id = ?").bind(id, akun.id),
      env.DB.prepare(SEL_PESAN).bind(id),
    ]);
    const utas = u.results[0];
    if (!utas) return { utas: null, pesan: [] };
    await env.DB.prepare(admin ? "UPDATE pesan_utas SET dibaca_admin = 1 WHERE id = ? AND dibaca_admin = 0" : "UPDATE pesan_utas SET dibaca_akun = 1 WHERE id = ? AND akun_id = ? AND dibaca_akun = 0")
      .bind(...(admin ? [id] : [id, akun.id])).run();
    if (admin) utas.dibaca_admin = 1;
    return { utas, pesan: m.results.map((x) => ({ ...x, lampiran: bacaLampiran(x.lampiran) })) };
  });
}

// Akun mengirim: utas baru (utasId kosong, butuh topik) atau tambahan di utas miliknya. Utas yang bukan miliknya = { ada: false }.
export async function pesanKirim(env, akun, { utasId, uid, topik, isi, lampiran = null, pid }) {
  gerbangMasuk(akun);
  if (!utasId && !TOPIK_PESAN.includes(topik)) throw salah("topik tidak sah");
  if (typeof isi !== "string" || isi.length < 1 || isi.length > 2000) throw salah("isi tidak sah");
  return tanpaTabel(async () => {
    const ket = (utasId ? "pesan akun" : "utas baru") + ", " + isi.length + " karakter";
    const lamp = lampiran ? JSON.stringify(lampiran) : null;
    try {
      if (utasId) {
        const ada = await env.DB.prepare("SELECT 1 AS x FROM pesan_utas WHERE id = ? AND akun_id = ?").bind(utasId, akun.id).first();
        if (!ada) return { ada: false };
        await env.DB.batch([
          env.DB.prepare("UPDATE pesan_utas SET status = 'baru', dibaca_admin = 0, dibaca_akun = 1, diubah = unixepoch() WHERE id = ? AND akun_id = ?").bind(utasId, akun.id),
          env.DB.prepare("INSERT INTO pesan (id, utas_id, dari, akun_id, isi, lampiran) VALUES (?, ?, 'akun', ?, ?, ?)").bind(pid, utasId, akun.id, isi, lamp),
          jejakAdm(env, akun, "tambah", "pesan", pid, ket),
        ]);
        return { ada: true, utas_id: utasId, id: pid };
      }
      await env.DB.batch([
        env.DB.prepare("INSERT INTO pesan_utas (id, akun_id, topik) VALUES (?, ?, ?)").bind(uid, akun.id, topik),
        env.DB.prepare("INSERT INTO pesan (id, utas_id, dari, akun_id, isi, lampiran) VALUES (?, ?, 'akun', ?, ?, ?)").bind(pid, uid, akun.id, isi, lamp),
        jejakAdm(env, akun, "tambah", "pesan_utas", uid, ket),
      ]);
      return { ada: true, utas_id: uid, id: pid };
    } catch (e) { throw terjemah(e); }
  });
}

export async function pesanLampiran(env, akun, utasId, pid, { admin = false } = {}) {
  if (admin) gerbangAdm(akun); else gerbangMasuk(akun);
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT m.lampiran FROM pesan m JOIN pesan_utas u ON u.id = m.utas_id WHERE m.id = ? AND m.utas_id = ? AND m.lampiran IS NOT NULL" + (admin ? "" : " AND u.akun_id = ?"))
      .bind(...(admin ? [pid, utasId] : [pid, utasId, akun.id])).first();
    return { lampiran: bacaLampiran(r?.lampiran) };
  });
}

export async function pesanBelumAdmin(env, akun) {
  gerbangAdm(akun);
  return tanpaTabel(async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM pesan_utas WHERE dibaca_admin = 0").first()).n);
}

export async function pesanAdminDaftar(env, akun, { status, topik, hal = 1 } = {}) {
  gerbangAdm(akun);
  if (status && !STATUS_PESAN.includes(status)) throw salah("status tidak sah");
  if (topik && !TOPIK_PESAN.includes(topik)) throw salah("topik tidak sah");
  const h = Math.min(Math.max(Number(hal) || 1, 1), 10000);
  const w = [], b = [];
  if (status) { w.push("u.status = ?"); b.push(status); }
  if (topik) { w.push("u.topik = ?"); b.push(topik); }
  const where = w.length ? " WHERE " + w.join(" AND ") : "";
  return tanpaTabel(async () => {
    const [r, t, n] = await env.DB.batch([
      env.DB.prepare("SELECT u.id, u.topik, u.status, u.dibuat, u.diubah, u.dibaca_admin, u.akun_id, a.nama, a.surel, " +
        "(SELECT substr(isi, 1, 120) FROM pesan WHERE utas_id = u.id ORDER BY waktu DESC, rowid DESC LIMIT 1) AS terakhir, " +
        "(SELECT dari FROM pesan WHERE utas_id = u.id ORDER BY waktu DESC, rowid DESC LIMIT 1) AS terakhir_dari " +
        "FROM pesan_utas u LEFT JOIN akun a ON a.id = u.akun_id" + where + " ORDER BY u.diubah DESC, u.rowid DESC LIMIT ? OFFSET ?").bind(...b, HALAMAN_ADM, (h - 1) * HALAMAN_ADM),
      env.DB.prepare("SELECT COUNT(*) AS n FROM pesan_utas u" + where).bind(...b),
      env.DB.prepare("SELECT COUNT(*) AS n FROM pesan_utas WHERE dibaca_admin = 0"),
    ]);
    return { baris: r.results, total: t.results[0].n, belum: n.results[0].n, hal: h };
  });
}

export async function pesanAdminBalas(env, akun, utasId, { pid, isi, lampiran = null }) {
  gerbangAdm(akun);
  if (typeof isi !== "string" || isi.length < 1 || isi.length > 2000) throw salah("isi tidak sah");
  return tanpaTabel(async () => {
    const ada = await env.DB.prepare("SELECT 1 AS x FROM pesan_utas WHERE id = ?").bind(utasId).first();
    if (!ada) return { ada: false };
    try {
      await env.DB.batch([
        env.DB.prepare("UPDATE pesan_utas SET status = 'dibalas', dibaca_admin = 1, dibaca_akun = 0, diubah = unixepoch() WHERE id = ?").bind(utasId),
        env.DB.prepare("INSERT INTO pesan (id, utas_id, dari, akun_id, isi, lampiran) VALUES (?, ?, 'admin', ?, ?, ?)").bind(pid, utasId, akun.id, isi, lampiran ? JSON.stringify(lampiran) : null),
        jejakAdm(env, akun, "kirim", "pesan", pid, "balasan admin, " + isi.length + " karakter, utas " + utasId),
      ]);
    } catch (e) { throw terjemah(e); }
    return { ada: true, id: pid };
  });
}

// Tandai selesai atau buka lagi. Idempoten; jejak hanya bila status benar-benar berubah.
export async function pesanAdminStatus(env, akun, utasId, status) {
  gerbangAdm(akun);
  if (!["baru", "selesai"].includes(status)) throw salah("status tidak sah");
  return tanpaTabel(async () => {
    const [u, , s] = await env.DB.batch([
      env.DB.prepare("UPDATE pesan_utas SET status = ? WHERE id = ? AND status <> ?").bind(status, utasId, status),
      env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) SELECT ?, ?, 'ubah', 'pesan_utas', ?, ? WHERE changes() > 0")
        .bind(akun.id, akun.peran, utasId, JSON.stringify({ ringkas: "status utas menjadi " + status })),
      env.DB.prepare("SELECT 1 AS x FROM pesan_utas WHERE id = ?").bind(utasId),
    ]);
    return { ada: u.meta.changes > 0 || s.results.length > 0 };
  });
}
