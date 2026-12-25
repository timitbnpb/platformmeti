/* /sektor?tab=startup: peta startup dan perusahaan energi terbarukan (LEMBAR-LENGKAP §7). Dua tampilan, satu saringan:
   matriks sektor x tahap rantai dan peta provinsi/kota. Data = /data/peta_startup.json (scripts/pipa/peta_startup.mjs). */
import { t, angka, tanggal, bahasaData } from "/i18n.js";
import { esc, ikon, nanti, debounce, hantuHtml } from "/inti/umum.js";
import { muat, urlAman, norm } from "/publik.js";
import { PROV } from "/inti/prov_singkat.js";
import { petaKoroplet } from "/peta_koroplet.js";
import { BATAS_ID } from "/inti/peta_indonesia.js";
import { exHtml, pilihHtml, cariHtml } from "/inti/komponen.js";
import { aksiHtml, hlHtml } from "/inti/aksi_ex.js";
import { paginasiHtml, perLayar } from "/inti/paginasi.js";
import { saatBahasa } from "/analisis.js";
import { SEKTOR, TAHAP, saring, matriks, petaHitung, ringkas, dariUrl, keUrl, provDari } from "/inti/peta_startup_saring.js";

const PER_SEL = 6, PER = perLayar(24);
let D, f, akar, dlg, isi = null, buka = null, hal = 1; // isi = daftar dialog yang sedang tampil, buka = satu perusahaan

const sek = (k) => t("ps.st.sk." + k), thp = (k) => t("ps.st.th." + k), namaProv = (k) => PROV[k]?.[0] || k;
const tahun = (r) => (r.t ? String(r.t) : t("ps.st.tahun_kosong"));
const inisial = (n) => n.replace(/^PT\.?\s+|\s*\([^)]*\)/gi, "").split(/\s+/).slice(0, 2).map((x) => x[0] || "").join("").toUpperCase();
const logoHtml = (r) => `<span class="ps-logo${r.lgg ? " ps-gelap" : ""}">${r.lg ? `<img src="${esc(r.lg)}" width="36" height="36" alt="" loading="lazy" decoding="async">` : `<span aria-hidden="true">${esc(inisial(r.n))}</span>`}</span>`;
const tip = (r) => `${r.n}: ${[r.sk.map(sek).join(", "), r.th.map(thp).join(", "), r.ko || t("ps.st.kota_kosong"), tahun(r)].join("; ")}`;
const tombolHtml = (r) => `<button type="button" class="ps-satu" data-id="${esc(r.id)}" data-tip="${esc(tip(r))}" aria-label="${esc(r.n)}">${logoHtml(r)}</button>`;
const pilihan = () => saring(D.baris, f);

/* ---------- ringkasan dan matriks ---------- */
function ringkasanHtml(baris) {
  const r = ringkas(baris), kartuHtml = (l, v, k) => `<div><dt>${esc(t(l))}</dt><dd><b>${esc(v)}</b>${k ? `<span>${esc(k)}</span>` : ""}</dd></div>`;
  const n = (x) => t("ps.st.n_perusahaan", { n: angka(x) });
  return `<dl class="ps-ring">${kartuHtml(f.semua ? "ps.st.r.semua" : "ps.st.r.startup", angka(r.n))}${kartuHtml("ps.st.r.sektor", r.sektor ? sek(r.sektor[0]) : "-", r.sektor && n(r.sektor[1]))}${kartuHtml("ps.st.r.tahap", r.tahap ? thp(r.tahap[0]) : "-", r.tahap && n(r.tahap[1]))}</dl>`;
}
function matriksHtml(baris) {
  const m = matriks(baris, f);
  const selHtml = (rs, s, th) => `<td data-th="${esc(thp(th))}"><span class="ps-n">${angka(rs.length)}</span>${rs.length
    ? `<div class="ps-logos">${rs.slice(0, PER_SEL).map((r) => tombolHtml(r)).join("")}${rs.length > PER_SEL ? `<button type="button" class="ps-lagi" data-sel="${esc(s)}|${esc(th)}" aria-label="${esc(t("ps.st.semua_sel", { n: angka(rs.length), s: sek(s), t: thp(th) }))}">+${angka(rs.length - PER_SEL)}</button>` : ""}</div>`
    : `<span class="ps-kosong">${esc(t("ps.st.belum"))}</span>`}</td>`;
  return `<div class="ps-gulir jm-gx" tabindex="0" role="region" aria-label="${esc(t("ps.st.matriks"))}"><table data-tanpa-pag class="ps-mat${m.tahap.length === 1 ? " ps-mat1" : ""}"><thead><tr><td></td>${m.tahap.map((x) => `<th scope="col">${esc(thp(x))}</th>`).join("")}</tr></thead><tbody>${m.sektor.map((s, i) => `<tr><th scope="row">${esc(sek(s))}</th>${m.sel[i].map((rs, j) => selHtml(rs, s, m.tahap[j])).join("")}</tr>`).join("")}</tbody></table></div>`;
}

/* ---------- peta ---------- */
const LEBAR = 960, TINGGI = Math.round((LEBAR * 18) / 47.5), [[X0, Y0], [X1, Y1]] = BATAS_ID;
async function petaHtml(baris) {
  const h = petaHitung(baris, f.mode), maks = Math.max(1, ...[...h.prov.values()].map((x) => x.length));
  const data = new Map([...h.prov].map(([k, a]) => [k, { kelas: Math.min(4, Math.floor((Math.sqrt(a.length) / Math.sqrt(maks)) * 5)), tip: `${namaProv(k)}: ${t("ps.st.n_perusahaan", { n: angka(a.length) })}` }]));
  const svg = await petaKoroplet({ data, nama: (k) => `${namaProv(k)}: ${t("ps.st.belum")}`, label: t("ps.st.peta_label") });
  const titik = [...h.kota].sort((a, b) => b[1].baris.length - a[1].baris.length).map(([nama, { ll, baris: a }]) =>
    `<circle class="ps-titik" cx="${Math.round(((ll[0] - X0) / (X1 - X0)) * LEBAR)}" cy="${Math.round(((Y1 - ll[1]) / (Y1 - Y0)) * TINGGI)}" r="${Math.min(14, 3 + Math.round(Math.sqrt(a.length)))}" data-kota="${esc(nama)}" data-tip="${esc(`${nama}: ${t("ps.st.n_perusahaan", { n: angka(a.length) })}`)}" tabindex="0" role="button" aria-label="${esc(`${nama}: ${a.length}`)}"/>`).join("");
  const daftar = [...h.prov].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([k, a]) => `<li><button type="button" data-prov="${esc(k)}"><span>${esc(namaProv(k))}</span><b>${angka(a.length)}</b></button></li>`).join("");
  // titik kecil sulit diketuk di HP dan menumpuk di Jabodetabek: daftar kota sebagai sasaran sentuh
  const kota = [...h.kota].sort((a, b) => b[1].baris.length - a[1].baris.length || a[0].localeCompare(b[0])).map(([k, x]) => `<li><button type="button" data-kota="${esc(k)}"><span>${esc(k)}</span><b>${angka(x.baris.length)}</b></button></li>`).join("");
  const kotaHtml = () => (kota ? `<details class="ps-kota"><summary>${esc(t("ps.st.kota"))}</summary><ul class="ps-prov">` + kota + "</ul></details>" : "");
  const lepas = [h.tanpa.length ? `<button type="button" class="jm-tbl" data-tanpa="prov">${esc(t(f.mode === "kerja" ? "ps.st.tanpa_wk" : "ps.st.tanpa_kantor", { n: angka(h.tanpa.length) }))}</button>` : "",
    f.mode === "kantor" && h.tanpaKota.length ? `<button type="button" class="jm-tbl" data-tanpa="kota">${esc(t("ps.st.tanpa_kota", { n: angka(h.tanpaKota.length) }))}</button>` : ""].join("");
  const sisipHtml = () => svg.replace("</svg>", titik + "</svg>").replace(' focusable="false"', ' focusable="false" class="jm-gx"');
  const lepasHtml = () => (lepas ? `<p class="ps-lepas">` + lepas + "</p>" : "");
  const provHtml = () => (daftar ? `<ul class="ps-prov">` + daftar + "</ul>" : `<p class="ps-kosong">${esc(t("ps.st.tak_ada"))}</p>`);
  return `<div class="ps-peta">${sisipHtml()}</div>${lepasHtml()}${provHtml()}${kotaHtml()}`;
}

let urutGambar = 0;
async function gambar() {
  const n = ++urutGambar, baris = pilihan(), el = akar.querySelector("#psIsi");
  akar.querySelector(".jm-ex-j").innerHTML = hlHtml(f.semua ? "ps.st.judul_semua" : "ps.st.judul", angka(baris.length));
  akar.querySelector("#psRing").innerHTML = ringkasanHtml(baris);
  akar.querySelector("#psKantor").hidden = f.lihat !== "peta";
  for (const b of akar.querySelectorAll("[data-set]")) b.setAttribute("aria-pressed", String(b.dataset.nilai === String(f[b.dataset.set])));
  const html = f.lihat === "peta" ? await petaHtml(baris) : matriksHtml(baris);
  if (n === urutGambar) el.innerHTML = html;
}
function ubah(k, v) {
  f = { ...f, [k]: v, kota: "" };
  history.replaceState(null, "", location.pathname + keUrl(f, location.search) + location.hash);
  for (const b of akar.querySelectorAll(`[data-set="${esc(k)}"]`)) b.setAttribute("aria-pressed", String(b.dataset.nilai === String(v))); // tanda tekan urgent, isi menyusul
  nanti(gambar);
}

/* ---------- dialog: daftar satu sel/daerah, atau rincian satu perusahaan ---------- */
const lencanaHtml = (r) => [r.st ? ["ps.st.startup", ""] : null, r.luar ? ["ps.st.induk_luar", ""] : null, r.status === "alih" ? ["ps.st.alih", "jm-pil-warn"] : null, r.status === "ragu" ? ["ps.st.status_ragu", "jm-pil-warn"] : null]
  .filter(Boolean).map(([k, c]) => `<span class="jm-pil ${esc(c)}">${esc(t(k))}</span>`).join("");
function rincianHtml(r) {
  const barisHtml = (k, v) => (v ? `<div><dt>${esc(t(k))}</dt><dd>` + v + "</dd></div>" : "");
  const luarHtml = (u, teks) => (urlAman(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(teks)}</a>` : esc(teks));
  const dana = r.pd?.map(([th, tahap, usd, u]) => `<li>${luarHtml(u, [th, tahap, usd ? "US$" + angka(usd / 1e6, { desimal: 1 }) + " " + t("ps.st.juta") : ""].filter(Boolean).join(", "))}</li>`).join("");
  const teks = r.k?.[bahasaData()] || r.k?.id;
  return `${teks ? `<p>${esc(teks)}</p>` : ""}<dl class="ps-rinci">${barisHtml("ps.st.sektor", esc(r.sk.map(sek).join(", ")))}${barisHtml("ps.st.tahap", esc(r.th.map(thp).join(", ")))}${barisHtml("ps.st.kota", esc([r.ko, r.pv && namaProv(r.pv)].filter(Boolean).join(", ") || t("ps.st.kota_kosong")))}${barisHtml("ps.st.tahun", esc(tahun(r)))}${barisHtml("ps.st.wk", esc(r.wk.map(namaProv).join(", ")))}${barisHtml("ps.st.induk", r.induk && esc(r.induk))}${barisHtml("ps.st.dana", dana && "<ul>" + dana + "</ul>")}${barisHtml("ps.st.sumber", `<ul>${r.sb.map(([n, u]) => `<li>${luarHtml(u, n)}</li>`).join("")}</ul>`)}</dl><p class="ps-taut">${r.w ? `<a class="jm-tbl" href="${esc(urlAman(r.w))}" target="_blank" rel="noopener noreferrer">${ikon("globe", 16)}<span>${esc(t("ps.st.situs"))}</span></a>` : ""}${r.o ? `<a class="jm-tbl" href="/o/${esc(r.o)}">${ikon("direktori", 16)}<span>${esc(t("ps.st.profil"))}</span></a>` : ""}</p>`;
}
function isiDialog(fokusId) {
  const r = buka;
  const judul = r ? r.n : isi.judul;
  const badanHtml = () => (r ? `<div class="ps-cap">${lencanaHtml(r)}</div>${rincianHtml(r)}`
    : `<ul class="ps-daftar">${isi.baris.slice((hal - 1) * PER, hal * PER).map((x) => `<li><button type="button" data-id="${esc(x.id)}">${logoHtml(x)}<span><b>${esc(x.n)}</b><small>${esc([x.ko || t("ps.st.kota_kosong"), tahun(x)].join(", "))}</small></span></button></li>`).join("")}</ul>${isi.baris.length ? paginasiHtml({ hal, total: isi.baris.length, per: PER }) : `<p class="ps-kosong">${esc(t("ps.st.belum"))}</p>`}`);
  dlg.innerHTML = `<header class="ps-dlg-h">${r && isi ? `<button type="button" class="jm-tbl" data-kembali>${ikon("panah-kiri", 16)}<span>${esc(t("ps.st.kembali"))}</span></button>` : ""}${r ? logoHtml(r) : ""}<h3 id="psDlgJ" tabindex="-1">${esc(judul)}</h3><button type="button" class="jm-tbl ps-tutup" data-tutup aria-label="${esc(t("ps.st.tutup"))}">${ikon("tutup", 18)}</button></header>${badanHtml()}`;
  // innerHTML baru membuang fokus ke BODY: kembalikan ke butir yang tadi dipilih, kalau tidak ke judul
  if (dlg.open) (dlg.querySelector(fokusId ? `[data-id="${CSS.escape(fokusId)}"]` : "h3") || dlg.querySelector("h3")).focus();
}
let pembuka = null;
function tampil(daftar, satu) {
  isi = daftar; buka = satu || null; hal = 1; isiDialog();
  if (!dlg.open) { pembuka = document.activeElement; dlg.showModal(); }
}
const byId = (id) => D.baris.find((r) => r.id === id);

function klik(e) {
  const x = (s) => e.target.closest(s);
  let el;
  if ((el = x("[data-set]"))) return ubah(el.dataset.set, el.dataset.set === "semua" ? el.dataset.nilai === "true" : el.dataset.nilai);
  if ((el = x("[data-tutup]"))) return dlg.close();
  if (x("[data-kembali]")) { const id = buka.id; buka = null; return isiDialog(id); }
  if (dlg.contains(e.target)) {
    if ((el = x("[data-hal]"))) { hal = Number(el.dataset.hal); return isiDialog(); }
    if ((el = x("[data-id]"))) { buka = byId(el.dataset.id); return isiDialog(); }
    if (e.target === dlg) dlg.close(); // klik latar
    return;
  }
  if ((el = x("[data-id]"))) return tampil(null, byId(el.dataset.id));
  const baris = pilihan();
  if ((el = x("[data-sel]"))) { const [s, th] = el.dataset.sel.split("|"); return tampil({ judul: `${sek(s)}, ${thp(th)}`, baris: baris.filter((r) => r.sk.includes(s) && r.th.includes(th)) }); }
  if ((el = x("[data-kota]"))) return tampil({ judul: el.dataset.kota, baris: baris.filter((r) => r.ko === el.dataset.kota && r.ll) });
  if ((el = x("[data-prov], .inf-pv"))) { const k = el.dataset.prov || el.dataset.kode; return tampil({ judul: namaProv(k), baris: baris.filter((r) => provDari(r, f.mode).includes(k)) }); }
  if ((el = x("[data-tanpa]"))) {
    const kota = el.dataset.tanpa === "kota", h = petaHitung(baris, f.mode);
    return tampil({ judul: el.textContent, baris: kota ? h.tanpaKota : h.tanpa });
  }
}

/* ---------- ekspor ---------- */
function csv(e) {
  const k = ["ps.st.c.nama", "ps.st.startup", "ps.st.sektor", "ps.st.tahap", "ps.st.kota", "ps.st.prov", "ps.st.wk", "ps.st.tahun", "ps.st.induk_luar", "ps.st.situs", "ps.st.sumber"].map((x) => t(x));
  e.detail.baris = [k, ...pilihan().map((r) => [r.n, r.st ? t("ps.st.ya") : t("ps.st.tidak"), r.sk.map(sek).join("; "), r.th.map(thp).join("; "), r.ko || "", r.pv ? namaProv(r.pv) : "", r.wk.map(namaProv).join("; "), r.t ?? "", r.luar ? t("ps.st.ya") : "", r.w || "", r.sb.map((x) => x[1]).join(" ")])];
}

function kerangka() {
  const segHtml = (k, opsi, id) => `<div class="jm-seg" role="group" aria-label="${esc(t("ps.st.s." + k))}"${id ? ` id="${id}"` : ""}>${opsi.map(([v, l, ik]) => `<button type="button" data-set="${esc(k)}" data-nilai="${esc(v)}" aria-pressed="false">${ikon(ik, 16)}<span>${esc(t(l))}</span></button>`).join("")}</div>`;
  const pilihPsHtml = (k, ik, label, semua, opsi) => pilihHtml({ id: "ps-" + k, ikon: ik, label: t(label), opsi: [["", t(semua)], ...opsi], nilai: f[k] });
  const provAda = [...new Set(D.baris.flatMap((r) => [r.pv, ...r.wk]).filter(Boolean))].sort();
  const t0 = D.tak;
  akar.innerHTML = exHtml({
    id: "peta-startup", ikon: "peta", topik: t("ps.st.tab"), judulHtml: "", subHtml: esc(t("ps.st.sub")),
    aksiHtml: aksiHtml({ csv: true, sajian: false }),
    isiHtml: `<div id="psRing" aria-live="polite"></div><div class="ps-alat"><div class="ps-segs">${segHtml("semua", [["false", "ps.st.startup_saja", "energi-baru"], ["true", "ps.st.semua", "gedung"]])}${segHtml("lihat", [["rantai", "ps.st.rantai", "rantai"], ["peta", "ps.st.peta", "peta"]])}${segHtml("mode", [["kantor", "ps.st.kantor", "gedung"], ["kerja", "ps.st.kerja", "lokasi"]], "psKantor")}</div><div class="ps-saring">${pilihPsHtml("sk", "topik", "ps.st.sektor", "ps.st.semua_sektor", SEKTOR.map((k) => [k, sek(k)]))}${pilihPsHtml("th", "rantai", "ps.st.tahap", "ps.st.semua_tahap", TAHAP.map((k) => [k, thp(k)]))}${pilihPsHtml("pv", "wilayah", "ps.st.prov", "ps.st.semua_prov", provAda.map((k) => [k, namaProv(k)]))}${cariHtml({ id: "ps-q", label: t("ps.st.cari") })}</div></div><div id="psIsi">${hantuHtml(6)}</div>`,
    kakiHtml: `<div class="ps-ket"><p>${esc(t("ps.st.ket"))}</p><p>${esc(t("ps.st.ket_tak", { n: angka(t0.sektor + t0.tahap + t0.keduanya + t0.sumber), a: angka(t0.sektor), b: angka(t0.tahap), c: angka(t0.keduanya), d: angka(t0.sumber) }))}</p><p>${esc(t("ps.st.ket_sumber", { tanggal: tanggal(D.diperiksa) }))}</p></div>`,
  });
  akar.querySelector(".jm-ex").classList.add("ps"); // ekspor PNG hanya menyalin seksi, jadi aturan ".ps ..." harus berakar di seksi
  akar.querySelector("#ps-q").value = f.q;
  dlg = Object.assign(document.createElement("dialog"), { className: "jm-dlg ps-dlg" });
  dlg.setAttribute("aria-labelledby", "psDlgJ");
  akar.append(dlg);
  dlg.addEventListener("close", () => pembuka?.isConnected && pembuka.focus());
}

export async function pasang(el) {
  akar = el;
  el.innerHTML = hantuHtml(8);
  D = await muat("peta_startup");
  f = dariUrl(location.search);
  f.q = norm(f.q).slice(0, 80);
  kerangka();
  el.addEventListener("click", klik);
  el.addEventListener("keydown", (e) => { // elemen SVG tidak memicu klik dari papan tombol
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("circle[data-kota], .inf-pv")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
  });
  el.addEventListener("change", (e) => { const k = e.target.id?.match(/^ps-(sk|th|pv)$/)?.[1]; if (k) ubah(k, e.target.value); });
  const ketik = debounce((v) => ubah("q", v), 200);
  el.addEventListener("input", (e) => { if (e.target.id === "ps-q") ketik(e.target.value); });
  el.querySelector(".jm-ex").addEventListener("jm:csv", csv);
  saatBahasa(() => { kerangka(); el.querySelector(".jm-ex").addEventListener("jm:csv", csv); gambar(); });
  await gambar();
}
