/* Poster PNG 1080x1350 (GM-17): bagian murni (rujukan lembar, bungkus teks, tata letak) + tombolnya. Gambar ada di poster.js, dimuat import() saat ditekan.
   Angka poster = butir lembar fakta yang sama dengan /lembar (lembar_teks.js); tidak ada angka kedua. */
export const LEBAR = 1080, TINGGI = 1350;

/* id topik (/topik) atau kode teknologi -> ref di data/lembar_fakta.json; topik tanpa lembar = null (tanpa tombol) */
const REF_TOPIK = { surya: "surya", bayu: "bayu", hidro: "hidro", "panas-bumi": "panas-bumi", bioenergi: "bioenergi", "sampah-energi": "biomassa-sampah" };
export const refTopik = (id) => (Object.hasOwn(REF_TOPIK, id) ? REF_TOPIK[id] : null);

/** Bungkus per kata tanpa memotong isi; kata yang lebih lebar dari maks dipecah per huruf. ukur(teks) = lebar piksel. */
export function bungkus(teks, maks, ukur) {
  const baris = [];
  let kini = "";
  for (let kata of String(teks ?? "").split(/\s+/).filter(Boolean)) {
    const coba = kini ? kini + " " + kata : kata;
    if (ukur(coba) <= maks) { kini = coba; continue; }
    if (kini) baris.push(kini);
    while (ukur(kata) > maks && kata.length > 1) {
      let n = kata.length - 1;
      while (n > 1 && ukur(kata.slice(0, n)) > maks) n--;
      baris.push(kata.slice(0, n)); kata = kata.slice(n);
    }
    kini = kata;
  }
  if (kini) baris.push(kini);
  return baris;
}

/** Kartu dua kolom di antara y=atas dan y=bawah. isi = [{ label, nilai, catatan }]; skala huruf mengecil sampai semua muat.
    ukur(teks, px, tebal) = lebar. Hasil: { skala, kartu: [{x,y,w,h, baris: [{teks,x,y,px,tebal,peran}]}] } */
export function susunPoster(isi, ukur, { atas = 260, bawah = TINGGI - 100, sisi = 40, jarak = 16 } = {}) {
  const w = (LEBAR - 2 * sisi - jarak) / 2, pad = 22;
  for (let skala = 1; ; skala *= 0.94) {
    const gaya = { label: [22, 600], nilai: [38, 800], catatan: [16, 400] };
    const blok = isi.map((x) => ["label", "nilai", "catatan"].flatMap((peran) => {
      const px = gaya[peran][0] * skala, tebal = gaya[peran][1];
      return [x[peran]].flat().flatMap((s) => bungkus(s, w - 2 * pad, (z) => ukur(z, px, tebal))).map((teks) => ({ teks, px, tebal, peran }));
    }));
    const tinggi = blok.map((b) => 2 * pad * skala + b.reduce((a, l) => a + l.px * 1.3, 0));
    const baris = [];
    for (let i = 0; i < blok.length; i += 2) baris.push(Math.max(tinggi[i], tinggi[i + 1] ?? 0));
    const total = baris.reduce((a, h) => a + h + jarak, -jarak);
    if (total > bawah - atas && skala > 0.4) continue;
    let y = atas;
    const kartu = [];
    for (let i = 0; i < blok.length; i += 2) {
      const h = baris[i / 2];
      for (const j of [i, i + 1]) {
        if (!blok[j]) continue;
        const x = sisi + (j - i) * (w + jarak);
        let ty = y + pad * skala;
        kartu.push({ x, y, w, h, baris: blok[j].map((l) => { ty += l.px * 1.3; return { ...l, x: x + pad, y: ty - l.px * 0.3 }; }) });
      }
      y += h + jarak;
    }
    return { skala, kartu };
  }
}

export const tombolPosterHtml = (ref) => '<button type="button" class="jm-tbl" data-poster="' + String(ref).replace(/[^\w-]/g, "") + '">Poster PNG</button>';

/* satu pendengar dokumen: tombol berubah seketika, modul gambar dan datanya menyusul */
if (typeof document !== "undefined") {
  document.addEventListener("click", async (e) => {
    const b = e.target.closest?.("[data-poster]");
    if (!b || b.getAttribute("aria-busy") === "true") return;
    b.setAttribute("aria-busy", "true");
    try {
      await (await import("/inti/poster.js")).unduhPoster(b.dataset.poster);
    } catch (err) {
      console.error(err);
      const [{ kabar }, { t }] = await Promise.all([import("/inti/aksi_ex.js"), import("/i18n.js")]);
      kabar(t("aksi.gagal"));
    }
    b.removeAttribute("aria-busy");
  });
}
