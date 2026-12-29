/* Spek isian kelompok proyek (bentuknya di spek.js). Status, kapasitas, dan daftar /proyek dibaca dari proyek_terpadu.json, jadi spek proyek ikut menulis ke sana. */
import { PROV, kodeProv } from "../prov_singkat.js";

const namaProv = (k) => PROV[k]?.[0];
const kodeDari = (nama) => Object.keys(PROV).find((k) => PROV[k][0] === nama);
const n1 = (d) => d?.[0]?.nilai;
const situs = (u) => new URL(u).hostname.replace(/^www\./, "");
const sumber = (meta) => ({ id: meta.id, jenis: "isian", dokumen: situs(meta.sumber_url), url: meta.sumber_url, tanggal: meta.tanggal, tingkat_bukti: meta.bukti });
const presisi = (isi) => (isi.kabupaten ? "kabupaten" : "provinsi");
const titik = (isi) => (isi.lat != null && isi.lng != null ? { lat: isi.lat, lng: isi.lng, presisi: "titik_persis" } : null);

/** Hanya medan yang diisi, dalam bentuk proyek.json. */
function rincian(isi, id, lama = {}) {
  const s = { sumber_id: id }, h = {};
  if (isi.nama != null) h.nama = isi.nama;
  if (isi.teknologi != null) h.teknologi = isi.teknologi;
  if (isi.status != null) h.status = [{ nilai: isi.status, ...s }, ...(lama.status || [])];
  if (isi.kapasitas != null || isi.satuan != null) h.kapasitas = [{ nilai: isi.kapasitas ?? n1(lama.kapasitas), satuan: isi.satuan ?? lama.kapasitas?.[0]?.satuan ?? "MW", ...s }];
  if (isi.cod_target != null) h.cod_target = [{ nilai: isi.cod_target, ...s }];
  if (isi.cod_aktual != null) h.cod_aktual = [{ nilai: isi.cod_aktual, ...s }];
  if (isi.nilai_investasi != null || isi.mata_uang != null) h.nilai_investasi = [{ nilai: isi.nilai_investasi ?? n1(lama.nilai_investasi), satuan: isi.mata_uang ?? lama.nilai_investasi?.[0]?.satuan ?? "IDR", ...s }];
  if (isi.pemilik != null || isi.pemilik_id != null) h.pihak = { ...lama.pihak, pemilik: [{ nilai: isi.pemilik ?? n1(lama.pihak?.pemilik), ...(isi.pemilik_id && { organisasi_id: isi.pemilik_id }), ...s }] };
  if (isi.prov != null || isi.kabupaten != null || titik(isi)) h.lokasi = {
    ...((isi.prov == null || isi.prov === kodeProvinsi(lama)) && lama.lokasi), // pindah provinsi membuang kabupaten dan titik lama
    ...(isi.prov != null && { provinsi: namaProv(isi.prov), prov_kode: isi.prov, presisi: presisi(isi) }),
    ...(isi.kabupaten != null && { kabupaten_kota: [{ nilai: isi.kabupaten, ...s }] }), ...titik(isi),
  };
  return h;
}
const kodeProvinsi = (b) => b.lokasi?.prov_kode || kodeDari(b.lokasi?.provinsi);

/** Hanya medan yang diisi, dalam bentuk proyek_terpadu.json. */
function ringkas(isi, meta, lama = {}) {
  const h = {}, pindah = isi.prov != null && isi.prov !== lama.prov_kode, cod = isi.cod_aktual ?? null;
  if (isi.nama != null) h.nama = isi.nama;
  if (isi.teknologi != null) h.tek = isi.teknologi;
  if (isi.status != null) Object.assign(h, { status: isi.status, status_sumber: { jenis: "isian", tanggal: meta.tanggal, url: meta.sumber_url } });
  if (isi.kapasitas != null) h.mw = isi.kapasitas;
  if (pindah) Object.assign(h, { prov: namaProv(isi.prov), prov_kode: isi.prov, lat: null, lng: null, presisi: presisi(isi) });
  Object.assign(h, titik(isi));
  if (isi.cod_target != null) h.cod_rencana = isi.cod_target;
  if (cod != null) Object.assign(h, { cod_terbaru: cod, cod_jenis: (isi.status ?? lama.status) === "beroperasi" ? "aktual" : "perkiraan" });
  if (isi.pemilik != null || isi.pemilik_id != null) h.pemilik = { nama: isi.pemilik ?? lama.pemilik?.nama ?? "", org_id: isi.pemilik_id ?? null, logo: null, lainnya: 0 };
  return h;
}

const TAHUN = { jenis: "angka", bulat: true, min: 1900, maks: 2100 };
const PROYEK = [{
  kode: "proyek", kelompok: "proyek", ikon: "pabrik", berkas: "proyek", jalur: ["baris"], kunci: "id", halaman: "/proyek", rinci: "/p/",
  judul: (isi) => isi.nama,
  medan: [
    { nama: "nama", jenis: "teks", wajib: true, maks: 160 },
    { nama: "teknologi", jenis: "pilih", wajib: true, opsi: ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"] },
    { nama: "status", jenis: "pilih", wajib: true, opsi: ["rencana", "izin", "konstruksi", "beroperasi", "ditunda", "dibatalkan"] },
    { nama: "kapasitas", jenis: "angka", maks: 100000 },
    { nama: "satuan", jenis: "pilih", opsi: ["MW", "MWp"] },
    { nama: "prov", jenis: "prov", wajib: true },
    { nama: "kabupaten", jenis: "teks", maks: 100 },
    { nama: "lat", jenis: "angka", min: -11.5, maks: 6.5 },
    { nama: "lng", jenis: "angka", min: 94, maks: 142 },
    { nama: "cod_target", ...TAHUN }, { nama: "cod_aktual", ...TAHUN },
    { nama: "pemilik", jenis: "teks", maks: 160 }, { nama: "pemilik_id", jenis: "org" },
    { nama: "nilai_investasi", jenis: "angka" }, { nama: "mata_uang", jenis: "pilih", opsi: ["IDR", "USD"] },
  ],
  cek: (isi, cara) => (cara === "ubah" ? [] : [["lat", "lng"], ["lng", "lat"], ["satuan", "kapasitas"], ["mata_uang", "nilai_investasi"], ["pemilik_id", "pemilik"]]
    .filter(([a, b]) => isi[a] != null && isi[b] == null).map(([, b]) => ({ medan: b, kode: "wajib" }))),
  susun: (isi, meta) => ({ id: meta.id, program_ids: [], ...rincian(isi, meta.id), tingkat_bukti: meta.bukti, sumber: [sumber(meta)] }),
  urai(b, { proyek_terpadu: r } = {}) {
    const kap = b.kapasitas?.[0], inv = b.nilai_investasi?.[0], status = r?.status ?? n1(b.status);
    return {
      nama: r?.nama ?? b.nama, teknologi: r?.tek ?? b.teknologi, status: status === "tidak-diketahui" ? undefined : status,
      kapasitas: r?.mw ?? (Number.isFinite(kap?.nilai) && /^MWp?$/.test(kap.satuan) ? kap.nilai : undefined), satuan: /^MWp?$/.test(kap?.satuan) ? kap.satuan : undefined,
      prov: r?.prov_kode ?? kodeProvinsi(b), kabupaten: n1(b.lokasi?.kabupaten_kota), lat: r?.lat ?? b.lokasi?.lat, lng: r?.lng ?? b.lokasi?.lng,
      cod_target: n1(b.cod_target) ?? r?.cod_rencana, cod_aktual: r?.cod_terbaru ?? n1(b.cod_aktual),
      pemilik: r?.pemilik?.nama ?? n1(b.pihak?.pemilik), pemilik_id: r?.pemilik ? r.pemilik.org_id : b.pihak?.pemilik?.[0]?.organisasi_id,
      nilai_investasi: inv?.nilai, mata_uang: ["IDR", "USD"].includes(inv?.satuan) ? inv.satuan : undefined,
    };
  },
  // pembetulan hanya memuat medan yang berubah; lat atau lng yang tidak berubah diambil dari titik lama
  ubah: (b, isi, meta) => ({ ...b, ...rincian(lengkapiTitik(isi, b.lokasi), meta.id, b), sumber: [...(b.sumber || []), sumber(meta)] }),
  ikut: [{
    berkas: "proyek_terpadu", jalur: ["baris"], kunci: "id",
    susun: (isi, meta) => ({ id: meta.id, profil: true, mw: null, prov: null, prov_kode: null, lat: null, lng: null, presisi: null, cod_rencana: null, cod_terbaru: null, cod_jenis: null, pemilik: null, ...ringkas(isi, meta), asal: ["isian"], url: meta.sumber_url }),
    ubah(b, isi, meta) {
      const h = { ...b, ...ringkas(lengkapiTitik(isi, b), meta, b), asal: [...new Set([...(b.asal || []), "isian"])] };
      if (isi.status ?? isi.cod_target ?? isi.cod_aktual) { delete h.telat; delete h.telat_jenis; } // hitungan pipa atas nilai lama
      return h;
    },
  }],
}];
function lengkapiTitik(isi, lama) {
  if ((isi.lat == null) === (isi.lng == null)) return isi;
  const lat = isi.lat ?? lama?.lat, lng = isi.lng ?? lama?.lng;
  return lat != null && lng != null ? { ...isi, lat, lng } : isi;
}

/* ---------- jenis lain: satu baris di satu berkas ---------- */
const prov = (nama) => kodeProv(nama) || undefined;
const dua = (t) => ({ id: t, en: t }); // isian hanya satu bahasa
const teks = (nama, maks = 200, lain) => ({ nama, jenis: "teks", maks, ...lain });
const panjang = (nama, lain) => ({ nama, jenis: "panjang", ...lain });
const pilih = (nama, opsi, lain) => ({ nama, jenis: "pilih", opsi, ...lain });
const angka = (nama, lain) => ({ nama, jenis: "angka", ...lain });
const WAJIB = { wajib: true }, LAT = angka("lat", { min: -11.5, maks: 6.5 }), LNG = angka("lng", { min: 94, maks: 142 });
const PROVINSI = { nama: "prov", jenis: "prov" }, TANGGAL = { nama: "tanggal", jenis: "tanggal", wajib: true };
const TEK_ENERGI = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi"];
const perlu = (medan) => medan.map((n) => ({ medan: n, kode: "wajib" }));
/** Nama-nama menjadi objek; yang namanya sudah ada dipertahankan (id organisasi, logo). */
const orang = (nama, lama, baru = (n) => ({ nama: n, org_id: null })) => nama.map((n) => lama?.find((x) => x.nama === n) ?? baru(n));
const namaNama = (a) => (a?.length ? a.map((x) => x.nama) : undefined);
/** Tanggal baris lama boleh hanya tahun atau bulan; medan tanggal hanya menerima tanggal penuh. */
const penuh = (t) => (t?.length === 10 ? t : undefined);

/** Pembetulan hanya menulis medan yang berbeda dari yang tampil, jadi aman diterapkan dua kali; sumbernya dicatat per medan. */
const sunting = (urai, terap) => (b, isi, meta) => {
  const lama = urai(b), beda = Object.fromEntries(Object.entries(isi).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(lama[k])));
  const kunci = Object.keys(beda);
  return kunci.length ? { ...terap(b, beda, meta, lama), sumber_isian: { ...b.sumber_isian, ...Object.fromEntries(kunci.map((k) => [k, meta.sumber_url])) } } : b;
};
const jenisBaru = ({ terap, ...s }) => ({ kelompok: "proyek", jalur: ["baris"], kunci: "id", ...s, ubah: sunting(s.urai, terap) });
/** Ganti nama medan isian menjadi nama kolom; hanya yang diisi. */
const kolom = (isi, peta) => Object.fromEntries(Object.entries(peta).filter(([m]) => isi[m] != null).map(([m, k]) => [k, isi[m]]));
const sama = (...n) => Object.fromEntries(n.map((x) => [x, x]));

/* lelang: /lelang (putaran). Sumber tiap putaran ada di daftar `sumber` berkas yang sama. */
const LELANG = sama("nama", "kategori", "teknologi", "skema", "tahap", "tanggal", "kapasitas_mw", "peserta_jumlah", "investasi_usd_juta", "catatan");
const HARGA = { harga_ppa: "ppa", harga_tawar: "tawar" };
function barisLelang(isi, meta, lama = {}) {
  const h = kolom(isi, { ...LELANG, satuan: "kapasitas_satuan" });
  if (isi.penyelenggara != null || isi.penyelenggara_id != null) h.penyelenggara = { ...lama.penyelenggara, ...kolom(isi, { penyelenggara: "nama", penyelenggara_id: "org_id" }) };
  if (isi.lokasi != null || isi.prov != null) h.lokasi = { teks: isi.lokasi ?? (lama.lokasi?.teks || namaProv(isi.prov)), kode_bps: isi.prov ? [isi.prov] : (lama.lokasi?.kode_bps ?? []) };
  if (isi.pemenang) h.pemenang = orang(isi.pemenang, lama.pemenang);
  if (isi.peserta) h.peserta = orang(isi.peserta, lama.peserta);
  for (const [medan, jenis] of Object.entries(HARGA)) if (isi[medan] != null) h.harga = { usd_sen_kwh: isi[medan], jenis, tahun_harga: +(isi.tanggal ?? lama.tanggal ?? meta.tanggal).slice(0, 4), sumber_id: meta.id };
  return h;
}
const uraiLelang = (b) => ({
  ...Object.fromEntries(Object.keys(LELANG).map((k) => [k, b[k] ?? undefined])), tanggal: penuh(b.tanggal), catatan: b.catatan || undefined, satuan: b.kapasitas_satuan,
  penyelenggara: b.penyelenggara?.nama, penyelenggara_id: b.penyelenggara?.org_id ?? undefined, lokasi: b.lokasi?.teks || undefined,
  prov: b.lokasi?.kode_bps?.length === 1 ? b.lokasi.kode_bps[0] : undefined, pemenang: namaNama(b.pemenang), peserta: namaNama(b.peserta),
  ...(b.harga && { [b.harga.jenis === "ppa" ? "harga_ppa" : "harga_tawar"]: b.harga.usd_sen_kwh }),
});
/** Tahap dan tanggal baru sekaligus = langkah baru di riwayat; salah satu saja = membetulkan langkah terakhir. */
function riwayatBaru(b, beda) {
  const r = [...(b.riwayat || [])];
  if (beda.tahap && beda.tanggal) return [...r, { tahap: beda.tahap, tanggal: beda.tanggal, presisi: "hari", catatan: "" }];
  const i = r.findLastIndex((x) => !x.tentatif);
  if (i >= 0) r[i] = { ...r[i], ...(beda.tahap && { tahap: beda.tahap }), ...(beda.tanggal && { tanggal: beda.tanggal, presisi: "hari" }) };
  return r;
}
const lelang = jenisBaru({
  kode: "lelang", ikon: "lelang", berkas: "lelang", jalur: ["putaran"], halaman: "/lelang", judul: (isi) => isi.nama,
  medan: [
    teks("nama", 200, WAJIB), teks("penyelenggara", 160, WAJIB), { nama: "penyelenggara_id", jenis: "org" }, pilih("kategori", ["pln", "anak_usaha", "pemerintah"], WAJIB),
    pilih("teknologi", [...TEK_ENERGI, "penyimpanan", "campuran"], WAJIB), pilih("skema", ["lelang_terbuka", "pemilihan_langsung", "penunjukan_langsung", "kerja_sama_anak_usaha", "lelang_pemerintah", "tidak_dinyatakan"], WAJIB),
    pilih("tahap", ["rencana", "pengumuman", "prakualifikasi", "penawaran", "pemenang", "ppa", "cod", "batal"], WAJIB), TANGGAL,
    angka("kapasitas_mw", { min: 0.001, maks: 100000 }), pilih("satuan", ["MW", "MWp", "MWac"]), teks("lokasi", 160), PROVINSI,
    { nama: "pemenang", jenis: "daftar" }, { nama: "peserta", jenis: "daftar" }, angka("peserta_jumlah", { bulat: true, maks: 10000 }),
    angka("harga_ppa", { min: 0.001, maks: 100 }), angka("harga_tawar", { min: 0.001, maks: 100 }), angka("investasi_usd_juta"), panjang("catatan"),
  ],
  susun: (isi, meta) => ({
    id: meta.id, kapasitas_mw: null, kapasitas_satuan: "MW", lokasi: { teks: "", kode_bps: [] }, pemenang: [], peserta: [], peserta_jumlah: null, harga: null, investasi_usd_juta: null,
    proyek_id: [], program_id: [], regulasi_id: [], catatan: "", ...barisLelang(isi, meta), tahun: +isi.tanggal.slice(0, 4),
    riwayat: [{ tahap: isi.tahap, tanggal: isi.tanggal, presisi: "hari", catatan: "", sumber_id: meta.id }], sumber_id: meta.id, tingkat_bukti: meta.bukti, tanggal_cek: meta.tanggal,
  }),
  urai: uraiLelang,
  terap(b, beda, meta) {
    const h = { ...b, ...barisLelang(beda, meta, b) };
    if (h.harga && h.harga !== b.harga) delete h.harga.sumber_id; // pembetulan tidak menambah daftar sumber
    if (beda.tahap || beda.tanggal) h.riwayat = riwayatBaru(b, beda);
    return h;
  },
});
lelang.ikut = [{
  berkas: "lelang", jalur: ["sumber"], kunci: "id",
  susun: (isi, meta) => ({ id: meta.id, judul: isi.nama, penerbit: situs(meta.sumber_url), url: meta.sumber_url, terbit: null, tanggal_ambil: meta.tanggal }),
  ubah: (b) => b,
}];

/* transaksi: /transaksi */
const PERAN = ["pembeli", "penjual", "penerbit", "penerima", "pendana", "investor", "mitra"], BERMODAL = ["pembeli", "pendana", "investor", "mitra"];
const bulat = (n, d) => +n.toFixed(d);
function nilaiTransaksi(x, batas = null) {
  const { nilai_usd_juta: usd, nilai_idr_miliar: idr, kurs_usd_idr: kurs } = x, mu = usd != null ? "USD" : "IDR";
  const n = { jumlah: usd ?? idr, mu, usd_juta: usd ?? bulat((idr * 1000) / kurs, 2), idr_miliar: idr ?? bulat((usd * kurs) / 1000, 1), batas, est_usd: usd == null, est_idr: idr == null };
  return { ...n, est: n.est_usd || n.est_idr };
}
function uraiTransaksi(b) {
  const n = b.nilai, modal = [...new Set(b.pihak.filter((p) => BERMODAL.includes(p.peran)).map((p) => p.negara))];
  return {
    jenis: b.jenis, status: b.status, tanggal: penuh(b.tanggal), aset: b.aset, teknologi: TEK_ENERGI.includes(b.teknologi) ? b.teknologi : undefined, kapasitas_mw: b.mw ?? undefined,
    ...(n && { nilai_usd_juta: n.est_usd ? undefined : n.usd_juta, nilai_idr_miliar: n.est_idr ? undefined : n.idr_miliar, kurs_usd_idr: Math.round((n.idr_miliar * 1000) / n.usd_juta) }),
    ...Object.fromEntries(PERAN.map((r) => [r, namaNama(b.pihak.filter((p) => p.peran === r))])), negara_modal: modal.length === 1 && modal[0] ? modal[0] : undefined,
  };
}
function pihakBaru(isi, lama = []) {
  let h = lama;
  for (const r of PERAN) if (isi[r]) h = [...h.filter((p) => p.peran !== r), ...orang(isi[r], h.filter((p) => p.peran === r), (nama) => ({ peran: r, nama, singkat: null, org_id: null, negara: isi.negara_modal ?? "", logo: null, generik: false }))];
  return isi.negara_modal ? h.map((p) => (BERMODAL.includes(p.peran) ? { ...p, negara: isi.negara_modal } : p)) : h;
}
const transaksi = jenisBaru({
  kode: "transaksi", ikon: "transaksi", berkas: "transaksi", halaman: "/transaksi", judul: (isi) => isi.aset,
  medan: [
    teks("aset", 199, WAJIB), pilih("jenis", ["ma", "ipo", "obligasi", "pembiayaan", "pma", "jv"], WAJIB), pilih("status", ["selesai", "diumumkan", "batal"], WAJIB), TANGGAL,
    pilih("teknologi", TEK_ENERGI), angka("kapasitas_mw", { min: 0.001, maks: 100000 }), ...PERAN.map((nama) => ({ nama, jenis: "daftar", maks: 20 })), teks("negara_modal", 2),
    angka("nilai_usd_juta", { min: 0.01, maks: 1e7 }), angka("nilai_idr_miliar", { min: 0.1, maks: 1e8 }), angka("kurs_usd_idr", { min: 1000, maks: 1e5 }),
  ],
  cek(isi, cara) {
    const salah = isi.negara_modal && !/^[a-z]{2}$/.test(isi.negara_modal) ? [{ medan: "negara_modal", kode: "opsi" }] : [];
    if ((isi.nilai_usd_juta == null) !== (isi.nilai_idr_miliar == null) && isi.kurs_usd_idr == null) salah.push(...perlu(["kurs_usd_idr"]));
    if (cara !== "ubah" && !PERAN.some((r) => isi[r])) salah.push(...perlu(["pembeli"]));
    return salah;
  },
  susun: (isi, meta) => ({
    id: meta.id, tanggal: isi.tanggal, presisi: "hari", tahun: +isi.tanggal.slice(0, 4), jenis: isi.jenis, nilai: isi.nilai_usd_juta ?? isi.nilai_idr_miliar ? nilaiTransaksi(isi) : null,
    pihak: pihakBaru(isi), aset: isi.aset, proyek_id: [], proyek_nama: [], teknologi: isi.teknologi ?? null, mw: isi.kapasitas_mw ?? null, status: isi.status, tingkat_bukti: meta.bukti,
    sumber: { judul: isi.aset, penerbit: situs(meta.sumber_url), url: meta.sumber_url }, catatan: "", tanggal_ambil: meta.tanggal,
  }),
  urai: uraiTransaksi,
  terap(b, beda, meta, lama) {
    const h = { ...b, ...kolom(beda, { ...sama("jenis", "status", "tanggal", "aset", "teknologi"), kapasitas_mw: "mw" }), pihak: pihakBaru(beda, b.pihak) };
    if (beda.tanggal) Object.assign(h, { presisi: "hari", tahun: +beda.tanggal.slice(0, 4) });
    if (beda.nilai_usd_juta != null || beda.nilai_idr_miliar != null || (beda.kurs_usd_idr != null && b.nilai)) h.nilai = nilaiTransaksi({ ...lama, ...beda }, b.nilai?.batas);
    return h;
  },
});

/* peristiwa energi terbarukan: linimasa /target#transisi dan profil proyek. Ditinjau admin, jadi bukan "perlu tinjau". */
const barisPeristiwa = (isi) => ({ ...kolom(isi, sama("judul", "tanggal", "pembangkit", "proyek_id")), ...(isi.peristiwa && { peristiwa: isi.peristiwa === "lain" ? null : isi.peristiwa }), ...(isi.prov && { provinsi: namaProv(isi.prov) }) });
const peristiwa = jenisBaru({
  kode: "peristiwa_ebt", ikon: "kalender", berkas: "peristiwa_ebt", halaman: "/target#transisi", judul: (isi) => isi.judul,
  medan: [teks("judul", 250, WAJIB), TANGGAL, pilih("peristiwa", ["peresmian", "ppa", "lelang", "lain"], WAJIB), { nama: "pembangkit", jenis: "daftar", maks: 10 }, PROVINSI, teks("proyek_id", 80)],
  susun: (isi, meta) => ({ id: meta.id, pembangkit: [], kapasitas: [], provinsi: null, proyek_id: null, proyek_nama: null, kecocokan: null, ...barisPeristiwa(isi), perlu_tinjau: false, sumber_url: meta.sumber_url, tanggal_periksa: meta.tanggal, tingkat_bukti: meta.bukti }),
  urai: (b) => ({ judul: b.judul, tanggal: penuh(b.tanggal), peristiwa: b.peristiwa || "lain", pembangkit: b.pembangkit?.length ? b.pembangkit : undefined, prov: prov(b.provinsi), proyek_id: b.proyek_id ?? undefined }),
  terap: (b, beda) => ({ ...b, ...barisPeristiwa(beda), ...(beda.proyek_id && { proyek_nama: null, kecocokan: null }) }),
});

/* desa energi mandiri: /desa-energi. Peta memakai lokasi tiap baris, jadi titik wajib. */
const DESA = sama("nama", "jenis", "status", "kabupaten", "kapasitas_kw", "tahun_bangun", "tahun_henti", "penyebab", "uraian");
function barisDesa(isi, lama) {
  const h = kolom(isi, DESA);
  if (isi.prov) Object.assign(h, { provinsi: namaProv(isi.prov), kode_prov: isi.prov });
  if (isi.lat != null || isi.lng != null) h.lokasi = { ...lama, ...kolom(isi, sama("lat", "lng")), presisi: "isian" };
  return h;
}
const desa = jenisBaru({
  kode: "desa_energi_mandiri", ikon: "desa", berkas: "desa_energi_mandiri", halaman: "/desa-energi", judul: (isi) => isi.nama,
  medan: [
    teks("nama", 160, WAJIB), pilih("jenis", ["plts-komunal", "pltmh", "biogas"], WAJIB), pilih("status", ["hidup", "rusak", "mati"], WAJIB), { ...PROVINSI, ...WAJIB }, teks("kabupaten", 100),
    { ...LAT, ...WAJIB }, { ...LNG, ...WAJIB }, angka("kapasitas_kw", { maks: 1e6 }), { nama: "tahun_bangun", ...TAHUN }, { nama: "tahun_henti", ...TAHUN },
    { nama: "penyebab", jenis: "banyak", opsi: ["komponen", "biaya", "kelembagaan", "sdm", "bencana", "jaringan_pln", "beban", "tak_diketahui"] }, panjang("uraian", WAJIB),
  ],
  cek: (isi, cara) => (cara !== "ubah" && isi.status !== "hidup" && !isi.penyebab ? perlu(["penyebab"]) : []),
  susun: (isi, meta) => ({
    id: meta.id, kabupaten: null, kapasitas_kw: null, tahun_bangun: null, tahun_henti: null, penyebab: [], ...barisDesa(isi),
    sumber: { judul: isi.nama, penerbit: situs(meta.sumber_url), tanggal: meta.tanggal, url: meta.sumber_url }, tingkat_bukti: meta.bukti,
  }),
  urai: (b) => ({ ...Object.fromEntries(Object.keys(DESA).map((k) => [k, b[k] ?? undefined])), penyebab: b.penyebab?.length ? b.penyebab : undefined, prov: b.kode_prov, lat: b.lokasi?.lat, lng: b.lokasi?.lng }),
  terap: (b, beda) => ({ ...b, ...barisDesa(beda, b.lokasi) }),
});

/* kawasan industri dan KEK: /kawasan dan /kawasan/<id>. Ringkasan di meta menyusul saat data dibangun ulang. */
const KAWASAN = { ...sama("nama", "jenis", "lat", "lng", "pengelola", "sektor", "luas_ha", "tenant", "kegiatan", "tersedia_mw", "ebt_operasi_mw"), pengelola_id: "pengelola_org_id", kabupaten: "kabupaten_kota", kebutuhan_mw: "kebutuhan_mw_kek" };
function barisKawasan(isi, lama = {}) {
  const h = kolom(isi, KAWASAN);
  if (isi.prov) Object.assign(h, { provinsi: namaProv(isi.prov), kode: isi.prov });
  if (isi.status) Object.assign(h, lama.status_ops ? { status_ops: dua(isi.status) } : { status: isi.status });
  for (const k of ["listrik_kini", "rencana_ebt"]) if (isi[k]) h[k] = dua(isi[k]);
  return h;
}
const kawasan = jenisBaru({
  kode: "kawasan_industri", ikon: "kawasan", berkas: "kawasan_industri", halaman: "/kawasan", rinci: "/kawasan/", judul: (isi) => isi.nama,
  medan: [
    teks("nama", 160, WAJIB), pilih("jenis", ["kek", "ki"], WAJIB), { ...PROVINSI, ...WAJIB }, teks("kabupaten", 100), LAT, LNG, teks("pengelola", 160), { nama: "pengelola_id", jenis: "org" },
    teks("sektor", 160), teks("status", 300), angka("luas_ha", { maks: 1e7 }), { nama: "tenant", jenis: "daftar" }, { nama: "kegiatan", jenis: "daftar" },
    angka("kebutuhan_mw", { maks: 1e5 }), angka("tersedia_mw", { maks: 1e5 }), angka("ebt_operasi_mw", { maks: 1e5 }), panjang("listrik_kini"), panjang("rencana_ebt"),
  ],
  cek: (isi, cara) => (cara !== "ubah" && (isi.lat == null) !== (isi.lng == null) ? perlu([isi.lat == null ? "lat" : "lng"]) : []),
  susun: (isi, meta) => ({
    id: meta.id, lat: null, lng: null, pengelola: null, pengelola_org_id: null, sektor: null, kegiatan: [], status: null, luas_ha: null, tenant: [], tenant_jumlah: null,
    kebutuhan_mw_kek: null, kebutuhan_sampai: null, tersedia_mw: null, permintaan_baru: [], kebutuhan_mva: null, kebutuhan_ket: null, kebutuhan_mw_captive: null, listrik_kini: null,
    rencana_ebt: null, rencana_ebt_mw: null, ebt_operasi_mw: null, kejelasan: "tidak-diketahui", gardu: null, proyek_dekat: [], captive: null, status_ops: null, diriset: false, ...barisKawasan(isi),
    sumber: [{ judul: isi.nama, url: meta.sumber_url, tingkat_bukti: meta.bukti, tanggal: meta.tanggal }],
  }),
  urai: (b) => ({
    ...Object.fromEntries(Object.entries(KAWASAN).map(([m, k]) => [m, b[k] ?? undefined])), tenant: b.tenant?.length ? b.tenant : undefined, kegiatan: b.kegiatan?.length ? b.kegiatan : undefined,
    prov: b.kode || undefined, status: b.status_ops?.id ?? b.status ?? undefined, listrik_kini: b.listrik_kini?.id, rencana_ebt: b.rencana_ebt?.id,
  }),
  terap: (b, beda, meta) => ({ ...b, ...barisKawasan(beda, b), sumber: [...(b.sumber || []), { judul: situs(meta.sumber_url), url: meta.sumber_url, tingkat_bukti: meta.bukti, tanggal: meta.tanggal }] }),
});

/* pembangkit hibrida, kasus Indonesia: tab hibrida di /penerapan. Teks berdwibahasa diisi sama. */
const SUSUNAN = ["surya_kw", "angin_kw", "baterai_kwh", "diesel_kw", "hidro_kw"];
function barisHibrida(isi, susunan) {
  const h = kolom(isi, sama("nama", "lat", "lng", "tahun"));
  if (isi.prov) h.prov = namaProv(isi.prov);
  for (const k of ["lokasi", "status", "hasil", "pelajaran"]) if (isi[k]) h[k] = dua(isi[k]);
  if (SUSUNAN.some((k) => isi[k] != null)) h.susunan = { ...susunan, ...kolom(isi, sama(...SUSUNAN)) };
  return h;
}
const hibrida = jenisBaru({
  kode: "hibrida", ikon: "angin", berkas: "hibrida", jalur: ["kasus_indonesia"], halaman: "/penerapan", judul: (isi) => isi.nama,
  medan: [
    teks("nama", 160, WAJIB), teks("lokasi", 160, WAJIB), { ...PROVINSI, ...WAJIB }, LAT, LNG, ...SUSUNAN.map((n) => angka(n, { maks: 1e7 })),
    { nama: "tahun", ...TAHUN }, teks("status", 160, WAJIB), panjang("hasil", WAJIB), panjang("pelajaran", WAJIB),
  ],
  susun: (isi, meta) => ({ id: meta.id, lat: null, lng: null, tahun: null, ...barisHibrida(isi, Object.fromEntries(SUSUNAN.map((k) => [k, null]))), sumber: [], sumber_url: meta.sumber_url }),
  urai: (b) => ({
    nama: b.nama, lokasi: b.lokasi?.id, prov: prov(b.prov), lat: b.lat ?? undefined, lng: b.lng ?? undefined, ...Object.fromEntries(SUSUNAN.map((k) => [k, b.susunan?.[k] ?? undefined])),
    tahun: b.tahun ?? undefined, status: b.status?.id, hasil: b.hasil?.id, pelajaran: b.pelajaran?.id,
  }),
  terap: (b, beda) => ({ ...b, ...barisHibrida(beda, b.susunan) }),
});

/* captive power: /industri. Total dan peringkat kawasan adalah hitungan pipa, menyusul saat data dibangun ulang. */
const CAPTIVE = sama("nama", "kota", "wilayah", "lat", "lng", "industri", "status", "mw_operasi", "mw_konstruksi", "mw_rencana", "unit_operasi");
function barisCaptive(isi, lama = {}) {
  const h = kolom(isi, CAPTIVE);
  if (isi.pemilik) Object.assign(h, { pemilik: isi.pemilik, pemilik_org: orang(isi.pemilik, lama.pemilik_org, (nama) => ({ nama, org_id: null, logo: null })) });
  if (isi.tahun_mulai != null) h.tahun_mulai = [isi.tahun_mulai, Math.max(isi.tahun_mulai, lama.tahun_mulai?.[1] ?? 0)];
  return h;
}
const MW = { maks: 1e5 };
const captive = jenisBaru({
  kode: "captive_power", ikon: "petir", berkas: "captive_power", jalur: ["pembangkit"], halaman: "/industri", judul: (isi) => isi.nama,
  medan: [
    teks("nama", 160, WAJIB), teks("kota", 100), pilih("wilayah", ["Sumatera", "Jawa", "Kalimantan", "Sulawesi", "Nusa Tenggara", "Maluku", "Papua"], WAJIB), { ...LAT, ...WAJIB }, { ...LNG, ...WAJIB },
    { nama: "industri", jenis: "banyak", wajib: true, opsi: ["nikel", "aluminium", "baja", "pulp-kertas", "kimia", "semen", "tekstil", "kawasan-industri", "logam-lain"] },
    { nama: "pemilik", jenis: "daftar", maks: 20 }, pilih("status", ["operasi", "konstruksi", "rencana"], WAJIB), angka("mw_operasi", MW), angka("mw_konstruksi", MW), angka("mw_rencana", MW),
    angka("unit_operasi", { bulat: true, maks: 200 }), { nama: "tahun_mulai", ...TAHUN },
  ],
  cek: (isi, cara) => (cara !== "ubah" && !(isi.mw_operasi || isi.mw_konstruksi || isi.mw_rencana) ? perlu(["mw_" + isi.status]) : []),
  susun: (isi, meta) => ({
    id: meta.id, kota: null, captive_ket: "", pemilik: [], pemilik_org: [], bahan_bakar: "batubara", teknologi: [], unit_operasi: 0, mw_operasi: 0, mw_konstruksi: 0, mw_rencana: 0, tahun_mulai: null,
    akurasi: "approximate", zona: null, karbon_id: null, mwh_aktual: null, emisi_tco2e: null, emisi_tahun: null, faktor_emisi: null, ...barisCaptive(isi), url_wiki: meta.sumber_url, tingkat_bukti: meta.bukti,
  }),
  urai: (b) => ({ ...Object.fromEntries(Object.keys(CAPTIVE).map((k) => [k, b[k] ?? undefined])), industri: b.industri?.length ? b.industri : undefined, pemilik: b.pemilik?.length ? b.pemilik : undefined, tahun_mulai: b.tahun_mulai?.[0] }),
  terap: (b, beda) => ({ ...b, ...barisCaptive(beda, b) }),
});

export default [...PROYEK, lelang, transaksi, peristiwa, desa, kawasan, hibrida, captive];
