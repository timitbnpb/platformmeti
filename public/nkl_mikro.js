/* /nuklir, tab Teknologi: reaktor mikro. Data /data/reaktor_mikro.json dimuat saat tabnya dibuka. */
import { t, tx, ex, esc, luar } from "/nkl_umum.js";
import { grafikHtml } from "/inti/analisis_grafik.js";
import { angka, ada, tanggal } from "/i18n.js";

for (const href of ["/grafik.css", "/analisis/kartu.css"]) if (!document.querySelector(`link[href="${href}"]`)) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href }));

const sumberHtml = (s) => (s ? '<span class="jm-md-sumber">' + luar(s.url, `${s.penerbit}, ${s.tahun}`) + "</span>" : "");
const lipatHtml = (kunci, isi) => "<details><summary>" + esc(t(kunci)) + "</summary>" + isi + "</details>";
const daftarHtml = (a) => `<ul>${a.map((x) => `<li>${esc(tx(x))}</li>`).join("")}</ul>`;
const label = (k, v) => (ada(k + v) ? t(k + v) : v);
const barisHtml = (kol, kepala, sel) => `<tr><th scope="row">${esc(kepala)}</th>${sel.map((selHtml, i) => `<td data-label="${esc(t(kol[i + 1]))}">${selHtml()}</td>`).join("")}</tr>`;
const tabelHtml = (kol, baris) => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(kol.map((k) => t(k)).join(", "))}"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kol.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${baris.join("")}</tbody></table></div>`;
const rp = (x) => `Rp${angka(x.rp_kwh)}/kWh (EST)`;

export async function mulai(el) {
  const r = await fetch("/data/reaktor_mikro.json", { credentials: "same-origin" });
  if (!r.ok) throw new Error("reaktor_mikro " + r.status);
  const d = await r.json(), B = d.biaya, satuan = "Rp/kWh";
  const baris = Object.keys(B.hasil.tengah).map((k) => ({ label: t("nkl.m.p." + k), a: B.hasil.rendah[k].rp_kwh, b: B.hasil.tinggi[k].rp_kwh, t: B.hasil.tengah[k].rp_kwh }));
  const grafik = await grafikHtml("rentang", { baris, tengahNama: t("nkl.m.tengah") }, { lebar: el.clientWidth || 640, d: 0, satuan, judul: tx(B.judul) });
  if (!el.isConnected) return;
  const [jawab, ...sisa] = tx(d.jawaban.teks).split(/(?<=\.) /);
  const dayaTeks = (x) => (x.daya_mwe?.nilai == null ? t("jp.belum") : angka(x.daya_mwe.nilai, { desimal: x.daya_mwe.nilai % 1 ? 1 : 0 }) + " MWe");
  const kolR = ["nkl.m.rancangan", "nkl.c.status", "nkl.m.daya", "nkl.c.uraian"], kolC = ["nkl.m.pengguna", "nkl.m.nilai", "nkl.m.alasan"];
  const rancangan = d.rancangan.map((x) => barisHtml(kolR, `${x.nama} (${x.iso2})`, [() => esc(label("nkl.m.st.", x.status)), () => esc(dayaTeks(x)), () => `${esc(tx(x.keterangan))} ${sumberHtml(x.sumber)}`]));
  const cocok = d.kecocokan.map((x) => barisHtml(kolC, tx(x.pengguna), [() => esc(label("nkl.m.c.", x.nilai)), () => esc(tx(x.alasan))]));
  const gambarHtml = () => grafik;
  const isi = `<p>${esc(sisa.join(" "))}</p><p class="jm-bantu">${esc(t("nkl.m.analisis", { tgl: tanggal(d.diperbarui) }))} ${esc(tx(d.golongan_energi))}</p>
<figure><figcaption>${esc(tx(B.judul))} (EST)</figcaption>${gambarHtml()}</figure><p>${esc(tx(d.ringkasan_biaya))}</p><p class="jm-bantu">${Object.values(B.masukan.sumber).map((s) => sumberHtml(s)).join("; ")}</p>
${lipatHtml("nkl.m.apa", `<p>${esc(tx(d.definisi.teks))}</p><p>${sumberHtml(d.definisi.batas_mwe.sumber)} ${sumberHtml(d.definisi.umur_teras_maks.sumber)}</p>`)}
${lipatHtml("nkl.m.mungkin", `<h3>${esc(t("nkl.m.syarat"))}</h3>${daftarHtml(d.jawaban.syarat)}<h3>${esc(t("nkl.m.belum"))}</h3>${daftarHtml(d.jawaban.belum_terbukti)}${tabelHtml(kolC, cocok)}<ul>${d.rencana_indonesia.map((x) => `<li><b>${esc(x.pihak)}</b>: ${esc(tx(x.teks.id ? x.teks : x.teks.alasan))} ${(x.sumber ? [x.sumber].flat() : []).map((s) => sumberHtml(s)).join(" ")}</li>`).join("")}</ul>`)}
${lipatHtml("nkl.m.izin", `<p>${esc(tx(d.izin.indonesia))}</p><p>${d.izin.sumber.map((s) => sumberHtml(s)).join(" ")}</p><p>${esc(tx(d.izin.lama.alasan))} ${esc(tx(d.izin.biaya.alasan))}</p><p>${esc(tx(d.izin.pembanding_as.teks))} ${sumberHtml(d.izin.pembanding_as.sumber)}</p>`)}
${lipatHtml("nkl.m.dunia", `<p>${esc(tx(d.status_kategori.catatan))} ${esc(t("nkl.m.komersial"))}: ${esc(tx(d.status_kategori["beroperasi-komersial"].alasan))}</p>${tabelHtml(kolR, rancangan)}`)}
${lipatHtml("nkl.m.hitung", `<p>${esc(t("nkl.m.pertama"))}: ${esc(rp(B.mikro_unit_pertama_tengah))}. ${esc(t("nkl.m.beban"))}: ${esc(rp(B.mikro_beban_1mw))}. ${esc(tx(B.mikro_beban_1mw.catatan))}</p><p>${esc(t("nkl.m.impas"))}: Rp${esc(angka(B.harga_solar_impas.nilai))}/liter (EST). ${esc(tx(B.harga_solar_impas.catatan))}</p><p>${esc(tx(B.acuan_inl.catatan))} ${sumberHtml(B.acuan_inl.noak.sumber)}</p>${daftarHtml(B.rumus)}<p>${esc(tx(B.masukan.asumsi_tanpa_sumber))}</p><p>${esc(tx(B.batas))}</p>`)}
${lipatHtml("nkl.m.limbah", `<p>${esc(tx(d.bahan_bakar.teks))}</p><ul>${d.bahan_bakar.pemasok.map((x) => `<li><b>${esc(x.nama)}</b> (${esc(x.negara)}): ${esc(tx(x.status))} ${sumberHtml(x.sumber)}</li>`).join("")}</ul><p>${esc(tx(d.limbah.teks))} ${sumberHtml(d.limbah.bantahan)}</p>`)}`;
  el.innerHTML = ex({ id: "nkl-t-mikro", ikon: "nuklir", topik: t("nkl.m.ey"), judulHtml: esc(jawab), isiHtml: isi });
}
