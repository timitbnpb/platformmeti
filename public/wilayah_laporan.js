/* Admin METI Wilayah, tab Laporan dan data (RUANG-ACARA-WILAYAH.md R-11 sampai R-13; butir 56): laporan kegiatan dengan foto berizin tayang,
   pengurus dan masa jabatan 3 tahun, angka daerah bersumber, dokumen PDF, dan isu daerah. Semua tampil di /meti-wilayah/<kode>.
   Server: /api/meti-wilayah/<kode>/*; provinsi dan hak dibaca server dari akun. Tidak ada kolom kontak orang.
   Foto digambar ulang di peramban (paling lebar 1600 px) supaya data lokasi dan kamera di dalam berkas tidak ikut terunggah.
   INP: pilihan jenis dan nomor halaman berubah seketika; daftar menyusul lewat nanti() dan tabel(). */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, pesanHtml, galatTeks, GalatApi } from "/inti/umum.js";
import { unggahHtml } from "/inti/unggah.js";
import { jendelaBorang } from "/inti/borang.js";
import { tabel, muatTeks } from "/info_kerangka.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { tombolDrafHtml } from "/berita_draf.js";

const JENIS = ["laporan", "pengurus", "angka", "dokumen", "isu"], IKON = { laporan: "kalender", pengurus: "orang", angka: "grafik", dokumen: "unduh", isu: "diskusi" };
const DOK = ["program", "notulen", "laporan", "lainnya"], TAHAP = ["usulan", "audiensi", "dijawab", "selesai"];
const MAKS_FOTO = 2 * 1024 * 1024, MAKS_PDF = 5 * 1024 * 1024;
const tgl = (s) => (s ? tanggal(s, { gaya: "panjang" }) : "-");
const pil = (kelas, teks) => `<span class="jm-pil${kelas ? " " + esc(kelas) : ""}">${esc(teks)}</span>`;
const tbl = (aksi, id, ik, kunci, kelas = "") => `<button type="button" class="jm-tbl jm-tbl-kecil${kelas ? " " + esc(kelas) : ""}" data-wlp="${esc(aksi)}" data-id="${Number(id)}">${ikon(ik, 14)}<span>${esc(t(kunci))}</span></button>`;
const aksiHtml = (isi) => '<span class="wlp-aksi">' + isi + "</span>";
const PIL_ST = { menunggu: "jm-pil-warn", disetujui: "jm-pil-ok", tayang: "jm-pil-ok", ditolak: "jm-pil-bad", ditarik: "jm-pil-bad" };

/* Foto: digambar ulang ke JPEG tanpa metadata. Mengembalikan Blob paling besar 2 MB, atau melempar galat berteks. */
async function fotoBersih(f) {
  let bmp;
  try { bmp = await createImageBitmap(f); } catch { throw Object.assign(new Error("gambar"), { teks: t("wlp.g.foto_rusak") }); }
  const skala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * skala); c.height = Math.round(bmp.height * skala);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
  if (!b || b.size > MAKS_FOTO) throw Object.assign(new Error("besar"), { teks: t("wlp.g.foto_besar") });
  return b;
}
async function kirimBiner(url, badan, tipe) {
  const r = await fetch(url, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": tipe }, body: badan });
  if (r.ok) return r.json();
  const j = await r.json().catch(() => ({}));
  throw new GalatApi(j.kode || "umum", r.status);
}
const berkasDari = (form) => form.querySelector("input[type=file]").files[0] || null;
const wajibBerkas = (f) => { if (!f) throw Object.assign(new Error("berkas"), { teks: t("wlp.g.berkas_wajib") }); return f; };

/* ---------- medan formulir (jendelaBorang) ---------- */
const M = {
  laporan: () => [
    { nama: "judul", label: "wlp.f.judul", jenis: "teks", wajib: true, min: 3, maks: 200, penuh: true },
    { nama: "tanggal", label: "wlp.f.tanggal", jenis: "tanggal", wajib: true },
    { nama: "tempat", label: "wlp.f.tempat", jenis: "teks", wajib: true, min: 2, maks: 160 },
    { nama: "ringkasan", label: "wlp.f.ringkasan", jenis: "panjang", wajib: true, min: 10, maks: 2000, bantu: "wlp.f.ringkasan_b" },
    { nama: "hasil", label: "wlp.f.hasil", jenis: "panjang", maks: 2000 },
    { nama: "hadir", label: "wlp.f.hadir", jenis: "angka", min: 0, maks: 100000, bulat: true },
    { nama: "tindak_lanjut", label: "wlp.f.tindak", jenis: "panjang", maks: 1000 },
  ],
  pengurus: (r = {}) => [
    { nama: "nama", label: "wlp.f.nama", jenis: "teks", wajib: true, min: 2, maks: 120, nilai: r.nama },
    { nama: "jabatan", label: "wlp.f.jabatan", jenis: "teks", wajib: true, min: 2, maks: 120, nilai: r.jabatan },
    { nama: "bidang", label: "wlp.f.bidang", jenis: "teks", maks: 120, nilai: r.bidang, penuh: true },
    { nama: "mulai", label: "wlp.f.mulai", jenis: "tanggal", wajib: true, nilai: r.mulai },
    { nama: "selesai", label: "wlp.f.selesai", jenis: "tanggal", nilai: r.selesai, bantu: "wlp.f.selesai_b" },
  ],
  angka: () => [
    { nama: "nama", label: "wlp.f.angka", jenis: "teks", wajib: true, min: 2, maks: 160, penuh: true, bantu: "wlp.f.angka_b" },
    { nama: "nilai", label: "wlp.f.nilai", jenis: "angka", wajib: true },
    { nama: "satuan", label: "wlp.f.satuan", jenis: "teks", wajib: true, maks: 40 },
    { nama: "tahun", label: "wlp.f.tahun", jenis: "angka", wajib: true, min: 2000, maks: 2100, bulat: true },
    { nama: "sumber_url", label: "wlp.f.sumber", jenis: "tautan", wajib: true, maks: 600, penuh: true, bantu: "wlp.f.sumber_b" },
  ],
  dokumen: (pusat) => [
    { nama: "jenis", label: "wlp.f.jenis_dok", jenis: "pilih", wajib: true, opsi: [...(pusat ? ["sk"] : []), ...DOK].map((k) => [k, t("mwl.dok." + k)]), nilai: "notulen" },
    { nama: "judul", label: "wlp.f.judul_dok", jenis: "teks", wajib: true, min: 3, maks: 200 },
    { nama: "tanggal", label: "wlp.f.tanggal_dok", jenis: "tanggal" },
  ],
  isu: (r = {}) => [
    { nama: "judul", label: "wlp.f.isu", jenis: "teks", wajib: true, min: 3, maks: 200, penuh: true, nilai: r.judul },
    { nama: "uraian", label: "wlp.f.uraian", jenis: "panjang", wajib: true, min: 10, maks: 2000, nilai: r.uraian },
    { nama: "pihak", label: "wlp.f.pihak", jenis: "teks", maks: 160, nilai: r.pihak, bantu: "wlp.f.pihak_b" },
    { nama: "tanggal", label: "wlp.f.tanggal_isu", jenis: "tanggal", wajib: true, nilai: r.tanggal },
    { nama: "tahap", label: "wlp.f.tahap", jenis: "pilih", wajib: true, opsi: TAHAP.map((k) => [k, t("mwl.isu.t." + k)]), nilai: r.tahap ?? "usulan" },
    { nama: "tgl_audiensi", label: "wlp.f.tgl_audiensi", jenis: "tanggal", nilai: r.tgl_audiensi },
    { nama: "jawaban", label: "wlp.f.jawaban", jenis: "panjang", maks: 2000, nilai: r.jawaban, bantu: "wlp.f.jawaban_b" },
    { nama: "hasil", label: "wlp.f.hasil_isu", jenis: "panjang", maks: 2000, nilai: r.hasil, bantu: "wlp.f.hasil_b" },
  ],
};
const ALASAN = [{ nama: "alasan", label: "wlp.f.alasan", jenis: "panjang", wajib: true, min: 3, maks: 500 }];
const tanpaKosong = (d) => Object.fromEntries(Object.entries(d).filter(([, v]) => v !== null));

/** P = wadah panel; W = { kode, nama }. */
export function panelLaporan(P, W) {
  const S = { jenis: "laporan", data: null }, D = `/api/meti-wilayah/${encodeURIComponent(W.kode)}`;
  P.innerHTML = `${kepalaTab("kalender", "wa.ey", "wlp.j", "wlp.d")}
    <div class="jm-seg wlp-seg" role="group" aria-label="${esc(t("wlp.jenis"))}">${JENIS.map((k) => `<button type="button" data-wlj="${esc(k)}" aria-pressed="${k === S.jenis ? "true" : "false"}">${ikon(IKON[k], 16)}<span>${esc(t("wlp.j." + k))}</span></button>`).join("")}</div>
    <div class="jm-bar wlp-bar"><p class="jm-bantu" id="wlpCara"></p><button type="button" class="jm-tbl jm-tbl-utama" data-wlp="tambah">${ikon("tambah", 16)}<span id="wlpTambah"></span></button></div>
    <div id="wlpPesan" aria-live="polite"></div><div id="wlpIsi" aria-live="polite">${hantuHtml(4)}</div>
    <p class="jm-bantu"><a href="/meti-wilayah/${esc(W.kode)}">${esc(t("wlp.lihat", { nama: W.nama }))}</a></p>`;
  // kolom Aksi tidak diurutkan: tombol urutnya dimatikan tiap tabel digambar ulang
  new MutationObserver(() => { for (const u of P.querySelectorAll("#wlpIsi th:last-child .jm-urut:not(:disabled)")) u.disabled = true; }).observe(P.querySelector("#wlpIsi"), { childList: true, subtree: true });
  const el = P.querySelector("#wlpIsi"), pesan = (jenis, teks) => { P.querySelector("#wlpPesan").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
  const cari = (id) => S.data[S.jenis === "pengurus" ? "pengurus" : S.jenis].find((x) => x.id === Number(id));

  const KOLOM = {
    laporan: () => [
      { k: "judul", label: t("wlp.f.judul"), v: (r) => r.judul, f: (r) => `<b>${esc(r.judul)}</b><small class="mw-sub">${esc(r.tempat)}</small>` },
      { k: "tanggal", label: t("wlp.f.tanggal"), v: (r) => r.tanggal, f: (r) => esc(tgl(r.tanggal)) },
      { k: "berkas", label: t("wlp.k.berkas"), num: true, v: (r) => r.berkas.length, f: (r) => esc(t("wlp.n_berkas", { foto: angka(r.berkas.filter((b) => b.jenis === "foto").length), dok: angka(r.berkas.filter((b) => b.jenis === "dokumen").length) })) },
      { k: "status", label: t("mw.status"), tengah: true, v: (r) => r.status, f: (r) => pil(PIL_ST[r.status], t("wlp.st." + r.status)) + (r.alasan ? `<small class="mw-sub">${esc(r.alasan)}</small>` : "") },
      { k: "aksi", label: t("wlp.k.aksi"), v: () => 0, f: (r) => aksiHtml((["menunggu", "disetujui"].includes(r.status) ? tbl("foto", r.id, "kamera", "wlp.a.foto") + tbl("pdf", r.id, "pdf", "wlp.a.pdf") : "")
        + (r.status === "menunggu" && !r.milik_saya ? tbl("setuju", r.id, "centang", "wlp.a.setuju", "jm-tbl-utama") + tbl("tolak", r.id, "silang", "wlp.a.tolak", "jm-tbl-bahaya") : "") + (r.status === "disetujui" ? tbl("tarik", r.id, "blokir", "wlp.a.tarik") + (S.data.boleh.pusat ? tombolDrafHtml("wilayah_laporan", r.id) : "") : "")) || "-" },
    ],
    pengurus: () => [
      { k: "nama", label: t("wlp.f.nama"), v: (r) => r.nama, f: (r) => `<b>${esc(r.nama)}</b>` },
      { k: "jabatan", label: t("wlp.f.jabatan"), v: (r) => r.jabatan, f: (r) => esc(r.jabatan) + (r.bidang ? `<small class="mw-sub">${esc(r.bidang)}</small>` : "") },
      { k: "selesai", label: t("wlp.k.masa"), v: (r) => r.selesai, f: (r) => `${esc(tgl(r.mulai))} ${esc(t("mwl.sampai"))} ${esc(tgl(r.selesai))}${r.berakhir ? " " + pil("jm-pil-bad", t("mwl.masa_habis")) : r.segera_berakhir ? " " + pil("jm-pil-warn", t("mwl.masa_segera")) : ""}` },
      { k: "tampil", label: t("mw.status"), tengah: true, v: (r) => r.tampil, f: (r) => pil(r.tampil ? "jm-pil-ok" : "", t(r.tampil ? "wlp.st.tayang" : "wlp.st.sembunyi")) },
      { k: "aksi", label: t("wlp.k.aksi"), v: () => 0, f: (r) => aksiHtml(tbl("ubah", r.id, "ubah", "wlp.a.ubah") + tbl("tampil", r.id, r.tampil ? "blokir" : "centang", r.tampil ? "wlp.a.sembunyi" : "wlp.a.tampil")) },
    ],
    angka: () => [
      { k: "nama", label: t("wlp.f.angka"), v: (r) => r.nama, f: (r) => `<b>${esc(r.nama)}</b>` },
      { k: "nilai", label: t("wlp.f.nilai"), num: true, v: (r) => r.nilai, f: (r) => `${esc(angka(r.nilai, { desimal: Number.isInteger(r.nilai) ? 0 : 2 }))} ${esc(r.satuan)}` },
      { k: "tahun", label: t("wlp.f.tahun"), tengah: true, v: (r) => r.tahun, f: (r) => esc(String(r.tahun)) },
      { k: "sumber", label: t("wlp.f.sumber"), v: (r) => r.sumber_url, f: (r) => (/^https:\/\//.test(r.sumber_url) ? `<a href="${esc(r.sumber_url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(r.sumber_url).hostname)}</a>` : "-") },
      { k: "status", label: t("mw.status"), tengah: true, v: (r) => r.status, f: (r) => pil(PIL_ST[r.status], t("wlp.st." + r.status)) },
      { k: "aksi", label: t("wlp.k.aksi"), v: () => 0, f: (r) => (r.status === "tayang" ? aksiHtml(tbl("tarik", r.id, "blokir", "wlp.a.tarik")) : "-") },
    ],
    dokumen: () => [
      { k: "judul", label: t("wlp.f.judul_dok"), v: (r) => r.judul, f: (r) => (r.ada_berkas ? `<a href="/api/meti-wilayah/arsip/${Number(r.id)}"><b>${esc(r.judul)}</b></a>` : `<b>${esc(r.judul)}</b><small class="mw-sub">${esc(t("mwl.berkas_belum"))}</small>`) },
      { k: "jenis", label: t("wlp.f.jenis_dok"), tengah: true, v: (r) => t("mwl.dok." + r.jenis), f: (r) => pil("", t("mwl.dok." + r.jenis)) },
      { k: "tanggal", label: t("wlp.f.tanggal_dok"), v: (r) => r.tanggal || null, f: (r) => esc(tgl(r.tanggal)) },
      { k: "status", label: t("mw.status"), tengah: true, v: (r) => r.status, f: (r) => pil(PIL_ST[r.status], t("wlp.st." + r.status)) + (r.alasan ? `<small class="mw-sub">${esc(r.alasan)}</small>` : "") },
      { k: "aksi", label: t("wlp.k.aksi"), v: () => 0, f: (r) => (r.status === "tayang" && (r.jenis !== "sk" || S.data.boleh.pusat) ? aksiHtml(tbl("tarik", r.id, "blokir", "wlp.a.tarik")) : "-") },
    ],
    isu: () => [
      { k: "judul", label: t("wlp.f.isu"), v: (r) => r.judul, f: (r) => `<b>${esc(r.judul)}</b>${r.pihak ? `<small class="mw-sub">${esc(r.pihak)}</small>` : ""}` },
      { k: "tanggal", label: t("wlp.f.tanggal_isu"), v: (r) => r.tanggal, f: (r) => esc(tgl(r.tanggal)) },
      { k: "tahap", label: t("wlp.f.tahap"), tengah: true, v: (r) => TAHAP.indexOf(r.tahap), f: (r) => pil(r.tahap === "selesai" ? "jm-pil-ok" : "jm-pil-warn", t("mwl.isu.t." + r.tahap)) },
      { k: "status", label: t("mw.status"), tengah: true, v: (r) => r.status, f: (r) => pil(PIL_ST[r.status], t("wlp.st." + r.status)) },
      { k: "aksi", label: t("wlp.k.aksi"), v: () => 0, f: (r) => (r.status === "tayang" ? aksiHtml(tbl("ubah", r.id, "ubah", "wlp.a.ubah") + tbl("tarik", r.id, "blokir", "wlp.a.tarik")) : "-") },
    ],
  };

  function gambar() {
    P.querySelector("#wlpCara").textContent = t("wlp.cara." + S.jenis);
    P.querySelector("#wlpTambah").textContent = t("wlp.tambah." + S.jenis);
    if (!S.data) return;
    const baris = S.data[S.jenis];
    ubinKepala(P, [{ ikon: "kalender", nilai: S.data.laporan.filter((x) => x.status === "disetujui").length, label: t("wlp.u.tayang") }, { ikon: "jam", nilai: S.data.laporan.filter((x) => x.status === "menunggu").length, label: t("wlp.u.menunggu") }]);
    if (!baris.length) { el.innerHTML = `<div class="jm-kosong" role="status">${ikon(IKON[S.jenis], 32)}<p>${esc(t("wlp.kosong." + S.jenis))}</p></div>`; return; }
    el.innerHTML = `<div id="wlpTabel"></div>`;
    tabel(el.firstElementChild, { baris, per: 10, satuan: "wlp.u." + S.jenis, label: t("wlp.j." + S.jenis), kolom: KOLOM[S.jenis]() });
  }
  async function muat() {
    try { const [d] = await Promise.all([api(D + "/kelola"), muatTeks("katalog").catch(() => {})]); S.data = d; if (P.isConnected) nanti(gambar); }
    catch (e) { if (P.isConnected) el.innerHTML = keadaan(e.kode || "umum"); }
  }
  const sesudah = (kunci) => () => { pesan("ok", t(kunci)); return muat(); };
  const galatBerubah = (g) => { if (g.kode === "konflik") { muat(); g.teks = t("wlp.g.berubah"); } throw g; };

  const TAMBAH = {
    laporan: () => jendelaBorang({ judul: t("wlp.tambah.laporan"), tombol: t("wlp.simpan"), medan: M.laporan(), isiHtml: () => `<p class="jm-bantu">${esc(t("wlp.b.laporan"))}</p>`,
      kirim: (d) => api(D + "/laporan", { metode: "POST", badan: tanpaKosong(d) }).then(sesudah("wlp.ok.laporan")) }),
    pengurus: () => jendelaBorang({ judul: t("wlp.tambah.pengurus"), tombol: t("wlp.simpan"), medan: M.pengurus(), isiHtml: () => `<p class="jm-bantu">${esc(t("wlp.b.pengurus"))}</p>`,
      kirim: (d) => api(D + "/jabatan", { metode: "POST", badan: tanpaKosong(d) }).then(sesudah("wlp.ok.simpan")) }),
    angka: () => jendelaBorang({ judul: t("wlp.tambah.angka"), tombol: t("wlp.simpan"), medan: M.angka(), isiHtml: () => `<p class="jm-bantu">${esc(t("wlp.b.angka"))}</p>`,
      kirim: (d) => api(D + "/angka", { metode: "POST", badan: d }).then(sesudah("wlp.ok.simpan")) }),
    dokumen: () => jendelaBorang({ judul: t("wlp.tambah.dokumen"), tombol: t("wlp.unggah"), ikonTombol: "unggah", medan: M.dokumen(S.data?.boleh.pusat),
      isiHtml: () => unggahHtml({ id: "wlpPdf", terima: "application/pdf", maks: MAKS_PDF, bantu: t("wlp.b.pdf"), ikon: "pdf" }),
      kirim: (d, form) => { const f = wajibBerkas(berkasDari(form)); return kirimBiner(`${D}/arsip?jenis=${encodeURIComponent(d.jenis)}&judul=${encodeURIComponent(d.judul)}${d.tanggal ? "&tanggal=" + encodeURIComponent(d.tanggal) : ""}`, f, "application/pdf").then(sesudah("wlp.ok.simpan")); } }),
    isu: () => jendelaBorang({ judul: t("wlp.tambah.isu"), tombol: t("wlp.simpan"), medan: M.isu(), isiHtml: () => `<p class="jm-bantu">${esc(t("wlp.b.isu"))}</p>`,
      kirim: (d) => api(D + "/isu", { metode: "POST", badan: tanpaKosong(d) }).then(sesudah("wlp.ok.simpan")) }),
  };
  const alasan = (judul, url, kunci = "wlp.a.tarik", badan = (d) => d) => jendelaBorang({ judul, tombol: t(kunci), ikonTombol: "blokir", medan: ALASAN, isiHtml: () => `<p class="jm-bantu">${esc(t("wlp.b.tarik"))}</p>`,
    kirim: (d) => api(url, { metode: "POST", badan: badan(d) }).then(sesudah("wlp.ok.simpan"), galatBerubah) });
  const AKSI = {
    foto: (r) => jendelaBorang({ judul: r.judul, tombol: t("wlp.unggah"), ikonTombol: "unggah", medan: [{ nama: "izin", jenis: "cek", label: "wlp.f.izin", wajib: true }],
      isiHtml: () => `<p class="jm-bantu">${esc(t("wlp.b.foto"))}</p>` + unggahHtml({ id: "wlpFoto", terima: "image/jpeg,image/png,image/webp", maks: 12 * 1024 * 1024, bantu: t("wlp.b.foto_ukuran"), ikon: "kamera" }),
      kirim: async (d, form) => { const f = wajibBerkas(berkasDari(form)), b = await fotoBersih(f); return kirimBiner(`/api/meti-wilayah/laporan/${Number(r.id)}/berkas?jenis=foto&izin=1&nama=${encodeURIComponent(f.name.replace(/\.[^.]+$/, "") + ".jpg")}`, b, "image/jpeg").then(sesudah("wlp.ok.foto"), galatBerubah); } }),
    pdf: (r) => jendelaBorang({ judul: r.judul, tombol: t("wlp.unggah"), ikonTombol: "unggah", isiHtml: () => unggahHtml({ id: "wlpLapPdf", terima: "application/pdf", maks: MAKS_PDF, bantu: t("wlp.b.pdf"), ikon: "pdf" }),
      kirim: (d, form) => { const f = wajibBerkas(berkasDari(form)); return kirimBiner(`/api/meti-wilayah/laporan/${Number(r.id)}/berkas?jenis=dokumen&nama=${encodeURIComponent(f.name)}`, f, "application/pdf").then(sesudah("wlp.ok.simpan"), galatBerubah); } }),
    setuju: (r) => jendelaBorang({ judul: r.judul, tombol: t("wlp.a.setuju"), isiHtml: () => `<p>${esc(t("wlp.b.setuju"))}</p>`, kirim: () => api(`${D}/laporan/${Number(r.id)}/putus`, { metode: "POST", badan: { aksi: "setuju" } }).then(sesudah("wlp.ok.simpan"), galatBerubah) }),
    tolak: (r) => alasan(r.judul, `${D}/laporan/${Number(r.id)}/putus`, "wlp.a.tolak", (d) => ({ aksi: "tolak", alasan: d.alasan })),
    tampil: (r) => api(`${D}/jabatan/${Number(r.id)}`, { metode: "PATCH", badan: { tampil: !r.tampil } }).then(sesudah("wlp.ok.simpan"), (g) => pesan("galat", galatTeks(g.kode || "umum"))),
    ubah: (r) => (S.jenis === "pengurus"
      ? jendelaBorang({ judul: r.nama, tombol: t("wlp.simpan"), medan: M.pengurus(r), kirim: (d) => api(`${D}/jabatan/${Number(r.id)}`, { metode: "PATCH", badan: tanpaKosong(d) }).then(sesudah("wlp.ok.simpan"), galatBerubah) })
      : jendelaBorang({ judul: r.judul, tombol: t("wlp.simpan"), medan: M.isu(r), kirim: (d) => api(`${D}/isu/${Number(r.id)}`, { metode: "PATCH", badan: d }).then(sesudah("wlp.ok.simpan"), galatBerubah) })),
    tarik: (r) => (S.jenis === "laporan" ? alasan(r.judul, `${D}/laporan/${Number(r.id)}/putus`, "wlp.a.tarik", (d) => ({ aksi: "tarik", alasan: d.alasan }))
      : alasan(r.judul || r.nama, `${D}/${{ angka: "angka", dokumen: "arsip", isu: "isu" }[S.jenis]}/${Number(r.id)}/tarik`)),
  };

  P.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return void muat();
    const j = e.target.closest("[data-wlj]");
    if (j) { // chrome urgent: penanda pilihan berganti seketika; daftar menyusul
      S.jenis = j.dataset.wlj; pesan("", "");
      for (const b of P.querySelectorAll("[data-wlj]")) b.setAttribute("aria-pressed", String(b === j));
      return void nanti(gambar);
    }
    const b = e.target.closest("[data-wlp]");
    if (!b || !S.data) return;
    pesan("", "");
    if (b.dataset.wlp === "tambah") return void TAMBAH[S.jenis]();
    const r = cari(b.dataset.id);
    if (r) AKSI[b.dataset.wlp]?.(r);
  });
  gambar(); muat();
}
