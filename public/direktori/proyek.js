/* /direktori, modul "proyek": view Proyek dan lembar proyek.
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, GL, IKL, IKP, IK_GEDUNG, LUAR, SEKTOR, ambilData, angka, bagB, barisB, bukaSheet, cariKotak, cocokGL, dlist, esc, fmt1, gulirKe, hampa, ikon, isiNanti, kapital, kodeSektor, muatMapLib, nanti, navHal, pasangHal, pilMini, pilSektor, rv, segHtml, selectIsi, setSeg, sumberList, t, urlOk} = INTI;
  /* ---- tab Proyek (K17): daftar + peta dari potret/proyek; presisi lokasi dan sumber ditampilkan jujur ---- */
  const PRJ = {q: "", sub: "daftar", hal: 1, status: "", prov: ""}, PRJPER = 20;
  const stProy = x => String(dlist(x.status)[0]?.nilai || ""), kapProy = x => { const k = dlist(x.kapasitas)[0]; return k && Number.isFinite(+k.nilai) ? `${fmt1(+k.nilai)} ${k.satuan || "MW"}` : ""; };
  const pihakP = (x, j) => dlist(x.pihak?.[j]).map(p => p?.nilai).filter(Boolean);
  const mapsUrl = x => Number.isFinite(x.lokasi?.lat) && Number.isFinite(x.lokasi?.lng) ? `https://www.google.com/maps/search/?api=1&query=${x.lokasi.lat},${x.lokasi.lng}` : "";
  const IK_MAPS = '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>';
  const mapsBtn = x => { const u = mapsUrl(x); return u ? `<a class="ak-ib ak-maps" href="${esc(u)}" ${LUAR} title="Buka di Google Maps" aria-label="Buka ${esc(x.nama)} di Google Maps">${ikon(IK_MAPS, "currentColor")}</a>` : ""; };
  const lokProy = x => [x.lokasi?.kabupaten_kota, x.lokasi?.provinsi].filter(Boolean).join(", ");
  const kartuProyek = (x, i) => `<article class="ak-pjk ak-pr" role="button" tabindex="0" data-pr="${i}" aria-label="Buka ${esc(x.nama)}"><div class="ak-pil">${pilSektor(x.teknologi)}${stProy(x) ? `<span class="ak-izin">${esc(kapital(stProy(x)))}</span>` : ""}${kapProy(x) ? pilMini(IKP.data, kapProy(x)) : ""}</div><h3>${esc(x.nama)}</h3><p class="ak-lper">${esc(lokProy(x) || "Lokasi belum diketahui")}${x.lokasi?.presisi === "provinsi" ? " (titik pusat provinsi)" : ""}</p><div class="ak-pil">${pihakP(x, "pemilik").slice(0, 2).map(n => pilMini(IK_GEDUNG, n)).join("")}${mapsBtn(x)}</div></article>`;
  function saringProyek() { const q = PRJ.q.toLowerCase(); INTI.prHasil = INTI.prArr.filter(x => (!q || x._cari.includes(q)) && (!PRJ.status || stProy(x) === PRJ.status) && (!PRJ.prov || x.lokasi?.provinsi === PRJ.prov) && (!GL.set.size || cocokGL(x.sektor))); }
  function gambarProyek(gulir) {
    saringProyek(); const n = INTI.prHasil.length, a = (PRJ.hal - 1) * PRJPER, mw = INTI.prHasil.reduce((s, x) => s + (+dlist(x.kapasitas)[0]?.nilai || 0), 0);
    $("akPrJ").innerHTML = `<b>${angka(n)}</b> proyek${mw ? `, kapasitas tercatat <b>${angka(Math.round(mw))}</b> MW (MW dan MWp, nilai pertama per proyek)` : ""}`;
    $("akPrL").innerHTML = n ? `<div class="ak-pjg">${INTI.prHasil.slice(a, a + PRJPER).map((x, j) => kartuProyek(x, a + j)).join("")}</div>` : hampa("proyek");
    $("akPrH").innerHTML = navHal(PRJ.hal, n, PRJPER, "proyek");
    if (PT_PR.map) nanti(petaProyekSegar);
    if (gulir) gulirKe("akPrJ");
  }
  const PT_PR = {map: null, siap: false};
  function geoProyek() { return {type: "FeatureCollection", features: INTI.prHasil.filter(x => Number.isFinite(x.lokasi?.lat) && Number.isFinite(x.lokasi?.lng)).map(x => ({type: "Feature", properties: {i: INTI.prArr.indexOf(x)}, geometry: {type: "Point", coordinates: [x.lokasi.lng, x.lokasi.lat]}}))}; }
  function petaProyekSegar() { const m = PT_PR.map; if (!m || !PT_PR.siap) return; m.getSource("prj")?.setData(geoProyek()); $("akPrN").textContent = t("dir.peta.ditempatkan", {n: angka(geoProyek().features.length), m: angka(INTI.prHasil.length)}).replace("lembaga", "proyek"); }
  async function bangunPetaProyek() {
    if (PT_PR.map) { PT_PR.map.resize(); petaProyekSegar(); return; }
    try { await muatMapLib(); } catch (e) { $("akPrMap").innerHTML = '<p class="ak-khampa">Peta tidak bisa dimuat.</p>'; return; }
    const gelap = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    let g0 = gelap(); const m = PT_PR.map = new maplibregl.Map({container: "akPrMap", style: "https://tiles.openfreemap.org/styles/" + (g0 ? "dark" : "positron"), bounds: [[94, -11.5], [141.5, 6.5]], minZoom: 2, maxZoom: 16, dragRotate: false, pitchWithRotate: false, attributionControl: {compact: true}});
    m.addControl(new maplibregl.NavigationControl({showCompass: false}), "bottom-right");
    const lapis = () => { m.addSource("prj", {type: "geojson", data: geoProyek(), cluster: true, clusterRadius: 38, clusterMaxZoom: 9});
      m.addLayer({id: "prj-k", type: "circle", source: "prj", filter: ["has", "point_count"], paint: {"circle-color": rv("var(--data2)"), "circle-radius": ["step", ["get", "point_count"], 14, 10, 18, 40, 26], "circle-stroke-color": rv("var(--on-brand)"), "circle-stroke-width": 2}});
      m.addLayer({id: "prj-kn", type: "symbol", source: "prj", filter: ["has", "point_count"], layout: {"text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 12}, paint: {"text-color": rv("var(--on-brand)")}});
      m.addLayer({id: "prj-t", type: "circle", source: "prj", filter: ["!", ["has", "point_count"]], paint: {"circle-color": rv("var(--accent-isi)"), "circle-radius": 7, "circle-stroke-color": rv("var(--on-brand)"), "circle-stroke-width": 2}}); };
    m.on("load", () => { lapis(); PT_PR.siap = true; petaProyekSegar();
      m.on("click", "prj-k", e => { const f = m.queryRenderedFeatures(e.point, {layers: ["prj-k"]})[0]; m.getSource("prj").getClusterExpansionZoom(f.properties.cluster_id).then(z => m.easeTo({center: f.geometry.coordinates, zoom: z + .5})).catch(() => {}); });
      m.on("click", "prj-t", e => { const x = INTI.prArr[e.features[0].properties.i]; if (x) sheetProyek(x); });
      for (const l of ["prj-k", "prj-t"]) { m.on("mouseenter", l, () => { m.getCanvas().style.cursor = "pointer"; }); m.on("mouseleave", l, () => { m.getCanvas().style.cursor = ""; }); } });
    m.on("style.load", () => { if (PT_PR.siap) { lapis(); petaProyekSegar(); } });
    const ganti = () => { const g = gelap(); if (g === g0 || !PT_PR.siap) return; g0 = g; m.setStyle("https://tiles.openfreemap.org/styles/" + (g ? "dark" : "positron"), {diff: false}); };
    new MutationObserver(ganti).observe(document.documentElement, {attributes: true, attributeFilter: ["data-theme"]}); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", ganti);
    new ResizeObserver(() => m.resize()).observe($("akPrMap"));
  }
  const tglProy = a => dlist(a).map(v => `${esc(String(v.nilai))}${v.catatan ? ` <small class="ak-lper">${esc(v.catatan)}</small>` : ""}`).join(", ");
  function sheetProyek(x) {
    const mu = mapsUrl(x), srcs = [...dlist(x.sumber).map(s => s?.url), x.lokasi?.sumber?.url];
    const kepala = `<div class="ak-dkepala"><div class="ak-dk-atas"><div class="ak-nama"><h2 id="akSJudul">${esc(x.nama)}</h2><p>${esc(lokProy(x))}</p><div class="ak-pil">${pilSektor(x.teknologi)}${stProy(x) ? `<span class="ak-izin">${esc(kapital(stProy(x)))}</span>` : ""}${kapProy(x) ? pilMini(IKP.data, kapProy(x)) : ""}</div></div><div class="ak-pojok">${mu ? `<a class="ak-ib" href="${esc(mu)}" ${LUAR} title="Buka di Google Maps" aria-label="Buka di Google Maps">${ikon(IK_MAPS, "currentColor")}</a>` : ""}</div></div></div>`;
    bukaSheet("proyek", kepala, () => {
      const org = n => { const id = (dlist(x.pihak?.pemilik).concat(dlist(x.pihak?.epc), dlist(x.pihak?.pembeli)).find(p => p?.nilai === n) || {}).organisasi_id, y = id && INTI.lbMap.get(id); return y ? `<button type="button" class="ak-pk" data-lb="${esc(id)}">${esc(n)}</button>` : esc(n); };
      const baris = (j, l) => { const a = pihakP(x, j); return a.length ? barisB(l, a.map(n => `<b>${org(n)}</b>`).join(", ")) : ""; };
      const rows = [barisB("Teknologi", `<b>${esc((SEKTOR[x.teknologi] || [x.teknologi])[0])}</b>`), dlist(x.kapasitas).length ? barisB("Kapasitas", dlist(x.kapasitas).map(k => `<b>${esc(fmt1(+k.nilai))} ${esc(k.satuan || "")}</b>${k.catatan ? ` <small class="ak-lper">${esc(k.catatan)}</small>` : ""}`).join("; ")) : "",
        dlist(x.status).length ? barisB("Status", dlist(x.status).map(v => `<b>${esc(kapital(v.nilai))}</b>`).join(", ")) : "", dlist(x.cod_target).length ? barisB("Target COD", `<b>${tglProy(x.cod_target)}</b>`) : "", dlist(x.cod_aktual).length ? barisB("COD aktual", `<b>${tglProy(x.cod_aktual)}</b>`) : "",
        dlist(x.nilai_investasi).length ? barisB("Nilai investasi", dlist(x.nilai_investasi).map(v => `<b>${esc(String(v.nilai))} ${esc(v.satuan || v.mata_uang || "")}</b>`).join("; ")) : "", x.harga_ppa?.nilai ? barisB("Harga jual listrik (PPA)", `<b>${esc(fmt1(+x.harga_ppa.nilai))} ${esc(x.harga_ppa.satuan)}</b>${x.harga_ppa.catatan ? ` <small class="ak-lper">${esc(x.harga_ppa.catatan)}</small>` : ""}`, urlOk(x.sumber_isian?.harga_ppa)) : "", baris("pemilik", "Pemilik"), baris("epc", "EPC"), baris("pembeli", "Pembeli listrik"),
        barisB("Lokasi", `<b>${esc(lokProy(x) || "-")}</b>${x.lokasi?.presisi ? ` <small class="ak-lper">presisi: ${esc(x.lokasi.presisi)}${x.lokasi?.sumber?.catatan ? "; " + esc(x.lokasi.sumber.catatan) : ""}</small>` : ""}`, urlOk(x.lokasi?.sumber?.url))].filter(Boolean).join("");
      const ang = [dlist(x.skema_kerjasama).length && barisB("Skema kerja sama", dlist(x.skema_kerjasama).map(v => `<b>${esc(v.nilai ?? v)}</b>`).join(", ")), dlist(x.pemberi_dana).length && barisB("Pemberi dana", dlist(x.pemberi_dana).map(v => `<b>${esc(v.nilai ?? v)}</b>`).join(", ")), dlist(x.financial_close).length && barisB("Financial close", `<b>${tglProy(x.financial_close)}</b>`), dlist(x.tanggal_ppa).length && barisB("Tanggal PPA", `<b>${tglProy(x.tanggal_ppa)}</b>`)].filter(Boolean).join("");
      return bagB("Ringkasan proyek", `<div class="ak-bgrup">${rows}</div>`) + (ang ? bagB("Data anggota METI", `<div class="ak-bgrup">${ang}</div>`) : "") + (dlist(x.konflik).length || dlist(x.catatan).length ? bagB("Catatan pengurus", `<ul class="ak-lsumber">${[...dlist(x.catatan), ...dlist(x.konflik)].map(v => `<li>${esc(typeof v === "string" ? v : JSON.stringify(v))}</li>`).join("")}</ul>`) : "")
        + '<div id="akPrReg"></div>' + bagB("Sumber", sumberList(srcs)); });
    $("akSheet").dataset.k = ""; const tk = INTI.tokenS;
    if (dlist(x.regulasi_ids).length) ambilData("regulasi").then(r => { const a = dlist(x.regulasi_ids).map(id => dlist(r?.baris).find(q => q.id === id)).filter(Boolean); if (a.length) isiNanti(() => tk === INTI.tokenS, "akPrReg", bagB("Regulasi terkait", `<ul class="ak-lsumber">${a.slice(0, 12).map(q => `<li><b>${esc(q.judul)}</b> <small class="ak-lper">${esc(String(q.jenis || "").toUpperCase())} ${esc(q.nomor || "")}/${esc(q.tahun || "")}</small></li>`).join("")}</ul>`)); });
  }
  function bangunProyekBaru(p, d) {
    INTI.prArr = dlist(d).filter(x => x && x.id && x.nama).map(x => Object.assign(x, {sektor: kodeSektor([x.teknologi]), _cari: [x.nama, x.teknologi, lokProy(x), ...pihakP(x, "pemilik"), ...pihakP(x, "epc")].filter(Boolean).join(" ").toLowerCase()}));
    const nS = {}, nP = {}; INTI.prArr.forEach(x => { const s = stProy(x); if (s) nS[s] = (nS[s] || 0) + 1; const v = x.lokasi?.provinsi; if (v) nP[v] = (nP[v] || 0) + 1; });
    Object.assign(PRJ, {q: "", sub: "daftar", hal: 1, status: "", prov: ""});
    p.innerHTML = `<div class="ak-saring"><div class="ak-alat">${cariKotak("akPrQ", "Cari proyek, teknologi, lokasi, atau pemilik")}</div>
      <div class="ak-filgrid">${selectIsi("akPrSt", "Semua status", Object.entries(nS).sort((a, b) => b[1] - a[1]))}${selectIsi("akPrPv", "Semua provinsi", Object.entries(nP).sort((a, b) => b[1] - a[1]))}</div>
      ${segHtml("akPrSub", "Tampilan proyek", [["daftar", "Daftar", IKL.jenis], ["peta", "Peta", IK_MAPS]])}</div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akPrJ"></h2><div id="akPrL"></div><nav id="akPrH" class="ak-hal" aria-label="Halaman daftar proyek" aria-live="polite"></nav>
      <div id="akPrPeta" class="ak-prpeta" hidden><div id="akPrMap" class="ak-map" role="application" aria-label="Peta proyek"></div><p class="ak-ptn" id="akPrN" role="status" aria-live="polite"></p></div></div>`;
    let tt = 0; $("akPrQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => { PRJ.q = e.target.value.trim(); PRJ.hal = 1; gambarProyek(false); }, 120); });
    $("akPrSt").addEventListener("change", e => { PRJ.status = e.target.value; PRJ.hal = 1; nanti(() => gambarProyek(false)); });
    $("akPrPv").addEventListener("change", e => { PRJ.prov = e.target.value; PRJ.hal = 1; nanti(() => gambarProyek(false)); });
    $("akPrSub").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b) return; PRJ.sub = b.dataset.v; setSeg("akPrSub", PRJ.sub); const pt = PRJ.sub === "peta"; $("akPrL").hidden = pt; $("akPrH").hidden = pt; $("akPrPeta").hidden = !pt; if (pt) nanti(bangunPetaProyek); });
    pasangHal("akPrH", h => { PRJ.hal = h; gambarProyek(true); });
    const buka1 = e => { const c = e.target.closest("[data-pr]"); if (c && !e.target.closest("a") && INTI.prHasil[+c.dataset.pr]) sheetProyek(INTI.prHasil[+c.dataset.pr]); };
    $("akPrL").addEventListener("click", buka1); $("akPrL").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset.pr != null) { e.preventDefault(); buka1(e); } });
    gambarProyek(false);
  }
  return {bangunProyekBaru, sheetProyek};
}
