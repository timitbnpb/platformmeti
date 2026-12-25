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
