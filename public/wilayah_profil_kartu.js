/* Kartu profil provinsi yang dipisah dari wilayah_profil.js: organisasi, peta proyek, emisi, perbandingan.
   Pemakaian: const K = kartu(H); H = pembantu milik wilayah_profil.js (seksi, sumberDari, namaBersih, peringkat, UKUR, fmt, satuan, kos, juta, hlHtml, aksiHtml).
   Teks selalu dari t(); tidak ada rumus baru (hanya pengelompokan dan format). */
import { navLokal, pasangLokal } from "/inti/paginasi.js";
import { esc, ikon } from "/inti/umum.js";
import { t } from "/i18n.js";
import { num } from "/analisis.js";
import { namaBaku } from "/inti/nama_baku.js";
import { logoOrg } from "/inti/logo_org.js";
import { pilTek, pilStatus } from "/inti/ikon_tek.js";
import { muatMapLibre } from "/inti/maplibre.js";
import { rapikanPeta, geoProvinsi } from "/inti/peta_indonesia.js";
import { tautProyek, tautProvinsi } from "/inti/tautan.js";

const S = (d, u = 18) => `<svg class="jm-ik" width="${u}" height="${u}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const TEK_ADA = new Set(["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "nuklir", "penyimpanan"]);
const awalan = (s) => String(s).replace(/^(PT|CV|Pemerintah|Dinas|Universitas|Koperasi)\s+/i, "");

/* ============ organisasi ============ */
const IKON_JENIS = { "perguruan-tinggi": "wisuda", ormawa: "wisuda", "think-tank": "analisis", bumn: "gedung", bumd: "gedung", swasta: "gedung", internasional: "asean", "kementerian-lembaga": "regulasi", pemda: "wilayah", asosiasi: "rantai", koperasi: "daftar", keuangan: "analisis", donor: "orang", "lsm-yayasan": "orang" };
const kotaKunci = (k) => String(k).replace(/^(kota|kabupaten|kab\.?)\s+/i, "").trim().toLowerCase();
/** { kunci -> {nama, n} } urut jumlah turun; nama = bentuk terpanjang (berawalan Kota/Kabupaten) */
export function kelompokKota(orgs) {
  const m = new Map();
  for (const o of orgs) {
    if (!o.kota) continue;
    const k = kotaKunci(o.kota), g = m.get(k) || { kunci: k, nama: o.kota, n: 0 };
    if (o.kota.length > g.nama.length) g.nama = o.kota;
    g.n++; m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.n - a.n || a.nama.localeCompare(b.nama, "id"));
}

export function kartu(H) {
  const { seksi, sumberDari, namaBersih, peringkat, UKUR, fmt, satuan, kos, juta, hlHtml, aksiHtml } = H;

  function organisasi(p) {
    /* organisasi yang beroperasi (pemilik proyek bernama) di provinsi, selain yang berkantor di sini */
    const op = new Map();
    for (const x of p.proyek) if (x.peng?.id && !x.peng.generik) { const g = op.get(x.peng.id) || { id: x.peng.id, nama: x.peng.nama, n: 0, mw: 0 }; g.n++; g.mw += x.mw || 0; op.set(x.peng.id, g); }
    const ops = [...op.values()].filter((g) => !p.organisasi.some((o) => o.id === g.id)).sort((a, b) => b.mw - a.mw || b.n - a.n);
    if (!p.organisasi.length && !ops.length) return "";
    const kat = new Set(p.organisasi.map((o) => o.kategori).filter(Boolean)).size, kel = kelompokKota(p.organisasi);
    const logoHtml = (lg, nama) => `<span class="jm-wp-lg"><span class="jm-wp-org-i" aria-hidden="true">${esc(awalan(nama).slice(0, 2).toUpperCase())}</span>${lg ? `<img src="${esc(lg)}" alt="" loading="lazy" decoding="async" data-galat="hapus">` : ""}</span>`;
    const kartuOrg = p.organisasi.map((o) => {
      const lg = o.logo || logoOrg(o.id, o.nama).find((u) => !u.includes("/logo/org/")), nama = namaBaku(o.nama).nama;
      const jenis = o.kategori ? `<span class="jm-pil jm-wp-jenis">${ikon(IKON_JENIS[o.kode] || "gedung", 14)}<span>${esc(o.kategori)}</span></span>` : "";
      const kota = o.kota ? `<span class="jm-wp-kota">${ikon("lokasi", 14)}<span>${esc(o.kota)}</span></span>` : "";
      return `<li data-kota="${esc(o.kota ? kotaKunci(o.kota) : "")}"><a class="jm-wp-org" href="/direktori?tampil=lembaga&amp;id=${encodeURIComponent(o.id)}" title="${esc(nama)}">${logoHtml(lg, nama)}<span class="jm-wp-ob"><b>${esc(nama)}</b>${jenis}${kota}</span></a></li>`;
    }).join("");
    const kartuOp = ops.map((g) => { const nama = namaBaku(g.nama).nama, lg = logoOrg(g.id, g.nama).find((u) => !u.includes("/logo/org/"));
      return `<li data-kota="__op"><a class="jm-wp-org" href="/o/${encodeURIComponent(g.id)}" title="${esc(nama)}">${logoHtml(lg, nama)}<span class="jm-wp-ob"><b>${esc(nama)}</b><span class="jm-pil jm-pil-ok jm-wp-jenis">${ikon("proyek", 14)}<span>${esc(t("wo.operasi"))}</span></span><span class="jm-wp-kota">${ikon("lokasi", 14)}<span>${esc(t("wo.operasi_isi", { n: num(g.n), mw: num(g.mw, 0) }))}</span></span></span></a></li>`; }).join("");
    const seg = (k, teks, n, on) => `<button type="button" class="jm-wp-sg${on ? " on" : ""}" data-kota="${esc(k)}" aria-pressed="${on}"><span>${esc(teks)}</span><b>${num(n)}</b></button>`;
    const total = p.organisasi.length + ops.length;
    const saring = kel.length > 1 || ops.length ? `<div class="jm-wp-seg" role="group" aria-label="${esc(t("wo.kota_label"))}">${seg("", t("wo.kota_semua"), total, true)}${kel.slice(0, 6).map((k) => seg(k.kunci, k.nama, k.n, false)).join("")}${ops.length ? seg("__op", t("wo.operasi"), ops.length, false) : ""}</div>` : "";
    return seksi({ id: "organisasi", ikon: "direktori", topik: t("wp.ey.org"), judulHtml: hlHtml("wp.j.org", num(total), { nama: p.nama, kat: num(kat) }), aksiHtml: aksiHtml() + sumberDari({ sumber: t("wl.sumber_org"), tanggal: "" }), isiHtml: `${saring}<ul class="jm-wp-orgs">${kartuOrg}${kartuOp}</ul>`, kakiHtml: `<p>${esc(t("wo.cat"))}</p>` });
  }

  /* ============ peta proyek ============ */
  const warnaCss = (kelas) => { const e = document.createElement("span"); e.className = kelas; e.style.color = "var(--tk)"; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
  const kelasTek = (k) => "jm-tek-" + (TEK_ADA.has(k) ? k : "lain");
  const TOMBOL = [["in", S('<path d="M12 5v14M5 12h14"/>'), "wp.pt.in"], ["out", S('<path d="M5 12h14"/>'), "wp.pt.out"], ["reset", S('<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/>'), "wp.pt.reset"], ["penuh", S('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), "wp.pt.penuh"]];
  function petaSeksi(p) {
    if (!p.proyek.length) return "";
    const tepat = p.proyek.filter((x) => x.lat != null && x.presisi !== "provinsi").length, per = new Map();
    for (const x of p.proyek) per.set(x.teknologi, (per.get(x.teknologi) || 0) + 1);
    const leg = `<div class="jm-wp-lg-peta"><div class="jm-wp-lg-b"><b>${esc(t("wp.pt.leg_tek"))}</b>${[...per].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span class="jm-wp-pilgrup">${pilTek(k)} <b>${num(n)}</b></span>`).join("")}</div>
      ${p.proyek.length > 3 ? `<div class="jm-wp-lg-b"><b>${esc(t("wp.pt.leg_ukuran"))}</b><span class="jm-wp-uk">${[10, 100, 1000].map((mw, i) => `<span class="jm-wp-uk-i"><i class="jm-wp-uk-${i + 1}"></i>${num(mw)}</span>`).join("")}<small>MW</small></span></div>` : ""}
      <div class="jm-wp-lg-b"><span class="jm-wp-ti"><i class="jm-wp-ti-p"></i>${esc(t("wp.pt.leg_tepat"))}</span><span class="jm-wp-ti"><i class="jm-wp-ti-u"></i>${esc(t("wp.pt.leg_pudar"))}</span></div></div>`;
    const kontrol = `<div class="jm-wp-pk">${TOMBOL.map(([a, svg, k]) => `<button type="button" class="jm-wp-pkb" data-pk="${a}" title="${esc(t(k))}" aria-label="${esc(t(k))}">${svg}</button>`).join("")}</div>`;
    return seksi({ id: "wp-lokasi", ikon: "peta", topik: t("wp.ey.peta"), judulHtml: hlHtml("wp.j.peta", num(p.proyek.length), { nama: p.nama, tepat: num(tepat) }), aksiHtml: aksiHtml({ csv: false }) + sumberDari({ sumber: t("wl.sumber_proyek"), tanggal: "" }), isiHtml: `<div class="jm-wp-pw" id="wp-pw"><div class="jm-wp-peta" id="wp-peta" role="region" aria-label="${esc(t("wp.peta_label"))}"></div>${kontrol}<aside class="jm-wp-pl" id="wp-pl" aria-label="${esc(t("wp.pt.daftar"))}"><h3>${esc(t("wp.pt.daftar"))} <b>${num(p.proyek.length)}</b></h3><ul>${p.proyek.toSorted((a, b) => (b.mw ?? -1) - (a.mw ?? -1)).slice(0, 12).map((x) => `<li data-id="${esc(x.id)}" tabindex="0">${pilTek(x.teknologi)}<a href="/p/${encodeURIComponent(x.id)}">${esc(namaBersih(x))}</a><small>${x.mw != null ? esc(num(x.mw, 1) + " " + (x.satuan || "MW")) : "-"}</small></li>`).join("")}</ul></aside></div>${leg}`, kakiHtml: `<p class="jm-bantu">${esc(t("wp.peta_cat", { tepat: num(tepat), n: num(p.proyek.length) }))}</p>` });
  }
  const popHtml = (x) => {
    const nm = esc(namaBersih(x)), peng = x.peng && x.peng.id && !x.peng.generik ? `<a href="/o/${encodeURIComponent(x.peng.id)}">${esc(x.peng.nama)}</a>` : x.peng ? esc(x.peng.nama) : "";
    return `<div class="jm-wp-pop">${x.foto ? `<img src="${esc(x.foto)}" alt="" loading="lazy" data-galat="hapus">` : ""}<b><a href="/p/${encodeURIComponent(x.id)}">${nm}</a></b><div class="jm-wp-pop-b">${pilTek(x.teknologi)}${pilStatus(x.status || "tidak-diketahui")}</div><div class="jm-wp-pop-m">${x.mw != null ? `<span>${esc(num(x.mw, 1))} ${esc(x.satuan || "MW")}</span>` : ""}${peng ? `<span>${esc(t("wp.pt.pemilik"))}: ${peng}</span>` : ""}</div><a class="jm-wp-pop-l" href="/p/${encodeURIComponent(x.id)}">${esc(t("wp.pt.buka"))}</a></div>`;
  };
  const gelap = () => (document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
  const warna = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  async function bukaPeta(p) {
    const el = document.getElementById("wp-peta"), pw = document.getElementById("wp-pw"); if (!el) return;
    try {
      const [g] = await Promise.all([geoProvinsi(), muatMapLibre()]);
      const f = g?.features.find((x) => String(x.properties.kode) === p.kode); if (!f) throw new Error("geo");
      const b = new maplibregl.LngLatBounds(), polis = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
      for (const poli of polis) for (const [x, y] of poli[0]) b.extend([x, y]);
      const peta = new maplibregl.Map({ container: el, style: "https://tiles.openfreemap.org/styles/" + (gelap() ? "dark" : "positron"), bounds: b, fitBoundsOptions: { padding: 32 }, minZoom: 2, maxZoom: 14, dragRotate: false, pitchWithRotate: false, scrollZoom: false, cooperativeGestures: true, attributionControl: { compact: true } });
      const reset = () => peta.fitBounds(b, { padding: 32, duration: 400 });
      new ResizeObserver(() => peta.resize()).observe(el); // wadah baru berlebar penuh setelah tata letak selesai
      peta.on("load", () => { peta.resize(); peta.fitBounds(b, { padding: 40, duration: 0 }); });
      pw.addEventListener("click", (e) => {
        const a = e.target.closest("[data-pk]")?.dataset.pk; if (!a) return;
        if (a === "in") peta.zoomIn(); else if (a === "out") peta.zoomOut(); else if (a === "reset") reset();
        else if (document.fullscreenElement) document.exitFullscreen(); else pw.requestFullscreen?.();
      });
      document.addEventListener("fullscreenchange", () => setTimeout(() => peta.resize(), 80));
      peta.on("style.load", () => {
        const idLabel = rapikanPeta(peta); // titik di bawah lapisan label supaya nama kota tidak tertimpa
        const luar = [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]];
        for (const poli of polis) luar.push(poli[0]);
        peta.addSource("luar", { type: "geojson", data: { type: "Feature", geometry: { type: "Polygon", coordinates: luar } } });
        peta.addSource("prov", { type: "geojson", data: f });
        peta.addSource("provSemua", { type: "geojson", data: g });
        peta.addLayer({ id: "luar", type: "fill", source: "luar", paint: { "fill-color": warna("--paper"), "fill-opacity": 0.78 } }, idLabel);
        peta.addLayer({ id: "prov-lain", type: "line", source: "provSemua", paint: { "line-color": warna("--ink2"), "line-opacity": 0.3, "line-width": 0.6 } }, idLabel);
        peta.addLayer({ id: "prov", type: "line", source: "prov", paint: { "line-color": warna("--accent-isi"), "line-width": 2 } }, idLabel);
        const byId = new Map(p.proyek.map((x) => [x.id, x])), cache = {};
        const w = (k) => (cache[k] ||= warnaCss(kelasTek(k)));
        const titik = p.proyek.filter((x) => x.lat != null).sort((a, z) => (z.mw || 0) - (a.mw || 0)).map((x) => ({ type: "Feature", geometry: { type: "Point", coordinates: [x.lng, x.lat] }, properties: { id: x.id, nm: namaBersih(x), mw: x.mw || 0, tepat: x.presisi === "provinsi" ? 0 : 1, w: w(x.teknologi) } }));
        peta.addSource("titik", { type: "geojson", data: { type: "FeatureCollection", features: titik } });
        const jari = ["interpolate", ["linear"], ["sqrt", ["get", "mw"]], 0, 9, 10, 12, 30, 17];
        peta.addLayer({ id: "titik-pudar", type: "circle", source: "titik", filter: ["==", ["get", "tepat"], 0], paint: { "circle-color": ["get", "w"], "circle-opacity": 0.18, "circle-radius": jari, "circle-stroke-color": ["get", "w"], "circle-stroke-opacity": 0.8, "circle-stroke-width": 1.5 } }, idLabel);
        peta.addLayer({ id: "titik", type: "circle", source: "titik", filter: ["==", ["get", "tepat"], 1], paint: { "circle-color": ["get", "w"], "circle-opacity": 0.92, "circle-radius": jari, "circle-stroke-color": warna("--card"), "circle-stroke-width": 1.5 } }, idLabel);
        peta.addLayer({ id: "titik-nama", type: "symbol", source: "titik", layout: { "text-field": ["get", "nm"], "text-size": 12, "text-font": ["Noto Sans Regular"], "text-offset": [0, 1.3], "text-anchor": "top", "text-max-width": 9, "text-allow-overlap": false }, paint: { "text-color": warna("--head"), "text-halo-color": warna("--card"), "text-halo-width": 1.6 } });
        pw.querySelector("#wp-pl")?.addEventListener("click", (e) => { const li = e.target.closest("li[data-id]"); if (!li || e.target.closest("a")) return; const x = byId.get(li.dataset.id); if (x?.lat != null) peta.flyTo({ center: [x.lng, x.lat], zoom: Math.max(peta.getZoom(), 9) }); });
        const pop = new maplibregl.Popup({ closeButton: true, closeOnClick: true, maxWidth: "300px", offset: 12 });
        for (const ly of ["titik", "titik-pudar"]) {
          peta.on("click", ly, (e) => { const x = byId.get(e.features[0].properties.id); if (x) pop.setLngLat(e.features[0].geometry.coordinates).setHTML(popHtml(x)).addTo(peta); });
          peta.on("mouseenter", ly, () => { peta.getCanvas().style.cursor = "pointer"; });
          peta.on("mouseleave", ly, () => { peta.getCanvas().style.cursor = ""; });
        }
      });
    } catch (e) { console.warn("peta profil", e); el.innerHTML = `<p class="jm-kosong">${esc(t("wl.peta_gagal"))}</p>`; }
  }

  /* ============ emisi ============ */
  const BB = { coal: "batubara", gas: "gas", oil: "minyak", other_fossil: "fosil_lain", biomass: "biomassa" };
  const IKON_E = {
    batubara: S('<path d="M4 18l3-8 4 3 3-7 6 12z"/>', 20),
    gas: S('<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-2 1-3.5 2-5 1 1.5 2 2 2 2 0-2 0-5 2-8z"/>', 20),
    industri: S('<path d="M3 21V10l6 3V10l6 3V6h4v15zM7 17h2M12 17h2M17 17h2"/>', 20),
    tekstil: S('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M7 6.5c2 3 2 8 0 11M17 6.5c-2 3-2 8 0 11"/>', 20),
    minyak: S('<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/>', 20),
    lain: S('<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>', 20),
  };
  /** jenis tampilan dari nama dan bahan bakar utama (bahan bakar pertama di daftar Climate TRACE) */
  const jenisEmisi = (x) => {
    const n = String(x.nama || ""), bb = String(x.jenis || "").split(",")[0].trim();
    if (/cement|semen/i.test(n)) return "industri";
    if (/rayon|textile|tekstil|spinning|garment|garmen/i.test(n)) return "tekstil";
    return bb === "coal" ? "batubara" : bb === "gas" ? "gas" : bb === "oil" ? "minyak" : "lain";
  };
  const bahan = (x) => String(x.jenis || "").split(",").map((s) => s.trim()).filter(Boolean).map((s) => (BB[s] ? t("we.bb." + BB[s]) : s)).join(", ");
  const nmEmisi = (n) => namaBaku(String(n).replace(/\s+(power station|power plant|plant)$/i, "")).nama;
  /* donat: potongan berbentuk cincin (isi, bukan goresan) supaya sorotan hover dari tip_grafik tidak mengubah tebal */
  const titik = (r, a) => [(60 + r * Math.sin(a)).toFixed(2), (60 - r * Math.cos(a)).toFixed(2)];
  const cincin = (a0, a1) => {
    const R = 54, r = 34, besar = a1 - a0 > Math.PI ? 1 : 0, [x0, y0] = titik(R, a0), [x1, y1] = titik(R, a1), [x2, y2] = titik(r, a1), [x3, y3] = titik(r, a0);
    return `M${x0} ${y0}A${R} ${R} 0 ${besar} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${besar} 0 ${x3} ${y3}Z`;
  };
  const ubinE = (ik, label, nilai, sub, kls = "") => `<li class="jm-wp-eu ${kls}"><span class="jm-wp-eu-i">${ik}</span><span class="jm-wp-eu-t"><small>${esc(label)}</small><b>${nilai}</b><em>${sub}</em></span></li>`;
  const sat = (v, s) => `${esc(v)}<small> ${esc(s)}</small>`;
  function emisi(p, d) {
    const e = d?.emisi; if (!e?.pembangkit?.length) return "";
    const L = e.pembangkit.toSorted((a, b) => (b.emisi || 0) - (a.emisi || 0)), tot = L.reduce((x, y) => x + (y.emisi || 0), 0) || 1;
    const ada = new Map(p.proyek.map((x) => [namaBersih(x).toLowerCase(), x]));
    const grup = new Map();
    for (const x of L) { const j = jenisEmisi(x), g = grup.get(j) || { v: 0, n: 0 }; g.v += x.emisi || 0; g.n++; grup.set(j, g); }
    const jenis = [...grup].filter(([, g]) => g.v > 0).sort((a, b) => b[1].v - a[1].v);
    const mw = L.reduce((x, y) => x + (y.mw || 0), 0), top = L[0];
    const srcTh = `${e.sumber}, ${e.tahun}`;
    const ubin = ubinE(IKON_E.lain, t("we.total"), sat(juta(e.total_tco2e), "tCO2e"), esc(String(e.tahun)), "jm-wp-ej-total")
      + ubinE(IKON_E.industri, t("wp.em.u.pemb"), esc(num(L.length)), esc(t("wp.em.u.pemb.sub", { n: num(L.filter((x) => x.emisi > 0).length) })))
      + ubinE(IKON_E.batubara, t("wp.em.u.kap"), mw > 0 ? sat(num(mw, 0), "MW") : kos(t("wp.em.kosong.mw")), esc(t("wp.em.u.kap.sub")))
      + ubinE(IKON_E[jenisEmisi(top)], t("wp.em.u.top"), esc(nmEmisi(top.nama)), top.emisi > 0 ? esc(t("wp.em.u.top.sub", { p: num(((top.emisi || 0) / tot) * 100, 0) })) : "", "jm-wp-eu-nm");
    /* donat menurut jenis utama */
    let sudut = 0;
    const iris = jenis.map(([j, g]) => {
      const a0 = sudut, a1 = a0 + Math.min((g.v / tot) * 2 * Math.PI, 2 * Math.PI - 0.0001); sudut = a1;
      const tip = t("wp.em.tip.jenis", { jenis: t("we.j." + j), emisi: juta(g.v), p: num((g.v / tot) * 100, 0), n: num(g.n) });
      return `<path class="jm-wp-ej-${j}" d="${cincin(a0, a1)}" data-tip="${esc(tip)}" tabindex="0"/>`;
    }).join("");
    const donat = `<figure class="jm-wp-ed"><svg class="jm-gf jm-wp-ed-s" viewBox="0 0 120 120" role="img" aria-label="${esc(t("wp.em.donat"))}">${iris}<text x="60" y="58" text-anchor="middle" class="jm-wp-ed-n">${esc(juta(e.total_tco2e))}</text><text x="60" y="73" text-anchor="middle" class="jm-wp-ed-u">tCO2e</text></svg>`
      + `<figcaption><b>${esc(t("wp.em.donat"))}</b><ul>${jenis.map(([j, g]) => `<li class="jm-wp-ej-${j}"><i></i><span>${esc(t("we.j." + j))}</span><b>${esc(num((g.v / tot) * 100, 0))}%</b></li>`).join("")}</ul></figcaption></figure>`;
    /* batang horizontal interaktif per pembangkit */
    const mks = Math.max(...L.map((x) => x.emisi || 0), 1);
    const baris = L.map((x, i) => {
      const j = jenisEmisi(x), nm = nmEmisi(x.nama), pk = ada.get(nm.toLowerCase()), ok = x.emisi > 0, okMw = x.mw > 0;
      const tip = t("wp.em.tip", { nama: nm, bb: bahan(x) || t("we.j." + j), mw: okMw ? t("wp.em.tip.mw", { mw: num(x.mw, 0) }) : t("wp.em.tip.mw0"), emisi: ok ? t("wp.em.tip.e", { emisi: num(x.emisi, 0), p: num((x.emisi / tot) * 100, 1) }) : t("wp.em.tip.nol"), sumber: e.sumber, tahun: x.tahun || e.tahun });
      return `<li class="jm-wp-ej-${j}${ok ? "" : " jm-wp-eb-nol"}" data-tip="${esc(tip)}" tabindex="0"${i >= 10 ? " hidden" : ""}><span class="jm-wp-eb-no">${i + 1}</span>`
        + `<span class="jm-wp-eb-nm"><span class="jm-wp-eb-ik" title="${esc(t("we.j." + j))}">${IKON_E[j]}</span><span class="jm-wp-eb-tx"><b>${pk ? tautProyek(pk.id, nm) : esc(nm)}</b>${bahan(x) ? `<small>${esc(bahan(x))}</small>` : ""}</span></span>`
        + `<span class="jm-wp-eb-tr"><i${ok ? ` data-w="${((x.emisi / mks) * 100).toFixed(2)}"` : ""}></i></span>`
        + `<span class="jm-wp-eb-mw">${okMw ? `${esc(num(x.mw, 0))}<small> MW</small>` : kos(t("wp.em.kosong.mw"))}</span>`
        + `<b class="jm-wp-eb-n">${ok ? `${esc(juta(x.emisi))}<small> tCO2e</small>` : kos(t("wp.em.kosong.emisi"))}</b></li>`;
    }).join("");
    const kepala = `<div class="jm-wp-eb-kp" aria-hidden="true"><span>#</span><span>${esc(t("wp.col.nama"))}</span><span>${esc(t("wp.em.kol.emisi"))}</span><span>MW</span><span>tCO2e</span></div>`;
    const tombol = L.length > 10 ? navLokal({ total: L.length, per: 10, satuan: "jm.pag.u.pembangkit" }) : "";
    return seksi({ id: "emisi", ikon: "analisis", topik: t("wp.ey.emisi"), judulHtml: hlHtml("wp.j.emisi", t("wp.emisi.nilai", { n: juta(e.total_tco2e) }), { nama: p.nama, n: num(e.jumlah), tahun: e.tahun }), aksiHtml: aksiHtml() + sumberDari({ sumber: e.sumber, url: e.url, tahun: e.tahun, tanggal: e.tanggal }),
      isiHtml: `<div class="jm-wp-em"><ul class="jm-wp-eus" aria-label="${esc(t("we.ringkas"))}">${ubin}</ul>${donat}</div>${kepala}<ul class="jm-an-batang jm-wp-eb" aria-label="${esc(t("wp.emisi.grafik"))}">${baris}</ul>${tombol ? `<div class="jm-we-kaki">${tombol}</div>` : ""}`, kakiHtml: `<p>${esc(t("wp.cat.emisi"))}</p>` });
  }

  /* ============ perbandingan ============ */
  const IKON_UK = { ebt: ikon("tek-bio", 20), kap: ikon("tek-listrik", 20), rasio: S('<path d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3"/>', 20), desa: ikon("beranda", 20), pb: ikon("tek-panas", 20), proyek: ikon("lokasi", 20), penduduk: ikon("orang", 20), pdrbk: S('<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5v.01M17.5 14.5v.01"/>', 20) };
  const pilRank = (r, n) => `<span class="jm-pil ${r <= 10 ? "jm-pil-ok" : r <= 25 ? "jm-pil-warn" : ""} jm-wp-rk-p">${esc(t("wp.rank_ket", { r, n }))}</span>`;
  function nilaiHtml(k, v) {
    if (k === "pdrbk") return `<b>${esc(t("wb.pdrbk", { n: num(v, 1) }))}</b>`;
    const sat = satuan(k);
    return `<b>${esc(fmt(k, v))}</b>${sat ? `<small>${esc(sat)}</small>` : ""}`;
  }
  function banding(data, p) {
    const K = ["ebt", "kap", "rasio", "desa", "pb", "proyek", "penduduk", "pdrbk"], R = K.map((k) => [k, peringkat(data, p, k)]);
    if (!R.some(([, r]) => r.v != null)) return "";
    const utama = R[0][1];
    const j = utama.r ? hlHtml("wp.j.banding", t("wp.rank_ket", { r: utama.r, n: utama.n }), { nama: p.nama }) : hlHtml("wp.j.banding0", p.nama, {});
    const baris = R.map(([k, r]) => {
      const sendiri = r.top && r.top.b.kode === p.kode;
      const pos = (v) => (r.hi > r.lo ? ((v - r.lo) / (r.hi - r.lo)) * 100 : 50);
      const ket = r.v != null && r.lo != null ? t("wb.posisi", { n: r.n, lo: fmt(k, r.lo), med: fmt(k, r.med), hi: fmt(k, r.top.v) }) : "";
      const strip = r.v != null && r.lo != null ? `<span class="jm-wp-ds" role="img" aria-label="${esc(ket)}" title="${esc(ket)}"><i class="jm-wp-ds-g"></i><i class="jm-wp-ds-m" data-p="${pos(r.med).toFixed(1)}"></i><i class="jm-wp-ds-o" data-p="${pos(r.v).toFixed(1)}"></i></span>` : kos();
      const rank = r.r ? (sendiri ? `<span class="jm-pil jm-pil-ok jm-wp-rk-p">${ikon("bintang", 14)}<span>${esc(t("wb.tertinggi"))}</span></span>` : pilRank(r.r, r.n)) : kos();
      const tert = r.top ? (sendiri ? "" : `<span class="jm-wp-top">${tautProvinsi(r.top.b.kode, r.top.b.nama)}</span>`) : kos();
      return `<tr><td data-label="${esc(t("wp.col.ukuran"))}"><span class="jm-wp-uk-n"><span class="jm-wp-uk-ik">${IKON_UK[k]}</span>${esc(t("wp.uk." + k))}</span></td><td data-label="${esc(p.nama)}" class="jm-num" data-urut="${r.v ?? ""}">${r.v == null ? kos() : `<span class="jm-wp-v">${nilaiHtml(k, r.v)}</span>`}</td><td data-label="${esc(t("wp.col.rank"))}" data-urut="${r.r ?? ""}">${rank}</td><td data-label="${esc(t("wb.col.posisi"))}">${strip}</td><td data-label="${esc(t("wp.col.tertinggi"))}">${tert}</td></tr>`;
    }).join("");
    const tb = `<div class="jm-gulir"><table class="jm-tabel jm-wp-bd"><thead><tr><th>${esc(t("wp.col.ukuran"))}</th><th class="jm-num">${esc(p.nama)}</th><th>${esc(t("wp.col.rank"))}</th><th data-urut="tidak">${esc(t("wb.col.posisi"))}</th><th data-urut="tidak">${esc(t("wp.col.tertinggi"))}</th></tr></thead><tbody>${baris}</tbody></table></div>`;
    const urut = data.baris.filter((b) => UKUR.ebt.f(b) != null).sort((a, b) => UKUR.ebt.f(b) - UKUR.ebt.f(a)), i = urut.findIndex((b) => b.kode === p.kode);
    const lawan = (i < 0 ? urut.find((b) => b.kode !== p.kode) : urut[i - 1] || urut[i + 1])?.kode;
    const tautB = lawan ? `<p><a class="jm-tbl" href="/banding?m=prov&p=${encodeURIComponent(p.kode)},${encodeURIComponent(lawan)}">${ikon("analisis", 16)}<span>${esc(t("wpr.bandingkan"))}</span></a></p>` : "";
    return seksi({ id: "banding", ikon: "tabel", topik: t("wp.ey.banding"), judulHtml: j, aksiHtml: aksiHtml({ csv: true }), isiHtml: tb + tautB, kakiHtml: `<p class="jm-bantu">${esc(t("wb.cat"))}</p>` });
  }

  /* ============ interaksi (delegasi, sekali per profil) ============ */
  function pasang(akar) {
    const org = akar.querySelector(".jm-wp-orgs"), seg = akar.querySelector(".jm-wp-seg");
    if (org && seg) seg.addEventListener("click", (e) => {
      const b = e.target.closest("[data-kota]"); if (!b) return;
      for (const x of seg.children) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }
      for (const li of org.children) li.hidden = !!b.dataset.kota && li.dataset.kota !== b.dataset.kota;
    });
    pasangLokal(akar, () => akar.querySelectorAll(".jm-wp-eb>li"));
  }

  /* Kartu "Capaian RUED": target bauran 2025 dibanding realisasi pangsa kapasitas EBT; selalu Hipotesis (ukuran berbeda). Data: /data/rued_capaian.json. */
  function capaian(p, C) {
    const c = C?.baris.find((x) => x.kode === p.kode);
    if (!c) return "";
    const ST = { tercapai: "jm-pil-ok", "di-jalur": "jm-pil-warn", tertinggal: "jm-pil-bad" };
    const pil = c.status ? `<span class="jm-pil ${ST[c.status]}">${esc(t("wp.cap.st." + c.status))}</span>` : "";
    const hip = `<span class="jm-pil jm-pil-warn" title="${esc(t("wp.cap.hip_tip"))}">${esc(t("wp.cap.hip"))}</span>`;
    const fakta = [["wp.cap.target", c.target_2025_persen == null ? null : num(c.target_2025_persen, 1) + "%"], ["wp.cap.akhir", c.target_akhir ? t("wp.cap.akhir_isi", { p: num(c.target_akhir.persen, 1), th: c.target_akhir.tahun }) : null], ["wp.cap.real", c.realisasi_persen == null ? null : num(c.realisasi_persen, 1) + "%"], ["wp.cap.selisih", c.selisih_poin == null ? null : (c.selisih_poin > 0 ? "+" : "") + num(c.selisih_poin, 1) + " " + t("wp.cap.poin")]]
      .map(([k, v]) => `<div class="jm-wp-fk"><dt>${esc(t(k))}</dt><dd>${v == null ? `<span title="${esc(c.alasan_kosong || t("wp.cap.kosong"))}" tabindex="0">-</span>` : esc(v)}</dd></div>`).join("");
    const kol = c.target_2025_persen != null && c.realisasi_persen != null ? (() => { const m = Math.max(c.target_2025_persen, c.realisasi_persen, 1), h = (v) => Math.max(2, v / m * 90);
      return `<svg viewBox="0 0 200 130" class="jm-wp-cap-g" role="img" aria-label="${esc(t("wp.cap.grafik"))}"><line x1="10" x2="190" y1="105" y2="105" stroke="currentColor" opacity=".25"/><rect x="40" y="${105 - h(c.target_2025_persen)}" width="45" height="${h(c.target_2025_persen)}" rx="4" fill="var(--data5, #7a8aa0)"/><rect x="115" y="${105 - h(c.realisasi_persen)}" width="45" height="${h(c.realisasi_persen)}" rx="4" fill="var(--isi-data)"/><text x="62" y="${100 - h(c.target_2025_persen)}" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">${esc(num(c.target_2025_persen, 1))}</text><text x="137" y="${100 - h(c.realisasi_persen)}" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">${esc(num(c.realisasi_persen, 1))}</text><text x="62" y="122" text-anchor="middle" font-size="10" fill="currentColor">${esc(t("wp.cap.g_target"))}</text><text x="137" y="122" text-anchor="middle" font-size="10" fill="currentColor">${esc(t("wp.cap.g_real"))}</text></svg>`; })() : "";
    const tautan = [c.url_pdf && `<a href="${esc(c.url_pdf)}" target="_blank" rel="noopener noreferrer">${esc(t("wp.cap.perda", { perda: c.perda }))}</a>`, c.realisasi_sumber_url && `<a href="${esc(c.realisasi_sumber_url)}" target="_blank" rel="noopener noreferrer">${esc(t("wp.cap.stat"))}</a>`].filter(Boolean).join(" | ");
    const j = c.status ? t("wp.cap.j", { nama: p.nama, status: t("wp.cap.st." + c.status).toLocaleLowerCase(), r: num(c.rasio_persen, 0) }) : t("wp.cap.j0", { nama: p.nama });
    return seksi({ id: "capaian-rued", ikon: "grafik", topik: t("wp.cap.ey"), judulHtml: esc(j), aksiHtml: aksiHtml(), isiHtml: `<p class="jm-wp-cap-p">${pil} ${hip}</p><dl class="jm-wp-fakta">${fakta}</dl>${kol}`, kakiHtml: `<p class="jm-bantu">${esc(C.metode)}</p><p class="jm-bantu">${tautan}</p>` });
  }
  return { organisasi, petaSeksi, bukaPeta, emisi, banding, pasang, capaian };
}
