/* /berkas-proyek#proyek: form "Proyek saya". Disimpan di perangkat ini saja (inti/proyek_saya.js); dimuat saat bagiannya dibuka. */
import { t } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { kabar } from "/inti/aksi_ex.js";
import { bacaProyek, simpanProyek, ANGKA_PROYEK } from "/inti/proyek_saya.js";

const medanHtml = (k, v, tipe = "number") => `<div class="jm-medan"><label for="py-${esc(k)}">${esc(t("py.m." + k))}</label><input class="jm-isian" id="py-${esc(k)}" name="${esc(k)}" type="${esc(tipe)}"${tipe === "number" ? ' step="any" inputmode="decimal"' : ' maxlength="80"'} value="${esc(v ?? "")}" autocomplete="off"></div>`;
const tautanHtml = (href, kunci) => `<a class="jm-tbl" href="${esc(href)}"><span>${esc(t(kunci))}</span></a>`;

export async function gambarProyek(wadah, provinsi) {
  const p = bacaProyek() ?? {};
  const q = p.lat != null && p.lng != null ? "?" + new URLSearchParams({ lat: p.lat, lng: p.lng }) : "";
  wadah.innerHTML = `<h2 id="bpJ" tabindex="-1">${esc(t("py.judul"))}</h2><p class="kn-jawab">${esc(t("py.lead"))}</p>
<form id="pyForm" novalidate><div class="bp-py">${medanHtml("nama", p.nama, "text")}<div class="jm-medan"><label for="py-prov">${esc(t("py.m.prov"))}</label><select class="jm-pilih" data-asli id="py-prov" name="prov"><option value=""></option>${provinsi.map((x) => `<option value="${esc(x.kode)}"${x.kode === p.prov ? " selected" : ""}>${esc(x.provinsi)}</option>`).join("")}</select></div>${ANGKA_PROYEK.map((k) => medanHtml(k, p[k])).join("")}</div>
<p class="kb-lanjut"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 18)}<span>${esc(t("py.simpan"))}</span></button><button type="button" class="jm-tbl" data-py-hapus>${esc(t("py.hapus"))}</button></p></form>
<h3>${esc(t("py.buka"))}</h3><p class="kb-lanjut">${tautanHtml("/alat?a=B01", "py.t.b01")}${tautanHtml("/hitung#plts-rumah", "py.t.rumah")}${tautanHtml("/hitung#plts-usaha", "py.t.usaha")}${tautanHtml("/cek-lokasi" + q, "py.t.lokasi")}</p>`;
  const form = wadah.querySelector("#pyForm");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = simpanProyek(Object.fromEntries(new FormData(form)));
    kabar(t(ok ? "py.tersimpan" : "py.gagal"));
    if (ok) await gambarProyek(wadah, provinsi);
  });
  form.querySelector("[data-py-hapus]").addEventListener("click", () => { simpanProyek(null); gambarProyek(wadah, provinsi); });
}
