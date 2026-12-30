/* Tab admin "Impor chat" (docs/perencanaan/SISTEM-ISIAN.md I-10 dan §6). Zip ekspor WhatsApp dibaca di peramban ini: isi chat, nama pengirim,
   dan nomor telepon tidak dikirim ke server dan tidak disimpan. Yang terkirim hanya butir yang diperiksa admin satu per satu, lewat rute yang sudah ada:
   acara -> /api/event-usul, regulasi, tender, dan berita -> /api/isian, dokumen dan foto -> /api/setoran. Permintaan kontak hanya ditampilkan.
   INP: zona unggah dan status berubah seketika; baca zip, urai, dan kenali menyusul lewat nanti() dan dipecah dengan jeda(). */
import { t, ada, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, pesanHtml } from "/inti/umum.js";
import { kepalaTab, ubinKepala } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { jendelaBorang } from "/inti/borang.js";
import { unggahHtml } from "/inti/unggah.js";
import { kirimBerkas } from "/unggah.js";
import { SPEK } from "/inti/isian/spek.js";
import { PROV } from "/inti/prov_singkat.js";
import { bisaBukaZip, bacaZip, pilihChat, uraiChat, ringkas, kenali, butirTempel, teksDokumen, ekstensi } from "/inti/impor_chat.js";
import { kabar } from "/inti/aksi_ex.js";

const MAKS_ZIP = 300 * 1024 * 1024, MAKS_SETORAN = 20 * 1024 * 1024;
const ISIAN = { regulasi: "regulasi", tender: "lelang", berita: "peristiwa_ebt" }; // butir -> jenis isian
const IKON = { acara: "kalender", berita: "berita", regulasi: "regulasi", dokumen: "buku", foto: "gambar", tender: "palu", kontak: "orang" };
const TIPE = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf", csv: "text/csv",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation" };
const SD_JENIS = ["laporan", "data", "peta", "regulasi", "kajian", "presentasi", "lainnya"], SD_TOPIK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
const jeda = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((ok) => setTimeout(ok, 0)));
const hari = (ms) => new Date(ms).toISOString().slice(0, 10);
const waktu = (ms) => `${tanggal(hari(ms))}, ${new Date(ms).toISOString().slice(11, 16).replace(":", ".")}`;
const label = (k, cadangan) => (ada(k) ? t(k) : cadangan);
const pilihan = (nilai, awalan) => [["", t("icw.pilih")], ...nilai.map((v) => [v, label(awalan + v, v)])];
const galatKirim = (e) => { throw { teks: e.status === 422 || e.kode === "isian_salah" ? t("icw.g.isian") : e.status === 409 ? t("icw.g.penuh") : undefined, kode: e.kode }; };
const bersih = (d) => Object.fromEntries(Object.entries(d).filter(([, v]) => v != null && v !== ""));

/* ---------- formulir per tujuan ---------- */

/** Medan borang dari spek isian: yang wajib dan yang sudah terisi dari pesan, ditambah sumber. */
function medanIsian(kode, awal) {
  const jenis = { teks: "teks", panjang: "panjang", angka: "angka", tanggal: "tanggal", tautan: "tautan", pilih: "pilih", banyak: "pilih", prov: "pilih" };
  return [...SPEK.get(kode).medan.filter((m) => jenis[m.jenis] && (m.wajib || awal[m.nama] != null)).map((m) => ({
    nama: m.nama, label: m.label ?? "is.m." + m.nama, jenis: jenis[m.jenis], wajib: !!m.wajib, min: m.jenis === "angka" ? m.min : undefined, maks: m.maks ?? (m.jenis === "panjang" ? 2000 : m.jenis === "teks" ? 200 : undefined), bulat: m.bulat, nilai: awal[m.nama] ?? "",
    opsi: m.jenis === "prov" ? [["", t("icw.pilih")], ...Object.entries(PROV).map(([k, v]) => [k, v[0]])] : m.opsi && pilihan(m.opsi, `is.o.${m.nama}.`), banyak: m.jenis === "banyak",
  })), { nama: "sumber_url", label: "icw.f.sumber", jenis: "tautan", wajib: true, maks: 600, nilai: awal.sumber_url ?? "", bantu: "icw.f.sumber.b", penuh: true }];
}
const TUJUAN = {
  isian: {
    medan: (b) => medanIsian(ISIAN[b.jenis], { judul: b.judul, nama: b.judul, tanggal: b.tanggal || hari(b.waktu), ringkasan: b.teks.slice(0, 1500), sumber_url: b.tautan.startsWith("https://") ? b.tautan : "", ...(b.jenis === "berita" && { peristiwa: "lain" }), ...b.isi }),
    async kirim(b, d, medan) {
      const { sumber_url, ...isi } = bersih(d);
      for (const m of medan) if (m.banyak && isi[m.nama]) isi[m.nama] = [isi[m.nama]];
      await api("/api/isian", { metode: "POST", badan: { jenis: ISIAN[b.jenis], cara: "baru", isi, sumber_url } }).catch(galatKirim);
    },
  },
  acara: {
    medan: (b) => [
      { nama: "judul", label: "icw.f.judul", jenis: "teks", wajib: true, min: 5, maks: 140, nilai: b.judul, penuh: true },
      { nama: "jenis", label: "icw.f.jenis_acara", jenis: "pilih", wajib: true, opsi: pilihan(["seminar", "konferensi", "audiensi", "lokakarya"], "icw.ja.") },
      { nama: "mode", label: "icw.f.mode", jenis: "pilih", wajib: true, opsi: pilihan(["tatap_muka", "daring", "keduanya"], "evu.mode."), nilai: /zoom|meet\.google|teams\.microsoft|daring|online/i.test(b.teks) ? "daring" : "" },
      { nama: "tanggal", label: "icw.f.tanggal", jenis: "tanggal", wajib: true, nilai: b.tanggal },
      { nama: "jam_mulai", label: "icw.f.jam", jenis: "jam", nilai: b.jam },
      { nama: "lokasi", label: "icw.f.lokasi", jenis: "teks", maks: 200, bantu: "icw.f.lokasi.b" },
      { nama: "tautan", label: "icw.f.tautan", jenis: "tautan", maks: 600, nilai: b.tautan.startsWith("https://") ? b.tautan : "" },
      { nama: "uraian", label: "icw.f.uraian", jenis: "panjang", wajib: true, min: 10, maks: 2000, nilai: b.teks },
    ],
    async kirim(b, d) {
      const r = await api("/api/event-usul", { metode: "POST", badan: { ...bersih(d), terlihat: "akun" } }).catch(galatKirim);
      await api(`/api/event-usul/${Number(r.id)}/kirim`, { metode: "POST", badan: {} }).catch(galatKirim);
    },
  },
  setoran: {
    medan: (b) => [
      { nama: "judul", label: "sd.f.judul", jenis: "teks", wajib: true, min: 3, maks: 200, nilai: b.judul, penuh: true },
      { nama: "jenis", label: "sd.f.jenis", jenis: "pilih", wajib: true, opsi: pilihan(SD_JENIS, "sd.jns."), nilai: b.jenis === "foto" ? "lainnya" : ekstensi(b.berkas) === "pptx" ? "presentasi" : ["xlsx", "csv"].includes(ekstensi(b.berkas)) ? "data" : "" },
      { nama: "topik", label: "sd.f.topik", jenis: "pilih", wajib: true, opsi: pilihan(SD_TOPIK, "pj.tek.") },
      { nama: "tahun", label: "sd.f.tahun", jenis: "angka", wajib: true, bulat: true, min: 1945, maks: 2100, nilai: new Date(b.waktu).getUTCFullYear() },
      { nama: "penerbit", label: "sd.f.penerbit", jenis: "teks", wajib: true, min: 2, maks: 160 },
      { nama: "tautan", teks: t("icw.f.tautan"), jenis: "tautan", maks: 600, nilai: b.tautan.startsWith("https://") ? b.tautan : "" },
      { nama: "berbagi", label: "sd.f.berbagi", jenis: "pilih", wajib: true, opsi: [["meti", t("sd.bagi.meti")], ["semua", t("sd.bagi.semua")]], nilai: "meti" },
      { nama: "uraian", label: "sd.f.uraian", jenis: "panjang", wajib: true, min: 10, maks: 3000, nilai: b.teks },
      { nama: "hak", label: "sd.f.hak", jenis: "cek", wajib: true },
    ],
    async kirim(b, d, medan, bita) {
      const nama = b.berkas.split("/").pop().replace(/^\d{6,}-/, "");
      await kirimBerkas("/api/setoran", { ...bersih(d), tahun: String(d.tahun), hak: d.hak ? "1" : null }, new File([bita], nama, { type: TIPE[ekstensi(nama)] || "" }))
        .catch((e) => galatKirim({ ...e, status: e.kode === "masukan_salah" ? 422 : e.kode === "sd_penuh" ? 409 : 0 }));
    },
  },
};
const tujuan = (b) => (ISIAN[b.jenis] ? "isian" : b.jenis === "acara" ? "acara" : b.berkas ? "setoran" : null);

/* ---------- satu pesan tempelan (S-9) ---------- */

const JENIS_TEMPEL = ["acara", "berita", "regulasi", "tender"];
let tempelan = ""; // bertahan bila formulir tujuannya ditutup sebelum terkirim

/** Dialog "Tambah dari pesan": satu kotak teks, jenisnya dikenali, formulir tujuannya terisi. Teks mentah tidak dikirim ke server:
    yang terkirim hanya isian formulir yang sudah diperiksa, dengan surel dan telepon disamarkan lebih dulu. */
export function bukaTempelPesan() {
  jendelaBorang({
    judul: t("icw.tempel.j"), tombol: t("icw.tempel.baca"), ikonTombol: "cari2", isiHtml: () => `<p class="jm-bantu">${esc(t("icw.tempel.d"))}</p>`,
    medan: [{ nama: "pesan", label: "icw.tempel.pesan", jenis: "panjang", wajib: true, min: 10, maks: 4000, nilai: tempelan }],
    kirim: async ({ pesan }) => { tempelan = pesan; const b = butirTempel(pesan, Date.now() + 7 * 3600e3); nanti(() => formTempel(b)); }, // jam dinding WIB
  });
}
function formTempel(b) {
  const ke = tujuan(b), medan = TUJUAN[ke].medan(b);
  const d = jendelaBorang({
    judul: t("icw.dlg.j", { jenis: t("icw.jb." + b.jenis) }), medan, tombol: t("icw.kirim." + ke), ikonTombol: "unggah",
    isiHtml: () => `<p class="jm-bantu">${esc(t("icw.dlg.ke." + ke))}</p><div class="jm-medan jm-penuh"><label for="icJenis">${esc(t("icw.k.jenis"))}</label>
      <select class="jm-pilih" data-ikon="daftar" id="icJenis" data-tanpa-draf>${JENIS_TEMPEL.map((j) => `<option value="${esc(j)}"${j === b.jenis ? " selected" : ""}>${esc(t("icw.jb." + j))}</option>`).join("")}</select></div>`,
    async kirim(isi) { await TUJUAN[ke].kirim(b, isi, medan); tempelan = ""; kabar(t("icw.ok." + ke)); },
  });
  // salah tebak: ganti jenis, formulirnya diganti. Nomor dan tahun peraturan hanya dipakai bila kembali ke tebakan regulasi.
  d.querySelector("#icJenis").addEventListener("change", (e) => { d.close(); formTempel({ ...b, jenis: e.target.value, isi: e.target.value === "regulasi" && b.asal ? b.asal : {}, asal: b.jenis === "regulasi" ? b.isi : b.asal }); });
}

/* ---------- panel ---------- */

export function panelImporChat(panel) {
  let data = null, tabel = null, urutan = 0;
  const terkirim = new Map(); // id butir -> tujuan
  panel.innerHTML = `${kepalaTab("unggah", "icw.ey", "icw.j", "icw.d")}
    <section class="ic-bagian" aria-labelledby="icUnggahJ"><header class="jm-adm-bhd"><div><h3 id="icUnggahJ">${esc(t("icw.unggah.j"))}</h3><p class="jm-bantu">${esc(t("icw.unggah.d"))}</p></div></header>
      ${bisaBukaZip() ? "" : pesanHtml("galat", t("icw.g.tanpa_inflate"))}
      ${unggahHtml({ id: "icBerkas", terima: ".zip,.txt", maks: MAKS_ZIP, bantu: t("icw.unggah.b"), ikon: "unggah" })}
      <div id="icStatus" aria-live="polite"></div></section>
    <div id="icHasil"></div>`;
  const $ = (i) => panel.querySelector("#" + i);
  const status = (jenis, teks) => { $("icStatus").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };

  async function olah(berkas, no) {
    const buf = new Uint8Array(await berkas.arrayBuffer());
    let entri = [], teks;
    if (ekstensi(berkas.name) === "txt") teks = new TextDecoder().decode(buf);
    else {
      entri = bacaZip(buf);
      const chat = pilihChat(entri);
      if (!chat) throw { kode: "tanpa_chat" };
      teks = new TextDecoder().decode(await chat.baca());
    }
    await jeda();
    const { pesan } = uraiChat(teks);
    if (!pesan.length) throw { kode: "tanpa_chat" };
    await jeda();
    const rk = ringkas(pesan);
    await jeda();
    const lampiran = new Map(entri.map((x) => [x.nama.split("/").pop(), x]));
    const butir = kenali(pesan).map((b) => ({ ...b, entri: b.berkas ? lampiran.get(b.berkas) || null : null }));
    if (no === urutan) { data = { rk, butir }; terkirim.clear(); gambar(); }
  }

  const polaHtml = (k) => `<tr><th scope="row">${esc(t(k))}</th><td data-l="${esc(t("icw.pola.temuan"))}">`;
  const pilHtml = (teks) => (teks.length ? teks.map((x) => `<span class="jm-pil">${esc(x)}</span>`).join(" ") : esc(t("icw.pola.nol")));
  function gambar() {
    const { rk, butir } = data;
    ubinKepala(panel, [{ ikon: "diskusi", nilai: rk.jumlah, label: t("icw.u.pesan") }, { ikon: "tanya", nilai: rk.tanpaBalasan.length, label: t("icw.u.tanya") }, { ikon: "buku", nilai: rk.lampiran, label: t("icw.u.berkas") }, { ikon: "daftar", nilai: butir.length, label: t("icw.u.butir") }]);
    $("icHasil").innerHTML = `<section class="ic-bagian" aria-labelledby="icPolaJ"><header class="jm-adm-bhd"><div><h3 id="icPolaJ">${esc(t("icw.pola.j"))}</h3><p class="jm-bantu">${esc(rk.rentang ? t("icw.pola.d", { a: tanggal(hari(rk.rentang[0])), b: tanggal(hari(rk.rentang[1])), n: angka(rk.pengirim) }) : "")}</p></div></header>
        <div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr><th scope="col">${esc(t("icw.pola.pola"))}</th><th scope="col">${esc(t("icw.pola.temuan"))}</th></tr></thead><tbody>
          ${polaHtml("icw.pola.jam")}${pilHtml(rk.jamRamai.map((x) => t("icw.pola.jam_n", { jam: String(x.jam).padStart(2, "0"), n: angka(x.n) })))}</td></tr>
          ${polaHtml("icw.pola.berkas")}${pilHtml(rk.jenisBerkas.map((x) => `${x.jenis} ${angka(x.n)}`))}</td></tr>
          ${polaHtml("icw.pola.topik")}${pilHtml(rk.topik.map((x) => `${x.kata} ${angka(x.n)}`))}</td></tr>
          ${polaHtml("icw.pola.tautan")}${rk.tautan.length ? `<ul>${rk.tautan.map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url)}</a> <b>${esc(angka(x.n))}</b></li>`).join("")}</ul>` : esc(t("icw.pola.nol"))}</td></tr>
          ${polaHtml("icw.pola.lain")}${esc(t("icw.pola.lain_n", { hapus: angka(rk.hapus), sistem: angka(rk.sistem) }))}</td></tr>
        </tbody></table></div></section>
      <section class="ic-bagian" aria-labelledby="icTanyaJ"><header class="jm-adm-bhd"><div><h3 id="icTanyaJ">${esc(t("icw.tanya.j"))}</h3><p class="jm-bantu">${esc(t("icw.tanya.d"))}</p></div></header><div id="icTanya"></div></section>
      <section class="ic-bagian" aria-labelledby="icButirJ"><header class="jm-adm-bhd"><div><h3 id="icButirJ">${esc(t("icw.butir.j"))}</h3><p class="jm-bantu">${esc(t("icw.butir.d"))}</p></div></header><div id="icPesan" aria-live="polite"></div><div id="icButir"></div></section>`;
    pasangTabel($("icTanya"), { per: 5, kosong: "icw.tanya.nol", awal: { k: "waktu", arah: -1 }, idBaris: (r) => r.waktu + r.teks.slice(0, 20), baris: rk.tanpaBalasan,
      kolom: [{ k: "waktu", judul: t("icw.k.waktu"), kls: "jm-nowrap", tampil: (r) => esc(waktu(r.waktu)) }, { k: "teks", judul: t("icw.k.pesan"), urut: false }] });
    tabel = pasangTabel($("icButir"), { per: 10, cari: true, kosong: "icw.butir.nol", awal: { k: "waktu", arah: -1 }, idBaris: (r) => r.id, baris: butir, kolom: [
      { k: "jenis", judul: t("icw.k.jenis"), saring: true, label: (v) => t("icw.jb." + v), tampil: (r) => `<span class="jm-pil">${ikon(IKON[r.jenis], 14)}<span>${esc(t("icw.jb." + r.jenis))}</span></span>` },
      { k: "judul", judul: t("icw.k.butir"), teks: (r) => `${r.judul} ${r.teks} ${r.berkas || ""}`, tampil: (r) => `<span class="jm-ringkas-sel"><b>${esc(r.judul || r.berkas || t("icw.jb." + r.jenis))}</b>${r.berkas ? `<small>${esc(r.berkas)}</small>` : ""}${r.tautan ? `<small>${esc(r.tautan)}</small>` : ""}</span>` },
      { k: "waktu", judul: t("icw.k.waktu"), kls: "jm-nowrap", tampil: (r) => esc(waktu(r.waktu)) },
      { k: "status", judul: t("icw.k.status"), saring: true, nilai: (r) => (terkirim.has(r.id) ? "terkirim" : tujuan(r) ? "belum" : "tinjau"), label: (v) => t("icw.st." + v), tampil: (r) => (terkirim.has(r.id) ? `<span class="jm-pil jm-pil-ok">${esc(t("icw.st.terkirim"))}</span>` : `<span class="jm-pil">${esc(t(tujuan(r) ? "icw.st.belum" : "icw.st.tinjau"))}</span>`) },
      { k: "aksi", judul: t("icw.k.aksi"), urut: false, cari: false, nilai: () => "", tampil: (r) => (terkirim.has(r.id) ? "-" : `<button type="button" class="jm-tbl jm-tbl-kecil${tujuan(r) ? " jm-tbl-utama" : ""}" data-periksa="${Number(r.id)}">${ikon("cari2", 14)}<span>${esc(t("icw.periksa"))}</span></button>`) },
    ] });
  }

  /** Buka satu butir: pesan asal yang sudah disamarkan, pratinjau lampiran, lalu formulir tujuan. */
  async function periksa(b, tombol) {
    const ke = tujuan(b), ext = ekstensi(b.berkas || "");
    let bita = null, teksBerkas = "", blob = "", galat = "";
    if (b.berkas) {
      tombol.disabled = true; tombol.setAttribute("aria-busy", "true");
      try {
        if (!b.entri) galat = t("icw.g.tanpa_media");
        else if (b.entri.ukuran > MAKS_SETORAN) galat = t("icw.g.besar");
        else {
          bita = await b.entri.baca();
          teksBerkas = await teksDokumen(bita, b.berkas).catch(() => "");
          if (TIPE[ext]?.startsWith("image/") || ext === "pdf") blob = URL.createObjectURL(new Blob([bita], { type: TIPE[ext] }));
        }
      } catch (e) { galat = t(ada("icw.g." + e.kode) ? "icw.g." + e.kode : "icw.g.zip_rusak"); }
      tombol.disabled = false; tombol.removeAttribute("aria-busy");
    }
    const bisa = ke && !galat && (ke !== "setoran" || bita), medan = bisa ? TUJUAN[ke].medan(b) : [];
    const d = jendelaBorang({
      judul: t("icw.dlg.j", { jenis: t("icw.jb." + b.jenis) }), medan, tombol: t(bisa ? "icw.kirim." + ke : "icw.tutup"), ikonTombol: bisa ? "unggah" : "centang",
      isiHtml: () => `${galat ? pesanHtml("galat", galat) : ""}<p class="jm-bantu">${esc(t(bisa ? "icw.dlg.ke." + ke : b.jenis === "kontak" ? "icw.dlg.kontak" : "icw.dlg.tinjau"))}</p>
        <div class="jm-medan jm-penuh"><label for="icAsal">${esc(t("icw.dlg.asal"))}</label><textarea class="jm-isian" id="icAsal" rows="5" readonly>${esc(b.teks || b.berkas || "")}</textarea></div>
        ${blob && ext !== "pdf" ? `<p><img class="ic-pratinjau" src="${esc(blob)}" alt="${esc(t("icw.dlg.foto", { nama: b.berkas }))}" decoding="async"></p>` : ""}
        ${blob && ext === "pdf" ? `<p><a class="jm-tbl" href="${esc(blob)}" target="_blank" rel="noopener noreferrer">${ikon("pdf", 16)}<span>${esc(t("icw.dlg.pdf"))}</span></a></p>` : ""}
        ${teksBerkas ? `<div class="jm-medan jm-penuh"><label for="icTeksBerkas">${esc(t("icw.dlg.teks_berkas"))}</label><textarea class="jm-isian" id="icTeksBerkas" rows="8" readonly>${esc(teksBerkas)}</textarea></div>` : ""}`,
      async kirim(isi) {
        if (!bisa) return;
        await TUJUAN[ke].kirim(b, isi, medan, bita);
        terkirim.set(b.id, ke);
        $("icPesan").innerHTML = pesanHtml("ok", t("icw.ok." + ke));
        nanti(() => tabel.muatUlang());
      },
    });
    d.addEventListener("close", () => { if (blob) URL.revokeObjectURL(blob); panel.querySelector(`[data-periksa="${Number(b.id)}"]`)?.focus(); });
  }

  panel.addEventListener("unggah:ubah", (e) => {
    const berkas = e.detail, no = ++urutan;
    data = null; $("icHasil").replaceChildren();
    if (!berkas) { status("ok", ""); return; }
    status("ok", t("icw.membaca"));
    $("icHasil").innerHTML = hantuHtml(6);
    nanti(() => olah(berkas, no).then(() => { if (no === urutan) status("ok", t("icw.selesai")); }, (g) => {
      if (no !== urutan) return;
      $("icHasil").replaceChildren();
      status("galat", t(ada("icw.g." + g?.kode) ? "icw.g." + g.kode : "icw.g.zip_rusak"));
    }));
  });
  panel.addEventListener("click", (e) => {
    const p = e.target.closest("[data-periksa]"), b = p && data?.butir.find((x) => x.id === Number(p.dataset.periksa));
    if (b) periksa(b, p);
  });
}
