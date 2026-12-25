/* /kenapa: kenapa energi terbarukan. Lima bagian: sejarah, iklim, biaya, banding, hidup. Data: /data/kenapa/<bagian>.json, dimuat per bagian.
   Biaya memuat hitungan "di mana lebih murah" (kenapa_lokasi.js) dari BPP PLN, atlas surya, dan asumsi /hitung. */
import { t, angka, bahasa, tanggal } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, ikon, nanti, galatHtml, hantuHtml, rupiah } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { batang, garis, kolom, dumbbell } from "/grafik.js";
import { lokasi, menang } from "/kenapa_lokasi.js";

const BAGIAN = [["sejarah", "jejak"], ["iklim", "globe"], ["biaya", "tag"], ["unggul", "banding"], ["hidup", "suka"]];
const isi = document.getElementById("isi"), SIMPAN = new Map(), L = (o) => (typeof o === "string" ? o : o?.[bahasa()] || o?.id || "");
let kini = BAGIAN[0][0];
const P = { bunga: 10, capex: 800, simpan: 0 }, S = { a: "surya", b: "batubara" };
const ambil = (u) => { if (!SIMPAN.has(u)) SIMPAN.set(u, fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); }).catch((e) => { SIMPAN.delete(u); throw e; })); return SIMPAN.get(u); };
const aman = (u) => (/^(https:\/\/|\/(?!\/))/.test(u || "") ? u : "");
const waktu = (w) => (w.length === 10 ? tanggal(w) : w);
const sumberHtml = (l) => `<details class="kn-sumber"><summary>${esc(t("jm.sumber"))} (${angka(l.length)})</summary><ul class="pg-sumber">${l.map((s) => `<li><a href="${esc(aman(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.nama)}</a>, ${esc(waktu(s.tanggal))}</li>`).join("")}</ul></details>`;
const bukaHtml = (x) => (x.href ? `<p class="kb-lanjut"><a class="jm-tbl jm-tbl-kecil" href="${esc(aman(x.href))}"><span>${esc(t("kn.buka"))}</span></a></p>` : "");
const butirHtml = (x) => `<article class="kn-butir" id="${esc(kini)}-${esc(x.k)}"><h3>${esc(L(x.judul ?? x.tanya))}</h3><p>${esc(L(x.isi ?? x.jawab))}</p>${bukaHtml(x)}${sumberHtml(x.sumber)}</article>`;
const seksiHtml = (kunci, dalamHtml, leadKunci) => `<section class="kn-seksi" aria-labelledby="kn-${esc(kunci)}"><h2 id="kn-${esc(kunci)}">${esc(t("kn.s." + kunci))}</h2>${leadKunci ? `<p class="kn-lead">${esc(t(leadKunci))}</p>` : ""}` + dalamHtml + "</section>";
const butirSeksiHtml = (kunci, a) => { const dalamHtml = `<div class="kn-kisi">${a.map((x) => butirHtml(x)).join("")}</div>`; return seksiHtml(kunci, dalamHtml); };

const des = (v) => { const m = Math.max(...v.filter((x) => x != null).map(Math.abs)); return v.every((x) => x == null || Number.isInteger(x)) ? 0 : m < 1 ? 2 : m < 100 ? 1 : 0; };
function deretHtml(g) {
  const x = g.x.map((v) => L(v)), d = des(g.seri.flatMap((s) => s.y)), label = L(g.judul), y = g.seri[0].y;
  const grafikHtml = g.bentuk === "garis" ? garis(x, g.seri.map((s, i) => ({ nama: L(s.nama), v: s.y, sorot: i === 0 })), { d, label })
    : (g.bentuk === "kolom" ? kolom : batang)(x.map((l, i) => ({ label: l, v: y[i] ?? 0, teks: angka(y[i], { desimal: d }) })), { d, label });
  return exHtml({ id: "dr-" + g.k, ikon: "grafik", tingkat: "h3", judulHtml: esc(label), subHtml: esc(L(g.satuan)), isiHtml: `<div class="kb-badan">` + grafikHtml + `<p>${esc(L(g.baca))}</p>${sumberHtml(g.sumber)}</div>` });
}
const grafikSeksiHtml = (a) => { const dalamHtml = `<div class="pg-galeri">${a.map((g) => deretHtml(g)).join("")}</div>`; return seksiHtml("grafik", dalamHtml); };

const sejarahHtml = (d) => {
  const peristiwaHtml = (x) => `<li class="kn-ps"><p class="kn-ps-w"><b>${esc(waktu(x.waktu))}</b><span class="jm-pil${x.tempat === "indonesia" ? " jm-pil-ok" : ""}">${esc(t("kn.t." + x.tempat))}</span></p><div><h3>${esc(L(x.judul))}</h3><p>${esc(L(x.isi))}</p><p class="kn-kenapa"><b>${esc(t("kn.penting"))}</b> ${esc(L(x.kenapa))}</p>${sumberHtml(x.sumber)}</div></li>`;
  const linimasaHtml = `<ol class="kn-linimasa">${d.peristiwa.map((x) => peristiwaHtml(x)).join("")}</ol><p class="kb-lanjut"><a class="jm-tbl" href="/sejarah"><span>${esc(t("kn.sejarah_id"))}</span></a></p>`;
  return butirSeksiHtml("pelajaran", d.pelajaran) + grafikSeksiHtml(d.deret) + seksiHtml("linimasa", linimasaHtml);
};
const iklimHtml = (d) => butirSeksiHtml("iklim", d.butir) + grafikSeksiHtml(d.deret);

const HASIL = { "lebih-murah": "ok", tergantung: "warn", "lebih-mahal": "bad" };
function bandingHtml(x) {
  const maks = Math.max(...x.angka.map((a) => a.tinggi)), px = (v) => ((v / maks) * 100).toFixed(1), rp = x.angka[0].satuan === "Rp/kWh", f = (v) => angka(v, { desimal: rp ? 0 : 1 });
  const barisHtml = x.angka.map((a, i) => `<li><span>${esc(L(a.nama))}</span><b>${esc(f(a.rendah))}${a.tinggi > a.rendah ? ` ${esc(t("kn.sampai"))} ${esc(f(a.tinggi))}` : ""}</b><svg viewBox="0 0 100 8" preserveAspectRatio="none" height="8" aria-hidden="true"><rect class="kn-alas" width="100" height="8"/><rect class="${i ? "kn-lawan" : "kn-ebt"}" x="${esc(px(a.rendah))}" width="${esc(Math.max(1.5, +px(a.tinggi - a.rendah)))}" height="8"/></svg></li>`).join("");
  return `<article class="kn-butir" id="biaya-${esc(x.k)}"><p><span class="jm-pil jm-pil-${esc(HASIL[x.hasil])}">${esc(t("kn.h." + x.hasil))}</span></p><h3>${esc(t("kn.lawan", { a: L(x.energi), b: L(x.lawan) }))}</h3><p>${esc(L(x.isi))}</p>
<ul class="pg-bt" aria-label="${esc(x.angka[0].satuan)}">` + barisHtml + `</ul><p class="jm-bantu">${esc(x.angka[0].satuan)}</p>
<dl class="kn-dl">${["sejak", "tempat", "syarat"].map((k) => `<div><dt>${esc(t("kn." + k))}</dt><dd>${esc(L(x[k]))}</dd></div>`).join("")}</dl>${sumberHtml(x.sumber)}</article>`;
}
const DL = ["/data/biaya_listrik.json", "/data/potensi_atlas.json", "/data/hitung_asumsi.json"];
async function gambarLokasi() {
  const w = document.getElementById("knLokasi"); if (!w) return;
  let b, at, as; try { [b, at, as] = await Promise.all(DL.map(ambil)); } catch { w.innerHTML = galatHtml("umum"); return; }
  if (!w.isConnected) return;
  const n = (k) => as.asumsi[k].nilai;
  const a = lokasi(b.bpp_sistem, at.baris, { capex: P.capex, opex: n("plts_darat_opex") / 1000, umur: n("plts_umur"), bateraiKwh: n("bess_capex"), bateraiUmur: n("baterai_umur"), dod: n("baterai_dod") / 100, efisiensi: n("baterai_efisiensi") / 100, kurs: n("kurs_rp_usd"), bunga: P.bunga / 100, simpan: P.simpan / 100 });
  const gHtml = (x, k) => (x.length ? `<h4>${esc(t(k, { n: angka(x.length) }))}</h4>` + dumbbell(x.map((s) => ({ label: s.nama, a: s.bpp, b: s.surya })), { kepA: t("kn.l.bpp"), kepB: t("kn.l.surya"), label: t(k, { n: angka(x.length) }) }) : "");
  const murah = a.filter((s) => s.hemat > 0);
  w.innerHTML = `<p class="kn-besar"><b>${angka(murah.length)}</b> ${esc(t("kn.l.dari", { n: angka(a.length) }))}</p>${gHtml(murah, "kn.l.murah")}${gHtml(a.filter((s) => s.hemat <= 0), "kn.l.belum")}`;
}
const geserHtml = (id, min, maks, langkah, teksnya) => `<label class="kn-geser" for="${esc(id)}"><span>${esc(t("kn.l." + id))} <output id="${esc(id)}-o">${esc(teksnya)}</output></span><input type="range" id="${esc(id)}" data-p="${esc(id)}" min="${Number(min)}" max="${Number(maks)}" step="${Number(langkah)}" value="${Number(P[id])}"></label>`;
const teksGeser = (k) => (k === "capex" ? `USD ${angka(P.capex)}/kWp` : `${angka(P[k])}%`);
const biayaHtml = (d) => {
  const lokasiHtml = `<div class="jm-petak kn-lokasi"><div class="kn-geseran">${geserHtml("capex", 500, 1600, 50, teksGeser("capex"))}${geserHtml("bunga", 3, 15, 1, teksGeser("bunga"))}${geserHtml("simpan", 0, 80, 10, teksGeser("simpan"))}</div><div id="knLokasi" aria-live="polite">${hantuHtml(5)}</div><p class="jm-bantu">${esc(t("kn.l.catatan"))} <a href="${esc("/hitung#plts-darat")}">${esc(t("kn.l.rinci"))}</a></p></div>`;
  const kartuHtml = `<div class="kn-kisi">${d.banding.map((x) => bandingHtml(x)).join("")}</div>`;
  return seksiHtml("murah", kartuHtml) + seksiHtml("lokasi", lokasiHtml, "kn.l.lead") + butirSeksiHtml("kapan", d.kapan) + grafikSeksiHtml(d.deret) + butirSeksiHtml("sebab", d.sebab) + butirSeksiHtml("sistem", d.sistem);
};

function aduHtml(d) {
  const nama = (k) => L(d.sumber_energi.find((x) => x.k === k).nama), n = { a: 0, b: 0 };
  const selHtml = (x, k, s) => `<td data-label="${esc(nama(k))}"${s ? ' class="kn-juara"' : ""}>${s ? ikon("centang", 16) + `<span class="sr">${esc(t("kn.unggul"))}</span> ` : ""}${esc(L(x.nilai[k].teks))}</td>`;
  const barisHtml = d.kriteria.map((x) => { const m = menang(x, S.a, S.b); if (n[m] != null) n[m]++; return `<tr><th scope="row">${esc(L(x.nama))}<small>${esc(L(x.arti))}</small></th>${selHtml(x, S.a, m === "a")}${selHtml(x, S.b, m === "b")}</tr>`; }).join("");
  return `<p class="kn-besar">${esc(t("kn.skor", { a: nama(S.a), n: angka(n.a), b: nama(S.b), m: angka(n.b) }))}</p><div class="jm-gulir"><table class="jm-tabel kn-adu"><thead><tr><th scope="col">${esc(t("kn.ukuran"))}</th><th scope="col">${esc(nama(S.a))}</th><th scope="col">${esc(nama(S.b))}</th></tr></thead><tbody>` + barisHtml + `</tbody></table></div><p class="jm-bantu">${esc(t("kn.skor_ket"))}</p>`;
}
const unggulHtml = (d) => {
  const opsi = d.sumber_energi.map((x) => [x.k, L(x.nama)]);
  const aduanHtml = `<div class="bo-saring kn-pilih">${pilihHtml({ id: "knA", ikon: "energi-baru", label: t("kn.energi_a"), nilai: S.a, opsi })}${pilihHtml({ id: "knB", ikon: "pltu", label: t("kn.energi_b"), nilai: S.b, opsi })}</div><div id="knAdu" aria-live="polite">${aduHtml(d)}</div>`;
  const semuaHtml = `<div class="jm-gulir"><table class="jm-tabel"><thead><tr><th scope="col">${esc(t("kn.ukuran"))}</th>${opsi.map(([, l]) => `<th scope="col">${esc(l)}</th>`).join("")}</tr></thead><tbody>${d.kriteria.map((x) => `<tr><th scope="row">${esc(L(x.nama))}</th>${opsi.map(([k, l]) => `<td data-label="${esc(l)}">${esc(L(x.nilai[k].teks))}</td>`).join("")}</tr>`).join("")}</tbody></table></div><div class="kb-badan">${sumberHtml([...new Map(d.kriteria.flatMap((x) => x.sumber).map((s) => [s.url, s])).values()])}</div>`;
  return butirSeksiHtml("unggul", d.unggul) + seksiHtml("adu", aduanHtml, "kn.adu_lead") + exHtml({ id: "kn-semua", tingkat: "h2", judulHtml: esc(t("kn.s.semua")), isiHtml: semuaHtml }) + butirSeksiHtml("batas", d.batas);
};

const KUAT = { kuat: "ok", sedang: "", lemah: "warn" };
const jalurHtml = (x) => `<article class="kn-butir kn-jalur" id="hidup-${esc(x.k)}"><p class="kn-jl-atas">${ikon(x.ikon, 24)}<span class="jm-pil${KUAT[x.kuat] ? " jm-pil-" + esc(KUAT[x.kuat]) : ""}">${esc(t("kn.k." + x.kuat))}</span></p><h3>${esc(L(x.judul))}</h3><ol class="kn-rantai">${x.rantai.map((r) => `<li>${esc(L(r))}</li>`).join("")}</ol>
<dl class="kn-dl">${["bukti", "syarat", "ukur"].map((k) => `<div><dt>${esc(t("kn.j." + k))}</dt><dd>${esc(L(x[k]))}</dd></div>`).join("")}</dl>${sumberHtml(x.sumber)}</article>`;
const hidupHtml = (d) => { const dalamHtml = `<div class="kn-kisi">${d.jalur.map((x) => jalurHtml(x)).join("")}</div><p class="kb-lanjut"><a class="jm-tbl" href="/hitung#sroi"><span>${esc(t("kn.ke_sroi"))}</span></a></p>`; return seksiHtml("jalur", dalamHtml, "kn.jalur_lead") + grafikSeksiHtml(d.deret) + butirSeksiHtml("cerita", d.cerita) + butirSeksiHtml("batas_hidup", d.batas); };
const GAMBAR = { sejarah: sejarahHtml, iklim: iklimHtml, biaya: biayaHtml, unggul: unggulHtml, hidup: hidupHtml };

async function bagian() {
  const w = document.getElementById("knIsi"), k = kini;
  w.innerHTML = hantuHtml(6);
  let d; try { d = await ambil(`/data/kenapa/${k}.json`); } catch { if (k === kini) w.innerHTML = galatHtml("umum"); return; }
  if (k !== kini) return;
  const badanHtml = GAMBAR[k](d);
  w.innerHTML = `<p class="kn-jawab">${esc(L(d.ringkas))}</p>` + badanHtml;
  if (k === "biaya") gambarLokasi();
}
function gambar() {
  isi.innerHTML = `<div class="jm-seg kn-pilah" role="group" aria-label="${esc(t("kn.bagian"))}">${BAGIAN.map(([k, ik]) => `<button type="button" data-k="${esc(k)}" aria-pressed="${k === kini ? "true" : "false"}">${ikon(ik, 18)}<span>${esc(t("kn.b." + k))}</span></button>`).join("")}</div><div id="knIsi" class="kb-isi"></div>`;
  return bagian();
}
const dariHash = () => { const h = decodeURIComponent(location.hash.slice(1)); return BAGIAN.find(([k]) => h === k || h.startsWith(k + "-"))?.[0]; };
const keHash = () => { if (location.hash.includes("-")) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ block: "start" }); };

isi.addEventListener("click", (e) => {
  const b = e.target.closest("[data-k]"); if (e.target.closest('[data-aksi="ulang"]')) { nanti(bagian); return; }
  if (!b || b.dataset.k === kini) return;
  kini = b.dataset.k;
  for (const x of isi.querySelectorAll("[data-k]")) x.setAttribute("aria-pressed", String(x === b));
  history.replaceState(null, "", "#" + kini);
  nanti(bagian);
});
let jeda = 0;
isi.addEventListener("input", (e) => { const k = e.target.dataset.p; if (!k) return; P[k] = Number(e.target.value); document.getElementById(k + "-o").textContent = teksGeser(k); clearTimeout(jeda); jeda = setTimeout(() => nanti(gambarLokasi), 120); });
isi.addEventListener("change", (e) => { const s = { knA: "a", knB: "b" }[e.target.id]; if (!s) return; S[s] = e.target.value; nanti(async () => { const d = await ambil("/data/kenapa/unggul.json"), aduanHtml = aduHtml(d); document.getElementById("knAdu").innerHTML = aduanHtml; }); });
addEventListener("hashchange", async () => { const k = dariHash(); if (!k) return; if (k !== kini) { kini = k; await gambar(); } keHash(); });
document.addEventListener("jm:bahasa", () => nanti(gambar));

await mulaiHalaman();
kini = dariHash() ?? kini;
await gambar(); keHash();
