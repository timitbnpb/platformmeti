/* /lelang tab Papan tender (K-9 PENGETAHUAN-MITRA): tender terbuka dan segera dibuka dengan pemberi, jadwal, batas waktu, syarat pokok,
   dan tautan resmi; yang lewat batas pindah sendiri ke arsip menurut tanggal hari ini. Data: /data/papan_tender.json
   (scripts/pipa/papan_tender.mjs). Aturan tanggal di lelang_papan_hitung.js. INP: paginasi arsip menyorot nomor dulu, isi menyusul. */
import { t, angka, tanggal } from "/i18n.js";
import { esc, ikon, kosongHtml, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { buktiHtml } from "/inti/bukti.js";
import { pilTek as pilTekHtml } from "/inti/ikon_tek.js";
import { navLokal as navLokalHtml, pasangLokal, perLayar } from "/inti/paginasi.js";
import { L } from "/info_kerangka.js";
import { tglTeks, luar as luarHtml } from "/lelang_umum.js";
import { hariIni, statusTender, sisaHari, pisahTender } from "/lelang_papan_hitung.js";

const PER = perLayar(10);
const ST = { terbuka: ["jm-pil-ok", "centang"], nanti: ["", "kalender"], arsip: ["jm-pil-mati", "jejak"] };
const pilStatusHtml = (s) => `<span class="jm-pil ${ST[s][0]} pt-st">${ikon(ST[s][1], 14)}<span>${esc(t("ptd.st." + s))}</span></span>`;
const kap = (b) => (b.kapasitas_mw == null ? "" : b.kapasitas_mw < 1 ? `${angka(b.kapasitas_mw * 1000)} kW` : `${angka(b.kapasitas_mw)} MW`);
const sumberHtml = (b) => b.sumber.map((s) => `${luarHtml(s.url, s.penerbit)} <span class="lel-tg">${esc(tanggal(s.terbit))}</span>`).join(", ");

function sisaHtml(b, kini) {
  if (!b.tenggat) return `<p class="pt-sisa pt-sisa-tak">${ikon("jam", 16)}<span>${esc(t("ptd.tanpa_batas"))}</span></p>`;
  const n = sisaHari(b, kini);
  return `<p class="pt-sisa${n <= 7 ? " pt-sisa-dekat" : ""}">${ikon("jam", 16)}<span><b>${esc(n === 0 ? t("ptd.hari_ini") : t("ptd.sisa", { n: angka(n) }))}</b> ${esc(L(b.tenggat_ket))}, ${esc(tanggal(b.tenggat))}</span></p>`;
}
function kartuHtml(b, kini) {
  return `<article class="pt-kartu" id="t-${esc(b.id)}">
    <div class="pt-kartu-hd">${pilStatusHtml(statusTender(b, kini))}${pilTekHtml(b.teknologi)}${buktiHtml(b.tingkat_bukti, { sumber: b.sumber[0].penerbit, tanggal: tanggal(b.tanggal_periksa) })}</div>
    <h3>${esc(L(b.judul))}</h3>
    <dl class="pt-fakta"><div><dt>${esc(t("ptd.pemberi"))}</dt><dd>${esc(b.pemberi)}</dd></div>${kap(b) ? `<div><dt>${esc(t("ptd.kapasitas"))}</dt><dd>${esc(kap(b))}</dd></div>` : ""}<div><dt>${esc(t("ptd.lokasi"))}</dt><dd>${esc(b.lokasi)}</dd></div></dl>
    ${sisaHtml(b, kini)}
    <h4>${esc(t("ptd.jadwal"))}</h4><ol class="pt-jadwal">${b.jadwal.map((j) => `<li><span class="lel-tg">${esc(j.tanggal.length === 10 ? tanggal(j.tanggal) : tglTeks(j.tanggal))}</span><span>${esc(L(j.ket))}</span></li>`).join("")}</ol>
    <h4>${esc(t("ptd.syarat"))}</h4><ul class="pt-syarat">${b.syarat.map((s) => `<li>${esc(L(s))}</li>`).join("")}</ul>
    ${b.catatan ? `<p class="pt-catat">${ikon("info", 16)}<span>${esc(L(b.catatan))}</span></p>` : ""}
    <p class="pt-kaki"><a class="jm-tbl jm-tbl-utama" href="${esc(b.tautan_resmi.url)}" target="_blank" rel="noopener noreferrer">${ikon("tautan", 16)}<span>${esc(t("ptd.resmi"))}</span></a>${b.putaran_id ? `<button type="button" class="jm-tbl" data-putaran="${esc(b.putaran_id)}">${ikon("daftar2", 16)}<span>${esc(t("ptd.riwayat"))}</span></button>` : ""}</p>
    <p class="pt-sumber">${esc(t("lb.sumber"))} ${sumberHtml(b)}. ${esc(t("ptd.diperiksa", { tgl: tanggal(b.tanggal_periksa) }))}</p></article>`;
}
const selHtml = (kunci, isiHtml) => `<td data-label="${esc(t(kunci))}"><span>`.concat(isiHtml, "</span></td>");
function arsipHtml(arsip) {
  if (!arsip.length) return kosongHtml("ptd.arsip_kosong");
  const kepala = ["ptd.c.tender", "ptd.pemberi", "ptd.c.batas", "ptd.c.resmi", "ptd.c.sumber"];
  return `<div class="jm-gulir"><table class="jm-tabel jm-tabel--kartu"><thead><tr>${kepala.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${arsip.map((b, i) => `<tr${i >= PER ? " hidden" : ""}>${
    selHtml(kepala[0], `<span class="lel-nm"><b>${esc(L(b.judul))}</b><small>${esc([kap(b), b.lokasi].filter(Boolean).join(", "))}</small></span>`)}${selHtml(kepala[1], esc(b.pemberi))}${
    selHtml(kepala[2], `<span class="lel-nm"><b class="lel-tg">${esc(tanggal(b.tenggat))}</b><small>${esc(L(b.tenggat_ket))}</small>${b.catatan ? `<small>${esc(L(b.catatan))}</small>` : ""}</span>`)}${
    selHtml(kepala[3], luarHtml(b.tautan_resmi.url, t("ptd.buka_resmi")))}${selHtml(kepala[4], sumberHtml(b))}</tr>`).join("")}</tbody></table></div>${navLokalHtml({ total: arsip.length, per: PER, satuan: "ptd.u.tender" })}`;
}

export async function mulai(panel) {
  let d;
  try { const r = await fetch("/data/papan_tender.json", { credentials: "same-origin" }); if (!r.ok) throw new Error("papan"); d = await r.json(); } catch { panel.innerHTML = galatHtml("umum", true); return; }
  const kini = hariIni(), { papan, arsip } = pisahTender(d.baris, kini), buka = papan.filter((b) => statusTender(b, kini) === "terbuka").length;
  panel.innerHTML = exHtml({ id: "papan", ikon: "lelang", topik: t("lel.tab.papan"), judulHtml: esc(t("ptd.j", { n: angka(buka), m: angka(papan.length - buka) })), subHtml: esc(t("ptd.s", { tgl: tanggal(kini) })),
    isiHtml: (papan.length ? `<div class="pt-kisi">${papan.map((b) => kartuHtml(b, kini)).join("")}</div>` : kosongHtml("ptd.kosong"))
      + `<p class="pt-catat">${ikon("info", 16)}<span>${esc(t("ptd.catat", { tgl: tanggal(d.meta.diperbarui) }))}</span></p>` })
    + exHtml({ id: "arsip-tender", ikon: "jejak", topik: t("ptd.arsip.ey"), judulHtml: esc(t("ptd.arsip.j", { n: angka(arsip.length) })), subHtml: esc(t("ptd.arsip.s")), isiHtml: arsipHtml(arsip) });
  pasangLokal(panel, (w) => w.parentElement.querySelectorAll("tbody tr"));
  panel.addEventListener("click", (e) => { const b = e.target.closest("[data-putaran]"); if (b) dispatchEvent(new CustomEvent("lel:buka", { detail: b.dataset.putaran })); });
}
