/* /setor-dokumen: formulir setor dokumen + daftar setoran saya. Admin meninjau sebelum tampil di Pustaka. Nilai di-escape. */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, galatHtml, galatTeks, kosongHtml, pesanHtml, nanti } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { PROV } from "/inti/prov_singkat.js";
import { unggahHtml } from "/inti/unggah.js";
import { teksDokumen, ekstensi } from "/inti/impor_chat.js";
import { namaOrganisasi } from "/inti/tautan_org.js";

const JENIS = ["laporan", "data", "peta", "regulasi", "kajian", "presentasi", "lainnya"];
const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
const PIL = { menunggu: "jm-pil-warn", disetujui: "jm-pil-ok", ditolak: "jm-pil-bad", ditarik: "" };
const MAKS = 20 * 1024 * 1024, TERIMA = ".pdf,.docx,.xlsx,.pptx,.csv,.png,.jpg,.jpeg,.webp";
const tahunKini = () => String(new Date(Date.now() + 7 * 3600e3).getUTCFullYear());

await mulaiHalaman();
const akar = document.getElementById("isi");
let baris = [];

/* isiHtml, attrHtml: potongan yang dirakit di berkas ini, bukan data luar. */
const medanHtml = (id, kunci, isiHtml, penuh = false) => `<div class="jm-medan${penuh ? " jm-penuh" : ""}"><label for="${esc(id)}">${esc(t(kunci))}</label>${kontrolHtml(isiHtml)}</div>`;
const kontrolHtml = (h) => h;
const isian = (id, nama, attrHtml) => `<input class="jm-isian" id="${esc(id)}" name="${esc(nama)}" ${isiAttrHtml(attrHtml)}>`;
const isiAttrHtml = (h) => h;
const pilih = (id, nama, opsi) => `<select data-ikon="daftar" class="jm-pilih" id="${esc(id)}" name="${esc(nama)}">${opsi.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("")}</select>`;

function formHtml() {
  const isi = `<form class="jm-form" id="sdForm"><div class="jm-form-grid">
    <div class="jm-medan jm-penuh"><label for="sdBerkas">${esc(t("sd.f.berkas"))}</label>${unggahHtml({ id: "sdBerkas", terima: TERIMA, maks: 3 * MAKS, bantu: t("sd.f.berkas_bantu"), ikon: "unggah" })}</div>
    ${medanHtml("sdJudul", "sd.f.judul", isian("sdJudul", "judul", 'type="text" required minlength="3" maxlength="200" autocomplete="off"'), true)}
    ${medanHtml("sdJenis", "sd.f.jenis", pilih("sdJenis", "jenis", JENIS.map((k) => [k, t("sd.jns." + k)])))}
    ${medanHtml("sdTopik", "sd.f.topik", pilih("sdTopik", "topik", TEK.map((k) => [k, t("pj.tek." + k)])))}
    ${medanHtml("sdTahun", "sd.f.tahun", isian("sdTahun", "tahun", `type="number" required min="2000" max="2100" inputmode="numeric" value="${tahunKini()}"`))}
    ${medanHtml("sdProv", "sd.f.prov", pilih("sdProv", "prov", [["", t("sd.f.prov_kosong")], ...Object.entries(PROV).map(([k, [n]]) => [k, n])]))}
    ${medanHtml("sdPenerbit", "sd.f.penerbit", isian("sdPenerbit", "penerbit", 'type="text" required minlength="2" maxlength="160" list="sdLembaga"') + '<datalist id="sdLembaga"></datalist>')}
    ${medanHtml("sdTautan", "sd.f.tautan", isian("sdTautan", "tautan", 'type="url" inputmode="url" maxlength="600" placeholder="https://"'))}
    ${medanHtml("sdUraian", "sd.f.uraian", '<textarea class="jm-isian" id="sdUraian" name="uraian" required minlength="10" maxlength="3000" rows="5"></textarea>', true)}
    ${medanHtml("sdBerbagi", "sd.f.berbagi", pilih("sdBerbagi", "berbagi", [["semua", t("sd.bagi.semua")], ["meti", t("sd.bagi.meti")]]), true)}
    </div>
    <label class="sd-cek"><input type="checkbox" name="tampil_nama" value="1"><span>${esc(t("sd.f.nama"))}</span></label>
    <label class="sd-cek"><input type="checkbox" name="hak" value="1" required><span>${esc(t("sd.f.hak"))}</span></label>
    <div id="sdPesan" aria-live="polite"></div>
    <button type="submit" class="jm-tbl jm-tbl-utama">${ikon("unggah", 16)}<span>${esc(t("sd.kirim"))}</span></button></form>`;
  return exHtml({ id: "setor", ikon: "unggah", judulHtml: esc(t("sd.form")), isiHtml: isi });
}

function daftarHtml() {
  if (!baris.length) return kosongHtml("sd.kosong");
  return `<div class="jm-gulir"><table class="jm-tabel"><thead><tr>${["sd.c.judul", "sd.c.tanggal", "sd.c.status", "sd.c.aksi"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${baris.map((r) => `<tr>
    <td data-l="${esc(t("sd.c.judul"))}"><span class="jm-ringkas-sel"><b>${esc(r.judul)}</b><small>${esc(t("sd.jns." + r.jenis))}, ${esc(t("pj.tek." + r.topik))}, ${Number(r.tahun)}</small></span></td>
    <td class="jm-nowrap" data-l="${esc(t("sd.c.tanggal"))}">${esc(tanggal(tanggalDariUnix(r.dibuat)))}</td>
    <td data-l="${esc(t("sd.c.status"))}"><span class="jm-ringkas-sel"><span class="jm-pil ${esc(PIL[r.status])}">${esc(t("kr.st." + r.status))}</span>${r.alasan ? `<small>${esc(r.alasan)}</small>` : ""}</span></td>
    <td data-l="${esc(t("sd.c.aksi"))}">${r.status === "ditarik" ? "-" : `<span class="jm-aksi"><a class="jm-tbl jm-tbl-kecil" href="/api/setoran/${Number(r.id)}/berkas" download>${ikon("unduh", 14)}<span>${esc(t("sd.unduh"))}</span></a><button type="button" class="jm-tbl jm-tbl-kecil" data-tarik="${Number(r.id)}">${ikon("silang", 14)}<span>${esc(t("sd.tarik"))}</span></button></span>`}</td></tr>`).join("")}</tbody></table></div>`;
}

async function muatSaya() {
  const el = document.getElementById("sdSaya");
  try { baris = (await api("/api/setoran/saya")).baris; } catch (e) { el.innerHTML = galatHtml(e.kode || "umum"); return; }
  nanti(() => { el.innerHTML = daftarHtml(); ingatPenerbit(); });
}
/* Penerbit setoran terakhir diisikan lagi: satu orang biasanya menyetor dari lembaga yang sama. */
function ingatPenerbit() {
  const p = akar.querySelector("#sdPenerbit");
  if (p && !p.value && baris[0]?.penerbit) p.value = baris[0].penerbit;
}
/* Isi yang masih kosong dari berkasnya: judul dan tahun dari nama berkas, jenis dari ekstensi, uraian dari teks dokumen kantor. */
async function isiDariBerkas(f) {
  const el = akar.querySelector("#sdForm").elements, ext = ekstensi(f.name);
  const nama = f.name.replace(/\.[^.]*$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim(), tahun = /(?<!\d)20\d{2}(?!\d)/.exec(nama)?.[0];
  if (!el.judul.value) el.judul.value = nama.slice(0, 200);
  if (tahun && [tahunKini(), ""].includes(el.tahun.value)) el.tahun.value = tahun;
  const jenis = ext === "pptx" ? "presentasi" : ["xlsx", "csv"].includes(ext) ? "data" : "";
  if (jenis && el.jenis.value === JENIS[0]) el.jenis.value = jenis;
  if (el.uraian.value || !["docx", "xlsx", "pptx"].includes(ext) || f.size > MAKS) return;
  const teks = await f.arrayBuffer().then((b) => teksDokumen(new Uint8Array(b), f.name)).catch(() => "");
  if (teks && !el.uraian.value) el.uraian.value = teks.slice(0, 600).trim();
}

/* Gambar dari kamera membawa EXIF dan GPS; server menolaknya. Digambar ulang lewat kanvas. */
async function gambarBersih(file) {
  const bmp = await createImageBitmap(file), skala = Math.min(1, 4000 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * skala), height: Math.round(bmp.height * skala) });
  const g = c.getContext("2d");
  g.fillStyle = "white"; g.fillRect(0, 0, c.width, c.height); // PNG transparan jangan jadi hitam di JPEG
  g.drawImage(bmp, 0, 0, c.width, c.height);
  const b = await new Promise((ok, gagal) => c.toBlob((x) => (x ? ok(x) : gagal(new Error("kanvas"))), "image/jpeg", 0.9));
  return new File([b], file.name.replace(/\.[^.]*$/, "") + ".jpg", { type: "image/jpeg" });
}

async function kirim(form) {
  const pesan = form.querySelector("#sdPesan"), tbl = form.querySelector("button[type=submit]");
  const gagal = (teks) => { pesan.innerHTML = pesanHtml("galat", teks); };
  const data = new FormData(form);
  let file = data.get("berkas");
  if (!file?.size) return gagal(t("sd.pilih_berkas"));
  tbl.disabled = true; tbl.setAttribute("aria-busy", "true"); pesan.innerHTML = pesanHtml("ok", t("sd.mengirim"));
  try {
    if (/^image\//.test(file.type)) {
      try { file = await gambarBersih(file); } catch { return gagal(t("sd.tipe")); }
      data.set("berkas", file);
    }
    if (file.size > MAKS) return gagal(t("sd.besar")); // foto besar diukur sesudah diperkecil
    const r = await fetch("/api/setoran", { method: "POST", credentials: "same-origin", headers: { "x-pb": "1" }, body: data });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return gagal(j.kode === "sd_penuh" ? t("sd.penuh") : r.status === 415 ? t("sd.tipe") : galatTeks(j.kode));
    form.reset();
    form.querySelector("#sdBerkas").dispatchEvent(new Event("change", { bubbles: true })); // bersihkan kartu berkas
    ingatPenerbit();
    pesan.innerHTML = pesanHtml("ok", t("sd.terkirim"));
    await muatSaya();
  } catch { gagal(galatTeks("jaringan")); }
  finally { tbl.disabled = false; tbl.removeAttribute("aria-busy"); }
}

function gambar() {
  akar.innerHTML = formHtml() + exHtml({ id: "saya", ikon: "linimasa", judulHtml: esc(t("sd.saya")), aksiHtml: `<a class="jm-tbl" href="/pustaka">${ikon("buku", 16)}<span>${esc(t("sd.ke_pustaka"))}</span></a>`, isiHtml: '<div id="sdSaya"></div>' });
  akar.querySelector("#sdBerkas").name = "berkas"; // unggahHtml tidak memberi nama; FormData memerlukannya
  muatSaya();
}
// Ganti bahasa menggambar ulang; isian yang belum terkirim dipindah ke formulir baru (isian berkas dipindah utuh karena nilainya tidak bisa disalin).
function gambarUlang() {
  const lama = [...(akar.querySelector("#sdForm")?.elements ?? [])].filter((e) => e.name);
  const berkas = akar.querySelector("#sdForm .jm-unggah");
  gambar();
  const baru = akar.querySelector("#sdForm").elements;
  for (const e of lama) {
    if (e.type === "file") baru[e.name].closest(".jm-unggah").replaceWith(berkas);
    else if (e.type === "checkbox") baru[e.name].checked = e.checked;
    else baru[e.name].value = e.value;
  }
}
akar.addEventListener("submit", (e) => { e.preventDefault(); kirim(e.target); });
akar.addEventListener("click", async (e) => {
  if (e.target.closest("[data-aksi=ulang]")) return void muatSaya();
  const b = e.target.closest("[data-tarik]");
  if (!b || !confirm(t("sd.tarik_tanya"))) return;
  b.disabled = true;
  try { await api("/api/setoran/" + b.dataset.tarik, { metode: "DELETE" }); await muatSaya(); }
  catch (x) { b.disabled = false; alert(galatTeks(x.kode)); }
});
document.addEventListener("jm:bahasa", gambarUlang);
akar.addEventListener("unggah:ubah", (e) => { if (e.detail) isiDariBerkas(e.detail); });
akar.addEventListener("focusin", (e) => { // daftar lembaga baru diambil saat medannya dipakai
  if (e.target.id !== "sdPenerbit") return;
  namaOrganisasi().then((b) => { const d = akar.querySelector("#sdLembaga"); if (d && !d.childElementCount) d.innerHTML = b.map((x) => `<option value="${esc(x[1])}">`).join(""); }, () => {});
});
gambar();
