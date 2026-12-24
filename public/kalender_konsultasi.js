/* /kalender tab Konsultasi (G45-605; ALUR gelombang 4 §6): tenggat masukan dokumen konsultasi yang terbit, tampilan bulan dan daftar.
   Data: GET /api/konsultasi?tenggat=1 (hanya dokumen terbit bertenggat). Kelas tenggat dihitung inti/tenggat.js (WIB) dan tampil sebagai pil bertulisan,
   bukan warna saja. Tiap butir menaut ke ruang masukan (/regulasi?kd=<id>#konsultasi).
   INP: tombol tampilan, bulan, dan nomor halaman berubah seketika; isi digambar lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, galatHtml, hantuHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { kelasTenggat } from "/inti/tenggat.js";

const PER = 10, KELAS = ["kritis", "dekat", "ada", "lewat"];
const PIL = { kritis: "jm-pil-bad", dekat: "jm-pil-warn", ada: "jm-pil-ok", lewat: "jm-pil-mati" };
const aman = (u) => (/^https:\/\//i.test(u || "") ? u : "");
const ymWib = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 7);
const geser = (ym, n) => { const [y, m] = ym.split("-").map(Number), k = y * 12 + (m - 1) + n; return `${Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, "0")}`; };
const namaBulan = (ym) => tanggal(ym + "-01", { gaya: "panjang" }).replace(/^1 |1日$/g, "");
/** Pil kelas: "Kritis, sisa 2 hari", "Hari terakhir", "Lewat 3 hari". */
export const pilTenggatHtml = (kelas, sisa) => `<span class="jm-pil ${PIL[kelas] || "jm-pil-mati"}">${esc(t("kk.kelas." + kelas))}${sisa === null ? "" : `, ${esc(sisa === 0 ? t("kk.sisa0") : sisa < 0 ? t("kk.lewat", { n: angka(-sisa) }) : t("kk.sisa", { n: angka(sisa) }))}`}</span>`;

export async function pasang(panel = document.getElementById("panelKons")) {
  if (!panel || panel.dataset.siap) return;
  panel.dataset.siap = "1";
  const S = { baris: [], tampil: "bulan", bulan: ymWib(Date.now()), kelas: "", jenis: "", hal: 1 };
  const bungkus = (isiHtml, aksiHtml = "") => exHtml({ id: "kkKartu", ikon: "palu", topik: t("kk.topik"), judulHtml: esc(t("kk.j")), subHtml: esc(t("kk.sub")), aksiHtml, isiHtml });
  const saring = () => S.baris.filter((r) => (!S.kelas || r.kelas === S.kelas) && (!S.jenis || r.jenis === S.jenis));
  const barisHtml = (r) => `<tr id="kk-${esc(r.id)}"><td class="jm-nowrap" data-l="${esc(t("kk.k.tenggat"))}">${esc(tanggal(r.tenggat))}</td>
      <td data-l="${esc(t("kk.k.kelas"))}">${pilTenggatHtml(r.kelas, r.sisa)}</td>
      <td data-l="${esc(t("kk.k.dokumen"))}"><a class="kk-judul" href="/regulasi?kd=${encodeURIComponent(r.id)}#konsultasi">${esc(r.judul)}</a><small>${esc([t("kons.jenis." + r.jenis), r.instansi, r.tahap ? t("kons.tahap." + r.tahap) : ""].filter(Boolean).join(", "))}${r.diikuti ? ` <span class="jm-pil jm-pil-mati">${esc(t("kk.diikuti"))}</span>` : ""}</small></td>
      <td data-l="${esc(t("kk.k.aksi"))}"><div class="jm-sel-aksi"><a class="jm-tbl jm-tbl-kecil jm-tbl-utama" href="/regulasi?kd=${encodeURIComponent(r.id)}#konsultasi">${ikon("palu", 16)}<span>${esc(t("kk.beri_masukan"))}</span></a>${aman(r.sumber_url) ? `<a class="jm-tbl jm-tbl-kecil" href="${esc(aman(r.sumber_url))}" target="_blank" rel="noopener noreferrer">${ikon("tautan", 16)}<span>${esc(t("kk.sumber"))}</span></a>` : ""}</div></td></tr>`;
  const tabelHtml = (a) => `<div class="jm-gulir"><table class="jm-tabel" data-urut-terpasang="1"><thead><tr>${["tenggat", "kelas", "dokumen"].map((k) => `<th scope="col">${esc(t("kk.k." + k))}</th>`).join("")}<th scope="col" data-urut="tidak">${esc(t("kk.k.aksi"))}</th></tr></thead><tbody>${a.map((r) => barisHtml(r)).join("")}</tbody></table></div>`;
  const kosong = (kunci) => `<div class="jm-kosong" role="status">${ikon("kalender", 32)}<p>${esc(t(kunci))}</p></div>`;

  function bulanHtml() {
    const a = saring().filter((r) => r.tenggat.startsWith(S.bulan)), [y, m] = S.bulan.split("-").map(Number);
    const awal = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, hari = new Date(Date.UTC(y, m, 0)).getUTCDate(), hariIni = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const per = new Map(); for (const r of a) per.set(r.tenggat, [...(per.get(r.tenggat) || []), r]);
    const sel = Array.from({ length: awal }, () => `<td class="kk-luar"></td>`);
    for (let h = 1; h <= hari; h++) {
      const tg = `${S.bulan}-${String(h).padStart(2, "0")}`, isi = per.get(tg) || [], berat = KELAS.find((k) => isi.some((r) => r.kelas === k));
      sel.push(`<td class="${tg === hariIni ? "kk-kini" : ""}"${tg === hariIni ? ' aria-current="date"' : ""}><span class="kk-tgl">${esc(angka(h))}</span>${isi.length ? `<a class="jm-pil ${PIL[berat]} kk-n" href="#kk-${esc(isi[0].id)}" title="${esc(isi.map((r) => r.judul).join("; "))}" aria-label="${esc(t("kk.n_tenggat", { n: angka(isi.length) }))}"><b>${esc(angka(isi.length))}</b><span>${esc(t("kk.n_satuan"))}</span></a>` : ""}</td>`);
    }
    while (sel.length % 7) sel.push(`<td class="kk-luar"></td>`);
    const selHtml = (i) => sel.slice(i, i + 7).join(""), minggu = []; for (let i = 0; i < sel.length; i += 7) minggu.push(`<tr>${selHtml(i)}</tr>`);
    return `<div class="kk-nav"><button type="button" class="jm-tbl jm-tbl-kecil" data-kk-bulan="-1">${ikon("panah-kiri", 16)}<span>${esc(t("kk.bulan_lalu"))}</span></button><h3 class="kk-bulan" aria-live="polite">${esc(namaBulan(S.bulan))}</h3><button type="button" class="jm-tbl jm-tbl-kecil" data-kk-bulan="1"><span>${esc(t("kk.bulan_depan"))}</span>${ikon("panah-kanan", 16)}</button></div>
      <table class="kk-grid"><caption class="sr">${esc(t("kk.grid", { bulan: namaBulan(S.bulan) }))}</caption><thead><tr>${[1, 2, 3, 4, 5, 6, 7].map((i) => `<th scope="col"><abbr title="${esc(t("kk.hari_p." + i))}">${esc(t("kk.hari." + i))}</abbr></th>`).join("")}</tr></thead><tbody>${minggu.join("")}</tbody></table>
      ${a.length ? `<h3 class="kk-sub">${esc(t("kk.di_bulan", { n: angka(a.length), bulan: namaBulan(S.bulan) }))}</h3>${tabelHtml(a)}` : kosong("kk.kosong_bulan")}`;
  }
  function daftarHtml() {
    const a = saring().toSorted((x, z) => (x.sisa < 0) - (z.sisa < 0) || (x.sisa < 0 ? z.tenggat.localeCompare(x.tenggat) : x.tenggat.localeCompare(z.tenggat)));
    const hal = S.hal = Math.min(S.hal, Math.max(1, Math.ceil(a.length / PER)));
    return a.length ? `${tabelHtml(a.slice((hal - 1) * PER, hal * PER))}${paginasiHtml({ hal, total: a.length, per: PER, satuan: "jm.pag.u.dokumen" })}` : kosong(S.baris.length ? "kk.kosong_saring" : "kk.kosong");
  }
  const isi = () => { const el = panel.querySelector("#kkIsi"); if (el) el.innerHTML = S.tampil === "bulan" ? bulanHtml() : daftarHtml(); };
  function gambar() {
    // Tanpa dokumen: satu kalimat dan jalan ke regulasi, tanpa saringan kosong.
    if (!S.baris.length) { panel.innerHTML = bungkus(`<p class="kk-ket">${ikon("info", 16)}<span>${esc(t("kk.kosong"))} <a href="/regulasi">${esc(t("kk.ke_regulasi"))}</a></span></p>`); return; }
    const jenis = [...new Set(S.baris.map((r) => r.jenis))];
    const n = (k) => S.baris.filter((r) => r.kelas === k).length;
    panel.innerHTML = bungkus(`<div class="kk-bar"><div class="kk-seg" role="group" aria-label="${esc(t("kk.tampilan"))}">${["bulan", "daftar"].map((k) => `<button type="button" data-kk-tampil="${esc(k)}" aria-pressed="${esc(k === S.tampil)}">${ikon(k === "bulan" ? "kalender" : "daftar", 16)}<span>${esc(t("kk.tampil." + k))}</span></button>`).join("")}</div>
        <div class="jm-medan"><label class="sr" for="kkKelas">${esc(t("kk.f.kelas"))}</label><select class="jm-pilih" id="kkKelas" data-ikon="status"><option value="">${esc(t("kk.f.kelas_semua"))}</option>${KELAS.map((k) => `<option value="${esc(k)}">${esc(t("kk.kelas." + k))} (${esc(angka(n(k)))})</option>`).join("")}</select></div>
        <div class="jm-medan"><label class="sr" for="kkJenis">${esc(t("kk.f.jenis"))}</label><select class="jm-pilih" id="kkJenis" data-ikon="jenis"><option value="">${esc(t("kk.f.jenis_semua"))}</option>${jenis.map((k) => `<option value="${esc(k)}">${esc(t("kons.jenis." + k))}</option>`).join("")}</select></div></div>
      <p class="kk-ket">${ikon("info", 16)}<span>${esc(t("kk.ket"))}</span></p><div id="kkIsi"></div>`);
    isi();
  }
  async function muat() {
    panel.innerHTML = bungkus(hantuHtml(4));
    try {
      const d = await api("/api/konsultasi?tenggat=1");
      /* kelas dan sisa dihitung ulang di sini (inti/tenggat.js) supaya tetap benar bila halaman dibiarkan terbuka melewati tengah malam WIB */
      S.baris = (d.baris || []).map((r) => ({ ...r, ...kelasTenggat(r.tenggat, Date.now()) }));
    } catch (e) { panel.innerHTML = bungkus(galatHtml(e.kode || "umum")); return; }
    const depan = S.baris.find((r) => r.sisa >= 0);
    if (depan && !S.baris.some((r) => r.tenggat.startsWith(S.bulan))) S.bulan = depan.tenggat.slice(0, 7);
    nanti(gambar);
  }
  panel.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return muat();
    const tp = e.target.closest("[data-kk-tampil]");
    if (tp) { S.tampil = tp.dataset.kkTampil; S.hal = 1; for (const b of tp.parentElement.children) b.setAttribute("aria-pressed", String(b === tp)); nanti(isi); return; }
    const bl = e.target.closest("[data-kk-bulan]");
    if (bl) { S.bulan = geser(S.bulan, +bl.dataset.kkBulan); panel.querySelector(".kk-bulan").textContent = namaBulan(S.bulan); nanti(isi); return; }
    const hal = e.target.closest("[data-hal]");
    if (hal && !hal.disabled) { S.hal = +hal.dataset.hal; sorotHalaman(hal, S.hal); nanti(isi); }
  });
  panel.addEventListener("change", (e) => {
    if (e.target.id === "kkKelas") S.kelas = e.target.value; else if (e.target.id === "kkJenis") S.jenis = e.target.value; else return;
    S.hal = 1; nanti(isi);
  });
  document.addEventListener("jm:bahasa", () => { if (S.baris.length) gambar(); });
  await muat();
}
