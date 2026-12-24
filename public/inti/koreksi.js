/* Laporkan koreksi: tombol + modal form -> POST /api/koreksi (multipart: nilai benar, alasan, sumber https, dokumen). Dipakai /o/, /p/, regulasi, dan admin (Kesehatan data).
   Angka dataset (entitas "dataset"): id = nama berkas di katalog data ("air_energi.json"), kolom = kunci angka itu, dan nilai yang tampil
   di layar ikut dikirim sebagai nilai_tampil (wajib bagi server). Kolomnya tetap satu, jadi pemilih kolom diganti nama angkanya.
   Umpan balik tampil di dalam dialog (dialog modal menutupi toast). */
import { t, ada, tanggal, tanggalDariUnix } from "/i18n.js";
import { esc, ikon, api, galatTeks, pesanHtml } from "/inti/umum.js";

const KOLOM = {
  organisasi: ["nama", "situs", "kategori", "induk", "provinsi", "kota", "logo"],
  proyek: ["nama", "teknologi", "kapasitas", "status", "cod_target", "provinsi", "pengembang", "koordinat"],
  regulasi: ["judul", "status", "tanggal_ditetapkan", "instansi_penerbit", "url_pdf", "url_sumber"],
  orang: ["nama", "jabatan_terkini", "organisasi_terkini"],
};
const BERKAS = { organisasi: "organisasi", proyek: "proyek", regulasi: "regulasi", orang: "orang" };
const AMBIL = {
  provinsi: (o) => o.lokasi?.provinsi, kota: (o) => o.lokasi?.kota, kategori: (o) => o.kategori?.label,
  kapasitas: (p) => (p.kapasitas?.[0] ? `${p.kapasitas[0].nilai} ${p.kapasitas[0].satuan}` : ""),
  status: (p) => (Array.isArray(p.status) ? p.status[0]?.nilai : p.status),
  cod_target: (p) => (p.cod_target || []).map((c) => c.nilai).join(", "),
  pengembang: (p) => (p.pihak?.pemilik || []).map((x) => x.nilai).join(", "),
  koordinat: (p) => (p.lokasi?.lat != null ? `${p.lokasi.lat}, ${p.lokasi.lng}` : ""),
};
export const kolomEntitas = (e) => KOLOM[e] || [];
/** nilai kolom yang tampil di data sekarang ("" bila kosong). */
export const nilaiKolom = (rec, kolom) => { const v = rec ? (AMBIL[kolom] ? AMBIL[kolom](rec) : rec[kolom]) : ""; return v == null ? "" : String(v); };
export const labelKolom = (k) => (ada("kor.k." + k) ? t("kor.k." + k) : k);

const cache = {};
const muat = (e) => (cache[e] ||= fetch(`/data/${BERKAS[e]}.json`).then((r) => r.json()).catch(() => ({ baris: [] })));

/** Aksi per angka (butir 52): tombol ikon di samping satu angka; membuka alur koreksi yang sama dengan kolom dan nilai tampil terisi. */
export const laporAngkaHtml = ({ entitas, id, nama, kolom, nilai }) =>
  `<button type="button" class="jm-lapor-angka" data-koreksi="1" data-ent="${esc(entitas)}" data-eid="${esc(id)}" data-nama="${esc(nama || "")}" data-kolom="${esc(kolom)}" data-nilai="${esc(nilai ?? "")}" title="${esc(t("kor.angka"))}" aria-label="${esc(t("kor.angka_l", { nilai: nilai ?? "" }))}">${ikon("ubah", 14)}</button>`;

export const tombolKoreksi = ({ entitas, id, nama, kolom = "" }) =>
  `<button type="button" class="jm-tbl jm-tbl-kecil jm-koreksi-tbl" data-koreksi="1" data-ent="${esc(entitas)}" data-eid="${esc(id)}" data-nama="${esc(nama || "")}" data-kolom="${esc(kolom)}">${ikon("ubah", 16)}${esc(t(kolom ? "kor.usulkan" : "kor.tombol"))}</button>`;

let dlg = null;
function dialog() {
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.className = "jm-dlg jm-koreksi";
  dlg.setAttribute("aria-labelledby", "korJudul");
  document.body.append(dlg);
  dlg.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=batal]") || e.target === dlg) dlg.close(); });
  dlg.addEventListener("change", (e) => { if (e.target.id === "korKolom") sekarang(); });
  dlg.addEventListener("submit", kirim);
  return dlg;
}
let rec = null, tetap = null;   // tetap = { kolom, nilai } dari angka yang diklik: nilai tampil dipakai apa adanya untuk kolom itu
function sekarang() {
  const k = dlg.querySelector("#korKolom").value, v = tetap && tetap.kolom === k ? tetap.nilai : nilaiKolom(rec, k), el = dlg.querySelector("#korNow");
  el.textContent = v || t("kor.kosong");
}

export async function bukaKoreksi({ entitas, id, nama, kolom, nilai }) {
  const d = dialog();
  const kolomOk = [...new Set([...(KOLOM[entitas] || []), ...(kolom && /^[a-z0-9_]{1,60}$/.test(kolom) ? [kolom] : [])])];
  rec = null; tetap = nilai ? { kolom, nilai: String(nilai) } : null;
  const ds = entitas === "dataset";
  if (ds && (!tetap || !kolomOk.includes(kolom))) return;   // angka dataset selalu datang dari angka yang diklik: tanpa nilai tampil server menolak (422)
  const kolomHtml = () => ds
    ? `<input type="hidden" id="korKolom" value="${esc(kolom)}"><div class="jm-medan"><span class="jm-bantu">${esc(t("kor.f.kolom"))}</span><strong>${esc(nama || kolom)}</strong></div>`
    : `<div class="jm-medan"><label for="korKolom">${esc(t("kor.f.kolom"))}</label><select data-ikon="tabel" class="jm-pilih" id="korKolom">${kolomOk.map((k) => `<option value="${k}"${k === kolom ? " selected" : ""}>${esc(labelKolom(k))}</option>`).join("")}</select></div>`;
  d.innerHTML = `<form class="jm-form" id="korForm" novalidate data-ent="${esc(entitas)}" data-eid="${esc(id)}">
    <h2 id="korJudul">${esc(t(tetap ? "kor.angka" : "kor.judul"))}</h2><p class="jm-bantu">${esc(ds ? t("kor.dataset", { berkas: id }) : nama || id)}</p>
    ${kolomHtml()}
    <div class="jm-medan"><span class="jm-bantu">${esc(t("kor.f.sekarang"))}</span><strong id="korNow">-</strong></div>
    <div class="jm-medan"><label for="korNilai">${esc(t("kor.f.usulan"))}</label><textarea class="jm-isian" id="korNilai" rows="2" maxlength="500" required></textarea></div>
    <div class="jm-medan"><label for="korAlasan">${esc(t("kor.f.alasan"))}</label><textarea class="jm-isian" id="korAlasan" rows="3" maxlength="1000" required></textarea></div>
    <div class="jm-medan"><label for="korSumber">${esc(t("kor.f.sumber"))}</label><input class="jm-isian" id="korSumber" type="url" inputmode="url" autocomplete="off" maxlength="500" placeholder="https://" required></div>
    <div class="jm-medan"><label for="korDok">${esc(t("kor.f.dokumen"))}</label><input class="jm-isian" id="korDok" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" aria-describedby="korDokBantu" required><span class="jm-bantu" id="korDokBantu">${esc(t("kor.f.dokumen_bantu"))}</span></div>
    <div id="korPesan"></div>
    <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama" id="korKirim">${esc(t("kor.kirim"))}</button><button type="button" class="jm-tbl" data-aksi="batal">${esc(t("jm.batal"))}</button></div></form>`;
  if (!d.open) d.showModal();
  if (tetap) sekarang();   // nilai dari angka yang diklik langsung tampil, tanpa menunggu data
  if (ds) return;          // dataset tidak punya rekaman per id di /data/<entitas>.json
  const semua = await muat(entitas);
  rec = (semua.baris || []).find((r) => r.id === id) || null;
  if (d.open) sekarang();
}

// Foto digambar ulang lewat kanvas supaya EXIF dan lokasi GPS tidak ikut terkirim (server juga menolaknya).
async function siapDokumen(file) {
  if (!file.type.startsWith("image/")) return file;
  const bmp = await createImageBitmap(file), skala = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * skala), height: Math.round(bmp.height * skala) });
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("kanvas"))), "image/webp", 0.9));
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + (blob.type === "image/webp" ? ".webp" : ".png"), { type: blob.type });
}

async function kirim(e) {
  e.preventDefault();
  const f = e.target, $ = (i) => f.querySelector("#" + i);
  const salah = (kunci, el) => { $("korPesan").innerHTML = pesanHtml("galat", t(kunci)); el?.focus(); };
  const badan = { entitas: f.dataset.ent, entitas_id: f.dataset.eid, kolom: $("korKolom").value, nilai_usulan: $("korNilai").value.trim(), alasan: $("korAlasan").value.trim(), sumber_url: $("korSumber").value.trim() };
  if (badan.entitas === "dataset") badan.nilai_tampil = String(tetap?.nilai ?? "").trim().slice(0, 500);
  const dok = $("korDok").files[0];
  if (!badan.nilai_usulan) return salah("kor.wajib", $("korNilai"));
  if (!badan.alasan) return salah("kor.wajib", $("korAlasan"));
  if (!/^https:\/\/\S{4,}$/i.test(badan.sumber_url)) return salah("kor.url_salah", $("korSumber"));
  if (!dok) return salah("kor.dok_wajib", $("korDok"));
  const tbl = $("korKirim");
  tbl.disabled = true;
  try {
    const fd = new FormData();
    for (const [k, v] of Object.entries(badan)) fd.set(k, v);
    const berkas = await siapDokumen(dok).catch(() => null);
    if (!berkas) { tbl.disabled = false; return salah("kor.dok_salah", $("korDok")); }
    if (berkas.size > 5 * 1024 * 1024) { tbl.disabled = false; return salah("kor.dok_besar", $("korDok")); }
    fd.set("dokumen", berkas, berkas.name);
    const r = await fetch("/api/koreksi", { method: "POST", credentials: "same-origin", headers: { "x-pb": "1" }, body: fd });
    if (!r.ok) throw Object.assign(new Error("kirim"), { status: r.status, kode: (await r.json().catch(() => ({}))).kode });
    f.innerHTML = `<h2 id="korJudul">${esc(t("kor.terima_kasih"))}</h2>${pesanHtml("ok", t("kor.terkirim"))}<div class="jm-aksi"><a class="jm-tbl" href="/saya#syKoreksi">${esc(t("kor.saya.lihat"))}</a><button type="button" class="jm-tbl jm-tbl-utama" data-aksi="batal">${esc(t("jm.tutup"))}</button></div>`;
  } catch (err) {
    tbl.disabled = false;
    $("korPesan").innerHTML = pesanHtml("galat", err.kode === "fitur_belum_aktif" ? t("adm.belum_aktif") : err.status === 429 ? t("kor.laju") : err.status === 415 ? t("kor.dok_salah") : err.status === 413 ? t("kor.dok_besar") : err.status === 422 ? t("kor.ditolak_isi") : galatTeks(err.kode || "umum"));
  }
}

/** Catatan "Dikoreksi" di profil dan regulasi: koreksi disetujui (kolom, nilai benar, sumber, tanggal). Kosong atau gagal = tidak tampil. */
export async function catatanDikoreksi(entitas, id, wadah) {
  if (!wadah) return;
  let baris;
  try { ({ baris } = await api(`/api/koreksi/terbit/${entitas}/${encodeURIComponent(id)}`)); } catch { return; }
  if (!baris?.length) return;
  const el = document.createElement("section");
  el.className = "jm-koreksi-terbit";
  el.innerHTML = `<h3>${ikon("centang", 16)} ${esc(t("kor.terbit.judul"))}</h3><ul>${baris.map((b) => `<li><b>${esc(labelKolom(b.kolom))}</b>: ${esc(b.nilai)} <small>${esc(tanggal(tanggalDariUnix(b.tanggal)))}</small>${/^https:\/\//.test(b.sumber_url || "") ? ` <a href="${esc(b.sumber_url)}" target="_blank" rel="noopener noreferrer">${esc(t("kor.c.sumber"))}</a>` : ""}</li>`).join("")}</ul>`;
  wadah.append(el);
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-koreksi]");
  if (b) bukaKoreksi({ entitas: b.dataset.ent, id: b.dataset.eid, nama: b.dataset.nama, kolom: b.dataset.kolom, nilai: b.dataset.nilai });
});
