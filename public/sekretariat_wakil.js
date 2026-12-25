/* Tab Perwakilan rapat di /sekretariat: siapa mewakili METI di rapat pihak lain, cadangannya, dan laporan sesudah rapat.
   Admin menambah dan mengubah; wakil dan cadangan menulis laporan. Pengurus hanya melihat rapat yang menunjuk dirinya (disaring server). */
import { t } from "/i18n.js";
import { esc, ikon, nanti, hantuHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { kirim, daftar, tampilBaris, jendela, gagalHtml, tglHtml, pilHtml, tombolHtml, tanpaKosong, pesanHtml } from "/sekretariat_umum.js";

const STATUS = ["rencana", "ditugaskan", "selesai", "batal"], PIL = { ditugaskan: "jm-pil-warn", selesai: "jm-pil-ok", batal: "jm-pil-bad" };
const kecilHtml = (teks) => (teks ? `<small>${esc(teks)}</small>` : "");

export function pasang(el, saya) {
  const adm = ["admin", "super"].includes(saya.peran);
  let baris = [], status = "", pilihan = null;
  const w = () => el.querySelector("[data-daftar]"), st = () => el.querySelector("[data-st]");
  const rangka = () => {
    el.innerHTML = exHtml({ ikon: "orang", topik: t("sek.tab.perwakilan"), judulHtml: esc(t("sek.w.judul")), subHtml: esc(t(adm ? "sek.w.sub" : "sek.w.sub_saya")),
      aksiHtml: adm ? tombolHtml("sek-aksi", "tempel", "sek.w.tempel", "teks") + tombolHtml("sek-aksi", "baru", "sek.w.baru", "tambah", "jm-tbl-utama") : "",
      isiHtml: `<div class="sek-alat">${pilihHtml({ id: "sekWStatus", ikon: "status", label: t("sek.k.status"), opsi: [["", t("sek.semua_status")], ...STATUS.map((s) => [s, t("sek.w.s." + s)])], nilai: status })}</div>
        <div class="sek-status" data-st aria-live="polite"></div><div data-daftar>${hantuHtml(4)}</div>` });
  };
  const waktuHtml = (r) => `${tglHtml(r.tanggal)}${r.selesai && r.selesai !== r.tanggal ? ` ${esc(t("sek.sampai"))} ${tglHtml(r.selesai)}` : ""}${kecilHtml(r.jam ? `${r.jam} ${r.zona || ""}`.trim() : "")}`;
  const aksiHtml = (r) => `<div class="sek-aksi">${adm ? tombolHtml("sek-ubah", r.id, "sek.ubah", "ubah", "jm-tbl-kecil") : ""}${(adm || r.wakil || r.cadangan) && r.status !== "batal" ? tombolHtml("sek-lapor", r.id, r.laporan ? "sek.w.lapor_ubah" : "sek.w.lapor", "kutip", "jm-tbl-kecil") : ""}</div>`;
  const lukis = () => daftar(w(), { baris, kosong: status ? "sek.w.kosong_saring" : adm ? "sek.w.kosong" : "sek.w.kosong_saya", satuan: "sek.u.rapat", idBaris: (r) => "perwakilan-" + r.id, kolom: [
    { j: t("sek.k.rapat"), h: (r) => `${esc(r.judul)}${kecilHtml(r.tempat)}${r.laporan ? `<details class="sek-lap"><summary>${ikon("kutip", 16)}${esc(t("sek.w.laporan"))}</summary><p>${esc(r.laporan)}</p></details>` : ""}` },
    { j: t("sek.k.waktu"), h: waktuHtml },
    { j: t("sek.k.wakil"), h: (r) => `${esc(r.wakil_nama || "-")}${kecilHtml(r.cadangan_nama ? t("sek.w.cadangan", { nama: r.cadangan_nama }) : "")}` },
    { j: t("sek.k.batas_jawab"), h: (r) => tglHtml(r.batas_jawab) },
    { j: t("sek.k.status"), h: (r) => pilHtml(PIL[r.status] || "", t("sek.w.s." + r.status)) },
    { j: t("sek.k.aksi"), h: aksiHtml }] });
  async function muat(sorot) {
    try { baris = (await kirim("/api/sekretariat/perwakilan" + (status ? "?status=" + encodeURIComponent(status) : ""))).baris || []; } catch (e) { if (w()) w().innerHTML = gagalHtml(e); return; }
    if (!el.isConnected || !w()) return;
    lukis();
    const id = sorot ?? (/^#perwakilan-(\d+)$/.exec(location.hash) || [])[1], tr = id && tampilBaris(w(), (r) => String(r.id) === String(id));
    if (tr) { tr.classList.add("sek-sorot"); tr.scrollIntoView({ block: "center" }); }
  }
  /* pilihan akun dan surat tugas: diambil sekali saat formulir pertama dibuka; gagal berarti daftarnya kosong dan nama diketik */
  async function ambilPilihan() {
    if (pilihan) return pilihan;
    const [meta, tugas, masuk] = await Promise.all([kirim("/api/persuratan").catch(() => null), kirim("/api/persuratan/keluar?jenis=tugas").catch(() => null), kirim("/api/persuratan/masuk").catch(() => null)]);
    return (pilihan = { orang: meta?.penerima || [], tugas: (tugas?.baris || []).filter((s) => s.status !== "batal"), masuk: masuk?.baris || [] });
  }
  async function formulir(r, usulan, isiHtml) {
    const p = await ambilPilihan(), v = { ...(usulan ? { judul: usulan.perihal, tanggal: usulan.tanggal, selesai: usulan.selesai, jam: usulan.jam, zona: usulan.zona, tempat: usulan.tempat, batas_jawab: usulan.batas_jawab } : {}), ...(r || {}) };
    const akun = (nama) => ({ nama, label: "sek.k." + nama, jenis: "pilih", nomor: true, nilai: v[nama] ?? "", opsi: [["", t("sek.w.bukan_akun")], ...p.orang.map((x) => [x.id, x.nama])] });
    jendela({ judul: r ? "sek.w.ubah" : "sek.w.baru", isiHtml: isiHtml || (() => ""), medan: [
      { nama: "judul", label: "sek.k.judul", jenis: "teks", wajib: true, min: 3, maks: 200, nilai: v.judul, penuh: true },
      { nama: "tanggal", label: "sek.k.tanggal", jenis: "tanggal", wajib: true, nilai: v.tanggal }, { nama: "selesai", label: "sek.k.selesai", jenis: "tanggal", nilai: v.selesai },
      { nama: "jam", label: "sek.k.jam", jenis: "jam", nilai: v.jam }, { nama: "zona", label: "sek.k.zona", jenis: "pilih", wajib: true, nilai: v.zona || "WIB", opsi: ["WIB", "WITA", "WIT"].map((z) => [z, z]) },
      { nama: "tempat", label: "sek.k.tempat", jenis: "teks", maks: 200, nilai: v.tempat, penuh: true }, { nama: "batas_jawab", label: "sek.k.batas_jawab", jenis: "tanggal", nilai: v.batas_jawab, bantu: "sek.w.batas_bantu" },
      akun("wakil_akun"), { nama: "wakil_nama", label: "sek.k.wakil_nama", jenis: "teks", min: 2, maks: 160, nilai: v.wakil_akun ? "" : v.wakil_nama, bantu: "sek.w.nama_bantu" },
      akun("cadangan_akun"), { nama: "cadangan_nama", label: "sek.k.cadangan_nama", jenis: "teks", min: 2, maks: 160, nilai: v.cadangan_akun ? "" : v.cadangan_nama },
      ...(p.masuk.length ? [{ nama: "masuk_id", label: "sek.k.masuk_id", jenis: "pilih", nomor: true, penuh: true, nilai: v.masuk_id ?? "", opsi: [["", t("sek.w.tanpa_surat")], ...p.masuk.map((s) => [s.id, `${s.agenda || s.id}, ${s.perihal}`])] }] : []),
      ...(p.tugas.length ? [{ nama: "tugas_id", label: "sek.k.tugas_id", jenis: "pilih", nomor: true, penuh: true, nilai: v.tugas_id ?? "", opsi: [["", t("sek.w.tanpa_surat")], ...p.tugas.map((s) => [s.id, `${s.nomor || t("sek.w.belum_nomor")}, ${s.perihal}`])] }] : []),
      ...(r?.status === "selesai" ? [] : [{ nama: "status", label: "sek.k.status", jenis: "pilih", wajib: true, nilai: v.status || "rencana", opsi: ["rencana", "ditugaskan", "batal"].map((s) => [s, t("sek.w.s." + s)]) }])],
      jalan: async (d) => {
        // akun terpilih: namanya diambil dari daftar akun, bukan dari ketikan
        for (const k of ["wakil", "cadangan"]) if (d[k + "_akun"]) d[k + "_nama"] = p.orang.find((x) => x.id === d[k + "_akun"])?.nama ?? d[k + "_nama"];
        const h = r ? await kirim("/api/sekretariat/perwakilan/" + r.id, "PATCH", d) : await kirim("/api/sekretariat/perwakilan", "POST", tanpaKosong(d));
        st().innerHTML = pesanHtml("ok", t(r ? "sek.tersimpan" : "sek.w.tercatat"));
        await muat(h.id);
      } });
  }
  const lapor = (r) => jendela({ judul: "sek.w.lapor", tombol: "sek.w.lapor_kirim", ik: "kutip", isiHtml: () => `<p>${esc(t("sek.w.lapor_isi", { judul: r.judul }))}</p>`,
    medan: [{ nama: "laporan", label: "sek.w.laporan", jenis: "panjang", wajib: true, min: 10, maks: 4000, nilai: r.laporan, bantu: "sek.w.lapor_bantu" }],
    jalan: async (d) => { await kirim(`/api/sekretariat/perwakilan/${r.id}/laporan`, "POST", d); st().innerHTML = pesanHtml("ok", t("sek.w.lapor_ok")); await muat(r.id); } });

  el.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const cari = (id) => baris.find((r) => String(r.id) === id);
    if (b.dataset.sekAksi === "baru") formulir(null);
    else if (b.dataset.sekAksi === "tempel") { const m = await import("/persuratan_urai.js"); m.tempelUndangan((u) => formulir(null, u, () => m.usulanHtml(u))); }
    else if (b.dataset.sekUbah) formulir(cari(b.dataset.sekUbah));
    else if (b.dataset.sekLapor) lapor(cari(b.dataset.sekLapor));
    else if (b.dataset.aksi === "ulang") { w().innerHTML = hantuHtml(4); muat(); }
  });
  el.addEventListener("change", (e) => { if (e.target.id === "sekWStatus") { status = e.target.value; nanti(() => { w().innerHTML = hantuHtml(4); muat(); }); } });
  document.addEventListener("jm:bahasa", () => { if (el.isConnected) nanti(() => { rangka(); lukis(); }); });
  addEventListener("hashchange", () => { if (/^#perwakilan-\d+$/.test(location.hash) && w()) muat(); });
  rangka();
  return muat();
}
