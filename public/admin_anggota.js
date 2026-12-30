/* /admin: tab Anggota METI. Data pribadi: dimuat dari /api/admin/anggota-meti (hanya pengurus ke atas), disaring dan diurut di peramban.
   Cari, chip saringan, urut, halaman (50 baris), pilih banyak, dan CSV diurus tabel bersama (admin_tabel.js).
   Admin dan super mendapat lima bagian (SURAT-ANGGOTA-UNIT.md §4): Daftar, Muat data, Calon anggota, Akun, Angka resmi. Kurator hanya melihat Daftar.
   INP: bagian aktif berubah seketika; isi bagian menyusul lewat nanti(). */
import { t, ada, kamusMalas } from "/i18n.js";
import { esc, api, nanti, hantuHtml, galatHtml, galatTeks, ikon } from "/inti/umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { namaBaku } from "/inti/nama_baku.js";
import { formHtml, bacaForm, tampilGalat, pasangSaran, TH_FORM as TAHUN } from "/admin_anggota_form.js";

const JENIS = ["individu", "utama", "perusahaan", "organisasi", "koperasi", "baru-registrasi"];
const ORG = ["utama", "perusahaan", "organisasi", "koperasi"];
const aman = (u) => (/^https?:\/\//i.test(u) ? u : "");
const awal = (n) => String(n || "").replace(/^(pt|cv|ud)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const STATUS = ["aktif", "pasif", "tidak-ditemukan", "nonaktif", "wafat"];
/* bagian selain Daftar dimuat saat dibuka, bersama kamusnya: pembaca Excel dan layar kelola tidak ikut diunduh tab lain */
const muatModul = () => Promise.all([import("/admin_anggota_muat.js"), kamusMalas("/admin_anggota_muat.js")]).then(([m]) => m);
const kelolaModul = () => Promise.all([import("/admin_anggota_kelola.js"), kamusMalas("/admin_anggota_kelola.js")]).then(([m]) => m);
const BAGIAN = [["daftar", "direktori", async () => daftarAnggota], ["muat", "unggah", () => muatModul().then((m) => m.panelMuat)], ["calon", "daftar2", () => kelolaModul().then((m) => m.panelCalon)],
  ["akun", "kunci", () => kelolaModul().then((m) => m.panelAkunMassal)], ["angka", "grafik", () => kelolaModul().then((m) => m.panelAngka)]];

export function panelAnggota(panel, o) {
  if (!o.boleh) return daftarAnggota(panel, o);
  const dariUrl = new URLSearchParams(location.search).get("bagian");
  panel.innerHTML = `<div class="jm-tab jm-tab-rata" role="tablist" aria-label="${esc(t("akg.tab"))}">${BAGIAN.map(([k, ik]) => `<button type="button" role="tab" data-akg-bagian="${esc(k)}" aria-selected="false">${ikon(ik, 16)}<span>${esc(t("akg.t." + k))}</span></button>`).join("")}</div><div data-akg-host></div>`;
  const host = panel.querySelector("[data-akg-host]");
  function buka(k) {
    for (const b of panel.querySelectorAll("[data-akg-bagian]")) b.setAttribute("aria-selected", String(b.dataset.akgBagian === k)); // chrome urgent
    const q = new URLSearchParams(location.search);
    q.set("bagian", k);
    history.replaceState(null, "", location.pathname + "?" + q);
    // wadah baru tiap pindah bagian: pendengar bagian lama ikut terbuang
    const isi = document.createElement("div");
    host.replaceChildren(isi);
    if (k !== "daftar") isi.innerHTML = hantuHtml(4);
    BAGIAN.find((x) => x[0] === k)[2]().then((bagian) => { if (isi.isConnected) { isi.replaceChildren(); bagian(isi, { ...o, buka }); } }, () => { if (isi.isConnected) isi.innerHTML = galatHtml("jaringan"); });
  }
  let kini = null;
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("[data-akg-bagian]");
    if (b && b.getAttribute("aria-selected") !== "true") { kini = b.dataset.akgBagian; buka(kini); }
    else if (e.target.closest('[data-akg-host] > div > .jm-galat [data-aksi="ulang"]')) buka(kini); // modul bagian gagal dimuat
  });
  kini = BAGIAN.some((x) => x[0] === dariUrl) ? dariUrl : "daftar";
  buka(kini);
}

// nilai iuran di data: "1", "Sudah", "FREE", nomor seri tanggal bayar; kosong, "0", atau nomor telepon nyasar = belum
const bayar = (r, th) => { const v = r.iuran && r.iuran[th]; return v != null && v !== "" && v !== 0 && v !== "0" && !/\s\d/.test(String(v)); };
const label = (awalan, v) => (ada(awalan + v) ? t(awalan + v) : v || "");

function daftarAnggota(panel, { boleh, kabari }) {
  const S = { semua: null, konfirm: null, ctl: null, tampilNo: true };
  let tabel = null;
  const $ = (id) => panel.querySelector("#" + id);

  panel.innerHTML = `<div id="mHost"></div>`;
  const host = panel.firstElementChild;
  host.addEventListener("click", klik);
  host.addEventListener("submit", (e) => { if (e.target.id === "mFormIsi") { e.preventDefault(); simpan(e.target); } });
  muat();

  async function muat() {
    if (S.ctl) S.ctl.abort();
    S.ctl = new AbortController();
    if (!tabel) host.innerHTML = hantuHtml(5);
    try {
      const d = await api("/api/admin/anggota-meti", { signal: S.ctl.signal });
      S.semua = Array.isArray(d) ? d : d.baris || [];
      S.penyunting = !Array.isArray(d) && d.penyunting === true;
      S.semua.forEach((r, i) => { r._i = i; { const b = namaBaku(r.nama); r.nama = b.nama.replace(/\b(PT|CV|UD)\.(?=\s)/gi, (m, k) => k.toUpperCase()); r._awalan = b.jenis; if (r.nama_lama) r.nama_lama = namaBaku(r.nama_lama).nama; } });
      S.tampilNo = S.semua.some((r) => r.no_anggota);
    } catch (e) {
      if (e.name === "AbortError") return;
      tabel = null;
      host.innerHTML = boleh && ["tidak_ditemukan", "tidak-ada"].includes(e.kode) ? `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t("akg.daftar_kosong"))}</p><button type="button" class="jm-tbl" data-akg-bagian="muat">${ikon("unggah", 16)}<span>${esc(t("akg.t.muat"))}</span></button></div>` : galatHtml(e.kode || "umum");
      return;
    }
    nanti(() => (tabel ? tabel.perbarui(S.semua) : rangka()));
  }

  function rangka() {
    host.innerHTML = `
      ${S.penyunting ? `<div class="jm-bar jm-adm-bar1"><button type="button" class="jm-tbl jm-tbl-utama" data-m="baru">${ikon("tambah", 18)}${esc(t("adm.anggota.form.tambah"))}</button></div>` : ""}
      <div id="mDaftar" aria-live="polite"></div>
      <dialog class="jm-lembar" id="mLembar" aria-labelledby="mLembarJudul"></dialog>
      <dialog class="jm-modal" id="mForm" aria-labelledby="mFormJudul"></dialog>`;
    const kolCsv = ["no_anggota", "jenis", "status", "tahun_daftar", "nama", "nama_lama", "pic", "jabatan", "instansi", "telepon", "seluler", "hotline", "surel"];
    tabel = pasangTabel($("mDaftar"), {
      baris: S.semua, per: 50, cari: true, url: true, kolom, idBaris: (r) => r._i, kelas: "jm-adm-tabel", satuan: "jm.pag.u.anggota", kosong: "jm.kosong.cocok", awal: { k: "no_anggota", arah: 1 },
      csv: boleh ? { nama: "anggota-meti", kepala: [...kolCsv, ...TAHUN.map((th) => "iuran_" + th)], baris: (r) => [...kolCsv.map((k) => r[k]), ...TAHUN.map((th) => (bayar(r, th) ? 1 : 0))] } : false,
      aksi: boleh ? [{ k: "csv", label: t("tbl.csv_terpilih"), ikon: "csv", jalankan: (isi, unduh) => unduh(isi) }] : null,
    });
  }

  const identitas = (r) => {
    const sub = [r.instansi, r.jabatan].filter(Boolean).join(", ");
    return `<span class="jm-adm-id"><button type="button" class="jm-adm-nm" data-m="profil" data-i="${r._i}" aria-label="${esc(t("adm.anggota.buka", { nama: r.nama }))}"><strong>${esc(r.nama)}</strong></button>`
      + (r.nama_lama ? `<small class="jm-adm-lama">${esc(t("adm.anggota.dahulu", { nama: r.nama_lama }))}</small>` : "")
      + (sub ? `<small>${esc(sub)}</small>` : "") + "</span>";
  };
  const pilJenis = (j, aw) => `<span class="jm-pil jm-adm-jn${j === "utama" ? " jm-pil-ok" : ""}">${esc(label("adm.anggota.jenis.", j))}</span>` + (aw && !(aw === "utama" && j === "utama") ? `<span class="jm-pil jm-adm-jn">${esc(t("adm.anggota.awalan." + aw))}</span>` : "");
  const orgTd = (r) => {
    const nm = r.org_id ? `<a href="/direktori?tampil=lembaga&amp;id=${encodeURIComponent(r.org_id)}"><strong>${esc(r.nama)}</strong></a>` : `<button type="button" data-m="profil" data-i="${r._i}" aria-label="${esc(t("adm.anggota.buka", { nama: r.nama }))}"><strong>${esc(r.nama)}</strong></button>`;
    return `<span class="jm-adm-lg"><span class="jm-adm-ava" aria-hidden="true">${esc(awal(r.nama))}</span><span class="jm-adm-id">${nm}${r.nama_lama ? `<small class="jm-adm-lama">${esc(t("adm.anggota.dahulu", { nama: r.nama_lama }))}</small>` : ""}</span></span>`;
  };
  const centang = (r, th) => (bayar(r, th) ? `${ikon("centang", 16)}<span class="sr">${esc(t("adm.anggota.lunas"))}</span>` : `<span aria-hidden="true">-</span><span class="sr">${esc(t("adm.anggota.belum"))}</span>`);

  /* satu baris: item pertama berikon, sisanya di balik tombol +n */
  const garisKontak = (isi) => {
    const [p1, ...sisa] = isi;
    return `<span class="jm-adm-kt"><span class="jm-adm-k1">${ikon(p1[1], 16)}${p1[0]}</span>${sisa.map((x) => `<span class="jm-adm-k1 jm-adm-k2" hidden>${ikon(x[1], 16)}${x[0]}</span>`).join("")}${sisa.length ? `<button type="button" class="jm-adm-lebih" data-m="lebih" aria-expanded="false" title="${esc(t("adm.anggota.k.lainnya", { n: sisa.length }))}">+${sisa.length}</button>` : ""}</span>`;
  };
  const pecah = (v) => String(v || "").split(/[;,/]+/).map((x) => x.trim()).filter(Boolean);
  const kontakTd = (r) => {
    /* pemilik 7 Nov 2026: kontak tampil penuh (layar hanya untuk pengurus ke atas). Surel = mailto, nomor = tel, hotline berpil label. */
    const baris = [
      ...pecah(r.surel).filter((x) => x.includes("@")).map((x) => [`<a href="mailto:${esc(x)}">${esc(x)}</a>`, "surel"]),
      ...[...pecah(r.seluler), ...pecah(r.telepon)].map((x) => [`<a href="tel:${esc(x.replace(/[^\d+]/g, ""))}">${esc(x)}</a>`, "ponsel"]),
      ...pecah(r.hotline).map((x) => [`<a href="tel:${esc(x.replace(/[^\d+]/g, ""))}" title="${esc(t("adm.anggota.k.hotline"))}">${esc(x)}</a>`, "ponsel"]),
    ];
    return baris.length ? garisKontak(baris) : `<span class="jm-adm-mati" title="${esc(t("adm.anggota.kontak_kosong"))}">-</span>`;
  };
  const statusTd = (r) => `<span class="jm-pil ${r.status === "aktif" ? "jm-pil-ok" : r.status === "nonaktif" || r.status === "wafat" ? "jm-pil-bad" : "jm-pil-warn"}">${esc(label("adm.anggota.status.", r.status))}</span>`;
  const situsTd = (r) => (r.situs || []).map(aman).filter(Boolean).slice(0, 2).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t("adm.anggota.k.situs"))}" title="${esc(u)}">${ikon("tautan", 18)}</a>`).join("") || "-";
  const aksiTd = (r) => (S.konfirm === r._i
    ? `<span class="jm-adm-konfirm" role="alert">${esc(t("adm.anggota.hapus_tanya", { nama: r.nama }))}<button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-m="hapus-ya" data-i="${r._i}">${esc(t("adm.anggota.hapus_ya"))}</button><button type="button" class="jm-tbl jm-tbl-kecil" data-m="hapus-batal">${esc(t("jm.batal"))}</button></span>`
    : `<span class="jm-adm-acts"><button type="button" class="jm-tbl jm-tbl-kecil" data-m="ubah" data-i="${r._i}" aria-label="${esc(t("adm.anggota.ubah_aksi", { nama: r.nama }))}">${ikon("ubah", 16)}</button><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-m="hapus" data-i="${r._i}" aria-label="${esc(t("adm.anggota.hapus_aksi", { nama: r.nama }))}">${ikon("tutup", 16)}</button></span>`);
  const tahunBayar = (r) => TAHUN.filter((th) => bayar(r, th));
  const iuranTd = (r) => { const ya = tahunBayar(r); return ya.length ? `<span class="jm-adm-thn">${ya.map((th) => `<span class="jm-adm-ok" title="${esc(t("adm.anggota.iuran_th", { th }))}">${ikon("centang", 14)}${th.slice(2)}</span>`).join("")}</span>` : `<span class="jm-adm-mati">${esc(t("adm.anggota.belum"))}</span>`; };

  /* susunan kolom mengikuti saringan jenis (satu jenis lembaga = kolom PIC dan situs); kolom tersembunyi tetap bisa disaring */
  function kolom(st) {
    const j = st.pil.filter(([k]) => k === "jenis").map(([, v]) => v);
    const org = j.length === 1 && ORG.includes(j[0]), semuaJ = j.length !== 1;
    const K = (k, kunci, tampil, o = {}) => ({ k, judul: t(kunci), tampil, ...o });
    return [
      K("no_anggota", "adm.anggota.k.no", (r) => (r.no_anggota ? esc(r.no_anggota) : `<span class="jm-adm-mati" title="${esc(t("adm.anggota.no_kosong"))}">-</span>`), { kls: "jm-nowrap jm-adm-c-no", sembunyi: !S.tampilNo || org }),
      K("nama", "adm.anggota.k.nama", org ? orgTd : identitas, { kls: "jm-adm-nama jm-adm-c-nama", teks: (r) => [r.nama, r.nama_lama, r.instansi, r.jabatan].filter(Boolean).join(" ") }),
      ...(org ? [K("pic", "adm.anggota.k.pic", (r) => esc(r.pic || "-"))] : []),
      K("jenis", "adm.anggota.f.jenis", (r) => pilJenis(r.jenis, r._awalan), { kls: "jm-adm-c-jenis", saring: true, label: (v) => label("adm.anggota.jenis.", v), sembunyi: !semuaJ }),
      K("kontak", "adm.anggota.k.kontak", kontakTd, { kls: "jm-adm-kontak jm-adm-c-kontak", urut: false, teks: (r) => [r.surel, r.seluler, r.telepon, r.hotline].filter(Boolean).join(" ") }),
      ...(org ? [K("situs", "adm.anggota.k.situs", situsTd, { kls: "jm-adm-cek", urut: false, teks: (r) => (r.situs || []).join(" ") })] : []),
      K("iuran", "adm.anggota.f.iuran", iuranTd, { kls: "jm-adm-c-iuran", saring: true, faset: tahunBayar, nilai: (r) => tahunBayar(r).length, label: (th) => t("adm.anggota.iuran_th", { th }) }),
      K("status", "adm.anggota.f.status", statusTd, { kls: "jm-adm-c-status", saring: true, label: (v) => label("adm.anggota.status.", v) }),
      ...(S.penyunting ? [K("aksi", "adm.anggota.k.aksi", aksiTd, { kls: "jm-adm-c-aksi", urut: false, cari: false, csv: false, nilai: () => null })] : []),
    ];
  }

  /* lembar profil: kontak tampil penuh (pengurus sudah sah membukanya) */
  function profil(r) {
    const bar = (k, v) => (v ? `<dt>${esc(t(k))}</dt><dd>${esc(v)}</dd>` : "");
    const dir = r.org_id ? `<a class="jm-tbl" href="/direktori?tampil=lembaga&amp;id=${encodeURIComponent(r.org_id)}">${ikon("direktori", 18)}${esc(t("adm.anggota.ke_direktori"))}</a>` : "";
    return `<header><div><h2 id="mLembarJudul">${esc(r.nama)}</h2>${r.nama_lama ? `<small class="jm-adm-lama">${esc(t("adm.anggota.dahulu", { nama: r.nama_lama }))}</small>` : ""}<p>${pilJenis(r.jenis, r._awalan)} <span class="jm-pil ${r.status === "aktif" ? "jm-pil-ok" : r.status === "nonaktif" ? "jm-pil-bad" : "jm-pil-warn"}">${esc(label("adm.anggota.status.", r.status))}</span></p></div>
      <button type="button" class="jm-tbl jm-tbl-kecil" data-m="tutup" aria-label="${esc(t("jm.tutup"))}">${ikon("tutup", 18)}</button></header>
      <dl>${bar("adm.anggota.k.no", r.no_anggota)}${bar("adm.anggota.k.tahun", r.tahun_daftar)}${bar("adm.anggota.k.instansi", r.instansi)}${bar("adm.anggota.k.jabatan", r.jabatan)}${bar("adm.anggota.k.alamat", r.alamat)}${bar("adm.anggota.k.surel", r.surel)}${bar("adm.anggota.k.seluler", r.seluler)}${bar("adm.anggota.k.telepon", r.telepon)}${bar("adm.anggota.k.faks", r.faks)}${bar("adm.anggota.k.hotline", r.hotline)}${bar("adm.anggota.k.pic", r.pic)}${bar("adm.anggota.k.situs", (r.situs || []).filter(aman).join(" "))}</dl>
      <h3>${esc(t("adm.anggota.riwayat"))}</h3><ul class="jm-adm-riwayat">${TAHUN.map((th) => `<li class="${bayar(r, th) ? "jm-adm-ok" : ""}"><span>${th}</span>${centang(r, th)}</li>`).join("")}</ul>${dir}`;
  }

  function klik(e) {
    const d = e.target;
    if (d.id === "mLembar" || d.id === "mForm") { d.close(); return; }
    const b = d.closest("button");
    if (!b) {
      const tr = d.closest("tr[data-id]");
      if (tr && !d.closest("a,label,input")) bukaProfil(Number(tr.dataset.id));
      return;
    }
    if (b.dataset.aksi === "ulang") { muat(); return; }
    switch (b.dataset.m) {
      case "lebih": { const w = b.parentNode; w.querySelectorAll("[hidden]").forEach((x) => { x.hidden = false; }); w.classList.add("jm-adm-kt-buka"); b.remove(); break; }
      case "profil": bukaProfil(Number(b.dataset.i)); break;
      case "tutup": $("mLembar").close(); break;
      case "baru": bukaForm(null); break;
      case "ubah": bukaForm(S.semua[Number(b.dataset.i)]); break;
      case "form-tutup": $("mForm").close(); break;
      case "hapus": S.konfirm = Number(b.dataset.i); nanti(() => tabel.muatUlang()); break;
      case "hapus-batal": S.konfirm = null; nanti(() => tabel.muatUlang()); break;
      case "hapus-ya": hapus(S.semua[Number(b.dataset.i)]); break;
    }
  }

  /* tambah/ubah/hapus: server menghakimi; layar memuat ulang daftar lalu mengabari */
  function bukaForm(r) {
    const dlg = $("mForm");
    if (!dlg) return;
    dlg.innerHTML = formHtml(r, { jenis: JENIS, status: STATUS, bayar });
    if (!dlg.open) dlg.showModal();
    dlg.querySelector("#f_nama").focus();
    pasangSaran(dlg);
  }
  async function simpan(form) {
    const { badan, galat } = bacaForm(form);
    tampilGalat(form, galat);
    if (Object.keys(galat).length) return;
    const id = form.dataset.id, kirim = form.querySelector("#mFormKirim");
    kirim.disabled = true;
    try {
      await api(id ? "/api/admin/anggota-meti/" + encodeURIComponent(id) : "/api/admin/anggota-meti", { metode: id ? "PATCH" : "POST", badan });
    } catch (e) {
      kirim.disabled = false;
      form.querySelector("#g__").textContent = galatTeks(e.kode || "umum");
      return;
    }
    $("mForm").close();
    kabari("ok", t(id ? "adm.anggota.ubah_ok" : "adm.anggota.tambah_ok"));
    muat();
  }
  async function hapus(r) {
    S.konfirm = null;
    try { await api("/api/admin/anggota-meti/" + encodeURIComponent(r.id), { metode: "DELETE" }); } catch (e) { kabari("galat", galatTeks(e.kode || "umum")); tabel.muatUlang(); return; }
    kabari("ok", t("adm.anggota.hapus_ok"));
    muat();
  }

  function bukaProfil(i) {
    const r = S.semua[i], dlg = $("mLembar");
    if (!r || !dlg) return;
    dlg.innerHTML = profil(r);
    if (!dlg.open) dlg.showModal();
  }
}
