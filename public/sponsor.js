/* /sponsor (terbuka untuk tamu; SISTEM-ISIAN I-9). Acara, paket, proposal, dan logo hanya yang diterbitkan admin (GET /api/sponsor);
   tanpa itu tertulis sedang disusun. Mitra METI bukan sponsor dan tidak dipakai di sini. Tanpa angka jangkauan: belum ada yang bersumber tautan publik beredisi.
   Formulir minat ada di HTML; skrip ini hanya mengisi pilihan acara dan paket lalu mengirimnya. */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, pesanHtml, rupiah } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { mulaiHalaman } from "/inti/kepala.js";

const saya = await mulaiHalaman();
const $ = (id) => document.getElementById(id);
const RE_SUREL = /^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)+$/;
const KOSONG = { acara: [], paket: [], logo: [] };
let D = KOSONG;

/* ---------- bagian info: digambar ulang saat bahasa berganti ---------- */
const butirHtml = (ik, kunci) => `<li class="spo-butir"><span class="jm-kpi-ik">${ikon(ik, 18)}</span><div><b>${esc(t(kunci))}</b><p>${esc(t(kunci + ".d"))}</p></div></li>`;
const paketHtml = (p) => `<li class="spo-paket"><h4>${esc(p.nama)}</h4>
  <p class="spo-harga">${p.harga_idr == null ? esc(t("spo.harga_tanya")) : esc(rupiah(p.harga_idr))}</p>${p.catatan_harga ? `<p class="jm-bantu">${esc(p.catatan_harga)}</p>` : ""}
  ${p.manfaat.length ? `<ul class="spo-manfaat">${p.manfaat.map((m) => `<li>${ikon("centang", 16)}<span>${esc(m)}</span></li>`).join("")}</ul>` : ""}
  ${p.kuota ? `<p class="jm-bantu">${esc(t("spo.kuota", { n: angka(p.sisa), total: angka(p.kuota) }))}</p>` : ""}
  <button type="button" class="jm-tbl spo-pilih" data-pilih="p${Number(p.id)}">${ikon("surel", 16)}<span>${esc(t("spo.paket.minat"))}</span></button></li>`;
const kisiPaketHtml = (daftar) => `<ul class="spo-paket-kisi">${daftar.map((p) => paketHtml(p)).join("")}</ul>`;
function acaraHtml(a) {
  const paket = D.paket.filter((p) => p.acara_id === a.id), meta = [a.tanggal && tanggal(a.tanggal, { gaya: "panjang" }), a.tempat].filter(Boolean);
  return `<article class="spo-acara"><header class="spo-acara-kep"><div><h3>${esc(a.nama)}</h3>${meta.length ? `<p class="spo-meta">${ikon("kalender", 16)}<span>${esc(meta.join(", "))}</span></p>` : ""}</div>
    <div class="spo-aksi">${a.proposal_url ? `<a class="jm-tbl" href="${esc(a.proposal_url)}">${ikon("unduh", 16)}<span>${esc(t("spo.acara.proposal"))}</span></a>` : ""}<button type="button" class="jm-tbl jm-tbl-utama" data-pilih="a${Number(a.id)}">${ikon("surel", 16)}<span>${esc(t("spo.acara.minat"))}</span></button></div></header>
    ${a.ringkas ? `<p class="spo-ringkas">${esc(a.ringkas)}</p>` : ""}
    ${paket.length ? kisiPaketHtml(paket) : `<p class="spo-catatan">${ikon("info", 16)}<span>${esc(t("spo.acara.paket_kosong"))}</span></p>`}</article>`;
}
function tawaranHtml() {
  const umum = D.paket.filter((p) => p.acara_id == null);
  if (!D.acara.length && !umum.length) return `<div class="spo-kosong">${ikon("kalender-bintang", 32)}<h3>${esc(t("spo.kosong.j"))}</h3><p>${esc(t("spo.kosong.d"))}</p><a class="jm-tbl jm-tbl-utama" href="#spo-minat">${ikon("surel", 16)}<span>${esc(t("spo.kosong.aksi"))}</span></a></div>`;
  return D.acara.map(acaraHtml).join("") + (umum.length ? `<article class="spo-acara"><header class="spo-acara-kep"><div><h3>${esc(t("spo.umum"))}</h3><p class="spo-meta">${esc(t("spo.umum.d"))}</p></div></header>${kisiPaketHtml(umum)}</article>` : "");
}
const logoIsiHtml = (l) => `${l.logo_url ? `<img src="${esc(l.logo_url)}" alt="" width="160" height="80" loading="lazy" decoding="async">` : ""}<span>${esc(l.nama)}</span>${l.tahun ? `<small>${esc(String(l.tahun))}</small>` : ""}`;
const logoHtml = (l) => `<li>${String(l.situs || "").startsWith("https://") ? `<a href="${esc(l.situs)}" target="_blank" rel="noopener noreferrer">${logoIsiHtml(l)}</a>` : `<div>${logoIsiHtml(l)}</div>`}</li>`;
function gambar() {
  $("spo-info").innerHTML =
    exHtml({ id: "spo-alasan", ikon: "bintang", topik: t("spo.alasan.ey"), judulHtml: esc(t("spo.alasan.j")), isiHtml: `<ul class="spo-butir-kisi">${butirHtml("orang", "spo.alasan.1")}${butirHtml("centang", "spo.alasan.2")}${butirHtml("petir", "spo.alasan.3")}</ul>` })
    + exHtml({ id: "spo-paket", ikon: "kalender-bintang", topik: t("spo.paket.ey"), judulHtml: esc(t("spo.paket.j")), subHtml: esc(t("spo.paket.sub")), isiHtml: tawaranHtml() })
    + exHtml({ id: "spo-bentuk", ikon: "sambung", topik: t("spo.bentuk.ey"), judulHtml: esc(t("spo.bentuk.j")), isiHtml: `<ul class="spo-butir-kisi">${butirHtml("tiket", "spo.b.dana")}${butirHtml("gedung", "spo.b.natura")}${butirHtml("diskusi", "spo.b.lain")}</ul>` })
    + (D.logo.length ? exHtml({ id: "spo-logo", ikon: "lencana", topik: t("spo.logo.ey"), judulHtml: esc(t("spo.logo.j")), subHtml: esc(t("spo.logo.sub")), isiHtml: `<ul class="spo-logo-kisi">${D.logo.map((l) => logoHtml(l)).join("")}</ul>` }) : "");
}

/* ---------- formulir minat ---------- */
const form = $("spo-form"), pilihan = $("minat");
const kabar = (teks) => { $("spo-pesan").innerHTML = teks ? pesanHtml("galat", teks) : ""; };
function isiPilihan() {
  const nama = new Map(D.acara.map((a) => [a.id, a.nama]));
  const opsi = [...D.acara.map((a) => ["a" + a.id, a.nama]), ...D.paket.map((p) => ["p" + p.id, p.acara_id == null ? p.nama : `${nama.get(p.acara_id)}: ${p.nama}`])];
  for (const [v, teks] of opsi) pilihan.add(new Option(teks, v));
  $("spo-minat-medan").hidden = !opsi.length;
}
// Urutan sama dengan urutan medan di layar: yang pertama salah mendapat fokus.
const ATURAN = [
  ["lembaga", (v) => v.length >= 2], ["nama", (v) => v.length >= 2], ["surel", (v) => RE_SUREL.test(v)],
  ["telepon", (v) => !v || /^\+?\d{6,18}$/.test(v.replace(/[\s().-]/g, ""))],
];
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = (n) => form.elements[n].value.trim();
  for (const [n] of ATURAN) form.elements[n].removeAttribute("aria-invalid");
  const salah = ATURAN.find(([n, sah]) => !sah(v(n)));
  if (salah) { const el = form.elements[salah[0]]; el.setAttribute("aria-invalid", "true"); kabar(t("spo.salah." + salah[0])); el.focus(); return; }
  if (!$("setuju").checked) { kabar(t("spo.salah.setuju")); $("setuju").focus(); return; }
  const m = pilihan.value, paket = m[0] === "p" ? D.paket.find((p) => "p" + p.id === m) : null;
  const badan = { lembaga: v("lembaga"), nama: v("nama"), jabatan: v("jabatan") || null, surel: v("surel"), telepon: v("telepon") || null,
    acara_id: m[0] === "a" ? Number(m.slice(1)) : paket?.acara_id ?? null, paket_id: paket ? paket.id : null,
    bentuk: form.elements.bentuk.value || null, pesan: v("pesan") || null, setuju: true, situs_web: $("situs_web").value };
  const tombol = $("spo-kirim");
  kabar(""); tombol.disabled = true; tombol.setAttribute("aria-busy", "true");
  try {
    await api("/api/sponsor/minat", { metode: "POST", badan });
    $("spo-form-wadah").innerHTML = `<div class="spo-kosong" role="status" tabindex="-1">${ikon("centang", 32)}<h3 data-i18n="spo.terima.j">${esc(t("spo.terima.j"))}</h3><p data-i18n="spo.terima.d">${esc(t("spo.terima.d"))}</p><a class="jm-tbl" href="/" data-i18n="spo.terima.kembali">${esc(t("spo.terima.kembali"))}</a></div>`;
    $("spo-form-wadah").firstElementChild.focus();
  } catch (g) {
    kabar(galatTeks(g.kode || "umum"));
    tombol.disabled = false; tombol.removeAttribute("aria-busy");
  }
});
// "Minati ...": pilihan berubah seketika, gulir dan fokus menyusul.
$("spo-info").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pilih]");
  if (!b || !form.isConnected) return;
  pilihan.value = b.dataset.pilih;
  pilihan.dispatchEvent(new Event("change", { bubbles: true }));
  nanti(() => { $("spo-minat").scrollIntoView({ block: "start" }); form.elements.lembaga.focus({ preventScroll: true }); });
});
if (saya.masuk && saya.nama) form.elements.nama.value = saya.nama;

try { D = { ...KOSONG, ...(await api("/api/sponsor")) }; } catch (e) { /* gangguan atau tabel belum ada: halaman tetap utuh dengan keadaan sedang disusun */ }
gambar();
isiPilihan();
document.addEventListener("jm:bahasa", gambar);
