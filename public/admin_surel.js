/* /admin tab Surel: antrean permintaan alamat @metiires.or.id (/api/admin/surel). Admin membuat kotak surel MANUAL di penyedia lalu menandai "dibuat".
   Tidak ada sandi di sini. Setuju menetapkan alamat final; tolak wajib catatan. Nilai di-escape. */
import { t, tanggal, tanggalDariUnix } from "/i18n.js";
import { esc, api, nanti, hantuHtml, galatTeks, ikon, pesanHtml } from "/inti/umum.js";
import { kepalaTab, ubinKepala, keadaan, semuaHalaman } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { DOMAIN } from "/inti/surel_minta.js";

const STATUS = ["diajukan", "disetujui", "dibuat", "ditolak"];
const IKON = ["lonceng", "centang", "surel", "silang"];
const PIL = { diajukan: "jm-pil-warn", disetujui: "jm-pil-warn", dibuat: "jm-pil-ok", ditolak: "jm-pil-bad" };
const urlAntrean = (status, hal) => "/api/admin/surel?" + new URLSearchParams({ status, hal });
const tgl = (u) => (u ? tanggal(tanggalDariUnix(u)) : "-");

export function panelSurel(panel) {
  const S = { baris: [], ctl: null, pilih: null };
  let tabel = null;
  panel.innerHTML = `${kepalaTab("surel", "sm.ad.ey", "sm.ad.j", "sm.ad.d")}
    <div id="sDaftar" aria-live="polite"></div>
    <dialog class="jm-dlg" id="sTinjau" aria-labelledby="sTinjauJ"></dialog><section id="sKeluar" class="ask" aria-live="polite"></section>`;
  import("/admin_surel_keluar.js").then((m) => m.pasangSurelKeluar(panel.querySelector("#sKeluar"))).catch(() => {}); // antrean surel keluar dan draf buletin (F65-215, 216)
  const $ = (i) => panel.querySelector("#" + i), dlg = $("sTinjau");
  $("sDaftar").addEventListener("click", (e) => {
    const a = e.target.closest("button")?.dataset.aksi;
    if (a === "ulang") muat();
    else if (a === "setuju" || a === "tolak" || a === "dibuat") tinjau(a, e.target.closest("button").dataset.id);
  });
  dlg.addEventListener("click", (e) => { if (e.target.closest('[data-aksi="batal"]')) dlg.close(); });
  dlg.addEventListener("submit", async (e) => {
    e.preventDefault();
    const tbl = e.target.querySelector("button[type=submit]"), catatan = dlg.querySelector("#sCatatan").value.trim(), alamat = dlg.querySelector("#sAlamat")?.value.trim().toLowerCase();
    if (S.pilih.aksi === "tolak" && !catatan) { dlg.querySelector("#sPesan").innerHTML = pesanHtml("galat", t("ap.catatan_wajib")); return; }
    tbl.disabled = true;
    try { await api(`/api/admin/surel/${encodeURIComponent(S.pilih.id)}`, { metode: "POST", badan: { aksi: S.pilih.aksi, catatan: catatan || undefined, alamat } }); dlg.close(); muat(); }
    catch (er) { tbl.disabled = false; dlg.querySelector("#sPesan").innerHTML = pesanHtml("galat", er.status === 409 ? t("sm.ad.konflik") : er.status === 422 ? t("sm.tak_sah") : galatTeks(er.kode || "umum")); }
  });
  muat();

  function tinjau(aksi, id) {
    const r = S.baris.find((x) => String(x.id) === String(id)) || {};
    S.pilih = { aksi, id };
    const alt = [r.alternatif_1, r.alternatif_2].filter(Boolean);
    dlg.innerHTML = `<form class="jm-form"><h2 id="sTinjauJ">${esc(t("sm.ad.a." + aksi))}</h2>
      <p class="jm-bantu">${esc(aksi === "dibuat" ? t("sm.ad.manual") : t("kor.konfirm"))}</p>
      ${aksi === "setuju" ? `<div class="jm-medan"><label for="sAlamat">${esc(t("sm.ad.alamat"))}</label><div class="sm-baris"><input class="jm-isian" id="sAlamat" maxlength="32" value="${esc(r.nama_lokal || "")}" required autocomplete="off" autocapitalize="none" spellcheck="false"><span class="sm-domain">@${DOMAIN}</span></div>
        ${alt.length ? `<p class="jm-bantu">${esc(t("sm.ad.alt", { daftar: alt.join(", ") }))}</p>` : ""}</div>` : ""}
      <div class="jm-medan"><label for="sCatatan">${esc(t(aksi === "tolak" ? "sm.ad.catatan_wajib" : "kor.catatan"))}</label><textarea class="jm-isian" id="sCatatan" rows="3" maxlength="500"></textarea></div><div id="sPesan"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl ${aksi === "tolak" ? "jm-tbl-bahaya" : "jm-tbl-utama"}">${esc(t("sm.ad.a." + aksi))}</button><button type="button" class="jm-tbl" data-aksi="batal">${esc(t("jm.batal"))}</button></div></form>`;
    dlg.showModal();
  }
  async function muat() {
    if (S.ctl) S.ctl.abort();
    S.ctl = new AbortController();
    if (!tabel) $("sDaftar").innerHTML = hantuHtml(5);
    try {
      const d = await Promise.all(STATUS.map((x) => semuaHalaman((hal) => urlAntrean(x, hal), { signal: S.ctl.signal })));
      S.baris = d.flatMap((y) => y.baris);
    } catch (e) { if (e.name === "AbortError") return; tabel = null; $("sDaftar").innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(gambar);
  }
  function aksiSel(r) {
    const tb = (a, ik, kelas) => `<button type="button" class="jm-tbl jm-tbl-kecil ${kelas}" data-aksi="${a}" data-id="${esc(r.id)}">${ikon(ik, 16)}${esc(t("sm.ad.a." + a))}</button>`;
    if (r.status === "diajukan") return `<div class="jm-sel-aksi">${tb("setuju", "centang", "jm-tbl-utama")}${tb("tolak", "silang", "jm-tbl-bahaya")}</div>`;
    if (r.status === "disetujui") return `<div class="jm-sel-aksi">${tb("dibuat", "surel", "jm-tbl-utama")}${tb("tolak", "silang", "jm-tbl-bahaya")}</div>`;
    return `<span class="jm-pil ${PIL[r.status]}">${esc(t("sm.status." + r.status))}</span>`;
  }
  const alamat = (r) => `${r.alamat_final || r.nama_lokal}@${DOMAIN}`;
  const alternatif = (r) => [r.alternatif_1, r.alternatif_2].filter(Boolean).map((x) => `${x}@${DOMAIN}`).join(", ");
  const sel2Html = (atas, bawah) => `${esc(atas)}<small>${esc(bawah)}</small>`;
  const aksiHtml = (r) => {
    const jejak = [r.pemutus ? `${t("sm.ad.diputus")}: ${r.pemutus}, ${r.diputus_pada ? tanggal(tanggalDariUnix(r.diputus_pada)) : ""}` : "", r.pembuat ? `${t("sm.ad.dibuat")}: ${r.pembuat}, ${r.dibuat_pada ? tanggal(tanggalDariUnix(r.dibuat_pada)) : ""}` : ""].filter(Boolean);
    return `${aksiSel(r)}${r.catatan_admin ? `<small>${esc(r.catatan_admin)}</small>` : ""}${jejak.map((j) => `<small>${esc(j)}</small>`).join("")}`;
  };
  function gambar() {
    const el = $("sDaftar"); if (!el) return;
    ubinKepala(panel, STATUS.map((x, i) => ({ ikon: IKON[i], nilai: S.baris.filter((r) => r.status === x).length, label: t("sm.status." + x) })));
    if (tabel) { tabel.perbarui(S.baris); return; }
    tabel = pasangTabel(el, { baris: S.baris, per: 25, cari: true, url: true, csv: { nama: "surel-meti" }, kosong: "kor.kosong_antrean", satuan: "jm.pag.u.permohonan", pilAwal: [["status", "diajukan"]], awal: { k: "dibuat", arah: -1 }, kolom: [
      { k: "pengaju", judul: t("sm.ad.c.pengaju"), teks: (r) => [r.pengaju, r.pengaju_surel].filter(Boolean).join(" "), tampil: (r) => sel2Html(r.pengaju || "-", r.pengaju_surel || "") },
      { k: "minta", judul: t("sm.ad.c.minta"), nilai: alamat, teks: (r) => [alamat(r), alternatif(r)].filter(Boolean).join(" "), tampil: (r) => `<b>${esc(alamat(r))}</b>${alternatif(r) ? `<small>${esc(t("sm.ad.alt", { daftar: alternatif(r) }))}</small>` : ""}` },
      { k: "alasan", judul: t("sm.ad.c.alasan"), teks: (r) => [r.alasan, r.organisasi].filter(Boolean).join(" "), tampil: (r) => `<span class="jm-ringkas-sel">${esc(r.alasan)}</span><small>${esc(r.organisasi)}</small>` },
      { k: "dibuat", judul: t("pt.c.tanggal"), num: true, kls: "jm-nowrap", teks: (r) => tgl(r.dibuat), tampil: (r) => esc(tgl(r.dibuat)) },
      { k: "status", judul: t("kor.f.status"), sembunyi: true, saring: true, label: (v) => t("sm.status." + v) },
      { k: "aksi", judul: t("admin.k.aksi"), urut: false, cari: false, csv: false, nilai: () => null, tampil: aksiHtml },
    ] });
  }
}
