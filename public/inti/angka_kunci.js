/* Angka kunci nasional dari /data/angka_kunci.json (scripts/pipa/angka_kunci.mjs). Layar tidak menanam angka nasional sendiri.
   Pakai: await muatAngka(); const a = angkaKunci("bauran_energi_primer"); sumberTeks(a). */
let janji = null, peta = new Map();
export function muatAngka() {
  janji ||= fetch("/data/angka_kunci.json", { credentials: "same-origin" })
    .then((r) => { if (!r.ok) throw new Error("angka_kunci " + r.status); return r.json(); })
    .then((d) => { peta = new Map(d.angka.map((a) => [a.id, a])); return d.angka; })
    .catch((e) => { janji = null; throw e; });
  return janji;
}
/** Entri besaran, atau null bila belum dimuat atau tidak ada (tampilkan "belum ada data", jangan 0). */
export const angkaKunci = (id) => peta.get(id) ?? null;
/** "Nama sumber, tahun" (teks polos; escape di pemanggil sebelum masuk innerHTML). */
export const sumberTeks = (a) => (a?.sumber ? `${a.sumber.nama}, ${a.tahun}` : "");
