/* Gambar tab Hibah riset: heatmap pendana teratas x sektor dan porsi pendana luar Indonesia per sektor (hibah_riset.json). Dimuat saat tab dibuka. */
/** Rumus murni (dipakai uji): top pendana, sektor urut jumlah, porsi pendana bernegara bukan ID. Pendana tanpa negara tidak ikut porsi. */
export function olahHibah(baris, nTop = 15) {
  const jml = {}, sek = {};
  for (const x of baris) for (const [s, v] of Object.entries(x.per_sektor)) {
    jml[s] = (jml[s] || 0) + v;
    if (!x.negara) continue;
    const y = (sek[s] ||= { s, dalam: 0, luar: 0 });
    y[x.negara === "ID" ? "dalam" : "luar"] += v;
  }
  const kol = Object.keys(jml).sort((a, b) => jml[b] - jml[a]);
  const porsi = Object.values(sek).map((y) => ({ ...y, pct: (y.luar / (y.luar + y.dalam)) * 100 })).sort((a, b) => b.pct - a.pct);
  const luar = porsi.reduce((a, y) => a + y.luar, 0), semua = luar + porsi.reduce((a, y) => a + y.dalam, 0);
  return { top: baris.toSorted((a, b) => b.total - a.total).slice(0, nTop), kol, jml, porsi, luar, semua };
}

export async function gambarDana(el, baris, namaSektor) {
  for (const href of ["/analisis.css", "/analisis/kartu.css"]) if (!document.querySelector(`link[href="${href}"]`)) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href }));
  const [{ esc }, { batangHtml, pasangBar }, K, { grafikHtml }] = await Promise.all([import("/inti/umum.js"), import("/analisis.js"), import("/info_kerangka.js"), import("/inti/analisis_grafik.js")]);
  await K.muatTeks("riset");
  const gambar = async () => {
    const { tt, num } = K, r = olahHibah(baris), maks = r.kol[0], min = r.kol.at(-1), atas = r.porsi[0];
    const judul1 = tt("hb.panas.judul", { n: num(r.top[0].total), nama: r.top[0].nama, a: namaSektor(maks), x: num(r.jml[maks]), b: namaSektor(min), y: num(r.jml[min]) });
    const judul2 = tt("hb.porsi.judul", { p: num((r.luar / r.semua) * 100), s: namaSektor(atas.s), ps: num(atas.pct) });
    const panas = await grafikHtml("panas", { baris: r.top.flatMap((x) => r.kol.map((k) => ({ label: x.nama, kolom: namaSektor(k), v: x.per_sektor[k] || 0 }))) }, { lebar: el.clientWidth || 640, judul: judul1, satuan: tt("hb.satuan") });
    const panasHtml = () => panas;
    el.innerHTML = `<figure><figcaption><b>${esc(judul1)}</b></figcaption>${panasHtml()}<p class="jm-bantu">${esc(tt("hb.panas.ket"))}</p></figure>
      <figure><figcaption><b>${esc(judul2)}</b></figcaption><p class="an-legenda"><span><svg width="12" height="12" aria-hidden="true"><rect class="an-s2" width="12" height="12" rx="3"/></svg> ${esc(tt("hb.luar"))}</span> <span><svg width="12" height="12" aria-hidden="true"><rect class="an-s1" width="12" height="12" rx="3"/></svg> ${esc(tt("hb.dalam"))}</span></p>${batangHtml(r.porsi.map((y) => ({ id: y.s, label: namaSektor(y.s), bagian: [{ nilai: y.pct, kelas: "jm-an-c2" }, { nilai: 100 - y.pct, kelas: "jm-an-c1" }], teks: tt("hb.porsi.teks", { p: num(y.pct), l: num(y.luar), n: num(y.luar + y.dalam) }) })), { label: judul2, maks: 100, sumbu: 100 })}<p class="jm-bantu">${esc(tt("hb.porsi.ket"))}</p></figure>`;
    pasangBar(el);
  };
  await gambar();
  K.saatBahasa(gambar);
}
