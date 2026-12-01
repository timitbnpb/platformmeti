/* Tautan langganan kalender milik akun (bertoken) + tombol "Cabut tautan kalender".
   GET /api/kalender/tautan -> {url}; POST /api/kalender/tautan/cabut -> {url} baru (tautan lama berhenti).
   Belum masuk atau API gagal: tautan umum /kalender.ics tetap dipakai dan tombol cabut tidak tampil.
   Konfirmasi memakai <dialog> bawaan (showModal): fokus awal di tombol aman (Batal), Esc menutup, peramban mengembalikan fokus. */
import { t } from "/i18n.js";
import { esc, ikon, api, galatTeks } from "/inti/umum.js";
import { kabar } from "/inti/aksi_ex.js";

let URL_AKUN = "";
export const urlIcs = () => URL_AKUN || `${location.origin}/kalender.ics`;
const urlGoogle = () => "https://calendar.google.com/calendar/r?cid=" + encodeURIComponent(urlIcs().replace(/^https?:/, "webcal:"));

/** Tombol cabut: tersembunyi sampai tautan akun berhasil dimuat. */
export const cabutHtml = () => `<button type="button" class="kal-bulat" data-cabut-ical aria-haspopup="dialog" aria-label="${esc(t("kal.cabut"))}" title="${esc(t("kal.cabut"))}"${URL_AKUN ? "" : " hidden"}>${ikon("blokir", 20)}</button>`;

/** Terapkan tautan akun ke kepala kalender yang sedang tampil (dipanggil lagi sesudah kepala digambar ulang). */
export function terapkanTautan() {
  const a = document.getElementById("kalLanggan");
  if (a) a.href = urlGoogle();
  for (const b of document.querySelectorAll("[data-cabut-ical]")) b.hidden = !URL_AKUN;
}

function dialog() {
  let d = document.getElementById("kalCabutDlg");
  if (d) return d;
  d = Object.assign(document.createElement("dialog"), { id: "kalCabutDlg", className: "jm-dlg kal-cabut-dlg" });
  d.setAttribute("aria-labelledby", "kalCabutJ");
  d.setAttribute("aria-describedby", "kalCabutP");
  d.setAttribute("closedby", "any"); // peningkatan bertahap: tanpa dukungan, Esc tetap menutup
  d.addEventListener("close", () => { const v = d.returnValue; d.returnValue = ""; if (v === "cabut") cabut(); });
  document.body.append(d);
  return d;
}
function isiDialog(d) {
  d.innerHTML = `<h1 class="kal-cabut-j" id="kalCabutJ">${esc(t("kal.cabut.j"))}</h1><p id="kalCabutP">${esc(t("kal.cabut.p"))}</p>
    <form method="dialog" class="kal-cabut-aksi"><button class="jm-tbl" value="batal" autofocus>${esc(t("kal.cabut.batal"))}</button><button class="jm-tbl jm-tbl-bahaya" value="cabut">${ikon("blokir", 16)}<span>${esc(t("kal.cabut.ya"))}</span></button></form>`;
}
async function cabut() {
  const tombol = [...document.querySelectorAll("[data-cabut-ical]")];
  for (const b of tombol) b.disabled = true;
  try {
    const r = await api("/api/kalender/tautan/cabut", { metode: "POST", badan: {} });
    if (r?.url) URL_AKUN = r.url;
    terapkanTautan();
    kabar(t("kal.cabut.ok"));
  } catch (e) { kabar(t("kal.cabut.gagal", { sebab: galatTeks(e.kode) })); }
  for (const b of tombol) b.disabled = false;
}

let terpasang = false;
export async function pasangTautanKalender() {
  if (!terpasang) {
    terpasang = true;
    document.addEventListener("click", (e) => {
      if (!e.target.closest?.("[data-cabut-ical]")) return;
      const d = dialog(); isiDialog(d);
      if (!d.open) d.showModal();
    });
  }
  try { const r = await api("/api/kalender/tautan"); if (r?.url) URL_AKUN = r.url; } catch { /* belum masuk atau layanan mati: tautan umum */ }
  terapkanTautan();
}
