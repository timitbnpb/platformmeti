// kesehatan.js (B71 sampai B74): terima laporan galat dan kecepatan dari peramban yang masuk, catat tugas terjadwal, sajikan ke admin.
// Disaring ULANG di server (klien tidak dipercaya). Tanpa akun atau IP di tabel. Semua D1 lewat hak.js.
import * as hak from "./hak.js";
import { bacaBody, gagal, ipHash, json, perlu, PRIVAT, sha } from "./util.js";
import { AMBANG, bersihkanPesan, rapikanJalur } from "../public/inti/pantau_rumus.js";

const PERAMBAN = /^(chrome|edge|firefox|safari|lain)(-hp)?$/;
const MAKS_NILAI = { lcp: 120000, inp: 60000, cls: 10 };
const selesai = () => new Response(null, { status: 204 });
const cocok = (re, v, bawaan) => (typeof v === "string" && re.test(v) ? v : bawaan);

/** Jalankan satu tugas terjadwal dan catat mulai, lama, berhasil atau gagal. Tidak pernah melempar. */
export async function catatTugas(env, nama, fn) {
  const t0 = Date.now();
  let ok = true, catatan = null;
  try {
    const h = await fn();
    if (h !== undefined) console.log(nama, JSON.stringify(h));
  } catch (e) {
    ok = false; catatan = bersihkanPesan(`${e?.name}: ${e?.message}`);
    console.error(nama, e?.message);
  }
  await hak.tugasCatat(env, { nama, mulai: Math.floor(t0 / 1000), ms: Date.now() - t0, ok, catatan }).catch((e) => console.error("tugas-catat", e?.message));
}

export const rute = {
  // Dikirim fetch keepalive: penjaga CSRF router (x-pb dan asal) dan sesi berlaku seperti rute tulis lain.
  "POST /api/pantau": async (req, env, ctx, p) => {
    perlu(p);
    if ((await hak.sistem.catatLaju(env, { aksi: "cari", kunci: "pantau:" + await ipHash(env, req) })) > 20) return gagal("laju_terlampaui");
    if ((await hak.catatLaju(env, "ringkasan-ai:pt" + p.akun.id, 86400)) > 200) return gagal("laju_terlampaui"); // satu akun tidak bisa menghabiskan kuota catatan harian
    const b = await bacaBody(req, 2048);
    const halaman = rapikanJalur(b.halaman);
    if (b.j === "galat") {
      const pesan = bersihkanPesan(b.pesan);
      if (!pesan) return gagal("masukan_salah", 422);
      const berkas = cocok(/^\/[\w./-]{0,119}$/, b.berkas, "");
      const baris = Number.isInteger(b.baris) && b.baris > 0 && b.baris < 1e7 ? b.baris : 0;
      await hak.pantauGalat(env, {
        sidik: (await sha(`${pesan}|${berkas}|${baris}`)).slice(0, 16), pesan, berkas, baris, halaman,
        versi: cocok(/^[\w.-]{1,40}$/, b.versi, "dev"),
        peramban: cocok(PERAMBAN, b.peramban, "lain"),
      });
      return selesai();
    }
    if (b.j !== "cepat") return gagal("masukan_salah", 422);
    const ukuran = Object.entries(AMBANG)
      .filter(([m]) => typeof b[m] === "number" && b[m] >= 0 && b[m] <= MAKS_NILAI[m])
      .map(([metrik, [baik, buruk]]) => ({ metrik, nilai: b[metrik], baik: b[metrik] <= baik ? 1 : 0, buruk: b[metrik] > buruk ? 1 : 0 }));
    if (!ukuran.length) return gagal("masukan_salah", 422);
    await hak.pantauCepat(env, halaman, ukuran);
    return selesai();
  },

  "GET /api/admin/pantau": async (req, env, ctx, p) => json(await hak.pantauAdmin(env, perlu(p, ["admin", "super"])), 200, PRIVAT),
};
