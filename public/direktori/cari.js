/* /direktori, modul "cari": hasil kotak cari lintas tab.
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, IK_GEDUNG, VIEW, ambilData, angka, barisInovasi, barisKaya, barisLb, barisPk, barisSd, barisTkRow, buka, bukaLb, daftarBkr, dlist, esc, foto, indeksLb, lgoIkon, logoKecil, logoLb, nrmCari, pilJenis, prodiDari, profilKampus, sheetBk, siapCari, siapGraf, sinkron, tampil} = INTI;
  const CARI_GRUP = [["pakar", "Pakar", "pakar"], ["tokoh", "Tokoh publik", "pakar"], ["lembaga", "Lembaga", "lembaga"], ["kampus", "Kampus", "pakar"], ["inovasi", "Inovasi", "inovasi"], ["sistem_data", "Sistem data", "sistem_data"], ["pendanaan", "Pendanaan", "pendanaan"], ["dokumen", "Dokumen", "pustaka"], ["buku", "Buku", "pustaka"], ["berita", "Berita", "pustaka"], ["wilayah", "Wilayah", "wilayah"]];
  const cariLogo = (r, o) => r.t === "pakar" ? foto(o) : r.t === "lembaga" ? (INTI.lbMap.get(r.id) ? logoLb(INTI.lbMap.get(r.id)) : lgoIkon([], IK_GEDUNG, "var(--data1)")) : r.t === "kampus" ? logoKecil(r.id) : lgoIkon([], (VIEW[(CARI_GRUP.find(g => g[0] === r.t) || [0, 0, "pakar"])[2]] || VIEW.pakar)[1], "var(--data1)");
  const cariBaris = r => { const o = r.t === "pakar" ? INTI.peta.get(r.id) : null, at = `data-cr="${esc(r.t + "|" + r.id)}"`;
    try {
      if (o) return barisPk(o, at);
      if (r.t === "tokoh") { const x = INTI.tkArr.find(y => y.id === r.id); if (x) return barisTkRow(x, at); }
      if (r.t === "lembaga" && INTI.lbMap.has(r.id)) return barisLb(INTI.lbMap.get(r.id), at);
      if (r.t === "inovasi") { const x = INTI.inArr.find(y => y.id === r.id); if (x) return barisInovasi(x, at); }
      if (r.t === "sistem_data") { const x = INTI.sdArr.find(y => y.id === r.id); if (x) return barisSd(x, at); }
    } catch (e) { /* jatuh ke baris umum */ }
    return barisKaya({attr: at, logo: cariLogo(r, o), nama: r.n, jelas: "", pil: r.ex ? pilJenis(r.ex) : "", fakta: r.k}); };  function jalankanCari(q) {
    const box = $("akCariPanel"), nq = nrmCari(q), kata = nq.split(" ");
    if (nq.length < 2) { box.hidden = true; box.replaceChildren(); return; }
    Promise.all([siapCari(), siapGraf(), INTI.tkArr.length ? 0 : ambilData("tokoh").then(t => { if (t && !INTI.tkArr.length) INTI.tkArr = dlist(Array.isArray(t) ? t : t?.tokoh); }), INTI.inArr.length ? 0 : ambilData("inovasi").then(t => { if (t && !INTI.inArr.length) INTI.inArr = dlist(Array.isArray(t) ? t : t?.inovasi); }), INTI.sdArr.length ? 0 : ambilData("sistem_data").then(t => { if (t && !INTI.sdArr.length) INTI.sdArr = dlist(Array.isArray(t) ? t : t?.sistem); })]).then(([I]) => { if (nrmCari($("akCari").value) !== nq) return;
      const g = {}; kata.length || 0;
      const cocok = s => kata.every(k => s.includes(k)); 
      INTI.semua.forEach(o => { if (cocok(o._normCari ||= nrmCari(o._cari))) (g.pakar ||= []).push({t: "pakar", id: o[0], n: o[1], ex: o[2], k: prodiDari(o)}); });
      I.forEach(r => { if (cocok(r.s)) (g[r.t] ||= []).push(r); });
      if (g.tokoh && g.pakar) { const pid = new Set(g.pakar.map(r => r.id)); g.tokoh = g.tokoh.filter(r => !(r.pid && pid.has(r.pid))); if (!g.tokoh.length) delete g.tokoh; }
      const html = CARI_GRUP.filter(([t]) => g[t]?.length).map(([t, l, tab]) => `<section class="ak-cr-g"><h3>${l}<small>${angka(g[t].length)}</small></h3>${daftarBkr(g[t].slice(0, 5).map(r => r.t === "pakar" ? cariBaris(r) : cariBaris(r)))}${g[t].length > 5 ? `<button type="button" class="ak-cr-all" data-crall="${t}|${esc(q)}">Lihat semua ${angka(g[t].length)}</button>` : ""}</section>`).join("");
      box.innerHTML = html || `<p class="ak-khampa">Tidak ada hasil untuk "${esc(q)}".</p>`; box.hidden = false; INTI.cariAktif = -1; });
  }
  function bukaHasilCari(tipe, id, q) {
    $("akCariPanel").hidden = true; const t = tipe;
    const isiTab = (n = 0) => { const i = document.querySelector(".ak-tampilan:not([hidden]) input[type=search]") || (!$("akIsi").hidden && $("akQ")); if (i && i.offsetParent) { i.value = q; i.dispatchEvent(new Event("input", {bubbles: true})); i.scrollIntoView({block: "center"}); } else if (n < 40) setTimeout(() => isiTab(n + 1), 150); };
    if (id != null) {
      if (t === "pakar") { const o = INTI.peta.get(id); if (o) buka(o); return; }
      if (t === "kampus") { profilKampus(id); return; }
      if (t === "wilayah") { location.assign("/wilayah?prov=" + encodeURIComponent(String(id).split("|")[0])); return; }
      if (t === "lembaga") { (async () => { if (!INTI.lbArr.length) { const l = await ambilData("lembaga"); if (l) indeksLb(l); } const x = INTI.lbMap.get(id); if (x) bukaLb(x); })(); return; }
      /* inovasi, sistem data, pendanaan, tokoh: buka lembarnya langsung lewat penangan klik global yang sama dengan kartu */
      const at = {inovasi: "inid", sistem_data: "sd", pendanaan: "sk", tokoh: "tkid"}[t];
      if (at) { const f = document.createElement("i"); f.hidden = true; f.dataset[at] = id; document.body.append(f); f.click(); f.remove(); return; }
      if (t === "buku") { const x = INTI.bkArr.find(b => b.id === id); if (x) { sheetBk(x); return; } }
      q = (INTI.CARI_IDX && null) || q;
    }
    const [tab, sub] = {pakar: ["pakar"], tokoh: ["pakar"], lembaga: ["lembaga", ""], inovasi: ["inovasi"], sistem_data: ["sistem_data"], pendanaan: ["pendanaan"], dokumen: ["pustaka", "dok"], buku: ["pustaka", "buku"], berita: ["pustaka", "berita"], wilayah: ["wilayah"], kampus: ["pakar"]}[t];
    if (t === "tokoh") INTI.pkSub = "tokoh"; else if (t === "pakar" || t === "kampus") INTI.pkSub = "akademisi";
    tampil(tab, sub); if (t === "lembaga") { INTI.lbSub = "daftar"; sinkron("akLS", "daftar"); } isiTab();
  }
  return {jalankanCari, bukaHasilCari};
}
