/* /potensi, tiga tab dari banding.json: Banding negara (indikator Indonesia lawan 12 negara dan pelajarannya), Masalah dan peluang nasional,
   dan Siapa harus apa (agenda per pihak berurut waktu). Negara tanpa angka ditulis tidak dirinci, tidak pernah nol. Indikator terpilih ada di ?ind=. */
import { t, angka } from "/i18n.js";
import { esc, ikon, nanti } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { navLokal, pasangLokal } from "/inti/paginasi.js";
import { L, nf, rujukHtml, daftarSumberHtml, lukis } from "/kajian_program_alat.js";

let D, S = { ind: "", pihak: "" };
const navHtml = (o) => navLokal(o);
const srcHtml = (ids) => rujukHtml(ids, D.sumber);
const namaNegara = (iso) => L(D.negara.find((n) => n.iso2 === iso)?.nama) || iso;
const benderaHtml = (iso) => `<img src="/img/bendera/${esc(String(iso).toLowerCase())}.svg" width="24" height="16" alt="" loading="lazy" data-galat="hapus">`;
const urut = (i) => Object.entries(i.nilai).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1]);
const des = (a) => (a.some(([, v]) => v % 1) ? (a.some(([, v]) => Math.abs(v) < 10) ? 2 : 1) : 0);
const ind = () => D.indikator.find((i) => i.id === S.ind) || D.indikator[0];

/* ---------- banding negara ---------- */
function gambarInd() {
  const i = ind(), a = urut(i), pos = a.findIndex(([k]) => k === "ID"), kosong = D.negara.filter((n) => i.nilai[n.iso2] == null).map((n) => L(n.nama));
  const posisi = pos >= 0 ? t("ptn.bd.posisi", { v: nf(i.nilai.ID), satuan: L(i.satuan), n: angka(pos + 1), m: angka(a.length) }) : t("ptn.bd.id_kosong");
  document.getElementById("ptnInd").innerHTML = `<p class="ptn-ringkas"><b>${esc(posisi)}</b> <span class="jm-pil jm-pil-mati">${esc(t("ptn.arah." + i.arah))}</span> ${srcHtml(i.sumber)}</p><div id="ptnGfInd"></div>
    <dl class="pnr-butir"><div><dt>${esc(t("ptn.bd.arti"))}</dt><dd>${esc(L(i.arti))}</dd></div>${L(i.catatan) ? `<div><dt>${esc(t("ptn.bd.catatan"))}</dt><dd>${esc(L(i.catatan))}</dd></div>` : ""}${kosong.length ? `<div><dt>${esc(t("ptn.bd.kosong", { n: angka(kosong.length) }))}</dt><dd>${esc(kosong.join(", "))}</dd></div>` : ""}</dl>`;
  for (const b of document.querySelectorAll(".ptn-pilih[data-ind]")) b.setAttribute("aria-pressed", String(b.dataset.ind === i.id));
  lukis(document.getElementById("ptnGfInd"), "batang", { baris: a.map(([k, v]) => ({ label: namaNegara(k), v })), ringkas: { nama: namaNegara("ID") } }, { judul: L(i.nama), satuan: `${L(i.satuan)}${i.tahun ? `, ${i.tahun}` : ""}`, d: des(a) });
}
function tabelIndHtml() {
  const k = ["ptn.bd.k.ind", "ptn.bd.k.id", "ptn.bd.k.urut", "ptn.bd.k.atas", "ptn.bd.k.tahun"].map((x) => t(x)), PER = 8;
  const barisHtml = () => D.indikator.map((i, no) => {
    const a = urut(i), pos = a.findIndex(([x]) => x === "ID"), top = a[0];
    return `<tr${no >= PER ? " hidden" : ""}><th scope="row"><button type="button" class="ptn-pilih" data-ind="${esc(i.id)}">${esc(L(i.nama))}</button><small>${esc(t("ptn.bd.klp." + i.kelompok))}</small></th>
      <td data-label="${esc(k[1])}">${i.nilai.ID != null ? `<b>${esc(nf(i.nilai.ID))}</b> <span>${esc(L(i.satuan))}</span>` : `<small>${esc(t("ptn.belum"))}</small>`}</td>
      <td data-label="${esc(k[2])}">${pos >= 0 ? esc(t("ptn.bd.urut", { n: angka(pos + 1), m: angka(a.length) })) : `<small>${esc(t("ptn.belum"))}</small>`}</td>
      <td data-label="${esc(k[3])}">${top ? `${esc(namaNegara(top[0]))}, ${esc(nf(top[1]))}` : `<small>${esc(t("ptn.belum"))}</small>`}</td><td data-label="${esc(k[4])}">${esc(i.tahun ?? t("ptn.belum"))}</td></tr>`;
  }).join("");
  return `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("ptn.bd.j.tabel_label"))}"><table class="jm-tabel ptn-papan" data-urut="tidak"><thead><tr>${k.map((x) => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${barisHtml()}</tbody></table></div>${navHtml({ total: D.indikator.length, per: PER, satuan: "ptn.u.indikator" })}`;
}
const pelajaranHtml = (p) => `<article class="pnr-kasus"><header><h4>${esc(L(p.judul))} ${srcHtml(p.sumber)}</h4></header><p class="pnr-lokasi">${benderaHtml(p.iso2)}<span>${esc(namaNegara(p.iso2))}</span></p><p>${esc(L(p.isi))}</p></article>`;
export function banding(el, { banding: d }) {
  D = d;
  const q = new URLSearchParams(location.search).get("ind");
  S.ind = D.indikator.some((i) => i.id === q) ? q : D.indikator[0].id;
  const pilih = pilihHtml({ id: "ptnIndPilih", ikon: "grafik", label: t("ptn.bd.pilih"), nilai: S.ind, opsi: D.indikator.map((i) => [i.id, L(i.nama), "", "", t("ptn.bd.klp." + i.kelompok)]) });
  el.innerHTML = exHtml({ id: "ptn-banding", ikon: "banding", topik: t("ptn.ey.banding"), judulHtml: esc(t("ptn.bd.j", { n: angka(D.indikator.length), m: angka(D.negara.length - 1) })), subHtml: esc(t("ptn.bd.s")), aksiHtml: pilih, isiHtml: `<div id="ptnInd"></div>` })
    + exHtml({ id: "ptn-indikator", ikon: "tabel", topik: t("ptn.ey.indikator"), judulHtml: esc(t("ptn.bd.j.tabel", { n: angka(D.indikator.length) })), isiHtml: tabelIndHtml() })
    + exHtml({ id: "ptn-pelajaran", ikon: "buku", topik: t("ptn.ey.pelajaran"), judulHtml: esc(t("ptn.bd.j.pelajaran", { n: angka(D.pelajaran.length) })), subHtml: esc(t("ptn.bd.s.pelajaran")), isiHtml: `<div class="ptn-kisi">${D.pelajaran.map((p) => pelajaranHtml(p)).join("")}</div>` });
  import("/inti/pilih.js").then((m) => m.pasangPilih()).catch(() => {});
  gambarInd();
  const tb = el.querySelector("#ptn-indikator"); pasangLokal(tb, () => tb.querySelectorAll("tbody tr"));
  const pilihInd = (id, gulir) => {
    S.ind = id; const p = new URLSearchParams(location.search); p.set("ind", id); history.replaceState(null, "", location.pathname + "?" + p + location.hash);
    const s = document.getElementById("ptnIndPilih"); if (s && s.value !== id) s.value = id; /* pilih.js menyegarkan labelnya sendiri */
    nanti(() => { gambarInd(); if (gulir) document.getElementById("ptn-banding").scrollIntoView({ block: "start" }); });
  };
  el.onclick = (e) => { const b = e.target.closest("[data-ind]"); if (b) pilihInd(b.dataset.ind, true); };
  el.onchange = (e) => { if (e.target.id === "ptnIndPilih") pilihInd(e.target.value, false); };
}

/* ---------- masalah dan peluang nasional ---------- */
const dlHtml = (pasang) => `<dl class="pnr-butir">${pasang.filter(([, v]) => L(v)).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(L(v))}</dd></div>`).join("")}</dl>`;
export function masalah(el, { banding: d }) {
  D = d;
  el.innerHTML = exHtml({ id: "ptn-kekuatan", ikon: "berlian", topik: t("ptn.ey.kekuatan"), judulHtml: esc(t("ptn.ms.j.kekuatan", { n: angka(D.kekuatan.length) })),
    isiHtml: `<div class="ptn-kisi">${D.kekuatan.map((k) => `<article class="pnr-kasus"><header><h4>${esc(L(k.judul))} ${srcHtml(k.sumber)}</h4></header><p>${esc(L(k.isi))}</p></article>`).join("")}</div>` })
    + exHtml({ id: "ptn-masalah", ikon: "peringatan", topik: t("ptn.ey.masalah"), judulHtml: esc(t("ptn.ms.j.masalah", { n: angka(D.masalah.length) })), subHtml: esc(t("ptn.ms.s.masalah")),
      isiHtml: `<ol class="pnr-langkah">${D.masalah.map((m, i) => `<li><span class="pnr-no">${angka(i + 1)}</span><div><h3>${esc(L(m.judul))} ${srcHtml(m.sumber)}</h3><p>${esc(L(m.isi))}</p>${dlHtml([["ptn.ms.besar", m.besar], ["ptn.ms.akar", m.akar], ["ptn.ms.pihak", m.pihak]])}</div></li>`).join("")}</ol>` })
    + exHtml({ id: "ptn-peluang", ikon: "sasaran", topik: t("ptn.ey.peluang"), judulHtml: esc(t("ptn.ms.j.peluang", { n: angka(D.peluang.length) })),
      isiHtml: `<div class="ptn-kisi">${D.peluang.map((p) => `<article class="pnr-kasus"><header><h4>${esc(L(p.judul))} ${srcHtml(p.sumber)}</h4></header><p>${esc(L(p.isi))}</p>${dlHtml([["ptn.ms.ukuran", p.ukuran], ["ptn.ms.tenggat", p.tenggat]])}</article>`).join("")}</div>` })
    + exHtml({ id: "ptn-celah-b", ikon: "info", topik: t("ptn.ey.celah"), judulHtml: esc(t("ptn.j.celah", { n: angka(D.celah.length) })),
      isiHtml: `<details class="an-cara"><summary>${ikon("info", 16)}${esc(t("ptn.celah_buka"))}</summary><ul class="ptn-butir">${D.celah.map((c) => `<li>${esc(L(c))}</li>`).join("")}</ul></details><details class="an-cara"><summary>${ikon("buku", 16)}${esc(t("ptn.sumber_n", { n: angka(Object.keys(D.sumber).length) }))}</summary>${daftarSumberHtml(D.sumber)}</details>` });
}

/* ---------- siapa harus apa ---------- */
const WAKTU = ["0-12 bulan", "1-3 tahun", "3-10 tahun"], PIL_W = ["ok", "warn", "mati"];
const GOL = { "swasta-pengembang": "swasta", "swasta-industri": "swasta", "lembaga-keuangan": "swasta", "pemerintah-pusat": "pusat", bumn: "pusat", pemda: "daerah" };
const IK = { "swasta-pengembang": "proyek", "swasta-industri": "pabrik", "lembaga-keuangan": "koper", "pemerintah-pusat": "parlemen", pemda: "wilayah", bumn: "gedung", "perguruan-tinggi": "wisuda", "asosiasi-meti": "lencana", masyarakat: "orang" };
const gol = (a) => GOL[a.pihak] || "lain";
const tindakanHtml = (x) => { const w = WAKTU.indexOf(x.waktu); return `<li><p><span class="jm-pil jm-pil-${PIL_W[w] || "mati"}">${esc(w >= 0 ? t(["ptn.ag.w0", "ptn.ag.w1", "ptn.ag.w2"][w]) : x.waktu)}</span> <b>${esc(L(x.isi))}</b> ${srcHtml(x.sumber)}</p><p>${esc(L(x.mengapa))}</p>${L(x.ukuran) ? `<p class="ptn-besar">${esc(t("ptn.ag.ukuran"))}: ${esc(L(x.ukuran))}</p>` : ""}</li>`; };
const pihakHtml = (a) => `<section class="ptn-kolom"><h3>${ikon(IK[a.pihak] || "orang", 18)}<span>${esc(t("ptn.pihak." + a.pihak))}</span></h3><ol class="ptn-agenda">${a.tindakan.toSorted((x, y) => WAKTU.indexOf(x.waktu) - WAKTU.indexOf(y.waktu)).map((x) => tindakanHtml(x)).join("")}</ol></section>`;
const gambarPihak = () => { document.getElementById("ptnAgenda").innerHTML = D.agenda.filter((a) => !S.pihak || gol(a) === S.pihak).map((a) => pihakHtml(a)).join(""); };
export function pihak(el, { banding: d }) {
  D = d; S.pihak = "";
  const n = (g) => D.agenda.filter((a) => !g || gol(a) === g).reduce((s, a) => s + a.tindakan.length, 0);
  const chipHtml = (g) => `<button type="button" data-gol="${esc(g)}" aria-pressed="${g === S.pihak ? "true" : "false"}"><span>${esc(t("ptn.ag.gol." + (g || "semua")))}</span><small>${angka(n(g))}</small></button>`;
  el.innerHTML = exHtml({ id: "ptn-agenda", ikon: "orang", topik: t("ptn.ey.agenda"), judulHtml: esc(t("ptn.ag.j", { n: angka(n("")), m: angka(D.agenda.length), dekat: angka(D.agenda.flatMap((a) => a.tindakan).filter((x) => x.waktu === WAKTU[0]).length) })), subHtml: esc(t("ptn.ag.s")),
    isiHtml: `<div class="jm-seg pnr-saring" role="group" aria-label="${esc(t("ptn.ag.saring"))}">${["", "swasta", "pusat", "daerah", "lain"].filter((g) => n(g)).map((g) => chipHtml(g)).join("")}</div><div id="ptnAgenda" class="ptn-tiga"></div>` });
  gambarPihak();
  el.onclick = (e) => { const b = e.target.closest("[data-gol]"); if (!b) return; S.pihak = b.dataset.gol; for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(x === b)); nanti(gambarPihak); };
}
