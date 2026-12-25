/* /potensi: Potensi Indonesia (KEPUTUSAN-METI E-49). Lima tab: posisi di dunia, banding negara, peta potensi, masalah dan peluang, siapa harus apa.
   Data: /data/potensi/{dunia,banding,lapisan,provinsi}.json (scripts/pipa/keunggulan.mjs). Tiap berkas boleh belum terbit: tabnya menulis "belum tersedia".
   Isi tab ada di potensi_dunia.js, potensi_banding.js, potensi_peta.js; dimuat saat tab dibuka. INP: chrome tab seketika, isi lewat nanti(). */
import { t, angka } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { khUbin } from "/inti/kh.js";
import { nanti, kosongHtml } from "/inti/umum.js";
import { tabHalaman } from "/inti/tab_halaman.js";

const $ = (id) => document.getElementById(id);
const ambil = async (f) => { try { const r = await fetch(`/data/potensi/${f}.json`, { credentials: "same-origin" }); return r.ok ? await r.json() : null; } catch { return null; } };
const tunda = (f) => { let j; return () => (j ??= ambil(f)); };
const D = { dunia: tunda("dunia"), banding: tunda("banding"), lapisan: tunda("lapisan"), provinsi: tunda("provinsi") };

/* tab -> [modul, fungsi, berkas yang wajib ada] */
const TAB = [
  ["dunia", "globe", "/potensi_dunia.js", "dunia", ["dunia"]],
  ["banding", "banding", "/potensi_banding.js", "banding", ["banding"]],
  ["peta", "peta", "/potensi_peta.js", "peta", ["lapisan", "provinsi"]],
  ["masalah", "peringatan", "/potensi_banding.js", "masalah", ["banding"]],
  ["pihak", "orang", "/potensi_banding.js", "pihak", ["banding"]],
];
const siap = new Set();
async function isi(k, i, mod, fn, perlu) {
  if (siap.has(k)) return;
  siap.add(k);
  const el = $("ptnP" + (i + 1)), data = Object.fromEntries(await Promise.all(perlu.map(async (n) => [n, await D[n]()])));
  if (perlu.every((n) => !data[n])) { el.innerHTML = kosongHtml("ptn.belum_terbit"); return; }
  await (await import(mod))[fn](el, data);
}
async function kepala() {
  const d = await D.dunia(), p = await D.provinsi();
  if (!d) return;
  const klaim = d.sumber_daya.flatMap((s) => s.klaim), tiga = d.sumber_daya.filter((s) => s.ukuran.some((u) => u.peringkat_dunia != null && u.peringkat_dunia <= 3)).length;
  khUbin("ptnUbin", [
    { ikon: "mahkota", nilai: angka(tiga), satuan: t("ptn.u.dari", { n: angka(d.sumber_daya.length) }), label: t("ptn.u.tiga") },
    { ikon: "centang", nilai: angka(klaim.filter((k) => k.nilai === "benar").length), satuan: t("ptn.u.dari", { n: angka(klaim.length) }), label: t("ptn.u.klaim") },
    ...(p ? [{ ikon: "wilayah", nilai: angka(p.provinsi.length), label: t("ptn.u.prov") }] : []),
  ]);
}

await mulaiHalaman();
/* tautan lama ?prov=<kode> tanpa jangkar langsung membuka tab peta */
if (new URLSearchParams(location.search).get("prov") && !location.hash) history.replaceState(null, "", location.pathname + location.search + "#peta");
const tab = tabHalaman("ptnTab", { label: "ptn.tab", judul: "ptn.title", tab: TAB.map(([k, ik, mod, fn, perlu], i) => ({ k, ikon: ik, teks: "ptn.tab." + k, panel: "ptnP" + (i + 1), muat: () => isi(k, i, mod, fn, perlu) })) });
kepala();
document.addEventListener("jm:bahasa", () => nanti(() => { siap.clear(); kepala(); tab.buka($("ptnTab").querySelector('[aria-selected="true"]').dataset.tab); }));
