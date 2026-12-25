/* Pemain dunia (/banding?tab=asean#dunia, /direktori?tampil=dunia, profil /o/<id>) dan forum dunia (/kalender#dunia). Data bersumber dari /data/global/lanskap_dunia.json dan
   /data/forum_dunia.json, dimuat hanya saat dibuka. Teks: /data/teks_dunia.json. Tabel, urut, halaman, dan CSV dari info_kerangka. */
import { muatTeks, tt, L, num, tgl, tautan, seksi, tabel, catatan as catatanHtml } from "/info_kerangka.js";
import { bahasa } from "/i18n.js";
import { esc, nanti, ikon, hantuHtml, galatHtml } from "/inti/umum.js";
import { cariHtml, pilihHtml } from "/inti/komponen.js";
import { batangHtml, pasangBar } from "/analisis.js";

const ambil = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };
const negara = (k) => (k ? new Intl.DisplayNames([bahasa()], { type: "region" }).of(k) : "-");
const satuan = (s) => (tt("dn.sat." + s) === "dn.sat." + s ? s : tt("dn.sat." + s)); // satuan tanpa terjemahan (GW, MW) tampil apa adanya
const kosong = () => `<span class="jm-bantu">${esc(tt("dn.kosong"))}</span>`;
const namaSel = (r) => `${tautan(r.situs, r.nama)}${r.org_id || r.id ? ` <a href="/o/${encodeURIComponent(r.org_id || r.id)}" title="${esc(tt("dn.profil"))}" aria-label="${esc(tt("dn.profil"))}">${ikon("orang", 14)}</a>` : ""}`;
// Tautan sumber per baris; sumber() lipat tidak dipakai di sel karena diangkat ke kepala seksi (satu ikon per baris).
const ikonSumber = (r, u = r.sumber_url) => { const t = `${new URL(u).hostname.replace(/^www\./, "")}, ${tgl(r.tanggal_periksa)}`; return `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="${esc(t)}" aria-label="${esc(tt("dn.sumber"))}: ${esc(t)}">${ikon("tautan", 16)}</a>`; };
const K = (k, v, x = {}) => ({ k, label: tt("dn.k." + k), v, ...x });
const kNama = () => K("nama", (r) => r.nama, { f: namaSel });
const kNegara = () => K("negara", (r) => (r.negara_iso2 ? negara(r.negara_iso2) : null));
const padananSel = (r) => (r.padanan?.n ? `${r.padanan.contoh.map((o) => `<a href="/o/${encodeURIComponent(o.id)}">${esc(o.nama)}</a>`).join(", ")}${r.padanan.n > r.padanan.contoh.length ? ` +${esc(num(r.padanan.n - r.padanan.contoh.length))}` : ""} <span class="jm-pil jm-pil-warn">EST</span>` : r.padanan?.luas ? `<span class="jm-bantu">${esc(tt("dn.padanan_luas"))}</span>` : kosong());
const kPadanan = () => K("padanan", (r) => r.padanan?.n || null, { f: padananSel });
const kSumber = () => K("sumber", (r) => r.sumber_url, { f: (r) => ikonSumber(r), tengah: true });

const SET = {
  perusahaan: () => ({
    saring: [["negara_iso2", "dn.semua.negara", null, "peta"], ["segmen", "dn.semua.segmen", "dn.seg.", "analisis"]],
    kolom: [kNama(), kNegara(), K("segmen", (r) => tt("dn.seg." + r.segmen)), K("ukuran", (r) => tt("dn.uk." + r.ukuran)),
      K("nilai", (r) => r.nilai, { num: true, f: (r) => (r.nilai == null ? kosong() : r.satuan === "peringkat" ? esc(num(r.nilai)) : `${esc(num(r.nilai, String(r.nilai).split(".")[1]?.length || 0))} ${esc(satuan(r.satuan))}`) }),
      K("tahun", (r) => r.tahun, { tengah: true }),
      K("peringkat", (r) => r.peringkat?.ke ?? null, { tengah: true, f: (r) => (r.peringkat ? `${r.peringkat.ke}/${r.peringkat.dari}` : "-") }), kPadanan(), kSumber()],
  }),
  startup: () => ({
    saring: [["negara_iso2", "dn.semua.negara", null, "peta"], ["bidang", "dn.semua.bidang", "dn.bidang.", "analisis"]],
    kolom: [kNama(), kNegara(), K("bidang", (r) => tt("dn.bidang." + r.bidang)), K("inovasi", (r) => L(r.inovasi)),
      K("pendanaan", (r) => (r.pendanaan ? L(r.pendanaan) : null), { f: (r) => (r.pendanaan ? esc(L(r.pendanaan)) : kosong()) }),
      K("jejak", (r) => (r.jejak_indonesia ? L(r.jejak_indonesia) : null)), kSumber()],
  }),
  organisasi: () => ({
    saring: [["lingkup", "dn.semua.lingkup", "dn.lingkup.", "peta"], ["negara_iso2", "dn.semua.negara", null, "peta"], ["jenis", "dn.semua.jenis", "dn.jenis.", "jenis"], ["teknologi", "dn.semua.teknologi", "dn.tek.", "tek-listrik"]],
    kolom: [kNama(), kNegara(), K("lingkup", (r) => tt("dn.lingkup." + r.lingkup)), K("jenis", (r) => tt("dn.jenis." + r.jenis)),
      K("teknologi", (r) => r.teknologi.map((x) => tt("dn.tek." + x)).join(", ")), K("berdiri", (r) => r.tahun_berdiri, { tengah: true, f: (r) => (r.berdiri_sumber_url ? `<a href="${esc(r.berdiri_sumber_url)}" target="_blank" rel="noopener noreferrer">${esc(r.tahun_berdiri)}</a>` : esc(r.tahun_berdiri)) }),
      K("anggota", (r) => r.anggota?.n ?? null, { num: true, f: (r) => (r.anggota ? `${esc(num(r.anggota.n))} ${esc(satuan(r.anggota.satuan))}` : "-") }),
      K("indonesia", (r) => (r.indonesia_anggota ? tt("dn.ya") : null), { tengah: true, f: (r) => (r.indonesia_anggota ? `${esc(tt("dn.ya"))} ${ikonSumber(r, r.bukti_indonesia_url)}` : "-") }), kSumber()],
  }),
  forum: () => {
    const edisi = (e) => (e ? `${tgl(e.mulai)}${e.selesai !== e.mulai ? " - " + tgl(e.selesai) : ""}${e.kota ? ", " + e.kota : ""}` : null);
    const sel = (e) => (e ? `${esc(edisi(e))}` : `<span class="jm-bantu">${esc(tt("dn.belum"))}</span>`);
    return {
      saring: [["jenis", "dn.semua.jenis", "dn.jenis.", "jenis"], ["kawasan", "dn.semua.kawasan", "dn.kawasan.", "peta"], ["teknologi", "dn.semua.teknologi", "dn.tek.", "tek-listrik"]],
      kolom: [K("forum", (r) => r.nama, { f: (r) => tautan(r.situs, r.nama) }), K("penyelenggara", (r) => r.penyelenggara.map(L).join(", ") || null),
        K("berikut", (r) => r.edisi_berikut?.mulai ?? null, { f: (r) => sel(r.edisi_berikut) }),
        K("terakhir", (r) => r.edisi_terakhir?.mulai ?? null, { f: (r) => (r.edisi_terakhir ? sel(r.edisi_terakhir) : "-") }),
        K("peserta", (r) => r.edisi_terakhir?.peserta ?? null, { num: true, f: (r) => (r.edisi_terakhir?.peserta ? esc(num(r.edisi_terakhir.peserta)) : "-") }),
        K("jenis", (r) => tt("dn.jenis." + r.jenis)), K("frekuensi", (r) => (r.frekuensi ? tt("dn.frek." + r.frekuensi) : null)), kSumber()],
    };
  },
};

/* Saringan + tabel. Ganti saringan: wadah tabel baru (pendengar lama ikut terbuang), digambar lewat nanti(). */
function daftar(akar, jenis, baris) {
  const def = SET[jenis](), pilihan = (f) => [...new Set(baris.flatMap((r) => r[f] ?? []))];
  const label = (pre, v) => (pre ? tt(pre + v) : negara(v));
  akar.innerHTML = `<div class="jm-saring${def.saring.length > 3 ? " jm-saring-lebar" : ""}">${cariHtml({ id: `dn-cari-${jenis}`, label: tt("dn.cari") })}${def.saring.map(([f, semua, pre, ik]) => pilihHtml({ id: `dn-${f}-${jenis}`, ikon: ik, label: tt(semua), opsi: [["", tt(semua)], ...pilihan(f).map((v) => [v, label(pre, v)]).sort((a, b) => a[1].localeCompare(b[1]))] })).join("")}</div><div></div>`;
  const cari = akar.querySelector("input"), pilih = [...akar.querySelectorAll("select")];
  const gambar = () => {
    const q = cari.value.trim().toLowerCase(), wadah = document.createElement("div");
    akar.lastElementChild.replaceWith(wadah);
    const isi = baris.filter((r) => (!q || `${r.nama} ${r.singkatan ?? ""}`.toLowerCase().includes(q)) && def.saring.every(([f], i) => !pilih[i].value || [].concat(r[f]).includes(pilih[i].value)));
    tabel(wadah, { kolom: def.kolom, baris: isi, per: 10, label: tt(jenis === "forum" ? "dn.f.topik" : "dn.tab." + jenis) });
    // tabel() tetap dipanggil agar CSV mengikuti hasil saringan; yang tampil pesan kosong
    if (!isi.length) wadah.innerHTML = `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(tt("dn.tak_cocok"))}</p></div>`;
  };
  akar.addEventListener("input", () => nanti(gambar));
  akar.addEventListener("change", () => nanti(gambar));
  gambar();
}

/* Jumlah baris per negara (10 teratas) dan per kelompok, batang tanpa atribut style. */
const KELOMPOK = { perusahaan: ["segmen", "dn.seg."], startup: ["bidang", "dn.bidang."], organisasi: ["jenis", "dn.jenis."] };
export const hitungPer = (baris, f) => [...baris.reduce((m, r) => (r[f] ? m.set(r[f], (m.get(r[f]) || 0) + 1) : m), new Map())].sort((a, b) => b[1] - a[1]);
function ringkasan(jenis, baris) {
  const [f, pre] = KELOMPOK[jenis];
  const bagan = (judul, isi, nama) => `<div><p class="jm-bantu">${esc(tt(judul))}</p>${batangHtml(isi.map(([k, n]) => ({ label: nama(k), bagian: [{ nilai: n, kelas: "jm-an-id" }], teks: num(n) })), { label: tt(judul) })}</div>`;
  return bagan("dn.g.negara", hitungPer(baris, "negara_iso2").slice(0, 10), negara) + bagan("dn.g." + f, hitungPer(baris, f), (k) => tt(pre + k));
}

const siapkan = async (url) => { const [d] = await Promise.all([ambil(url), muatTeks("dunia")]); return d; };
const galat = (el, ulang) => { el.innerHTML = galatHtml("layanan"); el.querySelector("[data-aksi=ulang]").addEventListener("click", ulang); };

export async function pasangPemain(el, { awal = "perusahaan", grafik = false } = {}) {
  el.innerHTML = hantuHtml(4);
  let d;
  try { d = await siapkan("/data/global/lanskap_dunia.json"); } catch { return galat(el, () => pasangPemain(el)); }
  const gambar = (aktif = awal) => {
    const jenis = ["perusahaan", "startup", "organisasi"];
    el.innerHTML = seksi({ id: "ex-dunia", ik: "analisis", topik: tt("dn.topik"), judul: tt("dn.judul", { a: d.perusahaan.length, b: d.startup.length, c: d.organisasi.length }), turunan: false, sub: tt("dn.sub"), csv: true,
      isi: `<div class="jm-tab" role="tablist">${jenis.map((j) => `<button type="button" role="tab" data-j="${esc(j)}" aria-selected="${esc(j === aktif)}">${ikon(j === "organisasi" ? "orang" : j === "startup" ? "status" : "pabrik", 18)}<span>${esc(tt("dn.tab." + j))}</span></button>`).join("")}</div>${grafik ? `<div></div>` : ""}<div></div>${catatanHtml(tt("dn.cara", { t: tgl(d.dibangun_pada) }))}` });
    const tab = el.querySelector(".jm-tab"), bagan = grafik ? tab.nextElementSibling : null, isi = () => (bagan ?? tab).nextElementSibling;
    const buka = (j) => {
      if (bagan) { bagan.innerHTML = ringkasan(j, d[j]); pasangBar(bagan); }
      const w = document.createElement("div"); isi().replaceWith(w); daftar(w, j, d[j]);
    };
    tab.addEventListener("click", (e) => {
      const b = e.target.closest("[data-j]"); if (!b) return;
      aktif = b.dataset.j;
      for (const x of tab.children) x.setAttribute("aria-selected", String(x === b));
      nanti(() => buka(aktif));
    });
    buka(aktif);
    el.dataset.aktif = aktif;
  };
  gambar();
  document.addEventListener("jm:bahasa", () => gambar(el.querySelector("[aria-selected=true]")?.dataset.j));
}

export async function pasangForum(el) {
  el.innerHTML = hantuHtml(4);
  let d;
  try { d = await siapkan("/data/forum_dunia.json"); } catch { return galat(el, () => pasangForum(el)); }
  const gambar = () => {
    el.innerHTML = seksi({ id: "ex-forum", ik: "kalender", topik: tt("dn.f.topik"), judul: tt("dn.f.judul", { b: d.baris.filter((f) => f.edisi_berikut).length, n: d.baris.length }), turunan: false, sub: tt("dn.f.sub"), csv: true,
      isi: `<p><a class="jm-tbl jm-tbl-kecil" href="/forum-dunia.ics" download>${ikon("unduh", 16)}<span>${esc(tt("dn.f.ics"))}</span></a></p><div></div>${catatanHtml(tt("dn.f.cara", { t: tgl(d.dibangun_pada) }))}` });
    daftar(el.querySelector(".jm-ex-bd > p + div"), "forum", d.baris);
  };
  gambar();
  document.addEventListener("jm:bahasa", gambar);
}

const selHtml = (c, r) => (c.v(r) == null || c.v(r) === "" ? kosong() : c.f ? c.f(r) : esc(c.v(r)));
const situsHtml = (r) => (r.situs ? `${tautan(r.situs, tt("dn.situs"))}, ` : "");

/* Profil /o/<id>: isi penuh untuk pemain tanpa profil direktori (id dn_*), atau seksi tambahan (tambah) di profil direktori. */
export async function profilDunia(el, id, tambah = false) {
  let d;
  try { d = await siapkan("/data/global/lanskap_dunia.json"); } catch { if (!tambah) galat(el, () => profilDunia(el, id)); return; }
  const cocok = Object.keys(KELOMPOK).flatMap((j) => d[j].filter((r) => (r.org_id || r.id) === id).map((r) => [j, r]));
  if (!cocok.length) { if (!tambah) el.innerHTML = `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(tt("dn.tak_ada"))}</p><a class="jm-tbl" href="/banding?tab=asean#dunia">${esc(tt("dn.topik"))}</a></div>`; return; }
  const wadah = tambah ? el.appendChild(document.createElement("div")) : el;
  const gambar = () => {
    if (!tambah) document.title = cocok[0][1].nama;
    wadah.innerHTML = cocok.map(([j, r], i) => {
      const kolom = SET[j]().kolom.filter((c) => c.k !== "nama");
      const tautSumber = (teks, u) => `${esc(teks)} ${ikonSumber(r, u)}`;
      const isi = j === "perusahaan" ? [...kolom,
        K("pemilik", () => (r.pemilik ? L(r.pemilik) : null), { f: () => tautSumber(L(r.pemilik), r.pemilik.sumber_url) }),
        K("operasi", () => r.negara_operasi?.n ?? null, { f: () => tautSumber([tt(r.negara_operasi.lebih ? "dn.operasi_lebih" : "dn.operasi_n", { n: num(r.negara_operasi.n) }), r.negara_operasi.dasar && tt("dn.operasi_" + r.negara_operasi.dasar)].filter(Boolean).join(", "), r.negara_operasi.sumber_url) }),
        K("jejak", () => null)] : kolom;
      return seksi({ id: `dunia-${j}-${i}`, ik: "analisis", topik: tt("dn.tab." + j), judul: r.nama, turunan: false, sub: tt("dn.periksa", { t: tgl(r.tanggal_periksa) }),
        isi: `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><tbody>${isi.map((c) => `<tr><th scope="row">${esc(c.label)}</th><td>${selHtml(c, r)}</td></tr>`).join("")}</tbody></table></div>` });
    }).join("") + `<p class="inf-cat">${situsHtml(cocok[0][1])}<a href="/banding?tab=asean#dunia">${esc(tt("dn.topik"))}</a>, <a href="/kalender#dunia">${esc(tt("dn.f.topik"))}</a>, <a href="/direktori?tampil=dunia">${esc(tt("dn.direktori"))}</a></p>`;
  };
  gambar();
  document.addEventListener("jm:bahasa", gambar);
}
