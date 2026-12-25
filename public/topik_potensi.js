/* Potensi yang belum digarap (data/potensi_belum.json): kartu dipakai bagian 10 lembar lengkap dan seksi di hub /topik.
   Kalimat pertimbangan penyusun (kemiripan, perbedaan, syarat, langkah pertama) ditandai analisis. */
import { t } from "/i18n.js";
import { nanti, esc, ikon, hantuHtml, galatHtml } from "/inti/umum.js";
import { hipPil } from "/inti/bukti.js";
import { paginasiHtml, perLayar } from "/inti/paginasi.js";
import { sumberLipat } from "/analisis.js";
import { L, num, tautan, muat } from "/topik_umum.js";

const isiHtml = (x) => x; // isinya sudah di-escape di tempat dibuat
export const analisisPil = () => `<span class="jm-pil jm-pil-warn">${esc(t("le.analisis"))}</span>`;
const buktiHtml = (b) => (!b ? "" : b === "hipotesis" ? hipPil() : ` <span class="jm-pil ${b === "resmi" ? "jm-pil-ok" : "jm-pil-info"}">${esc(t("le.bukti." + b))}</span>`);
const nilaiHtml = (a) => (a?.nilai == null ? esc(L(a?.alasan) || t("le.kosong")) : `<b>${esc(num(a.nilai, Number.isInteger(a.nilai) ? 0 : a.nilai < 10 ? 2 : 1))}</b> ${esc(L({ id: a.satuan, en: a.satuan_en }))}${a.tahun ? `, ${esc(String(a.tahun))}` : ""}${isiHtml(buktiHtml(a.bukti))}`);
const sumberRinciHtml = (s) => (s?.url ? ` <small>${isiHtml(tautan(s.url, s.nama))}</small>` : "");
const barisHtml = (dt, dd) => `<div><dt>${isiHtml(dt)}</dt><dd>${isiHtml(dd)}</dd></div>`;

export function kartuPotensi(x, { judulEnergi = true } = {}) {
  const contoh = x.contoh.map((c) => `<p><b>${esc(L(c.negara))}</b>, ${esc(L(c.proyek))}. ${esc(L(c.apa))}${sumberRinciHtml(c.sumber)}</p>
    <p>${esc(t("pb.bd.hasil"))}: ${nilaiHtml(c.hasil)}</p><p>${esc(t("pb.bd.mirip"))}: ${esc(L(c.mirip))} ${analisisPil()}</p><p>${esc(t("pb.bd.beda"))}: ${esc(L(c.beda))} ${analisisPil()}</p>`).join("");
  return `<article class="jm-tp-kartu jm-pb" id="potensi-${esc(x.id)}">${judulEnergi ? `<p class="jm-bantu">${esc(t("pb.bd.e." + x.energi))}</p>` : ""}<h3>${esc(L(x.nama))}</h3>
    ${x.keterangan ? `<p class="jm-bantu">${esc(L(x.keterangan))}</p>` : ""}${x.beda_metode ? `<p class="jm-pb-metode" role="note">${ikon("peringatan", 16)}<span>${esc(t("pb.bd.beda_metode"))}</span></p>` : ""}
    <dl class="jm-jl-dl">${barisHtml(esc(t("pb.bd.potensi")), nilaiHtml(x.potensi) + sumberRinciHtml(x.potensi.sumber))}${barisHtml(esc(t("pb.bd.terpakai")), nilaiHtml(x.terpakai) + sumberRinciHtml(x.terpakai.sumber))}</dl>
    <details><summary>${esc(t("pb.bd.rincian", { negara: x.contoh.map((c) => L(c.negara)).join(", ") }))}</summary>
    <dl class="jm-jl-dl">${barisHtml(esc(t("pb.bd.contoh")), isiHtml(contoh))}${barisHtml(`${esc(t("pb.bd.syarat"))} ${analisisPil()}`, `<ul class="jm-tp-ul">${x.syarat.map((s) => `<li>${esc(L(s))}</li>`).join("")}</ul>`)}${barisHtml(`${esc(t("pb.bd.langkah"))} ${analisisPil()}`, `${esc(L(x.langkah_pertama))}<br><small>${esc(t("pb.bd.pelaku"))}: ${esc(x.pelaku.map(L).join(", "))}</small>`)}${x.gagal ? barisHtml(esc(t("pb.bd.gagal")), `<b>${esc(L(x.gagal.negara))}</b>. ${esc(L(x.gagal.sebab))}${sumberRinciHtml(x.gagal.sumber)}`) : ""}</dl></details>
    <p class="jm-bantu">${esc(t("pb.bd.diperiksa", { tanggal: x.diakses }))}</p></article>`;
}

/* ---------- seksi hub: saringan energi + paginasi bernomor ---------- */
export async function seksiPotensi(el) {
  el.innerHTML = hantuHtml(4);
  const d = await muat("/data/potensi_belum.json");
  if (!d) { el.innerHTML = galatHtml("layanan"); el.querySelector("[data-aksi=ulang]")?.addEventListener("click", () => seksiPotensi(el)); return; }
  const per = perLayar(9), energi = [...new Set(d.butir.map((x) => x.energi))];
  const q = new URLSearchParams(location.search);
  let pilih = energi.includes(q.get("pb")) ? q.get("pb") : "", hal = Math.max(1, Math.min(+q.get("pbh") || 1, Math.ceil(d.butir.filter((x) => !pilih || x.energi === pilih).length / per)));
  const dipilih = () => d.butir.filter((x) => !pilih || x.energi === pilih);
  const tujuan = d.butir.findIndex((x) => "#potensi-" + x.id === location.hash);
  if (tujuan >= 0) { pilih = ""; hal = Math.floor(tujuan / per) + 1; }
  const chipHtml = (k, teks, n) => `<button type="button" data-pb="${esc(k)}" aria-pressed="${k === pilih ? "true" : "false"}">${esc(teks)} <small>${esc(num(n))}</small></button>`;
  el.innerHTML = `<h2>${esc(t("pb.bd.judul"))}</h2><p>${esc(t("pb.bd.pengantar"))}</p>
    <div class="jm-seg" role="group" aria-label="${esc(t("pb.bd.saring"))}">${chipHtml("", t("pb.bd.semua"), d.butir.length)}${energi.map((k) => chipHtml(k, t("pb.bd.e." + k), d.butir.filter((x) => x.energi === k).length)).join("")}</div>
    <div id="pbDaftar"></div>${isiHtml(sumberLipat(Object.values(d.sumber).map((s) => ({ sumber: s.judul, url: s.url, tanggal: d.dibangun_pada }))))}`;
  const daftar = el.querySelector("#pbDaftar"), kartuHtml = (x) => kartuPotensi(x);
  const gambar = () => { const a = dipilih(); daftar.innerHTML = `<div class="jm-pb-kisi">${a.slice((hal - 1) * per, hal * per).map((x) => kartuHtml(x)).join("")}</div>${paginasiHtml({ hal, total: a.length, per })}`; };
  el.addEventListener("click", (e) => {
    const c = e.target.closest("[data-pb]"), h = e.target.closest("#pbDaftar button[data-hal]");
    if (c) { pilih = c.dataset.pb; hal = 1; el.querySelectorAll("[data-pb]").forEach((b) => b.setAttribute("aria-pressed", String(b === c))); }
    else if (h && !h.disabled) hal = +h.dataset.hal;
    else return;
    const u = new URL(location.href);
    for (const [k, v] of [["pb", pilih], ["pbh", hal > 1 ? hal : ""]]) v ? u.searchParams.set(k, v) : u.searchParams.delete(k);
    history.replaceState(history.state, "", u);
    nanti(() => { gambar(); if (h) { ["[aria-current=page]", ".jm-pag-arah:not([disabled])"].map((s) => daftar.querySelector(s)).find((b) => b?.offsetParent)?.focus({ preventScroll: true }); /* di ponsel nomor disembunyikan */ daftar.scrollIntoView({ block: "start" }); } });
  });
  gambar();
  if (tujuan >= 0) el.querySelector(location.hash)?.scrollIntoView();
  else if (location.hash === "#potensi") el.scrollIntoView();
}
