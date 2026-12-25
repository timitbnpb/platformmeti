/* /bioenergi, bagian Berbasis alam dan hayati: solusi berbasis alam (ekosistem dilindungi atau dipulihkan) dibedakan dari teknologi berbasis hayati
   (makhluk hidup dipakai sebagai bahan atau mesin produksi). Data: /data/potensi/berbasis_alam.json. Berkas belum terbit atau butir kosong ditulis
   "belum tersedia", tidak pernah 0. Saringan golongan: chrome seketika, daftar menyusul. */
import { angka } from "/i18n.js";
import { t, ex, esc, ikon, tx, luar, kosongTab, daftarCelah, warnaIdx } from "/bio_umum.js";
import { buktiPilHtml } from "/kajian_program_alat.js";

let D = null, gol = "";
const IK = { "berbasis-alam": "tek-bio", "berbasis-hayati": "labu", gabungan: "sambung" };
const srcHtml = (ids) => { const a = (ids || []).map((i) => D.sumber.find((s) => s.id === i)).filter(Boolean); return a.length ? `<p class="bn-alam-src">${a.map((s) => tautHtml(s)).join("; ")}</p>` : ""; };
const tautHtml = (s) => luar(s.url, s.tahun ? `${s.penerbit}, ${s.tahun}` : s.penerbit);
const celahHtml = (a) => daftarCelah(a);
const butirHtml = (kunci, v) => `<div><dt>${esc(t(kunci))}</dt><dd>${tx(v) ? esc(tx(v)) : `<span class="jm-bantu">${esc(t("ptn.belum"))}</span>`}</dd></div>`;
const namaGol = (id) => tx(D.golongan.find((g) => g.id === id)?.nama) || id;
const kartuHtml = (s) => `<article class="rg3-kartu"><header class="bn-alam-kep"><h3>${esc(tx(s.nama))}</h3><p class="rg3-chips"><span class="rg3-chip rg3-w${esc(warnaIdx(s.golongan))}">${ikon(IK[s.golongan] || "info", 14)}<span>${esc(namaGol(s.golongan))}</span></span>${buktiPilHtml(s.tingkat_bukti)}</p></header>
  <p><b>${esc(t("ptn.na.siap", { n: s.kesiapan }))}</b> ${esc(t("ptn.na.siap." + s.kesiapan))}</p>
  <dl class="bn-alam-dl">${butirHtml("ptn.na.b.kaitan", s.kaitan_energi)}${butirHtml("ptn.na.b.cara", s.cara)}${butirHtml("ptn.na.b.energi", s.manfaat_energi)}${butirHtml("ptn.na.b.lain", s.manfaat_lain)}${butirHtml("ptn.na.b.contoh", s.contoh_indonesia)}${butirHtml("ptn.na.b.biaya", s.biaya)}${butirHtml("ptn.na.b.risiko", s.risiko)}</dl>
  ${s.halaman && s.halaman !== "/bioenergi" ? `<p><a class="jm-tbl jm-tbl-kecil" href="${esc(s.halaman)}">${ikon("tautan", 16)}<span>${esc(t("ptn.na.halaman"))}</span></a></p>` : ""}${srcHtml(s.sumber_ids)}</article>`;
const daftar = () => { document.getElementById("bn-alam-daftar").innerHTML = D.solusi.filter((s) => !gol || s.golongan === gol).map((s) => kartuHtml(s)).join(""); };
/* ponytail: kalimat penutup data spirulina menunjuk bagian tersendiri yang datanya belum terbit, jadi tidak ditampilkan; hapus potongan ini bila spirulina.json terbit. */
const tanpaPenutup = (s) => s.replace(/\s[^.]*(tersendiri|separate)[^.]*\.$/i, "");

export async function mulai(el) {
  try { const r = await fetch("/data/potensi/berbasis_alam.json", { credentials: "same-origin" }); D = r.ok ? await r.json() : null; } catch { D = null; }
  if (!D) { el.innerHTML = kosongTab("ptn.na.kosong"); return; }
  const n = (g) => D.solusi.filter((s) => !g || s.golongan === g).length, b = D.batas, sp = D.spirulina_kedudukan;
  el.innerHTML = ex({ id: "bn-alam-batas", ikon: "tek-bio", topik: t("ptn.na.ey.batas"), judulHtml: esc(t("ptn.na.j.batas", { alam: n("berbasis-alam"), hayati: n("berbasis-hayati"), gabung: n("gabungan") })), aksi: false,
    isiHtml: `<div class="bn-alam-dua"><section><h3>${ikon("tek-bio", 18)}<span>${esc(namaGol("berbasis-alam"))}</span></h3><p>${esc(tx(b.definisi))}</p></section><section><h3>${ikon("labu", 18)}<span>${esc(namaGol("berbasis-hayati"))}</span></h3><p>${esc(tx(b.yang_bukan))}</p>${sp ? `<p>${esc(tanpaPenutup(tx(sp.teks)))} ${buktiPilHtml(sp.tingkat_bukti)}</p>${srcHtml(sp.sumber_ids)}` : ""}</section></div><p class="jm-bantu ih-catatan">${esc(tx(b.energi))} ${esc(tx(b.penggolongan))}</p>` })
    + ex({ id: "bn-alam-solusi", ikon: "daftar2", topik: t("ptn.na.ey.solusi"), judulHtml: esc(t("ptn.na.j.solusi", { n: n(""), siap: D.solusi.filter((s) => s.kesiapan >= 3).length })), subHtml: esc(tx(b.skala_kesiapan)), aksi: false,
      isiHtml: `<div class="rg3-chips" role="group" aria-label="${esc(t("ptn.na.saring"))}">${[{ id: "" }, ...D.golongan].map((g) => `<button type="button" class="rg3-chip rg3-chipb rg3-w${g.id ? esc(warnaIdx(g.id)) : 0}" data-gol="${esc(g.id)}" aria-pressed="${gol === g.id ? "true" : "false"}" title="${esc(tx(g.arti))}">${ikon(IK[g.id] || "daftar2", 14)}<span>${esc(g.id ? tx(g.nama) : t("ptn.semua"))}</span> <i>${angka(n(g.id))}</i></button>`).join("")}</div><div id="bn-alam-daftar" class="rg3-kisi bn-alam-kisi"></div>`,
      kakiHtml: `<details class="an-cara"><summary>${ikon("info", 16)}${esc(t("ptn.na.celah", { n: D.celah.length }))}</summary>${celahHtml(D.celah.map((c) => tx(c)))}</details>` });
  daftar();
  el.querySelector(".rg3-chips[role=group]").addEventListener("click", (e) => {
    const k = e.target.closest("[data-gol]"); if (!k) return;
    gol = k.dataset.gol; for (const x of el.querySelectorAll("[data-gol]")) x.setAttribute("aria-pressed", String(x === k)); // chrome urgent
    setTimeout(daftar, 0);
  });
}
