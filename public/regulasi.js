import { mulaiHalaman } from "/inti/kepala.js";
import { pasangProdukTerkait } from "/inti/produk_meti.js";
import { tombolKoreksi, catatanDikoreksi } from "/inti/koreksi.js";
import { tombolIkuti, pasangIkuti } from "/inti/ikuti.js";
import { khUbin } from "/inti/kh.js";
import { t, angka, tanggal } from "/i18n.js";
import { judulHuruf, esc, nanti, debounce, hantuHtml, kosongHtml, galatHtml, ikon } from "/inti/umum.js";
import { cariHtml, pilihHtml, hapusHtml, exHtml, sumberHtml, unduhRegHtml, terkaitHtml, bagikanHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman, navLokal, pasangLokal } from "/inti/paginasi.js";
import { tautOrg } from "/inti/tautan.js";
import { aksiHtml, hlHtml } from "/inti/aksi_ex.js";
import { penerbitHtml, penerbitDari } from "/penerbit.js";
import { tabHalaman } from "/inti/tab_halaman.js";
import { batangHtml, pasangBar, muatData as muatBerkas } from "/analisis.js";
import { perdaProvinsi, sumbuCacah, topikStatus, topikTahun } from "/keb_pantau_hitung.js";
import { lapisAnggota, anggotaDl, muat, label, urlAman, norm, namaRegulasi, kelasStatus, singkatRegulasi } from "/publik.js";
import { ringkasPonsel } from "/inti/ringkas_ponsel.js";
import { muatTeks, tt } from "/info_kerangka.js";
import { posisiProgramHtml } from "/isu_umum.js";
import { silsilah } from "/regulasi_silsilah.js";
import { belumAda, pasangTerbitan } from "/inti/kabar_resmi.js";

const HAL = matchMedia("(max-width:767px)").matches ? 10 : 25;
const S = { q: "", jenis: "", tahun: "", status: "", topik: "", tingkat: "", tampil: "daftar", hal: 1, uk: "", ua: 1 };
const KUNCI = Object.keys(S);
let D = null;

const tingkatDari = (r) => (r.jenis === "perda" ? "daerah" : "nasional");
const urut = (a, b) => (b.tahun || 0) - (a.tahun || 0) || String(b.tanggal_ditetapkan || "").localeCompare(String(a.tanggal_ditetapkan || ""));

function bacaUrl() {
  const p = new URLSearchParams(location.search);
  for (const k of KUNCI) if (p.has(k)) S[k] = k === "hal" ? Math.max(1, +p.get(k) || 1) : p.get(k);
  if (S.tampil !== "linimasa") S.tampil = "daftar";
  return p.get("id") || "";
}
function tulisUrl(id) {
  const u = new URL(location.href);
  for (const k of KUNCI) { const v = S[k]; const kosong = !v || (k === "tampil" && v === "daftar") || (k === "hal" && v === 1); kosong ? u.searchParams.delete(k) : u.searchParams.set(k, v); }
  id ? u.searchParams.set("id", id) : u.searchParams.delete("id");
  history.replaceState(null, "", u);
}

function saring() {
  const q = norm(S.q.trim());
  return D.baris.filter((r) => (!S.jenis || r.jenis === S.jenis) && (!S.tahun || String(r.tahun) === S.tahun) && (!S.status || r.status === S.status)
    && (!S.topik || (r.topik || []).includes(S.topik)) && (!S.tingkat || tingkatDari(r) === S.tingkat) && (!q || r._cari.includes(q))).sort(urut);
}

const adaFilter = () => !!(S.q || S.jenis || S.tahun || S.status || S.topik || S.tingkat);
function gambarSaring() {
  const hitung = (f) => [...new Set(D.baris.flatMap(f).filter(Boolean))];
  const p = (id, ik, semua, daftar) => pilihHtml({ id, ikon: ik, label: t(semua), opsi: [["", t(semua)], ...daftar], nilai: S[id] });
  /* ikon unik per opsi (pemilik 8 Nov 2026: "kenapa iconnya sama semua") */
  const IK_JENIS = { uu: "palu", perppu: "peringatan", pp: "regulasi", perpres: "perisai", keppres: "bintang", inpres: "siaran", kepmen: "gedung", permen: "gedung", perda: "lokasi", lainnya: "daftar" };
  const IK_TOPIK = { angin: "tek:bayu", bioenergi: "tek:bioenergi", efisiensi: "tek:efisiensi", energi_baru_umum: "tek:elektrifikasi", energi_umum: "tek:jaringan", harga: "tek:pembiayaan", hidro: "tek:hidro", hidrogen: "tek:hidrogen", insentif: "tek:transisi-adil", jaringan: "tek:jaringan", karbon: "tek:karbon", nuklir: "tek:nuklir", panas_bumi: "tek:panas-bumi", penyimpanan: "tek:penyimpanan", kendaraan_listrik: "tek:elektrifikasi", perencanaan: "tek:kebijakan", perizinan: "tek:industri", surya: "tek:surya", tkdn: "tek:industri" };
  const jenis = hitung((r) => [r.jenis]).map((v) => [v, label("reg.jenis.", v), IK_JENIS[v] || "regulasi"]);
  const tahun = hitung((r) => [r.tahun]).sort((a, b) => b - a).map((v) => [String(v), String(v)]);
  const status = ["berlaku", "diubah", "dicabut"].map((v) => [v, label("reg.status.", v), { berlaku: "centang", diubah: "ubah", dicabut: "silang" }[v]]);
  const topik = hitung((r) => r.topik || []).map((v) => [v, label("reg.topik.", v), IK_TOPIK[v] || "topik"]).sort((a, b) => a[1].localeCompare(b[1]));
  const tingkat = ["nasional", "daerah"].map((v) => [v, label("reg.tingkat.", v), { nasional: "img:/img/penerbit/garuda.png", daerah: "peta" }[v]]);
  document.getElementById("saring").innerHTML = cariHtml({ id: "q", label: t("reg.cari") }) + p("jenis", "jenis", "reg.semua.jenis", jenis) + p("tahun", "tahun", "reg.semua.tahun", tahun) + p("status", "status", "reg.semua.status", status)
    + p("topik", "topik", "reg.semua.topik", topik) + p("tingkat", "tingkat", "reg.semua.tingkat", tingkat) + hapusHtml({ id: "hapus", label: t("jm.kosong.reset") });
  document.getElementById("q").value = S.q;
  document.getElementById("hapus").dataset.aksi = "reset";
  document.getElementById("hapus").hidden = !adaFilter();
  document.getElementById("tampil").innerHTML = ["daftar", "linimasa"].map((v) => `<button type="button" data-tampil="${v}" aria-pressed="${S.tampil === v}">${ikon(v === "daftar" ? "daftar2" : "linimasa", 18)}<span>${esc(t("reg.tampil." + v))}</span></button>`).join("");
}

const pilRegHtml = (r) => `<span class="jm-pil ${kelasStatus(r.status)}">${esc(label("reg.status.", r.status))}</span>`;
const strip = () => `<span class="jm-strip" title="${esc(t("jm.belum"))}">-</span>`;
function barisHtml(r, i) {
  const no = i + 1, top = no <= 3 && S.hal === 1;
  return `<tr><td class="jm-no" data-label="${esc(t("reg.col.no"))}"><span class="jm-rank${top ? " jm-rank-top" : ""}">${no}</span></td>
    <td class="jm-id-sel" data-label="${esc(t("reg.col.aturan"))}"><span class="jm-id"><span><button type="button" data-id="${esc(r.id)}"><b>${esc(namaRegulasi(r))}</b></button><small title="${esc(r.judul)}">${esc(r.judul)}</small></span></span></td>
    <td class="jm-tengah jm-reg-pen" data-label="${esc(t("reg.col.penerbit"))}">${r.instansi_penerbit ? penerbitHtml(r.instansi_penerbit) : strip()}</td>
    <td class="jm-num" data-label="${esc(t("reg.col.tanggal"))}">${r.tanggal_ditetapkan ? esc(tanggal(r.tanggal_ditetapkan)) : strip()}</td>
    <td class="jm-tengah" data-label="${esc(t("reg.col.status"))}">${pilRegHtml(r)}</td>
    <td class="jm-tengah jm-reg-dok" data-label="${esc(t("reg.col.dok"))}">${dokHtml(r)}</td></tr>`;
}

/* unduh naskah langsung (PDF resmi) + buka halaman sumber; pemilik 7 Nov 2026 */
const httpOk = (u) => /^https?:\/\//i.test(String(u || ""));
function dokHtml(r) {
  const pdf = httpOk(r.url_pdf) ? `<a class="jm-reg-ik" href="${esc(r.url_pdf)}" target="_blank" rel="noopener noreferrer" download title="${esc(t("reg.unduh"))}" aria-label="${esc(t("reg.unduh"))}: ${esc(namaRegulasi(r))}">${ikon("pdf", 18)}</a>` : "";
  const src = httpOk(r.url_sumber) ? `<a class="jm-reg-ik" href="${esc(r.url_sumber)}" target="_blank" rel="noopener noreferrer" title="${esc(t("reg.naskah"))}" aria-label="${esc(t("reg.naskah"))}: ${esc(namaRegulasi(r))}">${ikon("tautan", 18)}</a>` : "";
  return pdf || src ? `<span class="jm-reg-iks">${pdf}${src}</span>` : `<span class="jm-redup" title="${esc(t("reg.tanpa_dok"))}">-</span>`;
}

/* ekspor: semua baris yang lolos saringan dengan nilai mentah, bukan hanya halaman yang tampil */
let BARIS_EKSPOR = [];
const csvRegulasi = () => [[t("reg.col.no"), t("reg.col.aturan"), t("reg.col.judul"), t("reg.col.penerbit"), t("reg.col.tanggal"), t("reg.col.status"), "PDF", t("reg.naskah")],
  ...BARIS_EKSPOR.map((r, i) => [i + 1, namaRegulasi(r), r.judul, r.instansi_penerbit || "", r.tanggal_ditetapkan || "", label("reg.status.", r.status), r.url_pdf || "", r.url_sumber || ""])];
function gambarDaftar(rows) {
  const maks = Math.max(1, Math.ceil(rows.length / HAL));
  S.hal = Math.min(S.hal, maks);
  /* urut seluruh data sebelum dipotong halaman (pemilik: semua tabel bisa diurutkan) */
  const KUNCI = { aturan: (r) => namaRegulasi(r), penerbit: (r) => r.instansi_penerbit || "", tanggal: (r) => r.tanggal_ditetapkan || String(r.tahun || ""), status: (r) => r.status || "", dok: (r) => (r.url_pdf ? 2 : r.url_sumber ? 1 : 0) };
  if (S.uk && KUNCI[S.uk]) { const f = KUNCI[S.uk]; rows = rows.toSorted((a, b) => { const x = f(a), y = f(b); return (typeof x === "number" ? x - y : String(x).localeCompare(String(y), "id", { numeric: true })) * S.ua; }); }
  BARIS_EKSPOR = rows;
  const potong = rows.slice((S.hal - 1) * HAL, S.hal * HAL);
  const th = (k, kelas = "", uk = "") => uk ? `<th class="${kelas}" aria-sort="${S.uk === uk ? (S.ua > 0 ? "ascending" : "descending") : "none"}"><button type="button" class="jm-urut" data-uk="${uk}">${esc(t(k))}</button></th>` : `<th class="${kelas}">${esc(t(k))}</th>`;
  document.getElementById("isi").innerHTML = potong.length ? `<div class="jm-gulir"><table class="jm-tabel jm-tabel-tetap jm-reg-tabel" data-urut="tidak"><thead><tr>${th("reg.col.no", "jm-no")}${th("reg.col.aturan", "", "aturan")}${th("reg.col.penerbit", "", "penerbit")}${th("reg.col.tanggal", "", "tanggal")}${th("reg.col.status", "", "status")}${th("reg.col.dok", "", "dok")}</tr></thead><tbody>${potong.map((r, i) => barisHtml(r, (S.hal - 1) * HAL + i)).join("")}</tbody></table></div>` : kosongHtml("jm.kosong.cocok", { data: "reset", kunci: "jm.kosong.reset" });
  document.getElementById("hal").innerHTML = paginasiHtml({ hal: S.hal, total: rows.length, per: HAL, satuan: "jm.pag.u.regulasi" });
}

/** Linimasa: grafik per tahun (klik = lompat), lalu tiap tahun = bilah lengket yang bisa dilipat + baris padat; relasi mengubah/mencabut jadi chip di bawah judul. */
const MAKS_TAHUN = 8, TAHUN_GRAFIK = 15;
const warnaStatus = { berlaku: "ok", diubah: "warn", dicabut: "bad" };
function itemHtml(r, tersembunyi) {
  const nama = (id) => { const x = D.byId.get(id); return x ? namaRegulasi(x) : id; };
  const chip = (ik) => {
    const teks = `${ik.jenis === "mengubah" ? "\u21bb" : "\u2715"} ${t("reg.tl." + ik.jenis)} ${nama(ik.ke)}`;
    return D.byId.has(ik.ke) ? `<button type="button" class="jm-tl-chip jm-tl-${ik.jenis}" data-id="${esc(ik.ke)}">${esc(teks)}</button>` : `<span class="jm-tl-chip jm-tl-${ik.jenis}">${esc(teks)}</span>`;
  };
  const rel = (r.ikatan || []).filter((x) => x.jenis === "mengubah" || x.jenis === "mencabut").map(chip).join("");
  const [hr, bln] = r.tanggal_ditetapkan ? tanggal(r.tanggal_ditetapkan).split(" ") : [];
  return `<li class="jm-lm-item jm-lm-s-${esc(warnaStatus[r.status] || "ok")}" data-id="${esc(r.id)}"${tersembunyi ? " hidden" : ""}>
    <span class="jm-lm-tgl">${hr ? `<b>${esc(hr)}</b><small>${esc(bln || "")}</small>` : "-"}</span>
    <span class="jm-lm-jn jm-jn-${esc(r.jenis)}">${esc(singkatRegulasi(r))}</span><b class="jm-lm-no">${esc(r.tahun ? `${r.nomor}/${r.tahun}` : r.nomor)}</b>
    <span class="jm-lm-judul"><span class="jm-lm-j2" title="${esc(r.judul)}">${esc(r.judul)}</span>${rel ? `<span class="jm-tl-rel">${rel}</span>` : ""}</span>
    <span class="jm-lm-pen">${r.instansi_penerbit ? penerbitHtml(r.instansi_penerbit, 28) : "-"}</span>
    <span class="jm-lm-ting">${esc(label("reg.tingkat.", tingkatDari(r)))}</span><span class="jm-lm-sts">${pilRegHtml(r)}</span><span class="jm-lm-dok">${unduhRegHtml(r)}</span></li>`;
}
/* kolom bertumpuk Nasional (bawah) + Daerah (atas) per tahun. HTML, bukan SVG berskala:
   teks tetap ukuran token di layar lebar (pemilik 8 Nov 2026: "jelek banget", angka raksasa). */
function grafikTahun(per) {
  const ada = [...per.keys()].filter(Boolean), akhir = Math.max(...ada), n = TAHUN_GRAFIK;
  const ys = Array.from({ length: n }, (_, i) => akhir - n + 1 + i);
  const pecah = (y) => { const rs = per.get(y) || [], nas = rs.filter((r) => tingkatDari(r) === "nasional").length; return { tot: rs.length, nas, dae: rs.length - nas }; };
  const d = ys.map((y) => ({ y, ...pecah(y) })), mx = Math.max(1, ...d.map((x) => x.tot)), jumlah = d.reduce((u, x) => u + x.tot, 0);
  const puncak = d.filter((x) => x.tot === mx).map((x) => x.y), rata = jumlah / n;
  const L = (k) => esc(label("reg.tingkat.", k));
  const kol = d.map(({ y, tot, nas, dae }) => `<button type="button" class="jm-lg-k${String(y) === S.tahun ? " jm-lg-pilih" : ""}${tot === mx ? " jm-lg-puncak" : ""}" data-th="${y}" aria-label="${y}: ${tot} (${L("nasional")} ${nas}, ${L("daerah")} ${dae})">
      <span class="jm-lg-v">${tot ? esc(angka(tot)) : ""}</span>
      <span class="jm-lg-batang" data-h="${((tot / mx) * 100).toFixed(1)}">${dae ? `<i class="jm-lg-d" data-h="${((dae / tot) * 100).toFixed(1)}"></i>` : ""}${nas ? `<i class="jm-lg-n" data-h="${((nas / tot) * 100).toFixed(1)}"></i>` : ""}</span>
      <span class="jm-lg-y">${esc(String(y))}</span>
      <span class="jm-lg-tip" role="tooltip"><b>${y}</b><span><i class="jm-lg-n"></i>${L("nasional")} <b>${angka(nas)}</b></span><span><i class="jm-lg-d"></i>${L("daerah")} <b>${angka(dae)}</b></span></span></button>`).join("");
  const judul = t("reg.tl.grafik_j", { n: angka(jumlah), th: n, puncak: puncak.join(", "), mx: angka(mx) });
  return `<section class="jm-lg"><div class="jm-lg-kep"><div><p class="jm-lg-eb">${ikon("tahun", 16)}<span>${esc(t("reg.tl.grafik"))}</span></p><h3>${esc(judul)}</h3><p class="jm-lg-sub">${esc(t("reg.tl.grafik_s", { r: angka(Math.round(rata * 10) / 10) }))}</p></div>`
    + `<span class="jm-lg-leg"><span><i class="jm-lg-n"></i>${L("nasional")}</span><span><i class="jm-lg-d"></i>${L("daerah")}</span></span></div>`
    + `<div class="jm-lg-badan"><div class="jm-lg-rata" data-h="${((rata / mx) * 100).toFixed(1)}"><span>${esc(t("reg.tl.rata"))} ${esc(angka(Math.round(rata * 10) / 10))}</span></div><div class="jm-lg-kolom">${kol}</div></div></section>`;
}
/* tinggi batang lewat style properti (CSP style-src 'self' mengizinkan CSSOM) */
function pasangTinggi(akar) { for (const el of akar.querySelectorAll(".jm-lg [data-h]")) el.style.setProperty("--h", el.dataset.h + "%"); }
function gambarLinimasa(rows) {
  document.getElementById("hal").replaceChildren();
  const per = new Map();
  for (const r of rows) (per.get(r.tahun || 0) || per.set(r.tahun || 0, []).get(r.tahun || 0)).push(r);
  const tahun = [...per.keys()].sort((a, b) => b - a);
  if (!tahun.length) { document.getElementById("isi").innerHTML = kosongHtml("jm.kosong.cocok", { data: "reset", kunci: "jm.kosong.reset" }); return; }
  const chipN = (j, n) => (n ? `<span class="jm-tanda jm-tanda-${j}">${esc(t("reg.tl.n." + j, { n: angka(n) }))}</span>` : "");
  document.getElementById("isi").innerHTML = (tahun.some(Boolean) ? grafikTahun(per) : "") + `<div class="jm-lm">${tahun.map((y) => {
    const rs = per.get(y), ub = jml(rs, "mengubah"), cb = jml(rs, "mencabut");
    return `<section class="jm-lm-tahun" id="th-${y}" aria-label="${y || "-"}"><button type="button" class="jm-lm-th" data-lipat aria-expanded="true" aria-label="${esc(t("reg.tl.lipat"))} ${y || "-"}"><h3>${y || "-"}</h3><span class="jm-lm-pils">${chipN("terbit", rs.length)}${chipN("mengubah", ub)}${chipN("mencabut", cb)}</span>${ikon("panah-kanan", 18)}</button>
      <ol class="jm-lm-daftar">${rs.map((r, i) => itemHtml(r, i >= MAKS_TAHUN)).join("")}</ol>${navLokal({ total: rs.length, per: MAKS_TAHUN, satuan: "jm.pag.u.regulasi" })}</section>`;
  }).join("")}</div>`;
  pasangTinggi(document.getElementById("isi"));
}
const jml = (rs, j) => rs.reduce((n, r) => n + (r.ikatan || []).filter((x) => x.jenis === j).length, 0);

/* sorotan batang topik mengikuti saringan, dari mana pun diubah (grafik, pilihan, reset) */
const sorotTopik = () => { for (const b of document.querySelectorAll("#ex-topik button[data-id]")) b.setAttribute("aria-pressed", String(b.dataset.id === S.topik)); };
function gambarIsi() {
  sorotTopik();
  const rows = saring();
  document.getElementById("hapus") && (document.getElementById("hapus").hidden = !adaFilter());
  document.getElementById("hitung").textContent = t("reg.hitung", { n: angka(rows.length), total: angka(D.baris.length) });
  const ex = document.getElementById("ex-reg"), tl = S.tampil === "linimasa";
  ex.querySelector(".jm-ex-ey").lastChild.textContent = t("reg.ex.ey." + S.tampil);
  ex.querySelector(".jm-ex-j").innerHTML = hlHtml("reg.ex.j", angka(rows.length), { total: angka(D.baris.length) });
  ex.querySelector(".jm-ex-sub").textContent = t("reg.ex.sub." + S.tampil);
  ex.querySelectorAll("[data-jm-aksi=csv], [data-jm-aksi=xlsx]").forEach((b) => b.toggleAttribute("hidden", tl));
  (S.tampil === "linimasa" ? gambarLinimasa : gambarDaftar)(rows);
}

/* ---------- pelacak kebijakan: baru 90 hari, mengubah/mencabut, dalam pembahasan (tenggat: belum ada datanya, bagian tidak dibuat) ---------- */
const HARI = 90, MAKS_UBAH = 6, MAKS_LAMA = 3;
const potong = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const tglReg = (r) => r.tanggal_diundangkan || r.tanggal_ditetapkan || "";
const tglTeks = (r) => tanggal(tglReg(r)) || String(r.tahun || "");
/* ringkasan sumber kadang berkode KAPITAL dan huruf kecil semua: kode diganti nama baku, awal kalimat dikapitalkan, "pt" jadi PT */
const rapikan = (r) => {
  let s = String(r.ringkasan || r.judul || "").replace(/^[A-Z]{2,}[A-Z\- ]*\s+\d+\/\d+/, namaRegulasi(r)).replace(/\bpt\b/g, "PT");
  s = s.replace(/(^|[.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase());
  return potong(s, 220);
};
/* bagian pelacak = satu exhibit ber-id (jadi butir navigasi bawah); rel.js membaca data-rel-label/ikon */
function pkEx(id, ik, judul, sub, isi) {
  return exHtml({ id, ikon: ik, topik: t("reg.pk.ey"), judulHtml: esc(judul), subHtml: esc(sub), isiHtml: isi, kelas: "jm-rg-ex" });
}
const lencana = (r) => `<span class="jm-lm-jn jm-jn-${esc(r.jenis)}">${esc(singkatRegulasi(r))}</span>`;
/* satu sisi aturan: logo, nama, judul penuh dua baris, meta tanggal + lembaga, unduh */
function sisi(x, kelas) {
  const lemb = x.instansi_penerbit || "";
  return `<div class="jm-rg-sisi ${kelas}">${x.instansi_penerbit ? penerbitHtml(x.instansi_penerbit, 36).replace(/<span class="jm-pen-pendek">.*?<\/span>/, "") : ""}
    <div class="jm-rg-sisi-t"><button type="button" class="jm-rg-nm" data-id="${esc(x.id)}">${esc(namaRegulasi(x))}</button><span class="jm-rg-jd">${esc(x.judul || "")}</span>
    <span class="jm-rg-meta"><span class="jm-rg-chip">${ikon("kalender", 14)}${esc(tglTeks(x))}</span>${lemb ? `<span class="jm-rg-chip">${ikon("gedung", 14)}${esc(lemb)}</span>` : ""}</span></div>${unduhRegHtml(x)}</div>`;
}
function pkBaru() {
  const akhir = D.baris.reduce((m, r) => (tglReg(r) > m ? tglReg(r) : m), "");
  if (!akhir) return "";
  const batas = new Date(akhir + "T00:00:00Z"); batas.setUTCDate(batas.getUTCDate() - HARI);
  const mulai = batas.toISOString().slice(0, 10);
  const baru = D.baris.filter((r) => tglReg(r) > mulai).sort((a, b) => tglReg(b).localeCompare(tglReg(a)));
  const kartu = (r) => `<li class="jm-rg-baru" data-id="${esc(r.id)}"><div class="jm-rg-baru-a">${lencana(r)}<span class="jm-rg-chip">${ikon("kalender", 14)}${esc(tglTeks(r))}</span>${unduhRegHtml(r)}</div>
    <button type="button" class="jm-rg-nm" data-id="${esc(r.id)}">${esc(namaRegulasi(r))}</button><span class="jm-rg-jd">${esc(r.judul)}</span>
    ${r.instansi_penerbit ? `<span class="jm-rg-meta">${penerbitHtml(r.instansi_penerbit, 24)}</span>` : ""}</li>`;
  return pkEx("ex-baru", "tahun", t("reg.pk.baru"), t("reg.pk.baru.sub", { n: angka(HARI), tanggal: tanggal(akhir) }),
    baru.length ? `<ul class="jm-rg-baru-daftar jm-rg-k${[4, 3, 2].reduce((a, c) => ((c - (baru.length % c)) % c < (a - (baru.length % a)) % a ? c : a), 4)}">${baru.map(kartu).join("")}</ul>` : `<p class="jm-pk-kosong">${esc(t("reg.pk.baru.kosong"))}</p>`);
}
const HUB_IK = { mengubah: "ubah", mencabut: "silang" };
function pkUbah() {
  const rel = (r) => (r.ikatan || []).filter((x) => x.jenis === "mengubah" || x.jenis === "mencabut");
  const awal = D.baris.filter((r) => rel(r).length).sort((a, b) => (tglReg(b) || String(b.tahun)).localeCompare(tglReg(a) || String(a.tahun)));
  const lihat = new Set(), kel = [];
  for (const r of awal) for (const j of ["mencabut", "mengubah"]) {
    const lama = []; const nm = new Set();
    for (const x of rel(r).filter((y) => y.jenis === j)) { const o = D.byId.get(x.ke); if (!o || nm.has(namaRegulasi(o))) continue; nm.add(namaRegulasi(o)); lama.push(o); }
    const kunci = namaRegulasi(r) + "|" + j + "|" + [...nm].sort().join();
    if (!lama.length || lihat.has(kunci)) continue;
    lihat.add(kunci); kel.push({ r, j, lama });
  }
  const pilih = kel.slice(0, MAKS_UBAH);
  if (!pilih.length) return "";
  const baris = pilih.map(({ r, j, lama }) => `<li class="jm-rg-psg jm-rg-psg-${j}" data-r="${esc(r.id)}" data-k="${esc(lama[0].id)}" data-j="${j}">
    ${sisi(r, "jm-rg-baru-s")}
    <div class="jm-rg-hub"><span class="jm-rg-hub-p jm-tanda jm-tanda-${j}">${ikon(HUB_IK[j], 16)}${esc(t("reg.pk.hub." + j))}</span></div>
    ${lama.slice(0, MAKS_LAMA).map((o) => sisi(o, "jm-rg-lama")).join("")}
    <p class="jm-rg-ring">${esc(rapikan(r))}</p>
    <span class="jm-rg-lihat">${ikon("info", 16)}${esc(t("reg.pk.lihat"))}</span></li>`);
  return pkEx("ex-ubah", "ubah", t("reg.pk.ubah"), t("reg.pk.ubah.sub"), `<ul class="jm-rg-ubah">${baris.join("")}</ul>`);
}
const LANGKAH = ["usul", "prolegnas", "pembahasan", "pengesahan", "diundangkan"];
const IK_LANGKAH = { usul: "teks", prolegnas: "daftar", pembahasan: "presentasi", pengesahan: "lencana", diundangkan: "buku" };
function pkBahas(k) {
  const kartu = (e) => {
    const sekarang = LANGKAH.indexOf(e.tahap), s = e.sumber || {};
    const lgk = (e.langkah || LANGKAH).map((l, i) => `<li class="jm-rg-l${i < sekarang ? " jm-rg-l-lalu" : i === sekarang ? " jm-rg-l-kini" : ""}"${i === sekarang ? ' aria-current="step"' : ""}><span class="jm-rg-l-o">${ikon(i < sekarang ? "centang" : IK_LANGKAH[l] || "daftar", 18)}</span><span class="jm-rg-l-t">${esc(t("reg.pk.l." + l))}</span></li>`).join("");
    const src = urlAman(s.url) ? `<a class="jm-rg-chip" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${ikon("tautan", 14)}${esc(s.label)}</a>` : `<span class="jm-rg-chip">${ikon("tautan", 14)}${esc(s.label)}</span>`;
    return `<li class="jm-rg-bh"><div class="jm-rg-bh-a"><span class="jm-rg-ruu">${esc(e.jenis === "perpres" ? tt("atr.rancangan.perpres") : t("reg.pk.ruu"))}</span><b>${esc(e.nama)}</b></div>
      <ol class="jm-rg-langkah" aria-label="${esc(t("reg.pk.tahap"))}">${lgk}</ol>
      <div class="jm-rg-meta">${src}<span class="jm-rg-chip">${ikon("kalender", 14)}${esc(tanggal(e.tanggal))}</span>${s.diverifikasi_ke_dpr === false ? `<span class="jm-rg-chip jm-rg-chip-warn">${ikon("peringatan", 14)}${esc(t("reg.ruu.belum"))}</span>` : ""}
      ${e.jenis === "perpres" ? "" : `<a class="jm-tbl jm-tbl-kecil jm-rg-ikut" href="#konsultasi">${ikon("palu", 16)}<span>${esc(t("reg.pk.ikut"))}</span></a>`}</div></li>`;
  };
  return k.length ? pkEx("ex-bahas", "kajian", t("reg.pk.bahas"), t("reg.pk.bahas.sub"), `<ul class="jm-rg-bahas">${k.map(kartu).join("")}</ul>`) : "";
}
/* aturan dasar yang lebih tua dari "aturan baru" tetapi masih menentukan (pilihan tetap; yang sudah dicabut otomatis hilang) */
const KUNCI_ATURAN = ["uu-30-2007", "uu-30-2009", "uu-21-2014", "perpres-112-2022", "permen-esdm-2-2024"];
function pkKunci() {
  const baris = KUNCI_ATURAN.map((id) => D.byId.get(id)).filter((r) => r && r.status !== "dicabut")
    .map((r) => `<li class="jm-hub-b"><span class="jm-hub-isi"><button type="button" data-id="${esc(r.id)}">${esc(namaRegulasi(r))}</button><small class="jm-hub-jd">${esc(judulHuruf(r.judul))}</small></span>${pilRegHtml(r)}</li>`);
  return baris.length ? pkEx("ex-kunci", "regulasi", tt("atr.kunci.judul"), tt("atr.kunci.sub"), `<ol class="jm-hub">${baris.join("")}</ol>`) : "";
}
async function gambarRuu() {
  const el = document.getElementById("ruu");
  let k = [];
  try { k = (await muat("kebijakan_proses")).baris; } catch (e) { /* bagian pembahasan diam bila berkas gagal */ }
  el.innerHTML = pkBaru() + pkUbah() + pkKunci() + pkBahas(k);
  const rel = { "ex-baru": ["reg.rel.baru", "tahun"], "ex-ubah": ["reg.pk.ubah", "ubah"], "ex-bahas": ["reg.pk.bahas", "kajian"] };
  for (const [id, [kunci, ik]] of Object.entries(rel)) { const s = document.getElementById(id); if (s) { s.dataset.relLabel = t(kunci); s.dataset.relIkon = ik; } }
  const sk = document.getElementById("ex-kunci"); if (sk) { sk.dataset.relLabel = tt("atr.kunci.judul"); sk.dataset.relIkon = "regulasi"; }
}

/* ---------- pop-up pasangan: ringkasan kedua aturan + apa yang diubah/dicabut + unduh ---------- */
function kartuReg(x, judulKunci) {
  const unduh = urlAman(x.url_pdf) ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(x.url_pdf)}" target="_blank" rel="noopener noreferrer" download>${ikon("pdf", 16)}<span>${esc(t("reg.unduh"))}</span></a>` : "";
  const naskah = urlAman(x.url_sumber) ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(x.url_sumber)}" target="_blank" rel="noopener noreferrer">${ikon("tautan", 16)}<span>${esc(t("reg.naskah"))}</span></a>` : "";
  return `<article class="jm-rg-k"><p class="jm-rg-ey">${esc(t(judulKunci))}</p><div class="jm-rg-kep">${x.instansi_penerbit ? penerbitHtml(x.instansi_penerbit, 40) : ""}<div><b class="jm-rg-kode">${esc(namaRegulasi(x))}</b><small>${esc(tanggal(x.tanggal_ditetapkan) || String(x.tahun || ""))}</small></div></div>
    <h3>${esc(x.judul)}</h3><p class="jm-baris-meta">${pilRegHtml(x)}</p><p class="jm-rg-ring">${esc(x.ringkasan || "-")}</p><div class="jm-rg-aksi">${unduh}${naskah}<button type="button" class="jm-tbl jm-tbl-kecil" data-id="${esc(x.id)}">${esc(t("reg.pop.detail"))}</button></div></article>`;
}
function pasangHtml(a, b, jenis) {
  return `<div class="jm-lembar-isi"><div class="jm-lembar-kepala"><div><p class="jm-baris-no">${esc(t("reg.pop.judul"))}</p><h2 id="pasang-j">${esc(t("reg.pop.ket." + jenis, { a: namaRegulasi(a), b: namaRegulasi(b) }))}</h2></div>
    <button type="button" class="iconbtn" data-aksi="tutup" aria-label="${esc(t("jm.tutup"))}">${ikon("tutup", 22)}</button></div>
    <div class="jm-rg-dua">${kartuReg(a, "reg.pop.a." + jenis)}<span class="jm-rg-tengah jm-tanda jm-tanda-${esc(jenis)}">${ikon("panah-kanan", 18)}${esc(t("reg.pk.kata." + jenis))}</span>${kartuReg(b, "reg.pop.b." + jenis)}</div>
    <section class="jm-rg-apa"><h3>${esc(t("reg.pop.apa." + jenis))}</h3><p>${esc(t("reg.pop.ket." + jenis, { a: namaRegulasi(a), b: namaRegulasi(b) }))} ${esc(t("reg.pop.rujuk"))}</p><p>${esc(potong(a.ringkasan || a.judul || "", 400))}</p></section></div>`;
}
function bukaPasang(ra, rk, j) {
  const a = D.byId.get(ra), b = D.byId.get(rk), dlg = document.getElementById("pasang");
  if (!a || !b) return;
  dlg.innerHTML = pasangHtml(a, b, j);
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}

/* ---------- lembar profil ---------- */
function terkait(r) {
  const proyek = D.proyek.filter((p) => (p.regulasi_ids || []).includes(r.id) || (r.proyek_ids || []).includes(p.id));
  const program = D.program.filter((g) => (g.regulasi_ids || []).includes(r.id) || (r.program_ids || []).includes(g.id));
  return { proyek, program };
}
function silsilahHtml(r) {
  const g = silsilah(r.id, D.byId);
  if (!g.length) return "";
  const nama = (ids) => ids.map((i) => namaRegulasi(D.byId.get(i))).join(", ");
  const judul = tt("atr.sil.judul", { n: angka(g.length), a: g[0].r.tahun, b: g.at(-1).r.tahun, k: angka(g.filter((x) => x.r.status !== "dicabut").length) });
  const butirHtml = ({ r: x, mengubah, mencabut }) => `<li class="hk-garis-b${x.id === r.id ? " hk-garis-ini" : ""}" data-j="${x.status === "dicabut" ? "mencabut" : x.status === "diubah" ? "mengubah" : "terbit"}"><span class="hk-garis-ik">${ikon(x.status === "dicabut" ? "blokir" : x.status === "diubah" ? "ubah" : "centang", 16)}</span><time>${esc(tanggal(x.tanggal_ditetapkan) || String(x.tahun || ""))}</time>
    <span class="hk-garis-isi"><button type="button" data-id="${esc(x.id)}" title="${esc(x.judul)}">${esc(namaRegulasi(x))}</button>${x.id === r.id ? `<b>${esc(tt("atr.sil.ini"))}</b>` : ""}<small>${esc([mengubah.length ? tt("atr.sil.mengubah", { x: nama(mengubah) }) : "", mencabut.length ? tt("atr.sil.mencabut", { x: nama(mencabut) }) : ""].filter(Boolean).join("; "))}</small></span>${pilRegHtml(x)}</li>`;
  return `<section><h3>${ikon("linimasa", 18)}${esc(tt("atr.sil.topik"))}</h3><p><b>${esc(judul)}</b></p><p class="jm-bantu">${esc(tt("atr.sil.sub"))}</p><ol class="hk-garis">${g.map((x) => butirHtml(x)).join("")}</ol></section>`;
}
const posisiTerkait = (id) => (D.posisi || []).filter((p) => p.posisi_meti?.length && (p.dasar_hukum || []).some((d) => d.reg_id === id)).map((p) => ({ nama: p.nama, posisi: p.posisi_meti }));
function profilHtml(r) {
  const { proyek, program } = terkait(r);
  const lain = (n) => (n > 8 ? ` <small>${esc(t("reg.lainnya", { n: angka(n - 8) }))}</small>` : "");
  const sat = (p) => esc(`${p.nama}${p.lokasi?.provinsi ? ", " + p.lokasi.provinsi : ""}`);
  const pen = penerbitDari(r), judul = judulHuruf(r.judul);
  const dd = (k, v) => `<dt>${esc(t(k))}</dt><dd>${v}</dd>`;
  const tbl = (href, ik, kunci, unduh) => (urlAman(href) ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(href)}" target="_blank" rel="noopener noreferrer"${unduh ? " download" : ""}>${ikon(ik, 16)}<span>${esc(t(kunci))}</span></a>` : "");
  /* hubungan: mengubah/mencabut + diubah/dicabut oleh, satu linimasa menurut tanggal */
  const hub = [...(r.ikatan || []).map((x) => ({ id: x.ke, jenis: x.jenis, pasif: false })), ...(r.diikat_oleh || []).map((x) => ({ id: x.dari, jenis: x.jenis, pasif: true }))]
    .map((x) => ({ ...x, r: D.byId.get(x.id) })).sort((a, b) => String(a.r?.tanggal_ditetapkan || a.r?.tahun || "").localeCompare(String(b.r?.tanggal_ditetapkan || b.r?.tahun || "")));
  const butirHub = (x) => `<li class="jm-hub-b"><span class="jm-tanda jm-tanda-${esc(x.jenis)}">${esc(t((x.pasif ? "reg.tp." : "reg.tl.") + x.jenis))}</span>
    <span class="jm-hub-isi">${x.r ? `<button type="button" data-id="${esc(x.id)}">${esc(namaRegulasi(x.r))}</button><small class="jm-hub-jd" title="${esc(x.r.judul)}">${esc(judulHuruf(x.r.judul))}</small>` : `<span>${esc(x.id)}</span>`}</span>
    ${x.r ? `<small class="jm-hub-tgl">${esc(tanggal(x.r.tanggal_ditetapkan) || String(x.r.tahun || ""))}</small>${unduhRegHtml(x.r)}` : ""}</li>`;
  return `<div class="jm-lembar-isi"><div class="jm-rgh">
    <div class="jm-rgh-pen">${pen ? penerbitHtml(pen, 48).replace(/<span class="jm-pen-pendek">.*?<\/span>/, "") : ""}</div>
    <div class="jm-rgh-isi"><p class="jm-baris-no">${esc(namaRegulasi(r))}</p><h2 id="lembar-j" title="${esc(r.judul)}">${esc(judul)}</h2>
      <div class="jm-baris-meta">${pilRegHtml(r)}<span class="jm-pil">${ikon("tingkat", 14)}${esc(label("reg.tingkat.", tingkatDari(r)))}</span>${r.tanggal_ditetapkan ? `<span class="jm-pil">${ikon("kalender", 14)}${esc(tanggal(r.tanggal_ditetapkan))}</span>` : ""}</div></div>
    <div class="jm-rgh-aksi">${tbl(r.url_pdf, "pdf", "reg.unduh", true)}${tbl(r.url_sumber, "tautan", "reg.naskah")}${bagikanHtml({ url: "/regulasi?id=" + r.id, judul: namaRegulasi(r) + ": " + judul })}${tombolKoreksi({ entitas: "regulasi", id: r.id, nama: namaRegulasi(r) })}<a class="jm-tbl jm-tbl-kecil" href="/isi-data?jenis=regulasi&amp;ubah=${esc(encodeURIComponent(r.id))}">${ikon("tabel", 16)}<span data-i18n="is.betulkan">${esc(t("is.betulkan"))}</span></a> ${tombolIkuti({ jenis: "regulasi", id: r.id, nama: namaRegulasi(r) })}
      <button type="button" class="iconbtn" data-aksi="tutup" aria-label="${esc(t("jm.tutup"))}">${ikon("tutup", 22)}</button></div></div>
    <div class="jm-rgb"><div class="jm-rgb-kiri">
      <section><h3>${ikon("daftar", 18)}${esc(t("reg.f.ringkasan"))} ${/^\S+ \d+\/\d+ mengatur /.test(r.ringkasan || "") ? `<span class="jm-pil jm-pil-est">${esc(t("reg.otomatis"))}</span>` : ""}</h3><p>${esc(r.ringkasan || "-")}</p></section>
      ${r.posisi_meti ? `<section class="jm-posisi"><h3>${ikon("insight", 18)}${esc(t("reg.f.posisi"))}</h3><p>${esc(r.posisi_meti)}</p></section>` : ""}
      ${hub.length ? `<section><h3>${ikon("linimasa", 18)}${esc(t("reg.hub"))}<b class="jm-hub-n">${hub.length}</b></h3><ol class="jm-hub">${hub.map(butirHub).join("")}</ol></section>` : ""}
      ${silsilahHtml(r)}
      ${posisiTerkait(r.id).length ? `<section class="jm-posisi"><h3>${ikon("insight", 18)}${esc(tt("atr.posisi.judul"))}</h3><p class="jm-bantu">${esc(tt("atr.posisi.sub"))}</p>${posisiProgramHtml(posisiTerkait(r.id))}</section>` : ""}
      ${proyek.length || program.length ? `<section><h3>${ikon("proyek", 18)}${esc(t("reg.terkait"))}</h3><ul class="jm-rantai">${program.map((g) => `<li><span class="jm-pil">${esc(t("reg.program"))}</span>${esc(g.nama)}</li>`).join("")}${proyek.slice(0, 8).map((p) => `<li><span class="jm-pil">${esc(t("reg.proyek"))}</span>${sat(p)}</li>`).join("")}</ul>${lain(proyek.length)}</section>` : ""}
      <p class="jm-rg-diambil">${ikon("kalender", 14)} ${esc(t("reg.diambil", { tanggal: tanggal(r.tanggal_ambil) }))}</p></div>
    <aside class="jm-rgb-kanan"><section class="jm-fakta"><h3>${ikon("info", 18)}${esc(t("reg.fakta"))}</h3><dl class="jm-dl">${dd("reg.f.jenis", esc(label("reg.jenis.", r.jenis)))}${dd("reg.f.penerbit", pen ? penerbitHtml(pen, 28) : `<span class="jm-redup" title="${esc(t("reg.penerbit.kosong"))}">-</span>`)}${dd("reg.f.ditetapkan", esc(tanggal(r.tanggal_ditetapkan) || "-"))}${r.tanggal_diundangkan ? dd("reg.f.diundangkan", esc(tanggal(r.tanggal_diundangkan))) : ""}${(r.topik || []).length ? dd("reg.f.topik", (r.topik || []).map((x) => `<span class="jm-pil">${ikon("topik", 14)}${esc(label("reg.topik.", x))}</span>`).join(" ")) : ""}</dl></section></aside></div></div>`;
}
function bukaProfil(id) {
  const r = D.byId.get(id), dlg = document.getElementById("lembar");
  if (!r) return;
  if (!D.posisi) muat("program_analisis").then((d) => { D.posisi = d.baris; if (dlg.open && new URLSearchParams(location.search).get("id") === id) { dlg.innerHTML = profilHtml(r); pasangIkuti(dlg); catatanDikoreksi("regulasi", id, dlg.querySelector(".jm-rgb-kiri")); terkaitHtml("regulasi", id).then((h) => dlg.querySelector(".jm-rgb-kanan")?.insertAdjacentHTML("beforeend", h || "")); isiAnggota(id); } }, () => {});
  dlg.innerHTML = profilHtml(r);
  pasangIkuti(dlg);
  catatanDikoreksi("regulasi", id, dlg.querySelector(".jm-rgb-kiri"));
  terkaitHtml("regulasi", id).then((h) => { const a = dlg.querySelector(".jm-rgb-kanan"); if (h && a && dlg.open && !a.querySelector("#terkait")) a.insertAdjacentHTML("beforeend", h); });
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  tulisUrl(id);
  isiAnggota(id);
}
/* lapis anggota/pengurus: posisi_meti (sudah ditangani bila ada di data) dan sumber_posisi; tamu: diam */
const LAPIS_RG = lapisAnggota("regulasi");
async function isiAnggota(id) {
  const x = (await LAPIS_RG)?.get(id), dlg = document.getElementById("lembar");
  if (!x || !dlg.open || dlg.querySelector("#rgAnggota")) return;
  const isi = anggotaDl([["reg.f.posisi", typeof x.posisi_meti === "string" ? x.posisi_meti : ""], ["reg.ang.sumber", x.sumber_posisi]], esc);
  if (isi) dlg.querySelector(".jm-lembar-isi")?.insertAdjacentHTML("beforeend", `<section id="rgAnggota"><h3>${esc(t("reg.ang.judul"))}</h3>${isi}</section>`);
}

/* ---------- mulai ---------- */
async function muatData() {
  const isi = document.getElementById("isi");
  isi.innerHTML = hantuHtml(6);
  try {
    const [reg, proyek, program] = await Promise.all([muat("regulasi"), muat("proyek"), muat("program"), muatTeks("aturan")]);
    D = { baris: reg.baris, byId: new Map(reg.baris.map((r) => [r.id, r])), proyek: proyek.baris, program: program.baris, diambil: reg.baris.reduce((m, r) => (r.tanggal_ambil > m ? r.tanggal_ambil : m), reg.dibangun_pada || "") };
    for (const r of D.baris) r._cari = norm(`${r.judul} ${namaRegulasi(r)} ${r.jenis} ${r.nomor} tahun ${r.tahun}`);
    return true;
  } catch (e) { isi.innerHTML = galatHtml("layanan"); return false; }
}
function gambarKepala() {
  const n = (s) => D.baris.filter((r) => r.status === s).length;
  khUbin("khUbin", [{ ikon: "regulasi", nilai: angka(D.baris.length), label: t("reg.n.total") }, { ikon: "centang", nilai: angka(n("berlaku")), label: label("reg.status.", "berlaku") }, { ikon: "ubah", nilai: angka(n("diubah")), label: label("reg.status.", "diubah") }, { ikon: "blokir", nilai: angka(n("dicabut")), label: label("reg.status.", "dicabut") }]);
}
/* ---------- grafik basis regulasi (seluruh data, tidak ikut saringan); klik mengisi saringan daftar ---------- */
const SEMPIT = matchMedia("(max-width:639px)");
const exG = (id, ik, kunci, judul, isi, tgl, url) => exHtml({ id, ikon: ik, topik: t(kunci), judulHtml: esc(judul), subHtml: esc(t(kunci + ".sub")), aksiHtml: sumberHtml(url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t("rgk.sumber", { tanggal: tanggal(tgl) }))}</a>` : esc(t("rgk.sumber", { tanggal: tanggal(tgl) }))), isiHtml: isi });
const catat = (teks) => `<p class="jm-bantu">${esc(teks)}</p>`;
const namaTopik = (k) => label("reg.topik.", k);
const STATUS_G = [["berlaku", "jm-an-c1"], ["diubah", "jm-an-c2"], ["dicabut", "jm-an-c3"], ["lain", "jm-an-c4"]];

function grafikTopik() {
  const d = topikStatus(D.baris), ganda = D.baris.filter((r) => (r.topik || []).length > 1).length, p = d[0];
  if (!p) return "";
  const namaSt = (k) => (k === "lain" ? t("rgk.lain") : label("reg.status.", k));
  const pakai = STATUS_G.filter(([k]) => d.some((x) => x[k]));
  const bar = batangHtml(d.map((x) => ({ id: x.topik, label: namaTopik(x.topik), pilih: S.topik === x.topik, bagian: pakai.map(([k, kelas]) => ({ nilai: x[k], kelas })), teks: angka(x.total) })), { label: t("rgk.topik"), aksi: true });
  const leg = `<p class="jm-an-legenda">${pakai.map(([k, kelas]) => `<span class="jm-lg-leg"><i class="${esc(kelas)}"></i>${esc(namaSt(k))}</span>`).join("")}</p>`;
  return exG("ex-topik", "topik", "rgk.topik", t("rgk.topik.judul", { topik: namaTopik(p.topik), n: angka(p.total), b: angka(p.berlaku) }),
    leg + bar + catat(t("rgk.topik.catatan", { g: angka(ganda), n: angka(D.baris.filter((r) => (r.topik || []).length).length), m: angka(D.baris.length) })), D.diambil, "https://peraturan.bpk.go.id/");
}

function grafikPanas() {
  const d = topikTahun(D.baris);
  if (!d.baris.length) return "";
  const dari = SEMPIT.matches ? Math.max(0, d.tahun.length - 5) : 0, th = d.tahun.slice(dari), jalan = Number(String(D.diambil).slice(0, 4));
  const mx = Math.max(1, ...d.baris.flatMap((b) => b.sel.slice(dari)));
  let puncak = { n: 0 };
  d.baris.forEach((b) => b.sel.forEach((n, i) => { if (n > puncak.n) puncak = { n, topik: b.topik, th: d.tahun[i] }; }));
  const selHtml = (b, n, y) => `<td class="jm-tengah" data-c="${Math.round((n / mx) * 55)}">${n ? `<button type="button" data-t="${esc(b.topik)}" data-y="${Number(y)}" aria-label="${esc(t("rgk.panas.sel", { topik: namaTopik(b.topik), th: y, n }))}" title="${esc(t("rgk.panas.sel", { topik: namaTopik(b.topik), th: y, n }))}">${angka(n)}</button>` : "-"}</td>`;
  const tabel = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak" aria-label="${esc(t("rgk.panas"))}"><thead><tr><th scope="col" data-urut="tidak">${esc(t("rgk.panas.kol"))}</th>${th.map((y) => `<th scope="col" data-urut="tidak">${Number(y)}${y === jalan ? "*" : ""}</th>`).join("")}</tr></thead><tbody>${d.baris.map((b) => `<tr><td>${esc(namaTopik(b.topik))}</td>${th.map((y, i) => selHtml(b, b.sel[dari + i], y)).join("")}</tr>`).join("")}</tbody></table></div>`;
  return exG("ex-panas", "tahun", "rgk.panas", t("rgk.panas.judul", { topik: namaTopik(puncak.topik), th: puncak.th, n: angka(puncak.n) }),
    tabel + catat(t("rgk.panas.catatan", { k: angka(d.baris.length), dari: th[0], jalan, tanggal: tanggal(D.diambil) })), D.diambil, "https://peraturan.bpk.go.id/");
}

/* warna sel dan kerapatan lewat CSSOM (CSP tanpa atribut style); campuran <= 55% supaya angka terbaca di terang dan gelap */
function warnaiPanas(akar) {
  for (const td of akar.querySelectorAll("#ex-panas :is(td,th)")) td.style.padding = "4px";
  for (const td of akar.querySelectorAll("#ex-panas td[data-c]")) if (+td.dataset.c) td.style.background = `color-mix(in srgb,var(--accent) ${td.dataset.c}%,var(--card))`;
  for (const b of akar.querySelectorAll("#ex-panas button")) Object.assign(b.style, { display: "block", width: "100%", minHeight: "44px", textAlign: "center", color: "var(--ink)" });
}

let W = null, perdaTampak = false;
async function gambarPerda() {
  const el = document.getElementById("g-perda");
  if (!el || !perdaTampak) return;
  try { W ??= await muatBerkas("wilayah.json"); } catch { el.innerHTML = galatHtml("jaringan"); return; }
  const d = perdaProvinsi(W.baris), ada = d.filter((x) => x.n), total = d.reduce((s, x) => s + x.n, 0);
  if (!ada.length) return;
  const bar = batangHtml(d.map((x) => ({ id: x.kode, label: x.nama, labelHtml: `<a href="/wilayah/${encodeURIComponent(x.kode)}">${esc(x.nama)}</a>`, bagian: [{ nilai: x.n, kelas: "jm-an-c1" }], teks: x.n ? angka(x.n) : t("rgk.perda.nol") })), { label: t("rgk.perda"), sumbu: sumbuCacah(ada[0].n) });
  el.innerHTML = exG("ex-perda", "peta", "rgk.perda", t("rgk.perda.judul", { n: angka(ada.length), m: angka(d.length), nama: ada[0].nama, v: angka(ada[0].n) }),
    bar + catat(t("rgk.perda.catatan", { n: angka(total), m: angka(D.baris.filter((r) => r.jenis === "perda").length) })), W.dibangun_pada, "https://peraturan.bpk.go.id/");
  pasangBar(el);
}

function gambarGrafik() {
  const el = document.getElementById("grafik-reg");
  el.innerHTML = `<div id="g-perda"></div>${grafikTopik()}${grafikPanas()}`;
  pasangBar(el); warnaiPanas(el);
  for (const li of el.querySelectorAll("#ex-topik .jm-bar-x")) {
    const x = topikStatus(D.baris).find((y) => y.topik === li.firstElementChild.dataset.id);
    li.title = `${namaTopik(x.topik)}: ${STATUS_G.filter(([k]) => x[k]).map(([k]) => `${k === "lain" ? t("rgk.lain") : label("reg.status.", k)} ${angka(x[k])}`).join(", ")}`;
  }
  if (perdaTampak) gambarPerda();
  else new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); perdaTampak = true; gambarPerda(); } }, { rootMargin: "400px" }).observe(document.getElementById("g-perda"));
}

/* klik grafik: saringan diganti seluruhnya supaya jumlah daftar sama dengan angka yang diklik */
function klikGrafik(e) {
  if (e.target.closest("#g-perda [data-aksi=ulang]")) { gambarPerda(); return; }
  const sel = e.target.closest("button[data-y]"), bar = e.target.closest("#ex-topik button[data-id]");
  if (!sel && !bar) return;
  Object.assign(S, { q: "", jenis: "", status: "", tingkat: "", hal: 1, topik: sel ? sel.dataset.t : bar.dataset.id, tahun: sel ? sel.dataset.y : "" });
  sorotTopik();
  gambarSaring();
  nanti(() => { tulisUrl(""); gambarIsi(); document.getElementById("ex-reg").scrollIntoView({ block: "start" }); });
}

function gambarSemua() {
  gambarKepala();
  gambarSaring(); gambarIsi(); gambarRuu(); gambarGrafik();
  document.getElementById("ex-reg").addEventListener("jm:csv", (e) => { if (S.tampil === "daftar") e.detail.baris = csvRegulasi(); });
  document.querySelector("#ex-reg .jm-ex-aksi").innerHTML = aksiHtml({ csv: true }) + sumberHtml(esc(t("reg.sumber", { tanggal: tanggal(D.diambil) })));
}

async function main() {
  await mulaiHalaman();
  ringkasPonsel({ buka: "#ex-reg", per: 5, daftar: ".jm-rg-baru-daftar,.jm-rg-ubah" });
  pasangProdukTerkait("produkReg", { halaman: "regulasi" });
  /* tiga tab: Daftar (isi halaman ini), Diskusi (konsultasi.js) dan Pustaka hukum (hukum_isi.js), dua terakhir dimuat malas */
  /* panel Kewenangan (F65-110) dibuat di sini supaya tabnya punya wadah; isinya dimuat malas */
  if (!document.getElementById("panelKewenangan")) document.getElementById("panelHukum").insertAdjacentHTML("afterend", '<div id="panelKewenangan" hidden></div><div id="panelKewajiban" hidden></div><div id="panelRuu" hidden></div>');
  tabHalaman("tabHal", { label: "reg.tab", tab: [
    { k: "daftar", ikon: "daftar2", teks: "reg.tab.daftar", panel: "panelDaftar", muat: async () => {} },
    { k: "konsultasi", ikon: "palu", teks: "reg.tab.konsultasi", panel: "panelKonsultasi", muat: () => import("/konsultasi.js") },
    { k: "hukum", ikon: "buku", teks: "reg.tab.hukum", panel: "panelHukum", cocok: (h) => /^#(hukum|hdokumen|hd=|htanya|hrelasi|hbanding|hbd=)/.test(h), muat: () => import("/hukum_isi.js") },
    { k: "kewenangan", ikon: "bendera", teks: "kw.tab", panel: "panelKewenangan", muat: () => import("/regulasi_kewenangan.js") },
    { k: "kewajiban", ikon: "centang", teks: "rw.tab.wajib", panel: "panelKewajiban", muat: () => import("/regulasi_wajib.js") },
    { k: "ruu", ikon: "palu", teks: "rw.tab.ruu", panel: "panelRuu", muat: () => import("/regulasi_wajib.js") },
  ] });
  document.getElementById("daftar-reg").innerHTML = exHtml({ id: "ex-reg", ikon: "regulasi", topik: t("reg.ex.ey.daftar"), judulHtml: "", subHtml: " ", aksiHtml: " ",
    isiHtml: `<div class="rg-alat"><div class="jm-saring" id="saring"></div><div class="jm-alih" role="group" aria-label="${esc(t("reg.tampil.grup"))}" id="tampil"></div></div><p class="jm-hitung sr" id="hitung" role="status"></p><div id="isi"></div><div class="jm-hal" id="hal"></div>` });
  const exr = document.getElementById("ex-reg"); exr.dataset.relLabel = t("reg.rel.daftar"); exr.dataset.relIkon = "daftar2";
  const idAwal = bacaUrl();
  const mulai = async () => { if (await muatData()) { gambarSemua(); if (idAwal && D.byId.has(idAwal)) bukaProfil(idAwal); } };
  await mulai();
  if (!D) { document.getElementById("isi").addEventListener("click", (e) => e.target.closest("[data-aksi=ulang]") && mulai()); return; }
  const baru = document.createElement("div"); document.getElementById("daftar-reg").before(baru); pasangTerbitan(baru, { judul: "kbl.reg.j", saring: belumAda(D.baris) });

  const tunda = () => nanti(() => { tulisUrl(new URLSearchParams(location.search).get("id")); gambarIsi(); });
  const cariTunda = debounce(() => { S.hal = 1; tunda(); });
  document.getElementById("saring").addEventListener("input", (e) => { if (e.target.id === "q") { S.q = e.target.value; cariTunda(); } });
  document.getElementById("saring").addEventListener("change", (e) => { const k = e.target.id; if (k in S && k !== "q") { S[k] = e.target.value; S.hal = 1; tunda(); } });
  document.getElementById("saring").addEventListener("click", (e) => {
    if (!e.target.closest("[data-aksi=reset]")) return;
    Object.assign(S, { q: "", jenis: "", tahun: "", status: "", topik: "", tingkat: "", hal: 1 });
    for (const el of document.querySelectorAll("#saring select")) el.value = "";
    document.getElementById("q").value = ""; tunda();
  });
  document.getElementById("tampil").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tampil]"); if (!b) return;
    S.tampil = b.dataset.tampil; S.hal = 1;
    for (const x of document.querySelectorAll("#tampil button")) x.setAttribute("aria-pressed", String(x === b)); // chrome urgent
    tunda();
  });
  document.getElementById("grafik-reg").addEventListener("click", klikGrafik);
  SEMPIT.addEventListener("change", () => nanti(gambarGrafik));
  pasangLokal(document.getElementById("isi"), (w) => w.previousElementSibling.children);
  const bukaDari = (e) => { if (e.target.closest("a")) return; const b = e.target.closest("[data-id]"); if (b) bukaProfil(b.dataset.id); };
  document.getElementById("isi").addEventListener("keydown", (e) => { const k = e.target.closest?.("[data-th]"); if (k && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); k.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
  document.getElementById("isi").addEventListener("click", (e) => {
    const ub = e.target.closest("button[data-uk]"); if (ub) { const k = ub.dataset.uk; S.ua = S.uk === k ? -S.ua : 1; S.uk = k; S.hal = 1; tunda(); return; }
    const lp = e.target.closest("[data-lipat]"); if (lp) { const buka = lp.getAttribute("aria-expanded") !== "true", sc = lp.closest(".jm-lm-tahun"); lp.setAttribute("aria-expanded", String(buka)); sc.classList.toggle("jm-lm-tutup", !buka); return; }
    const gk = e.target.closest("[data-th]"); if (gk) { const sc = document.getElementById("th-" + gk.dataset.th); if (sc) { sc.classList.remove("jm-lm-tutup"); sc.querySelector("[data-lipat]").setAttribute("aria-expanded", "true"); sc.scrollIntoView({ block: "start", behavior: "smooth" }); } return; }
    bukaDari(e); if (e.target.closest("[data-aksi=reset]")) document.querySelector("#saring [data-aksi=reset]").click(); });
  document.getElementById("hal").addEventListener("click", (e) => {
    const b = e.target.closest("[data-hal]"); if (!b) return;
    if (b.disabled) return; S.hal = +b.dataset.hal; sorotHalaman(b, S.hal); tunda(); nanti(() => document.getElementById("saring").scrollIntoView({ block: "start" }));
  });
  document.getElementById("ruu").addEventListener("click", (e) => {
    const ps = e.target.closest(".jm-rg-psg");
    if (ps && !e.target.closest("a, button[data-id]")) { bukaPasang(ps.dataset.r, e.target.closest(".jm-rg-lama")?.dataset.k || ps.dataset.k, ps.dataset.j); return; }
    bukaDari(e);
  });
  const dp = document.createElement("dialog");
  dp.className = "jm-lembar"; dp.id = "pasang"; dp.setAttribute("aria-labelledby", "pasang-j");
  document.body.append(dp);
  dp.addEventListener("click", (e) => {
    if (e.target === dp || e.target.closest("[data-aksi=tutup]")) { dp.close(); return; }
    const b = e.target.closest("button[data-id]"); if (b) { dp.close(); bukaProfil(b.dataset.id); }
  });
  const dlg = document.getElementById("lembar");
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-aksi=tutup]")) dlg.close(); else bukaDari(e); });
  dlg.addEventListener("close", () => tulisUrl(""));
  document.addEventListener("jm:bahasa", () => nanti(() => { gambarSemua(); const id = new URLSearchParams(location.search).get("id"); if (id && dlg.open) dlg.innerHTML = profilHtml(D.byId.get(id)); }));
}
main();
