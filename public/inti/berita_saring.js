// Judul yang bukan berita energi terbarukan atau kelistrikan: harga BBM harian, antrean SPBU, ganjil genap, penangkapan karhutla.
// Arsip tidak dipangkas; saringan dipakai saat menampilkan dan saat menambah baris baru.
const BUANG = /\bharga\s+(bbm|pertamax|pertalite|bensin|solar\b(?!\s+(panel|cell|pv)))|\bspbu\b|ganjil.?genap|(ditangkap|tersangka)[^,]*karhutla|karhutla[^,]*(ditangkap|tersangka)/i;
const EBT = /\b(plts|pltb|pltp|plta|pltmh?|pltbm|spklu|surya|listrik|energi (baru|terbarukan)|panas ?bumi|biodiesel|bioetanol|biomassa|hidrogen)\b/i;
// Undian dan bagi-bagi hadiah: menyebut mobil listrik, tetapi bukan berita energi.
const PROMOSI = /\b(undian|giveaway|pesta hadiah|bagi-?bagi hadiah)\b|\bbagikan \d+ (mobil|motor)\b/i;
export const beritaRelevan = (a) => !PROMOSI.test(a.judul) && (!BUANG.test(a.judul) || EBT.test(a.judul));
