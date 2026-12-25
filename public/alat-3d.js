/* /alat-3d (katalog), /alat-3d/<id> (satu alat), dan /alat-3d/denah/<id> (public/alat-3d/denah.js). Teks dari public/data/alat.json dan data/alat/<id>.json.
   three.js dan modelnya (public/alat-3d/mesin3d.js) baru diambil saat "Putar 3D" ditekan. */
import { mulaiHalaman } from "/inti/kepala.js";
import { t, bahasaData, tanggal } from "/i18n.js";
import { esc, ikon, hantuHtml, galatHtml, kosongHtml, debounce, nanti } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";

const isi = document.getElementById("isi");
const id = location.pathname.match(/^\/alat-3d\/([a-z0-9-]+)$/)?.[1] ?? null;
const idDenah = location.pathname.match(/^\/alat-3d\/denah\/([a-z0-9-]+)$/)?.[1] ?? null;
const tx = (o) => (typeof o === "string" ? o : o?.[bahasaData()] ?? o?.id ?? "");
const kosong = () => `<span class="alat-kosong">${esc(t("alat3d.belum"))}</span>`;
const gambarHtml = (x, kelas, alt, malas) => `<img class="${esc(kelas)}" src="/alat-3d/gambar/${esc(x)}.webp" width="640" height="480" alt="${esc(alt)}"${malas ? ' loading="lazy"' : ""} decoding="async">`;
const json = async (u) => { const r = await fetch(u, { credentials: "same-origin" }); if (!r.ok) throw Object.assign(new Error(u), { status: r.status }); return r.json(); };

let data = null, denah = null, adegan = null, terpilih = [];

/* ---------- katalog ---------- */
const saring = { q: "", kelompok: new URLSearchParams(location.search).get("kelompok") || "", pembangkit: "" };

const kartuHtml = (a, i) => `<li><a class="jm-petak alat-butir" href="/alat-3d/${esc(a.id)}">${gambarHtml(a.id, "alat-butir-gbr", "", i < 4 ? "" : "lazy")}<h2>${esc(tx(a.nama))}</h2><p>${esc(tx(a.ringkas))}</p><span class="jm-pil">${esc(t("alat3d.kel." + a.kelompok))}</span></a></li>`;

function gambarGaleri() {
  const q = saring.q.trim().toLowerCase();
  const cocok = data.baris.filter((a) => (!saring.kelompok || a.kelompok === saring.kelompok) && (!saring.pembangkit || a.pembangkit.includes(saring.pembangkit))
    && (!q || [a.nama.id, a.nama.en, a.ringkas.id, a.ringkas.en].join(" ").toLowerCase().includes(q)));
  const galeriHtml = cocok.length ? `<ul class="alat-galeri">${cocok.map((a, i) => kartuHtml(a, i)).join("")}</ul>` : kosongHtml("alat3d.tak_ada");
  document.getElementById("galeri").innerHTML = galeriHtml;
}

const denahHtml = () => `<section class="alat-denah" aria-labelledby="h-denah"><h2 id="h-denah">${esc(t("alat3d.d.judul"))}</h2><p>${esc(t("alat3d.d.lead"))}</p><ul class="alat-galeri">${denah.map((d) => `<li><a class="jm-petak alat-butir" href="/alat-3d/denah/${esc(d.id)}"><img class="alat-butir-gbr" src="/alat-3d/gambar/denah/${esc(d.id)}.webp" width="640" height="480" alt="" loading="lazy" decoding="async"><h3>${esc(tx(d.nama))}</h3><p>${esc(tx(d.ringkas))}</p></a></li>`).join("")}</ul></section>`;

function katalog() {
  const opsiHtml = (kunci, nilai, label) => `<label class="alat-pilih"><span>${esc(t(label))}</span><select data-ikon="${kunci === "kelompok" ? "jenis" : "sistem-listrik"}" data-saring="${esc(kunci)}"><option value="">${esc(t("alat3d.semua"))}</option>${nilai.map((v) => `<option value="${esc(v)}"${saring[kunci] === v ? " selected" : ""}>${esc(t((kunci === "kelompok" ? "alat3d.kel." : "alat3d.pb.") + v))}</option>`).join("")}</select></label>`;
  const unik = (a) => [...new Set(a)];
  const katalogHtml = `<div class="alat-saring"><label class="alat-pilih alat-cari"><span>${esc(t("alat3d.cari"))}</span><input type="search" data-saring="q" value="${esc(saring.q)}"></label>${opsiHtml("kelompok", unik(data.baris.map((a) => a.kelompok)), "alat3d.kelompok")}${opsiHtml("pembangkit", unik(data.baris.flatMap((a) => a.pembangkit)), "alat3d.pembangkit")}</div><div id="galeri" aria-live="polite"></div>${denahHtml()}`;
  isi.innerHTML = katalogHtml;
  gambarGaleri();
}

/* ---------- satu alat ---------- */
const sbHtml = (ids) => (ids || []).map((s) => {
  const x = data.sumber[s];
  return x ? `<button type="button" class="alat-sb" popovertarget="sb-${esc(s)}" aria-label="${esc(t("alat3d.sumber_utk", { nama: tx(x.judul) }))}">!</button>` : "";
}).join("");
const sumberTeksHtml = (x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(tx(x.judul))}</a><small>${x.tanggal?.length === 10 ? esc(t("alat3d.terbit", { tgl: tanggal(x.tanggal) })) + ". " : ""}${esc(t("alat3d.diakses", { tgl: tanggal(x.diakses) }))}</small>`;

const faktaHtml = (baris) => `<dl class="alat-fakta">${baris.map((f) => `<div><dt>${esc(tx(f.label))}</dt><dd>${f.nilai ? esc(tx(f.nilai)) + sbHtml(f.sumber) : kosong()}</dd></div>`).join("")}</dl>`;
const tabelHtml = (kepala, baris) => `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kepala.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${baris.join("")}</tbody></table></div>`;
const seksiHtml = (kunci, ik, isiHtml) => exHtml({ id: "s-" + kunci, ikon: ik, judulHtml: esc(t("alat3d.s." + kunci)), isiHtml });

function halamanAlat() {
  const a = data, nama = tx(a.nama);
  const judul = document.getElementById("judul"), lead = document.getElementById("lead");
  judul.removeAttribute("data-i18n"); lead.removeAttribute("data-i18n");
  judul.textContent = nama; lead.textContent = tx(a.apa);
  document.title = `${nama} | Direktori METI`;

  const panggungHtml = () => `<section class="alat-panggung" aria-label="${esc(t("alat3d.model", { nama }))}">
<figure><div class="alat-layar" id="layar">${gambarHtml(a.id, "alat-diam", t("alat3d.gambar_alt", { nama }))}</div><figcaption>${esc(t("alat3d.sederhana"))}</figcaption></figure>
<p class="alat-status" id="status" role="status"></p>
<button type="button" class="jm-tbl jm-tbl-utama" data-aksi="putar">${ikon("putar", 18)}<span>${esc(t("alat3d.putar"))}</span></button>
<div class="alat-kontrol" id="kontrol" hidden>
<div class="alat-aksi" role="group" aria-label="${esc(t("alat3d.sudut"))}">${["miring", "depan", "samping", "belakang"].map((s) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-sudut="${esc(s)}">${esc(t("alat3d.sudut." + s))}</button>`).join("")}</div>
<div class="alat-aksi" role="group" aria-label="${esc(t("alat3d.cahaya"))}">${["siang", "senja"].map((s, i) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-cahaya="${esc(s)}" aria-pressed="${esc(i === 0)}">${esc(t("alat3d.cahaya." + s))}</button>`).join("")}</div>
<label class="alat-urai"><span>${esc(t("alat3d.urai"))}</span><input type="range" id="urai" min="0" max="1" step="0.01" value="0"></label>
<p class="alat-petunjuk">${esc(t("alat3d.petunjuk"))}</p>
</div></section>`;

  const komponenHtml = `<ul class="alat-komponen">${a.komponen.map((k) => `<li><button type="button" data-bagian="${esc(k.kunci)}" aria-pressed="false">${esc(tx(k.nama))}</button><p>${esc(tx(k.ket))}</p></li>`).join("")}</ul>`;
  const caraHtml = `<ol class="alat-cara">${a.cara.map((c) => `<li><button type="button" data-langkah="${esc(c.sorot.join(" "))}" aria-pressed="false">${esc(tx(c.teks))}</button></li>`).join("")}</ol>`;
  const jenisHtml = tabelHtml(["alat3d.jenis", "alat3d.lebih", "alat3d.kurang", "alat3d.angka"], a.jenis.map((j) => `<tr><th scope="row">${esc(tx(j.nama))}</th><td>${esc(tx(j.kelebihan))}</td><td>${esc(tx(j.kekurangan))}</td><td>${esc(tx(j.angka))}${sbHtml(j.sumber)}</td></tr>`));
  const pilihHtml = tabelHtml(["alat3d.kondisi", "alat3d.pakai"], a.pilih.map((p) => `<tr><th scope="row">${esc(tx(p.kondisi))}</th><td>${esc(tx(p.jenis))}</td></tr>`));
  const pasanganHtml = `<div class="alat-pasangan">${["sebelum", "sesudah"].map((arah) => `<div><h3>${esc(t("alat3d." + arah))}</h3><ul>${a.pasangan.filter((p) => p.arah === arah).map((p) => `<li>${p.id ? `<a href="/alat-3d/${esc(p.id)}">${esc(tx(p.nama))}</a>` : esc(tx(p.nama))}</li>`).join("")}</ul></div>`).join("")}</div>`;
  const pembuatHtml = !a.pembuat.length ? `<p>${kosong()}</p>` : `<ul class="alat-pembuat">${a.pembuat.map((p) => `<li>${p.org_id ? `<a href="/o/${esc(p.org_id)}">${esc(p.nama)}</a>` : `<span>${esc(p.nama)}</span>`}<small>${esc(t("alat3d.negara." + p.negara.toLowerCase()))}</small>${sbHtml(p.sumber)}</li>`).join("")}</ul>`;
  const standarHtml = a.standar.length ? `<dl class="alat-fakta">${a.standar.map((s) => `<div><dt>${esc(s.kode)}</dt><dd>${esc(tx(s.ket))}${sbHtml(s.sumber)}</dd></div>`).join("")}</dl>` : `<p>${kosong()}</p>`;
  const sumberHtml = `<ul class="alat-sumber">${Object.values(a.sumber).map((x) => `<li>${sumberTeksHtml(x)}</li>`).join("")}</ul>`;
  const popoverHtml = () => Object.entries(a.sumber).map(([s, x]) => `<div class="alat-pop" popover id="sb-${esc(s)}">${sumberTeksHtml(x)}</div>`).join("");

  const seksiSemuaHtml = () => [
    seksiHtml("guna", "sistem-listrik", `<p>${esc(tx(a.guna))}</p>`), seksiHtml("jenis", "jenis", jenisHtml), seksiHtml("pilih", "silang", pilihHtml),
    seksiHtml("pasangan", "sambung", pasanganHtml), seksiHtml("pembuat", "pabrik", pembuatHtml), seksiHtml("ukuran", "tabel", faktaHtml([...a.ukuran, ...a.harga])),
    seksiHtml("standar", "perisai", standarHtml), seksiHtml("umur", "daur", faktaHtml(a.umur)), seksiHtml("sumber", "tautan", sumberHtml),
  ].join("");

  const alatHtml = `<p class="alat-balik"><a href="/alat-3d">${esc(t("alat3d.semua_alat"))}</a></p>
<div class="alat-atas">${panggungHtml()}<div class="alat-samping">${seksiHtml("cara", "linimasa", caraHtml)}${seksiHtml("komponen", "daftar2", komponenHtml)}</div></div>
<div class="alat-seksi">${seksiSemuaHtml()}</div>${popoverHtml()}`;
  adegan?.buang(); adegan = null; terpilih = [];
  isi.innerHTML = alatHtml;
}

function tandai(kunci, tombol) {
  const sama = tombol.getAttribute("aria-pressed") === "true";
  for (const b of isi.querySelectorAll("[data-bagian],[data-langkah]")) b.setAttribute("aria-pressed", "false");
  if (!sama) tombol.setAttribute("aria-pressed", "true");
  terpilih = sama ? [] : kunci;
  adegan?.sorot(terpilih);
  if (adegan) document.getElementById("layar").scrollIntoView({ block: "nearest" });
}

async function putar(tombol) {
  const layar = document.getElementById("layar"), status = document.getElementById("status");
  const gagal = () => {
    if (!layar.isConnected) return; // halaman sudah digambar ulang (ganti bahasa)
    adegan = null; layar.classList.remove("alat-hidup");
    document.getElementById("kontrol").hidden = true; tombol.hidden = false; tombol.disabled = false;
    status.textContent = t("alat3d.gagal_3d");
  };
  tombol.disabled = true; status.textContent = t("jm.memuat");
  try {
    const m = await import("/alat-3d/mesin3d.js");
    const hasil = await m.pasangAdegan(layar, data.id, {
      onHilang: gagal, nama: (k) => isi.querySelector(`[data-bagian="${k}"]`)?.textContent,
      onPilih: (k) => { const b = k && isi.querySelector(`[data-bagian="${k}"]`); if (b) tandai([k], b); },
    });
    if (!layar.isConnected) { hasil.buang(); return; }
    adegan = hasil;
    adegan.kanvas.setAttribute("aria-label", t("alat3d.kanvas", { nama: tx(data.nama) }));
    layar.classList.add("alat-hidup"); tombol.hidden = true; status.textContent = "";
    document.getElementById("kontrol").hidden = false;
    adegan.sorot(terpilih);
    window.__alat3d = adegan;
  } catch (e) { console.error(e); gagal(); }
}

/* gerak urai: 300 ms, langsung bila pengguna meminta gerak dikurangi */
let gerak = 0, uraiKini = 0;
function uraiKe(nilai) {
  cancelAnimationFrame(gerak);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { uraiKini = nilai; adegan?.urai(nilai); return; }
  const awal = uraiKini, mulai = performance.now();
  const langkah = (w) => {
    const p = Math.min(1, Math.max(0, (w - mulai) / 300));
    uraiKini = awal + (nilai - awal) * p; adegan?.urai(uraiKini);
    if (p < 1) gerak = requestAnimationFrame(langkah);
  };
  gerak = requestAnimationFrame(langkah);
}

isi.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.aksi === "putar") putar(b);
  else if (b.dataset.aksi === "ulang") muat();
  else if (b.dataset.bagian) tandai([b.dataset.bagian], b);
  else if (b.dataset.langkah) tandai(b.dataset.langkah.split(" "), b);
  else if (b.dataset.sudut) adegan?.sudut(b.dataset.sudut);
  else if (b.dataset.cahaya) { adegan?.cahaya(b.dataset.cahaya); for (const x of isi.querySelectorAll("[data-cahaya]")) x.setAttribute("aria-pressed", String(x === b)); }
});
const ketik = debounce(() => gambarGaleri());
isi.addEventListener("input", (e) => {
  if (e.target.id === "urai") uraiKe(+e.target.value);
  else if (e.target.dataset.saring) { saring[e.target.dataset.saring] = e.target.value; ketik(); }
});

let gambarDenah = null;
async function muat() {
  isi.innerHTML = hantuHtml(5);
  try {
    if (idDenah) {
      const [semua, alat, m] = await Promise.all([json("/data/alat_denah.json"), json("/data/alat.json"), import("/alat-3d/denah.js")]);
      data = semua.baris.find((d) => d.id === idDenah);
      if (!data) throw Object.assign(new Error(idDenah), { status: 404 });
      gambarDenah = () => m.halamanDenah(isi, data, alat.baris);
      nanti(gambarDenah);
      return;
    }
    if (!id) denah = (await json("/data/alat_denah.json")).baris;
    data = await json(id ? `/data/alat/${id}.json` : "/data/alat.json");
    nanti(id ? halamanAlat : katalog);
  } catch (e) {
    console.error(e);
    isi.innerHTML = galatHtml(e.status === 404 ? "tidak-ada" : "umum");
  }
}

await mulaiHalaman();
document.addEventListener("jm:bahasa", () => { if (data) idDenah ? gambarDenah() : id ? halamanAlat() : katalog(); });
muat();
