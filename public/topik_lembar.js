/* Lembar lengkap satu energi, ditanam di laporan topik (?lembar=1). Model urutan dan data ada di /inti/lembar.js.
   Bagian yang isinya sudah ada di bab topik hanya menampilkan satu gambar atau angka utama lalu tautan ke babnya. */
import { t } from "/i18n.js";
import { esc, ikon, nanti, hantuHtml, galatHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { aksiHtml } from "/inti/aksi_ex.js";
import { hipPil } from "/inti/bukti.js";
import { sumberLipat, batangHtml, pasangBar } from "/analisis.js";
import { grafikHtml } from "/inti/analisis_grafik.js";
import "/inti/tip_grafik.js";
import { S, L, u, num, tok, tautan, muat, garisTip } from "/topik_umum.js";
import { rumahTopik } from "/inti/rumah_tek.js";
import { lembarModel, lintas, kunci } from "/inti/lembar.js";
import { kartuPotensi, analisisPil } from "/topik_potensi.js";

const IKON = { kenapa: "tanya", teknologi: "jenis", riset: "buku", integrasi: "menara", pemain: "gedung", biaya: "kartu", dampak: "sasaran", risiko: "peringatan", rantai: "rantai", potensi: "bintang", kerjasama: "sambung", sumber: "tautan" };
const nm = (id) => L(S.ui.topik[id].nama);
const bil = (v) => num(v, Number.isInteger(v) ? 0 : 2);
const angkaTeks = (a) => `${a.sampai == null ? bil(a.nilai) : t("le.sampai", { a: bil(a.nilai), b: bil(a.sampai) })} ${L({ id: a.satuan, en: a.satuan_en })}`;
const buktiPilHtml = (b) => (b === "hipotesis" ? hipPil() : `<span class="jm-pil ${b === "resmi" ? "jm-pil-ok" : "jm-pil-info"}">${esc(t("le.bukti." + b))}</span>`);
const isiHtml = (x) => x; // isinya sudah di-escape di tempat dibuat
const ubin = (a) => `<ul class="jm-tp-kt-angka jm-le-ubin">${a.map(([nilai, label]) => `<li><b>${esc(nilai)}</b><span>${esc(label)}</span></li>`).join("")}</ul>`;
const sub = (teks) => `<h3 class="jm-tp-h3">${esc(teks)}</h3>`;
const kosong = () => `<p class="jm-bantu">${esc(t("le.kosong"))}</p>`;
const namaRujukan = (r) => r.nama || t(r.k);
const rujukanHtml = (a) => (a.length ? `<p class="jm-bantu">${esc(t("le.b.sumber"))}: ${isiHtml(a.map((r) => `${r.bukti ? buktiPilHtml(r.bukti) + " " : ""}${tautan(r.url, namaRujukan(r))}${r.tahun ? ` (${esc(String(r.tahun))})` : ""}`).join("; "))}</p>` : "");

const butirHtml = (a) => (a.length ? `<ul class="jm-le-butir">${a.map((x) => `<li>${x.angka ? `<p class="jm-le-angka"><b>${esc(angkaTeks(x.angka))}</b><small>${esc([x.angka.tahun, x.cakupan && L(x.cakupan)].filter(Boolean).join(", "))}</small></p>` : ""}<p>${esc(L(x.teks))}</p><p class="jm-bantu">${buktiPilHtml(x.bukti)} ${!x.angka && x.cakupan ? esc(L(x.cakupan)) + ". " : ""}${isiHtml(tautan(x.sumber.url, x.sumber.nama))}</p></li>`).join("")}</ul>` : kosong());
const tautBab = (id, ns) => (ns.length ? `<p class="jm-le-bab">${ns.map((n) => `<a class="jm-lihat" href="${esc(rumahTopik(id, n))}">${ikon("buku", 16)}<span>${esc(t("le.bab", { n, judul: L(S.ui.bab[n].j) }))}</span></a>`).join("")}</p>` : "");
const taut = (href, teks) => `<a class="jm-lihat" href="${esc(href)}">${ikon("daftar2", 16)}<span>${esc(teks)}</span></a>`;

/* rentang lintas energi: garis acuan = energi yang sedang dibuka */
async function rentang(id, rows, { satuan, judul, d = 0, lebar }) {
  const ini = rows.find((r) => r.id === id);
  if (!ini) return "";
  return `<figure class="jm-le-gf"><figcaption>${esc(judul)}</figcaption>${isiHtml(await grafikHtml("rentang", { baris: rows.map((r) => ({ label: nm(r.id), a: r.a, b: r.b })), ref: ini.v, refNama: nm(id) }, { lebar, d, satuan, judul }))}</figure>`;
}

const batangLintas = (id, rows, { judul, satuan, d = 0 }) => (rows.some((r) => r.id === id)
  ? `<figure class="jm-le-gf"><figcaption>${esc(judul)}</figcaption>${batangHtml(rows.map((r) => ({ label: nm(r.id), bagian: [{ nilai: r.v, kelas: "jm-an-c1" }], teks: `${num(r.v, d)} ${satuan}`, sorot: r.id === id })), { label: judul })}</figure>` : "");

const ISI = {
  async kenapa(x) { return { html: butirHtml(x.butir), inti: L(x.butir[0]?.teks) }; },
  async teknologi(x) { return { html: x.teks ? `<p class="jm-tp-p">${esc(L(x.teks))}</p>` : kosong(), inti: x.teks ? L(x.teks) : "" }; },
  async riset(x) {
    const a = [[x.siap, "le.riset.siap"], [x.uji, "le.riset.uji"], [x.karya, "le.riset.karya"]].filter(([n]) => n);
    const karya = (x.karya >= 200 ? "\u2265 " : "") + num(x.karya);
    return { html: ubin(a.map(([n, k]) => [k === "le.riset.karya" ? karya : num(n), t(k)])) + rujukanHtml(x.rujukan), inti: x.siap || x.uji ? t("le.riset.inti", { siap: num(x.siap), uji: num(x.uji) }) : `${karya} ${t("le.riset.karya")}` };
  },
  async integrasi(x, c) {
    const k = x.utama, teks = k ? `${typeof k.nilai === "number" ? num(k.nilai, k.d || 0) : tok(k.nilai)} ${k.satuan ? L(k.satuan) : ""}` : "";
    const deret = k?.deret?.length > 2 ? `<figure class="jm-le-gf"><figcaption>${esc(L(k.label))} (${esc(L(k.satuan))})</figcaption>${isiHtml(garisTip(k.deret.map((p) => p[0]), [{ nama: nm(c.id), v: k.deret.map((p) => p[1]), sorot: true }], { d: k.d || 0, label: L(k.label), lebar: c.lebar }))}</figure>` : k ? ubin([[teks, L(k.label)]]) : "";
    const lahan = await rentang(c.id, lintas(c.lembar, "lahan_air", ["ha/MW", "ha/MWp"]), { satuan: "ha/MW", judul: t("le.lahan.judul"), d: 2, lebar: c.lebar });
    const belum = x.terpasang ? "" : t("le.integrasi.belum");
    return { html: (belum ? `<p class="jm-bantu">${esc(belum)}</p>` : "") + deret + rujukanHtml(x.rujukan) + butirHtml(x.butir) + sub(t("le.lahan.sub")) + lahan + (lahan ? `<p class="jm-bantu">${esc(t("le.lahan.ket"))}</p>` : "") + butirHtml(x.lahan), inti: k ? [belum, `${L(k.label)}: ${teks}`].filter(Boolean).join(" ") : L(x.butir[0]?.teks) };
  },
  async pemain(x) {
    const a = x.agregat;
    let html = "", inti = "";
    if (a) {
      const tanpa = a.tanpa_mw ? t("le.pemain.tanpa", { n: num(a.tanpa_mw) }) : "";
      inti = [a.mw ? t("le.pemain.inti", { n: num(a.jumlah), mw: num(a.mw) }) : t("le.pemain.jumlah", { n: num(a.jumlah) }), tanpa].filter(Boolean).join("; ");
      const status = Object.entries(a.status).sort((p, q) => q[1].n - p[1].n).map(([k, v]) => ({ label: t("pj.st." + k), bagian: [{ nilai: v.n, kelas: "jm-an-c1" }], teks: `${num(v.n)} (${v.mw ? num(v.mw) + " MW" : t("le.pemain.belum_mw")})` }));
      html = `<p class="jm-tp-p">${esc(inti)}</p>` + batangHtml(status, { label: inti }) + `<p class="jm-bantu">${esc([t("le.pemain.ket", { n: num(x.lain) }), tanpa && tanpa + "."].filter(Boolean).join(" "))}</p>`;
    } else html = kosong();
    if (x.pemain) html += ubin([[num(x.pemain), t("le.pemain.pelaku")]]);
    return { html: html + taut("/sektor", t("le.pemain.sektor")), inti: inti || (x.pemain ? `${num(x.pemain)} ${t("le.pemain.pelaku")}` : "") };
  },
  async biaya(x, c) {
    const i = x.irr;
    if (!i) return { html: kosong() + taut("/hitung", t("le.biaya.hitung")), inti: "" };
    const inti = t("le.biaya.inti", { tengah: num(i.tengah, 1), min: num(i.min, 1), maks: num(i.maks, 1), n: num(i.n) });
    const gf = await grafikHtml("rentang", { baris: [{ label: nm(c.id), a: i.min, b: i.maks, t: i.tengah }], tengahNama: t("le.biaya.tengah") }, { lebar: c.lebar, d: 1, satuan: "%", judul: t("le.biaya.judul") });
    return { html: `<p class="jm-tp-p">${esc(inti)} ${hipPil()}</p><figure class="jm-le-gf"><figcaption>${esc(t("le.biaya.judul"))}</figcaption>${isiHtml(gf)}</figure><p class="jm-bantu">${esc(t("le.biaya.ket"))}</p>` + rujukanHtml(x.rujukan) + taut("/hitung", t("le.biaya.hitung")), inti };
  },
  async dampak(x) {
    if (!x.butir.length) return { html: kosong(), inti: "" };
    const kol = (s) => `<div class="jm-le-kol jm-le-${esc(s)}"><h3 class="jm-tp-h3">${esc(t("le.dampak." + s))}</h3>${butirHtml(x.butir.filter((b) => b.sisi === s))}</div>`;
    return { html: `<p class="jm-bantu">${esc(t("le.dampak.ket"))} ${analisisPil()}</p><div class="jm-le-dua">${kol("untung")}${kol("tanggung")}</div>`, inti: L(x.butir[0].teks) };
  },
  async risiko(x) {
    let html = "", inti = [];
    const batang = (judul, kelas) => {
      const a = ["rendah", "normal", "sedang", "waspada", "tinggi", "sangat-tinggi", "kritis"].filter((k) => kelas[k]);
      if (!a.length) return "";
      return sub(judul) + batangHtml(a.map((k) => ({ label: t("le.kelas." + k), bagian: [{ nilai: kelas[k], kelas: "jm-an-c1" }], teks: num(kelas[k]) })), { label: judul });
    };
    if (x.kelas) { html += batang(t("le.risiko.tapak", { n: num(x.nRisiko) }), x.kelas); inti.push(t("le.risiko.tapak", { n: num(x.nRisiko) })); }
    const nm2 = Object.values(x.macet).reduce((a, b) => a + b, 0);
    if (nm2) { html += batang(t("le.risiko.macet", { n: num(nm2) }), x.macet); inti.push(t("le.risiko.macet", { n: num(nm2) })); }
    return { html: (html ? html + `<p class="jm-bantu">${esc(t("le.risiko.ket"))} ${hipPil()}</p>` + rujukanHtml(x.rujukan) : kosong()) + taut("/risiko", t("le.risiko.rinci")), inti: inti.join("; ") };
  },
  async rantai(x, c) {
    const bangun = batangLintas(c.id, lintas(c.lembar, "tenaga_kerja", ["orang-tahun/MW"]), { satuan: t("le.kerja.satuan"), judul: t("le.kerja.judul"), d: 1 });
    const umur = lintas(c.lembar, "akhir_pakai", ["tahun"]);
    const waktu = batangLintas(c.id, umur, { satuan: t("le.umur.satuan"), judul: t("le.umur.judul") });
    const ini = umur.find((r) => r.id === c.id);
    return {
      html: (x.sertifikat ? ubin([[num(x.sertifikat), t("le.tkdn")]]) + taut("/rantai-global?tab=tkdn", t("le.tkdn.rinci")) : `<p class="jm-bantu">${esc(t("le.tkdn.kosong"))}</p>`)
        + sub(t("le.kerja.sub")) + bangun + (bangun ? `<p class="jm-bantu">${esc(t("le.kerja.ket"))}</p>` : "") + butirHtml(x.kerja)
        + sub(t("le.akhir.sub")) + waktu + butirHtml(x.akhir),
      inti: [x.sertifikat && `${num(x.sertifikat)} ${t("le.tkdn")}`, ini && t("le.umur.inti", { n: num(ini.v) })].filter(Boolean).join("; ") || L(x.kerja[0]?.teks),
    };
  },
  async potensi(x, c) {
    let html = "", inti = "";
    const a = x.arah;
    if (a) {
      const rows = ["potensi", "pasang", "r2034", "r2060"].filter((k) => a[k]?.n != null).map((k) => ({ label: t("le.arah." + k), bagian: [{ nilai: a[k].n, kelas: "jm-an-c1" }], teks: num(a[k].n, Number.isInteger(a[k].n) ? 0 : a[k].n < 10 ? 2 : 1) + " GW" }));
      if (rows.length) {
        inti = rows.slice(0, 2).map((r) => `${r.label} ${r.teks}`).join(", ");
        const s = [...new Set(["potensi", "pasang", "r2034", "r2060"].flatMap((k) => a[k]?.s || []))].map((k) => c.arah.sumber[k]).filter(Boolean);
        html += batangHtml(rows, { label: t("le.arah.judul") }) + `<p class="jm-bantu">${isiHtml(s.map((y) => tautan(y.url, y.judul)).join("; "))}</p>${c.id === "bayu" ? `<p class="jm-pb-metode" role="note">${ikon("peringatan", 16)}<span>${esc(t("pb.bd.beda_metode"))}</span></p>` : ""}`;
      }
    }
    html += sub(t("pb.bd.judul"));
    html += x.kartu.length ? `<div class="jm-pb-kisi">${isiHtml(x.kartu.map((k) => kartuPotensi(k, { judulEnergi: false })).join(""))}</div>` : kosong();
    return { html: html + taut("/topik#potensi", t("le.potensi.semua")), inti: [inti, x.kartu.length && t("le.potensi.n", { n: num(x.kartu.length) })].filter(Boolean).join("; ") };
  },
  async kerjasama(x) {
    const a = [[num(x.organisasi), t("le.kerjasama.organisasi")], [num(x.acara), t("le.kerjasama.acara")]].filter((_, i) => [x.organisasi, x.acara][i]);
    return { html: (a.length ? ubin(a) : kosong()) + taut("/lelang", t("le.kerjasama.lelang")), inti: a.map((r) => r.join(" ")).join(", ") };
  },
};

function daftarSumber(model, D) {
  const m = new Map();
  const tambah = (s, tanggal) => s?.url && m.set(s.url, { sumber: s.nama || s.judul, url: s.url, tanggal: tanggal || D.lembar.dibangun_pada });
  for (const b of model) {
    for (const x of [...(b.butir || []), ...(b.lahan || []), ...(b.kerja || []), ...(b.akhir || [])]) tambah(x.sumber);
    for (const r of b.rujukan || []) tambah({ nama: namaRujukan(r), url: r.url });
  }
  for (const k of model[9].kartu) { tambah(k.potensi.sumber); tambah(k.terpakai.sumber); k.contoh.forEach((c) => tambah(c.sumber)); tambah(k.gagal?.sumber); }
  return [...m.values()];
}

export async function lembar(ctx, el) {
  for (const href of ["/analisis.css", "/grafik.css"]) if (!document.querySelector(`link[href="${href}"]`)) document.head.insertAdjacentHTML("beforeend", `<link rel="stylesheet" href="${esc(href)}">`);
  el.innerHTML = hantuHtml(8);
  const d = (f) => muat(`/data/${f}.json`);
  const [data, potensi, terpadu, inovasi, arah, risiko, macet, tkdn, finansial] = await Promise.all(["lembar_energi", "potensi_belum", "proyek_terpadu", "inovasi", "arah", "risiko_proyek", "proyek_macet", "tkdn", "analisis_finansial"].map(d));
  if (!data || !potensi) { el.innerHTML = galatHtml("layanan"); el.querySelector("[data-aksi=ulang]")?.addEventListener("click", () => lembar(ctx, el)); return; }
  const D = { lembar: data, potensi, naskah: ctx.naskah, dasar: ctx.dasar, terpadu, inovasi, arah, risiko, macet, tkdn, finansial };
  const model = lembarModel(ctx.id, D);
  const lebar = Math.min(680, Math.max(280, el.clientWidth - 40));
  const c = { id: ctx.id, lembar: data, arah, lebar };
  const sumberSemua = daftarSumber(model, D);
  const bagian = [];
  for (const b of model) {
    if (b.k === "sumber") continue;
    let r;
    try { r = b.ada ? await ISI[b.k](b, c) : { html: kosong(), inti: "" }; } catch (e) { console.error("lembar", b.k, e); r = { html: kosong(), inti: "" }; }
    bagian.push({ ...b, ...r, html: r.html + tautBab(ctx.id, b.bab || []) });
  }
  bagian.push({ n: 12, k: "sumber", ada: true, inti: t("le.sumber.n", { n: num(sumberSemua.length) }), html: `<ul class="jm-tp-sumber">${sumberSemua.map((s) => `<li><b>${isiHtml(tautan(s.url, s.sumber))}</b></li>`).join("")}</ul>` + tautBab(ctx.id, [38].filter(() => ctx.naskah)) });
  const judul = (b) => `${b.n}. ${t("le.b." + b.k)}`;
  const ex = (id, ik, judulHtml, isiHtml, sumber = "") => exHtml({ id, ikon: ik, judulHtml, aksiHtml: aksiHtml({ png: false, sajian: false, pdf: true }) + sumber, isiHtml, kelas: "jm-tp-bab jm-le" });
  const ringkas = `<p class="jm-bantu">${esc(t("le.ringkas.ket", { nama: nm(ctx.id), tanggal: data.dibangun_pada }))}</p><dl class="jm-le-ringkas">${bagian.map((b) => `<div><dt><a href="#le-${esc(b.n)}">${esc(judul(b))}</a></dt><dd>${esc(b.inti || t("le.kosong"))}</dd></div>`).join("")}</dl>`;
  const sumberBagian = (b) => {
    const a = [...(b.butir || []), ...(b.lahan || []), ...(b.kerja || []), ...(b.akhir || [])].map((x) => ({ sumber: x.sumber.nama, url: x.sumber.url, tanggal: data.dibangun_pada }));
    a.push(...(b.rujukan || []).map((r) => ({ sumber: namaRujukan(r), url: r.url, tanggal: data.dibangun_pada })));
    return sumberLipat([...new Map(a.map((x) => [x.url, x])).values()]);
  };
  el.innerHTML = ex("le-ringkas", "daftar", esc(t("le.ringkas.judul")), ringkas) + bagian.map((b) => ex("le-" + b.n, IKON[b.k], esc(judul(b)), b.html, sumberBagian(b))).join("");
  pasangBar(el);
  if (location.hash.startsWith("#le-") || location.hash.startsWith("#potensi-")) nanti(() => el.querySelector(location.hash)?.scrollIntoView());
}
