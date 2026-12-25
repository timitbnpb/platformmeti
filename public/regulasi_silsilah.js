/* Silsilah aturan: semua aturan yang tersambung lewat mengubah/mencabut (rantai `ikatan` dan `diikat_oleh`), urut tanggal.
   Murni, tanpa impor (diuji tests/aturan_paket.test.mjs). Sambungan ke id di luar basis dan jenis hubungan lain dilewati. */
const UBAH = new Set(["mengubah", "mencabut"]);
const waktu = (r) => String(r.tanggal_ditetapkan || `${r.tahun || "9999"}-99`);

/** Hasil: [] bila kurang dari 3 aturan (tetangga langsung sudah tampil); selain itu [{ r, mengubah: [id], mencabut: [id] }]. */
export function silsilah(id, byId) {
  const sisi = new Map(), tetangga = new Map();
  const tambah = (dari, ke, jenis) => {
    if (!UBAH.has(jenis) || !byId.has(dari) || !byId.has(ke)) return;
    sisi.set(`${dari}|${ke}|${jenis}`, { dari, ke, jenis });
    for (const [a, b] of [[dari, ke], [ke, dari]]) (tetangga.get(a) || tetangga.set(a, new Set()).get(a)).add(b);
  };
  for (const r of byId.values()) {
    for (const x of r.ikatan || []) tambah(r.id, x.ke, x.jenis);
    for (const x of r.diikat_oleh || []) tambah(x.dari, r.id, x.jenis);
  }
  const ikut = new Set([id]);
  for (const a of ikut) for (const b of tetangga.get(a) || []) ikut.add(b); // Set bertambah selagi diiterasi: penelusuran melebar
  if (ikut.size < 3) return [];
  return [...ikut].map((i) => byId.get(i)).sort((a, b) => waktu(a).localeCompare(waktu(b)) || a.id.localeCompare(b.id))
    .map((r) => ({ r, ...Object.fromEntries([...UBAH].map((j) => [j, [...sisi.values()].filter((s) => s.dari === r.id && s.jenis === j).map((s) => s.ke)])) }));
}
