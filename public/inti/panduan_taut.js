/* Tautan ke /panduan-proyek di kaki halaman energi, topik, sertifikasi, kerja, regulasi, dan hitung (dipasang kepala.js). */
const ENERGI = { surya: "surya", angin: "bayu", bayu: "bayu", hidro: "hidro", "panas-bumi": "panas_bumi", bioenergi: "bioenergi", "sampah-energi": "sampah_energi", "baterai-ev": "penyimpanan", penyimpanan: "penyimpanan", hidrogen: "hidrogen", "energi-laut": "energi_laut", nuklir: "nuklir" };

/* Alat /hitung per halaman teknologi: dipakai hitung_tautan.js dan kartu energi /panduan-proyek. */
export const ALAT_HALAMAN = {
  "/surya": ["plts-rumah", "plts-usaha", "plts-darat", "plts-terapung", "pompa-surya"],
  "/hidro": ["pltmh"],
  "/angin": ["pltb"],
  "/panas-bumi": ["pltp"],
  "/bioenergi": ["biogas", "biomassa"],
  "/sampah-energi": ["sampah"],
  "/baterai-ev": ["baterai", "kendaraan"],
  "/hidrogen": ["hidrogen"],
  "/investasi": ["pendanaan", "karbon"],
  "/desa-energi": ["desa-mandiri", "tarif"],
  "/energi-laut": [],
};
/* energi panduan -> halaman teknologi (alat) dan berkas proyek yang cocok; laut dan nuklir belum punya alat maupun berkas */
const DARI_PANDUAN = {
  surya: ["/surya", ["plts-atap-publik", "plts-terapung", "plts-desa"]], bayu: ["/angin", ["pltb"]], hidro: ["/hidro", ["pltmh"]], panas_bumi: ["/panas-bumi", ["pltp"]],
  bioenergi: ["/bioenergi", ["biogas", "biomassa"]], sampah_energi: ["/sampah-energi", ["psel"]], penyimpanan: ["/baterai-ev", ["bess-pulau"]], hidrogen: ["/hidrogen", ["hidrogen"]],
};
/** { alat: id /hitung, berkas: id /berkas-proyek } untuk satu energi panduan. */
export function hitungPanduan(energi) {
  const [jalur, berkas] = DARI_PANDUAN[energi] ?? ["", []];
  return { alat: (ALAT_HALAMAN[jalur] ?? []).filter((id) => !(energi === "penyimpanan" && id === "kendaraan")), berkas };
}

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
