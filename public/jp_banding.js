/* /jenis-pembangkit, pembanding jenis satu energi: jawaban, grafik modal, lalu tabel. Data /data/jenis_energi/<energi>.json dimuat saat dibuka. */
import { t, bahasaData, tanggal, angka } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { grafikHtml } from "/inti/analisis_grafik.js";
import { tautProyek } from "/inti/tautan.js";

const tx = (o) => (typeof o === "string" ? o : o?.[bahasaData()] ?? o?.id ?? "");
const isiData = new Map();
for (const href of ["/grafik.css", "/analisis/kartu.css"]) if (!document.querySelector(`link[href="${href}"]`)) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href }));

async function ambil(id) {
  if (!isiData.has(id)) {
    const r = await fetch(`/data/jenis_energi/${id}.json`, { credentials: "same-origin" });
    if (!r.ok) throw new Error("jenis_energi " + id + " " + r.status);
    isiData.set(id, await r.json());
  }
  return isiData.get(id);
}

export async function pasang(el, id) {
  const d = await ambil(id);
  const sid = (s) => "sb-" + d.id + "-" + s, n = (v) => angka(v, { desimal: Number.isInteger(v) ? 0 : 1 });
  const sbHtml = (ids) => ids.map((s) => `<button type="button" class="alat-sb" popovertarget="${esc(sid(s))}" aria-label="${esc(t("alat3d.sumber_utk", { nama: d.sumber[s].judul }))}">!</button>`).join("");
  const tautHtml = (s) => `<a href="${esc(d.sumber[s].url)}" target="_blank" rel="noopener noreferrer">${esc(d.sumber[s].judul)}</a>`;
  const nilai = (a) => {
    const rentang = a.rendah != null && a.tinggi != null ? `${n(a.rendah)} - ${n(a.tinggi)}` : "";
    return `${a.nilai == null ? rentang : n(a.nilai) + (rentang ? ` (${rentang})` : "")} ${a.satuan === "persen" ? "%" : a.satuan}, ${a.tahun}`;
  };
  const butirHtml = (label, a) => `<li><b>${esc(label)}</b> ${esc(nilai(a))}${a.bukti === "EST" || a.bukti === "hipotesis" ? " (EST)" : ""}${a.ukuran || a.cakupan ? `, ${esc(tx(a.ukuran || a.cakupan))}` : ""}${a.catatan ? `. ${esc(tx(a.catatan))}` : ""}${sbHtml(a.sumber)}</li>`;
  const angkaHtml = (j) => {
    const a = [
      ...(j.biaya || []).map((b) => butirHtml(t(/\/(kg|MWh)$/.test(b.satuan) ? "jp.b.produksi" : "jp.b.modal"), b)),
      j.faktor_kapasitas?.sumber ? butirHtml(t("jp.b.fk"), j.faktor_kapasitas) : "",
      j.efisiensi_bolak_balik ? butirHtml(t("jp.b.efisiensi"), j.efisiensi_bolak_balik) : "",
      ...(j.angka_lain || []).map((x) => `<li><b>${esc(tx(x.label))}</b> ${esc(tx(x.nilai))}${sbHtml(x.sumber)}</li>`),
    ].join("");
    return a ? "<ul>" + a + "</ul>" : `${esc(t("jp.belum"))}${j.biaya_alasan ? `. ${esc(tx(j.biaya_alasan))}` : ""}`;
  };
  const daftarHtml = (a) => (a?.length ? `<ul>${a.map((x) => `<li>${esc(tx(x))}</li>`).join("")}</ul>` : esc(t("jp.b.belum_uraian")));
  const proyekHtml = (c) => (c.proyek_id ? tautProyek(c.proyek_id, c.nama) : esc(tx(c.nama)));
  const contohHtml = (j) => (j.contoh?.length ? `<ul>${j.contoh.map((c) => `<li>${proyekHtml(c)}</li>`).join("")}</ul>` : esc(j.contoh_alasan ? tx(j.contoh_alasan) : t("jp.b.contoh_belum")));
  const namaHtml = (j) => {
    const u = j.tiga_d ? "#" + j.tiga_d : j.model_3d?.length ? "/alat-3d/" + j.model_3d[0] : "";
    return `${u ? `<a href="${esc(u)}">${esc(tx(j.nama))}</a>` : esc(tx(j.nama))}<p>${esc(tx(j.arti))}</p><p class="jm-bantu">${esc(tx(d.golongan[j.golongan].nama))}${j.matang ? `. ${esc(t("jp.m." + j.matang))}` : ""}${j.terbarukan === false ? `. ${esc(t("jp.b.bukan_ebt"))}` : ""}${j.catatan ? `. ${esc(tx(j.catatan))}` : ""}</p>`;
  };
  const K = ["jp.k.jenis", "jp.k.cocok", "jp.b.butuh", "jp.k.unggul", "jp.k.kurang", "jp.b.contoh", "jp.k.angka"];
  const SEL = [(j) => esc(tx(j.cocok_untuk) || t("jp.b.belum_uraian")), (j) => daftarHtml(j.bagian_utama), (j) => daftarHtml(j.kelebihan), (j) => daftarHtml(j.batas), contohHtml, angkaHtml];
  const barisHtml = (j) => `<tr><th scope="row">${namaHtml(j)}</th>${SEL.map((selHtml) => `<td>${selHtml(j)}</td>`).join("")}</tr>`;
  // ponsel: tujuh kolom jadi satu lipatan per jenis, bukan tabel yang sangat tinggi
  const lipatHtml = (j) => `<details><summary>${esc(tx(j.nama))}</summary>${namaHtml(j)}${SEL.map((selHtml, i) => `<p><b>${esc(t(K[i + 1]))}</b></p>${selHtml(j)}`).join("")}</details>`;
  const tabelHtml = () => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(tx(d.nama))}"><table class="jm-tabel" data-urut="tidak"><thead><tr>${K.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${d.jenis.map((j) => barisHtml(j)).join("")}</tbody></table></div>`;
  const daftarJenisHtml = () => matchMedia("(max-width:640px)").matches ? d.jenis.map((j) => lipatHtml(j)).join("") : tabelHtml();
  const g = d.biaya, judul = g.baris.length ? t("jp.b.grafik", { unit: g.satuan }) : "";
  const grafik = g.baris.length ? await grafikHtml("rentang", { baris: g.baris, ...(g.baris.some((b) => b.t != null) ? { tengahNama: t("jp.b.tengah") } : {}) }, { lebar: el.clientWidth || 640, d: 0, satuan: g.satuan, judul }) : "";
  if (!el.isConnected) return;
  const sumberGrafik = [...new Set(g.baris.flatMap((b) => b.sumber))];
  const gambarHtml = () => grafik;
  const html = `<p><b>${esc(tx(d.jawab))}</b></p>${d.catatan ? `<p>${esc(tx(d.catatan))}</p>` : ""}${grafik ? `<figure><figcaption>${esc(judul)}</figcaption>${gambarHtml()}</figure><p class="jm-bantu">${esc(t("jp.b.sumber"))}: ${sumberGrafik.map((s) => tautHtml(s)).join("; ")}. ${esc([...new Set(g.baris.map((b) => b.tahun))].join(", "))}</p>` : `<p>${esc(t("jp.b.grafik_belum"))}</p>`}${daftarJenisHtml()}<p class="jm-bantu">${esc(tx(d.cara))} ${esc(t("jp.b.diperiksa", { tgl: tanggal(d.diperiksa) }))}</p>${Object.entries(d.sumber).map(([s, x]) => `<div class="alat-pop" popover id="${esc(sid(s))}">${tautHtml(s)}<small>${esc(t("alat3d.diakses", { tgl: tanggal(x.diperiksa) }))}</small></div>`).join("")}`;
  el.innerHTML = html;
}
