/* /direktori, modul "wilayah": view Wilayah.
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {PROV, ambilData, angka, esc, indeksLb, isiProv, nanti, provO, provT, saring, st, t, tampil} = INTI;
  async function bangunWilayah(p) {
    if (!INTI.lbArr.length) { const l = await ambilData("lembaga"); if (l) indeksLb(l); }
    const baris = Object.keys(PROV).map(k => ({k, pk: INTI.semua.filter(o => String(provO(o)) === k).length, lb: INTI.lbArr.filter(x => String(x.prov) === k).length})).filter(r => r.pk || r.lb).sort((a, b) => b.pk + b.lb - a.pk - a.lb);
    p.innerHTML = `<section class="ak-panel"><h2 class="ak-judulv">${esc(t("dir.wilayah.judul"))}</h2>` + (baris.length ? `<div class="ak-tw jm-gulir"><table class="jm-tabel ak-t2"><thead><tr><th>${esc(t("dir.wilayah.provinsi"))}</th><th class="r">${esc(t("dir.wilayah.pakar"))}</th><th class="r">${esc(t("dir.wilayah.lembaga"))}</th></tr></thead><tbody>${baris.map(r => `<tr><td><button type="button" class="ak-pk" data-wlp="${esc(r.k)}">${esc(provT(r.k))}</button></td><td class="r">${angka(r.pk)}</td><td class="r">${angka(r.lb)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="ak-khampa">${esc(t("dir.wilayah.kosong"))}</p>`) + `<p class="ak-lkaki">${esc(t("dir.wilayah.catatan"))}</p></section>`;
    p.addEventListener("click", e => { const b = e.target.closest("[data-wlp]"); if (!b) return; st.prov = new Set([b.dataset.wlp]); isiProv(); tampil("pakar"); nanti(saring); });
  }
  return {bangunWilayah};
}
