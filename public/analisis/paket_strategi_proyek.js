/* Paket "strategi_proyek": bentuk gaya kajian strategi (kuadran, konsentrasi, linimasa, marimekko, aliran, Harvey, jembatan) untuk proyek dan provinsi.
   Fungsi hitung murni; aturan bentuk hasil di docs/perencanaan/RUANG-ANALISIS.md. */
import { n, kunci, TEK, STATUS, nama, num, jumlah, bagi, persen, median, turun, kelompok, silang, pipeline } from "./alat.js";
import { kanonik } from "../inti/agregat_proyek.js";
import { grupPemilik } from "./paket_investor.js";

const k = (x) => kunci(`ra.st_proyek.${x}`);
const hidup = (d) => kanonik(d["proyek_terpadu.json"]).filter((x) => x.status !== "dibatalkan" && x.mw > 0);
const tahunProyek = (x) => x.cod_terbaru ?? x.cod_rencana;
const LAIN = n("Lainnya", "Other", "其他");
const TEK_UTAMA = ["hidro", "panas-bumi", "surya", "bayu", "penyimpanan"];
const WARNA = { hidro: 0, "panas-bumi": 2, surya: 3, bayu: 4, penyimpanan: 5, lain: 6 }; /* sama di semua grafik strategi; 1 untuk bioenergi */
const tekUtama = (x) => (TEK_UTAMA.includes(x.tek) ? x.tek : "lain");
const namaTek = (t) => (t === "lain" ? LAIN : TEK[t]);
const TAHAP = ["beroperasi", "konstruksi", "izin", "rencana", "ditunda", "tidak-diketahui"];
const SUMATERA = n("Sumatera", "Sumatra", "苏门答腊");
const PULAU = { 1: SUMATERA, 2: SUMATERA, 3: n("Jawa", "Java", "爪哇"), 5: n("Bali-Nusa Tenggara", "Bali and Nusa Tenggara", "巴厘与努沙登加拉"), 6: n("Kalimantan", "Kalimantan", "加里曼丹"), 7: n("Sulawesi", "Sulawesi", "苏拉威西"), 8: n("Maluku", "Maluku", "马鲁古"), 9: n("Papua", "Papua", "巴布亚") };
/* [kunci potensi dan terpasang di peluang.json, teknologi di proyek]: PLTA dan mikrohidro tidak ikut (RUEN memberi PLTA per kelompok provinsi) */
const TANPA_HIDRO = [["surya", "surya"], ["bayu", "bayu"], ["bioenergi", "bioenergi"], ["panas_bumi", "panas-bumi"]];
const TEK_PETA = new Set(["surya", "bayu", "bioenergi", "biomassa-sampah", "panas-bumi"]);

/* kuadran: urutan nama [kiri atas, kanan atas, kiri bawah, kanan bawah]; kel = nomor kuadran */
const berkuadran = (baris, batas) => baris.map((r) => ({ ...r, kel: (r.y > batas.y ? 0 : 2) + (r.x > batas.x ? 1 : 0) }));

/* bagi daftar yang sudah urut ke kelompok peringkat; a = porsi jumlah pihak, b = porsi MW */
function susutkan(mw, potong) {
  const urut = mw.toSorted((a, b) => b - a), total = jumlah(urut);
  let dari = 0;
  return potong(urut.length).map(([sampai, label]) => {
    const isi = urut.slice(dari, sampai); dari = sampai;
    return { label, a: persen(isi.length, urut.length), b: persen(jumlah(isi), total), jml: isi.length, mw: jumlah(isi) };
  });
}

export const hitung = {
  "st-provinsi-kuadran": (d) => {
    const pr = kelompok(pipeline(hidup(d)).filter((x) => TEK_PETA.has(x.tek)), (x) => x.prov_kode);
    const dasar = d["peluang.json"].baris.filter((x) => num(x.potensi?.surya?.mw) > 0).map((x) => {
      /* terpakai hanya untuk teknologi yang potensinya ada (bioenergi Kaltim dan Kaltara hanya per kelompok) */
      const ada = TANPA_HIDRO.filter(([c]) => num(x.potensi?.[c]?.mw) > 0), pot = jumlah(ada, ([c]) => x.potensi[c].mw);
      return { label: x.nama, x: pot, y: persen(jumlah(ada, ([c]) => x.terpasang?.[c]?.mw), pot), r: jumlah(pr.get(x.kode) ?? [], (p) => p.mw) };
    });
    const batas = { x: median(dasar.map((r) => r.x)), y: median(dasar.map((r) => r.y)) };
    const baris = berkuadran(dasar, batas), tidur = turun(baris.filter((r) => r.kel === 3), (r) => r.x);
    return { baris, batas, logX: true, kuadran: [k("kecil_dipakai"), k("penggerak"), k("belum_digarap"), k("raksasa")],
      sumbu: { x: k("sb_potensi"), y: k("sb_terpakai"), r: k("sb_belum") },
      ringkas: { nilai: tidur.length, nama: tidur.slice(0, 3).map((r) => r.label).join(", ") } };
  },
  "st-teknologi-kuadran": (d) => {
    const b = d["kapasitas_tren.json"].baris, akhir = Math.max(...b.map((x) => x.tahun)), awal = akhir - 5;
    const mw = (t, th) => jumlah(b.filter((x) => x.taksonomi === t && x.tahun === th), (x) => x.kapasitas_mw);
    const total = (th) => jumlah(b.filter((x) => x.teknologi === "total_ebt" && x.tahun === th), (x) => x.kapasitas_mw);
    const laju = (z, a) => (Math.pow(z / a, 1 / (akhir - awal)) - 1) * 100;
    const dasar = ["hidro", "bioenergi", "panas-bumi", "surya", "bayu", "biomassa-sampah"].filter((t) => mw(t, awal) > 0 && mw(t, akhir) > 0)
      .map((t) => ({ label: TEK[t], x: persen(mw(t, akhir), total(akhir)), y: laju(mw(t, akhir), mw(t, awal)), r: mw(t, akhir) }));
    const batas = { x: 100 / dasar.length, y: laju(total(akhir), total(awal)) };
    const cepat = turun(dasar, (r) => r.y)[0];
    return { baris: berkuadran(dasar, batas), batas, kuadran: [k("penantang"), k("penggerak"), k("tertinggal"), k("tulang")],
      sumbu: { x: k("sb_pangsa"), y: k("sb_laju"), r: k("sb_terpasang") }, ringkas: { nilai: cepat.y, nama: cepat.label } };
  },
  "st-susut-proyek": (d) => {
    const baris = susutkan(hidup(d).map((x) => x.mw), (j) => [[Math.round(j * 0.05), k("p5")], [Math.round(j * 0.2), k("p15")], [Math.round(j * 0.5), k("p30")], [j, k("p50")]]);
    return { baris, kepA: n("Porsi jumlah proyek", "Share of projects", "项目数占比"), kepB: n("Porsi MW", "Share of MW", "兆瓦占比"), ringkas: { nilai: baris[0].b } };
  },
  "st-susut-pengembang": (d) => {
    const per = kelompok(hidup(d).filter((x) => x.pemilik?.nama), (x) => grupPemilik(x.pemilik.nama));
    const baris = susutkan([...per.values()].map((r) => jumlah(r, (x) => x.mw)), (j) => [[5, k("d5")], [20, k("d20")], [50, k("d50")], [j, k("dsisa")]]);
    return { baris, kepA: n("Porsi jumlah pengembang", "Share of developers", "开发商数占比"), kepB: n("Porsi MW", "Share of MW", "兆瓦占比"), ringkas: { nilai: baris[0].b } };
  },
  "st-linimasa-provinsi": (d, p) => {
    const kini = +p.kini.slice(0, 4), KEL = TEK_UTAMA;
    const nm = new Map(d["peluang.json"].baris.map((x) => [x.kode, x.nama]));
    const b = pipeline(hidup(d)).filter((x) => tahunProyek(x) >= kini && nm.has(x.prov_kode));
    const baris = turun([...kelompok(b, (x) => x.prov_kode)].map(([kode, r]) => ({ label: nm.get(kode), v: jumlah(r, (x) => x.mw),
      titik: r.map((x) => ({ x: tahunProyek(x), nama: x.nama, r: x.mw, k: WARNA[tekUtama(x)] })) }))).slice(0, 10);
    const titik = baris.flatMap((r) => r.titik);
    return { baris, kelompok: [...KEL, "lain"].map((t) => ({ nama: namaTek(t), w: WARNA[t] })), ringkas: { nilai: persen(jumlah(titik.filter((q) => q.x <= 2030), (q) => q.r), jumlah(titik, (q) => q.r)) } };
  },
  "st-mekko-tahap": (d) => {
    const b = hidup(d), m = silang(b, (x) => x.status, tekUtama, (x) => x.mw);
    const baris = TAHAP.filter((s) => m.has(s)).map((s) => ({ label: STATUS[s], ...m.get(s) }));
    const seri = [...TEK_UTAMA, "lain"].map((t) => ({ k: t, nama: namaTek(t), w: WARNA[t] }));
    return { baris, seri, ringkas: { nilai: persen(jumlah(b.filter((x) => x.status === "beroperasi"), (x) => x.mw), jumlah(b, (x) => x.mw)) } };
  },
  "st-aliran-pulau": (d) => {
    const b = hidup(d), pulau = (x) => PULAU[x.prov_kode?.[0]] ?? k("tanpa_lokasi");
    const arus = (fa, fb, lapis) => [...kelompok(b, (x) => `${fa(x)}|${fb(x)}`).values()].map((r) => ({ dari: fa.label(r[0]), ke: fb.label(r[0]), v: jumlah(r, (x) => x.mw) / 1000, lapis, label: fa.label(r[0]) }));
    const sisi = (kode, label) => Object.assign((x) => kode(x), { label });
    const fPulau = sisi((x) => x.prov_kode?.[0]?.replace("2", "1") ?? "-", pulau);
    const fTek = sisi(tekUtama, (x) => namaTek(tekUtama(x)));
    const fTahap = sisi((x) => x.status, (x) => STATUS[x.status]);
    const perPulau = turun([...kelompok(b.filter((x) => x.prov_kode), fPulau).values()].map((r) => ({ label: pulau(r[0]), v: jumlah(r, (x) => x.mw) })))[0];
    return { baris: [...arus(fPulau, fTek, 0), ...arus(fTek, fTahap, 1)], kepala: [n("Pulau", "Island group", "岛群"), n("Teknologi", "Technology", "技术"), n("Tahap", "Stage", "阶段")],
      ringkas: { nilai: persen(perPulau.v, jumlah(b, (x) => x.mw)), nama: perPulau.label } };
  },
  "st-harvey-siap": (d) => {
    const prov = turun(d["paket_pemda.json"].provinsi, (x) => x.indeks.skor);
    const KOL = ["rued_ada", "rued_capaian", "elektrifikasi", "pipeline", "kelembagaan"];
    const baris = prov.flatMap((x) => x.indeks.komponen.filter((c) => KOL.includes(c.k) && Number.isFinite(c.norm))
      .map((c) => ({ label: x.nama, kolom: k(`h_${c.k}`), v: Math.round(c.norm * 4) })));
    return { baris, skala: [k("lemah"), k("kuat")], ringkas: { nilai: prov.filter((x) => x.indeks.skor >= 0.75).length, nama: String(prov.length) } };
  },
  "st-jembatan-ruptl": (d) => {
    const target = d["angka_kunci.json"].angka.find((a) => a.id === "tambahan_kapasitas_ruptl").nilai / 1000;
    const pt = new Map(d["proyek_terpadu.json"].baris.map((x) => [x.id, x]));
    /* angka target tidak memuat penyimpanan, jadi baris penyimpanan di lampiran juga dikeluarkan */
    const b = d["ruptl.json"].baris.filter((x) => x.teknologi !== "penyimpanan" && x.kapasitas_mw > 0);
    const tahap = (x) => { const s = pt.get(x.proyek_id)?.status ?? x.status; return s === "beroperasi" ? "operasi" : s === "konstruksi" ? "konstruksi" : s === "izin" || s === "rencana" ? "awal" : "lain"; };
    const m = kelompok(b, tahap), gw = (t) => jumlah(m.get(t) ?? [], (x) => x.kapasitas_mw) / 1000;
    const langkah = [["operasi", "j_operasi"], ["konstruksi", "j_konstruksi"], ["awal", "j_awal"], ["lain", "j_lain"]].map(([t, l]) => ({ label: k(l), v: -gw(t) }));
    const sisa = target - jumlah(b, (x) => x.kapasitas_mw) / 1000;
    return { baris: [{ label: k("j_target"), v: target, total: true }, ...langkah, { label: k("j_tanpa"), v: sisa, total: true }], ringkas: { nilai: persen(sisa, target) } };
  },
};
