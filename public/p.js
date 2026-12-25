/* /p/<id>: profil publik proyek dari /data/proyek.json (lapis publik) + program, organisasi, regulasi, berita. */
import { ikonTek } from "/inti/ikon_tek.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { tombolKoreksi, catatanDikoreksi } from "/inti/koreksi.js";
import { tombolIkuti, pasangIkuti } from "/inti/ikuti.js";
import { muatPembaruan } from "/inti/pembaruan.js";
import { khUbinHtml, khFaktaHtml } from "/inti/kh.js";
import { hantuHtml } from "/inti/umum.js";
import { terkaitHtml, judulIkon } from "/inti/komponen.js";
import { tautOrg, pakaiUtuh } from "/inti/tautan.js";
pakaiUtuh(); // halaman ini memuat organisasi utuh
import { t, angka, esc, ikon, muat, urlAman, label, hlHtml, pilTek, pilStatus, idJalur, provHtml, lambang, inisial, barisProyek, kapTeks, kepalaHtml, metaItem, statHtml, seksi, tabel, td, tabelBerita, tabelRegulasi, tabelSumber, kartuProgram, petaTitik, galatHtml, ringkasTgl, tglSel, TAHUN } from "/profil.js";

import { pemangkuSeksi } from "/pemangku.js";
import { peristiwaProyek, peristiwaProyekHtml } from "/peristiwa_komitmen.js";
import { barisRinci } from "/inti/agregat_proyek.js";
import { diperbaruiHtml, pasangRiwayat } from "/inti/riwayat.js";
import { bagianProyek, kelasMw, pasangLain, susulkan, wadahSusul } from "/tertaut.js";
import { serupa, garisWaktu, pasangSerupa, pasangTapak, pasangWaktu, pasangRapor, tanamAnalisis } from "/inti/terpadu.js";
import { kolom } from "/grafik.js";

/* grafik.css dimuat di sini: p.html tidak memuatnya */
document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/grafik.css">');

const akar = document.getElementById("profil");

function pihak(p, orgById) {
  const baris = Object.entries(p.pihak || {}).flatMap(([peran, a]) => (a || []).filter((x) => x.nilai).map((x) => ({ peran, nama: x.nilai, org: x.organisasi_id && orgById.get(x.organisasi_id), catatan: x.catatan })));
  if (!baris.length) return "";
  return tabel([["pf.c.peran"], ["pf.c.organisasi"], ["pf.c.ket"]], baris.map((b) => `<tr>${td("pf.c.peran", `<span class="jm-pil">${esc(label("pf.peran.", b.peran))}</span>`)}${td("pf.c.organisasi", `<b>${tautOrg(b.org ? b.org.id : b.nama, b.org ? b.org.nama : b.nama)}</b>`)}${td("pf.c.ket", esc(b.catatan || "-"))}</tr>`).join(""), "pf-tabel-pihak");
}

/* Linimasa tahap mendatar: Rencana, Konstruksi, COD target, COD aktual. Hanya bila ada peristiwa bertanggal. */
function linimasa(r) {
  const p = r.p, w = p.waktu || {}, cods = (p.cod_target || []).map((c) => c.nilai).filter(Number.isFinite);
  if (!w.persetujuan && !w.penutupan && !cods.length) return "";
  const urutSt = { rencana: 1, konstruksi: 2, beroperasi: 3 }, n = urutSt[r.st] || 0;
  const telat = r.cod !== null && r.cod < TAHUN && r.st !== "beroperasi" ? TAHUN - r.cod : 0;
  const tahap = [
    ["rencana", "rencana", w.persetujuan ? ringkasTgl(w.persetujuan) : "-", t("pf.t.persetujuan"), n >= 1],
    ["konstruksi", "konstruksi", w.penutupan ? ringkasTgl(w.penutupan) : "-", t("pf.t.penutupan"), n >= 2],
    ["cod", "pendanaan", cods.length ? [...new Set(cods)].sort().join(", ") : "-", telat ? t("pf.l.telat", { n: angka(telat) }) : t("pf.t.cod_target"), false],
    ["aktual", "beroperasi", r.st === "beroperasi" ? t("pf.t.beroperasi") : "-", r.st === "beroperasi" ? t("pf.l.aktual_tak") : t("pf.t.cod_aktual"), n >= 3],
  ];
  return `<ol class="pf-tahap">${tahap.map(([k, ik, nilai, ket, selesai], i) => `<li class="${selesai ? "selesai" : ""}${k === "cod" && telat ? " telat" : ""}"><span class="pf-tahap-ik">${ikon(k === "cod" ? "kalender" : k === "aktual" ? "centang" : k === "rencana" ? "daftar" : "proyek", 20)}</span><b>${esc(t("pf.t." + (k === "cod" ? "cod_target" : k === "aktual" ? "cod_aktual" : k)))}</b><span class="pf-tahap-v">${esc(nilai)}</span><small>${esc(ket)}</small></li>`).join("")}</ol>`;
}

async function mulai() {
  akar.innerHTML = hantuHtml(6);
  let id = idJalur();
  let proyek, org, prog, reg, ber, foto, terpadu;
  try { [proyek, org, prog, reg, ber, foto, terpadu] = await Promise.all(["proyek", "organisasi", "program", "regulasi", "berita"].map(muat).concat(muat("berita_foto").catch(() => ({})), muat("proyek_terpadu").catch(() => null))); } catch { akar.innerHTML = galatHtml("pf.galat"); return; }
  // status dan kapasitas mengikuti dataset terpadu, sama dengan /proyek dan /peta; id yang sudah dilebur tetap memakai baris aslinya
  id = proyek.baris.find((x) => x.id === id)?.gabung_ke || id;   // id proyek yang digabung tetap terbuka
  const p = barisRinci(terpadu, proyek).find((x) => x.id === id && x.profil) || proyek.baris.find((x) => x.id === id);
  if (!p) { akar.innerHTML = galatHtml("pf.p.tak"); return; }
  const r = barisProyek(p);
  document.title = `${r.nama} | ${t("pf.situs")}`;
  const orgById = new Map(org.baris.map((x) => [x.id, x]));
  const programs = prog.baris.filter((g) => r.program.includes(g.id));
  const regs = reg.baris.filter((x) => (p.regulasi_ids || []).includes(x.id) || programs.some((g) => (g.regulasi_ids || []).includes(x.id)));
  const beritas = ber.baris.filter((x) => (p.berita_ids || []).includes(x.id) || (x.proyek_ids || []).includes(id));
  const L = p.lokasi || {}, kab = Array.isArray(L.kabupaten_kota) ? L.kabupaten_kota.map((x) => x.nilai).join(", ") : "";
  const persis = r.presisi === "titik_persis";
  const dibangun = proyek.dibangun_pada;
  const sumber = esc(t("pf.sumber_data", { tanggal: ringkasTgl(dibangun) }));

  const pil = `${pilTek(r.tek)}${pilStatus(r.st)}${p.nama_perlu_tinjau ? `<span class="jm-pil jm-pil-warn">${esc(t("pj.tinjau"))}</span>` : ""}`;
  const meta = (r.prov ? metaItem("peta", `${lambang(r.prov, 18)}${esc([kab, r.prov].filter(Boolean).join(", "))}`) : "");
  const stat = [
    r.kap !== null && { ik: "analisis", nilai: kapTeks(r), label: t("pf.s.kap_proyek") },
    r.cod !== null && { ik: "kalender", nilai: String(r.cod), label: t("pj.c.cod") },
    programs.length && { ik: "regulasi", nilai: angka(programs.length), label: t("pf.s.program") },
    regs.length && { ik: "regulasi", nilai: angka(regs.length), label: t("pf.s.regulasi") },
    beritas.length && { ik: "berita", nilai: angka(beritas.length), label: t("pf.s.berita") },
  ].filter(Boolean);
  const km = kelasMw(proyek.baris, id);
  const sebaranHtml = km ? seksi({ id: "sejenis", ik: "analisis", topik: t("wpr.kelas.ey"), judulHtml: hlHtml("wpr.kelas.j", angka(km.n), { total: angka(km.total), tek: label("pj.tek.", km.tek), kelas: km.kelas }), subHtml: esc(t("wpr.kelas.sub", { n: angka(km.total), semua: angka(proyek.baris.filter((x) => x.teknologi === km.tek).length) })),
    isiHtml: kolom(km.items, { label: t("wpr.kelas.label", { tek: label("pj.tek.", km.tek) }) }), sumber }) : "";
  const lokasi = r.ada || r.prov ? seksi({ id: "lokasi", ik: "peta", topik: t("pf.ey.lokasi"), judulHtml: hlHtml("pf.j.lokasi", r.prov || kab), subHtml: esc(label("pj.presisi.", r.presisi)),
    isiHtml: (r.ada ? `<div class="pf-peta pf-peta-satu" id="pfPeta" role="img" aria-label="${esc(t("pf.peta"))}"></div>` : "") + (!persis ? `<p class="pf-perkiraan">${ikon("info", 16)}<span>${esc(t("pf.perkiraan_ket", { prov: r.prov || "-" }))}</span></p>` : ""), sumber: esc(L.sumber ? `${L.sumber.jenis}, ${L.sumber.lisensi || ""} ${L.sumber.catatan || ""}`.trim() : t("pf.sumber_data", { tanggal: ringkasTgl(dibangun) })) }) : "";
  const pihakHtml = pihak(p, orgById);

  const [peristiwa, pk] = await Promise.all([peristiwaProyek(id), pemangkuSeksi(id, sumber)]);
  const sisi = stat.length ? khUbinHtml(stat.map((x) => ({ ikon: x.ik, nilai: x.nilai, label: x.label })))
    : khFaktaHtml([{ ikon: "proyek", label: t("kh.jenis"), nilai: label("pj.tek.", r.tek) }, { ikon: "peta", label: t("kh.lokasi"), nilai: [kab, r.prov].filter(Boolean).join(", ") }]);
  const wadah = (x) => "<div class=\"tp-wadah\" id=\"tp" + x + "\"></div>";
  akar.innerHTML = kepalaHtml({ avatar: `<span class="pf-av pf-av-tek">${ikonTek(r.tek)}</span>`, nama: r.nama, pil, meta, sisi })
    + `<div class="pf-bagian">${lokasi}${wadah("Uang")}${wadah("Tapak")}${wadah("Analisis")}` + sebaranHtml
    + seksi({ id: "pihak", ik: "orang", topik: t("pf.ey.pihak"), judulHtml: esc(t("pf.j.pihak")), isiHtml: pihakHtml, csv: true, sumber })
    + pk.html + wadahSusul("tlBaru") + '<div id="tlLain" class="jm-hantu"></div>'
    + seksi({ id: "program", ik: "regulasi", topik: t("pf.ey.program"), judulHtml: hlHtml("pf.j.program", angka(programs.length)), isiHtml: kartuProgram(programs.map((g) => ({ g }))), csv: false, sumber })
    + seksi({ id: "linimasa", ik: "linimasa", topik: t("pf.ey.linimasa"), judulHtml: esc(t("pf.j.linimasa")), isiHtml: linimasa(r), csv: false, sumber })
    + wadah("Waktu")
    + seksi({ id: "peristiwa", ik: "berita", topik: t("pe.p.ey"), judulHtml: hlHtml("pe.p.judul", angka(peristiwa.length)), isiHtml: peristiwaProyekHtml(peristiwa), csv: false, sumber: esc(t("pe.p.sumber")) })
    + seksi({ id: "regulasi", ik: "regulasi", topik: t("pf.ey.regulasi"), judulHtml: hlHtml("pf.j.regulasi", angka(regs.length)), isiHtml: tabelRegulasi(regs), csv: true, sumber: esc(t("pf.sumber_data", { tanggal: ringkasTgl(reg.dibangun_pada) })) })
    + seksi({ id: "berita", ik: "berita", topik: t("pf.ey.berita"), judulHtml: hlHtml("pf.j.berita", angka(beritas.length)), isiHtml: tabelBerita(beritas, foto), csv: false, sumber: esc(t("pf.sumber_data", { tanggal: ringkasTgl(ber.dibangun_pada) })) })
    + wadah("Serupa") + wadahSusul("tlTerkait") + wadah("Rapor")
    + seksi({ id: "sumber", ik: "tautan", topik: t("pf.ey.sumber"), judulHtml: esc(t("pf.j.sumber")), isiHtml: tabelSumber(p.sumber, new Map(ber.baris.map((b) => [b.url, b.judul]))), csv: true, sumber })
    + `</div>`;
  akar.querySelector(".pf-kepala-teks")?.insertAdjacentHTML("beforeend", `<p class="pf-koreksi jm-ikon-saja">${tombolKoreksi({ entitas: "proyek", id, nama: r.nama })} <a class="jm-tbl jm-tbl-kecil" href="/isi-data?jenis=proyek&amp;ubah=${esc(encodeURIComponent(id))}">${ikon("tabel", 16)}<span data-i18n="is.betulkan">${esc(t("is.betulkan"))}</span></a> ${tombolIkuti({ jenis: "proyek", id, nama: r.nama })}</p>`);
  akar.querySelector(".pf-kepala-teks")?.insertAdjacentHTML("beforeend", diperbaruiHtml({ jenis: "proyek", id, nama: r.nama, tgl: dibangun }));
  /* pil "diduga macet" (G45-508): menyusul, tidak menahan render profil */
  import("/macet.js").then((m) => m.pilMacetProfil(id)).then((h) => { if (h) akar.querySelector(".pf-kepala-teks")?.insertAdjacentHTML("beforeend", h); }).catch(() => {});
  pasangRiwayat(akar);
  susulkan(akar.querySelector("#tlBaru"), bagianProyek(id)); susulkan(akar.querySelector("#tlTerkait"), terkaitHtml("proyek", id));
  pasangLain(akar.querySelector("#tlLain"), "bagianProyekLain", id);
  catatanDikoreksi("proyek", id, akar.querySelector(".pf-kepala-teks"));
  /* sambungan antarprofil (B45-B49, B54) */
  const el = (x) => document.getElementById("tp" + x), baris = terpadu?.baris || [];
  const bdg = [id, ...serupa(baris, id, 3).map((x) => x.id)].map(encodeURIComponent).join(",");
  akar.querySelector(".pf-koreksi")?.insertAdjacentHTML("beforeend", ` <a class="jm-tbl jm-tbl-kecil" href="/banding?m=pro&j=${esc(bdg)}">${ikon("analisis", 16)}<span data-i18n="tp.banding">${esc(t("tp.banding"))}</span></a>`);
  import("/uang_proyek.js").then((m) => m.pasangKartu(el("Uang"), id)).catch(() => {}); // kartu uang (UP-06), dimuat malas
  pasangTapak(el("Tapak"), id);
  const kodeProv = baris.find((x) => x.id === id)?.prov_kode;
  if (kodeProv) tanamAnalisis(el("Analisis"), [["status-teknologi", { provinsi: kodeProv }]]);
  pasangWaktu(el("Waktu"), (tt) => garisWaktu({ berita: beritas, regulasi: regs, tahap: [
    { tgl: p.waktu?.persetujuan, judul: tt("pf.t.persetujuan") }, { tgl: p.waktu?.penutupan, judul: tt("pf.t.penutupan") },
    ...[...new Set((p.cod_target || []).map((c) => c.nilai).filter(Number.isFinite))].map((tgl) => ({ tgl, judul: tt("pf.t.cod_target") })),
    ...peristiwa.map((x) => ({ tgl: x.tanggal, judul: x.judul, url: x.sumber_url })),
  ] }));
  pasangSerupa(el("Serupa"), baris, id);
  pasangRapor(el("Rapor"), [
    ["teknologi", r.tek], ["kapasitas", r.kap !== null], ["status", r.st !== "tidak-diketahui"], ["cod_target", r.cod !== null],
    ["provinsi", r.prov], ["koordinat", r.presisi === "titik_persis"], ["pengembang", (p.pihak?.pemilik || []).length],
  ].map(([k, v]) => ({ k, ada: !!v })), (k) => tombolKoreksi({ entitas: "proyek", id, nama: r.nama, kolom: k }));
  pk.pasang(akar);
  // kiriman yang ditinjau admin: foto tonggak dan kebutuhan dana proyek ini (F65-206, F65-208)
  akar.querySelector(".pf-bagian")?.insertAdjacentHTML("beforeend", '<div id="pfKiriman" class="pf-kiriman"></div>');
  akar.querySelector(".pf-bagian")?.insertAdjacentHTML("beforeend", '<div id="pfLaporan" class="pf-kiriman"></div>'); // laporan warga atas proyek ini (F65-214)
  import("/kiriman.js").then((m) => { m.pasangProyek(document.getElementById("pfKiriman"), { id, namaOrg: (x) => orgById.get(x)?.nama || x }); m.pasangLaporan(document.getElementById("pfLaporan"), { id }); }).catch(() => {});
  judulIkon(akar.querySelector(".pf-koreksi")); pasangIkuti(akar); muatPembaruan("proyek", id, akar.querySelector(".pf-bagian"));
  petaTitik(document.getElementById("pfPeta"), [r], { zoomSatu: persis ? 11 : 6, klik: false });
}
mulaiHalaman().then(mulai);
