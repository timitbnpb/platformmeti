/* Paket "daerah": pertanyaan pemda dan pembuat kebijakan. Entri katalognya di data/ruang_analisis_daerah.json. */
import { n, PROV, num, jumlah, persen, median, turun, kelompok, cacah, silang } from "./alat.js";

const peta = (a) => new Map(a.map((x) => [x.kode, x]));
const ada = Number.isFinite;
/* surya, bayu, bio, mikrohidro; PLTA besar tidak ikut (RUEN memberinya per kelompok provinsi) */
const potensiGw = (x) => jumlah(Object.entries(x.potensi).filter(([k]) => k !== "hidro"), ([, p]) => p?.mw) / 1000;
const tahunKini = (p) => Number(String(p?.kini ?? "").slice(0, 4)) || new Date().getFullYear();
const nasional = (x) => ["uu", "pp", "perpres", "permen"].includes(x.jenis);
/* titik melewati dua median: xAtas/yAtas menentukan arah */
function kuadran(baris, xAtas, yAtas, sumbu) {
  const mx = median(baris.map((b) => b.x)), my = median(baris.map((b) => b.y));
  const kena = turun(baris.filter((b) => (xAtas ? b.x > mx : b.x < mx) && (yAtas ? b.y > my : b.y < my)), (b) => (yAtas ? b.y : -b.y));
  return { baris, median: true, sorot: kena.map((b) => b.label), sumbu, ringkas: { nilai: kena.length, nama: kena.slice(0, 3).map((b) => b.label).join(", ") } };
}
const DESA_NON = n("Desa di luar PLN (%)", "Villages off PLN (%)", "无国网村庄（%）");
const POTENSI = n("Potensi tanpa PLTA besar (GW)", "Potential excluding large hydro (GW)", "潜力，不含大水电（GW）");
const JENIS = [["uu", "UU"], ["pp", "PP"], ["perpres", "Perpres"], ["permen", "Permen"]];
const SUMATERA = n("Sumatera", "Sumatra", "苏门答腊"); /* kode 1x dan 2x satu kelompok, jadi objeknya harus sama */
const PULAU = { 1: SUMATERA, 2: SUMATERA, 3: n("Jawa", "Java", "爪哇"), 5: n("Bali-Nusa Tenggara", "Bali and Nusa Tenggara", "巴厘与努沙登加拉"), 6: n("Kalimantan", "Kalimantan", "加里曼丹"), 7: n("Sulawesi", "Sulawesi", "苏拉威西"), 8: n("Maluku", "Maluku", "马鲁古"), 9: n("Papua", "Papua", "巴布亚") };
const BAHAN = [["batubara", n("Batubara", "Coal", "煤电"), ["PLTU/MT", "PLTGB"]], ["gas", n("Gas", "Gas", "燃气"), ["PLTG/GU/MG/MGU"]], ["diesel", n("Diesel", "Diesel", "柴油"), ["PLTD"]],
  ["ebt", n("Terbarukan", "Renewable", "可再生"), ["PLTA/M", "PLTB", "PLT Bio", "PLTP", "PLTS"]], ["lain", n("Lainnya", "Other", "其他"), ["PLT Lain"]]];
const SEBAB = {
  komponen: n("Komponen rusak", "Failed components", "部件损坏"), sdm: n("Tenaga pengelola kurang", "Lack of skilled operators", "缺少运维人员"), biaya: n("Biaya perawatan", "Upkeep cost", "维护费用"),
  tak_diketahui: n("Tanpa keterangan", "Not stated", "未说明"), bencana: n("Bencana", "Disaster", "灾害"), jaringan_pln: n("Jaringan PLN masuk", "PLN grid arrived", "国网接入"), beban: n("Beban berlebih", "Overload", "超负荷"), kelembagaan: n("Kelembagaan", "Institutions", "组织管理"),
};
const UMUR = [["u0", n("0 sampai 9 tahun", "0 to 9 years", "0至9年")], ["u10", n("10 sampai 19", "10 to 19", "10至19年")], ["u20", n("20 sampai 29", "20 to 29", "20至29年")], ["u30", n("30 ke atas", "30 and over", "30年以上")]];
const KELAS = [["rendah", n("Rendah", "Low", "低")], ["sedang", n("Sedang", "Medium", "中")], ["tinggi", n("Tinggi", "High", "高")], ["sangat-tinggi", n("Sangat tinggi", "Very high", "很高")]];

export const hitung = {
  "daerah-listrik-konsumsi": (d) => {
    const desa = peta(d["desa_listrik.json"].baris);
    const baris = d["kelistrikan.json"].baris.filter((x) => ada(x.konsumsi_per_kapita_kwh_est) && desa.get(x.kode)?.jumlah_desa)
      .map((x) => ({ label: x.provinsi, x: persen(desa.get(x.kode).desa_non_pln, desa.get(x.kode).jumlah_desa), y: x.konsumsi_per_kapita_kwh_est }));
    return kuadran(baris, true, false, { x: DESA_NON, y: n("kWh per orang", "kWh per person", "人均千瓦时") });
  },
  "daerah-tertinggal-pln": (d) => {
    const desa = peta(d["desa_listrik.json"].baris);
    const baris = d["desa_energi.json"].baris.filter((x) => x.total_desa_lapor && desa.get(x.kode)?.jumlah_desa)
      .map((x) => ({ label: x.provinsi, x: persen(x.tertinggal + x.sangat_tertinggal, x.total_desa_lapor), y: persen(desa.get(x.kode).desa_non_pln, desa.get(x.kode).jumlah_desa) }));
    return kuadran(baris, true, true, { x: n("Desa tertinggal (%)", "Lagging villages (%)", "落后村庄（%）"), y: DESA_NON });
  },
  "daerah-siap-potensi": (d) => {
    const skor = peta(d["paket_pemda.json"].provinsi);
    const baris = d["peluang.json"].baris.filter((x) => ada(x.potensi?.surya?.mw) && ada(skor.get(x.kode)?.indeks?.skor))
      .map((x) => ({ label: x.nama, x: potensiGw(x), y: skor.get(x.kode).indeks.skor * 100 }));
    return kuadran(baris, true, false, { x: POTENSI, y: n("Skor kesiapan pemda", "Regional readiness score", "地方政府准备度") });
  },
  "daerah-desa-bpp": (d) => {
    const bpp = peta(d["banding_provinsi.json"].baris);
    const baris = d["desa_listrik.json"].baris.filter((x) => ada(bpp.get(x.kode)?.tarif?.bpp_rp_kwh))
      .map((x) => ({ label: x.provinsi, x: bpp.get(x.kode).tarif.bpp_rp_kwh, y: x.desa_non_pln }));
    const mx = median(baris.map((b) => b.x)), mahal = baris.filter((b) => b.x > mx);
    return { baris, median: true, sorot: turun(mahal, (b) => b.y).slice(0, 5).map((b) => b.label), sumbu: { x: n("Biaya pasok listrik (Rp/kWh)", "Supply cost (Rp/kWh)", "供电成本（盾/kWh）"), y: n("Desa di luar PLN", "Villages off PLN", "无国网村庄") },
      ringkas: { nilai: persen(jumlah(mahal, (b) => b.y), jumlah(baris, (b) => b.y)) } };
  },
  "daerah-pasok-pakai": (d) => {
    const prod = peta(d["statistik_pln.json"].baris);
    const rows = d["kelistrikan.json"].baris.filter((x) => !x.wilayah_pln_gabungan && ada(x.penjualan_pln_gwh) && ada(prod.get(x.kode)?.produksi_pln_gwh?.total))
      .map((x) => ({ label: x.provinsi, a: prod.get(x.kode).produksi_pln_gwh.total, b: x.penjualan_pln_gwh }));
    return { baris: turun(rows, (x) => x.b - x.a), kepA: n("Produksi PLN", "PLN generation", "PLN 发电量"), kepB: n("Penjualan PLN", "PLN sales", "PLN 售电量"),
      ringkas: { nilai: rows.filter((x) => x.a < x.b).length, nama: `${rows.length}` } };
  },
  "daerah-bauran-pulau": (d) => {
    const g = kelompok(d["statistik_pln.json"].baris, (x) => PULAU[x.kode[0]]);
    const baris = [...g].map(([label, r]) => {
      const mw = BAHAN.map(([k, , kol]) => [k, jumlah(r, (x) => jumlah(kol, (j) => x.kapasitas_terpasang_mw[j]))]), total = jumlah(mw, (m) => m[1]);
      return { label, ...Object.fromEntries(mw.map(([k, v]) => [k, Math.floor(persen(v, total) * 100) / 100])), mwTotal: total };
    });
    const semua = jumlah(baris, (b) => b.mwTotal);
    return { baris: turun(baris, (b) => b.mwTotal), seri: BAHAN.map(([k, nama]) => ({ k, nama })), ringkas: { nilai: persen(jumlah(baris, (b) => (b.ebt * b.mwTotal) / 100), semua) } };
  },
  "daerah-saidi": (d) => {
    const t = d["keandalan.json"].tren_nasional.filter((x) => ada(x.saidi_jam) && ada(x.saifi_kali));
    return { baris: t.map((x) => ({ label: String(x.tahun), saidi: x.saidi_jam, saifi: x.saifi_kali })), seri: [{ k: "saidi", nama: n("Lama padam (jam)", "Outage duration (hours)", "停电时长（小时）") }, { k: "saifi", nama: n("Frekuensi padam (kali)", "Outage frequency (times)", "停电次数") }],
      ringkas: { nilai: t.at(-1).saidi_jam, nama: n(`pada ${t.at(-1).tahun}`, `in ${t.at(-1).tahun}`, `${t.at(-1).tahun}年`) } };
  },
  "daerah-cadangan-daya": (d) => {
    const baris = d["keandalan.json"].sistem.map((s) => ({ label: s.nama, a: s.rm_persen[0], b: s.rm_persen.at(-1) })).filter((x) => ada(x.a) && ada(x.b));
    return { baris: baris.toSorted((x, y) => (x.b - x.a) - (y.b - y.a)), kepA: n("2025", "2025", "2025年"), kepB: n("2034", "2034", "2034年"), ringkas: { nilai: baris.filter((x) => x.b < x.a).length, nama: `${baris.length}` } };
  },
  "daerah-kek-pasokan": (d) => {
    const sistem = d["keandalan.json"].sistem;
    /* Belitung dan Morotai bukan bagian jaringan sistem provinsinya */
    const terpisah = new Set(["kek_tanjung-kelayang", "kek_morotai"]);
    const baris = turun(d["kawasan_industri.json"].baris.filter((x) => ada(x.kebutuhan_mw_kek) && ada(x.tersedia_mw)).map((x) => ({
      label: x.nama, kurang: Math.max(0, x.kebutuhan_mw_kek - x.tersedia_mw), butuh: x.kebutuhan_mw_kek, ada: x.tersedia_mw, rm: (!terpisah.has(x.id) && sistem.find((s) => s.prov.includes(x.kode))?.rm_persen[0]) || null })), (x) => x.kurang);
    return { baris, kolom: [{ k: "kurang", judul: n("Kekurangan (MW)", "Shortfall (MW)", "缺口（MW）") }, { k: "butuh", judul: n("Kebutuhan (MW)", "Demand (MW)", "需求（MW）") }, { k: "ada", judul: n("Tersedia (MW)", "Available (MW)", "现有（MW）"), d: 1 }, { k: "rm", judul: n("Cadangan sistem 2025 (%)", "System reserve 2025 (%)", "系统备用率2025（%）"), d: 1 }],
      ringkas: { nilai: jumlah(baris, (x) => x.kurang) } };
  },
  "daerah-captive-terbarukan": (d) => {
    const ebt = peta(d["banding_provinsi.json"].baris);
    const baris = turun(d["pltu.json"].dampak.provinsi.filter((x) => x.mw_captive > 0 && ada(ebt.get(x.kode)?.ebt?.terpasang_mw))
      .map((x) => ({ label: x.nama, a: x.mw_captive, b: ebt.get(x.kode).ebt.terpasang_mw })), (x) => x.a);
    return { baris, kepA: n("PLTU captive", "Captive coal", "自备煤电"), kepB: n("Semua pembangkit terbarukan", "All renewable plants", "全部可再生电站"), ringkas: { nilai: baris.filter((x) => x.a > x.b).length, nama: `${baris.length}` } };
  },
  "daerah-emisi-pltu": (d) => {
    const orang = peta(d["kelistrikan.json"].baris);
    const baris = turun(d["pltu.json"].dampak.provinsi.filter((x) => x.emisi_ct_t > 0 && orang.get(x.kode)?.penduduk)
      .map((x) => ({ kode: x.kode, label: x.nama, v: x.emisi_ct_t / orang.get(x.kode).penduduk })));
    return { baris, ringkas: { nilai: baris[0]?.v ?? 0, nama: baris[0]?.label } };
  },
  "daerah-pensiun-cadangan": (d) => {
    const captive = new Set(d["transisi_pltu.json"].pengganti.baris.filter((x) => x.captive).map((x) => x.pid));
    const tua = d["pltu.json"].unit.filter((u) => u.st === "operasi" && u.th && u.th <= 2004 && !captive.has(u.pid));
    const baris = turun(d["keandalan.json"].sistem.map((s) => {
      const mw = jumlah(tua.filter((u) => s.prov.includes(u.prov)), (u) => u.mw), beban = s.beban_puncak_neto_mw.at(-1);
      return { label: s.nama, porsi: persen(mw, beban), mw, beban, rm: s.rm_persen.at(-1) };
    }).filter((x) => x.mw > 0), (x) => x.porsi);
    return { baris, kolom: [{ k: "porsi", judul: n("Porsi beban puncak (%)", "Share of peak load (%)", "占峰值负荷（%）"), d: 1 }, { k: "mw", judul: n("PLTU tua (MW)", "Old coal (MW)", "老旧煤电（MW）") }, { k: "beban", judul: n("Beban puncak 2034 (MW)", "Peak load 2034 (MW)", "2034年峰荷（MW）") }, { k: "rm", judul: n("Cadangan 2034 (%)", "Reserve 2034 (%)", "2034年备用率（%）"), d: 1 }],
      ringkas: { nilai: jumlah(baris, (x) => x.mw) } };
  },
  "daerah-pltu-umur": (d) => {
    const u = d["pltu.json"].unit.filter((x) => x.st === "operasi" && x.ku !== "tak-diketahui" && PROV[x.prov]);
    const m = silang(u, (x) => x.prov, (x) => x.ku, (x) => x.mw);
    const top = turun([...m].map(([k, v]) => [k, jumlah(Object.values(v))]), (x) => x[1]).slice(0, 12);
    return { baris: top.flatMap(([k]) => UMUR.map(([b, nama]) => ({ label: PROV[k], kolom: nama, v: num(m.get(k)[b]) }))), ringkas: { nilai: jumlah(u.filter((x) => x.ku === "u20" || x.ku === "u30"), (x) => x.mw) } };
  },
  "daerah-pengganti-potensi": (d) => {
    const pot = peta(d["peluang.json"].baris);
    const baris = turun(d["transisi_pltu.json"].pengganti.provinsi.filter((x) => pot.get(x.kode)?.potensi?.surya?.mw > 0).map((x) => {
      const p = pot.get(x.kode).potensi.surya.mw;
      return { label: pot.get(x.kode).nama, porsi: persen(x.sepadan_mw.surya, p), perlu: x.sepadan_mw.surya, pot: p, pltu: x.mw };
    }), (x) => x.porsi);
    return { baris, kolom: [{ k: "porsi", judul: n("Porsi potensi surya (%)", "Share of solar potential (%)", "占光伏潜力（%）"), d: 1 }, { k: "perlu", judul: n("Surya pengganti (MW)", "Replacement solar (MW)", "替代光伏（MW）") }, { k: "pot", judul: n("Potensi surya (MW)", "Solar potential (MW)", "光伏潜力（MW）") }, { k: "pltu", judul: n("PLTU (MW)", "Coal (MW)", "煤电（MW）") }],
      ringkas: { nilai: median(baris.map((x) => x.porsi)), nama: baris[0]?.label } };
  },
  "daerah-hidro-andalan": (d) => {
    const plta = kelompok(d["air_energi.json"].pembangkit.filter((x) => x.status === "beroperasi" && ada(x.skor) && x.mw > 0), (x) => x.prov_kode);
    const baris = d["statistik_pln.json"].baris.filter((x) => plta.has(x.kode) && x.kapasitas_terpasang_mw.total).map((x) => {
      const r = plta.get(x.kode);
      return { label: x.provinsi, x: persen(x.kapasitas_terpasang_mw["PLTA/M"], x.kapasitas_terpasang_mw.total), y: jumlah(r, (p) => p.skor * p.mw) / jumlah(r, (p) => p.mw) };
    });
    return kuadran(baris, true, true, { x: n("Porsi air dalam kapasitas (%)", "Hydro share of capacity (%)", "水电装机占比（%）"), y: n("Skor kekeringan PLTA", "Hydro drought score", "水电干旱评分") });
  },
  "daerah-hidro-kering": (d) => {
    const b = d["air_energi.json"].pembangkit.filter((x) => x.status === "beroperasi" && x.kelas && x.mw > 0);
    const m = silang(b, (x) => x.prov_kode, (x) => x.kelas, (x) => x.mw);
    const baris = turun([...m].map(([k, v]) => ({ label: PROV[k] ?? k, total: jumlah(Object.values(v)), ...Object.fromEntries(KELAS.map(([c]) => [c, num(v[c])])) })), (x) => x.total).slice(0, 10);
    const seri = KELAS.filter(([c]) => b.some((x) => x.kelas === c)).map(([k, nama]) => ({ k, nama }));
    return { baris, seri, ringkas: { nilai: jumlah(b.filter((x) => x.kelas === "tinggi" || x.kelas === "sangat-tinggi"), (x) => x.mw) } };
  },
  "daerah-desa-rusak": (d) => {
    const b = d["desa_energi_mandiri.json"].baris.filter((x) => x.status !== "hidup");
    const baris = cacah(b.flatMap((x) => x.penyebab ?? []), (x) => x).map(([k, v]) => ({ label: SEBAB[k] ?? k, v }));
    return { baris, ringkas: { nilai: b.length } };
  },
  "daerah-topik-perda": (d) => {
    /* klasifikasi otomatis menaruh aturan kendaraan listrik di "penyimpanan" */
    const topik = new Map(d["regulasi.json"].baris.map((x) => [x.id, (x.topik ?? []).map((t) => (t === "penyimpanan" && /kendaraan bermotor/i.test(x.judul) ? "kendaraan_listrik" : t))]));
    const w = d["wilayah.json"].baris.map((x) => new Set(x.perda.filter((p) => p.status !== "dicabut").flatMap((p) => topik.get(p.id) ?? [])));
    const NAMA = { jaringan: n("Ketenagalistrikan", "Electricity", "电力"), perencanaan: n("Perencanaan energi", "Energy planning", "能源规划"), perizinan: n("Perizinan", "Licensing", "许可"), insentif: n("Insentif", "Incentives", "激励"), karbon: n("Karbon", "Carbon", "碳"),
      bioenergi: n("Bioenergi", "Bioenergy", "生物质能"), harga: n("Harga", "Pricing", "价格"), energi_umum: n("Energi umum", "General energy", "综合能源"), penyimpanan: n("Penyimpanan", "Storage", "储能"), nuklir: n("Nuklir", "Nuclear", "核能"),
      efisiensi: n("Efisiensi", "Efficiency", "能效"), energi_baru_umum: n("Energi baru", "New energy", "新能源"), surya: n("Surya", "Solar", "太阳能"), hidro: n("Hidro", "Hydro", "水电"),
      panas_bumi: n("Panas bumi", "Geothermal", "地热"), angin: n("Bayu", "Wind", "风能"), hidrogen: n("Hidrogen", "Hydrogen", "氢能"), tkdn: n("Kandungan dalam negeri", "Local content", "本地含量"), kendaraan_listrik: n("Kendaraan listrik", "Electric vehicles", "电动汽车") };
    const semua = new Set([...Object.keys(NAMA), ...w.flatMap((s) => [...s])]);
    const baris = turun([...semua].map((k) => ({ label: NAMA[k] ?? k.replaceAll("_", " "), v: w.filter((s) => s.has(k)).length })));
    return { baris, ref: w.length, ringkas: { nilai: w.filter((s) => !s.size).length, nama: `${w.length}` } };
  },
  "daerah-rued-lanjutan": (d, p) => {
    const w = peta(d["wilayah.json"].baris), th = tahunKini(p);
    const tgl = new Map(d["regulasi.json"].baris.map((x) => [x.id, x.tanggal_ditetapkan]));
    /* provinsi dengan dua RUED (Kalimantan Utara): pakai yang terbaru */
    const kini = [...new Map(d["rued_capaian.json"].baris.toSorted((x, y) => x.perda.split("/")[1] - y.perda.split("/")[1]).map((r) => [r.kode, r])).values()];
    const baris = kini.map((r) => {
      const [nomor, tahun] = r.perda.split("/").map(Number), x = w.get(r.kode);
      /* RUED itu sendiri tidak dihitung; bandingkan tanggal terbit, tahun saja bila tanggal tidak ada */
      const ini = (q) => q.tahun === tahun && Number(q.nomor) === nomor, rued = tgl.get(x?.perda.find(ini)?.id);
      const sesudah = (q) => (rued && tgl.get(q.id) ? tgl.get(q.id) > rued : q.tahun >= tahun);
      const lanjut = (x?.perda ?? []).filter((q) => !ini(q) && q.status !== "dicabut" && sesudah(q)).length;
      return { label: r.provinsi, umur: th - tahun, lanjut };
    }).filter((r) => ada(r.umur)).toSorted((a, z) => a.lanjut - z.lanjut || z.umur - a.umur);
    return { baris, kolom: [{ k: "umur", judul: n("Umur RUED (tahun)", "Plan age (years)", "规划年限") }, { k: "lanjut", judul: n("Perda/pergub energi sesudahnya", "Provincial energy rules since", "其后省级能源法规") }],
      ringkas: { nilai: baris.filter((r) => !r.lanjut).length, nama: `${baris.length}` } };
  },
  "daerah-rued-pipeline": (d) => {
    const pr = kelompok(d["proyek_terpadu.json"].baris.filter((x) => !["beroperasi", "dibatalkan"].includes(x.status) && !["penyimpanan", "nuklir"].includes(x.tek)), (x) => x.prov_kode);
    const b = d["rued_capaian.json"].baris.filter((r) => ada(r.target_akhir?.persen) && r.total_mw > 0 && ada(r.ebt_mw)).map((r) => {
      const mw = jumlah(pr.get(r.kode) ?? [], (x) => x.mw);
      return { label: r.provinsi, a: persen(r.ebt_mw, r.total_mw), b: persen(r.ebt_mw + mw, r.total_mw + mw), target: r.target_akhir.persen };
    });
    return { baris: turun(b, (x) => x.b - x.a), kepA: n("Porsi kapasitas 2025", "Capacity share 2025", "2025年装机占比"), kepB: n("Bila semua proyek jadi", "If all projects are built", "项目全部建成后"),
      ringkas: { nilai: b.filter((x) => x.b >= x.target).length, nama: `${b.length}` } };
  },
  "daerah-izin-operasi": (d) => {
    const pr = kelompok(d["proyek_terpadu.json"].baris.filter((x) => x.status !== "dibatalkan"), (x) => x.prov_kode);
    const baris = d["perizinan_provinsi.json"].baris.filter((x) => ada(x.skor) && (pr.get(x.kode)?.length ?? 0) >= 3)
      .map((x) => ({ label: x.nama, x: x.skor, y: persen(pr.get(x.kode).filter((q) => q.status === "beroperasi").length, pr.get(x.kode).length) }));
    return kuadran(baris, true, false, { x: n("Skor kesiapan perizinan", "Licensing readiness score", "许可准备度"), y: n("Proyek beroperasi (%)", "Projects operating (%)", "已运营项目（%）") });
  },
  "daerah-umur-aturan": (d, p) => {
    const th = tahunKini(p), b = d["regulasi.json"].baris.filter((x) => nasional(x) && (x.status === "berlaku" || x.status === "diubah") && ada(x.tahun));
    const kelas = [[0, 5, n("0 sampai 5 tahun", "0 to 5 years", "0至5年")], [6, 10, n("6 sampai 10", "6 to 10", "6至10年")], [11, 15, n("11 sampai 15", "11 to 15", "11至15年")], [16, 999, n("Di atas 15", "Over 15", "15年以上")]];
    const baris = kelas.map(([a, z, label]) => {
      const r = b.filter((x) => th - x.tahun >= a && th - x.tahun <= z);
      return { label, ...Object.fromEntries(JENIS.map(([k]) => [k, r.filter((x) => x.jenis === k).length])) };
    });
    return { baris, seri: JENIS.map(([k, nama]) => ({ k, nama })), ringkas: { nilai: persen(b.filter((x) => th - x.tahun > 10).length, b.length) } };
  },
  "daerah-umur-dicabut": (d) => {
    const semua = d["regulasi.json"].baris, id = new Map(semua.map((x) => [x.id, x])), umur = new Map();
    for (const baru of semua) for (const i of baru.ikatan ?? []) {
      const lama = id.get(i.ke);
      if (i.jenis === "mencabut" && lama && ada(lama.tahun) && ada(baru.tahun)) umur.set(lama.id, [lama.jenis, baru.tahun - lama.tahun]);
    }
    const g = kelompok([...umur.values()], (x) => x[0]);
    const jenis = [...JENIS, ["keppres", "Keppres"], ["perda", n("Perda/pergub", "Provincial rules", "省级法规")]];
    const dihitung = [...umur.values()].filter(([j]) => g.has(j) && jenis.some(([k]) => k === j));
    const baris = turun(jenis.filter(([k]) => g.has(k)).map(([k, nama]) => ({ label: nama, v: median(g.get(k).map((x) => x[1])) })));
    return { baris, ringkas: { nilai: median(dihitung.map((x) => x[1])), nama: `${dihitung.length}` } };
  },
  "daerah-kewenangan": (d) => {
    const u = d["kewenangan.json"].urusan.filter((x) => Object.values(x.tingkat ?? {}).some((t) => t.butir?.length));
    const NAMA = { ketenagalistrikan: n("Ketenagalistrikan", "Electricity", "电力"), "panas-bumi": n("Panas bumi", "Geothermal", "地热") };
    const T = [["pusat", n("Pusat", "National", "中央")], ["provinsi", n("Provinsi", "Province", "省")], ["kabkota", n("Kabupaten/kota", "Regency and city", "县市")]];
    const baris = T.map(([k, label]) => ({ label, ...Object.fromEntries(u.map((x) => [x.id, x.tingkat[k]?.butir?.length ?? 0])) }));
    return { baris, seri: u.map((x) => ({ k: x.id, nama: NAMA[x.id] ?? x.nama })), ringkas: { nilai: jumlah(u, (x) => x.tingkat.kabkota?.butir?.length) } };
  },
};
