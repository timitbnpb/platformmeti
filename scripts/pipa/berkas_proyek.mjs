// Bangun indeks dan daftar pemain untuk /berkas-proyek, dan baris nilai rupiah dampak, dari data yang sudah ada di repo.
// Isi tiap berkas (public/data/berkas_proyek/<id>.json) dikurasi tangan dan diperiksa tests/berkas_proyek.test.mjs. Jalankan: node scripts/pipa/berkas_proyek.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";

const D = new URL("../../public/data/", import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f + ".json", D), "utf8"));
export const URUTAN = ["plts-desa", "plts-atap-publik", "pompa-surya", "pltmh", "biogas", "psel", "biomassa", "pltp", "plts-terapung", "pltb", "bess-pulau", "hidrogen"];
const PENYEDIA = { surya: "surya", bayu: "angin", hidro: "hidro", "panas-bumi": "panas bumi", bioenergi: "biogas/biomassa", "biomassa-sampah": "sampah/WtE", penyimpanan: "baterai/penyimpanan", hidrogen: "hidrogen" };
const JALAN = { beroperasi: 0, konstruksi: 1, izin: 2, rencana: 3 };
const huruf = (s) => String(s ?? "").toLowerCase();

/** Pemain satu berkas: proyek sejenis, penyedia, riset, pakar, pemberi hibah riset, pendana. Urutan: yang paling cocok dulu. */
export function pemain(b, s) {
  const tek = new Set(b.teknologi), kata = b.kata.map(huruf), kena = (t) => kata.filter((k) => huruf(t).includes(k)).length;
  const urut = (a, f, n) => a.map((x) => [f(x), x]).filter(([v]) => v > 0).toSorted((x, y) => y[0] - x[0]).slice(0, n).map(([, x]) => x);
  const cocok = (l) => (l ?? []).filter((x) => tek.has(x)).length;
  return {
    proyek: urut(s.proyek.filter((p) => tek.has(p.tek) && p.status in JALAN), (p) => 100 * Math.min(2, kena(p.nama)) + 10 * (4 - JALAN[p.status]) + Math.min(9, Math.log2(1 + (p.mw ?? 0))), 8).map((p) => ({ id: p.id, nama: p.nama, mw: p.mw, status: p.status, prov: p.prov, pemilik: p.pemilik?.nama ?? null, org: p.pemilik?.org_id ?? null })),
    penyedia: urut(s.penyedia, (x) => (x.teknologi.some((t) => b.teknologi.some((k) => PENYEDIA[k] === t)) ? 1 + (x.organisasi_id ? 2 : 0) + (x.proyek_rujukan.length ? 1 : 0) : 0), 10).map((x) => ({ org: x.organisasi_id, nama: x.nama, layanan: x.kategori_layanan.slice(0, 2), kota: x.lokasi?.kota ?? null, url: x.sumber?.[0]?.url ?? null })),
    riset: urut(s.riset, (r) => { const k = kena(r.judul); return k ? k * 1000 + 100 * cocok(r.sektor) + Math.min(99, r.sitasi / 5) + (r.tahun - 2015) * 10 : 0; }, 6).map((r) => ({ judul: r.judul, tahun: r.tahun, kampus: r.kampus, jurnal: r.jurnal, url: r.doi ? "https://doi.org/" + r.doi : r.sumber_url })),
    pakar: urut(s.pakar, (p) => cocok(p.sektor) * 1000 + (cocok(p.sektor) ? Math.min(999, p.karya) : 0), 6).map((p) => ({ nama: p.nama, kampus: p.kampus, kota: p.kota, karya: p.karya, url: p.sumber_url })),
    hibah: urut(s.hibah, (h) => b.teknologi.reduce((n, k) => n + (h.per_sektor[k] ?? 0), 0), 5).map((h) => ({ nama: h.nama, karya: b.teknologi.reduce((n, k) => n + (h.per_sektor[k] ?? 0), 0), url: h.sumber_url })),
    pendana: urut(s.pendana, (p) => cocok(p.teknologi) * 10 + (cocok(p.teknologi) ? Math.min(9, p.jumlah_proyek ?? 0) : 0), 8).map((p) => ({ nama: p.nama, jenis: p.jenis_pendana, min: p.tiket_min_usd, maks: p.tiket_maks_usd, url: p.sumber_url })),
  };
}

/** Baris nilai rupiah satu dampak {rendah, tengah, tinggi} dari asumsi sroi_*. */
const NILAI = { sroi_laba_usaha: ["usaha", "Laba usaha kecil", "Small business profit"], sroi_upah_bulan: ["kerja", "Pekerjaan baru", "New jobs"], sroi_upah_jam: ["waktu", "Waktu yang dihemat", "Time saved"], sroi_biaya_sakit: ["sakit", "Sakit yang berkurang", "Illness avoided"], sroi_karbon_sosial: ["emisi", "Emisi yang dihindari", "Emissions avoided"], sroi_biaya_sampah: ["sampah", "Sampah yang diolah", "Waste processed"], sroi_hasil_lahan: ["lahan", "Lahan yang hilang", "Land lost"] };
export function nilaiDampak(berkas) {
  return Object.entries(NILAI).map(([k, [id, nama, en]]) => {
    const a = berkas.asumsi[k], s = berkas.sumber.find((x) => x.id === a.sumber_id);
    return { id, asumsi: k, dampak: { id: nama, en }, satuan: a.satuan, rendah: a.rendah, tengah: a.nilai, tinggi: a.tinggi, tahun: Number(a.tanggal.slice(0, 4)), cara: { id: a.catatan ?? "", en: a.catatan_en ?? "" }, bukti: a.tingkat_bukti, sumber: [{ nama: `${s.judul}, ${s.penerbit}`, url: s.url, tanggal: a.tanggal }] };
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const tulis = (f, d) => writeFileSync(new URL(f + ".json", D), JSON.stringify(d) + "\n");
  const s = { proyek: J("proyek_terpadu").baris, penyedia: J("penyedia_teknologi").baris, riset: J("riset"), pakar: J("pakar_riset"), hibah: J("hibah_riset"), pendana: J("pendana_profil").baris };
  const ada = new Set(readdirSync(new URL("berkas_proyek/", D)).map((f) => f.slice(0, -5))), B = URUTAN.filter((k) => ada.has(k)).map((k) => J("berkas_proyek/" + k));
  tulis("berkas_proyek/indeks", { lapis: "publik", baris: B.map(({ id, nama, ringkas, ikon, teknologi, alat }) => ({ id, nama, ringkas, ikon, teknologi, alat })) });
  tulis("berkas_proyek/pemain", { lapis: "publik", baris: Object.fromEntries(B.map((b) => [b.id, pemain(b, s)])) });
  if (existsSync(new URL("nilai_dampak.json", D))) tulis("nilai_dampak", { ...J("nilai_dampak"), baris: nilaiDampak(J("hitung_asumsi")) });
  console.log(`berkas_proyek: ${B.length} berkas`);
}
