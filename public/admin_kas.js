/* /admin tab Buku kas (0071): ringkasan 12 bulan, kepatuhan iuran, catat, dan batalkan dengan baris balik. */
import { t, angka, tanggal, namaBulan } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, kosongHtml, pesanHtml } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { jendelaBorang } from "/inti/borang.js";
import { hariIni } from "/inti/umur.js";
import { kirimBerkas } from "/unggah.js";

const KATEGORI = ["iuran", "acara", "donasi", "hibah", "operasional", "honor", "sewa", "perjalanan", "lain"];
const rp = (n) => (n < 0 ? "-" : "") + "Rp " + angka(Math.abs(n));
const selHtml = (judul, nilaiHtml, num) => `<td${num ? ' class="jm-num"' : ""} data-l="${esc(judul)}">` + nilaiHtml + "</td>"; // nilaiHtml sudah di-escape pemanggil
const tabelHtml = (judul, baris, satuHtml) => `<div class="jm-gulir"><table class="jm-tabel" data-urut-terpasang="1"><thead><tr>${judul.map((j) => `<th scope="col">${esc(j)}</th>`).join("")}</tr></thead><tbody>${baris.map((x) => satuHtml(x)).join("")}</tbody></table></div>`;
function ringkasHtml(bulan) {
  const J = [t("kas.bulan"), t("kas.masuk"), t("kas.dari_situs"), t("kas.keluar"), t("kas.saldo")];
  return tabelHtml(J, bulan.toReversed(), (b) => `<tr>${selHtml(J[0], esc(`${namaBulan(b.bulan + "-01", "panjang")} ${b.bulan.slice(0, 4)}`))}${selHtml(J[1], esc(rp(b.masuk)), 1)}${selHtml(J[2], esc(rp(b.sistem)), 1)}${selHtml(J[3], esc(rp(b.keluar)), 1)}${selHtml(J[4], esc(rp(b.saldo)), 1)}</tr>`);
}
const uraianHtml = (x) => (x.sumber === "buku" ? esc(x.uraian) + (x.balik_dari ? `<br><small>${esc(t("kas.balik_ket", { alasan: x.alasan }))}</small>` : "") + (x.dibalik ? ` <span class="jm-pil jm-pil-warn">${esc(t("kas.dibatalkan"))}</span>` : "") + (x.mungkin_ganda ? ` <span class="jm-pil jm-pil-warn">${esc(t("kas.ganda"))}</span>` : "") : esc([t(x.sumber === "sponsor" ? "kas.sponsor_otomatis" : x.kategori === "acara" ? "kas.acara_otomatis" : "kas.iuran_otomatis"), x.uraian].filter(Boolean).join(" ")));
const salinHtml = (x) => (x.sumber === "buku" && !x.balik_dari ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-salin="${Number(x.id)}">${ikon("salin", 16)}<span>${esc(t("kas.salin"))}</span></button>` : "");
const aksiHtml = (x) => (x.ada_bukti ? `<a class="jm-tbl jm-tbl-kecil" href="/api/admin/kas/${Number(x.id)}/bukti" download>${ikon("unduh", 16)}<span>${esc(t("kas.bukti"))}</span></a>` : "")
  + (x.sumber === "buku" && !x.balik_dari && !x.dibalik ? `<button type="button" class="jm-tbl jm-tbl-kecil" data-balik="${Number(x.id)}">${ikon("tutup", 16)}<span>${esc(t("kas.batalkan"))}</span></button>` : "");
function bukuHtml(baris) {
  const J = [t("kas.f.uraian"), t("kas.f.tanggal"), t("kas.f.arah"), t("kas.f.kategori"), t("kas.f.jumlah"), t("kas.sumber"), t("kas.aksi")];
  return tabelHtml(J, baris, (x) => `<tr>${selHtml(J[0], uraianHtml(x))}${selHtml(J[1], esc(tanggal(x.tanggal)))}${selHtml(J[2], esc(t("kas.arah." + x.arah)))}${selHtml(J[3], esc(t("kas.kat." + x.kategori)))}${selHtml(J[4], esc(rp(x.jumlah)), 1)}${selHtml(J[5], esc(t("kas.sumber." + x.sumber)))}${selHtml(J[6], `<div class="bo-aksi">${salinHtml(x)}${aksiHtml(x)}</div>`)}</tr>`);
}
export function panelKas(panel) {
  let hal = 1, barisKini = [];
  panel.innerHTML = `${kepalaTab("grafik", "kas.ey", "kas.j", "kas.d")}<div class="bo-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-catat>${ikon("tambah", 16)}<span>${esc(t("kas.catat"))}</span></button></div><div class="kas-ingat" aria-live="polite"></div><h3>${esc(t("kas.ringkas"))}</h3><div class="kas-ringkas">${hantuHtml(4)}</div><h3>${esc(t("kas.buku"))}</h3><div class="kas-buku">${hantuHtml(4)}</div>`;
  const ringkas = panel.querySelector(".kas-ringkas"), buku = panel.querySelector(".kas-buku");
  const muat = async () => {
    try {
      const r = await api("/api/admin/kas?hal=" + Number(hal));
      nanti(() => {
        const { berlaku, terbit } = r.patuh;
        ubinKepala(panel, [{ ikon: "grafik", nilai: rp(r.bulan.at(-1).saldo), label: t("kas.saldo") }, { ikon: "kartu", nilai: terbit ? angka((berlaku / terbit) * 100) + "%" : "-", label: t("kas.patuh", { n: angka(berlaku), total: angka(terbit) }) }]);
        panel.querySelector(".kas-ingat").innerHTML = (r.ganda ? pesanHtml("info", t("kas.ganda_d", { n: angka(r.ganda) })) : "") + (r.tanpa_jumlah ? pesanHtml("info", t("kas.tanpa_jumlah", { n: angka(r.tanpa_jumlah) })) : "");
        ringkas.innerHTML = ringkasHtml(r.bulan);
        barisKini = r.baris;
        buku.innerHTML = r.total ? bukuHtml(r.baris) + paginasiHtml({ hal, total: r.total, per: r.per }) : kosongHtml("kas.kosong");
      });
    } catch (e) { ringkas.innerHTML = keadaan(e.kode, true); buku.innerHTML = ""; }
  };
  panel.onclick = (e) => {
    const h = e.target.closest("[data-hal]"), b = e.target.closest("[data-balik]");
    if (h && !h.disabled) { hal = Number(h.dataset.hal); sorotHalaman(h, hal); nanti(muat); }
    if (b) jendelaBorang({ judul: t("kas.batalkan_j"), tombol: t("kas.batalkan"), ikonTombol: "tutup", kirim: (d) => api(`/api/admin/kas/${Number(b.dataset.balik)}/balik`, { metode: "POST", badan: d }).then(muat),
      medan: [{ nama: "alasan", label: "kas.f.alasan", jenis: "panjang", wajib: true, min: 5, maks: 300 }] });
    const salin = e.target.closest("[data-salin]");
    if (salin) catat(barisKini.find((x) => x.id === Number(salin.dataset.salin)));
    if (e.target.closest("[data-catat]")) catat();
  };
  /* Salin: pengeluaran berulang (sewa, honor) dibuka terisi, bertanggal hari ini, tanpa berkas bukti. */
  const catat = (x = {}) => jendelaBorang({ judul: t("kas.catat"), tombol: t("kas.simpan"),
    isiHtml: () => `<p class="jm-bantu">${esc(t("kas.catat_bantu"))}</p><div class="jm-medan"><label for="kasBukti">${esc(t("kas.f.bukti"))}</label><input class="jm-isian" id="kasBukti" name="berkas" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp"></div>`,
    medan: [{ nama: "tanggal", label: "kas.f.tanggal", jenis: "tanggal", wajib: true, nilai: hariIni() }, { nama: "arah", label: "kas.f.arah", jenis: "pilih", wajib: true, nilai: x.arah, opsi: ["masuk", "keluar"].map((k) => [k, t("kas.arah." + k)]) },
      { nama: "kategori", label: "kas.f.kategori", jenis: "pilih", wajib: true, nilai: x.kategori, opsi: KATEGORI.map((k) => [k, t("kas.kat." + k)]) }, { nama: "jumlah", label: "kas.f.jumlah", jenis: "angka", wajib: true, min: 1, maks: 1000000000000, bulat: true, nilai: x.jumlah },
      { nama: "uraian", label: "kas.f.uraian", jenis: "teks", wajib: true, min: 3, maks: 300, penuh: true, nilai: x.uraian }],
    kirim: (d, form) => kirimBerkas("/api/admin/kas", d, form.elements.berkas.files[0]).then(muat) });
  muat();
}
