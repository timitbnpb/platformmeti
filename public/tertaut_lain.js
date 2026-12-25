/* Bagian tambahan profil (/o, /p, /wilayah): dimuat pasangLain() saat mendekati layar. Satu bagian ringkas per sumber, hilang bila kosong.
   Teks lewat t() (kunci tl.*); nilai data lewat esc(). */
import { t, angka, ada, bahasa } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { aktif } from "/inti/agregat_proyek.js";
import { ambil, bagian, tbl, td, taut, slug, tgl, usd } from "/tertaut.js";

const PER = 10; // baris per bagian; selebihnya lewat tautan "lihat semua"
const L = (o) => (o && typeof o === "object" ? o[bahasa()] ?? o.id ?? "" : o ?? "");
const lab = (awalan, v) => (ada(awalan + v) ? t(awalan + v) : v ? slug(v) : "-");
/* bidang karier: sama dengan /kerja (plts = surya, yang tak dikenal = bidang lain) */
const bidang = (b) => (b === "plts" ? t("pj.tek.surya") : ada("pj.tek." + b) ? t("pj.tek." + b) : t("kj.karier.lain"));
const n1 = (v) => (v == null ? "-" : angka(v, { desimal: Number(v) % 1 ? 1 : 0 }));
const url = (u, teks) => (/^https?:\/\//.test(u || "") ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(teks)}</a>` : esc(teks));
const profilP = (b, teks = b.nama) => (b.profil === false ? esc(teks) : taut("/p/" + encodeURIComponent(b.id), teks));
/* kolom = [[kunciKamus, fungsi, kelas?]]; nilai fungsi sudah berupa HTML */
const selHtml = (kolom, b) => kolom.map(([k, f, c]) => td(k, f(b), c)).join("");
const tabel = (kolom, baris) => tbl(kolom.map(([k, , c]) => [k, c]), baris.slice(0, PER).map((b) => `<tr>${selHtml(kolom, b)}</tr>`));
const blok = (id, ik, nama, baris, kolom, lihat, tglData, extra = {}) => bagian({ id, ik, topik: "tl." + nama + ".ey", j: "tl." + nama + ".j", n: baris.length, tglData, lihat: [lihat, "tl." + nama + ".lihat"], isi: baris.length ? tabel(kolom, baris) : "", ...extra });
/* nama badan disamakan persis sesudah membuang bentuk badan hukum dan isi kurung; tanpa tebakan kemiripan */
export const kunciNama = (s) => String(s || "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/\b(pt|cv|tbk|persero|perseroda|perum)\b/g, " ").replace(/[^a-z0-9]+/g, "");

/* ================= /p/<id> ================= */
export async function bagianProyekLain(id) {
  const [ae, tr] = await Promise.all(["air_energi", "transaksi"].map(ambil));
  const air = (ae?.pembangkit || []).filter((b) => b.id === id && b.skor != null);
  const das = new Map((ae?.das || []).map((d) => [d.id, d.nama]));
  const trx = (tr?.baris || []).filter((b) => (b.proyek_id || []).includes(id)).toSorted((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
  return [
    blok("air", "air-energi", "air", air, [["tl.c.skor", (b) => esc(n1(b.skor)), "jm-num"], ["td.c.kelas", (b) => esc(lab("ae2.kelas.", b.kelas))], ["ae2.c.das", (b) => esc(das.get(b.das) || "-")]], "/air-energi", ae?.dibangun_pada, { hl: n1(air[0]?.skor) }),
    blok("transaksi", "transaksi", "trx", trx, [["td.c.tanggal", (b) => esc(tgl(b.tanggal))], ["td.c.jenis", (b) => esc(lab("tr3.j.", b.jenis))], ["td.c.aset", (b) => url(b.sumber?.url, b.aset || "-")], ["tl.c.pihak", (b) => (b.pihak || []).map((p) => (p.org_id ? taut("/o/" + encodeURIComponent(p.org_id), p.nama) : esc(p.nama))).join(", ")], ["td.c.nilai", (b) => esc(b.nilai?.usd_juta != null ? usd(b.nilai.usd_juta) : "-"), "jm-num"]], "/transaksi", tr?.dibangun_pada),
  ].join("");
}

/* ================= /wilayah/<kode> ================= */
export async function bagianWilayahLain(kode, namaProv) {
  const k = String(kode);
  const [kn, ix, pz, dpr, kr, rk, el, h2] = await Promise.all(["kinerja_pembangkit", "indeks", "perizinan_provinsi", "dpr_energi", "karbon_registri", "risiko_proyek", "energi_laut", "hidrogen"].map(ambil));
  const kin = Object.entries((kn?.wilayah || []).find((w) => w.kode === k)?.tek || {}).filter(([, v]) => v.kap_mw > 0).sort((a, b) => b[1].kap_mw - a[1].kap_mw);
  const ind = (ix?.provinsi || []).filter((b) => b.kode === k && b.skor != null);
  const izin = (pz?.baris || []).find((b) => b.kode === k)?.komponen;
  const surat = izin ? [["rued", izin.rued?.nilai?.perda], ["perda", izin.perda?.nilai?.n], ["wkp", izin.wkp?.nilai?.n]].filter(([, v]) => v) : [];
  const wakil = (dpr?.anggota || []).filter((a) => a.kode_provinsi === k);
  const fraksi = new Map((dpr?.fraksi || []).map((f) => [f.id, f.singkat]));
  const karbon = (kr?.baris || []).filter((b) => b.lokasi?.provinsi === namaProv);
  const risiko = (rk?.baris || []).filter((b) => b.prov_kode === k && b.skor != null && aktif(b)).toSorted((a, b) => b.skor - a.skor);
  const laut = (el?.indonesia || []).filter((b) => b.prov === k);
  const hid = (h2?.lokasi || []).filter((b) => b.prov === k);
  return [
    bagian({ id: "kinerja", ik: "medali", topik: "tl.kin.ey", j: "tl.kin.j", n: kin.length, tglData: kn?.dibangun_pada, lihat: ["/kinerja", "tl.kin.lihat"],
      isi: tabel([["td.c.jenis", ([id]) => esc(lab("kn2.tek.", id))], ["td.c.mw", ([, v]) => esc(n1(v.kap_mw)), "jm-num"], ["tl.c.gwh", ([, v]) => esc(n1(v.prod_gwh)), "jm-num"], ["tl.c.fk", ([, v]) => esc(v.fk == null ? "-" : n1(v.fk) + "%"), "jm-num"]], kin) }),
    blok("indeks", "status", "idx", ind, [["td.c.skor", (b) => esc(n1(b.skor)), "jm-num"], ["tl.c.peringkat", (b) => esc(n1(b.peringkat)), "jm-num"], ["td.c.bukti", () => esc(t("ix.hipotesis"))]], "/indeks", ix?.tanggal, { hl: n1(ind[0]?.skor) }),
    blok("perizinan", "regulasi", "izin", surat, [["pz2.kol.komponen", ([id]) => esc(t("pz2.k." + id))], ["tl.c.catatan", ([, v]) => esc(typeof v === "number" ? angka(v) : v)]], "/perizinan", pz?.dibangun_pada),
    blok("dpr", "parlemen", "dpr", wakil, [["tl.c.nama", (a) => esc(a.nama)], ["tl.c.fraksi", (a) => esc(fraksi.get(a.fraksi) || "-")], ["td.c.peran", (a) => esc(lab("dp2.jabatan.", a.jabatan))]], "/dpr-energi", dpr?.dibangun_pada),
    blok("karbon-prov", "karbon", "karbon", karbon, [["td.c.proyek", (b) => url(b.sumber_url, b.nama)], ["td.c.sektor", (b) => esc(lab("kb2.s.", b.sektor))], ["td.c.status", (b) => esc(lab("kb2.st.", b.status))]], "/karbon", kr?.dibangun_pada),
    blok("risiko", "peringatan", "risiko", risiko, [["td.c.proyek", (b) => profilP(b)], ["tl.c.skor", (b) => esc(n1(b.skor)), "jm-num"], ["td.c.kelas", (b) => esc(lab("rs3.kelas.", b.kelas))]], "/risiko", rk?.dibangun_pada),
    blok("energi-laut", "air-energi", "laut", laut, [["td.c.proyek", (b) => esc(L(b.nama))], ["td.c.jenis", (b) => esc(lab("elt.jn.", b.jenis))], ["td.c.status", (b) => esc(lab("elt.st.", b.status))]], "/energi-laut", el?.dibangun_pada),
    blok("hidrogen", "hidrogen", "h2", hid, [["tl.c.nama", (b) => (b.proyek_id ? taut("/p/" + encodeURIComponent(b.proyek_id), b.nama) : esc(b.nama))], ["td.c.status", (b) => esc(lab("h2.st.", b.status))]], "/hidrogen", h2?.dibangun_pada),
  ].join("");
}

/* ================= /kawasan/<id>: smelter penyewa (hilirisasi.json, kawasan_id) ================= */
export async function bagianKawasanLain(id) {
  const h = await ambil("hilirisasi");
  const rows = (h?.baris || []).filter((b) => b.kawasan_id === id);
  return bagian({ id: "smelter", ik: "pabrik", topik: "tl.smelter.ey", j: "tl.smelter.j", n: rows.length, sub: "tl.smelter.sub", tglData: h?.dibangun_pada, lihat: ["/industri", "tl.smelter.buka"],
    isi: tabel([["tl.smelter.c.nama", (b) => esc(b.nama)], ["tl.smelter.c.produk", (b) => esc(b.produk || "-")], ["tl.smelter.c.kap", (b) => esc(b.kapasitas?.nilai != null ? angka(b.kapasitas.nilai) + " " + b.kapasitas.satuan : "-")], ["tl.smelter.c.listrik", (b) => esc(b.sumber_listrik ? t("in3.ls." + b.sumber_listrik) : "-")], ["tl.smelter.c.emisi", (b) => esc(n1(b.intensitas_tco2e_per_ton)), "jm-num"]], rows) });
}

/* ================= /o/<id> ================= */
export async function bagianOrgLain(o) {
  const id = o.id;
  const [ki, el, psn, pd, am, pp, al, kj] = await Promise.all(["kawasan_industri", "energi_laut", "psn", "pendanaan", "amdal", "pendana_profil", "alat", "kerja"].map(ambil));
  const nama = new Set([o.nama, ...(o.nama_lain || [])].map(kunciNama).filter((x) => x.length > 3));
  const sama = (s) => nama.has(kunciNama(s));
  const punya = (a) => (a || []).some((x) => x.org_id === id);
  const kawasan = (ki?.baris || []).filter((b) => b.pengelola_org_id === id);
  const laut = (el?.indonesia || []).filter((b) => (b.org_id || []).includes(id));
  const pelaku = (el?.pelaku || []).filter((b) => b.org_id === id);
  const ps = (psn?.baris || []).filter((b) => punya(b.pemrakarsa) || punya(b.pelaksana));
  const dana = (pd?.pendanaan || []).filter((b) => b.jenis_entri === "proyek" && !["batal", "ditarik"].includes(b.status)).toSorted((a, b) => (b.tahun || 0) - (a.tahun || 0));
  const terima = dana.filter((b) => b.penerima_org_id === id);
  const beri = dana.filter((b) => b.lembaga_id === id || (b.pemberi && sama(b.pemberi)));
  const dok = (am?.baris || []).filter((b) => b.pemrakarsa && sama(b.pemrakarsa));
  const profil = (pp?.baris || []).filter((b) => sama(b.nama));
  const alat = (al?.baris || []).filter((b) => (b.pembuat_org || []).includes(id));
  const karier = (kj?.halaman_karir || []).filter((b) => b.organisasi_id === id);
  const kolDana = (pihak) => [["td.c.proyek", (b) => url(b.url || b.sumber_url, b.nama)], ...(pihak ? [pihak] : []), ["td.c.tahun", (b) => esc(String(b.tahun || "-"))], ["td.c.nilai", (b) => esc(b.nilai_usd == null ? "-" : usd(b.nilai_usd / 1e6)), "jm-num"]];
  return [
    blok("kawasan", "kawasan", "kaw", kawasan, [["td.c.kawasan", (b) => taut("/kawasan/" + encodeURIComponent(b.id), b.nama)], ["td.c.prov", (b) => (b.kode ? taut("/wilayah/" + b.kode, b.provinsi) : esc(b.provinsi || "-"))], ["td.c.status", (b) => esc(slug(b.status))]], "/kawasan", ki?.dibangun_pada),
    blok("energi-laut", "air-energi", "laut_org", laut, [["td.c.proyek", (b) => esc(L(b.nama))], ["td.c.status", (b) => esc(lab("elt.st.", b.status))]], "/energi-laut", el?.dibangun_pada),
    blok("laut-pelaku", "air-energi", "laut_peran", laut.length ? [] : pelaku, [["td.c.peran", (b) => esc(L(b.peran))]], "/energi-laut", el?.dibangun_pada),
    blok("psn", "mahkota", "psn", ps, [["td.c.proyek", (b) => taut("/program#" + encodeURIComponent(b.id), b.nama)], ["td.c.peran", (b) => esc(t(punya(b.pemrakarsa) ? "tl.peran.pemrakarsa" : "tl.peran.pelaksana"))], ["td.c.status", (b) => esc(lab("psn.status.", b.status))]], "/program#psn", psn?.dibangun_pada),
    blok("dana-terima", "kartu", "terima", terima, kolDana(["td.c.pemberi", (b) => esc(b.pemberi || "-")]), "/investasi#komitmen", pd?.dibangun_pada),
    blok("dana-beri", "berlian", "beri", beri, kolDana(beri.slice(0, PER).some((b) => b.penerima) && ["td.c.penerima", (b) => (b.penerima_org_id ? taut("/o/" + encodeURIComponent(b.penerima_org_id), b.penerima) : esc(b.penerima || "-"))]), "/investasi#komitmen", pd?.dibangun_pada),
    blok("amdal", "kajian", "amdal", dok, [["td.c.proyek", (b) => (b.proyek_id ? taut("/p/" + encodeURIComponent(b.proyek_id), b.nama_kegiatan) : url(b.sumber_url, b.nama_kegiatan))], ["td.c.jenis", (b) => esc(b.jenis_dokumen || "-")], ["td.c.tanggal", (b) => esc(tgl(b.tanggal_mulai))]], "/perizinan?tab=izin", am?.dibangun_pada),
    blok("pendana", "koper", "pendana", profil, [["tl.c.instrumen", (b) => esc((b.instrumen || []).map((x) => lab("kr.dana.jenis.", x)).join(", ") || "-")], ["td.c.teknologi", (b) => esc((b.teknologi || []).map((x) => lab("pj.tek.", x)).join(", ") || "-")], ["tl.c.tiket", (b) => esc(b.tiket_min_usd == null ? "-" : usd(b.tiket_min_usd / 1e6) + " - " + usd(b.tiket_maks_usd / 1e6))]], "/investasi#komitmen", pp?.dibangun_pada),
    blok("alat", "denah", "alat", alat, [["tl.c.nama", (b) => taut("/alat-3d/" + encodeURIComponent(b.id), L(b.nama))]], "/alat-3d", al?.diperiksa),
    blok("karier", "koper", "karier", karier, [["tl.c.bidang", (b) => esc(bidang(b.bidang))], ["tl.c.laman", (b) => url(b.url, t("tl.karier.buka"))]], "/kerja", kj?.halaman_karir_periksa?.tanggal || kj?.diperbarui),
  ].join("");
}
