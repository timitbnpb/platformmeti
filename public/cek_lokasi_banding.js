/* /cek-lokasi: banding sampai empat titik yang disimpan di perangkat. Bagian atas murni (diuji Node); pasang() satu-satunya yang menyentuh DOM. */
import { BOBOT } from "./cek_lokasi_hitung.js";

export const MAKS_TITIK = 4;
const KUNCI = "jm-cek-banding";
const sama = (a, b) => a.lat === b.lat && a.lng === b.lng && a.tek === b.tek;

export function tambahTitik(daftar, titik) {
  if (daftar.some((x) => sama(x, titik))) return { daftar, galat: "ganda" };
  if (daftar.length >= MAKS_TITIK) return { daftar, galat: "penuh" };
  return { daftar: [...daftar, titik], galat: null };
}

/** Baris tabel dan CSV: baris pertama kepala. Nilai tanpa data ditulis "tidak ada data", bukan nol. */
export function barisBanding(daftar, t, N) {
  const f = (v, d = 0) => (v == null ? t("cl.tanpa") : N(v, d));
  const b = (label, isi) => [label, ...daftar.map(isi)];
  return [
    b(t("cl.bd.titik"), (x) => `${x.lat}, ${x.lng}`),
    b(t("cl.kom.wilayah"), (x) => x.prov ?? t("cl.tanpa")),
    b(t("cl.bd.tek"), (x) => t("pj.tek." + x.tek)),
    b(t("cl.lap.total"), (x) => f(x.skor)),
    ...Object.keys(BOBOT).map((k) => b(`${t("cl.kom." + k)} (${t("cl.bobot", { n: BOBOT[k] })})`, (x) => f(x.kom?.[k]))),
    b(`${t("cl.f.gardu")} (km)`, (x) => f(x.gardu_km, 1)),
    b(`${t("cl.f.saluran")} (km)`, (x) => f(x.saluran_km, 1)),
    b(t("cl.bd.proyek"), (x) => f(x.proyek_km, 1)),
    b(t("cl.bd.tanggal"), (x) => x.tanggal),
  ];
}

const baca = () => { try { const a = JSON.parse(localStorage.getItem(KUNCI)); return Array.isArray(a) ? a.slice(0, MAKS_TITIK) : []; } catch { return []; } };
const tulis = (a) => { try { localStorage.setItem(KUNCI, JSON.stringify(a)); return true; } catch { return false; } };

export function pasang(wadah, { t, N, esc, ikon, ex, sumberHtml, ambilTitik }) {
  let daftar = baca(), pesan = "";
  const gambar = () => {
    const [kepala, ...isi] = daftar.length ? barisBanding(daftar, t, N) : [[]];
    const tabelHtml = () => (daftar.length ? `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak" aria-label="${esc(t("cl.bd.j"))}"><thead><tr>${kepala.map((x, i) => `<th scope="col">${esc(x)}${i ? ` <button type="button" class="jm-tbl jm-tbl-kecil" data-hapus="${esc(i - 1)}" aria-label="${esc(t("cl.bd.hapus", { n: i }))}">${ikon("silang", 14)}</button>` : ""}</th>`).join("")}</tr></thead><tbody>${isi.map((r) => `<tr>${r.map((c, i) => `<td data-label="${esc(kepala[i])}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "");
    wadah.innerHTML = ex({ id: "clBandingKartu", ikon: "banding", topik: t("cl.bd.ey"), judulHtml: esc(t("cl.bd.j")), subHtml: esc(t("cl.bd.sub")), aksiHtml: sumberHtml(esc(t("cl.bd.sumber"))),
      isiHtml: `<div class="cl-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-simpan>${ikon("lokasi", 16)}<span>${esc(t("cl.bd.simpan"))}</span></button>${daftar.length ? `<button type="button" class="jm-tbl" data-csv>${ikon("csv", 16)}<span>CSV</span></button>` : ""}</div><p class="cl-bantu" role="status">${esc(pesan)}</p>${tabelHtml()}` });
  };
  wadah.onclick = async (e) => {
    const h = e.target.closest("[data-hapus]");
    if (e.target.closest("[data-simpan]")) {
      const r = tambahTitik(daftar, ambilTitik());
      daftar = r.daftar;
      pesan = r.galat ? t("cl.bd." + r.galat) : tulis(daftar) ? t("cl.bd.disimpan", { n: daftar.length }) : t("cl.bd.gagal");
    } else if (h) { daftar = daftar.filter((_, i) => i !== Number(h.dataset.hapus)); tulis(daftar); pesan = ""; }
    else if (e.target.closest("[data-csv]")) {
      const [{ keCsv }, { unduhBlob }, { bahasa }] = await Promise.all([import("./inti/tabel_data.js"), import("./inti/aksi_ex.js"), import("./i18n.js")]);
      return unduhBlob(new Blob([keCsv(barisBanding(daftar, t, N), bahasa())], { type: "text/csv;charset=utf-8" }), "meti-banding-lokasi.csv");
    } else return;
    gambar();
    wadah.querySelector("[data-simpan]")?.focus(); // kartu digambar ulang: fokus papan ketik tidak boleh jatuh ke body
  };
  gambar();
}
