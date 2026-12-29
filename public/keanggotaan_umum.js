/* Pembantu bersama layar keanggotaan untuk anggota (SURAT-ANGGOTA-UNIT.md §4): kartu mitra dan manfaat, tagihan iuran dengan unggah bukti,
   status hak suara, dan angka resmi anggota. Dipakai /manfaat, /kta, /calon-pengurus, dan tab admin. Hak ditegakkan server. */
import { t, angka, ada, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml, galatTeks, pesanHtml, rupiah } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";

export const JENIS_MANFAAT = ["semua", "individu", "utama", "perusahaan", "organisasi", "koperasi"];
export const LINGKUP = ["pusat", "wilayah", "muda", "institute", "komite"];
export const PIL_CP = { diajukan: "jm-pil-warn", ditinjau: "", diterima: "jm-pil-ok", masuk_sk: "jm-pil-ok", ditolak: "jm-pil-bad", ditarik: "jm-pil-mati" };
export const label = (awalan, v) => (ada(awalan + v) ? t(awalan + v) : v || "");
export const belumAktifHtml = () => `<div class="jm-kosong" role="status">${ikon("kunci", 32)}<p><strong>${esc(t("kgu.belum_aktif"))}</strong></p><p class="jm-bantu">${esc(t("kgu.belum_aktif_d"))}</p></div>`;
/** Keadaan galat satu bagian: fitur belum aktif tampil tenang, selain itu galat dengan tombol ulang. */
export const keadaanHtml = (kode) => (kode === "fitur_belum_aktif" ? belumAktifHtml() : galatHtml(kode || "umum"));
/** Tombol berikon. data = { nama: nilai } menjadi atribut data-nama="nilai". */
export const tombolHtml = (data, ik, kunci, kelas = "jm-tbl-kecil") => `<button type="button" class="jm-tbl ${esc(kelas)}"${Object.entries(data).map(([n, v]) => ` data-${esc(n)}="${esc(v)}"`).join("")}>${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;
/** Tombol aksi di baris tabel: ikon saja, labelnya tetap terbaca pembaca layar dan tampil sebagai keterangan saat disorot. */
export const aksiHtml = (data, ik, kunci, kelas = "") => `<button type="button" class="jm-tbl jm-tbl-kecil kg-ikon ${esc(kelas)}" title="${esc(t(kunci))}"${Object.entries(data).map(([n, v]) => ` data-${esc(n)}="${esc(v)}"`).join("")}>${ikon(ik, 18)}<span class="sr">${esc(t(kunci))}</span></button>`;
const aman = (u) => (/^https:\/\//i.test(u || "") ? u : "");

/** Kirim berkas apa adanya (badan mentah). Melempar { kode }. */
export async function kirimBerkas(url, berkas, metode = "PUT") {
  const r = await fetch(url, { method: metode, credentials: "same-origin", headers: { "x-pb": "1", "content-type": berkas.type || "application/octet-stream" }, body: berkas }).catch(() => null);
  if (r?.ok) return;
  const d = r ? await r.json().catch(() => null) : null;
  throw { kode: !r ? "jaringan" : typeof d?.kode === "string" ? d.kode : r.status === 413 ? "terlalu-besar" : "umum" };
}

/** Angka resmi anggota (P-10): null bila belum ditayangkan atau gagal dimuat. Halaman lain tidak boleh menulis jumlah anggota sendiri. */
export const angkaResmi = () => api("/api/anggota-angka").then((d) => d.angka).catch(() => null);

/* ---------- kartu mitra dan manfaat ---------- */
const masaHtml = (r) => (r.selesai ? `<p class="jm-bantu">${esc(t("kgu.mitra.sampai", { tanggal: tanggal(r.selesai, { gaya: "panjang" }) }))}</p>` : "");
const barisHtml = (kunci, v) => (v ? `<p><b>${esc(t(kunci))}</b> ${esc(v)}</p>` : "");
export const mitraKartuHtml = (r) => `<li><div class="kg-mitra-kepala">${r.ada_logo ? `<img class="kg-logo" src="/api/manfaat/${Number(r.id)}/logo" alt="" width="56" height="56" loading="lazy" decoding="async">` : ""}<div class="kg-sel"><h3>${esc(r.judul)}</h3>${r.nama ? `<small>${esc(r.nama)}</small>` : ""}</div></div>
  <p class="kg-pils">${r.potongan ? `<span class="kg-potongan">${esc(r.potongan)}</span>` : ""}<span class="jm-pil">${esc(t("kgu.jenis." + r.jenis))}</span></p>
  ${r.isi ? `<p>${esc(r.isi)}</p>` : ""}${barisHtml("kgu.mitra.syarat", r.syarat)}${barisHtml("kgu.mitra.cara", r.cara_pakai)}${masaHtml(r)}
  ${aman(r.situs) ? `<div class="jm-aksi"><a class="jm-tbl jm-tbl-kecil" href="${esc(aman(r.situs))}" target="_blank" rel="noopener noreferrer">${ikon("tautan", 16)}<span>${esc(t("kgu.mitra.situs"))}</span></a></div>` : ""}</li>`;
export const mitraDaftarHtml = (baris) => `<ul class="kg-mitra">${baris.map((r) => mitraKartuHtml(r)).join("")}</ul>`;

/* ---------- tagihan iuran dan hak suara milik sendiri ---------- */
const PIL = { terbuka: "jm-pil-warn", menunggu: "", lunas: "jm-pil-ok", dibatalkan: "jm-pil-bad" };
const MAKS_BUKTI = 3 * 1024 * 1024, TIPE_BUKTI = "image/jpeg,image/png,image/webp,application/pdf";
const tagihanHtml = (r) => `<li><div class="kg-bar"><span class="kg-sel"><b>${esc(t("kgu.tg.tahun", { tahun: r.tahun }))}</b><small>${esc(r.nomor)}, ${esc(label("itg.kat.", r.kategori))}</small></span><span class="jm-pil ${PIL[r.status] ?? ""}">${esc(t("itg.s." + r.status))}</span></div>
  <dl class="kg-dl"><div><dt>${esc(t("itg.k.nominal"))}</dt><dd>${esc(rupiah(r.nominal))}</dd></div><div><dt>${esc(t("itg.k.jatuh_tempo"))}</dt><dd>${r.jatuh_tempo ? esc(tanggal(r.jatuh_tempo, { gaya: "panjang" })) : "-"}</dd></div>${r.dibayar_pada ? `<div><dt>${esc(t("itg.f.dibayar"))}</dt><dd>${esc(tanggal(r.dibayar_pada, { gaya: "panjang" }))}</dd></div>` : ""}</dl>
  ${r.status === "dibatalkan" ? "" : `<div class="jm-aksi">${tombolHtml({ cetak: Number(r.id) }, "pdf", r.status === "lunas" ? "tc.b_kuitansi" : "tc.b_surat")}</div>`}
  ${r.catatan ? `<p class="jm-bantu">${esc(r.catatan)}</p>` : ""}${r.status === "menunggu" ? `<p class="jm-bantu">${esc(t("kgu.tg.menunggu"))}</p>` : ""}
  ${["terbuka", "menunggu"].includes(r.status) ? `<div class="jm-aksi">${salinHtml(r.nominal, "kgu.tg.salin_jumlah")}${salinHtml(r.nomor, "kgu.tg.salin_nomor")}<label class="jm-tbl jm-tbl-kecil${r.status === "terbuka" ? " jm-tbl-utama" : ""}">${ikon("unggah", 16)}<span>${esc(t(r.ada_bukti ? "kgu.tg.ganti_bukti" : "kgu.tg.unggah_bukti"))}</span><input class="sr" type="file" accept="${TIPE_BUKTI}" data-bukti="${Number(r.id)}"></label>${r.ada_bukti ? `<a class="jm-tbl jm-tbl-kecil" href="/api/iuran-tagihan/${Number(r.id)}/bukti" download>${ikon("unduh", 16)}<span>${esc(t("kgu.tg.lihat_bukti"))}</span></a>` : ""}</div><div data-bukti-st="${Number(r.id)}" aria-live="polite"></div>` : ""}</li>`;
const suaraHtml = (d) => (d.berhak === null ? "" : `<p class="kg-status">${ikon("survei", 20)}<span class="jm-pil ${d.berhak ? "jm-pil-ok" : d.mode === "tegakkan" ? "jm-pil-bad" : "jm-pil-warn"}">${esc(t(d.berhak ? "kgu.hs.berhak" : d.mode === "tegakkan" ? "kgu.hs.tidak" : "kgu.hs.catatan"))}</span></p><p>${esc(t(d.berhak ? "kgu.hs.berhak_d" : d.mode === "tegakkan" ? "kgu.hs.tidak_d" : "kgu.hs.catatan_d"))}</p>`);
const teguranHtml = (g) => (g.length ? `<p class="jm-bantu">${esc(g.map((x) => t("kgu.tg.teguran", { n: angka(x.ke), tahun: x.tahun, tanggal: tanggal(x.tanggal), cara: x.cara })).join(" "))}</p>` : "");

const salinHtml = (teks, kunci) => tombolHtml({ salin: teks }, "salin", kunci);
/** Rekening tujuan di atas tagihan yang belum lunas; belum diisi = hubungi sekretariat. */
const rekeningHtml = (r) => (r ? `<dl class="kg-dl"><div><dt>${esc(t("kgu.rek.bank"))}</dt><dd>${esc(r.bank || "-")}</dd></div><div><dt>${esc(t("kgu.rek.nomor"))}</dt><dd>${esc(r.nomor)}</dd></div><div><dt>${esc(t("kgu.rek.nama"))}</dt><dd>${esc(r.nama || "-")}</dd></div></dl>
  ${r.catatan ? `<p class="jm-bantu">${esc(r.catatan)}</p>` : ""}<div class="jm-aksi">${salinHtml(r.nomor, "kgu.rek.salin")}</div>` : pesanHtml("info", t("kgu.rek.kosong")));

/** Bagian tagihan dan hak suara di halaman anggota. Tidak tampil sama sekali bagi akun yang bukan anggota dan tanpa tagihan. */
export function pasangTagihan(el) {
  let d;
  async function muat() {
    try { d = await api("/api/iuran-tagihan"); } catch (e) { el.innerHTML = e.kode === "fitur_belum_aktif" ? "" : exHtml({ ikon: "transaksi", topik: t("kgu.ey"), judulHtml: esc(t("kgu.tg.j")), isiHtml: galatHtml(e.kode || "umum") }); return; }
    if (!d.anggota && !d.tagihan.length) { el.innerHTML = ""; return; }
    nanti(() => {
      el.innerHTML = exHtml({ id: "tagihan", ikon: "transaksi", topik: t("kgu.ey"), judulHtml: esc(t("kgu.tg.j")), subHtml: esc(t("kgu.tg.d")),
        isiHtml: d.tagihan.length ? `${d.tagihan.some((r) => ["terbuka", "menunggu"].includes(r.status)) ? rekeningHtml(d.rekening) : ""}<ul class="kg-tautan">${d.tagihan.map((r) => tagihanHtml(r)).join("")}</ul>${teguranHtml(d.teguran)}` : `<p class="jm-bantu">${esc(t("kgu.tg.kosong"))}</p>` })
        + (d.berhak === null ? "" : exHtml({ id: "hak-suara", ikon: "survei", topik: t("kgu.ey"), judulHtml: esc(t("kgu.hs.j")), isiHtml: suaraHtml(d) }));
    });
  }
  el.addEventListener("change", async (e) => {
    const inp = e.target.closest("[data-bukti]");
    if (!inp || !inp.files[0]) return;
    const f = inp.files[0], st = el.querySelector(`[data-bukti-st="${inp.dataset.bukti}"]`);
    if (f.size > MAKS_BUKTI || !TIPE_BUKTI.split(",").includes(f.type)) { st.innerHTML = pesanHtml("galat", t("kgu.tg.bukti_salah")); inp.value = ""; return; }
    st.innerHTML = `<p class="kg-kemajuan" role="status">${esc(t("kgu.tg.mengunggah"))}</p>`;
    try { await kirimBerkas(`/api/iuran-tagihan/${Number(inp.dataset.bukti)}/bukti`, f); await muat(); }
    catch (x) { st.innerHTML = pesanHtml("galat", x.kode === "masukan_salah" ? t("kgu.tg.bukti_salah") : galatTeks(x.kode || "jaringan")); inp.value = ""; }
  });
  el.addEventListener("click", async (e) => {
    if (e.target.closest('[data-aksi="ulang"]')) { el.innerHTML = hantuHtml(2); muat(); return; }
    const c = e.target.closest("[data-cetak]");
    if (c) return void import("/tagihan_cetak.js").then((m) => m.cetakTagihan(d.tagihan.find((r) => r.id === Number(c.dataset.cetak)), d.rekening));
    const s = e.target.closest("[data-salin]");
    if (!s) return;
    let ok = true;
    try { await navigator.clipboard.writeText(s.dataset.salin); } catch { ok = false; }
    s.lastElementChild.setAttribute("role", "status"); s.lastElementChild.textContent = ok ? t("kgu.tersalin") : s.dataset.salin;
  });
  muat();
}

/** Mitra diskon ringkas di /kta: paling banyak enam kartu, sisanya lewat /manfaat. Kosong atau fitur belum aktif: tidak tampil. */
export async function pasangMitra(el, jenis) {
  let baris;
  try { baris = (await api("/api/manfaat")).baris; } catch (e) { el.innerHTML = ""; return; }
  const cocok = baris.filter((r) => r.jenis === "semua" || !jenis || r.jenis === jenis);
  el.innerHTML = cocok.length ? exHtml({ id: "mitra", ikon: "tag", topik: t("kgu.ey"), judulHtml: esc(t("kgu.mitra.j")), subHtml: esc(t("kgu.mitra.d")),
    aksiHtml: `<a class="jm-tbl jm-tbl-kecil" href="/manfaat">${ikon("daftar", 16)}<span>${esc(t("kgu.mitra.semua", { n: angka(cocok.length) }))}</span></a>`, isiHtml: mitraDaftarHtml(cocok.slice(0, 6)) }) : "";
}
