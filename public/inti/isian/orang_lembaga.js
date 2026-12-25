/* Spek isian kelompok orang dan lembaga (bentuknya di spek.js): organisasi, orang, pakar riset, anggota DPR, pengurus dan mitra METI,
   penyedia teknologi, produk TKDN, harga komponen. ketat: true untuk isian orang (I-7).
   Kunci baris: `id`; yang tanpa id memakai `nama`, kecuali unit pengurus yang jabatannya unik memakai `jabatan` (kursi tetap, orangnya berganti).
   Tidak ada di sini: bidang[].anggota pengurus (deret bersarang, jalur spek tidak menjangkaunya) dan daftar `asosiasi` mitra (teks, bukan baris). */
import { PROV } from "../prov_singkat.js";

const namaProv = (k) => PROV[k]?.[0];
const kodeProv = (nama) => Object.keys(PROV).find((k) => PROV[k][0].toLowerCase() === String(nama || "").toLowerCase());
const https = (u) => (/^https:\/\//.test(u) ? u : undefined);
const angkaAtau = (v) => (Number.isFinite(v) ? v : undefined);
const daftar = (a) => (Array.isArray(a) ? a : []);
/** Hanya kunci yang nilainya ada. */
const ada = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
/** Salin medan yang diisi, boleh dengan nama kolom lain: salin(isi, "nama situs", { kota: "lokasi" }). */
const salin = (isi, kolom, ganti = {}) => ada(Object.fromEntries([...kolom.split(" ").filter(Boolean).map((k) => [k, isi[k]]), ...Object.entries(ganti).map(([k, ke]) => [ke, isi[k]])]));
/** Pilihan banyak: nilai lama di luar opsi formulir tidak ikut terbuang. */
const gabungOpsi = (lama, baru, opsi) => [...daftar(lama).filter((x) => !opsi.includes(x)), ...baru];
const pilihan = (a, opsi) => daftar(a).filter((x) => opsi.includes(x));
const lokasi = (lama, isi) => ({ ...lama, ...ada({ kota: isi.kota, provinsi: namaProv(isi.prov) }) });
const asal = (lama, isi, meta) => ({ ...lama, ...Object.fromEntries(Object.keys(isi).map((k) => [k, meta.sumber_url])) });
const bukti = (meta) => ({ sumber_url: meta.sumber_url, tingkat_bukti: meta.bukti });

/** tulis(isi, barisLama, meta) -> kolom baris dari medan yang diisi. Pembetulan hanya menulis medan yang berbeda dari urai(baris). */
function spek({ baru, tulis, urai, ...s }) {
  return {
    kelompok: "orang_lembaga", berkas: s.kode, kunci: "id", rinci: null, judul: (isi) => isi.nama, ...s, urai: (b) => ada(urai(b)),
    susun: (isi, meta) => { const lama = baru(meta, isi); return { ...lama, ...tulis(isi, lama, meta) }; },
    ubah(b, isi, meta) {
      const kini = ada(urai(b)), beda = Object.fromEntries(Object.entries(isi).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(kini[k])));
      return Object.keys(beda).length || meta.gambar?.length ? { ...b, ...tulis(beda, b, meta) } : b;
    },
  };
}

const PROVINSI = { nama: "prov", jenis: "prov" };
const NAMA = { nama: "nama", jenis: "teks", wajib: true, maks: 160 };

const KATEGORI = ["swasta", "internasional", "global", "bumn", "kementerian-lembaga", "pemda", "keuangan", "asosiasi", "ormawa", "perguruan-tinggi", "lsm-yayasan", "koperasi", "think-tank", "donor"];
/** { kode, label }: label diambil dari baris lain yang sekode di berkas yang sama, supaya tidak ada daftar kedua. */
const berlabel = (kolom, kode, meta) => ({ kode, label: daftar(meta.baris).find((r) => r[kolom]?.kode === kode)?.[kolom].label ?? kode });
const KEPAKARAN = ["surya", "plts", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "jaringan", "elektrifikasi", "efisiensi", "kebijakan", "pembiayaan", "riset-data", "karbon", "gas", "batubara", "mineral-kritis", "transisi-adil", "kawasan-industri", "industri"];
const PERAN = ["manufaktur", "pengembang", "pemasok", "lembaga", "pendana", "IPP", "EPC", "konsultan", "operator", "pengelola-kawasan"];

const organisasi = spek({
  kode: "organisasi", ikon: "gedung", jalur: ["baris"], halaman: "/direktori", rinci: "/o/",
  medan: [NAMA, { nama: "singkatan", jenis: "teks", maks: 40 }, { nama: "kategori", jenis: "pilih", wajib: true, opsi: KATEGORI },
    { nama: "kepakaran", jenis: "banyak", opsi: KEPAKARAN }, { nama: "peran_rantai", jenis: "banyak", opsi: PERAN },
    { nama: "situs", jenis: "tautan" }, { nama: "deskripsi", jenis: "panjang", maks: 1500 },
    { nama: "tahun_berdiri", jenis: "angka", bulat: true, min: 1600, maks: 2100 }, PROVINSI, { nama: "kota", jenis: "teks", maks: 100 }, { nama: "logo", jenis: "gambar" }],
  baru: (meta) => ({ id: meta.id, kepakaran: [], peran_rantai: [], profil: {}, diperiksa: meta.tanggal, sumber: [{ id: meta.id, jenis: "isian", url: meta.sumber_url, tingkat_bukti: meta.bukti, tanggal_periksa: meta.tanggal }] }),
  tulis: (isi, lama, meta) => ({
    ...salin(isi, "nama singkatan situs deskripsi tahun_berdiri"),
    ...(isi.kategori && { kategori: berlabel("kategori", isi.kategori, meta) }),
    ...(isi.kepakaran && { kepakaran: gabungOpsi(lama.kepakaran, isi.kepakaran, KEPAKARAN) }),
    ...(isi.peran_rantai && { peran_rantai: gabungOpsi(lama.peran_rantai, isi.peran_rantai, PERAN) }),
    ...((isi.prov || isi.kota) && { lokasi: lokasi(lama.lokasi, isi) }),
    ...(meta.gambar?.[0] && { logo: meta.gambar[0] }),
    sumber_isian: asal(lama.sumber_isian, isi, meta),
  }),
  urai: (b) => ({
    nama: b.nama, singkatan: b.singkatan, kategori: b.kategori?.kode, kepakaran: pilihan(b.kepakaran, KEPAKARAN), peran_rantai: pilihan(b.peran_rantai, PERAN),
    situs: https(b.situs), deskripsi: b.deskripsi, tahun_berdiri: angkaAtau(b.tahun_berdiri), prov: kodeProv(b.lokasi?.provinsi), kota: b.lokasi?.kota,
  }),
});

const KELOMPOK_ORANG = ["profesional", "tokoh-publik", "praktisi", "aktivis-tokoh-daerah", "akademisi"];
/** Jabatan berlaku yang baru ditaruh di depan riwayat; yang lama ditandai tidak berlaku. */
function riwayat(lama, isi, meta) {
  const kini = { organisasi_id: isi.organisasi_id ?? lama.organisasi_id ?? null, organisasi: isi.organisasi_terkini ?? lama.organisasi_terkini ?? null, jabatan: isi.jabatan_terkini ?? lama.jabatan_terkini };
  return [{ ...kini, kini: (isi.status ?? lama.status) !== "mantan", sumber_url: meta.sumber_url, mulai: null, selesai: null }, ...daftar(lama.jabatan).map((j) => ({ ...j, kini: false }))];
}
const orang = spek({
  kode: "orang", ikon: "orang", jalur: ["baris"], halaman: "/direktori?tampil=tokoh", ketat: true,
  medan: [NAMA, { nama: "gelar", jenis: "teks", maks: 60 }, { nama: "kelompok", jenis: "pilih", wajib: true, opsi: KELOMPOK_ORANG },
    { nama: "jenis", jenis: "pilih", opsi: ["asosiasi", "anggota-dpr", "pejabat-publik", "direksi", "komisaris", "direksi-komisaris-bumn", "akademisi", "tokoh-daerah"] },
    { nama: "jabatan_terkini", jenis: "teks", wajib: true, maks: 200 }, { nama: "organisasi_terkini", jenis: "teks", maks: 160 }, { nama: "organisasi_id", jenis: "org" },
    { nama: "status", jenis: "pilih", opsi: ["menjabat", "mantan"] }, PROVINSI, { nama: "ringkasan", jenis: "panjang", maks: 1500 }],
  baru: (meta) => ({ id: meta.id, wilayah: { lingkup: "nasional", label: "Nasional" }, sumber_url: meta.sumber_url, tanggal: meta.tanggal }),
  tulis: (isi, lama, meta) => ({
    ...salin(isi, "nama gelar jenis jabatan_terkini organisasi_terkini organisasi_id status ringkasan"),
    ...(isi.kelompok && { kelompok: berlabel("kelompok", isi.kelompok, meta) }),
    ...(isi.prov && { wilayah: { lingkup: "daerah", label: namaProv(isi.prov), provinsi: namaProv(isi.prov) } }),
    ...(isi.ringkasan && { ringkasan_otomatis: false }),
    ...((isi.jabatan_terkini || isi.organisasi_terkini || isi.organisasi_id) && { jabatan: riwayat(lama, isi, meta) }),
    sumber_isian: asal(lama.sumber_isian, isi, meta),
  }),
  urai: (b) => ({
    nama: b.nama, gelar: b.gelar, kelompok: b.kelompok?.kode, jenis: b.jenis, jabatan_terkini: b.jabatan_terkini, organisasi_terkini: b.organisasi_terkini,
    organisasi_id: b.organisasi_id, status: b.status, prov: kodeProv(b.wilayah?.provinsi), ringkasan: b.ringkasan,
  }),
});

const SEKTOR = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir", "laut", "jaringan", "elektrifikasi", "efisiensi", "kebijakan", "karbon", "transisi-adil"];
const pakar = spek({
  kode: "pakar_riset", ikon: "buku", jalur: [], halaman: "/direktori?tampil=riset", ketat: true,
  medan: [NAMA, { nama: "kampus", jenis: "teks", wajib: true, maks: 160 }, { nama: "kota", jenis: "teks", maks: 100 }, PROVINSI,
    { nama: "sektor", jenis: "banyak", opsi: SEKTOR }, { nama: "karya", jenis: "angka", bulat: true, maks: 100000 }],
  baru: (meta) => ({ id: meta.id, kota: "", prov: "", karya: 0, sektor: [], sumber_url: meta.sumber_url, tanggal_periksa: meta.tanggal, tingkat_bukti: meta.bukti }),
  tulis: (isi, lama, meta) => ({ ...salin(isi, "nama kampus kota prov karya"), ...(isi.sektor && { sektor: gabungOpsi(lama.sektor, isi.sektor, SEKTOR) }), tanggal_periksa: meta.tanggal }),
  urai: (b) => ({ nama: b.nama, kampus: b.kampus, kota: b.kota, prov: PROV[b.prov] ? b.prov : undefined, sektor: pilihan(b.sektor, SEKTOR), karya: angkaAtau(b.karya) }),
});

const dpr = spek({
  kode: "dpr_energi", ikon: "parlemen", jalur: ["anggota"], halaman: "/dpr-energi", ketat: true,
  medan: [NAMA, { nama: "fraksi", jenis: "pilih", wajib: true, opsi: ["pdip", "golkar", "gerindra", "nasdem", "pkb", "pks", "pan", "demokrat"] },
    { nama: "dapil", jenis: "teks", wajib: true, maks: 80 }, { ...PROVINSI, wajib: true }, { nama: "jabatan", jenis: "pilih", wajib: true, opsi: ["ketua", "wakil", "anggota"] }],
  baru: (meta) => ({ id: meta.id, catatan: null }),
  tulis: (isi, lama, meta) => ({ ...salin(isi, "nama fraksi dapil jabatan"), ...(isi.prov && { kode_provinsi: isi.prov, dapil_provinsi: namaProv(isi.prov) }), ...bukti(meta) }),
  urai: (b) => ({ nama: b.nama, fraksi: b.fraksi, dapil: b.dapil, prov: b.kode_provinsi, jabatan: b.jabatan }),
});

// penasihat dan dewan punya banyak "Anggota", jadi kuncinya nama; unit lain jabatannya unik
const UNIT = ["penasihat", "dewan", "ketum", "waketum", "bendahara", "sekjen", "eksekutif", "komite", "institute", "wilayah", "muda", "sdu", "staf"];
const pengurus = UNIT.map((u) => spek({
  kode: "pengurus_" + u, berkas: "pengurus-meti", ikon: "lencana", jalur: ["unit", u], kunci: u === "penasihat" || u === "dewan" ? "nama" : "jabatan", halaman: "/tentang", ketat: true,
  medan: [NAMA, { nama: "jabatan", jenis: "teks", wajib: true, maks: 160 }, { nama: "foto", jenis: "gambar" }],
  baru: () => ({ foto: "" }),
  tulis(isi, lama, meta) {
    const h = salin(isi, "nama jabatan");
    // orang berganti: foto, tautan profil, dan tanda lowong milik orang lama tidak boleh terbawa
    if (h.nama && h.nama !== lama.nama) Object.assign(h, { foto: "", orang_id: undefined, kosong: undefined });
    if (meta.gambar?.[0]) h.foto = meta.gambar[0];
    return h;
  },
  urai: (b) => ({ nama: b.nama ?? undefined, jabatan: b.jabatan }),
}));

const mitra = [["mitra_meti", "mitra"], ["mitra_anggota", "anggota"]].map(([kode, kolom]) => spek({
  kode, berkas: "mitra-meti", ikon: "gedung", jalur: [kolom], kunci: "nama", halaman: "/tentang",
  medan: [NAMA, { nama: "logo", jenis: "gambar" }],
  baru: () => ({ logo: "", gelap: false }),
  tulis: (isi, lama, meta) => ({ ...salin(isi, "nama"), ...(meta.gambar?.[0] && { logo: meta.gambar[0], w: undefined, h: undefined }) }),
  urai: (b) => ({ nama: b.nama }),
}));

const TEK_PT = ["surya", "angin", "hidro", "panas bumi", "biogas/biomassa", "sampah/WtE", "baterai/penyimpanan", "hidrogen", "kendaraan listrik"];
const LAYANAN = ["pengembang", "EPC", "konsultan", "O&M/operator", "distributor", "produsen/manufaktur", "produsen modul surya", "produsen komponen surya", "pemasok komponen surya", "produsen inverter", "produsen baterai", "produsen baterai/komponen", "produsen turbin", "BESS/penyimpanan", "PLTS atap/instalasi", "otomasi/kelistrikan", "lembaga inspeksi/uji", "lembaga sertifikasi", "pembiayaan", "pembiayaan/lembaga keuangan"];
const penyedia = spek({
  kode: "penyedia_teknologi", ikon: "pabrik", jalur: ["baris"], halaman: "/teknologi?tab=pelacak",
  medan: [NAMA, { nama: "organisasi_id", jenis: "org" }, { nama: "situs", jenis: "tautan" },
    { nama: "teknologi", jenis: "banyak", wajib: true, opsi: TEK_PT }, { nama: "kategori_layanan", jenis: "banyak", wajib: true, opsi: LAYANAN },
    PROVINSI, { nama: "kota", jenis: "teks", maks: 100 }, { nama: "produk_merek", jenis: "daftar" }, { nama: "kapasitas_mwp_tahun", jenis: "angka", maks: 1000000 }],
  baru: (meta, isi) => ({
    id: meta.id, organisasi_id: null, kandidat_baru: !isi.organisasi_id, situs: null, kontak_kantor: null, lokasi: { kota: null, provinsi: null }, produk_merek: [],
    sertifikasi: { tkdn: [], tkdn_persen_terbaik: null, apamsi: null }, kapasitas_mwp_tahun: null, proyek_rujukan: [], keanggotaan: [], kebutuhan_dilayani: [],
    layanan_terdeteksi: [], jangkauan_layanan: [], iso_sni_disebut: [], sumber: [],
  }),
  tulis: (isi, lama, meta) => ({
    ...salin(isi, "nama organisasi_id situs produk_merek kapasitas_mwp_tahun"),
    ...(isi.teknologi && { teknologi: gabungOpsi(lama.teknologi, isi.teknologi, TEK_PT) }),
    ...(isi.kategori_layanan && { kategori_layanan: gabungOpsi(lama.kategori_layanan, isi.kategori_layanan, LAYANAN) }),
    ...((isi.prov || isi.kota) && { lokasi: lokasi(lama.lokasi, isi) }),
    sumber: [...daftar(lama.sumber), { url: meta.sumber_url, tingkat_bukti: meta.bukti, tanggal: meta.tanggal }],
    tingkat_bukti: meta.bukti, tanggal_periksa: meta.tanggal,
  }),
  urai: (b) => ({
    nama: b.nama, organisasi_id: b.organisasi_id ?? undefined, situs: https(b.situs), teknologi: pilihan(b.teknologi, TEK_PT), kategori_layanan: pilihan(b.kategori_layanan, LAYANAN),
    prov: kodeProv(b.lokasi?.provinsi), kota: b.lokasi?.kota ?? undefined, produk_merek: daftar(b.produk_merek), kapasitas_mwp_tahun: angkaAtau(b.kapasitas_mwp_tahun),
  }),
});

const PERSEN = { jenis: "angka", maks: 100 };
const tkdn = spek({
  kode: "tkdn_produk", ikon: "rantai", jalur: ["baris"], halaman: "/rantai-global?tab=tkdn", judul: (isi) => [isi.produk, isi.pabrikan].filter(Boolean).join(", "),
  medan: [{ nama: "kategori", jenis: "pilih", wajib: true, opsi: ["modul", "inverter", "baterai", "kabel", "trafo", "struktur", "turbin"] },
    { nama: "pabrikan", jenis: "teks", wajib: true, maks: 160 }, { nama: "pabrikan_org_id", jenis: "org" }, { nama: "produk", jenis: "teks", wajib: true, maks: 200 },
    { nama: "merk", jenis: "teks", maks: 100 }, { nama: "tipe", jenis: "teks", maks: 200 }, { nama: "spesifikasi", jenis: "daftar", maks: 100 },
    { nama: "tkdn_persen", ...PERSEN, wajib: true }, { nama: "bmp_persen", ...PERSEN }, { nama: "diterbitkan", jenis: "tanggal" }, { nama: "berlaku_sampai", jenis: "tanggal" },
    PROVINSI, { nama: "kota", jenis: "teks", maks: 160 }],
  baru: (meta) => ({ id: meta.id, pabrikan_org_id: null, merk: "", tipe: "", spesifikasi: [], bmp_persen: null, diterbitkan: null, berlaku_sampai: null, aktif: true, lokasi: "", provinsi: "", sumber_id: meta.id }),
  tulis: (isi, lama, meta) => ({
    ...salin(isi, "kategori pabrikan pabrikan_org_id produk merk tipe spesifikasi tkdn_persen bmp_persen diterbitkan berlaku_sampai", { kota: "lokasi" }),
    ...(isi.prov && { provinsi: namaProv(isi.prov) }),
    ...(isi.berlaku_sampai && { aktif: isi.berlaku_sampai >= meta.tanggal }),
    ...bukti(meta), tanggal: meta.tanggal,
  }),
  urai: (b) => ({
    kategori: b.kategori, pabrikan: b.pabrikan, pabrikan_org_id: b.pabrikan_org_id ?? undefined, produk: b.produk, merk: b.merk || undefined, tipe: b.tipe || undefined,
    spesifikasi: daftar(b.spesifikasi).every((x) => x.length <= 300) ? daftar(b.spesifikasi) : undefined, tkdn_persen: angkaAtau(b.tkdn_persen), bmp_persen: angkaAtau(b.bmp_persen), diterbitkan: b.diterbitkan ?? undefined,
    berlaku_sampai: b.berlaku_sampai ?? undefined, prov: kodeProv(b.provinsi), kota: b.lokasi || undefined,
  }),
});

/* Baris = satu deret; isian menambah atau mengganti titik tahun itu. Deret baru butuh basis dan satuan, jadi tidak lewat formulir. */
const harga = {
  kode: "harga_komponen", kelompok: "pengetahuan", ikon: "tag", berkas: "harga_komponen", jalur: ["deret"], kunci: "id", halaman: "/harga-komponen", rinci: null, hanyaUbah: true,
  judul: (isi) => `${isi.tahun}: ${isi.nilai}`,
  medan: [{ nama: "tahun", jenis: "angka", bulat: true, wajib: true, min: 1970, maks: 2100 }, { nama: "nilai", jenis: "angka", wajib: true, maks: 1000000 }, { nama: "catatan", jenis: "teks", maks: 200 }],
  cek: (isi, cara) => (cara !== "ubah" ? [{ medan: "", kode: "jenis_isian" }] : ["tahun", "nilai"].filter((k) => isi[k] == null).map((medan) => ({ medan, kode: "wajib" }))),
  susun() { throw new Error("cara_ditolak"); }, // gabungIsian mencatat lalu melewatinya
  urai: () => ({}),
  ubah(b, isi, meta) {
    if (isi.tahun == null || isi.nilai == null) return b;
    const titik = { x: isi.tahun, y: isi.nilai, sumber_id: meta.id, url: meta.sumber_url, tingkat_bukti: meta.bukti, tanggal: meta.tanggal, ...salin(isi, "catatan") };
    return { ...b, titik: [...b.titik.filter((p) => p.x !== isi.tahun), titik].sort((a, z) => a.x - z.x) };
  },
};

export default [organisasi, orang, pakar, dpr, ...pengurus, ...mitra, penyedia, tkdn, harga];
