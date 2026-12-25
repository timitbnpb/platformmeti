/* Hitungan dan saringan murni (tanpa DOM) untuk /rantai-global: skenario bea AS atas modul dan sel surya (GM-08) dan pabrik baru di Indonesia (GM-09).
   Uji: tests/rg3_skenario.test.mjs. Bea = nilai ekspor tahun terakhir x jumlah tarif; tanpa elastisitas, bukan prakiraan. */

export const HS_MODUL = "854143";

/** "awal" (sementara/usulan), "final" (putusan akhir, diproklamasikan, berlaku), "berakhir", atau null. */
export function statusTarif(b) {
  const s = String(b?.status || "").toLowerCase();
  if (/^berakhir/.test(s)) return "berakhir";
  if (/sementara|pendahuluan|usulan/.test(s)) return "awal";
  return /putusan akhir|final|diproklamasikan|berlaku/.test(s) ? "final" : null;
}

/** Tarif AS atas modul (HS 854143) yang mengenai Indonesia: antidumping, bea imbalan, Section 232. Persen dari data; umum = "All Others". */
export function tarifUntukId(baris = []) {
  const hasil = [];
  for (const b of baris) {
    if (b?.negara !== "us" || !(b.hs || []).includes(HS_MODUL) || statusTarif(b) === "berakhir") continue;
    let umum = null, maks = null;
    if (b.jenis === "antidumping" || b.jenis === "bea-imbalan") {
      const s = (b.sasaran || []).filter((x) => x.negara === "id" && Number.isFinite(x.tarif_pct));
      umum = s.find((x) => !x.perusahaan)?.tarif_pct ?? null;
      maks = s.length ? Math.max(...s.map((x) => x.tarif_pct)) : null;
    } else if (b.jenis === "tarif-s232") {
      const m = String(b.besaran || "").match(/(\d+(?:,\d+)?) persen ad valorem/);
      if (m) umum = maks = Number(m[1].replace(",", "."));
    }
    if (umum != null) hasil.push({ id: b.id, jenis: b.jenis, umum, maks, status: statusTarif(b), statusTeks: b.status, tanggal: b.tanggal, putusan: b.tanggal_putusan || b.tanggal_efektif || null, url: b.sumber_url });
  }
  return hasil;
}

/** Nilai ekspor modul dan sel ke AS pada tahun modul terakhir yang berangka (USD), atau null. */
export function nilaiEkspor(dampak) {
  const d = (dampak?.ekspor_surya_ke_as || []).filter((x) => Number.isFinite(x.usd_as) && x.usd_as > 0).sort((a, b) => a.tahun - b.tahun).at(-1);
  if (!d) return null;
  const sel = (dampak.ekspor_sel_ke_as || []).find((x) => x.tahun === d.tahun && x.usd_as > 0)?.usd_as ?? null;
  return { tahun: d.tahun, usd: d.usd_as + (sel ?? 0), modul: d.usd_as, sel };
}

/** Empat tumpukan tarif. Skenario yang komponennya tidak ada di data tidak dibuat; tanpa nilai ekspor = []. */
export function skenario(tarif, ekspor) {
  if (!ekspor) return [];
  const j = (k) => tarif.find((x) => x.jenis === k), s = j("tarif-s232"), c = j("bea-imbalan"), a = j("antidumping");
  return [["s232", [s], "umum"], ["cvd", [s, c], "umum"], ["ad", [s, c, a], "umum"], ["maks", [s, c, a], "maks"]]
    .filter(([, l]) => l.every(Boolean))
    .map(([id, l, kol]) => {
      const pct = Math.round(l.reduce((t, x) => t + x[kol], 0) * 100) / 100;
      return { id, pct, bea: (ekspor.usd * pct) / 100, bagian: l.map((x) => ({ jenis: x.jenis, pct: x[kol] })), status: l.every((x) => x.status === "final") ? "final" : "awal" };
    });
}

/* ---------- pabrik baru ---------- */
/** Status dari kalimat ringkasan berita, aturan terbuka (ditulis juga di halaman). Tak cocok = "belum_pasti". */
export function statusPabrik(ringkas) {
  const s = String(ringkas || "").toLowerCase();
  if (/mengumumkan|menyatakan|berencana/.test(s)) return "diumumkan";
  if (/mulai membangun/.test(s)) return "konstruksi";
  return /memulai operasi|mulai memproduksi|menjalankan|meresmikan/.test(s) ? "beroperasi" : "belum_pasti";
}

/** Peristiwa pabrik baru/ekspansi di Indonesia, terbaru dulu. Tanpa tanggal = tidak ditampilkan. */
export const peristiwaPabrik = (baris = []) => baris
  .filter((b) => b.negara === "id" && (b.jenis === "pabrik-baru" || b.jenis === "ekspansi") && b.tanggal)
  .map((b) => ({ ...b, status: statusPabrik(b.ringkas) }))
  .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

const URUT_FAS = ["beroperasi", "konstruksi", "rencana", "belum-dipastikan"];
/** Fasilitas di Indonesia yang punya status dan tanggal sumber; yang beroperasi dulu. */
export const fasilitasPabrik = (daftar = []) => daftar
  .filter((f) => f.status && f.sumber?.[0]?.tanggal)
  .map((f) => ({ ...f, tanggal: f.sumber[0].tanggal }))
  .sort((a, b) => URUT_FAS.indexOf(a.status) - URUT_FAS.indexOf(b.status) || b.tanggal.localeCompare(a.tanggal));
