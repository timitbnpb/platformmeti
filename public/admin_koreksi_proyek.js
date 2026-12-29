/* /admin tab Koreksi: antrean pencocokan proyek (proyek_terpadu.antrean_tinjau). Server: POST /api/admin/pasangan-proyek.
   Putusan tersimpan di D1; tombol ekspor menghasilkan baris untuk data/proyek_koreksi.json (Worker tidak bisa menulis repo). */
import { t } from "/i18n.js";
import { esc, api, galatTeks, pesanHtml } from "/inti/umum.js";
import { data, semuaHalaman } from "/admin_umum.js";
import { paginasiHtml } from "/inti/paginasi.js";
import { badanPutusan, belumDiputus, barisKoreksi } from "/inti/pasangan_proyek.js";

const PER = 10;

export async function pasang(el) {
  const [pt, d] = await Promise.all([data("proyek_terpadu"), semuaHalaman((hal) => `/api/admin/koreksi?status=setuju&hal=${hal}`)]);
  const rows = d.baris.map((r) => ({ ...r, status: "setuju" }));
  let sisa = belumDiputus(pt.antrean_tinjau || [], rows), hal = 1;
  const namaHtml = (id, teks) => (id.startsWith("pj_") ? `<a href="/p/${encodeURIComponent(id)}" target="_blank" rel="noopener">${esc(teks)}</a>` : esc(teks));
  const butirHtml = (q, i) => `<li><form class="jm-form" data-i="${esc(i)}"><p><b>${namaHtml(q.a, q.a_nama)}</b> <small>${esc(q.a)}</small><br><b>${namaHtml(q.b, q.b_nama)}</b> <small>${esc(q.b)}</small></p>
    <p class="jm-bantu">${esc(t("kor.proyek.skor", { skor: q.skor }))}</p>
    <div class="jm-medan"><label for="pySumber${esc(i)}">${esc(t("kor.proyek.sumber"))}</label><input class="jm-isian" id="pySumber${esc(i)}" name="sumber" type="url" required pattern="https://.+" maxlength="600"></div>
    <div class="jm-medan"><label for="pyCatatan${esc(i)}">${esc(t("kor.catatan"))}</label><input class="jm-isian" id="pyCatatan${esc(i)}" name="catatan" maxlength="500"></div>
    <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama" value="gabung_ke">${esc(t("kor.proyek.sama"))}</button><button type="submit" class="jm-tbl" value="beda">${esc(t("kor.proyek.beda"))}</button></div><div role="alert"></div></form></li>`;
  function gambar() {
    const siap = barisKoreksi(rows).length, mati = siap ? "" : "disabled";
    hal = Math.min(hal, Math.max(1, Math.ceil(sisa.length / PER)));
    const awal = (hal - 1) * PER;
    el.innerHTML = `<p>${esc(t("kor.proyek.ket", { n: sisa.length }))}</p>
      <div class="jm-aksi"><button type="button" class="jm-tbl" data-aksi="ekspor" ${esc(mati)}>${esc(t("kor.proyek.ekspor", { n: siap }))}</button></div>
      <ul>${sisa.slice(awal, awal + PER).map((q, i) => butirHtml(q, awal + i)).join("")}</ul>${paginasiHtml({ hal, total: sisa.length, per: PER })}`;
  }
  el.addEventListener("click", (e) => {
    const a = e.target.closest("button[data-aksi]")?.dataset.aksi, h = e.target.closest("button[data-hal]");
    if (h) { hal = Number(h.dataset.hal); gambar(); }
    else if (a === "ekspor") {
      const u = URL.createObjectURL(new Blob([JSON.stringify(barisKoreksi(rows), null, 1)], { type: "application/json" }));
      Object.assign(document.createElement("a"), { href: u, download: "proyek_koreksi.baris.json" }).click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    }
  });
  el.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, q = sisa[f.dataset.i], tombol = f.querySelectorAll("button"), aksi = e.submitter?.value;
    if (!q || !aksi) return;
    const badan = { ...badanPutusan(q, aksi), sumber_url: f.elements.sumber.value.trim(), catatan: f.elements.catatan.value.trim() || null };
    tombol.forEach((b) => (b.disabled = true));
    try {
      await api("/api/admin/pasangan-proyek", { metode: "POST", badan });
      rows.push({ entitas: "proyek", status: "setuju", entitas_id: badan.a, nilai_usulan: badan.b, kolom: aksi, sumber_url: badan.sumber_url, alasan: badan.catatan || "Tinjauan antrean pencocokan proyek", diputus_pada: Math.floor(Date.now() / 1000) });
      sisa = sisa.filter((x) => x !== q);
      gambar();
    } catch (err) {
      tombol.forEach((b) => (b.disabled = false));
      f.querySelector("[role=alert]").innerHTML = pesanHtml("galat", err.status === 409 ? t("kor.sudah_diputus") : galatTeks(err.kode || "umum"));
    }
  });
  gambar();
}
