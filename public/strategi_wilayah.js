/* Strategi wilayah (K-6 PENGETAHUAN-MITRA): arah transisi energi tujuh wilayah dari buku kajian Bappenas 2026, ditanam di /wilayah/<kode>
   (wilayah yang memuat provinsi itu) dan di /target (pilih wilayah, lalu banding antarwilayah). Data: /data/strategi_wilayah.json
   (scripts/pipa/strategi_wilayah.mjs). Angka skenario adalah keluaran model buku, bukan target resmi; tiap bagian membawa halaman buku.
   INP: pilihan wilayah berganti seketika, isi digambar lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { esc, ikon, nanti } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { PROV } from "/inti/prov_singkat.js";
import { sumberLipat } from "/analisis.js";
import { L } from "/info_kerangka.js";

let muatan = null;
const muat = () => (muatan ||= fetch("/data/strategi_wilayah.json", { credentials: "same-origin" }).then((r) => { if (!r.ok) throw new Error("strategi"); return r.json(); }).catch((e) => { muatan = null; throw e; }));
const JENIS = ["surya", "angin", "air", "laut", "bioenergi", "panas_bumi"];
const nHtml = (x, d = 2) => (x == null ? `<span class="sw-kosong">${esc(t("sw.tak_tertulis"))}</span>` : esc(angka(x, { desimal: Number.isInteger(x) ? 0 : d })));
const hal = (h) => t("sw.hal", { h });
const selHtml = (label, isiHtml) => `<td data-label="${esc(label)}"><span>`.concat(isiHtml, "</span></td>");
const barisHtml = (kepala, r) => "<tr>".concat(...r.map((x, i) => selHtml(kepala[i], x)), "</tr>");
const tabelHtml = (kepala, baris) => `<div class="jm-gulir"><table class="jm-tabel jm-tabel--kartu"><thead><tr>${kepala.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody>`.concat(...baris.map((r) => barisHtml(kepala, r)), "</tbody></table></div>");
const catatanHtml = (o) => (o ? `<p class="sw-catat">${ikon("info", 16)}<span>${esc(L(o))}</span></p>` : "");
const sumberHtml = (d, h) => sumberLipat(d.sumber.map((x) => ({ sumber: x.penerbit, halaman: `${x.judul}, ${x.tahun}, ${hal(h)}`, url: x.url, tanggal: x.tanggal_periksa })));

/** Isi satu wilayah: tema, arah, potensi per jenis, skenario 2045, provinsi di dalamnya. kode = provinsi yang sedang dibuka (disorot). */
const provHtml = (w, kode) => w.provinsi.map((k) => (k === kode ? `<b>${esc(PROV[k]?.[0] || k)}</b>` : `<a href="/wilayah/${esc(k)}">${esc(PROV[k]?.[0] || k)}</a>`)).join(", ");
function isiWilayah(d, w, kode) {
  const p = w.potensi_gw, m = w.permintaan_mtoe, s = w.pasokan_mtoe;
  return `${w.tema ? `<p class="sw-tema">${ikon("bendera", 16)}<span><b>${esc(t("sw.tema"))}</b> ${esc(L(w.tema))}</span></p>` : ""}
    <h3 class="sw-sub">${esc(t("sw.h.arah"))} <small>${esc(hal(w.hal))}</small></h3><ul class="sw-arah">${w.arah.map((a) => `<li>${esc(L(a))}</li>`).join("")}</ul>
    <h3 class="sw-sub">${esc(t("sw.h.potensi", { th: p.tahun_data }))} <small>${esc(hal(p.hal))}</small></h3>
    ${tabelHtml([...JENIS.map((j) => t("sw.j." + j)), t("sw.j.total")], [[...JENIS.map((j) => nHtml(p[j])), `<b>${nHtml(p.total)}</b>`]])}${catatanHtml(p.catatan)}
    <h3 class="sw-sub">${esc(t("sw.h.skenario"))} <span class="jm-pil jm-pil-warn">${esc(t("sw.pil.model"))}</span> <small>${esc(hal(m.hal + ", " + s.hal))}</small></h3>
    ${tabelHtml([t("sw.c.skenario"), t("sw.c.permintaan"), t("sw.c.pasokan"), t("sw.c.penopang")], d.skenario.map((k) => [`<b>${esc(L(k.nama))}</b><small class="sw-ket">${esc(L(k.ket))}</small>`, nHtml(m[k.id + "_2045"]), nHtml(s[k.id + "_2045"]), esc(L(s.penopang[k.id]))]))}
    ${m.tahun_2022 != null ? `<p class="sw-catat">${ikon("info", 16)}<span>${esc(t("sw.awal", { n: angka(m.tahun_2022, { desimal: 2 }) }))}</span></p>` : ""}${catatanHtml(m.catatan)}
    <p class="sw-prov">${ikon("wilayah", 16)}<span><b>${esc(t("sw.prov"))}</b> ${provHtml(w, kode)}</span></p>`;
}
const kakiHtml = (d) => `<p class="sw-kaki"><a class="jm-tbl" href="/pustaka?id=${esc(encodeURIComponent(d.sumber[0].pustaka_id))}">${ikon("buku", 16)}<span>${esc(t("sw.ke.pustaka"))}</span></a><a class="jm-tbl" href="/peta">${ikon("globe", 16)}<span>${esc(t("sw.ke.peta"))}</span></a></p>`;

/** Kartu di profil provinsi: strategi wilayah yang memuat provinsi itu. Tanpa data atau tanpa wilayah, wadah dibuang. */
export async function pasangDiWilayah(el, kode) {
  if (!el) return;
  try {
    const d = await muat(), w = d.wilayah.find((x) => x.provinsi.includes(String(kode)));
    if (!w) { el.remove(); return; }
    el.innerHTML = exHtml({ id: "strategi-wilayah", ikon: "kompas", topik: t("sw.ey"), judulHtml: esc(t("sw.t.wilayah", { nama: L(w.nama) })), subHtml: esc(t("sw.s.wilayah", { th: d.sumber[0].tahun })),
      isiHtml: isiWilayah(d, w, String(kode)) + `<p class="sw-kaki"><a class="jm-tbl" href="/target#strategi-wilayah">${ikon("banding", 16)}<span>${esc(t("sw.ke.banding"))}</span></a></p>` + sumberHtml(d, w.hal) });
  } catch { el.remove(); }
}

let pilih = "sumatera";
/** Kartu di /target: pilih wilayah, lalu tabel banding tujuh wilayah. Disisipkan sebelum elemen `sebelum`. */
export async function pasangDiTarget(sebelum) {
  if (!sebelum || document.getElementById("strategi-wilayah")) return;
  let d;
  try { d = await muat(); } catch { return; }
  if (document.getElementById("strategi-wilayah")) return;
  const wadah = document.createElement("div");
  const bandingHtml = () => tabelHtml([t("sw.c.wilayah"), t("sw.c.pot_total"), ...d.skenario.map((k) => t("sw.c.pasokan_k", { nama: L(k.nama) }))],
    d.wilayah.map((w) => [`<a href="/wilayah/${esc(w.provinsi[0])}">${esc(L(w.nama))}</a>`, nHtml(w.potensi_gw.total), ...d.skenario.map((k) => nHtml(w.pasokan_mtoe[k.id + "_2045"]))]));
  const v = d.nasional.investasi;
  wadah.innerHTML = exHtml({ id: "strategi-wilayah", ikon: "kompas", topik: t("sw.ey"), judulHtml: esc(t("sw.t.target", { n: angka(d.jumlah) })), subHtml: esc(t("sw.s.wilayah", { th: d.sumber[0].tahun })),
    isiHtml: `<div class="sw-pilih jm-medan">${pilihHtml({ id: "swPilih", ikon: "wilayah", label: t("sw.pilih"), opsi: d.wilayah.map((w) => [w.id, L(w.nama)]), nilai: pilih })}</div><div id="swIsi"></div>
      <h3 class="sw-sub">${esc(t("sw.h.banding"))}</h3>${bandingHtml()}
      <p class="sw-catat">${ikon("info", 16)}<span>${esc(t("sw.invest", { n: angka(v.nilai), th: v.sampai, h: v.hal }))} ${esc(L(v.ket))}</span></p>${kakiHtml(d)}${sumberHtml(d, "96-182")}` });
  sebelum.before(wadah);
  const gambar = () => { const w = d.wilayah.find((x) => x.id === pilih) || d.wilayah[0]; wadah.querySelector("#swIsi").innerHTML = isiWilayah(d, w, ""); };
  gambar();
  wadah.addEventListener("change", (e) => { if (e.target.id === "swPilih") { pilih = e.target.value; nanti(gambar); } });
  import("/inti/pilih.js").then((m) => m.pasangPilih()).catch(() => {});
  if (location.hash === "#strategi-wilayah") document.getElementById("strategi-wilayah").scrollIntoView({ block: "start" });
}
