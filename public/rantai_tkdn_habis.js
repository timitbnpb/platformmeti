/* Kalender habisnya sertifikat TKDN (tkdn_produk.json): hitungan murni. Uji: tests/rantai_tkdn_habis.test.mjs. */
const tambahBulan = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
const kuartal = (iso) => ({ y: +iso.slice(0, 4), q: Math.floor((+iso.slice(5, 7) - 1) / 3) + 1 });

/** baris sertifikat -> { batas, lewat, segera: [baris habis sebelum batas], kolom: [{ y, q, n: { kategori: jumlah } }] } dari kuartal hari ini sampai akhir tahun depan. */
export function habisTkdn(baris, hariIni, bulan = 6) {
  const batas = tambahBulan(hariIni, bulan), ada = baris.filter((r) => /^\d{4}-\d\d-\d\d$/.test(r.berlaku_sampai || ""));
  const kolom = [], awal = kuartal(hariIni);
  for (let y = awal.y, q = awal.q; y <= awal.y + 1; q === 4 ? (y++, (q = 1)) : q++) kolom.push({ y, q, n: {} });
  for (const r of ada) {
    if (r.berlaku_sampai < hariIni) continue;
    const k = kuartal(r.berlaku_sampai), c = kolom.find((x) => x.y === k.y && x.q === k.q);
    if (c) c.n[r.kategori] = (c.n[r.kategori] || 0) + 1;
  }
  return { batas, lewat: ada.filter((r) => r.berlaku_sampai < hariIni).length, segera: ada.filter((r) => r.berlaku_sampai >= hariIni && r.berlaku_sampai < batas), kolom };
}
