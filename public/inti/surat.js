/* Tombol "Kirim pesan" di profil lembaga dan orang. Tombol muncul hanya bila server menjawab sasaran punya kotak masuk; kontak tidak pernah dikirim ke peramban. */
import { t } from "/i18n.js";
import { api, esc, ikon } from "/inti/umum.js";

export const tombolSuratHtml = (ke, kelas = "jm-tbl") => `<a class="${esc(kelas)}" data-srt-tombol href="/kotak-masuk?ke=${encodeURIComponent(ke)}">${ikon("surel", 18)}<span>${esc(t("srt.kirim_pesan"))}</span></a>`;

/** ke: "org:<id>" | "orang:<id>". Galat (tabel belum ada, tamu) = tanpa tombol. */
export async function pasangTombolSurat(wadah, ke, kelas) {
  if (!wadah) return;
  const r = await api("/api/surat/tujuan?ke=" + encodeURIComponent(ke)).catch(() => null);
  if (["ada", "langsung", "sekretariat"].includes(r?.bisa) && !wadah.querySelector("[data-srt-tombol]")) wadah.insertAdjacentHTML("beforeend", tombolSuratHtml(ke, kelas));
}
