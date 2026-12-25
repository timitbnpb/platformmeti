/* Papan program kerja (SURAT-ANGGOTA-UNIT.md P-11, §4): satu panel untuk /program-kerja, tab Program kerja di /bidang/<slug>, dan tab Unit di /admin.
   Tanpa anggaran. Hak ditegakkan server: akun biasa hanya melihat program yang sudah disahkan; bukti dan riwayat hanya tampil bila server mengirimnya.
   INP: saringan dan nomor halaman berubah seketika (pasangTabel); tabel dan dialog menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml } from "/inti/umum.js";
import { PROKER_STATUS, PROKER_JALAN } from "/inti/unit.js";
import { jendelaBorang } from "/inti/borang.js";
import { unggahHtml } from "/inti/unggah.js";
import { pilihHtml, exHtml } from "/inti/komponen.js";
import { pasangTabel } from "/admin_tabel.js";
import { namaUnit, opsiUnit, pilHtml, rentang, tgl, waktu, paragrafHtml, kirimMentah, keadaanHtml, tombolHtml } from "/unit_umum.js";

const persen = (n) => `${angka(n ?? 0)}%`;

/** opsi.unit = kode unit tetap (halaman bidang): kolom dan saringan unit tidak tampil. */
export function panelProker(el, { unit = "" } = {}) {
  let D = null, tahun = "";
  el.innerHTML = `<div class="un-bar"><div class="jm-saring" data-saring></div><span data-tambah></span></div><div data-host>${hantuHtml(5)}</div>`;
  const host = el.querySelector("[data-host]"), saring = el.querySelector("[data-saring]"), tambah = el.querySelector("[data-tambah]");
  const bolehTambah = () => D && (D.admin || D.pimpin.some((k) => !unit || k === unit));
  const tahunAda = () => [...new Set(D.baris.flatMap((r) => [r.mulai, r.selesai]).filter(Boolean).map((s) => s.slice(0, 4)))].sort().reverse();
  const tampil = () => D.baris.filter((r) => !tahun || ((r.mulai || r.selesai || "").slice(0, 4) <= tahun && (r.selesai || r.mulai || "").slice(0, 4) >= tahun));
  const K = (k, tampilSel, lain = {}) => ({ k, judul: t("upk.k." + k), tampil: tampilSel, ...lain });

  function gambar() {
    const th = tahunAda();
    saring.innerHTML = th.length ? pilihHtml({ id: "upkTahun" + (unit || ""), ikon: "tahun", label: t("upk.waktu"), opsi: [["", t("upk.waktu_semua")], ...th.map((y) => [y, y])], nilai: tahun }) : "";
    tambah.innerHTML = bolehTambah() ? tombolHtml("baru", "", "tambah", "upk.tambah", "jm-tbl-utama") : "";
    pasangTabel(host, {
      baris: tampil(), per: 10, cari: true, kosong: unit ? "upk.kosong_unit" : "upk.kosong", satuan: "upk.satuan", galatHtml: keadaanHtml, awal: { k: "jadwal", arah: -1 },
      atributHtml: (r) => ` id="p-${Number(r.id)}"`,
      kolom: [
        K("program", (r) => `<span class="un-sel"><b>${esc(r.judul)}</b>${r.target ? `<small>${esc(r.target)}</small>` : ""}</span>`, { teks: (r) => `${r.judul} ${r.target || ""}`, nilai: (r) => r.judul }),
        ...(unit ? [] : [K("unit", (r) => `<a href="/bidang/${esc(r.unit)}">${esc(namaUnit(r.unit))}</a>`, { nilai: (r) => namaUnit(r.unit), saring: true })]),
        K("jadwal", (r) => esc(rentang(r.mulai, r.selesai)), { nilai: (r) => r.mulai || r.selesai || "", kls: "jm-nowrap" }),
        K("status", (r) => pilHtml("upk.s.", r.status), { saring: true, pilihan: PROKER_STATUS, label: (v) => t("upk.s." + v) }),
        K("kemajuan", (r) => esc(persen(r.kemajuan)), { nilai: (r) => r.kemajuan ?? 0, num: true }),
        K("aksi", (r) => tombolHtml("rinci", Number(r.id), "info", "upk.rinci"), { urut: false, cari: false }),
      ],
    });
  }
  /* #p-<id> (tautan dari kalender gabungan) membuka rincian program itu */
  const dariHash = () => { const m = /^#p-(\d+)$/.exec(location.hash); if (m && D?.baris.some((r) => r.id === Number(m[1])) && !document.querySelector("dialog.un-dlg[open]")) bukaRinci(Number(m[1])); };
  addEventListener("hashchange", dariHash);
  async function muat() {
    try { D = await api("/api/proker" + (unit ? "?unit=" + encodeURIComponent(unit) : "")); } catch (e) { host.innerHTML = keadaanHtml(e.kode || "umum"); return; }
    nanti(() => { gambar(); dariHash(); });
  }

  /* ---------- isi dan ubah ---------- */
  function medan(r) {
    const penuh = D.admin || !r || r.status === "usulan"; // pimpinan unit: sesudah disahkan hanya kemajuan, catatan, dan status jalan
    const status = D.admin ? PROKER_STATUS : penuh ? ["usulan", "batal"] : [...new Set([r.status, ...PROKER_JALAN.filter((s) => s !== "disahkan")])];
    const unitBoleh = opsiUnit(D.admin ? undefined : D.pimpin).filter(([k]) => !unit || k === unit);
    return [
      ...(penuh ? [
        { nama: "unit", label: "upk.k.unit", jenis: "pilih", wajib: true, opsi: unitBoleh, nilai: r?.unit ?? unit ?? unitBoleh[0]?.[0] },
        { nama: "judul", label: "upk.f.judul", jenis: "teks", wajib: true, min: 3, maks: 200, nilai: r?.judul, penuh: true },
        { nama: "target", label: "upk.f.target", jenis: "panjang", maks: 1000, nilai: r?.target, bantu: "upk.b.target" },
        { nama: "ukuran", label: "upk.f.ukuran", jenis: "panjang", maks: 500, nilai: r?.ukuran, bantu: "upk.b.ukuran" },
        { nama: "mulai", label: "upk.f.mulai", jenis: "tanggal", nilai: r?.mulai }, { nama: "selesai", label: "upk.f.selesai", jenis: "tanggal", nilai: r?.selesai },
      ] : []),
      { nama: "status", label: "upk.k.status", jenis: "pilih", wajib: true, opsi: status.map((s) => [s, t("upk.s." + s)]), nilai: r?.status ?? "usulan" },
      { nama: "kemajuan", label: "upk.f.kemajuan", jenis: "angka", bulat: true, min: 0, maks: 100, wajib: true, nilai: r?.kemajuan ?? 0 },
      { nama: "catatan", label: "upk.f.catatan", jenis: "panjang", maks: 1000, nilai: r?.catatan },
    ];
  }
  const bukaIsi = (r) => jendelaBorang({
    judul: t(r ? "upk.ubah" : "upk.tambah"), tombol: t("jm.simpan"), medan: medan(r),
    isiHtml: () => (!D.admin && (!r || r.status === "usulan") ? `<p class="jm-bantu">${esc(t("upk.b.usulan"))}</p>` : ""),
    kirim: async (isi) => { await api(r ? `/api/proker/${r.id}` : "/api/proker", { metode: r ? "PUT" : "POST", badan: isi }); muat(); },
  });
  const bukaTautan = (id, ulang) => jendelaBorang({
    judul: t("upk.bukti.tautan"), tombol: t("jm.simpan"),
    medan: [{ nama: "url", label: "upk.bukti.url", jenis: "tautan", wajib: true, maks: 600, penuh: true }, { nama: "nama", label: "upk.bukti.nama", jenis: "teks", wajib: true, maks: 160 },
      { nama: "tanggal", label: "upk.bukti.tanggal", jenis: "tanggal" }, { nama: "keterangan", label: "upk.bukti.ket", jenis: "panjang", maks: 500 }],
    kirim: async (isi) => { await api(`/api/proker/${id}/bukti`, { metode: "POST", badan: isi }); ulang(); },
  });
  const bukaBerkas = (id, ulang) => {
    const d = jendelaBorang({
      judul: t("upk.bukti.berkas"), tombol: t("upk.bukti.unggah"), ikonTombol: "unggah",
      isiHtml: () => unggahHtml({ id: "upkBerkas", terima: ".pdf,application/pdf,image/jpeg,image/png,image/webp", maks: 15 * 1024 * 1024, bantu: t("upk.bukti.b_berkas"), ikon: "pdf" }),
      medan: [{ nama: "nama", label: "upk.bukti.nama", jenis: "teks", maks: 160 }, { nama: "tanggal", label: "upk.bukti.tanggal", jenis: "tanggal" }, { nama: "keterangan", label: "upk.bukti.ket", jenis: "panjang", maks: 500 }],
      kirim: async (isi) => {
        const f = d.querySelector("#upkBerkas").files[0];
        if (!f) throw { teks: t("upk.bukti.pilih_berkas") };
        const q = new URLSearchParams({ nama: isi.nama || f.name });
        if (isi.tanggal) q.set("tanggal", isi.tanggal);
        if (isi.keterangan) q.set("keterangan", isi.keterangan);
        await kirimMentah(`/api/proker/${id}/berkas?${q}`, f); ulang();
      },
    });
  };

  /* ---------- rincian: dialog besar di tengah ---------- */
  const butirHtml = (k, teks) => (teks ? `<div><dt>${esc(t(k))}</dt><dd>${paragrafHtml(teks)}</dd></div>` : "");
  const buktiBarisHtml = (r, b) => `<li><span class="un-sel"><a href="${esc(b.unduh || b.url)}"${b.unduh ? " download" : ' target="_blank" rel="noopener noreferrer"'}>${ikon(b.unduh ? "unduh" : "tautan", 16)}<span>${esc(b.nama)}</span></a><small>${esc([b.tanggal && tgl(b.tanggal), b.oleh_nama, b.keterangan].filter(Boolean).join(", "))}</small></span>${r.boleh ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-hapus-bukti="${Number(b.id)}" aria-label="${esc(t("upk.bukti.hapus", { nama: b.nama }))}" title="${esc(t("upk.bukti.hapus", { nama: b.nama }))}">${ikon("silang", 14)}</button>` : ""}</li>`;
  const seksiHtml = (ik, kunci, isiHtml) => exHtml({ ikon: ik, judulHtml: esc(t(kunci)), isiHtml, tingkat: "h3" });
  const buktiHtml = (r) => (r.bukti ? seksiHtml("pdf", "upk.bukti.j", `${r.bukti.length ? `<ul class="un-daftar">${r.bukti.map((b) => buktiBarisHtml(r, b)).join("")}</ul>` : `<p class="jm-bantu">${esc(t("upk.bukti.kosong"))}</p>`}
      ${r.boleh ? `<div class="jm-aksi">${tombolHtml("bukti-tautan", "", "tautan", "upk.bukti.tautan")}${tombolHtml("bukti-berkas", "", "unggah", "upk.bukti.berkas")}</div>` : ""}`) : "");
  const ubahTeks = (h) => (h.dari && h.dari !== h.ke ? [t("upk.s." + h.dari), t("upk.riwayat.ke"), t("upk.s." + h.ke)].join(" ") : t("upk.s." + h.ke));
  const riwayatHtml = (r) => (r.riwayat ? seksiHtml("jejak", "upk.riwayat.j", r.riwayat.length ? `<ol class="un-daftar">${r.riwayat.map((h) =>
      `<li><span class="un-sel"><b>${esc(ubahTeks(h))}, ${esc(persen(h.kemajuan))}</b><small>${esc([waktu(h.waktu), h.oleh_nama, h.catatan].filter(Boolean).join(", "))}</small></span></li>`).join("")}</ol>` : `<p class="jm-bantu">${esc(t("upk.riwayat.kosong"))}</p>`) : "");
  function rinciHtml(r) {
    return `<header class="un-dlg-kepala"><div><p class="jm-kh-ey">${ikon("bendera", 16)}<span>${esc(namaUnit(r.unit))}</span></p><h2 id="upkRinciJ">${esc(r.judul)}</h2><p>${pilHtml("upk.s.", r.status)} <span class="jm-pil">${esc(t("upk.kemajuan_n", { n: persen(r.kemajuan) }))}</span></p></div>
      <button type="button" class="jm-tbl jm-tbl-kecil" data-tutup aria-label="${esc(t("jm.tutup"))}">${ikon("silang", 18)}</button></header>
      ${seksiHtml("info", "upk.rinci.j", `<dl class="un-butir">${butirHtml("upk.k.jadwal", r.mulai || r.selesai ? rentang(r.mulai, r.selesai) : "")}${butirHtml("upk.f.target", r.target)}${butirHtml("upk.f.ukuran", r.ukuran)}${butirHtml("upk.f.catatan", r.catatan)}</dl>
      ${!r.target && !r.ukuran && !r.catatan && !r.mulai && !r.selesai ? `<p class="jm-bantu">${esc(t("upk.rinci.kosong"))}</p>` : ""}${r.boleh ? `<div class="jm-aksi">${tombolHtml("ubah", "", "ubah", "upk.ubah")}</div>` : ""}`)}${buktiHtml(r)}${riwayatHtml(r)}`;
  }
  function bukaRinci(id) {
    const d = document.createElement("dialog");
    d.className = "jm-dlg jm-dlg-lebar un-dlg"; d.setAttribute("aria-labelledby", "upkRinciJ");
    d.innerHTML = hantuHtml(4);
    let r = null;
    const isi = async () => { try { r = await api("/api/proker/" + id); d.innerHTML = rinciHtml(r); } catch (e) { d.innerHTML = keadaanHtml(e.kode || "umum") + `<div class="jm-aksi"><button type="button" class="jm-tbl" data-tutup>${esc(t("jm.tutup"))}</button></div>`; } };
    const ulang = () => { isi(); muat(); };
    d.addEventListener("click", async (e) => {
      const q = (s) => e.target.closest(s), h = q("[data-hapus-bukti]");
      if (e.target === d || q("[data-tutup]")) d.close();
      else if (q('[data-aksi="ulang"]')) { d.innerHTML = hantuHtml(4); isi(); }
      else if (q("[data-ubah]")) { d.close(); bukaIsi(r); }
      else if (q("[data-bukti-tautan]")) bukaTautan(id, ulang);
      else if (q("[data-bukti-berkas]")) bukaBerkas(id, ulang);
      else if (h && confirm(t("upk.bukti.hapus_tanya"))) { h.disabled = true; try { await api("/api/proker/bukti/" + h.dataset.hapusBukti, { metode: "DELETE" }); } catch (x) { h.disabled = false; return; } ulang(); }
    });
    d.addEventListener("close", () => { d.remove(); if (/^#p-\d+$/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); });
    document.body.append(d); d.showModal(); isi();
  }

  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-rinci]");
    if (b) bukaRinci(Number(b.dataset.rinci));
    else if (e.target.closest("[data-baru]")) bukaIsi(null);
    else if (e.target.closest('[data-aksi="ulang"]')) { host.innerHTML = hantuHtml(5); nanti(muat); }
  });
  el.addEventListener("change", (e) => { if (e.target.id?.startsWith("upkTahun")) { tahun = e.target.value; nanti(gambar); } });
  nanti(muat);
  return { muat };
}
