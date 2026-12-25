/* Paket "ekosistem": pelaku, data, kabar, dan METI. Katalognya /data/ruang_analisis_ekosistem.json. Murni, tanpa DOM. */
import { n, kunci, PROV, TEK, nama, num, jumlah, persen, bagi, median, turun, kelompok, silang, pipeline, cacah } from "./alat.js";
import { judulSurya } from "./kabar.js";

const KAT = {
  swasta: n("Swasta", "Private", "民营"), internasional: n("Internasional", "International", "国际"), global: n("Global", "Global", "全球"), bumn: n("BUMN", "State owned", "国企"),
  "kementerian-lembaga": n("Kementerian", "Ministries", "部委"), pemda: n("Pemda", "Local gov", "地方政府"), keuangan: n("Keuangan", "Finance", "金融"), asosiasi: n("Asosiasi", "Associations", "协会"),
  ormawa: n("Ormawa", "Student bodies", "学生组织"), "perguruan-tinggi": n("Kampus", "Universities", "高校"), "lsm-yayasan": n("LSM", "NGOs", "非政府组织"), koperasi: n("Koperasi", "Cooperatives", "合作社"), "think-tank": n("Lembaga kajian", "Think tanks", "智库"), donor: n("Donor", "Donors", "捐助方"),
};
const TEMA = { proyek: n("Proyek", "Projects", "项目"), rued: n("RUED", "RUED", "地区能源规划"), sampah: n("Sampah", "Waste", "垃圾"), lingkungan: n("Lingkungan", "Environment", "环境"), desa: n("Desa", "Villages", "村庄"), lahan: n("Lahan", "Land", "土地"), batubara: n("Batubara", "Coal", "煤炭"), kebijakan: n("Kebijakan", "Policy", "政策"), jaringan: n("Jaringan", "Grid", "电网"), harga: n("Harga", "Pricing", "价格"), pendanaan: n("Pendanaan", "Funding", "融资"), industri: n("Industri", "Industry", "产业"), nuklir: n("Nuklir", "Nuclear", "核能"), perizinan: n("Perizinan", "Permits", "许可"), karbon: n("Karbon", "Carbon", "碳"), sosial: n("Sosial", "Social", "社会") };
const BIDANG = { ...TEK, laut: n("Laut", "Ocean", "海洋能"), jaringan: n("Jaringan", "Grid", "电网"), hidrogen: n("Hidrogen", "Hydrogen", "氢能"), efisiensi: n("Efisiensi", "Efficiency", "能效") };
/* "solar" dalam judul Indonesia berarti diesel, jadi surya memakai judulSurya. */
const KATA = { hidro: /plta|pltm|tenaga air|hydro ?(power|electric)|\bhidro\b/i, "panas-bumi": /panas bumi|geothermal|pltp/i, bayu: /pltb\b|(tenaga|energi) (bayu|angin)|\bwind (power|farm|energy|turbine)/i, bioenergi: /bioenergi|biomass|biodiesel|bioetanol|biogas/i, penyimpanan: /baterai|battery|bess|penyimpanan/i, nuklir: /nuklir|nuclear|pltn/i };
const sebut = (t, x) => (t === "surya" ? judulSurya(x) : KATA[t].test(x.judul));

const pipaTek = (d) => kelompok(pipeline(d["proyek_terpadu.json"].baris), (x) => x.tek);
const mw = (a) => jumlah(a ?? [], (x) => x.mw);
const unik = (a) => [...new Set(a)];
const polos = (s = "") => s.toLowerCase().replace(/\b(pt|tbk|persero|ltd|inc)\b|[^a-z0-9]/g, "");
const bulat = (x, d = 1) => +x.toFixed(d);
const LAIN = n("Lain", "Other", "其他");
/* Tema terbanyak (yang `wajib` didahulukan), sisanya digabung agar tidak ada yang hilang diam-diam. */
const perTema = (rows, wajib = () => false, maks = 8) => {
  const g = turun([...kelompok(rows, (x) => x.tema)], ([, r]) => r.length);
  const pilih = new Set(g.toSorted((a, z) => Number(z[1].some(wajib)) - Number(a[1].some(wajib))).slice(0, maks));
  const sisa = g.filter((x) => !pilih.has(x)).flatMap(([, r]) => r);
  return [...g.filter((x) => pilih.has(x)).map(([t, r]) => [TEMA[t] ?? t, r]), ...(sisa.length ? [[LAIN, sisa]] : [])];
};
/* Ejaan asosiasi yang berbeda dari nama di direktori, diperiksa satu per satu. */
const ALIAS = { utomojuraganatapsurya: "utomojuraganatapsuryaindonesia" };
const sama = (s) => ALIAS[polos(s)] ?? polos(s);
/* Tanggal yang hanya tahun atau bulan dianggap jatuh di tengahnya. */
const tengah = (s) => (s.length === 4 ? `${s}-07-01` : s.length === 7 ? `${s}-15` : s);
const aktif = (d) => d["isu.json"].baris.filter((x) => x.status === "aktif");
/* orang -> daftar organisasi direktori yang pernah atau sedang dijabat */
const jejak = (d) => {
  const ada = new Set(d["organisasi.json"].baris.map((o) => o.id));
  return d["orang.json"].baris.map((p) => unik((p.jabatan ?? []).map((j) => j.organisasi_id).filter((i) => ada.has(i))));
};

export const hitung = {
  "jembatan-lembaga": (d) => {
    const kat = new Map(d["organisasi.json"].baris.map((o) => [o.id, o.kategori?.kode]));
    const sel = new Map();
    let orang = 0;
    for (const ids of jejak(d)) {
      if (ids.length < 2) continue;
      orang++;
      const pasang = new Set();
      ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => { pasang.add(`${kat.get(a)}|${kat.get(b)}`); pasang.add(`${kat.get(b)}|${kat.get(a)}`); }));
      for (const k of pasang) sel.set(k, (sel.get(k) ?? 0) + 1);
    }
    const total = (k) => jumlah([...sel].filter(([p]) => p.startsWith(k + "|")), (x) => x[1]);
    const top = turun(unik([...sel.keys()].map((p) => p.split("|")[0])), total).slice(0, 6);
    return { baris: top.flatMap((a) => top.map((b) => ({ label: KAT[a] ?? a, kolom: KAT[b] ?? b, v: sel.get(`${a}|${b}`) ?? 0 }))), ringkas: { nilai: orang, nama: `${d["orang.json"].baris.length}` } };
  },
  "lembaga-berbagi-orang": (d) => {
    const org = new Map();
    for (const ids of jejak(d)) for (const i of ids) { const x = org.get(i) ?? { v: 0, total: 0 }; x.total++; if (ids.length > 1) x.v++; org.set(i, x); }
    const nm = new Map(d["organisasi.json"].baris.map((o) => [o.id, o.nama]));
    const semua = turun([...org].filter(([, x]) => x.v).map(([i, x]) => ({ label: nm.get(i), ...x, p: persen(x.v, x.total) })));
    return { baris: semua.slice(0, 12), kolom: [{ k: "v", judul: n("Juga di tempat lain", "Also elsewhere", "他处任职") }, { k: "total", judul: n("Tercatat", "Recorded", "收录") }, { k: "p", judul: n("Porsi (%)", "Share (%)", "占比（%）") }],
      ringkas: { nilai: semua.length, nama: `${org.size}` } };
  },
  "kepakaran-langka": (d) => {
    const org = d["organisasi.json"].baris, pakar = d["pakar_riset.json"];
    const punya = (o, t) => o.kepakaran?.includes(t) || (t === "surya" && o.kepakaran?.includes("plts"));
    const baris = ["surya", "hidro", "panas-bumi", "bayu", "bioenergi", "penyimpanan", "jaringan", "hidrogen", "efisiensi", "nuklir", "laut"]
      .map((t) => ({ label: nama(BIDANG, t), a: org.filter((o) => punya(o, t)).length, b: pakar.filter((p) => p.sektor?.includes(t)).length }))
      .toSorted((x, y) => (x.a + x.b) - (y.a + y.b));
    return { baris, kepA: n("Organisasi", "Organisations", "机构"), kepB: n("Peneliti", "Researchers", "研究者"), ringkas: { nilai: baris[0].a + baris[0].b, nama: baris[0].label } };
  },
  "pendana-teknologi": (d) => {
    const pr = pipaTek(d), f = d["pendana_profil.json"].baris;
    const baris = ["surya", "panas-bumi", "hidro", "bayu", "bioenergi", "biomassa-sampah", "penyimpanan"]
      .map((t) => ({ label: nama(TEK, t), x: f.filter((p) => p.teknologi?.includes(t)).length, y: mw(pr.get(t)) }));
    const top = turun(baris.filter((b) => b.x), (b) => b.y / b.x)[0];
    return { baris, sorot: [top.label], sumbu: { x: n("Pendana tercatat", "Recorded funders", "收录出资方"), y: kunci("ra.l.pipeline_mw") }, ringkas: { nilai: bagi(top.y, top.x), nama: top.label } };
  },
  "anggota-aplsi": (d) => {
    const nama_ = d["anggota_asosiasi.json"].baris.aplsi.anggota;
    const org = new Map(d["organisasi.json"].baris.map((o) => [polos(o.nama), o]));
    const pr = kelompok(d["proyek_terpadu.json"].baris.filter((x) => x.status !== "dibatalkan" && x.pemilik?.nama), (x) => sama(x.pemilik.nama));
    const baris = nama_.filter((a) => org.has(sama(a))).map((a) => {
      const p = pr.get(sama(a)) ?? [];
      return { label: org.get(sama(a)).nama, v: org.get(sama(a)).kepakaran?.length ?? 0, belum: mw(pipeline(p)) || null, operasi: mw(p.filter((x) => x.status === "beroperasi")) || null };
    });
    return { baris: turun(baris, (x) => num(x.belum) + num(x.operasi)), kolom: [{ k: "v", judul: n("Bidang kepakaran", "Expertise areas", "专长领域") }, { k: "belum", judul: kunci("ra.eko.projects_not_yet_operating_mw") }, { k: "operasi", judul: n("Proyek beroperasi (MW)", "Operating projects (MW)", "在运项目（MW）") }],
      ringkas: { nilai: nama_.length - baris.length, nama: `${nama_.length}` } };
  },
  "pemilik-pipeline": (d) => {
    const kat = new Map(d["organisasi.json"].baris.map((o) => [o.id, o.kategori?.kode]));
    const golong = (x) => { const k = kat.get(x.pemilik?.org_id); return !k ? "tak" : k === "bumn" || k === "swasta" ? k : k === "internasional" || k === "global" ? "asing" : "lain"; };
    const p = pipeline(d["proyek_terpadu.json"].baris), m = silang(p, (x) => x.tek, golong, (x) => x.mw);
    const semua = turun([...m].map(([t, v]) => ({ label: nama(TEK, t), ...v, total: jumlah(Object.values(v)) })), (x) => x.total);
    const sisa = semua.slice(6), lain = { label: LAIN };
    for (const r of sisa) for (const [k, v] of Object.entries(r)) if (k !== "label") lain[k] = (lain[k] ?? 0) + v;
    const baris = [...semua.slice(0, 6), ...(sisa.length ? [lain] : [])];
    return { baris, seri: [{ k: "bumn", nama: KAT.bumn }, { k: "swasta", nama: KAT.swasta }, { k: "asing", nama: kunci("ra.eko.foreign_or_global") }, { k: "lain", nama: n("Lembaga lain", "Other bodies", "其他机构") }, { k: "tak", nama: kunci("ra.eko.not_linked_to_directory") }],
      ringkas: { nilai: persen(mw(p.filter((x) => golong(x) === "tak")), mw(p)) } };
  },
  "lsp-provinsi": (d) => {
    const lsp = new Map(cacah(d["kerja_vokasi.json"].lsp, (x) => x.provinsi));
    const baris = Object.entries(d["kerja.json"].analisis.per_provinsi).filter(([k]) => PROV[k]).map(([k, th]) => ({ label: PROV[k], x: lsp.get(k) ?? 0, y: Math.max(0, ...Object.values(th).map((v) => num(v.konstruksi))) })).filter((x) => x.y > 0);
    const tanpa = turun(baris.filter((b) => !b.x), (b) => b.y);
    const N = baris.length, k = d["kerja_vokasi.json"].lsp.filter((x) => !PROV[x.provinsi]).length;
    return { baris, sorot: tanpa.slice(0, 5).map((b) => b.label), sumbu: { x: n("LSP bidang energi tercatat", "Recorded certification bodies", "收录认证机构"), y: n("Pekerja konstruksi puncak", "Peak construction workers", "建设用工峰值") },
      ringkas: { nilai: tanpa.length, nama: n(`(total ${N} provinsi; LSP tanpa provinsi: ${k})`, `(${N} provinces in total; bodies without a province: ${k})`, `（共 ${N} 省；未注明省份的机构：${k}）`) } };
  },
  "sertifikasi-teknologi": (d) => {
    const RE = { surya: /surya|plts|fotovolt/i, hidro: /hidro|tenaga air|plta|pltm/i, "panas-bumi": /panas ?bumi|geoterm|geotherm|steam ?field/i, bayu: /bayu|tenaga angin|pltb\b/i, bioenergi: /bio(energi|massa|gas|diesel)/i, nuklir: /nuklir/i };
    const skema = unik(d["kerja_vokasi.json"].lsp.flatMap((x) => x.skema_ebt ?? []).map((s) => s.toLowerCase().replace(/\s+/g, " ").replace(/^skema (sertifikasi )?(okupasi |klaster )?/, "").trim()));
    const baris = turun(Object.entries(RE).map(([t, re]) => {
      const v = Math.max(0, ...Object.values(d["kerja.json"].analisis.per_teknologi[t] ?? {}).map((x) => num(x.konstruksi)));
      const s = skema.filter((x) => re.test(x)).length;
      return { label: nama(TEK, t), v, skema: s, per: s ? v / s : null };
    }).filter((x) => x.v > 0));
    const sempit = turun(baris.filter((x) => x.skema), (x) => x.per)[0];
    return { baris, kolom: [{ k: "v", judul: n("Pekerja, tahun puncak", "Workers, peak year", "工人（峰值年）") }, { k: "skema", judul: n("Skema", "Schemes", "项目数") }, { k: "per", judul: n("Per skema", "Per scheme", "每项目") }],
      ringkas: { nilai: sempit?.per ?? 0, nama: sempit?.label } };
  },
  "riset-proyek": (d) => {
    const pr = pipaTek(d), k = d["riset_kampus.json"].baris;
    const baris = Object.entries({ surya: "surya", "panas-bumi": "panas_bumi", bioenergi: "bioenergi", hidro: "hidro", bayu: "angin", penyimpanan: "baterai" })
      .map(([t, topik]) => ({ label: nama(TEK, t), x: jumlah(k, (r) => r.per_topik?.[topik]), y: mw(pr.get(t)) }));
    const top = turun(baris.filter((b) => b.x), (b) => b.y / b.x)[0];
    return { baris, sorot: [top.label], sumbu: { x: n("Karya per kampus, dijumlah, sejak 2019", "Works summed over campuses, since 2019", "2019 年以来各高校成果之和"), y: kunci("ra.l.pipeline_mw") }, ringkas: { nilai: bagi(top.y, top.x), nama: top.label } };
  },
  "profil-bolong": (d) => {
    const org = d["organisasi.json"].baris;
    const g = kelompok(org, (x) => x.kategori?.kode);
    const bidang = (o) => !o.kepakaran?.length;
    const baris = turun([...g].filter(([, r]) => r.length >= 10).map(([k, r]) => ({
      label: KAT[k] ?? k, v: persen(r.filter(bidang).length, r.length), satu: persen(r.filter((o) => (o.sumber?.length ?? 0) < 2).length, r.length), total: r.length })));
    return { baris, kolom: [{ k: "v", judul: n("Tanpa kepakaran (%)", "No expertise (%)", "无专长（%）") }, { k: "satu", judul: kunci("ra.eko.fewer_than_two_sources") }, { k: "total", judul: n("Organisasi", "Organisations", "机构数") }],
      ringkas: { nilai: persen(org.filter(bidang).length, org.length), nama: `${org.length}` } };
  },
  "cakupan-terlacak": (d) => {
    const esdm = new Map(d["angka_kunci.json"].angka.map((x) => [x.id, x.nilai]));
    const op = d["proyek_terpadu.json"].baris.filter((x) => x.status === "beroperasi");
    const baris = [["surya", "surya", ["surya"]], ["hidro", "hidro", ["hidro"]], ["panas-bumi", "panas_bumi", ["panas-bumi"]], ["bayu", "bayu", ["bayu"]], ["bioenergi", "bioenergi", ["bioenergi", "biomassa-sampah"]]]
      .filter(([, id]) => esdm.has("kapasitas_" + id))
      .map(([t, id, tek]) => ({ label: nama(TEK, t), a: mw(op.filter((x) => tek.includes(x.tek))), b: esdm.get("kapasitas_" + id) }));
    return { baris, kepA: n("Proyek beroperasi di daftar", "Operating projects listed", "名录中在运项目"), kepB: n("ESDM 2024", "Ministry 2024", "能矿部 2024"), ringkas: { nilai: persen(jumlah(baris, (x) => Math.min(x.a, x.b)), jumlah(baris, (x) => x.b)) } };
  },
  "gem-cocok": (d) => {
    const TR = { solar: TEK.surya, hydropower: TEK.hidro, geothermal: TEK["panas-bumi"], wind: TEK.bayu };
    const b = d["gem_pembangkit.json"].baris.filter((x) => TR[x.tracker]);
    const m = silang(b, (x) => x.tracker, (x) => x.pencocokan?.status);
    const baris = turun([...m].map(([t, v]) => ({ label: TR[t], ...v, total: jumlah(Object.values(v)) })), (x) => x.total);
    return { baris, seri: [{ k: "cocok", nama: kunci("ra.eko.already_listed") }, { k: "ragu", nama: n("Ragu, perlu ditinjau", "Uncertain, to review", "待复核") }, { k: "baru", nama: n("Aktif tetapi baru", "Active but new", "活跃但新增") }, { k: "dicatat", nama: n("Diumumkan, ditunda, batal", "Announced, shelved, cancelled", "宣布、搁置、取消") }],
      ringkas: { nilai: persen(b.filter((x) => x.pencocokan?.status === "cocok").length, b.length), nama: `${b.length}` } };
  },
  "isu-bukti": (d) => {
    const b = d["isu.json"].baris;
    const baris = perTema(b).map(([label, r]) => ({ label, ...Object.fromEntries(cacah(r, (x) => x.bukti)) }));
    return { baris, seri: [{ k: "resmi", nama: n("Sumber resmi", "Official source", "官方来源") }, { k: "kajian", nama: n("Kajian", "Study", "研究") }, { k: "media", nama: n("Media", "Media", "媒体") }],
      ringkas: { nilai: persen(b.filter((x) => x.bukti === "media").length, b.length), nama: `${b.length}` } };
  },
  "tren-berita": (d) => {
    const bulan = [...kelompok(d["berita.json"].baris, (x) => x.terbit?.slice(0, 7))].filter(([, r]) => r.length >= 30).toSorted();
    const T = ["surya", "hidro", "panas-bumi", "bayu", "bioenergi"];
    const baris = bulan.map(([bl, r]) => ({ label: `${bl.slice(5)}/${bl.slice(2, 4)}`, ...Object.fromEntries(T.map((t) => [t, bulat(persen(r.filter((x) => sebut(t, x)).length, r.length))])) }));
    const akhir = baris.at(-1), top = turun(T, (t) => akhir?.[t] ?? 0)[0];
    /* jumlah judul tiap bulan ikut tampil; label sumbu terlalu sempit untuk itu */
    const isi = baris.map((r, i) => `${r.label} ${bulan[i][1].length}`).join(", ");
    return { baris, seri: T.map((t) => ({ k: t, nama: TEK[t] })), ringkas: { nilai: akhir?.[top] ?? 0, nama: n(`${TEK[top].id}. Judul per bulan: ${isi}`, `${TEK[top].en}. Headlines per month: ${isi}`, `${TEK[top].zh}。各月标题数：${isi}`) } };
  },
  "isu-aturan": (d) => {
    const reg = new Map(d["regulasi.json"].baris.map((x) => [x.id, x]));
    const taut = (x) => (x.regulasi_ids ?? []).map((i) => reg.get(i)).filter(Boolean);
    const isu = aktif(d);
    const baris = turun([...kelompok(isu, (x) => x.tema)].filter(([, r]) => r.length >= 2).map(([t, r]) => ({
      label: TEMA[t] ?? t, v: r.filter((x) => !taut(x).length).length, total: r.length, berlaku: r.filter((x) => taut(x).some((g) => g.status === "berlaku" || g.status === "diubah")).length })));
    return { baris, kolom: [{ k: "v", judul: n("Tanpa tautan aturan", "No rule linked", "未关联法规") }, { k: "total", judul: n("Isu aktif", "Active issues", "活跃议题") }, { k: "berlaku", judul: n("Aturan berlaku", "Rule in force", "现行法规") }],
      ringkas: { nilai: persen(isu.filter((x) => !taut(x).length).length, isu.length), nama: `${isu.length}` } };
  },
  "berita-isu": (d) => {
    const kode = new Map(Object.entries(PROV).map(([k, v]) => [v.toLowerCase(), k]));
    const berita = new Map(cacah(d["berita.json"].baris.flatMap((x) => unik((x.wilayah ?? []).map((w) => kode.get(String(w.prov).toLowerCase())).filter(Boolean))), (x) => x));
    const isu = new Map(cacah(aktif(d).flatMap((x) => unik(x.prov ?? [])), (x) => x));
    const baris = unik([...berita.keys(), ...isu.keys()]).filter((k) => PROV[k]).map((k) => ({ label: PROV[k], x: berita.get(k) ?? 0, y: isu.get(k) ?? 0 }));
    const m = median(baris.map((b) => b.x));
    const luput = turun(baris.filter((b) => b.x > m && !b.y), (b) => b.x);
    return { baris, sorot: luput.map((b) => b.label), sumbu: { x: n("Jumlah berita", "News items", "新闻条数"), y: n("Isu aktif dilacak", "Active issues tracked", "跟踪中的议题") }, ringkas: { nilai: luput.length, nama: luput.slice(0, 3).map((b) => b.label).join(", ") } };
  },
  "umur-isu": (d, p = {}) => {
    const kiniS = p.kini ?? d["isu.json"].dibangun_pada, kini = Date.parse(kiniS);
    const umur = aktif(d).filter((x) => x.mulai && x.mulai <= kiniS.slice(0, x.mulai.length))
      .map((x) => ({ t: x.tema, v: Math.max(0, kini - Date.parse(tengah(x.mulai))) / (864e5 * 30.44) }));
    const baris = turun([...kelompok(umur, (x) => x.t)].filter(([, r]) => r.length >= 2).map(([t, r]) => ({ label: TEMA[t] ?? t, v: median(r.map((x) => x.v)) })));
    return { baris, ringkas: { nilai: median(umur.map((x) => x.v)), nama: `${umur.length}` } };
  },
  "penggerak-agenda": (d) => {
    const org = d["organisasi.json"].baris, kat = new Map(org.map((o) => [o.id, o.kategori?.kode]));
    const meti = new Set(org.filter((o) => o.nama === "Masyarakat Energi Terbarukan Indonesia").map((o) => o.id));
    /* terbitnya peraturan bukan agenda yang digerakkan lembaga; METI dipisah dari asosiasi lain */
    const agenda = d["kalender.json"].baris.filter((x) => x.jenis !== "regulasi");
    const per = agenda.map((x) => unik([
      ...(x.organisasi_ids ?? []).map((i) => (meti.has(i) ? "meti" : kat.get(i))).filter(Boolean),
      ...([x.penyelenggara, x.mitra].flat().some((o) => /\bMETI\b/.test(typeof o === "string" ? o : o?.nama ?? "")) ? ["meti"] : []),
    ]));
    const baris = cacah(per.flat(), (x) => x).map(([k, v]) => ({ label: k === "meti" ? "METI" : (KAT[k] ?? k), v }));
    baris.push({ label: kunci("ra.eko.organiser_not_linked"), v: per.filter((x) => !x.length).length });
    return { baris, ringkas: { nilai: persen(per.filter((x) => x.includes("meti")).length, agenda.length), nama: `${agenda.length}` } };
  },
  "laju-roadmap": (d) => {
    const R = d["roadmap.json"].NASIONAL, rentang = R.tahun.at(-1) - R.tahun[0];
    const irena = d["kapasitas_tren.json"].baris.filter((x) => x.teknologi === "total_ebt").toSorted((a, z) => a.tahun - z.tahun).slice(-6);
    const th0 = irena[0].tahun, th1 = irena.at(-1).tahun;
    const nyata = (irena.at(-1).kapasitas_mw - irena[0].kapasitas_mw) / 1000 / (th1 - th0);
    const laju = (a) => (a.at(-1) - a[0]) / rentang;
    const baris = [{ label: n(`Tercatat ${th0} sampai ${th1}`, `Recorded ${th0} to ${th1}`, `${th0} 至 ${th1} 年实绩`), v: nyata },
      { label: n("Jalur laju historis", "Historical pace path", "历史速度路径"), v: laju(R.historis) },
      { label: n("Jalur RUPTL", "RUPTL path", "RUPTL 路径"), v: R.ruptl_sampai ? (R.ruptl[R.tahun.indexOf(R.ruptl_sampai)] - R.ruptl[0]) / (R.ruptl_sampai - R.tahun[0]) : laju(R.ruptl) },
      { label: n("Jalur ambisi roadmap", "Roadmap ambition path", "路线图目标路径"), v: laju(R.ambisi) }];
    return { baris, ringkas: { nilai: bagi(laju(R.ambisi), nyata), nama: n(`sampai ${R.tahun.at(-1)}`, `to ${R.tahun.at(-1)}`, `至 ${R.tahun.at(-1)} 年`) } };
  },
  "program-kuartal": (d) => {
    const R = d["roadmap.json"], kelas = unik(R.PROGRAM.map((x) => x.kelas));
    const EN = { Pasti: n("Pasti", "Committed", "确定"), Bersyarat: n("Bersyarat", "Conditional", "有条件") };
    const semua = R.KUARTAL.map((q, i) => ({ label: q.replace(" 20", " "), ...Object.fromEntries(kelas.map((k) => [k, R.PROGRAM.filter((p) => p.kelas === k && p.mulai <= i && p.selesai >= i).length])) }));
    const total = (b) => jumlah(kelas, (k) => b[k]), baris = semua.filter(total), puncak = turun(baris, total)[0];
    return { baris, seri: kelas.map((k) => ({ k, nama: EN[k] ?? k })), ringkas: { nilai: total(puncak), nama: puncak.label } };
  },
  "posisi-isu": (d) => {
    const isu = aktif(d);
    const baris = perTema(isu, (x) => x.posisi_meti).map(([label, r]) => ({ label, ada: r.filter((x) => x.posisi_meti).length, belum: r.filter((x) => !x.posisi_meti).length }));
    return { baris, seri: [{ k: "ada", nama: n("Posisi METI tercatat", "METI position recorded", "已记录 METI 立场") }, { k: "belum", nama: kunci("ra.eko.not_recorded") }],
      ringkas: { nilai: isu.filter((x) => x.posisi_meti).length, nama: `${isu.length}` } };
  },
  "anggota-potensi": (d) => {
    /* potensi tanpa PLTA besar (RUEN memberinya per kelompok provinsi) */
    const pot = new Map(d["peluang.json"].baris.filter((x) => Number.isFinite(x.potensi?.surya?.mw)).map((x) => [x.kode, jumlah(Object.entries(x.potensi).filter(([k]) => k !== "hidro"), ([, p]) => p?.mw) / 1000]));
    const baris = d["meti-wilayah.json"].provinsi.filter((x) => Number.isFinite(x.individu) && pot.has(x.kode)).map((x) => ({ label: x.nama, x: pot.get(x.kode), y: x.individu }));
    return { baris, sorot: turun(baris, (b) => b.x).slice(0, 3).map((b) => b.label), sumbu: { x: n("Potensi tanpa PLTA besar (GW)", "Potential without large hydro (GW)", "潜力（不含大水电，GW）"), y: n("Anggota individu tercatat", "Recorded individual members", "收录个人会员") },
      ringkas: { nilai: persen(jumlah(baris, (b) => b.x), jumlah([...pot.values()])), nama: `${baris.length}` } };
  },
  "komite-proyek": (d) => {
    const KOMITE = [["surya", /surya/i], ["hidro", /energi air/i], ["panas-bumi", /panas bumi/i], ["bayu", /bayu/i], ["bioenergi", /bioenergi/i], ["nuklir", /nuklir/i]];
    const unit = d["pengurus-meti.json"].unit.komite, pr = pipaTek(d);
    const baris = turun(KOMITE.map(([t, re]) => {
      const k = unit.filter((x) => re.test(x.jabatan));
      return k.length && { label: nama(TEK, t), v: mw(pr.get(t)), proyek: pr.get(t)?.length ?? 0, isi: k.filter((x) => x.nama && !x.kosong).length };
    }).filter(Boolean));
    return { baris, kolom: [{ k: "v", judul: kunci("ra.l.pipeline_mw") }, { k: "proyek", judul: n("Proyek", "Projects", "项目数") }, { k: "isi", judul: n("Koordinator terisi", "Coordinator in post", "已任协调人") }],
      ringkas: { nilai: baris.filter((x) => !x.isi).length, nama: `${baris.length}` } };
  },
  "siaran-berita": (d) => {
    const s = d["siaran_pers.json"].baris, b = d["berita.json"].baris;
    const baris = turun(["surya", "hidro", "panas-bumi", "bayu", "bioenergi", "penyimpanan", "nuklir"].map((t) => ({ label: nama(TEK, t),
      a: persen(s.filter((x) => x.topik?.includes(t)).length, s.length), b: persen(b.filter((x) => sebut(t, x)).length, b.length) })), (x) => Math.abs(x.a - x.b));
    return { baris, kepA: n("Kabar METI", "METI coverage", "METI 相关报道"), kepB: n("Judul berita", "News headlines", "新闻标题"), ringkas: { nilai: Math.abs(baris[0].a - baris[0].b), nama: baris[0].label } };
  },
};
