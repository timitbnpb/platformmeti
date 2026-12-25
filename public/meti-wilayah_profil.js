/* Profil METI Wilayah /meti-wilayah/<kode BPS>: kepala berlambang, SK, sekretariat dan kontak resmi, susunan pengurus (kartu foto), bidang kerja,
   anggota (agregat), kegiatan dan berita, proyek dan potensi, kit pelantikan, serta formulir pembentukan untuk akun masuk.
   Respons publik tidak memuat kontak pribadi: hanya nama, jabatan resmi, dan kontak kantor. */
import { khUbin } from "/inti/kh.js";
import { tombolIkuti, pasangIkuti } from "/inti/ikuti.js";
import { muatPembaruanWilayah } from "/inti/pembaruan.js";
import { geoProvinsi, jalurPerProvinsi } from "/inti/peta_indonesia.js";
import { t, angka } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, pesanHtml, hantuHtml, GalatApi } from "/inti/umum.js";
import { exHtml, sumberHtml } from "/inti/komponen.js";
import { pasangHalaman } from "/inti/halaman_lembaga.js";
import { lambang, pilStatus, namaWilayah, tgl } from "/meti-wilayah.js";
import { skHtml, rangka, isiLengkap, pasangLengkap } from "/meti-wilayah_lengkap.js";

const TAHAP = ["diajukan", "ditinjau", "sk_terbit", "pelantikan", "berdiri"];
const BIDANG_STD = ["kebijakan", "organisasi", "riset-sdm", "industri-pembiayaan", "energi-daerah", "kepemudaan"];
const HARI = [45, 35, 30, 21, 14, 7, 0];
const slug = (n) => String(n).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const inisial = (n) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
const labelBidang = (b) => (BIDANG_STD.includes(b) ? t("mw.bidang." + b) : b);
const MAKS_BERKAS = 5 * 1024 * 1024, EKS = /\.(pdf|docx|jpe?g|png)$/i;
const seksi = (o) => exHtml({ tingkat: "h2", ...o });
const dl = (baris) => `<dl class="mw-dl">${baris.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
const ubinHtml = (a) => `<div class="mw-ubin">${a.map((u) => `<div class="mw-ub"${u.judul ? ` title="${esc(u.judul)}"` : ""}><span class="mw-ub-ik">${ikon(u.ikon, 20)}</span><b>${esc(u.nilai)}</b><small>${esc(u.label)}</small></div>`).join("")}</div>`;
const tombol = (href, ik, kunci) => `<a class="jm-tbl" href="${esc(href)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></a>`;
const kaki = (kunci) => sumberHtml(esc(t(kunci)));
const kos = (kunci) => `<span class="mw-kos">${esc(t(kunci))}</span>`;
const tambahHari = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/* ---------- bagian ---------- */
function kepalaHtml(b, w, anggota) {
  const ub = [
    { ikon: "orang", nilai: anggota.individu == null ? "< 10" : angka(anggota.individu), label: t("mw.u.individu") },
    { ikon: "direktori", nilai: angka(anggota.organisasi), label: t("mw.u.organisasi") },
    { ikon: "daftar", nilai: angka((w?.bidang || []).length || BIDANG_STD.length), label: t("mw.u.bidang") },
  ];
  return { html: `<section class="jm-kh mw-kh" aria-labelledby="judul-p"><div class="jm-kh-teks mw-kh-isi">${lambang(b.kode, 112)}<div class="mw-kh-t">
      <p class="jm-kh-ey">${ikon("wilayah", 16)}<span>${esc(t("mw.eyebrow"))}</span></p>
      <h1 id="judul-p">${esc(namaWilayah(b.nama))}</h1>
      <div class="mw-kh-baris">${pilStatus(b.status)}${tombolIkuti({ jenis: "provinsi", id: b.kode, nama: b.nama })}</div>
      <p class="jm-kh-lead">${esc(t("mw." + (b.status === "belum" ? "lead_belum" : "lead_ada"), { prov: b.nama }))}</p></div></div>
      <div class="jm-kh-ubin" id="ubin-p"></div></section>`, ub };
}

function sekretariatHtml(b) {
  const kontak = dl([
    [t("mw.alamat"), b.sekretariat ? esc(b.sekretariat) : kos("mw.belum_ada")],
    [t("mw.surel"), b.kontak_surel ? `<a href="mailto:${esc(b.kontak_surel)}">${esc(b.kontak_surel)}</a>` : kos("mw.belum_ada")],
    [t("mw.telp"), b.kontak_telp ? `<a href="tel:${esc(b.kontak_telp.replace(/[^\d+]/g, ""))}">${esc(b.kontak_telp)}</a>` : kos("mw.belum_ada")],
  ]);
  return seksi({ id: "ringkas", ikon: "peta", topik: t("mw.ey.sekretariat"), judulHtml: esc(t("mw.sekretariat")),
    isiHtml: `<div class="mw-sat"><div>${kontak}<p class="jm-bantu">${esc(t("mw.kontak_resmi"))}</p></div><div class="mw-mini" id="mini" role="img" aria-label="${esc(t("mw.peta_mini", { prov: b.nama }))}"></div></div>` });
}

const slotOrang = (nama, jabatan) => `<li class="mw-sl${nama ? "" : " mw-sl-kosong"}"><span class="mw-av"${nama ? ` data-foto="${esc(slug(nama))}"` : ""}>${nama ? `<span class="mw-fk-ini" aria-hidden="true">${esc(inisial(nama))}</span>` : ikon("orang", 24)}</span><span class="mw-sl-t"><b>${esc(nama || t("mw.lowong"))}</b><small>${esc(jabatan)}</small></span></li>`;

function pengurusHtml(b, saya) {
  const kosong = !b.ketua && !b.sekretaris && !b.bendahara;
  const kelola = saya?.wilayah_kode === b.kode || ["admin", "super"].includes(saya?.peran);
  const isi = kosong
    ? `<div class="mw-kosong-st">${ikon("orang", 28)}<p>${esc(t("mw.pengurus_kosong"))}</p>${kelola ? `<a class="jm-tbl jm-tbl-utama" href="/meti-wilayah/${esc(b.kode)}/kelola">${ikon("ubah", 16)}${esc(t("mw.kelola"))}</a>` : ""}</div>`
    : `<ul class="mw-slot">${slotOrang(b.ketua, t("mw.ketua"))}${slotOrang(b.sekretaris, t("mw.sekretaris"))}${slotOrang(b.bendahara, t("mw.bendahara"))}</ul>`;
  return seksi({ id: "pengurus", ikon: "orang", topik: t("mw.ey.pengurus"), judulHtml: esc(t("mw.pengurus")), isiHtml: isi + rangka.masa(), kakiHtml: kaki("mw.pengurus_bantu") });
}

function bidangHtml(b) {
  const sendiri = b.bidang?.length > 0, daftar = sendiri ? b.bidang : BIDANG_STD;
  return seksi({ id: "bidang", ikon: "daftar", topik: t("mw.ey.bidang"), judulHtml: esc(t(sendiri ? "mw.bidang_j" : "mw.bidang_usulan_j")),
    isiHtml: `<ol class="mw-bidang">${daftar.map((x) => `<li><span class="mw-no" aria-hidden="true"></span><span>${esc(labelBidang(x))}</span></li>`).join("")}</ol>`,
    kakiHtml: kaki(sendiri ? "mw.bidang_bantu" : "mw.bidang_usulan_bantu") });
}

function anggotaHtml(a, kode, saya) {
  const staf = ["pengurus", "kurator", "admin", "super"].includes(saya.peran);
  const isi = `${ubinHtml([{ ikon: "orang", nilai: a.individu == null ? "< 10" : angka(a.individu), label: t("mw.u.individu"), judul: a.individu == null ? t("mw.kurang10") : "" }, { ikon: "direktori", nilai: angka(a.organisasi), label: t("mw.u.organisasi") }])}
    <p>${esc(t(staf ? "mw.anggota_staf" : "mw.anggota_agregat"))}</p>`;
  return seksi({ id: "anggota", ikon: "direktori", topik: t("mw.ey.anggota"), judulHtml: esc(t("mw.anggota")), aksiHtml: staf ? tombol("/direktori?prov=" + kode, "direktori", "mw.lihat_direktori") : "", isiHtml: isi, kakiHtml: kaki("mw.anggota_sumber") });
}

function kegiatanHtml() {
  return seksi({ id: "kegiatan", ikon: "kalender", topik: t("mw.ey.kegiatan"), judulHtml: esc(t("mw.kegiatan")), isiHtml: `${rangka.laporan()}<div id="kg-isi">${hantuHtml(2)}</div>` });
}
const kosongKg = (ik, kunci, href, lihat) => `<div class="mw-kosong-kartu">${ikon(ik, 28)}<p>${esc(t(kunci))}</p><a class="jm-tbl" href="${href}">${esc(t(lihat))}</a></div>`;
async function isiKegiatan(b) {
  const el = document.getElementById("kg-isi");
  if (!el) return;
  const ambil = (u) => fetch(u, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : { baris: [] })).catch(() => ({ baris: [] }));
  const [br, kal] = await Promise.all([ambil("/data/berita.json"), ambil("/data/kalender.json")]);
  const nm = b.nama.toLowerCase(), meti = /\bmeti\b|masyarakat energi terbarukan/i;
  const berita = (br.baris || []).filter((x) => meti.test(x.judul || "") && (x.wilayah || []).some((w) => String(w.prov || "").toLowerCase() === nm)).sort((p, q) => String(q.terbit).localeCompare(String(p.terbit))).slice(0, 5);
  const acara = (kal.baris || []).filter((x) => /meti wilayah/i.test(`${x.judul} ${x.mitra}`) && `${x.judul} ${x.mitra}`.toLowerCase().includes(nm)).sort((p, q) => String(q.tanggal).localeCompare(String(p.tanggal))).slice(0, 5);
  const li = (a) => a.map(([tg, tj, href]) => `<li><time>${esc(tgl(String(tg).slice(0, 10)))}</time>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(tj)}</a>` : `<span>${esc(tj)}</span>`}</li>`).join("");
  el.innerHTML = `<div class="mw-dua"><div><h3>${esc(t("mw.acara"))}</h3>${acara.length ? `<ul class="mw-daftar">${li(acara.map((x) => [x.tanggal, x.judul, ""]))}</ul>` : kosongKg("kalender", "mw.acara_kosong", "/kalender", "mw.acara_lihat")}</div>
    <div><h3>${esc(t("mw.berita"))}</h3>${berita.length ? `<ul class="mw-daftar">${li(berita.map((x) => [x.terbit, x.judul, /^https?:\/\//.test(x.url || "") ? x.url : ""]))}</ul>` : kosongKg("berita", "mw.berita_kosong", "/berita", "mw.berita_lihat")}</div></div>`;
}

function proyekHtml(b) {
  return seksi({ id: "proyek", ikon: "proyek", topik: t("mw.ey.proyek"), judulHtml: esc(t("mw.proyek", { prov: b.nama })),
    aksiHtml: `${tombol("/wilayah?prov=" + b.kode, "wilayah", "mw.ke_wilayah")}${tombol("/investasi#peluang", "analisis", "mw.ke_peluang")}${tombol("/proyek", "proyek", "mw.ke_proyek")}`, isiHtml: `<div id="py-isi">${hantuHtml(1)}</div>${rangka.daftarProyek()}` });
}
async function isiProyek(b) {
  try {
    const d = await (await fetch("/data/wilayah.json", { credentials: "same-origin" })).json(), p = d.baris.find((x) => x.kode === b.kode);
    if (!p) return;
    const mw = p.terpasang_mw?.nilai;
    document.getElementById("py-isi").innerHTML = ubinHtml([{ ikon: "proyek", nilai: angka(p.jumlah_proyek ?? 0), label: t("mw.n_proyek") }, { ikon: "grafik", nilai: mw == null ? "-" : angka(mw, { desimal: 0 }), label: t("mw.mw_terpasang") }]);
  } catch { document.getElementById("py-isi")?.replaceChildren(); }
}

/* ---------- kit: unduhan + linimasa H-45 sebagai daftar tugas ---------- */
const kunciTugas = (kode) => "jm-mw-tugas:" + kode;
function tugasTersimpan(kode) { try { return new Set(JSON.parse(localStorage.getItem(kunciTugas(kode)) || "[]")); } catch { return new Set(); } }
function kitHtml(b) {
  const tersimpan = tugasTersimpan(b.kode);
  const butir = HARI.map((h, i) => {
    const tanggalH = b.tgl_pelantikan ? tgl(tambahHari(b.tgl_pelantikan, -h)) : "";
    return `<li><label class="jm-cek"><input type="checkbox" data-i="${i}"${tersimpan.has(i) ? " checked" : ""}><span><b class="mw-hp">${esc(h === 0 ? t("mw.h0") : t("mw.hmin", { n: h }))}</b>${tanggalH ? ` <small>${esc(tanggalH)}</small>` : ""} ${esc(t("mw.tl." + i))}</span></label></li>`;
  }).join("");
  const unduh = [["panduan-pelantikan", "mw.kit.panduan"], ["templat-sk", "mw.kit.templat"]].map(([id, k]) => `<button type="button" class="jm-tbl" data-kit="${id}">${ikon("unduh", 16)}<span>${esc(t(k))}</span></button>`).join("");
  return seksi({ id: "kit", ikon: "unduh", topik: t("mw.ey.kit"), judulHtml: esc(t("mw.kit")),
    aksiHtml: unduh, isiHtml: `<div id="kit-pesan" aria-live="polite"></div><h3>${esc(t("mw.linimasa"))}</h3><ol class="mw-tugas">${butir}</ol>` });
}

/* ---------- pengajuan ---------- */
function linimasaAjuan(a) {
  const idx = TAHAP.indexOf(a.status);
  if (a.status === "ditolak") return `<div class="mw-ajuan"><p>${pilDitolak()}</p>${a.catatan ? `<p>${esc(a.catatan)}</p>` : ""}</div>`;
  return `<ol class="mw-tahap">${TAHAP.map((s, i) => `<li class="${i < idx ? "selesai" : i === idx ? "kini" : ""}"${i === idx ? ' aria-current="step"' : ""}><span class="mw-dot" aria-hidden="true">${i < idx ? ikon("centang", 14) : i + 1}</span><span>${esc(t("mw.tahap." + s))}</span></li>`).join("")}</ol>${a.catatan ? `<p class="jm-bantu">${esc(a.catatan)}</p>` : ""}`;
}
const pilDitolak = () => `<span class="jm-pil jm-pil-bad">${esc(t("mw.tahap.ditolak"))}</span>`;

function formHtml() {
  const cek = BIDANG_STD.map((k) => `<label class="jm-cek"><input type="checkbox" name="bidang" value="${k}"><span>${esc(t("mw.bidang." + k))}</span></label>`).join("");
  const isian = (id, kunci, mks, wajib) => `<div class="jm-medan jm-ambang"><input class="jm-isian" id="${id}" name="${id}" maxlength="${mks}" placeholder=" " autocomplete="off"${wajib ? " required" : ""}><label for="${id}">${esc(t(kunci))}</label></div>`;
  return `<form class="mw-form" id="mw-form" novalidate><div id="mw-pesan" aria-live="polite"></div>
    <div class="mw-tiga">${isian("ketua", "mw.f.ketua", 120, true)}${isian("sekretaris", "mw.f.sekretaris", 120, true)}${isian("bendahara", "mw.f.bendahara", 120, true)}</div>
    <div class="jm-medan jm-ambang"><textarea class="jm-isian" id="formatur" name="formatur" rows="3" maxlength="1200" placeholder=" "></textarea><label for="formatur">${esc(t("mw.f.formatur"))}</label></div>
    ${isian("sekretariat", "mw.f.sekretariat", 300, true)}
    <fieldset class="mw-bidang-f"><legend>${esc(t("mw.f.bidang"))}</legend><div class="mw-cek-kisi">${cek}</div></fieldset>
    ${isian("kontak", "mw.f.kontak", 120, false)}<p class="jm-bantu">${esc(t("mw.f.kontak_bantu"))}</p>
    <div class="mw-berkas"><label class="jm-tbl" for="berkas">${ikon("tambah", 16)}<span>${esc(t("mw.f.berkas"))}</span></label><input type="file" id="berkas" class="sr" multiple accept=".pdf,.docx,.jpg,.jpeg,.png"><ul id="berkas-daftar" class="mw-daftar"></ul><p class="jm-bantu">${esc(t("mw.f.berkas_bantu"))}</p></div>
    <button type="submit" class="jm-tbl jm-tbl-utama" id="kirim">${esc(t("mw.f.kirim"))}</button></form>`;
}

function ajakanHtml(b, w, ajuan) {
  const terbuka = ajuan.find((a) => !["berdiri", "ditolak"].includes(a.status));
  const terakhir = ajuan[0];
  const isi = (terbuka || terakhir ? `<div class="mw-ajuan"><h3>${esc(t("mw.ajuan_saya"))}</h3>${linimasaAjuan(terbuka || terakhir)}</div>` : "")
    + (terbuka ? `<p class="jm-bantu">${esc(t("mw.ajuan_terbuka"))}</p>` : `<p>${esc(t("mw.ajakan_isi", { prov: b.nama }))}</p><button type="button" class="jm-tbl jm-tbl-utama" id="buka-form" aria-expanded="false" aria-controls="form-wadah">${esc(t("mw.daftar_tombol"))}</button><div id="form-wadah" hidden>${formHtml()}</div>`);
  return seksi({ id: "ajukan", ikon: "tambah", topik: t("mw.ey.ajakan"), judulHtml: esc(t("mw.ajakan", { prov: b.nama })), isiHtml: isi });
}

/* ---------- pasang ---------- */
function pasangFoto(akar) {
  for (const el of akar.querySelectorAll("[data-foto]")) {
    const im = new Image();
    im.alt = ""; im.width = 360; im.height = 480;
    im.onload = () => el.prepend(im);
    im.src = `/img/pengurus/${el.dataset.foto}-b.webp`;
  }
}

async function petaMini(kode) {
  const g = await geoProvinsi(), el = document.getElementById("mini");
  if (!g || !el) return;
  const js = jalurPerProvinsi(g, 400, 152);
  el.innerHTML = `<svg viewBox="0 0 400 152" focusable="false" aria-hidden="true">${js.filter((x) => x.d && x.kode !== kode).map((x) => `<path class="mw-mp" d="${x.d}"/>`).join("")}${js.filter((x) => x.kode === kode).map((x) => `<path class="mw-mp mw-mp-on" d="${x.d}"/>`).join("")}</svg>`;
}

function pasangKit(akar, b) {
  const pesan = akar.querySelector("#kit-pesan");
  akar.querySelector("#kit")?.addEventListener("click", async (e) => {
    const tombol = e.target.closest("button[data-kit]");
    if (!tombol) return;
    tombol.setAttribute("aria-busy", "true");
    try {
      const r = await fetch("/api/meti-wilayah/kit/" + encodeURIComponent(tombol.dataset.kit), { credentials: "same-origin", headers: { "x-pb": "1" } });
      if (r.status === 404) { pesan.innerHTML = pesanHtml("galat", t("mw.kit.belum")); return; }
      if (!r.ok) throw new GalatApi("umum", r.status);
      const u = URL.createObjectURL(await r.blob()), a = document.createElement("a");
      a.href = u; a.download = tombol.dataset.kit; a.click();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
      pesan.replaceChildren();
    } catch (err) { pesan.innerHTML = pesanHtml("galat", galatTeks(err.kode || "umum")); } finally { tombol.removeAttribute("aria-busy"); }
  });
  akar.querySelector(".mw-tugas")?.addEventListener("change", () => {
    const pilih = [...akar.querySelectorAll(".mw-tugas input:checked")].map((x) => Number(x.dataset.i));
    try { localStorage.setItem(kunciTugas(b.kode), JSON.stringify(pilih)); } catch { /* tanpa simpanan */ }
  });
}

function pasangForm(akar, b, muat) {
  const tombol = akar.querySelector("#buka-form");
  if (!tombol) return;
  const wadah = akar.querySelector("#form-wadah"), form = akar.querySelector("#mw-form"), pesan = (j, tk) => { akar.querySelector("#mw-pesan").innerHTML = tk ? pesanHtml(j, tk) : ""; };
  tombol.addEventListener("click", () => { const buka = wadah.hidden; wadah.hidden = !buka; tombol.setAttribute("aria-expanded", String(buka)); if (buka) akar.querySelector("#ketua").focus(); });
  const berkas = akar.querySelector("#berkas"), daftar = akar.querySelector("#berkas-daftar");
  berkas.addEventListener("change", () => { daftar.innerHTML = [...berkas.files].map((f) => `<li>${esc(f.name)} <small>${esc((f.size / 1048576).toFixed(1))} MB</small></li>`).join(""); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = (id) => form.querySelector("#" + id).value.trim(), files = [...berkas.files];
    const bidang = [...form.querySelectorAll('input[name="bidang"]:checked')].map((x) => x.value);
    if (!v("ketua") || !v("sekretaris") || !v("bendahara") || !v("sekretariat")) return pesan("galat", t("mw.f.salah_wajib"));
    if (!bidang.length) return pesan("galat", t("mw.f.salah_bidang"));
    if (files.length > 5 || files.some((f) => f.size > MAKS_BERKAS || !EKS.test(f.name))) return pesan("galat", t("mw.f.salah_berkas"));
    const kirim = form.querySelector("#kirim");
    kirim.disabled = true; kirim.setAttribute("aria-busy", "true"); pesan("", "");
    try {
      const formatur = v("formatur").split(/\n+/).map((x) => x.trim()).filter(Boolean);
      const r = await api("/api/meti-wilayah/ajuan", { metode: "POST", badan: { kode: b.kode, ketua: v("ketua"), sekretaris: v("sekretaris"), bendahara: v("bendahara"), sekretariat: v("sekretariat"), formatur, bidang, kontak: v("kontak") || undefined } });
      for (const f of files) {
        const u = await fetch(`/api/meti-wilayah/ajuan/${r.id}/berkas?nama=${encodeURIComponent(f.name)}`, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": f.type || "application/octet-stream" }, body: f });
        if (!u.ok) throw new GalatApi("umum", u.status);
      }
      muat();
    } catch (err) {
      pesan("galat", err.status === 409 ? t("mw.f.konflik") : galatTeks(err.kode || "umum"));
      kirim.disabled = false; kirim.removeAttribute("aria-busy");
    }
  });
}

/* Enam tab (R-12): satu susunan untuk semua provinsi. [kunci, ikon, bagian di dalamnya] */
const TAB = [["ringkas", "wilayah"], ["pengurus", "orang"], ["kegiatan", "kalender"], ["dokumen", "unduh"], ["daerah", "grafik"], ["proyek", "proyek"]];
const tabHtml = (kini) => `<div class="jm-tab jm-cetak-sembunyi" role="tablist" aria-label="${esc(t("mwl.tab"))}">${TAB.map(([k, ik]) => `<button type="button" role="tab" id="mwt-${esc(k)}" data-mwt="${esc(k)}" aria-controls="mwp-${esc(k)}" aria-selected="${k === kini ? "true" : "false"}" tabindex="${k === kini ? "0" : "-1"}">${ikon(ik, 18)}<span>${esc(t("mwl.t." + k))}</span></button>`).join("")}</div>`;
const panelHtml = (k, kini, isi) => `<div class="mw-lembar" role="tabpanel" id="mwp-${esc(k)}" aria-labelledby="mwt-${esc(k)}" tabindex="-1"${k === kini ? "" : " hidden"}><h2 class="mw-cetak-j">${esc(t("mwl.t." + k))}</h2>` + isi + "</div>";
// Chrome urgent: penanda tab dan panel berganti seketika (hanya atribut hidden); tidak ada gambar ulang.
function pilihTab(akar, k, { fokus = false } = {}) {
  if (!TAB.some((x) => x[0] === k)) return;
  for (const b of akar.querySelectorAll("[data-mwt]")) { const on = b.dataset.mwt === k; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; }
  for (const p of akar.querySelectorAll(".mw-lembar")) p.hidden = p.id !== "mwp-" + k;
  if (fokus) akar.querySelector("#mwp-" + k)?.focus({ preventScroll: true });
}
// #kegiatan, #ajukan, #pengurus, dan tautan lama lain: buka tab yang memuat bagiannya, lalu gulir ke sana.
function keJangkar(akar) {
  const id = decodeURIComponent(location.hash.slice(1)), el = /^[\w-]+$/.test(id) ? akar.querySelector("#" + id) : null, p = el?.closest(".mw-lembar");
  if (!p) return;
  pilihTab(akar, p.id.slice(4));
  if (el !== p) el.scrollIntoView({ block: "start" });
}

export async function profilWilayah(kode, S, saya, akar) {
  const b = S.baris.find((x) => x.kode === kode);
  if (!b) { akar.innerHTML = `<div class="jm-kosong"><p>${esc(t("mw.tidak_ada"))}</p></div>`; return; }
  document.title = t("mw.profil_title", { prov: b.nama });
  akar.innerHTML = hantuHtml(4);
  let det;
  try { det = await api("/api/meti-wilayah/" + encodeURIComponent(kode)); } catch (e) { akar.innerHTML = `<div class="jm-galat" role="alert">${esc(galatTeks(e.kode || "umum"))}</div>`; return; }
  const w = { ...b, ...(det.wilayah || {}), bidang: det.wilayah?.bidang || [] };
  const { html, ub } = kepalaHtml(w, det.wilayah, det.anggota);
  const kelola = saya?.wilayah_kode === kode;
  const kini = akar.querySelector('[data-mwt][aria-selected="true"]')?.dataset.mwt ?? TAB[0][0]; // gambar ulang (ganti bahasa) tetap di tab yang sama
  const alat = `<div class="mw-alat-p jm-cetak-sembunyi"><button type="button" class="jm-tbl" id="mw-cetak">${ikon("pdf", 16)}<span>${esc(t("mwl.cetak"))}</span></button><button type="button" class="jm-tbl" id="mw-paket">${ikon("xlsx", 16)}<span>${esc(t("mwl.paket"))}</span></button>${kelola ? `<a class="jm-tbl jm-tbl-utama" href="/meti-wilayah/${esc(kode)}/kelola?tab=laporan">${ikon("ubah", 16)}<span>${esc(t("mw.kelola"))}</span></a>` : ""}<span class="jm-bantu" id="mw-alat-st" role="status"></span></div>`;
  akar.innerHTML = html + '<div class="mw-isi">' + alat + `${tabHtml(kini)}<p class="mw-cetak-kop">${esc(t("mwl.cetak_kop", { prov: b.nama, tanggal: tgl(new Date().toISOString().slice(0, 10)) }))}</p>
    ${panelHtml("ringkas", kini, `<div class="hl-wadah" id="hlHalaman"></div>${sekretariatHtml(w)}${skHtml(w, null, w.tahap)}${anggotaHtml(det.anggota, kode, saya)}${w.status === "berdiri" ? "" : ajakanHtml(w, det.wilayah, det.ajuan_saya)}`)}
    ${panelHtml("pengurus", kini, pengurusHtml(w, saya) + bidangHtml(w) + rangka.proker())}
    ${panelHtml("kegiatan", kini, kegiatanHtml() + rangka.isu())}
    ${panelHtml("dokumen", kini, rangka.dokumen() + kitHtml(w))}
    ${panelHtml("daerah", kini, rangka.angka() + rangka.regulasi())}
    ${panelHtml("proyek", kini, proyekHtml(w))}</div>`;
  khUbin("ubin-p", ub);
  const k10 = akar.querySelector(".jm-kh-ub b"); if (k10 && det.anggota.individu == null) k10.title = t("mw.kurang10");
  pasangIkuti(akar);
  muatPembaruanWilayah(kode, akar.querySelector("#mwp-ringkas"));
  pasangHalaman(akar.querySelector("#hlHalaman"), { jenis: "wilayah", ref: b.kode });
  pasangFoto(akar); pasangKit(akar, w);
  pasangForm(akar, w, () => profilWilayah(kode, S, saya, akar));
  const isi = (cetak) => isiLengkap(akar, w, { cetak, kelola }).then(() => keJangkar(akar));
  nanti(() => { petaMini(kode); isiKegiatan(w); isiProyek(w); isi(false); });
  if (akar.dataset.pasang) return; // pendengar di akar cukup sekali; gambar ulang hanya mengganti isinya
  akar.dataset.pasang = "1";
  pasangLengkap(akar);
  addEventListener("hashchange", () => keJangkar(akar));
  akar.addEventListener("click", async (e) => {
    const tb = e.target.closest("[data-mwt]");
    if (tb) return pilihTab(akar, tb.dataset.mwt);
    const st = akar.querySelector("#mw-alat-st");
    if (e.target.closest("#mw-cetak")) { // paket cetak (butir 49): semua baris tanpa paginasi, semua tab tercetak
      st.textContent = t("mwl.cetak_siap");
      await isiLengkap(akar, w, { cetak: true, kelola });
      st.textContent = "";
      addEventListener("afterprint", () => isiLengkap(akar, w, { kelola }), { once: true });
      print();
    }
    const pk = e.target.closest("#mw-paket");
    if (pk && !pk.dataset.paket) { // modul paket data (XLSX) berat: dimuat saat pertama diminta
      pk.setAttribute("aria-busy", "true");
      try { await import("/inti/paket_provinsi.js"); pk.dataset.paket = kode; pk.click(); }
      catch { st.textContent = galatTeks("jaringan"); }
      finally { pk.removeAttribute("aria-busy"); }
    }
  });
}
