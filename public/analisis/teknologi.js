import { n, TEK, nama, num, jumlah, persen, median, turun, kelompok } from "./alat.js";

export const hitung = {
  "potensi-terpakai": (d, p = {}) => {
    /* nasional: potensi ESDM 2026 (media) dan kapasitas LAKIN 2025; provinsi: RUEN 2015 dan HEESI 2025 */
    const esdm = !p.provinsi && d["peluang.json"].meta?.potensi_nasional_esdm;
    const lakin = new Map(esdm ? d["angka_kunci.json"]?.angka.map((x) => [x.id, x.nilai]) : []);
    const prov = d["peluang.json"].baris.filter((x) => !p.provinsi || x.kode === p.provinsi);
    const pot = (k) => jumlah(prov, (x) => x.potensi?.[k]?.mw);
    /* RUEN memberi potensi PLTA sebagian provinsi hanya per kelompok: dijumlah sekali per kelompok, dan hanya pada angka nasional */
    const kelompokHidro = p.provinsi ? [] : [...new Map(prov.map((x) => x.potensi?.hidro).filter((h) => h?.kelompok_mw).map((h) => [String(h.kelompok), h.kelompok_mw])).values()];
    const hidroAda = !p.provinsi || Number.isFinite(prov[0]?.potensi?.hidro?.mw);
    /* HEESI menggabung PLTA dan mikrohidro pada angka terpasang, jadi potensinya ikut digabung */
    const POT = { surya: pot("surya"), hidro: hidroAda ? pot("hidro") + pot("mikrohidro") + jumlah(kelompokHidro) : 0, "panas-bumi": pot("panas_bumi"), bioenergi: pot("bioenergi"), bayu: pot("bayu") };
    const baris = [["surya", "surya"], ["hidro", "hidro"], ["panas_bumi", "panas-bumi"], ["bioenergi", "bioenergi"], ["bayu", "bayu"]].map(([k, t]) => {
      const pas = lakin.get("kapasitas_" + k) ?? jumlah(prov, (x) => x.terpasang?.[k]?.mw), pot = esdm ? esdm.gw[k] * 1000 : POT[t];
      return { label: nama(TEK, t), pot: pot / 1000, pas, v: persen(pas, pot) };
    }).filter((x) => x.pot > 0);
    return {
      baris: turun(baris),
      kolom: [{ k: "v", judul: n("Terpakai (%)", "Used (%)", "利用率（%）"), d: 2 }, { k: "pot", judul: n("Potensi (GW)", "Potential (GW)", "潜力（GW）"), d: 1 }, { k: "pas", judul: n("Terpasang (MW)", "Installed (MW)", "装机（MW）"), d: 0 }],
      ringkas: { nilai: persen(jumlah(baris, (x) => x.pas), jumlah(baris, (x) => x.pot * 1000)), nama: esdm ? n("potensi ESDM 2026, dilaporkan media", "ESDM 2026 potential, as reported by media", "能矿部 2026 年潜力（媒体报道）") : n("data 2015, total jauh lebih kecil dari angka ESDM 2026", "2015 data, the total is far below the 2026 ESDM figure", "2015 年数据，总量远低于能矿部 2026 年数字") },
    };
  },
  /* angka utama ESDM, IRENA pembanding bernama (keputusan E-15) */
  "esdm-irena": (d) => {
    const angka = new Map(d["angka_kunci.json"].angka.map((x) => [x.id, x]));
    const irena = (x) => x?.pembanding?.find((p) => p.nama === "IRENA");
    const pakai = [["hidro", "kapasitas_hidro"], ["bioenergi", "kapasitas_bioenergi"], ["panas-bumi", "kapasitas_panas_bumi"], ["surya", "kapasitas_surya"], ["bayu", "kapasitas_bayu"]].filter(([, id]) => irena(angka.get(id)));
    const baris = pakai.map(([t, id]) => ({ label: nama(TEK, t), a: angka.get(id).nilai / 1000, b: irena(angka.get(id)).nilai / 1000 }));
    const total = angka.get("kapasitas_terbarukan"), contoh = angka.get(pakai[0][1]);
    return { baris, kepA: n(`ESDM ${contoh.tahun}`, `Energy Ministry ${contoh.tahun}`, `能矿部 ${contoh.tahun}`), kepB: n(`IRENA ${irena(contoh).tahun}`, `IRENA ${irena(contoh).tahun}`, `IRENA ${irena(contoh).tahun}`),
      ringkas: { nilai: total.nilai / 1000, nama: n(`ESDM ${total.tahun}`, `Energy Ministry ${total.tahun}`, `能矿部 ${total.tahun}`) } };
  },
  "modul-vs-surya": (d) => {
    const titik = d["harga_komponen.json"].deret.find((x) => x.id === "modul").titik;
    const harga = new Map(titik.map((t) => [t.x, t.y]));
    const surya = kelompok(d["kapasitas_tren.json"].baris.filter((x) => x.taksonomi === "surya"), (x) => x.tahun);
    const baris = [...surya].toSorted((a, z) => a[0] - z[0]).filter(([th]) => th >= 2012 && harga.has(th))
      .map(([th, r]) => ({ label: String(th), x: harga.get(th), y: jumlah(r, (x) => x.kapasitas_mw) }));
    return {
      baris, sumbu: { x: n("Harga modul (USD/W)", "Module price (USD/W)", "组件价格（美元/W）"), y: n("Surya terpasang (MW)", "Installed solar (MW)", "太阳能装机（MW）") },
      ringkas: { nilai: persen(baris[0].x - baris.at(-1).x, baris[0].x), nama: `${baris[0].label}-${baris.at(-1).label}` },
    };
  },
  "faktor-kapasitas": (d) => {
    const NAMA = { pltu: n("PLTU batubara", "Coal", "煤电"), gas: n("Pembangkit gas", "Gas", "气电"), air: TEK.hidro, panas: TEK["panas-bumi"], surya: TEK.surya, bayu: TEK.bayu, bio: TEK.bioenergi };
    const baris = d["kinerja_pembangkit.json"].nasional.filter((x) => num(x.fk_aktual) > 0 && num(x.fk_rencana) > 0)
      .map((x) => ({ label: NAMA[x.id] ?? x.id, a: x.fk_rencana, b: x.fk_aktual }));
    const top = turun(baris, (x) => Math.abs(x.a - x.b))[0];
    return { baris, kepA: n("Rencana 2025", "Plan 2025", "2025 计划"), kepB: n("Realisasi 2024", "Actual 2024", "2024 实际"), ringkas: { nilai: Math.abs(top.a - top.b), nama: top.label } };
  },
  "tkdn-ruptl": (d) => {
    const ruptl = d["ruptl.json"].baris;
    const mw = (t) => jumlah(ruptl.filter((x) => !t || x.teknologi === t), (x) => x.kapasitas_mw) / 1000;
    const KOMP = { modul: [n("Modul surya", "Solar module", "光伏组件"), "surya"], inverter: [n("Inverter", "Inverter", "逆变器"), "surya"], struktur: [n("Struktur penopang", "Mounting structure", "支架"), "surya"],
      baterai: [n("Baterai", "Battery", "电池"), "penyimpanan"], turbin: [n("Turbin air", "Water turbine", "水轮机"), "hidro"], trafo: [n("Trafo", "Transformer", "变压器"), ""], kabel: [n("Kabel", "Cable", "电缆"), ""] };
    const baris = [...kelompok(d["tkdn_produk.json"].baris, (x) => x.kategori)].filter(([k]) => KOMP[k]).map(([k, r]) => {
      return { label: KOMP[k][0], v: median(r.map((x) => x.tkdn_persen)), produk: r.length, pabrik: new Set(r.map((x) => x.pabrikan)).size, butuh: mw(KOMP[k][1]) };
    });
    return {
      baris: turun(baris),
      kolom: [{ k: "v", judul: n("TKDN tengah (%)", "Median local content (%)", "本地化率中位数（%）"), d: 1 }, { k: "produk", judul: n("Produk bersertifikat", "Certified products", "认证产品") }, { k: "pabrik", judul: n("Pabrikan", "Makers", "厂商") }, { k: "butuh", judul: n("Proyek bernama RUPTL (GW)", "Named RUPTL projects (GW)", "RUPTL 具名项目（GW）"), d: 1 }],
      ringkas: { nilai: baris.find((x) => x.label === KOMP.modul[0])?.v ?? 0 },
    };
  },
  "biaya-bangun": (d, p = {}) => {
    const b = d["biaya_bangun.json"].skala.filter((x) => num(x.capex_usd_kw?.tengah) > 0 && (!p.tek || x.teknologi === p.tek));
    const baris = turun(b.map((x) => ({ label: x.nama, v: x.capex_usd_kw.tengah })), (x) => -x.v);
    return { baris, ringkas: { nilai: baris[0]?.v ?? 0, nama: baris[0]?.label } };
  },
};
