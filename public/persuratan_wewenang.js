/* Bagian Perlu tindakan di /persuratan (docs/perencanaan/SURAT-ANGGOTA-UNIT.md §7): antrean persetujuan surat Ketua Umum dan SK,
   daftar yang perlu ditindaklanjuti (terkirim belum dijawab, surat masuk mendekati batas, disposisi lewat batas), dan wewenang tanda tangan.
   ?lihat=wewenang membuka daftar wewenang, ?lihat=seri membuka surat berseri (persuratan_seri.js).
   Pembuat atau penulis surat tidak bisa menyetujui suratnya sendiri; server yang menegakkan, layar hanya tidak menawarkan tombolnya. */
import { t, tanggal } from "/i18n.js";
import { esc, ikon, hantuHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { kirim, daftar, jendela, gagalHtml, tglHtml, pilHtml, tombolHtml, hariIni, catatHtml, pesanHtml } from "/sekretariat_umum.js";

const sifatHtml = (s) => (s && s !== "biasa" ? ` ${pilHtml(s === "rahasia" ? "jm-pil-bad" : "jm-pil-warn", t("psr.sf." + s))}` : "");
const subjudulHtml = (ik, kunci, n) => `<h3 class="sek-subjudul">${ikon(ik, 18)}<span>${esc(t(kunci))}</span>${n ? pilHtml("jm-pil-warn", String(n)) : ""}</h3>`;

/** w: wadah isi panel persuratan. o: { adm, sup, meta, alamat, ke } dari panelPersuratan. */
export function panelTindakan(w, o) {
  const lihat = new URLSearchParams(location.search).get("lihat");
  w.innerHTML = '<div class="sek-susun" data-pst></div>';
  const el = w.firstElementChild;   // wadah baru tiap kali digambar: pendengar lama ikut terbuang
  if (lihat === "seri") { el.innerHTML = hantuHtml(5); import("/persuratan_seri.js").then((m) => { if (el.isConnected) m.panelSeri(el, o); }); }
  else if (lihat === "wewenang") wewenang(el, o);
  else antrean(el, o);
}
const tautHtml = (href, kunci, ik, kelas = "") => `<a class="jm-tbl ${esc(kelas)}" href="${esc(href)}" data-sr>${ikon(ik, 16)}<span>${esc(t(kunci))}</span></a>`;

/* ---------- antrean persetujuan dan daftar tindakan ---------- */
function antrean(el, { adm, alamat }) {
  let setuju = { saya: null, baris: [] };
  const st = () => el.querySelector("[data-st]");
  const taut = (bag, id, teks) => (adm ? `<a href="${esc(alamat({ bag, id }, true))}" data-sr>${esc(teks || "-")}</a>` : esc(teks || "-"));
  const tautSuratHtml = (bag, id, teks) => taut(bag, id, teks);
  el.innerHTML = exHtml({ ikon: "lencana", topik: t("pst.p.topik"), judulHtml: esc(t("pst.p.judul")), subHtml: '<span data-sub></span>', aksiHtml: tautHtml(alamat({ bag: "tindakan", lihat: "wewenang", seri: "" }), "pst.w.buka", "kunci"),
    isiHtml: `<div class="sek-status" data-st aria-live="polite"></div><div data-setuju>${hantuHtml(3)}</div>` })
    + (adm ? exHtml({ ikon: "lonceng", topik: t("psr.bag.tindakan"), judulHtml: esc(t("pst.t.judul")), subHtml: esc(t("pst.t.sub")), aksiHtml: tautHtml(alamat({ bag: "tindakan", lihat: "seri", seri: "" }), "pst.s.buka", "salin"),
      isiHtml: `<div data-tindak>${hantuHtml(5)}</div>` }) : "");

  const lukisSetuju = () => {
    el.querySelector("[data-sub]").textContent = t(setuju.saya ? "pst.p.sub_" + setuju.saya : "pst.p.sub_admin");
    daftar(el.querySelector("[data-setuju]"), { baris: setuju.baris, kosong: "pst.p.kosong", satuan: "psr.u.surat", kolom: [
      { j: t("pst.k.perihal"), h: (r) => `${tautSuratHtml("keluar", r.id, r.perihal)}${sifatHtml(r.sifat)}` },
      { j: t("pst.k.deret"), h: (r) => esc(r.deret || "-") },
      { j: t("pst.k.tanggal"), h: (r) => tglHtml(r.tanggal) },
      { j: t("pst.k.kepada"), h: (r) => esc((Array.isArray(r.kepada) ? r.kepada.join(", ") : r.kepada) || "-") },
      { j: t("pst.k.aksi"), h: (r) => (r.milik_saya ? pilHtml("", t("pst.p.milik_saya")) : setuju.saya ? tombolHtml("pst-tinjau", r.id, "pst.p.tinjau", "centang", "jm-tbl-kecil jm-tbl-utama") : `<span class="jm-bantu">${esc(t("pst.p.menunggu"))}</span>`) }] });
  };
  const muatSetuju = () => kirim("/api/persuratan/persetujuan").then((d) => { if (el.isConnected) { setuju = { saya: d.saya, baris: d.baris || [] }; lukisSetuju(); } }, (e) => { if (el.isConnected) el.querySelector("[data-setuju]").innerHTML = gagalHtml(e); });
  muatSetuju();

  const tinjau = (r) => jendela({ judul: "pst.p.tinjau", tombol: "pst.p.putuskan", awalan: "pst.g.",
    isiHtml: () => `<dl class="sek-info"><div><dt>${esc(t("pst.k.perihal"))}</dt><dd>${esc(r.perihal)}</dd></div><div><dt>${esc(t("pst.k.kepada"))}</dt><dd>${esc((Array.isArray(r.kepada) ? r.kepada.join(", ") : r.kepada) || "-")}</dd></div><div><dt>${esc(t("pst.k.tanggal"))}</dt><dd>${tglHtml(r.tanggal)}</dd></div></dl>
      <pre class="sek-pra sek-pra-gulir" tabindex="0" aria-label="${esc(t("pst.p.naskah"))}">${esc(r.teks || "")}</pre>`,
    medan: [{ nama: "putusan", label: "pst.p.putusan", jenis: "pilih", wajib: true, opsi: [["setuju", t("pst.p.setuju")], ["tolak", t("pst.p.tolak")]] },
      { nama: "catatan", label: "pst.p.catatan", jenis: "panjang", min: 3, maks: 500, bantu: "pst.p.catatan_bantu" }],
    jalan: async (d) => {
      if (d.putusan === "tolak" && !d.catatan) { const g = new Error("catatan"); g.teks = t("pst.g.catatan_tolak"); g.medan = ["catatan"]; throw g; }
      try { await kirim("/api/persuratan/persetujuan/" + encodeURIComponent(r.id), "POST", { versi: r.versi, putusan: d.putusan, ...(d.catatan ? { catatan: d.catatan } : {}) }); }
      catch (e) { if (e.status === 409) muatSetuju(); throw e; }
      st().innerHTML = pesanHtml("ok", t(d.putusan === "setuju" ? "pst.p.disetujui" : "pst.p.ditolak"));
      await muatSetuju();
    } });

  if (adm) kirim("/api/persuratan/tindakan").then((d) => {
    if (!el.isConnected) return;
    const a = d.belum_dijawab || [], b = d.masuk_mendekati_batas || [], c = d.disposisi_lewat || [], wt = el.querySelector("[data-tindak]");
    wt.innerHTML = `${subjudulHtml("surel", "pst.t.belum_dijawab", a.length)}<div data-t="a"></div>${subjudulHtml("jam", "pst.t.masuk_batas", b.length)}<div data-t="b"></div>${subjudulHtml("bendera", "pst.t.disposisi_lewat", c.length)}<div data-t="c"></div>`;
    daftar(wt.querySelector('[data-t="a"]'), { baris: a, kosong: "pst.t.kosong_a", satuan: "psr.u.surat", per: 5, kolom: [
      { j: t("pst.k.perihal"), h: (r) => `${tautSuratHtml("keluar", r.id, r.perihal)}${sifatHtml(r.sifat)}` },
      { j: t("pst.k.nomor"), h: (r) => `<span class="sek-angka">${esc(r.nomor || "-")}</span>` },
      { j: t("pst.k.dikirim"), h: (r) => tglHtml(r.tgl_kirim) },
      { j: t("pst.k.lama"), h: (r) => `<span class="sek-angka">${esc(t("pst.t.hari", { n: Number(r.hari) || 0 }))}</span>` }] });
    daftar(wt.querySelector('[data-t="b"]'), { baris: b, kosong: "pst.t.kosong_b", satuan: "psr.u.surat", per: 5, kolom: [
      { j: t("pst.k.perihal"), h: (r) => `${tautSuratHtml("masuk", r.id, r.perihal)}${sifatHtml(r.sifat)}` },
      { j: t("pst.k.agenda"), h: (r) => `<span class="sek-angka">${esc(r.agenda || "-")}</span>` },
      { j: t("pst.k.batas_jawab"), h: (r) => `${tglHtml(r.batas_jawab)}${r.batas_jawab < hariIni() ? " " + pilHtml("jm-pil-bad", t("pst.t.lewat")) : ""}` }] });
    daftar(wt.querySelector('[data-t="c"]'), { baris: c, kosong: "pst.t.kosong_c", satuan: "pst.u.disposisi", per: 5, kolom: [
      { j: t("pst.k.perihal"), h: (r) => tautSuratHtml("masuk", r.masuk_id, r.perihal) },
      { j: t("pst.k.nomor"), h: (r) => `<span class="sek-angka">${esc(r.nomor || "-")}</span>` },
      { j: t("pst.k.kepada"), h: (r) => esc(r.kepada_nama || "-") },
      { j: t("pst.k.batas"), h: (r) => tglHtml(r.batas) }] });
  }, (e) => { if (el.isConnected) el.querySelector("[data-tindak]").innerHTML = gagalHtml(e); });

  el.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-pst-tinjau]");
    if (b) tinjau(setuju.baris.find((r) => String(r.id) === b.dataset.pstTinjau));
  });
}

/* ---------- wewenang tanda tangan ---------- */
function wewenang(el, { sup, meta, alamat }) {
  let d = { saya: null, baris: [] };
  const st = () => el.querySelector("[data-st]");
  const boleh = () => sup || d.saya === "utama";
  const statusHtml = (r) => (r.dicabut ? pilHtml("jm-pil-bad", t("pst.w.s.dicabut")) : r.berlaku ? pilHtml("jm-pil-ok", t("pst.w.s.berlaku")) : pilHtml("jm-pil-mati", t(r.mulai > hariIni() ? "pst.w.s.belum" : "pst.w.s.berakhir")));
  const rangka = () => {
    el.innerHTML = exHtml({ ikon: "kunci", topik: t("pst.w.topik"), judulHtml: esc(t("pst.w.judul")), subHtml: esc(t("pst.w.sub")),
      aksiHtml: tautHtml(alamat({ bag: "tindakan", lihat: "", seri: "" }), "psr.kembali", "panah-kiri") + (boleh() ? tombolHtml("pst-aksi", "wewenang-baru", "pst.w.baru", "tambah", "jm-tbl-utama") : ""),
      isiHtml: `${catatHtml("pst.w.catat")}<div class="sek-status" data-st aria-live="polite"></div><div data-daftar>${hantuHtml(3)}</div>` });
  };
  const lukis = (pesan = "") => {
    rangka(); st().innerHTML = pesan;
    daftar(el.querySelector("[data-daftar]"), { baris: d.baris, kosong: "pst.w.kosong", satuan: "pst.u.wewenang", kolom: [
      { j: t("pst.k.pemegang"), h: (r) => `${esc(r.nama || "-")}${r.alasan ? `<small>${esc(r.alasan)}</small>` : ""}` },
      { j: t("pst.k.jenis"), h: (r) => esc(t("pst.w.j." + (r.jenis === "utama" ? "utama" : "pengganti"))) },
      { j: t("pst.k.masa"), h: (r) => esc(r.selesai ? t("pst.w.masa", { mulai: tanggal(r.mulai), selesai: tanggal(r.selesai) }) : t("pst.w.masa_buka", { mulai: tanggal(r.mulai) })) },
      { j: t("pst.k.status"), h: statusHtml },
      { j: t("pst.k.ditetapkan"), h: (r) => `${tglHtml(r.dibuat)}${r.dibuat_nama ? `<small>${esc(r.dibuat_nama)}</small>` : ""}` },
      { j: t("pst.k.aksi"), h: (r) => (!r.dicabut && (sup || (d.saya === "utama" && r.jenis === "pengganti")) ? tombolHtml("pst-cabut", r.id, "pst.w.cabut", "blokir", "jm-tbl-kecil jm-tbl-bahaya") : '<span class="jm-bantu">-</span>') }] });
  };
  const muat = (pesan) => kirim("/api/persuratan/wewenang").then((h) => { if (el.isConnected) { d = { saya: h.saya, baris: h.baris || [] }; lukis(pesan); } }, (e) => { if (el.isConnected) el.querySelector("[data-daftar]").innerHTML = gagalHtml(e); });
  const baru = () => jendela({ judul: "pst.w.baru", tombol: "pst.w.tetapkan", ik: "kunci", awalan: "pst.g.", isiHtml: () => `<p>${esc(t(sup ? "pst.w.baru_isi" : "pst.w.baru_isi_utama"))}</p>`, medan: [
    { nama: "jenis", label: "pst.k.jenis", jenis: "pilih", wajib: true, opsi: (sup ? ["utama", "pengganti"] : ["pengganti"]).map((j) => [j, t("pst.w.j." + j)]), bantu: "pst.w.jenis_bantu" },
    { nama: "akun_id", label: "pst.k.pemegang", jenis: "pilih", wajib: true, nomor: true, opsi: [["", t("pst.w.pilih_orang")], ...(meta?.penerima || []).map((x) => [x.id, x.nama])] },
    { nama: "mulai", label: "pst.w.mulai", jenis: "tanggal", wajib: true, nilai: hariIni() },
    { nama: "selesai", label: "pst.w.selesai", jenis: "tanggal", bantu: "pst.w.selesai_bantu" },
    { nama: "alasan", label: "pst.w.alasan", jenis: "teks", min: 3, maks: 300, penuh: true }],
    jalan: async (v) => { await kirim("/api/persuratan/wewenang", "POST", Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null))); await muat(pesanHtml("ok", t("pst.w.ditetapkan"))); } });
  const cabut = (r) => jendela({ judul: "pst.w.cabut", tombol: "pst.w.cabut", ik: "blokir", awalan: "pst.g.", isiHtml: () => `<p>${esc(t("pst.w.cabut_isi", { nama: r.nama || "-" }))}</p>`,
    jalan: async () => { await kirim(`/api/persuratan/wewenang/${encodeURIComponent(r.id)}/cabut`, "POST", {}); await muat(pesanHtml("ok", t("pst.w.dicabut"))); } });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pstAksi === "wewenang-baru") baru();
    else if (b.dataset.pstCabut) cabut(d.baris.find((r) => String(r.id) === b.dataset.pstCabut));
  });
  rangka();
  muat();
}
