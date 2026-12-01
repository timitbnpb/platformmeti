/* /direktori, modul "regulasi": view Regulasi dan lembar regulasi.
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, IKJ, angka, bagB, barisB, bukaSheet, cariKotak, dlist, esc, gulirKe, hampa, kapital, nanti, navHal, pasangHal, pilMini, selectIsi, sumberList, tglID} = INTI;
  /* ---- tab Regulasi (K17): daftar, status, dan posisi METI (lapis anggota ke atas) ---- */
  const RG = {q: "", status: "", jenis: "", hal: 1}, RGPER = 20; let rgArr = [], rgHasil = [], rgMap = new Map();
  const labelReg = x => `${String(x.jenis || "").toUpperCase().replace(/-/g, " ")} ${x.nomor || ""}${x.tahun ? "/" + x.tahun : ""}`.trim();
  const pilStatReg = s => `<span class="ak-izin${/berlaku/i.test(s) ? " berlaku" : /cabut/i.test(s) ? " dicabut" : ""}">${esc(kapital(String(s || "-")))}</span>`;
  const kartuReg = (x, i) => `<article class="ak-pjk ak-rg" role="button" tabindex="0" data-rg="${i}" aria-label="Buka ${esc(x.judul)}"><div class="ak-pil"><span class="ak-mp">${esc(labelReg(x))}</span>${pilStatReg(x.status)}${x.posisi_meti ? `<span class="ak-izin mitra">Posisi METI</span>` : ""}</div><h3>${esc(x.judul)}</h3><p class="ak-lper">${esc(x.instansi_penerbit || "")}${x.tanggal_ditetapkan ? ", " + esc(tglID(x.tanggal_ditetapkan)) : ""}</p>${x.ringkasan ? `<p class="ak-ket ak-rg-r">${esc(x.ringkasan)}</p>` : ""}</article>`;
  function gambarReg(gulir) {
    const q = RG.q.toLowerCase(); rgHasil = rgArr.filter(x => (!q || x._cari.includes(q)) && (!RG.status || x.status === RG.status) && (!RG.jenis || x.jenis === RG.jenis));
    const n = rgHasil.length, a = (RG.hal - 1) * RGPER;
    $("akRgJ").innerHTML = `<b>${angka(n)}</b> regulasi`;
    $("akRgL").innerHTML = n ? `<div class="ak-pjg">${rgHasil.slice(a, a + RGPER).map((x, j) => kartuReg(x, a + j)).join("")}</div>` : hampa("regulasi");
    $("akRgH").innerHTML = navHal(RG.hal, n, RGPER, "regulasi"); if (gulir) gulirKe("akRgJ");
  }
  function sheetReg(x) {
    const nm = id => rgMap.get(id)?.judul || id, ik = (a, l) => dlist(a).length ? barisB(l, dlist(a).map(v => `<b>${esc(nm(v.ke || v.dari))}</b> <small class="ak-lper">${esc(v.jenis || "")}</small>`).join("; ")) : "";
    const kepala = `<div class="ak-dkepala"><div class="ak-dk-atas"><div class="ak-nama"><h2 id="akSJudul">${esc(x.judul)}</h2><p>${esc(labelReg(x))}${x.instansi_penerbit ? ", " + esc(x.instansi_penerbit) : ""}</p><div class="ak-pil">${pilStatReg(x.status)}${dlist(x.topik).map(v => pilMini(IKJ, kapital(String(v).replace(/_/g, " ")))).join("")}</div></div></div></div>`;
    bukaSheet("regulasi", kepala, () => bagB("Posisi METI", x.posisi_meti ? `<p class="ak-rata">${esc(typeof x.posisi_meti === "string" ? x.posisi_meti : JSON.stringify(x.posisi_meti))}</p>${x.sumber_posisi ? `<small class="ak-lper">Sumber posisi: ${esc(typeof x.sumber_posisi === "string" ? x.sumber_posisi : "")}</small>` : ""}` : "")
      + bagB("Ringkasan", x.ringkasan ? `<p class="ak-rata">${esc(x.ringkasan)}</p>` : "") + bagB("Pasal kunci", x.pasal_kunci ? `<p class="ak-rata">${esc(typeof x.pasal_kunci === "string" ? x.pasal_kunci : JSON.stringify(x.pasal_kunci))}</p>` : "")
      + bagB("Keterkaitan", `<div class="ak-bgrup">${ik(x.ikatan, "Mengubah atau mencabut")}${ik(x.diikat_oleh, "Diubah atau dicabut oleh")}${dlist(x.proyek_ids).length ? barisB("Proyek terkait", `<b>${angka(dlist(x.proyek_ids).length)}</b>`) : ""}</div>`.replace('<div class="ak-bgrup"></div>', ""))
      + bagB("Sumber", sumberList([x.url_sumber, x.url_pdf])));
  }
  function bangunRegulasi(p, d) {
    rgArr = dlist(d?.baris).filter(x => x && x.id && x.judul).map(x => Object.assign(x, {_cari: [x.judul, x.nomor, x.tahun, x.jenis, x.instansi_penerbit, ...dlist(x.topik)].filter(Boolean).join(" ").toLowerCase()})); rgMap = new Map(rgArr.map(x => [x.id, x]));
    const nS = {}, nJ = {}; rgArr.forEach(x => { if (x.status) nS[x.status] = (nS[x.status] || 0) + 1; if (x.jenis) nJ[x.jenis] = (nJ[x.jenis] || 0) + 1; }); Object.assign(RG, {q: "", status: "", jenis: "", hal: 1});
    p.innerHTML = `<div class="ak-saring"><div class="ak-alat">${cariKotak("akRgQ", "Cari judul, nomor, atau instansi")}</div><div class="ak-filgrid">${selectIsi("akRgSt", "Semua status", Object.entries(nS).sort((a, b) => b[1] - a[1]))}${selectIsi("akRgJn", "Semua jenis", Object.entries(nJ).sort((a, b) => b[1] - a[1]))}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akRgJ"></h2><div id="akRgL"></div><nav id="akRgH" class="ak-hal" aria-label="Halaman daftar regulasi" aria-live="polite"></nav></div>`;
    let tt = 0; $("akRgQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => { RG.q = e.target.value.trim(); RG.hal = 1; gambarReg(false); }, 120); });
    $("akRgSt").addEventListener("change", e => { RG.status = e.target.value; RG.hal = 1; nanti(() => gambarReg(false)); }); $("akRgJn").addEventListener("change", e => { RG.jenis = e.target.value; RG.hal = 1; nanti(() => gambarReg(false)); });
    pasangHal("akRgH", h => { RG.hal = h; gambarReg(true); });
    const buka1 = e => { const c = e.target.closest("[data-rg]"); if (c && rgHasil[+c.dataset.rg]) sheetReg(rgHasil[+c.dataset.rg]); };
    $("akRgL").addEventListener("click", buka1); $("akRgL").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset.rg != null) { e.preventDefault(); buka1(e); } });
    gambarReg(false);
  }
  return {bangunRegulasi, sheetReg};
}
