/* /admin tab Saran (0068): tanggapi, tayangkan, dan tutup saran pengguna. */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, kosongHtml } from "/inti/umum.js";
import { pilihHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { kepalaTab, keadaan } from "/admin_umum.js";
import { jendelaBorang } from "/inti/borang.js";

const STATUS = ["baru", "ditinjau", "dikerjakan", "selesai", "tidak"];
const keadaanHtml = (k) => keadaan(k, true);
const butirHtml = (x) => `<li class="bo-butir"><h3>${esc(x.judul)}</h3><p class="bo-meta"><span>${esc(t("sr.jns." + x.jenis))}</span><span>${esc(t("sr.tpk." + x.topik))}</span><span>${esc(x.nama)}${x.tampil_nama ? "" : `, ${esc(t("asr.anonim"))}`}</span><span>${esc(tanggal(tanggalDariUnix(x.dibuat)))}</span><span>${esc(t("sr.dukung", { n: angka(x.dukung) }))}</span></p><p class="bo-isi">${esc(x.isi)}</p>${x.tanggapan ? `<p class="bo-tanggapan">${esc(x.tanggapan)}</p>` : ""}<div class="bo-aksi"><button type="button" class="jm-tbl" data-tanggapi="${Number(x.id)}">${ikon("ubah", 16)}<span>${esc(t("asr.tanggapi"))}</span></button></div></li>`;
export function panelSaran(panel) {
  const S = { status: "baru", hal: 1, baris: [] };
  panel.innerHTML = `${kepalaTab("kutip", "asr.ey", "asr.j", "asr.d")}<div class="bo-saring">${pilihHtml({ id: "asrStatus", ikon: "centang", label: t("asr.f.status"), nilai: S.status, opsi: STATUS.map((k) => [k, t("sr.st." + k)]) })}</div><div id="asrDaftar">${hantuHtml(4)}</div>`;
  const el = panel.querySelector("#asrDaftar");
  const muat = async () => {
    try {
      const r = await api(`/api/admin/saran?status=${encodeURIComponent(S.status)}&hal=${Number(S.hal)}`), total = r.hitung[S.status] || 0;
      S.baris = r.baris;
      nanti(() => { el.innerHTML = total ? `<ul class="bo-daftar">${r.baris.map((x) => butirHtml(x)).join("")}</ul>${paginasiHtml({ hal: S.hal, total, per: r.per })}` : kosongHtml("asr.kosong"); });
    } catch (e) { el.innerHTML = keadaanHtml(e.kode); }
  };
  panel.onchange = (e) => { if (e.target.id === "asrStatus") { S.status = e.target.value; S.hal = 1; muat(); } };
  panel.onclick = (e) => {
    const h = e.target.closest("[data-hal]"), b = e.target.closest("[data-tanggapi]");
    if (h && !h.disabled) { S.hal = Number(h.dataset.hal); sorotHalaman(h, S.hal); nanti(muat); }
    if (!b) return;
    const x = S.baris.find((y) => y.id === Number(b.dataset.tanggapi));
    jendelaBorang({ judul: x.judul, tombol: t("asr.simpan"), kirim: (d) => api("/api/admin/saran/" + Number(x.id), { metode: "POST", badan: d }).then(muat), medan: [
      { nama: "status", label: "asr.f.status", jenis: "pilih", wajib: true, nilai: x.status, opsi: STATUS.map((k) => [k, t("sr.st." + k)]) }, { nama: "tanggapan", label: "asr.f.tanggapan", jenis: "panjang", maks: 1500, nilai: x.tanggapan, bantu: "asr.f.tanggapan_b" }, { nama: "tayang", label: "asr.f.tayang", jenis: "cek", nilai: x.tayang }] });
  };
  muat();
}
