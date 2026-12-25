/* Indeks cari gabungan (G2): membangun public/data/cari/<jenis>.json dari data yang sudah ada, satu berkas per jenis agar dimuat malas.
   Butir ringkas: j judul, s sub, u tautan, x teks cari tambahan (alias, singkatan, nomor), b tingkat bukti, e=1 tautan luar,
   l=1 logo organisasi, p kode lambang provinsi, t teknologi, st status, k kunci i18n (halaman). Normalisasi + peringkat ada di public/inti/cari_rumus.js.
   Pakai: node scripts/pipa/indeks_cari.mjs   (hukum: public/data/hukum/katalog.json dipakai bila ada) */
import { TEMA } from "../../public/analisis/alat.js";
import { SEMUA, kodeHal } from "../../public/inti/peta_situs.js";
import { ALAT } from "../../public/alat/registri.js";
import { rumahTek, rumahTopik } from "../../public/inti/rumah_tek.js";
import { ENERGI } from "../../public/inti/lembar.js";
import { namaGelar } from "../../public/inti/nama_baku.js";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PUB = join(fileURLToPath(new URL("../..", import.meta.url)), "public");
const baca = (n) => { const p = join(PUB, "data", n + ".json"); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null; };
const baris = (d) => (Array.isArray(d) ? d : d?.baris || []);
const httpAman = (u) => /^https?:\/\//i.test(u || "");
const bersih = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v != null && v !== false));
/* kutipan kantor berita dalam kurung tidak ikut indeks; atribusinya tampil di halaman asal */
const tanpaKantor = (x) => (typeof x === "string" ? x.replace(/\s*\(ANTARA[^)]*\)/gi, "") : x);
const b = (j, s, u, x, o = {}) => bersih({ j: String(j ?? "").trim(), s, u, x: tanpaKantor(Array.isArray(x) ? x.filter(Boolean).join(" ") : x), ...o });
const tanggalPendek = (t) => String(t || "").slice(0, 10);

// halaman situs: judul dari kamus (kunci disimpan, klien memakai t(k) agar mengikuti bahasa)
const HALAMAN = [["/", "nav.beranda"], ["/insight", "nav.insight_ringkasan"], ["/rantai-global?tab=tkdn", "nav.rantai"], ["/rantai-global", "rg3.nav"], ["/lelang", "lel.nav"], ["/baterai-ev", "bev.nav"], ["/jaringan", "jr.nav"], ["/bioenergi", "bn.nav"], ["/surya", "sur.nav"], ["/hidrogen", "h2.nav"], ["/transisi-pltu", "tpl.nav"], ["/panas-bumi", "pbm.nav"], ["/gas", "gsj.nav"], ["/nuklir", "nkl.nav"], ["/sampah-energi", "swe.nav"], ["/angin", "ang.nav"], ["/hidro", "hdr.nav"], ["/banding?tab=asean", "nav.asean", "asean"], ["/jejaring", "nav.jejaring"], ["/metode", "nav.sub.metode"],
  ["/proyek", "nav.proyek"], ["/produk-meti", "n7.produk", "produk METI masukan roadmap siaran sikap profil"], ["/wilayah", "nav.wilayah"], ["/regulasi", "nav.regulasi"], ["/berita", "nav.berita"], ["/kalender", "nav.kalender"], ["/tentang", "nav.tentang"],
  ["/pustaka", "nav.pustaka"], ["/program", "nav.program"], ["/topik", "nav.topik"], ["/investasi#peluang", "nav.peluang", "peluang"], ["/investasi#model", "nav.model_keuangan", "model keuangan"], ["/investasi#harga-komponen", "hk2.nav", "harga komponen"], ["/cek-lokasi#kawasan-hijau", "lh2.nav", "lokasi hijau"], ["/indeks", "nav.indeks"], ["/target#strategi", "nav.strategi"],
  ["/direktori", "nav.direktori"], ["/target#transisi", "nav.transisi"], ["/teknologi?tab=pelacak", "nav.pelacak", "pelacak"], ["/sektor?tab=kuadran", "nav.kuadran", "kuadran"], ["/target#rapor", "nav.rapor"], ["/kerja", "nav.kerja"],
  ["/radar", "nav.radar"], ["/investasi", "iv.nav"], ["/investasi#biaya", "nav.biaya_listrik", "biaya listrik"], ["/investasi#pembiayaan", "nav.keuangan_hijau", "keuangan hijau"], ["/pasar-listrik-hijau", "nav.pasar_hijau"], ["/dokumen-data", "nav.dokumen_data"],
  ["/investasi#hitung", "nav.kelayakan", "kelayakan"], ["/cari", "cari.judul"], ["/sertifikasi", "sert.nav", "sertifikat tkdn slo iso 50001 rec greenship edge spe-grk kompetensi"],
  ["/perizinan?tab=izin", "ps.h.izin-kontrak", "izin kontrak"], ["/indeks?tab=keyakinan", "ps.h.indeks-keyakinan", "indeks keyakinan"], ["/data?tab=lembar", "ps.h.lembar", "lembar fakta"], ["/data?tab=rekonsiliasi", "ps.h.rekonsiliasi", "rekonsiliasi"], ["/hitung", "hit.nav", "kalkulator alat hitung simulasi plts pltmh roi capex"],
  ["/kebijakan#pantau", "crk.h_pantau", "pantau regulasi resmi"], ["/kebijakan#matriks", "crk.h_matriks", "matriks program teknologi"], ["/banding?tab=asean#banding", "crk.h_banding", "banding negara asean"], ["/investasi#jalur", "crk.h_jalur", "jalur masuk investor perizinan"], ["/risiko#isu-kebijakan", "crk.h_isu", "peta panas isu kebijakan"], ["/sejarah#balapan", "crk.h_balapan", "balapan kapasitas"]];

// halaman yang bukan tujuan pencarian: akun, detail berparameter, kerangka
const TANPA_CARI = /^(index|404|masuk|aktivasi|ganti-sandi|daftar|offline|sertifikat_v|admin|langganan|kta|kta_v|portal|profil-saya|diikuti|event_detail|video_detail|siaran-pers-rinci|o|p|cari)$/;

// kamus id + kunci paket yang belum digabung ke id.json
function kamusId() {
  const muat = (n) => (existsSync(join(PUB, "i18n", n)) ? JSON.parse(readFileSync(join(PUB, "i18n", n), "utf8")) : null);
  return { ...muat("_tambahan/cari-rangka.json")?.id, ...muat("id.json") };
}

export function bangunIndeks({ data = baca, id = kamusId(), dirTopik = join(PUB, "data/topik") } = {}) {
  const out = {};
  const tambah = (g, e) => { if (e.j) (out[g] ||= []).push(e); };

  // organisasi: nama, alias, singkatan, kode saham
  const og = baris(data("organisasi")), orgIds = new Set();
  for (const o of og) { orgIds.add(o.id); tambah("org", b(o.nama, o.kategori?.label, "/o/" + o.id, [o.singkatan, ...(o.nama_lain || []), o.kode_saham], { l: 1 })); }

  // pemain dunia tanpa profil direktori, dan forum dunia
  const ld = data("global/lanskap_dunia");
  for (const j of ["perusahaan", "startup", "organisasi"]) for (const r of ld?.[j] || []) if (r.id) tambah("org", b(r.nama, j === "perusahaan" ? "Perusahaan dunia" : j === "startup" ? "Startup dunia" : "Organisasi", "/o/" + r.id, [r.singkatan]));
  for (const f of baris(data("forum_dunia"))) tambah("program", b(f.nama, "Forum dunia", "/kalender#dunia", f.penyelenggara.map((p) => p.id ?? p)));

  // orang publik (tokoh publik berorganisasi, sama seperti palet lama): nama + jabatan
  for (const p of baris(data("orang"))) if (p.kelompok?.kode === "tokoh-publik" && orgIds.has(p.organisasi_id))
    tambah("orang", b(namaGelar(p.nama, p.gelar), p.jabatan_terkini, "/o/" + p.organisasi_id, [p.jabatan_terkini, p.organisasi_terkini]));

  for (const p of baris(data("proyek"))) tambah("proyek", b(p.nama, p.lokasi?.provinsi, "/p/" + p.id, [p.teknologi, p.nama_sumber, ...Object.values(p.pihak || {}).flat().map((x) => x?.nilai)], { t: p.teknologi, st: p.status?.[0]?.nilai, b: p.tingkat_bukti }));

  for (const r of baris(data("regulasi"))) tambah("reg", b(r.judul, [String(r.jenis || "").toUpperCase(), r.nomor && r.tahun ? `${r.nomor}/${r.tahun}` : r.tahun].filter(Boolean).join(" "),
    "/regulasi?id=" + encodeURIComponent(r.id), [r.jenis, r.nomor, r.tahun, r.nomor && r.tahun ? `${r.nomor} ${r.tahun}` : "", r.instansi_penerbit], { b: "resmi" }));

  // pasal hukum: katalog yang dibangun agent hukum; bentuk dibaca longgar (item punya judul/nomor, opsional pasal[] dengan nomor + isi/judul)
  const hk = data("hukum/katalog");
  for (const it of baris(hk?.baris ? hk : hk?.dok || hk?.regulasi || hk?.katalog || hk)) {
    const nama = it.judul || it.nama, idr = it.id || it.regulasi_id; if (!nama || !idr) continue;
    tambah("hukum", b(nama, [it.nomor && it.tahun ? `${it.nomor}/${it.tahun}` : "", it.jenis].filter(Boolean).join(" "), "/regulasi#hd=" + encodeURIComponent(idr), [it.nomor, it.tahun], { b: "resmi" }));
    for (const ps of it.pasal || []) { const no = ps.nomor ?? ps.no; if (no == null) continue; tambah("hukum", b(`${nama}, Pasal ${no}`, ps.judul || String(ps.isi || "").slice(0, 90), `/regulasi#hd=${encodeURIComponent(idr)}`, [`pasal ${no}`, ps.isi ? String(ps.isi).slice(0, 400) : ""], { b: "resmi" })); }
  }

  for (const x of baris(data("potensi_belum")?.butir)) tambah("topik", b(x.nama.id, "Potensi belum digarap", "/topik#potensi-" + x.id, [x.energi, ...x.contoh.flatMap((c) => [c.negara.id, c.proyek.id])]));

  // topik: judul topik + judul bab + FAQ + glosarium (16 naskah); judul bab dari topik/ui.json
  const ui = JSON.parse(readFileSync(join(dirTopik, "ui.json"), "utf8"));
  const nmTopik = (k) => ui.topik?.[k]?.nama?.id || k;
  for (const f of readdirSync(dirTopik)) {
    if (/^(dasar-|indeks|ui\.|luar_)/.test(f) || !f.endsWith(".json")) continue;
    const tp = JSON.parse(readFileSync(join(dirTopik, f), "utf8")), tid = tp.id || f.replace(/\.json$/, "").replace(/_/g, "-");
    if (!tp.bab) continue;
    const url = (bab) => rumahTopik(tid, bab), nm = tp.judul?.id || nmTopik(tid);
    tambah("topik", b(nm, "Topik mendalam", url(), [tp.lead?.id], { b: "kajian" }));
    if (ENERGI.includes(tid)) tambah("topik", b(`Lembar lengkap ${nm}`, "Dua belas bagian", url() + (url().includes("?") ? "&" : "?") + "lembar=1", ["ringkasan cetak untung menanggung lahan air umur"]));
    for (const [no, bb] of Object.entries(tp.bab)) {
      const jb = ui.bab?.[no]?.j?.id;
      if (jb) tambah("topik", b(jb, nm, url(no), [bb.tipe], { b: "kajian" }));
      for (const q of bb.butir || []) {
        if (bb.tipe === "faq" && q.t?.id) tambah("topik", b(q.t.id, `${nm}, FAQ`, url(no), [q.j?.id?.replace(/ ?\(ANTARA[^)]*\)/g, "")], { b: "kajian" }));
        else if (bb.tipe === "glosarium" && q.istilah?.id) tambah("topik", b(q.istilah.id, `${nm}, glosarium`, url(no), [q.arti?.id], { b: "kajian" }));
      }
    }
  }

  for (const r of baris(data("berita"))) if (httpAman(r.url)) tambah("berita", b(r.judul, [r.media, tanggalPendek(r.terbit)].filter(Boolean).join(", "), r.url, r.media, { e: 1, b: "media" }));

  for (const p of baris(data("pakar_riset"))) tambah("pakar", b(p.nama, [p.kampus, p.kota].filter(Boolean).join(", "), "/direktori?tampil=riset&sub=pakar-riset", [p.kampus, ...(p.sektor || [])], { b: p.tingkat_bukti || "via-pihak-ketiga" }));

  for (const i of data("inovasi")?.inovasi || []) tambah("inovasi", b(i.nama, [i.jenis, i.status].filter(Boolean).join(", "), "/direktori?tampil=inovasi", [...(i.sektor || []), ...(i.pembuat || []).map((x) => x?.nama), String(i.ringkasan || "").slice(0, 160)]));

  for (const i of baris(data("inovasi_depan"))) tambah("inovasi", b(i.nama.id, "Inovasi ke depan", `/teknologi?iv=${i.id}#inovasi-depan`, [i.nama.en, i.apa.id], { n: { en: i.nama.en } }));

  for (const d of data("pendanaan")?.pendanaan || []) tambah("pendanaan", b(d.nama, [d.pemberi, d.jenis].filter(Boolean).join(", "), "/direktori?tampil=pendanaan", [d.pemberi, ...(d.sektor || []), ...(d.sasaran || [])], { b: d.tingkat_bukti }));

  for (const g of baris(data("program_analisis"))) tambah("program", b(g.nama?.id, g.tahap_ket?.id ? String(g.tahap_ket.id).slice(0, 90) : "", "/program/" + encodeURIComponent(g.kode), ["program nasional", g.nama?.en]));

  // Produk METI (dokumen dan keluaran kerja METI yang sudah publik): tiap butir menunjuk bagian jenisnya di /produk-meti
  for (const r of baris(data("produk_meti"))) tambah("produk", b(r.judul.id, [r.jenis, r.tanggal].filter(Boolean).join(", "), "/produk-meti#pm-" + r.jenis, [r.judul.en, r.ringkas.id, ...r.terkait.map((x) => x.id)], { b: "resmi" }));

  for (const k of data("pustaka_laporan")?.dokumen || []) tambah("pustaka", b(k.judul, [k.penerbit, k.tanggal].filter(Boolean).join(", "), "/pustaka?id=" + encodeURIComponent(k.id), [k.jenis, ...(k.kepakaran || [])]));
  for (const k of baris(data("pustaka"))) tambah("pustaka", b(k.judul, [k.penerbit, k.tanggal].filter(Boolean).join(", "), "/pustaka?id=" + encodeURIComponent(k.id), [k.jenis, ...(k.kepakaran || [])]));

  for (const w of baris(data("wilayah"))) tambah("wilayah", b(w.nama, w.identitas?.ibu_kota, "/wilayah/" + w.kode, ["provinsi", w.identitas?.ibu_kota], { p: w.kode }));
  const nmProv = new Map(baris(data("wilayah")).map((w) => [w.kode, w.nama]));
  for (const k of baris(data("radar_kabupaten"))) tambah("wilayah", b(k.nama, nmProv.get(k.prov), "/wilayah?kab=" + encodeURIComponent(k.kode), [k.jenis === "kota" ? "kota" : "kabupaten"]));

  // entitas modul baru: isu, PSN, PLTU, sistem PLN, kawasan, pemasok global (tiap butir menunjuk halaman modulnya)
  for (const r of baris(data("isu"))) tambah("isu", b(r.judul, [r.tema, r.status].filter(Boolean).join(", "), "/isu#" + encodeURIComponent(r.id), [r.tema, r.ringkas?.slice(0, 120)], { b: r.bukti }));
  for (const r of baris(data("psn"))) tambah("psn", b(r.nama, [r.sektor, r.lokasi].filter(Boolean).join(", "), "/program#" + encodeURIComponent(r.id), [r.sektor, r.lokasi], { b: "resmi" }));
  for (const r of baris(data("pltu"))) tambah("pltu", b(r.nama, [r.mw_operasi ? r.mw_operasi + " MW" : "", r.kab, r.pulau].filter(Boolean).join(", "), `/peta?l=pltu&v=${r.lng},${r.lat},9`, [r.pemilik?.nama, r.prov, "PLTU", "batubara"], { b: "kajian" }));
  for (const r of baris(data("sistem_pln"))) tambah("sistem", b(r.nama?.id || r.singkat, "Sistem kelistrikan PLN", "/sistem/" + encodeURIComponent(r.id), [r.singkat, r.nama?.en, ...(r.provinsi || []).map((x) => x.nama)], { b: "resmi" }));
  for (const r of baris(data("kawasan"))) tambah("kawasan", b(r.nama, [String(r.jenis || "").toUpperCase(), r.provinsi].filter(Boolean).join(", "), "/kawasan/" + encodeURIComponent(r.id), [r.sektor, r.pengelola], { b: r.tingkat_bukti }));
  const seenP = new Set();
  const pasok = (d, tab, f) => { for (const r of baris(d)) { if (!r.nama || seenP.has(r.id)) continue; seenP.add(r.id); const t = f(r); tambah("pemasok", b(r.nama, [t.sub, r.negara_iso2 || r.negara].filter(Boolean).join(", "), orgIds.has(r.organisasi_id || r.id) ? "/o/" + (r.organisasi_id || r.id) : "/rantai-global?tab=" + encodeURIComponent(t.tab), [...(r.nama_lain || []), ...(t.x || [])], { b: "via-pihak-ketiga" })); } };
  pasok(data("global/pemasok_surya"), "surya", (r) => ({ sub: (r.segmen || []).join("/"), tab: "surya", x: r.segmen }));
  pasok(data("global/pemasok_lain"), "lain", (r) => ({ sub: (r.segmen || []).join("/"), tab: (r.segmen || [])[0] || "lain", x: r.produk }));
  pasok(data("global/pemasok_wte"), "wte", (r) => ({ sub: (r.teknologi || []).join("/"), tab: "wte", x: r.komponen }));

  for (const a of baris(data("alat"))) tambah("halaman", b(a.nama.id, "Alat dalam 3D", "/alat-3d/" + a.id, [a.nama.en, a.ringkas.id]));
  for (const d of baris(data("alat_denah"))) tambah("halaman", b(d.nama.id, "Denah hidup 3D", "/alat-3d/denah/" + d.id, [d.nama.en, d.ringkas.id]));
  for (const k of data("jenis_pembangkit")?.keluarga || []) for (const j of k.jenis) tambah("halaman", b(j.nama.id, "Jenis pembangkit 3D", "/jenis-pembangkit#" + j.id, [j.nama.en, j.ringkas.id]));
  for (const d of baris(data("berkas_proyek/indeks"))) tambah("halaman", b(d.nama.id, "Berkas proyek", "/berkas-proyek#" + d.id, [d.nama.en, d.ringkas.id], { n: { en: d.nama.en, zh: d.nama.zh } }));
  for (const k of data("inovasi_perusahaan")?.kelompok || []) for (const p of k.perusahaan) for (const i of p.inovasi) tambah("halaman", b(i.judul.id, p.nama, "/inovasi#p-" + p.id, [i.judul.en, p.nama, k.nama.id]));
  for (const [f, l] of [["iklim", "butir"], ["biaya", "banding"], ["unggul", "unggul"], ["unggul", "batas"], ["hidup", "jalur"]]) for (const x of data("kenapa/" + f)?.[l] || []) { const j = x.judul ?? x.energi; if (j) tambah("halaman", b(j.id, "Kenapa energi terbarukan", `/kenapa#${f}${x.k ? "-" + x.k : ""}`, [j.en], { n: { en: j.en, zh: j.zh } })); }

  for (const [href, k, kata] of HALAMAN) tambah("halaman", b(id[k] || href, "", href, kata ?? href.slice(1), { k }));
  const ada = new Set(HALAMAN.map(([h]) => h));
  // halaman dari peta situs (label sama dengan menu)
  for (const h of SEMUA) {
    const k = "ps.h." + kodeHal(h.jalur);
    if (ada.has(h.jalur) || TANPA_CARI.test(h.jalur.slice(1) || "index") || !id[k]) continue;
    ada.add(h.jalur); tambah("halaman", b(id[k], "", h.jalur, h.jalur.slice(1).replace(/-/g, " "), { k }));
  }
  // halaman/modul baru: pindai public/*.html, judul dari <title> (tanpa akhiran situs); yang sudah ada di daftar atas dilewati
  for (const f of readdirSync(PUB).filter((n) => n.endsWith(".html") && !n.startsWith("_"))) {
    const slug = f.replace(/\.html$/, ""), href = "/" + slug;
    if (ada.has(href) || TANPA_CARI.test(slug)) continue;
    const ttl = readFileSync(join(PUB, f), "utf8").match(/<title[^>]*>([^<]+)<\/title>/)?.[1]?.replace(/\s*\|\s*(Direktori )?METI\s*$/, "").trim();
    if (ttl) tambah("halaman", b(ttl, "", href, slug.replace(/-/g, " ")));
  }

  // analisis (Ruang analisis), alat hitung (/alat), dan angka kunci
  for (const f of ["ruang_analisis", "ruang_analisis_daerah", "ruang_analisis_ekosistem", "ruang_analisis_investor", "ruang_analisis_buku_warga_usaha", "ruang_analisis_buku_investor_kebijakan", "ruang_analisis_buku_kerja_teknik", "ruang_analisis_buku_desa_pemasok", ...TEMA.map((t) => "ruang_analisis_info_" + t)]) for (const a of baris(data(f)))
    tambah("analisis", b(a.judul.id, a.tanya?.id, "/ruang-analisis?a=" + encodeURIComponent(a.id), [a.judul.en, a.tanya?.en, a.grup], { n: { en: a.judul.en, zh: a.judul.zh }, sn: a.tanya?.en, b: a.bukti }));
  for (const a of ALAT) tambah("alat", b(id[`alat.${a.id}.judul`], id[`alat.${a.id}.ringkas`], "/alat?a=" + a.id, ["alat hitung kalkulator", a.id], { k: `alat.${a.id}.judul` }));
  for (const k of ["rumah-tangga", "usaha", "investor", "kebijakan", "talenta", "teknisi", "desa", "pemasok"]) { const d = data("pengetahuan/" + k), l = data(`pengetahuan/${k}-lanjut`);
    for (const p of [...(d?.butir || []), ...(l?.butir || [])]) tambah("pengetahuan", b(p.judul.id, d.nama.id, `/pengetahuan#${k}-${p.k}`, [p.judul.en, p.isi.id.slice(0, 160)], { n: { en: p.judul.en, zh: p.judul.zh }, sn: d.nama.en })); }
  for (const a of data("angka_kunci")?.angka || []) if (a.nilai != null)
    tambah("angka", b(a.nama.id, `${a.nilai.toLocaleString("id-ID")} ${a.satuan} (${a.tahun})`, a.dipakai_di?.[0] || "/insight", [a.nama.en, a.definisi?.id], { n: { en: a.nama.en, zh: a.nama.zh }, b: a.tingkat_bukti }));

  // acara, siaran pers, transaksi, lelang, sertifikasi: tiap butir menuju butirnya
  for (const r of baris(data("kalender"))) tambah("acara", b(r.judul, [r.mitra, r.tanggal].filter(Boolean).join(", "), "/kalender#acara-" + encodeURIComponent(r.id), [r.jenis, ...(r.penyelenggara || [])]));
  for (const r of baris(data("siaran_pers"))) tambah("siaran", b(r.judul, [r.kota, r.tanggal].filter(Boolean).join(", "), "/siaran-pers/" + encodeURIComponent(r.id), [r.penulis]));
  for (const r of baris(data("transaksi"))) tambah("transaksi", b(r.aset, [...r.pihak.map((p) => p.nama), r.tahun].join(", "), "/transaksi?id=" + encodeURIComponent(r.id) + "#tabel", [r.jenis, r.teknologi, r.keterangan], { b: r.tingkat_bukti }));
  for (const r of data("lelang")?.putaran || []) tambah("lelang", b(r.nama, [r.penyelenggara?.nama, r.tahun].filter(Boolean).join(", "), `/lelang?putaran=${encodeURIComponent(r.id)}#putaran`, ["lelang tender", r.lokasi?.teks, ...r.pemenang.map((p) => p.nama)], { b: r.tingkat_bukti }));
  for (const r of data("sertifikasi")?.skema || []) tambah("sertifikasi", b(r.nama.id, "", "/sertifikasi#s-" + encodeURIComponent(r.id), [r.id, r.nama.en, r.prinsip?.id], { n: { en: r.nama.en } }));

  // istilah nasional (G5): nama, alias, arti
  for (const i of data("istilah")?.istilah || []) tambah("istilah", b(i.nama, i.arti?.id ? String(i.arti.id).slice(0, 90) : "", "/panduan#istilah-" + encodeURIComponent(i.id), [i.panjang, ...(i.alias || []), i.arti?.id, i.arti?.en], { b: i.resmi ? "resmi" : "" }));
  return out;
}

const BATAS_BELING = 350_000;   // gerbang uji: tiap berkas < 400 KB
export function tulisIndeks(out, dir = join(PUB, "data/cari")) {
  mkdirSync(dir, { recursive: true });
  const ukuran = {};
  for (const f of readdirSync(dir)) if (/\.\d+\.json$/.test(f)) unlinkSync(join(dir, f));   // beling lama
  for (const [g, a] of Object.entries(out)) {
    const s = JSON.stringify(a);
    if (s.length < BATAS_BELING) { writeFileSync(join(dir, g + ".json"), s); ukuran[g] = [a.length, s.length]; continue; }
    // terlalu besar: pecah jadi beling <g>.1.json ..., <g>.json hanya berisi {"beling":n}; pemuat (cari_indeks.js) menggabungkan
    const bagian = []; let cur = [], by = 2;
    for (const e of a) { const n = JSON.stringify(e).length + 1; if (cur.length && by + n > BATAS_BELING) { bagian.push(cur); cur = []; by = 2; } cur.push(e); by += n; }
    if (cur.length) bagian.push(cur);
    bagian.forEach((c, i) => writeFileSync(join(dir, `${g}.${i + 1}.json`), JSON.stringify(c)));
    writeFileSync(join(dir, g + ".json"), JSON.stringify({ beling: bagian.length }));
    ukuran[g] = [a.length, s.length];
  }
  return ukuran;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const u = tulisIndeks(bangunIndeks());
  for (const [g, [n, by]] of Object.entries(u)) console.log(g.padEnd(10), String(n).padStart(6), "butir", (by / 1024).toFixed(1).padStart(8), "KB");
}
