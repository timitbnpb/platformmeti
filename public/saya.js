/* /saya: satu-satunya beranda pribadi. "Yang menunggu Anda" di puncak (inti/beranda_peran.js), lalu tiga tab: Untuk saya, Diikuti (diikuti.js), Peluang.
   Tanpa rute server sendiri: /api/profil/saya, /api/ikuti, /api/kerja, /api/konsultasi dan potret /data/*.json. Logika cocok murni ada di /saya_cocok.js (diuji tests/saya.test.mjs).
   INP: klik tab/halaman = chrome urgent sinkron (aria-selected, nomor), isi berat dirender sesudahnya lewat nanti(). */
import { hariIni } from "/event_umum.js";
import { rumahTopik } from "/inti/rumah_tek.js";
import { t, tanggal, tanggalDariUnix, jam, angka } from "/i18n.js";
import { api, esc, ikon, nanti, rupiah, galatHtml, hantuHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { logoOrg } from "/inti/logo_org.js";
import { ikonTek, pilTek } from "/inti/ikon_tek.js";
import { namaProyek } from "/inti/nama_proyek.js";
import { tombolIkuti, pasangIkuti } from "/inti/ikuti.js";
import { tabHalaman, pasangSekali } from "/inti/tab_halaman.js";
import { pasangBerandaPeran } from "/inti/beranda_peran.js";
import { seksiSurelHtml, bukaMintaSurel } from "/inti/surel_minta.js";
import * as C from "/saya_cocok.js";
import { labelKolom } from "/inti/koreksi.js";
import { PERAN_COCOK, indeksProyek, cocokUntuk } from "/inti/cocok_rumus.js";

const saya = await mulaiHalaman();
const akar = document.getElementById("isi");
const $ = (id) => document.getElementById(id);
const kepala = $("syKepala");
const PER = 6;
const UNTUK = ["pendanaan", "kerja", "acara", "diskusi", "proyek"];
const IK_UNTUK = { pendanaan: "kartu", kerja: "koper", acara: "kalender", diskusi: "palu", proyek: "proyek" };
const IK_CEK = { foto: "kamera", jabatan: "koper", organisasi: "gedung", lokasi: "lokasi", bio: "orang", keahlian: "topik", riwayat: "linimasa", tautan: "tautan" };
const NOL = () => null;

const S = { gagal: {}, p: {}, ikut: [], kerja: [], kons: [], org: [], skema: [], kal: [], proyek: [], prov: [], topik: [], reg: [],
  tab: { syUntuk: null, syCocok: null }, koreksi: [], hal: { syKoreksi: 1, syUntuk: 1, syCocok: 1 }, pabrikan: new Set() };
let ORG = new Map(), PROY = new Map(), REG = new Map(), D = {};

const muatJson = (n) => fetch(`/data/${n.replace(/(\?|$)/, ".json$1")}`).then((r) => (r.ok ? r.json() : null)).catch(NOL);
const aman = (u) => (/^https?:\/\//i.test(u || "") ? esc(u) : "");
const hl = (kunci, nilai, param = {}) => esc(t(kunci, { ...param, hl: "\u0001" })).replace("\u0001", `<span class="jm-hl">${esc(nilai)}</span>`);
const kapital = (s) => { const v = String(s ?? ""); return v ? v[0].toUpperCase() + v.slice(1) : v; };
const WARNA = 6;
const warna = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 997; return h % WARNA; };
const pil = (ik, teks, w = "") => `<span class="sy-pil sy-w${w || 0}">${ik ? ikon(ik, 14) : ""}<span>${esc(teks)}</span></span>`;
const pilJenis = (s) => pil("tag", kapital(s), warna(s));
const tgl = (s) => esc(tanggal(s));

/* ---------- nama dan tautan entitas ---------- */
const labelTopik = (id) => (t("reg.topik." + id) !== "reg.topik." + id ? t("reg.topik." + id) : t("pj.tek." + id) !== "pj.tek." + id ? t("pj.tek." + id) : id);
const lead = (ik, img = "", kelas = "") => `<span class="sy-lead ${kelas}">${ikon(ik, 22)}${img ? `<img src="${esc(img)}" alt="" width="44" height="44" loading="lazy" decoding="async" data-galat="hapus">` : ""}</span>`;
function entitas(jenis, ref) {
  if (jenis === "organisasi") { const o = ORG.get(ref); return { nama: o?.nama || ref, href: "/o/" + encodeURIComponent(ref), lead: lead("gedung", o ? logoOrg(o.id, o.nama, o.logo)[0] : "") }; }
  if (jenis === "proyek") { const p = PROY.get(ref); return { nama: p ? namaProyek(p) : ref, href: "/p/" + encodeURIComponent(ref) }; }
  return { nama: REG.get(ref)?.judul || ref, href: "/regulasi?id=" + encodeURIComponent(ref) };
}
const sebutan = (jenis, ref) => { const e = entitas(jenis, ref); return `<a href="${esc(e.href)}">${esc(e.nama)}</a>`; };

/* ---------- komponen kecil ---------- */
const kosong = (ik, kunci, href, label, param) => `<div class="sy-kosong"><span class="sy-kosong-ik">${ikon(ik, 28)}</span><p>${esc(t(kunci, param))}</p>${href ? `<a class="jm-tbl" href="${esc(href)}">${ikon("panah-kanan", 16)}<span>${esc(t(label))}</span></a>` : ""}</div>`;
const tabHtml = (id, daftar, aktif, ikonDari, hitung) => `<div class="sy-seg" role="tablist" aria-label="${esc(t("sy2.t.label"))}">${daftar.map((k) => {
  const n = hitung(k);
  return `<button type="button" role="tab" id="${id}-${k}" data-tab="${k}" aria-selected="${k === aktif}"${k === aktif ? "" : ' tabindex="-1"'}>${ikon(ikonDari[k], 16)}<span>${esc(t(`sy2.t.${k}`))}</span><b class="sy-n">${esc(angka(n))}</b></button>`;
}).join("")}</div>`;
const potong = (a, hal) => a.slice((hal - 1) * PER, hal * PER);
const pag = (a, hal) => paginasiHtml({ hal, total: a.length, per: PER });
const lihatSemua = (href) => `<a class="jm-tbl jm-tbl-kecil" href="${esc(href)}">${ikon("panah-kanan", 16)}<span>${esc(t("sy2.lihat_semua"))}</span></a>`;

/* ---------- seksi: untuk saya ---------- */
const kartu = (kepalaHtml, judul, href, meta, kaki = "") => `<article class="sy-k"><div class="sy-k-atas">${kepalaHtml}</div><h3><${href ? `a href="${esc(href)}"${/^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ""}` : "span"}>${esc(judul)}</${href ? "a" : "span"}></h3>${meta ? `<div class="sy-k-meta">${meta}</div>` : ""}${kaki ? `<div class="sy-k-kaki">${kaki}</div>` : ""}</article>`;
const cocokKaki = (...bagian) => { const b = bagian.filter(Boolean); return b.length ? `<span class="sy-cocok">${ikon("centang", 14)}<b>${esc(t("sy2.cocok"))}</b>${b.join("")}</span>` : ""; };
function kartuUntuk(tab, r) {
  if (tab === "pendanaan") {
    const x = r.x, u = aman(x.url) || aman((x.sumber || [])[0]?.url);
    return kartu(`${lead("kartu", logoOrg(x.lembaga_id, x.pemberi)[0])}${pilJenis(x.jenis || "")}`, x.nama, u, `<small>${esc(x.pemberi || "")}</small>${(x.sasaran || []).slice(0, 3).map((s) => pil("orang", kapital(s), warna(s))).join("")}`,
      cocokKaki(...r.sasaran.map((s) => pil("orang", kapital(s), warna(s))), ...r.sektor.map(pilTek)));
  }
  if (tab === "kerja") {
    const x = r.x, u = aman(x.tautan);
    return kartu(`${lead("koper", logoOrg(x.organisasi_id, x.organisasi_nama)[0])}${pilTek(x.teknologi)}`, x.judul, u, `<small>${esc(x.organisasi_nama || "")}</small>${x.lokasi ? pil("lokasi", x.lokasi, warna(x.lokasi)) : ""}${x.jenjang ? pil("tingkat", kapital(x.jenjang), warna(x.jenjang)) : ""}${x.batas ? pil("jam", t("sy2.tenggat", { tgl: tanggal(x.batas) }), 2) : ""}`,
      cocokKaki(r.tek ? pil("topik", t("sy2.cocok.tek"), 0) : "", r.prov ? pil("lokasi", t("sy2.cocok.prov"), 1) : ""));
  }
  if (tab === "acara") {
    const x = r.x;
    return kartu(`<span class="sy-tglbox">${ikon("kalender", 16)}<b>${tgl(x.tanggal)}</b></span>${pilJenis(x.jenis || "")}`, x.judul, "/kalender#acara-" + encodeURIComponent(x.id), `<small>${esc(x.mitra || "")}</small>`, cocokKaki(r.diikuti ? pil("bintang", t("sy2.cocok.ikuti"), 3) : ""));
  }
  if (tab === "diskusi") {
    const x = r, sisa = x.tenggat ? Math.ceil((Date.parse(String(x.tenggat).slice(0, 10)) - Date.parse(hariIni())) / 86400000) : null;
    return kartu(`${lead("palu")}${sisa == null ? pil("jam", t("sy2.tanpa_tenggat"), 4) : pil("jam", t("sy2.sisa", { n: angka(sisa) }), sisa <= 7 ? 5 : 2)}`, x.judul, "/regulasi?kd=" + encodeURIComponent(x.id) + "#konsultasi",
      `<small>${esc(x.instansi || "")}</small>${pil("teks", t("sy2.komentar", { n: angka(x.n_komentar + x.n_usulan) }), 1)}${pil("orang", t("sy2.peserta", { n: angka(x.n_peserta) }), 0)}`, cocokKaki(x.diikuti ? pil("bintang", t("sy2.cocok.ikuti"), 3) : ""));
  }
  const x = r.x, kap = x.kapasitas?.[0], st = x.status?.[0]?.nilai;
  return kartu(`<span class="sy-lead">${ikonTek(x.teknologi)}</span>${pilTek(x.teknologi)}`, namaProyek(x), "/p/" + encodeURIComponent(x.id), `${x.lokasi?.provinsi ? pil("lokasi", x.lokasi.provinsi, warna(x.lokasi.provinsi)) : ""}${kap?.nilai ? pil("petir", `${angka(kap.nilai)} ${kap.satuan || ""}`.trim(), 2) : ""}${st ? pil("status", kapital(st), warna(st)) : ""}`,
    cocokKaki(r.prov ? pil("lokasi", t("sy2.cocok.provikut"), 1) : "", r.tek ? pil("topik", t("sy2.cocok.tek"), 0) : ""));
}
function seksiUntuk() {
  const tab = S.tab.syUntuk, a = D.untuk[tab], hal = Math.min(S.hal.syUntuk, Math.max(1, Math.ceil(a.length / PER)));
  const jelajah = { pendanaan: "/direktori?tampil=pendanaan", kerja: "/kerja", acara: "/kalender", diskusi: "/regulasi#konsultasi", proyek: "/proyek" }[tab];
  const rusak = tab === "kerja" ? S.gagal.kerja : tab === "diskusi" ? S.gagal.kons : null;
  const isi = tabHtml("syUntuk", UNTUK, tab, IK_UNTUK, (k) => D.untuk[k].length)
    + (rusak ? galatHtml(rusak) : a.length ? `<div class="sy-kisi">${potong(a, hal).map((r) => kartuUntuk(tab, r)).join("")}</div>${pag(a, hal)}` : kosong(IK_UNTUK[tab], "sy2.k." + tab, tab === "pendanaan" || tab === "kerja" ? "/profil-saya" : jelajah, tab === "pendanaan" || tab === "kerja" ? "sy2.lengkapi" : "sy2.jelajah"));
  return exHtml({ id: "syUntuk", ikon: "mahkota", topik: t("sy2.untuk.topik"), judulHtml: hl("sy2.untuk.judul", angka(a.length), { tab: t("sy2.t." + tab).toLowerCase() }), subHtml: esc(t("sy2.untuk.sub")), aksiHtml: lihatSemua(jelajah), isiHtml: isi });
}

/* ---------- seksi: pencocokan bisnis (F65-209; rumus /inti/cocok_rumus.js, Hipotesis) ---------- */
const IK_COCOK = { pembiaya: "kartu", epc: "pabrik", pemasok: "rantai", pengembang: "proyek" };
function seksiCocok() {
  const org = ORG.get(S.p.organisasi_id), tab = S.tab.syCocok, a = D.cocok?.[tab] || [], hal = Math.min(S.hal.syCocok, Math.max(1, Math.ceil(a.length / PER)));
  const baris = (r) => kartu(`${lead("gedung", logoOrg(r.o.id, r.o.nama, r.o.logo)[0])}<span class="sy-pil sy-w0"><b>${esc(angka(r.skor))}</b><span>${esc(t("cc.dari100"))}</span></span>`, r.o.nama, "/o/" + encodeURIComponent(r.o.id),
    r.o.kategori?.label ? pil("gedung", r.o.kategori.label, warna(r.o.kategori.kode)) : "",
    cocokKaki(...r.sama.tek.map(pilTek), ...r.sama.prov.slice(0, 2).map((x) => pil("lokasi", x, 1)), pil("tabel", t("cc.terhitung", { n: angka(r.terhitung) }), 4)));
  const isi = !org ? kosong("gedung", "cc.k.tanpa_org", "/profil-saya", "sy2.lengkapi")
    : !D.cocok ? kosong("topik", "cc.k.tanpa_tek", "/portal", "cc.ke_portal")
    : tabHtml("syCocok", PERAN_COCOK, tab, IK_COCOK, (k) => D.cocok[k].length)
      + (a.length ? `<div class="sy-kisi">${potong(a, hal).map(baris).join("")}</div>${pag(a, hal)}` : kosong(IK_COCOK[tab], "cc.k.kosong"))
      + `<p class="sy-cc-ket">${esc(t("cc.bobot"))}</p><p class="sy-cc-ket">${esc(t("cc.kenal_ket"))} <button type="button" class="sy-cc-taut" data-cc="kenal">${esc(t("cc.kenal"))}</button></p>`;
  return exHtml({ id: "syCocok", ikon: "sambung", topik: t("cc.ey"), judulHtml: org && D.cocok ? hl("cc.j", angka(a.length), { peran: tab === "epc" ? t("sy2.t.epc") : t("sy2.t." + tab).toLowerCase(), org: org.nama }) : esc(t("cc.j0")),
    subHtml: esc(t("cc.sub")) + ` <span class="jm-pil jm-pil-warn">${esc(t("cc.hip"))}</span>`, isiHtml: isi });
}

/* ---------- seksi: status keanggotaan (butir 61): iuran, KTA, sertifikat, acara dari API yang sudah ada ---------- */
const NADA_ANG = { lunas: "ok", perlu: "warn", menunggu: "warn" };
function kartuAnggota(ik, kunci, { utama, sub = "", nada = "", href, aksi, ekstraHtml = () => "" }) {
  return `<li class="sy-ang-k${nada ? " sy-ang-" + esc(nada) : ""}"><span class="sy-ang-ik">${ikon(ik, 22)}</span><div class="sy-ang-tx"><small>${esc(t(kunci))}</small><b>${esc(utama)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}${ekstraHtml()}</div>
    <a class="jm-tbl jm-tbl-kecil" href="${esc(href)}">${ikon("panah-kanan", 16)}<span>${esc(t(aksi))}</span></a></li>`;
}
// ponytail: dipanggil dengan tiga kehadiran terbaru saja; sisanya ada di halaman tiap acara. Beri halaman riwayat bila anggota meminta daftar utuh.
const hadirHtml = (daftar) => daftar.length ? `<ul class="sy-ang-hadir">${daftar.map((h) => `<li><a href="/event/${esc(encodeURIComponent(h.slug))}">${esc(h.judul)}</a><span>${ikon("centang", 14)}${esc(t("ev.tk.hadir", { waktu: `${tanggal(tanggalDariUnix(h.hadir_pada))} ${jam(h.hadir_pada)}` }))}</span>${h.sertifikat ? `<a href="${esc(h.sertifikat)}" target="_blank" rel="noopener">${ikon("perisai", 14)}${esc(t("ev.tk.sertifikat"))}</a>` : ""}</li>`).join("")}</ul>` : "";
function seksiAnggota() {
  const A = C.ringkasAnggota({ ...S.ang, kalender: S.kal, hariIni: hariIni() }), k = [];
  // Status KTA dan tagihan terbuka sudah ada di blok "Yang menunggu Anda" di puncak; tidak diulang di sini.
  if (A.iuran && !("tahun" in A.iuran)) { const x = A.iuran; k.push(kartuAnggota("kalender", "sy3.iuran", { utama: t("sy3.iuran." + x.st), nada: NADA_ANG[x.st],
    sub: x.st === "lunas" && x.lunasPada ? t("sy3.iuran.lunas_s", { tgl: tanggal(tanggalDariUnix(x.lunasPada)) }) : (x.st === "perlu" || x.st === "belum") && x.tarif ? t("sy3.iuran.tarif_s", { tarif: rupiah(x.tarif) }) : x.st === "menunggu" ? t("sy3.iuran.menunggu_s") : x.st === "tanpa" ? t("sy3.iuran.tanpa_s") : "", href: "/kta#kta-iuran", aksi: "sy3.iuran.buka" })); }
  if (A.sertifikat) { const x = A.sertifikat; k.push(kartuAnggota("lencana", "sy3.sert", { utama: x.url ? t("sy3.sert.terbit") : t("sy3.sert.modul", { n: angka(x.lulus), m: angka(x.wajib) }), nada: x.url ? "ok" : "",
    sub: t(x.url ? "sy3.sert.terbit_s" : "sy3.sert.modul_s"), href: x.url || "/akademi", aksi: x.url ? "sy3.sert.buka" : "sy3.sert.lanjut" })); }
  if (A.acara) { const x = A.acara, b = x.berikut; k.push(kartuAnggota("kalender-bintang", "sy3.acara", { utama: x.n ? t("sy3.acara.n", { n: angka(x.n) }) : t("sy3.acara.nol"),
    sub: b ? t("sy3.acara.berikut_s", { judul: b.judul, tgl: tanggal(b.tanggal) }) : x.n ? t("sy3.acara.lalu_s", { n: angka(x.lalu) }) : t("sy3.acara.nol_s"), href: b ? "/event/" + encodeURIComponent(b.slug) : "/kalender", aksi: b ? "sy3.acara.buka" : "sy3.acara.kalender",
    ekstraHtml: () => hadirHtml(x.hadir.slice(0, 3)) })); }
  if (!k.length) return "";
  return exHtml({ id: "syAnggota", ikon: "kartu", topik: t("sy3.topik"), judulHtml: esc(t("sy3.judul")), subHtml: esc(t("sy3.sub")), isiHtml: `<ul class="sy-ang">${k.join("")}</ul>` });
}

/* ---------- seksi: koreksi saya (status usulan dan catatan putusan) ---------- */
const entitasKoreksiHtml = (r) => (["organisasi", "proyek", "regulasi"].includes(r.entitas) ? sebutan(r.entitas, r.entitas_id) : esc(r.entitas_id));
function seksiKoreksi() {
  const a = S.koreksi;
  if (S.gagal.koreksi) return exHtml({ id: "syKoreksi", ikon: "ubah", topik: t("kor.saya.topik"), judulHtml: esc(t("kor.saya.judul")), isiHtml: galatHtml(S.gagal.koreksi) });
  if (!a.length) return "";
  const hal = Math.min(S.hal.syKoreksi, Math.ceil(a.length / PER));
  const baris = (r) => kartu(`${lead("ubah")}${pil("status", t("kor.s." + r.status), r.status === "setuju" ? 2 : r.status === "tolak" ? 5 : 4)}`, t("kor.saya.usulan", { kolom: labelKolom(r.kolom), nilai: r.nilai_usulan }), r.dokumen_nama ? `/api/koreksi/${encodeURIComponent(r.id)}/dokumen` : "",
    `<small>${entitasKoreksiHtml(r)}</small><small>${esc(tanggal(tanggalDariUnix(r.dibuat_pada)))}</small>${r.catatan_admin ? `<small>${esc(t("kor.saya.catatan"))}: ${esc(r.catatan_admin)}</small>` : ""}`);
  const isiHtml = '<div class="sy-kisi">' + potong(a, hal).map((r) => baris(r)).join("") + "</div>" + pag(a, hal);
  return exHtml({ id: "syKoreksi", ikon: "ubah", topik: t("kor.saya.topik"), judulHtml: esc(t("kor.saya.judul")), subHtml: esc(t("kor.saya.sub")), isiHtml });
}

/* ---------- seksi: saran ikuti ---------- */
function seksiSaran() {
  const org = D.saranOrg.map((r) => `<li class="sy-ent">${lead("gedung", logoOrg(r.x.id, r.x.nama, r.x.logo)[0])}<span class="sy-ent-nama"><a href="/o/${encodeURIComponent(r.x.id)}">${esc(r.x.nama)}</a><span class="sy-meta">${r.x.kategori?.label ? pil("gedung", r.x.kategori.label, warna(r.x.kategori.kode)) : ""}${r.bersama.slice(0, 2).map(pilTek).join("")}</span></span>${tombolIkuti({ jenis: "organisasi", id: r.x.id, nama: r.x.nama })}</li>`).join("");
  const tpk = D.saranTopik.map((id) => `<li class="sy-ent"><span class="sy-lead">${ikonTek(C.SEKTOR_TOPIK[id] || id)}</span><span class="sy-ent-nama"><a href="${esc(rumahTopik(id))}">${esc(labelTopik(id))}</a><span class="sy-meta">${pilTek(C.SEKTOR_TOPIK[id] || id)}</span></span>${tombolIkuti({ jenis: "topik", id, nama: labelTopik(id) })}</li>`).join("");
  const isi = org || tpk
    ? `<div class="sy-dua">${org ? `<div><h3 class="sy-sub">${ikon("gedung", 18)}<span>${esc(t("sy2.saran.org"))}</span></h3><ul class="sy-daftar">${org}</ul></div>` : ""}${tpk ? `<div><h3 class="sy-sub">${ikon("topik", 18)}<span>${esc(t("sy2.saran.topik"))}</span></h3><ul class="sy-daftar">${tpk}</ul></div>` : ""}</div>`
    : kosong("orang", "sy2.saran.kosong", "/profil-saya", "sy2.lengkapi");
  if (S.gagal.ikut) return exHtml({ id: "sySaran", ikon: "tambah", topik: t("sy2.saran.topik_ey"), judulHtml: esc(t("sy2.saran.gagal")), isiHtml: galatHtml(S.gagal.ikut) });
  return exHtml({ id: "sySaran", ikon: "tambah", topik: t("sy2.saran.topik_ey"), judulHtml: hl("sy2.saran.judul", angka(D.saranOrg.length + D.saranTopik.length)), subHtml: esc(t("sy2.saran.sub")), isiHtml: isi });
}

/* ---------- satu daftar periksa: tiga langkah awal + kelengkapan profil (hilang bila semuanya selesai) ---------- */
function seksiLangkah() {
  const awal = C.langkahAwal({ kta: S.ang?.kta, ikut: S.gagal.ikut ? null : S.ikut, event: S.ang?.event }) || [];
  const semua = [...awal.map(([k, ok, href]) => ["sy4." + k, ok, href, "panah-kanan"]), ...(S.gagal.profil ? [] : C.kelengkapan(S.p).map(([k, ok]) => ["sy2.lk." + k, ok, "/profil-saya", IK_CEK[k]]))];
  const n = semua.filter((x) => x[1]).length;
  if (n === semua.length) return "";
  return exHtml({ id: "syLangkah", ikon: "centang", topik: t("sy4.topik"), judulHtml: hl("sy4.judul", angka(n), { m: angka(semua.length) }), subHtml: esc(t("sy4.sub")),
    isiHtml: `<ul class="sy-cek">${semua.map(([kunci, ok, href, ik]) => `<li><a class="sy-cek-b${ok ? " ok" : ""}" href="${esc(href)}">${ikon(ok ? "centang" : ik, 14)}<span>${esc(t(kunci))}</span>${ok ? `<span class="sr">${esc(t("sy4.selesai"))}</span>` : ""}</a></li>`).join("")}</ul>` });
}

/* ---------- kepala ---------- */
function gambarKepala() {
  const p = S.p, org = ORG.get(p.organisasi_id), e = org ? entitas("organisasi", org.id) : null;
  kepala.innerHTML = `<p class="jm-kh-lead">${esc(t("sy2.sapa", { nama: saya.nama || p.nama || "" }))}</p>
    <div class="sy-ident">${pil("perisai", t("peran." + saya.peran), 0)}${org ? `<a class="sy-org" href="${esc(e.href)}">${e.lead}<span>${esc(org.nama)}</span></a>` : `<a class="sy-org sy-org-0" href="/profil-saya">${ikon("gedung", 18)}<span>${esc(t("sy2.org_belum"))}</span></a>`}</div>
    ${S.gagal.profil ? galatHtml(S.gagal.profil) : ""}`;
}

/* ---------- turunan data (murni dari state) ---------- */
function hitung() {
  const ikutSet = new Set(S.ikut.map((x) => x.jenis + "|" + x.ref)), per = (j) => S.ikut.filter((x) => x.jenis === j).map((x) => x.ref);
  const org = ORG.get(S.p.organisasi_id), topikIkut = per("topik"), provKode = per("provinsi");
  const sektor = C.sektorPengguna({ org, profil: S.p, topikIkut });
  D.provNama = new Map(S.prov.map((p) => [p.kode, p.nama]));
  const kons = S.kons.map((k) => ({ ...k, n_komentar: k.n_komentar || 0, n_usulan: k.n_usulan || 0, n_peserta: k.n_peserta || 0 }));
  D.untuk = {
    pendanaan: C.cocokSkema(S.skema, { org, profil: S.p, topikIkut }), kerja: C.cocokKerja(S.kerja, { kodeProv: S.p.kode_prov, sektor }),
    acara: C.acaraTerdekat(S.kal, hariIni(), per("organisasi")), diskusi: C.diskusiTerbuka(kons, hariIni()),
    proyek: C.proyekBaru(S.proyek, { provNama: provKode.map((k) => D.provNama.get(k)).filter(Boolean), teknologi: topikIkut.map((i) => C.SEKTOR_TOPIK[i] || i) }),
  };
  D.saranOrg = C.saranOrganisasi(S.org, org, ikutSet);
  /* pencocokan bisnis: hanya bila organisasi akun punya kepakaran teknologi; indeks proyek dihitung sekali */
  S.ix ||= indeksProyek(S.proyek, S.org);
  const pasangan = org ? Object.fromEntries(PERAN_COCOK.map((k) => [k, cocokUntuk(org, S.org, k, { ix: S.ix, pabrikan: S.pabrikan })])) : null;
  D.cocok = pasangan && PERAN_COCOK.some((k) => pasangan[k].length) ? pasangan : null;
  D.saranTopik = C.saranTopik(sektor, S.topik.map((x) => x.id), ikutSet);
  // tab awal = yang pertama ada isinya, bukan selalu Pendanaan yang kosong
  S.tab.syUntuk ??= UNTUK.find((k) => D.untuk[k].length) || UNTUK[0];
  S.tab.syCocok ??= PERAN_COCOK.find((k) => D.cocok?.[k].length) || PERAN_COCOK[0];
}

function gambar() {
  hitung();
  gambarKepala();
  $("sySaya").innerHTML = seksiLangkah() + seksiAnggota() + seksiKoreksi() + seksiSurelHtml(S.surel);
  $("sySaranWadah").innerHTML = seksiSaran();
  $("syPeluang").innerHTML = seksiUntuk() + seksiCocok();
  pasangIkuti(akar);
}
const ulang = (id) => {
  const fn = { syUntuk: seksiUntuk, syCocok: seksiCocok, syKoreksi: seksiKoreksi }[id], el = document.getElementById(id);
  if (!fn || !el) return;
  el.outerHTML = fn();
  pasangIkuti(document.getElementById(id));
};

async function ambil(jalur) { try { return await api(jalur); } catch { return null; } }
/* Gagal memuat bukan berarti kosong: kodenya dicatat supaya bagian itu menampilkan galat. Fitur yang belum aktif tetap dianggap kosong. */
async function catat(kunci, jalur) {
  try { const d = await api(jalur); delete S.gagal[kunci]; return d; } catch (e) { if (e.kode === "fitur_belum_aktif") delete S.gagal[kunci]; else S.gagal[kunci] = e.kode || "umum"; return null; }
}
async function muat() {
  const [p, ik, kj, ks, org, sk, kal, pj, wl, tp, reg, sr] = await Promise.all([
    catat("profil", "/api/profil/saya"), catat("ikut", "/api/ikuti"), catat("kerja", "/api/kerja"), catat("kons", "/api/konsultasi"),
    muatJson("organisasi?ringkas"), muatJson("pendanaan"), muatJson("kalender"), muatJson("proyek"), muatJson("meti-wilayah"), muatJson("topik/indeks"), muatJson("regulasi"), ambil("/api/surel/saya")]);
  S.pabrikan = new Set(((await muatJson("tkdn_produk"))?.baris || []).map((x) => x.pabrikan_org_id).filter(Boolean)); // pabrikan bersertifikat TKDN = pemasok
  /* status keanggotaan: empat API yang sudah ada, paralel; gagal atau belum aktif = undefined (kartunya tidak tampil) */
  const [kt, iu, ak, ev, tg] = await Promise.all([api("/api/kta/saya").then((d) => d.kta, () => undefined), ambil("/api/iuran"), ambil("/api/akademi/nilai"), ambil("/api/event"),
    api("/api/iuran-tagihan").then((d) => d.tagihan, (e) => (e.kode === "fitur_belum_aktif" ? [] : null))]);
  S.ang = { kta: kt, iuran: iu, tagihan: tg, akademi: ak, event: ev };
  S.surel = sr?.baris ?? null; // null = fitur belum aktif: seksi tidak tampil
  S.p = p || {}; S.ikut = ik?.baris || []; S.kerja = kj?.baris || []; S.kons = ks?.baris || [];
  S.org = org?.baris || []; S.skema = sk?.pendanaan || []; S.kal = Array.isArray(kal) ? kal : kal?.baris || []; S.proyek = pj?.baris || [];
  S.prov = wl?.provinsi || []; S.topik = tp?.topik || []; S.reg = reg?.baris || [];
  S.koreksi = (await catat("koreksi", "/api/koreksi/saya"))?.baris || [];
  ORG = new Map(S.org.map((o) => [o.id, o])); PROY = new Map(S.proyek.map((x) => [x.id, x])); REG = new Map(S.reg.map((x) => [x.id, x]));
  gambar();
}
async function segarkanIkuti() {
  const ik = await catat("ikut", "/api/ikuti");
  if (ik) S.ikut = ik.baris;
  gambar();
}

const cobaLagi = () => { $("sySaya").innerHTML = hantuHtml(4); muat(); };
kepala.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=ulang]")) cobaLagi(); });
/* Modul lain di dalam #isi (Diikuti, Perkenalan, Pendana) menangani tombolnya sendiri; hanya bagian milik berkas ini yang ditanggapi. */
const milikSini = (el) => el.closest(".jm-ex")?.id in S.hal || !!el.closest("#sySaya, #sySaranWadah");
akar.addEventListener("click", (e) => {
  if (e.target.closest("[data-surel=buka]")) { bukaMintaSurel(); return; }
  if (e.target.closest("[data-cc=kenal]")) { document.getElementById("psFab")?.click(); return; } // perkenalan hanya lewat pesan ke sekretariat
  if (!milikSini(e.target)) return;
  if (e.target.closest("[data-aksi=ulang]")) return cobaLagi();
  const sek = e.target.closest(".jm-ex")?.id;
  const tab = e.target.closest("[data-tab]");
  if (tab && sek) {
    tab.parentElement.querySelectorAll("[data-tab]").forEach((b) => { b.setAttribute("aria-selected", String(b === tab)); b.tabIndex = b === tab ? 0 : -1; });
    S.tab[sek] = tab.dataset.tab; S.hal[sek] = 1;
    nanti(() => ulang(sek));
    return;
  }
  const h = e.target.closest("[data-hal]");
  if (h && sek && !h.disabled) {
    sorotHalaman(h, +h.dataset.hal);
    S.hal[sek] = +h.dataset.hal;
    nanti(() => ulang(sek));
  }
});
akar.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const b = e.target.closest?.("[data-tab]");
  if (!b || !milikSini(b)) return;
  const semua = [...b.parentElement.querySelectorAll("[data-tab]")], i = semua.indexOf(b);
  semua[(i + (e.key === "ArrowRight" ? 1 : -1) + semua.length) % semua.length].focus();
});
document.addEventListener("jm:surel", async () => { const sr = await ambil("/api/surel/saya"); S.surel = sr?.baris ?? null; nanti(gambar); });
document.addEventListener("jm:ikuti", () => nanti(segarkanIkuti));
document.addEventListener("jm:bahasa", () => { if (S.org.length) gambar(); });

pasangBerandaPeran($("syTunggu"), saya).catch(() => {});
const siap = muat();
tabHalaman("syTab", { label: "sy2.judul", tab: [
  { k: "saya", ikon: "mahkota", teks: "sy5.saya", panel: "syp-saya", muat: async () => {} },
  { k: "diikuti", ikon: "lonceng", teks: "sy5.diikuti", panel: "syp-ikuti", muat: pasangSekali("/diikuti.js", "syIkutiWadah", saya) },
  { k: "peluang", ikon: "sambung", teks: "sy5.peluang", panel: "syp-peluang", cocok: (h) => h === "#peluang" || h === "#syPendana", muat: () => siap },
] });
await siap;
/* Pengingat iuran: di atas blok, tidak ikut digambar ulang. */
$("syTunggu").insertAdjacentHTML("beforebegin", '<div id="syIuranWadah"></div>');
import("/iuran_ingat.js").then((m) => m.pasangIngatIuran($("syIuranWadah"))).catch(() => {});
if (location.hash === "#syKoreksi") $("syKoreksi")?.scrollIntoView();
/* Ringkasan tujuh hari (B60), Perkenalan (G45-206), Pendana (G45-1004): wadah sendiri di tiap panel, tidak ikut digambar ulang. */
import("/saya_ringkas.js").then((m) => m.pasangRingkasSaya($("syMingguWadah"))).catch(() => {});
import("/perkenalan.js").then((m) => m.pasangPerkenalanSaya($("syPerkenalanWadah")));
import("/saya_pendana.js").then((m) => m.pasangPendanaSaya($("syPendanaWadah"))).then(() => { if (location.hash === "#syPendana") $("syPendana")?.scrollIntoView(); }).catch(() => {});
