/* Tab "Dana dan tenaga kerja" di /jalan-uruguay. Data: /data/uruguay/dana-kerja.json; investasi dan tenaga kerja per tahun dari model
   (model.json, boleh belum terbit). Ukuran sumber dana tidak dijumlahkan: sebagian stok aset, sebagian kredit semua sektor. */
import { t, angka } from "/i18n.js";
import { esc, ikon, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { hipPil } from "/inti/bukti.js";
import { SUMBER, PORSI_JARINGAN } from "/inti/jalan_terbarukan.js";
import { L, ada, nf, uang, rujukHtml, daftarSumberHtml, bolaHtml, lukis } from "/kajian_program_alat.js";
import { muatUru, belumHtml, pct, celahHtml, O, WARNA, modelSiap, hitungJalan, klaimHtml } from "/jalan_uruguay_alat.js";

let K = null, M = null;
const srcHtml = (ids) => rujukHtml(ids, K.sumber);
const BUTUH = ["surya-besar", "surya-desa", "panas-bumi", "hidro", "bayu", "jaringan", "penyimpanan", "pelatihan", "pensiun-pltu"];
const DANA = [...SUMBER, "baterai", "jaringan"];
const selHtml = (kunci, isi, kelas = "") => `<td data-label="${esc(t(kunci))}"${kelas ? ` class="${esc(kelas)}"` : ""}>` + isi + "</td>"; // isi sudah di-escape pemanggil
const tabelHtml = (kunci, baris, kelas = "") => `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t(kunci[0]))}"><table class="jm-tabel kjp-tabel ${esc(kelas)}"><thead><tr>${kunci.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>` + baris + "</tbody></table></div>"; // baris sudah di-escape pemanggil
const siapHtml = (v) => bolaHtml(v, t("jru.siap_dari", { n: angka(v) }));
const ukuranTeks = (u) => (ada(u?.nilai) ? `${nf(u.nilai)} ${L(u.satuan)}${u.tahun ? `, ${u.tahun}` : ""}` : t("kjp.belum"));

const uruDanaHtml = (p, U) => `<tr>${selHtml("jru.k.sumber_dana", `<b>${esc(L(p.sumber_dana))}</b> ${rujukHtml(p.sumber, U.sumber)}`)}${selHtml("jru.k.porsi", esc(L(p.porsi)))}${selHtml("jru.k.cara", esc(L(p.cara)))}</tr>`;
const petaHtml = (d) => `<tr><th scope="row"><a href="#dana-${esc(d.id)}">${esc(L(d.nama))}</a></th>${BUTUH.map((b) => `<td class="jru-cek" data-label="${esc(t("jru.butuh." + b))}">${d.cocok_untuk.includes(b) ? `${ikon("centang", 18)}<span class="sr">${esc(t("jru.cocok"))}</span>` : ""}</td>`).join("")}</tr>`;
const danaHtml = (d) => `<details class="kjp-lipat" id="dana-${esc(d.id)}" name="jru-dana"><summary><b>${esc(L(d.nama))}</b><span class="pnr-tanda"><span class="pnr-tek">${esc(t("jru.jenis." + d.jenis))}</span>${siapHtml(d.kesiapan)}</span></summary><div class="kjp-lipat-isi"><p class="jru-klaim-angka"><b>${esc(ukuranTeks(d.ukuran))}</b> ${srcHtml(d.sumber)}</p>
  <dl class="pnr-butir"><div><dt>${esc(t("jru.k.syarat"))}</dt><dd>${esc(L(d.syarat))}</dd></div><div><dt>${esc(t("jru.k.masuk"))}</dt><dd>${esc(L(d.cara_masuk))}</dd></div><div><dt>${esc(t("jru.k.biaya_dana"))}</dt><dd>${esc(L(d.biaya_dana))}</dd></div><div><dt>${esc(t("jru.k.cocok"))}</dt><dd>${esc(d.cocok_untuk.map((b) => t("jru.butuh." + b)).join(", "))}</dd></div></dl></div></details>`;
const instrumenHtml = (x) => `<article class="pnr-terap"><header><h3>${esc(L(x.nama))} ${srcHtml(x.sumber)}</h3></header><dl class="pnr-butir"><div><dt>${esc(t("jru.k.masalah"))}</dt><dd>${esc(L(x.masalah_yang_dijawab))}</dd></div><div><dt>${esc(t("jru.k.cara"))}</dt><dd>${esc(L(x.cara))}</dd></div><div><dt>${esc(t("jru.k.contoh"))}</dt><dd>${esc(L(x.contoh))}</dd></div></dl></article>`;
const ahliHtml = (x) => `<tr>${selHtml("jru.k.keahlian", `<b>${esc(L(x.nama))}</b> ${srcHtml(x.sumber)}<br><small>${esc(L(x.tugas))}</small>`)}${selHtml("jru.k.tahap", `<span class="pnr-tek">${esc(t("jru.thp." + x.tahap))}</span>`)}${selHtml("jru.k.per_gw", esc(nf(x.per_gw)), "jm-num")}${selHtml("jru.k.pendidikan", esc(L(x.pendidikan)))}${selHtml("jru.k.tersedia", esc(L(x.tersedia_kini)))}${selHtml("jru.k.senjang", esc(L(x.kesenjangan)))}</tr>`;
const alihHtml = (x) => `<article class="pnr-terap"><header><h3>${esc(L(x.dari))} ${srcHtml(x.sumber)}</h3><p class="jru-tiru">${bolaHtml(x.kecocokan, t("jru.cocok_dari", { n: angka(x.kecocokan) }))}<span>${esc(t("jru.cocok_dari", { n: angka(x.kecocokan) }))}</span></p></header><dl class="pnr-butir"><div><dt>${esc(t("jru.k.pindah_ke"))}</dt><dd><b>${esc(L(x.ke))}</b></dd></div><div><dt>${esc(t("jru.k.pelatihan"))}</dt><dd>${esc(L(x.pelatihan))}</dd></div></dl></article>`;
const latihHtml = (x) => `<tr>${selHtml("jru.k.lembaga", `<b>${esc(x.nama)}</b> ${srcHtml(x.sumber)}`)}${selHtml("jru.k.jenis", esc(x.jenis))}${selHtml("jru.k.program", esc(L(x.program)))}${selHtml("jru.k.kapasitas", esc(nf(x.kapasitas)), "jm-num")}</tr>`;
const kiniHtml = (x) => `<div><dd><b>${esc(nf(x.orang))}</b> <span>${esc(ada(x.orang) ? t("jru.sat.orang") : "")}</span></dd><dt>${esc(L(x.kelompok))}</dt><small>${esc(x.tahun ?? "")} ${rujukHtml(x.sumber, M.sumber)}</small></div>`;
const kpiHtml = (nilai, label, ket = "") => `<div><dd><b>${esc(nilai)}</b></dd><dt>${esc(label)}</dt>${ket ? `<small>${esc(ket)}</small>` : ""}</div>`;

export async function pasang(el, { U }) {
  [K, M] = await Promise.all([muatUru("dana-kerja"), muatUru("model")]);
  if (!K) { el.innerHTML = galatHtml("umum", true); return; }
  const siap = modelSiap(M), j = siap ? hitungJalan(M) : null, a = j?.baris[0], z = j?.baris.at(-1), miliar = (v) => uang(v * 1e9);
  const kondisi = siap ? `<p class="kjp-catatan">${hipPil()} <span>${esc(t("jru.dampak_ket", { tahun: z.tahun, p: pct(O.porsi, 0) }))} <a href="#hitung">${esc(t("jru.ubah_kendali"))}</a></span></p>` : "";
  el.innerHTML = kondisi
    + exHtml({ id: "jru-investasi", ikon: "koper", topik: t("jru.ey.investasi"), judulHtml: siap ? `${esc(t("jru.j.investasi", { v: miliar(j.dana), a: a.tahun, b: z.tahun }))} ${hipPil()}` : esc(t("jru.j.investasi0")), subHtml: esc(t("jru.s.investasi", { p: pct(PORSI_JARINGAN, 0) })),
      isiHtml: siap ? `<dl class="pnr-angka kjp-hasil">${kpiHtml(miliar(j.dana), t("jru.hm.investasi", { a: a.tahun, b: z.tahun }))}${kpiHtml(miliar(j.dana_tahun), t("jru.dn.per_tahun"))}${kpiHtml(miliar(Math.max(...j.baris.map((b) => b.dana_total))), t("jru.dn.puncak"))}</dl><div id="jruGfDana"></div>` : belumHtml("jru.model_belum") })
    + exHtml({ id: "jru-urudana", ikon: "globe", topik: t("jru.ey.urudana"), judulHtml: esc(t("jru.j.urudana")), subHtml: `${esc(L(K.uruguay_banding))} ${srcHtml(K.uruguay_banding?.sumber)}`,
      isiHtml: (U.pendanaan || []).length ? tabelHtml(["jru.k.sumber_dana", "jru.k.porsi", "jru.k.cara"], U.pendanaan.map((x) => uruDanaHtml(x, U)).join("")) : belumHtml() })
    + exHtml({ id: "jru-dana", ikon: "transaksi", topik: t("jru.ey.dana"), judulHtml: esc(t("jru.j.dana", { n: angka(K.dana.length), m: angka(BUTUH.length) })), subHtml: esc(t("jru.s.dana")),
      isiHtml: `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("jru.ey.dana"))}"><table class="jm-tabel jru-peta" data-urut="tidak"><thead><tr><th scope="col">${esc(t("jru.k.sumber_dana"))}</th>${BUTUH.map((b) => `<th scope="col">${esc(t("jru.butuh." + b))}</th>`).join("")}</tr></thead><tbody>${K.dana.map((x, i) => petaHtml(x, i)).join("")}</tbody></table></div>
        <div class="kjp-lipat-deret jru-atas">${K.dana.toSorted((x, y) => y.kesiapan - x.kesiapan).map((x, i) => danaHtml(x, i)).join("")}</div><p class="pnr-taut jru-atas"><a class="jm-tbl jm-tbl-kecil" href="/investasi">${ikon("koper", 16)}<span>${esc(t("ps.h.investasi"))}</span></a></p>`,
      kakiHtml: srcHtml([...new Set(K.dana.flatMap((d) => d.sumber ?? []))]) })
    + exHtml({ id: "jru-instrumen", ikon: "kunci", topik: t("jru.ey.instrumen"), judulHtml: esc(t("jru.j.instrumen", { n: angka(K.instrumen.length) })), isiHtml: `<div class="pnr-daftar pnr-dua">${K.instrumen.map((x, i) => instrumenHtml(x, i)).join("")}</div>` })
    + exHtml({ id: "jru-kerja", ikon: "akademi", topik: t("jru.ey.kerja"), judulHtml: siap ? `${esc(t("jru.j.kerja", { v: nf(j.kerja_puncak / 1000, 0) }))} ${hipPil()}` : esc(t("jru.j.kerja0")), subHtml: esc(t("jru.s.kerja")),
      isiHtml: (siap ? `<dl class="pnr-angka kjp-hasil">${kpiHtml(nf(j.kerja_puncak, 0), t("jru.kj.puncak"))}${kpiHtml(nf(j.kerja_akhir, 0), t("jru.kj.akhir", { tahun: z.tahun }))}</dl><div id="jruGfKerja"></div>${ada(M.pengali_kerja_asia?.nilai) ? `<p class="jm-bantu">${esc(t("jru.kj.faktor", { v: nf(M.pengali_kerja_asia.nilai) }))} ${rujukHtml(M.pengali_kerja_asia.sumber, M.sumber)}</p>` : ""}${(M.kerja_kini || []).length ? `<h3 class="kjp-h3">${esc(t("jru.kj.kini"))}</h3><dl class="pnr-angka pnr-angka-lebar">${M.kerja_kini.map((x, i) => kiniHtml(x, i)).join("")}</dl>` : ""}` : belumHtml("jru.model_belum"))
        + `<div class="jru-atas">` + klaimHtml(U.kerja, "kerja_pendukung", "kerja_pengkritik", U.sumber, t("jru.klaim.kerja")) + "</div>" })
    + exHtml({ id: "jru-keahlian", ikon: "wisuda", topik: t("jru.ey.keahlian"), judulHtml: esc(t("jru.j.keahlian", { n: angka(K.keahlian.length) })), subHtml: esc(t("jru.s.keahlian")),
      isiHtml: tabelHtml(["jru.k.keahlian", "jru.k.tahap", "jru.k.per_gw", "jru.k.pendidikan", "jru.k.tersedia", "jru.k.senjang"], K.keahlian.map((x, i) => ahliHtml(x, i)).join("")) })
    + exHtml({ id: "jru-alih", ikon: "balik", topik: t("jru.ey.alih"), judulHtml: `${esc(t("jru.j.alih", { n: angka(K.alih_kerja.length) }))} ${hipPil()}`, subHtml: esc(t("jru.s.alih")),
      isiHtml: `<div class="pnr-daftar pnr-dua">${K.alih_kerja.toSorted((x, y) => y.kecocokan - x.kecocokan).map((x, i) => alihHtml(x, i)).join("")}</div><h3 class="kjp-h3">${esc(t("jru.j.latih", { n: angka(K.lembaga_latih.length) }))}</h3>` + tabelHtml(["jru.k.lembaga", "jru.k.jenis", "jru.k.program", "jru.k.kapasitas"], K.lembaga_latih.map((x, i) => latihHtml(x, i)).join(""))
        + `<p class="pnr-taut jru-atas"><a class="jm-tbl jm-tbl-kecil" href="/kerja">${ikon("akademi", 16)}<span>${esc(t("ps.h.kerja"))}</span></a></p><details class="an-cara"><summary>${ikon("buku", 16)}${esc(t("jru.sumber_n", { n: angka(Object.keys(K.sumber || {}).length) }))}</summary>${daftarSumberHtml(K.sumber)}</details>${celahHtml(K)}` });
  el.onclick = (e) => { const l = e.target.closest('.jru-peta a[href^="#dana-"]'); if (!l) return; const d = el.querySelector(l.getAttribute("href")); if (d) { e.preventDefault(); d.open = true; d.scrollIntoView({ block: "center" }); d.querySelector("summary").focus({ preventScroll: true }); } };
  if (!siap) return;
  const n = j.baris.length, lompat = Math.max(1, Math.ceil(n / (el.clientWidth < 600 ? 7 : 13))), pilih = j.baris.filter((_, i) => i && (n - 1 - i) % lompat === 0);
  return Promise.all([
    lukis(el.querySelector("#jruGfDana"), "tumpuk", { baris: pilih.map((b) => ({ label: String(b.tahun), ...b.dana })), seri: DANA.map((k) => ({ k, w: WARNA[k], nama: t("jru.s." + k) })) }, { judul: t("jru.j.dana_gf"), satuan: t("jru.sat.usd_miliar"), d: 1 }),
    lukis(el.querySelector("#jruGfKerja"), "garis", { baris: pilih.map((b) => ({ label: String(b.tahun), bangun: Math.round(b.kerja_bangun / 1000), operasi: Math.round(b.kerja_operasi / 1000) })), seri: [{ k: "bangun", nama: t("jru.kj.bangun") }, { k: "operasi", nama: t("jru.kj.operasi") }] }, { judul: t("jru.j.kerja_gf"), satuan: t("jru.sat.ribu_orang"), d: 0 }),
  ]);
}
