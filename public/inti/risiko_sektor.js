/* Bagian "Risiko dan keberhasilan" di 13 halaman energi, dan pembanding semua sektor di /risiko. Dipasang malas oleh /inti/angka_bicara.js.
   Data /data/risiko_sektor.json (risiko, angka kajian, contoh, trivia) dan rasio platform dari /data/angka_bicara.json; keduanya tampil berdampingan, tidak digabung.
   Peluang dan dampak adalah penilaian penyusun dan selalu diberi label itu. Berkas belum ada atau sektor belum terbit: ditulis "belum tersedia".
   INP: pilihan sektor dan titik matriks berubah seketika; rincian digambar lewat nanti(). */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti } from "/inti/umum.js";
import { exHtml, sumberHtml } from "/inti/komponen.js";
import { buktiAtau } from "/inti/bukti.js";
import { L, muatAngka, kartuHtml } from "/inti/angka_bicara.js";
import { SEKTOR_HAL } from "/inti/sektor_hal.js";

const TEK = { surya: "surya", bayu: "bayu", hidro: "hidro", "panas-bumi": "panas-bumi", penyimpanan: "penyimpanan", bioenergi: "bioenergi", "sampah-energi": "biomassa-sampah", hidrogen: "hidrogen", nuklir: "nuklir" }; // sektor ke kode teknologi rasio platform
const HAL = Object.fromEntries(Object.entries(SEKTOR_HAL).map(([h, k]) => [k, h]));
const WIL = { Indonesia: "ind", dunia: "dunia", "negara lain": "lain" };
const JENIS = ["izin-lahan", "sumber-daya", "teknologi", "biaya", "pembeli-tarif", "pendanaan", "konstruksi", "operasi", "lingkungan-sosial", "aturan", "cuaca-bencana"];
const skor = (r) => r.peluang * r.dampak;
const kelas = (s) => (s >= 15 ? "tinggi" : s >= 8 ? "sedang" : "rendah"); // hasil kali 1 sampai 25
const pct = (v) => angka(v, { desimal: Number.isInteger(v) ? 0 : 1 });
const amanUrl = (u) => (/^https:\/\//.test(u || "") ? u : "");
let D, A;

const rujukHtml = (ids) => { const a = [].concat(ids ?? []).map((k) => D.sumber?.[k]).filter(Boolean); return a.length ? sumberHtml(a.map((s) => `<a href="${esc(amanUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.judul)}</a>, ${esc(s.penerbit || "")}${s.tahun ? ", " + esc(s.tahun) : ""}`).join("; ")) : ""; };
const rasio = (kode) => (A?.rasio || []).find((r) => r.tek === TEK[kode] && !r.prov);
const skorHtml = (r) => `<span class="rsk-skor rsk-k-${esc(kelas(skor(r)))}" title="${esc(t("rsk.skor_ket", { p: r.peluang, d: r.dampak }))}">${esc(t("rsk.pd", { p: r.peluang, d: r.dampak }))}</span>`;
const butirHtml = (kunci, v) => (L(v) ? `<div><dt>${esc(t(kunci))}</dt><dd>${esc(L(v))}</dd></div>` : "");
/** Hitungan dari data platform sendiri bukan angka kajian: ditaruh di kotak platform. */
const dariPlatform = (k) => k.sumber.some((s) => /\/data\/[\w/-]+\.json$/.test(D.sumber?.[s]?.url || ""));
const pilHtml = (k) => buktiAtau(k, "", { tag: "span", fokus: true });
const penilaianHtml = () => `<p class="rsk-nilai"><span class="jm-pil jm-pil-warn"><span>${esc(t("rsk.penilaian"))}</span></span><span>${esc(t("rsk.penilaian_ket"))}</span></p>`;

/* ---------- satu sektor ---------- */
function matriksHtml(R) {
  const selHtml = (p, d) => R.map((r, i) => (r.peluang === p && r.dampak === d ? `<button type="button" class="rsk-titik" data-rsk-buka="${Number(i)}" title="${esc(L(r.nama))}" aria-label="${esc(t("rsk.titik", { n: i + 1, nama: L(r.nama) }))}">${Number(i + 1)}</button>` : "")).join("");
  const barisHtml = () => [5, 4, 3, 2, 1].map((p) => `<tr><th scope="row">${Number(p)}</th>${[1, 2, 3, 4, 5].map((d) => `<td class="rsk-k-${esc(kelas(p * d))}"><span>${selHtml(p, d)}</span></td>`).join("")}</tr>`).join("");
  return `<div class="rsk-matriks-w"><span class="rsk-sumbu-y">${esc(t("rsk.peluang"))}</span><table class="rsk-matriks" data-urut="tidak"><caption class="rsk-sr">${esc(t("rsk.matriks"))}</caption><tbody>${barisHtml()}</tbody><tfoot><tr><td></td>${[1, 2, 3, 4, 5].map((d) => `<th scope="col">${Number(d)}</th>`).join("")}</tr></tfoot></table><span class="rsk-sumbu-x">${esc(t("rsk.dampak"))}</span></div>`;
}
const risikoHtml = (r, i) => `<li><details class="rsk-r" id="rsk-r-${Number(i)}"><summary><span class="rsk-no rsk-k-${esc(kelas(skor(r)))}">${Number(i + 1)}</span><span class="rsk-nama"><b>${esc(L(r.nama))}</b><span class="rsk-ket"><span>${esc(t("rsk.jenis." + r.jenis))}</span>${skorHtml(r)}</span></span>${ikon("panah-kanan", 18)}</summary>
  <dl class="rsk-butir">${butirHtml("rsk.b.alasan", r.alasan_nilai)}<div><dt>${esc(t("rsk.b.bukti"))}</dt><dd>${esc(L(r.bukti))} ${rujukHtml(r.sumber)}</dd></div>${butirHtml("rsk.b.contoh", r.contoh_indonesia)}${butirHtml("rsk.b.mitigasi", r.mitigasi)}${butirHtml("rsk.b.penanggung", r.penanggung)}<div><dt>${esc(t("rsk.b.tahap"))}</dt><dd>${esc(t("rsk.tahap." + r.tahap))}</dd></div></dl></details></li>`;

function platformHtml(kode, lain) {
  const lainHtml = () => (lain.length ? `<ul class="rsk-kajian">${lain.map((k) => kajianHtml(k)).join("")}</ul>` : "");
  const r = rasio(kode), kepalaHtml = () => `<h4>${esc(t("rsk.platform"))} <span class="jm-pil jm-pil-warn">${esc(t("rsk.hitungan"))}</span></h4>`;
  if (!r || r.persen == null) return `<article class="rsk-kotak">${kepalaHtml()}<p class="rsk-besar rsk-kosong">${esc(t("rsk.belum"))}</p><p>${esc(t(A ? "rsk.platform_kosong" : "rsk.platform_gagal"))}</p>${lainHtml()}</article>`;
  return `<article class="rsk-kotak">${kepalaHtml()}<p class="rsk-besar"><b>${esc(pct(r.persen))}%</b></p><p>${esc(t("rsk.platform_n", { n: angka(r.beroperasi), dari: angka(r.jelas) }))}</p>
    <p>${esc(t("rsk.rentang", { a: pct(r.rentang[0]), b: pct(r.rentang[1]) }))}</p>
    <p class="rsk-redup">${esc(t("rsk.platform_rinci", { batal: angka(r.dibatalkan), tunda: angka(r.ditunda), jalan: angka(r.berjalan), tak: angka(r["tidak-diketahui"]) }))}</p>
    <p class="rsk-redup">${esc(t("rsk.platform_batas"))} <a href="/data/proyek_terpadu.json" target="_blank" rel="noopener">proyek_terpadu.json</a></p>${lainHtml()}</article>`;
}
const kajianHtml = (k) => `<li><p class="rsk-besar"><b>${esc(pct(k.persen))}%</b> ${pilHtml(k.bukti)} ${rujukHtml(k.sumber)}</p><p>${esc(L(k.ukuran))}</p>
  <p class="rsk-redup">${esc(t("rsk.w." + (WIL[k.wilayah] || "lain")))}${k.tahun ? ", " + esc(k.tahun) : ""}. ${esc(k.n != null && k.dari != null ? t("rsk.kajian_n", { n: angka(k.n), dari: angka(k.dari) }) : t("rsk.kajian_persen"))}</p>${L(k.batas) ? `<p class="rsk-redup">${esc(t("rsk.batas"))}: ${esc(L(k.batas))}</p>` : ""}</li>`;
const contohHtml = (c, tersendat) => `<li><h5>${esc(L(c.nama))} ${rujukHtml(c.sumber)}</h5><p class="rsk-redup">${esc([L(c.tempat), c.tahun].filter(Boolean).join(", "))}</p><p>${esc(L(tersendat ? c.sebab : c.kunci))}</p>${tersendat && L(c.pelajaran) ? `<p><b>${esc(t("rsk.pelajaran"))}</b> ${esc(L(c.pelajaran))}</p>` : ""}</li>`;
const lipatBukaHtml = (kunci, n, buka) => `<details class="rsk-lipat"${buka ? " open" : ""}><summary><h3>${esc(t(kunci, { n: angka(n) }))}</h3>${ikon("panah-kanan", 18)}</summary>`; // penutup </details> ditulis pemanggil

function sektorHtml(S, banding) {
  const R = S.risiko.toSorted((a, b) => skor(b) - skor(a)), tinggi = R.filter((r) => kelas(skor(r)) === "tinggi").length, kajian = S.keberhasilan.filter((k) => !dariPlatform(k));
  /* tiga ubin sekaligus legenda warna matriks; rasio punya bagiannya sendiri di bawah, jadi tidak diulang di sini */
  const legendaHtml = () => `<ul class="rsk-legenda">${["tinggi", "sedang", "rendah"].map((k) => `<li class="rsk-k-${esc(k)}"><b>${esc(angka(R.filter((x) => kelas(skor(x)) === k).length))}</b><span>${esc(t("rsk.kls." + k))}</span></li>`).join("")}</ul>`;
  const biaya = S.biaya_waktu || [];
  const isi = `<div class="rsk-peta"><div class="rsk-kiri">${matriksHtml(R)}${legendaHtml()}${penilaianHtml()}</div><ol class="rsk-daftar">${R.map((r, i) => risikoHtml(r, i)).join("")}</ol></div>
    <h3>${esc(t("rsk.j.rasio"))}</h3><p class="rsk-redup">${esc(t("rsk.rasio_ket"))}</p>
    <div class="rsk-dua">${platformHtml(S.kode, S.keberhasilan.filter(dariPlatform))}<article class="rsk-kotak"><h4>${esc(t("rsk.kajian"))}</h4>${kajian.length ? `<ul class="rsk-kajian">${kajian.map((k) => kajianHtml(k)).join("")}</ul>` : `<p class="rsk-kosong">${esc(t("rsk.belum"))}</p>`}</article></div>
    ${biaya.length ? `${lipatBukaHtml("rsk.j.biaya", biaya.length, false)}<dl class="rsk-biaya">${biaya.map((b) => `<div><dd><b>${esc(angka(b.nilai, { desimal: Number.isInteger(b.nilai) ? 0 : 1 }))}</b> ${esc(L(b.satuan))}</dd><dt>${esc(L(b.ukuran))} ${rujukHtml(b.sumber)}</dt><small>${esc([t("rsk.w." + (WIL[b.wilayah] || "lain")), b.tahun].filter(Boolean).join(", "))}</small></div>`).join("")}</dl></details>` : ""}
    ${lipatBukaHtml("rsk.j.contoh", S.gagal.length + S.berhasil.length, false)}<div class="rsk-dua"><article class="rsk-kotak"><h4>${esc(t("rsk.gagal"))}</h4><ul class="rsk-contoh">${S.gagal.map((c) => contohHtml(c, true)).join("")}</ul></article><article class="rsk-kotak"><h4>${esc(t("rsk.berhasil"))}</h4><ul class="rsk-contoh">${S.berhasil.map((c) => contohHtml(c, false)).join("")}</ul></article></div></details>
    ${S.trivia.length ? `${lipatBukaHtml("rsk.j.trivia", S.trivia.length, banding ? false : true)}<ul class="abc-kisi">${S.trivia.map((x) => kartuHtml({ ...x, sumberHtml: " " + rujukHtml(x.sumber) })).join("")}</ul></details>` : ""}`;
  const aksi = banding ? (HAL[S.kode] ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(HAL[S.kode])}">${ikon("panah-kanan", 16)}<span>${esc(t("rsk.buka_hal"))}</span></a>` : "") : `<a class="jm-tbl jm-tbl-kecil" href="/risiko#rsk">${ikon("tabel", 16)}<span>${esc(t("rsk.banding"))}</span></a>`;
  return exHtml({ id: "rsk-sektor", ikon: "peringatan", topik: t("rsk.ey"), judulHtml: esc(t("rsk.j", { sektor: L(S.nama) })), subHtml: esc(t("rsk.sub", { n: angka(R.length), tinggi: angka(tinggi) })), aksiHtml: aksi, kelas: "rsk", isiHtml: isi });
}
const kosongHtml = () => exHtml({ id: "rsk-sektor", ikon: "peringatan", topik: t("rsk.ey"), judulHtml: esc(t("rsk.j_kosong")), kelas: "rsk", isiHtml: `<p class="rsk-kosong">${esc(t("rsk.belum_sektor"))}</p>` });

/* ---------- pembanding semua sektor ---------- */
function bandingHtml(pilih) {
  const barisHtml = () => D.sektor.map((S) => {
    const R = S.risiko, top = R.toSorted((a, b) => skor(b) - skor(a))[0], r = rasio(S.kode), k = S.keberhasilan.filter((x) => x.persen != null && !dariPlatform(x));
    return `<tr><td><button type="button" class="rsk-pilih" data-rsk-sektor="${esc(S.kode)}" aria-pressed="${S.kode === pilih ? "true" : "false"}">${esc(L(S.nama))}</button></td>
      <td class="jm-num" data-label="${esc(t("rsk.k.risiko"))}">${angka(R.length)}</td><td class="jm-num" data-label="${esc(t("rsk.k.tinggi"))}">${angka(R.filter((x) => kelas(skor(x)) === "tinggi").length)}</td>
      <td data-label="${esc(t("rsk.k.teratas"))}">${top ? `${esc(L(top.nama))} ${skorHtml(top)}` : esc(t("rsk.belum"))}</td>
      <td data-label="${esc(t("rsk.k.platform"))}" data-urut="${Number(r?.persen ?? -1)}">${r?.persen != null ? `<b>${esc(pct(r.persen))}%</b> <span class="rsk-redup">${esc(t("rsk.k.platform_n", { a: pct(r.rentang[0]), b: pct(r.rentang[1]), n: angka(r.jelas) }))}</span>` : `<span class="rsk-redup">${esc(t("rsk.belum"))}</span>`}</td>
      <td data-label="${esc(t("rsk.k.kajian"))}" data-urut="${Number(k.length)}">${k.length ? esc(t("rsk.k.kajian_n", { n: angka(k.length) })) : `<span class="rsk-redup">${esc(t("rsk.belum"))}</span>`}</td></tr>`;
  }).join("");
  const kolHtml = () => ["sektor", "risiko", "tinggi", "teratas", "platform", "kajian"].map((k) => `<th scope="col">${esc(t("rsk.k." + k))}</th>`).join("");
  const panasHtml = () => D.sektor.map((S) => `<tr><td>${esc(L(S.nama))}</td>${JENIS.map((j) => { const m = Math.max(0, ...S.risiko.filter((r) => r.jenis === j).map(skor)); return `<td class="rsk-sel${m ? " rsk-k-" + esc(kelas(m)) : ""}" data-label="${esc(t("rsk.jenis." + j))}">${m ? angka(m) : `<span class="rsk-redup" title="${esc(t("rsk.tak_dinilai"))}">-</span>`}</td>`; }).join("")}</tr>`).join("");
  const n = D.sektor.reduce((s, S) => s + S.risiko.length, 0);
  return exHtml({ id: "rsk-banding", ikon: "tabel", topik: t("rsk.ey_banding"), judulHtml: esc(t("rsk.j_banding", { n: angka(D.sektor.length), r: angka(n) })), subHtml: esc(t("rsk.sub_banding")), kelas: "rsk",
    isiHtml: `${penilaianHtml()}<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("rsk.ey_banding"))}"><table class="jm-tabel rsk-tabel"><thead><tr>${kolHtml()}</tr></thead><tbody>${barisHtml()}</tbody></table></div>
      <p class="rsk-redup">${esc(t("rsk.banding_ket"))}</p>
      ${lipatBukaHtml("rsk.j.panas", JENIS.length, true)}<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("rsk.j.panas", { n: JENIS.length }))}"><table class="jm-tabel rsk-tabel rsk-panas" data-urut="tidak"><thead><tr><th scope="col">${esc(t("rsk.k.sektor"))}</th>${JENIS.map((j) => `<th scope="col">${esc(t("rsk.jenis." + j))}</th>`).join("")}</tr></thead><tbody>${panasHtml()}</tbody></table></div></details>` })
    + `<div id="rskRinci">${pilih ? sektorHtml(D.sektor.find((S) => S.kode === pilih), true) : ""}</div>`;
}

export async function pasangRisikoSektor(el, kode) {
  [D, A] = await Promise.all([fetch("/data/risiko_sektor.json", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null), muatAngka()]);
  let pilih = "";
  const tulis = () => {
    const S = D?.sektor?.find((x) => x.kode === kode);
    el.innerHTML = !D?.sektor?.length ? kosongHtml() : kode ? (S ? sektorHtml(S, false) : kosongHtml()) : bandingHtml(pilih);
  };
  tulis();
  el.addEventListener("click", (e) => {
    const s = e.target.closest("[data-rsk-sektor]"), b = e.target.closest("[data-rsk-buka]");
    if (s) {
      pilih = s.dataset.rskSektor;
      for (const x of el.querySelectorAll("[data-rsk-sektor]")) x.setAttribute("aria-pressed", String(x === s)); // chrome urgent
      nanti(() => { const w = el.querySelector("#rskRinci"); w.innerHTML = sektorHtml(D.sektor.find((S) => S.kode === pilih), true); w.scrollIntoView({ block: "start" }); });
    }
    if (b) { const d = el.querySelector("#rsk-r-" + b.dataset.rskBuka); d.open = true; d.scrollIntoView({ block: "nearest" }); d.querySelector("summary").focus(); }
  });
  document.addEventListener("jm:bahasa", () => nanti(tulis));
}
