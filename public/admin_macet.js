/* /admin tab Tinjauan macet (G45-509; ALUR gelombang 4 §5 butir 5): kurator menetapkan abaikan (alasan dan tanggal "sampai" wajib), pantau, atau selesai
   untuk proyek yang diduga macet. Putusan hanya menyembunyikan atau menandai peringatan; skor di potret tidak berubah.
   INP: tombol dan dialog seketika; tabel digambar lewat nanti(). */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, hantuHtml, pesanHtml } from "/inti/umum.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { buktiHtml } from "/inti/bukti.js";
import { muatMacet, pilKelasHtml, skorTeks, komponenHtml } from "/macet.js";
import { KELAS_MACET } from "/inti/macet_rumus.js";

const PUTUSAN = ["pantau", "abaikan", "selesai"];
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

export function panelMacet(panel) {
  const S = { baris: [], putusan: new Map(), pilih: null };
  panel.classList.add("mc-adm");
  panel.innerHTML = `${kepalaTab("peringatan", "amc.ey", "amc.j", "amc.d")}<p class="mc-asal" id="amcAsal"></p><div id="amcPesan" aria-live="polite"></div><div id="amcDaftar" aria-live="polite"></div><dialog class="jm-dlg" id="amcDlg" aria-labelledby="amcDlgJ"></dialog>`;
  const $ = (i) => panel.querySelector("#" + i), dlg = $("amcDlg");
  const kabari = (jenis, teks) => { $("amcPesan").innerHTML = teks ? pesanHtml(jenis, teks) : ""; };

  async function muat() {
    $("amcDaftar").innerHTML = hantuHtml(5);
    try {
      const [d, a] = await Promise.all([muatMacet(), api("/api/admin/macet")]);
      S.putusan = new Map((a.baris || []).map((x) => [x.proyek_id, x]));
      S.baris = d.baris.filter((r) => r.kelas !== "normal" || S.putusan.has(r.id));
      $("amcAsal").innerHTML = `${ikon("info", 16)}<span>${esc(t("amc.asal", { tgl: tanggal(d.dibangun_pada) }))} ${buktiHtml("hipotesis")}</span>`;
    } catch (e) { $("amcDaftar").innerHTML = keadaan(e.kode || "layanan"); return; }
    nanti(gambar);
  }
  function gambar() {
    const n = (p) => [...S.putusan.values()].filter((x) => x.putusan === p && !x.lewat).length;
    ubinKepala(panel, [{ ikon: "peringatan", nilai: S.baris.filter((r) => !S.putusan.has(r.id)).length, label: t("amc.u.belum") }, { ikon: "cari", nilai: n("pantau"), label: t("amc.u.pantau") }, { ikon: "blokir", nilai: n("abaikan"), label: t("amc.u.abaikan") }, { ikon: "centang", nilai: n("selesai"), label: t("amc.u.selesai") }]);
    const wadah = document.createElement("div"); $("amcDaftar").replaceChildren(wadah);
    pasangTabel(wadah, { baris: S.baris, per: 10, kosong: "amc.kosong", satuan: "jm.pag.u.proyek", awal: { k: "skor", arah: -1 }, kolom: [
      { k: "nama", judul: t("mc.k.proyek"), tampil: (r) => `<a href="/p/${encodeURIComponent(r.id)}">${esc(r.nama)}</a>${r.provinsi ? `<small>${esc(r.provinsi)}</small>` : ""}` },
      { k: "skor", judul: t("mc.k.skor"), num: true, tampil: (r) => `<b>${esc(skorTeks(r.skor))}</b>` },
      { k: "kelas", judul: t("mc.k.kelas"), nilai: (r) => KELAS_MACET.indexOf(r.kelas), tampil: (r) => pilKelasHtml(r.kelas) },
      { k: "komponen", judul: t("mc.k.komponen"), urut: false, tampil: (r) => komponenHtml(r.komponen) },
      { k: "putusan", judul: t("amc.k.putusan"), nilai: (r) => S.putusan.get(r.id)?.putusan || "", tampil: (r) => {
        const p = S.putusan.get(r.id);
        if (!p) return `<span class="jm-pil jm-pil-warn">${esc(t("amc.belum"))}</span>`;
        return `<span class="jm-pil ${p.lewat ? "jm-pil-warn" : "jm-pil-mati"}">${esc(t("amc.p." + p.putusan))}</span>${p.sampai ? `<small>${esc(t(p.lewat ? "amc.lewat" : "amc.sampai", { tgl: tanggal(p.sampai) }))}</small>` : ""}${p.alasan ? `<small class="mc-alasan">${esc(p.alasan)}</small>` : ""}<small>${esc(t("amc.oleh", { nama: p.oleh_nama || "-", tgl: tanggal(tanggalDariUnix(p.diubah)) }))}</small>`;
      } },
      { k: "aksi", judul: t("mc.k.aksi"), urut: false, tampil: (r) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-amc="${esc(r.id)}">${ikon("ubah", 16)}<span>${esc(t("amc.tinjau"))}</span></button>` }] });
  }
  function bukaDlg(r) {
    const p = S.putusan.get(r.id);
    S.pilih = r.id;
    dlg.innerHTML = `<form class="jm-form" novalidate><h2 id="amcDlgJ">${esc(t("amc.dlg_j"))}</h2><p class="jm-bantu">${esc(r.nama)}, ${esc(t("amc.dlg_skor", { skor: skorTeks(r.skor) }))}</p>
      <fieldset class="jm-medan amc-set"><legend>${esc(t("amc.k.putusan"))}</legend>${PUTUSAN.map((k, i) => `<label><input type="radio" name="amcP" value="${esc(k)}"${(p?.putusan || "pantau") === k ? " checked" : ""}${i === 0 ? " autofocus" : ""}><span><b>${esc(t("amc.p." + k))}</b><small>${esc(t("amc.p_d." + k))}</small></span></label>`).join("")}</fieldset>
      <div class="jm-medan"><label for="amcAlasan">${esc(t("amc.f.alasan"))}</label><textarea class="jm-isian" id="amcAlasan" rows="3" maxlength="300" aria-describedby="amcAlasanB"></textarea><small class="jm-bantu" id="amcAlasanB">${esc(t("amc.f.alasan_b"))}</small></div>
      <div class="jm-medan" id="amcSampaiW"><label for="amcSampai">${esc(t("amc.f.sampai"))}</label><input class="jm-isian" id="amcSampai" type="date" min="${hariIni()}"></div>
      <div id="amcDlgPesan" aria-live="polite"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${esc(t("jm.simpan"))}</button><button type="button" class="jm-tbl" data-aksi="tutup">${esc(t("jm.batal"))}</button></div></form>`;
    dlg.querySelector("#amcAlasan").value = p?.alasan || "";
    if (p?.sampai && !p.lewat) dlg.querySelector("#amcSampai").value = p.sampai;
    atur();
    dlg.showModal();
  }
  /* tanggal "sampai" hanya untuk abaikan */
  const atur = () => { const w = dlg.querySelector("#amcSampaiW"); if (w) w.hidden = dlg.querySelector("input[name=amcP]:checked")?.value !== "abaikan"; };
  dlg.addEventListener("change", (e) => { if (e.target.name === "amcP") atur(); });
  panel.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return muat();
    if (e.target.closest("[data-aksi=tutup]")) return dlg.close();
    const b = e.target.closest("[data-amc]");
    if (b) { const r = S.baris.find((x) => x.id === b.dataset.amc); if (r) bukaDlg(r); }
  });
  dlg.addEventListener("submit", async (e) => {
    e.preventDefault();
    const putusan = dlg.querySelector("input[name=amcP]:checked").value, alasan = dlg.querySelector("#amcAlasan").value.trim(), sampai = dlg.querySelector("#amcSampai").value;
    const pesan = dlg.querySelector("#amcDlgPesan"), kirim = e.target.querySelector("button[type=submit]");
    if (putusan === "abaikan" && (alasan.length < 5 || !sampai || sampai < hariIni())) { pesan.innerHTML = pesanHtml("galat", t("amc.g.abaikan")); dlg.querySelector(alasan.length < 5 ? "#amcAlasan" : "#amcSampai").focus(); return; }
    kirim.disabled = true;
    try {
      await api("/api/admin/macet/" + encodeURIComponent(S.pilih), { metode: "PUT", badan: { putusan, ...(alasan ? { alasan } : {}), ...(putusan === "abaikan" ? { sampai } : {}) } });
      dlg.close(); await muat(); nanti(() => kabari("ok", t("amc.ok")));
    } catch (er) { kirim.disabled = false; pesan.innerHTML = pesanHtml("galat", er.status === 422 ? t("amc.g.abaikan") : er.status === 404 ? t("amc.g.tak_ada") : galatTeks(er.kode || "umum")); }
  });
  muat();
}
