/* /admin, tab Anggota METI, bagian Muat data (SURAT-ANGGOTA-UNIT.md P-2, P-6, P-7). Berkas Excel diurai di peramban dan tidak diunggah:
   yang dikirim hanya baris hasil urai. Urutannya: pilih berkas, periksa pemetaan lembar dan kolom, periksa ke server (pratinjau),
   jawab baris yang meragukan, lalu simpan. Tiap muatan bernomor dan bisa dibatalkan.
   INP: tombol dan pilihan berubah seketika; urai berkas dan gambar ulang menyusul lewat nanti(). */
import { t, angka, ada, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { unggahHtml } from "/inti/unggah.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { kepalaTab, keadaan as keadaanHtml, detik } from "/admin_umum.js";
import { tombolHtml } from "/keanggotaan_umum.js";
import { bacaXlsx, kenali, kenaliTempelan, rakitAnggota, rakitCalon, potong } from "/inti/xlsx_anggota.js";
import { uraiTempelan } from "/inti/tempel_tabel.js";

const MAKS_BERKAS = 20 * 1024 * 1024, PER_RAGU = 10;
// baris kepala templat; nama kolomnya yang dikenali pembaca (inti/xlsx_anggota.js), jadi tidak diterjemahkan
const KEPALA_TEMPLAT = ["No Anggota", "Nama", "Kategori", "Instansi", "Email", "HP", String(new Date().getFullYear())];
const GUNA = ["anggota", "calon", "lewati"], JENIS = ["individu", "utama", "perusahaan", "organisasi", "koperasi", "baru-registrasi"];
const heksa = async (buf) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((b) => b.toString(16).padStart(2, "0")).join("");
const label = (awalan, v) => (ada(awalan + v) ? t(awalan + v) : v);
// kirim yang tetap mengembalikan badan pada 409 (daftar baris yang masih meragukan)
async function kirim(jalur, badan) {
  const r = await fetch(jalur, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": "application/json" }, body: JSON.stringify(badan) }).catch(() => null);
  const d = r ? await r.json().catch(() => null) : null;
  if (!r || (!r.ok && !(r.status === 409 && d?.kode === "ragu_belum_dijawab"))) throw { kode: !r ? "jaringan" : typeof d?.kode === "string" ? d.kode : r.status === 503 ? "fitur_belum_aktif" : "umum" };
  return d;
}
const angkaHtml = (n, kunci, awas = false) => `<li${awas && n ? ' class="kg-awas"' : ""}><b>${esc(angka(n))}</b><span>${esc(t(kunci))}</span></li>`;
const pilMedanHtml = (m) => `<span class="jm-pil">${esc(label("akg.k.", m))}</span>`;

export function panelMuat(panel) {
  // S.hasil[jenis] = { ringkas, ragu, ditolak, masalah, ganda } gabungan semua potongan; S.padan = jawaban admin atas baris meragukan
  const S = { berkas: null, lembar: null, kenal: [], rakit: {}, hasil: {}, padan: {}, halRagu: 1, basisAktif: null, sibuk: false };
  panel.innerHTML = `${kepalaTab("unggah", "akg.m.ey", "akg.m.j", "akg.m.d")}<div class="kg-papan">
    <section class="jm-kartu kg-blok" aria-labelledby="akgMuatJ"><h3 class="jm-ex-hd" id="akgMuatJ">${ikon("xlsx", 20)}<span>${esc(t("akg.m.berkas"))}</span></h3>
      ${unggahHtml({ id: "akgBerkas", terima: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", maks: MAKS_BERKAS, bantu: t("akg.m.bantu"), ikon: "xlsx" })}
      <div class="jm-medan"><label for="akgTempel">${esc(t("akg.m.tempel"))}</label><textarea class="jm-isian" id="akgTempel" rows="4" spellcheck="false" autocomplete="off" aria-describedby="akgTempelB"></textarea><p class="jm-bantu" id="akgTempelB">${esc(t("akg.m.tempel_b"))}</p></div>
      <div class="jm-aksi">${tombolHtml({ tempel: "" }, "cari", "akg.m.tempel_baca", "")}${tombolHtml({ templat: "" }, "salin", "akg.m.templat", "")}</div>
      <div data-status aria-live="polite"></div></section>
    <div data-peta></div><div data-hasil class="kg-kisi"></div>
    <section class="jm-kartu kg-blok" aria-labelledby="akgRiwJ"><h3 class="jm-ex-hd" id="akgRiwJ">${ikon("jejak", 20)}<span>${esc(t("akg.m.riwayat"))}</span></h3><div data-riwayat>${hantuHtml(2)}</div></section></div>`;
  const q = (s) => panel.querySelector(s), status = q("[data-status]"), peta = q("[data-peta]"), hasil = q("[data-hasil]"), riw = q("[data-riwayat]");
  const kabari = (jenis, teks) => { status.innerHTML = teks ? pesanHtml(jenis, teks) : ""; };

  /* ---------- 1. baca berkas ---------- */
  async function baca(f) {
    kosongkan();
    if (!f) return kabari("ok", "");
    status.innerHTML = `<p class="kg-kemajuan" role="status">${esc(t("akg.m.membaca"))}</p>`;
    await new Promise((ok) => nanti(ok)); // kabar tercat dulu, baru berkas diurai
    try {
      const buf = await f.arrayBuffer();
      S.lembar = await bacaXlsx(buf);
      S.berkas = { nama: f.name.slice(0, 160), sha256: await heksa(buf) };
    } catch (e) { return kabari("galat", t(ada("akg.g." + e.kode) ? "akg.g." + e.kode : "akg.g.zip_rusak")); }
    pakai(S.lembar.map(kenali));
  }
  const kosongkan = () => { Object.assign(S, { berkas: null, lembar: null, kenal: [], rakit: {}, hasil: {}, padan: {}, halRagu: 1 }); peta.innerHTML = ""; hasil.innerHTML = ""; };
  async function bacaTempelan(isi) {
    const baris = uraiTempelan(isi);
    kosongkan();
    if (baris.length < 2) return kabari("galat", t("akg.m.tempel_kurang"));
    S.lembar = [{ nama: t("akg.m.tempel_lembar"), baris }];
    S.berkas = { nama: t("akg.m.tempel_lembar"), sha256: await heksa(new TextEncoder().encode(isi)) };
    pakai(S.lembar.map(kenaliTempelan));
  }
  function pakai(kenal) {
    S.kenal = kenal;
    if (!S.kenal.some((k) => k.guna !== "lewati")) kabari("galat", t("akg.m.tak_dikenal")); else kabari("ok", "");
    rakit(); gambarPeta(); gambarHasil();
  }
  function rakit() {
    const pilih = (g) => S.kenal.filter((k) => k.guna === g);
    S.rakit = { anggota: pilih("anggota").length ? rakitAnggota(S.lembar, pilih("anggota")) : null, calon: pilih("calon").length ? rakitCalon(S.lembar, pilih("calon")) : null };
    S.hasil = {}; S.padan = {}; S.halRagu = 1;
  }

  /* ---------- 2. pemetaan lembar dan kolom ---------- */
  const gunaHtml = (k, i) => `<select class="jm-pilih" data-ikon="daftar" data-guna="${esc(i)}" aria-label="${esc(t("akg.m.guna_untuk", { lembar: k.nama }))}"${k.kepala < 0 ? " disabled" : ""}>${GUNA.map((g) => `<option value="${esc(g)}"${g === k.guna ? " selected" : ""}>${esc(t("akg.guna." + g))}</option>`).join("")}</select>`;
  const kolomHtml = (k) => (k.kepala < 0 ? `<span class="jm-bantu">${esc(t("akg.m.tanpa_kepala"))}</span>`
    : `<span class="kg-pils">${Object.keys(k.peta).map((m) => pilMedanHtml(m)).join("")}${Object.keys(k.iuran).length ? `<span class="jm-pil jm-pil-ok">${esc(t("akg.m.iuran_th", { tahun: Object.keys(k.iuran).join(", ") }))}</span>` : ""}</span>${k.asing.length ? `<small class="jm-bantu">${esc(t("akg.m.asing", { n: angka(k.asing.length), kolom: k.asing.slice(0, 6).join(", ") }))}</small>` : ""}`);
  function gambarPeta() {
    const kep = (kunci) => `<th scope="col">${esc(t(kunci))}</th>`;
    peta.innerHTML = `<section class="jm-kartu kg-blok" aria-labelledby="akgPetaJ"><h3 class="jm-ex-hd" id="akgPetaJ">${ikon("tabel", 20)}<span>${esc(t("akg.m.peta"))}</span></h3><p class="jm-bantu">${esc(t("akg.m.peta_d"))}</p>
      <div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kep("akg.m.c.lembar")}${kep("akg.m.c.baris")}${kep("akg.m.c.guna")}${kep("akg.m.c.kolom")}</tr></thead><tbody>${S.kenal.map((k, i) =>
        `<tr><td data-l="${esc(t("akg.m.c.lembar"))}"><span class="kg-sel"><b>${esc(k.nama)}</b>${k.kepala >= 0 ? `<small>${esc(t("akg.m.kepala_di", { n: angka(k.kepala + 1) }))}</small>` : ""}</span></td><td class="jm-num" data-l="${esc(t("akg.m.c.baris"))}">${esc(angka(k.jumlah))}</td><td data-l="${esc(t("akg.m.c.guna"))}">${gunaHtml(k, i)}</td><td data-l="${esc(t("akg.m.c.kolom"))}">${kolomHtml(k)}</td></tr>`).join("")}</tbody></table></div></section>`;
  }

  /* ---------- 3. hitungan, pratinjau server, baris meragukan, simpan ---------- */
  const lokalHtml = (jenis, r) => (jenis === "anggota"
    ? `<ul class="kg-angka">${angkaHtml(r.baris.length, "akg.n.baris")}${JENIS.filter((j) => r.per_jenis[j]).map((j) => `<li><b>${esc(angka(r.per_jenis[j]))}</b><span>${esc(label("adm.anggota.jenis.", j))}</span></li>`).join("")}${angkaHtml(r.tanpa_jenis, "akg.n.tanpa_jenis", true)}${angkaHtml(r.digabung, "akg.n.digabung")}${angkaHtml(r.bukan_anggota, "akg.n.bukan_anggota")}${angkaHtml(r.ganda.length, "akg.n.ganda", true)}</ul>`
    : `<ul class="kg-angka">${angkaHtml(r.baris.length, "akg.n.baris")}${angkaHtml(r.tanpa_kontak, "akg.n.tanpa_kontak", true)}${angkaHtml(r.bukan_orang, "akg.n.bukan_orang")}${angkaHtml(r.ganda, "akg.n.kembar")}</ul>`);
  const masalahHtml = (m) => (Object.keys(m).length ? `<p class="jm-bantu">${esc(t("akg.m.masalah"))} ${esc(Object.entries(m).map(([k, n]) => `${label("akg.k.", k)} ${angka(n)}`).join(", "))}</p>` : "");
  const serverHtml = (jenis, h) => (jenis === "anggota"
    ? `<ul class="kg-angka">${angkaHtml(h.ringkas.baru, "akg.s.baru")}${angkaHtml(h.ringkas.ubah, "akg.s.ubah")}${angkaHtml(h.ringkas.dijaga, "akg.s.dijaga")}${angkaHtml(h.ringkas.dipertahankan, "akg.s.dipertahankan")}${angkaHtml(h.ringkas.tidak_ada_di_berkas, "akg.s.tidak_ada", true)}${angkaHtml(h.ringkas.ragu, "akg.s.ragu", true)}${angkaHtml(h.ditolak.length, "akg.s.ditolak", true)}${angkaHtml(h.ganda.length, "akg.s.ganda", true)}</ul>
      ${h.ringkas.tidak_ada_di_berkas ? pesanHtml("galat", t(S.basisAktif ? "akg.m.tidak_ada_d1" : "akg.m.tidak_ada_awal", { n: angka(h.ringkas.tidak_ada_di_berkas) })) : ""}${masalahHtml(h.masalah)}`
    : `<ul class="kg-angka">${angkaHtml(h.ringkas.baru, "akg.s.baru")}${angkaHtml(h.ringkas.sudah_ada, "akg.s.sudah_ada")}${angkaHtml(h.ringkas.tanpa_kontak, "akg.n.tanpa_kontak", true)}${angkaHtml(h.ringkas.ditolak, "akg.s.ditolak", true)}</ul>`);
  const raguTerjawab = (h) => h.ragu.filter((r) => S.padan[r.kunci] !== undefined).length;
  const pilihanHtml = (kunci, nilai, isiHtml) => `<label class="kg-pilihan"><input type="radio" name="ragu-${esc(kunci)}" data-ragu="${esc(kunci)}" value="${esc(nilai)}"${S.padan[kunci] === nilai ? " checked" : ""}>` + isiHtml + "</label>";
  const calonHtml = (c) => `<span class="kg-sel"><b>${esc(c.nama)}</b><small>${esc([c.no_anggota, c.jenis ? label("adm.anggota.jenis.", c.jenis) : "", c.instansi].filter(Boolean).join(", ") || t("akg.m.tanpa_rincian"))}</small></span>`;
  const polosHtml = (kunci) => `<span>${esc(t(kunci))}</span>`;
  function raguHtml(h) {
    if (!h.ragu.length) return "";
    const awal = (S.halRagu - 1) * PER_RAGU, tampil = h.ragu.slice(awal, awal + PER_RAGU);
    return `<div data-ragu-wadah><p><b>${esc(t("akg.m.ragu_j", { n: angka(h.ragu.length), m: angka(raguTerjawab(h)) }))}</b></p><p class="jm-bantu">${esc(t("akg.m.ragu_d"))}</p>
      <div class="jm-aksi">${tombolHtml({ "ragu-semua": "lewati" }, "silang", "akg.m.sisa_lewati", "jm-tbl-kecil")}</div>
      <ul class="kg-ragu">${tampil.map((r) => `<li><fieldset><legend><span class="kg-sel"><b>${esc(r.nama)}</b>${r.instansi ? `<small>${esc(r.instansi)}</small>` : ""}</span></legend>
        ${r.calon.map((c) => pilihanHtml(r.kunci, c.id, calonHtml(c))).join("")}${pilihanHtml(r.kunci, "baru", polosHtml("akg.m.pilih_baru"))}${pilihanHtml(r.kunci, "lewati", polosHtml("akg.m.pilih_lewati"))}</fieldset></li>`).join("")}</ul>
      ${paginasiHtml({ hal: S.halRagu, total: h.ragu.length, per: PER_RAGU })}</div>`;
  }
  function kartuHtml(jenis) {
    const r = S.rakit[jenis], h = S.hasil[jenis];
    if (!r) return "";
    const siap = h && !h.galat && (jenis === "calon" ? h.ringkas.baru > 0 : h.ringkas.baru + h.ringkas.ubah + h.ringkas.dipertahankan > 0 || h.ragu.length > 0);
    return `<section class="jm-kartu kg-blok${h?.ragu?.length ? " kg-lebar" : ""}" data-kartu="${esc(jenis)}" aria-labelledby="akgK-${esc(jenis)}"><h3 class="jm-ex-hd" id="akgK-${esc(jenis)}">${ikon(jenis === "anggota" ? "direktori" : "daftar2", 20)}<span>${esc(t("akg.m.j." + jenis))}</span></h3>
      ${lokalHtml(jenis, r)}
      ${!r.baris.length ? pesanHtml("galat", t("akg.m.kosong")) : h?.galat ? (h.galat === "fitur_belum_aktif" ? keadaanHtml(h.galat) : pesanHtml("galat", t(ada("akg.g." + h.galat) ? "akg.g." + h.galat : "galat." + (ada("galat." + h.galat) ? h.galat : "umum"))))
        : h ? `<h4>${esc(t("akg.m.hasil_periksa"))}</h4>${serverHtml(jenis, h)}${jenis === "anggota" ? raguHtml(h) : ""}` : `<p class="jm-bantu">${esc(t("akg.m.belum_periksa"))}</p>`}
      <p class="kg-kemajuan" data-maju aria-live="polite"></p>
      <div class="jm-aksi">${r.baris.length ? tombolHtml({ periksa: jenis }, "cari", h && !h.galat ? "akg.m.periksa_ulang" : "akg.m.periksa", h && !h.galat ? "" : "jm-tbl-utama") : ""}${siap ? tombolHtml({ simpan: jenis }, "centang", "akg.m.simpan." + jenis, "jm-tbl-utama") : ""}</div></section>`;
  }
  function gambarHasil() { hasil.innerHTML = kartuHtml("anggota") + kartuHtml("calon"); }

  /** Kirim semua potongan satu per satu; kemajuan ditulis sebagai teks. Mengembalikan hasil gabungan. */
  async function jalankan(jenis, simpan) {
    const r = S.rakit[jenis], bagian = potong(r.baris), maju = () => panel.querySelector(`[data-kartu="${jenis}"] [data-maju]`);
    // muatan pertama memindahkan basis lama: harus satu kiriman supaya nomor lama tidak tertukar (P-6)
    if (jenis === "anggota" && bagian.length > 1 && S.basisAktif === false) throw { kode: "terlalu_banyak_awal" };
    const g = { ringkas: {}, ragu: [], ditolak: [], masalah: {}, ganda: [], tersimpan: 0 };
    for (const [i, baris] of bagian.entries()) {
      if (maju()) maju().textContent = t(simpan ? "akg.m.maju_simpan" : "akg.m.maju_periksa", { i: angka(i + 1), n: angka(bagian.length), baris: angka(baris.length) });
      const d = await kirim("/api/admin/muat/" + jenis, { nama_berkas: bagian.length > 1 ? `${S.berkas.nama.slice(0, 140)} (${i + 1}/${bagian.length})` : S.berkas.nama, sha256: S.berkas.sha256, baris, pratinjau: !simpan, ...(jenis === "anggota" && { padan: S.padan }) });
      for (const [k, n] of Object.entries(d.ringkas || {})) g.ringkas[k] = (g.ringkas[k] || 0) + n;
      for (const [k, n] of Object.entries(d.masalah || {})) g.masalah[k] = (g.masalah[k] || 0) + n;
      g.ragu.push(...(d.ragu || [])); g.ditolak.push(...(d.ditolak || [])); g.ganda.push(...(d.ganda_dicurigai || []));
      if (simpan && d.muatan_id) g.tersimpan++;
      if (simpan && d.kode === "ragu_belum_dijawab") { g.tertahan = true; break; }
    }
    if (maju()) maju().textContent = "";
    return g;
  }
  async function periksa(jenis, tombol) {
    if (S.sibuk) return;
    S.sibuk = true; tombol.disabled = true; tombol.setAttribute("aria-busy", "true");
    try {
      if (jenis === "anggota" && S.basisAktif === null) S.basisAktif = !!(await api("/api/admin/anggota-basis")).aktif;
      S.hasil[jenis] = await jalankan(jenis, false);
      S.halRagu = 1;
    } catch (e) { S.hasil[jenis] = { galat: e.kode || "umum" }; }
    S.sibuk = false;
    nanti(gambarHasil);
  }
  async function simpan(jenis, tombol) {
    const h = S.hasil[jenis];
    if (S.sibuk || !h) return;
    if (jenis === "anggota" && raguTerjawab(h) < h.ragu.length) { kabariKartu(jenis, "galat", t("akg.m.ragu_sisa", { n: angka(h.ragu.length - raguTerjawab(h)) })); return; }
    S.sibuk = true; tombol.disabled = true; tombol.setAttribute("aria-busy", "true");
    try {
      const g = await jalankan(jenis, true);
      S.sibuk = false;
      if (g.tertahan) { S.hasil[jenis] = g; S.halRagu = 1; gambarHasil(); kabariKartu(jenis, "galat", t("akg.m.ragu_baru", { n: angka(g.ragu.length) })); return; }
      S.rakit[jenis] = null; delete S.hasil[jenis]; S.basisAktif = jenis === "anggota" ? true : S.basisAktif;
      gambarHasil();
      kabari("ok", t("akg.m.tersimpan." + jenis, { n: angka(jenis === "calon" ? g.ringkas.baru : (g.ringkas.baru || 0) + (g.ringkas.ubah || 0) + (g.ringkas.dipertahankan || 0)) }));
      riwayat();
    } catch (e) {
      S.sibuk = false; tombol.disabled = false; tombol.removeAttribute("aria-busy");
      kabariKartu(jenis, "galat", e.kode === "konflik" ? t("akg.m.tak_ada_tulis") : ada("akg.g." + e.kode) ? t("akg.g." + e.kode) : galatTeks(e.kode || "jaringan"));
    }
  }
  function kabariKartu(jenis, j, teks) {
    const el = panel.querySelector(`[data-kartu="${jenis}"] [data-maju]`);
    if (el) el.innerHTML = pesanHtml(j, teks);
  }

  /* ---------- riwayat muatan ---------- */
  const waktuHtml = (b) => `${esc(tanggal(tanggalDariUnix(detik(b.dibuat))))}${b.oleh_nama ? `<br><small>${esc(b.oleh_nama)}</small>` : ""}`;
  const batalHtml = (jenis, b) => (b.status !== "aktif" ? "" : S.batal === jenis + b.id
    ? `<span class="jm-aksi" role="alert"><span>${esc(t("akg.m.batal_tanya"))}</span>${tombolHtml({ "batal-ya": jenis + ":" + b.id }, "silang", "akg.m.batal_ya", "jm-tbl-kecil jm-tbl-bahaya")}${tombolHtml({ "batal-tidak": "" }, "panah-kiri", "jm.batal", "jm-tbl-kecil")}</span>`
    : tombolHtml({ batal: jenis + ":" + b.id }, "silang", "akg.m.batalkan", "jm-tbl-kecil"));
  function gambarRiwayat() {
    if (S.riwayatGalat) { riw.innerHTML = keadaanHtml(S.riwayatGalat); return; }
    const semua = ["anggota", "calon"].flatMap((j) => (S.riwayat[j] || []).map((b) => [j, b])).sort((a, z) => detik(z[1].dibuat) - detik(a[1].dibuat)), kep = (k) => `<th scope="col">${esc(t(k))}</th>`;
    riw.innerHTML = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kep("akg.r.berkas")}${kep("akg.r.jenis")}${kep("akg.r.jumlah")}${kep("akg.r.waktu")}${kep("akg.r.status")}${kep("akg.r.aksi")}</tr></thead><tbody>${semua.length ? semua.map(([j, b]) =>
      `<tr><td data-l="${esc(t("akg.r.berkas"))}">${esc(b.nama_berkas)}</td><td data-l="${esc(t("akg.r.jenis"))}">${esc(t("akg.guna." + j))}</td><td class="jm-num" data-l="${esc(t("akg.r.jumlah"))}">${esc(angka(b.jumlah))}</td><td data-l="${esc(t("akg.r.waktu"))}">${waktuHtml(b)}</td><td data-l="${esc(t("akg.r.status"))}"><span class="jm-pil ${b.status === "aktif" ? "jm-pil-ok" : "jm-pil-bad"}">${esc(t("akg.r.s." + b.status))}</span></td><td data-l="${esc(t("akg.r.aksi"))}">${batalHtml(j, b)}</td></tr>`).join("")
      : `<tr><td colspan="6">${esc(t("akg.m.riwayat_kosong"))}</td></tr>`}</tbody></table></div><div data-riw-status aria-live="polite"></div>`;
  }
  async function riwayat() {
    S.riwayat = {}; S.riwayatGalat = null; S.batal = null;
    try { for (const j of ["anggota", "calon"]) S.riwayat[j] = (await api("/api/admin/muat/" + j)).baris; } catch (e) { S.riwayatGalat = e.kode || "umum"; }
    nanti(gambarRiwayat);
  }
  async function batalkan(kunci, tombol) {
    const [jenis, id] = kunci.split(":");
    tombol.disabled = true;
    let pesan;
    try { const r = await api(`/api/admin/muat/${jenis}/${Number(id)}/batal`, { metode: "POST", badan: {} }); pesan = pesanHtml("ok", t("akg.m.dibatalkan", { n: angka(r.dibatalkan), m: angka(r.dipertahankan) })); }
    catch (e) { pesan = pesanHtml("galat", galatTeks(e.kode || "jaringan")); }
    await riwayat();
    nanti(() => { const el = riw.querySelector("[data-riw-status]"); if (el) el.innerHTML = pesan; });
  }

  panel.addEventListener("unggah:ubah", (e) => baca(e.detail));
  panel.addEventListener("change", (e) => {
    const g = e.target.closest("[data-guna]"), r = e.target.closest("[data-ragu]");
    if (g) { S.kenal[Number(g.dataset.guna)].guna = g.value; nanti(() => { rakit(); gambarHasil(); }); }
    else if (r) {
      S.padan[r.dataset.ragu] = r.value;
      const h = S.hasil.anggota, b = panel.querySelector("[data-ragu-wadah] b");
      if (b && h) b.textContent = t("akg.m.ragu_j", { n: angka(h.ragu.length), m: angka(raguTerjawab(h)) });
    }
  });
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if ("tempel" in d) bacaTempelan(q("#akgTempel").value);
    else if ("templat" in d) navigator.clipboard.writeText(KEPALA_TEMPLAT.join("\t")).then(() => kabari("ok", t("akg.tautan.tersalin")), () => kabari("galat", t("akg.tautan.salin_gagal")));
    else if (d.periksa) periksa(d.periksa, b);
    else if (d.simpan) simpan(d.simpan, b);
    else if (d.raguSemua) { for (const r of S.hasil.anggota.ragu) S.padan[r.kunci] ??= d.raguSemua; nanti(gambarHasil); }
    else if (d.hal && !b.disabled && b.closest("[data-ragu-wadah]")) { S.halRagu = Number(d.hal); sorotHalaman(b, S.halRagu); nanti(gambarHasil); }
    else if (d.batal) { S.batal = d.batal.replace(":", ""); nanti(gambarRiwayat); }
    else if ("batalTidak" in d) { S.batal = null; nanti(gambarRiwayat); }
    else if (d.batalYa) batalkan(d.batalYa, b);
    else if (d.aksi === "ulang") { riw.innerHTML = hantuHtml(2); riwayat(); }
  });
  riwayat();
}
