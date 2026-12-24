// Sisi Mac mini: daftar nomor, langganan lokal, dan satu panggilan ke Worker. Tanpa Baileys supaya bisa diuji.
// Berkas data ada di luar repo (bawaan ~/.meti-wa/): nomor.json = ["08...", "62..."], langganan.json ditulis bot.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

export const RUMAH = process.env.METI_WA_RUMAH || join(homedir(), ".meti-wa");

export function normalWa(n) {
  const d = String(n ?? "").split("@")[0].split(":")[0].replace(/\D/g, "");
  return d.startsWith("0") ? "62" + d.slice(1) : d;
}
const baca = (f, awal) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return awal; } };
const tulis = (f, isi) => { mkdirSync(dirname(f), { recursive: true, mode: 0o700 }); writeFileSync(f + ".baru", JSON.stringify(isi), { mode: 0o600 }); renameSync(f + ".baru", f); };
const daftarNomor = (f) => { const a = baca(f, []); return new Set((Array.isArray(a) ? a : []).map(normalWa).filter(Boolean)); };
export const sidikNomor = (n, garam) => createHash("sha256").update(`${garam}|${normalWa(n)}`).digest("hex").slice(0, 32);

export function klienWorker({ url, rahasia, fetch = globalThis.fetch }) {
  const asal = new URL(url).origin;
  return async (teks, dari) => {
    const r = await fetch(asal + "/api/wa/tanya", { method: "POST", signal: AbortSignal.timeout(30000),
      headers: { authorization: "Bearer " + rahasia, "content-type": "application/json", origin: asal, "x-pb": "1" }, body: JSON.stringify({ teks, dari }) });
    if (r.status === 429) throw Object.assign(new Error("worker 429"), { laju: true });   // galat, supaya ringkasan Senin tidak mengirim teks ini ke pelanggan
    if (!r.ok) throw new Error("worker " + r.status);
    return (await r.json()).balasan;
  };
}

/** tanya(teks, sidik) -> balasan. jawab() mengembalikan null untuk nomor tak terdaftar (diam). */
export function buatBot({ tanya, rumah = RUMAH, garam = "meti", log = () => {} }) {
  const berkas = { nomor: join(rumah, "nomor.json"), langganan: join(rumah, "langganan.json") };
  async function jawab(nomor, teks) {
    const n = normalWa(nomor), t = String(teks ?? "").trim();
    if (!t || !daftarNomor(berkas.nomor).has(n)) return null;   // dibaca tiap pesan: menambah nomor tidak perlu mulai ulang
    const lg = daftarNomor(berkas.langganan);
    if (/^\/?langganan( ringkasan)?$/i.test(t)) { tulis(berkas.langganan, [...lg.add(n)]); return "Langganan aktif: ringkasan pekan tiap Senin pagi, serta pengingat agenda dan tenggat bila ada. Ketik berhenti langganan untuk menghentikan."; }
    if (/^\/?(berhenti( langganan( ringkasan)?)?|stop)$/i.test(t)) { lg.delete(n); tulis(berkas.langganan, [...lg]); return "Langganan ringkasan dihentikan."; }
    if (t.length > 300) return "Pertanyaan terlalu panjang, maksimal 300 huruf.";
    try { return await tanya(t, sidikNomor(n, garam)); }
    catch (e) { log("tanya gagal", e?.message); return e?.laju ? "Terlalu banyak pertanyaan dalam satu jam. Coba lagi nanti." : "Server data belum bisa dihubungi. Coba lagi beberapa saat lagi."; }
  }
  /** Mulai 08.00 WIB, sekali per tanggal per pelanggan yang masih terdaftar. Balasan kosong = tidak ada yang dikirim. */
  async function siarkan(kirim, kini, perintah, nama, hariPekan) {
    const wib = new Date(kini + 7 * 3600e3), tgl = wib.toISOString().slice(0, 10), f = join(rumah, nama + ".json");
    if ((hariPekan != null && wib.getUTCDay() !== hariPekan) || wib.getUTCHours() < 8 || baca(f, {}).tgl === tgl) return 0;
    const izin = daftarNomor(berkas.nomor), ke = [...daftarNomor(berkas.langganan)].filter((n) => izin.has(n));
    if (!ke.length) return 0;
    const teks = await tanya(perintah, sidikNomor(nama, garam));
    tulis(f, { tgl });   // ditandai sebelum kirim: gagal di tengah tidak membanjiri yang sudah menerima
    if (!teks) return 0;
    for (const n of ke) await kirim(n, teks);
    return ke.length;
  }
  const kirimRingkasan = (kirim, kini = Date.now()) => siarkan(kirim, kini, "ringkasan pekan", "ringkasan", 1);   // Senin
  const kirimPengingat = (kirim, kini = Date.now()) => siarkan(kirim, kini, "pengingat hari ini", "pengingat");   // tiap hari, B68
  return { jawab, kirimRingkasan, kirimPengingat };
}
