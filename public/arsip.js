/* /arsip: cari dokumen organisasi, saring menurut jenis, tahun, acara, bidang, wilayah (ARSIP-GALERI G-1, G-2).
   Saringan dan hitungannya datang dari server, jadi dokumen di luar hak tidak ikut terhitung.
   INP: nilai saringan dan nomor halaman berubah seketika; tabel menyusul lewat nanti(). */
import { t, tanggal, angka } from "/i18n.js";
import { esc, api, nanti, debounce, ikon, hantuHtml, kosongHtml, galatHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { cariHtml, pilihHtml, hapusHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { ukuranTeks, namaProv, PIL_AKSES } from "/arsip_umum.js";

const saya = await mulaiHalaman();
const isi = document.getElementById("isi");
const SARING = [["jenis", "jenis", "jenis"], ["tahun", "tahun", "tahun"], ["acara", "acara", "kalender-bintang"], ["unit", "unit", "sambung"], ["prov", "kode_prov", "lokasi"]];
const PRATINJAU = ["pdf", "png", "jpg", "webp"];
const q0 = new URLSearchParams(location.search);
const S = { q: q0.get("q") || "", hal: Math.max(1, Number(q0.get("hal")) || 1), d: null, urutan: 0 };
for (const [k] of SARING) S[k] = q0.get(k) || "";

const label = (k, v) => (k === "jenis" ? t("ars.j." + v) : k === "prov" ? namaProv(v) : String(v));
function saringHtml() {
  const h = S.d?.hitung || {};
  return SARING.map(([k, kol, ik]) => {
    const ada = (h[kol] || []).map((x) => [String(x.k), label(k, x.k), "", angka(x.n)]);
    if (S[k] && !ada.some((x) => x[0] === S[k])) ada.unshift([S[k], label(k, S[k])]);
    return pilihHtml({ id: "ars-" + k, ikon: ik, label: t("ars.f." + k), opsi: [["", t("ars.f." + k)], ...ada], nilai: S[k] });
  }).join("");
}
const tautan = (r, apa) => `/api/arsip/${Number(r.id)}/${apa}`;
function tabelHtml() {
  const { baris, total, per } = S.d;
  if (!baris.length) return kosongHtml(S.q || SARING.some(([k]) => S[k]) ? "ars.kosong.saring" : "ars.kosong");
  const kol = ["ars.c.dokumen", "ars.c.jenis", "ars.c.tanggal", "ars.c.label", "ars.c.berkas", "ars.c.aksi"];
  return `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kol.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${baris.map((r) => `<tr>
    <td data-l="${esc(t(kol[0]))}"><span class="jm-ringkas-sel"><b>${esc(r.judul)}</b>${r.nomor ? `<small>${esc(r.nomor)}</small>` : ""}${r.ringkas ? `<small>${esc(r.ringkas)}</small>` : ""}</span></td>
    <td data-l="${esc(t(kol[1]))}"><span class="jm-pil">${esc(t("ars.j." + r.jenis))}</span>${r.akses !== "semua" ? ` <span class="jm-pil ${esc(PIL_AKSES[r.akses] || "")}">${esc(t("ars.a." + r.akses))}</span>` : ""}</td>
    <td class="jm-nowrap" data-l="${esc(t(kol[2]))}">${r.tanggal ? esc(tanggal(r.tanggal)) : r.tahun ? esc(String(r.tahun)) : "-"}</td>
    <td data-l="${esc(t(kol[3]))}">${esc([r.acara, r.unit, namaProv(r.kode_prov)].filter(Boolean).join(", ") || "-")}</td>
    <td class="jm-nowrap" data-l="${esc(t(kol[4]))}">${esc(String(r.tipe).toUpperCase())}, ${esc(ukuranTeks(r.ukuran))}</td>
    <td data-l="${esc(t(kol[5]))}"><span class="jm-aksi">${PRATINJAU.includes(r.tipe) ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(tautan(r, "pratinjau"))}" target="_blank" rel="noopener">${ikon("gambar", 14)}<span>${esc(t("ars.pratinjau"))}</span></a>` : ""}<a class="jm-tbl jm-tbl-kecil jm-tbl-utama" href="${esc(tautan(r, "unduh"))}" download>${ikon("unduh", 14)}<span>${esc(t("ars.unduh"))}</span></a></span></td></tr>`).join("")}</tbody></table></div>
    ${paginasiHtml({ hal: S.hal, total, per, satuan: "jm.pag.u.dokumen" })}`;
}
function alamat() {
  const p = new URLSearchParams();
  if (S.q) p.set("q", S.q);
  for (const [k] of SARING) if (S[k]) p.set(k, S[k]);
  if (S.hal > 1) p.set("hal", S.hal);
  history.replaceState(null, "", location.pathname + (p.size ? "?" + p : ""));
  return p;
}
async function muat() {
  const host = document.getElementById("arsHasil"), urutan = ++S.urutan;
  host.innerHTML = hantuHtml(6);
  const p = alamat();
  let d;
  try { d = await api("/api/arsip?" + p); } catch (e) { if (urutan === S.urutan) host.innerHTML = galatHtml(e.kode || "umum"); return; }
  if (urutan !== S.urutan) return; // balasan lama
  S.d = d;
  nanti(() => {
    host.innerHTML = tabelHtml();
    const fokus = document.activeElement?.id;
    document.getElementById("arsSaring").innerHTML = saringHtml();
    if (fokus?.startsWith("ars-")) document.getElementById(fokus)?.focus(); // saringan digambar ulang: fokus papan ketik dikembalikan
    document.getElementById("arsHapus").hidden = !(S.q || SARING.some(([k]) => S[k]));
  });
}
function rangka() {
  isi.innerHTML = `<div class="jm-bar ars-bar">${cariHtml({ id: "arsCari", label: t("ars.cari") })}<span class="ars-saring" id="arsSaring">${saringHtml()}</span>${hapusHtml({ id: "arsHapus", label: t("ars.hapus") })}</div>
    <p class="ars-tautan"><a href="/berkas">${ikon("unduh", 16)}<span>${esc(t("ars.ke.berkas"))}</span></a>${["admin", "super"].includes(saya.peran) ? `<a href="/admin?tab=arsip">${ikon("unggah", 16)}<span>${esc(t("ars.ke.kelola"))}</span></a>` : ""}</p>
    <div id="arsHasil" aria-live="polite"></div>`;
  document.getElementById("arsCari").value = S.q;
}
isi.addEventListener("input", debounce((e) => { if (e.target.id === "arsCari") { S.q = e.target.value.trim().slice(0, 80); S.hal = 1; muat(); } }, 300));
isi.addEventListener("change", (e) => {
  const k = e.target.id?.startsWith("ars-") && e.target.id.slice(4);
  if (k && SARING.some((x) => x[0] === k)) { S[k] = e.target.value; S.hal = 1; nanti(muat); }
});
isi.addEventListener("click", (e) => {
  const h = e.target.closest(".jm-pag-b[data-hal]");
  if (h && !h.disabled) { S.hal = +h.dataset.hal; sorotHalaman(h, S.hal); return void nanti(muat); }
  if (e.target.closest("[data-aksi=ulang]")) return void muat();
  if (e.target.closest("#arsHapus")) { S.q = ""; for (const [k] of SARING) S[k] = ""; S.hal = 1; document.getElementById("arsCari").value = ""; nanti(muat); }
});
document.addEventListener("jm:bahasa", () => { rangka(); muat(); });
if (!saya.masuk) location.replace("/masuk?ke=" + encodeURIComponent("/arsip")); else { rangka(); muat(); }
