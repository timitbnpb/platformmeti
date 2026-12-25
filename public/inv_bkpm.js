/* /investasi#pembiayaan: realisasi investasi sektor listrik, gas, dan air (BKPM) dari /data/pemerintah/bkpm_listrik.json. Dimuat saat tab dibuka.
   Rumus murni di atas; impor layar di mulai() supaya berkas bisa diuji di Node. */

/** Triliun rupiah: per triwulan PMA/PMDN, peringkat provinsi dan negara asal PMA pada tahun penuh terakhir (empat triwulan). */
export function olahBkpm(d) {
  const tw = new Map(), th = new Map();
  for (const r of d.sektor) {
    const k = `${r.tahun} T${r.triwulan}`, x = tw.get(k) || tw.set(k, { label: k, pma: 0, pmdn: 0 }).get(k);
    x[r.status === "PMA" ? "pma" : "pmdn"] += r.listrik_gas_air.rp_juta / 1e6;
    (th.get(r.tahun) || th.set(r.tahun, new Set()).get(r.tahun)).add(r.triwulan);
  }
  const triwulan = [...tw.values()].sort((a, b) => a.label.localeCompare(b.label));
  const tahun = Math.max(...[...th].filter(([, s]) => s.size === 4).map(([y]) => y));
  const total = triwulan.filter((x) => x.label.startsWith(tahun + " ")).reduce((a, x) => a + x.pma + x.pmdn, 0);
  const peringkat = (rows, kunci) => {
    const m = new Map();
    for (const r of rows) if (r.tahun === tahun) m.set(r[kunci], (m.get(r[kunci]) || 0) + r.rp_juta / 1e6);
    return [...m].map(([label, v]) => ({ label, v })).sort((a, b) => b.v - a.v).slice(0, 10);
  };
  return { triwulan, tahun, total, pma: triwulan.filter((x) => x.label.startsWith(tahun + " ")).reduce((a, x) => a + x.pma, 0), provinsi: peringkat(d.provinsi, "provinsi"), negara: peringkat(d.negara_asal_pma, "negara") };
}

let siap;
export function mulai() { return (siap ??= pasang().catch((e) => { siap = null; throw e; })); }

async function pasang() {
  if (!document.querySelector('link[href="/analisis/kartu.css"]')) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/analisis/kartu.css" }));
  const akar = Object.assign(document.createElement("div"), { id: "invBkpm", className: "inf-isi" });
  document.getElementById("pnPembiayaan").append(akar);
  const [{ esc, hantuHtml }, { muatData, tampilGalat }, K, G] = await Promise.all([import("/inti/umum.js"), import("/analisis.js"), import("/info_kerangka.js"), import("/inti/analisis_grafik.js")]);
  akar.innerHTML = hantuHtml(3);
  let d;
  try { [d] = await Promise.all([muatData("pemerintah/bkpm_listrik.json"), K.muatTeks("bkpm")]); } catch { tampilGalat(akar, () => { akar.remove(); siap = null; mulai(); }); return; }
  const gambar = async () => {
    const { tt, num, seksi, catatan, sumber } = K, r = olahBkpm(d), satuan = tt("bk.satuan"), lebar = akar.clientWidth || 640;
    const seri = [{ k: "pma", nama: tt("bk.pma") }, { k: "pmdn", nama: tt("bk.pmdn") }], akhir = r.triwulan.at(-1).label;
    const j1 = tt("bk.tw.judul", { t: r.tahun, v: num(r.total, 1), a: num((r.pma / r.total) * 100) });
    const j2 = tt("bk.prov.judul", { p: r.provinsi[0].label, v: num(r.provinsi[0].v, 1), t: r.tahun });
    const j3 = tt("bk.neg.judul", { a: r.negara[0].label, x: num(r.negara[0].v, 1), b: r.negara[1].label, y: num(r.negara[1].v, 1), t: r.tahun });
    const [g1, g2, g3] = await Promise.all([
      G.grafikHtml("tumpuk", { seri, baris: r.triwulan }, { lebar, judul: j1, d: 1, satuan }),
      G.grafikHtml("batang", { baris: r.provinsi }, { lebar, judul: j2, d: 1, satuan }),
      G.grafikHtml("batang", { baris: r.negara }, { lebar, judul: j3, d: 1, satuan }),
    ]);
    const catatanHtml = catatan, blok = (judul, gambarHtml, ket, atasHtml = () => "") => `<figure class="an-grafik"><figcaption><h3 class="iv-sub">${esc(judul)}</h3></figcaption>${atasHtml()}${gambarHtml()}${catatanHtml(ket)}</figure>`;
    akar.innerHTML = seksi({ id: "bkpm", ik: "grafik", topik: tt("bk.topik"), judul: tt("bk.judul"), sub: tt("bk.sub"), turunan: false,
      isi: blok(j1, () => g1, tt("bk.tw.ket", { akhir }), () => G.legendaHtml(seri)) + blok(j2, () => g2, tt("bk.prov.ket", { t: r.tahun })) + blok(j3, () => g3, tt("bk.neg.ket", { t: r.tahun })) + sumber([{ sumber: tt("bk.sumber"), url: d.sumber[0].url, tanggal: d.sumber[0].tanggal_ambil }]) });
  };
  await gambar();
  K.saatBahasa(gambar);
}
