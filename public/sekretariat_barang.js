/* Tab Barang di /sekretariat: daftar barang dengan sisa stok, dan kartu barang (riwayat masuk dan keluar). Hanya admin dan super.
   Mutasi tidak bisa dihapus atau diubah; salah catat dibetulkan dengan mutasi lawan. Sisa dihitung server. */
import { t, angka } from "/i18n.js";
import { esc, nanti, hantuHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { kirim, daftar, jendela, gagalHtml, tglHtml, pilHtml, tombolHtml, tanpaKosong, hariIni, pesanHtml } from "/sekretariat_umum.js";

const kecilHtml = (teks) => (teks ? `<small>${esc(teks)}</small>` : "");

export function pasang(el) {
  let baris = [], kartu = null;
  const w = () => el.querySelector("[data-daftar]"), st = () => el.querySelector("[data-st]"), wk = () => el.querySelector("[data-kartu]");
  const rangka = () => {
    el.innerHTML = exHtml({ ikon: "koper", topik: t("sek.tab.barang"), judulHtml: esc(t("sek.b.judul")), subHtml: esc(t("sek.b.sub")), aksiHtml: tombolHtml("sek-aksi", "baru", "sek.b.baru", "tambah", "jm-tbl-utama"),
      isiHtml: `<div class="sek-status" data-st aria-live="polite"></div><div data-daftar>${hantuHtml(4)}</div>` }) + '<div data-kartu class="sek-susun"></div>';
  };
  const lukis = () => daftar(w(), { baris, kosong: "sek.b.kosong", satuan: "sek.u.barang", kolom: [
    { j: t("sek.k.barang"), h: (r) => `${esc(r.nama)}${kecilHtml(r.catatan)}` },
    { j: t("sek.k.sisa"), h: (r) => `<span class="sek-angka">${esc(angka(r.sisa))} ${esc(r.satuan)}</span>` },
    { j: t("sek.k.aksi"), h: (r) => `<div class="sek-aksi">${tombolHtml("sek-mutasi", r.id, "sek.b.catat", "transaksi", "jm-tbl-kecil")}${tombolHtml("sek-kartu", r.id, "sek.b.kartu", "kartu", "jm-tbl-kecil")}</div>` }] });
  async function muat() {
    try { baris = (await kirim("/api/sekretariat/barang")).baris || []; } catch (e) { if (w()) w().innerHTML = gagalHtml(e); return; }
    if (el.isConnected && w()) lukis();
  }
  function lukisKartu() {
    if (!kartu) { wk().innerHTML = ""; return; }
    const b = kartu.barang;
    wk().innerHTML = exHtml({ id: "sekKartu", ikon: "kartu", topik: t("sek.b.kartu"), judulHtml: esc(b.nama), subHtml: esc(t("sek.b.kartu_sub", { sisa: angka(b.sisa ?? baris.find((x) => x.id === b.id)?.sisa ?? 0), satuan: b.satuan })),
      aksiHtml: tombolHtml("sek-mutasi", b.id, "sek.b.catat", "transaksi") + tombolHtml("sek-aksi", "tutup", "jm.tutup", "silang"), isiHtml: "<div data-mutasi></div>" });
    daftar(wk().querySelector("[data-mutasi]"), { baris: kartu.mutasi || [], kosong: "sek.b.mutasi_kosong", satuan: "sek.u.mutasi", kolom: [
      { j: t("sek.k.tanggal"), h: (m) => tglHtml(m.tanggal) },
      { j: t("sek.k.jenis"), h: (m) => pilHtml(m.jenis === "masuk" ? "jm-pil-ok" : "jm-pil-warn", t("sek.b.j." + m.jenis)) },
      { j: t("sek.k.jumlah"), h: (m) => `<span class="sek-angka">${esc(angka(m.jumlah))} ${esc(b.satuan)}</span>` },
      { j: t("sek.k.penerima"), h: (m) => esc(m.penerima || "-") },
      { j: t("sek.k.catatan"), h: (m) => esc(m.catatan || "-") },
      { j: t("sek.k.oleh"), h: (m) => esc(m.oleh_nama || "-") }] });
  }
  async function bukaKartu(id, gulir = true) {
    wk().innerHTML = hantuHtml(3);
    try { kartu = await kirim("/api/sekretariat/barang/" + encodeURIComponent(id)); } catch (e) { kartu = null; wk().innerHTML = gagalHtml(e); return; }
    lukisKartu();
    if (gulir) wk().scrollIntoView({ block: "nearest" });
  }
  const baru = () => jendela({ judul: "sek.b.baru", awalan: "sek.b.gb.", medan: [
    { nama: "nama", label: "sek.k.nama_barang", jenis: "teks", wajib: true, min: 2, maks: 160, penuh: true },
    { nama: "satuan", label: "sek.k.satuan", jenis: "teks", wajib: true, maks: 30, bantu: "sek.b.satuan_bantu" },
    { nama: "catatan", label: "sek.k.catatan", jenis: "panjang", maks: 500 }],
    jalan: async (d) => { await kirim("/api/sekretariat/barang", "POST", tanpaKosong(d)); st().innerHTML = pesanHtml("ok", t("sek.b.tercatat")); await muat(); } });
  const mutasi = (r) => jendela({ judul: "sek.b.catat", awalan: "sek.b.g.", isiHtml: () => `<p>${esc(t("sek.b.catat_isi", { nama: r.nama, sisa: angka(r.sisa), satuan: r.satuan }))}</p>`, medan: [
    { nama: "jenis", label: "sek.k.jenis", jenis: "pilih", wajib: true, opsi: ["masuk", "keluar"].map((j) => [j, t("sek.b.j." + j)]) },
    { nama: "jumlah", label: "sek.k.jumlah", jenis: "angka", wajib: true, min: 1, maks: 1000000, bulat: true },
    { nama: "tanggal", label: "sek.k.tanggal", jenis: "tanggal", wajib: true, nilai: hariIni() },
    { nama: "penerima", label: "sek.k.penerima", jenis: "teks", min: 2, maks: 160, bantu: "sek.b.penerima_bantu" },
    { nama: "catatan", label: "sek.k.catatan", jenis: "panjang", maks: 500 }],
    jalan: async (d) => {
      await kirim(`/api/sekretariat/barang/${r.id}/mutasi`, "POST", tanpaKosong(d));
      st().innerHTML = pesanHtml("ok", t("sek.b.mutasi_ok"));
      await muat();
      if (kartu?.barang.id === r.id) await bukaKartu(r.id, false);
    } });

  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const cari = (id) => baris.find((r) => String(r.id) === id);
    if (b.dataset.sekAksi === "baru") baru();
    else if (b.dataset.sekAksi === "tutup") { kartu = null; lukisKartu(); }
    else if (b.dataset.sekMutasi) mutasi(cari(b.dataset.sekMutasi));
    else if (b.dataset.sekKartu) bukaKartu(b.dataset.sekKartu);
    else if (b.dataset.aksi === "ulang") { w().innerHTML = hantuHtml(4); muat(); }
  });
  document.addEventListener("jm:bahasa", () => { if (el.isConnected) nanti(() => { rangka(); lukis(); lukisKartu(); }); });
  rangka();
  return muat();
}
