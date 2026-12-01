/* /direktori, modul "kampus": profil kampus dan pembanding kampus.
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, IKON_MAIL, IKON_PIN, IKON_TANDA, IKON_WEB, IK_LUAR, IK_ORANG, INDUK_PS, KAT, KECIL_TAG, LAZY, LUAR, METRIK, SEKTOR, SINGKATAN, alasanStrat, ambilData, angka, barHtml, barisInovasi, barisKaya, barisTkRow, bukaSheet, cariKotak, daftarBkr, denganBintang, dlist, emailOk, esc, hrefAttr, ikon, indeksLb, infoKp, isiNanti, kapital, kartuJur, kartuPs, kunciKp, lgoIkon, logoK, monoKp, namaKp, nanti, persenTxt, pesanDp, pilJenis, pilStrat, prodiDari, provNama, t, tautanLuar, terhubungDi, tpW, urlHost, urlOk, urutPk} = INTI;
  const metrikK = a => `<div class="ak-metrik">${a.map(([l, d, n]) => `<div><span class="ak-mlabel">${ikon(d, "currentColor")}${l}</span><b>${angka(n)}</b></div>`).join("")}</div>`;
  const URUT_PK = [[4, "h-index", METRIK[0][3]], [5, "Karya", METRIK[1][3]], [6, "Sitasi", METRIK[2][3]]];
  const bagTopPk = ors => { INTI.topPk = ors; INTI.KPQ = ""; return `<section class="ak-dbagian"><div class="ak-disi"><div class="ak-bh"><div class="ak-bh-j"><h3>Pakar <small class="ak-hit" id="akKpN">${angka(ors.length)}</small></h3></div><div class="ak-urut" role="group" aria-label="Urutkan">${URUT_PK.map(([n, l, d], j) => `<button type="button" data-urut="${n}" aria-pressed="${j === 0}">${ikon(d, "currentColor")}${l}</button>`).join("")}</div></div><div id="akKpFil"></div>${cariKotak("akKpQ", "Cari pakar di kampus ini")}<div id="akTopPk">${urutPk(4)}</div></div></section>`; };
  /* nama prodi disatukan: huruf kecil, "&" = "dan", "sumberdaya" = "sumber daya", spasi ganda dibuang */
  const kunciProdi = t => String(t).toLowerCase().replace(/&/g, " dan ").replace(/sumberdaya/g, "sumber daya").replace(/[^\p{L}\d ]/gu, " ").replace(/\s+/g, " ").trim();
  const judulProdi = t => String(t).replace(/&/g, "dan").replace(/\s+/g, " ").trim().split(" ").map((w, i) => { const b = w.replace(/[^\p{L}\d]/gu, ""), k = w.toLowerCase(); if (SINGKATAN.test(b) || (b.length > 1 && b === b.toUpperCase() && b.length <= 4 && !/[AIUEO]/.test(b))) return w; return i && KECIL_TAG.has(k) ? k : k.replace(/\p{L}/u, c => c.toUpperCase()); }).join(" ");
  const barisProdi = (e, mx, k) => `<button type="button" class="ak-prb" data-kprodi="${esc(e.v)}" data-kp-k="${esc(k)}" title="${esc(judulProdi(e.v))}, ${angka(e.n)} pakar. Klik untuk menyaring."><span class="ak-prb-n">${esc(judulProdi(e.v))}</span><i class="ak-prb-b"><u data-st="width:${Math.max(3, e.n / mx * 100).toFixed(1)}%"></u></i><b>${angka(e.n)}</b></button>`;
  const barProdi = (pr, k) => { const mx = pr[0]?.n || 1, atas = pr.slice(0, 10).map(e => barisProdi(e, mx, k)).join(""), lagi = pr.length > 10 ? (() => { const n = "lz" + (++INTI.lazyN); LAZY.set(n, () => `<div class="ak-prgrid">${pr.slice(10).map(e => barisProdi(e, mx, k)).join("")}</div>`); return `<details class="ak-terh-lagi" data-lazy="${n}"><summary>Lihat semua (${angka(pr.length)})</summary><div class="ak-lazyisi"></div></details>`; })() : ""; return `<div class="ak-prgrid">${atas}</div>${lagi}`; };
  function profilKampus(k) {
    const info = INTI.kampusInfo[k] || {}, ors = INTI.semua.filter(o => o[2] === k), karyaN = ors.reduce((a, o) => a + (o[5] || 0), 0), sitasiN = ors.reduce((a, o) => a + (o[6] || 0), 0);
    const web = typeof info.web === "string" && info.web ? (/^https?:\/\//i.test(info.web) ? info.web : "https://" + info.web) : "", em = [].concat(info.email || []).filter(emailOk)[0];
    const lokasi = [info.kab || info.kota, provNama(info.prov)].filter((v, n, a) => v && a.indexOf(v) === n).join(", ");
    const gm = Number.isFinite(info.lat) && Number.isFinite(info.lon) ? `https://www.google.com/maps/search/?api=1&query=${info.lat},${info.lon}` : "", pLok = lokasi || gm ? (gm ? `<a class="ak-ptl ak-ptl-lok" href="${esc(gm)}" ${LUAR} title="Buka di Google Maps" aria-label="Buka ${esc(lokasi)} di Google Maps">${ikon(IKON_PIN, "currentColor")}${esc(lokasi || "Lihat di peta")}</a>` : `<span class="ak-ptl">${ikon(IKON_PIN, "currentColor")}${esc(lokasi)}</span>`) : "";
    const pil = [pLok, web && `<a class="ak-ptl" href="${esc(web)}" ${LUAR}>${ikon(IKON_WEB, "currentColor")}${esc(urlHost(web))}</a>`, em && `<a class="ak-ptl" href="mailto:${esc(em)}">${ikon(IKON_MAIL, "currentColor")}${esc(em)}</a>`].filter(Boolean).join("");
    const baku = namaKp(k), pdk = infoKp(k)?.pendek, bd = BNDK.includes(k);
    const kepala = `<div class="ak-dkepala ak-pk2-kk"><div class="ak-dk-atas">${denganBintang(`<span class="ak-pk2-lb ak-pk2-lbbesar" title="${esc(baku)}"><b>${esc(monoKp(k))}</b>${urlOk(logoK[k]) ? `<img src="${esc(urlOk(logoK[k]))}" alt="" loading="lazy" referrerpolicy="no-referrer" width="40" height="40" decoding="async">` : ""}</span>`, "K:" + k)}<div class="ak-nama"><h2 id="akSJudul">${esc(baku)}</h2>${pdk && pdk !== baku ? `<p>${esc(pdk)}</p>` : ""}<div class="ak-pil">${pilStrat("K:" + k)}</div></div>${metrikK([[t("pk2.m.pakar"), IK_ORANG, ors.length], [t("pk2.m.karya"), METRIK[1][3], karyaN], [t("pk2.m.sitasi"), METRIK[2][3], sitasiN]])}</div><div class="ak-pil ak-kaksi">${pil}<button type="button" class="ak-ib" data-sa="tambah" title="${esc(t("pk2.simpan"))}" aria-label="${esc(t("pk2.simpan"))}">${ikon(IKON_TANDA, "currentColor")}</button><button type="button" class="ak-ib" data-bandingk="${esc(k)}" aria-pressed="${bd}" title="${esc(t("pk2.banding"))}" aria-label="${esc(t("pk2.banding"))}">${ikon(IK_BANDING, "currentColor")}</button><button type="button" class="ak-ib" data-sa="lihat" title="${esc(t("pk2.lihat_pakar"))}" aria-label="${esc(t("pk2.lihat_pakar"))}">${ikon(IK_ORANG, "currentColor")}</button></div></div>`;
    INTI.KPSET = new Set(); INTI.KPORS = ors;
    bukaSheet("kampus", kepala, () => {
      const per = {}, prodi = {}; ors.forEach(o => { o[3].forEach(r => { per[r] = (per[r] || 0) + 1; }); const p = prodiDari(o); if (p) { const kn = kunciProdi(p), e = prodi[kn] ||= {n: 0, v: {}}; e.n++; e.v[p] = (e.v[p] || 0) + 1; } });
      const baris = Object.entries(per).sort((a, b) => b[1] - a[1]), mx = baris[0]?.[1] || 1;
      const top = ors.toSorted((a, b) => b[4] - a[4] || b[6] - a[6]).slice(0, 10), pr = Object.values(prodi).map(e => ({n: e.n, v: Object.entries(e.v).sort((a, b) => b[1] - a[1])[0][0]})).sort((a, b) => b.n - a.n);
      const bag = (j, isi) => `<section class="ak-dbagian"><div class="ak-disi"><h3>${j}</h3>${isi}</div></section>`;
      return alasanStrat("K:" + k) + (baris.length ? bag(t("pk2.s.per_sektor"), `<div class="ak-bars ak-pk2-bars">${baris.map(([r, n]) => { const [l, d] = SEKTOR[r] || [r, ""], w = tpW(r);
          return barHtml({cls: "ak-pk2-br", warna: w, lebar: n / mx * 100, nilai: angka(n), persen: persenTxt(n, ors.length), label: (d ? ikon(d, "currentColor") : "") + esc(l), attr: `data-t="${esc(l)}" data-n="${n}" data-p="${Math.round(n / ors.length * 100)}" data-tot="${ors.length}" data-kpt="${esc(r)}" role="button" aria-pressed="false"`}); }).join("")}</div><p class="ak-lkaki-s">${esc(t("pk2.sektor_catatan"))}</p>`) : "")
        + bagTopPk(ors)
        + (pr.length ? bag(`${esc(t("pk2.s.prodi"))} <small class="ak-hit">${angka(pr.length)}</small>`, barProdi(pr.slice(0, 8), k)) : "")
        + '<div id="akSPs"></div><div id="akSJur"></div><div id="akSTs"></div><div id="akSGr"></div><div id="akSIn"></div><div id="akSMt"></div><div id="akSAs"></div>';
    });
    $("akSheet").dataset.k = k; terhubungDi("K:" + k);
    const tk = INTI.tokenS;
    /* unit kajian kampus (pusat studi terverifikasi berinduk kampus ini), mis. CIMTROP di Universitas Palangka Raya */
    ambilData("pusat_studi").then(d => { if (!Array.isArray(d)) return; if (!INTI.psArr.length) INTI.psArr = d.filter(x => x && x.nama && x.nama_terverifikasi === true);
      const ps = INTI.psArr.filter(x => x.induk === k || INDUK_PS[x.induk] === k); if (!ps.length) return;
      const isi = (coba = 0) => { if (tk !== INTI.tokenS) return; const el = $("akSPs"); if (!el) { if (coba < 20) nanti(() => isi(coba + 1)); return; }
        el.outerHTML = `<section class="ak-dbagian"><div class="ak-disi"><h3>Unit kajian <small class="ak-hit">${angka(ps.length)}</small></h3><div class="ak-psgrid">${ps.map(kartuPs).join("")}</div></div></section>`; };
      nanti(() => isi()); });
    /* identitas kampus (ROR, Wikidata) dan penulis energi terbarukan GARUDA yang belum ada di direktori pakar (lembaga_ekstra.kampus) */
    ambilData("lembaga_ekstra").then(d => { const e = d?.kampus?.[k]; if (!e || tk !== INTI.tokenS) return;
      const idn = [urlOk(e.ror) && `<a class="ak-mp ak-mp-a" href="${esc(urlOk(e.ror))}" ${LUAR}>${ikon(IK_LUAR, "currentColor")}ROR</a>`, /^Q\d+$/.test(e.wikidata || "") && `<a class="ak-mp ak-mp-a" href="https://www.wikidata.org/wiki/${e.wikidata}" ${LUAR}>${ikon(IK_LUAR, "currentColor")}Wikidata</a>`].filter(Boolean);
      const gr = dlist(e.garuda).filter(g => g.nama);
      if (!idn.length && !gr.length) return;
      isiNanti(() => tk === INTI.tokenS, "akSGr", (idn.length ? `<section class="ak-dbagian"><div class="ak-disi"><h3>Identitas kampus</h3><div class="ak-pil ak-mps">${idn.join("")}</div></div></section>` : "")
        + (gr.length ? `<section class="ak-dbagian"><div class="ak-disi"><h3>Calon pakar dari jurnal GARUDA <small class="ak-hit">${angka(gr.length)}</small></h3><ul class="ak-lsumber">${gr.map(g => `<li><b>${esc(g.nama)}</b>${g.artikel ? ` <small class="ak-lper">${esc(angka(g.artikel) + " artikel energi terbarukan")}</small>` : ""}${g.contoh ? `<br><small class="ak-lper">${esc(g.contoh)}</small>` : ""}</li>`).join("")}</ul><small class="ak-lper">Sumber GARUDA Kemendikbudristek, artikel energi terbarukan 2018 sampai 2026; belum tercatat di direktori pakar</small></div></section>` : "")); });
    /* tesis, disertasi, dan skripsi energi terbarukan dari repositori kampus (OAI-PMH, panen 31 Okt 2026) */
    ambilData("tesis").then(d => { const a = dlist(d?.[k]); if (!a.length || tk !== INTI.tokenS) return;
      isiNanti(() => tk === INTI.tokenS, "akSTs", `<section class="ak-dbagian"><div class="ak-disi"><h3>Tesis dan skripsi energi terbarukan <small class="ak-hit">${angka(a.length)}</small></h3><ul class="ak-lsumber">${a.slice(0, 15).map(t => `<li>${urlOk(t.url) ? tautanLuar(urlOk(t.url), esc(t.judul)) : esc(t.judul)} <small class="ak-lper">${esc([t.penulis, t.jenjang, t.tahun].filter(Boolean).join(", "))}</small></li>`).join("")}</ul><small class="ak-lper">Sumber repositori kampus lewat OAI-PMH; disaring dari judul, jadi daftar ini belum lengkap${a.length > 15 ? `; menampilkan 15 terbaru dari ${angka(a.length)}` : ""}</small></div></section>`); });
    ambilData("jurnal").then(d => { const js = Array.isArray(d) ? jurnalKampus(d).get(k) || [] : [];
      if (!js.length) return;
      const isi = (coba = 0) => { if (tk !== INTI.tokenS) return; const el = $("akSJur"); if (!el) { if (coba < 20) nanti(() => isi(coba + 1)); return; }
        el.outerHTML = `<section class="ak-dbagian"><div class="ak-disi"><h3>Jurnal energi terbarukan terbitan ${esc(k)}<small> ${angka(js.length)}</small></h3><div class="ak-jgrid">${js.map(kartuJur).join("")}</div></div></section>`; };
      nanti(() => isi()); });
    /* inovasi buatan kampus, anggota dan pengurus METI dari kampus ini, aset riset; bagian kosong tidak dibuat */
    const sama = n => { const a = infoKp(n), b = infoKp(k); return !!n && (kunciKp(n) === kunciKp(k) || kunciKp(n) === kunciKp(baku) || (!!a && a === b)); };
    const bagKp = (j, n, isi) => `<section class="ak-dbagian"><div class="ak-disi"><h3>${esc(j)} <small class="ak-hit">${angka(n)}</small></h3>${isi}</div></section>`;
    ambilData("inovasi").then(async d => { const arr = dlist(Array.isArray(d) ? d : d?.inovasi).filter(x => x && x.id && x.nama && dlist(x.pembuat).some(b => sama(b.nama))); if (!arr.length || tk !== INTI.tokenS) return;
      if (!INTI.lbArr.length) { const l = await ambilData("lembaga"); if (l) indeksLb(l); }
      isiNanti(() => tk === INTI.tokenS, "akSIn", bagKp(t("pk2.s.inovasi"), arr.length, daftarBkr(arr.slice(0, 8).map(x => barisInovasi(x))) + (arr.length > 8 ? `<small class="ak-lper">${esc(t("pk2.lainnya", {n: angka(arr.length - 8)}))}</small>` : ""))); });
    ambilData("tokoh").then(d => { const arr = dlist(d).filter(x => x && x.meti && sama(x.lembaga)); if (!arr.length || tk !== INTI.tokenS) return;
      isiNanti(() => tk === INTI.tokenS, "akSMt", bagKp(t("pk2.s.meti"), arr.length, daftarBkr(arr.slice(0, 10).map(x => barisTkRow(x, `data-tkid="${esc(x.id)}"`))))); });
    ambilData("aset_riset").then(d => { const arr = dlist(Array.isArray(d) ? d : d?.aset).filter(x => x && x.nama && (sama(x.pemilik) || sama(x.unit))); if (!arr.length || tk !== INTI.tokenS) return;
      isiNanti(() => tk === INTI.tokenS, "akSAs", bagKp(t("pk2.s.aset"), arr.length, daftarBkr(arr.slice(0, 8).map(x => barisKaya({attr: hrefAttr(urlOk(x.web)), logo: lgoIkon([], KAT.riset[1], "var(--data2)"), nama: x.nama, sub: x.jenis ? kapital(x.jenis) : "", jelas: x.layanan || "", pil: pilJenis(x.jenis), fakta: x.kota || ""}))))); });
  }

  /* bandingkan kampus: pilih satu kampus di profilnya, buka profil kampus lain lalu tekan lagi; tabel dua kolom dengan angka bersumber direktori pakar */
  const BNDK = [];
  const IK_BANDING = '<path d="M7 4v16M17 4v16M3 8l4-4 4 4M13 16l4 4 4-4"/>';
  function bandingkanKp(k) {
    const i = BNDK.indexOf(k); if (i >= 0) BNDK.splice(i, 1); else BNDK.push(k); if (BNDK.length > 2) BNDK.shift();
    document.querySelectorAll("[data-bandingk]").forEach(b => b.setAttribute("aria-pressed", String(BNDK.includes(b.dataset.bandingk))));
    if (BNDK.length < 2) { pesanDp(t(BNDK.length ? "pk2.banding_pilih" : "")); return; }
    pesanDp("");
    const ring = n => { const ors = INTI.semua.filter(o => o[2] === n), jum = f => ors.reduce((a, o) => a + (o[f] || 0), 0), sek = {}; ors.forEach(o => o[3].forEach(r => { sek[r] = (sek[r] || 0) + 1; }));
      return [namaKp(n), [ors.length, jum(5), jum(6), ors.length ? Math.round(jum(4) / ors.length) : 0, Object.entries(sek).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([r]) => (SEKTOR[r] || [r])[0]).join(", ") || "-"]]; };
    const [A, B] = BNDK.map(ring), baris = [["pk2.m.pakar", 0], ["pk2.m.karya", 1], ["pk2.m.sitasi", 2], ["pk2.b.h_rata", 3], ["pk2.b.sektor", 4]];
    bukaSheet("banding", `<div class="ak-dkepala"><div class="ak-dk-atas"><div class="ak-nama"><h2 id="akSJudul">${esc(t("pk2.banding"))}</h2></div></div></div>`, () => `<section class="ak-dbagian"><div class="ak-disi"><table class="jm-tabel ak-pk2-tb"><thead><tr><th scope="col"></th><th scope="col">${esc(A[0])}</th><th scope="col">${esc(B[0])}</th></tr></thead><tbody>${baris.map(([l, n]) => `<tr><th scope="row">${esc(t(l))}</th><td>${n === 4 ? esc(A[1][n]) : angka(A[1][n])}</td><td>${n === 4 ? esc(B[1][n]) : angka(B[1][n])}</td></tr>`).join("")}</tbody></table></div></section>`);
  }

  /* jurnal -> kampus/lembaga penerbit: domain situs jurnal (subdomain kampus), lalu nama kampus terpanjang di teks penerbit, lalu alias penerbit berbahasa Inggris.
     Jurnal penerbit swasta, asosiasi, dan lembaga di luar data kampus belum punya rumah; tampil lagi saat direktori lembaga dibangun (docs/perencanaan). */
  const ALIAS_PENERBIT = [[/Indonesia Defense University/i, "Universitas Pertahanan"], [/National Research and Innovation Agency/i, "Badan Riset dan Inovasi Nasional"],
    [/Institut Teknologi Nasional, Bandung/i, "Institut Teknologi Nasional Bandung"], [/Diponegoro University/i, "Universitas Diponegoro"],
    [/Marine Geological Institute/i, "Balai Besar Survei dan Pemetaan Geologi Kelautan"], [/Sumber Daya Manusia Geologi/i, "Badan Geologi"]];
  const hostDari = u => { try { return new URL(/^https?:\/\//i.test(u) ? u : "https://" + u).hostname.toLowerCase().replace(/^www\./, ""); } catch (e) { return ""; } };
  let jurIdx = null;
  function jurnalKampus(d) {
    if (jurIdx?.d === d) return jurIdx.m;
    const dom = Object.entries(INTI.kampusInfo).map(([n, v]) => [hostDari(typeof v?.web === "string" ? v.web : ""), n]).filter(([h]) => h).sort((a, b) => b[0].length - a[0].length);
    const nama = Object.keys(INTI.kampusInfo).sort((a, b) => b.length - a.length), m = new Map();
    for (const j of d) { if (!j || !j.nama) continue;
      const h = hostDari(urlOk(j.web)), pen = String(j.penerbit || ""), pl = pen.toLowerCase();
      const k = (h && dom.find(([x]) => h === x || h.endsWith("." + x))?.[1]) || nama.find(n => n.length > 5 && pl.includes(n.toLowerCase())) || ALIAS_PENERBIT.find(([r]) => r.test(pen))?.[1];
      if (k) { if (!m.has(k)) m.set(k, []); m.get(k).push(j); } }
    jurIdx = {d, m}; return m;
  }
  return {profilKampus, bandingkanKp};
}
