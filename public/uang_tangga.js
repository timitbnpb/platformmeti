/* /investasi tab Biaya, subtab "Tangga harga" (UP-09): untuk satu provinsi, teknologi, dan ukuran, empat anak tangga dalam sen USD per kWh:
   harga kontrak proyek (uang_proyek.json baris[].ppa), harga lelang (lelang.json dan ppa berjenis lelang), batas harga Perpres 112/2022
   (patokanSen di lelang_hitung.js + peluang.json), dan BPP 2020 (biaya_listrik.json bpp_sistem + bpp_subsistem). Anak tangga kosong tetap tampil.
   Tarif Perpres dipisah dari kontrak; kontrak sebelum 2022 bertanda "harga awal". INP: pilihan berubah seketika, daftar menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { esc, nanti, hantuHtml, debounce, ikon } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { estPil } from "/inti/bukti.js";
import { ubinHtml } from "/analisis.js";
import { namaProvinsiKode } from "/inti/tautan.js";
import { PROV } from "/penerbit.js";
import { patokanSen } from "/lelang_hitung.js";
import { muatUang, refHtml, labTek, senTeks, hargaTeks, pilJenisHtml, pilAwalHtml, JENIS_HARGA } from "/uang_proyek.js";

const $ = (id) => document.getElementById(id);
const isi = $("uptIsi");
const ambil = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const BEDA_TAHUN = 3; // ALGORITMA §5
const KELAS = { kontrak: "ih-s2", perpres: "ih-s5", lelang: "ih-s6", batas: "ih-s4", bpp: "ih-s1" };
let U, L, P, B, S;

/** Anak tangga untuk satu pilihan. Tiap butir: { nama, sen, teks, tahun, pilHtml, url, ket, href }. */
function susun({ prov, tek, mw }) {
  const diProv = (b) => b.ppa && b.tek === tek && b.prov_kode === prov;
  const butirPpa = (b) => ({ nama: b.nama, href: "/p/" + encodeURIComponent(b.id), sen: b.ppa.sen, teks: hargaTeks(b.ppa), tahun: b.ppa.tahun, pilHtml: pilJenisHtml(b.ppa) + pilAwalHtml(b.ppa), url: b.ppa.sumber, ket: b.ppa.catatan });
  const jenis = (j) => U.baris.filter((b) => diProv(b) && (JENIS_HARGA[b.ppa.jenis] || "kontrak") === j).map(butirPpa);
  const lelang = L.putaran.filter((p) => p.harga?.usd_sen_kwh != null && p.teknologi === tek && (p.lokasi?.kode_bps || []).includes(prov))
    .map((p) => ({ nama: p.nama, href: "/lelang#putaran", sen: p.harga.usd_sen_kwh, teks: senTeks(p.harga.usd_sen_kwh), tahun: p.harga.tahun_harga || p.tahun, url: L.sumber.find((s) => s.id === (p.harga.sumber_id || p.sumber_id))?.url, ket: p.harga.basis }));
  const b = patokanSen(P, tek, mw, prov), sp = P.harga_patokan;
  const batas = b ? [{ nama: t("up.t.batas.nama", { mw: angka(mw), f: angka(b.F, { desimal: 2 }) }), sen: b.sen, teks: senTeks(b.sen), tahun: sp.tahun, url: P.sumber?.find?.((s) => s.id === sp.sumber_id)?.url, ket: t("up.t.batas.ket") }] : [];
  const n20 = B.bpp_nasional.find((r) => r.tahun === 2020), sb = B.sumber.find((s) => s.id === "s-bpp");
  const bpp = [
    ...B.bpp_sistem.filter((s) => s.provinsi.includes(prov) && s.rp_kwh[2020] != null).map((s) => ({ nama: s.nama, sen: (s.rp_kwh[2020] / n20.kurs_rp_usd) * 100, tahun: 2020, pilHtml: estPil({ cara: t("up.t.bpp.cara") }), url: sb?.url, ket: t("up.t.bpp.ket", { rp: angka(s.rp_kwh[2020]) }) })),
    ...U.bpp_subsistem.filter((s) => s.prov_kode === prov).map((s) => ({ nama: s.nama, sen: s.sen, tahun: s.tahun, url: s.url, ket: t("up.t.sub.ket") })),
  ].map((x) => ({ ...x, teks: senTeks(x.sen) }));
  return [{ k: "kontrak", butir: jenis("kontrak") }, { k: "perpres", butir: jenis("perpres"), opsional: true }, { k: "lelang", butir: [...jenis("lelang"), ...lelang] },
    { k: "batas", butir: batas, kosong: b ? "" : t(mw > 0 ? "up.t.batas.tak" : "up.t.batas.mw") }, { k: "bpp", butir: bpp }].filter((g) => !g.opsional || g.butir.length);
}

function tanggaHtml(grup) {
  const semua = grup.flatMap((g) => g.butir), maks = Math.max(0, ...semua.map((x) => x.sen || 0)), thn = semua.map((x) => x.tahun).filter(Boolean), baru = Math.max(...thn);
  const liHtml = (g, x) => {
    const lama = x.tahun && baru - x.tahun > BEDA_TAHUN;
    return `<li class="up-tg-b"><div class="up-tg-n"><b>${x.href ? `<a href="${esc(x.href)}">${esc(x.nama)}</a>` : esc(x.nama)}</b><small>${esc(x.tahun ? t("up.tahun", { tahun: x.tahun }) : t("up.tanpa_tahun"))}${lama ? ` <span class="jm-pil jm-pil-warn">${esc(t("up.t.beda", { n: baru - x.tahun }))}</span>` : ""} ` + (x.pilHtml || "") + `</small>${x.ket ? `<small class="up-tg-ket">${esc(x.ket)}</small>` : ""}</div>
      <div class="up-tg-bt ${KELAS[g.k]}" aria-hidden="true"><i data-w="${Number(x.sen && maks ? Math.round((x.sen / maks) * 1000) / 10 : 0)}"></i></div><div class="up-tg-v"><b>${esc(x.teks)}</b>${refHtml(x.url)}</div></li>`;
  };
  const peringatan = thn.length > 1 && baru - Math.min(...thn) > BEDA_TAHUN ? `<p class="up-awas" role="note">${ikon("peringatan", 18)}<span>${esc(t("up.t.awas", { a: Math.min(...thn), b: baru, n: BEDA_TAHUN }))}</span></p>` : "";
  return peringatan + `<ol class="up-tg">${grup.map((g) => `<li class="up-tg-g"><h3 class="up-tg-j"><i class="ih-sw ${KELAS[g.k]}"></i>${esc(t("up.t.g." + g.k))}</h3>${g.butir.length ? "<ul>" + g.butir.map((x) => liHtml(g, x)).join("") + "</ul>" : `<p class="up-tg-kosong">${esc(g.kosong || t("up.kosong"))}</p>`}</li>`).join("")}</ol>`;
}

function gambar() {
  const el = $("uptTangga");
  el.innerHTML = tanggaHtml(susun(S));
  for (const i of el.querySelectorAll("i[data-w]")) i.style.width = i.dataset.w + "%"; // CSP: tanpa atribut style
  const q = new URLSearchParams(location.search); q.set("tg", [S.prov, S.tek, S.mw || ""].join(","));
  history.replaceState(null, "", location.pathname + "?" + q + location.hash);
}

async function mulai() {
  isi.innerHTML = hantuHtml(6);
  [U, L, P, B] = await Promise.all([muatUang(), ambil("/data/lelang.json"), ambil("/data/peluang.json"), ambil("/data/biaya_listrik.json")]);
  const ppa = U.baris.filter((b) => b.ppa), awal = ppa.find((b) => b.ppa.sen != null && b.prov_kode && b.mw) || {};
  const [qp, qt, qm] = (new URLSearchParams(location.search).get("tg") || "").split(",");
  const kode = [...new Set(Object.values(PROV).map(String))].map((k) => [k, namaProvinsiKode(k)]).sort((a, b) => a[1].localeCompare(b[1]));
  const tekAda = [...new Set(["surya", "bayu", "hidro", "panas-bumi", ...ppa.map((b) => b.tek)])];
  S = { prov: kode.some(([k]) => k === qp) ? qp : awal.prov_kode || "32", tek: tekAda.includes(qt) ? qt : awal.tek || "surya", mw: Number(qm) > 0 ? Number(qm) : awal.mw || 10 };
  $("uptUbin").innerHTML = ubinHtml([
    { ikon: "tag", nilai: angka(ppa.length), satuan: "", label: t("up.t.u1"), href: "#uptEx" },
    { ikon: "wilayah", nilai: angka(new Set(ppa.map((b) => b.prov_kode)).size), satuan: "", label: t("up.t.u2"), href: "#uptEx" },
    { ikon: "tabel", nilai: angka(B.bpp_sistem.length + U.bpp_subsistem.length), satuan: "", label: t("up.t.u3"), href: "#uptEx" },
  ]);
  const n20 = B.bpp_nasional.find((r) => r.tahun === 2020);
  const alat = `<div class="up-alat">${pilihHtml({ id: "uptProv", ikon: "wilayah", label: t("pj.c.prov"), nilai: S.prov, opsi: kode.map(([k, n]) => [k, n, "prov:" + n]) })}${pilihHtml({ id: "uptTek", ikon: "proyek", label: t("pj.c.tek"), nilai: S.tek, opsi: tekAda.map((k) => [k, labTek(k), "tek:" + k]) })}
    <label class="up-mw"><span>${esc(t("up.t.mw"))}</span><input id="uptMw" type="number" inputmode="decimal" min="0.1" step="any" value="${esc(S.mw)}"><span aria-hidden="true">MW</span></label></div>`;
  isi.innerHTML = exHtml({ id: "uptEx", ikon: "grafik", topik: t("up.t.ey"), judulHtml: esc(t("up.t.j")), subHtml: esc(t("up.t.sub")), aksiHtml: alat,
    isiHtml: `<div id="uptTangga" aria-live="polite"></div><p class="jm-bantu ih-catatan">${esc(t("up.t.catatan", { kurs: angka(n20.kurs_rp_usd), kepmen: n20.kepmen }))}</p><p class="jm-bantu ih-catatan">${esc(t("up.t.penafian"))}</p>` });
  gambar();
  const ubah = () => { S = { prov: $("uptProv").value, tek: $("uptTek").value, mw: Number($("uptMw").value) || 0 }; nanti(gambar); };
  $("uptProv").addEventListener("change", ubah); $("uptTek").addEventListener("change", ubah);
  $("uptMw").addEventListener("input", debounce(ubah, 200));
}
await mulai();
