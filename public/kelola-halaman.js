/* /kelola-halaman?jenis=organisasi|wilayah&id=<ref>: penyunting blok halaman lembaga. Simpan draf, pratinjau (perender yang sama dengan halaman terbit), kirim untuk ditinjau. */
import { t } from "/i18n.js";
import { api, esc, ikon, galatTeks, pesanHtml, kosongHtml, nanti } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { lembagaHtml, urlBerkas, ukuranBerkas, namaLembaga } from "/inti/halaman_lembaga.js";

await mulaiHalaman();
const akar = document.getElementById("isi");
const Q = new URLSearchParams(location.search), jenis = Q.get("jenis"), ref = Q.get("id") || "";
const API = "/api/halaman-kelola/" + encodeURIComponent(jenis) + "/" + encodeURIComponent(ref);
const MAKS_BERKAS = 5 * 1024 * 1024, MAKS_BLOK = 20;

// medan per jenis blok: [kunci, macam, maks panjang]
const SKEMA = {
  sampul: { medan: [["gambar", "gambar"], ["slogan", "teks", 160]] },
  teks: { medan: [["judul", "teks", 120], ["paragraf", "area", 2000]] },
  angka: { medan: [["judul", "teks", 120]], maks: 8, butir: [["label", "teks", 80], ["nilai", "teks", 24], ["satuan", "teks", 24], ["tahun", "angka"], ["sumber", "teks", 160]] },
  layanan: { medan: [["judul", "teks", 120]], maks: 12, butir: [["nama", "teks", 100], ["uraian", "area", 400], ["gambar", "gambar"]] },
  galeri: { medan: [["judul", "teks", 120]], maks: 12, butir: [["gambar", "gambar"], ["keterangan", "teks", 200]] },
  dokumen: { medan: [["judul", "teks", 120]], maks: 10, butir: [["berkas", "berkas"], ["nama", "teks", 120]] },
  tautan: { medan: [], maks: 8, butir: [["jenis", "pilih"], ["url", "url", 300]] },
  video: { medan: [["judul", "teks", 120], ["url", "url", 200]] },
  kontak: { medan: [["alamat", "area", 250], ["situs", "url", 300]] },
};
const TAUTAN = ["situs", "linkedin", "youtube", "instagram"];
const S = { blok: [], berkas: [], status: null, catatan: null, terbit: false, kotor: false, mode: "sunting", nama: ref };
const butirBaru = (j) => (j === "tautan" ? { jenis: "situs", url: "" } : {});
const blokBaru = (j) => ({ jenis: j, ...(SKEMA[j].butir ? { butir: [butirBaru(j)] } : {}) });

const tombolHtml = (aksi, ik, kunci, { i, k, mati = false, kelas = "", teks = false } = {}) =>
  `<button type="button" class="jm-tbl ${teks ? "" : "jm-tbl-kecil"} ${esc(kelas)}" data-aksi="${esc(aksi)}"${i != null ? ` data-i="${Number(i)}"` : ""}${k != null ? ` data-k="${Number(k)}"` : ""}${mati ? " disabled" : ""}${teks ? "" : ` aria-label="${esc(t(kunci))}" title="${esc(t(kunci))}"`}>${ikon(ik, 18)}${teks ? `<span>${esc(t(kunci))}</span>` : ""}</button>`;

function medanHtml(jb, [kunci, macam, maks], nilai, i, k) {
  const id = `f${i}_${k ?? "x"}_${kunci}`, data = `data-i="${Number(i)}"${k != null ? ` data-k="${Number(k)}"` : ""} data-f="${esc(kunci)}"`;
  const label = `<label for="${esc(id)}">${esc(t("hl.f." + kunci))}</label>`;
  const bungkus = (isi, penuh = false) => `<div class="jm-medan${penuh ? " jm-penuh" : ""}">` + label + isi + "</div>";
  if (macam === "area") return bungkus(`<textarea class="jm-isian" id="${esc(id)}" rows="${maks > 500 ? 6 : 3}" maxlength="${Number(maks)}" ` + data + `>${esc(nilai)}</textarea>`, true);
  if (macam === "pilih") return bungkus(`<select class="jm-pilih" id="${esc(id)}" data-ikon="topik" ` + data + `>${TAUTAN.map((x) => `<option value="${esc(x)}"${x === nilai ? " selected" : ""}>${esc(t("hl.t." + x))}</option>`).join("")}</select>`);
  if (macam === "gambar" || macam === "berkas") {
    const f = S.berkas.find((b) => b.id === nilai), g = macam === "gambar";
    return `<div class="jm-medan jm-penuh hl-unggah">` + label + `
      ${f ? `<div class="hl-terpilih">${f.tipe.startsWith("image/") ? `<img src="${esc(urlBerkas(f.id))}" alt="">` : ikon("pdf", 32)}<span><b>${esc(f.nama)}</b><small>${esc(ukuranBerkas(f.ukuran))}</small></span>${tombolHtml("lepas-" + kunci, "tutup", "hl.lepas", { i, k })}</div>` : ""}
      <input class="jm-isian" type="file" id="${esc(id)}" accept="image/png,image/jpeg,image/webp${g ? "" : ",application/pdf"}" aria-describedby="${esc(id)}b" ` + data + `>
      <small class="jm-bantu" id="${esc(id)}b">${esc(t(g ? "hl.bantu_gambar" : "hl.bantu_berkas"))}</small></div>`;
  }
  const tipe = macam === "angka" ? 'type="number" min="2000" max="2100" inputmode="numeric"' : macam === "url" ? `type="url" maxlength="${Number(maks)}" placeholder="https://"` : `type="text" maxlength="${Number(maks)}"`;
  return bungkus(`<input class="jm-isian" id="${esc(id)}" ` + tipe + ` autocomplete="off" value="${esc(nilai)}" ` + data + ">");
}
const izinHtml = (o, i, k) => (o.gambar ? `<label class="jm-cek jm-penuh"><input type="checkbox" data-i="${Number(i)}"${k != null ? ` data-k="${Number(k)}"` : ""} data-f="izin"${o.izin ? " checked" : ""}><span>${esc(t("hl.izin"))}</span></label>` : "");
const medanSemuaHtml = (jb, daftarMedan, o, i, k) => daftarMedan.map((m) => medanHtml(jb, m, o[m[0]] ?? "", i, k)).join("") + izinHtml(o, i, k);

function blokHtml(b, i) {
  const s = SKEMA[b.jenis], n = S.blok.length;
  const butir = s.butir ? `${(b.butir || []).map((x, k) => `<fieldset class="hl-butir"><legend>${esc(t("hl.butir", { n: k + 1 }))}</legend><div class="jm-form-grid">${medanSemuaHtml(b.jenis, s.butir, x, i, k)}</div>${b.butir.length > 1 ? tombolHtml("hapus-butir", "silang", "hl.hapus_butir", { i, k, teks: true }) : ""}</fieldset>`).join("")}
    ${b.butir.length < s.maks ? tombolHtml("tambah-butir", "tambah", "hl.tambah_butir", { i, teks: true }) : ""}` : "";
  return `<li class="hl-sunting" id="blok${Number(i)}" tabindex="-1" aria-labelledby="blokJ${Number(i)}">
    <header><h2 id="blokJ${Number(i)}">${esc(t("hl.b." + b.jenis))}</h2><div class="hl-alat">
      ${tombolHtml("naik", "panah-kiri", "hl.naik", { i, mati: i === 0, kelas: "hl-naik" })}${tombolHtml("turun", "panah-kanan", "hl.turun", { i, mati: i === n - 1, kelas: "hl-turun" })}${tombolHtml("hapus", "silang", "hl.hapus", { i })}</div></header>
    <div class="jm-form">${s.medan.length || !s.butir ? `<div class="jm-form-grid">${medanSemuaHtml(b.jenis, s.medan, b, i)}</div>` : ""}` + butir + "</div></li>";
}

const PIL = { draf: "jm-pil-warn", menunggu: "jm-pil-warn", disetujui: "jm-pil-ok", ditolak: "jm-pil-bad" };
function statusHtml() {
  const s = S.status;
  return `<span class="jm-pil ${PIL[s] || "jm-pil-warn"}">${esc(t("hl.s." + (s || "baru")))}</span>${S.terbit ? ` <span class="jm-pil jm-pil-ok">${esc(t("hl.ada_terbit"))}</span>` : ""}
    ${S.catatan ? pesanHtml("galat", t("hl.catatan", { catatan: S.catatan })) : ""}`;
}
const lihatUrl = jenis === "wilayah" ? "/meti-wilayah/" + encodeURIComponent(ref) : "/o/" + encodeURIComponent(ref);

function gambar(fokus) {
  const pratinjau = S.mode === "pratinjau";
  akar.innerHTML = `<div class="hl-bilah"><div class="hl-ket"><p><b>${esc(S.nama)}</b></p><div id="hlStatus">${statusHtml()}</div></div>
      <div class="jm-aksi"><a class="jm-tbl" href="${esc(lihatUrl)}">${ikon("direktori", 18)}<span>${esc(t("hl.lihat"))}</span></a>
      ${tombolHtml("mode", pratinjau ? "ubah" : "insight", pratinjau ? "hl.sunting" : "hl.pratinjau", { teks: true })}
      ${tombolHtml("simpan", "centang", "hl.simpan", { teks: true })}${tombolHtml("kirim", "unggah", "hl.kirim", { teks: true, kelas: "jm-tbl-utama" })}</div></div>
    <div id="hlPesan" aria-live="polite"></div>
    ${pratinjau ? (S.blok.length ? lembagaHtml({ blok: S.blok }, S.berkas) : kosongHtml("hl.kosong")) : `${S.blok.length ? `<ol class="hl-daftar">${S.blok.map((b, i) => blokHtml(b, i)).join("")}</ol>` : kosongHtml("hl.kosong")}
    <div class="hl-tambah"><div class="jm-medan"><label for="hlJenis">${esc(t("hl.jenis_blok"))}</label><select class="jm-pilih" id="hlJenis" data-ikon="topik">${Object.keys(SKEMA).map((x) => `<option value="${esc(x)}">${esc(t("hl.b." + x))}</option>`).join("")}</select></div>
      ${tombolHtml("tambah", "tambah", "hl.tambah", { teks: true, mati: S.blok.length >= MAKS_BLOK })}</div>`}`;
  if (fokus) akar.querySelector(fokus)?.focus();
}
const pesan = (j, teks) => { const el = document.getElementById("hlPesan"); if (el) { el.innerHTML = pesanHtml(j, teks); el.scrollIntoView({ block: "nearest" }); } };
const ubah = () => { S.kotor = true; };
const sasaran = (el) => { const b = S.blok[+el.dataset.i]; return el.dataset.k === undefined ? b : b.butir[+el.dataset.k]; };

// Berkas yang sudah dilepas atau diganti dihapus sesudah simpan supaya jatah 60 berkas tidak habis. Yang masih dipakai versi tayang ditolak server (409).
async function buangYatim(blok) {
  const pakai = new Set([...JSON.stringify(blok).matchAll(/"(?:gambar|berkas)":(\d+)/g)].map((m) => Number(m[1])));
  for (const f of S.berkas.filter((b) => !pakai.has(b.id))) {
    try { await api("/api/halaman-berkas/" + Number(f.id), { metode: "DELETE" }); S.berkas = S.berkas.filter((b) => b.id !== f.id); }
    catch { /* masih tayang atau gagal: dicoba lagi pada simpan berikutnya */ }
  }
}

// PUT memakai fetch sendiri: nomor blok yang salah ikut di badan galat.
async function simpan() {
  const kirimBlok = S.blok.map((b) => (b.butir ? { ...b, butir: b.butir.map((x) => ({ ...x })) } : { ...b }));
  const r = await fetch(API, { method: "PUT", credentials: "same-origin", headers: { "x-pb": "1", "content-type": "application/json" }, body: JSON.stringify({ blok: kirimBlok }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (d.blok) { if (S.mode !== "sunting") { S.mode = "sunting"; gambar(); } document.getElementById("blok" + (d.blok - 1))?.focus(); pesan("galat", t("hl.salah_blok", { n: d.blok })); }
    else pesan("galat", galatTeks(d.kode || "umum"));
    return false;
  }
  S.kotor = false; S.status = "draf"; S.catatan = null;
  await buangYatim(kirimBlok);
  document.getElementById("hlStatus").innerHTML = statusHtml();
  return true;
}

// Gambar digambar ulang lewat kanvas: metadata (EXIF, lokasi) hilang dan ukurannya dibatasi 1600 piksel.
async function gambarBersih(file) {
  const bmp = await createImageBitmap(file), skala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * skala), height: Math.round(bmp.height * skala) });
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("kanvas"))), "image/webp", 0.85));
}
async function unggah(inp) {
  const file = inp.files[0], o = sasaran(inp), kunci = inp.dataset.f;
  if (!file) return;
  inp.disabled = true; pesan("info", t("hl.mengunggah"));
  try {
    const badan = file.type.startsWith("image/") ? await gambarBersih(file) : file;
    if (badan.size > MAKS_BERKAS) throw Object.assign(new Error("besar"), { kode: "terlalu_besar" });
    const r = await fetch(`${API}/berkas?nama=${encodeURIComponent(file.name)}`, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": "application/octet-stream" }, body: badan });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error("unggah"), { kode: r.status === 415 ? "tipe" : r.status === 409 ? "penuh" : d.kode });
    S.berkas.push(d); o[kunci] = d.id;
    if (kunci === "gambar") o.izin = false;
    if (kunci === "berkas" && !o.nama) o.nama = d.nama;
    ubah(); gambar(`#${inp.id}`);
  } catch (e) {
    inp.disabled = false; inp.value = "";
    pesan("galat", e.kode === "tipe" ? t("hl.salah_tipe") : e.kode === "penuh" ? t("hl.penuh") : galatTeks(e.kode || "umum"));
  }
}

akar.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.f === undefined || el.type === "file" || el.type === "checkbox") return;
  sasaran(el)[el.dataset.f] = el.type === "number" && el.value !== "" ? Number(el.value) : el.value; ubah();
});
akar.addEventListener("change", (e) => {
  const el = e.target;
  if (el.type === "file") unggah(el);
  else if (el.type === "checkbox" && el.dataset.f) { sasaran(el)[el.dataset.f] = el.checked; ubah(); }
});
akar.addEventListener("click", async (e) => {
  const b = e.target.closest("button[data-aksi]");
  if (!b) return;
  const a = b.dataset.aksi, i = +b.dataset.i, k = +b.dataset.k;
  if (a === "simpan" || a === "kirim") {
    if (a === "simpan" && S.status === "menunggu" && !confirm(t("hl.tarik_antrean"))) return; // simpan = kembali jadi draf
    b.disabled = true; b.setAttribute("aria-busy", "true");
    try {
      if (await simpan()) {
        if (a === "kirim") { await api(API + "/kirim", { metode: "POST" }); S.status = "menunggu"; document.getElementById("hlStatus").innerHTML = statusHtml(); pesan("ok", t("hl.terkirim")); }
        else pesan("ok", t("hl.tersimpan"));
      }
    } catch (er) { pesan("galat", er.status === 409 ? t("hl.tidak_bisa_kirim") : galatTeks(er.kode || "umum")); }
    b.disabled = false; b.removeAttribute("aria-busy");
    return;
  }
  if (a === "mode") { S.mode = S.mode === "sunting" ? "pratinjau" : "sunting"; nanti(() => gambar('[data-aksi="mode"]')); return; }
  if (a === "tambah") { S.blok.push(blokBaru(document.getElementById("hlJenis").value)); ubah(); gambar(`#blok${S.blok.length - 1}`); return; }
  if (a === "naik" || a === "turun") {
    const j = a === "naik" ? i - 1 : i + 1;
    [S.blok[i], S.blok[j]] = [S.blok[j], S.blok[i]]; ubah();
    const ujung = j === 0 ? "turun" : j === S.blok.length - 1 ? "naik" : a; // fokus tetap pada tombol yang masih aktif
    gambar(`[data-aksi="${ujung}"][data-i="${j}"]`);
  } else if (a === "hapus") {
    if (!confirm(t("hl.yakin_hapus"))) return;
    S.blok.splice(i, 1); ubah(); gambar(S.blok.length ? `#blok${Math.min(i, S.blok.length - 1)}` : "#hlJenis");
  } else if (a === "tambah-butir") { const x = S.blok[i]; x.butir.push(butirBaru(x.jenis)); ubah(); gambar(`#f${i}_${x.butir.length - 1}_${SKEMA[x.jenis].butir.find((m) => m[1] !== "pilih")[0]}`); }
  else if (a === "hapus-butir") { S.blok[i].butir.splice(k, 1); ubah(); gambar(`#blok${i}`); }
  else if (a.startsWith("lepas-")) { const o = sasaran(b), kunci = a.slice(6); o[kunci] = null; if (kunci === "gambar") delete o.izin; ubah(); gambar(`#f${i}_${b.dataset.k ?? "x"}_${kunci}`); }
});
window.addEventListener("beforeunload", (e) => { if (S.kotor) e.preventDefault(); });

/* tanpa parameter: daftar lembaga yang dikelola akun ini; kosong baru diajak mengajukan klaim */
async function pilihLembaga() {
  const d = await api("/api/org/saya").catch(() => null);
  const milik = (d?.organisasi || []).filter((o) => o.status === "aktif" && ["pemilik", "pengelola"].includes(o.peran_org));
  const nama = await Promise.all(milik.map((o) => namaLembaga("organisasi", o.organisasi_id)));
  akar.innerHTML = milik.length ? `<ul class="bo-daftar">${milik.map((o, i) => `<li class="bo-butir"><h3>${esc(nama[i])}</h3><a class="jm-tbl" href="/kelola-halaman?jenis=organisasi&amp;id=${encodeURIComponent(o.organisasi_id)}">${ikon("ubah", 16)}<span>${esc(t("hl.sunting_halaman"))}</span></a></li>`).join("")}</ul>` : kosongHtml("hl.tidak_berhak");
}
async function muat() {
  if (!jenis || !ref) return pilihLembaga();
  if (!["organisasi", "wilayah"].includes(jenis)) { akar.innerHTML = kosongHtml("hl.tidak_berhak"); return; }
  let d;
  try { d = await api(API); }
  catch (e) { akar.innerHTML = e.status === 404 ? kosongHtml("hl.tidak_berhak") : `<div class="jm-galat" role="alert">${ikon("peringatan", 32)}<p>${esc(galatTeks(e.kode || "umum"))}</p></div>`; return; }
  S.blok = d.draf?.isi.blok || d.terbit?.blok || [];
  S.status = d.draf?.status || null; S.catatan = d.draf?.catatan || null; S.terbit = !!d.terbit; S.berkas = d.berkas;
  S.nama = await namaLembaga(jenis, ref);
  gambar();
}
muat();
