/* SROI (nilai sosial tiap rupiah). Murni. Satuan: uang Rp, "persen" 0..100, emisi tCO2, sampah ton, lahan ha; semua jumlah per tahun.
   Dampak kotor = jumlah x harga pengganti. Diakui = (1 - tanpa proyek) x (1 - pindah) x (1 - andil pihak lain).
   Dampak memudar tiap tahun: x (1 - pudar)^(t-1). SROI = nilai kini dampak bersih / nilai kini biaya (capex + opex + ganti).
   Kerugian (lahan produktif yang hilang) mengurangi dampak, tidak menambah biaya. */
const P = (x) => x / 100;

/** Daftar dampak: {id, kelompok, pihak, jumlah, satuan, harga, kotor, diakui, bersih}. Kerugian bernilai negatif dan tidak dipotong. */
export function dampak(m) {
  const diakui = (kel, pindah) => (1 - P(m["tanpa_" + kel])) * (1 - (pindah ? P(m.pindah) : 0)) * (1 - P(m.andil_lain));
  const baris = [
    ["bbm", "ekonomi", "warga", m.bbm, "liter", m.harga_bbm],
    ["usaha", "ekonomi", "usaha", m.usaha, "unit", m.laba_usaha, 1],
    ["kerja", "ekonomi", "pekerja", m.kerja, "orang", m.upah_bulan * 12 * P(m.porsi_kerja), 1],
    ["waktu", "sosial", "warga", m.penerima * m.waktu, "jam", m.upah_jam * P(m.porsi_waktu)],
    ["sakit", "sosial", "warga", m.sakit, "kasus", m.biaya_sakit],
    ["emisi", "lingkungan", "dunia", m.emisi, "tCO2", m.harga_emisi],
    ["sampah", "lingkungan", "pemerintah", m.sampah, "ton", m.biaya_sampah],
  ].map(([id, kelompok, pihak, jumlah, satuan, harga, pindah]) => {
    const kotor = jumlah * harga, d = diakui(kelompok, pindah);
    return { id, kelompok, pihak, jumlah, satuan, harga, kotor, diakui: d, bersih: kotor * d };
  });
  const rugi = m.lahan * m.hasil_lahan;
  return [...baris, { id: "lahan", kelompok: "rugi", pihak: "warga", jumlah: m.lahan, satuan: "ha", harga: m.hasil_lahan, kotor: -rugi, diakui: 1, bersih: -rugi }];
}

export function hitung(m) {
  const n = Math.round(m.umur), r = P(m.diskonto), tahun = Array.from({ length: n }, (_, i) => i + 1);
  const semua = dampak(m), ada = semua.filter((b) => b.kotor);
  if (!semua.some((b) => b.kotor > 0)) return { tolak: [{ isian: "bbm", kunci: "tolak.dampak" }] };
  if (!(m.capex + m.opex > 0)) return { tolak: [{ isian: "capex", kunci: "tolak.biaya" }] };
  const jumlah = (a) => a.reduce((s, x) => s + x, 0), kini = (f) => jumlah(tahun.map((t) => f(t) / (1 + r) ** t));
  const pudar = (t) => (1 - P(m.pudar)) ** (t - 1), untung = jumlah(ada.filter((b) => b.kotor > 0).map((b) => b.bersih)), rugi = -jumlah(ada.filter((b) => b.kotor < 0).map((b) => b.bersih));
  const gantiKe = (t) => (m.ganti > 0 && m.ganti_tahun >= 1 && t % Math.round(m.ganti_tahun) === 0 && t < n ? m.ganti : 0); // tahun terakhir tidak mengganti alat
  const manfaat = (t) => untung * pudar(t) - rugi, biaya = (t) => m.opex + gantiKe(t);
  const pvManfaat = kini(manfaat), pvBiaya = m.capex + kini(biaya), pvKotor = kini(() => jumlah(ada.filter((b) => b.kotor > 0).map((b) => b.kotor)));
  const pvTanpaPudar = kini(() => untung), pvUntung = kini((t) => untung * pudar(t)), pvRugi = kini(() => rugi);
  const bersih = [-m.capex, ...tahun.map((t) => manfaat(t) - biaya(t))];
  let k = 0; const kumulatif = bersih.map((x) => (k += x)), i = kumulatif.findIndex((x) => x >= 0);
  const balik = i > 0 ? i - 1 + -kumulatif[i - 1] / bersih[i] : null;
  const pihak = ["warga", "pekerja", "usaha", "pemerintah", "dunia"].map((p) => [p, jumlah(ada.filter((b) => b.pihak === p).map((b) => b.bersih))]).filter(([, v]) => v);
  const peringatan = [{ kunci: "ingat.banding", nilai: {} }, { kunci: "ingat.klaim", nilai: {} }];
  if (m.usaha > 0 && m.kerja > 0) peringatan.push({ kunci: "ingat.ganda", nilai: {} });
  if (pvManfaat < pvBiaya) peringatan.push({ kunci: "ingat.kurang", nilai: {} });
  const terbesar = ada.toSorted((a, b) => b.bersih - a.bersih)[0];
  if (terbesar.bersih > 0.7 * untung && ada.length > 1) peringatan.push({ kunci: "ingat.tunggal", nilai: {} });
  return {
    tolak: [],
    utama: [
      { id: "sroi", nilai: pvManfaat / pvBiaya, satuan: "kali" },
      { id: "dampak", nilai: pvManfaat, satuan: "Rp" },
      { id: "biaya", nilai: pvBiaya, satuan: "Rp" },
      { id: "setahun", nilai: untung - rugi, satuan: "Rp" },
    ],
    rancangan: ada.map((b) => ({ id: b.id, jumlah: b.jumlah, satuan: b.satuan, nilai: Math.round(b.harga), ket: "ket." + b.id })),
    produksi: null,
    capex: { total: m.capex, baris: [{ id: "capex", nilai: m.capex }] },
    opex: { total: jumlah(tahun.map(biaya)) / n, baris: [{ id: "opex", nilai: m.opex }, { id: "ganti", nilai: jumlah(tahun.map(gantiKe)) / n }] },
    arus: { proyek: [0, ...tahun.map(manfaat)], ekuitas: [m.capex, ...tahun.map(biaya)], kumulatif },
    ukuran: { roi: null, irr: null, npv: pvManfaat - pvBiaya, balik, lcoe: null, dscr: null },
    emisi: { ton_per_tahun: m.emisi },
    grafik: [
      { id: "jalan", bentuk: "air-terjun", x: ["jalan.kotor", "jalan.potong", "jalan.pudar", "jalan.rugi", "jalan.biaya"], seri: [{ id: "nilai", y: [pvKotor, pvTanpaPudar - pvKotor, pvUntung - pvTanpaPudar, -pvRugi, -pvBiaya] }], satuan: "Rp" },
      { id: "dampak", bentuk: "batang", x: ada.map((b) => "rancang." + b.id), seri: [{ id: "nilai", y: ada.map((b) => b.bersih) }], satuan: "Rp" },
      { id: "pihak", bentuk: "batang", x: pihak.map(([p]) => "pihak." + p), seri: [{ id: "nilai", y: pihak.map(([, v]) => v) }], satuan: "Rp" },
    ].filter((g) => g.x.length),
    peringatan,
  };
}
