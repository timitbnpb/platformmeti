/* /direktori, modul "lembaga": tab Organisasi (sensus, peta berlogo, daftar, proyek mitra).
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, CHIP_KAT, GL, IKL, IKON_MAIL, IKON_PIN, IKON_WEB, IK_BAR, IK_GEDUNG, IK_KAMPUS, IK_ORANG, IK_SEMUA, IK_TEL, IK_TITIK, IK_UANG, IK_WA, KAT, KURS_TGL, KURS_USD, LB, LEBAR_KEY, LPER, LUAR, PJ, PJPER, PROV, PT, SKALA_L, SN_KLS, STAR_D, STATUS_ID, adaKontakLb, ambilData, ambilJson, angka, bagB, barisB, barisLb, bbox, bobot, bukaDrawer, bukaLb, bukaSheet, cariKotak, chainLogo, daftarBkr, dalam, denganBintang, dlist, donorBaku, dpSegarkan, dplUbah, emailOk, esc, fmt1, gambarPin, geoProvinsi, geoPts, geoSens, glList, gulirKe, hampa, hantuHtml, htmlPilih, ikon, indeksLb, izinStatus, judulCase, kabProv, kapital, kemasChip, ket, kosongHtml, labKat, lambangHtml, lambangUrl, lbMs, lgoIkon, logoK, logoLb, logoPemUrl, msAda, msChips, msPilih, msTandai, muatMapLib, namaGL, nanti, navHal, nrm, padAwal, pasangHal, pasangPilih, pilContoh, pilLok, pilMini, pilMitra, profilKampus, provNama, provO, provT, ringkasLb, rv, saringLb, segHtml, segMeti, segarPeta, segarSnLeg, segarUk, sektorNama, setSeg, snKls, snSvg, strat, strs, sub1, sumberRapi, t, tabelProyek, tandaiPil, telF, telHref, terhLb, tglID, tipPeta, tutupDrawer, tutupDrawerAman, urlHost, urlOk, urlPeta, usdR, waHref} = INTI;
  const izinPilLb = x => { const z = x.izin, st = izinStatus(z); if (!st) return ""; const t = [z.nomor && "SK " + z.nomor, z.berlaku_sampai && "berlaku s.d. " + tglID(z.berlaku_sampai)].filter(Boolean).join(", ");
    return `<span class="ak-izin ${st[0]}" title="${esc([z.jenis, t].filter(Boolean).join(", "))}">${esc(t ? "Izin " + t : st[1])}</span>`; };
  const CATATAN_PROYEK = () => `laporan donor ke IATI (proyek mitra 3W), bisa tidak lengkap. Rupiah dihitung dengan kurs Rp ${angka(KURS_USD)} per US$ (${KURS_TGL}).`;
  const hitungLbL = (L, f) => { const n = {}; L.forEach(x => { const k = f(x); if (k) n[k] = (n[k] || 0) + 1; }); return n; };
  const hitungLb = f => { const n = {}; INTI.lbArr.forEach(x => { const v = f(x); for (const k of [].concat(v)) if (k != null && k !== "") n[k] = (n[k] || 0) + 1; }); return n; };
  const chipsKat = rows => `<button type="button" data-r="" aria-pressed="true">${ikon(IK_SEMUA, "currentColor")}Semua kategori</button>` + rows.map(([k, n]) => { const [l, ic, w] = KAT[k] || [k, "", "var(--ink2)"];
    return `<button type="button" data-r="${esc(k)}" aria-pressed="false">${ic ? ikon(ic, w) : ""}${esc(l)}<span>${angka(n)}</span></button>`; }).join("");
  /* sheetDetail dipensiunkan: lembar sistem data kini sheetSd (di dekat kartuSd) */
  const cekPola = (id, ada) => `<label class="ak-pilih" title="Tambah ke daftar pendek"><input type="checkbox" data-dpl="${esc(id)}" aria-label="Tambah ke daftar pendek"${ada ? " checked" : ""}><span class="ak-cek"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg></span></label>`;
  const grupLb = x => GL.r ? (glList().some(r => x._rum.has(r)) ? "k" : "l") : "";
  function gambarLb(gulir) {
    if (GL.r) INTI.lbHasil.sort((a, b) => (grupLb(a) === "k" ? 0 : 1) - (grupLb(b) === "k" ? 0 : 1) || a.nama.localeCompare(b.nama, "id"));
    const n = INTI.lbHasil.length, a = (LB.hal - 1) * LPER, wil = LB.fs.prov.size ? ` di ${[...LB.fs.prov].map(provT).join(" dan ")}` : "", kat = LB.katSet.size ? ` ${[...LB.katSet].map(k => (KAT[k] || [k])[0].toLowerCase()).join(" dan ")}` : "";
    $("akLJ").innerHTML = `<b>${angka(n)}</b> lembaga${esc(kat)}${esc(wil)}${msAda("lb") ? " " + msChips("lb") : ""}`; msTandai("lb");
    $("akLL").innerHTML = n ? INTI.lbHasil.slice(a, a + LPER).map((x, j) => { const g = grupLb(x), h = g && (j === 0 || grupLb(INTI.lbHasil[a + j - 1]) !== g) ? `<h3 class="ak-lgrp">${g === "k" ? "Khusus " + esc(namaGL().toLowerCase()) : "Lintas sektor"}</h3>` : ""; return h + kartuLb(x, a + j); }).join("") : hampa("lembaga");
    $("akLH").innerHTML = navHal(LB.hal, n, LPER, "lembaga");
    { const kS = LB.katSet, kk = LB.kat, hs = INTI.lbHasil; LB.katSet = new Set(); LB.kat = ""; let c = {}; try { saringLb(); INTI.lbHasil.forEach(x => { c[x.kategori] = (c[x.kategori] || 0) + 1; }); } finally { LB.katSet = kS; LB.kat = kk; INTI.lbHasil = hs; } kemasChip("akLC", c); }
    if (gulir) gulirKe("akLJ");
  }
  function bangunDaftarLb(el) {
    lbMs();
    el.innerHTML = `<div class="ak-saring"><div class="ak-alat">${cariKotak("akLQ", "Cari nama, singkatan, atau kota")}${segMeti("akLM", INTI.lbArr, LB.meti)}<button id="akLStr" class="ak-tog" type="button" aria-pressed="false">${ikon(STAR_D, "currentColor")}Strategis</button><button id="akLSn" class="ak-tog" type="button" aria-pressed="false">${ikon(IK_BAR, "currentColor")}Punya sensor</button></div>
      <div class="ak-baris ak-baris3">${htmlPilih("akLP", IKON_PIN, "Cari provinsi")}${htmlPilih("akLSk", IK_GEDUNG, "Cari skala")}${htmlPilih("akLB", IKL.jenis, "Cari bidang kegiatan")}</div><div class="ak-baris" id="akLSubW" hidden>${htmlPilih("akLSub", IK_UANG, "Cari sub-kategori dunia usaha")}</div>
      <div id="akLC" class="ak-chip" role="group" aria-label="Kategori lembaga">${chipsKat(Object.entries(hitungLb(x => x.kategori)).filter(([k]) => k !== "penerbit").sort((a, b) => b[1] - a[1]))}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akLJ"></h2><div class="ak-daftar ak-orggrid" id="akLL"></div><nav id="akLH" class="ak-hal" aria-label="Halaman daftar lembaga" aria-live="polite"></nav></div>`;
    $("akLM").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b) return; LB.meti = b.dataset.v; setSeg("akLM", LB.meti); LB.hal = 1; jalan(false); });
    const jalan = gulir => { const t = ++INTI.ltok; nanti(() => { if (t !== INTI.ltok) return; saringLb(); gambarLb(gulir); }); };
    const opsi = (f, lab) => () => Object.entries(hitungLb(f)).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, lab(v), c]);
    const ubah = (k, v) => { LB[k] = v; LB.hal = 1; jalan(false); };
    msPilih("akLP", "lb", "prov", {semua: "Semua provinsi", opsi: opsi(x => x.prov, provT)});
    msPilih("akLSk", "lb", "skala", {semua: "Semua skala", opsi: opsi(x => x._skala, v => SKALA_L[v] || kapital(v))});
    msPilih("akLB", "lb", "bidang", {semua: "Semua bidang kegiatan", opsi: opsi(x => strs(x.bidang), kapital)});
    $("akLStr").addEventListener("click", () => { LB.strat = !LB.strat; $("akLStr").setAttribute("aria-pressed", String(LB.strat)); LB.hal = 1; jalan(false); });
    $("akLSn").addEventListener("click", () => { LB.sensor = !LB.sensor; $("akLSn").setAttribute("aria-pressed", String(LB.sensor)); LB.hal = 1; jalan(false); });
    pasangPilih("akLSub", {ik: () => LB.kat && KAT[LB.kat] ? [KAT[LB.kat][1], KAT[LB.kat][2]] : null, semua: "Semua sub-kategori dunia usaha", nilai: () => LB.sub, opsi: () => Object.entries(hitungLbL(INTI.lbArr.filter(x => x.kategori === LB.kat), x => String(x.sub || "").toLowerCase())).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, kapital(v), c]), pilih: v => ubah("sub", v)});
    let tt = 0; $("akLQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => ubah("q", e.target.value.trim()), 250); });
    const terapKat = arr => { LB.katSet = new Set(arr); LB.kat = arr.length === 1 ? arr[0] : ""; tandaiPil("akLC", LB.katSet); $("akLSubW").hidden = !(arr.length === 1 && ["swasta", "lsm-yayasan"].includes(arr[0])); LB.sub = ""; LB.hal = 1;
      try { const u = new URL(location.href); arr.length ? u.searchParams.set("kat", tulisSektor(LB.katSet)) : u.searchParams.delete("kat"); history.replaceState(null, "", u); } catch (er) {} jalan(false); };
    $("akLC").addEventListener("click", e => { const b = e.target.closest("button[data-r]"); if (!b) return; const baru = togglePilihan(LB.katSet, b.dataset.r); tandaiPil("akLC", baru); nanti(() => terapKat([...baru])); });
    { const dk = bacaSektor(new URLSearchParams(location.search).get("kat"), Object.keys(KAT)); if (dk.length && !LB.katSet.size) { LB.katSet = new Set(dk); LB.kat = dk.length === 1 ? dk[0] : ""; tandaiPil("akLC", LB.katSet); } else if (LB.katSet.size) tandaiPil("akLC", LB.katSet); }
    pasangHal("akLH", h => { LB.hal = h; gambarLb(true); });
    const bukaK = e => { if (e.target.closest(".ak-pilih")) { if (e.target.tagName === "INPUT") dplUbah(e.target.dataset.dpl, e.target.checked); return; }
      if (e.target.closest("a")) return; const c = e.target.closest("[data-li]"); if (c && INTI.lbHasil[+c.dataset.li]) bukaLb(INTI.lbHasil[+c.dataset.li]); };
    $("akLL").addEventListener("click", bukaK);
    $("akLL").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-li]")) { e.preventDefault(); bukaK(e); } });
    jalan(false);
  }
  let pjArr = [], pjHasil = [], pjSiap = false, pjtok = 0;
  function gambarPj(gulir) {
    pjHasil = pjArr.filter(p => dalam(PJ.fs.prov, strs(p.prov)) && dalam(PJ.fs.donor, [p.donor]) && dalam(PJ.fs.sektor, strs(p.sektor)) && dalam(PJ.fs.status, [stLabel(p.status)]) && (!PJ.q || p._cari.includes(PJ.q.toLowerCase())));
    const n = pjHasil.length, a = (PJ.hal - 1) * PJPER, total = pjHasil.reduce((s, p) => s + (Number(p.nilai_usd) || 0), 0);
    $("akPjJ").innerHTML = `<b>${angka(n)}</b> proyek mitra, nilai <b>${esc(usdR(total))}</b>${msAda("pj") ? " " + msChips("pj") : ""}`; msTandai("pj");
    $("akPjL").innerHTML = n ? tabelProyek(pjHasil.slice(a, a + PJPER), true) + `<p class="ak-lkaki">Sumber: ${CATATAN_PROYEK()}</p>` : hampa("proyek");
    $("akPjH").innerHTML = navHal(PJ.hal, n, PJPER, "proyek");
    if (gulir) gulirKe("akPjJ");
  }
  function bangunProyek(el) {
    if (pjSiap) return; pjSiap = true; el.innerHTML = hantuHtml;
    ambilData("proyek_mitra").then(d => nanti(() => {
      if (!Array.isArray(d) || !d.length) { pjSiap = false; el.innerHTML = kosongHtml("Proyek mitra"); return; }
      pjArr = d.filter(p => p && p.judul).map(p => Object.assign(p, {donor: donorBaku(p.donor), _cari: [p.judul, p.donor, p.pelaksana, ...strs(p.sektor)].filter(Boolean).join(" ").toLowerCase()})).sort((a, b) => (b.nilai_usd || 0) - (a.nilai_usd || 0));
      const hit = f => { const n = {}; pjArr.forEach(p => { for (const k of [].concat(f(p))) if (k) n[k] = (n[k] || 0) + 1; }); return n; }, nP = hit(p => strs(p.prov)), nD = hit(p => p.donor), nS = hit(p => strs(p.sektor));
      el.innerHTML = `<div class="ak-saring"><div class="ak-alat">${cariKotak("akPjQ", "Cari judul, donor, pelaksana, atau sektor")}</div>
        <div class="ak-baris ak-baris4">${htmlPilih("akPjP", IKON_PIN, "Cari provinsi")}${htmlPilih("akPjD", IK_UANG, "Cari donor")}${htmlPilih("akPjS", IKL.jenis, "Cari sektor")}${htmlPilih("akPjSt", IK_BAR, "Cari status")}</div></div>
        <div class="ak-hasil"><h2 class="ak-judulv" id="akPjJ"></h2><div id="akPjL"></div><nav id="akPjH" class="ak-hal" aria-label="Halaman daftar proyek" aria-live="polite"></nav></div>`;
      const jalan = () => { const t = ++pjtok; nanti(() => { if (t === pjtok) gambarPj(false); }); }, ubah = (k, v) => { PJ[k] = v; PJ.hal = 1; jalan(); };
      msPilih("akPjP", "pj", "prov", {semua: "Semua provinsi", opsi: () => Object.entries(nP).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, provT(v), c])});
      msPilih("akPjD", "pj", "donor", {semua: "Semua donor", opsi: () => Object.entries(nD).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, v, c])});
      msPilih("akPjSt", "pj", "status", {semua: "Semua status", opsi: () => { const n = {}; pjArr.forEach(p => { const l = stLabel(p.status); if (l) n[l] = (n[l] || 0) + 1; }); return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, v, c]); }, ik: v => { const w = Object.values(STATUS_ID).find(x => x[0] === v)?.[1]; return w ? ['<circle cx="12" cy="12" r="6"/>', w] : null; }});
      msPilih("akPjS", "pj", "sektor", {semua: "Semua sektor", opsi: () => Object.entries(nS).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, sektorNama(v), c]).filter(x => x[1] && !/^\d+$/.test(x[1]))});
      let tt = 0; $("akPjQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => ubah("q", e.target.value.trim()), 250); });
      pasangHal("akPjH", h => { PJ.hal = h; gambarPj(true); });
      gambarPj(false); }));
  }

  /* ---- peta berlogo (L4P, PRD 6.1a): MapLibre dimuat malas; pin logo = marker HTML terbatas per viewport (decluttering), sisanya titik di circle layer ---- */
  /* MapLibre GL 4.7.1 vendor lokal (/vendor/maplibre), satu jalur muat lewat inti/maplibre.js (CSP script-src 'self') */

  const PULAU = {"Sumatera": ["11", "12", "13", "14", "15", "16", "17", "18", "19", "21"], "Jawa-Bali": ["31", "32", "33", "34", "35", "36", "51"], "Kalimantan": ["61", "62", "63", "64", "65"],
    "Sulawesi": ["71", "72", "73", "74", "75", "76"], "Nusa Tenggara": ["52", "53"], "Maluku-Papua": ["81", "82", "91", "92", "93", "94", "95", "96"]};
  const BIRU = ["var(--soft-biru)", "var(--line)", "var(--data3)", "var(--data5)", "var(--data5)"], MERAH = ["var(--bad-bg)", "var(--warn-bg)", "var(--data4)", "var(--meti-oranye)", "var(--bad)"];
  const kunciKab = n => { n = String(n || ""); return (/^kota\b/i.test(n) ? "K:" : "") + nrm(n.replace(/^(kabupaten|kab\.?|kota|administrasi)\s+/i, "")); };
  const adaKontak = x => strs(x.telepon).length + strs(x.wa).length + strs(x.email).length > 0;
  /* sensor: warna menurut jenis (palet Okabe-Ito, aman buta warna), bentuk menurut pemilik jaringan: lingkaran BMKG, berlian BIG, segitiga internasional */
  let snTok = 0;
  const snIkon = (m, k) => { const [id, , w, b] = SN_KLS.find(x => x[0] === k), n = "sn-" + id; if (m.hasImage(n)) return; const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"); g.fillStyle = rv(w); g.strokeStyle = rv("var(--on-brand)"); g.lineWidth = 3; g.beginPath();
    if (b === "c") g.arc(16, 16, 11, 0, 7); else if (b === "t") { g.moveTo(16, 4); g.lineTo(29, 27); g.lineTo(3, 27); g.closePath(); } else { g.moveTo(16, 3); g.lineTo(29, 16); g.lineTo(16, 29); g.lineTo(3, 16); g.closePath(); } g.stroke(); g.fill(); m.addImage(n, g.getImageData(0, 0, 32, 32), {pixelRatio: 2}); };
  /* tip hover dan lembar titik sensor: ikon kelas + nama stasiun, pil kelas, baris berlabel (jaringan, pemilik berlogo, status) */
  const PEMILIK_SN = {bmkg: "BMKG", pupr: "Kementerian PU", big: "BIG", pemda: "Pemerintah daerah"};
  const infoSn = p => { const id = String(p.ikon || "").replace(/^sn-/, ""), k = SN_KLS.find(x => x[0] === id) || SN_KLS[1], ow = p.pemilik && INTI.lbMap.get(p.pemilik), nm = ow ? ow.singkatan || ow.nama : PEMILIK_SN[p.pemilik] || (p.pemilik ? String(p.pemilik).toUpperCase() : "Jaringan internasional"),
      lg = ow ? chainLogo(ow) : logoPemUrl(PEMILIK_SN[p.pemilik] || nm), lama = /lebih dari|lama|nonaktif|tidak aktif|mati/i.test(p.status || "") && !/^(pos duga air )?aktif/i.test(p.status || ""), kls = k[1].replace(/\s*\(.*?\)\s*/g, " ").trim();
    return {k, kls, nm, lg, ow, lama, st: p.status ? (lama ? "Bacaan lama" : "Aktif") : ""}; };
  const barisSn = (ik, lab, isi) => isi ? `<div>${ikon(ik, "currentColor")}<dt>${lab}</dt><dd>${isi}</dd></div>` : "";
  const tipSensor = p => { const f = infoSn(p), lgo = f.lg.length ? lgoIkon(f.lg, IK_GEDUNG, "var(--data1)", 1) : "";
    return `<div class="ak-tipw ak-tips"><div class="ak-tips-h">${snSvg(f.k[3], f.k[2], 20)}<b>${esc(p.nama)}</b></div><span class="ak-mp ak-tips-k" data-st="--w0:${f.k[2]}">${esc(f.kls)}</span>
      <dl>${barisSn(IK_BAR, "Jaringan", p.jaringan ? esc(p.jaringan) : "")}${barisSn(IK_GEDUNG, "Pemilik", `<span class="ak-tips-o">${lgo}${esc(f.nm)}</span>`)}${barisSn(IKL.tahun, "Status", f.st ? `<span class="ak-tips-s"><i class="${f.lama ? "lama" : "aktif"}"></i>${f.st}</span>` : "")}</dl></div>`; };
  function lembarSensor(p) { const f = infoSn(p), x = (PT.sensorArr || []).find(y => y.id === p.id) || {}, u = urlOk(x.sumber_url);
    bukaSheet("detail", `<div class="ak-dkepala"><div class="ak-dk-atas"><span class="ak-lgo ak-lgo-k" data-st="--w0:${f.k[2]};background:${f.k[2]}">${snSvg(f.k[3], "var(--on-brand)", 26)}</span><div class="ak-nama"><h2 id="akSJudul">${esc(p.nama)}</h2><div class="ak-pil"><span class="ak-mp ak-tips-k" data-st="--w0:${f.k[2]}">${esc(f.kls)}</span>${f.st ? `<span class="ak-mp"><i class="ak-tips-d ${f.lama ? "lama" : "aktif"}"></i>${f.st}</span>` : ""}</div></div></div></div>`,
      () => bagB("Keterangan", `<div class="ak-bgrup">${barisB("Jaringan", esc(p.jaringan || ""))}${barisB("Pengelola", esc(x.pengelola || ""))}${barisB("Pemilik", esc(f.nm))}${barisB("Jenis", esc(kapital(p.jenis || "")))}${barisB("Status", esc(p.status || ""))}${barisB("Koordinat", Number.isFinite(x.lat) ? `<a href="https://www.google.com/maps/search/?api=1&query=${x.lat},${x.lon}" ${LUAR}>${x.lat.toFixed(4)}, ${x.lon.toFixed(4)}</a>` : "")}${barisB("Diperiksa", x.diperiksa ? esc(tglID(x.diperiksa)) : "")}</div>`) + bagB("Sumber", u ? sumberRapi([u]) : "") + (f.ow ? bagB("Pemilik di direktori", daftarBkr([barisLb(f.ow)])) : ""));
    $("akSheet").dataset.k = ""; }
  let pinT = 0; const jadwalPin = () => { cancelAnimationFrame(pinT); pinT = requestAnimationFrame(() => nanti(gambarPin)); };
  const tipWilayah = r => {
    const prov = r.key && r.key.includes("|") ? "" : r.kode, a = dlist(r.a), jml = {}; a.forEach(x => { jml[x.kategori] = (jml[x.kategori] || 0) + 1; });
    const kats = Object.entries(jml).sort((p, q) => q[1] - p[1]), tot = a.length || 1;
    const orang = prov ? INTI.semua.filter(o => String(provO(o)) === String(prov)).length : 0, pj = prov ? PT.proyekArr.filter(x => x.lokasi?.provinsi === provT(prov)).length : 0;
    const ubin = [["Lembaga", r.n], ["Orang", orang], ["Proyek", pj]].filter(([, v]) => v > 0);
    const top = a.toSorted((p, q) => ((strat("L:" + q.id) ? 1000 : 0) + (terhLb(q.id)[0] || 0) + bobot(q)) - ((strat("L:" + p.id) ? 1000 : 0) + (terhLb(p.id)[0] || 0) + bobot(p))).slice(0, 3);
    return `<div class="ak-tipw ak-tipw2"><div class="ak-tw-h">${lambangHtml(lambangUrl(prov, ""), 32)}<b>${esc(r.nama)}</b><span class="ak-tw-l">Lihat semua</span></div>
      ${ubin.length ? `<div class="ak-tw-u">${ubin.map(([l, v]) => `<div><b>${angka(v)}</b><small>${l}</small></div>`).join("")}</div>` : ""}
      ${kats.length ? pilKatP(kats) : ""}
      ${top.length ? `<div class="ak-tw-t"><small>Terbesar</small>${top.map(x => `<div class="ak-tw-r">${logoLb(x).replace('class="ak-lgo"', 'class="ak-lgo kecil"')}<b>${esc(x.nama)}</b><em>${esc((KAT[x.kategori] || [x.kategori])[0])}</em></div>`).join("")}</div>` : ""}</div>`; };
  /* peta dasar tanpa papan nomor jalan (mis. "3367"); nama jalan tetap tampil (keputusan pemilik) */
  /* label negara tetangga disembunyikan dan area di luar Indonesia diredam (kode sama dengan /proyek) */
  const INDONESIA = {type: "MultiPolygon", coordinates: [[[[94.8, 6.2], [97.8, 5.9], [100.8, 2.6], [102.6, 1.9], [104.5, 0.5], [106, -3], [106, -5], [124.9, -8], [124.9, -11.5], [105, -11.5], [94.5, -6.5], [94.8, 6.2]]], [[[108.8, 2.1], [111, 1.2], [114.5, 1.7], [115.8, 3.9], [117.8, 4.3], [119, 1], [119, -4.5], [108, -4.5], [108, 0], [108.8, 2.1]]], [[[118.5, 2.5], [125, 5], [128, 4.5], [135, 1], [141, 0], [141, -9.5], [128.5, -9.5], [128.5, -7.3], [125, -7.5], [119, -6], [118.5, 2.5]]]]};
  async function redamLuar(m) {
    let idLabel; for (const ly of m.getStyle()?.layers || []) if (ly.type === "symbol") { idLabel ||= ly.id; if (ly["source-layer"] === "place") m.setFilter(ly.id, ly.filter ? ["all", ly.filter, ["within", INDONESIA]] : ["within", INDONESIA]); }
    const g = await geoProvinsi().catch(() => null); if (!g || !m.getStyle() || m.getSource("luar")) return;
    const luar = [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]]; for (const f of g.features) for (const poli of f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates) luar.push(poli[0]);
    m.addSource("luar", {type: "geojson", data: {type: "Feature", geometry: {type: "Polygon", coordinates: luar}}});
    m.addLayer({id: "luar-redam", type: "fill", source: "luar", paint: {"fill-color": getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() || "#fff", "fill-opacity": .72}}, idLabel);
  }
  const sembunyikanJalan = m => { for (const ly of m.getStyle()?.layers || []) if (ly.type === "symbol" && /shield|road_number|ref/i.test(ly.id)) m.setLayoutProperty(ly.id, "visibility", "none"); };

  /* ---- pita wilayah ---- */
  /* sidebar kiri peta Lembaga: tabel wilayah yang bisa diurut, turun Indonesia > provinsi > kab/kota > lembaga */
  const SDP = {prov: "", kab: "", urut: "tot", arah: -1, q: "", lipat: false};
  const kabInti = k => nrm(String(k || "").replace(/^(kabupaten|kota|kab\.?)\s+/i, ""));
  const pakarKab = (prov, kab) => { let n = 0; for (const [k, c] of Object.entries(INTI.perK)) { const v = INTI.kampusInfo[k]; if (v && String(v.prov) === String(prov) && v.kota && kabInti(v.kota) === kabInti(kab)) n += c; } return n; };
  let rowsCache = {k: ""};
  function barisSide() {
    const L = INTI.lbArr.filter(x => x.kategori !== "penerbit"), q = nrm(SDP.q);
    if (SDP.kab) return {lb: L.filter(x => x.prov === SDP.prov && x.kab === SDP.kab && (!q || nrm(x.nama).includes(q))).sort((a, b) => a.nama.localeCompare(b.nama, "id"))};
    const ck = SDP.prov + "|" + INTI.lbArr.length + "|" + (INTI.STRAT ? 1 : 0);
    if (rowsCache.k !== ck) rowsCache = {k: ck, rows: [...sub1(SDP.prov ? L.filter(x => x.prov === SDP.prov && x.kab) : L.filter(x => x.prov), x => SDP.prov ? x.kab : x.prov)].map(([k, a]) => { const pem = a.filter(x => x.kategori === "pemerintah").length, lsm = a.filter(x => ["lsm-yayasan", "koperasi", "asosiasi", "ormawa"].includes(x.kategori)).length, kamp = Object.values(INTI.kampusInfo).filter(v => v && (SDP.prov ? String(v.prov) === String(SDP.prov) && kunciKab(v.kab || "") === kunciKab(k) : String(v.prov) === String(k) || provNama(v.prov) === provT(k))).length;
      return ({k, nama: SDP.prov ? k : provT(k), n: a.length, pem, kamp, lsm, tot: pem + kamp + lsm, kon: a.filter(adaKontakLb).length, pk: SDP.prov ? pakarKab(SDP.prov, k) : INTI.semua.filter(o => String(provO(o)) === String(k)).length}); })};
    const rows = rowsCache.rows.slice(), u = SDP.urut, d = SDP.arah; rows.sort((a, b) => u === "nama" ? d * -a.nama.localeCompare(b.nama, "id") : d * (a[u] - b[u]) || a.nama.localeCompare(b.nama, "id"));
    return {rows: rows.filter(r => !q || nrm(r.nama).includes(q))};
  }
  const pilKatP = (m, maks = 3) => `<span class="ak-sdp-k">${m.slice(0, maks).map(([k, n]) => `<span class="ak-sdp-p"><i data-st="background:${(KAT[k] || [])[2] || "var(--ink2)"}"></i>${esc(labKat(k))} <b>${angka(n)}</b></span>`).join("")}${m.length > maks ? `<span class="ak-sdp-p ak-sdp-p-n" title="${esc(m.slice(maks).map(([k, n]) => labKat(k) + " " + angka(n)).join(", "))}">+${angka(m.length - maks)}</span>` : ""}</span>`;
  function isiSide() {
    const L = INTI.lbArr.filter(x => x.kategori !== "penerbit"), b = barisSide();
    const rt = [`<button type="button" data-sd-naik="id">Indonesia</button>`]; if (SDP.prov) rt.push(`<button type="button" data-sd-naik="prov">${esc(provT(SDP.prov))}</button>`); if (SDP.kab) rt.push(`<span>${esc(SDP.kab)}</span>`);
    { const bk = $("akSideBack"); bk.hidden = !SDP.prov; bk.dataset.sdNaik = SDP.kab ? "prov" : "id"; }
    const tot = SDP.kab ? b.lb.length : SDP.prov ? L.filter(x => x.prov === SDP.prov).length : L.length;
    $("akSideJ").textContent = SDP.kab || (SDP.prov ? provT(SDP.prov) : "Indonesia"); $("akSideN").textContent = `${angka(tot)} lembaga`;
    if (b.lb) { const grup = new Map(); b.lb.forEach(x => { const g = grup.get(x.kategori) || []; g.push(x); grup.set(x.kategori, g); });
      $("akSideT").innerHTML = `<div class="ak-sdl-lb">${[...grup].sort((a, c) => c[1].length - a[1].length).map(([kat, a]) => { const k = KAT[kat] || [kat || "Lainnya", KAT.riset[1], "var(--ink2)"];
        return `<h4 class="ak-sdl-h">${ikon(k[1], k[2])}<span>${esc(kapital(k[0]))}</span><em>${angka(a.length)}</em></h4>` + a.map(x => `<button type="button" data-sd-lb="${esc(x.id)}">${logoLb(x).replace('class="ak-lgo"', 'class="ak-lgo kecil"')}<span><b>${esc(judulCase(x.nama))}</b>${x.kab || x.kota ? `<small>${ikon(IKON_PIN, "currentColor")}${esc(x.kab || x.kota)}</small>` : ""}</span></button>`).join(""); }).join("") || '<p class="ak-khampa">Tidak ada lembaga.</p>'}</div>`; return; }
    const hit = new Map(); L.forEach(x => { const k = SDP.prov ? (x.prov === SDP.prov ? x.kab : null) : x.prov; if (!k) return; const m = hit.get(k) || hit.set(k, {}).get(k); m[x.kategori] = (m[x.kategori] || 0) + 1; });
    const KOL = [["swasta", "Swasta"], ["kementerian-lembaga", "Kementerian dan lembaga"], ["bumn", "BUMN"], ["pemda", "Pemda"], ["perguruan-tinggi", "Perguruan tinggi"]], pakai = new Set(KOL.map(c => c[0]));
    const sel = (m, k) => k === "lain" ? Object.entries(m).reduce((u, [c, n]) => u + (pakai.has(c) ? 0 : n), 0) : m[k] || 0;
    const uk = SDP.uK || "tot", ar = SDP.aK || -1, nilai = (r, k) => k === "nama" ? r.nama : k === "tot" ? r.n : sel(hit.get(r.k) || {}, k);
    const rows = b.rows.filter(r => r.n > 0).sort((p, q) => uk === "nama" ? ar * -p.nama.localeCompare(q.nama, "id") : ar * (nilai(p, uk) - nilai(q, uk)) || q.n - p.n || p.nama.localeCompare(q.nama, "id"));
    const th = (k, lab, ik, w) => `<th scope="col" data-sd-ku="${k}" aria-sort="${uk === k ? (ar > 0 ? "ascending" : "descending") : "none"}" title="${esc(lab)}"><button type="button" aria-label="Urutkan ${esc(lab)}">${ik ? ikon(ik, "currentColor") : esc(lab)}</button></th>`;
    $("akSideT").innerHTML = `<div class="ak-sdleg" aria-label="Keterangan ikon">${KOL.map(([k, l]) => `<span>${ikon((KAT[k] || [])[1] || KAT.riset[1], "currentColor")}${esc(l)}</span>`).join("")}<span>${ikon('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', "currentColor")}Lainnya</span></div><table class="jm-tabel ak-sdtab"><thead><tr>${th("nama", "Provinsi")}${KOL.map(([k, l]) => th(k, l, (KAT[k] || [])[1] || KAT.riset[1])).join("")}${th("lain", "Lainnya", '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>')}${th("tot", "Total")}</tr></thead><tbody>${rows.map(r => { const m = hit.get(r.k) || {}, c = k => { const n = sel(m, k); return `<td>${n ? angka(n) : '<span class="ak-sdtab-0">-</span>'}</td>`; };
      return `<tr data-sd-baris="${esc(r.k)}" tabindex="0"><th scope="row"><span class="ak-sdtab-n">${lambangHtml(lambangUrl(SDP.prov ? "" : r.k, SDP.prov), 24)}<b>${esc(SDP.prov && !/^(kota|kab\.?|kabupaten) /i.test(r.nama) ? "Kab. " + r.nama : r.nama)}</b></span></th>${KOL.map(([k]) => c(k)).join("")}${c("lain")}<td class="ak-sdtab-t">${angka(r.n)}</td></tr>`; }).join("") || '<tr><td colspan="8"><p class="ak-khampa">Tidak ada wilayah.</p></td></tr>'}</tbody></table>`;
  }
  async function terbangKab(kab) { const m = PT.map, a = INTI.lbArr.filter(x => x.prov === SDP.prov && x.kab === kab && Number.isFinite(x.lat)); if (!a.length) return; const lo = a.map(x => x.lon), la = a.map(x => x.lat); m.fitBounds([[Math.min(...lo) - .01, Math.min(...la) - .01], [Math.max(...lo) + .01, Math.max(...la) + .01]], {padding: 80, maxZoom: 11}); }
  const bacaLebar = k => { try { return +localStorage.getItem(LEBAR_KEY[k]) || 0; } catch (e) { return 0; } };
  function aturLebar() { const sw = bacaLebar("side"), dw = bacaLebar("drawer"); if (sw) $("akPita").style.width = sw + "px"; if (dw) $("akDrawer").style.width = Math.max(360, Math.min(innerWidth * .7, dw)) + "px"; }
  function pitaPeta() {
    if (!$("akSideT")) { $("akPita").className = "ak-side"; $("akPita").innerHTML = `<div class="ak-side-label" id="akSideLabel"><button type="button" class="ak-sl-back" id="akSideBack" data-sd-naik="id" hidden title="${esc(t("dir.peta.naik"))}" aria-label="${esc(t("dir.peta.naik"))}">${ikon('<path d="m15 6-6 6 6 6"/>', "currentColor")}</button><b id="akSideJ"></b><span id="akSideN"></span><button type="button" class="ak-sl-lipat" id="akSideLipat" aria-expanded="true" aria-label="${esc(t("dir.peta.lipat"))}" title="${esc(t("dir.peta.lipat"))}">${ikon('<path d="m6 9 6 6 6-6"/>', "currentColor")}</button></div><div class="ak-side-h">
      <div class="ak-sr-w"><label class="ak-cari"><span class="sr">${esc(t("dir.peta.cari"))}</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="akSideQ" type="search" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="akSaran" aria-autocomplete="list" placeholder="${esc(t("dir.peta.cari"))}"></label><div class="ak-saran" id="akSaran" role="listbox" hidden></div></div><div class="ak-ukd" id="akSideUk" hidden><button type="button" class="ak-ukb" aria-haspopup="listbox" aria-expanded="false"><span></span><svg class="ak-panah" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="ak-ukm" role="listbox" hidden></div></div></div><div class="ak-side-t" id="akSideT"></div><div class="ak-sideleg" id="akSideLeg" hidden></div>`;
      $("akPita").insertAdjacentHTML("afterend", '<button type="button" class="ak-side-buka" id="akSideBuka" hidden>Panel</button>');
    }
    if (!$("akGripSide")) { $("akPita").insertAdjacentHTML("beforeend", '<div class="ak-grip" id="akGripSide" data-grip="side" role="separator" aria-orientation="vertical" aria-label="Geser lebar panel"></div>'); $("akDrawer").insertAdjacentHTML("afterbegin", '<div class="ak-grip ak-grip-kiri" data-grip="drawer" role="separator" aria-orientation="vertical" aria-label="Geser lebar profil"></div>'); aturLebar();
      if (innerWidth > 700) import("/inti/panel_geser.js").then(({geserPanel}) => {   /* panel melayang di atas peta wajib bisa digeser (aturan pemilik) */
        $("akDrawer").insertAdjacentHTML("afterbegin", '<div class="ak-dr-g" role="group" aria-label="Geser panel"></div>');
        geserPanel($("akPita"), {kunci: "samping", batas: $("akPita").parentElement}); geserPanel($("akDrawer"), {kunci: "profil", batas: $("akDrawer").parentElement});
        const pp = $("akPtPanel"); if (pp) geserPanel(pp, {kunci: "kabkota", batas: pp.parentElement});
        const kt = $("akPtKontrol"); if (kt) geserPanel(kt, {kunci: "kontrol", batas: kt.parentElement});
      }).catch(() => {}); }
    { const ly = $("akPtLayer"), h = document.querySelector("#akPita .ak-side-h"); if (ly && h && ly.parentElement !== h) h.appendChild(ly); if (ly) for (const [k, t] of [["strat", "Strategis"], ["sensor", "Sensor"], ["lembaga", "Mitra"]]) { const b = ly.querySelector(`[data-ly="${k}"]`); const tn = b && [...b.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (tn) tn.textContent = t; } }
    isiSide();
  }
  async function terbangKe(k) {
    const m = PT.map; if (k === "id") { m.fitBounds([[94, -11.5], [141.5, 6.5]], {padding: padAwal()}); return; }
    const g = await geoProvinsi(), f = g?.features.find(f => String(f.properties.kode) === k); if (f) { const b = bbox(f); m.fitBounds([[b[0], b[1]], [b[2], b[3]]], {padding: 60, maxZoom: 9}); }
  }

  /* ---- choropleth (provinsi atau kab/kota) ---- */
  async function muatKab(kode) { if (!PT.kabCache[kode]) PT.kabCache[kode] = ambilJson(`/geo/kabupaten/${kode}.json`).then(g => g ? g.features.map(f => (f.properties.kode = kode, f)) : []); return PT.kabCache[kode]; }
  function kuantil(v, n = 5) { const s = v.filter(x => x > 0).sort((a, b) => a - b); if (!s.length) return []; return Array.from({length: n - 1}, (_, i) => s[Math.min(s.length - 1, Math.floor(s.length * (i + 1) / n))]); }
  async function petaCho() {
    const m = PT.map, prov = PT.tingkat === "prov", kodes = PT.pulau ? PULAU[PT.pulau] : Object.keys(PROV), tok = ++PT.chot;
    let fs = prov ? ((await geoProvinsi())?.features || []).filter(f => kodes.includes(String(f.properties.kode))) : (await Promise.all(kodes.map(muatKab))).flat();
    if (tok !== PT.chot) return;
    const L = INTI.lbArr.filter(x => x.kategori !== "penerbit" && x.prov), grup = sub1(L, x => prov ? x.prov : (x.kab ? x.prov + "|" + kunciKab(x.kab) : null));
    /* indeks risiko asal dibuang: kesenjangan dan per-juta-penduduk menunggu data METI (F2) */
    const sp = null; if (tok !== PT.chot) return;
    const reg = fs.map(f => { const kode = String(f.properties.kode), key = prov ? kode : kode + "|" + kunciKab(f.properties.kab), a = grup.get(key) || [], e = sp?.get(kode);
      return {f, key, nama: prov ? provT(kode) : f.properties.kab, kode, a, n: a.length, kontak: a.filter(adaKontak).length, pj: e ? a.length / (e.pend / 1e6) : null, risiko: e?.risiko ?? null, top: a.toSorted((p, q) => bobot(q) - bobot(p))[0]}; });
    if (sp) { const pr = r => { const v = reg.map(x => x.risiko).filter(x => x != null).sort((a, b) => a - b); return v.length ? v.filter(x => x <= r).length / v.length : 0; }, pj = reg.map(x => x.pj).filter(x => x != null).sort((a, b) => a - b);
      reg.forEach(x => { x.gap = x.risiko == null || x.pj == null ? null : pr(x.risiko) - pj.filter(v => v <= x.pj).length / pj.length; }); }
    const uk = PT.ukuran, nilai = x => uk === "jumlah" ? x.n : uk === "kontak" ? x.kontak : uk === "perjuta" ? x.pj : x.gap, merah = uk === "gap", pal = merah ? MERAH : BIRU;
    const vals = reg.map(nilai).filter(v => v != null), br = merah ? kuantil(vals.map(v => v + 1)).map(v => v - 1) : kuantil(vals), kelas = v => v == null || (!merah && v <= 0) ? -1 : br.filter(b => v >= b).length;
    reg.forEach(x => { x.v = nilai(x); x.k = kelas(x.v); x.warna = x.k < 0 ? "var(--soft-hijau)" : pal[Math.min(4, x.k)]; });
    PT.reg = reg;
    const feats = reg.map(x => ({type: "Feature", properties: {i: reg.indexOf(x), warna: rv(x.warna)}, geometry: x.f.geometry}));
    m.getSource("cho").setData({type: "FeatureCollection", features: feats});
    const fmt = v => v == null ? "tidak tersedia" : uk === "perjuta" ? fmt1($1) : uk === "gap" ? (v > 0 ? "+" : "") + fmt1($1) : angka(v), sat = {jumlah: "lembaga", kontak: "lembaga berkontak", perjuta: "lembaga per juta penduduk", gap: "selisih persentil risiko dan mitra"}[uk];
    PT.fmt = fmt; PT.sat = sat;
    const punya = reg.filter(x => x.n > 0).length, rank = reg.filter(x => x.v != null).sort((a, b) => b.v - a.v).slice(0, 15), ed = [-Infinity, ...br];
    { const pta = $("akPtIsi")?.closest(".ak-pta"); let lb = pta?.querySelector("#akLegBawah"); if (pta && !lb) { pta.insertAdjacentHTML("beforeend", '<div class="ak-legbawah" id="akLegBawah" aria-label="Legenda peta"></div>'); lb = pta.querySelector("#akLegBawah"); }
      if (lb) lb.innerHTML = `<b>${esc(kapital(sat))} per ${prov ? "provinsi" : "kab/kota"}</b><span><i data-st="background:var(--soft-hijau)"></i>${merah ? "Data tidak tersedia" : "Tidak ada"}</span>${pal.map((c, i) => `<span><i data-st="background:${c}"></i>${i === 0 ? "Terendah" : i === 4 ? "Tertinggi" : br[i - 1] != null ? "dari " + esc(fmt(br[i - 1])) : ""}</span>`).join("")}`; }
    $("akPtIsi").innerHTML = `<p class="ak-rata">Jumlah ${prov ? "provinsi" : "kab/kota"} yang punya lembaga mitra, menurut ukuran yang dipilih.</p>
      <p class="ak-ptcakup"><b>${angka(punya)}</b> dari ${angka(reg.length)} ${prov ? "provinsi" : "kab/kota"} punya minimal satu lembaga mitra</p>
      <div class="ak-legenda2"><span><i data-st="background:var(--soft-hijau)"></i>${merah ? "Data tidak tersedia" : "Tidak ada"}</span>${pal.map((c, i) => `<span><i data-st="background:${c}"></i>${i === 0 ? "Terendah" : i === 4 ? "Tertinggi" : ""}${br[i - 1] != null && i && i < 4 ? "dari " + esc(fmt(br[i - 1])) : ""}</span>`).join("")}</div>
      <ol class="ak-rank">${rank.map(x => `<li><button type="button" data-rg="${reg.indexOf(x)}">${x.top ? logoLb(x.top) : '<span class="ak-klogo kosong" aria-hidden="true">-</span>'}<span><b>${esc(x.nama)}</b><small>${esc(x.top ? x.top.singkatan || x.top.nama : "Belum ada lembaga")}</small></span><em>${esc(fmt(x.v))}</em></button></li>`).join("")}</ol>
      <small class="ak-lper">Satuan: ${esc(sat)}. Sumber: direktori lembaga mitra${sp ? `; penduduk dan indeks risiko dari risiko kecamatan (data ${esc(tglID(rk.hari))})` : ""}; batas wilayah BIG.</small>`;
    $("akPtUkuran").querySelectorAll("button").forEach(b => { b.disabled = !prov && (b.dataset.v === "perjuta" || b.dataset.v === "gap"); });
    segarUk(); $("akSideLeg").hidden = true; const _legLama = `<div class="ak-slbar">${[["var(--soft-hijau)", "Tidak ada"], ...pal.map((c, i) => [c, i === 0 ? "Rendah" : i === 4 ? "Tinggi" : ""])].map(([c, t]) => `<span><i data-st="background:${c}"></i>${t}</span>`).join("")}</div><small>${esc(sat)}</small>`;
    PT.itemsCho = reg.filter(x => x.top && Number.isFinite(x.top.lat)).map(x => ({key: "c:" + x.key, lat: (bbox(x.f)[1] + bbox(x.f)[3]) / 2, lon: (bbox(x.f)[0] + bbox(x.f)[2]) / 2, nama: x.top.singkatan || x.top.nama, tip: x.top.nama, logo: urlOk(x.top.logo), warna: (KAT[x.top.kategori] || [])[2] || "var(--ink2)", w: x.n, label: false, buka: () => bukaDrawer(x.top)}));
    for (const mk of PT.pins.values()) mk.remove(); PT.pins.clear(); gambarPin();
    if (PT.pulau || !prov) { const bs = fs.map(bbox); if (bs.length) m.fitBounds([[Math.min(...bs.map(b => b[0])), Math.min(...bs.map(b => b[1]))], [Math.max(...bs.map(b => b[2])), Math.max(...bs.map(b => b[3]))]], {padding: 40}); }
  }
  function modePeta(cho) {
    PT.mode = cho ? "cho" : "pin"; const m = PT.map; $("akPtPanel").hidden = !cho; if ($("akSideUk")) { $("akSideUk").hidden = !cho; $("akSideLeg").hidden = !cho; } $("akSideMode") && setSeg("akSideMode", cho ? "cho" : "pin");
    for (const id of ["cho-fill", "cho-line"]) m.setLayoutProperty(id, "visibility", cho ? "visible" : "none");
    if (cho) { if (PT.tingkat === "kab" && !PT.pulau) { PT.pulau = "Jawa-Bali"; setSeg("akPtPulau", PT.pulau); } nanti(petaCho); } else segarPeta();
  }
  /* ---- pencarian di peta: lembaga, kampus, sensor, wilayah; indeks dibuat sekali per perubahan data ---- */
  let SR = {k: "", idx: [], aktif: -1, hasil: [], sorot: null, pop: null};
  const SR_GRUP = [["lb", "Lembaga"], ["k", "Kampus"], ["sn", "Sensor"], ["w", "Wilayah"]], SR_KUOTA = {lb: 3, k: 2, sn: 1, w: 2};
  function indeksSaran() {
    const k = INTI.lbArr.length + "|" + Object.keys(INTI.kampusInfo).length + "|" + PT.sensorArr.length; if (SR.k === k) return SR.idx; SR.k = k; const a = [];
    for (const x of INTI.lbArr) if (x.kategori !== "penerbit" && x.nama) { const kat = KAT[x.kategori]?.[0] || x.kategori || "", pv = provT(x.prov); a.push({t: "lb", x, nama: x.nama, sing: x.singkatan || "", meta: [kapital(kat), x.kab].filter(Boolean).join(", "), lat: x.lat, lon: x.lon, h: nrm([x.nama, x.singkatan, x.kab, pv].join(" "))}); }
    for (const [n, v] of Object.entries(INTI.kampusInfo)) a.push({t: "k", k: n, nama: n, sing: "", meta: ["Kampus", v?.kota].filter(Boolean).join(", "), lat: v?.lat, lon: v?.lon, h: nrm([n, v?.kota, provT(v?.prov)].join(" "))});
    for (const s of PT.sensorArr) a.push({t: "sn", s, nama: s.nama || "Sensor", sing: "", meta: ["Sensor", s.jaringan || s.jenis].filter(Boolean).join(", "), lat: s.lat, lon: s.lon, h: nrm([s.nama, s.jaringan, s.jenis].join(" "))});
    for (const [kd, n] of Object.entries(PROV)) a.push({t: "w", kode: kd, nama: n, sing: "", meta: "Provinsi", h: nrm(n)});
    const sudah = new Set(); for (const x of INTI.lbArr) if (x.prov && x.kab && !sudah.has(x.prov + "|" + x.kab)) { sudah.add(x.prov + "|" + x.kab); a.push({t: "w", kode: x.prov, kab: x.kab, nama: x.kab, sing: "", meta: "Kab/kota, " + provT(x.prov), h: nrm(x.kab + " " + provT(x.prov))}); }
    a.forEach(e => { e.n = nrm(e.nama); e.sg = nrm(e.sing); }); return SR.idx = a;
  }
  function cariSaran(q) {
    const qn = nrm(q); if (qn.length < 2) return []; const tok = qn.split(" "), out = [];
    for (const e of indeksSaran()) { let sk; if (e.sg === qn || e.n.startsWith(qn)) sk = 0; else if (e.n.includes(" " + qn)) sk = 1; else if (e.n.includes(qn) || (e.sg && e.sg.includes(qn))) sk = 2; else if (tok.every(w => (" " + e.h).includes(" " + w))) sk = 3; else continue; out.push({e, sk}); }
    out.sort((a, b) => a.sk - b.sk || (b.e.lat != null) - (a.e.lat != null) || a.e.nama.length - b.e.nama.length);
    const pakai = [], sisa = [], n = {}; for (const o of out) { n[o.e.t] = (n[o.e.t] || 0) + 1; (n[o.e.t] <= SR_KUOTA[o.e.t] ? pakai : sisa).push(o); }
    const semua = pakai.concat(sisa.slice(0, Math.max(0, 8 - pakai.length))).map(o => o.e), urut = SR_GRUP.map(g => g[0]);
    return semua.sort((a, b) => urut.indexOf(a.t) - urut.indexOf(b.t));
  }
  const ikonSaran = e => e.t === "lb" ? lgoIkon(chainLogo(e.x), (KAT[e.x.kategori] || KAT.riset)[1], (KAT[e.x.kategori] || [0, 0, "var(--ink2)"])[2], true)
    : e.t === "k" ? lgoIkon([urlOk(logoK[e.k])].filter(Boolean), IK_KAMPUS, "var(--data1)", true)
    : e.t === "sn" ? (() => { const f = SN_KLS.find(x => x[0] === snKls(e.s)) || SN_KLS[1]; return `<span class="ak-sr-sn">${snSvg(f[3], f[2], 20)}</span>`; })()
    : lambangHtml(e.kab ? "" : lambangUrl(e.kode, ""), 24);
  function isiSaran() {
    const box = $("akSaran"), q = $("akSideQ").value; SR.hasil = cariSaran(q); SR.aktif = -1; const buka = qn => { box.hidden = !qn; $("akSideQ").setAttribute("aria-expanded", String(!!qn)); };
    if (nrm(q).length < 2) { box.replaceChildren(); buka(false); return; }
    if (!SR.hasil.length) { box.innerHTML = '<p class="ak-sr-kosong">Tidak ada yang cocok.</p>'; buka(true); return; }
    let g = "", h = ""; SR.hasil.forEach((e, i) => { if (e.t !== g) { g = e.t; h += `<h4 class="ak-sr-h">${SR_GRUP.find(x => x[0] === g)[1]}</h4>`; }
      h += `<button type="button" role="option" id="akSr${i}" data-sr="${i}" aria-selected="false">${ikonSaran(e)}<span><b>${esc(e.nama)}</b><small>${esc(e.meta)}</small></span></button>`; });
    box.innerHTML = h; buka(true);
  }
  function sorotSaran(i) { SR.aktif = i; const box = $("akSaran"); box.querySelectorAll("[data-sr]").forEach(b => b.setAttribute("aria-selected", String(+b.dataset.sr === i)));
    const b = i >= 0 && box.querySelector(`[data-sr="${i}"]`); $("akSideQ").setAttribute("aria-activedescendant", b ? b.id : ""); if (b) { if (b.offsetTop < box.scrollTop) box.scrollTop = b.offsetTop - 4; else if (b.offsetTop + b.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = b.offsetTop + b.offsetHeight - box.clientHeight + 4; } }
  function lepasSorot() { SR.sorot?.remove(); SR.pop?.remove(); SR.sorot = SR.pop = null; }
  function bukaProfilSaran(e) { if (e.t === "lb") bukaLb(e.x); else if (e.t === "k") profilKampus(e.k); else if (e.t === "sn") lembarSensor({id: e.s.id, nama: e.s.nama, jenis: e.s.jenis, jaringan: e.s.jaringan || "", pemilik: e.s.pemilik || "", status: e.s.status || "", ikon: "sn-" + snKls(e.s)}); }
  function pilihSaran(e) {
    const m = PT.map; $("akSaran").hidden = true; $("akSideQ").setAttribute("aria-expanded", "false"); lepasSorot();
    if (e.t === "w") { SDP.prov = e.kode; SDP.kab = e.kab || ""; if (e.kab) terbangKab(e.kab); else terbangKe(e.kode); nanti(isiSide); return; }
    if (!m || !Number.isFinite(e.lat) || !Number.isFinite(e.lon)) { bukaProfilSaran(e); return; }   // tanpa koordinat: langsung profil
    const lebar = innerWidth <= 700 ? {bottom: Math.round(innerHeight * .4)} : {left: Math.round(($("akPita")?.getBoundingClientRect().width || 320) + 24)};
    m.flyTo({center: [e.lon, e.lat], zoom: e.t === "sn" ? 12 : 14, padding: lebar, essential: true});
    const cincin = document.createElement("div"); cincin.className = "ak-sorot"; SR.sorot = new maplibregl.Marker({element: cincin}).setLngLat([e.lon, e.lat]).addTo(m);
    const el = document.createElement("div"); el.className = "ak-sr-pop"; el.innerHTML = `${ikonSaran(e)}<span><b>${esc(e.nama)}</b><small>${esc(e.meta)}</small></span><button type="button" title="Buka profil" aria-label="Buka profil ${esc(e.nama)}">${ikon('<path d="M5 12h14M13 6l6 6-6 6"/>', "currentColor")}</button>`;
    el.addEventListener("click", () => bukaProfilSaran(e));
    SR.pop = new maplibregl.Popup({closeButton: false, closeOnClick: false, offset: 16, maxWidth: "280px", className: "ak-sr-popw"}).setLngLat([e.lon, e.lat]).setDOMContent(el).addTo(m);
  }
  function pasangCariPeta() {
    const q = $("akSideQ"), box = $("akSaran"); let tq = 0;
    q.addEventListener("input", () => { clearTimeout(tq); tq = setTimeout(() => nanti(isiSaran), 120); });
    q.addEventListener("focus", () => { if (nrm(q.value).length >= 2 && box.innerHTML) { box.hidden = false; q.setAttribute("aria-expanded", "true"); } });
    q.addEventListener("keydown", ev => { const n = SR.hasil.length;
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { if (box.hidden) isiSaran(); if (!SR.hasil.length) return; ev.preventDefault(); sorotSaran(ev.key === "ArrowDown" ? (SR.aktif + 1) % SR.hasil.length : (SR.aktif - 1 + SR.hasil.length) % SR.hasil.length); }
      else if (ev.key === "Enter") { if (box.hidden) return; ev.preventDefault(); const e = SR.hasil[SR.aktif >= 0 ? SR.aktif : 0]; if (e) pilihSaran(e); }
      else if (ev.key === "Escape") { if (!box.hidden) { box.hidden = true; q.setAttribute("aria-expanded", "false"); } else { lepasSorot(); q.value = ""; } } });
    box.addEventListener("mousedown", ev => ev.preventDefault());   // fokus tetap di kotak cari
    box.addEventListener("click", ev => { const b = ev.target.closest("[data-sr]"); if (b) pilihSaran(SR.hasil[+b.dataset.sr]); });
    document.addEventListener("click", ev => { if (!ev.target.closest(".ak-sr-w")) { box.hidden = true; q.setAttribute("aria-expanded", "false"); } });
    PT.map.on("dragstart", lepasSorot);
  }
  function chipKategori(el) {
    const ada = x => Number.isFinite(x.lat) && Number.isFinite(x.lon), nk = Object.values(INTI.kampusInfo).filter(v => Number.isFinite(v?.lat)).length;
    const hit = k => INTI.lbArr.filter(x => x.kategori === k).length + (k === "perguruan-tinggi" ? nk : 0);   /* total per kategori, bukan hanya yang berkoordinat */
    const IK_PROY = '<path d="M3 21V9l6 4V9l6 4V5h6v16z"/>', IK_LAIN = '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', IK_LAPIS = '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>';
    const chip = (k, l, n, w, ic) => `<button type="button" data-kk="${k}" aria-pressed="false">${ikon(ic || (KAT[k] || [])[1] || IK_TITIK, w)}<span>${esc(l)}</span><small>${angka(n)}</small></button>`;   /* ikon di tiap chip dan pilihan (aturan pemilik) */
    const kontrol = document.createElement("div"); kontrol.className = "ak-kontrol"; kontrol.id = "akPtKontrol"; kontrol.setAttribute("role", "group"); kontrol.setAttribute("aria-label", t("dir.peta.lapisan"));
    kontrol.innerHTML = `<div class="ak-kontrol-h">${ikon(IK_LAPIS, "currentColor")}<b>${esc(t("dir.peta.lapisan"))}</b></div><div class="ak-kontrol-i"></div>`;   /* kepala = pegangan geser (panel_geser.js) */
    const box = document.createElement("div"); box.className = "ak-kchips"; box.id = "akPtKChip"; box.setAttribute("role", "group"); box.setAttribute("aria-label", t("dir.peta.lapisan"));
    const kats = [...CHIP_KAT, ...Object.keys(hitungLb(x => x.kategori)).filter(k => k !== "penerbit" && !CHIP_KAT.some(c => c[0] === k)).map(k => [k, (KAT[k] || [k])[0]])].filter(([k]) => hit(k)).sort((a, c) => hit(c[0]) - hit(a[0])), tops = kats.slice(0, 5), sisa = kats.slice(5);
    box.innerHTML = chip("", t("dir.peta.semua"), INTI.lbArr.filter(x => x.kategori !== "penerbit").length + nk, "currentColor", IK_SEMUA) + tops.map(([k, l]) => chip(k, ({"swasta": "Swasta", "kementerian-lembaga": "K/L", "ormawa": "Ormawa", "perguruan-tinggi": "Kampus"})[k] || l, hit(k), (KAT[k] || [])[2] || "var(--ink2)")).join("")
      + (sisa.length ? `<button type="button" data-kl="1" aria-expanded="false" aria-haspopup="true">${ikon(IK_LAIN, "currentColor")}<span>${esc(t("dir.peta.lainnya"))}</span><small>${angka(sisa.length)}</small><svg class="ak-panah" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>` : "");   /* proyek punya halaman sendiri (/proyek); tidak dilapis di peta organisasi (pemilik 8 Nov 2026) */
    const menu = document.createElement("div"); menu.className = "ak-kmenu"; menu.id = "akPtKMenu"; menu.hidden = true; menu.setAttribute("role", "group"); menu.setAttribute("aria-label", t("dir.peta.lainnya"));
    menu.innerHTML = sisa.map(([k, l]) => chip(k, l, hit(k), (KAT[k] || [])[2] || "var(--ink2)")).join("");
    kontrol.querySelector(".ak-kontrol-i").append(box, menu); (el.querySelector(".ak-ptaisi") || el).append(kontrol);
    const segar = () => { const pk = b => { const k = b.dataset.kk; b.setAttribute("aria-pressed", String(k === "" ? !PT.kat.size && !PT.lapis.proyek : k === "proyek" ? PT.lapis.proyek : PT.kat.has(k))); }; box.querySelectorAll("button[data-kk]").forEach(pk); menu.querySelectorAll("button").forEach(pk); const lb = box.querySelector("[data-kl]"); if (lb) lb.setAttribute("aria-pressed", String(sisa.some(([k]) => PT.kat.has(k)))); };
    ambilData("proyek").then(d => { PT.proyekArr = dlist(d).filter(x => x?.lokasi && Number.isFinite(x.lokasi.lat)); const s = box.querySelector('[data-kk="proyek"] small'); if (s) s.textContent = angka(PT.proyekArr.length); if (PT.lapis.proyek) nanti(segarPeta); });
    const tutup = () => { menu.hidden = true; box.querySelector("[data-kl]")?.setAttribute("aria-expanded", "false"); };
    const klik = e => { const l = e.target.closest("button[data-kl]"); if (l) { e.stopPropagation(); menu.hidden = !menu.hidden; l.setAttribute("aria-expanded", String(!menu.hidden)); return; } const b = e.target.closest("button[data-kk]"); if (!b) return; const k = b.dataset.kk;
      if (k === "") { PT.kat.clear(); PT.lapis.proyek = false; tutup(); } else if (k === "proyek") PT.lapis.proyek = !PT.lapis.proyek;
      else for (const z of k === "perguruan-tinggi" ? [k, "kampus"] : [k]) PT.kat.has(k) ? PT.kat.delete(z) : PT.kat.add(z);
      segar(); PT.fitKat = !!PT.kat.size; nanti(segarPeta); };
    box.addEventListener("click", klik); menu.addEventListener("click", klik); document.addEventListener("click", e => { if (!menu.hidden && !e.target.closest("#akPtKMenu")) tutup(); });
    segar();
  }
  async function bangunPeta(el) {
    el.innerHTML = `<div class="ak-pta"><div class="ak-pita" id="akPita" role="group" aria-label="Wilayah"></div>
      <div class="ak-ptaisi"><div id="akMap" class="ak-map" role="application" aria-label="Peta lembaga mitra"></div>
        <div class="ak-ptlayer" id="akPtLayer" role="group" aria-label="Lapisan peta"><button type="button" data-ly="pusat" aria-pressed="false" hidden>${ikon(IK_KAMPUS, "currentColor")}Pusat studi</button><button type="button" data-ly="strat" aria-pressed="${PT.lapis.strat}">${ikon(STAR_D, "currentColor")}Partner strategis</button><button type="button" data-ly="sensor" aria-pressed="false" hidden>${ikon(IK_BAR, "currentColor")}Sensor</button>
          <div hidden id="akPtSensW">${htmlPilih("akPtSens", IK_BAR, "Cari jenis sensor")}</div></div>
        <div class="ak-snleg" id="akSnLeg" hidden></div><aside class="ak-ptpanel" id="akPtPanel" hidden><h3>Lembaga di tiap kab/kota</h3>
          ${segHtml("akPtPulau", "Pulau", [["", "Semua pulau"], ...Object.keys(PULAU).map(k => [k, k])])}${segHtml("akPtTingkat", "Tingkat", [["prov", "Provinsi"], ["kab", "Kab/kota"]])}${segHtml("akPtUkuran", "Ukuran", [["jumlah", "Jumlah lembaga"], ["kontak", "Berkontak"], ["perjuta", "Per juta penduduk"], ["gap", "Kesenjangan risiko"]])}
          <div id="akPtIsi">${hantuHtml}</div></aside>
        <dialog class="ak-drawer" id="akDrawer" aria-labelledby="akDrNama"><button type="button" class="ak-drtutup" id="akDrTutup">${ikon('<path d="M6 6l12 12M18 6 6 18"/>', "currentColor")}Tutup</button><div id="akDrIsi"></div></dialog></div></div>`;
    chipKategori(el);
    pitaPeta();
    $("akPita").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches?.("tr[data-sd-baris]")) e.target.click(); });
    { const sr = $("akSideQ")?.closest(".ak-sr-w"); if (sr) { sr.id = "akPtCari"; $("akPtKontrol").querySelector(".ak-kontrol-i").prepend(sr); } }   /* kotak cari satu panel dengan chip kategori (tiru Posko), tetap ada walau panel dilipat */
    try { await muatMapLib(); } catch (e) { $("akMap").innerHTML = '<p class="ak-khampa">Peta tidak bisa dimuat. Periksa koneksi lalu muat ulang.</p>'; return; }
    const gelap = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    const m = PT.map = new maplibregl.Map({container: "akMap", style: "https://tiles.openfreemap.org/styles/" + (gelap ? "dark" : "positron"), bounds: [[94, -11.5], [141.5, 6.5]], fitBoundsOptions: {padding: padAwal()}, minZoom: 3, maxZoom: 16, dragRotate: false, pitchWithRotate: false,
      attributionControl: {compact: true, customAttribution: "Batas wilayah BIG"}});
    m.addControl(new maplibregl.NavigationControl({showCompass: false}), "bottom-right"); m.addControl(new maplibregl.GeolocateControl({positionOptions: {enableHighAccuracy: false}}), "bottom-right");
    PT.chot = 0; m.once("load", () => { m.resize(); sembunyikanJalan(m); redamLuar(m); if (!PT.fitStrat) m.fitBounds([[94, -11.5], [141.5, 6.5]], {padding: padAwal(), animate: false}); }); taruhSeg("peta"); new ResizeObserver(() => m.resize()).observe($("akMap"));
    pasangPilih("akPtSens", {semua: "Semua jenis sensor", nilai: () => PT.sens, opsi: () => Object.entries(sub1(PT.sensorArr, s => s.jenis)).map(([k, a]) => [k, kapital(k), a.length]).sort((a, b) => b[2] - a[2]), pilih: v => { PT.sens = v; nanti(segarPeta); }});
    $("akPtLayer").addEventListener("click", e => { const b = e.target.closest("[data-ly]"); if (!b) return; PT.lapis[b.dataset.ly] = !PT.lapis[b.dataset.ly]; if (b.dataset.ly === "strat") { try { const u = new URL(location.href); PT.lapis.strat ? u.searchParams.delete("strat") : u.searchParams.set("strat", "0"); history.replaceState(null, "", u); } catch (er) {} } b.setAttribute("aria-pressed", String(PT.lapis[b.dataset.ly]));
      $("akPtSensW").hidden = !PT.lapis.sensor; if (b.dataset.ly === "pusat" && PT.lapis.pusat && !PT.pusatArr.length) ambilData("pusat_studi").then(d => { PT.pusatArr = dlist(d).filter(x => x && x.nama && x.nama_terverifikasi === true); nanti(segarPeta); }); nanti(segarPeta); });
    const lipat = v => { SDP.lipat = v; $("akPita").classList.toggle("lipat", v); $("akSideLabel").classList.toggle("lipat", v); $("akSideLipat").setAttribute("aria-expanded", String(!v)); $("akSideBuka").hidden = true; setTimeout(() => m.resize(), 250); };
    $("akSideLabel").addEventListener("click", e => { if (e.target.closest("#akSideLipat")) lipat(!SDP.lipat); });   /* kepala = pegangan geser; hanya tombol lipat yang melipat */

    pasangCariPeta();
    $("akPita").addEventListener("click", e => {
      const u = e.target.closest("[data-sd-urut]"); if (u) { const k = u.dataset.sdUrut; SDP.arah = SDP.urut === k ? -SDP.arah : (k === "nama" ? 1 : -1); SDP.urut = k; document.querySelectorAll("#akSideT th").forEach(th => { const ik = th.querySelector("[data-sd-urut]")?.dataset.sdUrut, on = ik === k; th.setAttribute("aria-sort", on ? (SDP.arah > 0 ? "ascending" : "descending") : "none"); const i = th.querySelector("i"); if (i) i.innerHTML = on ? (SDP.arah > 0 ? "&#9650;" : "&#9660;") : ""; }); nanti(isiSide); return; }
      const n = e.target.closest("[data-sd-naik]"); if (n) { if (n.dataset.sdNaik === "id") { SDP.prov = ""; SDP.kab = ""; terbangKe("id"); } else { SDP.kab = ""; terbangKe(SDP.prov); } SDP.q = ""; $("akSideQ").value = ""; nanti(isiSide); return; }
      const ku = e.target.closest("[data-sd-ku]"); if (ku) { const k = ku.dataset.sdKu; SDP.aK = (SDP.uK || "tot") === k ? -(SDP.aK || -1) : (k === "nama" ? 1 : -1); SDP.uK = k; isiSide(); return; }
      const r = e.target.closest("[data-sd-baris]"); if (r) { const k = r.dataset.sdBaris; SDP.q = ""; $("akSideQ").value = ""; if (!SDP.prov) { SDP.prov = k; terbangKe(k); } else { SDP.kab = k; terbangKab(k); } nanti(isiSide); return; }
      const l = e.target.closest("[data-sd-lb]"); if (l) { const x = INTI.lbMap.get(l.dataset.sdLb); if (x) bukaDrawer(x); } });
    const seg = (id, k) => $(id).addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b || b.disabled) return; PT[k] = b.dataset.v; setSeg(id, b.dataset.v);
      if (k === "tingkat" && b.dataset.v === "kab" && !PT.pulau) { PT.pulau = "Jawa-Bali"; setSeg("akPtPulau", PT.pulau); } if (k === "tingkat" && b.dataset.v === "kab" && (PT.ukuran === "perjuta" || PT.ukuran === "gap")) { PT.ukuran = "jumlah"; setSeg("akPtUkuran", "jumlah"); } nanti(petaCho); });
    seg("akPtPulau", "pulau"); seg("akPtTingkat", "tingkat"); seg("akPtUkuran", "ukuran");
    $("akPtIsi").addEventListener("click", e => { const b = e.target.closest("[data-rg]"); const r = b && PT.reg?.[+b.dataset.rg]; if (r) { const bb = bbox(r.f); m.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], {padding: 60, maxZoom: 10}); } });
    $("akDrTutup").addEventListener("click", tutupDrawer);
    $("akSnLeg").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-snlipat]")) { e.preventDefault(); e.target.click(); } });
    $("akSnLeg").addEventListener("click", e => { if (e.target.closest("[data-snlipat]")) { PT.snLipat = !PT.snLipat; segarSnLeg(); return; } const b = e.target.closest("[data-sn]"); if (!b) return; const id = b.dataset.sn; PT.snOff.has(id) ? PT.snOff.delete(id) : PT.snOff.add(id); b.setAttribute("aria-pressed", String(!PT.snOff.has(id))); const t = ++snTok; nanti(() => { if (t === snTok) m.getSource("sns")?.setData(geoSens()); }); });
    const pasangLapis = () => {
      m.addSource("pts", {type: "geojson", data: geoPts([])}); m.addSource("sns", {type: "geojson", data: geoSens()}); m.addSource("cho", {type: "geojson", data: {type: "FeatureCollection", features: []}});
      m.addLayer({id: "cho-fill", type: "fill", source: "cho", layout: {visibility: "none"}, paint: {"fill-color": ["get", "warna"], "fill-opacity": 0}});   // pemilik: tanpa warna sebaran; lapisan tetap untuk tip wilayah
      m.addLayer({id: "cho-line", type: "line", source: "cho", layout: {visibility: "none"}, paint: {"line-color": rv("var(--data5)"), "line-opacity": .9, "line-width": ["interpolate", ["linear"], ["zoom"], 4, 1.3, 8, 2.2]}});   // batas wilayah selalu terlihat
      m.addLayer({id: "cho-sorot", type: "line", source: "cho", filter: ["==", ["get", "i"], -1], paint: {"line-color": rv("var(--sorot)"), "line-width": 2.6}});   // wilayah di bawah kursor
      SN_KLS.forEach(x => snIkon(m, x[0]));
      m.addLayer({id: "sns-dot", type: "symbol", source: "sns", layout: {visibility: "none", "icon-image": ["get", "ikon"], "icon-size": ["interpolate", ["linear"], ["zoom"], 3, .26, 6, .38, 9, .56, 12, .8], "icon-allow-overlap": true, "icon-ignore-placement": true}});
      m.addLayer({id: "pts-dot", type: "circle", source: "pts", paint: {"circle-color": ["get", "warna"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 3, 10, 6], "circle-stroke-color": rv("var(--on-brand)"), "circle-stroke-width": 1, "circle-opacity": ["get", "op"]}});
    };
    m.on("load", () => {
      pasangLapis();
      PT.siap = true; segarPeta(); nanti(() => modePeta(true)); nanti(() => modePeta(true));
      m.on("moveend", jadwalPin);
      m.on("mousemove", "pts-dot", e => { const i = PT.items.find(x => x.key === e.features[0].properties.key); m.getCanvas().style.cursor = "pointer"; tipPeta(e, i && `<b>${esc(i.sub)}</b><span>${esc(i.tip)}</span>`); });
      m.on("mouseleave", "pts-dot", () => { m.getCanvas().style.cursor = ""; $("akTip").hidden = true; });
      m.on("click", "pts-dot", e => PT.items.find(x => x.key === e.features[0].properties.key)?.buka());
      m.on("mousemove", "sns-dot", e => { m.getCanvas().style.cursor = "pointer"; tipPeta(e, tipSensor(e.features[0].properties)); });
      m.on("mouseleave", "sns-dot", () => { m.getCanvas().style.cursor = ""; $("akTip").hidden = true; });
      m.on("click", "sns-dot", e => lembarSensor(e.features[0].properties));
      m.on("mousemove", "cho-fill", e => { if (e.originalEvent?.target?.closest?.(".maplibregl-marker")) { $("akTip").hidden = true; return; }   // kursor di atas pin: tip wilayah tidak muncul
        const titik = ["sns-dot", "pts-dot"].filter(l => m.getLayer(l)); if (titik.length && m.queryRenderedFeatures(e.point, {layers: titik}).length) return;   // titik sensor/lembaga di atas wilayah: tip titik yang menang
        const i = e.features[0].properties.i, r = PT.reg?.[i]; m.setFilter("cho-sorot", ["==", ["get", "i"], i]); if (r) tipPeta(e, tipWilayah(r)); });
      m.on("mouseleave", "cho-fill", () => { $("akTip").hidden = true; m.setFilter("cho-sorot", ["==", ["get", "i"], -1]); });
      ambilData("pusat_studi").then(d => { PT.pusatArr = dlist(d).filter(x => x && x.nama && x.nama_terverifikasi === true); nanti(segarPeta); });
    });
    m.on("style.load", () => { if (!PT.siap) return; pasangLapis(); segarPeta(); nanti(() => modePeta(true)); });
    /* tema terang/gelap: gaya dasar diganti (diff:false) lalu lapisan dipasang ulang pada style.load */
    const gelapKini = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    let gelapPeta = gelapKini(); const gantiGayaPeta = () => { const g = gelapKini(); if (g === gelapPeta) return; gelapPeta = g; PT.siap && m.setStyle("https://tiles.openfreemap.org/styles/" + (g ? "dark" : "positron"), {diff: false}); };
    new MutationObserver(gantiGayaPeta).observe(document.documentElement, {attributes: true, attributeFilter: ["data-theme"]}); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", gantiGayaPeta);
  }

  /* ---- tab Lembaga: tiga sub-tampilan, dibangun saat dibuka ---- */
  const SUBL = {sensus: ["akLbSensus", el => import("/sensus_org.js").then(m => m.bangunSensus(el))], peta: ["akLbPeta", bangunPeta], daftar: ["akLbDaftar", bangunDaftarLb], proyek: ["akLbProyek", bangunProyek]}, subLBangun = {};
  function taruhSeg(v) { const seg = $("akLS"), isi = $("akLbPeta")?.querySelector(".ak-ptaisi"); if (!seg) return; $("akv-lembaga").classList.toggle("ak-lbpeta", v === "peta"); }
  function subLb(v) {
    if (v === "analisa" || v === "proyek") v = "daftar";
    INTI.lbSub = v; setSeg("akLS", v); taruhSeg(v);
    for (const [k, [id]] of Object.entries(SUBL)) $(id).hidden = k !== v;
    if (!subLBangun[v]) { subLBangun[v] = true; nanti(() => SUBL[v][1]($(SUBL[v][0]))); }
    dpSegarkan();
  }
  function bangunLembaga(p, d) {
    indeksLb(d); Object.keys(subLBangun).forEach(k => delete subLBangun[k]); pjSiap = false; Object.assign(LB, {katSet: new Set(), q: "", fs: {prov: new Set(), skala: new Set(), bidang: new Set()}, kat: "", sub: "", sensor: false, hal: 1}); lbMs(); PT.map?.remove(); Object.assign(PT, {map: null, siap: false, pins: new Map(), mode: "pin"}); tutupDrawerAman(); Object.assign(PJ, {q: "", prov: "", donor: "", sektor: "", hal: 1});
    p.innerHTML = `${segHtml("akLS", "Sub-tampilan lembaga", [["sensus", "Sensus", IK_BAR], ["peta", "Peta", IKON_PIN], ["daftar", "Daftar", IK_GEDUNG]])}<div id="akLbSensus" class="ak-tampilan"></div><div id="akLbPeta" class="ak-tampilan" hidden></div><div id="akLbDaftar" class="ak-tampilan" hidden></div><div id="akLbAnalisa" class="ak-tampilan" hidden></div><div id="akLbProyek" class="ak-tampilan" hidden></div>`;
    $("akLS").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (b) subLb(b.dataset.v); });
    subLb(INTI.lbSub);
  }
  function kartuLb(x, i) {
    const [kl, ik, w] = KAT[x.kategori] || [x.kategori, KAT.riset[1], "var(--ink2)"], lok = kabProv(x), tel = strs(x.telepon)[0], wa = strs(x.wa)[0], em = strs(x.email).filter(emailOk)[0], web = urlOk(x.web), pt = urlPeta(x) && (x.alamat || Number.isFinite(x.lat)) ? urlPeta(x) : "";
    const q = (href, ikp, lab, ext) => `<a class="ak-qk" href="${esc(href)}"${ext ? ` ${LUAR}` : ""} title="${esc(lab)}" aria-label="${esc(lab)}">${ikon(ikp, "currentColor")}</a>`;
    const qs = [tel && q(telHref(tel), IK_TEL, "Telepon " + telF(tel)), wa && q(waHref(wa), IK_WA, "WhatsApp " + telF(wa), 1), em && q("mailto:" + em, IKON_MAIL, "Email " + em), web && q(web, IKON_WEB, "Situs " + urlHost(web), 1), pt && q(pt, IKON_PIN, "Buka di Google Maps", 1)].filter(Boolean).join("");
    return `<article class="ak-org" role="button" tabindex="0" data-li="${i}" aria-label="Buka profil ${esc(x.nama)}">${cekPola(x.id, INTI.dpl.has(x.id))}
      <div class="ak-orghead">${denganBintang(lgoIkon(chainLogo(x), ik, w), "L:" + x.id)}<div><h3>${esc(judulCase(x.nama))}${x.singkatan && nrm(x.singkatan) !== nrm(x.nama) && !nrm(x.nama).includes(nrm(x.singkatan)) ? ` <span>(${esc(x.singkatan)})</span>` : ""}</h3></div></div>
      ${ket(ringkasLb(x), 3)}${qs ? `<div class="ak-qrow">${qs}</div>` : ""}<div class="ak-pil ak-mps">${pilMini(ik, kl, w)}${pilLok(x)}${izinPilLb(x)}${pilMitra(x)}${x.didirikan ? pilMini(IKL.tahun, "Sejak " + String(x.didirikan).slice(0, 4)) : ""}${terhLb(x.id)[0] ? pilMini(IK_ORANG, angka(terhLb(x.id)[0]) + " pakar") : ""}${pilContoh(x)}</div></article>`;
  }
  const stLabel = t => { const k = String(t || "").toLowerCase().trim(); return k ? (STATUS_ID[k]?.[0] || kapital(k)) : ""; };
  return {bangunLembaga, bangunPeta, bangunDaftarLb, bangunProyek, gambarLb, gambarPj, subLb};
}
