/* /persuratan dan tab Persuratan di /admin (docs/perencanaan/SURAT-ANGGOTA-UNIT.md §4): surat keluar, surat masuk, disposisi saya, templat, arsip.
   Satu modul untuk dua tempat: halaman memanggil panelPersuratan sendiri, /admin memuatnya saat tabnya dibuka.
   Keadaan di alamat: ?bag=<bagian>, saringan (status, jenis, cari, sumber, tahun, dari, sampai), hal, lalu id=<nomor baris>, baru=1, atau ubah=<id>.
   Nomor surat tidak pernah diketik di sini: hanya tampil sesudah server memberinya (P-3). Hak ditegakkan server; layar hanya tidak menampilkan yang bukan haknya.
   INP: tombol bagian, saringan, dan nomor halaman berubah seketika; daftar dan lembar menyusul lewat nanti(). */
import { t, ada, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { esc, ikon, nanti, debounce, hantuHtml, galatHtml, galatTeks, kosongHtml, pesanHtml, GalatApi } from "/inti/umum.js";
import { exHtml, cariHtml, pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { jendelaBorang } from "/inti/borang.js";
import { isiTemplat, medanKurang, tanggalPanjang } from "/inti/surat_templat.js";
import { uraiCsv } from "/admin_isian_csv.js";

const BAGIAN = [["keluar", "unggah"], ["masuk", "unduh"], ["disposisi", "bendera"], ["templat", "teks"], ["arsip", "buku"], ["tindakan", "lonceng"]];
const SIFAT = ["biasa", "penting", "segera", "rahasia"], AKSES = ["admin", "pengurus"];
const JENIS = ["surat", "undangan", "permohonan", "tugas", "sk", "notulen", "rundown", "lain"], DERET_JENIS = { sk: "SK", notulen: "NTL" };
const DERET_SURAT = ["KU", "EXE", "ACARA", "SK", "NTL"], TANPA_KEPADA = ["sk", "notulen", "rundown", "lain"];
const ALUR = ["draf", "diperiksa", "bernomor", "terkirim", "dijawab"];
const ST = { keluar: [...ALUR, "batal"], masuk: ["diterima", "didisposisi", "selesai"], disposisi: ["baru", "dikerjakan", "selesai"] };
const PIL = { diperiksa: "jm-pil-warn", bernomor: "jm-pil-ok", terkirim: "jm-pil-ok", dijawab: "jm-pil-ok", batal: "jm-pil-bad", diterima: "jm-pil-warn", didisposisi: "jm-pil-warn", selesai: "jm-pil-ok", baru: "jm-pil-warn", dikerjakan: "jm-pil-warn" };
const SARINGAN = ["status", "jenis", "cari", "sumber", "tahun", "dari", "sampai", "hal", "id", "baru", "ubah", "lihat", "seri"];
const KOLOM_MUAT = ["arah", "nomor", "tanggal", "perihal", "kepada", "pengirim", "diterima", "jenis", "sifat", "akses", "acara", "ringkas", "hasil"];
const MAKS_MUAT = 2000, MAKS_BERKAS = 15 * 1024 * 1024;
const TERIMA = ".pdf,.docx,.png,.jpg,.jpeg,.webp", TIPE = { tanggal: "date", jam: "time" };

/** Seperti api() bersama, ditambah daftar medan yang ditolak server dan badan mentah untuk unggahan. */
async function kirim(jalur, metode = "GET", badan, mentah) {
  const headers = { "x-pb": "1" };
  let body;
  if (mentah) { headers["content-type"] = mentah.type || "application/octet-stream"; body = mentah; }
  else if (badan !== undefined) { headers["content-type"] = "application/json"; body = JSON.stringify(badan); }
  let r;
  try { r = await fetch(jalur, { method: metode, credentials: "same-origin", headers, body }); } catch (e) { throw new GalatApi("jaringan", 0); }
  const d = await r.json().catch(() => null);
  if (r.ok) return d;
  const kode = typeof d?.kode === "string" && /^[a-z][a-z0-9_-]{1,40}$/.test(d.kode) ? d.kode : { 401: "belum_masuk", 403: "dilarang", 404: "tidak_ditemukan", 413: "terlalu_besar", 503: "fitur_belum_aktif" }[r.status] || "umum";
  const g = new GalatApi(kode, r.status);
  g.medan = Array.isArray(d?.medan) ? d.medan.map(String) : [];
  g.rinci = d;
  throw g;
}
const teksGalat = (e) => (ada("psr.g." + e.kode) ? t("psr.g." + e.kode) : galatTeks(e.kode || "umum"));
const label = (awalan, v) => (v == null || v === "" ? "-" : ada(awalan + v) ? t(awalan + v) : String(v));
const tgl = (v) => (v ? esc(tanggal(v)) : '<span class="jm-bantu">-</span>');
const pilHtml = (s) => `<span class="jm-pil ${PIL[s] ?? ""}">${esc(label("psr.s.", s))}</span>`;
const sifatHtml = (s) => (s && s !== "biasa" ? ` <span class="jm-pil ${s === "rahasia" ? "jm-pil-bad" : "jm-pil-warn"}">${esc(label("psr.sf.", s))}</span>` : "");
const baris2 = (v) => String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const opsi = (awalan, daftar, semua) => [...(semua ? [["", t(semua)]] : []), ...daftar.map((v) => [v, label(awalan, v)])];
const tombolHtml = (aksi, kunci, ik, kelas = "") => `<button type="button" class="jm-tbl ${esc(kelas)}" data-aksi="${esc(aksi)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;

/* ---------- lembar A4 ---------- */
/** s: { nomor, tanggal, perihal, sifat, kepada[], tembusan[], penanda[], teks, status }. Nomor kosong tidak pernah diisi layar. */
function lembarHtml(s) {
  const daftarHtml = (d) => d.map((x) => `<li>${esc(x)}</li>`).join("");
  const draf = !s.nomor && s.status !== "batal";
  return `<article class="psr-lembar${s.status === "batal" ? " psr-lembar-batal" : ""}" lang="id" data-no-ist>
    ${draf || s.status === "batal" ? `<p class="psr-cap">${esc(t(s.status === "batal" ? "psr.s.batal" : "psr.l.draf"))}</p>` : ""}
    <header class="psr-kop"><img src="/img/logo-meti-tanda.png" alt="" width="56" height="56"><p><b>${esc(t("psr.l.org"))}</b><span>${esc(t("psr.l.org_en"))}</span></p></header>
    <dl class="psr-kepala"><dt>${esc(t("psr.l.nomor"))}</dt><dd>${s.nomor ? esc(s.nomor) : `<i>${esc(t("psr.l.belum_nomor"))}</i>`}</dd>
      ${s.sifat && s.sifat !== "biasa" ? `<dt>${esc(t("psr.l.sifat"))}</dt><dd>${esc(label("psr.l.f.", s.sifat))}</dd>` : ""}
      <dt>${esc(t("psr.l.perihal"))}</dt><dd>${esc(s.perihal || "....")}</dd></dl>
    <p class="psr-tgl">${esc(s.tanggal ? tanggalPanjang(s.tanggal) : "")}</p>
    ${s.kepada?.length ? `<div class="psr-kepada"><p>${esc(t("psr.l.kepada"))}</p><ol>${daftarHtml(s.kepada)}</ol></div>` : ""}
    <div class="psr-badan">${esc(s.teks || "")}</div>
    ${s.penanda?.length ? `<div class="psr-ttd">${s.penanda.map((x) => `<p><span>${esc(x.jabatan || "")}</span><b>${esc(x.nama)}</b></p>`).join("")}</div>` : ""}
    ${s.tembusan?.length ? `<div class="psr-tembusan"><p>${esc(t("psr.l.tembusan"))}</p><ol>${daftarHtml(s.tembusan)}</ol></div>` : ""}
  </article>`;
}
/** Cetak hanya lembarnya: salinan lembar ditaruh langsung di body, sisanya disembunyikan gaya cetak, lalu dibuang lagi. */
function cetak(html) {
  document.getElementById("srCetak")?.remove();
  const w = document.createElement("div");
  w.id = "srCetak";
  w.innerHTML = html;
  document.body.append(w);
  document.documentElement.classList.add("psr-mencetak");
  addEventListener("afterprint", () => { document.documentElement.classList.remove("psr-mencetak"); w.remove(); }, { once: true });
  const logo = w.querySelector("img");
  if (logo && !logo.complete) logo.addEventListener("load", () => print(), { once: true }); else print();
}

export function panelPersuratan(el, saya) {
  const adm = ["admin", "super"].includes(saya?.peran), sup = saya?.peran === "super";
  const bagian = BAGIAN.filter(([k]) => adm || k !== "templat");
  const ac = new AbortController(), o = { signal: ac.signal };
  let meta = null, muatKe = 0, kotor = false;

  /* ---------- alamat ---------- */
  const baca = () => {
    const p = new URLSearchParams(location.search), bag = bagian.some(([k]) => k === p.get("bag")) ? p.get("bag") : bagian[0][0];
    return { bag, p, hal: Math.max(1, Number.parseInt(p.get("hal"), 10) || 1) };
  };
  /** Alamat dengan sebagian keadaan diganti. bersih: saringan bagian lama dibuang (pindah bagian atau buka rincian). */
  const alamat = (ubah, bersih = false) => {
    const p = new URLSearchParams(location.search);
    if (bersih) for (const k of SARINGAN) p.delete(k);
    for (const [k, v] of Object.entries(ubah)) { if (v == null || v === "") p.delete(k); else p.set(k, v); }
    return location.pathname + (p.size ? "?" + p : "");
  };
  /* pindah tampilan: isi baru mulai dari atas panel, bukan dari posisi gulir tampilan lama */
  const ke = (href, dorong = true) => { history[dorong ? "pushState" : "replaceState"](null, "", href); kotor = false; nanti(() => { gambar(); if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" }); }); };
  const tautHtml = (href, kunci, ik, kelas = "") => `<a class="jm-tbl ${esc(kelas)}" href="${esc(href)}" data-sr>${ikon(ik, 16)}<span>${esc(t(kunci))}</span></a>`;
  const kembaliHtml = (bag) => tautHtml(alamat({ bag }, true), "psr.kembali", "panah-kiri");
  const isi = () => el.querySelector("[data-psr-isi]");
  const pasang = (html) => { const w = isi(); if (w) w.innerHTML = html; return w; };
  const gagal = (e) => pasang(e.status === 403 ? kosongHtml("jm.akses.ditolak") : galatHtml(e.kode === "fitur_belum_aktif" ? e.kode : e.status === 404 ? "tidak_ditemukan" : e.kode || "umum"));
  /** Muat lalu gambar; jawaban yang kalah cepat dari klik berikutnya dibuang. */
  async function muat(jalur, lukis) {
    const ini = ++muatKe;
    try { const d = await kirim(jalur); if (ini === muatKe && el.isConnected) lukis(d); } catch (e) { if (ini === muatKe && el.isConnected) gagal(e); }
  }
  const saring = (kunci) => { const { p } = baca(), q = new URLSearchParams(); for (const k of kunci) if (p.get(k)) q.set(k, p.get(k)); return q; };

  /* ---------- tabel berhalaman ---------- */
  function tabelHtml(kolom, baris, kosong, d, satuan) {
    const selHtml = (c, r) => c.h(r);
    const badanHtml = () => (baris.length ? baris.map((r) => `<tr>${kolom.map((c, i) => `<td data-label="${esc(c.j)}"${i ? "" : ' class="psr-utama"'}>${selHtml(c, r)}</td>`).join("")}</tr>`).join("")
      : `<tr><td colspan="${kolom.length}" class="psr-nihil">${esc(t(kosong))}</td></tr>`);
    return `<div class="jm-gulir"><table class="jm-tabel psr-tabel"><thead><tr>${kolom.map((c) => `<th scope="col"${c.aksi ? ' data-urut="tidak"' : ""}>${esc(c.j)}</th>`).join("")}</tr></thead><tbody>${badanHtml()}</tbody></table></div>
      ${d ? paginasiHtml({ hal: d.hal, total: d.total, per: d.per, satuan }) : ""}`;
  }
  /* kontrol saringan dikenali dari id "psr-s-<nama>"; isi kotak cari dipasang sesudah digambar (isiCari) */
  const saringHtml = (isi) => '<search class="jm-saring psr-saring">' + isi + "</search>" + `<div data-psr-daftar>${hantuHtml(5)}</div>`;
  const pilSaring = (nama, ik, kunciLabel, daftar, p) => pilihHtml({ id: "psr-s-" + nama, ikon: ik, label: t(kunciLabel), opsi: daftar, nilai: p.get(nama) || "" });
  const cariSaring = () => cariHtml({ id: "psr-s-cari", label: t("psr.cari") });
  const isiCari = () => { const i = el.querySelector("#psr-s-cari"); if (i) { i.value = baca().p.get("cari") || ""; i.maxLength = 100; } };
  const namaSaring = (i) => (i.id?.startsWith("psr-s-") ? i.id.slice(6) : "");
  const daftarEl = () => el.querySelector("[data-psr-daftar]");
  const lukisDaftar = (html) => { const w = daftarEl(); if (w) w.innerHTML = html; };
  const tautBaris = (bag, r, teks) => `<a href="${esc(alamat({ bag, id: r.id }, true))}" data-sr>${esc(teks || "-")}</a>`;

  /* ---------- surat keluar ---------- */
  const nomorHtml = (r) => (r.nomor ? `<b class="psr-no">${esc(r.nomor)}</b>` : `<span class="jm-bantu">${esc(t("psr.belum_nomor"))}</span>`) + (r.asal === "lama" ? ` <span class="jm-pil">${esc(t("psr.lama"))}</span>` : "");
  function keluar() {
    const { p } = baca();
    pasang(exHtml({ ikon: "unggah", topik: t("psr.bag.keluar"), judulHtml: esc(t("psr.keluar.judul")), aksiHtml: adm ? tautHtml(alamat({ bag: "keluar", baru: 1 }, true), "psr.keluar.baru", "tambah", "jm-tbl-utama") : "",
      isiHtml: saringHtml(cariSaring() + pilSaring("status", "status", "psr.k.status", opsi("psr.s.", ST.keluar, "psr.semua_status"), p) + pilSaring("jenis", "jenis", "psr.k.jenis", opsi("psr.j.", JENIS, "psr.semua_jenis"), p)) }));
    isiCari();
    muatKeluar();
  }
  const muatKeluar = () => muat("/api/persuratan/keluar?" + saring(["status", "jenis", "cari", "hal"]), (d) => lukisDaftar(tabelHtml([
    { j: t("psr.k.perihal"), h: (r) => tautBaris("keluar", r, r.perihal) + sifatHtml(r.sifat) },
    { j: t("psr.k.nomor"), h: nomorHtml },
    { j: t("psr.k.tanggal"), h: (r) => tgl(r.tanggal) },
    { j: t("psr.k.kepada"), h: (r) => esc((r.kepada || []).join(", ") || "-") },
    { j: t("psr.k.jenis"), h: (r) => esc(label("psr.j.", r.jenis)) },
    { j: t("psr.k.status"), h: (r) => pilHtml(r.status) }], d.baris, "psr.keluar.kosong", d, "psr.u.surat")));

  const alurHtml = (r) => `<ol class="psr-alur" aria-label="${esc(t("psr.alur"))}">${ALUR.map((s, i) => {
    const kini = ALUR.indexOf(r.status), lewat = r.status !== "batal" && i < kini, aktif = s === r.status;
    return `<li class="${lewat ? "lewat" : aktif ? "kini" : ""}"${aktif ? ' aria-current="step"' : ""}>${ikon(lewat ? "centang" : aktif ? "sasaran" : "jam", 16)}<span>${esc(t("psr.s." + s))}</span></li>`;
  }).join("")}${r.status === "batal" ? `<li class="batal" aria-current="step">${ikon("blokir", 16)}<span>${esc(t("psr.s.batal"))}</span></li>` : ""}</ol>`;
  const berkasHtml = (induk, r) => `<section class="jm-kartu psr-blok" aria-labelledby="srBerkasJ"><h3 class="jm-ex-hd" id="srBerkasJ">${ikon("pdf", 16)}<span>${esc(t("psr.berkas"))}</span></h3>
    ${r.berkas?.length ? `<ul class="psr-berkas">${r.berkas.map((b) => `<li><a href="/api/persuratan/berkas/${esc(b.id)}" download>${ikon("unduh", 16)}<span>${esc(b.nama)}</span></a><small class="jm-bantu">${esc(label("psr.lb.", b.label))}, ${esc(angka(Math.max(1, Math.round(b.ukuran / 1024))))} KB</small></li>`).join("")}</ul>` : `<p class="jm-bantu">${esc(t("psr.berkas.kosong"))}</p>`}
    ${adm ? `<form class="psr-unggah" data-unggah="${esc(induk)}"><div class="jm-medan"><label for="srBerkas">${esc(t("psr.berkas.pilih"))}</label><input class="jm-isian" type="file" id="srBerkas" name="berkas" accept="${TERIMA}" required aria-describedby="srBerkasB"><p class="jm-bantu" id="srBerkasB">${esc(t("psr.berkas.bantu"))}</p></div>
      <div class="jm-medan"><label for="srLabel">${esc(t("psr.berkas.label"))}</label><select class="jm-pilih" data-ikon="daftar" id="srLabel" name="label">${["surat", "lampiran", "bukti"].map((v) => `<option value="${esc(v)}">${esc(t("psr.lb." + v))}</option>`).join("")}</select></div>
      <button type="submit" class="jm-tbl">${ikon("unggah", 16)}<span>${esc(t("psr.berkas.unggah"))}</span></button><div class="psr-status" aria-live="polite"></div></form>` : ""}</section>`;
  /* pasangan [kunci label, HTML nilai]: pemanggil yang meng-escape nilainya */
  const nilaiHtml = (v) => v;
  const infoHtml = (pasangan) => `<dl class="psr-info">${pasangan.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${nilaiHtml(v)}</dd></div>`).join("")}</dl>`;

  let buka = null; // baris rincian yang sedang tampil, dipakai tombol aksinya
  function rinciKeluar(id) {
    pasang(hantuHtml(6));
    muat("/api/persuratan/keluar/" + encodeURIComponent(id), (r) => {
      buka = r;
      const s = r.status, aksiHtml = () => (!adm ? "" : [
        ["draf", "diperiksa"].includes(s) ? tautHtml(alamat({ bag: "keluar", ubah: r.id }, true), "psr.a.sunting", "ubah") : "",
        s === "draf" ? tombolHtml("periksa", "psr.a.periksa", "centang", "jm-tbl-utama") : "",
        s === "diperiksa" ? tombolHtml("nomor", "psr.a.nomor", "lencana", "jm-tbl-utama") + tombolHtml("kembalikan", "psr.a.kembalikan", "balik") : "",
        s === "bernomor" ? tombolHtml("kirim", "psr.a.kirim", "surel", "jm-tbl-utama") : "",
        ["bernomor", "terkirim", "dijawab"].includes(s) ? tombolHtml("kode", "pst.q.buka", "qr") : "",
        s === "terkirim" ? tombolHtml("dijawab", "psr.a.dijawab", "kutip", "jm-tbl-utama") : "",
        s !== "batal" && r.asal !== "lama" ? tombolHtml("batal", "psr.a.batal", "blokir", "jm-tbl-bahaya") : ""].join(""));
      pasang(exHtml({ ikon: "unggah", topik: label("psr.j.", r.jenis), judulHtml: esc(r.perihal), subHtml: nomorHtml(r), aksiHtml: kembaliHtml("keluar"),
        isiHtml: `${alurHtml(r)}${s === "draf" && adm && !meta?.satu_admin ? `<p class="psr-catat">${ikon("info", 16)}<span>${esc(t("psr.periksa.lain"))}</span></p>` : ""}
          <div class="psr-status" data-psr-status aria-live="polite"></div>
          <div class="psr-dua"><div class="psr-kolom">
            <div class="jm-aksi psr-aksi">${aksiHtml()}${tombolHtml("cetak", "psr.a.cetak", "pdf")}</div>
            ${infoHtml([["psr.k.status", pilHtml(s)], ["psr.k.sifat", esc(label("psr.sf.", r.sifat))], ["psr.k.akses", esc(label("psr.ak.", r.akses))], ["psr.k.tanggal", r.tanggal ? tgl(r.tanggal) : ""],
              ["psr.k.dikirim", r.tgl_kirim ? `${tgl(r.tgl_kirim)}, ${esc(r.cara_kirim || "")}` : ""], ["psr.k.batas_jawab", r.perlu_jawab ? (r.batas_jawab ? tgl(r.batas_jawab) : esc(t("psr.perlu_jawab"))) : ""],
              ["psr.k.jawaban", r.jawaban_id ? tautBaris("masuk", { id: r.jawaban_id }, t("psr.lihat_jawaban")) : ""], ["psr.k.acara", esc(r.acara || "")], ["psr.k.unit", esc(r.unit || "")],
              ["psr.k.pembuat", esc(r.pembuat_nama || "")], ["psr.k.pemeriksa", esc(r.pemeriksa_nama || "")], ["psr.k.alasan_batal", esc(r.alasan_batal || "")]])}
            ${berkasHtml("keluar", r)}</div>
            <div class="psr-pratinjau" data-psr-lembar>${lembarHtml(r)}</div></div>` }));
    });
  }
  /** Tindakan atas surat keluar: tiap tindakan membawa versi; versi usang berarti orang lain sudah mengubahnya. */
  async function tindak(nama, badan = {}) {
    const st = el.querySelector("[data-psr-status]");
    try { await kirim(`/api/persuratan/keluar/${buka.id}/${nama}`, "POST", { versi: buka.versi, ...badan }); rinciKeluar(buka.id); }
    catch (e) { if (st) st.innerHTML = pesanHtml("galat", teksGalat(e) + (e.medan?.length ? " " + t("psr.g.medan", { medan: e.medan.map(namaMedan).join(", ") }) : "")); if (e.kode === "versi_usang") nanti(() => rinciKeluar(buka.id)); throw e; }
  }
  const namaMedan = (m) => { const k = "psr.k." + m.replace(/^isi\./, ""); return ada(k) ? t(k) : m.replace(/^isi\./, ""); };
  const jendela = (judul, kunciTombol, ik, medan, jalankan, isiHtml) => jendelaBorang({ judul: t(judul), tombol: t(kunciTombol), ikonTombol: ik, medan, isiHtml: isiHtml || (() => ""),
    kirim: async (d) => { try { await jalankan(d); } catch (e) { e.teks = teksGalat(e); throw e; } } });
  const AKSI = {
    cetak: () => cetak(el.querySelector("[data-psr-lembar]").innerHTML),
    kode: () => import("/persuratan_kode.js").then((m) => m.bukaKode(buka)),
    urai: () => import("/persuratan_urai.js").then((m) => m.masukDariUndangan((id) => ke(alamat({ bag: "masuk", id }, true)))),
    periksa: () => tindak("periksa").catch(() => {}),
    kembalikan: () => tindak("kembalikan").catch(() => {}),
    /* Deret yang belum punya pencacah tahun itu mulai dari 1: tanyakan dulu soal surat bernomor di luar sistem (deret hanya bisa dinaikkan). */
    nomor: () => {
      const deret = buka.deret, tahun = Number((buka.tanggal || new Date(Date.now() + 7 * 3600e3).toISOString()).slice(0, 4));
      const baru = !!meta?.nomor && !meta.nomor.some((n) => n.kode === deret && n.tahun === tahun);
      jendela("psr.nomor.judul", "psr.a.nomor", "lencana", [], async () => { await tindak("nomor"); if (baru) meta.nomor.push({ kode: deret, tahun, terakhir: 1 }); },
        () => `${baru ? pesanHtml("info", t("psr.nomor.pertama", { kode: deret, tahun })) + `<p><a href="${esc(alamat({ bag: "templat" }, true))}">${esc(t("psr.nomor.pertama_taut"))}</a></p>` : ""}<p>${esc(t("psr.nomor.isi"))}</p><p class="jm-bantu">${esc(buka.tanggal ? t("psr.nomor.tgl", { tanggal: tanggalPanjang(buka.tanggal) }) : t("psr.nomor.hari_ini"))}</p>`);
    },
    kirim: () => jendela("psr.kirim.judul", "psr.a.kirim", "surel", [{ nama: "tgl_kirim", label: "psr.k.tgl_kirim", jenis: "tanggal", wajib: true, nilai: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10) }, { nama: "cara_kirim", label: "psr.k.cara_kirim", jenis: "teks", wajib: true, maks: 80, bantu: "psr.kirim.bantu" }], (d) => tindak("kirim", d)),
    dijawab: async () => {
      let masuk = [];
      try { masuk = (await kirim("/api/persuratan/masuk")).baris; } catch (e) { /* daftar kosong: dialog menjelaskan */ }
      if (!masuk.length) { el.querySelector("[data-psr-status]").innerHTML = pesanHtml("galat", t("psr.dijawab.kosong")); return; }
      jendela("psr.dijawab.judul", "psr.a.dijawab", "kutip", [{ nama: "jawaban_id", label: "psr.k.jawaban", jenis: "pilih", wajib: true, nomor: true, penuh: true, opsi: masuk.map((m) => [m.id, `${m.agenda || m.id}, ${m.pengirim}: ${m.perihal}`]) }], (d) => tindak("dijawab", d));
    },
    batal: () => jendela("psr.batal.judul", "psr.a.batal", "blokir", [{ nama: "alasan", label: "psr.k.alasan_batal", jenis: "panjang", wajib: true, maks: 500 }], (d) => tindak("batal", d), () => `<p>${esc(t(buka.nomor ? "psr.batal.isi_nomor" : "psr.batal.isi"))}</p>`),
  };

  /* ---------- formulir surat keluar ---------- */
  const templatSemua = () => [...(meta?.salinan || []).filter((x) => x.status === "aktif"), ...(meta?.templat || [])].filter((x) => x.jenis !== "disposisi");
  const templatDari = (kode) => { const [k, v] = String(kode || "").split(":"); return templatSemua().find((x) => x.kode === k && (v === undefined || String(x.versi) === v)) || templatSemua().find((x) => x.kode === k) || null; };
  const barisMedanHtml = (nama, kolom, nilai = {}) => `<div class="psr-baris" data-baris>${kolom.map(([k, l]) => `<label><span class="sr">${esc(l)}</span><input class="jm-isian" data-kol="${esc(k)}" ${k === "tenggat" ? 'type="date"' : `type="text" maxlength="160" placeholder="${esc(l)}"`} value="${esc(nilai[k] ?? "")}" autocomplete="off"></label>`).join("")}<button type="button" class="jm-tbl jm-tbl-kecil" data-buang title="${esc(t("psr.f.buang"))}" aria-label="${esc(t("psr.f.buang"))}">${ikon("silang", 16)}</button></div>`;
  const banyakHtml = (nama, lbl, kolom, nilai, wajib, maks = 40) => `<fieldset class="psr-banyak jm-penuh" data-banyak="${esc(nama)}" data-maks="${Number(maks)}" data-kolom="${esc(JSON.stringify(kolom))}"><legend>${esc(lbl)}${wajib ? "" : ` <span class="bo-ops">${esc(t("bo.opsional"))}</span>`}</legend>
    <div data-baris-wadah>${(nilai?.length ? nilai : [{}]).map((v) => barisMedanHtml(nama, kolom, v)).join("")}</div><button type="button" class="jm-tbl jm-tbl-kecil" data-tambah>${ikon("tambah", 16)}<span>${esc(t("psr.f.tambah"))}</span></button></fieldset>`;
  const bacaBanyak = (f, nama) => [...f.querySelectorAll(`[data-banyak="${nama}"] [data-baris]`)].map((b) => Object.fromEntries([...b.querySelectorAll("[data-kol]")].map((i) => [i.dataset.kol, i.value.trim()]))).filter((x) => Object.values(x).some(Boolean));
  const medanHtml = (nama, kunci, jenis, nilai, lain = {}) => {
    const id = "psrf-" + nama, atHtml = () => `id="${esc(id)}" name="${esc(nama)}"${lain.wajib ? " required" : ""}${lain.bantu ? ` aria-describedby="${esc(id)}-b"` : ""}`;
    const lbl = lain.teks ?? t(kunci), ctlHtml = () => (jenis === "pilih" ? `<select class="jm-pilih" data-ikon="daftar" ${atHtml()}>${lain.opsi.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(nilai ?? "") ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`
      : jenis === "panjang" ? `<textarea class="jm-isian" rows="${Number(lain.baris || 3)}" maxlength="${Number(lain.maks || 2000)}" ${atHtml()}>${esc(nilai ?? "")}</textarea>`
      : `<input class="jm-isian" type="${TIPE[jenis] || "text"}" ${jenis === "teks" ? `maxlength="${Number(lain.maks || 300)}" ` : ""}autocomplete="off" ${atHtml()} value="${esc(nilai ?? "")}">`);
    return `<div class="jm-medan${lain.penuh || jenis === "panjang" ? " jm-penuh" : ""}"><label for="${esc(id)}">${esc(lbl)}${lain.wajib ? "" : ` <span class="bo-ops">${esc(t("bo.opsional"))}</span>`}</label>${ctlHtml()}${lain.bantu ? `<p class="jm-bantu" id="${esc(id)}-b">${esc(t(lain.bantu))}</p>` : ""}</div>`;
  };
  /** Medan templat: nama isian berawalan "isi." supaya cocok dengan medan yang dilaporkan server. */
  const medanTemplatHtml = (tp, isiNilai = {}) => (tp ? tp.medan : [{ id: "badan", label: t("psr.f.badan"), jenis: "panjang", wajib: true }]).map((m) => {
    const v = isiNilai[m.id];
    if (m.jenis === "baris") return banyakHtml("isi." + m.id, m.label, m.kolom, v, m.wajib);
    if (m.jenis === "daftar") return medanHtml("isi." + m.id, "", "panjang", (v || []).join("\n"), { teks: m.label, wajib: m.wajib, bantu: "psr.f.per_baris", baris: 4, maks: 20000 });
    return medanHtml("isi." + m.id, "", m.jenis, v, { teks: m.label, wajib: m.wajib, baris: m.id === "badan" ? 12 : 3, maks: m.jenis === "panjang" ? 20000 : 300 });
  }).join("");
  function bacaForm(f, tp) {
    const v = (n) => f.elements[n]?.value.trim() ?? "", isiD = {};
    for (const m of tp ? tp.medan : [{ id: "badan", jenis: "panjang" }]) {
      const n = "isi." + m.id;
      isiD[m.id] = m.jenis === "baris" ? bacaBanyak(f, n) : m.jenis === "daftar" ? baris2(v(n)) : v(n);
    }
    return { templat: tp ? `${tp.kode}:${tp.versi}` : undefined, perihal: v("perihal"), jenis: v("jenis"), deret: v("deret"), tanggal: v("tanggal") || null, kepada: baris2(v("kepada")), tembusan: baris2(v("tembusan")),
      penanda: bacaBanyak(f, "penanda").filter((x) => x.nama).map((x) => ({ nama: x.nama, jabatan: x.jabatan || null })), sifat: v("sifat"), akses: v("akses"), acara: v("acara") || null, unit: v("unit") || null,
      perlu_jawab: f.elements.perlu_jawab.checked, batas_jawab: v("batas_jawab") || null, isi: isiD };
  }
  const pratinjau = (d, tp, r) => lembarHtml({ ...d, nomor: r?.nomor, status: r?.status, teks: tp ? isiTemplat(tp, d.isi) : d.isi.badan });

  async function formulir(id) {
    pasang(hantuHtml(8));
    let r = null;
    if (id) { try { r = await kirim("/api/persuratan/keluar/" + encodeURIComponent(id)); } catch (e) { gagal(e); return; } }
    if (!el.isConnected) return;
    if (r && !["draf", "diperiksa"].includes(r.status)) { ke(alamat({ bag: "keluar", id: r.id }, true), false); return; }
    let tp = r ? templatDari(r.templat) : null;
    const deretOpsi = () => (meta?.deret || []).filter((x) => DERET_SURAT.includes(x.kode)).map((x) => [x.kode, `${x.kode}, ${x.nama}`]);
    pasang(exHtml({ ikon: r ? "ubah" : "tambah", topik: t("psr.bag.keluar"), judulHtml: esc(t(r ? "psr.form.ubah" : "psr.form.baru")), subHtml: esc(t("psr.form.sub")), aksiHtml: r ? tautHtml(alamat({ bag: "keluar", id: r.id }, true), "psr.kembali", "panah-kiri") : kembaliHtml("keluar"),
      isiHtml: `<div class="psr-dua"><form class="psr-form psr-kolom" data-psr-form novalidate aria-label="${esc(t(r ? "psr.form.ubah" : "psr.form.baru"))}">
        <div class="jm-form-grid">
          ${medanHtml("templat", "psr.k.templat", "pilih", tp?.kode ?? "", { wajib: true, penuh: true, opsi: [["", t("psr.f.tanpa_templat")], ...templatSemua().map((x) => [x.kode, x.judul + (x.versi ? ` (${t("psr.versi", { n: x.versi })})` : "")])], bantu: "psr.f.templat_bantu" })}
          ${medanHtml("perihal", "psr.k.perihal", "teks", r?.perihal, { wajib: true, penuh: true })}
          ${medanHtml("jenis", "psr.k.jenis", "pilih", r?.jenis ?? tp?.jenis ?? "surat", { wajib: true, opsi: opsi("psr.j.", JENIS) })}
          ${medanHtml("deret", "psr.k.deret", "pilih", r?.deret ?? tp?.deret ?? "KU", { wajib: true, opsi: deretOpsi(), bantu: "psr.f.deret_bantu" })}
          ${medanHtml("tanggal", "psr.k.tanggal", "tanggal", r?.tanggal, { bantu: "psr.f.tanggal_bantu" })}
          ${medanHtml("sifat", "psr.k.sifat", "pilih", r?.sifat ?? "biasa", { wajib: true, opsi: opsi("psr.sf.", SIFAT) })}
          ${medanHtml("kepada", "psr.k.kepada", "panjang", (r?.kepada || []).join("\n"), { bantu: "psr.f.per_baris" })}
          ${medanHtml("tembusan", "psr.k.tembusan", "panjang", (r?.tembusan || []).join("\n"), { bantu: "psr.f.per_baris" })}
        </div>
        <fieldset class="psr-kelompok"><legend>${esc(t("psr.f.isi"))}</legend><div class="jm-form-grid" data-psr-medan>${medanTemplatHtml(tp, tp || !r ? r?.isi : { badan: r.isi?.badan ?? r.teks })}</div></fieldset>
        <div class="jm-form-grid">
          ${banyakHtml("penanda", t("psr.k.penanda"), [["nama", t("psr.k.nama")], ["jabatan", t("psr.k.jabatan")]], r?.penanda, false, 4)}
          ${medanHtml("akses", "psr.k.akses", "pilih", r?.akses ?? "admin", { wajib: true, opsi: opsi("psr.ak.", AKSES), bantu: "psr.f.akses_bantu" })}
          ${medanHtml("acara", "psr.k.acara", "teks", r?.acara, { maks: 120 })}
          ${medanHtml("unit", "psr.k.unit", "teks", r?.unit, { maks: 80 })}
          <label class="jm-cek bo-cek"><input type="checkbox" name="perlu_jawab"${r?.perlu_jawab ? " checked" : ""}><span>${esc(t("psr.f.perlu_jawab"))}</span></label>
          ${medanHtml("batas_jawab", "psr.k.batas_jawab", "tanggal", r?.batas_jawab)}
        </div>
        <div class="psr-status" data-psr-status aria-live="polite"></div>
        <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("psr.f.simpan"))}</span></button>${tombolHtml("cetak", "psr.a.cetak", "pdf")}</div>
        <p class="jm-bantu">${esc(t("psr.f.nomor_bantu"))}</p></form>
        <div class="psr-pratinjau" data-psr-lembar aria-label="${esc(t("psr.pratinjau"))}"></div></div>` }));
    const f = el.querySelector("[data-psr-form]"), lembar = el.querySelector("[data-psr-lembar]"), st = f.querySelector("[data-psr-status]");
    const segarkan = () => { lembar.innerHTML = pratinjau(bacaForm(f, tp), tp, r); };
    const kunciDeret = () => { const j = f.elements.jenis.value, d = f.elements.deret; if (DERET_JENIS[j]) d.value = DERET_JENIS[j]; else if (Object.values(DERET_JENIS).includes(d.value)) d.value = "KU"; for (const x of d.options) x.disabled = DERET_JENIS[j] ? x.value !== DERET_JENIS[j] : Object.values(DERET_JENIS).includes(x.value); };
    const lambat = debounce(segarkan, 150);
    f.addEventListener("input", (e) => { kotor = true; e.target.removeAttribute("aria-invalid"); lambat(); });
    f.addEventListener("change", (e) => {
      if (e.target.name === "templat") {
        const lama = bacaForm(f, tp).isi;
        tp = templatDari(e.target.value);
        f.querySelector("[data-psr-medan]").innerHTML = medanTemplatHtml(tp, lama);
        if (tp) { f.elements.jenis.value = tp.jenis; if (DERET_SURAT.includes(tp.deret)) f.elements.deret.value = tp.deret; }
      }
      if (["templat", "jenis"].includes(e.target.name)) kunciDeret();
      segarkan();
    });
    f.addEventListener("click", (e) => {
      const w = e.target.closest("[data-banyak]");
      if (e.target.closest("[data-tambah]") && w.querySelectorAll("[data-baris]").length < Number(w.dataset.maks)) { w.querySelector("[data-baris-wadah]").insertAdjacentHTML("beforeend", barisMedanHtml(w.dataset.banyak, JSON.parse(w.dataset.kolom))); w.querySelector("[data-baris]:last-child input").focus(); }
      else if (e.target.closest("[data-buang]")) { const b = e.target.closest("[data-baris]"); if (w.querySelectorAll("[data-baris]").length > 1) b.remove(); else for (const i of b.querySelectorAll("input")) i.value = ""; kotor = true; segarkan(); }
      else if (e.target.closest("[data-aksi=cetak]")) { segarkan(); cetak(lembar.innerHTML); }
    });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = bacaForm(f, tp), b = f.querySelector("[type=submit]");
      const kurang = [...(d.perihal ? [] : ["perihal"]), ...(tp ? medanKurang(tp, d.isi) : d.isi.badan ? [] : ["badan"]).map((x) => "isi." + x)];
      const tandai = (medan) => { let awal = null; for (const m of medan) { const i = f.elements[m] || f.querySelector(`[data-banyak="${CSS.escape(m)}"] input`); if (i?.setAttribute) { i.setAttribute("aria-invalid", "true"); awal ||= i; } } awal?.focus(); };
      if (kurang.length) { st.innerHTML = pesanHtml("galat", t("psr.f.kurang")); tandai(kurang); return; }
      b.disabled = true; b.setAttribute("aria-busy", "true"); st.innerHTML = "";
      try {
        const h = r ? await kirim("/api/persuratan/keluar/" + r.id, "PUT", { ...d, versi: r.versi }) : await kirim("/api/persuratan/keluar", "POST", d);
        ke(alamat({ bag: "keluar", id: r ? r.id : h.id }, true), false);
      } catch (g) { st.innerHTML = pesanHtml("galat", teksGalat(g)); tandai(g.medan || []); b.disabled = false; b.removeAttribute("aria-busy"); }
    });
    kunciDeret(); segarkan();
  }

  /* ---------- surat masuk ---------- */
  const MEDAN_MASUK = (r = {}) => [
    { nama: "pengirim", label: "psr.k.pengirim", jenis: "teks", wajib: true, maks: 200, nilai: r.pengirim, penuh: true }, { nama: "perihal", label: "psr.k.perihal", jenis: "teks", wajib: true, maks: 300, nilai: r.perihal, penuh: true },
    { nama: "diterima", label: "psr.k.diterima", jenis: "tanggal", nilai: r.diterima, bantu: "psr.m.diterima_bantu" }, { nama: "tanggal", label: "psr.k.tgl_surat", jenis: "tanggal", nilai: r.tanggal },
    { nama: "nomor", label: "psr.k.nomor_asal", jenis: "teks", maks: 80, nilai: r.nomor }, { nama: "jenis", label: "psr.k.jenis", jenis: "teks", maks: 40, nilai: r.jenis },
    { nama: "sifat", label: "psr.k.sifat", jenis: "pilih", wajib: true, opsi: opsi("psr.sf.", SIFAT), nilai: r.sifat ?? "biasa" }, { nama: "akses", label: "psr.k.akses", jenis: "pilih", wajib: true, opsi: opsi("psr.ak.", AKSES), nilai: r.akses ?? "admin" },
    { nama: "ringkas", label: "psr.k.ringkas", jenis: "panjang", maks: 2000, nilai: r.ringkas }, { nama: "perlu_jawab", label: "psr.f.perlu_jawab", jenis: "cek", nilai: r.perlu_jawab }, { nama: "batas_jawab", label: "psr.k.batas_jawab", jenis: "tanggal", nilai: r.batas_jawab }];
  const catatMasuk = (r) => jendela(r ? "psr.m.ubah" : "psr.m.baru", "psr.f.simpan", "centang", MEDAN_MASUK(r), async (d) => { const h = await kirim("/api/persuratan/masuk/" + (r ? r.id : "baru"), "PUT", d); ke(alamat({ bag: "masuk", id: h.id }, true), !r); },
    () => `<p class="jm-bantu">${esc(t("psr.m.agenda_bantu"))}</p>`);
  function masuk() {
    const { p } = baca();
    pasang(exHtml({ ikon: "unduh", topik: t("psr.bag.masuk"), judulHtml: esc(t("psr.masuk.judul")), aksiHtml: adm ? tombolHtml("urai", "pst.u.buka", "teks") + tombolHtml("catat", "psr.m.baru", "tambah", "jm-tbl-utama") : "",
      isiHtml: saringHtml(cariSaring() + pilSaring("status", "status", "psr.k.status", opsi("psr.s.", ST.masuk, "psr.semua_status"), p)) }));
    isiCari();
    muatMasuk();
  }
  const muatMasuk = () => muat("/api/persuratan/masuk?" + saring(["status", "cari", "hal"]), (d) => lukisDaftar(tabelHtml([
    { j: t("psr.k.perihal"), h: (r) => tautBaris("masuk", r, r.perihal) + sifatHtml(r.sifat) },
    { j: t("psr.k.agenda"), h: (r) => `<b class="psr-no">${esc(r.agenda || "-")}</b>` },
    { j: t("psr.k.pengirim"), h: (r) => esc(r.pengirim || "-") },
    { j: t("psr.k.diterima"), h: (r) => tgl(r.diterima) },
    { j: t("psr.k.batas_jawab"), h: (r) => (r.perlu_jawab ? (r.batas_jawab ? tgl(r.batas_jawab) : esc(t("psr.perlu_jawab"))) : '<span class="jm-bantu">-</span>') },
    { j: t("psr.k.status"), h: (r) => pilHtml(r.status) }], d.baris, "psr.masuk.kosong", d, "psr.u.surat")));
  const dispHtml = (d, r) => `<li class="psr-disp"><p><b class="psr-no">${esc(d.nomor)}</b> ${pilHtml(d.status)}</p><p>${esc(t("psr.d.kepada"))} <b>${esc(d.kepada_nama || "-")}</b>${d.batas ? `, ${esc(t("psr.d.batas"))} ${tgl(d.batas)}` : ""}</p><p class="psr-pra">${esc(d.isi)}</p>${d.hasil ? `<p class="jm-bantu">${esc(t("psr.k.hasil"))}: ${esc(d.hasil)}</p>` : ""}
    <div class="jm-aksi">${dispAksiHtml(d)}${adm && meta?.templat ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-cetak-disp="${esc(d.id)}">${ikon("pdf", 16)}<span>${esc(t("psr.a.cetak"))}</span></button>` : ""}</div></li>`;
  const dispAksiHtml = (d) => (d.status === "selesai" || !(adm || d.kepada_akun === meta?.id) ? "" : (d.status === "baru" ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-disp="${esc(d.id)}" data-ke-status="dikerjakan">${ikon("jam", 16)}<span>${esc(t("psr.d.kerjakan"))}</span></button>` : "")
    + `<button type="button" class="jm-tbl jm-tbl-kecil" data-disp="${esc(d.id)}" data-ke-status="selesai">${ikon("centang", 16)}<span>${esc(t("psr.d.selesai"))}</span></button>`);
  function rinciMasuk(id) {
    pasang(hantuHtml(6));
    muat("/api/persuratan/masuk/" + encodeURIComponent(id), (r) => {
      buka = r;
      const terbuka = r.status !== "selesai";
      pasang(exHtml({ ikon: "unduh", topik: t("psr.bag.masuk"), judulHtml: esc(r.perihal), subHtml: `<b class="psr-no">${esc(r.agenda || "")}</b> ${esc(r.pengirim || "")}`, aksiHtml: kembaliHtml("masuk"),
        isiHtml: `<ol class="psr-alur" aria-label="${esc(t("psr.alur"))}">${ST.masuk.map((s, i) => { const k = ST.masuk.indexOf(r.status); return `<li class="${i < k ? "lewat" : i === k ? "kini" : ""}"${i === k ? ' aria-current="step"' : ""}>${ikon(i < k ? "centang" : i === k ? "sasaran" : "jam", 16)}<span>${esc(t("psr.s." + s))}</span></li>`; }).join("")}</ol>
          <div class="psr-status" data-psr-status aria-live="polite"></div>
          <div class="psr-dua"><div class="psr-kolom">
            ${adm && terbuka ? `<div class="jm-aksi psr-aksi">${tombolHtml("ubah-masuk", "psr.a.sunting", "ubah")}${tombolHtml("disposisi", "psr.a.disposisi", "bendera", "jm-tbl-utama")}${tombolHtml("selesai-masuk", "psr.a.selesai", "centang")}</div>` : ""}
            ${infoHtml([["psr.k.status", pilHtml(r.status)], ["psr.k.sifat", esc(label("psr.sf.", r.sifat))], ["psr.k.akses", esc(label("psr.ak.", r.akses))], ["psr.k.nomor_asal", esc(r.nomor || "")], ["psr.k.tgl_surat", r.tanggal ? tgl(r.tanggal) : ""], ["psr.k.diterima", tgl(r.diterima)],
              ["psr.k.jenis", esc(r.jenis || "")], ["psr.k.batas_jawab", r.perlu_jawab ? (r.batas_jawab ? tgl(r.batas_jawab) : esc(t("psr.perlu_jawab"))) : ""], ["psr.k.balasan", r.balasan_id ? tautBaris("keluar", { id: r.balasan_id }, t("psr.lihat_balasan")) : ""],
              ["psr.k.ringkas", r.ringkas ? `<span class="psr-pra">${esc(r.ringkas)}</span>` : ""], ["psr.k.hasil", r.hasil ? `<span class="psr-pra">${esc(r.hasil)}</span>` : ""]])}
            ${berkasHtml("masuk", r)}</div>
            <section class="jm-kartu psr-blok psr-kolom" aria-labelledby="srDispJ"><h3 class="jm-ex-hd" id="srDispJ">${ikon("bendera", 16)}<span>${esc(t("psr.j.disposisi"))}</span></h3>
              ${r.disposisi?.length ? `<ul class="psr-disp-daftar">${r.disposisi.map((d) => dispHtml(d, r)).join("")}</ul>` : `<p class="jm-bantu">${esc(t("psr.d.kosong"))}</p>`}</section></div>` }));
    });
  }
  const ubahDisposisi = (id, status, lagi) => {
    const jalan = async (d = {}) => { await kirim("/api/persuratan/disposisi/" + encodeURIComponent(id), "POST", { status, hasil: d.hasil ?? null }); lagi(); };
    if (status === "selesai") jendela("psr.d.selesai_judul", "psr.d.selesai", "centang", [{ nama: "hasil", label: "psr.k.hasil", jenis: "panjang", wajib: true, maks: 1000 }], jalan);
    else jalan().catch((e) => { const st = el.querySelector("[data-psr-status]"); if (st) st.innerHTML = pesanHtml("galat", teksGalat(e)); });
  };
  Object.assign(AKSI, {
    catat: () => catatMasuk(null),
    "ubah-masuk": () => catatMasuk(buka),
    disposisi: () => jendela("psr.d.baru", "psr.a.disposisi", "bendera", [
      { nama: "kepada_akun", label: "psr.d.penerima", jenis: "pilih", nomor: true, penuh: true, opsi: [["", t("psr.d.luar")], ...(meta?.penerima || []).map((x) => [x.id, x.nama])], bantu: "psr.d.penerima_bantu" },
      { nama: "kepada_nama", label: "psr.d.nama_luar", jenis: "teks", maks: 160 }, { nama: "batas", label: "psr.d.batas_medan", jenis: "tanggal" }, { nama: "isi", label: "psr.d.arahan", jenis: "panjang", wajib: true, min: 2, maks: 1000 }],
      async (d) => { await kirim(`/api/persuratan/masuk/${buka.id}/disposisi`, "POST", d); rinciMasuk(buka.id); }),
    "selesai-masuk": async () => {
      let balasan = [];
      if (buka.perlu_jawab) { try { balasan = (await kirim("/api/persuratan/keluar")).baris.filter((x) => x.nomor && x.status !== "batal"); } catch (e) { /* tanpa daftar: server yang menolak */ } }
      jendela("psr.m.selesai_judul", "psr.a.selesai", "centang", [{ nama: "hasil", label: "psr.k.hasil", jenis: "panjang", wajib: true, maks: 1000 },
        ...(buka.perlu_jawab ? [{ nama: "balasan_id", label: "psr.k.balasan", jenis: "pilih", nomor: true, wajib: true, penuh: true, opsi: balasan.map((x) => [x.id, `${x.nomor}: ${x.perihal}`]), bantu: "psr.m.balasan_bantu" }] : [])],
        async (d) => { await kirim(`/api/persuratan/masuk/${buka.id}/selesai`, "POST", d); rinciMasuk(buka.id); });
    },
  });

  /* ---------- disposisi saya ---------- */
  function disposisi() {
    const { p } = baca();
    pasang(exHtml({ ikon: "bendera", topik: t("psr.bag.disposisi"), judulHtml: esc(t("psr.disposisi.judul")),
      isiHtml: `<div class="psr-status" data-psr-status aria-live="polite"></div>` + saringHtml(pilSaring("status", "status", "psr.k.status", opsi("psr.s.", ST.disposisi, "psr.semua_status"), p)) }));
    muatDisposisi();
  }
  const muatDisposisi = () => muat("/api/persuratan/disposisi?" + saring(["status", "hal"]), (d) => lukisDaftar(tabelHtml([
    { j: t("psr.k.perihal"), h: (r) => tautBaris("masuk", { id: r.masuk_id }, r.perihal) + sifatHtml(r.sifat) },
    { j: t("psr.k.nomor"), h: (r) => `<b class="psr-no">${esc(r.nomor)}</b>` },
    { j: t("psr.k.pengirim"), h: (r) => esc(r.pengirim || "-") },
    { j: t("psr.d.arahan"), h: (r) => `<span class="psr-pra">${esc(r.isi)}</span>` },
    { j: t("psr.d.batas_medan"), h: (r) => tgl(r.batas) },
    { j: t("psr.k.status"), h: (r) => pilHtml(r.status) },
    { j: t("psr.k.aksi"), aksi: 1, h: (r) => `<div class="jm-aksi">${dispAksiHtml(r) || '<span class="jm-bantu">-</span>'}</div>` }], d.baris, "psr.disposisi.kosong", d, "psr.u.disposisi")));

  /* ---------- templat dan deret nomor ---------- */
  const polaContoh = (d) => d.pola.replace("{urut}", "0".repeat(Math.max(1, d.lebar - 1)) + "1").replace("{romawi}", "I").replace("{tahun}", new Date().getFullYear());
  function templat() {
    const tahun = new Date().getFullYear(), terakhir = (kode) => (meta.nomor || []).find((n) => n.kode === kode && n.tahun === tahun);
    const tp = [...(meta.salinan || []).map((x) => ({ ...x, salinan: 1 })), ...(meta.templat || [])];
    pasang(exHtml({ ikon: "teks", topik: t("psr.bag.templat"), judulHtml: esc(t("psr.templat.judul")), subHtml: esc(t("psr.templat.sub")),
      isiHtml: `<div class="psr-status" data-psr-status aria-live="polite"></div>` + tabelHtml([
        { j: t("psr.k.judul"), h: (r) => `<b>${esc(r.judul)}</b><br><small class="jm-bantu">${esc(r.kode)}</small>` },
        { j: t("psr.k.jenis"), h: (r) => esc(label("psr.j.", r.jenis)) },
        { j: t("psr.k.asal"), h: (r) => (r.salinan ? `<span class="jm-pil ${r.status === "aktif" ? "jm-pil-ok" : ""}">${esc(t("psr.versi", { n: r.versi }))}${r.status === "arsip" ? ", " + esc(t("psr.tp.arsip")) : ""}</span>` : `<span class="jm-pil">${esc(t("psr.tp.bawaan"))}</span>`) },
        { j: t("psr.k.medan"), h: (r) => esc(angka(r.medan.length)) },
        { j: t("psr.k.aksi"), aksi: 1, h: (r) => `<div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-tp="${esc(r.kode)}" data-salinan="${r.salinan ? 1 : 0}">${ikon(r.salinan ? "ubah" : "salin", 16)}<span>${esc(t(r.salinan ? "psr.a.sunting" : "psr.tp.salin"))}</span></button></div>` }], tp, "psr.templat.kosong") })
      + exHtml({ ikon: "lencana", topik: t("psr.deret.ey"), judulHtml: esc(t("psr.deret.judul")), subHtml: esc(t(sup ? "psr.deret.sub_super" : "psr.deret.sub")),
        isiHtml: tabelHtml([
          { j: t("psr.k.deret"), h: (r) => `<b>${esc(r.kode)}</b><br><small class="jm-bantu">${esc(r.nama)}</small>` },
          { j: t("psr.k.pola"), h: (r) => `<span class="psr-no">${esc(polaContoh(r))}</span>` },
          { j: t("psr.k.terakhir", { tahun }), h: (r) => (terakhir(r.kode) ? esc(angka(terakhir(r.kode).terakhir)) : `<span class="jm-bantu">${esc(t("psr.deret.belum"))}</span>`) },
          ...(sup ? [{ j: t("psr.k.aksi"), aksi: 1, h: (r) => `<div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-deret="${esc(r.kode)}">${ikon("ubah", 16)}<span>${esc(t(terakhir(r.kode) ? "psr.deret.naik" : "psr.deret.isi"))}</span></button></div>` }] : [])], meta.deret || [], "psr.deret.kosong") }));
  }
  const segarMeta = async () => { meta = await kirim("/api/persuratan"); gambar(); };
  function suntingTemplat(kode, salinan) {
    const r = (salinan ? meta.salinan : meta.templat).find((x) => x.kode === kode);
    if (!r) return;
    jendela(salinan ? "psr.tp.ubah" : "psr.tp.salin", "psr.f.simpan", "centang", [
      { nama: "judul", label: "psr.k.judul", jenis: "teks", wajib: true, maks: 160, nilai: r.judul, penuh: true },
      { nama: "isi", label: "psr.tp.isi", jenis: "panjang", wajib: true, maks: 20000, nilai: r.isi, bantu: "psr.tp.isi_bantu" },
      { nama: "status", label: "psr.k.status", jenis: "pilih", wajib: true, opsi: [["aktif", t("psr.tp.aktif")], ["arsip", t("psr.tp.arsip")]], nilai: r.status ?? "aktif" }],
      async (d) => { await kirim("/api/persuratan/templat", "POST", { kode: r.kode, jenis: r.jenis, medan: r.medan, ...d }); await segarMeta(); },
      () => `<p class="jm-bantu">${esc(t("psr.tp.medan_bantu", { medan: r.medan.map((m) => `{{${m.id}}}`).join(", ") }))}</p>`);
  }
  const isiDeret = (kode) => jendela("psr.deret.isi_judul", "psr.f.simpan", "centang", [
    { nama: "tahun", label: "psr.k.tahun", jenis: "angka", wajib: true, bulat: true, min: 1999, maks: 2100, nilai: new Date().getFullYear() },
    { nama: "terakhir", label: "psr.deret.terakhir", jenis: "angka", wajib: true, bulat: true, min: 0, maks: 99999, nilai: (meta.nomor || []).find((n) => n.kode === kode && n.tahun === new Date().getFullYear())?.terakhir, bantu: "psr.deret.terakhir_bantu" }],
    async (d) => { await kirim("/api/persuratan/deret/" + encodeURIComponent(kode), "PUT", d); await segarMeta(); }, () => `<p>${esc(t("psr.deret.peringatan", { kode }))}</p>`);

  /* ---------- arsip dan muat surat lama ---------- */
  const SUMBER = ["keluar", "masuk", "disposisi", ...(adm ? ["notulen"] : [])];
  const tautArsip = (r) => (r.sumber === "notulen" ? esc(r.perihal || "-") : tautBaris(r.sumber === "disposisi" ? "masuk" : r.sumber, { id: r.sumber === "disposisi" ? r.induk : r.id }, r.perihal));
  function arsip() {
    const { p } = baca(), kini = new Date().getFullYear();
    pasang(exHtml({ ikon: "buku", topik: t("psr.bag.arsip"), judulHtml: esc(t("psr.arsip.judul")), aksiHtml: `<a class="jm-tbl" href="/api/persuratan/arsip.csv?${esc(saring(["cari", "sumber", "jenis", "status", "tahun", "dari", "sampai"]))}" data-psr-csv download>${ikon("csv", 16)}<span>${esc(t("psr.arsip.csv"))}</span></a>`,
      isiHtml: saringHtml(cariSaring() + pilSaring("sumber", "jenis", "psr.k.sumber", opsi("psr.b.", SUMBER, "psr.semua_sumber"), p) + pilSaring("jenis", "topik", "psr.k.jenis", opsi("psr.j.", JENIS, "psr.semua_jenis"), p)
        + pilSaring("tahun", "tahun", "psr.k.tahun", [["", t("psr.semua_tahun")], ...Array.from({ length: kini - 1998 }, (_, i) => [kini - i, String(kini - i)])], p)
        + ["dari", "sampai"].map((k) => `<label class="psr-tgl-saring"><span>${esc(t("psr.k." + k))}</span><input class="jm-isian" type="date" id="psr-s-${esc(k)}" value="${esc(p.get(k) || "")}"></label>`).join("")) })
      + (adm ? exHtml({ ikon: "unggah", topik: t("psr.muat.ey"), judulHtml: esc(t("psr.muat.judul")), subHtml: esc(t("psr.muat.sub")), isiHtml: `<form class="psr-unggah" data-psr-muat><div class="jm-medan"><label for="srCsv">${esc(t("psr.muat.pilih"))}</label><input class="jm-isian" type="file" id="srCsv" accept=".csv,text/csv" required aria-describedby="srCsvB"><p class="jm-bantu" id="srCsvB" data-no-ist>${esc(t("psr.muat.kolom", { kolom: KOLOM_MUAT.join(", ") }))}</p></div>
          <button type="submit" class="jm-tbl">${ikon("cari2", 16)}<span>${esc(t("psr.muat.periksa"))}</span></button></form><div data-psr-muat-hasil aria-live="polite"></div><div data-psr-muatan>${hantuHtml(2)}</div>` }) : ""));
    isiCari();
    muatArsip();
    if (adm) muatMuatan();
  }
  const muatArsip = () => muat("/api/persuratan/arsip?" + saring(["cari", "sumber", "jenis", "status", "tahun", "dari", "sampai", "hal"]), (d) => lukisDaftar(tabelHtml([
    { j: t("psr.k.perihal"), h: (r) => tautArsip(r) + sifatHtml(r.sifat) },
    { j: t("psr.k.nomor"), h: (r) => (r.nomor || r.sumber === "keluar" ? nomorHtml(r) : '<span class="jm-bantu">-</span>') },
    { j: t("psr.k.tanggal"), h: (r) => tgl(r.tanggal) },
    { j: t("psr.k.sumber"), h: (r) => esc(label("psr.b.", r.sumber)) + (r.jenis ? `<br><small class="jm-bantu">${esc(label("psr.j.", r.jenis))}</small>` : "") },
    { j: t("psr.k.pihak"), h: (r) => esc(r.pihak || "-") },
    { j: t("psr.k.status"), h: (r) => pilHtml(r.status) }], d.baris, "psr.arsip.kosong", d, "psr.u.dokumen")));
  async function muatMuatan() {
    const w = el.querySelector("[data-psr-muatan]");
    let d;
    try { d = await kirim("/api/admin/muat/surat"); } catch (e) { if (w?.isConnected) w.innerHTML = pesanHtml("galat", teksGalat(e)); return; }
    if (!w?.isConnected) return;
    w.innerHTML = `<h3 class="psr-subjudul">${esc(t("psr.muat.riwayat"))}</h3>` + tabelHtml([
      { j: t("psr.k.berkas"), h: (r) => esc(r.nama_berkas) },
      { j: t("psr.k.jumlah"), h: (r) => esc(angka(r.jumlah)) },
      { j: t("psr.k.dimuat"), h: (r) => esc(tanggal(tanggalDariUnix(r.dibuat))) + (r.oleh_nama ? `<br><small class="jm-bantu">${esc(r.oleh_nama)}</small>` : "") },
      { j: t("psr.k.status"), h: (r) => `<span class="jm-pil ${r.status === "aktif" ? "jm-pil-ok" : "jm-pil-bad"}">${esc(label("psr.mu.", r.status))}</span>` },
      { j: t("psr.k.aksi"), aksi: 1, h: (r) => (r.status === "aktif" ? `<div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-batal-muat="${esc(r.id)}" data-jumlah="${esc(r.jumlah)}">${ikon("blokir", 16)}<span>${esc(t("psr.muat.batal"))}</span></button></div>` : '<span class="jm-bantu">-</span>') }], d.muatan, "psr.muat.kosong");
  }
  let siapMuat = null; // { nama_berkas, baris } hasil pratinjau terakhir
  async function periksaMuat(berkas) {
    const h = el.querySelector("[data-psr-muat-hasil]");
    siapMuat = null;
    h.innerHTML = hantuHtml(2);
    let sel;
    try { sel = uraiCsv(await berkas.text()); } catch (e) { h.innerHTML = pesanHtml("galat", t("psr.muat.g_baca")); return; }
    const kepala = (sel.shift() || []).map((x) => x.trim().toLowerCase()), asing = kepala.filter((k) => !KOLOM_MUAT.includes(k));
    if (!kepala.includes("arah") || !kepala.includes("perihal") || asing.length) { h.innerHTML = pesanHtml("galat", t("psr.muat.g_kepala", { kolom: asing.join(", ") || "arah, perihal" })); return; }
    if (!sel.length || sel.length > MAKS_MUAT) { h.innerHTML = pesanHtml("galat", t("psr.muat.g_jumlah", { maks: angka(MAKS_MUAT) })); return; }
    const baris = sel.map((b) => Object.fromEntries(kepala.map((k, i) => [k, (b[i] ?? "").trim()]).filter(([, v]) => v !== "").map(([k, v]) => [k, k === "arah" ? v.toLowerCase() : v])));
    let d;
    try { d = await kirim("/api/admin/muat/surat", "POST", { nama_berkas: berkas.name.slice(0, 160), baris }); } catch (e) { h.innerHTML = pesanHtml("galat", teksGalat(e)); return; }
    siapMuat = { nama_berkas: berkas.name.slice(0, 160), baris };
    lukisMuat(d);
  }
  function lukisMuat(d, tersimpan = false) {
    const h = el.querySelector("[data-psr-muat-hasil]");
    if (!h) return;
    h.innerHTML = `<div class="jm-kartu psr-blok"><h3 class="jm-ex-hd">${ikon(tersimpan ? "centang" : "info", 16)}<span>${esc(t(tersimpan ? "psr.muat.tersimpan" : "psr.muat.pratinjau"))}</span></h3>
      ${infoHtml([["psr.muat.n_baris", esc(angka(d.jumlah))], ["psr.muat.n_keluar", esc(angka(d.keluar))], ["psr.muat.n_masuk", esc(angka(d.masuk))], ["psr.muat.n_ditolak", `<b>${esc(angka(d.ditolak.length))}</b>`]])}
      ${d.mirip_sudah_dimuat && !tersimpan ? pesanHtml("galat", t("psr.muat.mirip")) : ""}
      ${d.ditolak.length ? `<p>${esc(t("psr.muat.ditolak"))}</p><ul class="psr-ditolak">${d.ditolak.slice(0, 50).map((x) => `<li>${esc(t("psr.muat.baris_ke", { n: angka(x.baris + 1), medan: x.medan.map(namaMedan).join(", ") }))}</li>`).join("")}</ul>` : ""}
      ${!tersimpan && !d.ditolak.length ? `<div class="jm-aksi">${tombolHtml("simpan-muat", "psr.muat.simpan", "centang", "jm-tbl-utama")}</div><p class="jm-bantu">${esc(t("psr.muat.simpan_bantu"))}</p>` : ""}<div class="psr-status" data-psr-status aria-live="polite"></div></div>`;
  }
  AKSI["simpan-muat"] = async (b) => {
    if (!siapMuat) return;
    b.disabled = true; b.setAttribute("aria-busy", "true");
    try { const d = await kirim("/api/admin/muat/surat", "POST", { ...siapMuat, simpan: true }); siapMuat = null; lukisMuat(d, true); muatMuatan(); nanti(muatArsip); }
    catch (e) { if (e.rinci?.ditolak) lukisMuat(e.rinci); const st = el.querySelector("[data-psr-muat-hasil] [data-psr-status]"); if (st) st.innerHTML = pesanHtml("galat", teksGalat(e)); b.disabled = false; b.removeAttribute("aria-busy"); }
  };

  /* ---------- rangka dan pendengar ---------- */
  /* Perlu tindakan, persetujuan, wewenang, dan surat berseri ada di modul sendiri (persuratan_wewenang.js, persuratan_seri.js) */
  const tindakan = () => { const w = pasang(hantuHtml(6)); import("/persuratan_wewenang.js").then((m) => { if (w.isConnected && baca().bag === "tindakan") m.panelTindakan(w, { adm, sup, meta, alamat, ke }); }); };
  const GAMBAR = { keluar, masuk, disposisi, templat, arsip, tindakan }, MUAT = { keluar: muatKeluar, masuk: muatMasuk, disposisi: muatDisposisi, arsip: muatArsip };
  function tandaBagian(bag) {
    for (const b of el.querySelectorAll("[data-bag]")) b.setAttribute("aria-pressed", String(b.dataset.bag === bag));
    const n = el.querySelector('[data-bag="disposisi"] .psr-n');
    if (n) { n.textContent = meta?.disposisi ? angka(meta.disposisi) : ""; n.hidden = !meta?.disposisi; }
  }
  function gambar() {
    if (!el.isConnected) { ac.abort(); return; }
    if (!meta) { mulai(); return; }
    const { bag, p } = baca();
    tandaBagian(bag);
    muatKe++;
    if (bag === "keluar" && adm && (p.get("baru") || p.get("ubah"))) formulir(p.get("ubah"));
    else if (bag === "keluar" && p.get("id")) rinciKeluar(p.get("id"));
    else if (bag === "masuk" && p.get("id")) rinciMasuk(p.get("id"));
    else GAMBAR[bag]();
  }
  function rangka() {
    el.innerHTML = `<div class="psr-akar"><div class="jm-seg psr-bag" role="group" aria-label="${esc(t("psr.bag.label"))}">${bagian.map(([k, ik]) => `<button type="button" data-bag="${esc(k)}" aria-pressed="false">${ikon(ik, 18)}<span>${esc(t("psr.bag." + k))}</span>${k === "disposisi" ? '<b class="psr-n" hidden></b>' : ""}</button>`).join("")}</div>
      <div class="psr-isi" data-psr-isi>${hantuHtml(6)}</div></div>`;
  }
  const aman = () => !kotor || confirm(t("psr.f.buang_ubah"));

  el.addEventListener("click", (e) => {
    const b = e.target.closest("button, a"), hal = e.target.closest("[data-hal]");
    if (!b) return;
    if (b.dataset.bag) { if (!aman()) return; tandaBagian(b.dataset.bag); ke(alamat({ bag: b.dataset.bag }, true)); }
    else if (b.matches("a[data-sr]") && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); if (aman()) ke(b.getAttribute("href")); }
    else if (hal && !hal.disabled) { sorotHalaman(hal, +hal.dataset.hal); history.replaceState(null, "", alamat({ hal: hal.dataset.hal === "1" ? "" : hal.dataset.hal })); nanti(() => { MUAT[baca().bag]?.(); el.querySelector("[data-psr-daftar]")?.scrollIntoView({ block: "nearest" }); }); }
    else if (b.dataset.aksi === "ulang") gambar();
    else if (b.dataset.aksi && AKSI[b.dataset.aksi] && !b.closest("[data-psr-form]")) AKSI[b.dataset.aksi](b);
    else if (b.dataset.disp) ubahDisposisi(b.dataset.disp, b.dataset.keStatus, () => (baca().bag === "disposisi" ? (segarMeta().catch(() => {}), muatDisposisi()) : rinciMasuk(buka.id)));
    else if (b.dataset.cetakDisp) {
      const d = buka.disposisi.find((x) => String(x.id) === b.dataset.cetakDisp), tp = meta.templat.find((x) => x.kode === "disposisi");
      if (d && tp) cetak(lembarHtml({ nomor: d.nomor, perihal: tp.judul, tanggal: tanggalDariUnix(d.waktu), teks: isiTemplat(tp, { asal_surat: buka.pengirim, nomor_surat: buka.nomor, perihal_surat: buka.perihal, kepada: d.kepada_nama, arahan: d.isi, batas: d.batas }) }));
    }
    else if (b.dataset.tp) suntingTemplat(b.dataset.tp, b.dataset.salinan === "1");
    else if (b.dataset.deret) isiDeret(b.dataset.deret);
    else if (b.dataset.batalMuat) jendela("psr.muat.batal_judul", "psr.muat.batal", "blokir", [], async () => { const h = await kirim(`/api/admin/muat/surat/${encodeURIComponent(b.dataset.batalMuat)}/batal`, "POST", {}); muatMuatan(); nanti(muatArsip); const st = el.querySelector("[data-psr-muat-hasil]"); if (st) st.innerHTML = pesanHtml("ok", t("psr.muat.dibatalkan", { n: angka(h.dibatalkan), m: angka(h.dipertahankan) })); },
      () => `<p>${esc(t("psr.muat.batal_isi", { n: angka(Number(b.dataset.jumlah)) }))}</p>`);
  }, o);
  /* saringan: nilai kontrol berubah seketika, alamat diganti, daftar menyusul */
  const terapSaring = (i) => {
    history.replaceState(null, "", alamat({ [namaSaring(i)]: i.value.trim(), hal: "" }));
    const csv = el.querySelector("[data-psr-csv]");
    if (csv) csv.href = "/api/persuratan/arsip.csv?" + saring(["cari", "sumber", "jenis", "status", "tahun", "dari", "sampai"]);
    nanti(() => MUAT[baca().bag]?.());
  };
  const cariLambat = debounce(terapSaring, 300);
  el.addEventListener("input", (e) => { if (namaSaring(e.target) === "cari") cariLambat(e.target); }, o);
  el.addEventListener("change", (e) => { if (namaSaring(e.target) && namaSaring(e.target) !== "cari") terapSaring(e.target); }, o);
  el.addEventListener("submit", async (e) => {
    const f = e.target;
    if (f.matches("[data-psr-muat]")) { e.preventDefault(); const b = f.querySelector("input[type=file]").files[0]; if (b) periksaMuat(b); return; }
    if (!f.matches("[data-unggah]")) return;
    e.preventDefault();
    const berkas = f.elements.berkas.files[0], st = f.querySelector(".psr-status"), b = f.querySelector("[type=submit]");
    if (!berkas) return;
    if (berkas.size > MAKS_BERKAS) { st.innerHTML = pesanHtml("galat", t("psr.g.terlalu_besar")); return; }
    b.disabled = true; b.setAttribute("aria-busy", "true"); st.innerHTML = "";
    try { await kirim(`/api/persuratan/${f.dataset.unggah}/${buka.id}/berkas?nama=${encodeURIComponent(berkas.name)}&label=${encodeURIComponent(f.elements.label.value)}`, "POST", undefined, berkas); (f.dataset.unggah === "keluar" ? rinciKeluar : rinciMasuk)(buka.id); }
    catch (g) { st.innerHTML = pesanHtml("galat", g.status === 415 ? t("psr.g.tipe") : teksGalat(g)); b.disabled = false; b.removeAttribute("aria-busy"); }
  }, o);
  addEventListener("popstate", () => { if (el.isConnected) { kotor = false; gambar(); } else ac.abort(); }, o);
  addEventListener("beforeunload", (e) => { if (kotor && el.isConnected) e.preventDefault(); }, o);
  document.addEventListener("jm:bahasa", () => { if (!el.isConnected) ac.abort(); else if (!kotor) nanti(() => { rangka(); gambar(); }); }, o);

  rangka();
  tandaBagian(baca().bag);
  function mulai() {
    pasang(hantuHtml(6));
    kirim("/api/persuratan").then((d) => { meta = d; if (el.isConnected) gambar(); }, (e) => { if (el.isConnected) gagal(e); });
  }
  mulai();
}

/* Halaman /persuratan: hanya pengurus, admin, dan super. /admin mengimpor modul ini tanpa menjalankan bagian di bawah. */
if (document.body.dataset.halaman === "persuratan") {
  if (/^#perwakilan-\d+$/.test(location.hash)) location.replace("/sekretariat" + location.hash);   // tautan kalender gabungan: perwakilan rapat ada di /sekretariat
  const { mulaiHalaman } = await import("/inti/kepala.js");
  const saya = await mulaiHalaman(), wadah = document.getElementById("srPanel");
  if (!saya.masuk) location.replace("/masuk?ke=" + encodeURIComponent(location.pathname + location.search));
  else if (!["pengurus", "admin", "super"].includes(saya.peran)) wadah.innerHTML = kosongHtml("jm.akses.ditolak");
  else panelPersuratan(wadah, saya);
}
