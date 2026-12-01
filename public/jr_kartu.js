/* /jaringan: blok kartu data tambahan (BPP, rencana EBT RUPTL, kependudukan, elektrifikasi, potensi EBT, keandalan, deret) untuk kartu sistem dan provinsi.
   Dipakai bersama oleh Kembaran (jr_peta), Bauran (jr_bauran), dan Aliran (jr_aliran). Tiap angka: status + sumber + tanggal; tren berupa sparkline SVG. */
import { t, esc, num } from "/jr_umum.js";
import { tanggal } from "/i18n.js";
import { chipSt, chipSrc } from "/jr_kj.js";

const n = (v, d) => (v == null ? "-" : num(v, d ?? (Number.isInteger(v) ? 0 : 1)));
const ids = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);
const kaki = (st, src, tgl, ekstra = "") => `<p class="kj-kaki">${chipSt(st)}${ekstra}${ids(src).map(chipSrc).join("")}${tgl ? `<span class="kj-tgl">${esc(t("kj.per", { tgl: /^\d{4}$/.test(tgl) ? tgl : tanggal(tgl) }))}</span>` : ""}</p>`;
const cat = (x) => (x ? `<p class="kj-cat">${esc(x)}</p>` : "");
const ubin = (nilai, sat, label) => `<div class="kj-ang"><b>${nilai}${sat ? ` <small>${esc(sat)}</small>` : ""}</b><span>${esc(label)}</span></div>`;
const pihak3 = (x) => (x?.bukti === "via-pihak-ketiga" ? `<span class="kj-st kj-st-est">${esc(t("kj.kt.pihak3"))}</span>` : "");

/** Garis kecil dari titik {x: tahun, y}; null jika kurang dari dua titik. */
function spark(pts, nama) {
  const v = pts.filter((p) => p.y != null).sort((a, b) => a.x - b.x);
  if (v.length < 2) return "";
  const W = 120, H = 28, lo = Math.min(...v.map((p) => p.y)), r = Math.max(...v.map((p) => p.y)) - lo || 1, x0 = v[0].x, dx = v.at(-1).x - x0 || 1;
  const xy = (p) => `${(((p.x - x0) / dx) * W).toFixed(1)},${(H - 2 - ((p.y - lo) / r) * (H - 4)).toFixed(1)}`;
  const seg = []; // garis diputus di titik patah_edisi: titik itu memulai segmen baru
  for (const p of v) { if (!seg.length || p.patah) seg.push([]); seg.at(-1).push(p); }
  const garis = seg.map((s) => (s.length > 1 ? `<polyline class="kje-gar" points="${s.map(xy).join(" ")}"/>` : "")).join("");
  const tanda = v.filter((p) => p.patah).map((p) => { const [cx, cy] = xy(p).split(","); return `<circle class="kj-patah" cx="${cx}" cy="${cy}" r="2.6"><title>${esc(p.x + ": " + t("kj.kt.patah." + p.alasan))}</title></circle>`; }).join("");
  return `<svg class="kj-spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("kj.kt.spark", { nama, dari: x0, ke: v.at(-1).x, a: n(v[0].y), b: n(v.at(-1).y) }))}">${garis}${tanda}</svg>`;
}
const pt = (arr, k) => arr.map((x) => ({ x: x.tahun, y: x[k], patah: x.patah_edisi, alasan: x.alasan }));
const adaPatah = (arr) => arr.some((x) => x.patah_edisi);
const deret = (judul, pts, akhir, sat) => {
  const s = spark(pts, judul); if (!s) return "";
  return `<div class="kj-der"><span>${esc(judul)}</span>${s}<b>${n(akhir)} <small>${esc(sat)}</small></b></div>`;
};

/** Rencana pembangkit EBT RUPTL: total, per teknologi, per status. */
function ebt(r) {
  if (!r) return "";
  const tek = Object.entries(r.per_teknologi || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li><span>${esc(t("kj.kt.tek." + k))}</span><b>${n(v)} MW</b></li>`).join("");
  const st = Object.entries(r.per_status || {}).map(([k, v]) => `<li><span>${esc(t("jr.st." + k))}</span><b>${n(v)} MW</b></li>`).join("");
  return `<section class="kj-enb"><h4>${esc(t("kj.kt.ebt.j", { periode: r.periode }))}</h4>
    <div class="kj-angs kj-angs-1">${ubin(n(r.mw_total), "MW", t("kj.kt.ebt.proyek", { n: num(r.proyek), skenario: r.skenario || "-" }))}</div>
    ${tek ? `<ul class="kj-mini">${tek}</ul>` : ""}${st ? `<ul class="kj-mini">${st}</ul>` : ""}${kaki(r.st, r.src, r.tgl)}${cat(r.catatan)}</section>`;
}

/** Batang kecil per tahun dari seri {kv: [nilai per tahun]}; dijumlahkan lintas tegangan. */
function batang(seri, awal, nama) {
  const th = Object.values(seri || {}); if (!th.length) return "";
  const tot = th[0].map((_, i) => th.reduce((a, r) => a + (r[i] || 0), 0)), mx = Math.max(1, ...tot), W = 160, H = 34, g = W / tot.length;
  const rect = tot.map((v, i) => `<rect x="${(g * i + 1).toFixed(1)}" y="${(H - (H * v) / mx).toFixed(1)}" width="${(g - 2).toFixed(1)}" height="${((H * v) / mx).toFixed(1)}"><title>${esc(awal + i + ": " + n(v))}</title></rect>`).join("");
  return `<svg class="kj-batang" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("kj.kt.rj.aria", { nama, dari: awal, ke: awal + tot.length - 1 }))}">${rect}</svg>`;
}
/** Rencana transmisi (kms) dan gardu (MVA) RUPTL per tahun. */
function jaringan(r) {
  if (!r) return "";
  return `<section class="kj-enb"><h4>${esc(t("kj.kt.rj.j", { periode: r.periode }))}</h4>
    <div class="kj-angs">${ubin(n(r.total_kms), "kms", t("kj.kt.rj.kms"))}${ubin(n(r.total_mva), "MVA", t("kj.kt.rj.mva"))}</div>
    <div class="kj-der2"><span>${esc(t("kj.kt.rj.kms"))}</span>${batang(r.kms_per_kv_per_tahun, r.tahun_awal, t("kj.kt.rj.kms"))}</div>
    <div class="kj-der2"><span>${esc(t("kj.kt.rj.mva"))}</span>${batang(r.mva_per_kv_per_tahun, r.tahun_awal, t("kj.kt.rj.mva"))}</div>
    <p class="kj-cat">${esc(t("kj.kt.rj.skenario", { skenario: r.skenario, awal: r.tahun_awal }))}</p>${kaki(r.st, r.src, r.tgl)}${cat(r.catatan)}</section>`;
}

/** Proyeksi RUPTL 2025-2034 (beban puncak, kebutuhan, penjualan; faktor beban dan pelanggan bila ada). */
function proyeksi(p) {
  if (!p?.tahun?.length) return "";
  const dr = (judul, arr, sat) => (arr?.length > 1 ? deret(judul, arr.map((v, i) => ({ x: p.tahun[i], y: v })), arr.at(-1), sat) : "");
  const a = p.skenario_ared;
  return `<section class="kj-enb"><h4>${esc(t("kj.kt.pj.j", { dari: p.tahun[0], ke: p.tahun.at(-1) }))}</h4>
    ${p.skenario ? `<p class="kj-cat">${esc(t("kj.kt.pj.skenario", { skenario: p.skenario, nama: p.nama_ruptl || "-" }))}</p>` : ""}
    ${dr(t("kj.kt.pj.beban"), p.beban_puncak_mw, "MW")}${dr(t("kj.kt.pj.kebutuhan"), p.kebutuhan_gwh, "GWh")}${dr(t("kj.kt.pj.jual"), p.penjualan_gwh, "GWh")}${dr(t("kj.kt.pj.pelanggan"), p.pelanggan, "")}${dr(t("kj.kt.pj.fb"), p.faktor_beban_pct, "%")}
    ${a ? `<p class="kj-cat">${esc(t("kj.kt.pj.ared", { a: n(a.beban_puncak_mw?.[0]), b: n(a.beban_puncak_mw?.at(-1)), nama: a.nama_ruptl || "-" }))}</p>` : ""}
    ${kaki(p.st, p.src, p.tgl)}${cat(p.ket)}${cat(p.tabel)}</section>`;
}
/** Linimasa gangguan besar per sistem (deret.gangguan_per_sistem). */
function gangguan(arr) {
  if (!arr?.length) return "";
  const li = arr.map((g) => `<li><b>${esc(tanggal(g.tanggal))}</b> <span>${esc(g.nama)}</span>${g.ringkas ? `<p class="kj-cat">${esc(g.ringkas)}</p>` : ""}${g.terdampak ? `<p class="kj-cat">${esc(t("kj.kt.gg.terdampak", { p: g.terdampak.pelanggan_teks || n(g.terdampak.pelanggan), mw: n(g.terdampak.beban_mw) }))}</p>` : ""}${kaki(g.st, [g.src, ...(g.src_tambahan || [])].join(","), g.tgl)}</li>`).join("");
  return `<section class="kj-enb"><h4>${esc(t("kj.kt.gg.j"))}</h4><ol class="kj-line">${li}</ol></section>`;
}
/** Tabel tarif golongan dan selisih terhadap BPP nasional 2020 (peringatan dari pembanding_bpp.ket). */
export function blokTarif(tr) {
  if (!tr?.golongan?.length) return "";
  const pb = tr.pembanding_bpp, b = tr.berlaku;
  const rows = tr.golongan.map((g) => `<tr><th scope="row">${esc(g.kode)}</th><td>${esc(g.golongan)} <small>${esc(g.batas_daya || "")}</small></td><td class="kj-rk-n">${n(g.harga_rp_kwh)}</td><td class="kj-rk-n">${g.selisih_bpp_rp_kwh == null ? "-" : n(g.selisih_bpp_rp_kwh)}</td><td class="kj-rk-n">${g.selisih_bpp_persen == null ? "-" : n(g.selisih_bpp_persen) + "%"}</td></tr>`).join("");
  return `<h4>${esc(t("kj.kt.tf.j"))}</h4><p class="kj-cat">${esc(t("kj.kt.tf.berlaku", { dari: tanggal(b?.dari), sampai: tanggal(b?.sampai) }))}</p>
    <div class="kj-tabel" tabindex="0" role="region" aria-label="${esc(t("kj.kt.tf.j"))}"><table class="jm-tabel"><thead><tr><th scope="col">${esc(t("kj.kt.tf.kode"))}</th><th scope="col">${esc(t("kj.kt.tf.gol"))}</th><th scope="col" class="kj-rk-n">Rp/kWh</th><th scope="col" class="kj-rk-n">${esc(t("kj.kt.tf.sel"))}</th><th scope="col" class="kj-rk-n">%</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${pb ? `<div class="kj-rk-peringatan" role="note"><p>${esc(pb.ket)}</p></div>${kaki(pb.st, pb.src, pb.tgl)}` : ""}${kaki(tr.st, tr.src, tr.tgl)}${cat(tr.catatan)}`;
}
const BAHAYA = ["banjir", "longsor", "gempabumi", "tsunami"];
/** Kartu gardu: risiko bencana IRBI 2025 per kabupaten. f = fakta {k:"risiko", v:{...}}. */
export function blokRisiko(f) {
  const v = f?.v; if (!v) return "";
  const baris = BAHAYA.map((b) => `<li><span>${esc(t("kj.kt.rs.b." + b))}</span><b>${v[b] == null ? "-" : n(v[b])}</b>${(v.tinggi || []).includes(b) ? `<span class="kj-st kj-st-est">${esc(t("kj.kt.rs.tinggi"))}</span>` : ""}</li>`).join("");
  return `<section class="kj-enb"><h4>${esc(t("kj.kt.rs.j"))}</h4><p class="kj-cat">${esc(t("kj.kt.rs.kab", { kab: v.kab || "-" }))}</p>
    <div class="kj-angs kj-angs-1">${ubin(esc(v.total_resmi || "-"), "", t("kj.kt.rs.total"))}</div><ul class="kj-mini">${baris}</ul>${kaki(f.st, f.src, f.tgl)}<p class="kj-cat">${esc(t("kj.kt.rs.cat"))}</p></section>`;
}

/** Kartu sistem: BPP 2020 dan rencana EBT RUPTL. */
export function blokSistem(ks, { agregat = null, wilayah = "", gg = null } = {}) {
  if (!ks) return "";
  const bagian = ks.provinsi_bagian?.daftar?.length ? `<section class="kj-enb">${ks.provinsi_bagian.daftar.map((x) => `<p class="kj-cat">${esc(t("kj.kt.bagian", { prov: x.nama, n: num(x.gardu), dari: num(x.dari) }))}</p>`).join("")}${cat(ks.provinsi_bagian.catatan)}</section>` : "";
  const wil = wilayah ? `<p class="kj-cat">${esc(t("kj.kt.wilayah", { w: wilayah }))}</p>` : "";
  const agr = agregat ? `<p class="kj-cat">${esc(t("kj.kt.agregat", { prov: n(agregat.total_kms_provinsi), sis: n(agregat.total_kms_kartu_sistem), sel: n(agregat.selisih_kms) }))}</p>` : "";
  const b = ks.bpp;
  const bpp = b ? `<section class="kj-enb"><h4>${esc(t("kj.kt.bpp.j"))}</h4>
    <div class="kj-angs">${ubin(b.rp_kwh_min === b.rp_kwh_maks ? n(b.rp_kwh_min, 0) : t("kj.kt.bpp.rentang", { min: n(b.rp_kwh_min, 0), maks: n(b.rp_kwh_maks, 0) }), "Rp/kWh", t("kj.kt.bpp.tahun", { tahun: b.tahun }))}${ubin(n(b.nasional_rp_kwh, 0), "Rp/kWh", t("kj.kt.bpp.nas"))}</div>
    ${deret(t("kj.kt.bpp.deret"), Object.entries(b.per_tahun || {}).map(([y, o]) => ({ x: +y, y: (o.min + o.maks) / 2 })), (b.rp_kwh_min + b.rp_kwh_maks) / 2, "Rp/kWh")}
    ${b.dikeluarkan?.length ? `<p class="kj-cat">${esc(t("kj.kt.bpp.keluar"))}</p><ul class="kj-mini">${b.dikeluarkan.map((x) => `<li><span>${esc(x.nama)}</span><b>${n(x.rp_kwh, 0)} Rp/kWh</b></li><li class="kj-cat">${esc(x.alasan)}</li>`).join("")}</ul>` : ""}
    ${kaki(b.st, b.src, b.tgl, b.ragu ? `<span class="kj-st kj-st-est">${esc(t("kj.kt.ragu"))}</span>` : "")}${cat(b.catatan)}</section>` : "";
  return wil + bagian + bpp + proyeksi(ks.proyeksi) + jaringan(ks.ruptl_jaringan) + agr + ebt(ks.ruptl_ebt) + gangguan(gg);
}

/** Kartu provinsi: penduduk, kWh per kapita, elektrifikasi, potensi EBT, keandalan, deret MVA, rencana EBT; jual = sertakan deret penjualan. */
export function blokProvinsi(kp, { jual = false, patah = "" } = {}) {
  if (!kp) return "";
  const p = kp.penduduk, k = kp.penjualan_per_kapita_kwh || kp.kwh_per_kapita, e = kp.elektrifikasi, d = e?.desa, pe = kp.potensi_ebt;
  const demo = p || k ? `<section class="kj-enb"><h4>${esc(t("kj.kt.demo.j"))}</h4><div class="kj-angs">${p ? ubin(n(p.jiwa), "", t("kj.kt.penduduk", { tahun: p.tahun })) : ""}${k ? ubin(n(k.kwh), "kWh", t("kj.kt.kapita")) : ""}</div>
    ${p ? kaki(p.st, p.src, p.tgl, pihak3(p)) : ""}${k ? kaki(k.st, k.src, k.tgl, pihak3(k)) : ""}${k ? cat(t("kj.kt.kapita_cat")) : ""}${cat(k?.catatan_tahun ? t("kj.kt.catatan_tahun", { c: k.catatan_tahun }) : "")}</section>` : "";
  const elek = e ? `<section class="kj-enb"><h4>${esc(t("kj.kt.elek.j", { tahun: e.tahun }))}</h4><div class="kj-angs">${ubin(n(e.rasio_persen, 2), "%", t("kj.kt.elek.rasio"))}${ubin(n(e.rumah_tangga_berlistrik), "", t("kj.kt.elek.rt"))}${d ? ubin(`${n(d.berlistrik_pln + d.berlistrik_non_pln)}/${n(d.jumlah)}`, "", t("kj.kt.elek.desa")) : ""}</div>
    ${kaki(e.st, e.src, e.tgl)}${d ? `${kaki(d.st, d.src, d.tgl)}${cat(d.catatan)}` : ""}</section>` : "";
  const pot = pe ? `<section class="kj-enb"><h4>${esc(t("kj.kt.pot.j"))}</h4><div class="kj-angs">${pe.pvout ? ubin(n(pe.pvout.rata), pe.pvout.sat, t("kj.kt.pot.surya")) : ""}${pe.angin_100m ? ubin(n(pe.angin_100m.rata, 1), pe.angin_100m.sat, t("kj.kt.pot.angin")) : ""}</div>
    ${["pvout", "angin_100m"].filter((x) => pe[x]).map((x) => `<p class="kj-cat">${esc(t("kj.kt.pot.sebar", { nama: t("kj.kt.pot." + (x === "pvout" ? "surya" : "angin")), p10: n(pe[x].p10, 1), p50: n(pe[x].p50, 1), p90: n(pe[x].p90, 1), n: num(pe[x].n) }))}</p>${kaki(pe[x].st, pe[x].src, pe[x].tgl)}`).join("")}${cat(pe.catatan)}</section>` : "";
  const ke = kp.keandalan_deret || [], mv = kp.deret_total_mva || [], jl = jual ? kp.penjualan_gwh || [] : [];
  const kea = ke.length ? `<section class="kj-enb"><h4>${esc(t("kj.kt.ke.j"))}</h4>${deret("SAIDI", pt(ke, "saidi"), ke.at(-1).saidi, t("kj.kt.ke.jam"))}${deret("SAIFI", pt(ke, "saifi"), ke.at(-1).saifi, t("kj.kt.ke.kali"))}${kaki(ke.at(-1).st, ke.at(-1).src, ke.at(-1).tgl)}<p class="kj-cat">${esc(t("kj.kt.ke.unit", { unit: ke.at(-1).unit }))}</p>${adaPatah(ke) ? cat(patah || t("kj.kt.ke.patah")) : ""}</section>` : "";
  const der = mv.length || jl.length ? `<section class="kj-enb">${mv.length ? `<h4>${esc(t("kj.kt.mva.j"))}</h4>${deret(t("kj.kt.mva.j"), mv.map((x) => ({ x: x.tahun, y: x.total_mva })), mv.at(-1).total_mva, "MVA")}${kaki(mv.at(-1).st, mv.at(-1).src, mv.at(-1).tgl)}` : ""}${jl.length ? `<h4>${esc(t("kj.peta.jual.j"))}</h4>${deret(t("kj.peta.jual.j"), pt(jl, "gwh"), jl.at(-1).gwh, "GWh")}${kaki(jl.at(-1).st, jl.at(-1).src, jl.at(-1).tgl)}` : ""}</section>` : "";
  return demo + elek + pot + kea + der + proyeksi(kp.proyeksi) + jaringan(kp.ruptl_jaringan) + ebt(kp.ruptl_ebt);
}
