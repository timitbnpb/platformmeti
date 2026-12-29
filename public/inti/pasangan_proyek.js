// Antrean pencocokan proyek: arah penggabungan dan bentuk baris data/proyek_koreksi.json. Murni, diuji di tests/pasangan-proyek.test.mjs.
const PUTUSAN = ["gabung_ke", "beda"];
const kunci = (a, b) => [a, b].sort().join("|");

/** Badan kirim: saat digabung, id pj_ (punya halaman profil) yang dipertahankan. */
export const badanPutusan = ({ a, b }, aksi) => (aksi === "gabung_ke" && a.startsWith("pj_") && !b.startsWith("pj_") ? { a: b, b: a, aksi } : { a, b, aksi });

const putusan = (rows) => rows.filter((r) => r.entitas === "proyek" && r.status === "setuju" && PUTUSAN.includes(r.kolom));

/** Antrean yang belum diputus. */
export function belumDiputus(antrean, rows) {
  const sudah = new Set(putusan(rows).map((r) => kunci(r.entitas_id, r.nilai_usulan)));
  return antrean.filter((q) => !sudah.has(kunci(q.a, q.b)));
}

/** Putusan yang disetujui menjadi baris untuk data/proyek_koreksi.json (tanpa sumber https: tidak ikut). */
export const barisKoreksi = (rows) => putusan(rows).filter((r) => /^https:\/\//.test(r.sumber_url || "")).map((r) => ({
  id: r.entitas_id, medan: r.kolom, nilai: r.nilai_usulan, sumber: r.sumber_url,
  tanggal: new Date(r.diputus_pada * 1000).toISOString().slice(0, 10), catatan: r.alasan,
}));
