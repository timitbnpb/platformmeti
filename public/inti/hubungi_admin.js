/* Satu pintu "Hubungi admin" untuk halaman akun (masuk, aktivasi, ganti sandi).
   ADMIN_WA: nomor WhatsApp admin, format internasional tanpa tanda (mis. 62812xxxx). Belum ada dari pemilik: biarkan kosong, tombol memakai surel resmi. */
export const ADMIN_WA = "";
export const ADMIN_SUREL = "meti.ires@gmail.com";
/* Fungsi murni: { ikon, href }. Nomor terisi = WhatsApp dengan pesan awal; kosong = surel dengan judul terisi. */
export function tautanAdmin(judul, pesan, wa = ADMIN_WA) {
  const no = String(wa ?? "").replace(/\D/g, "");
  return no
    ? { ikon: "whatsapp", href: `https://wa.me/${no}?text=${encodeURIComponent(pesan)}` }
    : { ikon: "surel", href: `mailto:${ADMIN_SUREL}?subject=${encodeURIComponent(judul)}` };
}
/* Murni: tautan wa.me ke nomor orang lain (dibuka admin sendiri, tidak terkirim otomatis). 0812.., 812.., +62.., 0062.. menjadi 62812..; nomor tak masuk akal = null. */
export function tautanWa(hp, pesan) {
  let n = String(hp ?? "").replace(/\D/g, "").replace(/^00/, "");
  n = n.startsWith("620") ? "62" + n.slice(3) : n.startsWith("0") ? "62" + n.slice(1) : n.startsWith("8") ? "62" + n : n;
  return n.length >= 9 && n.length <= 15 ? `https://wa.me/${n}?text=${encodeURIComponent(pesan)}` : null;
}
