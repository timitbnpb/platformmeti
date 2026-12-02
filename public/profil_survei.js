/* /profil-saya: survei anggota tahunan (kontrak LAPORAN-BACKEND gelombang 4, "Sisa audit" butir 69). Dimuat malas oleh profil-saya.js.
   Satu jawaban per akun per tahun (tahun dari server, WIB); mengisi lagi = mengubah jawaban tahun itu. Tanpa teks bebas.
   DAFTAR PERTANYAAN MASIH DRAF: butirnya ditulis worker tanpa dokumen sumber dan menunggu persetujuan pemilik (pertanyaan terbuka 3), jadi layar melabelinya.
   Pilihan tiap butir datang dari server (d.pilihan); layar hanya memberi label. Kode yang belum punya label tampil apa adanya. */
import { t, ada, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, galatTeks, pesanHtml } from "/inti/umum.js";

const $ = (id) => document.getElementById(id);
const MAKS = 3;
const AWAL = { tantangan: "svt.tt.", manfaat: "svt.mf.", prioritas: "bid.n." };   // prioritas = kode bidang METI yang sudah ada di kamus
const lab = (butir, k) => (ada(AWAL[butir] + k) ? t(AWAL[butir] + k) : k);
let C = null, D = null;   // C = { dlg, buka, pesan, segar } dari profil-saya.js; D = jawaban GET /api/survei-tahunan (null = fitur belum aktif atau gagal dimuat)

export async function muatSurvei() { try { D = await api("/api/survei-tahunan"); } catch { D = null; } }

const drafHtml = () => `<p class="pf-bantu sv-draf"><span class="jm-pil jm-pil-warn">${esc(t("svt.draf"))}</span><span>${esc(t("svt.draf_ket"))}</span></p>`;

/** Isi kartu di kolom samping; "" bila survei belum aktif di server (kartu tidak digambar). */
export function kartuIsiHtml() {
  if (!D) return "";
  const j = D.jawaban, th = { th: D.tahun };
  const atasHtml = () => (j
    ? `<p class="ps-kta">${ikon("centang", 18)}<span>${esc(t("svt.sudah", { ...th, tgl: tanggal(tanggalDariUnix(j.diubah)) }))}</span></p><p class="pf-bantu">${esc(t("svt.sudah_ket", th))}</p>`
    : `<p class="pf-bantu">${esc(t("svt.ajak"))}</p>`);
  return `<div class="sv-kartu">${atasHtml()}<button type="button" class="jm-tbl${j ? "" : " jm-tbl-utama"}" data-aksi="survei">${ikon(j ? "ubah" : "survei", 18)}<span>${esc(t(j ? "svt.ubah" : "svt.isi", th))}</span></button>${drafHtml()}</div>`;
}

/* satu pilihan = input asli (radio atau checkbox) + pil; papan ketik dan pembaca layar memakai perilaku bawaan */
const pilHtml = (tipe, nama, nilai, teks, terpilih) => `<label class="sv-o"><input type="${esc(tipe)}" name="${esc(nama)}" value="${esc(nilai)}"${terpilih ? " checked" : ""}><span>${esc(teks)}</span></label>`;
const skalaHtml = (nama, dari, sampai, kini, kiri, kanan) => `<fieldset class="sv-f" id="svF-${esc(nama)}"><legend>${esc(t("svt.q." + nama))}</legend>
  <div class="sv-skala">${[...Array(sampai - dari + 1).keys()].map((i) => pilHtml("radio", nama, dari + i, String(dari + i), kini === dari + i)).join("")}</div>
  <p class="sv-ujung"><span>${esc(t(kiri, { n: dari }))}</span><span>${esc(t(kanan, { n: sampai }))}</span></p></fieldset>`;
const banyakHtml = (nama, kini = []) => `<fieldset class="sv-f" id="svF-${esc(nama)}"><legend>${esc(t("svt.q." + nama))}</legend><p class="pf-bantu">${esc(t("svt.pilih3"))}</p>
  <div class="sv-banyak">${(D.pilihan[nama] || []).map((k) => pilHtml("checkbox", nama, k, lab(nama, k), kini.includes(k))).join("")}</div></fieldset>`;

export function bukaSurvei() {
  if (!D) return;
  const j = D.jawaban || {};
  C.buka({ judul: t("svt.judul_th", { th: D.tahun }), ik: "survei", form: "survei", simpanKunci: D.jawaban ? "svt.simpan_ubah" : "svt.kirim", isi: `${drafHtml()}<p class="pf-bantu">${esc(t("svt.privasi"))}</p>
    ${skalaHtml("kepuasan", 1, 5, j.kepuasan, "svt.kp.kiri", "svt.kp.kanan")}
    ${skalaHtml("rekomendasi", 0, 10, j.rekomendasi, "svt.rk.kiri", "svt.rk.kanan")}
    <div class="jm-medan" id="svF-tantangan"><label for="svTantangan">${esc(t("svt.q.tantangan"))}</label><select class="jm-pilih" id="svTantangan" data-ikon="peringatan"><option value="">${esc(t("svt.pilih1"))}</option>${(D.pilihan.tantangan || []).map((k) => `<option value="${esc(k)}"${j.tantangan === k ? " selected" : ""}>${esc(lab("tantangan", k))}</option>`).join("")}</select></div>
    ${banyakHtml("manfaat", j.manfaat)}${banyakHtml("prioritas", j.prioritas)}` });
  for (const n of ["manfaat", "prioritas"]) batasi(n);
}
const terpilih = (nama) => [...C.dlg.querySelectorAll(`input[name="${nama}"]:checked`)].map((x) => x.value);
/* paling banyak tiga: pilihan lain dikunci begitu tiga terpilih, dan terbuka lagi saat satu dilepas */
function batasi(nama) {
  const penuh = terpilih(nama).length >= MAKS;
  for (const x of C.dlg.querySelectorAll(`input[name="${nama}"]`)) x.disabled = penuh && !x.checked;
}
async function kirim() {
  const kep = terpilih("kepuasan")[0], rek = terpilih("rekomendasi")[0];
  const badan = { kepuasan: Number(kep), rekomendasi: Number(rek), tantangan: $("svTantangan").value, manfaat: terpilih("manfaat"), prioritas: terpilih("prioritas") };
  const kurang = [["kepuasan", kep === undefined], ["rekomendasi", rek === undefined], ["tantangan", !badan.tantangan], ["manfaat", !badan.manfaat.length], ["prioritas", !badan.prioritas.length]].filter((x) => x[1]).map((x) => x[0]);
  const pesanEl = $("psDlgPesan");
  if (kurang.length) {
    pesanEl.innerHTML = pesanHtml("galat", t("svt.g.kurang", { daftar: kurang.map((k) => t("svt.n." + k)).join(", ") }));
    const f = $("svF-" + kurang[0]); f.scrollIntoView({ block: "center" }); f.querySelector("input:not(:disabled), select, button")?.focus();
    return;
  }
  const btn = C.dlg.querySelector("[type=submit]");
  btn.disabled = true; btn.setAttribute("aria-busy", "true");
  try {
    const baru = !D.jawaban;
    await api("/api/survei-tahunan", { metode: "POST", badan });
    await muatSurvei();
    C.dlg.close(); C.segar(); C.pesan("ok", t(baru ? "svt.terkirim" : "svt.terubah"));
  } catch (e) { btn.disabled = false; btn.removeAttribute("aria-busy"); pesanEl.innerHTML = pesanHtml("galat", galatTeks(e.kode || "umum")); }
}
export function pasangSurvei(c) {
  if (C) return;
  C = c;
  C.dlg.addEventListener("submit", (e) => { if (e.target.dataset.form === "survei") { e.preventDefault(); kirim(); } });
  C.dlg.addEventListener("change", (e) => {
    if (!e.target.closest("[data-form=survei]")) return;
    $("psDlgPesan")?.replaceChildren();   // pesan "belum dijawab" tidak menggantung sesudah orang mulai menjawab
    if (e.target.type === "checkbox") batasi(e.target.name);
  });
}
