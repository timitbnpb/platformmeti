/* /kerja tab Jabatan hijau (K-7 PENGETAHUAN-MITRA): jabatan dan status standar kompetensi, jumlah pekerja, proyeksi, pekerjaan per investasi,
   dan pelatihan menurut Peta Jalan Pengembangan Tenaga Kerja Hijau Indonesia (Bappenas, 2025). Data: /data/kerja_hijau.json
   (scripts/pipa/kerja_hijau.mjs). Proyeksi selalu disebut proyeksi beserta tahun dokumennya. Terhubung ke lowongan, sertifikasi, proyek, dan wilayah.
   INP: saringan dan paginasi menyorot kontrol dulu, tabel digambar lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { esc, ikon, nanti, galatHtml, hantuHtml, kosongHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman, perLayar } from "/inti/paginasi.js";
import { pilTek as pilTekHtml } from "/inti/ikon_tek.js";
import { PROV } from "/inti/prov_singkat.js";
import { sumberLipat } from "/analisis.js";
import { L } from "/info_kerangka.js";

const PER = perLayar(10), STATUS = ["ada", "belum_spesifik", "belum"], PIL = { ada: "jm-pil-ok", belum_spesifik: "jm-pil-warn", belum: "jm-pil-mati" };
let D = null;
const S = { sektor: "", status: "", hal: 1 };
const hal = (h) => t("khj.hal", { h });
const sumber = (h) => sumberLipat(D.sumber.map((x) => ({ sumber: x.penerbit, halaman: `${x.judul}, ${x.tahun}, ${hal(h)}`, url: x.url, tanggal: x.tanggal_periksa })));
const selHtml = (label, isiHtml) => `<td data-label="${esc(label)}"><span>`.concat(isiHtml, "</span></td>");
const barisHtml = (kepala, r) => "<tr>".concat(...r.map((x, i) => selHtml(kepala[i], x)), "</tr>");
const tabelHtml = (kepala, baris) => `<div class="jm-gulir"><table class="jm-tabel jm-tabel--kartu"><thead><tr>${kepala.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody>`.concat(...baris.map((r) => barisHtml(kepala, r)), "</tbody></table></div>");
const pilSkkni = (s) => `<span class="jm-pil ${PIL[s]}">${esc(t("khj.skkni." + s))}</span>`;
const des = (n) => (Number.isInteger(n) ? 0 : String(n).split(".")[1].length);

function saring() { return D.jabatan.filter((j) => (!S.sektor || j.sektor === S.sektor) && (!S.status || j.skkni === S.status)); }
function gambarJabatan(el) {
  const semua = saring(), nama = Object.fromEntries(D.sektor.map((s) => [s.id, L(s.nama)])), mulai = (S.hal - 1) * PER;
  el.querySelector("#khHit").textContent = t("khj.hit", { n: angka(semua.length), m: angka(D.jabatan.length) });
  el.querySelector("#khTabel").innerHTML = semua.length ? tabelHtml(["khj.c.jabatan", "khj.c.sektor", "khj.c.skkni", "khj.c.standar", "khj.c.taut"].map((k) => t(k)), semua.slice(mulai, mulai + PER).map((j) => [
    `<b>${esc(L(j.nama))}</b>`, esc(nama[j.sektor]), pilSkkni(j.skkni), esc(j.standar || "") + ` <small class="kh-hal">${esc(hal(j.hal))}</small>`,
    j.teknologi ? `<span class="kh-taut">${pilTekHtml(j.teknologi)}<a href="/proyek?teknologi=${esc(encodeURIComponent(j.teknologi))}">${esc(t("khj.ke.proyek"))}</a></span>` : `<a href="/sertifikasi">${esc(t("khj.ke.sert"))}</a>`])) : kosongHtml("khj.kosong");
  el.querySelector("#khHal").innerHTML = paginasiHtml({ hal: S.hal, total: semua.length, per: PER, satuan: "khj.u.jabatan" });
}
function bagianJabatan() {
  const r = D.ringkas;
  return exHtml({ id: "hijau", ikon: "lencana", topik: t("kj.tab.hijau"), judulHtml: esc(t("khj.j.jabatan", { n: angka(r.jabatan), ada: angka(r.ada) })), subHtml: esc(t("khj.s.jabatan", { th: D.tahun_dokumen })),
    isiHtml: `<div class="kh-saring"><div class="jm-medan">${pilihHtml({ id: "khSektor", ikon: "industri", label: t("khj.f.sektor"), opsi: [["", t("khj.f.semua_sektor")], ...D.sektor.map((s) => [s.id, L(s.nama)])], nilai: S.sektor })}</div>
      <div class="jm-medan">${pilihHtml({ id: "khStatus", ikon: "status", label: t("khj.f.status"), opsi: [["", t("khj.f.semua_status")], ...STATUS.map((s) => [s, t("khj.skkni." + s)])], nilai: S.status })}</div></div>
      <p id="khHit" class="jm-hitung" role="status" aria-live="polite"></p><div id="khTabel"></div><div id="khHal"></div>
      <p class="jm-bantu kj-catatan">${ikon("info", 16)}<span>${esc(t("khj.n.jabatan"))} <a href="/sertifikasi">${esc(t("khj.ke.sert"))}</a>, <a href="/kerja#lowongan">${esc(t("khj.ke.lowongan"))}</a>, <a href="/kerja#jalur">${esc(t("khj.ke.jalur"))}</a>.</span></p>${sumber("92-104")}` });
}
function bagianAngka() {
  const nilai = (a, n = a.nilai) => angka(n, { desimal: des(n) }) + (a.satuan === "%" ? "%" : " " + t("khj.sat." + a.satuan));
  return exHtml({ id: "hijau-angka", ikon: "grafik", topik: t("khj.ey.angka"), judulHtml: esc(t("khj.j.angka")), subHtml: esc(t("khj.s.angka")),
    isiHtml: `<div class="kh-kisi">${D.angka.map((a) => `<article class="kh-kartu"><h3>${esc(L(a.nama))}, ${esc(String(a.tahun))}</h3><p class="kh-nilai"><b>${esc(nilai(a))}</b></p><p class="kh-ket">${esc(hal(a.hal))}</p>${
      a.pembanding ? `<div class="kh-beda"><b>${esc(nilai(a, a.pembanding.nilai))}</b> <span>${esc(hal(a.pembanding.hal))}</span><small>${esc(L(a.pembanding.beda))}</small></div>` : ""}</article>`).join("")}</div>${sumber("37-51")}` });
}
function bagianProyeksi() {
  const p = D.proyeksi;
  return exHtml({ id: "hijau-proyeksi", ikon: "linimasa", topik: t("khj.ey.proyeksi"), judulHtml: esc(t("khj.j.proyeksi", { a: p.tahun[0], b: p.tahun.at(-1) })) + ` <span class="jm-pil jm-pil-warn">${esc(t("khj.pil.proyeksi", { th: D.tahun_dokumen }))}</span>`, subHtml: esc(L(p.asumsi)),
    isiHtml: tabelHtml([t("khj.c.skenario"), ...p.tahun.map(String), t("khj.c.listrik")], p.skenario.map((s) => [`<b>${esc(L(s.nama))}</b> <small class="kh-hal">${esc(t("khj.pdb", { n: angka(s.tumbuh_pdb_persen, { desimal: 2 }) }))}</small>`,
      ...s.nilai.map((n) => esc(angka(n))), `${esc(angka(s.listrik_gas.awal))} ${esc(t("khj.sampai"))} ${esc(angka(s.listrik_gas.akhir))} <small class="kh-hal">${esc(hal(s.listrik_gas.hal))}</small>`])) + sumber(p.hal) });
}
function bagianInvestasi() {
  const v = D.per_investasi;
  return exHtml({ id: "hijau-investasi", ikon: "kalkulator", topik: t("khj.ey.investasi"), judulHtml: esc(t("khj.j.investasi")), subHtml: esc(L(v.catatan)),
    isiHtml: tabelHtml(["khj.c.jenis", "khj.c.orang", "khj.c.taut"].map((k) => t(k)), v.baris.map((b) => [`<span class="kh-taut">${pilTekHtml(b.teknologi)}<span>${esc(L(b.nama))}</span></span>`, `<b>${esc(angka(b.nilai))}</b>`, `<a href="/proyek?teknologi=${esc(encodeURIComponent(b.teknologi))}">${esc(t("khj.ke.proyek"))}</a>`])) + sumber(v.hal) });
}
function bagianPelatihan() {
  const prov = (p) => p.provinsi.map((k) => `<a href="/wilayah/${esc(k)}">${esc(PROV[k]?.[0] || k)}</a>`).join(", ");
  return exHtml({ id: "hijau-pelatihan", ikon: "akademi", topik: t("khj.ey.pelatihan"), judulHtml: esc(t("khj.j.pelatihan")), subHtml: esc(t("khj.s.pelatihan")),
    isiHtml: `<ul class="kj-prodi-l">${D.pelatihan.map((p) => `<li class="kj-prodi">${ikon(p.jenis === "kampus" ? "wisuda" : "akademi", 22)}<div><b>${esc(L(p.nama))}</b><span>${esc(p.lokasi.join(", "))}${p.provinsi.length ? ` (${prov(p)})` : ""} <small class="kh-hal">${esc(hal(p.hal))}</small></span></div></li>`).join("")}</ul>
      <ol class="kh-tahap">${D.tahap.map((x) => `<li><b>${esc(String(x.dari))}-${esc(String(x.sampai))}</b><span>${esc(L(x.nama))}</span></li>`).join("")}</ol>
      <p class="jm-bantu kj-catatan">${ikon("info", 16)}<span>${esc(t("khj.n.pelatihan"))} <a href="/kerja#program">${esc(t("khj.ke.program"))}</a>, <a href="/sertifikasi">${esc(t("khj.ke.sert"))}</a>.</span></p>${sumber("6, 110")}` });
}

/** Gambar tab ke dalam el (dipanggil ulang saat bahasa berganti: el selalu baru). */
export async function pasang(el) {
  if (!el || el.dataset.siap) return;
  el.dataset.siap = "1";
  if (!D) {
    el.innerHTML = hantuHtml(4);
    try { const r = await fetch("/data/kerja_hijau.json", { credentials: "same-origin" }); if (!r.ok) throw new Error("hijau"); D = await r.json(); } catch { el.innerHTML = galatHtml("umum", true); delete el.dataset.siap; return; }
  }
  el.innerHTML = bagianJabatan() + bagianAngka() + bagianProyeksi() + bagianInvestasi() + bagianPelatihan();
  gambarJabatan(el);
  el.addEventListener("change", (e) => {
    const k = e.target.id === "khSektor" ? "sektor" : e.target.id === "khStatus" ? "status" : "";
    if (!k) return;
    S[k] = e.target.value; S.hal = 1; nanti(() => gambarJabatan(el));
  });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("#khHal [data-hal]"); if (!b || b.disabled) return;
    const n = +b.dataset.hal; sorotHalaman(b, n); nanti(() => { S.hal = n; gambarJabatan(el); el.querySelector("#hijau").scrollIntoView({ block: "start" }); });
  });
  import("/inti/pilih.js").then((m) => m.pasangPilih()).catch(() => {});
}
