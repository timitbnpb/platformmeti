// tanya_alat.js: alat data "Tanya". Fungsi MURNI: pertanyaan angka dijawab dari data terstruktur tanpa model.
// Angka berasal dari kode + berkas data. Ragu (ada kata yang tidak dikenali) = null, diteruskan ke pencarian dan model.
import { rumah } from "../public/inti/peta_situs.js";

export const angkaId = (n) => (typeof n === "number" ? n.toLocaleString("id-ID", { maximumFractionDigits: 2 }) : String(n));
export const rata = (s) => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const nilaiSatuan = (v, s) => (s === "%" ? angkaId(v) + "%" : s === "jiwa" || !s ? `${angkaId(v)}${s ? " jiwa" : ""}` : `${angkaId(v)} ${s}`);

const ALIAS = { "31": ["jakarta", "dki"], "34": ["yogyakarta", "jogja", "diy"], "52": ["ntb"], "53": ["ntt"], "12": ["sumut"], "13": ["sumbar"], "16": ["sumsel"],
  "32": ["jabar"], "33": ["jateng"], "35": ["jatim"], "64": ["kaltim"], "63": ["kalsel"], "61": ["kalbar"], "73": ["sulsel"], "71": ["sulut"], "21": ["kepri"], "19": ["babel"] };

/** Provinsi yang disebut (nama terpanjang dulu) dan sisa teks tanpa nama itu. */
export function cariProvinsi(q, wilayah = []) {
  const nama = wilayah.flatMap((w) => [w.nama, ...(ALIAS[w.kode] || [])].map((n) => [rata(n), w])).sort((a, b) => b[0].length - a[0].length);
  let sisa = ` ${rata(q)} `; const kena = [];
  for (const [n, w] of nama) {
    const i = sisa.indexOf(` ${n} `); if (i < 0) continue;
    if (!kena.includes(w)) kena.push(w);
    sisa = sisa.slice(0, i) + " " + sisa.slice(i + n.length + 1);
  }
  return { kena, sisa: sisa.replace(/\s+/g, " ").trim() };
}

// Pulau -> awalan kode provinsi. Nama provinsi utuh ("Jawa Barat", "Papua Barat") bukan pulau; "provinsi Papua" tetap provinsi.
const PULAU = [["Sumatera", /\b(pulau )?(sumatera|sumatra)\b(?! (utara|barat|selatan))/g, ["1", "21"]], ["Jawa", /\b(pulau )?jawa\b(?! (barat|tengah|timur))/g, ["3"]],
  ["Kalimantan", /\b(pulau )?kalimantan\b(?! (barat|tengah|selatan|timur|utara))/g, ["6"]], ["Sulawesi", /\b(pulau )?sulawesi\b(?! (utara|tengah|selatan|tenggara|barat))/g, ["7"]],
  ["Nusa Tenggara", /\b(pulau |kepulauan )?nusa tenggara\b(?! (barat|timur))/g, ["52", "53"]], ["Papua", /(?<!\bprov(insi)? )\b(pulau |tanah )?papua\b(?! (barat|selatan|tengah|pegunungan))/g, ["9"]],
  ["Maluku", /(?<!\bprov(insi)? )\b(pulau |kepulauan )?maluku\b(?! utara)/g, ["81", "82"]], ["Bali", /\bpulau bali\b/g, ["51"]]];

/** Pulau dan provinsi yang disebut, sebagai penyaring kode provinsi, dan sisa teksnya. */
export function cariWilayah(q, wilayah) {
  let teks = rata(q); const kena = [];
  for (const [nama, re, awalan] of PULAU) {
    const baru = teks.replace(re, " ");
    if (baru !== teks) { teks = baru; kena.push({ nama: "wilayah " + nama, cocok: (k) => awalan.some((a) => k?.startsWith(a)) }); }
  }
  const p = cariProvinsi(teks, wilayah);
  return { kena: [...kena, ...p.kena.map((w) => ({ nama: w.nama, prov: w.nama, cocok: (k) => k === w.kode }))], sisa: p.sisa };
}

const TEK = [["surya", /\b(plts|surya|solar)\b/g], ["hidro", /\b(plta|pltm|pltmh|hidro|tenaga air)\b/g], ["panas-bumi", /\b(pltp|panas bumi|geotermal|geothermal)\b/g],
  ["bayu", /\b(pltb|bayu|angin)\b/g], ["bioenergi", /\b(pltbm|pltbg|bioenergi|biomassa|biogas)\b/g], ["penyimpanan", /\b(baterai|penyimpanan)\b/g], ["nuklir", /\b(pltn|nuklir)\b/g]];
const NAMA_TEK = { surya: "surya", hidro: "hidro", "panas-bumi": "panas bumi", bayu: "bayu", bioenergi: "bioenergi", "biomassa-sampah": "biomassa dan sampah", penyimpanan: "penyimpanan", nuklir: "nuklir" };
const STATUS = [["beroperasi", /\b(beroperasi|sudah operasi)\b/g], ["konstruksi", /\b(konstruksi|sedang dibangun)\b/g], ["rencana", /\b(rencana|direncanakan)\b/g],
  ["ditunda", /\bditunda\b/g], ["dibatalkan", /\b(dibatalkan|batal)\b/g], ["izin", /\b(perizinan|tahap izin)\b/g]];

const ambil = (daftar, teks) => {
  let sisa = teks; const kena = [];
  for (const [id, re] of daftar) { re.lastIndex = 0; if (re.test(sisa)) { kena.push(id); sisa = sisa.replace(re, " "); } }
  return { kena, sisa: sisa.replace(/\s+/g, " ").trim() };
};
// Kata pengisi yang boleh ada tanpa mengubah maksud. Kata lain = pertanyaan di luar jangkauan alat.
const ISI = new Set(("berapa apa apakah siapa saja mana yang di ke dari pada untuk dan atau dengan itu ini ada adalah jumlah banyak total angka data nilai saat sekarang kini terbaru terakhir " +
  "tahun indonesia nasional provinsi prov daerah wilayah kapasitas daya terpasang listrik energi terbarukan ebt pembangkit tenaga mw megawatt persen besar besarnya sih ya tolong " +
  "tampilkan lihat sebutkan daftar tentang soal status sudah masih sedang dalam kalau bagaimana gimana lalu terus profil kondisi").split(" "));
const asing = (s, tambah = []) => s.split(" ").filter((w) => w && !ISI.has(w) && !tambah.includes(w) && !/^(19|20)\d\d$/.test(w));
const tahunDi = (s) => (s.match(/\b(19|20)\d\d\b/g) || []);
const cocokTahun = (q, th) => tahunDi(q).every((y) => y === String(th));

const susun = (alat, butir, saran) => {
  const potongan = butir.map((b, i) => ({ n: i + 1, jenis: b.jenis, judul: b.judul, teks: b.teks ?? b.kalimat, url: b.url || "", sumber: /^https:\/\//.test(b.sumber || "") ? b.sumber : "", tanggal: /^\d{4}-\d\d-\d\d/.test(b.tanggal) ? b.tanggal.slice(0, 10) : "" }));
  return { alat, jawaban: butir.map((b) => b.kalimat).join(" "), klaim: butir.map((b, i) => ({ pernyataan: b.kalimat, n: i + 1, teks: potongan[i].teks })), potongan, saran };
};

/* ---------- regulasi ---------- */
const JENIS_REG = { uu: "uu", "undang undang": "uu", pp: "pp", perpres: "perpres", "permen esdm": "permen", permen: "permen", kepmen: "kepmen", keppres: "keppres", inpres: "inpres", perda: "perda" };
const SINONIM = { plts: ["plts", "tenaga surya"], plta: ["plta", "tenaga air"], pltp: ["pltp", "panas bumi"], pltb: ["pltb", "tenaga bayu", "tenaga angin"], ebt: ["energi terbarukan", "ebt"], ebet: ["ebet", "energi baru"] };
const butirReg = (r) => ({ jenis: "Regulasi", judul: `${r.jenis.toUpperCase()} ${r.nomor}/${r.tahun}`, url: "/regulasi?id=" + encodeURIComponent(r.id), sumber: r.url_sumber, tanggal: r.tanggal_ambil,
  kalimat: `${r.jenis.toUpperCase()} ${r.nomor} Tahun ${r.tahun} tentang ${String(r.judul).slice(0, 110)} berstatus ${r.status}.` });
const SARAN_REG = ["Regulasi PLTS atap yang berlaku", "Apakah PP 40 tahun 2025 masih berlaku?", "Berapa regulasi berlaku tercatat?"];

export function alatRegulasi(regulasi = [], q) {
  const t = rata(q), m = t.match(/\b(undang undang|uu|pp|perpres|permen esdm|permen|kepmen|keppres|inpres|perda)\b(?: [a-z]+){0,3}? (?:nomor |no )?(\d{1,4}) (?:tahun )?((?:19|20)\d\d)\b/);
  if (m) {
    const esdm = /\besdm\b/.test(t);
    const hit = regulasi.filter((r) => r.jenis === JENIS_REG[m[1]] && String(r.nomor) === m[2] && String(r.tahun) === m[3] && (!esdm || r.jenis !== "permen" || /esdm/.test(r.id)));
    return hit.length ? susun("status_regulasi", hit.slice(0, 3).map(butirReg), SARAN_REG) : null;
  }
  // pengingkaran ("belum berlaku", "selain PLTS") tidak bisa dijawab dari pencocokan kata: jangan dijawab terbalik
  if (!/\b(regulasi|peraturan|aturan)\b/.test(t) || TAK_PAHAM.test(t)) return null;
  const kata = t.split(" ").filter((w) => !ISI.has(w) && !/^(regulasi|peraturan|aturan|mengatur|atur|berlaku|dicabut|diubah|berkaitan|terkait)$/.test(w) && w.length > 2);
  if (!kata.length) return null;
  const status = /\bdicabut\b/.test(t) ? "dicabut" : /\bberlaku\b/.test(t) ? "berlaku" : "";
  const hit = regulasi.filter((r) => { const h = ` ${rata(r.judul + " " + (r.ringkasan || ""))} `; return (!status || r.status === status) && kata.every((w) => (SINONIM[w] || [w]).some((s) => h.includes(` ${s} `))); })
    .sort((a, b) => String(b.tanggal_ditetapkan || b.tahun).localeCompare(String(a.tanggal_ditetapkan || a.tahun)));
  return hit.length ? susun("cari_regulasi", hit.slice(0, 5).map(butirReg), SARAN_REG) : null;
}

/* ---------- proyek ---------- */
const jumlahMw = (a) => Math.round(a.reduce((s, x) => s + (x.mw || 0), 0) * 100) / 100;
const butirProyek = (x) => ({ jenis: "Proyek", judul: x.nama, url: "/p/" + encodeURIComponent(x.id), sumber: x.status_sumber?.url || x.url, tanggal: x.status_sumber?.tanggal,
  kalimat: `${x.nama} (${NAMA_TEK[x.tek] || x.tek}, ${x.prov || "provinsi belum ada data"}): ${x.mw ? angkaId(x.mw) + " MW" : "kapasitas belum ada data"}, status ${x.status === "tidak-diketahui" ? "belum ada data" : x.status}.` });

// Kata arah, ukuran, atau angka saja bukan nama proyek: "Indonesia timur" atau "di atas 100 MW" berarti tidak tahu.
const BUKAN_NAMA = new Set("timur barat utara selatan tengah tenggara kawasan pulau kepulauan kabupaten kota bagian atas bawah lebih kurang minimal maksimal".split(" "));
const PERSEN = /%|\b(persen|persentase|porsi|pangsa|proporsi|bauran|rasio)\b/i;

export function alatProyek({ proyek = [], wilayah = [] }, q) {
  const wil = cariWilayah(q, wilayah), tek = ambil(TEK, wil.sisa), st = ambil(STATUS, tek.sisa);
  const w = wil.kena, tks = tek.kena, sts = st.kena, sebut = /\bproyek\b/.test(st.sisa);
  if (!sebut && (/\bkapasitas\b/.test(st.sisa) || !(/\bplt[a-z]+\b/.test(rata(q)) && tks.length && (w.length || sts.length)))) return null;
  // Porsi dan tahun tidak bisa dijawab dari daftar proyek; "mana" dengan dua pilihan adalah pertanyaan banding.
  if (/\b(potensi|terpasang|regulasi|peraturan|aturan)\b/.test(rata(q)) || PERSEN.test(q) || tahunDi(rata(q)).length) return null;
  if ((w.length > 1 || tks.length > 1) && /\bmana\b/.test(st.sisa)) return null;
  const nama = asing(st.sisa, ["proyek", "terlacak", "berstatus"]);
  if ((!w.length && !tks.length && !sts.length && !nama.length) || (nama.length && nama.every((n) => BUKAN_NAMA.has(n) || /^\d+$/.test(n)))) return null;
  const cocok = (x) => !x.ragu && (!tks.length || tks.includes(x.tek) || (tks.includes("bioenergi") && x.tek === "biomassa-sampah"))
    && (!sts.length || sts.includes(x.status)) && nama.every((n) => ` ${rata(x.nama)} `.includes(` ${n} `));
  const semua = proyek.filter(cocok), hit = semua.filter((x) => !w.length || w.some((v) => v.cocok(x.prov_kode))).sort((a, b) => (b.mw || 0) - (a.mw || 0));
  if (!hit.length && nama.length) return null;
  const label = ["proyek", tks.map((x) => NAMA_TEK[x]).join(" dan "), nama.length && `bernama ${nama.join(" ")}`, w.length ? "di " + w.map((v) => v.nama).join(" dan ") : "di Indonesia", sts.length && "berstatus " + sts.join(" atau ")].filter(Boolean).join(" ");
  const tanpaMw = hit.filter((x) => !x.mw).length, mati = sts.length ? [] : hit.filter((x) => x.status === "ditunda" || x.status === "dibatalkan");
  const tanpaProv = w.length ? semua.filter((x) => !x.prov_kode).length : 0;
  const catatan = (mati.length ? ` Angka ini mencakup semua status, termasuk ${angkaId(mati.length)} proyek ditunda atau dibatalkan (${angkaId(jumlahMw(mati))} MW).` : "")
    + (tanpaProv ? ` ${angkaId(tanpaProv)} proyek tanpa data provinsi tidak ikut dihitung.` : "");
  const ringkas = { jenis: "Daftar proyek", judul: "Daftar proyek terpadu METI", url: "/proyek#terpadu",
    kalimat: (hit.length ? `Tercatat ${angkaId(hit.length)} ${label}, total ${angkaId(jumlahMw(hit))} MW${tanpaMw ? ` (${tanpaMw} tanpa data kapasitas)` : ""}.` : `Belum ada ${label} yang tercatat di daftar proyek terpadu.`) + catatan };
  const tempat = w.find((v) => v.prov)?.prov || "Jawa Barat";
  return susun("cari_proyek", [ringkas, ...hit.slice(0, 5).map(butirProyek)], [`Proyek surya di ${tempat}`, `Proyek panas bumi yang sedang konstruksi`, `Rasio elektrifikasi ${tempat}`]);
}

/* ---------- angka provinsi ---------- */
const lembarProv = (lembar, kode) => new Map((lembar.find((l) => l.jenis === "provinsi" && l.ref === kode)?.angka || []).map((a) => [a.id, a]));
const butirProv = (w, a, label) => ({ jenis: "Angka provinsi", judul: `${label} ${w.nama}`, url: "/wilayah/" + w.kode, sumber: a.sumber?.url, tanggal: a.tanggal,
  kalimat: `${label} ${w.nama}: ${nilaiSatuan(a.nilai, a.satuan)} (${a.tahun}, ${a.sumber?.nama || "sumber belum dicatat"}).` });
const LABEL = { penduduk: "Penduduk", pdrb: "PDRB", kapasitas_listrik: "Kapasitas pembangkit semua jenis", rasio_elektrifikasi: "Rasio elektrifikasi", desa_berlistrik: "Desa berlistrik", ebt_terpasang: "Kapasitas energi terbarukan terpasang" };

/** Metrik yang diminta: daftar id lembar, atau null bila ada kata yang tidak dikenali. */
function metrikProv(sisa) {
  const tek = ambil(TEK, sisa), t = tek.sisa;
  const lain = asing(t, ["rasio", "elektrifikasi", "desa", "berlistrik", "penduduk", "pdrb", "potensi"]);
  if (lain.length) return null;
  // Dua angka sekaligus: alat ini hanya menjawab satu, jadi diam (jangan dijawab separuh).
  const diminta = tek.kena.length + [/\belektrifikasi\b/, /\bdesa\b/, /\bpenduduk\b/, /\bpdrb\b/].filter((r) => r.test(t)).length
    + (!tek.kena.length && /\b(kapasitas|pembangkit|terbarukan|ebt)\b/.test(t) ? 1 : 0);
  if (diminta > 1) return null;
  const tk = tek.kena[0];
  if (/\bpotensi\b/.test(t)) return { potensi: tk || "panas-bumi", ids: [] };
  if (/\belektrifikasi\b/.test(t)) return { ids: ["rasio_elektrifikasi"] };
  if (/\bdesa\b/.test(t)) return { ids: ["desa_berlistrik"] };
  if (/\bpenduduk\b/.test(t)) return { ids: ["penduduk"] };
  if (/\bpdrb\b/.test(t)) return { ids: ["pdrb"] };
  if (tk) return { ids: ["ebt_" + tk] };
  if (/\b(terbarukan|ebt)\b/.test(t)) return { ids: ["ebt_terpasang"] };
  if (/\b(kapasitas|pembangkit)\b/.test(t)) return { ids: ["kapasitas_listrik", "ebt_terpasang"] };
  return { ids: ["ebt_terpasang", "kapasitas_listrik", "rasio_elektrifikasi"] };
}

function angkaProv({ lembar, q }, w, m) {
  const peta = lembarProv(lembar, w.kode), out = [];
  if (m.potensi) {
    const p = m.potensi === "panas-bumi" ? w.potensi_panas_bumi : w.potensi_lain?.[m.potensi];
    const label = "Potensi " + NAMA_TEK[m.potensi];
    if (p?.nilai == null) return tahunDi(q).length ? [] : [{ jenis: "Angka provinsi", judul: `${label} ${w.nama}`, url: "/wilayah/" + w.kode, kalimat: `${label} ${w.nama}: belum ada data.` }];
    return cocokTahun(q, p.tahun) ? [butirProv(w, { ...p, sumber: { nama: p.sumber, url: p.url } }, label)] : [];
  }
  for (const id of m.ids) {
    let a = peta.get(id);
    if (!a && id.startsWith("ebt_") && w.terpasang_mw) {
      const v = w.per_teknologi_mw?.[id.slice(4)];
      if (typeof v === "number") a = { nilai: v, satuan: "MW", tahun: w.terpasang_mw.tahun, tanggal: w.terpasang_mw.tanggal, sumber: { nama: w.terpasang_mw.sumber, url: w.terpasang_mw.url } };
    }
    if (a && cocokTahun(q, a.tahun)) out.push(butirProv(w, a, LABEL[id] || "Kapasitas terpasang " + NAMA_TEK[id.slice(4)]));
  }
  return out;
}

export function alatProvinsi(data, q) {
  const { kena, sisa } = cariProvinsi(q, data.wilayah);
  if (!kena.length || kena.length > 2) return null;
  const m = metrikProv(kena.length === 2 ? sisa.replace(/\b(banding\w*|dibanding\w*|vs|versus|lebih|tinggi|rendah|antara|beda|perbandingan)\b/g, " ").replace(/\s+/g, " ") : sisa);
  if (!m || (PERSEN.test(q) && (m.potensi || m.ids.some((id) => id !== "rasio_elektrifikasi" && id !== "desa_berlistrik")))) return null;   // persen diminta, datanya MW: tidak tahu
  const butir = kena.map((w) => angkaProv({ lembar: data.lembar || [], q }, w, m));
  if (butir.some((b) => !b.length)) return null;
  const [a, b] = kena, urut = butir.length === 2 ? butir[0].flatMap((x, i) => [x, butir[1][i]].filter(Boolean)) : butir[0];
  return susun(b ? "banding_provinsi" : "angka_provinsi", urut,
    [b ? `Proyek energi terbarukan di ${a.nama}` : `Bandingkan ${a.nama} dan ${a.kode === "32" ? "Jawa Timur" : "Jawa Barat"}`, `Proyek di ${(b || a).nama}`, `Potensi panas bumi ${a.nama}`]);
}

/* ---------- angka nasional (angka_kunci) ---------- */
// Urutan = dari yang paling khusus. Tiap syarat harus terpenuhi; kata di luar ISI dan daftar kata membuat alat diam.
const NASIONAL = [
  ["target_ken_2030", [/\btarget\b/, /\b(ken|bauran|energi primer)\b/]], ["target_rukn_2030", [/\btarget\b/, /\brukn\b/]], ["target_ruptl_2034", [/\btarget\b/, /\b(ruptl|2034)\b/]],
  ["tambahan_kapasitas_ruptl", [/\btambah\w*\b/, /\bruptl\b/]], ["pangsa_kapasitas_terbarukan", [/\b(porsi|pangsa|persentase|persen)\b/, /\bkapasitas\b/]],
  ["pangsa_listrik_terbarukan", [/\b(porsi|pangsa|persentase|persen|bauran)\b/, /\blistrik\b/]], ["bauran_energi_primer", [/\bbauran\b/]],
  ["kapasitas_proyek_beroperasi", [/\bkapasitas\b/, /\bproyek\b/, /\bberoperasi\b/]], ["kapasitas_proyek_konstruksi", [/\bkapasitas\b/, /\bproyek\b/, /\bkonstruksi\b/]],
  ["kapasitas_proyek_rencana", [/\bkapasitas\b/, /\bproyek\b/, /\brencana\b/]], ["kapasitas_proyek", [/\bkapasitas\b/, /\bproyek\b/]], ["proyek_terlacak", [/\bproyek\b/, /\b(berapa|jumlah)\b/]],
  ["kapasitas_surya", [/\b(surya|plts)\b/]], ["kapasitas_hidro", [/\b(hidro|plta|tenaga air)\b/]], ["kapasitas_panas_bumi", [/\b(panas bumi|pltp|geotermal)\b/]],
  ["kapasitas_bayu", [/\b(bayu|pltb|angin)\b/]], ["kapasitas_bioenergi", [/\b(bioenergi|biomassa)\b/]],
  ["kapasitas_terbarukan", [/\b(kapasitas|daya)\b/, /\b(terbarukan|ebt)\b/]], ["kapasitas_pembangkit_total", [/\bkapasitas\b/, /\bpembangkit\b/]],
  ["rasio_elektrifikasi", [/\belektrifikasi\b/]], ["desa_berlistrik", [/\bdesa\b/, /\b(listrik|berlistrik)\b/]], ["emisi_listrik", [/\bemisi\b/, /\b(listrik|pembangkit\w*)\b/]],
  ["dana_jetp", [/\bjetp\b/]], ["jumlah_organisasi", [/\borganisasi\b/, /\b(berapa|jumlah)\b/]], ["jumlah_orang", [/\b(profesional|tokoh|orang)\b/, /\b(berapa|jumlah)\b/]],
  ["regulasi_berlaku", [/\b(regulasi|peraturan|aturan)\b/, /\b(berapa|jumlah)\b/]],
];
const KATA_NASIONAL = ("target ken primer rukn ruptl tambahan tambah porsi pangsa persentase bauran kapasitas proyek beroperasi konstruksi rencana terlacak surya plts hidro plta air panas bumi pltp " +
  "geotermal bayu pltb angin bioenergi biomassa daya rasio elektrifikasi desa berlistrik emisi pembangkitan jetp dana komitmen pendanaan organisasi direktori tercatat profesional tokoh orang regulasi peraturan aturan berlaku meti").split(" ");
const SARAN_NAS = ["Berapa bauran energi terbarukan?", "Berapa kapasitas surya terpasang?", "Berapa target RUPTL 2034?", "Berapa proyek terlacak?", "Berapa rasio elektrifikasi?"];

export function alatNasional(angka = [], q) {
  const t = rata(q);
  if (asing(t, KATA_NASIONAL).length) return null;
  if (PERSEN.test(q) && ambil(TEK, t).kena.length) return null;   // porsi satu teknologi tidak ada datanya; jangan diganti porsi semua terbarukan
  const cocok = NASIONAL.filter(([, re]) => re.every((r) => r.test(t)));
  // Dua angka atau dua teknologi dalam satu tanya: diam, jangan dijawab separuh. "dan" di awal = pertanyaan lanjutan.
  if (ambil(TEK, t).kena.length > 1 || /\b(dan|serta|maupun|atau)\b/.test(t.replace(/^dan /, "")) || (cocok.length > 1 && /[,&+]/.test(q))) return null;
  const id = cocok[0]?.[0];
  const a = angka.find((x) => x.id === id);
  if (!a || a.nilai == null || !cocokTahun(t, a.tahun) || (PERSEN.test(q) && a.satuan !== "%")) return null;
  const nama = a.nama?.id || a.id;
  const utama = { jenis: "Angka kunci", judul: nama, url: a.dipakai_di?.[0] || "/insight", sumber: a.sumber?.url, tanggal: a.sumber?.tanggal_periksa,
    teks: `${a.definisi?.id || nama} Sumber: ${a.sumber?.nama}.`, kalimat: `${nama}: ${nilaiSatuan(a.nilai, a.satuan)} (${a.tahun}, ${a.sumber?.nama}).` };
  const banding = (a.pembanding || []).slice(0, 2).map((p) => ({ jenis: "Pembanding", judul: p.nama, url: a.dipakai_di?.[0] || "/insight", sumber: p.url, teks: p.catatan || p.nama,
    kalimat: `Pembanding: ${nilaiSatuan(p.nilai, a.satuan)} (${p.tahun}, ${p.nama}).` }));
  return susun("angka_nasional", [utama, ...banding], SARAN_NAS.filter((s) => rata(s) !== t).slice(0, 3));
}

/* ---------- pintu ---------- */
// Pengingkaran ("belum beroperasi", "di luar Jawa") dan tahun relatif tidak dipahami alat: diam, jangan dijawab terbalik.
export const TAK_PAHAM = /\b(belum|tidak|bukan|selain|kecuali|tanpa|luar|non)\b|\btahun (lalu|kemarin|depan)\b/;
const jalan = (d, q) => alatRegulasi(d.regulasi, q) ?? (TAK_PAHAM.test(rata(q)) ? null
  : alatProyek(d, q) ?? alatProvinsi(d, q) ?? (cariProvinsi(q, d.wilayah).kena.length ? null : alatNasional(d.angka, q)));
const LANJUTAN = /^(kalau|bagaimana|gimana|lalu|terus|dan|untuk|di|yang)\b/;

/** Pertanyaan lanjutan ("kalau di Riau?") meminjam maksud sebelumnya: wilayah, teknologi, dan status lama diganti yang baru. */
export function gabungLanjutan(sebelum, q, wilayah) {
  const baru = rata(q).replace(/^((kalau|bagaimana|gimana|lalu|terus|dan|untuk|dengan|yang)\s+)+/, "");
  if (!baru) return "";
  let lama = rata(sebelum);
  if (cariWilayah(baru, wilayah).kena.length) lama = cariWilayah(lama, wilayah).sisa.replace(/\bdi$/, "").trim();
  for (const daftar of [TEK, STATUS]) if (ambil(daftar, baru).kena.length) lama = ambil(daftar, lama).sisa;
  return `${lama} ${baru}`.trim();
}
/** Pertanyaan utuh yang dimaksud; dikirim balik klien sebagai "sebelum" supaya rantai lanjutan tidak putus. */
export const maksudDari = (sebelum, q, wilayah) => (sebelum && LANJUTAN.test(rata(q)) && gabungLanjutan(sebelum, q, wilayah).slice(0, 300)) || q;

export function jawabAlat(data, q, sebelum = "") {
  const g = maksudDari(sebelum, q, data.wilayah);
  if (g !== q) { const r = jalan(data, g); if (r) return { ...r, maksud: g }; }
  return jalan(data, q);
}

/* ---------- konteks halaman (B55) ---------- */
// Klien hanya mengirim jalur dan saringan. Server memvalidasi jalur lewat peta situs dan menerjemahkan nilai lewat data;
// teks dari klien tidak pernah ikut ke jawaban atau ke model.
export function konteksHalaman(h, data) {
  const jalur = typeof h?.jalur === "string" && h.jalur.length <= 120 ? h.jalur : "";
  const r = rumah(jalur);
  if (!r || (r.jalur !== jalur && !jalur.startsWith(r.jalur + "/"))) return null;
  const s = h.saringan && typeof h.saringan === "object" ? h.saringan : {}, id = jalur.slice(r.jalur.length + 1) || s.id;
  const prov = (r.jalur === "/wilayah" && data.wilayah?.find((w) => w.kode === id)) || data.wilayah?.find((w) => w.kode === s.prov || w.nama === s.prov);
  return { jalur: r.jalur, prov: prov?.nama, tek: TEK.some(([k]) => k === s.teknologi) ? NAMA_TEK[s.teknologi] : undefined,
    proyek: r.jalur === "/p" || r.jalur === "/proyek" ? data.proyek?.find((x) => x.id === id && !x.ragu) : undefined,
    regulasi: r.jalur === "/regulasi" ? data.regulasi?.find((x) => x.id === id) : undefined };
}
export const teksKonteks = (k) => (k ? [k.proyek?.nama, k.regulasi && butirReg(k.regulasi).judul, k.prov, k.tek].filter(Boolean).join(", ") : "");

const INI = /\b(ini|di sini)\b/;
/** Alat data dengan konteks halaman: entitas yang dibuka, lalu provinsi/teknologi halaman, lalu pertanyaan apa adanya. */
export function jawabHalaman(data, q, sebelum, k) {
  if (!k) return jawabAlat(data, q, sebelum);
  const t = rata(q), ini = INI.test(t.replace(/\b(tahun|saat|bulan|hari|minggu|pekan|periode|kali|sampai|hingga) ini\b/g, " ")); // "tahun ini" bukan menunjuk halaman
  if (/\b(nasional|indonesia|seluruh)\b/.test(t)) return jawabAlat(data, q, sebelum); // diminta tegas: jangan disempitkan ke provinsi halaman
  if (ini && k.proyek && !/\b(provinsi|daerah|wilayah) ini\b/.test(t)) return susun("halaman_proyek", [butirProyek(k.proyek)], ["Berapa proyek terlacak?", "Berapa bauran energi terbarukan?"]);
  if (ini && k.regulasi) return susun("halaman_regulasi", [butirReg(k.regulasi)], SARAN_REG);
  if ((k.prov || k.tek) && !cariWilayah(t, data.wilayah || []).kena.length) {
    let g = t.replace(/\b(di )?(provinsi|daerah|wilayah|halaman) ini\b|\bdi sini\b/g, " ").replace(/\s+/g, " ").trim();
    if (k.tek && /\bproyek\b/.test(g) && !ambil(TEK, g).kena.length) g += " " + k.tek;
    if (k.prov) g += " di " + rata(k.prov);
    const r = jawabAlat(data, g);
    if (r) return { ...r, maksud: g };
  }
  return jawabAlat(data, q, sebelum);
}
