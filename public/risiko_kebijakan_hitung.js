/* /risiko: peta panas isu kebijakan per teknologi (murni, tanpa DOM). Tanpa penilaian editorial: hanya hitungan tautan pada data isu.
   Skor (Hipotesis) = 100 x rata-rata (isu terbuka / maks, regulasi terkait / maks, proyek terdampak / maks). */
import { TEK, kodeTek, tekTopik } from "/keb_pantau_hitung.js";

export const KOLOM = ["isu", "reg", "proyek"];

export function panas(isu, regulasi, proyek) {
  const reg = new Map(regulasi.map((r) => [r.id, r])), pj = new Map(proyek.map((p) => [p.id, p]));
  const per = new Map(); let tanpa = 0;
  for (const i of isu.filter((x) => x.status !== "selesai")) {
    const aturan = (i.regulasi_ids || []).filter((id) => reg.has(id));
    const kena = (i.proyek_ids || []).filter((id) => pj.has(id));
    const tek = new Set([...aturan.flatMap((id) => tekTopik(reg.get(id).topik)), ...kena.map((id) => kodeTek(pj.get(id).teknologi)).filter(Boolean)]);
    if (!tek.size) tanpa++;
    for (const k of tek) {
      const b = per.get(k) || per.set(k, { tek: k, isu: [], reg: new Set(), proyek: new Set() }).get(k);
      const milik = kena.filter((id) => kodeTek(pj.get(id).teknologi) === k);
      b.isu.push({ id: i.id, judul: i.judul, terbaru: i.terbaru, reg: aturan, proyek: milik });
      aturan.forEach((id) => b.reg.add(id));
      milik.forEach((id) => b.proyek.add(id));
    }
  }
  const baris = TEK.filter((k) => per.has(k)).map((k) => per.get(k)).map((b) => ({ ...b, n: { isu: b.isu.length, reg: b.reg.size, proyek: b.proyek.size } }));
  const maks = Object.fromEntries(KOLOM.map((k) => [k, Math.max(0, ...baris.map((b) => b.n[k]))]));
  for (const b of baris) b.skor = Math.round((100 * KOLOM.reduce((s, k) => s + (maks[k] ? b.n[k] / maks[k] : 0), 0)) / KOLOM.length);
  return { baris: baris.sort((a, z) => z.skor - a.skor), maks, tanpa };
}

/** Isu di balik satu sel: kolom reg/proyek hanya isu yang menyumbang hitungan itu; skor = semua. */
export function isuSel(baris, kolom) {
  return (kolom === "reg" || kolom === "proyek" ? baris.isu.filter((i) => i[kolom].length) : baris.isu).toSorted((a, z) => String(z.terbaru || "").localeCompare(String(a.terbaru || "")));
}
/** Kelas warna 0..4 menurut posisi terhadap nilai terbesar kolom. */
export const tingkat = (v, maks) => (v && maks ? Math.ceil((4 * v) / maks) : 0);
