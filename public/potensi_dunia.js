/* /potensi, tab Posisi di dunia: papan sumber daya (cadangan atau potensi dipisah dari produksi atau terpasang), rincian satu sumber daya
   dengan batang negara teratas dan rantai nilai, serta anggapan yang sering diucapkan beserta hasil periksanya. Sumber daya terpilih ada di ?sd=. */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { L, nf, rujukHtml, daftarSumberHtml, lukis, bolaHtml } from "/kajian_program_alat.js";

const SIMPAN = ["sumber-daya", "potensi", "cadangan"], PIL = { benar: "ok", sebagian: "warn", keliru: "bad", "tidak-terbukti": "mati" }, PER = 6;
let D, S = { sd: "", vonis: "", hal: 1 };
const srcHtml = (ids) => rujukHtml(ids, D.sumber);
const sd = () => D.sumber_daya.find((s) => s.id === S.sd) || D.sumber_daya[0];
const angkaHtml = (u) => (u.nilai == null ? u.pangsa_dunia_persen != null ? `<b>${esc(nf(u.pangsa_dunia_persen))}%</b> <span>${esc(t("ptn.dari_dunia"))}</span>` : `<span>${esc(t("ptn.belum"))}</span>` : `<b>${esc(nf(u.nilai))}</b> <span>${esc(L(u.satuan))}</span>`);
const nilaiHtml = (u) => (u ? `${angkaHtml(u)}<small>${esc(t("ptn.jenis." + u.jenis))}${u.tahun ? `, ${esc(u.tahun)}` : ""}</small>` : `<small>${esc(t("ptn.belum"))}</small>`);
const duniaTeks = (u) => [u.pangsa_dunia_persen != null ? t("ptn.pangsa", { p: nf(u.pangsa_dunia_persen) }) : "", u.peringkat_dunia != null ? t("ptn.peringkat", { n: angka(u.peringkat_dunia) }) : ""].filter(Boolean).join(", ");

/* ---------- papan ---------- */
function papanHtml() {
  const k = ["ptn.k.sd", "ptn.k.simpan", "ptn.k.pakai", "ptn.k.pangsa", "ptn.k.peringkat"].map((x) => t(x));
  const barisHtml = () => D.sumber_daya.map((s) => {
    const a = s.ukuran.find((u) => SIMPAN.includes(u.jenis)), b = s.ukuran.find((u) => !SIMPAN.includes(u.jenis)), w = s.ukuran.find((u) => u.pangsa_dunia_persen != null || u.peringkat_dunia != null);
    const ketHtml = () => (w ? `<small>${esc(t("ptn.jenis." + w.jenis))}${w.tahun ? `, ${esc(w.tahun)}` : ""}</small>` : "");
    return `<tr><th scope="row"><button type="button" class="ptn-pilih" data-sd="${esc(s.id)}">${esc(L(s.nama))}</button><small>${esc(t("ptn.klp." + s.kelompok))}</small></th>
      <td data-label="${esc(k[1])}">${nilaiHtml(a)}</td><td data-label="${esc(k[2])}">${nilaiHtml(b)}</td>
      <td data-label="${esc(k[3])}">${w?.pangsa_dunia_persen != null ? `<b>${esc(nf(w.pangsa_dunia_persen))}%</b>${ketHtml()}` : `<small>${esc(t("ptn.belum"))}</small>`}</td>
      <td data-label="${esc(k[4])}">${w?.peringkat_dunia != null ? `<b>${esc(angka(w.peringkat_dunia))}</b>${ketHtml()}` : `<small>${esc(t("ptn.belum"))}</small>`}</td></tr>`;
  }).join("");
  return `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("ptn.j.papan_label"))}"><table class="jm-tabel ptn-papan" data-urut="tidak"><thead><tr>${k.map((x) => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${barisHtml()}</tbody></table></div><p class="jm-bantu">${esc(t("ptn.papan_ket"))}</p>`;
}

/* ---------- rincian satu sumber daya ---------- */
const ukuranHtml = (s) => `<dl class="pnr-angka pnr-angka-lebar">${s.ukuran.map((u) => `<div><dd>${angkaHtml(u)}</dd><dt><span class="jm-pil jm-pil-${SIMPAN.includes(u.jenis) ? "mati" : "ok"}">${esc(t("ptn.jenis." + u.jenis))}</span>${u.tahun ? ` ${esc(u.tahun)}` : ""} ${srcHtml(u.sumber)}</dt>${duniaTeks(u) ? `<small><b>${esc(duniaTeks(u))}</b></small>` : ""}${L(u.catatan) ? `<small>${esc(L(u.catatan))}</small>` : ""}</div>`).join("")}</dl>`;
const butirHtml = (a) => `<ul class="ptn-butir">${a.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul>`;
const rantaiHtml = (s) => `<ol class="ptn-rantai">${s.rantai_nilai.map((r) => `<li>${bolaHtml(r.kekuatan, t("ptn.kuat_n", { n: r.kekuatan }))}<div><h4>${esc(L(r.tahap))} ${srcHtml(r.sumber)}</h4><p>${esc(L(r.posisi_indonesia))}</p></div></li>`).join("")}</ol><p class="jm-bantu">${esc(t("ptn.rantai_ket"))}</p>`;
const kartuHtml = (judul, isi, kecil, sumber) => `<article class="pnr-kasus"><header><h4>${esc(L(judul))} ${srcHtml(sumber)}</h4></header><p>${esc(L(isi))}</p>${L(kecil) ? `<p class="ptn-besar">${esc(L(kecil))}</p>` : ""}</article>`;
const subHtml = (ik, kunci, p) => `<h3 class="ptn-sub">${ikon(ik, 18)}<span>${esc(t(kunci, p))}</span></h3>`;
function rinci() {
  const s = sd(), n = s.negara, bernilai = n ? n.baris.filter((b) => b.nilai != null) : [], idx = bernilai.findIndex((b) => b.iso2 === "ID"), tanpaNilai = idx < 0 && !!n?.baris.some((b) => b.iso2 === "ID"); // baris tanpa nilai tidak punya urutan
  const pilih = pilihHtml({ id: "ptnSd", ikon: "jenis", label: t("ptn.pilih_sd"), nilai: s.id, opsi: D.sumber_daya.map((x) => [x.id, L(x.nama), "", "", t("ptn.klp." + x.kelompok)]) });
  const negaraHtml = () => (n ? `${subHtml("globe", "ptn.s.negara", { n: angka(bernilai.length) })}<p class="ptn-ringkas">${esc(idx >= 0 ? t("ptn.negara_id", { n: angka(idx + 1), m: angka(bernilai.length) }) : t(tanpaNilai ? "ptn.negara_kosong" : "ptn.negara_tanpa"))} ${srcHtml(n.sumber)}</p><div id="ptnGfNegara"></div>` : `${subHtml("globe", "ptn.s.negara0")}<p class="jm-bantu">${esc(t("ptn.negara_belum"))}</p>`);
  document.getElementById("ptnRinci").innerHTML = exHtml({ id: "ptn-rinci", ikon: "mahkota", topik: t("ptn.klp." + s.kelompok), judulHtml: esc(L(s.nama)), subHtml: esc(L(s.ringkas)), aksiHtml: pilih,
    isiHtml: `${ukuranHtml(s)}${negaraHtml()}
      ${subHtml("rantai", "ptn.s.rantai", { n: angka(s.rantai_nilai.length) })}${rantaiHtml(s)}
      <div class="ptn-dua"><section>${subHtml("berlian", "ptn.s.unggul")}${butirHtml(s.unggul)}</section><section>${subHtml("karbon", "ptn.s.lingkungan")}<p>${esc(L(s.risiko_lingkungan) || t("ptn.belum"))}</p></section></div>
      ${subHtml("peringatan", "ptn.s.masalah", { n: angka(s.masalah.length) })}<div class="ptn-kisi">${s.masalah.map((m) => kartuHtml(m.nama, m.isi, m.besar, m.sumber)).join("")}</div>
      ${subHtml("sasaran", "ptn.s.peluang", { n: angka(s.peluang.length) })}<div class="ptn-kisi">${s.peluang.map((m) => kartuHtml(m.nama, m.isi, m.ukuran, m.sumber)).join("")}</div>
      ${subHtml("orang", "ptn.s.tindakan")}<div class="ptn-dua"><section class="ptn-kolom"><h3>${ikon("koper", 18)}<span>${esc(t("ptn.pihak.swasta"))}</span></h3>${butirHtml(s.swasta)}</section><section class="ptn-kolom"><h3>${ikon("parlemen", 18)}<span>${esc(t("ptn.pihak.pemerintah"))}</span></h3>${butirHtml(s.pemerintah)}</section></div>` });
  import("/inti/pilih.js").then((m) => m.pasangPilih()).catch(() => {});
  for (const b of document.querySelectorAll(".ptn-pilih[data-sd]")) b.setAttribute("aria-pressed", String(b.dataset.sd === s.id));
  if (n) lukis(document.getElementById("ptnGfNegara"), "batang", { baris: n.baris.map((b) => ({ label: L(b.nama), v: b.nilai })), ringkas: { nama: "Indonesia" } }, { judul: `${L(s.nama)}: ${n.jenis}`, satuan: `${L(n.satuan)}${n.tahun ? `, ${n.tahun}` : ""}`, d: n.baris.some((b) => b.nilai % 1) ? 1 : 0 });
}
function pilihSd(id, gulir) {
  S.sd = id;
  const q = new URLSearchParams(location.search); q.set("sd", id);
  history.replaceState(null, "", location.pathname + "?" + q + location.hash);
  nanti(() => { rinci(); if (gulir) document.getElementById("ptn-rinci")?.scrollIntoView({ block: "start" }); });
}

/* ---------- anggapan yang sering diucapkan ---------- */
const semuaKlaim = () => D.sumber_daya.flatMap((s) => s.klaim.map((k) => ({ ...k, sd: s })));
const klaimHtml = (k) => `<article class="pnr-kasus ptn-klaim"><header><span class="jm-pil jm-pil-${PIL[k.nilai] || "mati"}">${esc(t("ptn.vonis." + (PIL[k.nilai] ? k.nilai : "tidak-terbukti")))}</span><small>${esc(L(k.sd.nama))}</small></header><blockquote>${esc(L(k.klaim))}</blockquote><p>${esc(L(k.penjelasan))} ${srcHtml(k.sumber)}</p></article>`;
function daftarKlaim() {
  const a = semuaKlaim().filter((k) => !S.vonis || k.nilai === S.vonis);
  document.getElementById("ptnKlaim").innerHTML = `<div class="ptn-kisi">${a.slice((S.hal - 1) * PER, S.hal * PER).map((k) => klaimHtml(k)).join("")}</div>${paginasiHtml({ hal: S.hal, total: a.length, per: PER, satuan: "ptn.u.anggapan" })}`;
}
function klaimKartuHtml() {
  const a = semuaKlaim(), n = (v) => a.filter((k) => k.nilai === v).length;
  const chipHtml = (v, teks, jml) => `<button type="button" data-vonis="${esc(v)}" aria-pressed="${v === S.vonis ? "true" : "false"}"><span>${esc(teks)}</span><small>${angka(jml)}</small></button>`;
  return exHtml({ id: "ptn-klaim", ikon: "tanya", topik: t("ptn.ey.klaim"), judulHtml: esc(t("ptn.j.klaim", { n: angka(a.length), benar: angka(n("benar")), keliru: angka(n("keliru")) })), subHtml: esc(t("ptn.s.klaim")),
    isiHtml: `<div class="jm-seg pnr-saring" role="group" aria-label="${esc(t("ptn.saring_vonis"))}">${chipHtml("", t("ptn.semua"), a.length)}${Object.keys(PIL).filter((v) => n(v)).map((v) => chipHtml(v, t("ptn.vonis." + v), n(v))).join("")}</div><div id="ptnKlaim" class="ptn-daftar"></div>` });
}

export function dunia(el, { dunia: d }) {
  D = d;
  const q = new URLSearchParams(location.search).get("sd");
  S = { sd: D.sumber_daya.some((s) => s.id === q) ? q : D.sumber_daya[0].id, vonis: "", hal: 1 };
  const berpangkat = D.sumber_daya.filter((s) => s.ukuran.some((u) => u.peringkat_dunia != null)).length;
  el.innerHTML = exHtml({ id: "ptn-papan", ikon: "globe", topik: t("ptn.ey.papan"), judulHtml: esc(t("ptn.j.papan", { n: angka(D.sumber_daya.length), m: angka(berpangkat) })), subHtml: esc(t("ptn.s.papan")), isiHtml: papanHtml() })
    + `<div id="ptnRinci"></div>` + klaimKartuHtml()
    + exHtml({ id: "ptn-celah", ikon: "info", topik: t("ptn.ey.celah"), judulHtml: esc(t("ptn.j.celah", { n: angka(D.celah.length) })),
      isiHtml: `<details class="an-cara"><summary>${ikon("info", 16)}${esc(t("ptn.celah_buka"))}</summary><ul class="ptn-butir">${D.celah.map((c) => `<li>${esc(L(c))}</li>`).join("")}</ul></details><details class="an-cara"><summary>${ikon("buku", 16)}${esc(t("ptn.sumber_n", { n: angka(Object.keys(D.sumber).length) }))}</summary>${daftarSumberHtml(D.sumber)}</details>` });
  rinci(); daftarKlaim();
  el.onclick = (e) => {
    const b = e.target.closest("[data-sd]"), v = e.target.closest("[data-vonis]"), h = e.target.closest("#ptnKlaim [data-hal]");
    if (b) pilihSd(b.dataset.sd, true);
    else if (v) { S.vonis = v.dataset.vonis; S.hal = 1; for (const x of v.parentElement.children) x.setAttribute("aria-pressed", String(x === v)); nanti(daftarKlaim); }
    else if (h && !h.disabled) { S.hal = +h.dataset.hal; sorotHalaman(h, S.hal); nanti(daftarKlaim); }
  };
  el.onchange = (e) => { if (e.target.id === "ptnSd") pilihSd(e.target.value, false); };
}
