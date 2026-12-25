/* /rantai-global: pusat rantai pasok global EBT. Kerangka: kepala + ubin angka, sembilan tab ujung ke ujung (?tab=...), tiap tab dimuat malas.
   Semua berkas data dibaca saat runtime dan tahan kosong (rg3_umum.js). Tiap tab ada di rg3_<nama>.js. INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { mulaiHalaman } from "/inti/kepala.js";
import { khSisi } from "/inti/kh.js";
import { hantuHtml } from "/inti/umum.js";
import { tabModul } from "/inti/modul.js";
import { D, muatSemua, berisi, t, esc, num, bukti, kosongTab } from "/rg3_umum.js";

const TAB = [
  { k: "pemasok", ikon: "gedung", g: "pemasok", mod: "/rg3_pemasok.js" }, { k: "pabrik", ikon: "pabrik", g: "pemasok", mod: "/rg3_pabrik.js" },
  { k: "produk", ikon: "daftar2", g: "produk", mod: "/rg3_produk.js" }, { k: "harga", ikon: "tag", g: "produk", mod: "/rg3_harga.js" },
  { k: "logistik", ikon: "kapal", g: "logistik", mod: "/rg3_logistik.js" }, { k: "risiko", ikon: "peringatan", g: "logistik", mod: "/rg3_risiko.js" },
  { k: "kebijakan", ikon: "palu", g: "tkdn", mod: "/rg3_kebijakan.js" }, { k: "tkdn", ikon: "bendera", g: "tkdn", mod: "/rantai_tkdn.js" },
  { k: "wte", ikon: "tek-bio", mod: "/rg3_wte.js" },
  { k: "jalur", ikon: "kapal", g: "logistik", mod: "/jalur.js" },
];
const $ = (id) => document.getElementById(id);

function kepala() {
  const semua = [...(D.surya?.baris || []), ...(D.lain?.baris || []), ...(D.wte?.baris || [])];
  const negara = new Set(semua.map((b) => String(b.negara_iso2 || b.negara || "").toLowerCase()).filter(Boolean));
  const cn = (D.logistik?.risiko?.konsentrasi || []).find((k) => k.komponen === "surya");
  // satu perusahaan bisa ada di beberapa daftar (mis. Andritz, TBEA): dihitung sekali menurut nama
  const nPem = new Set(semua.map((b) => String(b.nama || "").toLowerCase().replace(/[^a-z0-9]/g, ""))).size;
  $("jawab").textContent = semua.length ? t("rg3.lead", { n: num(nPem), m: num(negara.size), p: num((D.produk?.baris || []).length) }) : t("rg3.lead_kosong");
  const ubin = [
    { ikon: "gedung", nilai: semua.length ? num(nPem) : "-", label: t("rg3.u.pemasok") },
    { ikon: "globe", nilai: negara.size ? num(negara.size) : "-", label: t("rg3.u.negara") },
    { ikon: "daftar2", nilai: berisi("produk") ? num(D.produk.baris.length) : "-", label: t("rg3.u.produk") },
    { ikon: "peringatan", nilai: cn ? num(cn.china_pangsa_persen, 1) : "-", satuan: cn ? "%" : "", label: t("rg3.u.cn", { th: cn?.tahun ?? "-" }) },
  ];
  const sisi = khSisi(".jm-kh", { ubin });
  const lencana = [
    bukti(semua.length ? "via-pihak-ketiga" : "", { sumber: "Wikidata, Wikipedia, situs resmi pemasok" }),
    bukti(negara.size ? "via-pihak-ketiga" : "", { sumber: "Wikidata, situs resmi pemasok" }),
    bukti(berisi("produk") ? "resmi" : "", { sumber: "Lembar data (datasheet) pabrikan" }),
    bukti(cn ? cn.tingkat_bukti : "", { sumber: "UN Comtrade", tanggal: cn?.tanggal, cara: cn?.rumus }),
  ];
  sisi?.querySelectorAll(".jm-kh-ub").forEach((u, i) => u.insertAdjacentHTML("beforeend", `<div class="rg3-ub-bukti">${lencana[i]}</div>`));
}

async function mulai() {
  await mulaiHalaman();
  document.addEventListener("jm:bahasa", () => location.reload());
  $("isi").innerHTML = hantuHtml(3);
  await muatSemua();
  kepala();
  $("jawab").insertAdjacentHTML("afterend", `<p class="jm-bantu rg3-lain"><span>${esc(t("rg3.lain"))}</span><a href="/surya">${esc(t("an.tek.surya"))}</a><a href="/angin">${esc(t("an.tek.bayu"))}</a><a href="/bioenergi?tab=pelet">${esc(t("an.tek.bioenergi"))}</a><a href="/hidrogen">${esc(t("an.tek.hidrogen"))}</a><a href="/baterai-ev">${esc(t("an.tek.penyimpanan"))}</a></p>`);
  const semuaKosong = TAB.length && Object.entries(D).every(([k, v]) => k === "orgAda" || v == null);
  if (semuaKosong) { $("isi").innerHTML = kosongTab("rg3.kosong_semua"); return; }
  tabModul({ kode: "rg3", tab: TAB });
}
mulai();
