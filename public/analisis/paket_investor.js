/* Paket "investor": pertanyaan pengembang dan investor (tahap, jadwal, modal, harga, tarif, gardu, lelang, TKDN, sebaran).
   Fungsi hitung murni; aturan bentuk hasil di docs/perencanaan/RUANG-ANALISIS.md. */
import { n, kunci, TEK, STATUS, PROV, nama, num, jumlah, bagi, persen, median, turun, kelompok, silang, pipeline, multinegara } from "./alat.js";
import { lcoe, jarakKm } from "../inti/kelayakan_rumus.js";
import { indeksLokasi } from "../inti/investasi_rumus.js";
import { dalamGeometri } from "../inti/geo_titik.js";

const PT = (d) => d["proyek_terpadu.json"].baris;
const tahun = (p) => +p.kini.slice(0, 4);
const codTahun = (x) => x.cod_terbaru ?? x.cod_rencana;
const UTAMA = ["surya", "hidro", "panas-bumi", "bayu", "bioenergi"];
const LAIN = n("Lainnya", "Other", "其他"), TANPA = n("Tanpa tahun", "No year", "无年份");
const ring = (nilai, extra) => ({ nilai, ...(extra !== undefined && { nama: String(extra) }) });
const panasBaris = (m, baris, kolom) => baris.flatMap(([k, l]) => kolom.map(([c, lc]) => ({ label: l, kolom: lc, v: num(m.get(k)?.[c]) })));
const bulanSejak = (tgl, kini) => (+kini.slice(0, 4) - +tgl.slice(0, 4)) * 12 + (+kini.slice(5, 7) - +tgl.slice(5, 7));
/* MW tertinggi dulu */
const urutTek = (m) => turun([...m], ([, r]) => jumlah(r, (x) => x.mw)).map(([k]) => k);

/* Tender yang sudah dibuka: rencana belum dibuka, penunjukan langsung bukan lelang. */
const dilelang = (x) => x.tahap !== "batal" && x.tahap !== "rencana" && x.skema !== "penunjukan_langsung";
/* Tanggal bukti status, bukan tanggal panen: dokumen RUPTL, rilis GEM, atau berita bertanggal peristiwa.
   Sumber lain hanya punya tanggal akses; tanggal akses itu juga dipakai untuk mengenali berita tanpa tanggal terbit. */
const DOK_RUPTL = "2025-05"; // Kepmen ESDM 188.K/2025, 26 Mei 2025
const tanggalPanen = (baris) => new Set(baris.map((x) => x.status_sumber).filter((s) => s && !["ruptl", "gem", "berita"].includes(s.jenis)).map((s) => s.tanggal));
function tanggalBukti(s, panen) {
  if (s?.jenis === "ruptl") return DOK_RUPTL;
  if (s?.jenis === "gem" || (s?.jenis === "berita" && !panen.has(s.tanggal))) return s.tanggal;
  return "";
}
/* Grup pemilik: anak usaha dan ejaan berbeda dihitung satu. */
const GRUP = [[/\bPLN\b|Indonesia Power|Nusantara Power|Pembangkitan Jawa Bali/i, "PLN"], [/Barito Renewables/i, "Barito Renewables"], [/^(PT\.? )?Pertamina( Geothermal Energy)?( Tbk| \(Persero\))*$/i, "Pertamina"]];
export const grupPemilik = (nm) => GRUP.find(([r]) => r.test(nm))?.[1] ?? nm.replace(/^PT\.?\s+|\s+(Tbk|\(Persero\))\.?/gi, "").trim().toLowerCase();
/* Pengumuman AMDAL ulang: teknologi dan MW sama, provinsi tidak bertentangan, dan nama kegiatan berbagi kata khas. Yang terbaru dipakai. */
const UMUM = /^(rencana|kegiatan|pembangunan|pembangkit|tenaga|listrik|surya|minihidro|minihydro|mikrohidro|hydro|terapung|kapasitas|waduk|special|facilit\w*|penunjang\w*|sarana|beserta|pengoperasian|energi|sumber|terbarukan|bendungan|panas|eksplorasi|fasilitas|pendukung\w*|operasional|untuk|dengan|dalam|serta|kabupaten|provinsi|kecamatan|kelurahan|penambahan|pengembangan|access|wellpad|lokasi|proyek)$/;
const khas = (x) => (x.nama_kegiatan || "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 5 && !UMUM.test(w));
export function tanpaUlang(a) {
  const hasil = [];
  for (const x of a.toSorted((p, q) => String(q.tanggal_mulai).localeCompare(String(p.tanggal_mulai)))) {
    const kata = khas(x), rapat = (x.nama_kegiatan || "").toLowerCase().replace(/[^a-z]/g, "");
    const ulang = x.kapasitas_mw > 0 && hasil.some((y) => y.teknologi === x.teknologi && y.kapasitas_mw === x.kapasitas_mw
      && (!x.lokasi?.provinsi || !y.lokasi?.provinsi || x.lokasi.provinsi === y.lokasi.provinsi)
      && (kata.some((w) => (y.nama_kegiatan || "").toLowerCase().replace(/[^a-z]/g, "").includes(w)) || khas(y).some((w) => rapat.includes(w))));
    if (!ulang) hasil.push(x);
  }
  return hasil;
}
/* Gardu OSM di Batam belum terpetakan, jadi jarak di provinsi ini tidak terukur (uji memeriksa celahnya masih ada). */
const CELAH_GARDU = new Set(["21"]);
const TURBIN_ANGIN = /angin|bayu|wind|pltb\b/i;

/* Asumsi per teknologi: capex dari biaya_bangun, faktor kapasitas, O&M, dan umur dari model investasi. */
const SKALA = [["surya", "plts-utilitas-dunia", "surya-utilitas"], ["bayu", "pltb-dunia", "bayu"], ["hidro", "plta-dunia", "plta"], ["panas-bumi", "pltp-indonesia", "panas-bumi"]];
function asumsi(d, tek) {
  const [, skala, id] = SKALA.find((x) => x[0] === tek);
  const capex = d["biaya_bangun.json"].skala.find((x) => x.id === skala)?.capex_usd_kw?.tengah;
  const m = d["investasi.json"].baris.find((x) => x.model?.id === id && x.model.fk)?.model;
  return capex && m ? { capex, opex: m.opex_usd_kw_thn, umur: m.umur, fk: m.fk } : null;
}
const biaya = (a, wacc) => lcoe({ capex: a.capex, opex: a.opex, umur: a.umur, wacc, kwhPerKw: (8760 * a.fk) / 100 });
/** Tarif rata setara anuitas: tarif tahun 1-10 lalu tarif tahun 11 dan seterusnya. */
export function tarifSetara(m) {
  const r = m.diskonto / 100;
  let a = 0, b = 0;
  for (let t = 1; t <= m.umur; t++) { const f = (1 + r) ** -t; a += f * (t <= 10 ? m.tarif : m.tarif11 ?? m.tarif); b += f; }
  return a / b;
}
const NAMA_MODEL = { "surya-utilitas": n("Surya utilitas", "Utility solar", "大型光伏"), bayu: TEK.bayu, plta: n("PLTA", "Large hydro", "大型水电"), pltm: n("PLTM", "Small hydro", "小水电"), "panas-bumi": TEK["panas-bumi"], "surya-terapung": n("Surya terapung", "Floating solar", "水上光伏"), biomassa: n("Biomassa", "Biomass", "生物质") };

export const hitung = {
  "inv-pipa-cod": (d, p) => {
    const b = pipeline(PT(d)).filter((x) => x.mw > 0), y = tahun(p);
    const ember = (x) => { const c = codTahun(x); return !c ? "z" : c < y ? "0" : c > 2034 ? "y" : String(c); };
    const m = silang(b, ember, (x) => (["surya", "hidro", "panas-bumi", "bayu", "penyimpanan"].includes(x.tek) ? x.tek : "lain"), (x) => x.mw / 1000);
    const label = { 0: n("Lewat jadwal", "Overdue", "已逾期"), y: n("Sesudah 2034", "After 2034", "2034年后"), z: TANPA };
    const baris = [...m].toSorted((a, z) => String(a[0]).localeCompare(String(z[0]))).map(([k, v]) => ({ label: label[k] ?? k, ...v }));
    const seri = ["surya", "hidro", "panas-bumi", "bayu", "penyimpanan"].map((k) => ({ k, nama: TEK[k] })).concat({ k: "lain", nama: LAIN });
    return { baris, seri, ringkas: ring(persen(jumlah(b.filter((x) => !codTahun(x)), (x) => x.mw), jumlah(b, (x) => x.mw))) };
  },
  "inv-jatuh-tempo": (d, p) => {
    /* "rup" = status hanya berasal dari RUPTL itu sendiri, "lain" = tak tertaut atau tak diketahui: keduanya belum terukur, dan angka utama adalah porsi yang belum terukur itu */
    const pt = new Map(PT(d).map((x) => [x.id, x]));
    const b = d["ruptl.json"].baris.filter((x) => x.cod_tahun?.[0] <= tahun(p) && x.kapasitas_mw > 0);
    const UKUR = ["beroperasi", "konstruksi", "izin", "rencana", "ditunda", "dibatalkan"];
    const s = (x) => { const q = pt.get(x.proyek_id); return !q || !UKUR.includes(q.status) ? "lain" : q.status_sumber?.jenis === "ruptl" ? "rup" : q.status; };
    const m = silang(b, (x) => x.teknologi, s, (x) => x.kapasitas_mw);
    const seri = UKUR.map((k) => ({ k, nama: STATUS[k] })).concat({ k: "rup", nama: n("Hanya menurut RUPTL", "RUPTL status only", "仅见于RUPTL") }, { k: "lain", nama: kunci("ra.l.inv_11") }).filter((x) => b.some((r) => s(r) === x.k));
    return { baris: turun([...m], ([, v]) => jumlah(Object.values(v))).map(([k, v]) => ({ label: nama(TEK, k), ...v })), seri,
      ringkas: ring(persen(jumlah(b.filter((x) => !UKUR.includes(s(x))), (x) => x.kapasitas_mw), jumlah(b, (x) => x.kapasitas_mw))) };
  },
  "inv-telat": (d, p) => {
    const y = tahun(p), b = pipeline(PT(d)).filter((x) => codTahun(x) && x.mw > 0);
    const baris = [...kelompok(b, (x) => x.tek)].map(([k, r]) => {
      const t = r.filter((x) => codTahun(x) < y);
      return { label: nama(TEK, k), mw: jumlah(t, (x) => x.mw), pct: persen(jumlah(t, (x) => x.mw), jumlah(r, (x) => x.mw)), jml: t.length };
    }).filter((x) => x.jml);
    return { baris: turun(baris, (x) => x.mw), kolom: [{ k: "mw", judul: n("MW lewat jadwal", "Overdue MW", "逾期兆瓦") }, { k: "pct", judul: kunci("ra.l.inv_01"), d: 1 }, { k: "jml", judul: n("Proyek", "Projects", "项目数") }],
      ringkas: ring(persen(jumlah(baris, (x) => x.mw), jumlah(b, (x) => x.mw))) };
  },
  "inv-macet": (d) => {
    const pt = new Map(PT(d).map((x) => [x.id, x]));
    const b = d["proyek_macet.json"].baris.flatMap((x) => { const q = pt.get(x.id); return q?.mw > 0 && !["beroperasi", "dibatalkan"].includes(q.status) ? [{ tek: q.tek, mw: q.mw, tanda: x.kelas !== "normal" }] : []; });
    const baris = [...kelompok(b, (x) => x.tek)].map(([k, r]) => {
      const t = r.filter((x) => x.tanda);
      return { label: nama(TEK, k), mw: jumlah(t, (x) => x.mw), pct: persen(jumlah(t, (x) => x.mw), jumlah(r, (x) => x.mw)), nilai: jumlah(r, (x) => x.mw), jml: t.length };
    });
    return { baris: turun(baris, (x) => x.mw), kolom: [{ k: "mw", judul: n("MW bertanda", "Flagged MW", "预警兆瓦") }, { k: "pct", judul: kunci("ra.l.inv_02"), d: 1 }, { k: "nilai", judul: n("MW dinilai", "Assessed MW", "评估兆瓦") }, { k: "jml", judul: n("Proyek bertanda", "Flagged projects", "预警项目数") }],
      ringkas: ring(persen(jumlah(baris, (x) => x.mw), jumlah(baris, (x) => x.nilai))) };
  },
  "inv-kabar-basi": (d, p) => {
    const b = pipeline(PT(d)).filter((x) => x.mw > 0);
    const BAND = [["a", n("0-6 bulan", "0-6 months", "0-6个月")], ["b", n("7-9 bulan", "7-9 months", "7-9个月")], ["c", n("Di atas 9 bulan", "Over 9 months", "超过9个月")], ["z", n("Tanpa tanggal", "No date", "无日期")]];
    const panen = tanggalPanen(PT(d));
    const umur = (x) => { const t = tanggalBukti(x.status_sumber, panen); if (!/^\d{4}-\d\d/.test(t)) return "z"; const u = bulanSejak(t, p.kini); return u <= 6 ? "a" : u <= 9 ? "b" : "c"; };
    const m = silang(b, (x) => x.status, umur, (x) => x.mw);
    const st = ["konstruksi", "izin", "rencana", "ditunda", "tidak-diketahui"].filter((k) => m.has(k)).map((k) => [k, STATUS[k]]);
    return { baris: panasBaris(m, st, BAND), ringkas: ring(persen(jumlah(b.filter((x) => "cz".includes(umur(x))), (x) => x.mw), jumlah(b, (x) => x.mw))) };
  },
  "inv-amdal-pipa": (d) => {
    const a = tanpaUlang(d["amdal.json"].baris), q = PT(d).filter((x) => x.status === "rencana" || x.status === "izin");
    const baris = UTAMA.map((k) => ({ label: TEK[k], a: jumlah(a.filter((x) => x.teknologi === k), (x) => x.kapasitas_mw), b: jumlah(q.filter((x) => x.tek === k), (x) => x.mw) })).filter((r) => r.a || r.b);
    return { baris: turun(baris, (r) => r.b), kepA: n("MW di pengumuman AMDAL", "MW in environmental notices", "环评公示兆瓦"), kepB: kunci("ra.l.inv_03"),
      ringkas: ring(persen(jumlah(baris, (r) => r.a), jumlah(baris, (r) => r.b))) };
  },
  "inv-modal-dana": (d, p) => {
    const b = d["investasi.json"].baris.filter((x) => x.model?.capex_usd_juta > 0), y = tahun(p);
    const dana = d["pendanaan_internasional.json"].baris.filter((x) => x.tahun >= y - 5 && x.tahun < y && !multinegara(x.nama, x.pemberi));
    const setahun = jumlah(dana, (x) => num(x.nilai_usd) * (num(x.porsi_energi_persen) / 100)) / 5 / 1e9;
    const baris = turun([...kelompok(b, (x) => x.tek)].map(([k, r]) => ({ label: nama(TEK, k), v: jumlah(r, (x) => x.model.capex_usd_juta) / 1000 })));
    return { baris, ref: setahun, ringkas: ring(bagi(jumlah(baris, (r) => r.v), setahun), b.length) };
  },
  "inv-tiket": (d) => {
    const inv = d["investasi.json"], proyek = inv.baris.map((x) => x.model?.capex_usd_juta).filter((v) => v > 0), tiket = inv.pendana.map((x) => x.tiket / 1e6).filter((v) => v > 0);
    const BAND = [[0, 25, n("Di bawah USD 25 juta", "Under USD 25m", "2500万美元以下")], [25, 100, n("USD 25-100 juta", "USD 25-100m", "2500万-1亿美元")], [100, 250, n("USD 100-250 juta", "USD 100-250m", "1-2.5亿美元")], [250, 500, n("USD 250-500 juta", "USD 250-500m", "2.5-5亿美元")], [500, Infinity, n("Di atas USD 500 juta", "Over USD 500m", "5亿美元以上")]];
    const hitungBand = (a, [lo, hi]) => a.filter((v) => v >= lo && v < hi).length;
    return { baris: BAND.map((r) => ({ label: r[2], a: hitungBand(proyek, r), b: hitungBand(tiket, r) })), kepA: n("Proyek tahap awal", "Early-stage projects", "早期项目"), kepB: kunci("ra.l.inv_04"), ringkas: ring(median(proyek), proyek.length) };
  },
  "inv-konsentrasi-tek": (d) => {
    const b = PT(d).filter((x) => x.status !== "dibatalkan" && x.mw > 0);
    const baris = [...kelompok(b, (x) => x.tek)].flatMap(([k, r]) => {
      const kenal = r.filter((x) => x.pemilik?.nama), mwK = jumlah(kenal, (x) => x.mw);
      const besar = turun([...kelompok(kenal, (x) => grupPemilik(x.pemilik.nama)).values()].map((v) => jumlah(v, (x) => x.mw)), (v) => v);
      /* di bawah 4 pemilik bernama, porsi tiga besar tidak bermakna */
      return besar.length < 4 ? [] : [{ label: nama(TEK, k), top: persen(jumlah(besar.slice(0, 3)), mwK), pemilik: besar.length, gelap: persen(jumlah(r, (x) => x.mw) - mwK, jumlah(r, (x) => x.mw)) }];
    });
    return { baris: turun(baris, (x) => x.top), kolom: [{ k: "top", judul: n("3 pemilik terbesar (%)", "Top 3 owners (%)", "前三大业主 (%)") }, { k: "pemilik", judul: n("Pemilik dikenal", "Known owners", "已知业主数") }, { k: "gelap", judul: n("MW tanpa nama pemilik (%)", "MW without owner name (%)", "无业主名兆瓦 (%)") }],
      ringkas: ring(persen(jumlah(b.filter((x) => !x.pemilik?.nama), (x) => x.mw), jumlah(b, (x) => x.mw))) };
  },
  "inv-ukuran": (d) => {
    const b = PT(d).filter((x) => x.status !== "dibatalkan" && x.mw > 0);
    const baris = [...kelompok(b, (x) => x.tek)].flatMap(([k, r]) => {
      const op = r.filter((x) => x.status === "beroperasi"), bl = r.filter((x) => x.status !== "beroperasi");
      return op.length >= 3 && bl.length >= 3 ? [{ label: nama(TEK, k), a: median(op.map((x) => x.mw)), b: median(bl.map((x) => x.mw)) }] : [];
    });
    return { baris: turun(baris, (r) => r.b), kepA: kunci("ra.l.inv_05"), kepB: kunci("ra.l.inv_06"), ringkas: ring(median(pipeline(b).map((x) => x.mw)), pipeline(b).length) };
  },
  "inv-laju-bangun": (d, p) => {
    const t = d["kapasitas_tren.json"].baris, y = tahun(p), akhir = Math.max(...t.map((x) => x.tahun)), sisa = Math.max(1, 2030 - y);
    const mw = (k, th) => jumlah(t.filter((x) => x.taksonomi === k && x.tahun === th), (x) => x.kapasitas_mw);
    const q = pipeline(PT(d)).filter((x) => codTahun(x) && codTahun(x) <= 2030);
    const baris = UTAMA.map((k) => ({ label: TEK[k], a: Math.max(0, (mw(k, akhir) - mw(k, akhir - 10)) / 10), b: jumlah(q.filter((x) => x.tek === k), (x) => x.mw) / sisa }));
    return { baris: turun(baris, (r) => r.b), kepA: n(`Tambahan per tahun ${akhir - 10}-${akhir}`, `Added per year ${akhir - 10}-${akhir}`, `${akhir - 10}-${akhir}年年均新增`), kepB: n("Perlu per tahun sampai 2030", "Needed per year to 2030", "至2030年每年需建"),
      ringkas: ring(bagi(jumlah(baris, (r) => r.b), jumlah(baris, (r) => r.a))) };
  },
  "inv-impor-pabrik": (d) => {
    const t = d["dagang_komponen.json"].tahunan, akhir = Math.max(...t.map((x) => x.tahun)), sert = d["tkdn_produk.json"].baris.filter((x) => x.aktif);
    const usd = (k, alir) => jumlah(t.filter((x) => x.komponen === k && x.alir === alir && x.tahun === akhir), (x) => x.usd) / 1e6;
    const baris = [["surya", "modul", kunci("ra.l.inv_07")], ["baterai", "baterai", TEK.baterai], ["inverter", "inverter", n("Inverter", "Inverters", "逆变器")], ["angin", "turbin", n("Turbin angin", "Wind turbines", "风机")]].map(([k, kat, label]) => {
      const r = sert.filter((x) => x.kategori === kat && (k !== "angin" || TURBIN_ANGIN.test([x.produk, x.tipe, ...(x.spesifikasi || [])].join(" "))));
      return { label, impor: usd(k, "impor"), ekspor: usd(k, "ekspor"), pabrik: new Set(r.map((x) => x.pabrikan)).size, tkdn: r.length ? median(r.map((x) => x.tkdn_persen)) : null };
    });
    return { baris: turun(baris, (x) => x.impor), kolom: [{ k: "impor", judul: n(`Impor ${akhir} (USD juta)`, `Imports ${akhir} (USD m)`, `${akhir}年进口 (百万美元)`), d: 1 }, { k: "ekspor", judul: n(`Ekspor ${akhir} (USD juta)`, `Exports ${akhir} (USD m)`, `${akhir}年出口 (百万美元)`), d: 1 }, { k: "pabrik", judul: n("Pabrikan bersertifikat TKDN", "TKDN-certified makers", "持TKDN证书厂商") }, { k: "tkdn", judul: n("Median TKDN (%)", "Median TKDN (%)", "TKDN中位 (%)"), d: 1 }],
      ringkas: ring(jumlah(baris, (x) => x.impor)) };
  },
  "inv-harga-turun": (d) => {
    const LABEL = { modul: n("Modul surya", "Solar module", "光伏组件"), "tic-surya": n("PLTS terpasang", "Installed solar plant", "光伏电站装机"), pack: n("Paket baterai", "Battery pack", "电池包"), "sistem-baterai": n("Sistem baterai terpasang", "Installed battery system", "储能系统装机"), "tic-bayu": n("PLTB darat terpasang", "Installed onshore wind", "陆上风电装机") };
    const baris = d["harga_komponen.json"].deret.filter((x) => LABEL[x.id] && x.titik.length > 1).map((x) => {
      const a = x.titik[0], z = x.titik.at(-1), l = LABEL[x.id], th = ` ${a.x}-${z.x}`;
      return { label: n(l.id + th, l.en + th, l.zh + th), v: (1 - z.y / a.y) * 100 };
    });
    const m = d["harga_komponen.json"].deret.find((x) => x.id === "modul");
    const th = `${m.titik[0].x}-${m.titik.at(-1).x}`;
    return { baris: turun(baris), ringkas: { nilai: (1 - m.titik.at(-1).y / m.titik[0].y) * 100, nama: n(`${LABEL.modul.id} ${th}`, `${LABEL.modul.en} ${th}`, `${LABEL.modul.zh} ${th}`) } };
  },
  "inv-bunga": (d) => {
    const ada = SKALA.map(([k]) => [k, asumsi(d, k)]).filter(([, a]) => a), WACC = [6, 8, 10, 12, 14];
    const baris = WACC.map((w) => ({ label: `${w}%`, ...Object.fromEntries(ada.map(([k, a]) => [k, biaya(a, w / 100)])) }));
    return { baris, seri: ada.map(([k]) => ({ k, nama: TEK[k] })), ringkas: ring(jumlah(ada, ([, a]) => (biaya(a, 0.12) / biaya(a, 0.06) - 1) * 100) / (ada.length || 1)) };
  },
  "inv-sensitivitas": (d, p) => {
    const a = asumsi(d, p.tek || "surya");
    const uji = [[n("Biaya bangun -20% / +20%", "Capital cost -20% / +20%", "造价 -20% / +20%"), [{ ...a, capex: a.capex * 0.8 }, 0.08], [{ ...a, capex: a.capex * 1.2 }, 0.08]],
      [n("Faktor kapasitas +20% / -20%", "Capacity factor +20% / -20%", "容量系数 +20% / -20%"), [{ ...a, fk: a.fk * 1.2 }, 0.08], [{ ...a, fk: a.fk * 0.8 }, 0.08]],
      [n("Bunga 6% / 12%", "Discount rate 6% / 12%", "折现率 6% / 12%"), [a, 0.06], [a, 0.12]],
      [n("O&M -50% / +50%", "O&M -50% / +50%", "运维 -50% / +50%"), [{ ...a, opex: a.opex * 0.5 }, 0.08], [{ ...a, opex: a.opex * 1.5 }, 0.08]],
      [n("Umur +5 / -5 tahun", "Lifetime +5 / -5 years", "寿命 +5 / -5年"), [{ ...a, umur: a.umur + 5 }, 0.08], [{ ...a, umur: a.umur - 5 }, 0.08]]];
    const baris = turun(uji.map(([label, lo, hi]) => ({ label, a: biaya(...lo), b: biaya(...hi) })), (r) => r.b - r.a);
    return { baris, kepA: n("Skenario murah", "Favourable case", "有利情景"), kepB: n("Skenario mahal", "Adverse case", "不利情景"), ringkas: { nilai: baris[0].b - baris[0].a, nama: baris[0].label } };
  },
  "inv-tarif-lcoe": (d) => {
    const m = d["investasi.json"].baris.map((x) => x.model).filter((x) => x?.lcoe > 0 && x.tarif > 0);
    const baris = [...kelompok(m, (x) => x.id)].map(([k, r]) => ({ label: NAMA_MODEL[k] ?? k, a: median(r.map((x) => x.lcoe)), b: median(r.map(tarifSetara)) }));
    return { baris: turun(baris, (r) => r.b - r.a), kepA: n("Biaya listrik (LCOE)", "Cost of power (LCOE)", "度电成本"), kepB: n("Tarif patokan setara rata", "Levelised ceiling tariff", "折算基准电价"),
      ringkas: ring(persen(m.filter((x) => tarifSetara(x) >= x.lcoe).length, m.length), m.length) };
  },
  "inv-tarif-bpp": (d) => {
    const bl = d["biaya_listrik.json"], th = Math.max(...bl.bpp_nasional.map((x) => x.tahun)), kurs = bl.bpp_nasional.find((x) => x.tahun === th).kurs_rp_usd;
    const lokasi = d["peluang.json"].harga_patokan.faktor_lokasi;
    const bpp = bl.bpp_sistem.filter((x) => x.rp_kwh?.[th] > 0).map((x) => ({ sen: (x.rp_kwh[th] / kurs) * 100, F: lokasi[indeksLokasi(x.provinsi[0])].F }));
    const baris = [["PLTS", TEK.surya], ["PLTB", TEK.bayu], ["PLTA", TEK.hidro], ["PLTP", TEK["panas-bumi"]], ["PLTBm", n("Biomassa", "Biomass", "生物质")], ["PLTBg", n("Biogas", "Biogas", "沼气")]].map(([t, label]) => {
      const r = d["keuangan.json"].baris.filter((x) => x.kelompok === "tarif" && x.teknologi === t && x.pakai_faktor_f && x.pengali === 1 && !/uap/.test(x.varian)).map((x) => x.thn_1_10_dasar);
      const rendah = Math.min(...r), tinggi = Math.max(...r);
      const lewat = bpp.filter((x) => x.sen > rendah * x.F).length;
      return { label, lewat, pct: persen(lewat, bpp.length), rendah, tinggi };
    });
    return { baris: turun(baris, (x) => x.lewat), kolom: [{ k: "lewat", judul: kunci("ra.l.inv_08") }, { k: "pct", judul: n("Porsi sistem (%)", "Share of systems (%)", "系统占比 (%)") }, { k: "rendah", judul: n("Patokan dasar kelas terbesar (sen)", "Base ceiling, largest class (US cents)", "最大档基础基准价 (美分)"), d: 2 }, { k: "tinggi", judul: n("Patokan dasar kelas terkecil (sen)", "Base ceiling, smallest class (US cents)", "最小档基础基准价 (美分)"), d: 2 }],
      ringkas: ring(median(baris.map((x) => x.pct)), bpp.length) };
  },
  "inv-gardu": (d) => {
    const g = d["../geo/gardu.json"], kotak = g.meta.cakupan_bbox;
    /* titik harus jatuh di provinsinya sendiri: sebagian koordinat kabupaten di pelacak salah */
    const wil = new Map(d["../geo/provinsi.json"].features.map((f) => [f.properties.kode, f.geometry]));
    const b = pipeline(PT(d)).filter((x) => x.mw > 0 && x.prov && !CELAH_GARDU.has(x.prov_kode) && ["titik_persis", "kabupaten"].includes(x.presisi) && dalamGeometri(x.lng, x.lat, wil.get(x.prov_kode)) && kotak.some(([s, w, u, e]) => x.lat >= s && x.lat <= u && x.lng >= w && x.lng <= e))
      .map((x) => ({ prov: x.prov, mw: x.mw, km: Math.min(...g.gardu.map((q) => jarakKm(x.lat, x.lng, q.lat, q.lng))) }));
    const baris = [...kelompok(b, (x) => x.prov)].map(([label, r]) => ({ label, dekat: jumlah(r.filter((x) => x.km <= 30), (x) => x.mw), total: jumlah(r, (x) => x.mw), km: median(r.map((x) => x.km)) }));
    /* angka utama dari semua proyek terukur, bukan hanya 15 provinsi yang tampil */
    return { baris: turun(baris, (x) => x.dekat).slice(0, 15), kolom: [{ k: "dekat", judul: n("MW dalam 30 km gardu", "MW within 30 km of a substation", "距变电站30公里内兆瓦") }, { k: "total", judul: n("MW terukur", "MW measured", "已测兆瓦") }, { k: "km", judul: n("Median jarak (km)", "Median distance (km)", "距离中位 (公里)"), d: 1 }],
      ringkas: ring(persen(jumlah(b.filter((x) => x.km <= 30), (x) => x.mw), jumlah(b, (x) => x.mw)), b.length) };
  },
  "inv-lelang-ruptl": (d) => {
    const r = d["ruptl.json"].baris.filter((x) => x.cod_tahun?.[0] <= 2030), l = d["lelang.json"].putaran.filter((x) => x.tahun >= 2023 && dilelang(x) && x.kapasitas_mw > 0);
    const baris = ["surya", "hidro", "panas-bumi", "bayu", "penyimpanan"].map((k) => ({ label: TEK[k], a: jumlah(r.filter((x) => x.teknologi === k), (x) => x.kapasitas_mw), b: jumlah(l.filter((x) => x.teknologi === k), (x) => x.kapasitas_mw) }));
    return { baris: turun(baris, (x) => x.a), kepA: n("Proyek bernama RUPTL sampai 2030", "Named RUPTL projects due by 2030", "RUPTL列名项目 (2030年前)"), kepB: n("Tender dibuka sejak 2023", "Tenders opened since 2023", "2023年起已开标项目"), ringkas: ring(jumlah(baris, (x) => x.b)) };
  },
  "inv-lelang-terbuka": (d) => {
    const l = d["lelang.json"].putaran.filter(dilelang);
    const pct = (f) => persen(l.filter(f).length, l.length);
    const baris = [[n("Kapasitas", "Capacity", "容量"), (x) => x.kapasitas_mw > 0], [n("Nama pemenang", "Winner name", "中标方"), (x) => x.pemenang?.length > 0], [n("Jumlah peserta", "Number of bidders", "投标人数"), (x) => x.peserta_jumlah > 0], [n("Nilai investasi", "Investment value", "投资额"), (x) => x.investasi_usd_juta > 0], [n("Harga listrik", "Power price", "电价"), (x) => !!x.harga]].map(([label, f]) => ({ label, v: pct(f) }));
    return { baris: turun(baris), ringkas: ring(baris[4].v, l.length) };
  },
  "inv-tkdn-habis": (d, p) => {
    const b = d["tkdn_produk.json"].baris.filter((x) => x.aktif && x.berlaku_sampai), KAT = ["modul", "inverter", "baterai", "trafo", "kabel"];
    const m = silang(b, (x) => x.berlaku_sampai.slice(0, 4), (x) => (KAT.includes(x.kategori) ? x.kategori : "lain"));
    const seri = [["modul", n("Modul surya", "Solar modules", "光伏组件")], ["inverter", n("Inverter", "Inverters", "逆变器")], ["baterai", TEK.baterai], ["trafo", n("Trafo", "Transformers", "变压器")], ["kabel", n("Kabel", "Cables", "电缆")], ["lain", LAIN]].map(([k, v]) => ({ k, nama: v }));
    return { baris: [...m].toSorted().map(([k, v]) => ({ label: k, ...v })), seri, ringkas: ring(persen(b.filter((x) => +x.berlaku_sampai.slice(0, 4) <= tahun(p) + 1).length, b.length), b.length) };
  },
  "inv-sistem-beban": (d) => {
    const q = pipeline(PT(d)).filter((x) => x.tek !== "penyimpanan" && x.mw > 0);
    const baris = d["sistem_pln.json"].baris.filter((s) => s.beban_puncak_mw?.length > 1).map((s) => {
      const kode = new Set(s.provinsi.map((x) => x.kode));
      return { label: s.singkat, a: s.beban_puncak_mw.at(-1) - s.beban_puncak_mw[0], b: jumlah(q.filter((x) => kode.has(x.prov_kode)), (x) => x.mw) };
    });
    return { baris: turun(baris, (x) => x.a), kepA: n("Kenaikan beban puncak 2025-2034", "Peak load growth 2025-2034", "2025-2034年峰荷增量"), kepB: kunci("ra.l.inv_09"), ringkas: ring(bagi(jumlah(baris, (x) => x.b), jumlah(baris, (x) => x.a))) };
  },
  "inv-captive": (d) => {
    const k = d["captive_power.json"].kawasan, q = pipeline(PT(d)).filter((x) => x.tek !== "penyimpanan");
    const baris = [...kelompok(k, (x) => x.kode)].map(([kode, r]) => ({ label: PROV[kode] ?? r[0].prov, a: jumlah(r, (x) => x.mw_operasi), b: jumlah(q.filter((x) => x.prov_kode === kode), (x) => x.mw) }));
    return { baris: turun(baris, (x) => x.a), kepA: n("PLTU captive beroperasi di kawasan", "Operating captive coal in parks", "园区在运自备煤电"), kepB: kunci("ra.l.inv_10"), ringkas: ring(baris.filter((x) => x.a > x.b).length, baris.length) };
  },
  "inv-modal-ruptl": (d) => {
    const r = d["ruptl.json"].baris, capex = (id) => d["biaya_bangun.json"].skala.find((x) => x.id === id)?.capex_usd_kw?.tengah;
    const baris = SKALA.flatMap(([k, skala]) => { const c = capex(skala), mw = jumlah(r.filter((x) => x.teknologi === k), (x) => x.kapasitas_mw); return c && mw ? [{ label: TEK[k], v: (mw * 1000 * c) / 1e9 }] : []; });
    return { baris: turun(baris), ringkas: ring(jumlah(baris, (x) => x.v)) };
  },
};
