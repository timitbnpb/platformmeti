/* Pola gaya tulis (docs/perencanaan/GAYA-TULIS.md), satu sumber untuk gerbang (scripts/mesin/periksa_tulisan.mjs)
   dan saran di /media/tulis. Murni, tanpa impor. Pola ditulis sebagai literal regex, bukan teks. */
const K = (r) => new RegExp("(?<![\\p{L}-])(?:" + r.source + ")(?![\\p{L}-])", "iu");
export const POLA = {
  id: {
    "kontras retoris": K(/bukan (?:hanya|sekadar|cuma|semata)|tidak (?:hanya|sekadar)|tak (?:hanya|sekadar)|lebih dari sekadar/),
    "bukan X melainkan Y": K(/melainkan/),
    "kata sanjung": K(/komprehensif|holistik|revolusioner|terdepan|mutakhir|transformatif|krusial|inovatif|dinamis|menyeluruh|mulus|canggih|luar biasa|kaya akan|beragam macam|sinergi(?:s|tas)?/),
    "makna dibesar-besarkan": K(/(?:ber)?peran (?:penting|krusial|kunci|vital|sentral)|tonggak (?:penting|sejarah)|titik balik|babak baru|garda (?:terdepan|depan)|tak terpisahkan|tulang punggung|menjadi bukti|jantung (?:dari|transisi)/),
    "ajakan iklan": K(/mari|jelajahi|wujudkan|rasakan|saatnya|siap (?:membantu|menemani)|dalam genggaman|satu klik|sekali klik|ujung ke ujung/),
    "pengantar kosong": K(/perlu (?:dicatat|diketahui|diingat) bahwa|penting untuk|di era|seiring (?:dengan )?(?:perkembangan|berjalannya)|dalam rangka|pada dasarnya|pada akhirnya|secara keseluruhan|dengan demikian|tak heran/),
    "sumber kabur": K(/para (?:ahli|pakar|pengamat)|banyak pihak|berbagai (?:pihak|sumber)|(?:sejumlah|beberapa) (?:pihak|kalangan)/),
    "sisa obrolan": K(/semoga (?:membantu|bermanfaat)|tentu saja|jangan ragu|berikut adalah/),
    "kata kerja berputar": K(/merupakan sebuah|berfungsi sebagai|memungkinkan (?:anda|pengguna) untuk|melakukan (?:pencarian|pengecekan|pemeriksaan|penyaringan|perbandingan)/),
  },
  en: {
    "kontras retoris": /\bnot (?:just|only|merely|simply)\b|\bmore than just\b|\bisn't just\b/i,
    "kosakata AI": /\b(?:delv\w+|tapestry|testament|pivotal|crucial|seamless\w*|robust|leverag\w+|foster\w*|showcas\w+|underscor\w+|vibrant|intricate|meticulous\w*|holistic|cutting-edge|groundbreaking|game-chang\w+|empower\w*|unlock\w*|streamlin\w+|comprehensive|ever-evolving|landscape|additionally|furthermore|moreover)\b/i,
    "menghindari is/has": /\b(?:serves? as|stands? as|boasts?)\b/i,
    "ekor -ing": /, (?:highlighting|underscoring|ensuring|reflecting|fostering|showcasing|emphasi[sz]ing|enabling|empowering)\b/i,
    "ajakan iklan": /\b(?:let's|explore|discover|dive in|at your fingertips|one-stop|end[- ]to[- ]end|look no further)\b/i,
    "pengantar kosong": /\b(?:it is (?:important|worth) (?:to note|noting)|it's worth noting|in order to|at its core|in today's|when it comes to|in conclusion|in summary)\b/i,
    "sumber kabur": /\b(?:experts (?:say|argue|believe)|industry reports|observers|some critics)\b/i,
    "sisa obrolan": /\b(?:i hope this|feel free|certainly!|great question|let me know)\b/i,
  },
  semua: {
    "tanda pisah": /[\u2013\u2014]|\s--\s/, "tanda kutip melengkung": /[\u201c\u201d\u2018\u2019]/, "emoji": /(?![©®™])\p{Extended_Pictographic}/u,
    "tanda seru": /!(?=\s|$)/, "sisa markdown": /\*\*|^#{1,4} |```/, "isian contoh": /\b(?:lorem ipsum|TODO|XX-XX|INSERT_)/i,
  },
};
/** Pelanggaran pada satu teks. bahasa: "id" | "en". */
export function periksa(teks, bahasa) {
  const s = String(teks).replace(/https?:\/\/\S+/g, "");
  return Object.entries({ ...POLA.semua, ...POLA[bahasa] }).flatMap(([aturan, re]) => { const m = s.match(re); return m ? [{ aturan, kata: m[0] }] : []; });
}
