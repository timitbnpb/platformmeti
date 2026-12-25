/* Pantau resmi dan matriks program x teknologi (/kebijakan): saringan murni tanpa DOM, dipakai juga oleh /risiko. */
export const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "penyimpanan", "hidrogen", "nuklir"];
export const TOPIK_TEK = { surya: "surya", angin: "bayu", hidro: "hidro", panas_bumi: "panas-bumi", bioenergi: "bioenergi", penyimpanan: "penyimpanan", hidrogen: "hidrogen", nuklir: "nuklir" };
const ALIAS = { pltp: "panas-bumi", "biomassa-sampah": "bioenergi" };
export const kodeTek = (k) => (TEK.includes(ALIAS[k] || k) ? ALIAS[k] || k : null);
const AWALAN = { PLTS: "surya", PLTB: "bayu", PLTA: "hidro", PLTM: "hidro", PLTMH: "hidro", PLTP: "panas-bumi", PLTBM: "bioenergi", PLTBG: "bioenergi", PLTSA: "bioenergi", PLTN: "nuklir" };
export const tekTopik = (topik) => [...new Set((topik || []).map((x) => TOPIK_TEK[x]).filter(Boolean))];

/** Sumber pemerintah = domain .go.id (media, lembaga kajian, dan siaran METI tidak masuk). */
export function sumberPemerintah(u) {
  try { const x = new URL(u); return x.protocol === "https:" && x.hostname.endsWith(".go.id"); } catch { return false; }
}

const terakhir = (a) => a.filter(Boolean).sort().at(-1) || null;
const regNama = (r) => `${String(r.jenis || "").toUpperCase()} ${r.nomor}${r.tahun ? "/" + r.tahun : ""}`;

/* tiap set: (data mentah, L = pemilih bahasa) -> {baris, keluar, periksa}. ke = rumah di situs ini (null = hanya sumber). */
const hasil = (semua, periksa) => ({ baris: urutTerbaru(semua.filter((r) => sumberPemerintah(r.sumber))), keluar: semua.filter((r) => !sumberPemerintah(r.sumber)).length, periksa });
export const SET = {
  regulasi: { berkas: "regulasi.json", rumah: "/regulasi", olah: (d) => hasil(d.baris.map((r) => ({ id: r.id, judul: r.judul, ket: [regNama(r), r.instansi_penerbit], tanggal: r.tanggal_ditetapkan, tek: tekTopik(r.topik), ke: "/regulasi?id=" + encodeURIComponent(r.id), sumber: r.url_sumber })), terakhir(d.baris.map((r) => r.tanggal_ambil))) },
  amdal: { berkas: "amdal.json", rumah: "/izin-kontrak", olah: (d) => hasil(d.baris.map((r) => ({ id: r.id, judul: r.nama_kegiatan, ket: [r.jenis_dokumen, r.pemrakarsa, r.lokasi?.provinsi], tanggal: r.tanggal_mulai || r.tanggal, mulai: r.tanggal_mulai, jenis: r.jenis_dokumen, tek: [kodeTek(r.teknologi)].filter(Boolean), ke: r.proyek_id ? "/p/" + encodeURIComponent(r.proyek_id) : null, sumber: r.sumber_url })), d.meta?.diperbarui || d.dibangun_pada) },
  tender: { berkas: "tender.json", rumah: "/proyek#tender", olah: (d) => hasil(d.baris.map((r) => ({ id: r.id, judul: r.judul, ket: [r.instansi, r.provinsi], tanggal: r.tanggal, tek: [kodeTek(r.teknologi)].filter(Boolean), ke: "/proyek#tender", sumber: r.sumber_url })), d.meta?.diperbarui || d.dibangun_pada) },
  lelang: { berkas: "lelang.json", rumah: "/lelang#putaran", olah: (d) => {
    const s = new Map(d.sumber.map((x) => [x.id, x.url]));
    return hasil(d.putaran.flatMap((p) => p.riwayat.map((h, i) => ({ id: `${p.id}-${i}`, judul: p.nama, ket: [h.catatan, p.penyelenggara?.nama], tanggal: h.tanggal, tek: [kodeTek(p.teknologi)].filter(Boolean), ke: "/lelang#putaran", sumber: s.get(h.sumber_id) }))), d.dibangun_pada);
  } },
  dpr: { berkas: "dpr_energi.json", rumah: "/dpr-energi", olah: (d, L = (o) => o.id) => hasil(d.agenda.map((a, i) => ({ id: "dpr-" + i, judul: L(a.judul), ket: [a.jenis, L(a.hasil)], tanggal: a.tanggal, tek: [], ke: "/dpr-energi", sumber: d.sumber[a.sumber_id]?.url })), d.meta?.diperbarui || d.dibangun_pada) },
  esdm: { berkas: "peristiwa_ebt.json", rumah: null, olah: (d) => hasil(d.baris.map((r) => ({ id: r.id, judul: r.judul, ket: [r.provinsi], tanggal: r.tanggal, tek: [...new Set(r.pembangkit.map((n) => AWALAN[n.split(" ")[0].toUpperCase()]).filter(Boolean))], ke: null, sumber: r.sumber_url })), terakhir(d.baris.map((r) => r.tanggal_periksa))) },
};

/** Kelompok yang dirender: yang punya baris pemerintah. data[k] kosong (gagal dimuat) tetap "isi" supaya tombol coba lagi tampil. */
export function kelompok(data, L) {
  const kosong = Object.keys(SET).filter((k) => data[k] && !SET[k].olah(data[k], L).baris.length);
  return { isi: Object.keys(SET).filter((k) => !kosong.includes(k)), kosong };
}

/** Terbaru dulu; tanpa tanggal di akhir. */
export function urutTerbaru(a) {
  return a.toSorted((x, z) => String(z.tanggal || "").localeCompare(String(x.tanggal || "")));
}
export function saring(baris, { q = "", tek = "" } = {}) {
  const c = String(q).trim().toLowerCase();
  return baris.filter((r) => (!tek || r.tek.includes(tek)) && (!c || `${r.judul} ${r.ket.filter(Boolean).join(" ")}`.toLowerCase().includes(c)));
}

/** Matriks program x teknologi: sel = aturan dasar program yang di basis regulasi ditandai topik teknologi itu (turunan, EST). */
export function matriks(program, regulasi) {
  const per = new Map(regulasi.map((r) => [r.url_sumber, r]));
  const baris = program.map((p) => {
    const sel = {};
    for (const d of p.dasar || []) {
      const r = d.url && per.get(d.url);
      for (const k of tekTopik(r?.topik)) (sel[k] ??= []).push({ id: r.id, nama: d.nama });
    }
    return { kode: p.kode, nama: p.nama, sel };
  });
  return { tek: TEK.filter((k) => baris.some((b) => b.sel[k])), baris };
}

/* ---------- penyiapan data grafik (murni, diuji) ---------- */
const tambah = (m, k) => { if (k) m[k] = (m[k] || 0) + 1; };

/** Pengumuman per triwulan sejak `dariTahun`, dari tanggal mulai; triwulan tanggal periksa `sampai` ditandai berjalan. Tanpa tanggal sah: tidak ikut. */
export function perTriwulan(baris, sampai, dariTahun = 2022) {
  const ke = (s) => (/^\d{4}-(0[1-9]|1[0-2])/.test(s || "") ? Number(s.slice(0, 4)) * 4 + Math.floor((Number(s.slice(5, 7)) - 1) / 3) : null);
  const awal = dariTahun * 4, jalan = ke(sampai);
  if (jalan == null) return [];
  const sah = baris.map((r) => [ke(r.mulai), r]).filter(([i]) => i != null && i >= awal);
  const akhir = Math.max(jalan, ...sah.map(([i]) => i));
  const out = Array.from({ length: Math.max(0, akhir - awal + 1) }, (_, k) => ({ th: Math.floor((awal + k) / 4), q: ((awal + k) % 4) + 1, n: 0, tek: {}, jenis: {}, berjalan: awal + k === jalan }));
  for (const [i, r] of sah) { const x = out[i - awal]; x.n++; for (const k of r.tek) tambah(x.tek, k); tambah(x.jenis, r.jenis); }
  return out;
}

/** Jumlah butir per bulan, paling banyak `n` bulan terakhir di dalam rentang bertanggal `semua` (bulan di luar rentang tidak dikarang). */
export function perBulan(baris, n = 12, semua = baris) {
  const ke = (r) => (/^\d{4}-(0[1-9]|1[0-2])/.test(r.tanggal || "") ? Number(r.tanggal.slice(0, 4)) * 12 + Number(r.tanggal.slice(5, 7)) - 1 : null);
  const rentang = semua.map(ke).filter((i) => i != null), tanpa = baris.filter((r) => ke(r) == null).length;
  if (!rentang.length) return { bulan: [], tanpa };
  const akhir = rentang.reduce((a, b) => Math.max(a, b)), awal = Math.max(akhir - n + 1, rentang.reduce((a, b) => Math.min(a, b)));
  const bulan = Array.from({ length: akhir - awal + 1 }, (_, k) => ({ bulan: `${Math.floor((awal + k) / 12)}-${String(((awal + k) % 12) + 1).padStart(2, "0")}`, n: 0 }));
  for (const r of baris) { const i = ke(r); if (i != null && i >= awal && i <= akhir) bulan[i - awal].n++; }
  return { bulan, tanpa };
}

/** Perda energi yang sudah terpetakan per provinsi (wilayah.json), terbanyak dulu. */
export const perdaProvinsi = (baris) => baris.map((p) => ({ kode: p.kode, nama: p.nama, n: Array.isArray(p.perda) ? p.perda.length : 0 })).sort((a, b) => b.n - a.n || a.nama.localeCompare(b.nama));

/** Batas sumbu batangHtml untuk cacah: 4 langkah bilangan bulat (batangHtml membulatkan label 2,5 jadi 3). */
export const sumbuCacah = (maks) => 4 * Math.max(1, Math.ceil(maks / 4));

/** Aturan per topik menurut status; aturan bertopik ganda dihitung di tiap topiknya. `lain` = status di luar tiga itu. */
export function topikStatus(regulasi) {
  const per = new Map();
  for (const r of regulasi) for (const t of new Set(r.topik || [])) {
    const x = per.get(t) || per.set(t, { topik: t, berlaku: 0, diubah: 0, dicabut: 0, lain: 0, total: 0 }).get(t);
    x[["berlaku", "diubah", "dicabut"].includes(r.status) ? r.status : "lain"]++; x.total++;
  }
  return [...per.values()].sort((a, b) => b.total - a.total || a.topik.localeCompare(b.topik));
}

/** Topik teratas x tahun sejak `dari` sampai tahun terbaru di data. */
export function topikTahun(regulasi, { dari = 2017, atas = 8 } = {}) {
  const sah = regulasi.filter((r) => r.tahun >= dari);
  if (!sah.length) return { tahun: [], baris: [] };
  const akhir = Math.max(...sah.map((r) => r.tahun)), tahun = Array.from({ length: akhir - dari + 1 }, (_, i) => dari + i);
  const baris = topikStatus(sah).slice(0, atas).map((x) => ({ topik: x.topik, total: x.total, sel: tahun.map((th) => sah.filter((r) => r.tahun === th && (r.topik || []).includes(x.topik)).length) }));
  return { tahun, baris };
}
