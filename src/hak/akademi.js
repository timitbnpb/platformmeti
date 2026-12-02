// src/hak/akademi.js: fungsi domain akademi di balik pintu D1 hak.js. Dipecah dari hak.js (butir 41) tanpa mengubah perilaku; modul lain hanya mengimpor ../hak.js.
import { RE_ID, gDaftar, gerbangAdm, salah, tanpaTabel, terjemah } from "./inti.js";
export const RE_MODUL = /^[A-Za-z0-9:_-]{1,80}$/, RE_REKAMAN = /^[A-Za-z0-9_-]{1,40}$/, RE_REF_KIRIM = /^[A-Za-z0-9_-]{2,60}$/;

// ---- nilai kuis (F65-205). persen dan lulus dihitung RUTE dari jawaban terhadap bank soal; di sini hanya disimpan yang terbaik.
export async function akademiNilaiSaya(env, akun) {
  gDaftar(akun, "akademi_nilai", "baca");
  return tanpaTabel(async () => (await env.DB.prepare("SELECT modul, persen, lulus, diubah FROM akademi_nilai WHERE akun_id = ? ORDER BY modul").bind(akun.id).all()).results);
}
export async function akademiNilaiCatat(env, akun, modul, persen, lulus) {
  gDaftar(akun, "akademi_nilai");
  if (!RE_MODUL.test(String(modul)) || !Number.isInteger(persen) || persen < 0 || persen > 100) throw salah("nilai tidak sah");
  return tanpaTabel(async () => {
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO akademi_nilai (akun_id, modul, persen, lulus) VALUES (?, ?, ?, ?)
          ON CONFLICT (akun_id, modul) DO UPDATE SET persen = excluded.persen, lulus = excluded.lulus, diubah = unixepoch() WHERE excluded.persen > akademi_nilai.persen`).bind(akun.id, modul, persen, lulus ? 1 : 0),
        env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'kirim', 'akademi_nilai', ?, ?)").bind(akun.id, akun.peran, modul, JSON.stringify({ ringkas: "kuis " + modul })),
      ]);
      return { ok: true };
    } catch (e) { throw terjemah(e); }
  });
}
// Untuk verifikasi sertifikat publik (tanpa sesi; rute sudah memeriksa token): nama akun aktif dan nilai modul yang diminta. null = tabel belum ada; undefined = akun tak ada.
export async function akademiUntukSertifikat(env, akunId, modulWajib) {
  if (!RE_ID.test(String(akunId)) || !modulWajib.length || !modulWajib.every((m) => RE_MODUL.test(m))) return undefined;
  return tanpaTabel(async () => {
    const a = await env.DB.prepare("SELECT id, nama, dibuat FROM akun WHERE id = ? AND status = 'aktif'").bind(Number(akunId)).first();
    if (!a) return undefined;
    const r = (await env.DB.prepare(`SELECT modul, diubah FROM akademi_nilai WHERE akun_id = ? AND lulus = 1 AND modul IN (${modulWajib.map(() => "?").join(",")})`).bind(a.id, ...modulWajib).all()).results;
    return { id: a.id, nama: a.nama, dibuat: a.dibuat, lulus: r.length, selesai: r.length ? Math.max(...r.map((x) => x.diubah)) : null };
  });
}

// ---- bank soal per rekaman. soal: [{ q, o: [2..5 teks], a: indeks }], 1..10 butir; null atau [] = hapus kuis rekaman itu.
export function periksaSoalKuis(soal) {
  if (!Array.isArray(soal) || soal.length > 10) throw salah("soal tidak sah");
  return soal.map((x) => {
    if (!x || typeof x !== "object" || Object.keys(x).some((k) => !["q", "o", "a"].includes(k))) throw salah("soal tidak sah");
    const tk = (v, maks) => { if (typeof v !== "string") throw salah("soal tidak sah"); const z = v.replace(/\s+/g, " ").trim(); if (z.length < 1 || z.length > maks || /[\u0000-\u001f\u007f]/.test(z)) throw salah("soal tidak sah"); return z; };
    if (!Array.isArray(x.o) || x.o.length < 2 || x.o.length > 5 || !Number.isInteger(x.a) || x.a < 0 || x.a >= x.o.length) throw salah("soal tidak sah");
    return { q: tk(x.q, 300), o: x.o.map((o) => tk(o, 200)), a: x.a };
  });
}
// kunci = true menyertakan jawaban benar (hanya untuk admin dan untuk penilaian di rute); tanpa itu hanya q dan o.
export async function kuisRekamanBaca(env, akun, rekamanId, { kunci = false } = {}) {
  if (kunci) gerbangAdm(akun); else gDaftar(akun, "akademi_nilai", "baca");
  if (!RE_REKAMAN.test(String(rekamanId))) throw salah("rekaman tidak sah");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT soal, diubah FROM kuis_rekaman WHERE rekaman_id = ?").bind(rekamanId).first();
    if (!r) return { soal: [] };
    const soal = JSON.parse(r.soal);
    return { soal: kunci ? soal : soal.map(({ q, o }) => ({ q, o })), diubah: r.diubah };
  });
}
// Penilaian: satu-satunya jalan non-admin menyentuh kunci jawaban; mengembalikan { benar, total, hasil, kunci } atau { total: 0 } (rute hanya meneruskan kunci bila lulus) bila rekaman tanpa kuis.
export async function kuisRekamanNilai(env, akun, rekamanId, jawaban) {
  gDaftar(akun, "akademi_nilai");
  if (!RE_REKAMAN.test(String(rekamanId)) || !Array.isArray(jawaban) || jawaban.length > 10 || jawaban.some((j) => !Number.isInteger(j) || j < 0 || j > 4)) throw salah("jawaban tidak sah");
  return tanpaTabel(async () => {
    const r = await env.DB.prepare("SELECT soal FROM kuis_rekaman WHERE rekaman_id = ?").bind(rekamanId).first();
    if (!r) return { total: 0 };
    const soal = JSON.parse(r.soal);
    if (jawaban.length !== soal.length) throw salah("jumlah jawaban tidak sama dengan jumlah soal");
    const hasil = soal.map((x, i) => x.a === jawaban[i]);
    return { benar: hasil.filter(Boolean).length, total: soal.length, hasil, kunci: soal.map((x) => x.a) };
  });
}
export async function kuisRekamanSimpan(env, akun, rekamanId, soal) {
  gerbangAdm(akun);
  if (!RE_REKAMAN.test(String(rekamanId))) throw salah("rekaman tidak sah");
  const bersih = periksaSoalKuis(soal ?? []);
  return tanpaTabel(async () => {
    const jej = env.DB.prepare("INSERT INTO jejak (siapa, peran, aksi, tabel, baris_id, ke) VALUES (?, ?, 'ubah', 'kuis_rekaman', ?, ?)").bind(akun.id, akun.peran, rekamanId, JSON.stringify({ ringkas: `kuis rekaman ${rekamanId}: ${bersih.length} soal` }));
    try {
      await env.DB.batch([bersih.length
        ? env.DB.prepare("INSERT INTO kuis_rekaman (rekaman_id, soal, oleh) VALUES (?, ?, ?) ON CONFLICT (rekaman_id) DO UPDATE SET soal = excluded.soal, oleh = excluded.oleh, diubah = unixepoch()").bind(rekamanId, JSON.stringify(bersih), akun.id)
        : env.DB.prepare("DELETE FROM kuis_rekaman WHERE rekaman_id = ?").bind(rekamanId), jej]);
      return { soal: bersih.length };
    } catch (e) { throw terjemah(e); }
  });
}
