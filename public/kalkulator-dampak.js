/* /kalkulator-dampak (KEPUTUSAN-METI E-48): kelayakan proyek (kelayakan()) dan SROI (sroi()) dari inti/laba_sosial.js, plus cara menghitung
   dari /data/kajian_program/metode.json. Mulai dari kosong atau dari contoh salah satu kajian. Isian hanya tersimpan di localStorage peramban,
   tidak pernah dikirim ke server; tautan bagikan memuat isian di alamatnya. Semua hasil berlabel hipotesis.
   INP: nilai isian dan chrome berubah seketika, hitung ulang dan grafik menyusul lewat nanti(). */
import { t, angka, bahasa } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { khUbin } from "/inti/kh.js";
import { esc, ikon, nanti, kosongHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { hipPil } from "/inti/bukti.js";
import { tabHalaman } from "/inti/tab_halaman.js";
import { navLokal, pasangLokal } from "/inti/paginasi.js";
import { keCsv } from "/inti/tabel_data.js";
import { unduhBlob } from "/inti/aksi_ex.js";
import { KURS_USD_IDR, KURS_TANGGAL } from "/inti/kurs.js";
import { nilaiParam } from "/inti/kajian_rumus.js";
import { kelayakan, sroi, MAKS_TAHUN } from "/inti/laba_sosial.js";
import { L, ada, nf, persen, uang, rujukHtml, daftarSumberHtml, lukis } from "/kajian_program_alat.js";
import { kelayakanKpiHtml, grafikNpv, arusTabelHtml, sroiKpiHtml, grafikSroi } from "/kajian_program_uang.js";

const $ = (id) => document.getElementById(id);
const KUNCI = "jm-kdp", CARA = ["harga-pasar", "biaya-terhindar", "biaya-pengganti", "kesediaan-membayar", "pendapatan-naik", "biaya-sosial-karbon", "nilai-kesehatan"];
/* isian kelayakan: [kunci, jenis]; jenis u = uang (ikut mata uang), p = persen, n = angka */
const KOLOM = { modal: [["capex_usd", "u"], ["porsi_utang", "p"], ["bunga_utang", "p"], ["tenor_tahun", "n"], ["tenggang_tahun", "n"], ["imbal_ekuitas", "p"]], produksi: [["produksi_tahun", "n"], ["harga_jual_usd", "u"], ["pendapatan_lain_usd_tahun", "u"], ["penurunan_produksi", "p"], ["kenaikan_harga", "p"]], biaya: [["opex_usd_tahun", "u"], ["bahan_baku_usd_tahun", "u"], ["kenaikan_opex", "p"], ["pajak", "p"]], waktu: [["umur_tahun", "n"], ["bangun_tahun", "n"], ["penyusutan_tahun", "n"]] };
const IK_GRUP = { modal: "koper", produksi: "petir", biaya: "transaksi", waktu: "jam" };
const KOSONG = () => ({ contoh: "", satuan: "", f: { capex_usd: 0, porsi_utang: 0.7, bunga_utang: 0.09, tenor_tahun: 10, tenggang_tahun: 1, imbal_ekuitas: 0.12, produksi_tahun: 0, harga_jual_usd: 0, pendapatan_lain_usd_tahun: 0, penurunan_produksi: 0.005, kenaikan_harga: 0, opex_usd_tahun: 0, bahan_baku_usd_tahun: 0, kenaikan_opex: 0.03, pajak: 0.22, umur_tahun: 20, bangun_tahun: 1, penyusutan_tahun: 10 }, s: { tahun_analisis: 10, diskonto_sosial: 0.08, investasi_usd: 0, hasil: [] } });
const BARIS = () => ({ hasil: "", penerima: "", jumlah_tahun: 0, satuan: "", nilai_satuan_usd: 0, min_usd: null, maks_usd: null, cara_nilai: "harga-pasar", tanpa_program: 0.2, tergeser: 0, kontribusi: 1, susut: 0, durasi_tahun: 5 });
let S = KOSONG(), I = null, M = null, mata = "idr", tab = null;
const muat = async (f) => { const r = await fetch(`/data/kajian_program/${f}.json`, { credentials: "same-origin" }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
const kali = () => (mata === "idr" ? KURS_USD_IDR : 1);
/** Isian di luar kisaran wajar dijepit: tahun 0 sampai 100, persen 0 sampai 100, uang dan jumlah sampai seribu triliun. Hanya nilai proksi yang boleh negatif. */
const TAHUN = /_tahun$|^tahun_/, UANG_TAHUN = /_usd_tahun$|^(produksi|jumlah)_tahun$/;
const jepit = (k, v) => { const proksi = /^(nilai_satuan|min|maks)_usd$/.test(k), maks = proksi || /usd|^produksi|^jumlah/.test(k) || UANG_TAHUN.test(k) ? 1e15 : TAHUN.test(k) ? MAKS_TAHUN : 1; return Math.min(maks, Math.max(proksi ? -1e15 : 0, v)); };
/** Begitu isian diubah, contoh dan isian di alamat tidak lagi berlaku; tanpa ini muat ulang menimpa ubahan pemakai. */
const simpan = () => { const u = new URL(location.href); if (u.searchParams.has("d") || u.searchParams.has("contoh")) { u.searchParams.delete("d"); u.searchParams.delete("contoh"); history.replaceState(null, "", u); } try { localStorage.setItem(KUNCI, JSON.stringify({ S, mata })); } catch { /* tanpa simpanan */ } };
/** Isian dari luar (alamat atau simpanan) hanya diterima bila bentuknya cocok; selain itu diabaikan. */
function terima(x) {
  const d = KOSONG(); if (!x || typeof x !== "object") return null;
  for (const k of Object.keys(d.f)) if (ada(x.f?.[k])) d.f[k] = jepit(k, +x.f[k]);
  for (const k of ["tahun_analisis", "diskonto_sosial", "investasi_usd"]) if (ada(x.s?.[k])) d.s[k] = jepit(k, +x.s[k]);
  d.s.hasil = (Array.isArray(x.s?.hasil) ? x.s.hasil : []).slice(0, 40).map((h) => { const b = BARIS(); for (const k of Object.keys(b)) { const v = h?.[k]; if (typeof b[k] === "string") { if (typeof v === "string") b[k] = v.slice(0, 200); } else if (ada(v)) b[k] = jepit(k, +v); } if (!CARA.includes(b.cara_nilai)) b.cara_nilai = "harga-pasar"; return b; });
  d.contoh = typeof x.contoh === "string" ? x.contoh.slice(0, 40) : ""; d.satuan = typeof x.satuan === "string" ? x.satuan.slice(0, 40) : "";
  return d;
}
async function pakaiContoh(kode) {
  if (!kode) { S = KOSONG(); return; }
  const D = await muat(encodeURIComponent(kode)), d = KOSONG();
  d.contoh = kode; d.satuan = L(D.keuangan.satuan_produksi); d.f = { ...d.f, ...nilaiParam(D.keuangan.param) };
  d.s = { tahun_analisis: D.sroi.tahun_analisis, diskonto_sosial: D.sroi.diskonto_sosial, investasi_usd: D.sroi.investasi_usd, hasil: D.sroi.hasil.map((h) => ({ ...BARIS(), ...Object.fromEntries(Object.keys(BARIS()).filter((k) => h[k] != null).map((k) => [k, typeof BARIS()[k] === "string" ? L(h[k]) : +h[k]])), cara_nilai: CARA.includes(h.cara_nilai) ? h.cara_nilai : "harga-pasar" })) };
  S = d;
}

/* ---------- isian ---------- */
const tampil = (v, j) => (!ada(v) ? "" : j === "u" ? +(v * kali()).toPrecision(10) : j === "p" ? +(v * 100).toPrecision(8) : v);
const baca = (el, j) => { const v = el.value === "" ? null : +el.value; return v === null || !Number.isFinite(v) ? null : j === "u" ? v / kali() : j === "p" ? v / 100 : v; };
const akhiran = (j) => (j === "u" ? (mata === "idr" ? "Rp" : "USD") : j === "p" ? "%" : "");
const atrHtml = (a) => Object.entries(a || {}).map(([k, v]) => ` ${esc(k)}="${esc(v)}"`).join("");
const isianHtml = (id, label, v, j, atribut) => `<div class="jm-medan kdp-medan"><label for="${esc(id)}">${esc(label)}</label><span class="kdp-isian"><input class="jm-isian" id="${esc(id)}" type="number" inputmode="decimal" step="any" value="${esc(tampil(v, j))}" data-j="${esc(j)}"${atrHtml(atribut)}>${akhiran(j) ? `<small>${esc(akhiran(j))}</small>` : ""}</span></div>`;
const teksHtml = (id, label, v, atribut) => `<div class="jm-medan kdp-medan"><label for="${esc(id)}">${esc(label)}</label><input class="jm-isian" id="${esc(id)}" type="text" maxlength="200" value="${esc(v)}"${atrHtml(atribut)}></div>`;

/* ---------- tab 1: kelayakan ---------- */
function kelayakanBentuk() {
  const grupHtml = (g) => `<fieldset class="kdp-grup"><legend>${ikon(IK_GRUP[g], 16)}<span>${esc(t("kdp.g." + g))}</span></legend>${KOLOM[g].map(([k, j]) => isianHtml("kdf-" + k, t("kjp.p." + k), S.f[k], j, { "data-f": k, min: 0 })).join("")}${g === "produksi" ? teksHtml("kdfSatuan", t("kdp.satuan_prod"), S.satuan, { "data-satuan": 1 }) : ""}</fieldset>`;
  $("kdpP1").innerHTML = exHtml({ id: "kdp-isian", ikon: "ubah", topik: t("kdp.ey.isian"), judulHtml: esc(t("kdp.j.isian")), subHtml: esc(t(mata === "idr" ? "kdp.s.isian_idr" : "kdp.s.isian_usd", { kurs: angka(KURS_USD_IDR), tgl: KURS_TANGGAL })), isiHtml: `<div class="kdp-form">${Object.keys(KOLOM).map((x, i) => grupHtml(x, i)).join("")}</div>` })
    + exHtml({ id: "kdp-layak", ikon: "koper", topik: t("kdp.tab.layak"), judulHtml: `<span id="kdfJudul">${esc(t("kdp.j.hasil"))}</span> ${hipPil()}`, isiHtml: `<div id="kdfHasil" aria-live="polite"></div>` });
  return kelayakanHasil();
}
function kelayakanHasil() {
  const el = $("kdfHasil"); if (!el) return;
  if (!(S.f.capex_usd > 0 && S.f.produksi_tahun > 0 && S.f.harga_jual_usd > 0 && S.f.umur_tahun >= 1)) { el.innerHTML = kosongHtml("kdp.isi_dulu"); $("kdfJudul").textContent = t("kdp.j.hasil"); return; }
  const f = kelayakan(S.f);
  $("kdfJudul").textContent = t(f.npv >= 0 ? "kdp.j.layak" : "kdp.j.rugi", { npv: uang(f.npv, mata), irr: persen(f.irr) });
  el.innerHTML = `${kelayakanKpiHtml(f, mata, S.satuan)}<div id="kdfNpv"></div><details class="an-cara"><summary>${ikon("tabel", 16)}${esc(t("kjp.arus_kas", { n: angka(f.tahun.length) }))}</summary>${arusTabelHtml(f, mata)}</details>`;
  return grafikNpv($("kdfNpv"), f, mata);
}

/* ---------- tab 2: SROI ---------- */
const caraHtml = (i, v) => `<div class="jm-medan kdp-medan"><label for="kdr-${Number(i)}-cara">${esc(t("kjp.k.cara"))}</label><select class="jm-pilih" data-ikon="berlian" id="kdr-${Number(i)}-cara" data-r="${Number(i)}" data-k="cara_nilai">${CARA.map((c) => `<option value="${esc(c)}"${c === v ? " selected" : ""}>${esc(t("kjp.cara." + c))}</option>`).join("")}</select></div>`;
const barisHtml = (h, i) => { const a = (k, lain) => ({ "data-r": i, "data-k": k, ...lain }), id = (k) => `kdr-${Number(i)}-${k}`;
  return `<fieldset class="kdp-grup kdp-baris"><legend><span>${esc(t("kdp.hasil_ke", { n: angka(i + 1) }))}</span><output id="kdrNilai-${Number(i)}"></output><button type="button" class="jm-tbl jm-tbl-kecil" data-hapus="${Number(i)}" aria-label="${esc(t("kdp.hapus_n", { n: angka(i + 1) }))}">${ikon("silang", 16)}<span>${esc(t("kdp.hapus"))}</span></button></legend>
  ${teksHtml(id("hasil"), t("kdp.r.hasil"), h.hasil, a("hasil"))}${teksHtml(id("penerima"), t("kdp.r.penerima"), h.penerima, a("penerima"))}${isianHtml(id("jumlah"), t("kjp.k.jumlah"), h.jumlah_tahun, "n", a("jumlah_tahun"))}${teksHtml(id("satuan"), t("kdp.r.satuan"), h.satuan, a("satuan"))}
  ${isianHtml(id("nilai"), t("kjp.k.proksi"), h.nilai_satuan_usd, "u", a("nilai_satuan_usd"))}${isianHtml(id("min"), t("kdp.r.min"), h.min_usd, "u", a("min_usd"))}${isianHtml(id("maks"), t("kdp.r.maks"), h.maks_usd, "u", a("maks_usd"))}${caraHtml(i, h.cara_nilai)}
  ${isianHtml(id("tanpa"), t("kjp.sr.tanpa_program"), h.tanpa_program, "p", a("tanpa_program", { min: 0, max: 100 }))}${isianHtml(id("geser"), t("kjp.sr.tergeser"), h.tergeser, "p", a("tergeser", { min: 0, max: 100 }))}${isianHtml(id("akui"), t("kdp.r.kontribusi"), h.kontribusi, "p", a("kontribusi", { min: 0, max: 100 }))}${isianHtml(id("susut"), t("kjp.sr.susut"), h.susut, "p", a("susut", { min: 0, max: 100 }))}${isianHtml(id("durasi"), t("kdp.r.durasi"), h.durasi_tahun, "n", a("durasi_tahun", { min: 1 }))}</fieldset>`; };
function sroiBentuk() {
  $("kdpP2").innerHTML = exHtml({ id: "kdp-sroi-isian", ikon: "ubah", topik: t("kdp.ey.isian"), judulHtml: esc(t("kdp.j.sroi_isian", { n: angka(S.s.hasil.length) })), subHtml: esc(t("kdp.s.sroi_isian")),
    aksiHtml: `<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-kdp="tambah">${ikon("tambah", 16)}<span>${esc(t("kdp.tambah"))}</span></button>`,
    isiHtml: `<fieldset class="kdp-grup kdp-atur"><legend>${ikon("metode", 16)}<span>${esc(t("kdp.g.sroi"))}</span></legend>${isianHtml("kds-inv", t("kjp.k.masukan"), S.s.investasi_usd, "u", { "data-s": "investasi_usd", min: 0 })}${isianHtml("kds-thn", t("kdp.r.tahun"), S.s.tahun_analisis, "n", { "data-s": "tahun_analisis", min: 1, max: 50 })}${isianHtml("kds-dis", t("kdp.r.diskonto"), S.s.diskonto_sosial, "p", { "data-s": "diskonto_sosial", min: 0, max: 50 })}</fieldset>
      <div class="kdp-baris-deret">${S.s.hasil.length ? S.s.hasil.map((x, i) => barisHtml(x, i)).join("") : kosongHtml("kdp.sroi_kosong")}</div>` })
    + exHtml({ id: "kdp-sroi", ikon: "berlian", topik: t("kjp.ey.sroi"), judulHtml: `<span id="kdsJudul">${esc(t("kdp.j.sroi_hasil"))}</span> ${hipPil()}`, subHtml: esc(t("kdp.s.sroi_hasil")), isiHtml: `<div id="kdsHasil" aria-live="polite"></div>` });
  return sroiHasil();
}
function sroiHasil() {
  const el = $("kdsHasil"); if (!el) return;
  const isi = S.s.hasil.filter((h) => h.jumlah_tahun > 0 && h.nilai_satuan_usd);
  if (!(S.s.investasi_usd > 0 && isi.length)) { el.innerHTML = kosongHtml("kdp.sroi_dulu"); $("kdsJudul").textContent = t("kdp.j.sroi_hasil"); for (const o of document.querySelectorAll("[id^=kdrNilai-]")) o.textContent = ""; return; }
  const s = sroi(S.s);
  $("kdsJudul").textContent = t(s.rasio < 1 ? "kjp.j.sroi_kurang" : "kjp.j.sroi", { r: nf(s.rasio, 2), a: nf(s.rasio_bawah, 2), b: nf(s.rasio_atas, 2) });
  s.baris.forEach((h, i) => { const o = $("kdrNilai-" + i); if (o) o.textContent = t("kdp.nilai_kini", { v: uang(h.pv, mata) }); });
  el.innerHTML = `${sroiKpiHtml(s, S.s, mata)}<div id="kdsJb"></div>`;
  return grafikSroi($("kdsJb"), s, mata);
}

/* ---------- tab 3: cara menghitung ---------- */
const butirHtml = (kunci, v) => (L(v) ? `<div><dt>${esc(t(kunci))}</dt><dd>${esc(L(v))}</dd></div>` : "");
function caraBentuk() {
  const el = $("kdpP3");
  if (!M) { el.innerHTML = kosongHtml("kdp.cara_belum"); return; }
  const srcHtml = (ids) => rujukHtml(ids, M.sumber), proksi = (x) => /^Rp per (?!tahun$|US)/.test(x.satuan.id) && ada(x.nilai), PER = 8, navHtml = () => navLokal({ total: M.nilai_acuan.length, per: PER });
  const acuanHtml = (x, i) => `<tr${i >= PER ? " hidden" : ""}><td data-label="${esc(t("kdp.k.acuan"))}"><b>${esc(L(x.nama))}</b> ${srcHtml(x.sumber)}<br><small>${esc(L(x.dasar))}</small></td><td class="jm-num" data-label="${esc(t("kjp.k.nilai"))}">${esc(nf(x.nilai))} <small>${esc(L(x.satuan))}</small></td><td class="jm-num" data-label="${esc(t("kdp.k.rentang"))}">${esc(ada(x.min) || ada(x.maks) ? t("kjp.rentang", { a: nf(x.min), b: nf(x.maks) }) : "-")}</td><td class="jm-num" data-label="${esc(t("kjp.k.tahun"))}">${esc(x.tahun ?? "-")}</td><td data-label="${esc(t("kdp.k.pakai"))}">${proksi(x) ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-acuan="${esc(x.id)}">${ikon("tambah", 16)}<span>${esc(t("kdp.pakai"))}</span></button>` : `<small>${esc(t("kdp.bukan_proksi"))}</small>`}</td></tr>`;
  el.innerHTML = exHtml({ id: "kdp-langkah", ikon: "metode", topik: t("kdp.ey.langkah"), judulHtml: esc(t("kdp.j.langkah", { n: angka(M.langkah.length) })), subHtml: esc(t("kdp.s.langkah")),
    isiHtml: `<ol class="pnr-langkah">${M.langkah.map((x, i) => `<li><span class="pnr-no">${angka(i + 1)}</span><div><h3>${esc(L(x.nama).replace(/^\d+\.\s*/, ""))}</h3><p>${esc(L(x.isi))}</p><p class="kjp-bila"><b>${esc(t("kjp.k.contoh"))}:</b> ${esc(L(x.contoh))}</p></div></li>`).join("")}</ol>` })
    + exHtml({ id: "kdp-cara", ikon: "berlian", topik: t("kdp.ey.cara"), judulHtml: esc(t("kdp.j.cara", { n: angka(M.cara_nilai.length) })), subHtml: esc(t("kdp.s.cara")),
      isiHtml: `<div class="pnr-daftar pnr-dua">${M.cara_nilai.map((c) => `<article class="pnr-terap"><header><h3>${esc(L(c.nama))} ${srcHtml(c.sumber)}</h3></header><dl class="pnr-butir">${butirHtml("kdp.c.kapan", c.kapan)}${butirHtml("kdp.c.cara", c.cara)}${butirHtml("kdp.c.kelemahan", c.kelemahan)}</dl><p class="pnr-pelajaran"><b>${esc(t("kdp.c.contoh"))}</b> ${esc(L(c.contoh_rupiah))}</p></article>`).join("")}</div>` })
    + exHtml({ id: "kdp-acuan", ikon: "tabel", topik: t("kdp.ey.acuan"), judulHtml: esc(t("kdp.j.acuan", { n: angka(M.nilai_acuan.length), m: angka(M.nilai_acuan.filter(proksi).length) })), subHtml: esc(t("kdp.s.acuan")),
      isiHtml: `<div class="jm-gulir"><table class="jm-tabel kjp-tabel" id="kdpAcuan" data-urut="tidak"><thead><tr>${["kdp.k.acuan", "kjp.k.nilai", "kdp.k.rentang", "kjp.k.tahun", "kdp.k.pakai"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${M.nilai_acuan.map((x, i) => acuanHtml(x, i)).join("")}</tbody></table></div>${navHtml()}`, kakiHtml: srcHtml([...new Set(M.nilai_acuan.flatMap((x) => x.sumber ?? []))]) })
    + exHtml({ id: "kdp-sesuai", ikon: "banding", topik: t("kdp.ey.sesuai"), judulHtml: esc(t("kdp.j.sesuai")), subHtml: esc(t("kdp.s.sesuai")),
      isiHtml: `<div class="pnr-daftar pnr-dua">${M.penyesuaian.map((p) => `<article class="pnr-terap"><header><h3>${esc(L(p.nama))} ${srcHtml(p.sumber)}</h3></header><p>${esc(L(p.arti))}</p><dl class="pnr-butir">${butirHtml("kdp.c.taksir", p.cara_taksir)}${butirHtml("kdp.c.kisaran", p.kisaran)}</dl></article>`).join("")}</div>
        <h3 class="kjp-h3">${esc(t("kdp.j.salah", { n: angka(M.kesalahan.length) }))}</h3><div class="jm-gulir"><table class="jm-tabel kjp-tabel"><thead><tr>${["kdp.k.salah", "kdp.k.akibat", "kdp.k.cegah"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${M.kesalahan.map((x) => `<tr><td data-label="${esc(t("kdp.k.salah"))}"><b>${esc(L(x.nama))}</b></td><td data-label="${esc(t("kdp.k.akibat"))}">${esc(L(x.akibat))}</td><td data-label="${esc(t("kdp.k.cegah"))}">${esc(L(x.cegah))}</td></tr>`).join("")}</tbody></table></div>` })
    + exHtml({ id: "kdp-rujuk", ikon: "buku", topik: t("kdp.ey.rujuk"), judulHtml: esc(t("kdp.j.rujuk", { n: angka(M.rujukan_nilai.length) })), subHtml: esc(t("kdp.s.rujuk")),
      isiHtml: `<div id="kdpRujuk"></div><ul class="pnr-reg">${M.rujukan_nilai.map((r) => `<li>${ikon("buku", 18)}<div><b>${esc(L(r.proyek))}</b>, ${esc(L(r.negara))} ${srcHtml(r.sumber)}<p>${esc(L(r.catatan))}</p></div></li>`).join("")}</ul><details class="an-cara"><summary>${ikon("buku", 16)}${esc(t("pnr.sumber_n", { n: angka(Object.keys(M.sumber).length) }))}</summary>${daftarSumberHtml(M.sumber)}</details>` });
  const rj = M.rujukan_nilai.filter((r) => ada(r.sroi)).map((r) => ({ label: L(r.proyek), v: r.sroi })).sort((a, b) => b.v - a.v);
  return rj.length ? lukis($("kdpRujuk"), "batang", { baris: rj, ref: 1, ringkas: { nilai: rj[0].v } }, { judul: t("kdp.j.rujuk_gf"), satuan: "SROI", d: 2 }) : null;
}

/* ---------- bilah, ekspor, dan kejadian ---------- */
function bilah() {
  const kaj = (I?.program || []).flatMap((p) => p.kajian.map((k) => [k.kode, t("kjp.n." + k.kode)]));
  $("kdpBilah").innerHTML = `${pilihHtml({ id: "kdpContoh", ikon: "labu", label: t("kdp.contoh"), opsi: [["", t("kdp.contoh_kosong")], ...kaj], nilai: S.contoh })}<div class="kdp-aksi"><div class="kjp-mata" id="kdpMata" role="group" aria-label="${esc(t("kjp.mata"))}"><button type="button" data-mata="idr" aria-pressed="${mata === "idr" ? "true" : "false"}">${esc(t("kjp.rupiah"))}</button><button type="button" data-mata="usd" aria-pressed="${mata === "usd" ? "true" : "false"}">USD</button></div>
    <button type="button" class="jm-tbl jm-tbl-kecil" data-kdp="csv">${ikon("csv", 16)}<span>${esc(t("kdp.csv"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil" data-kdp="tautan">${ikon("tautan", 16)}<span>${esc(t("kjp.salin"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil" data-kdp="kosong">${ikon("balik", 16)}<span>${esc(t("kdp.kosongkan"))}</span></button></div>`;
  khUbin("kdpUbin", [{ ikon: "koper", nilai: "6", label: t("kdp.u.ukuran") }, { ikon: "berlian", nilai: angka(CARA.length), label: t("kdp.u.cara") }, { ikon: "tabel", nilai: M ? angka(M.nilai_acuan.length) : t("kjp.belum"), label: t("kdp.u.acuan") }]);
}
function csv() {
  const thn = t("kjp.sat.thn"), persenCsv = (v) => (ada(v) ? +(v * 100).toPrecision(8) : "");
  const f = S.f.capex_usd > 0 && S.f.produksi_tahun > 0 && S.f.harga_jual_usd > 0 ? kelayakan(S.f) : null, s = S.s.investasi_usd > 0 && S.s.hasil.length ? sroi(S.s) : null;
  const baris = [[t("kdp.csv.bagian"), t("kjp.k.asumsi"), t("kjp.k.nilai"), t("kdp.r.satuan")], ...Object.values(KOLOM).flat().map(([k, j]) => [t("kdp.tab.layak"), t("kjp.p." + k), j === "p" ? persenCsv(S.f[k]) : S.f[k], j === "u" ? "USD" : j === "p" ? "%" : TAHUN.test(k) && !UANG_TAHUN.test(k) ? thn : S.satuan]),
    ...(f ? [["kjp.k.npv", f.npv, "USD"], ["kjp.k.irr", persenCsv(f.irr), "%"], ["kjp.k.irr_e", persenCsv(f.irr_ekuitas), "%"], ["kjp.k.dscr", f.dscr_min, "x"], ["kjp.k.balik", f.balik, thn], ["kjp.k.unit", f.biaya_unit, S.satuan ? `USD/${S.satuan}` : "USD"]].map(([k, v, u]) => [t("kdp.tab.layak"), t(k), v ?? "", u]) : []),
    ...S.s.hasil.flatMap((h, i) => { const n = h.hasil || t("kdp.hasil_ke", { n: i + 1 }); return [[t("kdp.tab.sroi"), `${n}: ${t("kjp.k.jumlah")}`, h.jumlah_tahun, h.satuan], [t("kdp.tab.sroi"), `${n}: ${t("kjp.k.proksi")}`, h.nilai_satuan_usd, h.satuan ? `USD/${h.satuan}` : "USD"]]; }),
    ...(s ? [["kjp.k.sroi", s.rasio, "x"], ["kjp.k.nilai_bersih", s.nilai, "USD"], ["kjp.k.masukan", S.s.investasi_usd, "USD"]].map(([k, v, u]) => [t("kdp.tab.sroi"), t(k), v, u]) : [])];
  unduhBlob(new Blob([keCsv(baris, bahasa())], { type: "text/csv;charset=utf-8" }), "kalkulator-dampak.csv");
}
const kode64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const urai64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0)));
const semua = () => { bilah(); siap.clear(); return tab.buka($("kdpTab").querySelector('[aria-selected="true"]').dataset.tab); };
const siap = new Set();
const angkaBaris = (k, v) => (v == null ? (k === "min_usd" || k === "maks_usd" ? null : 0) : jepit(k, v));
let tunda = 0, kotor = false;
const jadwal = (fn) => { kotor = true; clearTimeout(tunda); tunda = setTimeout(() => nanti(() => { kotor = false; simpan(); fn(); }), 80); };
addEventListener("pagehide", () => { if (kotor) simpan(); }); // ketikan terakhir ikut tersimpan walau halaman langsung ditinggalkan

document.addEventListener("input", (e) => {
  const el = e.target, d = el.dataset; if (!d) return;
  if (d.f) { const v = baca(el, d.j); S.f[d.f] = jepit(d.f, v ?? 0); jadwal(kelayakanHasil); }
  else if (d.satuan) { S.satuan = el.value.slice(0, 40); jadwal(kelayakanHasil); }
  else if (d.s) { const v = baca(el, d.j); S.s[d.s] = jepit(d.s, v ?? 0); jadwal(sroiHasil); }
  else if (d.r && S.s.hasil[+d.r]) { const h = S.s.hasil[+d.r]; h[d.k] = typeof BARIS()[d.k] === "string" ? el.value.slice(0, 200) : angkaBaris(d.k, baca(el, d.j)); jadwal(sroiHasil); }
});
document.addEventListener("change", async (e) => {
  const d = e.target.dataset ?? {}; // tulis balik nilai yang dijepit supaya layar sama dengan yang dihitung
  if (d.j && e.target.value !== "") e.target.value = tampil(d.f ? S.f[d.f] : d.s ? S.s[d.s] : S.s.hasil[+d.r]?.[d.k], d.j);
  if (e.target.id === "kdpContoh") { const k = e.target.value; try { await pakaiContoh(k); } catch { S = KOSONG(); } simpan(); history.replaceState(null, "", location.pathname + (k ? "?contoh=" + encodeURIComponent(k) : "") + location.hash); nanti(semua); }
});
document.addEventListener("click", async (e) => {
  const m = e.target.closest("#kdpMata [data-mata]"), a = e.target.closest("[data-kdp]"), hp = e.target.closest("[data-hapus]"), ac = e.target.closest("[data-acuan]");
  if (m && m.dataset.mata !== mata) { mata = m.dataset.mata; for (const b of m.parentElement.children) b.setAttribute("aria-pressed", String(b === m)); simpan(); nanti(semua); }
  if (hp) { S.s.hasil.splice(+hp.dataset.hapus, 1); simpan(); nanti(sroiBentuk); }
  if (ac) { const x = M.nilai_acuan.find((q) => q.id === ac.dataset.acuan); S.s.hasil.push({ ...BARIS(), hasil: L(x.nama), satuan: L(x.satuan).replace(/^Rp per /, ""), nilai_satuan_usd: x.nilai / KURS_USD_IDR, min_usd: ada(x.min) ? x.min / KURS_USD_IDR : null, maks_usd: ada(x.maks) ? x.maks / KURS_USD_IDR : null }); simpan(); siap.delete("sroi"); ac.querySelector("span").textContent = t("kdp.dipakai"); }
  if (!a) return;
  if (a.dataset.kdp === "tambah") { S.s.hasil.push(BARIS()); simpan(); nanti(async () => { await sroiBentuk(); $(`kdr-${S.s.hasil.length - 1}-hasil`)?.focus(); }); }
  if (a.dataset.kdp === "csv") csv();
  if (a.dataset.kdp === "kosong") { S = KOSONG(); simpan(); history.replaceState(null, "", location.pathname + location.hash); nanti(semua); }
  if (a.dataset.kdp === "tautan") { try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}?d=${kode64(JSON.stringify(S))}`); a.querySelector("span").textContent = t("kjp.disalin"); } catch { /* papan klip ditolak peramban */ } }
});
pasangLokal(document, (w) => [...w.previousElementSibling.querySelectorAll("tbody tr")]);

await mulaiHalaman();
[I, M] = await Promise.all([muat("indeks").catch(() => null), muat("metode").catch(() => null)]);
{
  const q = new URLSearchParams(location.search);
  let awal = null;
  try { if (q.get("d")) awal = terima(JSON.parse(urai64(q.get("d")))); } catch { /* alamat rusak: abaikan */ }
  if (!awal && q.get("contoh")) { try { await pakaiContoh(q.get("contoh")); awal = S; } catch { /* contoh tidak ada */ } }
  try { const x = JSON.parse(localStorage.getItem(KUNCI)); if (x?.mata === "usd" || x?.mata === "idr") mata = x.mata; if (!awal) awal = terima(x?.S); } catch { /* tanpa simpanan */ }
  S = awal || KOSONG();
}
bilah();
const PANEL = [["layak", "koper", kelayakanBentuk], ["sroi", "berlian", sroiBentuk], ["cara", "metode", caraBentuk]];
tab = tabHalaman("kdpTab", { label: "kdp.tab", tab: PANEL.map(([k, ik, fn], i) => ({ k, ikon: ik, teks: "kdp.tab." + k, panel: "kdpP" + (i + 1), muat: async () => { if (!siap.has(k)) { siap.add(k); await fn(); } } })) });
document.addEventListener("jm:bahasa", () => nanti(semua));
