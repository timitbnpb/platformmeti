/* /energi-laut, tab Biaya dan kebijakan. "biaya": biaya per jenis lawan pembanding (diesel pulau, surya dengan baterai, batas harga).
   "pemakaian": ceruk pemakaian dan sumber dana. "unit": hitungan satu unit perintis (kelayakan dan SROI lewat inti/laba_sosial.js) dan skenario; semua hipotesis.
   "kebijakan": aturan, urutan izin, dan risiko lingkungan. Bagian yang datanya belum terbit menulis belum tersedia. */
import { D, t, angka, ex, esc, ikon, L, nf, rent, ada, larik, lb, rujukHtml, buktiPilHtml, belumHtml, kosongHtml, tabel, lukis, orgHtml, regHtml, siapTautan, naikkan, bolaHtml, hipPil, pilJenisHtml, butirHtml, uang, persen } from "/laut_umum.js";
import { kelayakan, sroi } from "/inti/laba_sosial.js";
import { kelayakanKpiHtml, grafikNpv, sroiKpiHtml, grafikSroi } from "/kajian_program_uang.js";

function biaya(el) {
  const b = larik("biaya"), pb = larik("pembanding");
  if (!b.length) { el.innerHTML = kosongHtml(); return; }
  const om = b.find((x) => x.jenis === "gelombang"), sah = (x) => ada(x.lcoe_usd_kwh?.[0]) && ada(x.lcoe_usd_kwh?.[1]);
  el.innerHTML = ex({ id: "elt-b-g", ikon: "tag", topik: t("elt.b.ey.g"), judulHtml: esc(om && sah(om) ? t("elt.b.j.g", { v: rent(om.lcoe_usd_kwh, 2), n: angka(b.filter(sah).length + pb.filter(sah).length - 1) }) : t("elt.b.j.g0")), subHtml: esc(t("elt.b.s.g")), isiHtml: `<div id="elt-b-gg"></div>` })
    + ex({ id: "elt-b-t", ikon: "tabel", topik: t("elt.b.ey.t"), judulHtml: esc(t("elt.b.j.t", { n: angka(b.length) })), subHtml: esc(t("elt.b.s.t")), isiHtml: `<div id="elt-b-tt"></div>${b.some((x) => L(x.catatan)) ? `<ul class="elt-ket">${b.filter((x) => L(x.catatan)).map((x) => `<li><b>${esc(lb("elt.jn.", x.jenis))}</b> ${esc(L(x.catatan))}</li>`).join("")}</ul>` : ""}` })
    + (pb.length ? ex({ id: "elt-b-p", ikon: "banding", topik: t("elt.b.ey.p"), judulHtml: esc(t("elt.b.j.p", { n: angka(pb.length) })), isiHtml: `<div id="elt-b-pt"></div>` }) : "");
  lukis(el.querySelector("#elt-b-gg"), "rentang", { baris: [...b.filter(sah).map((x) => ({ label: lb("elt.jn.", x.jenis), a: x.lcoe_usd_kwh[0], b: x.lcoe_usd_kwh[1] })), ...pb.filter(sah).map((x) => ({ label: L(x.nama), a: x.lcoe_usd_kwh[0], b: x.lcoe_usd_kwh[1] }))].sort((x, y) => x.a - y.a) }, { judul: t("elt.b.ey.g"), satuan: "USD/kWh", d: 2 });
  tabel(el.querySelector("#elt-b-tt"), { satuan: "elt.sat.jenis", per: 8, urutAwal: 0, menurun: false, kolom: [
    { label: t("elt.c.jenis"), v: (x) => x.jenis, f: (x) => pilJenisHtml(x.jenis) },
    { label: t("elt.c.capex"), num: true, v: (x) => x.capex_usd_kw?.[0] ?? -1, f: (x) => esc(rent(x.capex_usd_kw, 0)) },
    { label: t("elt.c.opex"), num: true, v: (x) => x.opex_persen ?? -1, f: (x) => (ada(x.opex_persen) ? esc(nf(x.opex_persen, 1) + "%") : belumHtml()) },
    { label: t("elt.c.lcoe"), num: true, v: (x) => x.lcoe_usd_kwh?.[0] ?? -1, f: (x) => `<b>${esc(rent(x.lcoe_usd_kwh, 2))}</b>${x.tahun ? ` <small>${esc(x.tahun)}</small>` : ""}` },
    { label: t("elt.c.proyeksi"), v: (x) => x.proyeksi?.length || 0, f: (x) => (x.proyeksi?.some((p) => ada(p.lcoe_usd_kwh)) ? esc(x.proyeksi.filter((p) => ada(p.lcoe_usd_kwh)).map((p) => `${p.tahun}: ${nf(p.lcoe_usd_kwh, 2)}`).join("; ")) : belumHtml()) },
    { label: t("elt.c.bukti"), v: (x) => x.tingkat_bukti, f: (x) => `${buktiPilHtml(x.tingkat_bukti)} ${rujukHtml(x.sumber_ids)}` },
  ], baris: b });
  if (pb.length) tabel(el.querySelector("#elt-b-pt"), { satuan: "elt.sat.pembanding", per: 8, urutAwal: 1, menurun: false, kolom: [
    { label: t("elt.c.pembanding"), v: (x) => L(x.nama), f: (x) => `<b>${esc(L(x.nama))}</b> ${rujukHtml(x.sumber_ids)}` },
    { label: t("elt.c.lcoe"), num: true, v: (x) => x.lcoe_usd_kwh?.[0] ?? -1, f: (x) => `<b>${esc(rent(x.lcoe_usd_kwh, 3))}</b>` },
    { label: t("elt.c.tahun"), num: true, v: (x) => x.tahun || 0, f: (x) => esc(x.tahun ?? "-") },
    { label: t("elt.c.catatan"), v: (x) => L(x.catatan), f: (x) => `<span class="rg3-teks">${esc(L(x.catatan))}</span>` },
  ], baris: pb });
}

function pemakaian(el) {
  const a = larik("pemakaian"), dana = larik("pendanaan");
  if (!a.length && !dana.length) { el.innerHTML = kosongHtml(); return; }
  const kartuHtml = (x) => `<article class="pnr-terap"><header><h3>${bolaHtml(x.kesiapan ?? 0, t("elt.k.kesiapan_n", { n: x.kesiapan ?? 0 }))} ${esc(L(x.nama))} ${rujukHtml(x.sumber_ids)}</h3></header><p>${esc(L(x.mengapa_cocok))}</p><dl class="pnr-butir"><div><dt>${esc(t("elt.k.skala"))}</dt><dd>${esc(rent(x.skala_kw, 0))}${Array.isArray(x.skala_kw) ? " kW" : ""}</dd></div>${butirHtml("elt.k.pembeli", x.pembeli)}${butirHtml("elt.k.syarat", x.syarat)}</dl>${L(x.catatan) ? `<p class="kjp-bila">${esc(L(x.catatan))}</p>` : ""}</article>`;
  const danaHtml = (x) => `<article class="pnr-terap"><header><h3>${esc(L(x.nama))} ${rujukHtml(x.sumber_ids)}</h3><p class="pnr-tanda"><span class="pnr-tek">${esc(L(x.jenis))}</span>${x.org_id ? orgHtml(x.org_id) : ""}</p></header><dl class="pnr-butir">${butirHtml("elt.k.ukuran", x.ukuran)}${butirHtml("elt.k.cocok_untuk", x.cocok)}${butirHtml("elt.k.cara_masuk", x.cara_masuk)}</dl></article>`;
  el.innerHTML = (a.length ? ex({ id: "elt-k-pakai", ikon: "colokan", topik: t("elt.k.ey.pakai"), judulHtml: esc(t("elt.k.j.pakai", { n: angka(a.length), m: angka(a.filter((x) => x.kesiapan >= 3).length) })), subHtml: esc(t("elt.k.s.pakai")), aksi: false,
    isiHtml: `<div class="pnr-daftar kjp-tiga">${a.map((x) => kartuHtml(x)).join("")}</div><p class="pnr-taut elt-atas"><a class="jm-tbl jm-tbl-kecil" href="/penerapan?s=perikanan-kelautan">${ikon("colokan", 16)}<span>${esc(t("elt.r.ke_penerapan"))}</span></a></p>` }) : "")
    + (dana.length ? ex({ id: "elt-k-dana", ikon: "koper", topik: t("elt.k.ey.dana"), judulHtml: esc(t("elt.k.j.dana", { n: angka(dana.length) })), aksi: false, isiHtml: `<div class="pnr-daftar kjp-tiga">${dana.map((x) => danaHtml(x)).join("")}</div>` }) : "");
  siapTautan("org").then(() => naikkan(el));
}

/** Parameter unit menjadi masukan kelayakan(): hitungan sebelum pajak, utang dicicil sepanjang umur, imbal pemilik modal sama dengan diskonto. */
export function paramUnit(P, pilih = (x) => x.nilai) {
  const v = (k) => pilih(P[k], k);
  return { capex_usd: v("capex_usd"), umur_tahun: v("umur_tahun"), bangun_tahun: v("bangun_tahun"), porsi_utang: v("porsi_utang"), bunga_utang: v("bunga"), tenor_tahun: v("umur_tahun"), tenggang_tahun: 0, imbal_ekuitas: v("diskonto"),
    produksi_tahun: v("kapasitas_kw") * v("faktor_kapasitas") * 8760, harga_jual_usd: v("harga_jual_usd_kwh"), pendapatan_lain_usd_tahun: 0, penurunan_produksi: 0, kenaikan_harga: 0, opex_usd_tahun: v("opex_usd_tahun"), bahan_baku_usd_tahun: 0, kenaikan_opex: 0, pajak: 0, penyusutan_tahun: v("umur_tahun") };
}
const WAJIB = ["capex_usd", "kapasitas_kw", "faktor_kapasitas", "opex_usd_tahun", "umur_tahun", "bangun_tahun", "harga_jual_usd_kwh", "porsi_utang", "bunga", "diskonto"];
const MURAH = { capex_usd: "min", opex_usd_tahun: "min", faktor_kapasitas: "maks" }, MAHAL = { capex_usd: "maks", opex_usd_tahun: "maks", faktor_kapasitas: "min" };

function unit(el) {
  const U = D.l.unit, sk = larik("skenario"), P = U?.param, lengkap = P && WAJIB.every((k) => ada(P[k]?.nilai));
  if (!lengkap && !sk.length) { el.innerHTML = kosongHtml(); return; }
  const bag = [];
  let f, s, kasus;
  if (lengkap) {
    f = kelayakan(paramUnit(P));
    kasus = [["tengah", f.biaya_unit], ["terbaik", kelayakan(paramUnit(P, (x, k) => x[MURAH[k]] ?? x.nilai)).biaya_unit], ["terburuk", kelayakan(paramUnit(P, (x, k) => x[MAHAL[k]] ?? x.nilai)).biaya_unit]];
    bag.push(ex({ id: "elt-u-layak", ikon: "kalkulator", topik: t("elt.u.ey.layak"), judulHtml: `${esc(t(f.npv >= 0 ? "elt.u.j.layak" : "elt.u.j.rugi", { v: nf(f.biaya_unit, 2), a: nf(kasus[1][1], 2), b: nf(kasus[2][1], 2) }))} ${hipPil()}`, subHtml: esc(L(U.nama)),
      aksiHtml: `<a class="jm-tbl jm-tbl-kecil" href="/kalkulator-dampak">${ikon("berlian", 16)}<span>${esc(t("elt.r.ke_kalkulator"))}</span></a>`,
      isiHtml: `${kelayakanKpiHtml(f, "usd", "kWh")}<div class="kjp-dua elt-dua-g"><div><h3>${esc(t("elt.u.h.kasus"))}</h3><div id="elt-u-kasus"></div></div><div><h3>${esc(t("kjp.j.npv"))}</h3><div id="elt-u-npv"></div></div></div><p class="kjp-catatan"><span>${esc(t("elt.u.batas"))}</span></p><h3 class="kjp-h3">${esc(t("elt.u.h.param", { n: angka(Object.keys(P).length) }))}</h3><div id="elt-u-pt"></div>` }));
    if (U.sroi_hasil?.length) {
      const masukan = { investasi_usd: P.capex_usd.nilai, diskonto_sosial: P.diskonto.nilai, tahun_analisis: P.umur_tahun.nilai, hasil: U.sroi_hasil }, tak = U.tidak_dinilai || [];
      s = sroi(masukan);
      bag.push(ex({ id: "elt-u-sroi", ikon: "berlian", topik: t("kjp.ey.sroi"), judulHtml: `${esc(t(s.rasio < 1 ? "kjp.j.sroi_kurang" : "kjp.j.sroi", { r: nf(s.rasio, 2), a: nf(s.rasio_bawah, 2), b: nf(s.rasio_atas, 2) }))} ${hipPil()}`, subHtml: esc(t("kjp.s.sroi", { tahun: angka(masukan.tahun_analisis), d: persen(masukan.diskonto_sosial) })),
        isiHtml: `${sroiKpiHtml(s, masukan, "usd")}<p class="kjp-catatan"><span>${esc(t("elt.u.sroi_batas"))}</span></p><div class="kjp-dua elt-dua-g"><div id="elt-u-sroig"></div>${tak.length ? `<div><h3>${esc(t("kjp.tidak_dinilai", { n: angka(tak.length) }))}</h3><ul class="kjp-daftar">${tak.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul></div>` : ""}</div><h3 class="kjp-h3">${esc(t("kjp.j.sroi_tabel", { n: angka(s.baris.length) }))}</h3><div id="elt-u-st"></div>`,
        kakiHtml: `<a class="an-taut" href="/kalkulator-dampak#cara">${ikon("metode", 14)}${esc(t("kjp.cara_sroi"))}</a>` }));
    }
  }
  const mw = sk.map((x) => x.mw_2050).filter(ada);
  if (mw.length) bag.push(ex({ id: "elt-u-sk", ikon: "grafik", topik: t("elt.u.ey.sk"), judulHtml: `${esc(t("elt.u.j.sk", { a: nf(Math.min(...mw), 0), b: nf(Math.max(...mw), 0) }))} ${hipPil()}`, subHtml: esc(t("elt.u.s.sk")),
    isiHtml: `<div id="elt-u-skg"></div><ul class="elt-ket">${sk.map((x) => `<li><b>${esc(L(x.nama))}</b> ${buktiPilHtml(x.bukti)} ${esc(L(x.anggapan))} ${rujukHtml(x.sumber_ids)}</li>`).join("")}</ul>` }));
  el.innerHTML = bag.join("");
  if (lengkap) {
    const diesel = P.diesel_diganti_usd_kwh;
    lukis(el.querySelector("#elt-u-kasus"), "batang", { baris: [...kasus.map(([k, v]) => ({ label: t("elt.u.kasus." + k), v })), ...(ada(diesel?.nilai) ? [{ label: t("elt.u.kasus.diesel"), v: diesel.nilai }] : []), { label: t("elt.u.kasus.jual"), v: P.harga_jual_usd_kwh.nilai }], ringkas: { nilai: f.biaya_unit } }, { judul: t("elt.u.h.kasus"), satuan: "USD/kWh", d: 2 });
    grafikNpv(el.querySelector("#elt-u-npv"), f, "usd");
    tabel(el.querySelector("#elt-u-pt"), { satuan: "elt.sat.asumsi", per: 12, urutAwal: 0, menurun: false, kolom: [
      { label: t("kjp.k.asumsi"), v: (r) => WAJIB.indexOf(r[0]), f: (r) => `<b>${esc(lb("elt.pm.", r[0]))}</b> ${rujukHtml(r[1].sumber_ids)}` },
      { label: t("kjp.k.nilai"), num: true, v: (r) => r[1].nilai, f: (r) => `<b>${esc(nf(r[1].nilai))}</b> <small>${esc(L(r[1].satuan))}</small>` },
      { label: t("elt.c.rentang"), v: (r) => r[1].min, f: (r) => esc(rent([r[1].min, r[1].maks])) },
      { label: t("kjp.k.dasar"), v: (r) => L(r[1].dasar), f: (r) => `<span class="rg3-teks">${esc(L(r[1].dasar))}</span>` },
      { label: t("kjp.k.bukti"), v: (r) => r[1].bukti, f: (r) => buktiPilHtml(r[1].bukti) },
    ], baris: Object.entries(P) });
    if (s) {
      grafikSroi(el.querySelector("#elt-u-sroig"), s, "usd");
      tabel(el.querySelector("#elt-u-st"), { satuan: "jm.pag.u.hasil", per: 8, urutAwal: 4, menurun: true, kolom: [
        { label: t("kjp.k.hasil"), v: (h) => L(h.hasil), f: (h) => `<span class="rg3-idk"><b>${esc(L(h.hasil))}</b> ${rujukHtml(h.sumber_ids)}<small>${esc(L(h.penerima))}</small></span>` },
        { label: t("kjp.k.jumlah"), num: true, v: (h) => h.jumlah_tahun, f: (h) => `${esc(nf(h.jumlah_tahun))} <small>${esc(L(h.satuan))}</small>` },
        { label: t("kjp.k.proksi"), num: true, v: (h) => h.nilai_satuan_usd, f: (h) => `<b>${esc(uang(h.nilai_satuan_usd))}</b><small> ${esc(rent([h.min_usd, h.maks_usd]))}</small>` },
        { label: t("kjp.k.dasar"), v: (h) => L(h.dasar), f: (h) => `<span class="rg3-teks">${esc(L(h.dasar))}</span><small> ${esc(t("kjp.kurang_rinci", { a: persen(h.tanpa_program, 0), b: persen(h.tergeser, 0), c: persen(h.kontribusi, 0), d: persen(h.susut, 0) }))}</small>` },
        { label: t("kjp.k.nilai_kini"), num: true, v: (h) => h.pv, f: (h) => `<b>${esc(uang(h.pv))}</b>` },
        { label: t("kjp.k.bukti"), v: (h) => h.bukti, f: (h) => buktiPilHtml(h.bukti) },
      ], baris: s.baris });
    }
  }
  if (sk.length) lukis(el.querySelector("#elt-u-skg"), "garis", { seri: sk.map((x) => ({ k: x.id, nama: L(x.nama) })), baris: [2030, 2040, 2050].map((y) => ({ label: String(y), ...Object.fromEntries(sk.map((x) => [x.id, x["mw_" + y] ?? null])) })) }, { judul: t("elt.u.ey.sk"), satuan: "MW", d: 1 });
}

function kebijakan(el) {
  const kb = larik("kebijakan"), iz = [...larik("izin")].sort((a, b) => a.urut - b.urut), lk = larik("lingkungan");
  if (!kb.length && !iz.length && !lk.length) { el.innerHTML = kosongHtml("elt.kosong_kebijakan"); return; }
  el.innerHTML = (kb.length ? ex({ id: "elt-a-kb", ikon: "regulasi", topik: t("elt.a.ey.kb"), judulHtml: esc(t("elt.a.j.kb", { n: angka(kb.length) })), aksi: false,
      isiHtml: `<ul class="pnr-reg">${kb.map((x) => `<li>${ikon("regulasi", 20)}<div><b>${x.regulasi_id ? regHtml(x.regulasi_id, L(x.nama)) : esc(L(x.nama))}</b> <small>${esc([x.nomor, x.tahun].filter(Boolean).join(", "))}</small> ${rujukHtml(x.sumber_ids)}<p>${esc(L(x.isi))}</p>${L(x.dampak) ? `<p><b>${esc(t("elt.a.dampak"))}</b> ${esc(L(x.dampak))}</p>` : ""}</div></li>`).join("")}</ul>` }) : "")
    + (iz.length ? ex({ id: "elt-a-iz", ikon: "daftar", topik: t("elt.a.ey.iz"), judulHtml: esc(t("elt.a.j.iz", { n: angka(iz.length) })), aksi: false,
      isiHtml: `<ol class="pnr-langkah">${iz.map((x, i) => `<li><span class="pnr-no">${angka(i + 1)}</span><div><h3>${esc(L(x.nama))} ${rujukHtml(x.sumber_ids)}</h3><p class="jm-bantu">${esc(L(x.instansi))}</p><p>${esc(L(x.ket))}</p></div></li>`).join("")}</ol>` }) : "")
    + (lk.length ? ex({ id: "elt-a-lk", ikon: "daur", topik: t("elt.a.ey.lk"), judulHtml: esc(t("elt.a.j.lk", { n: angka(lk.length) })), isiHtml: `<div id="elt-a-lkt"></div>` }) : "");
  if (lk.length) tabel(el.querySelector("#elt-a-lkt"), { satuan: "elt.sat.risiko", per: 9, urutAwal: 0, menurun: false, kolom: [
    { label: t("kjp.k.risiko"), v: (x) => L(x.risiko), f: (x) => `<b>${esc(L(x.risiko))}</b> ${rujukHtml(x.sumber_ids)}` },
    { label: t("kjp.k.bukti"), v: (x) => L(x.bukti), f: (x) => `<span class="rg3-teks">${esc(L(x.bukti))}</span>` },
    { label: t("kjp.k.mitigasi"), v: (x) => L(x.mitigasi), f: (x) => `<span class="rg3-teks">${esc(L(x.mitigasi))}</span>` },
  ], baris: lk });
  siapTautan("regulasi").then(() => naikkan(el));
}
export function mulai(el, k) { if (!D.l) { el.innerHTML = kosongHtml(); return; } ({ pemakaian, unit, kebijakan }[k] || biaya)(el); }
