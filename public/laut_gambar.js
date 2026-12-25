/* /energi-laut: gambar cara kerja tiap teknologi. SVG buatan sendiri, diam (tanpa gerak), warna dari token lewat kelas di energi-laut.css.
   Angka di lingkaran mengikuti nomor langkah pada teks cara kerja di sebelahnya. Bukan salinan gambar dari sumber mana pun. */
import { esc } from "/inti/umum.js";

const no = (x, y, n) => '<g class="elt-g-no"><circle cx="' + x + '" cy="' + y + '" r="9"/><text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle">' + n + "</text></g>";
const LAUT = '<path class="elt-g-air" d="M0 74q15-12 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V150H0Z"/><path class="elt-g-ombak" d="M0 74q15-12 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0"/>';
const DASAR = '<path class="elt-g-dasar" d="M0 140H240V150H0Z"/>';
const ROTOR = (x, y, r = 11) => { const a = (r * 0.87).toFixed(1), b = (r * 0.5).toFixed(1); return '<circle class="elt-g-alat" cx="' + x + '" cy="' + y + '" r="' + r + '"/><path class="elt-g-bilah" d="M' + x + " " + y + "v-" + r + "M" + x + " " + y + "l" + a + " " + b + "M" + x + " " + y + "l-" + a + " " + b + '"/>'; };
const GEN = (x, y) => '<rect class="elt-g-gen" x="' + x + '" y="' + y + '" width="26" height="16" rx="3"/><path class="elt-g-petir" d="M' + (x + 15) + " " + (y + 2) + 'l-6 7h5l-3 6"/>';

const G = {
  /* kolom air berosilasi: ruang beton terbuka di bawah air, udara di atasnya memutar turbin */
  owc: LAUT + DASAR + '<path class="elt-g-beton" d="M150 150V34H222V150H206V50H166V98H150Z"/><path class="elt-g-air2" d="M166 84q10-8 20 0t20 0V140H166Z"/><path class="elt-g-udara" d="M176 74V58M196 74V58"/>' + ROTOR(186, 28) + GEN(210, 10) + no(60, 54, 1) + no(186, 104, 2) + no(186, 66, 3) + no(160, 22, 4) + no(223, 40, 5),
  /* pelampung titik: pelampung naik turun terhadap jangkar di dasar laut */
  pelampung: LAUT + DASAR + '<path class="elt-g-garis" d="M96 78V128M96 136H222V70"/><rect class="elt-g-beton" x="84" y="128" width="24" height="12" rx="2"/><rect class="elt-g-gen" x="90" y="96" width="12" height="22" rx="3"/><ellipse class="elt-g-alat" cx="96" cy="68" rx="22" ry="12"/><path class="elt-g-darat" d="M210 150V60H240V150Z"/>' + no(96, 42, 1) + no(40, 54, 2) + no(120, 106, 3) + no(170, 124, 4),
  /* pelampung berlengan di dinding pemecah gelombang */
  "pelampung-pemecah": LAUT + DASAR + '<path class="elt-g-beton" d="M170 150V40H240V150Z"/><path class="elt-g-garis" d="M172 52L118 66"/><ellipse class="elt-g-alat" cx="106" cy="68" rx="20" ry="9"/><path class="elt-g-garis" d="M150 58V44H190"/>' + GEN(196, 22) + no(106, 44, 1) + no(40, 54, 2) + no(152, 78, 3) + no(226, 54, 4),
  /* atenuator: silinder apung bersambung searah datangnya ombak */
  atenuator: LAUT + DASAR + '<rect class="elt-g-alat" x="38" y="60" width="40" height="13" rx="6" transform="rotate(-10 58 66)"/><rect class="elt-g-alat" x="82" y="66" width="40" height="13" rx="6" transform="rotate(10 102 72)"/><rect class="elt-g-alat" x="126" y="60" width="40" height="13" rx="6" transform="rotate(-10 146 66)"/><circle class="elt-g-gen" cx="80" cy="68" r="4"/><circle class="elt-g-gen" cx="124" cy="68" r="4"/><path class="elt-g-garis" d="M40 72L26 140M166 66Q190 120 240 132"/>' + no(102, 44, 1) + no(80, 92, 2) + no(124, 92, 3) + no(206, 110, 4),
  /* limpasan: ombak naik lereng, air ditampung lalu turun lewat turbin */
  limpasan: LAUT + DASAR + '<path class="elt-g-beton" d="M96 150L150 44H226V150H206V62H160V150Z"/><path class="elt-g-air2" d="M160 54H206V62H160Z"/><path class="elt-g-garis" d="M183 62V112"/>' + ROTOR(183, 122, 9) + GEN(212, 24) + no(110, 62, 1) + no(183, 36, 2) + no(172, 96, 3) + no(226, 54, 4),
  /* sirip berosilasi: daun berengsel di dasar memompa air ke darat */
  sirip: LAUT + DASAR + '<path class="elt-g-alat" d="M84 138L100 60L112 62L98 140Z"/><circle class="elt-g-gen" cx="91" cy="138" r="5"/><path class="elt-g-garis" d="M104 132H200V96"/><path class="elt-g-darat" d="M190 150V84H240V150Z"/>' + ROTOR(214, 70, 9) + no(70, 100, 1) + no(40, 54, 2) + no(150, 118, 3) + no(214, 46, 4),
  /* massa berayun di dalam lambung tertutup */
  "massa-bandul": LAUT + DASAR + '<path class="elt-g-beton" d="M70 52H170L156 88H84Z"/><path class="elt-g-garis" d="M120 56L104 78"/><circle class="elt-g-alat" cx="102" cy="80" r="8"/><circle class="elt-g-gen" cx="120" cy="56" r="4"/>' + GEN(132, 60) + '<path class="elt-g-garis" d="M88 88L60 140M152 88L184 140"/>' + no(40, 54, 1) + no(86, 66, 2) + no(120, 40, 3) + no(186, 70, 4),
  /* arus laut: turbin di dasar selat diputar arus pasang surut */
  arus: LAUT + DASAR + '<path class="elt-g-garis" d="M120 140V98"/>' + ROTOR(120, 94, 20) + '<path class="elt-g-arus" d="M20 94H70M20 112H60M170 94H220M176 112H216"/><path class="elt-g-garis" d="M120 140H240"/>',
  /* pasang surut: bendung memisahkan kolam dan laut, air lewat turbin saat muka air berbeda */
  "pasang-surut": '<path class="elt-g-air" d="M0 60H112V150H0Z"/><path class="elt-g-air2" d="M128 98H240V150H128Z"/>' + DASAR + '<path class="elt-g-beton" d="M112 40H128V150H112Z"/>' + ROTOR(120, 122, 7) + '<path class="elt-g-arus" d="M70 122H104M136 122H170"/>',
  /* panas laut: air permukaan hangat dan air dalam dingin menjalankan mesin di anjungan */
  otec: '<path class="elt-g-hangat" d="M0 60H240V92H0Z"/><path class="elt-g-air" d="M0 92H240V150H0Z"/><rect class="elt-g-beton" x="84" y="44" width="72" height="22" rx="3"/><path class="elt-g-garis" d="M106 66V88M134 66V146"/>' + GEN(107, 26) + '<path class="elt-g-arus" d="M40 76H84M146 128H190"/>',
  /* beda kadar garam: air tawar dan air laut dipisah selaput */
  salinitas: '<path class="elt-g-air2" d="M30 50H120V120H30Z"/><path class="elt-g-air" d="M120 50H210V120H120Z"/><path class="elt-g-selaput" d="M120 44V126"/><path class="elt-g-arus" d="M80 86H112M128 86H160"/>' + GEN(107, 16),
};
const PER_JENIS = { "kolom-air-berosilasi": "owc", "pelampung-titik": "pelampung", atenuator: "atenuator", "terminator-limpasan": "limpasan", "sirip-berosilasi": "sirip", lain: "massa-bandul" };
/** Gambar untuk id teknologi (atau jenisnya); "" bila belum ada gambarnya. */
export function gambarHtml(id, jenis, label) {
  const g = G[id] || G[PER_JENIS[jenis]];
  return g ? '<svg class="elt-g" viewBox="0 0 240 150" role="img" aria-label="' + esc(label) + '"><title>' + esc(label) + "</title>" + g + "</svg>" : "";
}
