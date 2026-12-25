/* Tab "Integritas" pada /karbon: bendera "perlu verifikasi" per proyek karbon (data publik, bahasa netral). Dipasang: integritas(elemen).
   Bendera bukan tuduhan; tiap bendera memuat fakta, sumber, tanggal, dan tombol hak jawab (formulir koreksi). */
import { esc, ikon } from "/inti/umum.js";
import { t, tanggal } from "/i18n.js";
import { exHtml, pilihHtml, hitungHtml } from "/inti/komponen.js";
import { aksiHtml, hlHtml } from "/inti/aksi_ex.js";
import { bukaKoreksi } from "/inti/koreksi.js";
import { muatJson, pilTingkat, pasangCss } from "/klaim_lahan_ui.js";
import { batangHtml, pasangBar } from "/analisis.js";

const registriHtml = (r) => (r.registri || []).map((x) => esc(`${x.nama} ${x.id || ""}`.trim())).join(", ");

const RANK = { tinggi: 3, perhatian: 2, info: 1 };

/* murni:mulai (diuji tests/karbon-industri_grafik.test.mjs) */
/* jumlah proyek per jenis bendera, urut terbanyak; jenis tanpa temuan dipisah */
const barisBendera = (hitung, jenis) => ({
  rows: Object.entries(hitung ?? {}).filter(([, n]) => Number.isFinite(n) && n > 0).sort((a, b) => b[1] - a[1]),
  nihil: (jenis ?? []).map((j) => j.id).filter((id) => !(hitung?.[id] > 0)),
});
/* murni:selesai */

export async function integritas(el) {
  pasangCss();
  let D, K;
  try { [D, K] = await Promise.all([muatJson("/data/integritas_karbon.json"), muatJson("/data/klaim_lahan.json")]); } catch (e) { el.innerHTML = `<p class="kl2-kos">${esc(t("kl2.i.gagal"))}</p>`; return; }
  const tk = Object.fromEntries(D.jenis.map((j) => [j.id, j.tingkat])), ik = Object.fromEntries(D.jenis.map((j) => [j.id, j.ikon]));
  const prov = (kode) => (kode ? K.provinsi[kode]?.nama || kode : "-");
  const sektor = [...new Set(D.baris.map((b) => b.sektor).filter(Boolean))].sort();
  const provs = [...new Set(D.baris.filter((b) => b.prov).map((b) => prov(b.prov)))].sort((a, b) => a.localeCompare(b));
  const filter = `<div class="kl2-saring">
    ${pilihHtml({ id: "kl2-fj", ikon: "peringatan", label: t("kl2.i.f_jenis"), opsi: [["", t("kl2.i.f_jenis"), "peringatan"], ...D.jenis.map((j) => [j.id, t("kl2.i.j." + j.id), j.ikon])] })}
    ${pilihHtml({ id: "kl2-fp", ikon: "wilayah", label: t("kl2.i.f_prov"), opsi: [["", t("kl2.i.f_prov"), "wilayah"], ...provs.map((p) => [p, prov(p), "prov:" + prov(p)])] })}
    ${pilihHtml({ id: "kl2-fs", ikon: "jenis", label: t("kl2.i.f_sektor"), opsi: [["", t("kl2.i.f_sektor"), "jenis"], ...sektor.map((s) => [s, s.replace(/[-_]/g, " "), "tek:" + s])] })}</div>`;
  const { rows: brs, nihil } = barisBendera(D.hitung, D.jenis);
  const grafik = () => `<h3 class="kl2-h2">${esc(brs.length ? t("kig.in.j", { jenis: t("kl2.i.j." + brs[0][0]), n: brs[0][1], total: D.jumlah_proyek }) : t("kl2.i.kosong"))}</h3>`
    + batangHtml(brs.map(([k, n]) => ({ id: k, label: t("kl2.i.j." + k), labelHtml: pilTingkat(tk[k], t("kl2.i.j." + k)), bagian: [{ nilai: n, kelas: "kb-b-gr" }], teks: `${n} ${t("kl2.i.proyek")}` })), { label: t("kig.in.label") })
    + `<p class="jm-bantu">${esc(t("kig.in.catatan", { tidak: D.tidak_diperiksa.map((x) => t("kl2.i.td." + x.id)).join(", "), nihil: nihil.map((k) => t("kl2.i.j." + k)).join(", ") || "-", tanggal: tanggal(D.dibangun_pada) }))}</p>`;
  const tidak = D.tidak_diperiksa.map((x) => `<p><b>${esc(t("kl2.i.td." + x.id))}</b>: ${esc(x.alasan)}</p>`).join("");
  el.innerHTML = exHtml({ id: "integritas", ikon: "perisai", topik: t("kl2.i.ey"), judulHtml: hlHtml("kl2.i.j", String(D.dengan_bendera), { total: D.jumlah_proyek }), subHtml: `${esc(t("kl2.i.sub"))} <span class="kl2-hip">${esc(t("kl2.hip"))}</span>`, aksiHtml: aksiHtml({ csv: false }),
    isiHtml: `<div id="kl2-gr">${grafik()}</div>${filter}<p class="kl2-x">${hitungHtml({ id: "kl2-n", teks: "" })}</p><div id="kl2-tbl"></div><div class="kl2-kartu kl2-atas"><h3>${ikon("info", 18)}${esc(t("kl2.i.td"))}</h3><div class="kl2-fk kl2-polos">${tidak}<p><small>${esc(D.catatan)}</small></p></div></div>` });
  const gr = el.querySelector("#kl2-gr"); pasangBar(gr);
  document.addEventListener("jm:bahasa", () => { gr.innerHTML = grafik(); pasangBar(gr); });
  const tbl = el.querySelector("#kl2-tbl"), nilai = (i) => el.querySelector(i).value;
  const gambar = () => {
    const j = nilai("#kl2-fj"), p = nilai("#kl2-fp"), s = nilai("#kl2-fs");
    const b = D.baris.filter((r) => (!p || prov(r.prov) === p) && (!s || r.sektor === s) && (!j || r.bendera.some((x) => x.jenis === j)))
      .sort((a, c) => Math.max(0, ...c.bendera.map((x) => RANK[tk[x.jenis]])) - Math.max(0, ...a.bendera.map((x) => RANK[tk[x.jenis]])) || a.nama.localeCompare(c.nama));
    el.querySelector("#kl2-n").textContent = t("kl2.i.n", { n: b.length });
    tbl.innerHTML = b.length ? `<table class="jm-tabel kl2-tbl"><colgroup><col class="kl2-k1"><col class="kl2-k2"><col class="kl2-k3"></colgroup><thead><tr><th>${esc(t("kl2.i.c_proyek"))}</th><th>${esc(t("kl2.i.c_wilayah"))}</th><th>${esc(t("kl2.i.c_bendera"))}</th></tr></thead><tbody>${b.map((r) => `<tr data-id="${esc(r.id)}" tabindex="0"><td><b>${esc(r.nama)}</b><br><small class="kl2-x">${registriHtml(r)}</small></td><td>${esc(prov(r.prov))}${r.sektor ? `<br><small class="kl2-x">${esc(r.sektor.replace(/[-_]/g, " "))}</small>` : ""}</td><td><div class="kl2-bn">${r.bendera.map((x) => pilTingkat(tk[x.jenis], t("kl2.i.j." + x.jenis))).join("")}</div></td></tr>`).join("")}</tbody></table>` : `<p class="kl2-kos">${esc(t("kl2.i.kosong"))}</p>`;
  };
  el.addEventListener("change", (e) => { if (e.target.id?.startsWith("kl2-f")) gambar(); });
  const rinci = (id) => {
    const r = D.baris.find((x) => x.id === id); if (!r) return;
    const d = document.createElement("dialog"); d.className = "kl2-bd";
    d.innerHTML = `<article><header><h2 class="kl2-h2">${esc(r.nama)}</h2><small class="kl2-x">${esc([(r.registri || []).map((x) => `${x.nama} ${x.id || ""}`.trim()).join(", "), r.prov ? prov(r.prov) : ""].filter(Boolean).join(" - "))}</small></header>
      ${r.bendera.map((x) => `<div class="kl2-fk">${pilTingkat(tk[x.jenis], t("kl2.i.j." + x.jenis))}<p>${esc(x.fakta)}</p><small>${esc(t("kl2.i.sumber"))}: ${x.sumber.url ? `<a href="${esc(x.sumber.url)}" target="_blank" rel="noopener noreferrer">${esc(x.sumber.judul)}</a>` : esc(x.sumber.judul)} - ${esc(tanggal(x.tanggal))} - ${esc(t("kl2.i.perlu"))}</small></div>`).join("")}
      <p class="kl2-x">${esc(t("kl2.i.hak_jawab"))}</p>
      <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-k="1">${ikon("ubah", 16)} ${esc(t("kl2.i.koreksi"))}</button><button type="button" class="jm-tbl" data-x="1">${esc(t("jm.tutup"))}</button></div></article>`;
    d.addEventListener("click", (e) => { if (e.target.closest("[data-x]") || e.target === d) d.close(); if (e.target.closest("[data-k]")) { d.close(); bukaKoreksi({ entitas: "proyek", id: r.id, nama: r.nama }); } });
    d.addEventListener("close", () => d.remove()); document.body.append(d); d.showModal();
  };
  tbl.addEventListener("click", (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) rinci(tr.dataset.id); });
  tbl.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) { const tr = e.target.closest("tr[data-id]"); if (tr) rinci(tr.dataset.id); } });
  gambar();
}
