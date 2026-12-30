/* /admin, tab iuran: antrean bukti bayar, tagihan per tahun dengan bukti dan teguran, serta hak suara (SURAT-ANGGOTA-UNIT.md P-9, §5).
   Tagihan dibayar lewat unggah bukti; admin menandai lunas, menolak bukti, atau membatalkan. Penegakan hak suara hanya oleh super.
   INP: saringan dan tombol berubah seketika; tabel menyusul lewat nanti(). */
import { t, angka, ada, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatTeks, pesanHtml, rupiah } from "/inti/umum.js";
import { jendelaBorang } from "/inti/borang.js";
import { calonTegur } from "/inti/tegur.js";
import { pasangTabel } from "/admin_tabel.js";
import { keadaan } from "/admin_umum.js";
import { tombolHtml, aksiHtml as aksiBtnHtml } from "/keanggotaan_umum.js";

const KATEGORI = ["pelajar", "individu", "ngo", "usaha_kecil", "usaha_besar", "utama"], STATUS = ["terbuka", "menunggu", "lunas", "dibatalkan"];
const PIL = { terbuka: "jm-pil-warn", menunggu: "", lunas: "jm-pil-ok", dibatalkan: "jm-pil-bad" };
const JENIS_OTOMATIS = ["individu", "utama", "organisasi", "baru-registrasi"], JENIS_PILIH = ["perusahaan", "koperasi"];
const tahunKini = () => new Date().getFullYear(), hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const label = (awalan, v) => (ada(awalan + v) ? t(awalan + v) : v || "");
const pilihHtml = (id, kunci, opsi, nilai) => `<div class="jm-medan"><label for="${esc(id)}">${esc(t(kunci))}</label><select class="jm-pilih" data-ikon="daftar" id="${esc(id)}">${opsi.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(nilai) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></div>`;

export function panelTagihan(host) {
  const S = { tahun: tahunKini(), status: "", baris: [], teguran: [] };
  host.innerHTML = `<div class="kg-papan"><div class="kg-bar"><div class="jm-form-grid">${pilihHtml("itgTahun", "itg.f.tahun", [0, 1, 2, 3, 4].map((i) => [tahunKini() + 1 - i, String(tahunKini() + 1 - i)]), S.tahun)}${pilihHtml("itgStatus", "itg.f.status", [["", t("itg.semua")], ...STATUS.map((s) => [s, t("itg.s." + s)])], "")}</div>
    <span class="jm-aksi">${tombolHtml({ "massal": "" }, "surel", "itg.tm.tombol", "")}${tombolHtml({ "buat": "" }, "tambah", "itg.buat", "jm-tbl-utama")}</span></div><div data-st aria-live="polite"></div><div data-tabel>${hantuHtml(4)}</div></div>`;
  const el = host.querySelector("[data-tabel]"), st = host.querySelector("[data-st]");
  const kabari = (j, teks) => { st.innerHTML = teks ? pesanHtml(j, teks) : ""; };
  const teguranKe = (r) => S.teguran.filter((g) => g.anggota_id === r.anggota_id && g.tahun === r.tahun).length;
  const K = (k, tampil, lain = {}) => ({ k, judul: t("itg.k." + k), tampil, ...lain });
  const cetakHtml = (r) => (r.status === "dibatalkan" ? "" : aksiBtnHtml({ "cetak": Number(r.id) }, "pdf", r.status === "lunas" ? "tc.b_kuitansi" : "tc.b_surat"));
  const aksiHtml = (r) => (["terbuka", "menunggu"].includes(r.status)
    ? `<span class="jm-aksi">${cetakHtml(r)}${aksiBtnHtml({ "lunas": Number(r.id) }, "centang", "itg.a.lunas")}${aksiBtnHtml({ "kategori": Number(r.id) }, "ubah", "itg.a.kategori")}${r.status === "menunggu" ? aksiBtnHtml({ "tolak": Number(r.id) }, "silang", "itg.a.tolak") : ""}${teguranKe(r) < 2 ? aksiBtnHtml({ "tegur": Number(r.id) }, "surel", "itg.a.tegur") : ""}${aksiBtnHtml({ "batal": Number(r.id) }, "blokir", "itg.a.batal", "jm-tbl-bahaya")}</span>` : `<span class="jm-aksi">${cetakHtml(r)}</span>${r.catatan ? `<small class="jm-bantu">${esc(r.catatan)}</small>` : ""}`);
  function gambar() {
    pasangTabel(el, {
      baris: S.baris, per: 20, cari: true, kosong: S.status ? "itg.kosong" : "itg.kosong_tahun", galatHtml: keadaan, csv: { nama: "tagihan-iuran-" + S.tahun, kepala: ["nomor", "nama", "tahun", "kategori", "nominal", "jatuh_tempo", "status", "dibayar_pada"], baris: (r) => [r.nomor, r.nama, r.tahun, r.kategori, r.nominal, r.jatuh_tempo, r.status, r.dibayar_pada] },
      kolom: [
        K("nama", (r) => `<span class="kg-sel"><b>${esc(r.nama || r.anggota_id)}</b><small>${esc(r.nomor)}</small></span>`, { teks: (r) => [r.nama, r.nomor].join(" "), nilai: (r) => r.nama || "" }),
        K("kategori", (r) => esc(label("itg.kat.", r.kategori)), { saring: true, label: (v) => label("itg.kat.", v) }),
        K("nominal", (r) => esc(rupiah(r.nominal)), { num: true }),
        K("jatuh_tempo", (r) => (r.jatuh_tempo ? esc(tanggal(r.jatuh_tempo)) : "-"), { nilai: (r) => r.jatuh_tempo || "" }),
        K("status", (r) => `<span class="kg-pils"><span class="jm-pil ${PIL[r.status] ?? ""}">${esc(t("itg.s." + r.status))}</span>${teguranKe(r) ? `<span class="jm-pil jm-pil-warn">${esc(t("itg.teguran_ke", { n: angka(teguranKe(r)) }))}</span>` : ""}</span>`, { saring: true, label: (v) => t("itg.s." + v) }),
        K("bukti", (r) => (r.ada_bukti ? `<a class="jm-tbl jm-tbl-kecil" href="/api/iuran-tagihan/${Number(r.id)}/bukti" download>${ikon("unduh", 16)}<span>${esc(t("itg.bukti"))}</span></a>` : "-"), { urut: false, cari: false, csv: false }),
        K("aksi", aksiHtml, { urut: false, cari: false, csv: false }),
      ],
    });
  }
  async function muat() {
    try { const d = await api(`/api/iuran-tagihan/admin?tahun=${S.tahun}${S.status ? "&status=" + S.status : ""}`); S.baris = d.baris; S.teguran = d.teguran; }
    catch (e) { el.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(() => {
      gambar();
      // belum ada tagihan sama sekali: prasyaratnya basis anggota
      if (!S.baris.length && !S.status) el.insertAdjacentHTML("beforeend", `<p><a class="jm-tbl jm-tbl-kecil" href="/admin?tab=anggota&amp;bagian=muat" data-ke="anggota">${ikon("unggah", 16)}<span>${esc(t("akg.t.muat"))}</span></a></p>`);
    });
  }
  const aksi = async (id, badan, pesan) => { await api("/api/iuran-tagihan/" + id, { metode: "PATCH", badan }).then((h) => kabari("ok", [t(pesan), "kta_sampai" in h ? (h.kta_sampai ? t("itg.a.lunas_kta", { tanggal: tanggal(h.kta_sampai, { gaya: "panjang" }) }) : t("itg.a.lunas_tanpa_kta")) : ""].join(" ").trim())); muat(); };

  /* buat tagihan: baris basis dikirim 200 per kiriman, kemajuan ditulis sebagai teks */
  function bukaBuat() {
    const kat = (j) => ({ nama: "kat_" + j, label: "itg.b.kat_" + j, jenis: "pilih", opsi: [["", t("itg.b.lewati")], ...["usaha_kecil", "usaha_besar", "ngo"].map((k) => [k, t("itg.kat." + k)])], bantu: "itg.b.kat_bantu" });
    const d = jendelaBorang({
      judul: t("itg.b.j"), tombol: t("itg.buat"), ikonTombol: "tambah",
      isiHtml: () => `<p class="jm-bantu">${esc(t("itg.b.d"))}</p>`,
      medan: [{ nama: "tahun", label: "itg.f.tahun", jenis: "angka", wajib: true, min: 2020, maks: 2100, bulat: true, nilai: S.tahun }, { nama: "jatuh_tempo", label: "itg.k.jatuh_tempo", jenis: "tanggal" }, ...JENIS_PILIH.map(kat)],
      kirim: async (isi) => {
        const maju = d.querySelector(".bo-status");
        const basis = (await api("/api/admin/anggota-basis")).baris.filter((r) => !r.tanda && r.status !== "wafat" && r.iuran?.[isi.tahun] !== "1");
        const butir = basis.flatMap((r) => (JENIS_OTOMATIS.includes(r.jenis) ? [{ anggota_id: r.id }] : JENIS_PILIH.includes(r.jenis) && isi["kat_" + r.jenis] ? [{ anggota_id: r.id, kategori_cadangan: isi["kat_" + r.jenis] }] : []));
        if (!butir.length) throw { teks: t("itg.b.tak_ada") };
        const h = { dibuat: 0, dilewati: 0, tanpa: 0 };
        for (let i = 0; i < butir.length; i += 200) {
          maju.innerHTML = `<p class="kg-kemajuan" role="status">${esc(t("itg.b.maju", { a: angka(Math.min(i + 200, butir.length)), n: angka(butir.length) }))}</p>`;
          const r = await api("/api/iuran-tagihan/buat", { metode: "POST", badan: { tahun: isi.tahun, ...(isi.jatuh_tempo && { jatuh_tempo: isi.jatuh_tempo }), butir: butir.slice(i, i + 200) } });
          h.dibuat += r.dibuat; h.dilewati += r.dilewati; h.tanpa += r.tanpa_tarif.length;
        }
        S.tahun = isi.tahun; host.querySelector("#itgTahun").value = String(isi.tahun);
        kabari("ok", t("itg.b.hasil", { dibuat: angka(h.dibuat), dilewati: angka(h.dilewati), tanpa: angka(h.tanpa) })); muat();
      },
    });
  }
  /* teguran sekaligus (REKOMENDASI-150 nomor 119): pratinjau dulu; tiap teguran lewat rute yang sama dengan per baris, server yang memutuskan sah atau tidak */
  async function bukaMassal() {
    let d0;
    try { d0 = await api("/api/iuran-tagihan/admin?status=terbuka"); } catch (e) { return kabari("galat", galatTeks(e.kode || "jaringan")); }
    const calon = calonTegur(d0.baris, d0.teguran, hariIni());
    if (!calon.length) return kabari("ok", t("itg.tm.kosong"));
    const d = jendelaBorang({
      judul: t("itg.tm.j", { n: angka(calon.length) }), tombol: t("itg.tm.catat", { n: angka(calon.length) }), ikonTombol: "surel",
      isiHtml: () => `<p class="jm-bantu">${esc(t("itg.tm.d"))}</p><ul tabindex="0" aria-label="${esc(t("itg.tm.daftar"))}">${calon.map((r) => `<li>${esc(t("itg.tm.baris", { nama: r.nama || r.anggota_id, tahun: r.tahun, ke: angka(r.ke), jumlah: rupiah(r.nominal) }))}</li>`).join("")}</ul><p>${tombolHtml({ "cetak-surat": "" }, "pdf", "itg.tm.cetak", "")}</p>`,
      medan: [{ nama: "tanggal", label: "itg.f.tgl_tegur", jenis: "tanggal", wajib: true, nilai: hariIni() }, { nama: "cara", label: "itg.f.cara", jenis: "teks", wajib: true, min: 3, maks: 80, bantu: "itg.f.cara_b" }],
      kirim: async (isi) => {
        const sah = calonTegur(d0.baris, d0.teguran, isi.tanggal);
        if (!sah.length) throw { teks: t("itg.tm.kosong") };
        let dicatat = 0, dilewati = 0;
        try {
          for (const r of sah) {
            try { await api("/api/iuran-tagihan/teguran", { metode: "POST", badan: { anggota_id: r.anggota_id, tahun: r.tahun, ...isi } }); dicatat++; }
            catch (e) { if (e.kode !== "konflik" && e.kode !== "tidak_ditemukan") throw e; dilewati++; }
            d.querySelector(".bo-status").textContent = t("itg.b.maju", { a: angka(dicatat + dilewati), n: angka(sah.length) });
          }
        } finally { muat(); }
        kabari("ok", t("itg.tm.hasil", { dicatat: angka(dicatat), dilewati: angka(dilewati) }));
      },
    });
    d.querySelector("[data-cetak-surat]").addEventListener("click", () => import("/inti/cetak.js").then((m) => m.cetakDokumen(calon.map(suratTegurHtml).join(""))));
  }
  host.addEventListener("change", (e) => {
    if (e.target.id === "itgTahun") S.tahun = Number(e.target.value); else if (e.target.id === "itgStatus") S.status = e.target.value; else return;
    el.innerHTML = hantuHtml(4); nanti(muat);
  });
  host.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset, r = S.baris.find((x) => x.id === Number(d.cetak || d.lunas || d.kategori || d.tolak || d.batal || d.tegur));
    if ("buat" in d) bukaBuat();
    else if ("massal" in d) bukaMassal();
    else if (d.aksi === "ulang") { el.innerHTML = hantuHtml(4); muat(); }
    else if (!r) return;
    else if (d.cetak) import("/tagihan_cetak.js").then((m) => m.cetakTagihan(r));
    else if (d.lunas) jendelaBorang({ judul: t("itg.a.lunas_j", { nomor: r.nomor }), tombol: t("itg.a.lunas"), isiHtml: () => `<p class="jm-bantu">${esc(t("itg.a.lunas_d"))}</p>`, medan: [{ nama: "dibayar_pada", label: "itg.f.dibayar", jenis: "tanggal", wajib: true, nilai: hariIni() }, { nama: "catatan", label: "itg.f.catatan", jenis: "teks", maks: 300, penuh: true }], kirim: (isi) => aksi(r.id, { aksi: "lunas", ...isi }, "itg.a.lunas_ok") });
    else if (d.kategori) jendelaBorang({ judul: t("itg.a.kategori_j", { nomor: r.nomor }), tombol: t("itg.a.kategori"), ikonTombol: "ubah", isiHtml: () => `<p class="jm-bantu">${esc(t("itg.a.kategori_d"))}</p>`, medan: [{ nama: "kategori", label: "itg.k.kategori", jenis: "pilih", wajib: true, nilai: r.kategori, opsi: KATEGORI.map((k) => [k, t("itg.kat." + k)]) }], kirim: (isi) => aksi(r.id, { aksi: "kategori", ...isi }, "itg.a.kategori_ok") });
    else if (d.tolak) jendelaBorang({ judul: t("itg.a.tolak_j", { nomor: r.nomor }), tombol: t("itg.a.tolak"), ikonTombol: "silang", medan: [{ nama: "catatan", label: "itg.f.alasan", jenis: "teks", wajib: true, min: 3, maks: 300, penuh: true }], kirim: (isi) => aksi(r.id, { aksi: "tolak", ...isi }, "itg.a.tolak_ok") });
    else if (d.batal) jendelaBorang({ judul: t("itg.a.batal_j", { nomor: r.nomor }), tombol: t("itg.a.batal"), ikonTombol: "blokir", isiHtml: () => `<p class="jm-bantu">${esc(t("itg.a.batal_d"))}</p>`, medan: [{ nama: "catatan", label: "itg.f.alasan", jenis: "teks", wajib: true, min: 3, maks: 300, penuh: true }], kirim: (isi) => aksi(r.id, { aksi: "batal", ...isi }, "itg.a.batal_ok") });
    else if (d.tegur) jendelaBorang({ judul: t("itg.a.tegur_j", { nama: r.nama || r.nomor, n: angka(teguranKe(r) + 1) }), tombol: t("itg.a.tegur"), ikonTombol: "surel", isiHtml: () => `<p class="jm-bantu">${esc(t("itg.a.tegur_d"))}</p>`,
      medan: [{ nama: "tanggal", label: "itg.f.tgl_tegur", jenis: "tanggal", wajib: true, nilai: hariIni() }, { nama: "cara", label: "itg.f.cara", jenis: "teks", wajib: true, min: 3, maks: 80, bantu: "itg.f.cara_b" }],
      kirim: async (isi) => { await api("/api/iuran-tagihan/teguran", { metode: "POST", badan: { anggota_id: r.anggota_id, tahun: r.tahun, ...isi } }); kabari("ok", t("itg.a.tegur_ok")); muat(); } });
  });
  muat();
}

const suratTegurHtml = (r) => `<section class="cd-halaman"><p class="cd-kop">${esc(t("itg.tm.s.org"))}</p><h1>${esc(t("itg.tm.s.judul", { ke: angka(r.ke) }))}</h1>
  <p>${esc(t("itg.tm.s.kepada", { nama: r.nama || r.anggota_id }))}</p><p>${esc(t("itg.tm.s.isi", { nomor: r.nomor, tahun: r.tahun, jumlah: rupiah(r.nominal), batas: tanggal(`${r.tahun + 1}-06-30`, { gaya: "panjang" }) }))}</p>
  <p>${esc(t("itg.tm.s.mohon"))}</p><p>${esc(t("itg.tm.s.ttd"))}</p></section>`;

/* ---------- antrean bukti bayar (REKOMENDASI-150 nomor 117): satu daftar, putusan lewat rute masing-masing ---------- */
const SUMBER_BUKTI = [
  { j: "daftar", url: "/api/admin/pendaftaran?bukti=menunggu", baris: (r) => ({ id: r.bid, nama: r.nama, nominal: r.iuran, bukti: `/api/admin/pendaftaran/bukti/${Number(r.bid)}` }),
    putus: (id, ya, alasan) => api("/api/admin/pendaftaran/bukti/" + id, { metode: "POST", badan: ya ? { aksi: "terima" } : { aksi: "tolak", catatan: alasan } }) },
  { j: "mandiri", url: "/api/admin/iuran", saring: (r) => r.status === "menunggu" && r.jalur === "bukti", baris: (r) => ({ id: r.id, nama: r.nama, nominal: r.gross, bukti: `/api/iuran/${Number(r.id)}/bukti` }),
    putus: (id, ya, alasan) => api("/api/admin/iuran/" + id, { metode: "POST", badan: ya ? { aksi: "setuju" } : { aksi: "tolak", alasan } }) },
  { j: "tagihan", url: "/api/iuran-tagihan/admin?status=menunggu", baris: (r) => ({ id: r.id, nama: `${r.nama || r.anggota_id} (${r.nomor})`, nominal: r.nominal, bukti: `/api/iuran-tagihan/${Number(r.id)}/bukti` }),
    putus: (id, ya, alasan) => api("/api/iuran-tagihan/" + id, { metode: "PATCH", badan: ya ? { aksi: "lunas" } : { aksi: "tolak", catatan: alasan } }) },
  { j: "acara", url: "/api/admin/acara-bayar", baris: (r) => ({ id: r.id, nama: `${r.nama} (${r.event_id})`, nominal: r.jumlah, bukti: `/api/acara/bayar/${Number(r.id)}/bukti` }),
    putus: (id, ya, alasan) => api("/api/admin/acara-bayar/" + id, { metode: "POST", badan: ya ? { aksi: "setuju" } : { aksi: "tolak", alasan } }) },
];
export function panelBukti(host) {
  let baris = [];
  host.innerHTML = `<div class="kg-papan"><div data-st aria-live="polite"></div><div data-tabel>${hantuHtml(4)}</div></div>`;
  const el = host.querySelector("[data-tabel]"), st = host.querySelector("[data-st]");
  const jenis = (j) => t("itg.bm.j." + j);
  async function muat() {
    const hasil = await Promise.allSettled(SUMBER_BUKTI.map((s) => api(s.url)));
    baris = hasil.flatMap((h, i) => (h.status === "fulfilled" ? h.value.baris.filter(SUMBER_BUKTI[i].saring ?? (() => true)).map((r) => ({ ...SUMBER_BUKTI[i].baris(r), j: SUMBER_BUKTI[i].j })) : []));
    const gagal = SUMBER_BUKTI.filter((_, i) => hasil[i].status === "rejected").map((s) => jenis(s.j));
    nanti(() => {
      if (gagal.length) st.innerHTML = pesanHtml("galat", t("itg.bm.gagal", { jenis: gagal.join(", ") }));
      pasangTabel(el, { baris, per: 20, cari: true, kosong: "itg.bm.kosong", kolom: [
        { k: "j", judul: t("itg.bm.k.jenis"), tampil: (r) => esc(jenis(r.j)), saring: true, label: jenis },
        { k: "nama", judul: t("itg.k.nama") },
        { k: "nominal", judul: t("itg.k.nominal"), num: true, tampil: (r) => (r.nominal ? esc(rupiah(r.nominal)) : "-") },
        { k: "aksi", judul: t("itg.k.aksi"), urut: false, cari: false, csv: false, tampil: (r) => `<span class="jm-aksi"><a class="jm-tbl jm-tbl-kecil" href="${esc(r.bukti)}" target="_blank" rel="noopener">${ikon("unduh", 16)}<span>${esc(t("itg.bukti"))}</span></a>${[["setuju", "centang", "itg.bm.setuju"], ["tolak", "silang", "itg.a.tolak"]].map(([a, ik, k]) => aksiBtnHtml({ [a]: `${r.j}:${Number(r.id)}` }, ik, k)).join("")}</span>` },
      ] });
    });
  }
  host.addEventListener("click", (e) => {
    const d = e.target.closest("button")?.dataset, kunci = d?.setuju ?? d?.tolak;
    const r = kunci && baris.find((x) => `${x.j}:${Number(x.id)}` === kunci);
    if (!r) return;
    const ya = d.setuju != null, s = SUMBER_BUKTI.find((x) => x.j === r.j);
    jendelaBorang({
      judul: t(ya ? "itg.bm.setuju_j" : "itg.bm.tolak_j", { nama: r.nama }), tombol: t(ya ? "itg.bm.setuju" : "itg.a.tolak"), ikonTombol: ya ? "centang" : "silang",
      isiHtml: () => `<p class="jm-bantu">${esc(jenis(r.j))}, ${esc(r.nominal ? rupiah(r.nominal) : "-")}</p>`,
      medan: ya ? [] : [{ nama: "alasan", label: "itg.f.alasan", jenis: "teks", wajib: true, min: 3, maks: 300, penuh: true }],
      kirim: async (isi) => { await s.putus(r.id, ya, isi.alasan); st.innerHTML = pesanHtml("ok", t(ya ? "itg.bm.setuju_ok" : "itg.a.tolak_ok")); await muat(); },
    });
  });
  muat();
}

/* ---------- hak suara ---------- */
export function panelHakSuara(host, saya) {
  host.innerHTML = `<div class="kg-papan" data-isi>${hantuHtml(3)}</div>`;
  const isi = host.querySelector("[data-isi]"), bolehAtur = saya?.peran === "super";
  const modeHtml = (mode) => `<section class="jm-kartu kg-blok" aria-labelledby="ihsModeJ"><h3 class="jm-ex-hd" id="ihsModeJ">${ikon("survei", 20)}<span>${esc(t("ihs.mode_j"))}</span></h3>
    <p class="kg-status"><span class="jm-pil ${mode === "tegakkan" ? "jm-pil-ok" : "jm-pil-warn"}">${esc(t("ihs.mode." + mode))}</span></p><p>${esc(t("ihs.mode_d." + mode))}</p><p class="jm-bantu">${esc(t("ihs.aturan"))}</p>
    ${bolehAtur ? `<div data-st aria-live="polite"></div><div class="jm-aksi">${tombolHtml({ mode: mode === "tegakkan" ? "keterangan" : "tegakkan" }, mode === "tegakkan" ? "info" : "perisai", mode === "tegakkan" ? "ihs.ke_keterangan" : "ihs.ke_tegakkan", "")}</div>` : `<p class="jm-bantu">${esc(t("ihs.hanya_super"))}</p>`}</section>`;
  function gambar(d) {
    isi.innerHTML = `${modeHtml(d.mode)}<section class="jm-kartu kg-blok" aria-labelledby="ihsDaftarJ"><h3 class="jm-ex-hd" id="ihsDaftarJ">${ikon("orang", 20)}<span>${esc(t("ihs.daftar_j", { n: angka(d.tanpa_hak.length) }))}</span></h3><p class="jm-bantu">${esc(t(d.mode === "tegakkan" ? "ihs.daftar_d.tegakkan" : "ihs.daftar_d.keterangan"))}</p><div data-tabel></div></section>`;
    pasangTabel(isi.querySelector("[data-tabel]"), { baris: d.tanpa_hak, per: 20, cari: d.tanpa_hak.length > 20, kosong: "ihs.kosong", kolom: [{ k: "nama", judul: t("ihs.k.nama") }, { k: "id", judul: t("ihs.k.id"), tampil: (r) => `<small class="jm-bantu">${esc(r.id)}</small>` }] });
  }
  async function muat() {
    try { const d = await api("/api/iuran-tagihan/hak-suara"); nanti(() => gambar({ ...d, tanpa_hak: d.tanpa_hak ?? [] })); } catch (e) { isi.innerHTML = keadaan(e.kode || "umum"); }
  }
  host.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mode]");
    if (e.target.closest('[data-aksi="ulang"]')) { isi.innerHTML = hantuHtml(3); return void muat(); }
    if (!b) return;
    // dua langkah: tombol pertama meminta kepastian, tombol kedua mengirim
    if (!b.dataset.yakin) { b.dataset.yakin = "1"; b.classList.add("jm-tbl-bahaya"); b.querySelector("span").textContent = t(b.dataset.mode === "tegakkan" ? "ihs.yakin_tegakkan" : "ihs.yakin_keterangan"); return; }
    b.disabled = true;
    api("/api/iuran-tagihan/hak-suara", { metode: "PUT", badan: { mode: b.dataset.mode } }).then(muat, (x) => { b.disabled = false; isi.querySelector("[data-st]").innerHTML = pesanHtml("galat", galatTeks(x.kode || "jaringan")); });
  });
  muat();
}
