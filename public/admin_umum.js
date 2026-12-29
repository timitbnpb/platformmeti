/* Pembantu bersama tab admin baru (koreksi, audit, kesehatan, statistik, konten beranda). */
import { t, angka } from "/i18n.js";
import { esc, api, ikon, galatHtml } from "/inti/umum.js";
import { khSisi } from "/inti/kh.js";

const simpan = {};
/** Muat /data/<nama>.json sekali. */
export const data = (nama) => (simpan[nama] ||= fetch(`/data/${nama}.json`).then((r) => { if (!r.ok) throw new Error(nama); return r.json(); }).catch((e) => { delete simpan[nama]; throw e; }));

/** Semua halaman antrean berhalaman ({baris, total}) supaya cari, saringan, dan urut berlaku pada data penuh. ponytail: maks 20 halaman (1000 baris); saring di server bila antrean lebih panjang. */
export async function semuaHalaman(url, opsi) {
  const baris = [];
  let d;
  for (let hal = 1; hal <= 20; hal++) {
    d = await api(url(hal), opsi);
    baris.push(...(d.baris || []));
    if (!d.baris?.length || baris.length >= (d.total ?? baris.length)) break;
  }
  return { ...d, baris };
}

/** Kepala tab standar (.jm-kh): sisi kanan = ubin angka nyata tab itu, dipasang lewat ubinKepala() setelah data datang. */
export const kepalaTab = (ik, ey, j, d) => `<section class="jm-kh jm-kh-satu jm-kh-tab"><div class="jm-kh-teks"><p class="jm-kh-ey">${ikon(ik, 16)}<span>${esc(t(ey))}</span></p><h2>${esc(t(j))}</h2><p class="jm-kh-lead">${esc(t(d))}</p></div></section>`;
/** Pasang ubin angka [{ikon, nilai, label}] di kepala tab; nilai angka diformat angka(). */
export const ubinKepala = (panel, items) => {
  const kh = panel.querySelector(".jm-kh-tab");
  if (kh) khSisi(kh, { ubin: items.map((u) => ({ ...u, nilai: typeof u.nilai === "number" ? angka(u.nilai) : u.nilai })) });
};

/** Aksi merusak satu tombol: klik pertama mengganti isinya jadi "Yakin?", klik kedua dalam 4 detik baru true. */
export function yakin(b) {
  if (b.dataset.yakin) return true;
  const isi = [...b.childNodes];
  b.dataset.yakin = "1";
  b.textContent = t("kam.yakin");
  setTimeout(() => { if (b.isConnected) { delete b.dataset.yakin; b.replaceChildren(...isi); } }, 4000);
  return false;
}

/** Galat 503 fitur_belum_aktif tampil sebagai keadaan rapi, bukan alarm. */
export const keadaan = (kode, muatUlang) => (kode === "fitur_belum_aktif"
  ? `<div class="jm-kosong" role="status">${ikon("kunci", 32)}<p><strong>${esc(t("adm.belum_aktif"))}</strong></p><p class="jm-bantu">${esc(t("adm.belum_aktif.d"))}</p></div>`
  : galatHtml(kode, muatUlang));

export const aman = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
/** waktu dari server: detik unix, angka teks, atau ISO. */
export const detik = (w) => (typeof w === "number" ? w : /^\d+$/.test(String(w)) ? Number(w) : Math.floor(Date.parse(w) / 1000));

/** Tab gelombang 4 yang juga terbuka bagi peran di luar admin dan super; dipakai /admin dan /otorisasi supaya saringan perannya satu sumber. Server tetap hakimnya. */
export const PERAN_TAB_G4 = { perkenalan: ["pengurus", "admin", "super"], keanggotaan: ["pengurus", "admin", "super", "wilayah"], macet: ["kurator", "pengurus", "admin", "super"], koreksi: ["kurator", "admin", "super"], survei: ["pengurus", "admin", "super"] };
