/* /admin tab Event: tarif, materi dan rekaman per acara, serta antrean bukti bayar. */
import { t } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, pesanHtml, rupiah } from "/inti/umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { yakin } from "/admin_umum.js";
import { jendelaBorang, medanHtml, kirimBorang } from "/inti/borang.js";

const jalur = (slug) => "/api/acara/" + encodeURIComponent(slug);
const tblHtml = (aksi, id, ik) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-acm="${esc(aksi)}" data-id="${Number(id)}">${ikon(ik, 16)}<span>${esc(t("acm.a." + aksi))}</span></button>`;

export async function antreanBayar(el) {
  let baris;
  try { baris = (await api("/api/admin/acara-bayar")).baris; } catch { el.replaceChildren(); return; }
  if (!baris.length) { el.replaceChildren(); return; }
  el.innerHTML = `<h3>${esc(t("acm.a.antre"))}</h3><div data-status aria-live="polite"></div><div data-tabel></div>`;
  pasangTabel(el.querySelector("[data-tabel]"), { baris, per: 10, kolom: [
    { k: "nama", judul: t("acm.a.nama") }, { k: "event_id", judul: t("adm.event.k.acara") }, { k: "jumlah", judul: t("acm.a.jumlah"), num: true, tampil: (r) => esc(rupiah(r.jumlah)) },
    { k: "id", judul: t("adm.event.k.aksi"), urut: false, tampil: (r) => `<a class="jm-tbl jm-tbl-kecil" href="/api/acara/bayar/${Number(r.id)}/bukti" target="_blank" rel="noopener">${ikon("tautan", 16)}<span>${esc(t("acm.a.bukti"))}</span></a> ${tblHtml("setuju", r.id, "centang")} ${tblHtml("tolak", r.id, "silang")}` },
  ] });
  const putus = async (id, badan) => { await api("/api/admin/acara-bayar/" + id, { metode: "POST", badan }); await antreanBayar(el); };
  el.onclick = (e) => {
    const b = e.target.closest("[data-acm]");
    if (!b) return;
    const id = Number(b.dataset.id);
    if (b.dataset.acm === "tolak") return void jendelaBorang({ judul: t("acm.a.tolak"), tombol: t("acm.a.tolak"), medan: [{ nama: "alasan", label: "acm.a.alasan", jenis: "panjang", wajib: true, maks: 300 }], kirim: (d) => putus(id, { aksi: "tolak", alasan: d.alasan }) });
    b.disabled = true;
    putus(id, { aksi: "setuju" }).catch((x) => { b.disabled = false; el.querySelector("[data-status]").innerHTML = pesanHtml("galat", galatTeks(x.kode || "umum")); });
  };
}

export async function dialogAcara(acara) {
  if (!acara) return;
  const d = jendelaDasar(acara.judulTampil), isi = d.querySelector("[data-isi]");
  const muat = async () => {
    let r;
    try { r = await api(jalur(acara.slug)); } catch (e) { isi.innerHTML = pesanHtml("galat", galatTeks(e.kode || "umum")); return; }
    const tarif = [{ nama: "anggota", label: "acm.anggota", jenis: "angka", bulat: true, min: 0, nilai: r.tarif?.anggota }, { nama: "umum", label: "acm.umum", jenis: "angka", bulat: true, min: 0, nilai: r.tarif?.umum }];
    const materi = [{ nama: "judul", label: "acm.a.judul", jenis: "teks", wajib: true, min: 3 }, { nama: "akses", label: "acm.a.akses", jenis: "pilih", wajib: true, opsi: ["peserta", "anggota", "akun"].map((k) => [k, t("acm.akses." + k)]) }, { nama: "url", label: "acm.a.url", jenis: "tautan", maks: 300 }];
    isi.innerHTML = `<form class="bo-form" data-f="tarif"><h3>${esc(t("acm.biaya"))}</h3><p class="jm-bantu">${esc(t("acm.a.tarif_bantu"))}</p><div class="jm-form-grid">${tarif.map((m) => medanHtml(m)).join("")}</div><div class="bo-status" aria-live="polite"></div><button type="submit" class="jm-tbl jm-tbl-utama">${esc(t("jm.simpan"))}</button></form>
      <h3>${esc(t("acm.materi"))}</h3><ul class="bo-daftar">${r.materi.map((m) => `<li class="bo-butir"><p>${esc(m.judul)}, ${esc(t("acm.akses." + m.akses))}</p><div class="bo-aksi">${tblHtml("hapus", m.id, "silang")}</div></li>`).join("")}</ul>
      <form class="bo-form" data-f="materi"><div class="jm-form-grid">${materi.map((m) => medanHtml(m)).join("")}<div class="jm-medan jm-penuh"><label for="acmBerkas">${esc(t("acm.a.berkas"))}</label><input class="jm-isian" type="file" id="acmBerkas" name="berkas" accept=".pdf,.pptx"></div></div><div class="bo-status" aria-live="polite"></div><button type="submit" class="jm-tbl">${ikon("unggah", 16)}<span>${esc(t("acm.a.tambah"))}</span></button></form>`;
  };
  d.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const ok = await kirimBorang(f, async () => {
      if (f.dataset.f === "tarif") { const v = (n) => (f.elements[n].value === "" ? null : Number(f.elements[n].value)); return api(jalur(acara.slug) + "/tarif", { metode: "PUT", badan: { anggota: v("anggota"), umum: v("umum") } }); }
      const h = await fetch(jalur(acara.slug) + "/materi", { method: "POST", credentials: "same-origin", headers: { "x-pb": "1" }, body: new FormData(f) });
      if (!h.ok) throw Object.assign(new Error(), { kode: (await h.json().catch(() => ({}))).kode });
    });
    if (ok) nanti(muat);
  });
  d.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-acm=hapus]");
    if (!b || !yakin(b)) return;
    b.disabled = true;
    try { await api("/api/acara/materi/" + Number(b.dataset.id), { metode: "DELETE" }); muat(); }
    catch (x) { b.disabled = false; b.closest("li").insertAdjacentHTML("beforeend", pesanHtml("galat", galatTeks(x.kode || "umum"))); }
  });
  muat();
}
function jendelaDasar(judul) {
  const d = document.createElement("dialog");
  d.className = "jm-dlg bo-dlg"; d.setAttribute("aria-labelledby", "acmJ");
  d.innerHTML = `<div class="jm-form"><h2 id="acmJ">${esc(judul)}</h2><div data-isi></div><div class="jm-aksi"><button type="button" class="jm-tbl" data-tutup>${esc(t("jm.tutup"))}</button></div></div>`;
  d.addEventListener("click", (e) => { if (e.target.closest("[data-tutup]")) d.close(); });
  d.addEventListener("close", () => d.remove());
  document.body.append(d); d.showModal();
  return d;
}
