/* Banding skema pendanaan untuk satu proyek yang sama. Murni. Satuan: uang Rp nominal, energi kWh per tahun, "persen" 0..100.
   Semua angka dilihat dari sisi pemilik lokasi.
   tunai: bayar penuh. bank, lunak: porsi dipinjam, cicilan anuitas (provisi hanya bank). hibah: porsi capex gratis.
   obligasi: kupon tiap tahun, pokok sekaligus di akhir tenor. sewa: cicilan anuitas seluruh capex selama kontrak, alat lalu jadi milik.
   ppa: pengembang membiayai dan merawat; pemilik membayar listrik tarif x (1 - diskon) selama kontrak, lalu alat jadi miliknya. */
import { arusKas, npv, irr, jadwalUtang } from "../uang.js";
import { sistemProv } from "./karbon.js";

export const SKEMA = ["tunai", "bank", "lunak", "sewa", "ppa", "hibah", "obligasi"];

/** Tahun balik modal (pecahan) dihitung dari kali terakhir kumulatif negatif, sehingga pokok obligasi atau ganti komponen
    yang membuat kas negatif lagi ikut terhitung. null bila akhirnya masih negatif. */
function balikAkhir(kum) {
  const t = kum.findLastIndex((x) => x < 0);
  return t === kum.length - 1 ? null : t + -kum[t] / (kum[t + 1] - kum[t]);
}

export function hitung(m, D) {
  const n = Math.round(m.umur), d = m.diskonto / 100, C = m.capex;
  const tahun = Array.from({ length: n }, (_, i) => i + 1);
  const energi = (t) => m.produksi * (1 - m.degradasi / 100) ** (t - 1);
  const manfaat = (t) => energi(t) * m.tarif * (1 + m.naik / 100) ** (t - 1);
  const om = C * (m.om / 100);
  const selang = Math.max(1, Math.round(m.ganti_tahun));
  const ganti = Array.from({ length: Math.floor((n - 1) / selang) }, (_, i) => ({ tahun: selang * (i + 1), nilai: C * (m.ganti_persen / 100) }));
  const gantiTahun = (t) => ganti.reduce((s, g) => s + (g.tahun === t ? g.nilai : 0), 0);
  const pajak = { tarif: m.pajak / 100, susut: Math.min(Math.round(m.susut), n) };
  const utang = C * (m.porsi / 100), tenor = Math.min(Math.round(m.tenor), n), kontrak = Math.min(Math.round(m.kontrak), n);
  const dasar = { capex: C, opexTahun: om, manfaatTahun: manfaat, umur: n, ganti, pajak };
  const pv = (f) => tahun.reduce((s, t) => s + f(t) / (1 + d) ** t, 0);
  const pvEnergi = pv(energi);
  const pinjaman = (bunga, provisi) => {
    const jadwal = jadwalUtang(utang, bunga, tenor, n);
    const r = arusKas({ ...dasar, skema: { utang: m.porsi / 100, bunga, tenor } });
    const ek = r.arus.ekuitas.slice();
    ek[0] -= provisi;
    return { ek, proyek: r.arus.proyek, bayar: (t) => om + jadwal[t - 1].cicilan, pinjam: utang, hibah: 0, dscr: r.ukuran.dscr };
  };
  const bangun = {
    tunai() { const r = arusKas(dasar); return { ek: r.arus.ekuitas, proyek: r.arus.proyek, bayar: () => om, pinjam: 0, hibah: 0 }; },
    bank: () => pinjaman(m.bunga_bank / 100, utang * (m.provisi / 100)),
    lunak: () => pinjaman(m.bunga_lunak / 100, 0),
    hibah() { const h = m.hibah_porsi / 100, r = arusKas({ ...dasar, skema: { hibah: h } }); return { ek: r.arus.ekuitas, proyek: r.arus.proyek, bayar: () => om, pinjam: 0, hibah: C * h }; },
    obligasi() {
      const r = arusKas(dasar), ek = r.arus.ekuitas.slice(), kupon = utang * (m.kupon / 100);
      ek[0] += utang * (1 - m.biaya_terbit / 100);
      // ponytail: perisai pajak kupon dianggap terpakai penuh tiap tahun; rugi pajak tidak dibawa maju di sisi kupon
      for (let t = 1; t <= tenor; t++) ek[t] -= kupon * (1 - pajak.tarif);
      ek[tenor] -= utang;
      return { ek, proyek: r.arus.proyek, bayar: (t) => om + (t <= tenor ? kupon : 0) + (t === tenor ? utang : 0), pinjam: utang, hibah: 0 };
    },
    sewa() {
      const jadwal = jadwalUtang(C, m.margin / 100, kontrak, n);
      const bayar = (t) => om + jadwal[t - 1].cicilan;
      const r = arusKas({ ...dasar, capex: 0, opexTahun: bayar });
      return { ek: r.arus.ekuitas, proyek: r.arus.proyek, bayar, pinjam: 0, hibah: 0 };
    },
    ppa() {
      const disk = m.diskon_ppa / 100;
      const r = arusKas({ capex: 0, umur: n, pajak, opexTahun: (t) => (t <= kontrak ? 0 : om), ganti: ganti.filter((g) => g.tahun > kontrak), manfaatTahun: (t) => (t <= kontrak ? manfaat(t) * disk : manfaat(t)) });
      return { ek: r.arus.ekuitas, proyek: r.arus.proyek, bayar: (t) => (t <= kontrak ? manfaat(t) * (1 - disk) : om), pinjam: 0, hibah: 0 };
    },
  };
  const semua = Object.fromEntries(SKEMA.map((k) => {
    const s = bangun[k](), modal = Math.max(0, -s.ek[0]);
    let kum = 0;
    const kumulatif = s.ek.map((x) => (kum += x));
    const gantiSendiri = (t) => (k === "ppa" && t <= kontrak ? 0 : gantiTahun(t));
    return [k, {
      ...s, modal, kumulatif,
      ukuran: {
        roi: modal > 0 ? kum / modal : null,
        irr: irr(s.ek),
        npv: npv(d, s.ek),
        balik: modal > 0 ? balikAkhir(kumulatif) : null,
        lcoe: pvEnergi > 0 ? (modal + pv((t) => s.bayar(t) + gantiSendiri(t))) / pvEnergi : null,
        dscr: s.dscr ?? null,
      },
    }];
  }));
  const x = semua[m.pilih];
  const terbaik = SKEMA.reduce((a, k) => (semua[k].ukuran.npv > semua[a].ukuran.npv ? k : a), "tunai");
  const ppa = m.pilih === "ppa", cicil = x.bayar(1) - om;
  const baris = [{ id: "peralatan", nilai: C }, ...(m.pilih === "bank" ? [{ id: "provisi", nilai: utang * (m.provisi / 100), asumsi: "provisi_bank" }] : []),
    ...(m.pilih === "obligasi" ? [{ id: "terbit", nilai: utang * (m.biaya_terbit / 100), asumsi: "obligasi_biaya_terbit" }] : [])];
  // ppa: pengembang yang merawat, jadi pemilik hanya membayar listrik
  const opexBaris = ppa ? [{ id: "beli_listrik", nilai: x.bayar(1) }] : [{ id: "om", nilai: om, asumsi: "plts_usaha_om_persen" }, ...(cicil > 0 ? [{ id: "angsuran", nilai: cicil }] : [])];
  const peringatan = [];
  if (terbaik !== m.pilih) peringatan.push({ kunci: "ingat.terbaik." + terbaik, nilai: {} });
  if (x.dscr != null && x.dscr < 1.2) peringatan.push({ kunci: "ingat.dscr", nilai: { dscr: x.dscr } });
  const kurang = x.ek.slice(1).filter((v) => v < 0);
  if (kurang.length) peringatan.push({ kunci: "ingat.kas", nilai: { tahun: kurang.length, nilai: -Math.min(...kurang) / 1e6 } });
  if (m.pilih === "obligasi" && x.pinjam > 0) peringatan.push({ kunci: "ingat.pokok", nilai: { nilai: x.pinjam / 1e6, tahun: tenor } });
  peringatan.push({ kunci: "ingat.syarat", nilai: {} });
  const faktor = "faktor_emisi_grid_" + sistemProv(m.prov);

  return {
    tolak: [],
    utama: [
      { id: "npv", nilai: x.ukuran.npv, satuan: "Rp" },
      { id: "modal", nilai: x.modal, satuan: "Rp" },
      { id: "bersih", nilai: x.ek[1], satuan: "Rp" },
      { id: "balik", nilai: x.ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "modal", jumlah: x.modal / 1e6, satuan: "jtrp", nilai: null, ket: "ket.modal" },
      { id: "pinjaman", jumlah: x.pinjam / 1e6, satuan: "jtrp", nilai: null, ket: "ket.pinjaman" },
      { id: "hibah", jumlah: x.hibah / 1e6, satuan: "jtrp", nilai: null, ket: "ket.hibah" },
      ...SKEMA.map((k) => ({ id: "npv_" + k, jumlah: semua[k].ukuran.npv / 1e6, satuan: "jtrp", nilai: null, ket: "ket.npv" })),
      { id: "lawan", jumlah: ["sewa", "ppa"].includes(m.pilih) ? kontrak : ["bank", "lunak", "obligasi"].includes(m.pilih) ? tenor : 0, satuan: "tahun", nilai: null, ket: "ket.ikatan" },
    ],
    produksi: { tahunan_kwh: m.produksi, bulanan_kwh: [] },
    capex: { total: baris.reduce((s, b) => s + b.nilai, 0), baris },
    opex: { total: opexBaris.reduce((s, b) => s + b.nilai, 0), baris: opexBaris },
    arus: { proyek: x.proyek, ekuitas: x.ek, kumulatif: x.kumulatif },
    ukuran: x.ukuran,
    skema: semua,
    emisi: { ton_per_tahun: (m.produksi * D.asumsi(faktor).nilai) / 1000, asumsi: faktor },
    grafik: [
      // selisih selalu >= 0 (batang tidak menggambar nilai negatif); NPV asli tiap skema ada di daftar rancangan
      { id: "selisih", bentuk: "batang", x: SKEMA.map((k) => "pendek." + k), seri: [{ id: "selisih", y: SKEMA.map((k) => semua[k].ukuran.npv - Math.min(...SKEMA.map((j) => semua[j].ukuran.npv))) }], satuan: "Rp" },
      { id: "modal", bentuk: "batang", x: SKEMA.map((k) => "pendek." + k), seri: [{ id: "modal", y: SKEMA.map((k) => semua[k].modal) }], satuan: "Rp" },
      { id: "biaya", bentuk: "batang", x: SKEMA.map((k) => "pendek." + k), seri: [{ id: "biaya", y: SKEMA.map((k) => semua[k].ukuran.lcoe ?? 0) }], satuan: "Rp/kWh" },
    ],
    peringatan,
  };
}
