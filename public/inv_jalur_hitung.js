// Jalur masuk investasi (GM-10): menyambung data/jalur_masuk.json (hanya rujukan) ke entri izin_kontrak, panduan, dan insentif. Murni, tanpa DOM.
export const ID_PANDUAN = "izin-ipp";

/** Langkah terurut untuk { tek, asal }; null bila masukan tidak dikenal. Rujukan yang tidak ada melempar galat (jangan diam-diam hilang). */
export function langkahJalur(konfig, { tek, asal } = {}, { izin, panduan, insentif }) {
  if (!konfig.teknologi.includes(tek) || !konfig.asal.includes(asal)) return null;
  const cari = (daftar, id) => { const x = daftar.find((v) => v.id === id); if (!x) throw new Error("rujukan " + id); return x; };
  const g = cari(panduan.panduan, ID_PANDUAN);
  return konfig.langkah.filter((l) => !l.asal || l.asal.includes(asal)).map((l, i) => {
    const p = l.panduan == null ? null : g.langkah[l.panduan];
    if (l.panduan != null && !p) throw new Error("rujukan panduan " + l.panduan);
    return {
      no: i + 1, id: l.id, instansi: l.instansi, judul: l.judul || p.judul, isi: p?.isi || null, panduan: !!p,
      tanya: [...(l.tanya_tek?.[tek] || []), ...(l.tanya || [])].map((id) => cari(izin.tanya, id)),
      insentif: [...(l.insentif?.semua || []), ...(l.insentif?.[tek] || [])].map((id) => cari(insentif.baris, id)).filter((r) => r.status_berlaku === "berlaku"),
      provinsi: !!l.provinsi, kepemilikan: l.kepemilikan ? konfig.kepemilikan_asing : null,
    };
  });
}

export const barisProvinsi = (perizinan, kode) => perizinan.baris.find((r) => r.kode === String(kode)) || null;

/** Pilihan dari ?tek=&asal=&prov= berdaftar putih; nilai tak dikenal diabaikan. */
export function bacaPilihan(cari, daftar) {
  const q = new URLSearchParams(cari), out = {};
  for (const [k, sah] of [["tek", daftar.teknologi], ["asal", daftar.asal], ["prov", daftar.prov]]) { const v = q.get(k); if (v && sah.includes(v)) out[k] = v; }
  return out;
}

/* ---------- ringkasan proyek untuk grafik tab Proyek ---------- */
const sah = (b) => b.tek && Number.isFinite(b.mw) && b.mw > 0;

/** MW per provinsi per teknologi: `atas` = n terbesar, `sisa` = provinsi lainnya diringkas. */
export function perProvinsi(baris, n = 10) {
  const m = new Map();
  for (const b of baris) {
    if (!sah(b) || !b.prov_kode) continue;
    const x = m.get(b.prov_kode) || m.set(b.prov_kode, { kode: b.prov_kode, nama: b.prov, mw: 0, n: 0, tek: {} }).get(b.prov_kode);
    x.mw += b.mw; x.n++; x.tek[b.tek] = (x.tek[b.tek] || 0) + b.mw;
  }
  const urut = [...m.values()].sort((a, z) => z.mw - a.mw || a.nama.localeCompare(z.nama, "id")), lain = urut.slice(n);
  return { atas: urut.slice(0, n), sisa: { prov: lain.length, mw: lain.reduce((a, x) => a + x.mw, 0), n: lain.reduce((a, x) => a + x.n, 0) } };
}

/** Jumlah proyek per teknologi x kelas ukuran; `kelas` = metode.kelas_ukuran [[nama, batas atas | null]]. */
export function perKelas(baris, kelas) {
  const m = new Map();
  for (const b of baris) {
    if (!sah(b)) continue;
    const [nama] = kelas.find(([, batas]) => batas == null || b.mw < batas);
    const x = m.get(b.tek) || m.set(b.tek, { tek: b.tek, n: 0, ukuran: Object.fromEntries(kelas.map(([k]) => [k, 0])) }).get(b.tek);
    x.n++; x.ukuran[nama]++;
  }
  return [...m.values()].sort((a, z) => z.n - a.n || a.tek.localeCompare(z.tek));
}
