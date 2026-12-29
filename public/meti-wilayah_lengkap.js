/* Halaman provinsi lengkap (RUANG-ACARA-WILAYAH.md R-11 sampai R-13; RANCANGAN-INDUK-100 butir 49, 53, 56): status SK dan lama menunggu,
   alur pembentukan, pengurus dan masa jabatan, program kerja, laporan kegiatan, isu daerah, dokumen, angka daerah, regulasi daerah, dan proyek.
   Sumber: /api/meti-wilayah/<kode>/lengkap (D1), /api/proker?unit=wilayah, dan /data/wilayah.json (angka, perda, proyek yang sudah ada).
   Bagian yang belum ada datanya menjelaskan cara mengisinya. Tidak ada kontak orang di sini.
   INP: nomor halaman tersorot seketika; isi tabel menyusul (tabel() dan pasangLokal()). */
import { tombolDrafHtml } from "/berita_draf.js";
import { t, angka } from "/i18n.js";
import { api, esc, ikon, hantuHtml, galatHtml } from "/inti/umum.js";
import { exHtml, sumberHtml } from "/inti/komponen.js";
import { navLokal, pasangLokal } from "/inti/paginasi.js";
import { batangHtml } from "/inti/borang.js";
import { siapHtml } from "/inti/siap.js";
import { tabel, muatTeks } from "/info_kerangka.js";
import { tgl } from "/meti-wilayah.js";

export const ALUR = ["diajukan", "syarat_lengkap", "ditinjau", "sk_terbit", "pelantikan", "berdiri"];
export const SYARAT = ["anggota", "cakupan", "ketua", "sekretaris", "bendahara"];
const PER = 10, PER_LAPORAN = 4;
const seksi = (o) => exHtml({ tingkat: "h2", ...o });
const pil = (kelas, ik, teks) => `<span class="jm-pil${kelas ? " " + esc(kelas) : ""}">${ikon(ik, 12)}${esc(teks)}</span>`;
// isiHtml: fungsi yang menyusun isi sel dari esc() dan pil()
const dlHtml = (baris) => `<dl class="mw-dl">${baris.map(([k, isiHtml]) => `<div><dt>${esc(k)}</dt><dd>${isiHtml()}</dd></div>`).join("")}</dl>`;
const aman = (u) => (/^https:\/\//i.test(u || "") ? u : "");
const tautSumberHtml = (url, teks) => (aman(url) ? `<a href="${esc(aman(url))}" target="_blank" rel="noopener noreferrer">${esc(teks)}</a>` : esc(teks));
/* Keadaan kosong: apa yang belum ada, siapa yang mengisi, dan di mana. kelola = tautan ke halaman kelola bila akun berhak. */
const kosong = (ik, kunci, w, boleh, tab = "laporan") => `<div class="mw-kosong-st">${ikon(ik, 28)}<p>${esc(t(kunci))}</p>${boleh?.kelola ? `<a class="jm-tbl jm-tbl-utama jm-cetak-sembunyi" href="/meti-wilayah/${esc(w.kode)}/kelola?tab=${esc(tab)}">${ikon("ubah", 16)}<span>${esc(t("mwl.isi"))}</span></a>` : ""}</div>`;

/** Alur pembentukan bertahap. kurang = langkah yang belum tercatat walau wilayahnya sudah berdiri. kini = tahap yang sedang berjalan (null = belum mulai); jumlah = { tahap: n provinsi }. */
export function alurHtml(kini = null, jumlah = null, kurang = "") {
  const i = ALUR.indexOf(kini), tuntas = kini === "berdiri";
  return `<ol class="mw-alur">${ALUR.map((s, n) => {
    const lewat = i >= 0 && s !== kurang && (n < i || tuntas), ini = n === i && !tuntas;
    return `<li class="${lewat ? "selesai" : ini ? "kini" : ""}"${ini ? ' aria-current="step"' : ""}><span class="mw-dot" aria-hidden="true">${lewat ? ikon("centang", 14) : esc(n + 1)}</span><div><b>${esc(t("mwl.alur." + s))}</b><p>${esc(t("mwl.alur_d." + s))}</p>${jumlah?.[s] ? `<small class="mw-alur-n">${esc(t("mwl.alur_n", { n: angka(jumlah[s]) }))}</small>` : ""}${lewat ? `<span class="sr">${esc(t("mwl.alur_lewat"))}</span>` : ""}</div></li>`;
  }).join("")}</ol>`;
}
export const syaratHtml = () => `<ul class="mw-syarat">${SYARAT.map((s) => `<li>${ikon("centang", 14)}<span>${esc(t("mwl.syarat." + s))}</span></li>`).join("")}</ul>`;

/* ---------- status dan SK (butir 53) ---------- */
export function skHtml(w, sk, tahap) {
  const kos = `<span class="mw-kos">${esc(t("mw.belum_ada"))}</span>`;
  const st = sk?.status ?? (w.sk_nomor ? "terbit" : w.status === "belum" ? "belum" : "menunggu");
  const pilSk = { terbit: pil("jm-pil-ok", "centang", t("mwl.sk.terbit")), menunggu: pil("jm-pil-warn", "jam", t("mwl.sk.menunggu")), belum: pil("mw-pil-nol", "info", t("mwl.sk.belum")) }[st];
  const lama = st !== "menunggu" ? "" : sk?.menunggu_hari == null ? t("mwl.sk.lama_tak_tercatat") : t("mwl.sk.lama", { n: angka(sk.menunggu_hari), tanggal: tgl(sk.menunggu_sejak) });
  const nomor = sk?.nomor ?? w.sk_nomor, tanggal = sk?.tanggal ?? w.sk_tanggal;
  const baris = [
    [t("mwl.sk.status"), () => pilSk],
    ...(lama ? [[t("mwl.sk.lama_j"), () => esc(lama)]] : []),
    [t("mw.sk_nomor"), () => nomor ? esc(nomor) : `<span class="mw-kos">${esc(t(st === "menunggu" ? "mwl.sk.belum_terbit" : "mw.belum_ada"))}</span>`],
    [t("mw.sk_tanggal"), () => tanggal ? esc(tgl(tanggal)) : kos],
    [t("mw.tgl_pelantikan"), () => w.tgl_pelantikan ? esc(tgl(w.tgl_pelantikan)) : kos],
    [t("mw.masa_bakti"), () => w.masa_bakti ? esc(w.masa_bakti) : kos],
    [t("mw.status_per"), () => w.sumber ? esc(t("mw.sumber", { tanggal: w.status_per ? tgl(w.status_per) : "-", sumber: w.sumber })) : kos],
  ];
  const kini = w.status === "berdiri" ? "berdiri" : tahap ?? (sk?.tahap && ALUR.includes(sk.tahap) ? sk.tahap : null);
  return seksi({ id: "sk", ikon: "regulasi", topik: t("mw.ey.sk"), judulHtml: esc(t("mw.sk")),
    isiHtml: `${dlHtml(baris)}<h3>${esc(t("mwl.alur_j"))}</h3>${alurHtml(kini, null, st === "terbit" ? "" : "sk_terbit")}${kini === "berdiri" ? "" : `<h3>${esc(t("mwl.syarat_j"))}</h3>${syaratHtml()}`}`,
    kakiHtml: sumberHtml(esc(t("mwl.sk.kaki"))) });
}

/* ---------- rangka: wadah tiap bagian, diisi isiLengkap() ---------- */
const wadah = (id, ik, topik, judul, n = 3, aksi = "") => seksi({ id, ikon: ik, topik: t(topik), judulHtml: esc(t(judul)), aksiHtml: aksi, isiHtml: `<div id="${esc(id)}-isi" aria-live="polite">${hantuHtml(n)}</div>` });
export const rangka = {
  masa: () => `<div id="masa-isi" aria-live="polite">${hantuHtml(2)}</div>`,
  proker: () => wadah("proker", "sasaran", "mwl.ey.proker", "mwl.proker"),
  laporan: () => `<div id="laporan-isi" aria-live="polite">${hantuHtml(2)}</div>`,
  isu: () => wadah("isu", "diskusi", "mwl.ey.isu", "mwl.isu", 2),
  dokumen: () => wadah("dokumen", "unduh", "mwl.ey.dokumen", "mwl.dokumen", 2),
  angka: () => wadah("angka", "grafik", "mwl.ey.angka", "mwl.angka"),
  regulasi: () => wadah("regulasi", "regulasi", "mwl.ey.regulasi", "mwl.regulasi"),
  daftarProyek: () => `<div id="daftar-proyek-isi" aria-live="polite">${hantuHtml(3)}</div>`,
};

/* ---------- isi ---------- */
const masaTeks = (j) => `${tgl(j.mulai)} ${t("mwl.sampai")} ${tgl(j.selesai)}`;
function isiMasa(el, w, L, per) {
  if (!L.pengurus.length) { el.innerHTML = kosong("orang", "mwl.kosong.pengurus", w, L.boleh); return; }
  el.innerHTML = `<h3>${esc(t("mwl.masa_j"))}</h3><div id="masa-tabel"></div><p class="jm-bantu">${esc(t("mwl.masa_bantu"))}</p>`;
  tabel(el.querySelector("#masa-tabel"), { baris: L.pengurus, per, satuan: "mwl.u.pengurus", label: t("mwl.masa_j"), kolom: [
    { k: "nama", label: t("mwl.k.nama"), v: (j) => j.nama, f: (j) => `<b>${esc(j.nama)}</b>` },
    { k: "jabatan", label: t("mwl.k.jabatan"), v: (j) => j.jabatan },
    { k: "bidang", label: t("mwl.k.bidang"), v: (j) => j.bidang || null, f: (j) => (j.bidang ? esc(j.bidang) : "-") },
    { k: "selesai", label: t("mwl.k.masa"), v: (j) => j.selesai, f: (j) => `${esc(masaTeks(j))}${j.berakhir ? " " + pil("jm-pil-bad", "peringatan", t("mwl.masa_habis")) : j.segera_berakhir ? " " + pil("jm-pil-warn", "jam", t("mwl.masa_segera")) : ""}` },
  ] });
}

function isiProker(el, w, d, per) {
  const baris = (d.baris || []).filter((r) => r.status !== "batal");
  if (!baris.length) { el.innerHTML = `<div class="mw-kosong-st">${ikon("sasaran", 28)}<p>${esc(t("mwl.kosong.proker"))}</p><a class="jm-tbl jm-cetak-sembunyi" href="/program-kerja">${ikon("panah-kanan", 16)}<span>${esc(t("mwl.proker_buka"))}</span></a></div>`; return; }
  el.innerHTML = `<div id="proker-tabel"></div><p class="jm-bantu">${esc(t("mwl.proker_bantu"))}</p>`;
  tabel(el.querySelector("#proker-tabel"), { baris, per, satuan: "mwl.u.program", label: t("mwl.proker"), kolom: [
    { k: "judul", label: t("mwl.k.program"), v: (r) => r.judul, f: (r) => `<b>${esc(r.judul)}</b>${r.target ? `<small class="mw-sub">${esc(r.target)}</small>` : ""}` },
    { k: "status", label: t("mw.status"), tengah: true, v: (r) => r.status, f: (r) => `<span class="jm-pil">${esc(t("upk.s." + r.status))}</span>` },
    { k: "kemajuan", label: t("mwl.k.kemajuan"), num: true, v: (r) => r.kemajuan ?? 0, f: (r) => `<span class="mw-maju">${batangHtml(r.kemajuan ?? 0)}<b>${esc(angka(r.kemajuan ?? 0))}%</b></span>` },
    { k: "mulai", label: t("mwl.k.waktu"), v: (r) => r.mulai || r.selesai || null, f: (r) => (r.mulai || r.selesai ? esc([r.mulai && tgl(r.mulai), r.selesai && tgl(r.selesai)].filter(Boolean).join(" " + t("mwl.sampai") + " ")) : "-") },
  ] });
}

const berkasUrl = (id) => `/api/meti-wilayah/laporan/berkas/${Number(id)}`;
function laporanHtml(l, pusat) {
  const foto = l.berkas.filter((b) => b.jenis === "foto"), dok = l.berkas.filter((b) => b.jenis === "dokumen");
  const butir = [["kalender", tgl(l.tanggal)], ["lokasi", l.tempat], l.hadir != null && ["orang", t("mwl.hadir", { n: angka(l.hadir) })]].filter(Boolean);
  return `<li class="mw-lap"${l.status === "disetujui" ? "" : ' data-menunggu="1"'}><h4>${esc(l.judul)}${l.status === "disetujui" ? "" : " " + pil("jm-pil-warn", "jam", t("mwl.lap.st." + l.status))}</h4>
    <p class="mw-lap-meta">${butir.map(([ik, v]) => `<span>${ikon(ik, 14)}${esc(v)}</span>`).join("")}</p>
    <p>${esc(l.ringkasan)}</p>${l.hasil ? `<p><b>${esc(t("mwl.lap.hasil"))}</b> ${esc(l.hasil)}</p>` : ""}${l.tindak_lanjut ? `<p><b>${esc(t("mwl.lap.tindak"))}</b> ${esc(l.tindak_lanjut)}</p>` : ""}
    ${foto.length ? `<ul class="mw-lap-foto">${foto.map((b, i) => `<li><a href="${esc(berkasUrl(b.id))}" target="_blank" rel="noopener"><img src="${esc(berkasUrl(b.id))}" alt="${esc(t("mwl.lap.foto_alt", { n: i + 1, judul: l.judul }))}" width="240" height="160" loading="lazy" decoding="async"></a></li>`).join("")}</ul>` : ""}
    ${dok.length ? `<p class="mw-lap-dok">${dok.map((b) => `<a class="jm-tbl jm-tbl-kecil" href="${esc(berkasUrl(b.id))}">${ikon("pdf", 14)}<span>${esc(b.nama)}</span></a>`).join("")}</p>` : ""}
    ${pusat && l.status === "disetujui" ? `<p class="jm-aksi jm-cetak-sembunyi">${tombolDrafHtml("wilayah_laporan", l.id)}</p>` : ""}</li>`;
}
function isiLaporan(el, w, L, per) {
  if (!L.laporan.length) { el.innerHTML = kosong("kalender", L.boleh.lapor ? "mwl.kosong.laporan_boleh" : "mwl.kosong.laporan", w, { kelola: L.boleh.kelola }); return; }
  el.innerHTML = `<h3>${esc(t("mwl.lap.j"))}</h3><ul class="mw-lap-daftar">${L.laporan.map((l) => laporanHtml(l, L.boleh.pusat)).join("")}</ul>` + navLokal({ total: L.laporan.length, per, satuan: "mwl.u.laporan" });
  [...el.querySelectorAll(".mw-lap")].forEach((li, i) => { li.hidden = i >= per; });
}

function isiIsu(el, w, L, per) {
  if (!L.isu.length) { el.innerHTML = kosong("diskusi", "mwl.kosong.isu", w, L.boleh); return; }
  const TAHAP = ["usulan", "audiensi", "dijawab", "selesai"];
  el.innerHTML = `<ul class="mw-isu-daftar">${L.isu.map((x) => `<li class="mw-isu"><h3>${esc(x.judul)} ${pil(x.tahap === "selesai" ? "jm-pil-ok" : x.tahap === "usulan" ? "" : "jm-pil-warn", x.tahap === "selesai" ? "centang" : "linimasa", t("mwl.isu.t." + x.tahap))}</h3>
    <p class="mw-lap-meta"><span>${ikon("kalender", 14)}${esc(tgl(x.tanggal))}</span>${x.pihak ? `<span>${ikon("gedung", 14)}${esc(x.pihak)}</span>` : ""}</p>
    <ol class="mw-isu-langkah" aria-label="${esc(t("mwl.isu.langkah"))}">${TAHAP.map((s, i) => `<li class="${i <= TAHAP.indexOf(x.tahap) ? "selesai" : ""}"${s === x.tahap ? ' aria-current="step"' : ""}>${esc(t("mwl.isu.t." + s))}</li>`).join("")}</ol>
    <p>${esc(x.uraian)}</p>${x.tgl_audiensi ? `<p><b>${esc(t("mwl.isu.audiensi"))}</b> ${esc(tgl(x.tgl_audiensi))}</p>` : ""}${x.jawaban ? `<p><b>${esc(t("mwl.isu.jawaban"))}</b> ${esc(x.jawaban)}</p>` : ""}${x.hasil ? `<p><b>${esc(t("mwl.isu.hasil"))}</b> ${esc(x.hasil)}</p>` : ""}</li>`).join("")}</ul>` + navLokal({ total: L.isu.length, per, satuan: "mwl.u.isu" });
  [...el.querySelectorAll(".mw-isu")].forEach((li, i) => { li.hidden = i >= per; });
}

function isiDokumen(el, w, L, per) {
  if (!L.dokumen.length) { el.innerHTML = kosong("unduh", "mwl.kosong.dokumen", w, L.boleh); return; }
  el.innerHTML = `<div id="dokumen-tabel"></div>`;
  tabel(el.firstElementChild, { baris: L.dokumen, per, satuan: "mwl.u.dokumen", label: t("mwl.dokumen"), kolom: [
    { k: "judul", label: t("mwl.k.judul"), v: (d) => d.judul, f: (d) => `<b>${esc(d.judul)}</b>` },
    { k: "jenis", label: t("mwl.k.jenis"), tengah: true, v: (d) => t("mwl.dok." + d.jenis), f: (d) => `<span class="jm-pil">${esc(t("mwl.dok." + d.jenis))}</span>` },
    { k: "tanggal", label: t("mwl.k.tanggal"), v: (d) => d.tanggal || null, f: (d) => (d.tanggal ? esc(tgl(d.tanggal)) : "-") },
    { k: "berkas", label: t("mwl.k.berkas"), tengah: true, v: (d) => (d.ada_berkas ? 1 : 0), f: (d) => (d.ada_berkas ? `<a class="jm-tbl jm-tbl-kecil" href="/api/meti-wilayah/arsip/${Number(d.id)}">${ikon("pdf", 14)}<span>${esc(t("mwl.unduh"))}</span></a>` : `<span class="mw-kos">${esc(t("mwl.berkas_belum"))}</span>`) },
  ] });
}

/* Angka daerah: angka dari dataset situs (/data/wilayah.json) dan angka yang diisi wilayah. Setiap baris wajib bertahun dan bersumber. */
function barisAngka(P, L) {
  const b = [], id = P?.identitas, sumberLain = (o) => ({ sumber: o?.sumber, url: o?.url });
  if (id?.penduduk != null) b.push({ nama: t("mwl.a.penduduk"), nilai: id.penduduk, satuan: t("mwl.a.jiwa"), tahun: id.penduduk_tahun, ...sumberLain(id.penduduk_sumber ?? id.sumber) });
  if (id?.pdrb?.triliun != null) b.push({ nama: t("mwl.a.pdrb"), nilai: id.pdrb.triliun, satuan: t("mwl.a.triliun"), tahun: id.pdrb.tahun, desimal: 1, ...sumberLain(id.pdrb) });
  if (P?.terpasang_mw?.nilai != null) b.push({ nama: t("mwl.a.terpasang"), nilai: P.terpasang_mw.nilai, satuan: "MW", tahun: P.terpasang_mw.tahun, desimal: 1, ...sumberLain(P.terpasang_mw) });
  if (P?.rasio_elektrifikasi?.nilai != null) b.push({ nama: t("mwl.a.rasio"), nilai: P.rasio_elektrifikasi.nilai, satuan: "%", tahun: P.rasio_elektrifikasi.tahun, desimal: 2, ...sumberLain(P.rasio_elektrifikasi) });
  for (const a of L?.angka ?? []) b.push({ nama: a.nama, nilai: a.nilai, satuan: a.satuan, tahun: a.tahun, desimal: Number.isInteger(a.nilai) ? 0 : 2, url: a.sumber_url, sumber: t("mwl.a.sumber_wilayah"), wilayah: true });
  return b.filter((x) => x.tahun && (x.sumber || x.url));
}
function isiAngka(el, w, P, L, per) {
  const baris = barisAngka(P, L);
  if (!baris.length) { el.innerHTML = kosong("grafik", "mwl.kosong.angka", w, L?.boleh); return; }
  el.innerHTML = `<div id="angka-tabel"></div><p class="jm-bantu">${esc(t("mwl.angka_bantu"))} <a href="/wilayah?prov=${esc(w.kode)}">${esc(t("mwl.angka_lain"))}</a></p>`;
  tabel(el.firstElementChild, { baris, per, satuan: "mwl.u.angka", label: t("mwl.angka"), kolom: [
    { k: "nama", label: t("mwl.k.angka"), v: (a) => a.nama, f: (a) => `<b>${esc(a.nama)}</b>${a.wilayah ? " " + pil("", "wilayah", t("mwl.a.dari_wilayah")) : ""}` },
    { k: "nilai", label: t("mwl.k.nilai"), num: true, v: (a) => a.nilai, f: (a) => `${esc(angka(a.nilai, { desimal: a.desimal ?? 0 }))} ${esc(a.satuan)}` },
    { k: "tahun", label: t("mwl.k.tahun"), tengah: true, v: (a) => a.tahun, f: (a) => esc(String(a.tahun)) },
    { k: "sumber", label: t("mwl.k.sumber"), v: (a) => a.sumber || a.url, f: (a) => tautSumberHtml(a.url, a.sumber || t("mwl.a.sumber_tautan")) },
  ] });
}

function isiRegulasi(el, w, P, per) {
  const rued = P?.rued, perda = P?.perda ?? [];
  const ruedHtml = rued?.perda ? `<p class="mw-rued">${ikon("regulasi", 18)}<span>${esc(t("mwl.reg.rued"))} ${tautSumberHtml(rued.url, t("mwl.reg.perda", { nomor: rued.perda }))}</span></p>` : `<p class="mw-rued mw-kos">${ikon("info", 18)}<span>${esc(t("mwl.reg.rued_belum"))}</span></p>`;
  if (!perda.length) { el.innerHTML = ruedHtml + `<div class="mw-kosong-st">${ikon("regulasi", 28)}<p>${esc(t("mwl.kosong.regulasi"))}</p><a class="jm-tbl jm-cetak-sembunyi" href="/isi-data">${ikon("ubah", 16)}<span>${esc(t("mwl.usul_koreksi"))}</span></a></div>`; return; }
  el.innerHTML = ruedHtml + `<div id="regulasi-tabel"></div><p class="jm-bantu">${esc(t("mwl.reg.bantu"))}</p>`;
  tabel(el.querySelector("#regulasi-tabel"), { baris: perda, per, satuan: "mwl.u.perda", label: t("mwl.regulasi"), urut: { k: "tahun", arah: -1 }, kolom: [
    { k: "judul", label: t("mwl.k.judul"), v: (r) => r.judul, f: (r) => tautSumberHtml(r.url, r.judul) },
    { k: "nomor", label: t("mwl.k.nomor"), tengah: true, v: (r) => `${r.nomor}/${r.tahun}`, f: (r) => esc(`${r.nomor}/${r.tahun}`) },
    { k: "tahun", label: t("mwl.k.tahun"), tengah: true, v: (r) => r.tahun, f: (r) => esc(String(r.tahun)) },
    { k: "status", label: t("mw.status"), tengah: true, v: (r) => r.status, f: (r) => pil(r.status === "berlaku" ? "jm-pil-ok" : "mw-pil-nol", r.status === "berlaku" ? "centang" : "silang", t("mwl.reg.st." + (r.status === "berlaku" ? "berlaku" : "dicabut"))) },
  ] });
}

function isiProyek(el, w, P, per) {
  const baris = P?.proyek ?? [];
  if (!baris.length) { el.innerHTML = `<div class="mw-kosong-st">${ikon("proyek", 28)}<p>${esc(t("mwl.kosong.proyek"))}</p><a class="jm-tbl jm-cetak-sembunyi" href="/isi-data">${ikon("ubah", 16)}<span>${esc(t("mwl.usul_koreksi"))}</span></a></div>`; return; }
  el.innerHTML = `<h3>${esc(t("mwl.py.j"))}</h3><div id="proyek-tabel"></div><p class="jm-bantu">${esc(t("mwl.py.bantu"))}</p>`;
  tabel(el.querySelector("#proyek-tabel"), { baris, per, satuan: "mwl.u.proyek", label: t("mwl.py.j"), urut: { k: "mw", arah: -1 }, kolom: [
    { k: "nama", label: t("mwl.k.proyek"), v: (r) => r.nama, f: (r) => `<a href="/p/${encodeURIComponent(r.id)}">${esc(r.nama)}</a>` },
    { k: "teknologi", label: t("mwl.k.teknologi"), tengah: true, v: (r) => t("pj.tek." + r.teknologi), f: (r) => `<span class="jm-pil">${esc(t("pj.tek." + r.teknologi))}</span>` },
    { k: "mw", label: t("mwl.k.kapasitas"), num: true, v: (r) => r.mw ?? null, f: (r) => (r.mw == null ? "-" : `${esc(angka(r.mw, { desimal: r.mw % 1 ? 1 : 0 }))} ${esc(r.satuan || "MW")}`) },
    { k: "status", label: t("mw.status"), tengah: true, v: (r) => t("pj.st." + r.status), f: (r) => esc(t("pj.st." + r.status)) },
  ] });
}

/** Isi semua wadah. kelola = akun ini admin wilayah provinsi ini. cetak = true: semua baris tampil tanpa paginasi (paket cetak, butir 49). Mengembalikan data lengkap (atau null bila gagal). */
export async function isiLengkap(akar, w, { cetak = false, kelola = false } = {}) {
  const per = cetak ? 1000 : PER, $ = (id) => akar.querySelector("#" + id), ambil = (u) => fetch(u, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [L, P, pk] = await Promise.all([
    api(`/api/meti-wilayah/${encodeURIComponent(w.kode)}/lengkap`).catch((e) => ({ galat: e.kode || "umum" })),
    ambil("/data/wilayah.json").then((d) => d?.baris?.find((x) => x.kode === w.kode) ?? null),
    api("/api/proker?unit=wilayah").catch((e) => ({ galat: e.kode || "umum" })),
    muatTeks("katalog").catch(() => {}),
  ]);
  if (!akar.isConnected) return null;
  if (!L.galat) L.boleh.kelola = kelola; // tombol "Isi" hanya untuk admin wilayah provinsi ini; halaman kelola memang hanya untuknya
  const keadaan = (g) => (g === "fitur_belum_aktif" ? siapHtml("mwl.belum_aktif") : galatHtml(g, true));
  if (L.galat) for (const id of ["masa-isi", "laporan-isi", "isu-isi", "dokumen-isi"]) { const el = $(id); if (el) el.innerHTML = keadaan(L.galat); }
  else {
    const sk = $("sk"); if (sk) sk.outerHTML = skHtml(w, L.sk, w.tahap);
    isiMasa($("masa-isi"), w, L, per); isiLaporan($("laporan-isi"), w, L, cetak ? 1000 : PER_LAPORAN); isiIsu($("isu-isi"), w, L, cetak ? 1000 : PER_LAPORAN); isiDokumen($("dokumen-isi"), w, L, per);
  }
  if (pk.galat) $("proker-isi").innerHTML = keadaan(pk.galat); else isiProker($("proker-isi"), w, pk, per);
  const Ld = L.galat ? null : L;
  isiAngka($("angka-isi"), w, P, Ld ?? { boleh: { kelola } }, per); isiRegulasi($("regulasi-isi"), w, P, per); isiProyek($("daftar-proyek-isi"), w, P, per);
  return Ld;
}
export function pasangLengkap(akar) {
  pasangLokal(akar, (nav) => [...nav.parentElement.querySelectorAll(":scope > ul > li")]);
}
