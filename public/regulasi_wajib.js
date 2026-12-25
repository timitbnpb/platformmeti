/* Tab "Kewajiban" dan "RUU EBET" di /regulasi (RANCANGAN-INDUK-100 butir 79 dan 80, dimuat malas).
   Data: /data/kewajiban_regulasi.json dan /data/ruu_ebet.json (teks tiga bahasa). Kewajiban adalah rangkuman, bukan daftar lengkap: tiap butir menaut ke pasal
   dan naskah resminya. RUU: nomor pasal dan usulan METI yang bernilai null ditulis apa adanya ("belum dapat diperiksa", "belum ada dokumen METI terbit"), tidak ditebak.
   Semua teks data lewat esc(). */
import { t, bahasa, tanggal } from "/i18n.js";
import { esc, ikon, hantuHtml, galatHtml, nanti } from "/inti/umum.js";
import { exHtml, sumberHtml } from "/inti/komponen.js";
import { urlAman } from "/publik.js";

const tx = (o) => (o && typeof o === "object" ? o[bahasa()] ?? o.id ?? "" : o ?? "");
const BULAN = (n) => new Intl.DateTimeFormat(bahasa(), { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, n - 1, 1)));
const data = {};
const ambil = (nama) => (data[nama] ||= fetch(`/data/${nama}.json`).then((r) => { if (!r.ok) throw 0; return r.json(); }).catch((e) => { delete data[nama]; throw e; }));
const catatanHtml = (teks) => `<p class="kw-cat">${ikon("info", 16)}<span>${esc(teks)}</span></p>`;
const naskahHtml = (url, kunci = "rw.naskah") => (urlAman(url) ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${ikon("tautan", 14)}<span>${esc(t(kunci))}</span></a>` : "");

/* ---------- kewajiban (80) ---------- */
const dasarHtml = (k) => `<span class="rw-dasar"><a href="/regulasi?id=${encodeURIComponent(k.regulasi_id)}">${ikon("regulasi", 14)}<span>${esc(k.label || t("rw.pasal", { n: k.pasal }))}</span></a>${naskahHtml(k.sumber_url)}</span>`;
function kewajibanHtml(d) {
  const kol = ["rw.k.kewajiban", "rw.k.siapa", "rw.k.tenggat", "rw.k.dasar"].map((k) => t(k));
  const ulang = d.kewajiban.filter((k) => k.ulang?.bulan?.length);
  const kalender = `<ol class="rw-kal">${Array.from({ length: 12 }, (_, i) => i + 1).map((b) => { const butir = ulang.filter((k) => k.ulang.bulan.includes(b));
    return `<li${butir.length ? "" : ' class="rw-sepi"'}><b>${esc(BULAN(b))}</b>${butir.length ? `<ul>${butir.map((k) => `<li><a href="#rw-${esc(k.id)}">${esc(tx(k.judul))}</a></li>`).join("")}</ul>` : `<span>${esc(t("rw.kal.kosong"))}</span>`}</li>`; }).join("")}</ol>`;
  return exHtml({ id: "rw-wajib", ikon: "centang", topik: t("rw.w.ey"), judulHtml: esc(t("rw.w.j")), subHtml: esc(t("rw.w.sub")),
    aksiHtml: sumberHtml(esc(t("rw.w.sumber", { tanggal: tanggal(d.dibangun_pada) }))),
    isiHtml: catatanHtml(tx(d.keterangan)) + `<div class="jm-gulir"><table class="jm-tabel rw-t" data-urut="tidak"><thead><tr>${kol.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody>${d.kewajiban.map((k) => `<tr id="rw-${esc(k.id)}">
      <td data-l="${esc(kol[0])}"><span class="rw-sel"><b>${esc(tx(k.judul))}</b><span>${esc(tx(k.kewajiban))}</span></span></td><td data-l="${esc(kol[1])}">${esc(tx(k.siapa))}</td>
      <td data-l="${esc(kol[2])}">${esc(tx(k.tenggat))}</td><td data-l="${esc(kol[3])}">${dasarHtml(k)}</td></tr>`).join("")}</tbody></table></div>` })
    + exHtml({ id: "rw-kalender", ikon: "kalender", topik: t("rw.kal.ey"), judulHtml: esc(t("rw.kal.j")), subHtml: esc(t("rw.kal.sub")), isiHtml: kalender + catatanHtml(t("rw.kal.cat")) });
}

/* ---------- pokok bahasan RUU (79) ---------- */
function ruuHtml(d) {
  const butirHtml = (p) => `<article class="rw-ruu"><h3>${esc(tx(p.judul))}</h3><p>${esc(tx(p.isi))}</p>
    <dl class="rw-dl"><div><dt>${esc(t("rw.r.pasal"))}</dt><dd>${p.pasal ? esc(p.pasal) : `<span class="jm-pil jm-pil-warn">${esc(t("rw.r.pasal_belum"))}</span>`}</dd></div>
    <div><dt>${esc(t("rw.r.usul"))}</dt><dd>${p.usul_meti ? esc(tx(p.usul_meti)) : `<span class="jm-pil">${esc(t("rw.r.usul_belum"))}</span>`}</dd></div>
    <div><dt>${esc(t("rw.r.kedudukan"))}</dt><dd>${esc(tx(p.status))}</dd></div></dl>
    <p class="rw-kaki"><span>${esc(t("rw.r.sumber_tgl", { tgl: tanggal(p.sumber_tanggal) }))}</span>${naskahHtml(p.sumber_url, "rw.r.sumber")}</p></article>`;
  return exHtml({ id: "rw-ruu", ikon: "palu", topik: t("rw.r.ey"), judulHtml: esc(tx(d.judul)), subHtml: esc(tx(d.status)), aksiHtml: sumberHtml(esc(t("rw.r.sumber_cat", { tanggal: tanggal(d.dibangun_pada) }))),
    isiHtml: catatanHtml(tx(d.keterangan)) + `<div class="rw-ruu-kisi">${d.perubahan.map((p) => butirHtml(p)).join("")}</div><p class="jm-bantu"><a href="/regulasi?id=lokal-431">${esc(t("rw.r.ke_regulasi"))}</a></p>` });
}

const PANEL = [["panelKewajiban", "kewajiban_regulasi", kewajibanHtml], ["panelRuu", "ruu_ebet", ruuHtml]];
async function gambar() {
  for (const [id, nama, html] of PANEL) {
    const el = document.getElementById(id);
    if (!el) continue;
    if (!el.firstChild) el.innerHTML = hantuHtml(4);
    try { const d = await ambil(nama); nanti(() => { el.innerHTML = html(d); }); } catch { el.innerHTML = galatHtml("layanan"); }
  }
}
for (const [id] of PANEL) document.getElementById(id)?.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=ulang]")) gambar(); });
document.addEventListener("jm:bahasa", gambar);
gambar();
