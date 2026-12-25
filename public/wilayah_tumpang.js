/* /wilayah tingkat nasional: matriks tumpang tindih lapisan lahan (hektare) dan batang per provinsi untuk pasangan terpilih.
   Data klaim_lahan.json: perkiraan raster (Hipotesis), dimuat saat exhibit mendekati layar. */
import { esc } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { aksiHtml } from "/inti/aksi_ex.js";
import { muatData, sumberLipat, batangHtml, pasangBar, pil, num } from "/analisis.js";
import { muatTeks, tt } from "/info_kerangka.js";

export const LAPIS_MATRIKS = ["lindung", "hti", "hph", "sawit", "mangrove"];
/** Matriks simetris dari nasional.tumpang ({"a+b": ha}); diagonal dan pasangan tanpa angka = null. */
export function matriksTumpang(tumpang, lapis = LAPIS_MATRIKS) {
  return lapis.map((a) => lapis.map((b) => (a === b ? null : tumpang[a + "+" + b] ?? tumpang[b + "+" + a] ?? null)));
}
/** Provinsi berurut menurut luas tumpang tindih satu pasangan "a+b". */
export function provinsiPasangan(provinsi, kunci) {
  const [a, b] = kunci.split("+");
  return Object.entries(provinsi).map(([kode, p]) => ({ kode, nama: p.nama, ha: p.tumpang[a + "+" + b] ?? p.tumpang[b + "+" + a] ?? 0 })).filter((x) => x.ha > 0).sort((x, y) => y.ha - x.ha);
}

export async function figTumpang(id) {
  const [K] = await Promise.all([muatData("klaim_lahan.json"), muatTeks("wilayah")]);
  const el = document.getElementById(id), pasangan = Object.entries(K.nasional.tumpang).filter(([k]) => k.split("+").every((l) => LAPIS_MATRIKS.includes(l))).sort((a, b) => b[1] - a[1]);
  if (!el || !pasangan.length) { el?.remove(); return; }
  let pilih = pasangan[0][0];
  const nm = (l) => tt("wil.lapis." + l), pas = (k) => k.split("+").map(nm).join(" + ");
  const gambar = () => {
    const M = matriksTumpang(K.nasional.tumpang), maks = pasangan[0][1], rows = provinsiPasangan(K.provinsi, pilih);
    const tabelHtml = () => `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak" aria-label="${esc(tt("wil.tumpang.ey"))}"><thead><tr><th></th>${LAPIS_MATRIKS.map((l) => `<th class="jm-num">${esc(nm(l))}</th>`).join("")}</tr></thead><tbody>${LAPIS_MATRIKS.map((a, i) => `<tr><th scope="row">${esc(nm(a))}</th>${LAPIS_MATRIKS.map((b, j) => {
      const v = M[i][j]; if (v == null) return `<td class="jm-num" data-label="${esc(nm(b))}">-</td>`;
      const k = K.nasional.tumpang[a + "+" + b] != null ? a + "+" + b : b + "+" + a;
      return `<td class="jm-num" data-label="${esc(nm(b))}" data-isi="${Math.round((v / maks) * 60)}"><button type="button" class="jm-urut" data-pasang="${esc(k)}" aria-pressed="${esc(k === pilih)}">${esc(num(v))}</button></td>`;
    }).join("")}</tr>`).join("")}</tbody></table></div>`;
    document.getElementById(id).outerHTML = exHtml({ id, ikon: "peta", topik: tt("wil.tumpang.ey"), judulHtml: esc(tt("wil.tumpang.j", { pasang: pas(pasangan[0][0]), ha: "\u0001" })).replace("\u0001", `<span class="jm-hl">${esc(num(pasangan[0][1]))} ha</span>`),
      subHtml: `${esc(tt("wil.tumpang.sub"))} ${pil("an.hipotesis")}`,
      aksiHtml: aksiHtml() + sumberLipat(K.status.filter((s) => s.sumber).map((s) => ({ sumber: s.sumber, tahun: s.tahun, tanggal: K.dibangun_pada }))),
      isiHtml: `${tabelHtml()}<h3 class="jm-wp-h3">${esc(tt("wil.tumpang.prov", { pasang: pas(pilih), n: rows.length }))}</h3>${batangHtml(rows.slice(0, 15).map((x) => ({ label: x.nama, labelHtml: `<a href="/wilayah?prov=${esc(x.kode)}">${esc(x.nama)}</a>`, bagian: [{ nilai: x.ha, kelas: "jm-an-b1" }], teks: num(x.ha) + " ha" })), { label: pas(pilih) })}` });
    const baru = document.getElementById(id);
    for (const td of baru.querySelectorAll("td[data-isi]")) td.style.background = `color-mix(in srgb, var(--warn) ${td.dataset.isi}%, transparent)`;
    pasangBar(baru);
    baru.addEventListener("click", (e) => { const b = e.target.closest("[data-pasang]"); if (b) { pilih = b.dataset.pasang; gambar(); } });
  };
  gambar();
  document.addEventListener("jm:bahasa", gambar);
}
