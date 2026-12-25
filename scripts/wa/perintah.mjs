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
  const minta = (jalur, badan) => fetch(asal + jalur, { method: "POST", signal: AbortSignal.timeout(30000),
    headers: { authorization: "Bearer " + rahasia, "content-type": "application/json", origin: asal, "x-pb": "1" }, body: JSON.stringify(badan) });
  const tanya = async (teks, dari) => {
    const r = await minta("/api/wa/tanya", { teks, dari });
    if (r.status === 429) throw Object.assign(new Error("worker 429"), { laju: true });   // galat, supaya ringkasan Senin tidak mengirim teks ini ke pelanggan
    if (!r.ok) throw new Error("worker " + r.status);
    return (await r.json()).balasan;
  };
  tanya.pengumuman = async (sejak) => { const r = await minta("/api/wa/pengumuman", { sejak }); if (!r.ok) throw new Error("worker " + r.status); return (await r.json()).baris; };
  // Pengingat acara milik orang yang setuju di situs: [{ nomor, teks }]. Server menandai terkirim saat menyerahkan, jadi tidak pernah berulang.
  tanya.pengingatAcara = async () => { const r = await minta("/api/wa/pengingat", {}); if (!r.ok) throw new Error("worker " + r.status); return (await r.json()).baris; };
  return tanya;
}

/** tanya(teks, sidik) -> balasan. jawab() mengembalikan null untuk nomor tak terdaftar (diam). */
export function buatBot({ tanya, rumah = RUMAH, garam = "meti", log = () => {} }) {
  const berkas = { nomor: join(rumah, "nomor.json"), langganan: join(rumah, "langganan.json"), bisu: join(rumah, "tanpa-pengumuman.json"), umum: join(rumah, "pengumuman.json") };
  async function jawab(nomor, teks) {
    const n = normalWa(nomor), t = String(teks ?? "").trim();
    if (!t || !daftarNomor(berkas.nomor).has(n)) return null;   // dibaca tiap pesan: menambah nomor tidak perlu mulai ulang
    const lg = daftarNomor(berkas.langganan);
    if (/^\/?langganan( ringkasan)?$/i.test(t)) { tulis(berkas.langganan, [...lg.add(n)]); return "Langganan aktif: ringkasan pekan tiap Senin pagi, serta pengingat agenda dan tenggat bila ada. Ketik berhenti langganan untuk menghentikan."; }
    if (/^\/?(berhenti( langganan( ringkasan)?)?|stop)$/i.test(t)) { lg.delete(n); tulis(berkas.langganan, [...lg]); return "Langganan ringkasan dihentikan."; }
    if (/^\/?berhenti pengumuman$/i.test(t)) { tulis(berkas.bisu, [...daftarNomor(berkas.bisu).add(n)]); return "Pengumuman tidak lagi dikirim ke nomor ini. Ketik terima pengumuman untuk menyalakannya kembali."; }
    if (/^\/?terima pengumuman$/i.test(t)) { const b = daftarNomor(berkas.bisu); b.delete(n); tulis(berkas.bisu, [...b]); return "Pengumuman kembali dikirim ke nomor ini."; }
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
  /** Pengumuman pengelola: ke semua nomor terdaftar kecuali yang menolak. Ditandai per pengumuman sebelum dikirim supaya tidak pernah berulang. */
  async function kirimPengumuman(kirim) {
    let sejak = baca(berkas.umum, {}).id || 0, jumlah = 0;
    for (const x of await tanya.pengumuman(sejak)) {
      if (!(x.id > sejak)) continue;
      sejak = x.id; tulis(berkas.umum, { id: sejak });
      const bisu = daftarNomor(berkas.bisu);
      for (const n of daftarNomor(berkas.nomor)) if (!bisu.has(n)) { try { await kirim(n, x.teks + "\n\nKetik berhenti pengumuman bila tidak ingin menerimanya."); jumlah++; } catch (e) { log("pengumuman gagal ke satu nomor", e?.message); } }
    }
    return jumlah;
  }
  /** Pengingat ruang acara (7 hari, 1 hari, 2 jam, batas jawab): nomor dan teks dari Worker, hanya untuk yang menyalakan WhatsApp di pengaturan pengingat. */
  async function kirimPengingatAcara(kirim) {
    let jumlah = 0;
    for (const x of (await tanya.pengingatAcara?.()) ?? []) {
      const n = normalWa(x?.nomor);
      if (!/^62\d{8,14}$/.test(n) || typeof x.teks !== "string" || !x.teks) continue;
      try { await kirim(n, x.teks); jumlah++; } catch (e) { log("pengingat acara gagal ke satu nomor", e?.message); }
    }
    return jumlah;
  }
  return { jawab, kirimRingkasan, kirimPengingat, kirimPengumuman, kirimPengingatAcara };
}
