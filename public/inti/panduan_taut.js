/* Tautan ke /panduan-proyek di kaki halaman energi, topik, sertifikasi, kerja, regulasi, dan hitung (dipasang kepala.js). */
const ENERGI = { surya: "surya", angin: "bayu", bayu: "bayu", hidro: "hidro", "panas-bumi": "panas_bumi", bioenergi: "bioenergi", "sampah-energi": "sampah_energi", "baterai-ev": "penyimpanan", penyimpanan: "penyimpanan", hidrogen: "hidrogen", "energi-laut": "energi_laut", nuklir: "nuklir" };

export function tujuanPanduan(jalur, cari = "") {
  const [a, b] = jalur.split("/").filter(Boolean);
  const e = ENERGI[a === "topik" ? b || new URLSearchParams(cari).get("id") : a];
  return "/panduan-proyek" + (e ? "?energi=" + e : "");
}

export async function pasangPanduanTaut() {
  const [{ t }, { esc, ikon }] = await Promise.all([import("/i18n.js"), import("/inti/umum.js")]); // dinamis: tujuanPanduan diuji di Node
  const main = document.querySelector("main");
  if (!main || document.getElementById("panduanTaut")) return;
  main.insertAdjacentHTML("beforeend", `<p id="panduanTaut"><a class="jm-tbl jm-tbl-kecil" href="${esc(tujuanPanduan(location.pathname, location.search))}">${ikon("jam", 16)}<span data-i18n="ps.h.panduan-proyek">${esc(t("ps.h.panduan-proyek"))}</span></a></p>`);
}
