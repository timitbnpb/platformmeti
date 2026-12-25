/* Bagian data tertaut (aturan pemilik: tiap data baru tertaut dua arah). Dipakai /o/<id>, /p/<id>, /wilayah/<kode>.
   Satu bagian ringkas per sumber, hilang bila kosong. Teks lewat t() (kunci td.*); nilai data lewat esc(); tanpa gaya inline. */
import { t, angka, ada, tanggal } from "/i18n.js";
import { esc, saatDekat } from "/inti/umum.js";
import { exHtml, sumberHtml, lihatSemuaHtml } from "/inti/komponen.js";
import { hlHtml } from "/inti/aksi_ex.js";
import { muat } from "/publik.js";

export const ambil = (n) => muat(n).catch(() => null);
const urut = (a, f) => a.toSorted((x, y) => f(y) - f(x));
export const slug = (k) => (ada("td.s." + k) ? t("td.s." + k) : String(k || "").replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase()));
const daftarSlug = (a, n = 5) => (a || []).slice(0, n).map((k) => `<span class="jm-pil">${esc(slug(k))}</span>`).join(" ");
export const tgl = (s) => (s ? tanggal(String(s).slice(0, 10)) : "-");
const nama = (iso) => { try { return new Intl.DisplayNames([document.documentElement.lang || "id"], { type: "region" }).of(String(iso).toUpperCase()); } catch { return String(iso || ""); } };
const bendera = (iso) => (/^[a-z]{2}$/i.test(iso || "") ? `<span class="td-neg"><img class="td-bd" src="/img/bendera/${esc(String(iso).toLowerCase())}.svg" width="20" height="15" alt="" loading="lazy" decoding="async"><span>${esc(nama(iso))}</span></span>` : "-");
export const usd = (v) => (v == null ? "-" : t("td.usd", { n: angka(v, { desimal: v < 10 ? 1 : 0 }) }));
const th = (k, kls = "") => `<th scope="col"${kls ? ` class="${kls}"` : ""}>${esc(t(k))}</th>`;
export const td = (k, isi, kls = "") => `<td data-label="${esc(t(k))}"${kls ? ` class="${kls}"` : ""}>${isi}</td>`;
export const tbl = (kolom, baris) => `<div class="jm-gulir"><table class="jm-tabel jm-tabel-tetap"><thead><tr>${kolom.map(([k, c]) => th(k, c)).join("")}</tr></thead><tbody>${baris.join("")}</tbody></table></div>`;
export const taut = (href, teks) => `<a href="${esc(href)}">${esc(teks)}</a>`;

/* satu bagian exhibit; n = jumlah baris (0 = bagian disembunyikan) */
export function bagian({ id, ik, topik, j, n, hl, isi, tglData, lihat, sub }) {
  if (!n) return "";
  return exHtml({
    id, ikon: ik, topik: t(topik), judulHtml: hlHtml(j, hl ?? angka(n)), subHtml: sub ? esc(t(sub)) : "",
    aksiHtml: tglData ? sumberHtml(esc(t("pf.sumber_data", { tanggal: tgl(tglData) }))) : "",
    isiHtml: isi, kakiHtml: lihat ? lihatSemuaHtml(lihat[0], t(lihat[1])) : "",
  });
}

/* bagian tambahan: modul dan datanya baru diambil saat wadahnya mendekati layar; tanpa isi, wadah dibuang */
/* bagian yang datanya besar: halaman digambar dulu dengan wadahSusul(), isinya menyusul */
export const wadahSusul = (id) => `<div id="${esc(id)}" class="jm-hantu"></div>`;
export async function susulkan(el, janji) {
  const h = await Promise.resolve(janji).catch(() => "");
  if (el?.isConnected) { if (h) el.outerHTML = h; else el.remove(); }
}
export function pasangLain(el, nama, ...arg) {
  if (!el) return;
  saatDekat(el, async () => {
    const h = await import("/tertaut_lain.js").then((m) => m[nama](...arg)).catch(() => "");
    if (h) el.outerHTML = h; else el.remove();
  });
}

/* ================= hitungan murni grafik wilayah dan proyek (diuji tests/wilayah-profil_grafik.test.mjs) ================= */
const angkaSah = (v) => Number.isFinite(v) && v >= 0;

/* watt terpasang per penduduk; acuan = total MW dibagi total penduduk baris yang sama */
export function kapasitasPerOrang(baris) {
  const sah = (r) => angkaSah(r.kapasitas_terpasang_mw) && Number.isFinite(r.penduduk) && r.penduduk > 0;
  const ok = (baris ?? []).filter(sah);
  const rows = ok.map((r) => ({ kode: r.kode, nama: r.provinsi, mw: r.kapasitas_terpasang_mw, penduduk: r.penduduk, w: (r.kapasitas_terpasang_mw * 1e6) / r.penduduk })).sort((a, b) => b.w - a.w);
  const mw = ok.reduce((a, r) => a + r.kapasitas_terpasang_mw, 0), pend = ok.reduce((a, r) => a + r.penduduk, 0);
  return { rows, acuan: pend ? (mw * 1e6) / pend : null, kosong: (baris ?? []).filter((r) => !sah(r)).map((r) => r.provinsi) };
}

/* tahun data tidak seragam antarprovinsi: tulis rentang min-maks, bukan tahun baris pertama */
export function rentangTahun(baris, kunci) {
  const a = (baris ?? []).map((r) => r[kunci]).filter(Number.isFinite), min = Math.min(...a), maks = Math.max(...a);
  return !a.length ? "-" : min === maks ? String(min) : `${min}-${maks}`;
}
/* lebar segmen batang 100%: dibulatkan ke bawah, sebab toFixed(2) bisa berjumlah 100,01% dan segmen pecah baris di ponsel */
export const lantai2 = (v) => Math.floor(v * 100) / 100;

export const TEK_BAURAN = ["hidro", "panas-bumi", "surya", "bayu", "bioenergi"];
/* bauran EBT terpasang (per_teknologi_mw) dalam persen; total nol atau kosong tidak digambar */
export function bauranEbt(baris) {
  const semua = (baris ?? []).map((p) => {
    const mw = TEK_BAURAN.map((tek) => ({ tek, mw: angkaSah(p.per_teknologi_mw?.[tek]) ? p.per_teknologi_mw[tek] : 0 }));
    const total = mw.reduce((a, x) => a + x.mw, 0);
    return { kode: p.kode, nama: p.nama, total, bagian: total > 0 ? mw.map((x) => ({ ...x, persen: (x.mw / total) * 100 })) : [] };
  });
  return { rows: semua.filter((r) => r.total > 0).sort((a, b) => b.total - a.total), kosong: semua.filter((r) => !(r.total > 0)).map((r) => r.nama) };
}

/* tambahan EBT RUPTL per tahun COD di satu provinsi. Penyimpanan bukan pembangkit (tidak ikut); baris bertahap dicatat di tahun COD pertama. */
export function ruptlPerTahun(baris, namaProv) {
  const ebt = (baris ?? []).filter((b) => b.teknologi !== "penyimpanan" && angkaSah(b.kapasitas_mw));
  const punya = ebt.filter((b) => b.provinsi && b.provinsi === namaProv), per = new Map(), teks = new Set();
  let total = 0, bertahap = 0, tanpaTahun = 0;
  for (const b of punya) {
    total += b.kapasitas_mw;
    const th = Math.min(...(b.cod_tahun ?? []).filter(Number.isFinite));
    if (!Number.isFinite(th)) { tanpaTahun++; continue; }
    if (b.cod_tahun.length > 1) bertahap++;
    const o = per.get(th) ?? {};
    o[b.teknologi] = (o[b.teknologi] ?? 0) + b.kapasitas_mw;
    per.set(th, o); teks.add(b.teknologi);
  }
  return { tahun: [...per].sort((a, b) => a[0] - b[0]).map(([th, nilai]) => ({ th, nilai })), tek: [...teks], total, n: punya.length, bertahap, tanpaTahun, tanpaProv: ebt.filter((b) => !b.provinsi).length };
}

export const STATUS_DESA = ["mandiri", "maju", "berkembang", "tertinggal", "sangat_tertinggal"];
/* status desa (IDM) provinsi dibanding nasional; basis = jumlah lima status. Tanpa baris = null. */
export function statusDesa(data, kode) {
  const p = (data?.baris ?? []).find((b) => String(b.kode) === String(kode));
  const hitung = (o) => {
    const total = STATUS_DESA.reduce((a, k) => a + (angkaSah(o?.[k]) ? o[k] : 0), 0);
    return total ? { total, bagian: STATUS_DESA.map((k) => ({ k, n: o[k] ?? 0, persen: ((o[k] ?? 0) / total) * 100 })), baik: (((o.mandiri ?? 0) + (o.maju ?? 0)) / total) * 100 } : null;
  };
  const prov = hitung(p), nas = hitung(data?.nasional_2024);
  return prov && nas ? { prov, nas, tahun: p.tahun } : null;
}

/* posisi kapasitas proyek di antara proyek setekno: hanya satuan MW dan minimal 10 proyek */
const KELAS_MW = [["< 1", 0], ["1-10", 1], ["10-50", 10], ["50-100", 50], ["100-500", 100], ["500+", 500]];
const mwProyek = (p) => { const k = p?.kapasitas?.[0]; return k && k.satuan === "MW" && angkaSah(k.nilai) ? k.nilai : null; };
export function kelasMw(baris, id) {
  const ini = (baris ?? []).find((p) => p.id === id), v = mwProyek(ini);
  if (v === null) return null;
  const sejenis = baris.filter((p) => p.teknologi === ini.teknologi && mwProyek(p) !== null);
  if (sejenis.length < 10) return null;
  const kelas = (x) => KELAS_MW.findLastIndex(([, lo]) => x >= lo), sendiri = kelas(v);
  const items = KELAS_MW.map(([label], i) => ({ label, v: sejenis.filter((p) => kelas(mwProyek(p)) === i).length, sorot: i === sendiri }));
  return { items, total: sejenis.length, mw: v, kelas: KELAS_MW[sendiri][0], n: items[sendiri].v, tek: ini.teknologi };
}

/* pembanding untuk tautan /banding (butuh dua butir): proyek setekno berkapasitas terdekat */
export function pasanganProyek(baris, id) {
  const ini = (baris ?? []).find((p) => p.id === id);
  if (!ini) return null;
  const v = mwProyek(ini) ?? 0, jarak = (p) => Math.abs((mwProyek(p) ?? 0) - v);
  return baris.filter((p) => p.id !== id && p.teknologi === ini.teknologi).sort((a, b) => jarak(a) - jarak(b) || a.id.localeCompare(b.id))[0]?.id ?? null;
}

/* komitmen pendanaan proyek, tanpa baris yang sudah tampil di pembiayaan luar (URL sama, atau pemberi+tahun+nilai sama) */
export function komitmenProyek(daftar, id, luar = []) {
  const kunci = (pemberi, tahun, juta) => (pemberi && tahun && angkaSah(juta) ? [String(pemberi).trim().toLowerCase(), tahun, Math.round(juta)].join("|") : null);
  const url = new Set(luar.flatMap((b) => [b.url, b.sumber_url]).filter(Boolean)), sama = new Set(luar.map((b) => kunci(b.pemberi, b.tahun, b.nilai_usd_juta)).filter(Boolean));
  return (daftar ?? []).filter((b) => id && b.proyek_id === id && !url.has(b.url) && !sama.has(kunci(b.pemberi, b.tahun, b.nilai_usd == null ? null : b.nilai_usd / 1e6)))
    .sort((a, b) => (b.tahun || 0) - (a.tahun || 0));
}

/* ================= /o/<id> ================= */
export async function bagianOrg(id, { proyekAda } = {}) {
  /* semua berkas diminta sekaligus; pemanggilan di bawah memakai promise yang sama (muat() menyimpannya) */
  ["global/pelaku_global", "global/pemasok_wte", "global/pemasok_lain", "global/pemasok_surya", "transaksi", "karbon_registri", "pltu", "global/pembiayaan_luar", "obligasi_hijau", "bioenergi", "hidrogen", "baterai_ev", "hilirisasi", "surya_modul", "rantai_plts", "panas_bumi", "gas", "angin", "psel", "hidro", "proyek_terpadu", "nuklir", "lelang"].forEach(ambil);
  const [pg, wte, lain, sur, trx, kar, plt, pb, ob] = await Promise.all(["global/pelaku_global", "global/pemasok_wte", "global/pemasok_lain", "global/pemasok_surya", "transaksi", "karbon_registri", "pltu", "global/pembiayaan_luar", "obligasi_hijau"].map(ambil));
  const bn = await ambil("bioenergi");
  const h2 = await ambil("hidrogen");
  const out = [];

  /* peran global */
  const gl = (pg?.baris || []).filter((b) => b.org_id === id);
  if (gl.length) {
    const kartu = gl.map((b) => {
      const ikat = [...new Map((b.proyek_indonesia || []).map((x) => [x.proyek_id, x])).values()].filter((x) => !proyekAda || proyekAda.has(x.proyek_id)).slice(0, 8);
      return `<div class="td-kartu"><dl class="pf-satu"><div><dt>${esc(t("td.negara"))}</dt><dd>${bendera(b.negara_iso2)}</dd></div>`
        + `<div><dt>${esc(t("td.kelompok"))}</dt><dd>${esc(slug(b.kelompok))}</dd></div>`
        + `<div><dt>${esc(t("td.peran"))}</dt><dd>${daftarSlug(b.peran)}</dd></div>`
        + `<div><dt>${esc(t("td.topik"))}</dt><dd>${daftarSlug(b.topik, 8)}</dd></div>`
        + (b.tahun_berdiri ? `<div><dt>${esc(t("td.berdiri"))}</dt><dd>${esc(String(b.tahun_berdiri))}</dd></div>` : "")
        + `</dl>${ikat.length ? `<p class="td-ikat"><b>${esc(t("td.ikat"))}</b> ${ikat.map((x) => `${taut("/p/" + encodeURIComponent(x.proyek_id), x.nama || x.proyek_id)} <small>${esc(slug(x.peran))}</small>`).join("; ")}</p>` : ""}</div>`;
    }).join("");
    out.push(bagian({ id: "peran-global", ik: "globe", topik: "td.ey.global", j: "td.j.global", n: gl.length, isi: kartu, tglData: pg.dibangun_pada, lihat: ["/rantai-global", "td.lihat.rantai"] }));
  }

  /* ekosistem baterai dan kendaraan listrik */
  const [be, hili] = await Promise.all(["baterai_ev", "hilirisasi"].map(ambil));
  const bt = [];
  for (const th of be?.tahap || []) for (const p of th.pemain || []) if ([p.org_id, ...(p.org_lain || [])].includes(id)) bt.push({ tab: th.id, nama: p.nama, st: p.status });
  for (const b of hili?.baris || []) if ((b.pemilik || []).some((p) => p.org_id === id)) { const tab = b.rantai === "sel" ? "sel" : b.rantai === "smelter" || b.jenis === "hpal" ? "olah" : ""; if (tab) bt.push({ tab, nama: b.nama, st: b.status }); }
  if (bt.length) {
    const baris = bt.map((p) => `<tr>${td("td.c.tahap", taut("/baterai-ev?tab=" + encodeURIComponent(p.tab), t("bev.tab." + p.tab)))}${td("td.c.proyek", esc(p.nama))}${td("td.c.status", ada("bev.st." + p.st) ? esc(t("bev.st." + p.st)) : "-")}</tr>`);
    out.push(bagian({ id: "baterai-ev", ik: "baterai", topik: "td.ey.baterai", j: "td.j.baterai", n: bt.length, isi: tbl([["td.c.tahap"], ["td.c.proyek"], ["td.c.status"]], baris), tglData: be?.dibangun_pada, lihat: ["/baterai-ev", "td.lihat.baterai"] }));
  }

  /* pemasok (surya / sampah-energi / rantai lain) */
  const pas = [];
  for (const b of (sur?.baris || []).filter((x) => x.id === id)) pas.push({ tab: "surya", neg: b.negara_iso2, seg: b.segmen, prod: b.segmen, ind: (b.proyek_indonesia || []).length });
  for (const b of (wte?.baris || []).filter((x) => x.id === id || x.organisasi_id_ada === id)) pas.push({ tab: "wte", neg: b.negara, seg: b.teknologi, prod: b.komponen, ind: (b.indonesia || []).length });
  for (const b of (lain?.baris || []).filter((x) => x.organisasi_id === id)) pas.push({ tab: (b.segmen || [])[0] || "lain", neg: b.negara_iso2, seg: b.segmen, prod: b.subsegmen?.length ? b.subsegmen : b.produk, ind: (b.proyek_indonesia || []).length });
  if (pas.length) {
    const baris = pas.map((p) => `<tr>${td("td.c.rantai", taut("/rantai-global?tab=" + encodeURIComponent(p.tab), slug(p.tab)))}${td("td.c.negara", bendera(p.neg))}${td("td.c.segmen", daftarSlug(p.seg))}${td("td.c.produk", daftarSlug(p.prod, 6))}${td("td.c.ind", p.ind ? esc(angka(p.ind)) : "-", "jm-num")}</tr>`);
    out.push(bagian({ id: "pemasok", ik: "pabrik", topik: "td.ey.pemasok", j: "td.j.pemasok", n: pas.length, isi: tbl([["td.c.rantai"], ["td.c.negara"], ["td.c.segmen"], ["td.c.produk"], ["td.c.ind", "jm-num"]], baris), tglData: lain?.dibangun_pada || wte?.dibangun_pada, lihat: ["/rantai-global", "td.lihat.rantai"] }));
  }

  /* surya ujung ke ujung: peran di rantai surya (pemasok global, pabrik modul Indonesia, hilirisasi silika, asosiasi); rujukan id, tab tujuan */
  const [sm, rpl] = await Promise.all(["surya_modul", "rantai_plts"].map(ambil));
  const peranSur = [];
  for (const b of (sur?.baris || []).filter((x) => x.id === id)) peranSur.push(["pemasok", "rantai", b.segmen]);
  if ((rpl?.pabrikan || []).some((p) => p.id === id) || (rpl?.fasilitas_lain || []).some((f) => f.perusahaan_id === id)) peranSur.push(["pabrik", "rantai", ["modul"]]);
  if ((sm?.bahan?.hilir || []).some((h) => h.org_id === id)) peranSur.push(["hilir", "bahan", ["silika"]]);
  if ((sm?.rujukan?.organisasi || []).includes(id) && !peranSur.length) peranSur.push(["asosiasi", "proyek", []]);
  if (peranSur.length) out.push(bagian({ id: "surya", ik: "panel-surya", topik: "sur.td.ey", j: "sur.td.j", n: peranSur.length, tglData: sm?.dibangun_pada, lihat: ["/surya", "sur.td.lihat"],
    isi: tbl([["td.c.peran"], ["td.c.rantai"], ["td.c.segmen"]], peranSur.map(([p, tab, seg]) => `<tr>${td("td.c.peran", esc(t("sur.td.p." + p)))}${td("td.c.rantai", taut("/surya?tab=" + tab, t("sur.tab." + tab)))}${td("td.c.segmen", daftarSlug(seg))}</tr>`)) }));

  /* bioenergi: peran pemain di rantai bioenergi (rujukan bioenergi.json, tab tujuan) */
  const R = bn?.rujukan || {}, peranBio = [["produsen_fame", "fame", "biodiesel"], ["produsen_etanol", "etanol", "bioetanol"], ["pemasok_biomassa", "biomassa", "listrik"], ["operator", "cofiring", "listrik"], ["asosiasi", "asosiasi", "biodiesel"], ["pabrikan_global", "pabrikan", "biodiesel"]]
    .filter(([k]) => (R[k] || []).includes(id)).map(([, p, tab]) => [p, tab]);
  if ((bn?.saf?.org_ids || []).includes(id)) peranBio.push(["saf", "saf"]);
  if ((bn?.pelet?.org_ids || []).includes(id)) peranBio.push(["pelet", "pelet"]);
  if ((bn?.biogas?.pltbg || []).some((u) => (u.org_ids || []).includes(id))) peranBio.push(["biogas", "biogas"]);
  out.push(bagian({ id: "bioenergi", ik: "bioenergi", topik: "td.ey.bio", j: "td.j.bio", n: peranBio.length, tglData: bn?.dibangun_pada, lihat: ["/bioenergi", "td.lihat.bio2"],
    isi: tbl([["td.c.peran"], ["td.c.rantai"]], peranBio.map(([p, tab]) => `<tr>${td("td.c.peran", esc(t("td.bio.p." + p)))}${td("td.c.rantai", taut("/bioenergi?tab=" + tab, t("bn.tab." + tab)))}</tr>`)) }));

  /* panas bumi: pemain dan pemasok di modul /panas-bumi (rujukan panas_bumi.json, tab tujuan) */
  const pbd = await ambil("panas_bumi"), peranPb = [];
  if ((pbd?.pemain || []).some((p) => p.org_id === id)) peranPb.push(["pemain", "pemain"]);
  if ((lain?.baris || []).some((b) => b.organisasi_id === id && (b.segmen || []).includes("panas-bumi"))) peranPb.push(["pemasok", "teknologi"]);
  if (peranPb.length) out.push(bagian({ id: "panas-bumi", ik: "panas-bumi", topik: "td.ey.pb", j: "td.j.pb", n: peranPb.length, tglData: pbd?.dibangun_pada, lihat: ["/panas-bumi", "td.lihat.pb2"],
    isi: tbl([["td.c.peran"], ["td.c.rantai"]], peranPb.map(([p, tab]) => `<tr>${td("td.c.peran", esc(t("td.pb.p." + p)))}${td("td.c.rantai", taut("/panas-bumi?tab=" + tab, t("pbm.tab." + tab)))}</tr>`)) }));

  /* gas: pemain di modul /gas (rujukan gas.json, tab tujuan) */
  const gsd = await ambil("gas"), peranGs = [];
  if ((gsd?.pemain || []).some((p) => p.org_id === id)) peranGs.push("pemain");
  if ((gsd?.pembangkit?.proyek || []).some((p) => p.pemilik.some((o) => o.org_id === id))) peranGs.push("pembangkit");
  if (peranGs.length) out.push(bagian({ id: "gas", ik: "gas", topik: "td.ey.gas", j: "td.j.gas", n: peranGs.length, tglData: gsd?.dibangun_pada, lihat: ["/gas", "td.lihat.gas"],
    isi: tbl([["td.c.peran"], ["td.c.rantai"]], peranGs.map((tab) => `<tr>${td("td.c.peran", esc(t("td.gas.p." + tab)))}${td("td.c.rantai", taut("/gas?tab=" + tab, t("gsj.tab." + tab)))}</tr>`)) }));

  /* angin: pemain dan pemasok di modul /angin (rujukan angin.json, tab tujuan) */
  const and = await ambil("angin"), peranAng = [];
  if ((and?.pemain || []).some((p) => p.org_id === id)) peranAng.push(["pemain", "pemain"]);
  if ((lain?.baris || []).some((b) => b.organisasi_id === id && (b.segmen || []).includes("bayu"))) peranAng.push(["pemasok", "rantai"]);
  if (peranAng.length) out.push(bagian({ id: "angin", ik: "angin", topik: "td.ey.ang", j: "td.j.ang", n: peranAng.length, tglData: and?.dibangun_pada, lihat: ["/angin", "td.lihat.ang"],
    isi: tbl([["td.c.peran"], ["td.c.rantai"]], peranAng.map(([p, tab]) => `<tr>${td("td.c.peran", esc(t("td.ang.p." + p)))}${td("td.c.rantai", taut("/angin?tab=" + tab, t("ang.tab." + tab)))}</tr>`)) }));

  /* sampah jadi energi: pengembang/mitra PSEL (psel.json) dan pemasok WTE (pemasok_wte.json) di modul /sampah-energi, tab tujuan */
  const psd = await ambil("psel"), peranSwe = [];
  if ((psd?.baris || []).some((r) => (r.pengembang || []).some((p) => p.organisasi_id === id))) peranSwe.push(["pengembang", "konsorsium"]);
  if ((wte?.baris || []).some((b) => b.id === id || b.organisasi_id_ada === id)) peranSwe.push(["pemasok", "pemasok"]);
  if (peranSwe.length) out.push(bagian({ id: "sampah-energi", ik: "sampah-energi", topik: "swe.td.ey", j: "swe.td.j", n: peranSwe.length, tglData: psd?.dibangun_pada, lihat: ["/sampah-energi", "swe.td.lihat"],
    isi: tbl([["td.c.peran"], ["td.c.rantai"]], peranSwe.map(([p, tab]) => `<tr>${td("td.c.peran", esc(t("swe.td.p." + p)))}${td("td.c.rantai", taut("/sampah-energi?tab=" + tab, t("swe.tab." + tab)))}</tr>`)) }));

  /* hidro: pemilik, pemasok, kontraktor, dan pendana di modul /hidro (rujukan hidro.json dan proyek_terpadu.json, tab tujuan) */
  const [hdd, ptd] = await Promise.all([ambil("hidro"), ambil("proyek_terpadu")]), peranHd = [];
  if ((ptd?.baris || []).some((b) => b.tek === "hidro" && b.pemilik?.org_id === id)) peranHd.push(["pemilik", "pembangkit"]);
  if ((lain?.baris || []).some((b) => b.organisasi_id === id && (b.segmen || []).includes("hidro"))) peranHd.push(["pemasok", "pemasok"]);
  if ((hdd?.pemasok?.kontraktor || []).some((k) => k.org_id === id)) peranHd.push(["kontraktor", "pemasok"]);
  if ((hdd?.pendanaan?.butir || []).some((k) => k.org_id === id)) peranHd.push(["pendana", "pendanaan"]);
  if (peranHd.length) out.push(bagian({ id: "hidro", ik: "hidro", topik: "td.ey.hdr", j: "td.j.hdr", n: peranHd.length, tglData: hdd?.dibangun_pada, lihat: ["/hidro", "td.lihat.hdr"],
    isi: tbl([["td.c.peran"], ["td.c.rantai"]], peranHd.map(([p, tab]) => `<tr>${td("td.c.peran", esc(t("td.hdr.p." + p)))}${td("td.c.rantai", taut("/hidro?tab=" + tab, t("hdr.tab." + tab)))}</tr>`)) }));

  /* nuklir: lembaga, pengelola reaktor riset, dan mitra teknologi di modul /nuklir (rujukan nuklir.json, tab tujuan) */
  const nkd = await ambil("nuklir"), peranNk = [];
  if ((nkd?.lembaga?.peta || []).some((p) => p.org_id === id)) peranNk.push(["lembaga", "lembaga"]);
  if ((nkd?.riset?.org_ids || []).includes(id)) peranNk.push(["riset", "riset"]);
  if ((nkd?.teknologi?.vendor || []).some((v) => v.org_id === id || (v.org_tambahan || []).includes(id))) peranNk.push(["teknologi", "teknologi"]);
  if (peranNk.length) out.push(bagian({ id: "nuklir", ik: "nuklir", topik: "td.ey.nkl", j: "td.j.nkl", n: peranNk.length, tglData: nkd?.dibangun_pada, lihat: ["/nuklir", "td.lihat.nkl"],
    isi: tbl([["td.c.peran"], ["td.c.rantai"]], peranNk.map(([p, tab]) => `<tr>${td("td.c.peran", esc(t("td.nkl.p." + p)))}${td("td.c.rantai", taut("/nuklir?tab=" + tab, t("nkl.tab." + tab)))}</tr>`)) }));

  /* hidrogen: peran organisasi di rantai hidrogen (rujukan hidrogen.json, tab tujuan) */
  const peranH2 = [];
  if (h2) {
    const ada = (arr) => (arr || []).some((x) => (Array.isArray(x.org) ? x.org.includes(id) : x.org === id));
    [["sumber", h2.lokasi], ["produksi", h2.produksi], ["turunan", [...(h2.turunan?.rencana || []), ...(h2.turunan?.pabrik_amonia || [])]], ["pemakaian", h2.pemakaian], ["ekspor", h2.ekspor?.nota], ["dunia", h2.dunia?.proyek]].forEach(([tab, arr]) => { if (ada(arr)) peranH2.push(tab); });
    if ((lain?.baris || []).some((b) => b.organisasi_id === id && (b.segmen || []).includes("hidrogen"))) peranH2.push("elektroliser");
  }
  out.push(bagian({ id: "hidrogen", ik: "hidrogen", topik: "td.ey.h2", j: "td.j.h2", n: peranH2.length, tglData: h2?.dibangun_pada, lihat: ["/hidrogen", "td.lihat.h2"],
    isi: tbl([["td.c.peran"], ["td.c.rantai"]], peranH2.map((tab) => `<tr>${td("td.c.peran", esc(t("td.h2.p." + tab)))}${td("td.c.rantai", taut("/hidrogen?tab=" + tab, t("h2.tab." + tab)))}</tr>`)) }));

  /* transaksi */
  const tr = urut((trx?.baris || []).filter((b) => (b.pihak || []).some((p) => p.org_id === id)), (b) => Date.parse(b.tanggal) || 0);
  out.push(bagian({ id: "transaksi", ik: "transaksi", topik: "td.ey.transaksi", j: "td.j.transaksi", n: tr.length, tglData: trx?.dibangun_pada, lihat: ["/transaksi", "td.lihat.transaksi"],
    isi: tbl([["td.c.tanggal"], ["td.c.jenis"], ["td.c.aset"], ["td.c.peran"], ["td.c.nilai", "jm-num"]], tr.map((b) => `<tr>${td("td.c.tanggal", esc(tgl(b.tanggal)))}${td("td.c.jenis", esc(slug(b.jenis)))}${td("td.c.aset", esc(b.aset || "-"))}${td("td.c.peran", esc(slug((b.pihak.find((p) => p.org_id === id) || {}).peran)))}${td("td.c.nilai", b.nilai?.usd_juta != null ? esc((b.nilai.est ? "~" : "") + usd(b.nilai.usd_juta)) : "-", "jm-num")}</tr>`)) }));

  /* karbon: proyek yang dikembangkan */
  const kr = (kar?.baris || []).filter((b) => b.organisasi_id === id);
  out.push(bagian({ id: "karbon", ik: "karbon", topik: "td.ey.karbon", j: "td.j.karbon", n: kr.length, tglData: kar?.dibangun_pada, lihat: ["/karbon", "td.lihat.karbon"],
    isi: tbl([["td.c.proyek"], ["td.c.registri"], ["td.c.sektor"], ["td.c.status"]], kr.map((b) => {
      const r = Array.isArray(b.registri) ? b.registri[0] : null;
      return `<tr>${td("td.c.proyek", esc(b.nama))}${td("td.c.registri", r?.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.nama + " " + r.id)}</a>` : esc(r ? r.nama : "-"))}${td("td.c.sektor", esc(slug(b.sektor)))}${td("td.c.status", esc(slug(b.status)))}</tr>`;
    })) }));

  /* obligasi dan sukuk hijau yang diterbitkan */
  const og = urut((ob?.baris || []).filter((b) => b.penerbit_org_id === id), (b) => b.tahun || 0);
  out.push(bagian({ id: "obligasi-hijau", ik: "kartu", topik: "td.ey.obligasi", j: "td.j.obligasi", n: og.length, tglData: ob?.dibangun_pada, lihat: ["/investasi#obligasi", "td.lihat.obligasi"],
    isi: tbl([["td.c.instrumen"], ["td.c.tahun"], ["td.c.nilai", "jm-num"], ["td.c.kupon", "jm-num"], ["td.c.tenor", "jm-num"], ["td.c.bukti"]], og.map((b) => `<tr>${td("td.c.instrumen", b.sumber_url ? `<a href="${esc(b.sumber_url)}" target="_blank" rel="noopener noreferrer">${esc(b.instrumen)}</a>` : esc(b.instrumen))}${td("td.c.tahun", esc(String(b.tahun || "-")))}${td("td.c.nilai", b.nilai == null ? "-" : esc(angka(b.nilai, { desimal: b.nilai % 1 ? 1 : 0 }) + " " + (b.satuan_nilai || "")), "jm-num")}${td("td.c.kupon", b.kupon_persen == null ? "-" : esc(angka(b.kupon_persen, { desimal: 2 }) + "%"), "jm-num")}${td("td.c.tenor", b.tenor_tahun == null ? "-" : esc(t("td.tenor_th", { n: angka(b.tenor_tahun, { desimal: b.tenor_tahun % 1 ? 1 : 0 }) })), "jm-num")}${td("td.c.bukti", esc(slug(b.tingkat_bukti)))}</tr>`)) }));

  /* PLTU milik */
  const pl = urut((plt?.baris || []).filter((b) => b.pemilik?.org_id === id), (b) => b.mw_operasi || 0);
  out.push(bagian({ id: "pltu", ik: "industri", topik: "td.ey.pltu", j: "td.j.pltu", n: pl.length, tglData: plt?.dibangun_pada, lihat: ["/transisi-pltu?tab=armada", "td.lihat.pltu_modul"],
    isi: tbl([["td.c.pltu"], ["td.c.mw", "jm-num"], ["td.c.tahun"], ["td.c.prov"], ["td.c.persen", "jm-num"]], pl.map((b) => `<tr>${td("td.c.pltu", esc(b.nama))}${td("td.c.mw", esc(angka(b.mw_operasi || 0)), "jm-num")}${td("td.c.tahun", esc(String(b.th_awal || "-")))}${td("td.c.prov", b.prov_kode ? taut("/wilayah/" + b.prov_kode, b.kab || b.prov_kode) : "-")}${td("td.c.persen", b.pemilik.persen != null ? esc(angka(b.pemilik.persen) + "%") : "-", "jm-num")}</tr>`)) }));

  /* pembiayaan luar */
  const idb = new Set(pb?.per_organisasi?.[id] || []);
  const pbs = urut((pb?.baris || []).filter((b) => idb.has(b.id)), (b) => b.nilai_usd_juta || 0).slice(0, 25);
  out.push(bagian({ id: "pembiayaan-luar", ik: "berlian", topik: "td.ey.biaya", j: "td.j.biaya", n: idb.size ? pbs.length : 0, tglData: pb?.dibangun_pada,
    isi: tbl([["td.c.proyek"], ["td.c.pemberi"], ["td.c.tahun"], ["td.c.teknologi"], ["td.c.nilai", "jm-num"]], pbs.map((b) => `<tr>${td("td.c.proyek", b.proyek_id ? taut("/p/" + encodeURIComponent(b.proyek_id), b.nama) : esc(b.nama))}${td("td.c.pemberi", esc(b.pemberi || "-"))}${td("td.c.tahun", esc(String(b.tahun || "-")))}${td("td.c.teknologi", esc(slug(b.teknologi)))}${td("td.c.nilai", esc(usd(b.nilai_usd_juta)), "jm-num")}</tr>`)) }));

  /* lelang dan pengadaan EBT (tertaut dua arah dengan /lelang) */
  const lel = await ambil("lelang");
  const ll = urut((lel?.putaran || []).filter((p) => [...(p.pemenang || []), ...(p.peserta || []), p.penyelenggara].some((o) => o.org_id === id)), (p) => Date.parse(p.tanggal.length === 4 ? p.tanggal + "-01-01" : p.tanggal.length === 7 ? p.tanggal + "-01" : p.tanggal) || 0);
  out.push(bagian({ id: "lelang", ik: "lelang", topik: "td.ey.lelang", j: "td.j.lelang", n: ll.length, tglData: lel?.dibangun_pada, lihat: ["/lelang", "td.lihat.lelang"],
    isi: tbl([["lel.c.tgl"], ["lel.c.putaran"], ["lel.c.tahap"], ["lel.c.skema"]], ll.map((p) => `<tr>${td("lel.c.tgl", esc(p.tanggal))}${td("lel.c.putaran", taut("/lelang#putaran", p.nama))}${td("lel.c.tahap", esc(t("lel.tahap." + p.tahap)))}${td("lel.c.skema", esc(t("lel.skema." + p.skema)))}</tr>`)) }));
  return out.join("");
}

/* ================= /p/<id> ================= */
export async function bagianProyek(id) {
  const [pg, pb, ps, kp, ivs, pd] = await Promise.all(["global/pelaku_global", "global/pembiayaan_luar", "psel", "karbon_proyek", "investasi", "pendanaan"].map(ambil));
  const out = [];

  /* pemangku global */
  const per = pg?.per_proyek?.[id] || [], byOrg = new Map((pg?.baris || []).map((b) => [b.org_id, b]));
  out.push(bagian({ id: "pemangku-global", ik: "globe", topik: "td.ey.global", j: "td.j.p_global", n: per.length, tglData: pg?.dibangun_pada, lihat: ["/rantai-global", "td.lihat.rantai"],
    isi: tbl([["td.c.organisasi"], ["td.c.peran"], ["td.c.negara"]], per.map((x) => { const b = byOrg.get(x.org_id); return `<tr>${td("td.c.organisasi", taut("/o/" + encodeURIComponent(x.org_id), b?.nama || x.org_id))}${td("td.c.peran", esc(slug(x.peran)))}${td("td.c.negara", bendera(b?.negara_iso2))}</tr>`; })) }));

  /* pembiayaan luar */
  const idb = new Set(pb?.per_proyek?.[id] || []);
  const pbs = urut((pb?.baris || []).filter((b) => idb.has(b.id)), (b) => b.nilai_usd_juta || 0);
  out.push(bagian({ id: "pembiayaan-luar", ik: "berlian", topik: "td.ey.biaya", j: "td.j.p_biaya", n: pbs.length, tglData: pb?.dibangun_pada,
    isi: tbl([["td.c.pemberi"], ["td.c.penerima"], ["td.c.tahun"], ["td.c.nilai", "jm-num"]], pbs.map((b) => `<tr>${td("td.c.pemberi", b.pemberi_org_id ? taut("/o/" + encodeURIComponent(b.pemberi_org_id), b.pemberi) : esc(b.pemberi || "-"))}${td("td.c.penerima", b.penerima_org_id ? taut("/o/" + encodeURIComponent(b.penerima_org_id), b.penerima) : esc(b.penerima || "-"))}${td("td.c.tahun", esc(String(b.tahun || "-")))}${td("td.c.nilai", esc(usd(b.nilai_usd_juta)), "jm-num")}</tr>`)) }));

  /* komitmen pendanaan tertaut (pendanaan.json, proyek_id) */
  const km = komitmenProyek(pd?.pendanaan, id, pbs);
  out.push(bagian({ id: "komitmen", ik: "kartu", topik: "wpr.km.ey", j: "wpr.km.j", n: km.length, tglData: pd?.dibangun_pada, lihat: ["/investasi#komitmen", "wpr.km.lihat"],
    isi: tbl([["td.c.pemberi"], ["td.c.proyek"], ["td.c.tahun"], ["td.c.status"], ["td.c.nilai", "jm-num"]], km.map((b) => `<tr>${td("td.c.pemberi", esc(b.pemberi || "-"))}${td("td.c.proyek", /^https?:\/\//.test(b.url || "") ? `<a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.nama)}</a>` : esc(b.nama))}${td("td.c.tahun", esc(String(b.tahun || "-")))}${td("td.c.status", b.status ? esc(slug(b.status)) : "-")}${td("td.c.nilai", b.nilai_usd == null ? "-" : esc(usd(b.nilai_usd / 1e6)), "jm-num")}</tr>`)) }));

  /* PSEL */
  const pl = (ps?.baris || []).filter((b) => b.proyek_id === id);
  out.push(bagian({ id: "psel", ik: "energi-baru", topik: "td.ey.psel", j: "td.j.psel", n: pl.length, tglData: ps?.dibangun_pada, lihat: ["/transisi-pltu?tab=enb", "td.lihat.eb"],
    isi: tbl([["td.c.kota"], ["td.c.kap"], ["td.c.status"], ["td.c.pengembang"]], pl.map((b) => `<tr>${td("td.c.kota", esc([b.kota, b.provinsi].filter(Boolean).join(", ")))}${td("td.c.kap", b.kapasitas_ton_hari?.[0] != null ? esc(t("td.ton_hari", { n: angka(b.kapasitas_ton_hari[0]) })) : "-")}${td("td.c.status", esc(slug(b.status)))}${td("td.c.pengembang", (b.pengembang || []).map((x) => (x.organisasi_id ? taut("/o/" + encodeURIComponent(x.organisasi_id), x.nama) : esc(x.nama))).join("; ") || "-")}</tr>`)) }));

  /* karbon */
  const kb = (kp?.baris || []).filter((b) => b.proyek_id === id);
  out.push(bagian({ id: "karbon", ik: "karbon", topik: "td.ey.karbon", j: "td.j.p_karbon", n: kb.length, tglData: kp?.dibangun_pada, lihat: ["/karbon", "td.lihat.karbon"],
    isi: tbl([["td.c.proyek"], ["td.c.registri"], ["td.c.pengembang"], ["td.c.status"]], kb.map((b) => `<tr>${td("td.c.proyek", esc(b.nama))}${td("td.c.registri", b.sumber_url ? `<a href="${esc(b.sumber_url)}" target="_blank" rel="noopener noreferrer">${esc(slug(b.registri))}</a>` : esc(slug(b.registri)))}${td("td.c.pengembang", b.organisasi_id ? taut("/o/" + encodeURIComponent(b.organisasi_id), b.pengembang) : esc(b.pengembang || "-"))}${td("td.c.status", esc(slug(b.status)))}</tr>`)) }));

  /* ruang investasi: skor kesiapan pendanaan, IRR, kebutuhan dana (tertaut dua arah dengan /investasi) */
  const iv = (ivs?.baris || []).filter((b) => b.id === id);
  out.push(bagian({ id: "investasi", ik: "medali", topik: "td.ey.investasi", j: "td.j.p_investasi", n: iv.length, hl: iv[0]?.skor != null ? angka(iv[0].skor, { desimal: 1 }) : "-", tglData: ivs?.dibangun_pada, lihat: ["/investasi#" + encodeURIComponent(id), "td.lihat.investasi"],
    isi: tbl([["td.c.skor", "jm-num"], ["td.c.kelas"], ["iv.m.irr", "jm-num"], ["iv.m.dana", "jm-num"]], iv.map((b) => `<tr>${td("td.c.skor", b.skor == null ? "-" : esc(angka(b.skor, { desimal: 1 })), "jm-num")}${td("td.c.kelas", esc(b.tingkat ? t("iv.tingkat." + b.tingkat) : "-"))}${td("iv.m.irr", b.model.galat ? "-" : esc(angka(b.model.irr * 100, { desimal: 1 }) + "%"), "jm-num")}${td("iv.m.dana", b.model.galat ? "-" : esc(t("iv.usd_juta", { n: angka(b.model.capex_usd_juta, { desimal: b.model.capex_usd_juta < 100 ? 1 : 0 }) })), "jm-num")}</tr>`)) }));
  /* lelang dan pengadaan EBT (tertaut dua arah dengan /lelang) */
  const lel = await ambil("lelang");
  const ll = urut((lel?.putaran || []).filter((p) => (p.proyek_id || []).includes(id)), (p) => Date.parse(p.tanggal.length === 4 ? p.tanggal + "-01-01" : p.tanggal.length === 7 ? p.tanggal + "-01" : p.tanggal) || 0);
  out.push(bagian({ id: "lelang", ik: "lelang", topik: "td.ey.lelang", j: "td.j.p_lelang", n: ll.length, tglData: lel?.dibangun_pada, lihat: ["/lelang", "td.lihat.lelang"],
    isi: tbl([["lel.c.tgl"], ["lel.c.putaran"], ["lel.c.tahap"], ["lel.c.skema"]], ll.map((p) => `<tr>${td("lel.c.tgl", esc(p.tanggal))}${td("lel.c.putaran", taut("/lelang#putaran", p.nama))}${td("lel.c.tahap", esc(t("lel.tahap." + p.tahap)))}${td("lel.c.skema", esc(t("lel.skema." + p.skema)))}</tr>`)) }));
  return out.join("");
}

/* ================= /wilayah/<kode> ================= */
export async function bagianWilayah(kode, namaProv) {
  const [atlas, bio, psn, kaw, sis, plt, isu, akses] = await Promise.all(["potensi_atlas", "riset/biomassa", "psn", "kawasan", "sistem_pln", "pltu", "isu", "akses_energi"].map(ambil));
  const out = [], k = String(kode), nm = String(namaProv || "").toLowerCase();

  const a = (atlas?.baris || []).find((b) => String(b.kode) === k);
  if (a) out.push(bagian({ id: "atlas", ik: "kompas", topik: "td.ey.atlas", j: "td.j.atlas", n: 1, hl: angka(a.pvout_kwh_per_kwp_tahun), tglData: String(a.tahun), sub: "td.sub.atlas",
    isi: `<dl class="pf-satu"><div><dt>${esc(t("td.pvout"))}</dt><dd>${esc(angka(a.pvout_kwh_per_kwp_tahun))} kWh/kWp</dd></div><div><dt>GHI</dt><dd>${esc(angka(a.ghi_kwh_per_m2_tahun))} kWh/m²</dd></div><div><dt>DNI</dt><dd>${esc(angka(a.dni_kwh_per_m2_tahun))} kWh/m²</dd></div><div><dt>${esc(t("td.suhu"))}</dt><dd>${esc(angka(a.suhu_udara_c))} °C</dd></div></dl>`, lihat: ["/investasi#peluang", "td.lihat.peluang"] }));

  const bm = (bio?.baris || []).find((b) => String(b.kode_prov) === k);
  if (bm) out.push(bagian({ id: "biomassa", ik: "tek-bio", topik: "td.ey.biomassa", j: "td.j.biomassa", n: bm.mw_termal_setara_est ? 1 : 0, hl: angka(Math.round(bm.mw_termal_setara_est || 0)), tglData: bio.dibangun_pada, lihat: ["/bioenergi?tab=bahan", "td.lihat.bio"],
    isi: `<dl class="pf-satu"><div><dt>${esc(t("td.sawit"))}</dt><dd>${esc(angka(bm.luas_sawit_ha))} ha</dd></div><div><dt>CPO</dt><dd>${esc(angka(bm.cpo_ton))} t</dd></div><div><dt>${esc(t("td.energi"))}</dt><dd>${esc(angka(bm.energi_tj_per_tahun_est))} TJ/${esc(t("td.tahun"))} (${esc(t("td.est"))})</dd></div><div><dt>RUPTL / RUEN</dt><dd>${esc(angka(bm.ruptl_bioenergi_mw ?? 0))} / ${esc(angka(bm.ruen_bioenergi_mw ?? 0))} MW</dd></div></dl>` }));

  const ps = (psn?.baris || []).filter((b) => (b.prov_kode || []).map(String).includes(k));
  out.push(bagian({ id: "psn", ik: "mahkota", topik: "td.ey.psn", j: "td.j.psn", n: ps.length, tglData: psn?.dibangun_pada, lihat: ["/program#psn", "td.lihat.psn"],
    isi: tbl([["td.c.proyek"], ["td.c.sektor"], ["td.c.status"], ["td.c.cod"]], ps.slice(0, 20).map((b) => `<tr>${td("td.c.proyek", taut("/program#" + encodeURIComponent(b.id), b.nama))}${td("td.c.sektor", esc(slug(b.sektor)))}${td("td.c.status", esc(slug(b.status)))}${td("td.c.cod", esc(String(b.cod || "-")))}</tr>`)) }));

  const kw = (kaw?.baris || []).filter((b) => String(b.provinsi || "").toLowerCase() === nm);
  out.push(bagian({ id: "kawasan", ik: "kawasan", topik: "td.ey.kawasan", j: "td.j.kawasan", n: kw.length, tglData: kaw?.meta?.diperbarui, lihat: ["/kawasan", "td.lihat.kawasan"],
    isi: tbl([["td.c.kawasan"], ["td.c.jenis"], ["td.c.sektor"], ["td.c.status"]], kw.slice(0, 20).map((b) => `<tr>${td("td.c.kawasan", `<a href="/kawasan/${encodeURIComponent(b.id)}">${esc(b.nama)}</a>`)}${td("td.c.jenis", esc(t(b.jenis === "kek" ? "kw2.jenis.kek" : "kw2.jenis.ki")))}${td("td.c.sektor", esc(b.sektor || "-"))}${td("td.c.status", esc(slug(b.status)))}</tr>`)) }));

  const si = (sis?.baris || []).filter((b) => (b.provinsi || []).some((x) => String(x.kode) === k));
  out.push(bagian({ id: "sistem", ik: "sistem-listrik", topik: "td.ey.sistem", j: "td.j.sistem", n: si.length, tglData: sis?.dibangun_pada, lihat: ["/sistem", "td.lihat.sistem"],
    isi: tbl([["td.c.sistem"], ["td.c.kap", "jm-num"], ["td.c.beban", "jm-num"], ["td.c.ebt", "jm-num"]], si.map((b) => `<tr>${td("td.c.sistem", `<a href="/sistem/${encodeURIComponent(b.id)}">${esc(b.nama?.[document.documentElement.lang === "id" ? "id" : "en"] || b.nama?.id || b.singkat)}</a>`)}${td("td.c.kap", b.kapasitas_mw?.total != null ? esc(angka(b.kapasitas_mw.total) + " MW") : "-", "jm-num")}${td("td.c.beban", b.beban_puncak_mw?.[0] != null ? esc(angka(b.beban_puncak_mw[0]) + " MW") : "-", "jm-num")}${td("td.c.ebt", b.bauran_ebt_persen != null ? esc(angka(b.bauran_ebt_persen) + "%") : "-", "jm-num")}</tr>`)) }));

  const pl = urut((plt?.baris || []).filter((b) => String(b.prov_kode ?? b.prov) === k), (b) => b.mw_operasi || 0);
  out.push(bagian({ id: "pltu", ik: "industri", topik: "td.ey.pltu", j: "td.j.w_pltu", n: pl.length, tglData: plt?.dibangun_pada, lihat: ["/transisi-pltu?tab=armada", "td.lihat.pltu_modul"],
    isi: tbl([["td.c.pltu"], ["td.c.mw", "jm-num"], ["td.c.tahun"], ["td.c.pemilik"]], pl.slice(0, 20).map((b) => `<tr>${td("td.c.pltu", esc(b.nama))}${td("td.c.mw", esc(angka(b.mw_operasi || 0)), "jm-num")}${td("td.c.tahun", esc(String(b.th_awal || "-")))}${td("td.c.pemilik", b.pemilik?.org_id ? taut("/o/" + encodeURIComponent(b.pemilik.org_id), b.pemilik.nama) : esc(b.pemilik?.nama || "-"))}</tr>`)) }));

  const is = (isu?.baris || []).filter((b) => (b.prov || []).map(String).includes(k));
  out.push(bagian({ id: "isu", ik: "peringatan", topik: "td.ey.isu", j: "td.j.isu", n: is.length, tglData: isu?.dibangun_pada, lihat: ["/isu", "td.lihat.isu"],
    isi: tbl([["td.c.isu"], ["td.c.tema"], ["td.c.status"], ["td.c.terbaru"]], is.slice(0, 15).map((b) => `<tr>${td("td.c.isu", taut("/isu#" + encodeURIComponent(b.id), b.judul))}${td("td.c.tema", esc(slug(b.tema)))}${td("td.c.status", esc(slug(b.status)))}${td("td.c.terbaru", esc(tgl(b.terbaru)))}</tr>`)) }));

  const ak = (akses?.provinsi || []).find((b) => String(b.kode) === k);
  if (ak) out.push(bagian({ id: "akses", ik: "petir", topik: "td.ey.akses", j: "td.j.akses", n: 1, hl: angka(ak.re_persen, { desimal: 1 }) + "%", tglData: akses.dibangun_pada, lihat: ["/akses-energi", "td.lihat.akses"],
    isi: `<dl class="pf-satu"><div><dt>${esc(t("td.re"))} ${esc(String(ak.re_tahun || ""))}</dt><dd>${esc(angka(ak.re_persen, { desimal: 1 }))}%</dd></div><div><dt>${esc(t("td.desa"))}</dt><dd>${esc(angka(ak.jumlah_desa || 0))}</dd></div><div><dt>${esc(t("td.desa_belum"))}</dt><dd>${esc(angka(ak.desa_belum_2024 ?? 0))}</dd></div></dl>` }));
  return out.join("");
}
