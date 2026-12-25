/* Tab "Hitung jalannya" dan "Dampak dan penghematan" di /jalan-uruguay. Rumus: /inti/jalan_terbarukan.js (jalan, hemat, gantiEnergi), tidak disalin.
   Masukan: /data/uruguay/model.json dan dampak.json; bila belum terbit, tab menulis "belum tersedia".
   Batas model (kepala berkas rumus): satu hari rata-rata, tanpa musim, tanpa awan berhari-hari, tanpa aliran listrik antarpulau. Semua hasil berlabel hipotesis.
   INP: angka di samping penggeser berubah seketika; hitung ulang dan grafik menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { hipPil } from "/inti/bukti.js";
import { SUMBER } from "/inti/jalan_terbarukan.js";
import { L, ada, nf, uang, rujukHtml, buktiPilHtml, lukis } from "/kajian_program_alat.js";
import { muatUru, belumHtml, pct, nilaiNya, celahHtml, O, BAWAAN, WARNA, modelSiap, hitungJalan, hitungDampak, ukurHtml, klaimHtml, lukisArea } from "/jalan_uruguay_alat.js";

let M = null, DP = null, pilih = "";
const KOL_TEK = ["teknologi", "capex", "capex2040", "fk", "dasar"], KOL_SEKTOR = ["sektor", "energi", "listrik", "bisa", "hemat", "bukti", "dasar"];
const tek = (id) => M.teknologi.find((x) => x.id === id);
const srcHtml = (ids) => rujukHtml(ids, M.sumber);
const dpSrcHtml = (ids) => rujukHtml(ids, DP?.sumber);
const miliar = (v) => uang(ada(v) ? v * 1e9 : null);
const satuanTeks = (s) => String(s ?? "").replace("usd", "USD").replace("kwh", "kWh").replace("kw", "kW").replace("/", " per ");
const rataTumbuh = () => M.sistem.reduce((s, x) => s + x.tumbuh * x.listrik_twh, 0) / M.sistem.reduce((s, x) => s + x.listrik_twh, 0);

/* ---------- tab 3: kendali ---------- */
const KENDALI = () => {
  const s = tek("surya").capex, b = tek("baterai").capex;
  return [
    { k: "akhir", min: 2035, maks: 2060, step: 1, nilai: O.akhir, teks: (v) => String(v) },
    { k: "porsi", min: 50, maks: 100, step: 1, nilai: Math.round(O.porsi * 100), teks: (v) => `${angka(v)}%`, simpan: (v) => v / 100 },
    { k: "tumbuh", min: 1, maks: 8, step: 0.1, nilai: +((O.tumbuh ?? rataTumbuh()) * 100).toFixed(1), teks: (v) => (O.tumbuh == null ? t("jru.g.tumbuh_bawaan", { p: angka(v, { desimal: 1 }) }) : `${angka(v, { desimal: 1 })}%`), simpan: (v) => v / 100, tepi: (v) => `${angka(v)}%` },
    { k: "surya", min: s.min, maks: s.maks, step: 10, nilai: O.surya ?? s.nilai, teks: (v) => t("jru.g.usd_kw", { v: angka(v) }), sumber: tek("surya").sumber },
    { k: "baterai", min: b.min, maks: Math.max(b.maks, b.katalog ?? 0), step: 1, ket: t("jru.g.baterai_ket", { a: angka(b.nilai), b: angka(b.katalog ?? b.maks) }), nilai: O.baterai ?? b.nilai, teks: (v) => t("jru.g.usd_kwh", { v: angka(v) }), sumber: tek("baterai").sumber },
  ];
};
const geserHtml = (g) => `<div class="kjp-geser"><label for="jrg-${esc(g.k)}">${esc(t("jru.g." + g.k))}</label><output id="jrgo-${esc(g.k)}" for="jrg-${esc(g.k)}">${esc(g.teks(g.nilai))}</output>
  <input type="range" id="jrg-${esc(g.k)}" data-k="${esc(g.k)}" min="${Number(g.min)}" max="${Number(g.maks)}" step="${Number(g.step)}" value="${Number(g.nilai)}" aria-valuetext="${esc(g.teks(g.nilai))}">
  <p class="kjp-geser-ket"><span>${esc((g.tepi ?? g.teks)(g.min))}</span>${g.sumber ? srcHtml(g.sumber) : ""}<span>${esc((g.tepi ?? g.teks)(g.maks))}</span></p>${g.ket ? `<p class="jm-bantu">${esc(g.ket)}</p>` : ""}</div>`;

const hasilHtml = (j) => {
  const z = j.baris.at(-1), a = j.baris[0], total = SUMBER.reduce((s, k) => s + z.gw[k], 0);
  const kpiHtml = (nilai, satuan, label, ket = "") => `<div><dd><b>${esc(nilai)}</b> <span>${esc(satuan)}</span></dd><dt>${esc(label)}</dt>${ket ? `<small>${esc(ket)}</small>` : ""}</div>`;
  return kpiHtml(pct(z.porsi, 0), "", t("jru.h.porsi", { tahun: z.tahun }), t("jru.h.porsi_kini", { p: pct(a.porsi, 0), tahun: a.tahun }))
    + kpiHtml(nf(z.twh, 0), "TWh", t("jru.h.twh", { tahun: z.tahun }))
    + kpiHtml(nf(total, 0), "GW", t("jru.h.kapasitas"), t("jru.h.kapasitas_kini", { v: nf(SUMBER.reduce((s, k) => s + a.gw[k], 0), 0) }))
    + kpiHtml(nf(z.gw.surya, 0), "GWp", t("jru.h.surya"))
    + kpiHtml(nf(z.baterai_gwh, 0), "GWh", t("jru.h.baterai"))
    + kpiHtml(miliar(j.dana), "", t("jru.h.dana", { a: a.tahun, b: z.tahun }), t("jru.h.dana_tahun", { v: miliar(j.dana_tahun) }))
    + kpiHtml(nf(j.lahan_ha / 1000, 0), t("jru.sat.ribu_ha"), t("jru.h.lahan"), t("jru.h.lahan_ket"))
    + kpiHtml(nf(j.kerja_puncak / 1000, 0), t("jru.sat.ribu_orang"), t("jru.h.kerja"));
};
const sistemHtml = (s, j) => { const h = j.sistem[s.id]; return `<button type="button" class="jru-sistem" data-sistem="${esc(s.id)}" aria-pressed="${s.id === pilih ? "true" : "false"}"><b>${esc(L(s.nama))}</b><span>${esc(t("jru.sis.listrik", { v: nf(h.twh, 0) }))}</span><span>${esc(t("jru.sis.surya", { v: nf(h.gw.surya, 1) }))}</span><span>${esc(t("jru.sis.baterai", { v: nf(h.baterai_gwh, 0) }))}</span></button>`; };

function hari(el, j) {
  const s = M.sistem.find((x) => x.id === pilih) ?? M.sistem[0], k = j.sistem[s.id].kurva;
  const baris = k.beban.map((b, i) => ({ label: String(i).padStart(2, "0"), datar: k.datar, surya: k.surya[i], beban: b, baterai: k.datar + k.surya[i] - b }));
  lukisArea(el.querySelector("#jruHari"), { baris, seri: [{ k: "datar", w: "tetap", nama: t("jru.hr.tetap") }, { k: "surya", w: "surya", nama: t("jru.hr.surya") }], garis: { k: "beban", nama: t("jru.hr.beban") }, pita: { k: "baterai", nama: t("jru.hr.baterai"), naik: t("jru.hr.isi"), turun: t("jru.hr.pakai") } },
    { judul: t("jru.j.hari", { nama: L(s.nama), tahun: O.akhir }), satuan: "GW", sumbu: t("jru.k.jam"), d: 1 });
  el.querySelector("#jruHariJ").textContent = t("jru.j.hari", { nama: L(s.nama), tahun: O.akhir });
}
function segarkan(el) {
  const j = hitungJalan(M), n = j.baris.length, lompat = Math.max(1, Math.ceil(n / (el.clientWidth < 600 ? 7 : 13)));
  el.querySelector("#jruHasil").innerHTML = hasilHtml(j);
  el.querySelector("#jruSistem").innerHTML = M.sistem.map((s) => sistemHtml(s, j)).join("");
  hari(el, j);
  return lukis(el.querySelector("#jruKap"), "tumpuk", { baris: j.baris.filter((_, i) => (n - 1 - i) % lompat === 0).map((b) => ({ label: String(b.tahun), ...b.gw })), seri: SUMBER.map((k) => ({ k, w: WARNA[k], nama: t("jru.s." + k) })) }, { judul: t("jru.j.kap"), satuan: "GW", d: 0 });
}

const tekBarisHtml = (x) => `<tr><td data-label="${esc(t("jru.k.teknologi"))}"><b>${esc(L(x.nama))}</b> ${srcHtml(x.sumber)}</td><td class="jm-num" data-label="${esc(t("jru.k.capex"))}">${esc(nf(x.capex?.nilai))} <small>${esc(satuanTeks(x.capex?.satuan))}</small></td><td class="jm-num" data-label="${esc(t("jru.k.capex2040"))}">${esc(nf(x.capex_2040))}</td><td class="jm-num" data-label="${esc(t("jru.k.fk"))}">${esc(pct(x.faktor_kapasitas))}</td><td data-label="${esc(t("jru.k.dasar"))}">${esc(L(x.dasar))}</td></tr>`;
const lainHtml = (x) => `<li><b>${esc(L(x.nama))}</b>, ${esc(x.penerbit ?? "")}${x.tahun ? `, ${esc(x.tahun)}` : ""} ${srcHtml(x.sumber)}</li>`;

function hitung(el) {
  if (!modelSiap(M)) { el.innerHTML = exHtml({ id: "jru-model", ikon: "kalkulator", topik: t("jru.ey.model"), judulHtml: esc(t("jru.j.model")), isiHtml: belumHtml("jru.model_belum") }); return; }
  pilih = pilih || M.sistem.toSorted((a, b) => b.listrik_twh - a.listrik_twh)[0].id;
  el.innerHTML = exHtml({ id: "jru-model", ikon: "kalkulator", topik: t("jru.ey.model"), judulHtml: `${esc(t("jru.j.model"))} ${hipPil()}`, subHtml: esc(t("jru.s.model")),
    aksiHtml: `<button type="button" class="jm-tbl jm-tbl-kecil" data-jru="reset">${ikon("balik", 16)}<span>${esc(t("kjp.reset"))}</span></button>`,
    isiHtml: `<div class="kjp-model"><div class="kjp-model-kiri"><h3>${esc(t("jru.kendali"))}</h3><div class="kjp-geser-deret" id="jruGeser">${KENDALI().map((g) => geserHtml(g)).join("")}</div></div><div class="kjp-model-kanan"><dl class="pnr-angka kjp-hasil" id="jruHasil" aria-live="polite"></dl></div></div>
      <ul class="jru-batas"><li>${ikon("peringatan", 16)}<b>${esc(t("jru.batas"))}</b></li>${[1, 2, 3, 4].map((i) => `<li>${esc(t("jru.batas." + i))}</li>`).join("")}</ul>` })
    + exHtml({ id: "jru-kap", ikon: "grafik", topik: t("jru.ey.kap"), judulHtml: `${esc(t("jru.j.kap"))} ${hipPil()}`, subHtml: esc(t("jru.s.kap")), isiHtml: `<div id="jruKap"></div>` })
    + exHtml({ id: "jru-hari", ikon: "jam", topik: t("jru.ey.hari"), judulHtml: `<span id="jruHariJ"></span> ${hipPil()}`, subHtml: esc(t("jru.s.hari")),
      isiHtml: `<div class="jru-sistem-deret" id="jruSistem" role="group" aria-label="${esc(t("jru.sis.pilih"))}"></div><div id="jruHari"></div>` })
    + exHtml({ id: "jru-asumsi", ikon: "metode", topik: t("jru.ey.asumsi"), judulHtml: esc(t("jru.j.asumsi", { n: angka(M.teknologi.length) })), 
      isiHtml: `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("jru.ey.asumsi"))}"><table class="jm-tabel kjp-tabel"><thead><tr>${KOL_TEK.map((k) => `<th scope="col">${esc(t("jru.k." + k))}</th>`).join("")}</tr></thead><tbody>${M.teknologi.map((x, i) => tekBarisHtml(x, i)).join("")}</tbody></table></div>
        ${(M.kajian_lain || []).length ? `<details class="an-cara"><summary>${ikon("kajian", 16)}${esc(t("jru.kajian_lain", { n: angka(M.kajian_lain.length) }))}</summary><ul class="kjp-daftar">${M.kajian_lain.map((x, i) => lainHtml(x, i)).join("")}</ul></details>` : ""}${celahHtml(M)}`, kakiHtml: srcHtml([...new Set(M.teknologi.flatMap((x) => x.sumber ?? []))]) });
  const ulang = () => nanti(() => segarkan(el));
  el.oninput = (e) => {
    const i = e.target.closest("input[type=range]"); if (!i) return;
    const g = KENDALI().find((x) => x.k === i.dataset.k), v = +i.value;
    O[g.k] = g.simpan ? g.simpan(v) : v;
    const teks = g.teks(v); el.querySelector("#jrgo-" + g.k).textContent = teks; i.setAttribute("aria-valuetext", teks); // chrome urgent
    ulang();
  };
  el.onclick = (e) => {
    const s = e.target.closest("[data-sistem]");
    if (s) { pilih = s.dataset.sistem; for (const b of el.querySelectorAll("[data-sistem]")) b.setAttribute("aria-pressed", String(b === s)); nanti(() => hari(el, hitungJalan(M))); return; }
    if (e.target.closest('[data-jru="reset"]')) { Object.assign(O, BAWAAN); el.querySelector("#jruGeser").innerHTML = KENDALI().map((g) => geserHtml(g)).join(""); ulang(); }
  };
  return segarkan(el);
}

/* ---------- tab 4: dampak dan penghematan ---------- */
const sektorHtml = (s) => `<tr><td data-label="${esc(t("jru.k.sektor"))}"><b>${esc(L(s.nama))}</b> ${dpSrcHtml(s.sumber)}</td><td class="jm-num" data-label="${esc(t("jru.k.energi"))}">${esc(nf(s.energi, 0))}</td><td class="jm-num" data-label="${esc(t("jru.k.listrik"))}">${esc(nf(s.listrik, 0))}</td><td class="jm-num" data-label="${esc(t("jru.k.bisa"))}">${esc(pct(nilaiNya(s.bisa_listrik), 0))}</td><td class="jm-num" data-label="${esc(t("jru.k.hemat"))}">${esc(nf(nilaiNya(s.hemat)))}</td><td data-label="${esc(t("jru.k.bukti"))}">${buktiPilHtml(s.bukti)}</td><td data-label="${esc(t("jru.k.dasar"))}">${esc(L(s.dasar))}</td></tr>`;
const pisahHtml = (p) => `<article class="pnr-terap"><header><h3>${esc(L(p.nama))} ${dpSrcHtml(p.sumber)}</h3><p class="pnr-tanda">${buktiPilHtml(p.bukti)}</p></header><p class="jru-klaim-angka"><b>${esc(nf(p.kini?.nilai))}</b> <span>${esc(L(p.kini?.satuan))}${p.kini?.tahun ? `, ${esc(p.kini.tahun)}` : ""}</span></p>
  <dl class="pnr-butir">${ada(p.per_satuan?.nilai) ? `<div><dt>${esc(t("jru.k.per_satuan"))}</dt><dd>${esc(nf(p.per_satuan.nilai))} ${esc(L(p.per_satuan.satuan))} (${esc(t("kjp.rentang", { a: nf(p.per_satuan.min), b: nf(p.per_satuan.maks) }))})</dd></div>` : ""}<div><dt>${esc(t("jru.k.cara"))}</dt><dd>${esc(L(p.cara_hitung))}</dd></div><div class="jru-jebak"><dt>${ikon("peringatan", 14)} ${esc(t("jru.k.jebak"))}</dt><dd>${esc(L(p.jebakan_hitung_ganda))}</dd></div></dl></article>`;
const uruHematHtml = (x) => `<div><dd><b>${esc(nf(x.nilai))}</b> <span>${esc(L(x.satuan))}</span></dd><dt>${esc(L(x.isi))}</dt><small>${esc([x.tahun, ...new Set((x.sumber || []).map((s) => DP.sumber?.[s]?.penerbit).filter(Boolean))].filter((v) => v != null).join(", "))} ${dpSrcHtml(x.sumber)}</small></div>`;

function dampak(el, U) {
  if (!modelSiap(M)) { el.innerHTML = exHtml({ id: "jru-ganti", ikon: "sasaran", topik: t("jru.ey.ganti"), judulHtml: esc(t("jru.j.ganti0")), isiHtml: belumHtml("jru.model_belum") }); return; }
  const j = hitungJalan(M), z = j.baris.at(-1), a = j.baris[0], d = hitungDampak(M, DP, j), e = d.energi, h = d.hemat, ub = DP?.uruguay_banding;
  const kpiHtml = (nilai, label, ket = "", kelas = "") => `<div class="${esc(kelas)}"><dd><b>${esc(nilai)}</b></dd><dt>${esc(label)}</dt>${ket ? `<small>${esc(ket)}</small>` : ""}</div>`;
  el.innerHTML = `<p class="kjp-catatan">${hipPil()} <span>${esc(t("jru.dampak_ket", { tahun: z.tahun, p: pct(O.porsi, 0) }))} <a href="#hitung">${esc(t("jru.ubah_kendali"))}</a></span></p>`
    + exHtml({ id: "jru-ganti", ikon: "sasaran", topik: t("jru.ey.ganti"), judulHtml: `${esc(e ? t("jru.j.ganti", { a: pct(z.porsi, 0), b: pct(e.porsi_terbarukan, 0) }) : t("jru.j.ganti1", { a: pct(z.porsi, 0) }))} ${hipPil()}`, subHtml: esc(t("jru.s.ganti")),
      isiHtml: `<div class="kjp-dua"><div><h3>${esc(t("jru.indonesia"))}, ${esc(z.tahun)}</h3>${ukurHtml([{ label: t("jru.m.listrik_diganti"), v: z.porsi, ket: t("jru.h.porsi_kini", { p: pct(a.porsi, 0), tahun: a.tahun }), kelas: "jru-ukur-utama" }, { label: t("jru.m.tanpa_pindah"), v: e?.porsi_tanpa_pindah, ket: t("jru.m.tanpa_pindah_ket") }, { label: t("jru.m.dengan_pindah"), v: e?.porsi_terbarukan, ket: e ? t("jru.m.dengan_pindah_ket", { a: pct(d.energi_min?.porsi_terbarukan, 0), b: pct(d.energi_maks?.porsi_terbarukan, 0), p: pct(e.turun, 0) }) : "" }])}<p class="jru-dua-ket">${esc(t("jru.ganti_syarat", { p: pct(z.porsi, 0) }))}</p></div>
        <div><h3>${esc(t("jru.uruguay"))}${ub?.tahun ? `, ${esc(ub.tahun)}` : ""} ${dpSrcHtml(ub?.sumber)}</h3>${ukurHtml([{ label: t("jru.m.listrik"), v: ub?.porsi_listrik_terbarukan, kelas: "jru-ukur-utama" }, { label: t("jru.m.energi"), v: ub?.porsi_terbarukan_di_seluruh_energi }, { label: t("jru.m.porsi_listrik"), v: ub?.porsi_listrik_di_energi_akhir }])}<p class="jm-bantu">${esc(L(ub?.dasar) || t("jru.belum_data"))}</p></div></div>
        ${DP?.energi_akhir?.sektor?.length ? `<details class="an-cara"><summary>${ikon("tabel", 16)}${esc(t("jru.sektor_n", { n: angka(DP.energi_akhir.sektor.length), satuan: L(DP.energi_akhir.satuan) }))}</summary><div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("jru.k.sektor"))}"><table class="jm-tabel kjp-tabel"><thead><tr>${KOL_SEKTOR.map((k) => `<th scope="col">${esc(t("jru.k." + k))}</th>`).join("")}</tr></thead><tbody>${DP.energi_akhir.sektor.map((x, i) => sektorHtml(x, i)).join("")}</tbody></table></div></details>` : belumHtml()}` })
    + exHtml({ id: "jru-hemat", ikon: "koper", topik: t("jru.ey.hemat"), judulHtml: `${esc(h ? t("jru.j.hemat", { v: miliar(h.bersih), a: a.tahun, b: z.tahun }) : t("jru.j.hemat0"))} ${hipPil()}`, subHtml: esc(t("jru.s.hemat")),
      isiHtml: h ? `<div class="jru-neraca"><dl class="pnr-angka kjp-hasil">${kpiHtml(nf(h.diganti_twh, 0) + " TWh", t("jru.hm.diganti"))}${kpiHtml(miliar(h.bahan_bakar), t("jru.hm.bahan"), t("jru.hm.bahan_ket", { v: nf(d.bahan_bakar_usd_mwh) }))}${kpiHtml(miliar(h.operasi), t("jru.hm.operasi"))}${kpiHtml(miliar(h.bersih), t("jru.hm.bersih"), t("jru.hm.bersih_ket"), "jru-sorot")}${kpiHtml(t("jru.hm.emisi_v", { v: nf(h.emisi_mt, 0) }), t("jru.hm.emisi"))}</dl>
        <dl class="pnr-angka kjp-hasil jru-investasi">${kpiHtml(miliar(j.dana), t("jru.hm.investasi", { a: a.tahun, b: z.tahun }), t("jru.hm.investasi_ket"), "jru-sorot-b")}</dl></div><div id="jruGfHemat"></div>` : belumHtml() })
    + exHtml({ id: "jru-pisah", ikon: "silang", topik: t("jru.ey.pisah"), judulHtml: esc(t("jru.j.pisah", { n: angka(DP?.penghematan?.length ?? 0) })), subHtml: esc(t("jru.s.pisah")), isiHtml: DP?.penghematan?.length ? `<p class="jru-catat">${esc(t("jru.pisah_lpg"))}</p><div class="pnr-daftar pnr-dua jru-atas">${DP.penghematan.map((x, i) => pisahHtml(x, i)).join("")}</div>${celahHtml(DP)}` : belumHtml() })
    + exHtml({ id: "jru-uruhemat", ikon: "globe", topik: t("jru.ey.uruhemat"), judulHtml: esc(t("jru.j.uruhemat")), subHtml: esc(t("jru.s.uruhemat")),
      isiHtml: klaimHtml(U?.biaya, "hemat_pendukung", "hemat_pengkritik", U?.sumber, t("jru.klaim.hemat")) + (DP?.penghematan_uruguay?.length ? `<p class="jru-catat">${esc(t("jru.uruhemat_pihak"))}</p><dl class="pnr-angka pnr-angka-lebar jru-atas">${DP.penghematan_uruguay.map((x, i) => uruHematHtml(x, i)).join("")}</dl>` : belumHtml()) + `<p class="pnr-taut jru-atas"><a class="jm-tbl jm-tbl-kecil" href="/kalkulator-dampak">${ikon("berlian", 16)}<span>${esc(t("ps.h.kalkulator-dampak"))}</span></a></p>` });
  if (h) return lukis(el.querySelector("#jruGfHemat"), "garis", { baris: j.baris.map((b, i) => ({ label: String(b.tahun), bersih: +h.baris[i].bersih.toFixed(2), dana: +b.dana_total.toFixed(2) })), seri: [{ k: "bersih", nama: t("jru.hm.bersih_tahun") }, { k: "dana", nama: t("jru.hm.dana_tahun") }] }, { judul: t("jru.j.hemat_gf"), satuan: t("jru.sat.usd_miliar"), d: 1 });
}

export async function pasang(el, ctx, k) {
  [M, DP] = await Promise.all([muatUru("model"), muatUru("dampak")]);
  return k === "dampak" ? dampak(el, ctx.U) : hitung(el);
}
