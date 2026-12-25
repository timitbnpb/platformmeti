/* /admin tab Arsip, lanjutan (RANCANGAN-INDUK-100 butir 86 dan 98; ARSIP-GALERI):
   miripRangka = sub-tab "Hampir sama": kelompok dokumen yang nama atau judulnya hampir sama, untuk ditarik salah satunya.
   pilahZip = bongkar zip ekspor obrolan di peramban ini (inti/impor_chat.js), pilah tiap berkas (inti/arsip_pilah.js), lalu serahkan yang dicentang
   ke alur unggah banyak yang sudah ada (sidik, cocok, simpan). Isi obrolan (.txt) tidak dibaca dan tidak pernah dikirim ke server.
   Berkas identitas, rekening, teks obrolan, dan jenis yang tidak diterima arsip tidak bisa dicentang sama sekali; berkas daftar kontak baru bisa
   dicentang sesudah admin membuka alasannya. INP: centang dan nomor halaman berubah seketika; daftar menyusul lewat nanti(). */
import { t, tanggal, angka } from "/i18n.js";
import { esc, api, nanti, hantuHtml, kosongHtml, galatHtml, ikon, galatTeks, pesanHtml } from "/inti/umum.js";
import { navLokal as navLokalHtml, pasangLokal } from "/inti/paginasi.js";
import { bisaBukaZip, bacaZip, ekstensi } from "/inti/impor_chat.js";
import { pilahBerkas, DITERIMA } from "/inti/arsip_pilah.js";
import { ukuranTeks, bukaDialog } from "/arsip_umum.js";

const PER_KEL = 5, PER_ZIP = 20, MAKS_ZIP = 300 * 1024 * 1024;
const KERAS = ["identitas", "rekening", "teks_obrolan", "jenis_tidak_diterima"];
const TIPE = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", svg: "image/svg+xml",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation" };
const jeda = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((ok) => setTimeout(ok, 0)));

/* ---------- Hampir sama (86) ---------- */
/** isi = wadah sub-tab; masihAktif() = sub-tab ini masih terpilih. Tombol Kelola memakai data-kelola milik panelArsip. */
export async function miripRangka(isi, masihAktif) {
  isi.innerHTML = hantuHtml(4);
  let d;
  try { d = await api("/api/admin/arsip/mirip"); } catch (e) { if (masihAktif()) isi.innerHTML = galatHtml(e.kode || "umum"); return; }
  if (!masihAktif()) return;
  if (!d.kelompok.length) { isi.innerHTML = kosongHtml("aam.kosong"); return; }
  const barisHtml = (r) => `<li class="ars-berkas"><span class="jm-ringkas-sel"><b>${esc(r.judul)}</b><small>${esc(r.nama)}</small><small>${esc([r.tanggal ? tanggal(r.tanggal) : t("aar.tanpa_tanggal"), ukuranTeks(r.ukuran)].join(", "))}</small></span>
    <span class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-kelola="${Number(r.id)}">${ikon("ubah", 14)}<span>${esc(t("aar.kelola"))}</span></button><a class="jm-tbl jm-tbl-kecil" href="/api/arsip/${Number(r.id)}/unduh" download>${ikon("unduh", 14)}<span>${esc(t("ars.unduh"))}</span></a>
    <button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-tarik-mirip="${Number(r.id)}">${ikon("blokir", 14)}<span>${esc(t("aam.tarik"))}</span></button></span></li>`;
  const wadah = document.createElement("div");
  wadah.innerHTML = `<p class="jm-bantu">${esc(t("aam.bantu"))}</p><div id="aamPesan" aria-live="polite"></div>
    <ol class="aam-kel" data-aam>${d.kelompok.map((g, i) => `<li${i >= PER_KEL ? " hidden" : ""}><h4>${ikon("salin", 16)}<span>${esc(t("aam.kelompok", { n: angka(i + 1), k: angka(g.length) }))}</span></h4><ul class="ars-daftar">${g.map((r) => barisHtml(r)).join("")}</ul></li>`).join("")}</ol>
    ${navLokalHtml({ total: d.kelompok.length, per: PER_KEL, satuan: "aam.satuan" })}`;
  isi.replaceChildren(wadah);
  pasangLokal(wadah, () => [...wadah.querySelectorAll("[data-aam] > li")]);
  wadah.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-tarik-mirip]");
    if (!b || !confirm(t("aam.tarik_tanya"))) return;
    b.disabled = true;
    try { await api("/api/admin/arsip/" + Number(b.dataset.tarikMirip), { metode: "PATCH", badan: { status: "ditarik" } }); miripRangka(isi, masihAktif); }
    catch (x) { b.disabled = false; wadah.querySelector("#aamPesan").innerHTML = pesanHtml("galat", galatTeks(x.kode)); }
  });
}
/** Catatan hampir sama untuk satu baris hasil cocok (mirip dengan arsip, mirip dengan unggahan lain). */
export const miripHtml = (b) => (b.mirip ? `<small>${ikon("salin", 14)} ${esc(t("aam.u.arsip", { judul: b.mirip.judul }))} <button type="button" class="ars-taut" data-kelola="${Number(b.mirip.arsip_id)}">${esc(t("aar.u.lihat"))}</button></small>` : "")
  + (b.mirip_unggahan?.length ? `<small>${ikon("salin", 14)} ${esc(t("aam.u.unggahan", { nama: b.mirip_unggahan.slice(0, 3).join(", ") }))}</small>` : "");

/* ---------- Zip obrolan (98) ---------- */
/** berkas = File zip; lanjut(daftar File) dipanggil dengan berkas yang dicentang. Mengembalikan teks galat, atau "" bila dialog terbuka. */
export async function pilahZip(berkas, lanjut) {
  if (!bisaBukaZip()) return t("aaz.g.peramban");
  if (berkas.size > MAKS_ZIP) return t("aaz.g.besar");
  let entri;
  try { entri = bacaZip(await berkas.arrayBuffer()); } catch (e) { return t(["zip_sandi", "zip_besar", "zip64", "zip_rasio"].includes(e.kode) ? "aaz.g." + e.kode : "aaz.g.rusak"); }
  const baris = entri.filter((x) => !x.nama.split("/").pop().startsWith(".")).map((x) => {
    const p = pilahBerkas(x.nama), ext = ekstensi(x.nama), alasan = x.besar ? "terlalu_besar" : p.alasan === "teks_obrolan" || DITERIMA.includes(ext) ? p.alasan : "jenis_tidak_diterima";
    const keras = x.besar || KERAS.includes(alasan) || !DITERIMA.includes(ext);
    return { x, nama: x.nama.split("/").pop().replace(/^\d{6,}-/, ""), jenis: p.jenis, alasan, keras, dibuka: false, pilih: !alasan };
  });
  if (!baris.length) return t("aaz.g.kosong");
  const hitung = () => ({ pilih: baris.filter((b) => b.pilih).length, tahan: baris.filter((b) => b.alasan && !b.keras).length, tolak: baris.filter((b) => b.keras).length });
  const kol = ["aaz.c.berkas", "aaz.c.jenis", "aaz.c.ket"].map((k) => t(k));
  const ketHtml = (b) => (b.keras ? `<span class="jm-ringkas-sel"><span class="jm-pil jm-pil-bad">${esc(t("aaz.tolak"))}</span><small>${esc(t("aaz.a." + b.alasan))}</small></span>`
    : b.alasan ? `<span class="jm-ringkas-sel"><span class="jm-pil jm-pil-warn">${esc(t("aaz.tahan"))}</span>${b.dibuka ? `<small>${esc(t("aaz.a." + b.alasan))}</small>` : `<button type="button" class="jm-tbl jm-tbl-kecil" data-alasan>${ikon("info", 14)}<span>${esc(t("aaz.buka_alasan"))}</span></button>`}</span>`
    : `<span class="jm-pil jm-pil-ok">${esc(t("aaz.lolos"))}</span>`);
  const cekHtml = (b) => (b.keras ? "" : `<label class="ars-kotak"><input type="checkbox" data-zpilih${b.pilih ? " checked" : ""}${b.alasan && !b.dibuka ? " disabled" : ""}><span class="sr">${esc(t("aar.u.kirim.satu", { nama: b.nama }))}</span></label>`);
  const barisHtml = (b, i, hal) => `<tr data-i="${Number(i)}"${Math.floor(i / PER_ZIP) + 1 === hal ? "" : " hidden"}><td class="ars-cek" data-l="${esc(t("aar.u.c.kirim"))}">${cekHtml(b)}</td>
    <td data-l="${esc(kol[0])}"><span class="jm-ringkas-sel"><b class="ars-nama">${esc(b.nama)}</b><small>${esc(ukuranTeks(b.x.ukuran))}</small></span></td>
    <td data-l="${esc(kol[1])}">${esc(t("aaz.j." + b.jenis))}</td><td data-l="${esc(kol[2])}">${ketHtml(b)}</td></tr>`;
  const ringkasHtml = () => { const h = hitung(); return `<span class="jm-pil jm-pil-ok">${esc(t("aaz.n.pilih", { n: angka(h.pilih) }))}</span> <span class="jm-pil jm-pil-warn">${esc(t("aaz.n.tahan", { n: angka(h.tahan) }))}</span> <span class="jm-pil jm-pil-bad">${esc(t("aaz.n.tolak", { n: angka(h.tolak) }))}</span>`; };
  const d = bukaDialog(`<h2 id="arsDlgJ">${esc(t("aaz.j"))}</h2><p class="jm-bantu">${esc(t("aaz.bantu", { n: angka(baris.length), nama: berkas.name }))}</p><p class="ars-ringkas" id="aazRingkas">${ringkasHtml()}</p>
    <div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr><th scope="col" class="ars-cek"><span class="sr">${esc(t("aar.u.c.kirim"))}</span></th>${kol.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody id="aazBaris">${baris.map((b, i) => barisHtml(b, i, 1)).join("")}</tbody></table></div>
    ${navLokalHtml({ total: baris.length, per: PER_ZIP, satuan: "aar.u.berkas_u" })}<div id="aazStatus" role="status" aria-live="polite"></div>
    <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" id="aazLanjut">${ikon("centang", 16)}<span></span></button><button type="button" class="jm-tbl" data-batal>${esc(t("jm.batal"))}</button></div>`, "ars-dlg-lebar");
  const q = (s) => d.querySelector(s);
  const segar = () => { const n = hitung().pilih; q("#aazLanjut").disabled = !n; q("#aazLanjut span").textContent = t("aaz.lanjut", { n: angka(n) }); q("#aazRingkas").innerHTML = ringkasHtml(); };
  segar();
  pasangLokal(d, () => [...d.querySelectorAll("#aazBaris tr")]);
  d.addEventListener("change", (e) => { const tr = e.target.closest("#aazBaris tr"); if (!tr || !("zpilih" in e.target.dataset)) return; const b = baris[Number(tr.dataset.i)]; b.pilih = !b.keras && (!b.alasan || b.dibuka) && e.target.checked; nanti(segar); });
  d.addEventListener("click", async (e) => {
    const tr = e.target.closest("#aazBaris tr");
    if (e.target.closest("[data-batal]")) return void d.close();
    if (tr && e.target.closest("[data-alasan]")) { const b = baris[Number(tr.dataset.i)]; b.dibuka = true; tr.outerHTML = barisHtml(b, Number(tr.dataset.i), Math.floor(Number(tr.dataset.i) / PER_ZIP) + 1); return; }
    if (!e.target.closest("#aazLanjut")) return;
    const pilih = baris.filter((b) => b.pilih && !b.keras), hasil = [];
    q("#aazLanjut").disabled = true;
    for (const [i, b] of pilih.entries()) {
      q("#aazStatus").innerHTML = `<p class="ars-jalan">${esc(t("aaz.bongkar", { a: angka(i + 1), b: angka(pilih.length) }))}</p>`;
      try { hasil.push(new File([await b.x.baca()], b.nama, { type: TIPE[ekstensi(b.nama)] || "" })); } catch { /* berkas rusak di dalam zip: dilewati, jumlahnya disebut di bawah */ }
      await jeda();
    }
    if (!hasil.length) { q("#aazStatus").innerHTML = pesanHtml("galat", t("aaz.g.rusak")); return; }
    d.close(); lanjut(hasil);
  });
  return "";
}
