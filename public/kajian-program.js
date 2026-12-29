/* /kajian-program: papan tujuh program roadmap METI 2027 sampai 2028 dan rincian ?p=<kode> dengan enam tab (KEPUTUSAN-METI E-46).
   Data: /data/kajian_program/indeks.json dan <kode>.json (scripts/pipa/kajian_program.mjs). Tab 2 sampai 6 dimuat saat pertama dibuka.
   Semua hasil hitungan berlabel hipotesis. INP: chrome tab dan mata uang berubah seketika, isi panel menyusul lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { khUbin } from "/inti/kh.js";
import { esc, ikon, nanti, galatHtml, kosongHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { hipPil } from "/inti/bukti.js";
import { tabHalaman } from "/inti/tab_halaman.js";
import { L, ada, besar, persen, rujukHtml, bolaHtml } from "/kajian_program_alat.js";
import { hasilTeks } from "/kajian_program_label.js";

const $ = (id) => document.getElementById(id);
const kode = new URLSearchParams(location.search).get("p") || "";
const muat = async (f) => { const r = await fetch(`/data/kajian_program/${f}.json`, { credentials: "same-origin" }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
let I = null, D = null, mata = "usd";
try { if (localStorage.getItem("jm-kjp-mata") === "idr") mata = "idr"; } catch { /* tanpa simpanan */ }
const siapHtml = (v, label) => bolaHtml(v, `${label}: ${t("kjp.siap_dari", { n: angka(v) })}`);
const rata = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);

/* ---------- indeks: papan tujuh program ---------- */
const agendaHtml = (p, th) => ((p.meti?.[th] || []).length ? `<div><h4>${esc(t("kjp.agenda", { tahun: th }))}</h4><ul>${p.meti[th].map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul></div>` : "");
const kajianHtml = (k) => `<div class="kjp-kaj"><h3><a href="/kajian-program?p=${encodeURIComponent(k.kode)}">${esc(t("kjp.n." + k.kode))}</a></h3><p class="pnr-ket">${esc(L(k.ringkas))}</p>
  <p class="kjp-siap" aria-label="${esc(t("kjp.siap"))}">${k.siap.map((v, i) => siapHtml(v, t("kjp.mata_rantai", { n: angka(i + 1) }))).join("")}<span>${esc(t("kjp.siap_rata", { n: angka(rata(k.siap), { desimal: 1 }) }))}</span></p>
  <dl class="kjp-kpi"><div><dt>${esc(t("kjp.h." + k.utama))}</dt><dd>${esc(hasilTeks(k.kode, k.utama, k.nilai_utama, mata))}</dd></div><div><dt>${esc(t("kjp.k.irr"))}</dt><dd>${esc(persen(k.irr))}</dd></div><div><dt>${esc(t("kjp.k.sroi"))}</dt><dd>${esc(ada(k.sroi) ? t("kjp.rentang", { a: angka(k.sroi_bawah, { desimal: 2 }), b: angka(k.sroi_atas, { desimal: 2 }) }) : t("kjp.belum"))}</dd></div></dl>
  <a class="jm-tbl jm-tbl-kecil" href="/kajian-program?p=${encodeURIComponent(k.kode)}">${ikon("labu", 16)}<span>${esc(t("kjp.buka"))}</span></a></div>`;
const programHtml = (p) => `<article class="kjp-prog" id="program-${Number(p.no)}"><header><span class="pnr-no">${angka(p.no)}</span><h2>${ikon(p.ikon, 20)}<span>${esc(L(p.nama))}</span></h2></header>
  ${p.kajian.length ? `<div class="kjp-kaj-deret">${p.kajian.map((x, i) => kajianHtml(x, i)).join("")}</div>` : `<p class="jm-bantu">${esc(t("kjp.kajian_belum"))}</p>`}
  <div class="kjp-agenda">${agendaHtml(p, "2027")}${agendaHtml(p, "2028")}</div>
  ${p.program.length ? `<p class="pnr-taut">${p.program.map((x) => `<a class="jm-tbl jm-tbl-kecil" href="/program/${encodeURIComponent(x)}">${ikon("daftar2", 16)}<span>${esc(t("kjp.program_terkait", { kode: x.toUpperCase() }))}</span></a>`).join("")}</p>` : ""}</article>`;
function gambarIndeks() {
  const kaj = I.program.flatMap((p) => p.kajian);
  khUbin("kjpUbin", [{ ikon: "daftar2", nilai: angka(I.program.length), label: t("kjp.u.program") }, { ikon: "labu", nilai: angka(kaj.length), label: t("kjp.u.kajian") }, { ikon: "buku", nilai: angka(kaj.reduce((n, k) => n + k.sumber_n, 0)), label: t("kjp.u.sumber") }]);
  $("kjpIndeks").innerHTML = `<p class="kjp-catatan">${hipPil()} <span>${esc(t("kjp.catatan_hip"))}</span></p><div class="kjp-papan">${I.program.map((x, i) => programHtml(x, i)).join("")}</div>`;
}

/* ---------- rincian: kepala dan tab 1 (ringkasan) ---------- */
const srcHtml = (ids) => rujukHtml(ids, D.sumber);
const PIL_TINGKAT = { tinggi: "bad", sedang: "warn", rendah: "ok" };
const angkaHtml = (a) => `<div><dd><b>${esc(besar(a.nilai))}</b> <span>${esc(L(a.satuan))}</span></dd><dt>${esc(L(a.label))}</dt><small>${esc(a.tahun ?? "")} ${srcHtml(a.sumber)}</small></div>`;
const tonggakHtml = (x) => `<li class="kjp-tg-${x.jenis === "rencana" ? "rencana" : "terjadi"}"><time datetime="${esc(x.tanggal)}">${esc(String(x.tanggal).length === 10 ? tanggal(x.tanggal) : x.tanggal)}</time><span>${esc(L(x.isi))} ${srcHtml(x.sumber)}</span><small>${esc(t("kjp.tg." + (x.jenis === "rencana" ? "rencana" : "terjadi")))}</small></li>`;
const mengapaHtml = (m) => `<li class="${m.sanggahan ? "kjp-sanggah" : ""}">${m.sanggahan ? `<span class="jm-pil jm-pil-warn">${esc(t("kjp.sanggahan"))}</span>` : ""}<h3>${esc(L(m.alasan))} ${srcHtml(m.sumber)}</h3><p>${esc(L(m.bukti))}</p><p class="kjp-bila"><b>${esc(t("kjp.bila_tidak"))}</b> ${esc(L(m.bila_tidak))}</p></li>`;
const selHtml = (kunci, isi, kelas = "") => `<td data-label="${esc(t(kunci))}"${kelas ? ` class="${esc(kelas)}"` : ""}>` + isi + "</td>"; // isi sudah di-escape pemanggil
const tabelHtml = (kunci, baris, kelas = "") => `<div class="jm-gulir"><table class="jm-tabel kjp-tabel ${esc(kelas)}"><thead><tr>${kunci.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>` + baris + "</tbody></table></div>"; // baris sudah di-escape pemanggil
const rantaiHtml = () => tabelHtml(["kjp.k.rantai", "kjp.k.siap", "kjp.k.butuh", "kjp.k.kini", "kjp.k.alasan"], D.rantai.map((r) => `<tr>${selHtml("kjp.k.rantai", `<b>${esc(L(r.tahap))}</b> ${srcHtml(r.sumber)}`)}${selHtml("kjp.k.siap", siapHtml(r.kesiapan, L(r.tahap)), "kjp-tengah")}${selHtml("kjp.k.butuh", esc(L(r.kebutuhan)))}${selHtml("kjp.k.kini", esc(L(r.sekarang)))}${selHtml("kjp.k.alasan", esc(L(r.alasan)))}</tr>`).join(""));
const BOBOT = { tinggi: 0, sedang: 1, rendah: 2 };
const senjangHtml = (k) => `<article class="pnr-terap"><header><h3>${esc(L(k.nama))} ${srcHtml(k.sumber)}</h3><p class="pnr-tanda"><span class="jm-pil jm-pil-${PIL_TINGKAT[k.dampak] || "mati"}">${esc(t("kjp.dampak", { v: t("kjp.tk." + k.dampak) }))}</span><span class="pnr-tek">${esc(t("kjp.sulit", { v: t("kjp.tk." + k.kesulitan) }))}</span></p></header><p class="kjp-besar">${esc(L(k.besar))}</p>
  <dl class="pnr-butir"><div><dt>${esc(t("kjp.k.akar"))}</dt><dd>${esc(L(k.akar))}</dd></div><div><dt>${esc(t("kjp.k.penutup"))}</dt><dd>${esc(L(k.penutup))}</dd></div><div><dt>${esc(t("kjp.k.penanggung"))}</dt><dd>${esc(L(k.penanggung))}, ${esc(L(k.tenggat))}</dd></div></dl></article>`;
function ringkasan() {
  const terjadi = D.posisi.tonggak.filter((x) => x.jenis !== "rencana").length, tinggi = D.kesenjangan.filter((k) => k.dampak === "tinggi").length, lemah = D.rantai.filter((r) => r.kesiapan <= 1).length;
  $("kjpP1").innerHTML = exHtml({ id: "kjp-mengapa", ikon: "tanya", topik: t("kjp.ey.mengapa"), judulHtml: esc(t("kjp.j.mengapa", { n: angka(D.mengapa.filter((m) => !m.sanggahan).length) })), subHtml: esc(t("kjp.s.mengapa")), isiHtml: `<ol class="kjp-mengapa">${D.mengapa.map((x, i) => mengapaHtml(x, i)).join("")}</ol>` })
    + exHtml({ id: "kjp-posisi", ikon: "sasaran", topik: t("kjp.ey.posisi"), judulHtml: esc(t("kjp.j.posisi", { tgl: tanggal(D.posisi.tanggal) })), subHtml: esc(L(D.posisi.status_hukum)),
      isiHtml: `<dl class="pnr-angka">${D.posisi.angka.map((x, i) => angkaHtml(x, i)).join("")}</dl><details class="an-cara"><summary>${ikon("linimasa", 16)}${esc(t("kjp.tonggak", { n: angka(D.posisi.tonggak.length), m: angka(terjadi) }))}</summary><ol class="kjp-tonggak">${D.posisi.tonggak.toSorted((a, b) => String(a.tanggal).localeCompare(String(b.tanggal))).map((x, i) => tonggakHtml(x, i)).join("")}</ol></details>` })
    + exHtml({ id: "kjp-rantai", ikon: "rantai", topik: t("kjp.ey.rantai"), judulHtml: esc(t("kjp.j.rantai", { n: angka(lemah), total: angka(D.rantai.length) })), subHtml: esc(t("kjp.s.rantai")), isiHtml: rantaiHtml() })
    + exHtml({ id: "kjp-senjang", ikon: "banding", topik: t("kjp.ey.senjang"), judulHtml: esc(t("kjp.j.senjang", { n: angka(D.kesenjangan.length), m: angka(tinggi) })), subHtml: esc(t("kjp.s.senjang")),
      isiHtml: `<div class="pnr-daftar pnr-dua">${D.kesenjangan.toSorted((a, b) => (BOBOT[a.dampak] ?? 3) - (BOBOT[b.dampak] ?? 3)).map((x, i) => senjangHtml(x, i)).join("")}</div><details class="an-cara"><summary>${ikon("bendera", 16)}${esc(t("kjp.ideal", { n: angka(D.ideal.isi.length) }))}</summary><ul class="kjp-daftar">${D.ideal.isi.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul></details>` })
    + exHtml({ id: "kjp-putus", ikon: "palu", topik: t("kjp.ey.putus"), judulHtml: esc(t("kjp.j.putus", { n: angka(D.keputusan.length) })),
      isiHtml: tabelHtml(["kjp.k.keputusan", "kjp.k.siapa", "kjp.k.lambat", "kjp.k.tunda"], D.keputusan.map((k) => `<tr>${selHtml("kjp.k.keputusan", `<b>${esc(L(k.keputusan))}</b>`)}${selHtml("kjp.k.siapa", esc(L(k.siapa)))}${selHtml("kjp.k.lambat", esc(L(k.paling_lambat)))}${selHtml("kjp.k.tunda", esc(L(k.bila_tertunda)))}</tr>`).join("")) });
}

function gambarKepala() {
  const p = I?.program.find((x) => x.kajian.some((k) => k.kode === kode)), a = D.posisi.angka;
  for (const id of ["judul", "kjpLead", "kjpEy"]) $(id).removeAttribute("data-i18n");
  $("judul").textContent = t("kjp.n." + kode);
  $("kjpEy").textContent = p ? t("kjp.program_no", { n: angka(p.no), nama: L(p.nama) }) : t("kjp.eyebrow");
  $("kjpLead").textContent = L(D.posisi.ringkas);
  document.title = `${t("kjp.n." + kode)} | ${t("kjp.title")}`;
  khUbin("kjpUbin", a.slice(0, 3).map((x, i) => ({ ikon: ["sasaran", "bendera", "grafik"][i], nilai: besar(x.nilai), satuan: L(x.satuan), label: `${L(x.label)}${x.tahun ? `, ${x.tahun}` : ""}` })));
}

const LAIN = { model: "/kajian_program_model.js", uang: "/kajian_program_uang.js", tek: "/kajian_program_isi.js", pemain: "/kajian_program_jejaring.js", jalan: "/kajian_program_isi.js" };
const PANEL = [["ringkas", "ringkasan"], ["model", "grafik"], ["uang", "koper"], ["tek", "petir"], ["pemain", "sambung"], ["jalan", "linimasa"]];
const siap = new Set();
const ctx = () => ({ kode, D, mata, program: I?.program.find((x) => x.kajian.some((k) => k.kode === kode)) ?? null });
async function isiPanel(k, i) {
  if (siap.has(k)) return;
  siap.add(k);
  if (k === "ringkas") return ringkasan();
  const m = await import(LAIN[k]);
  await m.pasang($("kjpP" + (i + 1)), ctx(), k);
}

await mulaiHalaman();
try {
  if (kode) {
    [D, I] = await Promise.all([muat(encodeURIComponent(kode)), muat("indeks").catch(() => null)]);
    $("kjpIndeks").hidden = true; $("kjpRinci").hidden = false;
    gambarKepala();
    const tab = tabHalaman("kjpTab", { label: "kjp.tab", tab: PANEL.map(([k, ik], i) => ({ k, ikon: ik, teks: "kjp.tab." + k, panel: "kjpP" + (i + 1), muat: () => isiPanel(k, i) })) });
    const ulang = () => { siap.clear(); tab.buka($("kjpTab").querySelector('[aria-selected="true"]').dataset.tab); };
    const tandai = () => { for (const b of $("kjpMata").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.mata === mata)); };
    tandai();
    $("kjpMata").addEventListener("click", (e) => {
      const b = e.target.closest("[data-mata]"); if (!b || b.dataset.mata === mata) return;
      mata = b.dataset.mata; tandai(); // chrome urgent
      try { localStorage.setItem("jm-kjp-mata", mata); } catch { /* tanpa simpanan */ }
      nanti(ulang);
    });
    document.addEventListener("jm:bahasa", () => nanti(() => { gambarKepala(); ulang(); }));
  } else {
    I = await muat("indeks");
    gambarIndeks();
    document.addEventListener("jm:bahasa", () => nanti(gambarIndeks));
  }
} catch (e) { $("kjpIndeks").hidden = false; $("kjpRinci").hidden = true; $("kjpIndeks").innerHTML = kode ? `${kosongHtml("kjp.tak_ada")}<p class="pnr-taut pnr-tengah"><a class="jm-tbl" href="/kajian-program">${esc(t("kjp.semua"))}</a></p>` : galatHtml("umum", true); }
