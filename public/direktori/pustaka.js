/* /direktori, modul "pustaka": Pustaka (dokumen, buku, berita).
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, BR, BRPER, FOTO_PAKAR, GL, IKJ, IKL, IKON_PIN, IKON_WEB, IK_GEDUNG, IK_KORAN, IK_LUAR, IK_ORANG, IN, KAT, LUAR, MSG, SEKTOR, ambilData, angka, aplikasiPre, bagB, batang, bersihWiki, buka, bukaLb, bukaSheet, cariKotak, cocokGL, dalam, dlist, esc, foto, fotoTk, gulirKe, hampa, hantuHtml, hrefAttr, htmlPilih, ikon, indeksLb, kapital, kosongHtml, lgoIkon, logoK, logoLb, logoOrg, msAda, msChips, msPilih, msTandai, namaGL, namaLb, namaSektor, nanti, navHal, nrm, pasangHal, pilContoh, pilSektor, potong, provT, segHtml, setSeg, sheetTk, strs, sumberRapi, tampil, tautanLuar, tglID, urlOk, wilDok} = INTI;
  const urlDok = d => /^\/pustaka\?id=[\w%.-]+$/.test(d.url || "") ? d.url : urlOk(d.url) || urlOk(d.sumber_url);
  /* ---- gelombang 2: tokoh publik, pustaka, profil wilayah ---- */
  const wilKunci = (p, k) => k ? p + "|" + k : p;
  const wilTeks = w => { const [p, k] = String(w).split("|"); return k ? `${k}, ${provT(p)}` : provT(p); };

  /* ---- pustaka dokumen ---- */
  const PU = {fs: {jenis: new Set(), prov: new Set(), tahun: new Set()}, q: "", hal: 1}, PUPER = 25, JENIS_DOK = ["regulasi", "KRB", "RPB", "renkon", "R3P", "Jitupasna", "laporan kejadian", "kajian", "SOP", "rencana aksi"];
  function gambarPu(gulir) {
    INTI.puHasil = INTI.puArr.filter(d => dalam(PU.fs.jenis, [d.jenis]) && dalam(PU.fs.prov, wilDok(d).map(w => String(w.prov))) && dalam(PU.fs.tahun, [String(d.tahun)]) && (!GL.r || cocokGL(strs(d.sektor))) && (!PU.q || d._cari.includes(PU.q.toLowerCase())));
    const n = INTI.puHasil.length, a = (PU.hal - 1) * PUPER;
    $("akPuJ").innerHTML = `<b>${angka(n)}</b> dokumen${glT()}${msAda("pu") ? " " + msChips("pu") : ""}`; msTandai("pu");
    $("akPuL").innerHTML = n ? `<ul class="ak-dokl">${INTI.puHasil.slice(a, a + PUPER).map(d => { const u = urlDok(d), wl = wilDok(d).slice(0, 3);
      return `<li class="ak-dokr"${u ? ` role="link" tabindex="0" ${hrefAttr(u)}` : ""}><span class="ak-dikon" aria-hidden="true">${ikon('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>', "currentColor")}</span><div class="ak-dokm"><b>${u ? tautanLuar(u, esc(d.judul)) : esc(d.judul)}</b><div class="ak-pil"><span class="ak-prodi">${esc(kapital(d.jenis || "dokumen"))}</span>${d.tahun ? `<span class="ak-lper">${esc(d.tahun)}</span>` : ""}${wl.map(w => `<button type="button" class="ak-pk" data-wl="${esc(wilKunci(String(w.prov), w.kab || ""))}">${esc(wilTeks(wilKunci(String(w.prov), w.kab || "")))}</button>`).join("")}${pilContoh(d)}</div></div>${u ? `<a class="ak-rbtn ak-rbtn-b" href="${esc(u)}" ${LUAR}>Buka</a>` : ""}</li>`; }).join("")}</ul>` : hampa("dokumen");
    $("akPuH").innerHTML = navHal(PU.hal, n, PUPER, "dokumen");
    if (gulir) gulirKe("akPuJ");
  }
  function bangunPustaka(p, d) {
    INTI.puArr = dlist(Array.isArray(d) ? d : d?.dokumen).filter(x => x && x.judul).map(x => Object.assign(x, {_cari: [x.judul, x.jenis, ...wilDok(x).map(w => w.kab)].filter(Boolean).join(" ").toLowerCase()})).sort((a, b) => (b.tahun || 0) - (a.tahun || 0));
    Object.assign(PU, {fs: {jenis: new Set(), prov: new Set(), tahun: new Set()}, q: "", hal: 1}); MSG.pu = {st: PU.fs, f: ["jenis", "prov", "tahun"], h: () => { PU.hal = 1; }, g: () => gambarPu(false), lab: (f, v) => f === "prov" ? provT(v) : String(v)};
    const hit = f => { const n = {}; INTI.puArr.forEach(x => { for (const k of [].concat(f(x))) if (k) n[k] = (n[k] || 0) + 1; }); return n; }, nJ = hit(x => x.jenis), nP = hit(x => wilDok(x).map(w => String(w.prov))), nT = hit(x => x.tahun);
    p.innerHTML = `${segHtml("akPuS", "Sub-tampilan pustaka", [["buku", "Buku", IKJ], ["dok", "Dokumen", IKJ]])}<div id="akPuDok" class="ak-tampilan" hidden></div><div id="akPuBuku" class="ak-tampilan"></div>`;
    $("akPuS").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b) return; setSeg("akPuS", b.dataset.v); $("akPuDok").hidden = b.dataset.v !== "dok"; $("akPuBuku").hidden = b.dataset.v !== "buku"; if (b.dataset.v === "buku" && !$("akBkJ")) nanti(() => bangunBuku($("akPuBuku"))); });
    $("akPuDok").innerHTML = `<div class="ak-saring"><div class="ak-alat">${cariKotak("akPuQ", "Cari judul atau kab/kota")}</div><div class="ak-baris ak-baris3">${htmlPilih("akPuJn", IKL.jenis, "Cari jenis dokumen")}${htmlPilih("akPuP", IKON_PIN, "Cari provinsi")}${htmlPilih("akPuT", IKL.tahun, "Cari tahun")}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akPuJ"></h2><div id="akPuL"></div><nav id="akPuH" class="ak-hal" aria-label="Halaman daftar dokumen" aria-live="polite"></nav></div>`;
    const jalan = () => { const t = ++INTI.putok; nanti(() => { if (t === INTI.putok) gambarPu(false); }); }, ubah = (k, v) => { PU[k] = v; PU.hal = 1; jalan(); };
    msPilih("akPuJn", "pu", "jenis", {semua: "Semua jenis", opsi: () => JENIS_DOK.map(j => [j, j, nJ[j] || 0]).concat(Object.entries(nJ).filter(([j]) => !JENIS_DOK.includes(j)).map(([j, c]) => [j, kapital(j), c]))});
    msPilih("akPuP", "pu", "prov", {semua: "Semua provinsi", opsi: () => Object.entries(nP).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, provT(v), c])});
    msPilih("akPuT", "pu", "tahun", {semua: "Semua tahun", opsi: () => Object.entries(nT).sort((a, b) => b[0] - a[0]).map(([v, c]) => [v, v, c])});
    let tt = 0; $("akPuQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => ubah("q", e.target.value.trim()), 250); });
    pasangHal("akPuH", h => { PU.hal = h; gambarPu(true); });
    gambarPu(false);
  }

  /* ---- berita (L4B): daftar kartu bergaya portal berita, tertaut ke entitas ---- */
  const KAT_BERITA = ["kerja sama", "bantuan dan respons", "peluncuran inovasi", "uji dan penerapan", "pendanaan dan hibah", "penghargaan", "penunjukan jabatan", "kebijakan", "riset dan publikasi", "hukum dan izin", "lainnya"];
  const JENIS_ENT = {lembaga: "Lembaga", tokoh: "Tokoh", pakar: "Pakar", inovasi: "Inovasi"};
  const entBr = e => { if (!e) return null; if (e.jenis === "lembaga") { const x = INTI.lbMap.get(e.id); return x && {nama: x.nama, logo: logoLb(x), buka: () => bukaLb(x)}; }
    if (e.jenis === "tokoh") { const x = INTI.tkArr.find(t => t.id === e.id); return x && {nama: x.nama, logo: `<span class="ak-sosok">${fotoTk(x)}</span>`, buka: () => sheetTk(x)}; }
    if (e.jenis === "pakar") { const o = INTI.peta.get(e.id); return o && {nama: o[1], logo: `<span class="ak-sosok">${foto(o)}</span>`, buka: () => buka(o)}; }
    if (e.jenis === "inovasi") return {nama: "Inovasi", logo: `<span class="ak-klogo kosong" aria-hidden="true">${ikon(KAT.inovasi[1], "currentColor")}</span>`, buka: () => { IN.q = ""; tampil("inovasi"); }}; return null; };
  function kartuBr(b, i) {
    const u = urlOk(b.url), foto = urlOk(INTI.BFOTO?.[b.id]?.foto_url || b.foto_url), ents = dlist(b.entitas).map((e, idx) => [idx, entBr(e)]).filter(q => q[1]);
    /* entitas sejenis yang banyak diringkas jadi satu chip ("Basarnas (6 kantor)") */
    const grp = new Map(); ents.forEach(q => { const k = /^kantor sar/i.test(q[1].nama) ? "Basarnas" : q[1].nama.split(" ").slice(0, 2).join(" "); (grp.get(k) || grp.set(k, []).get(k)).push(q); });
    const chips = []; grp.forEach((a, k) => { if (a.length >= 3) chips.push({idx: a[0][0], e: a[0][1], label: k === "Basarnas" ? `Basarnas (${a.length} kantor)` : `${k} (${a.length})`}); else a.forEach(q => chips.push({idx: q[0], e: q[1], label: q[1].nama})); });
    const th = foto ? `<img src="${esc(foto)}" alt="" loading="lazy" referrerpolicy="no-referrer" width="40" height="40" decoding="async">` : (chips[0] ? chips[0].e.logo : ikon(IK_KORAN, "currentColor"));
    const rg = b.ringkas && !/memberitakan|diberitakan/i.test(b.ringkas) && nrm(b.ringkas) !== nrm(b.judul) ? b.ringkas : "";
    return `<article class="ak-brk2"${u ? ` role="link" tabindex="0" ${hrefAttr(u)}` : ""}><span class="ak-brk2-t${foto ? " foto" : ""}">${th}</span><div class="ak-brk2-m"><h3>${esc(b.judul)}</h3>
      <div class="ak-brk2-meta">${[b.media, tglID(b.tanggal)].filter(Boolean).map(esc).join(", ")}${b.kategori ? `<span class="ak-mp ak-mp-kat">${esc(kapital(b.kategori))}</span>` : ""}${pilContoh(b)}</div>${rg ? `<p class="ak-brk2-r">${esc(rg)}</p>` : ""}
      <div class="ak-brk2-e">${chips.slice(0, 3).map(c => `<button type="button" class="ak-brk2-c" data-bre="${i}:${c.idx}" title="${esc(c.e.nama)}">${c.e.logo}<span>${esc(potong(c.label, 30))}</span></button>`).join("")}${chips.length > 3 ? `<span class="ak-r ak-r-n">+${chips.length - 3}</span>` : ""}${strs(b.sektor).slice(0, 2).map(r => pilSektor(r)).join("")}</div></div>
      ${u ? `<span class="ak-brk2-x" aria-hidden="true">${ikon(IK_LUAR, "currentColor")}</span>` : ""}</article>`;
  }
  function gambarBr(gulir) {
    const q = BR.q.toLowerCase();
    INTI.brHasil = INTI.brArr.filter(b => dalam(BR.fs.kat, [b.kategori]) && dalam(BR.fs.media, [b.media]) && (!GL.r || cocokGL(strs(b.sektor))) && (!BR.ent || dlist(b.entitas).some(e => e.jenis + ":" + e.id === BR.ent)) && dalam(BR.fs.jenis, dlist(b.entitas).map(e => e.jenis))
      && (!BR.dari || String(b.tanggal) >= BR.dari) && (!BR.sampai || String(b.tanggal).slice(0, 10) <= BR.sampai) && (!q || b._cari.includes(q)));
    const n = INTI.brHasil.length, a = (BR.hal - 1) * BRPER, e = BR.ent ? entBr({jenis: BR.ent.split(":")[0], id: BR.ent.slice(BR.ent.indexOf(":") + 1)}) : null;
    $("akBrJ").innerHTML = `<b>${angka(n)}</b> berita${glT()}${msAda("br") ? " " + msChips("br") : ""}${e ? ` tentang ${esc(e.nama)} <button type="button" class="ak-pk" data-brlepas="1">Lepas saringan</button>` : ""}`;
    $("akBrL").innerHTML = n ? `<div class="ak-brlist">${INTI.brHasil.slice(a, a + BRPER).map((b, j) => kartuBr(b, a + j)).join("")}</div>` : hampa("berita");
    $("akBrH").innerHTML = navHal(BR.hal, n, BRPER, "berita");
    msTandai("br"); if (gulir) gulirKe("akBrJ");
  }
  async function bangunBerita(p, d) {
    if (!INTI.lbArr.length) { const l = await ambilData("lembaga"); if (l) indeksLb(l); }
    if (!INTI.tkArr.length) { const t = await ambilData("tokoh"); if (t) INTI.tkArr = dlist(Array.isArray(t) ? t : t?.tokoh); }
    INTI.brArr = dlist(Array.isArray(d) ? d : d?.berita).filter(b => b && b.judul).map((b, i) => Object.assign(b, {_i: i, _cari: [b.judul, b.ringkas, b.media].filter(Boolean).join(" ").toLowerCase()})).sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
    const ent = BR.ent; Object.assign(BR, {fs: {kat: new Set(), jenis: new Set(), media: new Set()}, dari: "", sampai: "", q: "", hal: 1, ent}); MSG.br = {st: BR.fs, f: ["kat", "jenis", "media"], h: () => { BR.hal = 1; }, g: () => gambarBr(false), lab: (f, v) => f === "jenis" ? (JENIS_ENT[v] || v) : kapital(String(v))};
    const nM = {}; INTI.brArr.forEach(b => { if (b.media) nM[b.media] = (nM[b.media] || 0) + 1; }); const nK = {}; INTI.brArr.forEach(b => { if (b.kategori) nK[b.kategori] = (nK[b.kategori] || 0) + 1; });
    p.innerHTML = `<div class="ak-saring"><div class="ak-alat">${cariKotak("akBrQ", "Cari judul, ringkasan, atau media")}</div>
      <div class="ak-baris ak-baris3">${htmlPilih("akBrK", IKL.jenis, "Cari kategori")}${htmlPilih("akBrE", IK_GEDUNG, "Cari jenis entitas")}${htmlPilih("akBrM", IKJ, "Cari media")}</div>
      <div class="ak-baris"><label class="ak-tgl"><span>Dari tanggal</span><input id="akBrDr" type="date"></label><label class="ak-tgl"><span>Sampai tanggal</span><input id="akBrSd" type="date"></label></div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akBrJ"></h2><div id="akBrL"></div><nav id="akBrH" class="ak-hal" aria-label="Halaman daftar berita" aria-live="polite"></nav></div>`;
    const jalan = () => { const t = ++INTI.brtok; nanti(() => { if (t === INTI.brtok) gambarBr(false); }); }, ubah = (k, v) => { BR[k] = v; BR.hal = 1; jalan(); };
    msPilih("akBrK", "br", "kat", {semua: "Semua kategori", opsi: () => KAT_BERITA.filter(k => nK[k]).map(k => [k, kapital(k), nK[k]])});
    msPilih("akBrE", "br", "jenis", {semua: "Semua entitas", opsi: () => Object.entries(JENIS_ENT).map(([k, l]) => [k, l, INTI.brArr.filter(b => dlist(b.entitas).some(e => e.jenis === k)).length])});
    msPilih("akBrM", "br", "media", {semua: "Semua media", opsi: () => Object.entries(nM).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, v, c])});
    $("akBrDr").addEventListener("change", e => ubah("dari", e.target.value)); $("akBrSd").addEventListener("change", e => ubah("sampai", e.target.value));
    let tt = 0; $("akBrQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => ubah("q", e.target.value.trim()), 250); });
    pasangHal("akBrH", h => { BR.hal = h; gambarBr(true); });
    $("akBrL").addEventListener("click", e => { const b = e.target.closest("[data-bre]"); if (!b) return; const [i, j] = b.dataset.bre.split(":").map(Number); entBr(dlist(INTI.brHasil[i]?.entitas)[j])?.buka(); });
    $("akBrJ").addEventListener("click", e => { if (e.target.closest("[data-brlepas]")) { BR.ent = ""; BR.hal = 1; jalan(); } });
    gambarBr(false);
  }
  /* ---- buku: sub-tampilan di tab Pustaka ---- */
  const BK = {jenis: "", akses: "", tahun: "", penerbit: "", q: "", hal: 1}, BKPER = 18;
  const ringkasBk = b => { const t = bersihWiki(b.ringkas || ""); return t && !/^karya jenis\b.*dicatat dari katalog/i.test(t) && !/^karya jenis\b/i.test(t) ? t : ""; };
  const smpBk = b => { const r = strs(b.sektor)[0], [rl, rd, rw] = SEKTOR[r] || ["", "", "var(--data1)"], u = urlOk(b.sampul_url) || (() => { const f = String(b.sampul_lokal || "").split("/").pop(); return /^[a-f0-9]{16,64}\.(png|jpe?g|webp)$/.test(f) ? "/api/direktori/gambar/" + f : ""; })();
    return `<span class="ak-bsmp" data-st="--w0:${rw}">${rd ? ikon(rd, "currentColor").replace('class="ak-ikon"', 'class="ak-ikon ak-bsmp-ik"') : ""}<b>${esc(b.judul)}</b><small>${esc(b.penerbit || "")}</small>${u ? `<img class="ak-bsmp-img" src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" width="120" height="160" decoding="async">` : ""}</span>`; };
  const penulisBk = (b, semua) => { const pn = dlist(b.penulis), tampil = semua ? pn : pn.slice(0, 1), tt = p => p.pakar_id && INTI.peta.has(p.pakar_id) ? `<button type="button" class="ak-pk" data-pk="${esc(p.pakar_id)}">${esc(p.nama)}</button>` : p.tokoh_id ? `<button type="button" class="ak-pk" data-tkid="${esc(p.tokoh_id)}">${esc(p.nama)}</button>` : esc(p.nama);
    return tampil.map(tt).join(", ") + (!semua && pn.length > 1 ? ` <button type="button" class="ak-pk" data-bk="${b._i}">dkk.</button>` : ""); };
  const kartuBk = b => `<article class="ak-bk3" role="button" tabindex="0" data-bk="${b._i}" aria-label="Buka ${esc(b.judul)}"><button type="button" class="ak-bk3-smp" data-bk="${b._i}" aria-label="Rincian ${esc(b.judul)}">${smpBk(b)}</button>
      <h4><button type="button" data-bk="${b._i}">${esc(b.judul)}</button></h4>
      <p class="ak-bk3-pn">${penulisBk(b)}</p>
      <small class="ak-lper">${esc([b.penerbit, b.tahun].filter(Boolean).join(", "))}</small>
      <div class="ak-pil">${b.jenis ? `<span class="ak-prodi">${esc(kapital(b.jenis))}</span>` : ""}${b.akses ? `<span class="ak-izin ${/terbuka/i.test(b.akses) ? "berlaku" : "contoh"}">${esc(kapital(b.akses))}</span>` : ""}${strs(b.sektor).slice(0, 1).map(r => pilSektor(r)).join("")}</div></article>`;
  function sheetBk(b) {
    const u = urlOk(b.url) || dlist(b.sumber).map(x => urlOk(x?.url || x)).find(Boolean), rg = ringkasBk(b), src = dlist(b.sumber).map(x => urlOk(x?.url || x)).filter(Boolean);
    bukaSheet("detail", `<div class="ak-dkepala"><div class="ak-dk-atas"><span class="ak-bk3-smp ak-bk3-besar">${smpBk(b)}</span><div class="ak-nama"><h2 id="akSJudul">${esc(b.judul)}</h2>${b.subjudul ? `<p>${esc(b.subjudul)}</p>` : ""}<p>${esc([b.penerbit, b.tahun].filter(Boolean).join(", "))}</p></div></div>
      <div class="ak-pil">${b.jenis ? `<span class="ak-prodi">${esc(kapital(b.jenis))}</span>` : ""}${b.akses ? `<span class="ak-prodi">${esc(kapital(b.akses))}</span>` : ""}${strs(b.sektor).map(r => pilSektor(r)).join("")}</div>
      ${u ? `<div class="ak-pil"><a class="ak-rbtn ak-rbtn-utama" href="${esc(u)}" ${LUAR}>${ikon(IK_LUAR, "currentColor")}Buka buku</a></div>` : ""}</div>`,
      () => (rg ? `<div class="ak-disi"><p class="ak-rata">${esc(rg)}</p></div>` : "") + `<div class="ak-disi"><dl class="ak-lbr"><div><dt>Penulis</dt><dd>${penulisBk(b, true) || "-"}</dd></div>${b.penerbit ? `<div><dt>Penerbit</dt><dd class="ak-dd-lg">${lgoIkon(logoOrg(b.penerbit, null), IK_GEDUNG, "var(--ink2)", 1)}${esc(b.penerbit)}</dd></div>` : ""}${b.tahun ? `<div><dt>Tahun</dt><dd>${esc(b.tahun)}</dd></div>` : ""}${strs(b.isbn).length ? `<div><dt>ISBN</dt><dd>${esc(strs(b.isbn).join(", "))}</dd></div>` : ""}</dl></div>` + (src.length ? bagB("Sumber", sumberRapi(src)) : ""));
    $("akSheet").dataset.k = ""; }
  function gambarBk(gulir) {
    INTI.bkHasil = INTI.bkArr.filter(b => dalam(BK.fs.sektor, strs(b.sektor)) && dalam(BK.fs.jenis, [b.jenis]) && dalam(BK.fs.akses, [b.akses]) && dalam(BK.fs.tahun, [String(b.tahun)]) && dalam(BK.fs.penerbit, [b.penerbit]) && (!GL.r || cocokGL(strs(b.sektor))) && (!BK.q || b._cari.includes(BK.q.toLowerCase())));
    const n = INTI.bkHasil.length, a = (BK.hal - 1) * BKPER;
    $("akBkJ").innerHTML = `<b>${angka(n)}</b> buku${glT()}${msAda("bk") ? " " + msChips("bk") : ""}`; msTandai("bk"); $("akBkL").innerHTML = n ? `<div class="ak-psgrid ak-bkgrid">${INTI.bkHasil.slice(a, a + BKPER).map(kartuBk).join("")}</div>` : hampa("buku"); $("akBkH").innerHTML = navHal(BK.hal, n, BKPER, "buku");
    if (gulir) gulirKe("akBkJ");
  }
  async function bangunBuku(el) {
    el.innerHTML = hantuHtml; const d = await ambilData("buku"); INTI.bkArr = dlist(Array.isArray(d) ? d : d?.buku).filter(b => b && b.judul).map((b, i) => Object.assign(b, {_i: i, _cari: [b.judul, b.subjudul, b.penerbit, ...dlist(b.penulis).map(p => p.nama), ...strs(b.isbn)].filter(Boolean).join(" ").toLowerCase()}));
    if (!INTI.bkArr.length) { el.innerHTML = kosongHtml("Buku"); return; }
    Object.assign(BK, {fs: {sektor: new Set(), jenis: new Set(), akses: new Set(), tahun: new Set(), penerbit: new Set()}, q: "", hal: 1}); aplikasiPre("bk", BK.fs); MSG.bk = {st: BK.fs, f: ["sektor", "jenis", "akses", "tahun", "penerbit"], h: () => { BK.hal = 1; }, g: () => gambarBk(false), lab: (f, v) => f === "sektor" ? (SEKTOR[v] || [v])[0] : kapital(String(v))};
    const hit = f => { const n = {}; INTI.bkArr.forEach(b => { for (const k of [].concat(f(b))) if (k) n[k] = (n[k] || 0) + 1; }); return n; }, nR = hit(b => strs(b.sektor)), nPn = {}; INTI.bkArr.forEach(b => dlist(b.penulis).forEach(p => { const k = p.nama; if (k) { (nPn[k] ||= {n: 0, p}).n++; } }));
    const top = Object.values(nPn).sort((a, b) => b.n - a.n).slice(0, 8), mx = Math.max(1, ...Object.values(nR));
    el.innerHTML = `<section class="ak-panel ak-lA"><div class="ak-pil"><span class="ak-r utama" data-st="--w0:var(--warn)">Ringkasan</span></div><h2 class="ak-judulv"><b>${angka(INTI.bkArr.length)}</b> buku energi terbarukan dari ${angka(Object.keys(nPn).length)} penulis</h2>
      <div class="ak-komp"><div><h3 class="ak-lh">Per sektor</h3>${batang(Object.entries(nR).sort((a, b) => b[1] - a[1]), {tab: "bk", field: "sektor", warna: r => (SEKTOR[r] || [])[2], lab: r => namaSektor(r), tot: INTI.bkArr.length, sat: "buku"})}</div>
      <div><h3 class="ak-lh">Penulis paling produktif</h3><div class="ak-pil">${top.map(t => { const pid = t.p.pakar_id && INTI.peta.has(t.p.pakar_id) ? t.p.pakar_id : "", tk = !pid && t.p.tokoh_id ? INTI.tkArr.find(y => y.id === t.p.tokoh_id) : null, o = pid ? INTI.peta.get(pid) : null, l = !pid && !t.p.tokoh_id ? INTI.lbArr.find(y => namaLb(y).includes(nrm(t.p.nama))) : null;
        const lg = (o ? [o[9] || FOTO_PAKAR.get(o[0]), logoK[o[2]]] : tk ? [tk.foto_url || tk.foto] : logoOrg(t.p.nama, l?.id)).filter(u => urlOk(u)), g = lg[0] ? `<img src="${esc(urlOk(lg[0]))}" alt="" loading="lazy" referrerpolicy="no-referrer" width="40" height="40" decoding="async">` : ikon(pid || t.p.tokoh_id ? IK_ORANG : IK_GEDUNG, "currentColor"), isi = `${g}<span>${esc(t.p.nama)}</span><em>${angka(t.n)}</em>`;
        return pid ? `<button type="button" class="ak-pnl" data-pk="${esc(pid)}">${isi}</button>` : t.p.tokoh_id ? `<button type="button" class="ak-pnl" data-tkid="${esc(t.p.tokoh_id)}">${isi}</button>` : l ? `<button type="button" class="ak-pnl" data-lb="${esc(l.id)}">${isi}</button>` : `<span class="ak-pnl">${isi}</span>`; }).join("")}</div></div></div>
      <p class="ak-lkaki">Sumber: direktori buku; tiap butir bertaut ke sumbernya.</p></section>
      <div class="ak-saring"><div class="ak-alat">${cariKotak("akBkQ", "Cari judul, penulis, penerbit, atau ISBN")}</div><div class="ak-baris ak-baris3">${htmlPilih("akBkJn", IKL.jenis, "Cari jenis")}${htmlPilih("akBkAk", IKON_WEB, "Cari akses")}${htmlPilih("akBkTh", IKL.tahun, "Cari tahun")}</div><div class="ak-baris">${htmlPilih("akBkPb", IK_GEDUNG, "Cari penerbit")}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akBkJ"></h2><div id="akBkL"></div><nav id="akBkH" class="ak-hal" aria-label="Halaman daftar buku" aria-live="polite"></nav></div>`;
    const jalan = () => { const t = ++INTI.bktok; nanti(() => { if (t === INTI.bktok) gambarBk(false); }); }, ubah = (k, v) => { BK[k] = v; BK.hal = 1; jalan(); }, op = (f, lab) => () => Object.entries(hit(f)).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, lab(v), c]);
    msPilih("akBkJn", "bk", "jenis", {semua: "Semua jenis", opsi: op(b => b.jenis, kapital)}); msPilih("akBkAk", "bk", "akses", {semua: "Semua akses", opsi: op(b => b.akses, kapital)});
    msPilih("akBkTh", "bk", "tahun", {semua: "Semua tahun", opsi: op(b => b.tahun, v => v)}); msPilih("akBkPb", "bk", "penerbit", {lg: v => logoOrg(v, null), semua: "Semua penerbit", opsi: op(b => b.penerbit, v => v)});
    let tt = 0; $("akBkQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => ubah("q", e.target.value.trim()), 250); }); pasangHal("akBkH", h => { BK.hal = h; gambarBk(true); });
    const tip = $("akTip"); el.addEventListener("pointermove", e => { const t = e.target.closest("[data-tt]"); if (!t) { tip.hidden = true; return; } tip.innerHTML = `<b>${esc(t.dataset.tt)}</b><span><i data-st="background:${esc(t.dataset.tc)}"></i>${esc(t.dataset.tv)}</span><small>${esc(t.dataset.tk)}</small>`; tip.hidden = false; tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + "px"; });
    el.addEventListener("pointerleave", () => { tip.hidden = true; }); el.addEventListener("click", e => { if (e.target.closest("a,[data-pk],[data-lb],[data-tkid]")) return; const t = e.target.closest("[data-bk]"); if (t && INTI.bkArr[+t.dataset.bk]) sheetBk(INTI.bkArr[+t.dataset.bk]); }); gambarBk(false);
  }
  const glT = () => GL.r ? " " + esc(namaGL()) : "";
  return {bangunPustaka, bangunBerita, sheetBk};
}
