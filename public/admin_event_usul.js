/* /admin tab Event anggota (0074): baca, setujui, tolak, atau turunkan event yang dibuat anggota dan perusahaan. */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, kosongHtml } from "/inti/umum.js";
import { pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { kepalaTab, keadaan } from "/admin_umum.js";
import { jendelaBorang } from "/inti/borang.js";

const STATUS = ["menunggu", "tayang", "ditolak", "batal"];
const keadaanHtml = (k) => keadaan(k, true);
const tblHtml = (x, putusan, ik, kelas) => `<button type="button" class="jm-tbl ${esc(kelas)}" data-putus="${esc(putusan)}" data-id="${Number(x.id)}">${ikon(ik, 16)}<span>${esc(t("aeu.p." + putusan))}</span></button>`;
const aksiHtml = (x) => (x.milik ? `<p class="jm-bantu">${esc(t("aeu.sendiri"))}</p>`
  : x.status === "menunggu" ? `<div class="bo-aksi">${x.lewat ? "" : tblHtml(x, "setuju", "centang", "jm-tbl-utama")}${tblHtml(x, "tolak", "silang", "jm-tbl-bahaya")}</div>`
  : x.status === "tayang" ? `<div class="bo-aksi"><a class="jm-tbl" href="/event/${encodeURIComponent(x.slug)}">${ikon("info", 16)}<span>${esc(t("evu.lihat"))}</span></a>${tblHtml(x, "cabut", "blokir", "jm-tbl-bahaya")}</div>` : "");
const jamTeks = (x) => (x.jam_mulai ? `${[x.jam_mulai, x.jam_selesai].filter(Boolean).join("-").replaceAll(":", ".")} WIB` : "");
const metaTeks = (x) => [t("aeu.dari", { nama: x.nama }), x.organisasi_nama || t("evu.pribadi"), t("kal.jenis." + x.jenis), x.akhir > x.tanggal ? t("evu.sampai", { a: tanggal(x.tanggal), b: tanggal(x.akhir) }) : tanggal(x.tanggal), jamTeks(x), t("evu.mode." + x.mode), x.lokasi, t("evu.lht." + x.terlihat), x.kuota && t("aeu.kuota", { n: angka(x.kuota) })].filter(Boolean);
const butirHtml = (x, poster) => `<li class="bo-butir"><h3>${esc(x.judul)}</h3><p class="bo-meta">${metaTeks(x).map((v) => `<span>${esc(v)}</span>`).join("")}</p>
  ${poster(x) ? `<img src="${esc(poster(x))}" alt="${esc(t("evu.poster_kini"))}" class="evu-poster" loading="lazy" decoding="async">` : ""}<p class="bo-isi">${esc(x.uraian)}</p>${x.tautan ? `<p>${esc(t("evu.f.tautan"))}: ${esc(x.tautan)}</p>` : ""}${x.alasan ? `<p class="bo-tanggapan">${esc(x.alasan)}</p>` : ""}${aksiHtml(x)}</li>`;
/** dasar dan poster diganti admin METI Wilayah (/api/wilayah/admin/acara); bawaan = rute pusat. */
export function panelEventUsul(panel, { dasar = "/api/admin/event-usul", poster = (x) => x.poster } = {}) {
  const S = { status: "menunggu", hal: 1, baris: [] };
  panel.innerHTML = `${kepalaTab("tiket", "aeu.ey", "aeu.j", "aeu.d")}<div class="bo-saring">${pilihHtml({ id: "aeuStatus", ikon: "centang", label: t("asr.f.status"), nilai: S.status, opsi: STATUS.map((k) => [k, t("evu.st." + k)]) })}</div><div id="aeuDaftar">${hantuHtml(4)}</div>`;
  const el = panel.querySelector("#aeuDaftar");
  const muat = async () => {
    try {
      const r = await api(`${dasar}?status=${encodeURIComponent(S.status)}&hal=${Number(S.hal)}`), total = r.hitung[S.status] || 0;
      S.baris = r.baris;
      nanti(() => { el.innerHTML = total ? `<ul class="bo-daftar">${r.baris.map((x) => butirHtml(x, poster)).join("")}</ul>${paginasiHtml({ hal: S.hal, total, per: r.per })}` : kosongHtml("aeu.kosong"); });
    } catch (e) { el.innerHTML = keadaanHtml(e.kode); }
  };
  panel.onchange = (e) => { if (e.target.id === "aeuStatus") { S.status = e.target.value; S.hal = 1; muat(); } };
  panel.onclick = (e) => {
    const h = e.target.closest("[data-hal]"), b = e.target.closest("[data-putus]");
    if (h && !h.disabled) { S.hal = Number(h.dataset.hal); sorotHalaman(h, S.hal); nanti(muat); }
    if (!b) return;
    const x = S.baris.find((y) => y.id === Number(b.dataset.id)), putusan = b.dataset.putus;
    jendelaBorang({ judul: x.judul, tombol: t("aeu.p." + putusan), isiHtml: () => `<p>${esc(t("aeu.b." + putusan))}</p>`, medan: putusan === "setuju" ? [] : [{ nama: "alasan", label: "aeu.f.alasan", jenis: "panjang", wajib: true, min: 3, maks: 500, bantu: "aeu.f.alasan_b" }],
      kirim: (d) => api(dasar + "/" + Number(x.id), { metode: "POST", badan: { putusan, versi: x.versi, ...d } }).then(muat, (g) => { if (g.kode === "konflik") { muat(); g.teks = t("aeu.berubah"); } throw g; }) });
  };
  muat();
}
