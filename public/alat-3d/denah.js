/* /alat-3d/denah/<id>: denah hidup satu pembangkit. Dipanggil alat.js; three.js, mesin, dan model diambil saat "Putar 3D". */
import { t, bahasa, bahasaData } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";

const tx = (o) => o?.[bahasaData()] ?? o?.id ?? "";
const JENIS = { listrik: "#8b4dff", panas: "#e0402f", air: "#2f7fe0", uap: "#dce6ea", gas: "#e8b510", bahan: "#9a5b22" }; // sama dengan WARNA di denah3d.js
const JEDA = 4500; // ms per langkah saat diputar otomatis
const tz = (o) => o?.[bahasa()] ?? tx(o); // langkah dan ubah punya cabang zh sendiri
const titikHtml = (jenis) => `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="6" fill="${esc(JENIS[jenis])}" stroke="currentColor"/></svg>`;

let adegan = null, jam = 0;

export function halamanDenah(isi, denah, alat) {
  adegan?.buang(); adegan = null; clearInterval(jam);
  const nama = tx(denah.nama);
  const judul = document.getElementById("judul"), lead = document.getElementById("lead");
  judul.removeAttribute("data-i18n"); lead.removeAttribute("data-i18n");
  judul.textContent = nama; lead.textContent = tx(denah.ringkas);
  document.title = `${nama} | Direktori METI`;

  const perAlat = new Map(alat.map((a) => [a.id, a]));
  const namaSimpul = (x) => tx(x.nama ?? perAlat.get(x.alat).nama);
  const simpul = new Map(denah.simpul.map((x) => [x.k, x]));
  const ujung = (k) => (simpul.has(k) ? namaSimpul(simpul.get(k)) : t("alat3d.d.ujung." + k));
  const diam = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const jenis = [...new Set(denah.alur.map((a) => a.jenis))];
  const tombolHtml = (atribut, nilai, kunci, tekan) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-${esc(atribut)}="${esc(nilai)}"${tekan === undefined ? "" : ` aria-pressed="${esc(tekan)}"`}>${esc(t(kunci))}</button>`;

  const denahHtml = `<p class="alat-balik"><a href="/alat-3d">${esc(t("alat3d.semua_alat"))}</a></p>
<div class="alat-atas"><section class="alat-panggung" aria-label="${esc(t("alat3d.model", { nama }))}">
<figure><div class="alat-layar" id="layar"><img class="alat-diam" src="/alat-3d/gambar/denah/${esc(denah.id)}.webp" width="640" height="480" alt="${esc(t("alat3d.gambar_alt", { nama }))}" decoding="async"></div><figcaption>${esc(t("alat3d.d.sederhana"))}</figcaption></figure>
<ul class="alat-legenda">${jenis.map((j) => `<li>${titikHtml(j)}<span>${esc(t("alat3d.d.jenis." + j))}</span></li>`).join("")}</ul>
<p class="alat-status" id="status" role="status"></p>
<p class="alat-petunjuk"><b>${esc(t("alat3d.d.ubah"))}:</b> ${esc(tz(denah.ubah))}</p>
<div class="alat-aksi" role="group" aria-label="${esc(t("alat3d.d.langkah.judul"))}">${tombolHtml("maju", "-1", "alat3d.d.langkah.sebelum")}${tombolHtml("maju", "1", "alat3d.d.langkah.berikut")}${diam ? "" : tombolHtml("otomatis", "ya", "alat3d.d.langkah.otomatis", false)}</div>
<div class="jm-petak alat-info" id="langkah-kini" aria-live="polite" hidden></div>
<button type="button" class="jm-tbl jm-tbl-utama" data-main="ya">${ikon("putar", 18)}<span>${esc(t("alat3d.putar"))}</span></button>
<div class="alat-kontrol" id="kontrol" hidden>
<div class="alat-aksi" role="group" aria-label="${esc(t("alat3d.sudut"))}">${["miring", "atas", "depan", "samping"].map((s) => tombolHtml("pandang", s, "alat3d.sudut." + s)).join("")}</div>
<div class="alat-aksi" role="group" aria-label="${esc(t("alat3d.cahaya"))}">${["siang", "senja"].map((s, i) => tombolHtml("terang", s, "alat3d.cahaya." + s, i === 0)).join("")}</div>
${diam ? "" : `<div class="alat-aksi">${tombolHtml("aliran", "ya", "alat3d.d.gerak", true)}</div>`}
<label class="alat-urai"><span>${esc(t("alat3d.urai"))}</span><input type="range" id="urai" min="0" max="1" step="0.01" value="0"></label>
<p class="alat-petunjuk">${esc(t("alat3d.petunjuk"))}</p>
</div></section>
<div class="alat-samping">
<div class="jm-petak alat-info" id="kartu" aria-live="polite"><p>${esc(t("alat3d.d.pilih"))}</p></div>
<section aria-labelledby="h-langkah"><h2 id="h-langkah">${esc(t("alat3d.d.langkah.judul"))}</h2><ol class="alat-cara">${denah.langkah.map((l, i) => `<li><button type="button" data-langkah="${esc(i)}" aria-pressed="false">${esc(tz(l.teks))}</button></li>`).join("")}</ol></section>
<section aria-labelledby="h-simpul"><h2 id="h-simpul">${esc(t("alat3d.d.daftar"))}</h2><ol class="alat-simpul">${denah.simpul.map((x) => `<li><button type="button" data-d="${esc(x.k)}" aria-pressed="false">${esc(namaSimpul(x))}</button></li>`).join("")}</ol></section>
<section aria-labelledby="h-alur"><h2 id="h-alur">${esc(t("alat3d.d.alur"))}</h2><ul class="alat-alur">${denah.alur.map((a) => `<li>${titikHtml(a.jenis)}<span><b>${esc(tx(a.label))}</b> ${esc(t("alat3d.d.dari_ke", { dari: ujung(a.dari), ke: ujung(a.ke) }))}</span></li>`).join("")}</ul></section>
</div></div>`;
  const akar = document.createElement("div");
  akar.innerHTML = denahHtml;
  isi.replaceChildren(akar);
  const $ = (s) => akar.querySelector(s);
  let terpilih = null;

  let langkah = -1;
  const otomatis = (nyala) => {
    clearInterval(jam);
    $("[data-otomatis]")?.setAttribute("aria-pressed", String(nyala));
    if (nyala) jam = setInterval(() => (akar.isConnected ? keLangkah((langkah + 1) % denah.langkah.length) : clearInterval(jam)), JEDA);
  };
  const tandaiLangkah = (i) => {
    langkah = i;
    for (const b of akar.querySelectorAll("[data-langkah]")) b.setAttribute("aria-pressed", String(+b.dataset.langkah === i));
    const l = denah.langkah[i], kiniHtml = l ? `<p><b>${esc(t("alat3d.d.langkah.ke", { n: i + 1, total: denah.langkah.length }))}</b></p><p>${esc(tz(l.teks))}</p>` : "";
    $("#langkah-kini").hidden = !l;
    $("#langkah-kini").innerHTML = kiniHtml;
  };
  const keLangkah = (i) => { tandaiLangkah(i); tampil(denah.langkah[i].sorot); };
  const pilih = (k) => { otomatis(false); tandaiLangkah(-1); tampil(k === terpilih ? null : k); if (terpilih) $("#kartu").scrollIntoView({ block: "nearest" }); };
  const tampil = (k) => {
    terpilih = k;
    for (const b of akar.querySelectorAll("[data-d]")) b.setAttribute("aria-pressed", String(b.dataset.d === terpilih));
    adegan?.sorot(terpilih);
    const x = simpul.get(terpilih);
    const kartuHtml = x
      ? `<h2>${esc(namaSimpul(x))}</h2><p>${esc(tx(x.ket))}</p><p>${x.alat ? `<a href="/alat-3d/${esc(x.alat)}">${esc(t("alat3d.d.buka", { nama: tx(perAlat.get(x.alat).nama) }))}</a>` : `<span class="alat-kosong">${esc(t("alat3d.d.tanpa"))}</span>`}</p>`
      : `<p>${esc(t("alat3d.d.pilih"))}</p>`;
    $("#kartu").innerHTML = kartuHtml;
  };

  async function putar(tombol) {
    const layar = $("#layar"), status = $("#status");
    const gagal = () => {
      adegan = null; layar.classList.remove("alat-hidup");
      $("#kontrol").hidden = true; tombol.hidden = false; tombol.disabled = false;
      status.textContent = t("alat3d.gagal_3d");
    };
    tombol.disabled = true; status.textContent = t("jm.memuat");
    try {
      const ids = [...new Set(denah.simpul.flatMap((x) => (x.alat ? [x.alat] : [])))];
      const [mesin, { susun }, ...modul] = await Promise.all([import("/alat-3d/mesin3d.js"), import("/alat-3d/denah3d.js"), ...ids.map((i) => import(`/alat-3d/model/${i}.js`))]);
      const model = Object.fromEntries(ids.map((i, n) => [i, modul[n].buat]));
      adegan = await mesin.pasangAdegan(layar, denah.id, { buat: (THREE, b) => susun(THREE, b, denah, model, tx, { labelAlur: layar.clientWidth >= 600 }), onHilang: gagal, nama: (k) => simpul.has(k) ? namaSimpul(simpul.get(k)) : "", onPilih: (k) => { if (k && k !== terpilih) pilih(k); } });
      if (!akar.isConnected) { adegan.buang(); return; }
      adegan.kanvas.setAttribute("aria-label", t("alat3d.kanvas", { nama }));
      layar.classList.add("alat-hidup"); tombol.hidden = true; status.textContent = "";
      $("#kontrol").hidden = false;
      adegan.sorot(terpilih); adegan.aliran(!diam);
      window.__alat3d = adegan;
    } catch (e) { console.error(e); gagal(); }
  }

  akar.addEventListener("input", (e) => { if (e.target.id === "urai") { e.stopPropagation(); adegan?.urai(+e.target.value); } });
  akar.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation(); // alat-3d.js di #isi juga menangkap data-langkah dan menghapus aria-pressed
    const { main, d, pandang, terang, aliran, maju, otomatis: auto } = b.dataset, n = denah.langkah.length;
    if (main) putar(b);
    else if (b.dataset.langkah) { otomatis(false); keLangkah(+b.dataset.langkah); }
    else if (maju) { otomatis(false); keLangkah(langkah < 0 ? (maju === "1" ? 0 : n - 1) : (langkah + +maju + n) % n); }
    else if (auto) { const nyala = b.getAttribute("aria-pressed") !== "true"; if (nyala) keLangkah((langkah + 1) % n); otomatis(nyala); }
    else if (d) pilih(d);
    else if (pandang) adegan?.sudut(pandang);
    else if (terang) { adegan?.cahaya(terang); for (const x of akar.querySelectorAll("[data-terang]")) x.setAttribute("aria-pressed", String(x === b)); }
    else if (aliran) { const nyala = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(nyala)); adegan?.aliran(nyala); }
  });
}
