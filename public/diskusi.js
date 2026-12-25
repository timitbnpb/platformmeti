/* /diskusi: diskusi ramai pekan ini, komentar terbaru, pintu ke forum per bidang. ?jenis=&id= membuka diskusi satu artikel.
   Judul diambil dari data publik; server hanya menyimpan jenis dan id. */
import { t, angka } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, ikon, api, hantuHtml, kosongHtml, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { pasangDiskusi, tglHtml } from "/inti/diskusi.js";
import { muat, urlAman } from "/publik.js";
import { pasangTanyaPakar } from "/tanya_pakar.js";

const BERKAS = { berita: "berita", siaran: "siaran_pers", isu: "isu", regulasi: "regulasi", proyek: "proyek" };
const BIDANG = ["organisasi", "advokasi", "sdm", "pendanaan", "umkm", "esg", "komunikasi", "internasional", "data"];
const IKON = { berita: "berita", siaran: "siaran", isu: "peringatan", regulasi: "regulasi", proyek: "proyek" };
const $ = (id) => document.getElementById(id);
const tautDiskusi = (jenis, id) => `/diskusi?jenis=${encodeURIComponent(jenis)}&id=${encodeURIComponent(id)}`;

/** Map "jenis:id" -> { judul, asal }; jenis yang datanya gagal dimuat tampil tanpa judul asli. */
async function judulSemua(jenis) {
  const m = new Map();
  await Promise.all([...new Set(jenis)].filter((j) => BERKAS[j]).map(async (j) => {
    try {
      for (const r of (await muat(BERKAS[j])).baris) {
        const asal = j === "berita" ? urlAman(r.url) : j === "siaran" ? "/siaran-pers/" + encodeURIComponent(r.id) : j === "isu" ? "/isu#" + encodeURIComponent(r.id)
          : j === "proyek" ? "/p/" + encodeURIComponent(r.id) : "/regulasi?id=" + encodeURIComponent(r.id);
        m.set(j + ":" + r.id, { judul: r.judul || r.nama, asal });
      }
    } catch { /* judul cadangan */ }
  }));
  return m;
}
const judulDari = (m, jenis, id) => m.get(jenis + ":" + id)?.judul || t("ds.jenis." + jenis);
const jenisHtml = (j) => `<span class="jm-pil">${ikon(IKON[j] || "diskusi", 14)}<span>${esc(t("ds.jenis." + j))}</span></span>`;

async function satu(jenis, id) {
  const m = await judulSemua([jenis]), judul = judulDari(m, jenis, id), asal = m.get(jenis + ":" + id)?.asal;
  $("isi").innerHTML = exHtml({ id: "ex-satu", ikon: IKON[jenis], topik: t("ds.jenis." + jenis), judulHtml: esc(judul), subHtml: " ",
    isiHtml: `<div class="ds-sumber"><a class="jm-tbl" href="/diskusi">${ikon("panah-kiri", 16)}<span>${esc(t("ds.semua"))}</span></a>${asal ? `<a class="jm-tbl" href="${esc(asal)}">${ikon("tautan", 16)}<span>${esc(t("ds.buka_sumber"))}</span></a>` : ""}</div><div id="dsPanel"></div>` });
  pasangDiskusi($("dsPanel"), { jenis, id, judul, url: tautDiskusi(jenis, id) });
}

async function beranda() {
  const d = await api("/api/diskusi/ringkas");
  const m = await judulSemua([...d.ramai, ...d.terbaru].map((r) => r.jenis));
  const ramaiHtml = d.ramai.length ? `<ul class="ds-list">${d.ramai.map((r) => `<li><a class="ds-judul" href="${esc(tautDiskusi(r.jenis, r.id))}">${esc(judulDari(m, r.jenis, r.id))}</a>
    <p class="ds-meta">${jenisHtml(r.jenis)}<span>${ikon("diskusi", 14)} ${esc(t("ds.n_komentar", { n: angka(r.komentar) }))}</span><span>${ikon("suka", 14)} ${esc(t("ds.n_suka", { n: angka(r.suka) }))}</span></p></li>`).join("")}</ul>` : kosongHtml("ds.ramai.kosong");
  const baruHtml = d.terbaru.length ? `<ul class="ds-list">${d.terbaru.map((r) => `<li><a class="ds-judul" href="${esc(tautDiskusi(r.jenis, r.sasaran_id))}">${esc(judulDari(m, r.jenis, r.sasaran_id))}</a>
    <p>${esc(r.isi)}</p><p class="ds-meta"><a href="/anggota/${Number(r.akun_id)}">${esc(r.nama)}</a><span>${tglHtml(r.dibuat)}</span></p></li>`).join("")}</ul>` : kosongHtml("ds.baru.kosong");
  $("isi").innerHTML = exHtml({ id: "ex-ramai", ikon: "diskusi", topik: t("ds.ramai.ey"), tingkat: "h2", judulHtml: esc(t("ds.ramai")), subHtml: esc(t("ds.ramai.sub")), isiHtml: ramaiHtml })
    + exHtml({ id: "ex-baru", ikon: "teks", topik: t("ds.baru.ey"), tingkat: "h2", judulHtml: esc(t("ds.baru")), subHtml: " ", isiHtml: baruHtml })
    + exHtml({ id: "ex-forum", ikon: "orang", topik: t("ds.forum.ey"), tingkat: "h2", judulHtml: esc(t("ds.forum")), subHtml: esc(t("ds.forum.sub")),
      isiHtml: `<ul class="ds-forum">${BIDANG.map((b) => `<li><a href="/bidang/${encodeURIComponent(b)}">${ikon("diskusi", 18)}<span>${esc(t("bid.n." + b))}</span></a></li>`).join("")}</ul>` });
}

async function mulai() {
  $("isi").innerHTML = hantuHtml(5);
  const q = new URLSearchParams(location.search), jenis = q.get("jenis"), id = q.get("id");
  try { await (BERKAS[jenis] && id ? satu(jenis, id) : beranda()); }
  catch (e) { $("isi").innerHTML = galatHtml(e.kode || "umum"); }
  /* tanya pakar (butir 94): di bawah diskusi; pada halaman satu artikel pertanyaan ditautkan ke artikel itu */
  $("tanyaPakar")?.remove();
  const tp = document.createElement("div"); tp.id = "tanyaPakar"; $("isi").after(tp);
  pasangTanyaPakar(tp, { sasaran: BERKAS[jenis] && id ? { jenis, id } : null, admin: ["admin", "super"].includes(SESI?.peran) });
}

const SESI = await mulaiHalaman();
$("isi").addEventListener("click", (e) => { if (!e.target.closest(".ds") && e.target.closest("[data-aksi=ulang]")) mulai(); });
document.addEventListener("jm:bahasa", mulai);
await mulai();
