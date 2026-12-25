/* Tab Laporan triwulan di /sekretariat: admin merakit naskah dari data (surat, disposisi, tugas, kegiatan, program kerja), menyuntingnya, lalu menetapkannya.
   Yang sudah ditetapkan tidak bisa diubah lagi. Pengurus hanya melihat laporan yang sudah ditetapkan (disaring server). */
import { t, tanggal } from "/i18n.js";
import { esc, ikon, nanti, hantuHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { kirim, daftar, jendela, gagalHtml, teksGalat, tglHtml, pilHtml, tombolHtml, hariIni, salinHtml, pasangSalin, pesanHtml, catatHtml, tanpaData } from "/sekretariat_umum.js";

const kunci = (r) => `${r.tahun}-${r.triwulan}`;

export function pasang(el, saya) {
  const adm = ["admin", "super"].includes(saya.peran), kini = hariIni();
  let baris = [], buka = null, kotor = false;   // buka: { tahun, triwulan, status, isi, dari?, sampai? }
  const w = () => el.querySelector("[data-daftar]"), wb = () => el.querySelector("[data-buka]"), st = () => el.querySelector("[data-st]");
  const namaPeriode = (r) => t("sek.l.periode", { n: r.triwulan, tahun: r.tahun });
  const rangka = () => {
    el.innerHTML = exHtml({ ikon: "ringkasan", topik: t("sek.tab.laporan"), judulHtml: esc(t("sek.l.judul")), subHtml: esc(t(adm ? "sek.l.sub" : "sek.l.sub_baca")),
      isiHtml: `${adm ? `<form class="sek-alat" data-susun><div class="jm-medan"><label for="sekLTahun">${esc(t("sek.k.tahun"))}</label><input class="jm-isian" id="sekLTahun" name="tahun" type="number" inputmode="numeric" min="2020" max="2100" step="1" required value="${Number(kini.slice(0, 4))}"></div>
        ${pilihHtml({ id: "sekLTri", ikon: "kalender", label: t("sek.k.triwulan"), opsi: [1, 2, 3, 4].map((n) => [n, t("sek.l.tri", { n })]), nilai: Math.ceil(Number(kini.slice(5, 7)) / 3) })}
        <button type="submit" class="jm-tbl jm-tbl-utama">${ikon("tambah", 16)}<span>${esc(t("sek.l.susun"))}</span></button></form>` : ""}
        <div class="sek-status" data-st aria-live="polite"></div><div data-daftar>${hantuHtml(3)}</div>` }) + '<div data-buka class="sek-susun"></div>';
  };
  const lukis = () => daftar(w(), { baris, kosong: adm ? "sek.l.kosong" : "sek.l.kosong_baca", satuan: "sek.u.laporan", kolom: [
    { j: t("sek.k.periode"), h: (r) => esc(namaPeriode(r)) },
    { j: t("sek.k.status"), h: (r) => pilHtml(r.status === "terbit" ? "jm-pil-ok" : "jm-pil-warn", t("sek.l.s." + r.status)) },
    { j: t("sek.k.diubah"), h: (r) => tglHtml(r.diubah) },
    { j: t("sek.k.aksi"), h: (r) => tombolHtml("sek-buka", kunci(r), r.status === "draf" && adm ? "sek.l.sunting" : "sek.l.baca", r.status === "draf" && adm ? "ubah" : "buku", "jm-tbl-kecil") }] });
  async function muat() {
    try { baris = (await kirim("/api/sekretariat/laporan")).baris || []; } catch (e) { if (w()) w().innerHTML = gagalHtml(e); return; }
    if (el.isConnected && w()) lukis();
  }
  const rentangHtml = () => (buka.dari ? `${tanpaData(buka.isi) ? catatHtml("sek.tanpa_data") : ""}<p class="jm-bantu">${esc(t("sek.l.rentang", { dari: tanggal(buka.dari), sampai: tanggal(buka.sampai) }))}</p>` : "");
  function lukisBuka() {
    kotor = false;
    if (!buka) { wb().innerHTML = ""; return; }
    const sunting = adm && buka.status !== "terbit";
    wb().innerHTML = exHtml({ id: "sekLBuka", ikon: sunting ? "ubah" : "buku", topik: t(sunting ? "sek.l.draf" : "sek.l.s.terbit"), judulHtml: esc(namaPeriode(buka)), aksiHtml: tombolHtml("sek-aksi", "tutup", "jm.tutup", "silang"),
      isiHtml: sunting ? `<form class="jm-form sek-susun" data-sunting>${rentangHtml()}<div class="jm-medan"><label for="sekLIsi">${esc(t("sek.l.isi"))}</label><textarea class="jm-isian sek-teks" id="sekLIsi" name="isi" required minlength="10" maxlength="40000" aria-describedby="sekLIsiB">${esc(buka.isi)}</textarea><p class="jm-bantu" id="sekLIsiB">${esc(t("sek.l.isi_bantu"))}</p></div>
          <div class="sek-status" data-st-buka aria-live="polite"></div>
          <div class="sek-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("sek.l.simpan"))}</span></button>${tombolHtml("sek-aksi", "tetapkan", "sek.l.tetapkan", "lencana")}${tombolHtml("sek-aksi", "rakit", "sek.l.rakit_ulang", "balik")}</div></form>`
        : `<div class="sek-susun"><pre class="sek-pra" id="sekLTeks" tabindex="0">${esc(buka.isi)}</pre><div class="sek-aksi">${salinHtml("sekLTeks", "sek.l.salin")}</div></div>` });
  }
  const tampil = (r, gulir = true) => { buka = r; lukisBuka(); if (gulir) wb().scrollIntoView({ block: "nearest" }); };
  const aman = () => !kotor || confirm(t("sek.l.buang"));
  async function rakit(tahun, triwulan) {
    wb().innerHTML = hantuHtml(4);
    try { const d = await kirim(`/api/sekretariat/laporan/rakit?tahun=${Number(tahun)}&triwulan=${Number(triwulan)}`); tampil({ tahun, triwulan, status: "baru", ...d }); kotor = true; }
    catch (e) { wb().innerHTML = ""; st().innerHTML = pesanHtml("galat", teksGalat(e, "sek.l.g.")); }
  }
  /** Simpan naskah yang sedang dibuka. status: "draf" atau "terbit". */
  async function simpan(status) {
    const isi = wb().querySelector("[data-sunting]").elements.isi.value.trim();
    await kirim(`/api/sekretariat/laporan/${Number(buka.tahun)}/${Number(buka.triwulan)}`, "PUT", { isi, status });
    await muat();
    st().innerHTML = pesanHtml("ok", t(status === "terbit" ? "sek.l.ditetapkan" : "sek.l.tersimpan"));
    tampil({ ...buka, isi, status }, false);
  }
  el.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.matches("[data-susun]")) {
      if (!aman()) return;
      const tahun = Number(f.elements.tahun.value), triwulan = Number(f.querySelector("#sekLTri").value), ada = baris.find((r) => r.tahun === tahun && r.triwulan === triwulan);
      st().innerHTML = ada ? pesanHtml("ok", t(ada.status === "terbit" ? "sek.l.sudah_terbit" : "sek.l.sudah_draf")) : "";
      nanti(() => (ada ? tampil(ada) : rakit(tahun, triwulan)));
    } else if (f.matches("[data-sunting]")) {
      const b = f.querySelector("[type=submit]"), sb = f.querySelector("[data-st-buka]");
      b.disabled = true; b.setAttribute("aria-busy", "true"); sb.innerHTML = "";
      try { await simpan("draf"); } catch (g) { sb.innerHTML = pesanHtml("galat", teksGalat(g, "sek.l.g.")); b.disabled = false; b.removeAttribute("aria-busy"); }
    }
  });
  el.addEventListener("input", (e) => { if (e.target.id === "sekLIsi") kotor = true; });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.sekBuka) { if (aman()) { const r = baris.find((x) => kunci(x) === b.dataset.sekBuka); nanti(() => tampil(r)); } }
    else if (b.dataset.sekAksi === "tutup") { if (aman()) { buka = null; lukisBuka(); } }
    else if (b.dataset.sekAksi === "rakit") { if (confirm(t("sek.l.rakit_tanya"))) rakit(buka.tahun, buka.triwulan); }
    else if (b.dataset.sekAksi === "tetapkan") {
      const f = wb().querySelector("[data-sunting]");
      if (!f.reportValidity()) return;
      jendela({ judul: "sek.l.tetapkan", tombol: "sek.l.tetapkan", ik: "lencana", awalan: "sek.l.g.", isiHtml: () => `<p>${esc(t("sek.l.tetapkan_isi", { periode: namaPeriode(buka) }))}</p>`, jalan: () => simpan("terbit") });
    }
    else if (b.dataset.aksi === "ulang") { w().innerHTML = hantuHtml(3); muat(); }
  });
  pasangSalin(el);
  addEventListener("beforeunload", (e) => { if (kotor && el.isConnected && !el.hidden) e.preventDefault(); });
  document.addEventListener("jm:bahasa", () => { if (el.isConnected && !kotor) nanti(() => { rangka(); lukis(); lukisBuka(); }); });
  rangka();
  return muat();
}
