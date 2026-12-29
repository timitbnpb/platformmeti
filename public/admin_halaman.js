/* /admin tab Halaman lembaga: antrean tinjauan (setujui, tolak dengan catatan), daftar yang terbit (cabut). Pratinjau memakai perender halaman terbit. */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { esc, api, nanti, hantuHtml, kosongHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { kepalaTab, keadaan } from "/admin_umum.js";
import { lembagaHtml, namaLembaga } from "/inti/halaman_lembaga.js";

const STATUS = ["menunggu", "terbit", "ditolak"];
const KOLOM = ["hl.a.halaman", "hl.a.pengirim", "pt.c.tanggal", "admin.k.aksi"];
const AKSI = { setuju: "kor.setujui", tolak: "kor.tolak", cabut: "hl.a.cabut" };
const lihatUrl = (r) => (r.jenis === "wilayah" ? "/meti-wilayah/" : "/o/") + encodeURIComponent(r.ref);
const tgl = (u) => (u ? tanggal(tanggalDariUnix(u)) : "-");

export function panelHalaman(wadah) {
  // #panel dipakai ulang semua tab: penangan dipasang di anak baru supaya tidak menumpuk (penangan lama bisa memutus halaman yang salah).
  const panel = document.createElement("div");
  wadah.replaceChildren(panel);
  const S = { status: "menunggu", hal: 1, d: null, pilih: null };
  panel.innerHTML = `${kepalaTab("ubah", "hl.eyebrow", "hl.a.judul", "hl.a.ket")}
    <div class="jm-bar jm-adm-bar1"><select data-ikon="status" class="jm-pilih" id="haStatus" aria-label="${esc(t("kor.f.status"))}">${STATUS.map((x) => `<option value="${esc(x)}">${esc(t("hl.a.s." + x))}</option>`).join("")}</select></div>
    <div id="haDaftar" aria-live="polite"></div><div class="jm-hal" id="haHal"></div>
    <dialog class="jm-dlg hl-dlg" id="haDlg" aria-labelledby="haDlgJ"></dialog>`;
  const $ = (i) => panel.querySelector("#" + i), dlg = $("haDlg");

  async function muat() {
    const el = $("haDaftar");
    el.innerHTML = hantuHtml(4);
    try {
      S.d = await api("/api/admin/halaman?status=" + encodeURIComponent(S.status) + "&hal=" + Number(S.hal));
      await Promise.all(S.d.baris.map(async (r) => { r.nama = await namaLembaga(r.jenis, r.ref); }));
    }
    catch (e) { el.innerHTML = keadaan(e.kode || "umum", true); $("haHal").innerHTML = ""; return; }
    nanti(() => {
      el.innerHTML = S.d.baris.length ? `<div class="jm-gulir"><table class="jm-tabel"><thead><tr>${KOLOM.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${S.d.baris.map((r) => `<tr>
        <td data-l="${esc(t("hl.a.halaman"))}"><a href="${esc(lihatUrl(r))}">${esc(r.nama)}</a><small>${esc(t("hl.a.j." + r.jenis))}</small>${r.catatan ? `<small>${esc(r.catatan)}</small>` : ""}</td>
        <td data-l="${esc(t("hl.a.pengirim"))}">${esc(r.pengirim || "-")}</td>
        <td data-l="${esc(t("pt.c.tanggal"))}">${esc(tgl(r.dikirim_pada))}</td>
        <td data-l="${esc(t("admin.k.aksi"))}"><button type="button" class="jm-tbl jm-tbl-kecil" data-buka="${Number(r.id)}">${esc(t("hl.a.tinjau"))}</button></td></tr>`).join("")}</tbody></table></div>` : kosongHtml("kor.kosong_antrean");
      $("haHal").innerHTML = paginasiHtml({ hal: S.hal, total: S.d.total, per: S.d.per, satuan: "jm.pag.u.permohonan" });
    });
  }

  async function buka(id) {
    dlg.innerHTML = hantuHtml(5); dlg.showModal();
    let d;
    try { d = await api("/api/admin/halaman/" + Number(id)); } catch (e) { dlg.innerHTML = keadaan(e.kode || "umum", true) + `<button type="button" class="jm-tbl" data-tutup>${esc(t("hl.a.tutup"))}</button>`; return; }
    d.nama = await namaLembaga(d.jenis, d.ref);
    S.pilih = d;
    const terbit = S.status === "terbit";
    const isi = terbit ? d.terbit : d.isi;
    const aksi = terbit ? ["cabut"] : d.status === "menunggu" ? ["setuju", "tolak"] : [];
    dlg.innerHTML = `<form class="jm-form" method="dialog"><h2 id="haDlgJ">${esc(d.nama)}</h2><p class="jm-bantu">${esc(t("hl.a.j." + d.jenis))}</p>
      ${isi ? lembagaHtml(isi, d.berkas) : kosongHtml("hl.kosong")}
      ${aksi.length ? `<div class="jm-medan"><label for="haCatatan">${esc(t("kor.catatan"))}</label><textarea class="jm-isian" id="haCatatan" rows="3" maxlength="500"></textarea></div>` : ""}
      <div id="haPesan" aria-live="polite"></div>
      <div class="jm-aksi">${aksi.map((a) => `<button type="button" class="jm-tbl ${a === "setuju" ? "jm-tbl-utama" : "jm-tbl-bahaya"}" data-putus="${esc(a)}">${esc(t(AKSI[a]))}</button>`).join("")}<button type="button" class="jm-tbl" data-tutup>${esc(t("hl.a.tutup"))}</button></div></form>`;
  }

  panel.addEventListener("change", (e) => { if (e.target.id === "haStatus") { S.status = e.target.value; S.hal = 1; muat(); } });
  panel.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.hal) { S.hal = +b.dataset.hal; sorotHalaman(b, S.hal); muat(); }
    else if (b.dataset.buka) buka(b.dataset.buka);
    else if (b.dataset.tutup !== undefined) dlg.close();
    else if (b.dataset.putus) {
      const aksi = b.dataset.putus, catatan = dlg.querySelector("#haCatatan").value.trim(), pesan = (x) => { dlg.querySelector("#haPesan").innerHTML = pesanHtml("galat", x); };
      if (aksi !== "setuju" && !catatan) return pesan(t("ap.catatan_wajib"));
      b.disabled = true;
      try {
        await api("/api/admin/halaman/" + Number(S.pilih.id), { metode: "POST", badan: aksi === "cabut" ? { aksi, catatan } : { aksi, catatan, versi: S.pilih.versi } });
        dlg.close(); muat();
      } catch (er) { b.disabled = false; pesan(er.status === 409 ? t("kor.sudah_diputus") : er.status === 403 ? t("ap.diri_sendiri") : galatTeks(er.kode || "umum")); }
    }
  });
  muat();
}
