/* Tab "Hibrida surya angin" di /penerapan: bahasan pembangkit hibrida berkendali cerdas dengan simulator (brief pemilik butir 7).
   Data /data/hibrida.json; rumus /inti/hibrida.js (cuaca, simulasi, biayaListrik), tidak disalin. Hasil simulator berlabel hipotesis dan batas modelnya ditulis.
   Jenis bukti tiap cara kendali selalu terlihat. Dua kasus yang sudah ada di direktori inovasi ditautkan, tidak digandakan.
   INP: angka penggeser berubah seketika; hitungan dan grafik menyusul lewat debounce dan nanti(). */
import { t, angka, bahasa } from "/i18n.js";
import { esc, ikon, nanti, debounce } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { hipPil } from "/inti/bukti.js";
import { cuaca, simulasi, biayaListrik } from "/inti/hibrida.js";
import { L, nf, ada, uang, rujukHtml, daftarSumberHtml, buktiPilHtml, lukis } from "/kajian_program_alat.js";
import { pilBuktiHtml } from "/inovasi_terapan.js";

/* kendali penggeser: kunci, min, maks, langkah, awal. Awal = desa pulau kecil; asumsi penyusun, bukan data lapangan. */
const GESER = [["surya_kw", 0, 1000, 10, 150], ["angin_kw", 0, 500, 10, 50], ["baterai_kwh", 0, 2000, 20, 400], ["diesel_kw", 0, 300, 10, 80], ["beban_harian_kwh", 100, 3000, 50, 1200], ["porsi_geser", 0, 40, 1, 15]];
/* bentuk beban harian dengan puncak malam, dinormalkan ke rata-rata 1 (asumsi penyusun) */
const BENTUK = [0.6, 0.55, 0.5, 0.5, 0.55, 0.7, 0.9, 0.95, 0.9, 0.9, 0.95, 1, 1, 0.95, 0.95, 1, 1.1, 1.35, 1.7, 1.8, 1.65, 1.35, 1, 0.75];
const PROFIL = BENTUK.map((x) => (x * 24) / BENTUK.reduce((s, v) => s + v, 0));
const DIREKTORI = { pandansimo: "in_plth_pantai_baru", suana: "in_smart_microgrid_nusa_penida" }; // sudah ada di direktori inovasi
const SUSUNAN = [["surya_kw", "kW"], ["angin_kw", "kW"], ["baterai_kwh", "kWh"], ["diesel_kw", "kW"], ["hidro_kw", "kW"]];
const BELUM_LAPANGAN = ["logika-fuzzy", "prediktif", "penguatan"];
let D = null, el = null, C = null, wil = 0;
const V = Object.fromEntries(GESER.map(([k, , , , awal]) => [k, awal]));

const $ = (id) => el.querySelector("#" + id);
const srcHtml = (ids) => rujukHtml(ids, D.sumber);
const par = (k) => D.param?.[k]?.nilai;
const butirHtml = (kunci, v) => (L(v) ? `<div><dt>${esc(t(kunci))}</dt><dd>${esc(L(v))}</dd></div>` : "");
const hipHtml = () => hipPil({ cara: t("hbr.batas") });
const satuan = (k) => (k === "porsi_geser" ? "%" : k.endsWith("_kwh") ? "kWh" : "kW");

/* ---------- simulator ---------- */
function hitung() {
  C ??= cuaca({});
  const p = { ...V, profil_beban: PROFIL, porsi_geser: V.porsi_geser / 100, efisiensi: par("efisiensi_baterai"), kedalaman: par("kedalaman_pakai"), liter_kwh: par("diesel_liter_kwh") };
  const b = { surya: par("capex_surya_usd_kw"), angin: par("capex_angin_usd_kw"), baterai: par("capex_baterai_usd_kwh"), opex: par("opex_persen") / 100, solar_liter: par("harga_solar_usd_liter"), umur: par("umur_tahun") };
  return [false, true].map((cerdas) => {
    const h = simulasi(p, C, cerdas);
    return { h, biaya: biayaListrik(p, h, { ...b, kendali: cerdas ? (par("capex_kendali_usd") * (V.surya_kw + V.angin_kw + V.diesel_kw)) / 1000 : 0 }) };
  });
}
const pct = (v) => v == null ? t("rsk.belum") : `${angka(v * 100, { desimal: 1 })}%`;
function hasilHtml([a, c]) {
  const tahun = 365 / C.hari, hemat = a.h.liter_tahun - c.h.liter_tahun;
  const baris = [
    ["terbarukan", pct(a.h.porsi_terbarukan), pct(c.h.porsi_terbarukan)],
    ["solar", angka(Math.round(a.h.liter_tahun)), angka(Math.round(c.h.liter_tahun))],
    ["jam", angka(Math.round(a.h.jam_diesel * tahun)), angka(Math.round(c.h.jam_diesel * tahun))],
    ["buang", pct(a.h.porsi_terbuang), pct(c.h.porsi_terbuang)],
    ["padam", pct(a.h.porsi_padam), pct(c.h.porsi_padam)],
    ["kwh", Number.isFinite(a.biaya.per_kwh) ? `USD ${angka(a.biaya.per_kwh, { desimal: 3 })}` : t("kjp.belum"), Number.isFinite(c.biaya.per_kwh) ? `USD ${angka(c.biaya.per_kwh, { desimal: 3 })}` : t("kjp.belum")],
    ["modal", uang(a.biaya.modal_awal), uang(c.biaya.modal_awal)],
  ];
  const kep = [t("hbr.k.ukuran"), t("hbr.biasa"), t("hbr.cerdas")];
  return `<p class="hbr-utama"><b>${esc(angka(Math.round(Math.abs(hemat))))}</b> <span>${esc(t(hemat >= 0 ? "hbr.hemat" : "hbr.boros", { p: a.h.liter_tahun ? angka((Math.abs(hemat) / a.h.liter_tahun) * 100, { desimal: 0 }) : "0" }))}</span> ${hipHtml()}</p>
    <div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("hbr.j.hasil"))}"><table class="jm-tabel hbr-tabel" data-urut="tidak"><thead><tr>${kep.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody>${baris.map(([k, x, y]) => `<tr><td>${esc(t("hbr.h." + k))}</td><td class="jm-num" data-label="${esc(kep[1])}">${esc(x)}</td><td class="jm-num" data-label="${esc(kep[2])}">${esc(y)}</td></tr>`).join("")}</tbody></table></div>`;
}
/* tujuh hari pertama, dirata-rata per beberapa jam supaya garisnya terbaca */
function grafik(id, h, judul) {
  const langkah = el.clientWidth < 700 ? 6 : 3, baris = [];
  for (let i = 0; i + langkah <= 168; i += langkah) {
    const s = h.deret.slice(i, i + langkah), rata = (k) => s.reduce((n, x) => n + x[k], 0) / langkah;
    baris.push({ label: t("hbr.jam", { h: Math.floor(i / 24) + 1, j: String(i % 24).padStart(2, "0") }), beban: rata("beban"), surya: rata("surya"), angin: rata("angin"), diesel: rata("diesel") });
  }
  return lukis($(id), "garis", { baris, seri: ["beban", "surya", "angin", "diesel"].map((k) => ({ k, nama: t("hbr.s." + k) })) }, { judul, satuan: "kW", d: 0, ringkas: true });
}
function simulasiUlang() {
  const r = hitung();
  $("hbrHasil").innerHTML = hasilHtml(r);
  grafik("hbrGfBiasa", r[0].h, t("hbr.gf", { k: t("hbr.biasa") }));
  grafik("hbrGfCerdas", r[1].h, t("hbr.gf", { k: t("hbr.cerdas") }));
}
const geserHtml = ([k, min, maks, langkah]) => `<div class="hbr-geser"><label for="hbr-${esc(k)}">${esc(t("hbr.g." + k))}</label><output id="hbr-o-${esc(k)}" for="hbr-${esc(k)}">${esc(angka(V[k]))} ${esc(satuan(k))}</output><input type="range" id="hbr-${esc(k)}" data-hbr="${esc(k)}" min="${Number(min)}" max="${Number(maks)}" step="${Number(langkah)}" value="${Number(V[k])}"></div>`;
const paramHtml = () => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("hbr.asumsi"))}"><table class="jm-tabel hbr-tabel" data-urut="tidak"><thead><tr>${["hbr.k.asumsi", "hbr.k.nilai", "hbr.k.rentang", "hbr.k.dasar"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${Object.entries(D.param).map(([k, v]) => `<tr><td>${esc(t("hbr.p." + k))}</td><td class="jm-num" data-label="${esc(t("hbr.k.nilai"))}">${esc(nf(v.nilai))} ${esc(L(v.satuan))}</td><td class="jm-num" data-label="${esc(t("hbr.k.rentang"))}">${ada(v.min) && ada(v.maks) ? esc(t("int.rentang", { a: nf(v.min), b: nf(v.maks) })) : esc(t("kjp.belum"))}</td><td data-label="${esc(t("hbr.k.dasar"))}">${esc(L(v.dasar))} ${buktiPilHtml(v.bukti)} ${srcHtml(v.sumber)}</td></tr>`).join("")}</tbody></table></div>`;
const simHtml = () => exHtml({ id: "hbr-sim", ikon: "kalkulator", topik: t("hbr.ey.sim"), judulHtml: esc(t("hbr.j.sim")), subHtml: esc(t("hbr.s.sim")),
  isiHtml: `<div class="hbr-sim"><div class="hbr-kendali" role="group" aria-label="${esc(t("hbr.kendali"))}">${GESER.map((g) => geserHtml(g)).join("")}</div><div id="hbrHasil" aria-live="polite"></div></div>
    <div class="hbr-dua"><div id="hbrGfBiasa"></div><div id="hbrGfCerdas"></div></div>
    <p class="hbr-batas"><span class="jm-pil jm-pil-warn">${esc(t("an.hipotesis"))}</span><span>${esc(t("hbr.batas"))}</span></p>
    <details class="an-cara"><summary>${ikon("info", 16)}${esc(t("hbr.asumsi"))}</summary><p>${esc(t("hbr.asumsi_ket"))}</p>${paramHtml()}</details>` });

/* ---------- bahasan ---------- */
const TINGKAT = ["primer", "sekunder", "tersier"];
const kendaliHtml = (k) => `<article class="pnr-terap"><header><h3>${esc(L(k.nama))} ${srcHtml(k.sumber)}</h3><p class="pnr-tanda"><span class="pnr-tek">${esc(t("hbr.tingkat." + k.tingkat))}</span>${pilBuktiHtml(k.jenis_bukti)}</p></header>
  <p>${esc(L(k.cara))}</p><dl class="pnr-butir">${butirHtml("hbr.b.data", k.butuh_data)}${butirHtml("hbr.b.hasil", k.hasil)}${ada(k.nilai) ? `<div><dt>${esc(t("hbr.b.angka"))}</dt><dd><b>${esc(nf(k.nilai))}</b> ${esc(L(k.satuan))}</dd></div>` : ""}</dl></article>`;
const susunanHtml = (s) => SUSUNAN.filter(([k]) => ada(s?.[k]) && s[k] > 0).map(([k, u]) => `<span class="pnr-tek">${esc(t("hbr.su." + k))} ${esc(nf(s[k]))} ${esc(u)}</span>`).join("") || `<span class="jm-bantu">${esc(t("hbr.su_kosong"))}</span>`;
const kasusHtml = (k) => `<article class="pnr-kasus"><header><h3>${esc(k.nama)} ${srcHtml(k.sumber)}</h3><span class="jm-pil jm-pil-mati">${esc(L(k.status))}</span></header>
  <p class="pnr-lokasi">${ikon("lokasi", 16)}<span>${esc([L(k.lokasi), k.prov || k.negara].filter(Boolean).join(", "))}${k.tahun ? `, ${esc(k.tahun)}` : ""}</span></p><p class="pnr-tanda">${susunanHtml(k.susunan)}</p>
  <dl class="pnr-butir">${butirHtml("pnr.b.hasil", k.hasil)}</dl><p class="pnr-pelajaran"><b>${esc(t("pnr.b.pelajaran"))}</b> ${esc(L(k.pelajaran))}</p>
  ${DIREKTORI[k.id] ? `<p class="pnr-taut"><a class="jm-tbl jm-tbl-kecil" href="/direktori?tampil=inovasi&amp;id=${esc(DIREKTORI[k.id])}">${ikon("daftar2", 16)}<span>${esc(t("hbr.di_direktori"))}</span></a></p>` : ""}</article>`;
function salingIsi() {
  const s = D.saling_isi[wil], bln = new Intl.DateTimeFormat(bahasa(), { month: "short" });
  $("hbrKor").textContent = ada(s.korelasi) ? t("hbr.korelasi", { r: angka(s.korelasi, { desimal: 2 }) }) : t("kjp.belum");
  $("hbrKorSrc").innerHTML = srcHtml(s.sumber);
  return lukis($("hbrGfSaling"), "garis", { baris: Array.from({ length: 12 }, (_, i) => ({ label: bln.format(new Date(2026, i, 1)), surya: s.surya_bulan?.[i] ?? null, angin: s.angin_bulan?.[i] ?? null })), seri: [{ k: "surya", nama: t("hbr.s.surya") }, { k: "angin", nama: t("hbr.s.angin") }] }, { judul: t("hbr.gf_saling", { w: L(s.wilayah) }), satuan: t("hbr.relatif"), d: 2, ringkas: true });
}

function gambar() {
  if (!D) { el.innerHTML = exHtml({ id: "hbr-ringkas", ikon: "angin", topik: t("hbr.ey"), judulHtml: esc(t("hbr.j_kosong")), isiHtml: `<p class="jm-bantu">${esc(t("hbr.belum"))}</p>` }); return; }
  const lap = D.kendali.filter((k) => k.jenis_bukti === "lapangan").length, ujiSaja = D.kendali.filter((k) => BELUM_LAPANGAN.includes(k.id));
  const ubin = [[D.kasus_indonesia.length, "hbr.u.kasus"], [D.kasus_dunia.length, "hbr.u.dunia"], [D.kendali.length, "hbr.u.kendali"], [lap, "hbr.u.lapangan"]];
  const chipHtml = (s, i) => `<button type="button" data-hbr-wil="${Number(i)}" aria-pressed="${i === wil ? "true" : "false"}"><span>${esc(L(s.wilayah))}</span></button>`;
  el.innerHTML = exHtml({ id: "hbr-ringkas", ikon: "angin", topik: t("hbr.ey"), judulHtml: esc(t("hbr.j", { n: angka(D.kasus_indonesia.length), k: angka(D.kendali.length), l: angka(lap) })),
    isiHtml: `<dl class="pnr-angka">${ubin.map(([v, k]) => `<div><dd><b>${esc(angka(v))}</b></dd><dt>${esc(t(k))}</dt></div>`).join("")}</dl><p>${esc(L(D.ringkas))}</p>
      ${ujiSaja.length ? `<p class="hbr-batas"><span>${esc(t("hbr.belum_lapangan"))}</span>${ujiSaja.map((k) => `<span class="hbr-bk">${esc(L(k.nama))} ${pilBuktiHtml(k.jenis_bukti)}</span>`).join("")}</p>` : ""}` })
    + simHtml()
    + exHtml({ id: "hbr-kendali", ikon: "status", topik: t("hbr.ey.kendali"), judulHtml: esc(t("hbr.j.kendali", { n: angka(D.kendali.length), l: angka(lap) })), subHtml: esc(t("hbr.s.kendali")),
      isiHtml: TINGKAT.map((g) => { const a = D.kendali.filter((k) => k.tingkat === g); return a.length ? `<h3 class="int-label">${esc(t("hbr.tingkat_j." + g))}</h3><div class="pnr-daftar pnr-dua">${a.map((k) => kendaliHtml(k)).join("")}</div>` : ""; }).join("") })
    + exHtml({ id: "hbr-kasus", ikon: "lokasi", topik: t("hbr.ey.kasus"), judulHtml: esc(t("hbr.j.kasus", { n: angka(D.kasus_indonesia.length) })), subHtml: esc(t("hbr.s.kasus")),
      isiHtml: `<div class="pnr-daftar pnr-dua">${D.kasus_indonesia.map((k) => kasusHtml(k)).join("")}</div><details class="an-cara"><summary>${ikon("globe", 16)}${esc(t("hbr.dunia", { n: angka(D.kasus_dunia.length) }))}</summary><div class="pnr-daftar pnr-dua">${D.kasus_dunia.map((k) => kasusHtml(k)).join("")}</div></details>` })
    + (D.saling_isi?.length ? exHtml({ id: "hbr-saling", ikon: "grafik", topik: t("hbr.ey.saling"), judulHtml: esc(t("hbr.j.saling", { n: angka(D.saling_isi.length) })), subHtml: esc(t("hbr.s.saling")),
      isiHtml: `<div class="jm-seg pnr-saring" role="group" aria-label="${esc(t("hbr.wilayah"))}">${D.saling_isi.map((s, i) => chipHtml(s, i)).join("")}</div><p class="hbr-kor"><b id="hbrKor"></b> <span id="hbrKorSrc"></span></p><div id="hbrGfSaling"></div>` }) : "")
    + exHtml({ id: "hbr-rancang", ikon: "centang", topik: t("hbr.ey.rancang"), judulHtml: esc(t("hbr.j.rancang", { n: angka(D.rancang.length) })),
      isiHtml: `<ol class="pnr-langkah">${D.rancang.toSorted((a, b) => a.urut - b.urut).map((x) => `<li><span class="pnr-no">${angka(x.urut)}</span><div><p>${esc(L(x.isi))}</p></div></li>`).join("")}</ol>
        <h3 class="int-label">${esc(t("hbr.j.arsitektur"))}</h3><div class="pnr-daftar pnr-dua">${D.arsitektur.map((a) => `<article class="pnr-terap"><header><h3>${esc(L(a.nama))} ${srcHtml(a.sumber)}</h3></header><dl class="pnr-butir">${butirHtml("hbr.b.kapan", a.kapan)}${butirHtml("hbr.b.lebih", a.kelebihan)}${butirHtml("hbr.b.kurang", a.kekurangan)}</dl></article>`).join("")}</div>
        <h3 class="int-label">${esc(t("hbr.j.gagal", { n: angka(D.gagal_karena.length) }))}</h3><div class="jm-gulir"><table class="jm-tabel pnr-hambatan"><thead><tr><th scope="col">${esc(t("hbr.k.gagal"))}</th><th scope="col">${esc(t("hbr.k.cegah"))}</th></tr></thead><tbody>${D.gagal_karena.map((g) => `<tr><td data-label="${esc(t("hbr.k.gagal"))}">${esc(L(g.isi))} ${srcHtml(g.sumber)}</td><td data-label="${esc(t("hbr.k.cegah"))}">${esc(L(g.cegah))}</td></tr>`).join("")}</tbody></table></div>
        <details class="an-cara"><summary>${ikon("gedung", 16)}${esc(t("hbr.pemain", { n: angka(D.pemain.length) }))}</summary><ul class="hbr-pemain">${D.pemain.map((p) => `<li><b>${esc(p.nama)}</b>${p.negara ? `, ${esc(p.negara)}` : ""}: ${esc(L(p.peran))} ${srcHtml(p.sumber)}</li>`).join("")}</ul></details>
        <details class="an-cara"><summary>${ikon("tanya", 16)}${esc(t("hbr.celah", { n: angka(D.celah.length) }))}</summary><ul class="hbr-pemain">${D.celah.map((c) => `<li>${esc(L(c))}</li>`).join("")}</ul></details>
        <details class="an-cara"><summary>${ikon("buku", 16)}${esc(t("pnr.sumber_n", { n: angka(Object.keys(D.sumber).length) }))}</summary>${daftarSumberHtml(D.sumber)}</details>` });
  simulasiUlang();
  if (D.saling_isi?.length) salingIsi();
}

export async function pasang(wadah) {
  el = wadah;
  D = await fetch("/data/hibrida.json", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (D && !(D.param && D.kendali?.length)) D = null;
  gambar();
  const ulang = debounce(() => nanti(simulasiUlang), 150);
  el.addEventListener("input", (e) => {
    const k = e.target.dataset?.hbr; if (!k) return;
    V[k] = +e.target.value;
    $("hbr-o-" + k).textContent = `${angka(V[k])} ${satuan(k)}`; // chrome urgent
    ulang();
  });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-hbr-wil]"); if (!b) return;
    wil = +b.dataset.hbrWil;
    for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(x === b)); // chrome urgent
    nanti(salingIsi);
  });
  document.addEventListener("jm:bahasa", () => nanti(gambar));
}
