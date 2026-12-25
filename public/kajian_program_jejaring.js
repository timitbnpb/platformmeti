/* Tab Pemain dan kerja sama di /kajian-program: graf jejaring pemain satu program (saring jenis pemain dan jenis hubungan, pilih simpul
   untuk menyorot tetangganya dan membaca rinciannya), tabel padanannya, peran tiap pihak, bentuk kerja sama, dan peluang pengembangan.
   Tata letak pegas dihitung sekali (tanpa pustaka, benih tetap supaya gambar sama tiap kali). INP: sorot dan saringan hanya menukar kelas. */
import { t, angka, tanggal } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { L, rujukHtml } from "/kajian_program_alat.js";

const JENIS = ["pemerintah", "bumn", "swasta", "pendana", "riset", "asosiasi", "masyarakat", "internasional"];
const IK_JENIS = { pemerintah: "parlemen", bumn: "gedung", swasta: "pabrik", pendana: "koper", riset: "labu", asosiasi: "perisai", masyarakat: "orang", internasional: "globe" };
const W = 1000, H = 600;

function tata(simpul, tautan) {
  let r = 7;
  const acak = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const P = simpul.map((n) => ({ n, x: W / 2 + (acak() - 0.5) * 600, y: H / 2 + (acak() - 0.5) * 380, vx: 0, vy: 0 })), ix = new Map(P.map((p, i) => [p.n.id, i]));
  const E = tautan.map((e) => [ix.get(e.dari), ix.get(e.ke)]);
  for (let it = 0; it < 260; it++) {
    const kuat = 1 - it / 280;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, d2 = dx * dx + dy * dy + 40, f = 9000 / d2, d = Math.sqrt(d2); P[i].vx += (dx / d) * f; P[i].vy += (dy / d) * f; P[j].vx -= (dx / d) * f; P[j].vy -= (dy / d) * f; }
    for (const [a, b] of E) { const dx = P[b].x - P[a].x, dy = P[b].y - P[a].y, d = Math.sqrt(dx * dx + dy * dy) + 0.01, f = (d - 130) * 0.02; P[a].vx += (dx / d) * f; P[a].vy += (dy / d) * f; P[b].vx -= (dx / d) * f; P[b].vy -= (dy / d) * f; }
    for (const p of P) { p.vx += (W / 2 - p.x) * 0.003; p.vy += (H / 2 - p.y) * 0.005; p.x = Math.min(W - 90, Math.max(90, p.x + p.vx * kuat)); p.y = Math.min(H - 30, Math.max(24, p.y + p.vy * kuat)); p.vx *= 0.6; p.vy *= 0.6; }
  }
  return new Map(P.map((p) => [p.n.id, p]));
}

export function pasang(el, { D }) {
  el.kjpBatal?.abort(); el.kjpBatal = new AbortController();
  const G = D.jejaring, srcHtml = (ids) => rujukHtml(ids, D.sumber), per = new Map(G.simpul.map((n) => [n.id, n])), pos = tata(G.simpul, G.tautan);
  const derajat = new Map(); for (const e of G.tautan) for (const k of [e.dari, e.ke]) derajat.set(k, (derajat.get(k) || 0) + 1);
  const jenisAda = JENIS.filter((j) => G.simpul.some((n) => n.jenis === j)), hubAda = [...new Set(G.tautan.map((e) => e.jenis))];
  const S = { jenis: new Set(jenisAda), hub: new Set(hubAda), pilih: null };
  const pusat = [...derajat].sort((a, b) => b[1] - a[1])[0];
  const pendek = (s) => (s.length > 26 ? s.slice(0, 25) + "..." : s);

  const garisHtml = (e, i) => { const a = pos.get(e.dari), b = pos.get(e.ke); return `<line class="kjp-sisi" data-i="${Number(i)}" data-a="${esc(e.dari)}" data-b="${esc(e.ke)}" data-hub="${esc(e.jenis)}" x1="${Number(a.x.toFixed(1))}" y1="${Number(a.y.toFixed(1))}" x2="${Number(b.x.toFixed(1))}" y2="${Number(b.y.toFixed(1))}"><title>${esc(`${per.get(e.dari).nama}: ${t("kjp.hub." + e.jenis)} ${per.get(e.ke).nama}`)}</title></line>`; };
  const simpulHtml = (n) => { const p = pos.get(n.id), rr = 7 + Math.sqrt(derajat.get(n.id) || 1) * 3; return `<g class="kjp-simpul" data-id="${esc(n.id)}" data-jenis="${esc(n.jenis)}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(n.nama)}"><circle class="an-s${Number(JENIS.indexOf(n.jenis) % 7)}" cx="${Number(p.x.toFixed(1))}" cy="${Number(p.y.toFixed(1))}" r="${Number(rr.toFixed(1))}"><title>${esc(`${n.nama}: ${t("kjp.jn." + n.jenis)}, ${t("kjp.n_hubungan", { n: angka(derajat.get(n.id) || 0) })}`)}</title></circle><text x="${Number(p.x.toFixed(1))}" y="${Number((p.y + rr + 13).toFixed(1))}" text-anchor="middle">${esc(pendek(n.nama))}</text></g>`; };
  const chipHtml = (grup, k, teks, n, ik) => `<button type="button" data-${esc(grup)}="${esc(k)}" aria-pressed="true">${ik ? ikon(ik, 16) : ""}<span>${esc(teks)}</span><small>${angka(n)}</small></button>`;
  const tabelHtml = () => `<div class="jm-gulir"><table class="jm-tabel kjp-tabel"><thead><tr>${["asal", "hubungan", "tujuan", "ket"].map((k) => `<th scope="col">${esc(t("kjp.k." + k))}</th>`).join("")}</tr></thead><tbody>${G.tautan.map((e) => `<tr><td data-label="${esc(t("kjp.k.asal"))}">${esc(per.get(e.dari).nama)}</td><td data-label="${esc(t("kjp.k.hubungan"))}">${esc(t("kjp.hub." + e.jenis))}</td><td data-label="${esc(t("kjp.k.tujuan"))}">${esc(per.get(e.ke).nama)}</td><td data-label="${esc(t("kjp.k.ket"))}">${esc(L(e.ket))} ${srcHtml(e.sumber)}</td></tr>`).join("")}</tbody></table></div>`;
  const hubunganHtml = (e, n) => { const keluar = e.dari === n.id, lain = per.get(keluar ? e.ke : e.dari); return `<li><span class="pnr-tek">${esc(t(keluar ? "kjp.hub." + e.jenis : "kjp.hub_dari", { hub: t("kjp.hub." + e.jenis) }))}</span> <button type="button" class="kjp-taut-simpul" data-ke="${esc(lain.id)}">${esc(lain.nama)}</button><p>${esc(L(e.ket))} ${srcHtml(e.sumber)}</p></li>`; };
  const panelHtml = (n) => (n ? `<h3>${ikon(IK_JENIS[n.jenis] || "orang", 18)}<span>${esc(n.nama)}</span></h3><p class="pnr-tanda"><span class="jm-pil">${esc(t("kjp.jn." + n.jenis))}</span>${n.org_id ? `<a class="jm-tbl jm-tbl-kecil" href="/o/${encodeURIComponent(n.org_id)}">${ikon("direktori", 16)}<span>${esc(t("kjp.profil_org"))}</span></a>` : ""}</p><p>${esc(L(n.peran))}</p><h4>${esc(t("kjp.n_hubungan", { n: angka(derajat.get(n.id) || 0) }))}</h4><ul class="kjp-hub">${G.tautan.filter((e) => e.dari === n.id || e.ke === n.id).map((e) => hubunganHtml(e, n)).join("")}</ul>` : `<p class="jm-bantu">${esc(t("kjp.pilih_simpul"))}</p>`);

  const PIHAK_IK = { "pemerintah-pusat": "parlemen", pemda: "wilayah", bumn: "gedung", swasta: "pabrik", "lembaga-keuangan": "koper", "petani-koperasi-masyarakat": "orang", "perguruan-tinggi": "wisuda", "asosiasi-meti": "perisai", "mitra-luar": "globe" };
  const peranHtml = (p) => `<article class="pnr-terap${p.pihak === "asosiasi-meti" ? " kjp-meti" : ""}"><header><h3>${ikon(PIHAK_IK[p.pihak] || "orang", 18)} ${esc(PIHAK_IK[p.pihak] ? t("kjp.pihak." + p.pihak) : p.pihak)} ${srcHtml(p.sumber)}</h3></header><ul class="kjp-daftar">${p.tugas.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul><p class="kjp-bila"><b>${esc(t("kjp.k.ukuran"))}</b> ${esc(L(p.ukuran))}</p></article>`;
  const butirHtml = (kunci, v) => (L(v) ? `<div><dt>${esc(t(kunci))}</dt><dd>${esc(L(v))}</dd></div>` : "");
  const kerjaHtml = (k) => `<details class="kjp-lipat"><summary><b>${esc(L(k.bentuk))}</b><span class="jm-bantu">${esc(L(k.pihak))}</span></summary><div class="kjp-lipat-isi"><p>${esc(L(k.isi))} ${srcHtml(k.sumber)}</p><dl class="pnr-butir">${butirHtml("kjp.k.timbal", k.manfaat_timbal_balik)}${butirHtml("kjp.k.prasyarat", k.prasyarat)}${butirHtml("kjp.k.langkah1", k.langkah_pertama)}${butirHtml("kjp.k.contoh", k.contoh)}</dl></div></details>`;
  const kembangHtml = (x) => `<li><h4>${esc(L(x.peluang))} ${srcHtml(x.sumber)}</h4><p><b>${esc(L(x.ukuran))}</b></p><p class="jm-bantu">${esc(L(x.kapan))}. ${esc(L(x.syarat))}</p></li>`;
  const tingkatHtml = (k) => { const a = D.pengembangan.filter((x) => x.tingkat === k); return a.length ? `<div><h3>${esc(t("kjp.tingkat." + k))} <small>${angka(a.length)}</small></h3><ul>${a.map((x, i) => kembangHtml(x, i)).join("")}</ul></div>` : ""; };

  el.innerHTML = exHtml({ id: "kjp-jejaring", ikon: "sambung", topik: t("kjp.ey.jejaring"), judulHtml: esc(t("kjp.j.jejaring", { n: angka(G.simpul.length), m: angka(G.tautan.length), pusat: per.get(pusat[0]).nama, k: angka(pusat[1]) })), subHtml: esc(t("kjp.s.jejaring")),
    isiHtml: `<div class="jm-seg pnr-saring" id="kjjJenis" role="group" aria-label="${esc(t("kjp.saring_jenis"))}">${jenisAda.map((j) => chipHtml("jenis", j, t("kjp.jn." + j), G.simpul.filter((n) => n.jenis === j).length, IK_JENIS[j])).join("")}</div>
      <div class="jm-seg kjp-saring2" id="kjjHub" role="group" aria-label="${esc(t("kjp.saring_hub"))}">${hubAda.map((h) => chipHtml("hub", h, t("kjp.hub." + h), G.tautan.filter((e) => e.jenis === h).length)).join("")}</div>
      <div class="kjp-graf"><div class="kjp-kanvas" id="kjjKanvas"><svg class="jm-gx kjp-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(t("kjp.graf"))}">${G.tautan.map((x, i) => garisHtml(x, i)).join("")}${G.simpul.map((x, i) => simpulHtml(x, i)).join("")}</svg></div><aside class="kjp-panel" id="kjjPanel" aria-live="polite">${panelHtml(null)}</aside></div>
      <details class="an-cara"><summary>${ikon("tabel", 16)}${esc(t("kjp.tabel_hubungan", { n: angka(G.tautan.length) }))}</summary>${tabelHtml()}</details>`,
      kakiHtml: `${srcHtml([...new Set(G.tautan.flatMap((e) => e.sumber ?? []))])} ${esc(tanggal(D.dibangun_pada))}` })
    + exHtml({ id: "kjp-peran", ikon: "orang", topik: t("kjp.ey.peran"), judulHtml: esc(t("kjp.j.peran", { n: angka(D.peran.length) })), subHtml: esc(t("kjp.s.peran")), isiHtml: `<div class="pnr-daftar kjp-tiga">${D.peran.map((x, i) => peranHtml(x, i)).join("")}</div>` })
    + exHtml({ id: "kjp-kerja", ikon: "rantai", topik: t("kjp.ey.kerja"), judulHtml: esc(t("kjp.j.kerja", { n: angka(D.kerja_sama.length) })), subHtml: esc(t("kjp.s.kerja")), isiHtml: `<div class="kjp-lipat-deret">${D.kerja_sama.map((x, i) => kerjaHtml(x, i)).join("")}</div>` })
    + exHtml({ id: "kjp-kembang", ikon: "sasaran", topik: t("kjp.ey.kembang"), judulHtml: esc(t("kjp.j.kembang", { n: angka(D.pengembangan.length) })), isiHtml: `<div class="kjp-kembang">${["dekat", "menengah", "jauh"].map((x, i) => tingkatHtml(x, i)).join("")}</div>` });

  const svg = el.querySelector(".kjp-svg");
  function terapkan() { // hanya menukar kelas: tidak ada tata ulang
    const tampil = (n) => S.jenis.has(per.get(n).jenis), tetangga = new Set(S.pilih ? [S.pilih] : []);
    for (const l of svg.querySelectorAll(".kjp-sisi")) { const ok = S.hub.has(l.dataset.hub) && tampil(l.dataset.a) && tampil(l.dataset.b), kena = ok && S.pilih && (l.dataset.a === S.pilih || l.dataset.b === S.pilih); l.classList.toggle("kjp-sembunyi", !ok); l.classList.toggle("kjp-sorot", !!kena); if (kena) { tetangga.add(l.dataset.a); tetangga.add(l.dataset.b); } }
    for (const g of svg.querySelectorAll(".kjp-simpul")) { g.classList.toggle("kjp-sembunyi", !tampil(g.dataset.id)); g.classList.toggle("kjp-redup", !!S.pilih && !tetangga.has(g.dataset.id)); g.setAttribute("aria-pressed", String(g.dataset.id === S.pilih)); }
  }
  const pilih = (id) => { S.pilih = S.pilih === id ? null : id; terapkan(); el.querySelector("#kjjPanel").innerHTML = panelHtml(per.get(S.pilih)); };
  const o = { signal: el.kjpBatal.signal };
  el.addEventListener("click", (e) => {
    const c = e.target.closest("button[data-jenis], button[data-hub]"), g = e.target.closest(".kjp-simpul"), ke = e.target.closest("[data-ke]");
    if (c) { const set = c.dataset.jenis ? S.jenis : S.hub, k = c.dataset.jenis || c.dataset.hub; set.has(k) ? set.delete(k) : set.add(k); c.setAttribute("aria-pressed", String(set.has(k))); terapkan(); }
    else if (g) pilih(g.dataset.id);
    else if (ke) { S.pilih = null; pilih(ke.dataset.ke); }
  }, o);
  el.addEventListener("keydown", (e) => { const g = e.target.closest?.(".kjp-simpul"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pilih(g.dataset.id); } }, o);
}
