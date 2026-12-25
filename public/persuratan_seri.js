/* Surat berseri di /persuratan (bagian Perlu tindakan, ?lihat=seri): satu draf dipakai untuk banyak penerima.
   Tiap penerima mendapat drafnya sendiri; nomor tetap diberikan satu per satu lewat alur biasa (periksa, lalu beri nomor).
   ?seri=<id> membuka kemajuan satu seri dan mengganti tanggal semua surat yang masih draf. */
import { t, angka } from "/i18n.js";
import { esc, ikon, hantuHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { batangHtml } from "/inti/borang.js";
import { kirim, daftar, jendela, gagalHtml, teksGalat, tglHtml, pilHtml, tombolHtml, pesanHtml } from "/sekretariat_umum.js";

const MAKS = 40, BERNOMOR = ["bernomor", "terkirim", "dijawab"];
const PIL = { diperiksa: "jm-pil-warn", bernomor: "jm-pil-ok", terkirim: "jm-pil-ok", dijawab: "jm-pil-ok", batal: "jm-pil-bad" };
const baris2 = (v) => String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const majuHtml = (n, dari) => `<div class="sek-maju">${batangHtml(dari ? (n / dari) * 100 : 0)}<span>${esc(t("pst.s.maju", { n: angka(n), dari: angka(dari) }))}</span></div>`;

/** el: wadah baru tiap kali digambar. alamat(ubah, bersih): pembuat alamat milik panel persuratan. */
export function panelSeri(el, { alamat, ke }) {
  const id = new URLSearchParams(location.search).get("seri");
  const tautHtml = (href, kunci, ik, kelas = "") => `<a class="jm-tbl ${esc(kelas)}" href="${esc(href)}" data-sr>${ikon(ik, 16)}<span>${esc(t(kunci))}</span></a>`;
  const st = () => el.querySelector("[data-st]"), w = () => el.querySelector("[data-daftar]");

  /* ---------- daftar seri ---------- */
  function daftarSeri() {
    el.innerHTML = exHtml({ ikon: "salin", topik: t("pst.s.topik"), judulHtml: esc(t("pst.s.judul")), subHtml: esc(t("pst.s.sub")),
      aksiHtml: tautHtml(alamat({ bag: "tindakan", lihat: "", seri: "" }), "psr.kembali", "panah-kiri") + tombolHtml("pst-aksi", "seri-baru", "pst.s.baru", "tambah", "jm-tbl-utama"),
      isiHtml: `<div class="sek-status" data-st aria-live="polite"></div><div data-daftar>${hantuHtml(4)}</div>` });
    kirim("/api/persuratan/serial").then((d) => { if (el.isConnected) daftar(w(), { baris: d.baris || [], kosong: "pst.s.kosong", satuan: "pst.u.seri", kolom: [
      { j: t("pst.k.perihal"), h: (r) => `<a href="${esc(alamat({ bag: "tindakan", lihat: "seri", seri: r.id }))}" data-sr>${esc(r.perihal || "-")}</a>` },
      { j: t("pst.k.dibuat"), h: (r) => tglHtml(r.dibuat) },
      { j: t("pst.k.jumlah"), h: (r) => `<span class="sek-angka">${esc(angka(r.jumlah))}</span>` },
      { j: t("pst.k.kemajuan"), h: (r) => majuHtml(r.bernomor, r.jumlah) }] }); }, (e) => { if (el.isConnected) w().innerHTML = gagalHtml(e); });
  }
  /* Seri baru: pilih satu draf, tempel daftar penerima. ponytail: hanya halaman pertama daftar draf; tambah pencarian bila draf sering lebih dari satu halaman. */
  async function baru() {
    let draf = [];
    try { draf = (await kirim("/api/persuratan/keluar?status=draf")).baris || []; } catch (e) { st().innerHTML = pesanHtml("galat", teksGalat(e, "pst.g.")); return; }
    if (!draf.length) { st().innerHTML = pesanHtml("galat", t("pst.s.tanpa_draf")); return; }
    jendela({ judul: "pst.s.baru", tombol: "pst.s.buat", ik: "salin", awalan: "pst.g.", isiHtml: () => `<p>${esc(t("pst.s.baru_isi"))}</p>`, medan: [
      { nama: "draf", label: "pst.s.draf", jenis: "pilih", wajib: true, penuh: true, opsi: draf.map((s) => [s.id, s.perihal]), bantu: "pst.s.draf_bantu" },
      { nama: "penerima", label: "pst.s.penerima", jenis: "panjang", wajib: true, maks: 8000, bantu: "pst.s.penerima_bantu" },
      { nama: "tanggal", label: "pst.s.tanggal", jenis: "tanggal", bantu: "pst.s.tanggal_bantu" }],
      jalan: async (d, f) => {
        const nama = baris2(d.penerima);
        if (!nama.length || nama.length > MAKS) { const g = new Error("penerima"); g.teks = t("pst.g.penerima_banyak", { maks: MAKS }); g.medan = ["penerima"]; throw g; }
        const r = await kirim("/api/persuratan/keluar/" + encodeURIComponent(d.draf));
        try {
          const h = await kirim("/api/persuratan/serial", "POST", { templat: r.templat || undefined, perihal: r.perihal, jenis: r.jenis, deret: r.deret, tanggal: d.tanggal ?? r.tanggal ?? null, tembusan: r.tembusan || [], penanda: r.penanda || [],
            sifat: r.sifat, akses: r.akses, acara: r.acara ?? null, unit: r.unit ?? null, perlu_jawab: !!r.perlu_jawab, batas_jawab: r.batas_jawab ?? null, isi: r.isi || {}, penerima: nama.map((kepada) => ({ kepada })) });
          setTimeout(() => ke(alamat({ bag: "tindakan", lihat: "seri", seri: h.id })), 0);
        } catch (e) {
          // galat per baris: sebut baris penerima yang ditolak supaya bisa dibetulkan di kotak yang sama
          const g = e.rinci?.galat;
          if (Array.isArray(g) && g.length) { e.medan = ["penerima"]; e.teks = t("pst.g.penerima_baris", { baris: g.map((x) => Number(x.baris)).filter(Boolean).slice(0, 10).join(", ") }); }
          throw e;
        }
      } });
  }

  /* ---------- satu seri ---------- */
  function rinci(pesan = "") {
    el.innerHTML = hantuHtml(6);
    Promise.all([kirim("/api/persuratan/serial/" + encodeURIComponent(id)), kirim("/api/persuratan/serial").catch(() => null)]).then(([d, semua]) => {
      if (!el.isConnected) return;
      const baris = d.baris || [], n = (s) => baris.filter((x) => s.includes(x.status)).length, draf = n(["draf"]);
      const perihal = (semua?.baris || []).find((x) => String(x.id) === String(id))?.perihal || t("pst.s.topik");
      const infoHtml = (pasang) => `<dl class="sek-info">${pasang.map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd class="sek-angka">${esc(angka(v))}</dd></div>`).join("")}</dl>`;
      el.innerHTML = exHtml({ ikon: "salin", topik: t("pst.s.topik"), judulHtml: esc(perihal), aksiHtml: tautHtml(alamat({ bag: "tindakan", lihat: "seri", seri: "" }), "psr.kembali", "panah-kiri"),
        isiHtml: `<div class="sek-susun">${infoHtml([["pst.k.jumlah", baris.length], ["pst.s.n_draf", draf], ["pst.s.n_diperiksa", n(["diperiksa"])], ["pst.s.n_bernomor", n(BERNOMOR)], ["pst.s.n_batal", n(["batal"])]])}
          ${majuHtml(n(BERNOMOR), baris.length)}
          ${draf ? `<form class="sek-alat" data-tanggal><div class="jm-medan"><label for="pstTgl">${esc(t("pst.s.tanggal_semua"))}</label><input class="jm-isian" id="pstTgl" name="tanggal" type="date" required aria-describedby="pstTglB"></div>
            <button type="submit" class="jm-tbl">${ikon("kalender", 16)}<span>${esc(t("pst.s.terapkan"))}</span></button></form><p class="jm-bantu" id="pstTglB">${esc(t("pst.s.tanggal_semua_bantu", { n: angka(draf) }))}</p>` : ""}
          <div class="sek-status" data-st aria-live="polite"></div><div data-daftar></div></div>` });
      st().innerHTML = pesan;
      daftar(w(), { baris, kosong: "pst.s.kosong", satuan: "psr.u.surat", kolom: [
        { j: t("pst.k.kepada"), h: (r) => `<a href="${esc(alamat({ bag: "keluar", id: r.id }, true))}" data-sr>${esc((r.kepada || []).join(", ") || "-")}</a>` },
        { j: t("pst.k.tanggal"), h: (r) => tglHtml(r.tanggal) },
        { j: t("pst.k.nomor"), h: (r) => (r.nomor ? `<b class="sek-angka">${esc(r.nomor)}</b>` : `<span class="jm-bantu">${esc(t("psr.belum_nomor"))}</span>`) },
        { j: t("pst.k.status"), h: (r) => pilHtml(PIL[r.status] || "", t("psr.s." + r.status)) }] });
    }, (e) => { if (el.isConnected) el.innerHTML = gagalHtml(e); });
  }

  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pstAksi === "seri-baru") baru();
  });
  el.addEventListener("submit", async (e) => {
    if (!e.target.matches("[data-tanggal]")) return;
    e.preventDefault(); e.stopPropagation();
    const b = e.target.querySelector("[type=submit]");
    b.disabled = true; b.setAttribute("aria-busy", "true");
    try {
      const h = await kirim(`/api/persuratan/serial/${encodeURIComponent(id)}/tanggal`, "PUT", { tanggal: e.target.elements.tanggal.value });
      rinci(pesanHtml("ok", t("pst.s.tanggal_ok", { n: angka(h.diubah), m: angka(h.dilewati) })));
    } catch (g) { st().innerHTML = pesanHtml("galat", teksGalat(g, "pst.g.")); b.disabled = false; b.removeAttribute("aria-busy"); }
  });
  if (id) rinci(); else daftarSeri();
}
