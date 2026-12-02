/* Garis waktu satu peraturan (butir 82). Murni, tanpa impor (diuji tests/hukum-garis.test.mjs).
   Dari relasi yang sudah ada di /api/hukum/dok: `keluar` (naskah ini mengubah/mencabut/mengganti X) dan `masuk` (Y mengubah/mencabut/mengganti naskah ini).
   Peristiwa aktif terjadi pada tanggal naskah ini; peristiwa pasif pada tanggal naskah Y. Relasi "mengingat" dan "merujuk" bukan perubahan, jadi dilewati. */
const UBAH = new Set(["mengubah", "mencabut", "mengganti"]);

/** Tahun dari id atau judul ("permen-esdm-4-2020" -> 2020); null bila tak ada. */
export const tahunDariId = (s) => { const m = /(?:^|\D)((?:19|20)\d{2})(?!\d)/.exec(String(s || "")); return m ? Number(m[1]) : null; };

/** dok = { tgl_tetap, tahun }; waktuDok(id) -> { tgl, tahun } dari katalog (boleh null).
    Hasil: [{ pasif, jenis, juga, id, judul, status, terdaftar, tgl, tahun, ini }] urut waktu; butir `ini: true` adalah penetapan naskah ini sendiri.
    Kosong bila tak ada relasi perubahan (garis waktu satu titik tidak bercerita apa-apa). */
export function garisWaktu(dok, keluar = [], masuk = [], waktuDok = () => null) {
  const tglIni = dok?.tgl_tetap || null, thIni = dok?.tahun ?? tahunDariId(tglIni);
  const ev = [];
  for (const r of keluar || []) if (UBAH.has(r.jenis)) ev.push({ pasif: false, jenis: r.jenis, id: r.id, judul: r.judul || r.id, status: r.status || null, terdaftar: r.terdaftar !== 0 && r.terdaftar !== false, tgl: tglIni, tahun: thIni, lapis: 1 });
  for (const r of masuk || []) {
    if (!UBAH.has(r.jenis)) continue;
    const w = waktuDok(r.id) || {};
    ev.push({ pasif: true, jenis: r.jenis, id: r.id, judul: r.judul || r.id, status: r.status || null, terdaftar: true, tgl: w.tgl || null, tahun: w.tahun ?? tahunDariId(w.tgl) ?? tahunDariId(r.id) ?? tahunDariId(r.judul), lapis: 2 });
  }
  /* satu naskah bisa tercatat dua kali (mengganti sekaligus mencabut): satu baris, jenis terkuat di depan, sisanya di `juga` */
  const KUAT = { mencabut: 3, mengganti: 2, mengubah: 1 }, per = new Map();
  for (const e of ev) { const k = (e.pasif ? "p|" : "a|") + e.id, x = per.get(k); if (!x) per.set(k, { ...e, juga: [] }); else if (x.jenis !== e.jenis && !x.juga.includes(e.jenis)) { if (KUAT[e.jenis] > KUAT[x.jenis]) { x.juga.push(x.jenis); x.jenis = e.jenis; } else x.juga.push(e.jenis); } }
  ev.length = 0; ev.push(...per.values());
  if (!ev.length) return [];
  ev.push({ ini: true, pasif: false, jenis: "terbit", id: dok?.id ?? null, judul: dok?.judul || "", status: dok?.status || null, terdaftar: true, tgl: tglIni, tahun: thIni, lapis: 0, juga: [] });
  const kunci = (e) => e.tgl || (e.tahun != null ? `${e.tahun}-99` : "9999");   // tanpa tanggal: di akhir tahunnya; tanpa tahun: paling akhir
  return ev.sort((a, b) => kunci(a).localeCompare(kunci(b)) || a.lapis - b.lapis || String(a.judul).localeCompare(String(b.judul), "id")).map(({ lapis, ...e }) => ({ ini: false, ...e }));
}
