/* /direktori, modul "cetak": cetak dan ekspor daftar pendek.
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, FOTO_PAKAR, IK_GEDUNG, KAT, PERLU_KEY, SEKTOR, SIL, SKALA_L, ambilData, angka, chainLogo, dlist, emailDari, esc, hostDari2, ikon, indeksRiset, izinStatus, kapital, logoK, logoOrg, modeL, pakarRiset, pesanDp, potongC, prodiDari, provNama, provO, provT, rapiJudul, setDp, strs, telF, tglID, urlOk, urlOrcid} = INTI;
  /* ---------- ekspor daftar pendek: Excel dan Word ditulis /inti/xlsx.js (dimuat saat klik, tanpa pustaka luar); PDF lewat dialog cetak ---------- */
  const KOL = ["No", "Nama", "Kampus", "Program studi", "Provinsi", "Sektor", "h-index", "Karya", "Sitasi", "Email", "ORCID", "SINTA"];
  function dataDp() {
    const wib = new Date(Date.now() + 7 * 36e5), iso = wib.toISOString().slice(0, 10), perlu = $("akDpPerlu").value.trim();
    const baris = [...INTI.dp].map(id => INTI.peta.get(id)).filter(Boolean).map((o, i) => { const e = emailDari(o);
      return [i + 1, o[1], o[2], prodiDari(o), provNama(provO(o)), o[3].map(r => (SEKTOR[r] || [r])[0]).join(", "), o[4] || 0, o[5] || 0, o[6] || 0,
        e ? e.list.join("; ") + (e.sumber === "Email kampus" ? " (kampus)" : "") : "", o[7] ? urlOrcid(o[7]) : "", o[10] ? "https://sinta.kemdiktisaintek.go.id/authors/profile/" + o[10] : ""]; });
    return {judul: "Daftar Pendek Pakar Energi terbarukan", iso, perlu, baris, berkas: "daftar-pendek-pakar", kol: KOL, lebar: [5, 26, 34, 28, 18, 28, 9, 9, 10, 32, 38, 48], kanan: [0, 6, 7, 8],
      tanggal: tglID(wib.toISOString().slice(0, 10)) + ", " + wib.toISOString().slice(11, 16).replace(":", ".") + " WIB"};
  }
  const TIPE = {xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"};
  async function berkasEkspor(f, L) {
    const {buatXlsx, buatDocx} = await import("/inti/xlsx.js"), kepala = [L.judul, L.tanggal, ...(L.perlu ? ["Keperluan: " + L.perlu] : [])];
    if (f === "xlsx") return new Blob([buatXlsx({nama: "Daftar pendek", judul: kepala, kol: L.kol, lebar: L.lebar, baris: L.baris})], {type: TIPE.xlsx});
    const total = L.lebar.reduce((a, b) => a + b, 0);   // lebar kolom dibagi proporsional ke 15.000 dxa (A4 lanskap)
    return new Blob([buatDocx({judul: L.judul, subjudul: kepala.slice(1).join(". "), kolom: L.kol.map((judul, i) => ({judul, lebar: Math.round(L.lebar[i] / total * 15000)})), baris: L.baris})], {type: TIPE.docx});
  }
  /* PDF daftar pendek pakar: halaman cetak HTML meniru bahasa visual pangantara/lib/pdf/kit.ts (band navy gradien, garis aksen 2 px, kepala kolom navy rata tengah berulang, zebra, grid, "Hal n dari m"); foto dan logo tampil tanpa CORS lewat iframe + window.print() */
  const CSS_CETAK = `@page{size:A4 landscape;margin:12mm 12mm 16mm;@bottom-left{content:"Direktori METI. Sumber data: OpenAlex, SINTA, ORCID";font:8px Roboto,Arial,sans-serif;color:var(--line-ctl)}@bottom-right{content:"Hal " counter(page) " dari " counter(pages);font:8px Roboto,Arial,sans-serif;color:var(--line-ctl)}}
*{box-sizing:border-box}body{margin:0;font:9.5px/1.35 Roboto,Arial,Helvetica,sans-serif;color:var(--data1);-webkit-print-color-adjust:exact;print-color-adjust:exact}
svg.ak-ikon{width:10px;height:10px;fill:none;stroke:var(--w,currentColor);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
.band{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;background:linear-gradient(90deg,var(--data1),var(--data5));color:var(--on-brand);border-radius:6px 6px 0 0;padding:12px 16px 11px}.band .br{font-size:8.5px;letter-spacing:normal;text-transform:none;opacity:.8;margin-bottom:3px}.band h1{margin:0;font-size:19px;line-height:1.15}
.band dl{display:flex;gap:22px;margin:0}.band dt{font-size:8px;text-transform:none;letter-spacing:normal;opacity:.75}.band dd{margin:1px 0 0;font-size:11px;font-weight:700}.aksen{height:2px;background:var(--data5);margin-bottom:8px}
.perlu{margin:0 0 6px;font-weight:700}.pilr{margin:0 0 8px}.pil{display:inline-flex;align-items:center;gap:3px;border-radius:999px;padding:1px 7px;font-size:8.5px;font-weight:700;color:var(--w);background:color-mix(in srgb,var(--w) 12%,var(--on-brand));margin:0 3px 3px 0}.pil small{font-weight:800}
table{width:100%;border-collapse:collapse}thead{display:table-header-group}th{background:var(--data1);color:var(--on-brand);text-align:center;font-weight:700;font-size:8.5px;padding:5px 5px;border:1px solid var(--data1)}
td{padding:4px 5px;border:1px solid var(--soft-hijau);vertical-align:middle}tr{break-inside:avoid}tbody tr:nth-child(even) td{background:var(--surface)}td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}td.c{text-align:center}tr.kg td{background:var(--soft-biru)!important;font-weight:800;font-size:10px}
.o{display:flex;align-items:center;gap:6px}.ft{position:relative;overflow:hidden;width:28px;height:28px;border-radius:50%;background:var(--soft-biru);flex:none;display:grid;place-items:center;color:var(--line-ctl)}.ft img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.ft svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.5}
.nm{font-weight:800}.sinta{margin-left:4px;font-size:7px;font-weight:800;color:var(--on-brand);background:var(--ok);border-radius:999px;padding:1px 5px;vertical-align:1px}.pr{color:var(--line-ctl);font-size:8.5px}
.k{display:flex;align-items:center;gap:4px}.k img{width:16px;height:16px;object-fit:contain;flex:none}.em{overflow-wrap:anywhere}
h2.sek{break-before:page;margin:0 0 6px;font-size:13px;color:var(--data1)}.kisi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.kartu{break-inside:avoid;border:1px solid var(--soft-hijau);border-radius:6px;padding:8px;display:grid;gap:5px;align-content:start}.kartu .o{align-items:flex-start;gap:8px}.kartu .ft{width:44px;height:44px}.kartu .ft svg{width:24px;height:24px}
h4{margin:0 0 2px;font-size:8px;letter-spacing:normal;text-transform:none;color:var(--line-ctl);text-align:center}.kar{margin:0;padding-left:12px;font-size:8.5px}.kar span{color:var(--line-ctl)}`;
  async function cetakDp() {
    const ors0 = [...INTI.dp].map(id => INTI.peta.get(id)).filter(Boolean); if (!ors0.length) return;
    const L = dataDp(), ors = INTI.dpUrut === "hindex" ? ors0.toSorted((a, b) => b[4] - a[4]) : INTI.dpUrut === "kampus" ? ors0.toSorted((a, b) => a[2].localeCompare(b[2], "id") || b[4] - a[4]) : ors0;
    const rd = await ambilData("riset").catch(() => null); if (rd) indeksRiset(dlist(Array.isArray(rd) ? rd : rd?.riset));
    const kam = new Set(ors.map(o => o[2])), per = {}; ors.forEach(o => o[3].forEach(r => { per[r] = (per[r] || 0) + 1; }));
    const pilR = (r, n) => { const [l, d, w] = SEKTOR[r] || [r, "", "var(--ink2)"]; return `<span class="pil" data-st="--w:${w}">${d ? ikon(d, w) : ""}${esc(l)}${n != null ? ` <small>${angka(n)}</small>` : ""}</span>`; };
    const fotoC = o => { const fo = o[9] || FOTO_PAKAR.get(o[0]); return `<span class="ft"><svg viewBox="0 0 24 24">${SIL}</svg>${fo ? `<img src="${esc(fo)}" alt="" referrerpolicy="no-referrer" data-galat="hapus">` : ""}</span>`; };
    const kampusC = k => { const lg = urlOk(logoK[k]); return `<span class="k">${lg ? `<img src="${esc(lg)}" alt="" referrerpolicy="no-referrer">` : ""}<span>${esc(k)}</span></span>`; };
    const namaC = o => `<span class="nm">${esc(o[1])}</span>${o[13] === "s" ? '<span class="sinta">SINTA</span>' : ""}`;
    const kontakC = o => { const e = emailDari(o); return [e ? `${esc(e.list.join(", "))}${e.sumber === "Email kampus" ? " (kampus)" : ""}` : "", o[7] ? "ORCID " + esc(String(o[7]).replace(/^https?:\/\/orcid\.org\//, "")) : "", o[10] ? "SINTA " + esc(o[10]) : ""].filter(Boolean).join("<br>"); };
    const baris = (o, i) => `<tr><td class="c">${i}</td><td><div class="o">${fotoC(o)}<div>${namaC(o)}${o[11] ? `<div class="pr">${esc(prodiDari(o))}</div>` : ""}</div></div></td><td>${kampusC(o[2])}</td><td>${o[3].slice(0, 3).map(r => pilR(r)).join("")}</td><td class="n">${angka(o[4] || 0)}</td><td class="n">${angka(o[5] || 0)}</td><td class="n">${angka(o[6] || 0)}</td><td class="em">${kontakC(o)}</td></tr>`;
    let no = 0; const kol = ["No", "Pakar", "Kampus", "Sektor", "h-index", "Karya", "Sitasi", "Kontak"];
    const g = new Map(); if (INTI.dpUrut === "kampus") ors.forEach(o => (g.get(o[2]) || g.set(o[2], []).get(o[2])).push(o));
    const tb = INTI.dpUrut === "kampus" ? [...g].map(([k, a]) => `<tr class="kg"><td colspan="8">${kampusC(k)}</td></tr>${a.map(o => baris(o, ++no)).join("")}`).join("") : ors.map(o => baris(o, ++no)).join("");
    const kartu = o => { const kr = (pakarRiset.get(o[0]) || []).toSorted((a, b) => (b.sitasi || 0) - (a.sitasi || 0)).slice(0, 3);
      return `<div class="kartu"><div class="o">${fotoC(o)}<div>${namaC(o)}${o[11] ? `<div class="pr">${esc(prodiDari(o))}</div>` : ""}${kampusC(o[2])}</div></div>${kr.length ? `<div><h4>Karya teratas</h4><ol class="kar">${kr.map(x => `<li>${esc(potongC(rapiJudul(x.judul), 90))} <span>${x.tahun || ""}</span></li>`).join("")}</ol></div>` : ""}</div>`; };
    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${esc(L.judul)}</title><style>${CSS_CETAK}</style></head><body><div class="band"><div><div class="br">Direktori METI</div><h1>${esc(L.judul)}</h1></div><dl><div><dt>Pakar</dt><dd>${angka(ors.length)}</dd></div><div><dt>Kampus</dt><dd>${angka(kam.size)}</dd></div><div><dt>Dicetak</dt><dd>${esc(L.tanggal.replace(/^[^,]+, /, "").replace(/^(\d+ \w+ \d+), /, "$1 "))}</dd></div></dl></div><div class="aksen"></div>${L.perlu ? `<p class="perlu">Keperluan: ${esc(L.perlu)}</p>` : ""}<div class="pilr">${Object.entries(per).sort((a, b) => b[1] - a[1]).map(([r, n]) => pilR(r, n)).join("")}</div>
      <table><colgroup><col data-st="width:4%"><col data-st="width:24%"><col data-st="width:17%"><col data-st="width:16%"><col data-st="width:6%"><col data-st="width:6%"><col data-st="width:7%"><col data-st="width:20%"></colgroup><thead><tr>${kol.map(k => `<th>${k}</th>`).join("")}</tr></thead><tbody>${tb}</tbody></table>
      ${ors.length <= 20 ? `<h2 class="sek">Ringkasan per pakar</h2><div class="kisi">${ors.map(kartu).join("")}</div>` : ""}</body></html>`;
    window.__htmlCetakDp = html; await cetakHalaman(html);
  }
  /* halaman cetak bersama (pakar, lembaga): iframe tanpa CORS, tunggu gambar lewat addEventListener, lalu print */
  async function cetakHalaman(html) {
    let css = ""; const isi = html.replace(/<style>([\s\S]*?)<\/style>/, (_, c) => { css = c; return '<link rel="stylesheet" href="/inti/tema.css">'; });
    const f = document.createElement("iframe"); f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"; f.srcdoc = isi; document.body.append(f);
    await new Promise(r => { f.addEventListener("load", r, {once: true}); });
    const d = f.contentDocument, lembar = new f.contentWindow.CSSStyleSheet(); lembar.replaceSync(css); d.adoptedStyleSheets = [lembar];   // bukan <style>: CSP style-src 'self'
    d.querySelectorAll("[data-st]").forEach(e => { e.style.cssText = e.dataset.st; });
    const im = [...f.contentDocument.images]; im.forEach(i => i.complete && !i.naturalWidth && i.remove()); await Promise.race([Promise.all(im.map(i => i.complete ? 0 : new Promise(r => { i.addEventListener("load", r); i.addEventListener("error", r); }))), new Promise(r => setTimeout(r, 6000))]);
    f.contentWindow.addEventListener("afterprint", () => f.remove()); f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.isConnected && f.remove(), 120000);
  }
  /* tabel cetak umum: band navy, ringkasan, kepala navy rata tengah berulang, zebra; sel berupa HTML siap pakai */
  const CSS_CETAK_TBL = `.lg{width:22px;height:22px;object-fit:contain;flex:none;border-radius:4px;background:var(--on-brand)}.lgk{width:22px;height:22px;border-radius:4px;background:var(--soft-biru);color:var(--line-ctl);display:grid;place-items:center;flex:none}.lgk svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.6}.o2{display:flex;align-items:center;gap:7px}.dua{color:var(--line-ctl);font-size:8.5px}`;
  const cetakTabel = ({judul, tanggal, perlu, band, kol, lebar, baris, catatan, sumber = "direktori lembaga mitra"}) => {
    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${esc(judul)}</title><style>${CSS_CETAK.replace("Sumber data: OpenAlex, SINTA, ORCID", "Sumber data: " + sumber)}${CSS_CETAK_TBL}</style></head><body><div class="band"><div><div class="br">Direktori METI</div><h1>${esc(judul)}</h1></div><dl>${band.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}<div><dt>Dicetak</dt><dd>${esc(tanggal.replace(/^[^,]+, /, "").replace(/^(\d+ \w+ \d+), /, "$1 "))}</dd></div></dl></div><div class="aksen"></div>${perlu ? `<p class="perlu">Keperluan: ${esc(perlu)}</p>` : ""}
      <table><colgroup>${lebar.map(w => `<col data-st="width:${w}%">`).join("")}</colgroup><thead><tr>${kol.map(k => `<th>${esc(k)}</th>`).join("")}</tr></thead><tbody>${baris.map((r, i) => `<tr><td class="c">${i + 1}</td>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>${catatan ? `<p class="dua">${esc(catatan)}</p>` : ""}</body></html>`;
    return cetakHalaman(html);
  };
  const lgCetak = x => { const u = chainLogo(x).map(urlOk).find(Boolean) || [...logoOrg(x.nama, x.id)].find(u => urlOk(u)); return u ? `<img class="lg" src="${esc(new URL(urlOk(u), location.href).href)}" alt="" referrerpolicy="no-referrer">` : `<span class="lgk"><svg viewBox="0 0 24 24">${IK_GEDUNG}</svg></span>`; };
  const kontakCetak = x => [strs(x.telepon).slice(0, 2).map(telF).join(", "), strs(x.email).slice(0, 1).join(", "), urlOk(x.web) ? hostDari2(urlOk(x.web)) : ""].filter(Boolean).map(esc).join("<br>");
  async function cetakDpl() {
    const L = dataDpl(), ls = [...INTI.dpl].map(id => INTI.lbMap.get(id)).filter(Boolean); if (!ls.length) return;
    const prov = new Set(ls.map(x => x.prov).filter(Boolean));
    return cetakTabel({judul: L.judul, tanggal: L.tanggal, perlu: L.perlu, band: [["Lembaga", angka(ls.length)], ...(prov.size ? [["Provinsi", angka(prov.size)]] : [])], kol: ["No", "Lembaga", "Kategori", "Wilayah", "Kontak", "Diperiksa"], lebar: [4, 32, 14, 18, 24, 8],
      baris: ls.map(x => [`<div class="o2">${lgCetak(x)}<div><span class="nm">${esc(x.nama)}</span>${x.singkatan ? `<div class="pr">${esc(x.singkatan)}</div>` : ""}</div></div>`, esc(KAT[x.kategori]?.[0] || x.kategori || ""), esc([x.kab, provT(x.prov)].filter(Boolean).join(", ") || kapital(SKALA_L[x._skala] || x._skala || "nasional")), `<span class="em">${kontakCetak(x)}</span>`, esc(x.diperiksa ? tglID(x.diperiksa) : "")]), catatan: "Sumber: direktori lembaga mitra; tiap nomor bertaut ke sumbernya di layar."});
  }
  async function eksporDp(f) {
    if (INTI.sibuk || !setDp().size) return; INTI.sibuk = true; pesanDp("Menyiapkan berkas"); await new Promise(r => setTimeout(r, 0));
    if (f === "pdf") { try { await (modeL() ? cetakDpl() : cetakDp()); pesanDp("Jendela cetak dibuka, pilih Simpan sebagai PDF"); } catch (e) { console.error(e); pesanDp(e.message || "Gagal membuat berkas"); } finally { INTI.sibuk = false; } return; }
    try { const L = modeL() ? dataDpl() : dataDp(); try { localStorage.setItem(PERLU_KEY, L.perlu); } catch (e) {}
      const blob = await berkasEkspor(f, L), u = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = u; a.download = `${L.berkas}-${L.iso}.${f}`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4e4); pesanDp("Berkas siap"); }
    catch (e) { console.error(e); pesanDp(e.message || "Gagal membuat berkas"); }
    finally { INTI.sibuk = false; } }
  const KOL_L = ["No", "Nama", "Singkatan", "Kategori", "Provinsi", "Kota", "Telepon", "WA", "Email", "Situs", "Sumber kontak", "Izin", "Mitra METI", "Diperiksa"];
  function dataDpl() {
    const wib = new Date(Date.now() + 7 * 36e5), iso = wib.toISOString().slice(0, 10), perlu = $("akDpPerlu").value.trim();
    const baris = [...INTI.dpl].map(id => INTI.lbMap.get(id)).filter(Boolean).map((x, i) => [i + 1, x.nama, x.singkatan || "", KAT[x.kategori]?.[0] || x.kategori, provT(x.prov), x.kab || "", strs(x.telepon).map(telF).join("; "), strs(x.wa).map(telF).join("; "),
      strs(x.email).join("; "), urlOk(x.web), [...new Set(dlist(x.sumber).map(s => urlOk(s?.url)).filter(Boolean))].join(" "), izinStatus(x.izin)?.[1] || "", x.mitra_meti?.bukti ? [x.mitra_meti.bukti, x.mitra_meti.tahun].filter(Boolean).join(", ") : "", x.diperiksa ? tglID(x.diperiksa) : ""]);
    return {judul: "Daftar Pendek Lembaga Mitra", iso, perlu, baris, berkas: "daftar-pendek-lembaga", kol: KOL_L, lebar: [5, 34, 14, 22, 18, 20, 24, 24, 30, 30, 60, 16, 26, 18], kanan: [0],
      tanggal: tglID(wib.toISOString().slice(0, 10)) + ", " + wib.toISOString().slice(11, 16).replace(":", ".") + " WIB"};
  }
  return {cetakDp, eksporDp, cetakDpl, cetakTabel};
}
