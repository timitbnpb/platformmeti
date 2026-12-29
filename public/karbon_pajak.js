/* /karbon tab Pajak dan daya saing: simulasi pajak karbon yang bisa digeser, perbandingan harga karbon, CBAM, pelajaran, dan usulan.
   Dimuat saat tab dibuka. Data /data/karbon_pajak.json (scripts/pipa/karbon_pusat_data.mjs); rumus /inti/karbon_pajak_rumus.js. */
import { t, tanggal } from "/i18n.js";
import { esc, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { hlHtml } from "/inti/aksi_ex.js";
import { batangHtml, pasangBar, pil } from "/analisis.js";
import { L, N, Na, srcHtml, ketHtml, lipatHtml, tabelHtml, butirHtml } from "/inti/riset_ui.js";
import { hitungPajak } from "/inti/karbon_pajak_rumus.js";

const GESER = [["tarifRpPerKg", "rs.pj.tarif", 30, 200, 5, 1], ["porsiKena", "rs.pj.kena", 0, 100, 5, 100], ["batasGratisTPerMwh", "rs.pj.batas", 0, 1.2, 0.05, 1], ["porsiDiteruskan", "rs.pj.terus", 0, 100, 5, 100]];

/** golongan subsidi ditahan (porsi 0); yang lain mengikuti geseran "diteruskan" */
export const hitungLayar = (sim, m) => hitungPajak({ ...m, golongan: sim.golongan.map((g) => ({ id: g.id, tarifRpPerKwh: g.tarifRpPerKwh, kwhBulan: g.kwhBulan, porsiDiteruskan: g.subsidi ? 0 : m.porsiDiteruskan })) });

export function pajakHtml(d) {
  const pj = d.pajak, s = pj.simulasi, k = d.kaitan, c = k.cbam, md = s.masukan_dasar;
  const sim = exHtml({ id: "ex-pajak", ikon: "tag", topik: t("rs.pj.ey"), judulHtml: "", subHtml: esc(L(pj.status.isi)) + " " + srcHtml(pj.status.sumber, pj.status.sumber_tambahan),
    isiHtml: `<p class="kb-est">${pil("an.est")}<span>${esc(L(s.asumsi))}</span></p>
      <div class="kb-ds"><div class="kb-ds-in"><div class="jm-seg" role="group" aria-label="${esc(t("rs.pj.skenario"))}">${s.skenario.map((x) => `<button type="button" data-sk="${esc(x.id)}"><span>${esc(L(x.nama))}</span></button>`).join("")}</div>
      ${GESER.map(([id, label, min, maks, langkah]) => `<label class="kb-rng"><span>${esc(t(label))}</span><output data-out="${esc(id)}"></output><input type="range" data-g="${esc(id)}" min="${esc(min)}" max="${esc(maks)}" step="${esc(langkah)}"></label>`).join("")}
      <div class="kb-impas"><span>${esc(t("rs.pj.penerimaan"))}</span><b data-h="terima"></b></div><div class="kb-impas"><span>${esc(t("rs.pj.kwh"))}</span><b data-h="naik"></b></div><div class="kb-impas"><span>${esc(t("rs.pj.ditahan"))}</span><b data-h="tahan"></b></div></div>
      <div class="kb-ds-bar"><div data-h="gol"></div><p class="jm-bantu">${esc(L(s.catatan_golongan))}</p><p class="jm-bantu">${esc(t("rs.pj.tarif_sumber"))} ${srcHtml(s.golongan[0].sumber_tarif)}</p>`
      + lipatHtml(t("rs.pj.anggapan"), tabelHtml([t("rs.pj.golongan"), t("rs.pj.kwhbln"), "Rp/kWh"], s.golongan.map((g) => [esc(L(g.label ?? g.id)), esc(N(g.kwhBulan)), esc(Na(g.tarifRpPerKwh))]))) + `</div></div>`
      + lipatHtml(t("rs.pj.masukan"), tabelHtml([t("rs.pj.m"), t("rs.nilai"), t("rs.sumber")], [["emisi_pltu_tco2e", md.emisi_pltu_tco2e], ["produksi_pltu_mwh", md.produksi_pltu_mwh], ["faktor_emisi", md.faktor_emisi], ["penjualan_pln", md.penjualan_pln]].map(([id, x]) => [esc(t("rs.pj.m." + id)), `${esc(N(x.nilai, x.nilai < 10 ? 3 : 0))} ${esc(L(x.satuan))} (${esc(String(x.tahun))}${x.tanda ? ", EST" : ""})`, srcHtml(x.sumber)]))
        + ketHtml(L(pj.dasar_hukum.isi)) + `<p class="jm-bantu">${srcHtml(pj.dasar_hukum.sumber, pj.tarif.sumber)}</p>` + ketHtml(L(pj.cakupan.isi)) + `<p class="jm-bantu">${esc(`${t("rs.pj.proyeksi")}: Rp ${N(pj.proyeksi_penerimaan.nilai / 1e9)} ${t("rs.miliar")} (${pj.proyeksi_penerimaan.tahun}). ${L(pj.proyeksi_penerimaan.catatan)}`)} ${srcHtml(pj.proyeksi_penerimaan.sumber)}</p>`) });
  const hg = exHtml({ id: "ex-harga-karbon", ikon: "tag", topik: t("rs.hg.ey"), judulHtml: hlHtml("rs.hg.j", `${N(k.harga_idr_per_t.at(-1).nilai.nilai / k.harga_idr_per_t[0].nilai.nilai, 0)}x`), subHtml: esc(L(k.bursa_dan_pajak.isi)) + " " + srcHtml(k.bursa_dan_pajak.sumber),
    isiHtml: batangHtml(k.harga_idr_per_t.map((x, i) => ({ id: String(i), label: L(x.nama), bagian: [{ nilai: x.nilai.nilai, kelas: i ? "kb-b-gr" : "kb-b-pt" }], teks: `Rp ${N(x.nilai.nilai)}` })), { label: t("rs.hg.label") }) + `<p class="jm-bantu">${k.harga_idr_per_t.map((x) => srcHtml(x.nilai.sumber)).join("; ")}</p>`
      + lipatHtml("CBAM", `<p>${esc(L(c.aturan))} ${srcHtml(c.sumber)}</p>` + tabelHtml([t("rs.hg.butir"), t("rs.nilai"), t("rs.sumber")], [
        ...["besi_baja_t", "besi_baja_eur", "aluminium_t", "aluminium_eur"].map((id) => [id, c.ekspor_indonesia[id]]), ...["baja_setengah_jadi", "aluminium"].map((id) => ["bawaan_" + id, c.nilai_bawaan[id]]), ["contoh", c.contoh_selisih],
      ].map(([id, x]) => [esc(t("rs.cb." + id)), `${esc(N(x.nilai, Number.isInteger(x.nilai) ? 0 : 2))} ${esc(L(x.satuan))} (${esc(String(x.tahun))}${x.tanda ? ", EST" : ""})${x.catatan ? ketHtml(L(x.catatan)) : ""}`, srcHtml(x.sumber)]))
        + `<p>${esc(L(c.potongan_pajak_indonesia.isi))} ${srcHtml(c.potongan_pajak_indonesia.sumber)}</p>`) });
  const nanti = exHtml({ id: "ex-usul-karbon", ikon: "metode", topik: t("rs.us.ey"), judulHtml: hlHtml("rs.us.j", String(d.usulan.length)), subHtml: esc(t("rs.analisis")),
    isiHtml: `<ol>${d.usulan.map((u) => `<li>${esc(L(u.usul))}</li>`).join("")}</ol>`
      + lipatHtml(t("rs.us.urutan"), butirHtml(pj.urutan_penerapan.map((u) => `<li><b>${esc(u.tahun)}</b> ${esc(L(u.langkah))}</li>`)))
      + lipatHtml(t("rs.us.pakai"), tabelHtml([t("rs.us.pilihan"), t("rs.us.untung"), t("rs.us.rugi")], pj.pemakaian_penerimaan.map((u) => [esc(L(u.judul)), esc(L(u.untung)), esc(L(u.rugi))])))
      + lipatHtml(t("rs.us.pelajaran"), butirHtml(pj.pelajaran.map((u) => `<li><b>${esc(L(u.negara))}.</b> ${esc(L(u.isi))} ${srcHtml(u.sumber, u.sumber_tambahan)}</li>`)))
      + ketHtml(`${t("rs.diperiksa")} ${tanggal(d.dibangun_pada)}`) });
  return sim + hg + nanti;
}

function pasangSimulasi(el, d, m) {
  const s = d.pajak.simulasi, ex = el.querySelector("#ex-pajak");
  const tampil = () => {
    const h = hitungLayar(s, m);
    for (const [id, , , , , skala] of GESER) { ex.querySelector(`[data-g="${id}"]`).value = m[id] * skala; ex.querySelector(`[data-out="${id}"]`).textContent = id === "tarifRpPerKg" ? `Rp ${N(m[id])}/kg` : id === "batasGratisTPerMwh" ? `${N(m[id], 2)} t/MWh` : `${N(m[id] * skala)}%`; }
    const terima = `Rp ${N(h.penerimaanRp / 1e9)} ${t("rs.miliar")}`, naik = `Rp ${N(h.kenaikanRpPerKwh, 2)}/kWh`;
    ex.querySelector('[data-h="terima"]').textContent = terima; ex.querySelector('[data-h="naik"]').textContent = naik;
    ex.querySelector('[data-h="tahan"]').textContent = `Rp ${N(h.tidakDiteruskanRp / 1e9)} ${t("rs.miliar")}`;
    ex.querySelector(".jm-ex-j").innerHTML = hlHtml("rs.pj.j", terima, { naik });
    const gol = ex.querySelector('[data-h="gol"]');
    gol.innerHTML = batangHtml(h.golongan.map((g) => ({ id: g.id, label: L(s.golongan.find((x) => x.id === g.id).label ?? g.id), bagian: [{ nilai: g.persenTagihan, kelas: "kb-b-pt" }], teks: `${N(g.persenTagihan, 1)}% (Rp ${N(g.kenaikanRpBulan)})` })), { label: t("rs.pj.gol"), satuan: "%", maks: Math.max(2, ...h.golongan.map((g) => g.persenTagihan)) * 1.5 });
    pasangBar(gol);
    for (const b of ex.querySelectorAll("[data-sk]")) b.setAttribute("aria-pressed", String(Object.entries(s.skenario.find((x) => x.id === b.dataset.sk).masukan).every(([k, v]) => m[k] === v)));
  };
  ex.addEventListener("input", (e) => { const g = GESER.find((x) => x[0] === e.target.dataset.g); if (!g) return; m[g[0]] = +e.target.value / g[5]; tampil(); });
  ex.addEventListener("click", (e) => { const b = e.target.closest("[data-sk]"); if (!b) return; Object.assign(m, s.skenario.find((x) => x.id === b.dataset.sk).masukan); tampil(); });
  tampil();
}

export async function pasang(el) {
  let d;
  try { d = await fetch("/data/karbon_pajak.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }); } catch { el.innerHTML = galatHtml("layanan", true); return; }
  const m = { ...d.pajak.simulasi.skenario[0].masukan };
  const gambar = () => { el.innerHTML = pajakHtml(d); pasangBar(el); pasangSimulasi(el, d, m); };
  gambar();
  document.addEventListener("jm:bahasa", gambar);
}
