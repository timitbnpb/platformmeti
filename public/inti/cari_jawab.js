/* Jawaban langsung untuk pertanyaan angka (B39), dipakai palet dan /cari. jawab() murni: hanya angka_kunci.json dan daftar proyek terpadu.
   Ketat: satu saja kata yang tidak dikenali = tidak ada kartu. Aturan sejalan dengan alat data Tanya (src/tanya_alat.js).
   ponytail: matcher sendiri karena alat Tanya ada di src/ dan tidak terkirim ke peramban; bila dipindah ke public/inti, pakai itu. */
import { t, angka, bahasa } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { norm } from "/inti/cari_rumus.js";
import { buktiHtml } from "/inti/bukti.js";

const PADAN = [[/\b(panel surya|solar panel|fotovoltaik|plts|solar)\b/g, "surya"], [/\b(pltb|angin)\b/g, "bayu"], [/\b(pltp|geothermal|geotermal)\b/g, "panas bumi"],
  [/\b(plta|tenaga air)\b/g, "hidro"], [/\bebt\b/g, "energi terbarukan"], [/\bbiomassa\b/g, "bioenergi"]];
const ISI = /^(berapa|apa|jumlah|total|angka|data|kapasitas|daya|terpasang|listrik|energi|terbarukan|pembangkit|di|indonesia|nasional|tahun|saat|sekarang|ini|terkini|yang|dari|mw|besar|daftar|ada)$/;
// kata waktu dan ukuran membatasi hitungan proyek ("proyek terbesar", "proyek tahun ini"): daftar proyek tidak bisa menjawabnya, jadi tanpa kartu
const BATASI = /\b(tahun|saat|sekarang|ini|terkini|besar)\b/;
const TOLAK = /\b(belum|tidak|bukan|selain|kecuali|tanpa|luar|non|biosolar|subsidi|bbm|potensi)\b/;
const TEK = { surya: "surya", hidro: "hidro", "panas bumi": "panas-bumi", bayu: "bayu", bioenergi: "bioenergi" };
const WIL = { jatim: "35", jateng: "33", jabar: "32", sumut: "12", sumbar: "13", sumsel: "16", kaltim: "64", kalsel: "63", kalbar: "61", sulsel: "73", sulut: "71", ntb: "52", ntt: "53", jakarta: "31", yogyakarta: "34", jogja: "34" };
// urutan = dari yang paling khusus: [id angka kunci, kata yang wajib ada]
const ATURAN = [
  ["target_ken_2030", "target bauran"], ["target_rukn_2030", "target rukn"], ["target_ruptl_2034", "target ruptl"],
  ["kapasitas_proyek_beroperasi", "kapasitas proyek beroperasi"], ["kapasitas_proyek_konstruksi", "kapasitas proyek konstruksi"], ["kapasitas_proyek_rencana", "kapasitas proyek rencana"],
  ["kapasitas_proyek", "kapasitas proyek"], ["pangsa_kapasitas_terbarukan", "porsi kapasitas"], ["pangsa_listrik_terbarukan", "bauran listrik"], ["bauran_energi_primer", "bauran"],
  ["rasio_elektrifikasi", "rasio elektrifikasi"], ["emisi_listrik", "emisi listrik"], ["dana_jetp", "dana jetp"], ["regulasi_berlaku", "regulasi berlaku"], ["proyek_terlacak", "berapa proyek"],
  ["kapasitas_surya", "surya"], ["kapasitas_hidro", "hidro"], ["kapasitas_panas_bumi", "panas bumi"], ["kapasitas_bayu", "bayu"], ["kapasitas_bioenergi", "bioenergi"],
  ["kapasitas_terbarukan", "kapasitas terbarukan"], ["kapasitas_pembangkit_total", "kapasitas pembangkit"],
];
// halaman yang benar-benar memuat angkanya; sisanya cukup tautan sumber
const RINCI = [[/^(proyek_terlacak|kapasitas_proyek)/, "/proyek#terpadu"], [/^(target_|bauran_energi_primer$)/, "/target"], [/^regulasi_berlaku$/, "/regulasi"], [/^jumlah_organisasi$/, "/direktori"]];
const TANDA = /\b(berapa|kapasitas|bauran|rasio|porsi|target|jumlah|emisi|dana|proyek)\b/;

const rapi = (q) => PADAN.reduce((s, [re, ke]) => s.replace(re, ke), norm(q).replace(/\b(pangsa|persentase|persen)\b/g, "porsi"));
const adaKata = (s, f) => ` ${s} `.includes(` ${f} `);

/** Berkas apa yang perlu untuk menjawab q: null = bukan pertanyaan angka. */
export function perlu(q) {
  const s = rapi(q);
  if (!TANDA.test(s) || TOLAK.test(s)) return null;
  return /\bproyek\b/.test(s) && !/\bkapasitas\b/.test(s) ? "proyek" : "angka";
}

function proyek(s, d) {
  if (BATASI.test(s)) return null;
  let sisa = ` ${s} `;
  const wil = [...d.wilayah.map((w) => [norm(w.judul), w.kode, w.judul]), ...Object.entries(WIL).map(([n, k]) => [n, k, d.wilayah.find((w) => w.kode === k)?.judul])]
    .sort((a, b) => b[0].length - a[0].length);
  const prov = [], tek = [];
  for (const [n, kode, nama] of wil) if (sisa.includes(` ${n} `)) { prov.push({ kode, nama }); sisa = sisa.replace(` ${n} `, " "); }
  for (const n of Object.keys(TEK)) if (sisa.includes(` ${n} `)) { tek.push(n); sisa = sisa.replace(` ${n} `, " "); }
  if (prov.length > 1 || tek.length > 1 || (!prov.length && !tek.length)) return null;
  if (sisa.split(" ").some((w) => w && w !== "proyek" && !ISI.test(w))) return null;
  const bersih = /\bterbarukan\b/.test(s); // penyimpanan dan nuklir bukan energi terbarukan
  const hit = d.proyek.baris.filter((x) => !x.ragu && !(bersih && /^(penyimpanan|baterai|nuklir)/.test(x.tek)) && (!tek.length || x.tek === TEK[tek[0]] || (tek[0] === "bioenergi" && x.tek === "biomassa-sampah")) && (!prov.length || x.prov_kode === prov[0].kode));
  if (!hit.length) return null;
  const mati = hit.filter((x) => x.status === "ditunda" || x.status === "dibatalkan").length;
  return { jenis: "proyek", tek: tek[0] || "", prov: prov[0]?.nama || "", nilai: hit.length, mw: Math.round(hit.reduce((a, x) => a + (x.mw || 0), 0)), tanpaMw: hit.filter((x) => !x.mw).length, mati,
    tanggal: d.proyek.dibangun_pada, href: "/proyek#terpadu" };
}

/** d = { angka: [..angka_kunci.angka], proyek: isi proyek_terpadu.json, wilayah: [{kode, judul}] }. null = tidak yakin. */
export function jawab(q, d) {
  const jenis = perlu(q), s = rapi(q);
  if (!jenis) return null;
  const tahun = s.match(/\b(19|20)\d\d\b/g) || [];
  if (jenis === "proyek" && !tahun.length && d.proyek) { const r = proyek(s, d); if (r) return r; }
  const cocok = ATURAN.find(([, wajib]) => wajib.split(" ").every((w) => adaKata(s, w)));
  if (!cocok) return null;
  const sisa = cocok[1].split(" ").reduce((x, w) => x.replace(` ${w} `, " "), ` ${s} `).trim().split(" ");
  if (sisa.some((w) => w && !ISI.test(w) && !/^(19|20)\d\d$/.test(w))) return null;
  const a = d.angka?.find((x) => x.id === cocok[0]);
  if (!a || a.nilai == null || !tahun.every((y) => y === String(a.tahun))) return null;
  return { jenis: "angka", a, href: RINCI.find(([re]) => re.test(a.id))?.[1] || "" };
}

/* ---------- muat malas + kartu ---------- */
const sedia = new Map();
const ambil = (n) => { if (!sedia.has(n)) sedia.set(n, fetch(`/data/${n}.json`).then((r) => { if (!r.ok) throw new Error(n); return r.json(); }).catch((e) => { sedia.delete(n); throw e; })); return sedia.get(n); };
async function data(jenis) {
  const angkaKunci = (await ambil("angka_kunci")).angka;
  if (jenis !== "proyek") return { angka: angkaKunci };
  const [p, w] = await Promise.all([ambil("proyek_terpadu"), ambil("cari/wilayah")]);
  return { angka: angkaKunci, proyek: p, wilayah: w.map((x) => ({ kode: x.p, judul: x.j })) };
}

function kartuHtml(r) {
  let judul, nilai, ket, sumber, url = "", bukti = "";
  if (r.jenis === "proyek") {
    judul = [t("cari.jawab.proyek"), r.tek && t("cari.jawab.tek." + TEK[r.tek]), r.prov].filter(Boolean).join(", ");
    nilai = r.tanpaMw === r.nilai ? t("cari.jawab.n_saja", { n: angka(r.nilai) }) : t("cari.jawab.n_proyek", { n: angka(r.nilai), mw: angka(r.mw) });
    ket = [r.tanpaMw && t("cari.jawab.tanpa_mw", { n: angka(r.tanpaMw) }), r.mati && t("cari.jawab.mati", { n: angka(r.mati) })].filter(Boolean).join(" ");
    sumber = t("cari.jawab.daftar", { tanggal: r.tanggal });
  } else {
    const a = r.a, l = bahasa();
    judul = a.nama[l] || a.nama.en || a.nama.id;
    nilai = `${angka(a.nilai, { desimal: Number.isInteger(a.nilai) ? 0 : 2 })}${a.satuan === "%" ? "%" : " " + a.satuan}`;
    ket = t("cari.jawab.tahun", { tahun: a.tahun });
    sumber = a.sumber?.nama || ""; url = /^https:\/\//.test(a.sumber?.url || "") ? a.sumber.url : ""; bukti = a.tingkat_bukti || "";
  }
  return `<p class="jm-jawab-judul">${ikon("bintang", 16)}<span>${esc(judul)}</span>${bukti ? buktiHtml(bukti, { tag: "span" }) : ""}</p>
    <p class="jm-jawab-nilai">${esc(nilai)}</p>${ket ? `<p class="jm-jawab-ket">${esc(ket)}</p>` : ""}
    <p class="jm-jawab-sumber">${esc(t("cari.jawab.sumber"))} ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(sumber)}</a>` : `<span>${esc(sumber)}</span>`}</p>
    ${r.href ? `<a class="jm-jawab-buka" href="${esc(r.href)}">${esc(t("cari.jawab.buka"))}${ikon("panah-kanan", 14)}</a>` : ""}`;
}

/** Wadah kartu (tersembunyi sampai ada jawaban yang yakin), diisi sesudah data tiba. null bila bukan pertanyaan angka. */
export function kartuAngka(q) {
  const jenis = perlu(q);
  if (!jenis) return null;
  const el = document.createElement("div");
  el.className = "jm-jawab"; el.hidden = true; el.setAttribute("role", "status");
  data(jenis).then((d) => { const r = jawab(q, d); if (r) { el.innerHTML = kartuHtml(r); el.hidden = false; } }).catch(() => {});
  return el;
}
