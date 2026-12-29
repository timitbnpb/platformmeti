/* /pemungutan-suara: pemilu METI, keputusan, jajak pendapat. Server menegakkan satu orang satu suara; layar tidak menyimpan pilihan di perangkat. */
import { t, angka, tanggalDariUnix, tanggal, jam } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml, galatTeks, kosongHtml, pesanHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml } from "/inti/komponen.js";
import { batangHtml, jendelaBorang, kirimBorang } from "/inti/borang.js";

await mulaiHalaman();
const akar = document.getElementById("isi");
const PIL = { berjalan: "jm-pil-ok", terjadwal: "jm-pil-warn", batal: "jm-pil-bad", selesai: "" };
const waktu = (u) => `${tanggal(tanggalDariUnix(u))}, ${jam(u)}`;
const hakKunci = (a) => (!a.terdaftar ? "sv.hak.tidak" : a.sudah ? "sv.hak.sudah" : a.tahap === "berjalan" ? "sv.hak.belum" : "sv.hak.terdaftar");
const pilHtml = (a) => `<span class="jm-pil ${esc(PIL[a.tahap])}">${esc(t("sv.th." + a.tahap))}</span>`;
const metaHtml = (a) => `<p class="bo-meta">${pilHtml(a)}<span>${esc(t("sv.jns." + a.jenis))}</span><span>${esc(t("sv.masa", { a: waktu(a.mulai), b: waktu(a.selesai) }))}</span></p>`;

async function daftar() {
  akar.innerHTML = hantuHtml(4);
  let r;
  try { r = (await api("/api/suara")).baris; } catch (e) { akar.innerHTML = e.kode === "fitur_belum_aktif" ? kosongHtml("sv.nonaktif") : galatHtml(e.kode || "umum"); return; }
  const urut = { berjalan: 0, terjadwal: 1, selesai: 2, batal: 3 };
  nanti(() => {
    akar.innerHTML = r.length ? `<ul class="bo-daftar">${r.toSorted((a, b) => urut[a.tahap] - urut[b.tahap]).map((a) => `<li class="bo-butir"><h3>${esc(a.judul)}</h3>${metaHtml(a)}<p>${esc(t(hakKunci(a)))}</p>
      <div class="bo-aksi"><a class="jm-tbl${bisaPilih(a) ? " jm-tbl-utama" : ""}" href="/pemungutan-suara?id=${Number(a.id)}">${ikon("survei", 16)}<span>${esc(t(a.tahap === "selesai" ? "sv.lihat_hasil" : "sv.buka"))}</span></a></div></li>`).join("")}</ul>` : kosongHtml("sv.kosong");
  });
}

const kertasHtml = (a) => `<form class="bo-form" id="svForm"><fieldset class="bo-pilih"><legend>${esc(a.maks_pilihan > 1 ? t("sv.pilih_n", { n: angka(a.maks_pilihan) }) : t("sv.pilih_1"))}</legend>
  ${a.calon.map((c) => `<label><input type="${a.maks_pilihan > 1 ? "checkbox" : "radio"}" name="calon" value="${Number(c.id)}"><span><b>${esc(c.nama)}</b>${c.uraian ? `<small>${esc(c.uraian)}</small>` : ""}</span></label>`).join("")}
  <label><input type="${a.maks_pilihan > 1 ? "checkbox" : "radio"}" name="calon" value="0"><span><b>${esc(t("sv.abstain"))}</b><small>${esc(t("sv.abstain_d"))}</small></span></label></fieldset>
  <div class="bo-status" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("sv.kirim"))}</span></button></div></form>`;
const ubinHtml = (k, v) => `<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`;
const persen = (x) => angka(x, { desimal: 1 }) + "%";
function hasilHtml(a) {
  const h = a.hasil, maks = Math.max(...(h.calon || []).map((c) => c.suara), 1);
  return `<dl class="bo-angka">${ubinHtml("sv.dpt", angka(h.dpt))}${ubinHtml("sv.memilih", angka(h.memilih))}${ubinHtml("sv.partisipasi", persen(h.partisipasi))}${h.abstain != null ? ubinHtml("sv.abstain", angka(h.abstain)) : ""}</dl>
    ${h.kuorum_tercapai === null ? "" : pesanHtml(h.kuorum_tercapai ? "ok" : "galat", t(h.kuorum_tercapai ? "sv.kuorum_ya" : "sv.kuorum_tidak", { n: a.kuorum }))}
    ${h.cocok ? "" : pesanHtml("galat", t("sv.tak_cocok"))}
    ${h.terlalu_sedikit ? kosongHtml("sv.sedikit") : `<ul class="bo-hasil">${h.calon.toSorted((x, y) => y.suara - x.suara).map((c) => `<li><p><b>${esc(a.calon.find((x) => x.id === c.id)?.nama)}</b><span>${esc(t("sv.n_suara", { n: angka(c.suara) }))}, ${persenHtml(h.kertas ? (c.suara / h.kertas) * 100 : 0)}</span></p>${batangHtml((c.suara / maks) * 100)}</li>`).join("")}</ul><p class="jm-bantu">${esc(t("sv.hasil_catatan"))}</p>`}`;
}
const persenHtml = (x) => esc(persen(x));
const cekHtml = () => `<form class="bo-form" id="svCek"><div class="jm-medan"><label for="svKode">${esc(t("sv.kode"))}</label><input class="jm-isian" id="svKode" name="kode" required pattern="[0-9a-fA-F]{24}" autocomplete="off" spellcheck="false"><p class="jm-bantu">${esc(t("sv.cek_d"))}</p></div><div class="bo-status" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl">${ikon("cari", 16)}<span>${esc(t("sv.cek"))}</span></button></div></form>`;

let A = null;
async function rinci(id) {
  akar.innerHTML = hantuHtml(5);
  try { A = await api("/api/suara/" + encodeURIComponent(id)); } catch (e) { akar.innerHTML = galatHtml(e.kode || "umum"); return; }
  const a = A;
  nanti(() => {
    akar.innerHTML = `<p class="bo-penuh"><a class="jm-tbl" href="/pemungutan-suara">${ikon("panah-kiri", 16)}<span>${esc(t("sv.semua"))}</span></a></p>` + exHtml({ id: "acara", ikon: "survei", judulHtml: esc(a.judul), isiHtml: acaraHtml(a) })
      + exHtml({ id: "aturan", ikon: "perisai", judulHtml: esc(t("sv.jaminan")), isiHtml: `<ul class="bo-titik">${["sv.j1", "sv.j2", "sv.j3", "sv.j4"].map((k) => `<li>${esc(t(k))}</li>`).join("")}</ul>` });
  });
}
const bisaPilih = (a) => a.terdaftar && !a.sudah && a.tahap === "berjalan";
const tahapHtml = (a) => a.tahap === "batal" ? pesanHtml("galat", t("sv.batal_alasan", { a: a.alasan || "" })) : a.tahap === "terjadwal" ? pesanHtml("ok", t(a.terdaftar ? "sv.nanti" : "sv.hak.tidak")) : a.tahap === "berjalan" && (!a.terdaftar || a.sudah) ? pesanHtml("ok", t(hakKunci(a))) : "";
const calonHtml = (a) => a.tahap === "terjadwal" || (a.tahap === "berjalan" && (!a.terdaftar || a.sudah)) ? `<ul class="bo-daftar">${a.calon.map((c) => `<li class="bo-butir"><h3>${esc(c.nama)}</h3>${c.uraian ? `<p class="bo-isi">${esc(c.uraian)}</p>` : ""}</li>`).join("")}</ul>` : "";
function acaraHtml(a) {
  return `<div class="bo-susun">${metaHtml(a)}<p class="bo-isi">${esc(a.uraian)}</p>${tahapHtml(a)}<div id="svIsi" class="bo-susun">${bisaPilih(a) ? kertasHtml(a) : ""}${calonHtml(a)}${a.hasil ? hasilHtml(a) + `<div class="jm-aksi"><button type="button" class="jm-tbl" data-cetak-ba>${ikon("pdf", 16)}<span>${esc(t("sv.ba.cetak"))}</span></button></div>` : ""}${a.tahap === "selesai" && a.sudah ? cekHtml() : ""}</div></div>`;
}
const buktiHtml = (kode) => `${pesanHtml("ok", t("sv.terkirim"))}<div class="jm-medan"><b>${esc(t("sv.kode"))}</b><code class="bo-kode">${esc(kode)}</code><p class="jm-bantu">${esc(t("sv.kode_d"))}</p></div><div class="jm-aksi"><button type="button" class="jm-tbl" data-salin="${esc(kode)}">${ikon("salin", 16)}<span>${esc(t("sv.salin"))}</span></button></div>`;

akar.addEventListener("change", (e) => {
  if (e.target.name !== "calon" || e.target.type !== "checkbox") return;
  const semua = [...akar.querySelectorAll("[name=calon]")];
  if (e.target.checked) for (const x of semua) if ((e.target.value === "0") !== (x.value === "0")) x.checked = false;
  const n = semua.filter((x) => x.checked && x.value !== "0").length;
  if (n > A.maks_pilihan) { e.target.checked = false; akar.querySelector(".bo-status").innerHTML = pesanHtml("galat", t("sv.pilih_n", { n: angka(A.maks_pilihan) })); }
});
akar.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "svCek") return void kirimBorang(e.target, async () => {
    const r = await api(`/api/suara/${Number(A.id)}/kertas/${encodeURIComponent(e.target.elements.kode.value.trim().toLowerCase())}`);
    e.target.querySelector(".bo-status").innerHTML = pesanHtml(r.ada ? "ok" : "galat", t(r.ada ? "sv.cek_ada" : "sv.cek_tidak"));
  });
  const pilih = [...e.target.querySelectorAll("[name=calon]:checked")].map((x) => Number(x.value));
  if (!pilih.length) { e.target.querySelector(".bo-status").innerHTML = pesanHtml("galat", t("sv.belum_pilih")); e.target.querySelector("[name=calon]").focus(); return; }
  const calon = pilih.filter(Boolean), nama = calon.map((id) => A.calon.find((c) => c.id === id)?.nama);
  jendelaBorang({ judul: t("sv.yakin"), tombol: t("sv.yakin_ya"), isiHtml: () => `<p>${esc(t("sv.yakin_d"))}</p><ul class="bo-titik">${(nama.length ? nama : [t("sv.abstain")]).map((x) => `<li><b>${esc(x)}</b></li>`).join("")}</ul>`,
    kirim: async () => { const r = await api(`/api/suara/${Number(A.id)}/pilih`, { metode: "POST", badan: { calon } }); document.getElementById("svIsi").innerHTML = buktiHtml(r.kode); } });
});
akar.addEventListener("click", async (e) => {
  if (e.target.closest("[data-aksi=ulang]")) return void mulai();
  if (e.target.closest("[data-cetak-ba]")) return void import("/suara_cetak.js").then((m) => m.cetakBeritaAcara(A));
  const s = e.target.closest("[data-salin]");
  if (s) { try { await navigator.clipboard.writeText(s.dataset.salin); s.querySelector("span").textContent = t("sv.tersalin"); } catch { s.querySelector("span").textContent = galatTeks("umum"); } }
});
const mulai = () => { const id = new URLSearchParams(location.search).get("id"); return /^\d+$/.test(id || "") ? rinci(id) : daftar(); };
document.addEventListener("jm:bahasa", mulai);
mulai();
