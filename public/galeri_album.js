/* /galeri tab Album: album foto per acara (ARSIP-GALERI G-6, G-7). Hanya foto yang sudah diberi izin tayang yang dikirim server.
   #album = daftar album, #album-<id> = satu album. Kisi memakai versi kecil; versi besar baru diambil saat foto dibuka. */
import { t, angka, tanggal } from "/i18n.js";
import { esc, api, nanti, debounce, ikon, hantuHtml, kosongHtml, galatHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { navLokal as navLokalHtml, pasangLokal } from "/inti/paginasi.js";
import { cariHtml, pilihHtml, hapusHtml, hitungHtml } from "/inti/komponen.js";
import { norm } from "/publik.js";
import { namaProv, KATEGORI_ALBUM } from "/arsip_umum.js";

const PER = 24;
const isi = document.getElementById("isiAlbum");
let ALBUM = null, BUKA = null, I = -1;
const PER_ALBUM = 12, S = { kat: "", q: "", tahun: "", prov: "" };
const kecil = (id) => `/api/galeri/foto/${Number(id)}?kecil=1`;
const idHash = () => Number(/^#album-(\d+)$/.exec(location.hash)?.[1]) || 0;

const kartuHtml = (a, i) => `<li${i >= PER_ALBUM ? " hidden" : ""}><a class="alb-kartu" href="#album-${Number(a.id)}">${a.sampul ? `<img src="${esc(kecil(a.sampul))}" alt="" loading="lazy" decoding="async" width="480" height="320">` : `<span class="alb-kosong">${ikon("gambar", 32)}</span>`}
  <span class="alb-ket"><b>${esc(a.judul)}</b><small>${esc([a.tanggal ? tanggal(a.tanggal) : "", namaProv(a.kode_prov), t("alb.n_foto", { n: angka(a.jumlah) })].filter(Boolean).join(", "))}</small></span></a></li>`;
function daftarHtml() {
  if (!ALBUM.length) return kosongHtml("alb.kosong");
  const unik = (f) => [...new Set(ALBUM.map(f).filter(Boolean))];
  const kat = KATEGORI_ALBUM.map(([k, ik]) => [k, ik, ALBUM.filter((a) => a.kategori === k).length]).filter((x) => x[2]);
  const pilHtml = (k, ik, label, n) => `<button type="button" class="jm-pilh" data-kat="${esc(k)}" aria-pressed="${esc(String(S.kat === k))}">${ikon(ik, 18)}<span>${esc(label)}</span><b>${esc(angka(n))}</b></button>`;
  return `<div class="jm-pils" role="group" aria-label="${esc(t("alb.f.kategori"))}">${pilHtml("", "gambar", t("alb.semua"), ALBUM.length)}${kat.map(([k, ik, n]) => pilHtml(k, ik, t("alb.kat." + k), n)).join("")}</div>
    <div class="jm-saring">${cariHtml({ id: "albCari", label: t("alb.f.cari") })}
      ${pilihHtml({ id: "albTahun", ikon: "kalender", label: t("alb.f.tahun"), opsi: [["", t("alb.f.tahun")], ...unik((a) => a.tanggal?.slice(0, 4)).sort().reverse().map((x) => [x, x])], nilai: S.tahun })}
      ${pilihHtml({ id: "albProv", ikon: "lokasi", label: t("alb.f.prov"), opsi: [["", t("alb.f.prov")], ...unik((a) => a.kode_prov).map((x) => [x, namaProv(x)]).sort((a, b) => a[1].localeCompare(b[1]))], nilai: S.prov })}
      ${hapusHtml({ id: "albHapus", label: t("alb.f.hapus") })}</div>
    ${hitungHtml({ id: "albHitung", teks: "" })}<div id="albHasil"></div>`;
}
const cocok = (a) => (!S.kat || a.kategori === S.kat) && (!S.tahun || a.tanggal?.startsWith(S.tahun)) && (!S.prov || a.kode_prov === S.prov)
  && (!S.q || norm([a.judul, a.acara, a.unit, namaProv(a.kode_prov)].filter(Boolean).join(" ")).includes(norm(S.q)));
// Hanya hasilnya yang digambar ulang, jadi isian pencarian tidak kehilangan fokus.
function saring() {
  const w = isi.querySelector("#albHasil");
  if (!w) return;
  const b = ALBUM.filter(cocok);
  isi.querySelector("#albHitung").textContent = t("alb.n_album", { n: angka(b.length) });
  isi.querySelector("#albHapus").hidden = !(S.kat || S.q || S.tahun || S.prov);
  w.innerHTML = b.length ? `<ul class="alb-kisi">${b.map((a, i) => kartuHtml(a, i)).join("")}</ul>${navLokalHtml({ total: b.length, per: PER_ALBUM, satuan: "alb.u.album" })}` : kosongHtml("alb.kosong_saring");
}
function tekanPil() { for (const p of isi.querySelectorAll("[data-kat]")) p.setAttribute("aria-pressed", String(p.dataset.kat === S.kat)); }
function albumHtml() {
  const a = BUKA;
  return `<p class="alb-balik"><a class="jm-tbl jm-tbl-kecil" href="#album">${ikon("panah-kiri", 16)}<span>${esc(t("alb.semua"))}</span></a></p>
    <h2 class="alb-j">${esc(a.judul)}</h2><p class="jm-bantu">${esc([a.acara, a.tanggal ? tanggal(a.tanggal, { gaya: "panjang" }) : "", namaProv(a.kode_prov), t("alb.n_foto", { n: angka(a.foto.length) })].filter(Boolean).join(", "))}</p>
    <ul class="alb-foto">${a.foto.map((f, i) => `<li${i >= PER ? " hidden" : ""}><button type="button" data-i="${Number(i)}" aria-label="${esc(t("alb.buka", { n: i + 1 }))}"><img src="${esc(kecil(f.id))}" alt="${esc(f.keterangan || "")}" loading="lazy" decoding="async" width="${Number(f.lebar)}" height="${Number(f.tinggi)}"></button></li>`).join("")}</ul>
    ${navLokalHtml({ total: a.foto.length, per: PER, satuan: "alb.u.foto" })}`;
}
function dialog() {
  let d = document.getElementById("albDlg");
  if (d) return d;
  d = document.createElement("dialog");
  d.id = "albDlg"; d.className = "gal-dlg"; d.setAttribute("aria-labelledby", "albDlgJ"); d.setAttribute("closedby", "any");
  document.body.append(d);
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-tutup]")) d.close(); const g = e.target.closest("[data-geser]"); if (g) lompat(Number(g.dataset.geser)); });
  d.addEventListener("keydown", (e) => { if (e.target.closest("form")) return; if (e.key === "ArrowLeft") lompat(-1); else if (e.key === "ArrowRight") lompat(1); });
  d.addEventListener("submit", async (e) => {
    const form = e.target.closest("[data-turun]");
    if (!form) return;
    e.preventDefault();
    const tbl = form.querySelector("button"), st = form.querySelector("[role=status]");
    tbl.disabled = true;
    try { await api(`/api/galeri/foto/${Number(form.dataset.turun)}/turunkan`, { metode: "POST", badan: { alasan: form.querySelector("textarea").value } }); st.innerHTML = pesanHtml("ok", t("alb.turun.ok")); }
    catch (x) { tbl.disabled = false; st.innerHTML = pesanHtml("galat", galatTeks(x.kode || "umum")); }
  });
  return d;
}
function lightbox() {
  const f = BUKA?.foto[I];
  if (!f) return;
  const d = dialog(), banyak = BUKA.foto.length > 1;
  d.innerHTML = `<div class="gal-lb"><button type="button" class="ev-bulat gal-x" data-tutup aria-label="${esc(t("jm.tutup"))}">${ikon("tutup", 20)}</button>
    <div class="gal-lb-gambar">${banyak ? `<button type="button" class="ev-bulat ev-panah ev-p-kiri" data-geser="-1" aria-label="${esc(t("kal.sebelumnya"))}">${ikon("panah-kiri", 22)}</button>` : ""}<img src="/api/galeri/foto/${Number(f.id)}" alt="${esc(f.keterangan || BUKA.judul)}" width="${Number(f.lebar)}" height="${Number(f.tinggi)}">${banyak ? `<button type="button" class="ev-bulat ev-panah ev-p-kanan" data-geser="1" aria-label="${esc(t("kal.berikutnya"))}">${ikon("panah-kanan", 22)}</button>` : ""}</div>
    <div class="gal-lb-ket"><h2 id="albDlgJ">${esc(f.keterangan || BUKA.judul)}</h2><p class="jm-bantu">${esc(t("gal.n_dari", { n: angka(I + 1), total: angka(BUKA.foto.length) }))}${f.kredit ? ", " + esc(t("alb.kredit", { nama: f.kredit })) : ""}</p>
    <details class="alb-turun"><summary class="jm-tbl jm-tbl-kecil">${ikon("peringatan", 16)}<span>${esc(t("alb.turun"))}</span></summary>
      <form data-turun="${Number(f.id)}"><div class="jm-medan"><label for="albAlasan">${esc(t("alb.turun.alasan"))}</label><textarea class="jm-isian" id="albAlasan" rows="3" minlength="5" maxlength="500" required></textarea></div>
        <p class="jm-bantu">${esc(t("alb.turun.bantu"))}</p><button type="submit" class="jm-tbl jm-tbl-utama">${esc(t("alb.turun.kirim"))}</button><div role="status" aria-live="polite"></div></form></details></div></div>`;
  if (!d.open) d.showModal();
}
function lompat(n) { I = (I + n + BUKA.foto.length) % BUKA.foto.length; lightbox(); }

async function tampil() {
  const id = idHash(), urutan = (tampil.n = (tampil.n || 0) + 1);
  isi.innerHTML = hantuHtml(5);
  try {
    if (id) BUKA = await api("/api/galeri/album/" + id);
    else { BUKA = null; ALBUM = (await api("/api/galeri/album")).baris; }
  } catch (e) { if (urutan === tampil.n) isi.innerHTML = galatHtml(e.kode || "umum"); return; }
  if (urutan === tampil.n) nanti(() => { isi.innerHTML = id ? albumHtml() : daftarHtml(); if (!id) { const c = isi.querySelector("#albCari"); if (c) c.value = S.q; saring(); } });
}
isi.addEventListener("click", (e) => {
  if (e.target.closest("[data-aksi=ulang]")) return void tampil();
  const k = e.target.closest("[data-kat]");
  if (k) { S.kat = k.dataset.kat; tekanPil(); return void nanti(saring); }
  if (e.target.closest("#albHapus")) {
    Object.assign(S, { kat: "", q: "", tahun: "", prov: "" });
    return void nanti(() => { isi.innerHTML = daftarHtml(); saring(); isi.querySelector("#albCari")?.focus(); });
  }
  const b = e.target.closest(".alb-foto [data-i]");
  if (b) { I = Number(b.dataset.i); lightbox(); }
});
const cariTunda = debounce(saring);
isi.addEventListener("input", (e) => { if (e.target.id === "albCari") { S.q = e.target.value.trim(); cariTunda(); } });
isi.addEventListener("change", (e) => { const k = { albTahun: "tahun", albProv: "prov" }[e.target.id]; if (k) { S[k] = e.target.value; nanti(saring); } });
pasangLokal(isi, (w) => [...w.previousElementSibling.children]);
addEventListener("hashchange", () => { if (location.hash.startsWith("#album")) tampil(); });
document.addEventListener("jm:bahasa", () => { if (!isi.closest("[hidden]")) tampil(); });
document.getElementById("tab-album")?.addEventListener("click", () => { if (BUKA) nanti(tampil); }); // tab diklik saat satu album terbuka: kembali ke daftar
tampil();
