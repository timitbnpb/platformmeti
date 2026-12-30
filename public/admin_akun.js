/* /admin tab Akun: antrean ganti surel, tabel server (cari, saring, urut, CSV, aksi massal), laci rinci per akun, dan buat akun.
   Hak ditegakkan server (jagaSasaran); layar hanya tidak menampilkan yang bukan haknya.
   Sandi sementara dan tautan aktivasi hanya hidup di DOM laci: tampil sekali, dibuang saat laci ditutup.
   INP: laci dan dialog terbuka seketika dengan kerangka; isinya menyusul. */
import { t, ada, angka, tanggal, tanggalDariUnix, jam, kamusMalas } from "/i18n.js";
import { esc, api, ikon, hantuHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { kepalaTab, keadaan } from "/admin_umum.js";
import { PROV } from "/inti/prov_singkat.js";
import { jendelaBorang } from "/inti/borang.js";
import { uraiTempelan } from "/inti/tempel_tabel.js";

const PERAN = ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"];
const STATUS = ["menunggu", "aktif", "nonaktif"];
const DOMAIN = "metiires.or.id";
const ATAS = ["admin", "super"];
const MAKS_TEMPEL = 50; // sama dengan batas server; peran yang boleh lewat jalur ini hanya anggota dan pengurus

/** Tempelan (nama dan surel, urutan bebas; kolom nomor urut atau telepon dilewati) menjadi [{ nama, surel }]. Baris judul dibuang; orang tanpa surel tetap ikut supaya disebut di hasil. */
export function butirAkun(teks) {
  const baris = uraiTempelan(teks);
  if (baris.length && !baris[0].some((s) => s.includes("@")) && baris[0].some((s) => /^(nama|name|surel|e-?mail)\b/i.test(s))) baris.shift();
  return baris.map((b) => ({ nama: b.find((s) => s && !s.includes("@") && !/^[\d\s+().-]+$/.test(s)) ?? "", surel: b.find((s) => s.includes("@")) ?? "" }));
}

/* Cermin jagaSasaran dan aturan peran di server. saya = { id, peran }. */
export function hakBaris(saya, r) {
  const sa = saya.peran === "super", diri = r.id === saya.id;
  const kredensial = !diri && (sa || (saya.peran === "admin" && !ATAS.includes(r.peran)));
  const lihat = sa || r.peran !== "super";
  return {
    kredensial, nama: lihat,
    peran: lihat && !diri && (sa || r.peran !== "admin"),
    status: kredensial,
    sandi: kredensial && r.status !== "nonaktif",
    surel: kredensial,
    dua: kredensial && !!r.dua_langkah,
    taut: kredensial && r.status !== "nonaktif",
    sesi: lihat && !diri,
  };
}

const labelPeran = (p) => (ada("peran." + p) ? t("peran." + p) : p);
const labelStatus = (s) => (ada("status." + s) ? t("status." + s) : s);
const labelProv = (k) => PROV[k]?.[0] || k;
const waktu = (u) => (u ? `${tanggal(tanggalDariUnix(u))} ${jam(u)}` : "-");
const pilHtml = (s) => `<span class="jm-pil ${s === "aktif" ? "jm-pil-ok" : s === "menunggu" ? "jm-pil-warn" : "jm-pil-bad"}">${esc(labelStatus(s))}</span>`;
const opsiHtml = (daftar, label, pilih) => daftar.map((v) => `<option value="${esc(v)}"${v === pilih ? " selected" : ""}>${esc(label(v))}</option>`).join("");
const tombolHtml = (ik, kunci, kelas = "jm-tbl-utama", atributHtml = () => 'type="submit"') => `<button ${atributHtml()} class="jm-tbl ${esc(kelas)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;
const medanHtml = (id, kunci, isiHtml) => `<div class="jm-medan"><label for="${esc(id)}">${esc(t(kunci))}</label>${isiHtml()}</div>`;
const isianHtml = (id, nilai = "", atributHtml = () => "") => `<input class="jm-isian" id="${esc(id)}" name="${esc(id)}" value="${esc(nilai)}" autocomplete="off" ${atributHtml()}>`;
const surelHtml = (id, nilai = "") => isianHtml(id, nilai, () => 'type="email" required maxlength="120" autocapitalize="none" spellcheck="false"');
const alasanHtml = (id) => medanHtml(id, "ak.alasan", () => `<textarea class="jm-isian" id="${esc(id)}" name="alasan" rows="2" required minlength="5" maxlength="200"></textarea>`);
const peranProvHtml = (bisa, peran, prov) => `${medanHtml("akPeran", "admin.f.peran", () => `<select class="jm-pilih" data-ikon="orang" id="akPeran">${opsiHtml(bisa, labelPeran, peran)}</select>`)}
  <div id="akProvKolom"${peran === "wilayah" ? "" : " hidden"}>${medanHtml("akProv", "ak.prov", () => `<select class="jm-pilih" data-ikon="peta" id="akProv">${opsiHtml(Object.keys(PROV), labelProv, prov || "")}</select>`)}</div>`;
const lipatHtml = (ik, kunci, form, isiHtml) => `<details class="jm-ak-lipat"><summary>${ikon(ik, 18)}<span>${esc(t(kunci))}</span></summary><form class="jm-form" data-f="${esc(form)}">${isiHtml()}</form></details>`;

// Isi jejak yang disembunyikan server diganti nama aksinya.
const teksJejak = (x) => (x.ringkas && !x.ringkas.startsWith("(") ? x.ringkas : ada("kam.aksi." + x.aksi) ? t("kam.aksi." + x.aksi) : x.aksi);

export function panelAkun(panel, { peran: peranSaya, kabari }) {
  const saya = { id: 0, peran: peranSaya };
  const sa = peranSaya === "super";
  const peranBisa = sa ? PERAN : PERAN.filter((p) => p !== "super");
  const peranTetap = sa ? PERAN : PERAN.filter((p) => !ATAS.includes(p)); // saringan tetap memuat admin; penetapan tidak
  let tabel = null, terakhir = [], buka = null; // buka = { r, rahasia }

  panel.innerHTML = `<div id="tabAkun">${kepalaTab("orang", "ak.ey", "ak.j", "ak.d")}
    <section id="akAju" aria-live="polite"></section>
    <section id="akLepas" aria-live="polite"></section>
    <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-a="baru">${ikon("tambah", 18)}<span>${esc(t("admin.buat"))}</span></button><button type="button" class="jm-tbl" data-a="banyak">${ikon("salin", 18)}<span>${esc(t("ak.banyak"))}</span></button></div>
    <div id="akDaftar"></div>
    <dialog class="jm-lembar jm-ak-lembar" id="akLaci" aria-labelledby="akJ"></dialog>
    <dialog class="jm-modal" id="akTanya" aria-labelledby="akTanyaJ"></dialog></div>`;
  const host = panel.firstElementChild;
  const $ = (i) => host.querySelector("#" + i);
  const laci = $("akLaci"), tanya = $("akTanya");

  /* ---------- tabel ---------- */
  async function muat({ q, pil, urut, hal, signal }) {
    const p = new URLSearchParams({ hal: String(hal), urut: urut ? (urut.arah < 0 ? "-" : "") + urut.k : "-dibuat" });
    if (q) p.set("cari", q);
    for (const [k, v] of pil) if (k === "peran" || k === "status") p.set(k, v);
    const d = await api("/api/admin/akun?" + p, { signal });
    saya.id = d.saya;
    if (signal) terakhir = d.akun; // tanpa signal = unduh CSV halaman lain: jangan timpa baris yang tampil
    return { baris: d.akun, total: d.total, hitungan: d.hitungan };
  }
  const kolom = [
    { k: "nama", judul: t("admin.nama"), kls: "jm-ak-pecah", tampil: (r) => `<button type="button" class="jm-ak-nm" data-a="buka" data-id="${esc(r.id)}"><strong>${esc(r.nama)}</strong></button>` },
    { k: "surel", judul: t("masuk.surel"), kls: "jm-ak-pecah" },
    { k: "peran", judul: t("admin.f.peran"), saring: true, pilihan: peranBisa, label: labelPeran, tampil: (r) => `${esc(labelPeran(r.peran))}${r.cakupan_prov ? `<small>${esc(labelProv(r.cakupan_prov))}</small>` : ""}` },
    { k: "status", judul: t("admin.f.status"), saring: true, pilihan: STATUS, label: labelStatus, tampil: (r) => `${pilHtml(r.status)}${r.dua_langkah ? `<small>${esc(t("ak.dua"))}</small>` : ""}` },
    { k: "masuk_terakhir", judul: t("admin.k.masuk"), kls: "jm-nowrap", tampil: (r) => esc(r.masuk_terakhir ? tanggal(tanggalDariUnix(r.masuk_terakhir)) : "-") },
    { k: "dibuat", judul: t("ak.dibuat"), kls: "jm-nowrap", tampil: (r) => esc(r.dibuat ? tanggal(tanggalDariUnix(r.dibuat)) : "-") },
  ];
  tabel = pasangTabel($("akDaftar"), {
    muat, per: 50, cari: true, url: true, kolom, kosong: "jm.kosong.cocok", satuan: "jm.pag.u.akun", awal: { k: "dibuat", arah: -1 }, idBaris: (r) => r.id, kelas: "jm-ak-tabel", galatHtml: keadaan,
    csv: { nama: "akun", kepala: [t("admin.nama"), t("masuk.surel"), t("admin.f.peran"), t("admin.f.status"), t("admin.k.masuk"), t("ak.dibuat")], baris: (r) => [r.nama, r.surel, labelPeran(r.peran), labelStatus(r.status), r.masuk_terakhir ? waktu(r.masuk_terakhir) : "", r.dibuat ? waktu(r.dibuat) : ""] },
    aksi: [{ k: "nonaktif", label: t("admin.nonaktifkan"), ikon: "blokir", jalankan: nonaktifMassal }, { k: "usul", label: t("ak.usul"), ikon: "surel", jalankan: usulSurel }],
  });

  /* ---------- konfirmasi (form method=dialog; alasan opsional) ---------- */
  function konfirmasi({ judul, isiHtml, tombol, bahaya, alasan }) {
    tanya.innerHTML = `<form class="jm-form" method="dialog"><h2 id="akTanyaJ">${esc(judul)}</h2>${isiHtml()}${alasan ? alasanHtml("akTanyaAlasan") : ""}
      <div class="jm-aksi"><button class="jm-tbl ${bahaya ? "jm-tbl-bahaya" : "jm-tbl-utama"}" value="ok">${esc(tombol)}</button><button class="jm-tbl" value="batal" formnovalidate>${esc(t("jm.batal"))}</button></div></form>`;
    tanya.returnValue = "";
    tanya.showModal();
    return new Promise((res) => tanya.addEventListener("close", () => res(tanya.returnValue === "ok" ? tanya.querySelector("textarea")?.value.trim() ?? "" : null), { once: true }));
  }
  const daftarHtml = (xs) => `<ul class="jm-ak-nama">${xs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;

  /* ---------- aksi massal ---------- */
  async function nonaktifMassal(isi) {
    const kena = isi.filter((r) => hakBaris(saya, r).status && r.status !== "nonaktif");
    if (!kena.length) { kabari("galat", t("ak.massal_kosong")); return; }
    if ((await konfirmasi({ judul: t("admin.nonaktifkan"), tombol: t("admin.nonaktifkan"), bahaya: true, isiHtml: () => `<p>${esc(t("ak.nonaktif_n", { n: angka(kena.length) }))}</p>${daftarHtml(kena.map((r) => r.nama))}` })) === null) return;
    let n = 0, galat = "";
    for (const r of kena) {
      try { await api("/api/admin/akun/" + r.id, { metode: "PATCH", badan: { status: "nonaktif" } }); n++; } catch (e) { galat = galatTeks(e.kode || "umum"); }
    }
    kabari(galat ? "galat" : "ok", [t("ak.nonaktif_hasil", { n: angka(n), dari: angka(kena.length) }), galat].filter(Boolean).join(" "));
    tabel.muatUlang();
  }
  async function usulSurel(isi) {
    try {
      const d = await api("/api/admin/surel-usul", { metode: "POST", badan: { akun_ids: isi.map((r) => r.id), pratinjau: true } });
      const nama = new Map(isi.map((r) => [r.id, r.nama]));
      const lewatHtml = () => (d.dilewati.length ? `<p class="jm-bantu">${esc(t("ak.usul_lewat"))}</p>${daftarHtml(d.dilewati.map((x) => `${nama.get(x.akun_id)}: ${t("ak.lewat." + x.sebab)}`))}` : "");
      if (!d.usul.length) { await konfirmasi({ judul: t("ak.usul"), tombol: t("jm.tutup"), isiHtml: () => lewatHtml() }); return; }
      const ya = await konfirmasi({ judul: t("ak.usul"), tombol: t("ak.usul_kirim", { n: angka(d.usul.length) }), isiHtml: () => `<p>${esc(t("ak.usul_n", { n: angka(d.usul.length) }))}</p>${daftarHtml(d.usul.map((u) => `${u.orang}: ${u.nama}@${DOMAIN}`))}${lewatHtml()}` });
      if (ya === null) return;
      const h = await api("/api/admin/surel-usul", { metode: "POST", badan: { butir: d.usul.map((u) => ({ akun_id: u.akun_id, nama: u.nama })) } });
      kabari("ok", t("ak.usul_hasil", { n: angka(h.usul.length) }));
    } catch (e) { kabari("galat", galatTeks(e.kode || "umum")); }
  }

  /* ---------- akun pengurus tanpa jabatan aktif (menurut SK); turunkan selalu lewat tombol, tidak otomatis ---------- */
  let lepas = [];
  async function muatLepas() {
    const el = $("akLepas");
    let d;
    try { d = await api("/api/admin/akun?tanpa_jabatan=1&urut=nama"); } catch (e) { el.innerHTML = e.kode === "fitur_belum_aktif" ? "" : pesanHtml("galat", galatTeks(e.kode || "umum")); return; }
    lepas = d.akun;
    el.innerHTML = lepas.length ? `<details class="jm-ak-lipat"><summary>${ikon("orang", 18)}<span>${esc(t("ak.lepas", { n: angka(d.total) }))}</span></summary><p class="jm-bantu">${esc(t("ak.lepas_d"))}</p><div class="jm-ak-aju"><ul>${lepas.map((a) => `<li><div><strong>${esc(a.nama)}</strong><small>${esc(a.surel)}</small></div><div class="jm-sel-aksi">${tombolHtml("silang", "ak.turunkan", "jm-tbl-bahaya", () => `type="button" data-a="turunkan" data-id="${esc(a.id)}"`)}</div></li>`).join("")}</ul></div></details>` : "";
  }
  async function turunkan(id) {
    const a = lepas.find((x) => String(x.id) === id);
    if (!a || (await konfirmasi({ judul: t("ak.turunkan"), tombol: t("ak.turunkan"), bahaya: true, isiHtml: () => `<p>${esc(t("ak.turunkan_tanya", { nama: a.nama }))}</p>` })) === null) return;
    try {
      await api("/api/admin/akun/" + a.id, { metode: "PATCH", badan: { peran: "anggota" } });
      kabari("ok", t("admin.tersimpan"));
      tabel.muatUlang();
    } catch (e) { kabari("galat", galatTeks(e.kode || "umum")); }
    muatLepas();
  }

  /* ---------- pengajuan ganti surel ---------- */
  let aju = [];
  async function muatAju() {
    const el = $("akAju");
    try { aju = (await api("/api/admin/ganti-surel?status=baru")).baris; } catch (e) { el.innerHTML = e.kode === "fitur_belum_aktif" ? "" : pesanHtml("galat", galatTeks(e.kode || "umum")); return; }
    if (!saya.id) saya.id = (await api("/api/admin/akun?hal=1").catch(() => ({ saya: 0 }))).saya;
    el.innerHTML = aju.length ? `<div class="jm-ak-aju"><h3>${ikon("surel", 18)}<span>${esc(t("ak.aju", { n: angka(aju.length) }))}</span></h3><ul>${aju.map((g) => ajuHtml(g)).join("")}</ul></div>` : "";
  }
  const ajuHtml = (g) => `<li><div><strong>${esc(g.nama)}</strong><small>${esc(g.surel)}</small><small>${esc(t("ak.aju_baru", { surel: g.surel_baru }))}</small><small>${esc(g.alasan)}</small></div>
    ${hakBaris(saya, { id: g.akun_id, peran: g.peran }).surel ? `<div class="jm-sel-aksi">${tombolHtml("centang", "ak.setuju", "jm-tbl-utama", () => `type="button" data-a="setuju" data-id="${esc(g.id)}"`)}${tombolHtml("silang", "ak.tolak", "jm-tbl-bahaya", () => `type="button" data-a="tolak" data-id="${esc(g.id)}"`)}</div>` : `<small>${esc(t("ak.aju_super"))}</small>`}</li>`;
  async function putus(aksi, id) {
    const g = aju.find((x) => String(x.id) === id);
    if (!g) return;
    const catatan = await konfirmasi({ judul: t("ak." + aksi), tombol: t("ak." + aksi), bahaya: aksi === "tolak", alasan: aksi === "tolak", isiHtml: () => `<p>${esc(g.nama)}: ${esc(g.surel)}, ${esc(t("ak.aju_baru", { surel: g.surel_baru }))}</p>` });
    if (catatan === null) return;
    try {
      await api("/api/admin/ganti-surel/" + g.id, { metode: "POST", badan: { aksi, catatan: catatan || undefined } });
      kabari("ok", t("admin.tersimpan"));
      tabel.muatUlang();
    } catch (e) { kabari("galat", galatTeks(e.kode || "umum")); }
    muatAju();
  }

  /* ---------- laci rinci ---------- */
  const pesanLaci = (jenis, teks) => { const el = $("akPesan"); if (el) { el.innerHTML = pesanHtml(jenis, teks); el.scrollIntoView({ block: "nearest" }); } };
  const kepalaHtml = (judul) => `<header><h2 id="akJ">${esc(judul)}</h2><button type="button" class="jm-tbl jm-tbl-kecil" data-a="tutup" aria-label="${esc(t("jm.tutup"))}">${ikon("tutup", 18)}</button></header>`;
  const bukaLaci = () => { if (!laci.open) laci.showModal(); };

  function rahasiaHtml(x) {
    if (!x) return "";
    const judul = t(x.sandi ? "ak.sandi_judul" : "admin.taut.judul");
    return `<div class="jm-taut" data-rahasia><strong>${esc(judul)}</strong><p class="jm-bantu">${esc(x.sandi ? t("ak.sandi_ket", { sampai: waktu(x.sampai) }) : t("admin.taut.sekali"))}</p>
      <input class="jm-isian jm-ak-rahasia" id="akRahasia" readonly aria-label="${esc(judul)}" value="${esc(x.sandi || x.tautan)}">
      <div class="jm-aksi">${tombolHtml("salin", "ak.salin", "jm-tbl-utama", () => 'type="button" data-a="salin"')}</div><span class="jm-bantu" id="akSalin" role="status"></span></div>`;
  }
  function laciHtml() {
    const { r, rahasia } = buka, h = hakBaris(saya, r), diri = r.id === saya.id;
    const barHtml = (kunci, nilaiHtml) => `<dt>${esc(t(kunci))}</dt><dd>${nilaiHtml()}</dd>`;
    const aktifHtml = () => (h.status ? `<form class="jm-aksi" data-f="status">${r.status === "nonaktif" ? tombolHtml("centang", "ak.aktifkan") : tombolHtml("blokir", "admin.nonaktifkan", "jm-tbl-bahaya")}</form>` : "");
    const aksiHtml = () => [
      h.nama ? lipatHtml("teks", "ak.ubah_nama", "nama", () => `${medanHtml("akNama", "admin.nama", () => isianHtml("akNama", r.nama, () => 'required maxlength="120"'))}<div class="jm-aksi">${tombolHtml("centang", "jm.simpan")}</div>`) : "",
      h.peran ? lipatHtml("orang", "admin.ubah_peran", "peran", () => `${peranProvHtml(peranTetap, r.peran, r.cakupan_prov)}<div class="jm-aksi">${tombolHtml("centang", "jm.simpan")}</div>`) : "",
      h.sandi ? lipatHtml("kunci", "ak.sandi_beri", "sandi", () => `<p class="jm-bantu">${esc(t("ak.sandi_efek"))}</p>${alasanHtml("akAlasanSandi")}<div class="jm-aksi">${tombolHtml("kunci", "ak.sandi_beri")}</div>`) : "",
      h.taut ? lipatHtml("tautan", "ak.taut_buat", "taut", () => `<p class="jm-bantu">${esc(t("admin.taut.sekali"))}</p>${r.status === "aktif" ? alasanHtml("akAlasanTaut") : ""}<div class="jm-aksi">${tombolHtml("tautan", "ak.taut_buat")}</div>`) : "",
      h.surel ? lipatHtml("surel", "ak.surel_ganti", "surel", () => `<p class="jm-bantu">${esc(t("ak.surel_efek"))}</p>${medanHtml("akSurel", "ak.surel_baru", () => surelHtml("akSurel"))}${alasanHtml("akAlasanSurel")}<div class="jm-aksi">${tombolHtml("surel", "ak.surel_ganti")}</div>`) : "",
      h.dua ? lipatHtml("perisai", "ak.dua_matikan", "dua", () => `${alasanHtml("akAlasanDua")}<div class="jm-aksi">${tombolHtml("silang", "ak.dua_matikan", "jm-tbl-bahaya")}</div>`) : "",
    ].join("");
    return `${kepalaHtml(r.nama)}
      <div id="akPesan" aria-live="polite"></div>${rahasiaHtml(rahasia)}
      <dl>${barHtml("masuk.surel", () => esc(r.surel))}${barHtml("admin.f.peran", () => `${esc(labelPeran(r.peran))}${r.cakupan_prov ? `, ${esc(labelProv(r.cakupan_prov))}` : ""}`)}${barHtml("admin.f.status", () => pilHtml(r.status))}${barHtml("admin.k.masuk", () => esc(waktu(r.masuk_terakhir)))}${barHtml("ak.dibuat", () => esc(waktu(r.dibuat)))}${barHtml("ak.dua", () => esc(t(r.dua_langkah ? "ak.ya" : "ak.tidak")))}</dl>
      ${diri ? `<p class="jm-bantu">${esc(t("ak.diri"))} <a href="/profil-saya">${esc(t("ak.ke_profil"))}</a></p>` : ""}
      ${aktifHtml()}${aksiHtml()}
      <h3>${esc(t("ak.sesi"))}</h3><div id="akSesi">${hantuHtml(2)}</div>
      <h3>${esc(t("ak.riwayat"))}</h3><div id="akRiwayat">${hantuHtml(2)}</div>
      <h3>${esc(t("ak.jejak"))}</h3><div id="akJejak">${hantuHtml(2)}</div>`;
  }
  const butirHtml = (xs, barisHtml, kosong) => (xs.length ? `<ul class="jm-ak-log">${xs.slice(0, 20).map((x) => barisHtml(x)).join("")}</ul>` : `<p class="jm-bantu">${esc(t(kosong))}</p>`);
  function isiLaci() {
    laci.innerHTML = laciHtml();
    // Chrome menutup paksa pada Esc berulang walau cancel dicegah; closedby="none" + keydown menutup celah itu.
    if (buka.rahasia) laci.setAttribute("closedby", "none"); else laci.removeAttribute("closedby");
    const id = buka.r.id, h = hakBaris(saya, buka.r);
    const isi = (target, janji, fn) => janji.then((d) => { const el = $(target); if (el && buka?.r.id === id) el.innerHTML = fn(d); })
      .catch((e) => { const el = $(target); if (el && buka?.r.id === id) el.innerHTML = pesanHtml("galat", galatTeks(e.kode || "umum")); });
    // ponytail: daftar sesi semua akun (maks 300) disaring di sini; rute per akun bila sesi aktif melewati itu.
    isi("akSesi", api("/api/admin/keamanan/sesi"), (d) => {
      const s = d.baris.filter((x) => x.akun_id === id);
      return butirHtml(s, (x) => `<li><span><b>${esc(x.perangkat || t("ak.perangkat_tak"))}</b><small>${esc([x.kota, x.negara].filter(Boolean).join(", "))}</small><small>${esc(t("ak.sesi_mulai", { waktu: waktu(x.dibuat) }))}</small></span>${h.sesi && !x.ini ? tombolHtml("keluar", "ak.keluarkan", "jm-tbl-kecil", () => `type="button" data-a="sesi" data-sid="${esc(x.sid)}"`) : ""}</li>`, "ak.sesi_kosong")
        + (h.sesi && s.length > 1 ? `<div class="jm-aksi">${tombolHtml("keluar", "ak.keluarkan_semua", "", () => 'type="button" data-a="sesi-semua"')}</div>` : "");
    });
    isi("akRiwayat", api(`/api/admin/akun/${id}/riwayat-masuk`), (d) => butirHtml(d.baris, (x) => `<li><span><b>${esc(t("ak.masuk." + x.hasil))}</b><small>${esc(waktu(x.waktu))}</small><small>${esc(t("ak.lewat_ip", { lewat: t("ak.cara." + x.lewat), ip: x.ip || "-" }))}</small></span></li>`, "ak.riwayat_kosong"));
    isi("akJejak", api(`/api/admin/jejak?tabel=akun&baris=${id}`), (d) => butirHtml(d.baris, (x) => `<li><span><b>${esc(teksJejak(x))}</b><small>${esc(waktu(x.waktu))}</small><small>${esc(x.akun_nama || "-")}</small></span></li>`, "ak.jejak_kosong"));
  }
  /* sesudah aksi: muat ulang tabel, ambil baris terbaru, gambar ulang laci, lalu kabari di dalam laci */
  async function sesudah(perubahan, pesan) {
    const id = buka.r.id;
    await tabel.muatUlang();
    if (!buka || buka.r.id !== id) return;
    buka.r = { ...buka.r, ...perubahan, ...terakhir.find((x) => x.id === id) };
    isiLaci();
    pesanLaci("ok", pesan || t("admin.tersimpan"));
  }
  const tampilProv = () => { const p = $("akProvKolom"); if (p) p.hidden = $("akPeran").value !== "wilayah"; };

  async function kirimLaci(f) {
    const r = buka.r, dasar = "/api/admin/akun/" + r.id, alasan = f.querySelector("[name=alasan]")?.value.trim();
    const jalankan = {
      nama: async () => { const nama = $("akNama").value.trim(); await api(dasar, { metode: "PATCH", badan: { nama } }); await sesudah({ nama }); },
      peran: async () => {
        const peran = $("akPeran").value, cakupan_prov = peran === "wilayah" ? $("akProv").value : null;
        await api(dasar, { metode: "PATCH", badan: { peran, cakupan_prov } }); await sesudah({ peran, cakupan_prov });
      },
      status: async () => {
        const status = r.status === "nonaktif" ? "aktif" : "nonaktif";
        if (status === "nonaktif" && (await konfirmasi({ judul: t("admin.nonaktifkan"), tombol: t("admin.nonaktifkan"), bahaya: true, isiHtml: () => `<p>${esc(t("admin.nonaktif.isi", { nama: r.nama }))}</p>` })) === null) return;
        await api(dasar, { metode: "PATCH", badan: { status } }); await sesudah({ status });
      },
      sandi: async () => {
        const d = await api(dasar + "/sandi-sementara", { metode: "POST", badan: { alasan } });
        buka.rahasia = { sandi: d.sandi, sampai: d.berlaku_sampai };
        await sesudah({ status: "aktif" }, t("ak.sandi_jadi"));
      },
      taut: async () => {
        const d = await api(dasar + "/aktivasi", { metode: "POST", badan: alasan ? { alasan } : undefined });
        buka.rahasia = { tautan: d.tautan_aktivasi };
        await sesudah({}, t("ak.taut_jadi"));
      },
      surel: async () => { const surel = $("akSurel").value.trim().toLowerCase(); await api(dasar + "/surel", { metode: "PUT", badan: { surel, alasan } }); await sesudah({ surel }); muatAju(); },
      dua: async () => { await api(dasar + "/matikan-dua-langkah", { metode: "POST", badan: { alasan } }); await sesudah({ dua_langkah: 0 }); },
    }[f.dataset.f];
    const tbl = f.querySelector('[type="submit"]');
    tbl.disabled = true;
    try { await jalankan(); } catch (e) { pesanLaci("galat", galatTeks(e.kode || "umum")); }
    tbl.disabled = false;
  }

  /* rahasia sekali tampil: menutup laci bertanya dulu */
  const bolehTutup = () => !laci.querySelector("[data-rahasia]") || confirm(t("ak.tutup_tanya"));
  const tutupLaci = () => { if (bolehTutup()) laci.close(); };
  laci.addEventListener("cancel", (e) => { if (!bolehTutup()) e.preventDefault(); });
  laci.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !laci.querySelector("[data-rahasia]")) return;
    e.preventDefault();
    if (!e.repeat) tutupLaci();
  });
  laci.addEventListener("close", () => { if (!laci.open) { buka = null; laci.removeAttribute("closedby"); laci.replaceChildren(); } });

  async function salin() {
    const k = $("akRahasia");
    k.select();
    let ok = false;
    try { await navigator.clipboard.writeText(k.value); ok = true; } catch { /* pilihan sudah tersorot */ }
    $("akSalin").textContent = t(ok ? "admin.taut.tersalin" : "admin.taut.manual");
  }

  /* ---------- buat akun: tautan aktivasi atau sandi sementara ---------- */
  function bukaBaru() {
    buka = null;
    laci.innerHTML = `${kepalaHtml(t("admin.buat"))}<div id="akPesan" aria-live="polite"></div>
      <form class="jm-form" data-f="baru">${medanHtml("akSurelBaru", "masuk.surel", () => surelHtml("akSurelBaru"))}
        ${medanHtml("akNama", "admin.nama", () => isianHtml("akNama", "", () => 'required maxlength="120"'))}
        ${peranProvHtml(peranTetap, "anggota")}
        <fieldset class="jm-ak-cara"><legend>${esc(t("ak.cara_judul"))}</legend>
          <label><input type="radio" name="cara" value="taut" checked><span>${esc(t("ak.cara_taut"))}</span></label>
          <label id="akCaraSandi"><input type="radio" name="cara" value="sandi"><span>${esc(t("ak.cara_sandi"))}</span></label></fieldset>
        <div class="jm-aksi">${tombolHtml("tambah", "admin.buat")}</div></form>`;
    bukaLaci();
  }
  async function kirimBaru(f) {
    const surel = $("akSurelBaru").value.trim().toLowerCase(), nama = $("akNama").value.trim(), peran = $("akPeran").value;
    const cakupan_prov = peran === "wilayah" ? $("akProv").value : null;
    const sandi = f.elements.cara.value === "sandi";
    const tbl = f.querySelector('[type="submit"]');
    tbl.disabled = true;
    let d;
    try { d = await api("/api/admin/akun", { metode: "POST", badan: { surel, nama, peran, ...(cakupan_prov && { cakupan_prov }) } }); }
    catch (e) { tbl.disabled = false; pesanLaci("galat", galatTeks(e.kode || "umum")); return; }
    const r = { id: d.id, surel, nama, peran, cakupan_prov, status: "menunggu" };
    let rahasia = { tautan: d.tautan_aktivasi }, galat = "";
    if (sandi) {
      try {
        const s = await api("/api/admin/akun/" + d.id + "/sandi-sementara", { metode: "POST", badan: { alasan: t("ak.alasan_baru") } });
        rahasia = { sandi: s.sandi, sampai: s.berlaku_sampai };
        r.status = "aktif";
      } catch (e) { galat = t("ak.sandi_gagal") + " " + galatTeks(e.kode || "umum"); } // akun sudah dibuat: tautan tetap ditampilkan
    }
    buka = { r, rahasia };
    await sesudah({}, t("ak.dibuat_ok"));
    if (galat) pesanLaci("galat", galat);
  }

  /* ---------- tambah banyak: tempel dari spreadsheet; tautan dikirim lewat antrean yang sama dengan akun anggota ---------- */
  async function bukaBanyak() {
    const [kelola] = await Promise.all([import("/admin_anggota_kelola.js"), kamusMalas("/admin_anggota_kelola.js")]);
    jendelaBorang({
      judul: t("ak.banyak"), tombol: t("admin.buat"), ikonTombol: "tambah",
      isiHtml: () => `<p class="jm-bantu">${esc(t("ak.banyak_d", { n: angka(MAKS_TEMPEL) }))}</p>`,
      medan: [{ nama: "peran", label: "admin.f.peran", jenis: "pilih", wajib: true, nilai: "pengurus", opsi: [["pengurus", labelPeran("pengurus")], ["anggota", labelPeran("anggota")]] },
        { nama: "tempel", label: "ak.banyak_tempel", jenis: "panjang", wajib: true, maks: 12000, bantu: "ak.banyak_tempel_b" }],
      kirim: async (v) => {
        const butir = butirAkun(v.tempel);
        if (!butir.length) throw { teks: t("ak.banyak_kosong") };
        if (butir.length > MAKS_TEMPEL) throw { teks: t("ak.banyak_lebih", { n: angka(MAKS_TEMPEL) }) };
        const { hasil } = await api("/api/admin/akun-massal/pengurus", { metode: "POST", badan: { peran: v.peran, butir } });
        const jadi = hasil.filter((x) => x.status === "dibuat"), lain = hasil.filter((x) => x.status !== "dibuat");
        kelola.bukaTautan(t("akg.a.hasil_j", { n: angka(jadi.length) }), jadi, {
          lainHtml: lain.length ? `<h3>${esc(t("akg.a.hasil_lain"))}</h3><ul>${lain.map((x) => `<li>${esc(x.nama)}: ${esc(t("akg.a.h." + x.status))}</li>`).join("")}</ul>` : "",
          tutup: () => tabel.muatUlang(),
        });
      },
    });
  }

  /* ---------- peristiwa ---------- */
  host.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) {
      const tr = e.target.closest("tr[data-id]");
      if (tr && !e.target.closest("a,label,input")) bukaAkun(tr.dataset.id);
      return;
    }
    switch (b.dataset.a) {
      case "buka": bukaAkun(b.dataset.id); break;
      case "baru": bukaBaru(); break;
      case "banyak": bukaBanyak(); break;
      case "tutup": tutupLaci(); break;
      case "salin": salin(); break;
      case "setuju": case "tolak": putus(b.dataset.a, b.dataset.id); break;
      case "sesi": case "sesi-semua": {
        b.disabled = true;
        try {
          await api(b.dataset.a === "sesi" ? "/api/admin/keamanan/sesi/" + encodeURIComponent(b.dataset.sid) : `/api/admin/akun/${buka.r.id}/sesi`, { metode: "DELETE" });
          await sesudah({}, t("ak.sesi_dicabut"));
        } catch (x) { b.disabled = false; pesanLaci("galat", galatTeks(x.kode || "umum")); }
        break;
      }
    }
  });
  function bukaAkun(id) {
    const r = terakhir.find((x) => String(x.id) === String(id));
    if (!r) return;
    buka = { r: { ...r }, rahasia: null };
    isiLaci();
    bukaLaci();
  }
  host.addEventListener("change", (e) => {
    if (e.target.id !== "akPeran") return;
    tampilProv();
  });
  host.addEventListener("submit", (e) => {
    const f = e.target.closest("form[data-f]");
    if (!f) return; // form method=dialog dibiarkan
    e.preventDefault();
    if (f.dataset.f === "baru") kirimBaru(f); else kirimLaci(f);
  });

  muatAju();
  muatLepas();
}
