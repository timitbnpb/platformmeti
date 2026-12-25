/* /jenis-pembangkit (semua jenis) dan /jenis-pembangkit#<id> (satu jenis). Teks: /data/jenis_pembangkit.json, model: /alat-3d/jenis/<keluarga>.js.
   three.js baru diambil saat "Putar 3D" ditekan. */
import { mulaiHalaman } from "/inti/kepala.js";
import { t, bahasaData, tanggal } from "/i18n.js";
import { esc, ikon, hantuHtml, galatHtml, nanti } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";

const isi = document.getElementById("isi"), judul = document.getElementById("judul"), lead = document.getElementById("lead");
const tx = (o) => (typeof o === "string" ? o : o?.[bahasaData()] ?? o?.id ?? "");
const PIL = { luas: " jm-pil-ok", awal: " jm-pil-warn", lama: "" };
let data = null, kini = null, adegan = null, terpilih = [], gerak = 0, uraiKini = 0;

const gambarHtml = (id, kelas, alt, malas) => `<img class="${esc(kelas)}" src="/alat-3d/gambar/jenis/${esc(id)}.webp" width="640" height="480" alt="${esc(alt)}"${malas ? ' loading="lazy"' : ""} decoding="async">`;
const pilHtml = (j) => `<span class="jm-pil${PIL[j.matang]}">${esc(t("jp.m." + j.matang))}</span>`;
const sumberTeksHtml = (x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(tx(x.judul))}</a><small>${x.tanggal?.length === 10 ? esc(t("alat3d.terbit", { tgl: tanggal(x.tanggal) })) + ". " : ""}${esc(t("alat3d.diakses", { tgl: tanggal(x.diakses) }))}</small>`;
const sbHtml = (ids) => ids.map((s) => `<button type="button" class="alat-sb" popovertarget="sb-${esc(s)}" aria-label="${esc(t("alat3d.sumber_utk", { nama: tx(data.sumber[s].judul) }))}">!</button>`).join("");
const popHtml = (ids) => [...new Set(ids)].map((s) => `<div class="alat-pop" popover id="sb-${esc(s)}">${sumberTeksHtml(data.sumber[s])}</div>`).join("");
const sumberDari = (j) => [...j.angka.flatMap((a) => a.sumber), ...(j.nyata?.sumber ?? [])];

/* ---------- semua jenis ---------- */
const kartuHtml = (j) => `<li><a class="jm-petak alat-butir" href="#${esc(j.id)}">${gambarHtml(j.id, "alat-butir-gbr", "", true)}<h3>${esc(tx(j.nama))}</h3><p>${esc(tx(j.ringkas))}</p>${pilHtml(j)}</a></li>`;
const bandingHtml = (f) => `<details><summary>${esc(t("jp.banding"))}</summary><div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${["jp.k.jenis", "jp.k.pemakaian", "jp.k.cocok", "jp.k.unggul", "jp.k.kurang", "jp.k.angka"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${f.jenis.map((j) => `<tr><th scope="row"><a href="#${esc(j.id)}">${esc(tx(j.nama))}</a></th><td>${pilHtml(j)}</td><td>${esc(tx(j.cocok))}</td><td>${esc(tx(j.unggul[0]))}</td><td>${esc(tx(j.kurang[0]))}</td><td>${j.angka.length ? `${esc(tx(j.angka[0].label))}: ${esc(tx(j.angka[0].nilai))}${sbHtml(j.angka[0].sumber)}` : esc(t("jp.belum"))}</td></tr>`).join("")}</tbody></table></div></details>`;
// surya dan angin: pembanding dari data jenis energi menggantikan tabel lama (jenisnya sama, isinya lebih lengkap)
const ENERGI = { surya: "surya", angin: "bayu" }, ENERGI_LAIN = ["hidro", "panas-bumi", "bioenergi", "sampah", "laut", "hidrogen", "penyimpanan", "hibrida"];
const energiHtml = (id, label) => `<details data-energi="${esc(id)}"><summary>${esc(t(label))}</summary><div></div></details>`;
const lainHtml = () => `<section class="jp-keluarga" id="k-lain" aria-labelledby="h-lain"><h2 id="h-lain" tabindex="-1">${esc(t("jp.lain_energi"))}</h2><p>${esc(t("jp.lain_lead"))}</p>${ENERGI_LAIN.map((e) => energiHtml(e, "jp.e." + e)).join("")}</section>`;
async function bukaEnergi(d) {
  const kotak = d.lastElementChild;
  if (!d.open || (kotak.childElementCount && !kotak.dataset.galat)) return;
  delete kotak.dataset.galat;
  kotak.innerHTML = hantuHtml(3);
  try { await (await import("/jp_banding.js")).pasang(kotak, d.dataset.energi); }
  catch (e) { console.error(e); kotak.dataset.galat = "1"; kotak.innerHTML = galatHtml("umum"); }
}
const keluargaHtml = (f) => `<section class="jp-keluarga" id="k-${esc(f.id)}" aria-labelledby="h-${esc(f.id)}"><h2 id="h-${esc(f.id)}" tabindex="-1">${esc(tx(f.nama))}</h2><p>${esc(tx(f.lead))}</p><ul class="alat-galeri">${f.jenis.map((j) => kartuHtml(j)).join("")}</ul>${ENERGI[f.id] ? energiHtml(ENERGI[f.id], "jp.banding") : bandingHtml(f)}</section>`;
const DIAM = matchMedia("(prefers-reduced-motion: reduce)");
function semua() {
  judul.textContent = t("jp.judul"); lead.textContent = t("jp.lead"); document.title = t("jp.title");
  const loncatHtml = `<div class="jp-loncat" role="group" aria-label="${esc(t("jp.keluarga"))}">${data.keluarga.map((f) => `<button type="button" class="jm-tbl" data-loncat="${esc(f.id)}">${ikon(f.ikon, 18)}<span>${esc(tx(f.nama))}</span></button>`).join("")}<button type="button" class="jm-tbl" data-loncat="lain">${ikon("petir", 18)}<span>${esc(t("jp.lain_energi"))}</span></button></div>`;
  const semuaHtml = loncatHtml + data.keluarga.map((f) => keluargaHtml(f)).join("") + lainHtml() + popHtml(data.keluarga.flatMap((f) => f.jenis.flatMap((j) => j.angka[0]?.sumber ?? [])));
  isi.innerHTML = semuaHtml;
}

/* ---------- satu jenis ---------- */
const seksiHtml = (kunci, ik, isiHtml) => exHtml({ id: "s-" + kunci, ikon: ik, judulHtml: esc(t("jp.s." + kunci)), isiHtml });
const tombolHtml = (kunci, label, aksi) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-${esc(aksi)}="${esc(kunci)}"${aksi === "cahaya" ? ` aria-pressed="${esc(kunci === "siang")}"` : ""}>${esc(t(label + kunci))}</button>`;
function satu() {
  const { f, j } = kini, nama = tx(j.nama), i = f.jenis.indexOf(j), lain = [f.jenis[i - 1], f.jenis[i + 1]];
  judul.textContent = nama; lead.textContent = tx(j.ringkas); document.title = `${nama} | Direktori METI`;
  const panggungHtml = () => `<section class="alat-panggung" aria-label="${esc(t("alat3d.model", { nama }))}">
<figure><div class="alat-layar" id="layar">${gambarHtml(j.id, "alat-diam", t("alat3d.gambar_alt", { nama }))}</div><figcaption>${esc(t("alat3d.sederhana"))}</figcaption></figure>
<p class="alat-status" id="status" role="status"></p>
<button type="button" class="jm-tbl jm-tbl-utama" data-aksi="putar">${ikon("putar", 18)}<span>${esc(t("alat3d.putar"))}</span></button>
<div class="alat-kontrol" id="kontrol" hidden>
<div class="alat-aksi" role="group" aria-label="${esc(t("alat3d.sudut"))}">${["miring", "depan", "samping", "belakang"].map((s) => tombolHtml(s, "alat3d.sudut.", "sudut")).join("")}</div>
<div class="alat-aksi" role="group" aria-label="${esc(t("alat3d.cahaya"))}">${["siang", "senja"].map((s) => tombolHtml(s, "alat3d.cahaya.", "cahaya")).join("")}</div>
${f.id === "surya" || DIAM.matches ? "" : `<div class="alat-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="aliran" aria-pressed="true">${esc(t("alat3d.d.gerak"))}</button></div>`}
<label class="alat-urai"><span>${esc(t("alat3d.urai"))}</span><input type="range" id="urai" min="0" max="1" step="0.01" value="0"></label>
<p class="alat-petunjuk">${esc(t("alat3d.petunjuk"))}</p></div></section>`;
  const caraHtml = `<ol class="alat-cara">${j.langkah.map((l) => `<li><button type="button" data-sorot="${esc(l.sorot.join(" "))}" aria-pressed="false">${esc(tx(l.teks))}</button></li>`).join("")}</ol>`;
  const bagianHtml = `<ul class="jp-bagian">${j.bagian.map((b) => `<li><button type="button" data-sorot="${esc(b.k)}" aria-pressed="false">${esc(tx(b.nama))}</button></li>`).join("")}</ul>`;
  const daftarHtml = (kunci, a) => `<div><h3>${esc(t("jp.k." + kunci))}</h3><ul>${a.map((x) => `<li>${esc(tx(x))}</li>`).join("")}</ul></div>`;
  const nilaiHtml = `<div class="jp-dua">${daftarHtml("unggul", j.unggul)}${daftarHtml("kurang", j.kurang)}${daftarHtml("cocok", [j.cocok])}</div>`;
  const angkaHtml = j.angka.length ? `<dl class="alat-fakta">${j.angka.map((a) => `<div><dt>${esc(tx(a.label))}</dt><dd>${esc(tx(a.nilai))}${sbHtml(a.sumber)}</dd></div>`).join("")}</dl>` : "";
  const nyataHtml = j.nyata ? `<p>${esc(tx(j.nyata.teks))}${sbHtml(j.nyata.sumber)}</p>` : "";
  const tautHtml = () => [j.alat && [`/alat-3d/${j.alat}`, "jp.rinci"], f.tautan && [f.tautan, "jp.teknologi"]].filter(Boolean).map(([u, k]) => `<a class="jm-tbl" href="${esc(u)}"><span>${esc(t(k))}</span></a>`).join("");
  const geserHtml = () => `<nav class="jp-geser" aria-label="${esc(t("jp.lain"))}">${lain.map((x) => (x ? `<a class="jm-tbl" href="#${esc(x.id)}"><span>${esc(tx(x.nama))}</span></a>` : "")).join("")}${tautHtml()}</nav>`;
  const satuHtml = `<p class="alat-balik"><a href="#k-${esc(f.id)}">${esc(t("jp.semua"))}</a></p><div class="alat-atas">${panggungHtml()}<div class="alat-samping">${seksiHtml("cara", "linimasa", caraHtml)}${seksiHtml("bagian", "daftar2", bagianHtml)}</div></div><div class="alat-seksi">${seksiHtml("nilai", "banding", nilaiHtml)}${angkaHtml || nyataHtml ? seksiHtml("angka", "grafik", angkaHtml + nyataHtml) : ""}</div>${geserHtml()}${popHtml(sumberDari(j))}`;
  isi.innerHTML = satuHtml;
}
function tandai(kunci, tombol) {
  const sama = tombol.getAttribute("aria-pressed") === "true";
  for (const b of isi.querySelectorAll("[data-sorot]")) b.setAttribute("aria-pressed", "false");
  if (!sama) tombol.setAttribute("aria-pressed", "true");
  terpilih = sama ? [] : kunci;
  adegan?.sorot(terpilih);
  if (adegan) document.getElementById("layar").scrollIntoView({ block: "nearest" });
}
async function putar(tombol) {
  const { f, j } = kini, layar = document.getElementById("layar"), status = document.getElementById("status");
  const gagal = () => {
    if (!layar.isConnected) return; // halaman sudah digambar ulang
    adegan = null; layar.classList.remove("alat-hidup");
    document.getElementById("kontrol").hidden = true; tombol.hidden = false; tombol.disabled = false;
    status.textContent = t("alat3d.gagal_3d");
  };
  tombol.disabled = true; status.textContent = t("jm.memuat");
  try {
    const [m, model] = await Promise.all([import("/alat-3d/mesin3d.js"), import(`/alat-3d/jenis/${f.id}.js`)]);
    const hasil = await m.pasangAdegan(layar, j.id, {
      buat: model.JENIS[j.id], onHilang: gagal,
      nama: (k) => isi.querySelector(`.jp-bagian [data-sorot="${k}"]`)?.textContent,
      onPilih: (k) => { const b = k && isi.querySelector(`.jp-bagian [data-sorot="${k}"]`); if (b) tandai([k], b); },
    });
    if (!layar.isConnected) { hasil.buang(); return; }
    adegan = hasil;
    adegan.kanvas.setAttribute("aria-label", t("alat3d.kanvas", { nama: tx(j.nama) }));
    layar.classList.add("alat-hidup"); tombol.hidden = true; status.textContent = "";
    document.getElementById("kontrol").hidden = false;
    adegan.sorot(terpilih); adegan.aliran(!DIAM.matches);
  } catch (e) { console.error(e); gagal(); }
}
/* gerak urai 300 ms, langsung bila pengguna meminta gerak dikurangi */
function uraiKe(nilai) {
  cancelAnimationFrame(gerak);
  if (DIAM.matches) { uraiKini = nilai; adegan?.urai(nilai); return; }
  const awal = uraiKini, mulai = performance.now();
  const langkah = (w) => { const p = Math.min(1, Math.max(0, (w - mulai) / 300)); uraiKini = awal + (nilai - awal) * p; adegan?.urai(uraiKini); if (p < 1) gerak = requestAnimationFrame(langkah); };
  gerak = requestAnimationFrame(langkah);
}

function gambar() {
  cancelAnimationFrame(gerak); adegan?.buang(); adegan = null; terpilih = []; uraiKini = 0;
  const h = location.hash.slice(1);
  kini = null;
  for (const f of data.keluarga) { const j = f.jenis.find((x) => x.id === h); if (j) kini = { f, j }; }
  if (kini) { satu(); return; }
  semua();
  if (h.startsWith("k-")) keKeluarga(h.slice(2));
}
function keKeluarga(id) { document.getElementById("k-" + id)?.scrollIntoView(); document.getElementById("h-" + id)?.focus({ preventScroll: true }); }

isi.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.aksi === "putar") putar(b);
  else if (b.dataset.aksi === "ulang") muat();
  else if (b.dataset.loncat) keKeluarga(b.dataset.loncat);
  else if (b.dataset.sorot) tandai(b.dataset.sorot.split(" "), b);
  else if (b.dataset.sudut) adegan?.sudut(b.dataset.sudut);
  else if (b.dataset.aksi === "aliran") { const nyala = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(nyala)); adegan?.aliran(nyala); }
  else if (b.dataset.cahaya) { adegan?.cahaya(b.dataset.cahaya); for (const x of isi.querySelectorAll("[data-cahaya]")) x.setAttribute("aria-pressed", String(x === b)); }
});
isi.addEventListener("toggle", (e) => { if (e.target.dataset?.energi) bukaEnergi(e.target); }, true);
isi.addEventListener("input", (e) => { if (e.target.id === "urai") uraiKe(+e.target.value); });
addEventListener("hashchange", () => { if (data) nanti(() => { gambar(); if (kini) document.getElementById("kepala").scrollIntoView(); }); });

async function muat() {
  isi.innerHTML = hantuHtml(5);
  try {
    const r = await fetch("/data/jenis_pembangkit.json", { credentials: "same-origin" });
    if (!r.ok) throw new Error("jenis_pembangkit " + r.status);
    data = await r.json(); nanti(gambar);
  } catch (e) { console.error(e); isi.innerHTML = galatHtml("umum"); }
}
await mulaiHalaman();
document.addEventListener("jm:bahasa", () => { if (data) gambar(); });
muat();
