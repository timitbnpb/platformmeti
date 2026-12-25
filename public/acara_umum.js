/* Pembantu kecil bersama layar ruang acara: /acara, /acara/<kode>, formulir pengelola, dan tab Ruang acara di /admin. Murni tampilan. */
import { t, tanggal, ada } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { jendelaBorang } from "/inti/borang.js";
import { jamZona } from "/kalender_fmt.js";

const WARNA = { dikonfirmasi: "ok", berlangsung: "ok", selesai: "", rancangan: "warn", batal: "bad", hadir: "ok", wakil: "ok", tidak: "bad", belum: "warn", pasti: "ok", lunas: "ok", diundang: "warn", diusulkan: "warn",
  disahkan: "ok", usulan: "warn", ditolak: "bad", tolak: "bad", sah: "ok", diajukan: "warn", draf: "warn", direvisi: "", disetor: "warn", perbaikan: "bad", siap: "ok", ditandatangani: "ok", belum_dipastikan: "warn",
  prospek: "", dihubungi: "", berminat: "warn", dikerjakan: "warn", terpenuhi: "ok", kosong: "", dipesan: "warn", setuju: "ok", keberatan: "bad" };
export const pilHtml = (awalan, s) => `<span class="jm-pil${WARNA[s] ? " jm-pil-" + WARNA[s] : ""}">${esc(t(awalan + s))}</span>`;
/** Judul bawaan templat disimpan sebagai kunci kamus (acara.tugas.*, acara.kelompok.*); selain itu teks apa adanya. */
export const tk = (s) => (typeof s === "string" && /^acara\.[a-z_.]+$/.test(s) && ada(s) ? t(s) : s || "");
const jamTeks = (s) => (s?.length > 10 ? s.slice(11).replace(":", ".") : "");
export function waktuTeks(mulai, selesai, zona = "") {
  if (!mulai) return t("acr.belum_pasti");
  const a = mulai.slice(0, 10), b = (selesai || mulai).slice(0, 10), j = jamTeks(mulai), k = jamTeks(selesai);
  return `${b !== a ? `${tanggal(a)} - ${tanggal(b)}` : tanggal(a)}${j ? `, ${j}${k && b === a ? " - " + k : ""}${zona ? " " + zona : ""}` : ""}`;
}
export const tglRuang = (r) => (r.mulai && r.status === "rancangan" ? t("acr.tanggal_kerja", { tgl: waktuTeks(r.mulai, r.selesai, r.zona) }) : waktuTeks(r.mulai, r.selesai, r.zona));
/** Butir 50: "08.30 - 10.00 WIB, 09.30 - 11.00 WITA, 10.30 - 12.00 WIT" dari zona acara. "" bila acara tanpa jam atau tanpa zona (tidak ditebak). */
export const tigaZonaTeks = (mulai, selesai, zona) => jamZona(mulai, selesai, zona).map((x) =>
  `${x.mulai}${x.selesai ? " - " + x.selesai : ""} ${x.zona}${x.geser ? ` (${t(x.geser > 0 ? "acr.zona.besok" : "acr.zona.kemarin")})` : ""}`).join(", ");
/** Dialog formulir ruang acara: jendelaBorang dengan kisi dua kolom (acara.css .ac-dlg). */
export const borang = (opsi) => { const d = jendelaBorang(opsi); d.classList.add("ac-dlg"); return d; };
