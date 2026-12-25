/* Panel analisis provinsi "Potensi Indonesia" (E-49): kekuatan per sumber daya, masalah, peluang, dan tindakan swasta, pemerintah pusat, serta pemda.
   Satu sumber untuk /potensi (tab Peta potensi) dan profil /wilayah. Data: /data/potensi/provinsi.json; nama kabupaten dari radar_kabupaten.json.
   Berkas yang belum terbit = null: pemanggil menulis "belum tersedia", tidak pernah 0. Gaya di /potensi.css. */
import { t, ada, angka } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { L, rujukHtml } from "/kajian_program_alat.js";

const ambil = async (f) => { try { const r = await fetch("/data/" + f, { credentials: "same-origin" }); return r.ok ? await r.json() : null; } catch { return null; } };
const sekali = (f) => { let j; return () => (j ??= ambil(f)); };
export const muatProvinsi = sekali("potensi/provinsi.json");
const muatKab = sekali("radar_kabupaten.json");

/** Nama sumber daya: dari data lapisan bila ada, lalu kamus, lalu kodenya. */
export const namaSd = (id, lapis) => (lapis?.nama ? L(lapis.nama) : ada("ptn.sd." + id) ? t("ptn.sd." + id) : String(id).replace(/[-_]/g, " "));
export const pilSdHtml = (id) => `<span class="pnr-tek">${esc(namaSd(id))}</span>`;
const PIL_WAKTU = { dekat: "ok", menengah: "warn", jauh: "mati" };

const kabHtml = (kode, kab) => { const n = kab?.get(kode); return n ? `<a href="/wilayah?kab=${encodeURIComponent(kode)}">${esc(n)}</a>` : ""; };
const kabBarisHtml = (a, kab) => { const h = (a || []).map((k) => kabHtml(k, kab)).filter(Boolean); return h.length ? `<p class="ptn-kab">${ikon("lokasi", 14)}<span>${h.join(", ")}</span></p>` : ""; };
const daftarHtml = (a) => `<ul class="ptn-butir">${a.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul>`;
const kolomHtml = (ik, kunci, a) => `<section class="ptn-kolom"><h3>${ikon(ik, 18)}<span>${esc(t(kunci))}</span></h3>${a?.length ? daftarHtml(a) : `<p class="jm-bantu">${esc(t("ptn.belum"))}</p>`}</section>`;

/** Isi panel satu provinsi. p = baris provinsi.json; sumber = peta sumber berkas itu; kab = Map(kode -> nama) atau null. */
export function analisisHtml(p, sumber, kab) {
  const srcHtml = (ids) => rujukHtml(ids, sumber);
  const kuatHtml = () => p.analisis.map((a) => `<article class="pnr-kasus"><header>${pilSdHtml(a.sumber_daya)} ${srcHtml(a.sumber)}</header><p>${esc(L(a.isi))}</p>${kabBarisHtml(a.kabkota, kab)}${L(a.catatan) ? `<p class="jm-bantu">${esc(L(a.catatan))}</p>` : ""}</article>`).join("");
  const masalahHtml = () => `<ul class="ptn-butir ptn-masalah">${p.masalah.map((m) => `<li>${esc(L(m.isi))} ${srcHtml(m.sumber)}</li>`).join("")}</ul>`;
  const peluangHtml = () => p.peluang.map((o) => `<article class="pnr-kasus"><header><h4>${esc(L(o.nama))} ${srcHtml(o.sumber)}</h4><span class="jm-pil jm-pil-${PIL_WAKTU[o.waktu] || "mati"}">${esc(t("ptn.waktu." + (PIL_WAKTU[o.waktu] ? o.waktu : "lain")))}</span></header>
    <dl class="pnr-butir"><div><dt>${esc(t("ptn.b.skala"))}</dt><dd>${esc(L(o.skala) || t("ptn.belum"))}</dd></div><div><dt>${esc(t("ptn.b.pemakai"))}</dt><dd>${esc(L(o.pemakai) || t("ptn.belum"))}</dd></div></dl>${kabBarisHtml(o.kabkota, kab)}</article>`).join("");
  return `<p class="ptn-ringkas">${esc(L(p.ringkas))}</p><p class="pnr-tanda">${p.unggulan.map((u) => pilSdHtml(u)).join("")}</p>
    <h3 class="ptn-sub">${ikon("berlian", 18)}<span>${esc(t("ptn.pv.kuat", { n: angka(p.analisis.length) }))}</span></h3><div class="ptn-kisi">${kuatHtml()}</div>
    <h3 class="ptn-sub">${ikon("peringatan", 18)}<span>${esc(t("ptn.pv.masalah", { n: angka(p.masalah.length) }))}</span></h3>${masalahHtml()}
    <h3 class="ptn-sub">${ikon("sasaran", 18)}<span>${esc(t("ptn.pv.peluang", { n: angka(p.peluang.length) }))}</span></h3><div class="ptn-kisi">${peluangHtml()}</div>
    <h3 class="ptn-sub">${ikon("orang", 18)}<span>${esc(t("ptn.pv.tindakan"))}</span></h3><div class="ptn-tiga">${kolomHtml("koper", "ptn.pihak.swasta", p.swasta)}${kolomHtml("parlemen", "ptn.pihak.pemerintah-pusat", p.pemerintah_pusat)}${kolomHtml("wilayah", "ptn.pihak.pemda", p.pemda)}</div>`;
}

export async function petaKab() { const d = await muatKab(); return d ? new Map(d.baris.map((b) => [b.kode, b.nama])) : null; }

/** Profil /wilayah: satu kartu analisis di el. Provinsi tanpa data atau berkas belum terbit: kartu tidak ditampilkan. */
export async function pasangDiWilayah(el, kode) {
  if (!el) return;
  const d = await muatProvinsi(), p = d?.provinsi.find((x) => x.kode === String(kode));
  if (!p) return;
  for (const f of ["/penerapan.css", "/potensi.css"]) if (!document.querySelector(`link[href="${f}"]`)) document.head.insertAdjacentHTML("beforeend", `<link rel="stylesheet" href="${esc(f)}">`); /* kartu dan pil memakai .pnr-* */
  el.innerHTML = exHtml({ id: "potensi-indonesia", ikon: "mahkota", topik: t("ptn.wl.ey"), judulHtml: esc(t("ptn.wl.j", { nama: p.nama, n: angka(p.unggulan.length) })),
    aksiHtml: `<a class="jm-tbl jm-tbl-kecil" href="/potensi?prov=${encodeURIComponent(p.kode)}#peta">${ikon("mahkota", 16)}<span>${esc(t("ptn.wl.buka"))}</span></a>`, isiHtml: analisisHtml(p, d.sumber, await petaKab()) });
}
