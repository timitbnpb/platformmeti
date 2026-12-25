/* Diskusi artikel bersama: pasangDiskusi(el, { jenis, id, judul, url }) = suka, bagikan, komentar dengan balasan satu tingkat.
   Daftar artikel: tombolDiskusiHtml(id) pada kartu, lalu isiHitung(wadah, jenis) (satu permintaan untuk maks 50) dan bukaDiskusi() (dialog).
   Teks pengguna selalu teks polos lewat esc(); hanya tautan https yang dijadikan tautan. */
import { t, angka, tanggal } from "/i18n.js";
import { esc, ikon, api, nanti, hantuHtml, kosongHtml } from "/inti/umum.js";
import { bagikanHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";

if (!document.querySelector('link[href="/inti/diskusi.css"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/inti/diskusi.css">');

export const tglHtml = (u) => esc(tanggal(new Date(u * 1000).toISOString().slice(0, 10)));
const galat = (e) => t({ 404: "ds.g.hilang", 409: "ds.g.lewat", 422: "ds.g.isi", 429: "ds.g.laju", 503: "galat.fitur_belum_aktif" }[e.status] || "ds.g.umum");
const teksHtml = (s) => String(s).split(/(https:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]])/g)
  .map((p, i) => (i % 2 ? `<a href="${esc(p)}" target="_blank" rel="nofollow noopener">${esc(p)}</a>` : esc(p))).join("");

/* ---------- jumlah pada kartu dan dialog ---------- */
export const tombolDiskusiHtml = (id) => `<button type="button" class="ds-hitung" data-ds="${esc(id)}">${ikon("suka", 16)}<b data-ds-suka>0</b><span class="ds-sr">${esc(t("ds.suka"))}</span>${ikon("diskusi", 16)}<b data-ds-kom>0</b><span>${esc(t("ds.komentar"))}</span></button>`;

export async function isiHitung(wadah, jenis) {
  const tombol = [...wadah.querySelectorAll("[data-ds]")];
  if (!tombol.length) return;
  try {
    const { hitung } = await api(`/api/diskusi/hitung?jenis=${jenis}&id=${tombol.slice(0, 50).map((b) => encodeURIComponent(b.dataset.ds)).join(",")}`);
    for (const b of tombol) {
      const h = hitung[b.dataset.ds]; if (!h) continue;
      b.querySelector("[data-ds-suka]").textContent = angka(h.suka);
      b.querySelector("[data-ds-kom]").textContent = angka(h.komentar);
      b.classList.toggle("ds-saya", h.saya);
    }
  } catch { /* jumlah tidak penting: kartu tetap bisa dibuka */ }
}

export function bukaDiskusi(sasaran, saatTutup) {
  const d = document.createElement("dialog");
  d.className = "ds-dialog";
  d.setAttribute("closedby", "any");
  d.setAttribute("aria-labelledby", "dsJudul");
  d.innerHTML = `<div class="ds-dlg-kepala"><h2 id="dsJudul">${esc(sasaran.judul)}</h2><button type="button" class="ds-tutup" aria-label="${esc(t("ds.tutup"))}">${ikon("silang", 20)}</button></div><div class="ds-dlg-isi"></div>`;
  document.body.append(d);
  d.querySelector(".ds-tutup").addEventListener("click", () => d.close());
  if (!("closedBy" in HTMLDialogElement.prototype)) d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  d.addEventListener("close", () => { d.remove(); saatTutup?.(); });
  d.showModal();
  pasangDiskusi(d.querySelector(".ds-dlg-isi"), sasaran);
}

/* ---------- panel diskusi ---------- */
export function pasangDiskusi(el, { jenis, id, judul, url }) {
  const S = { hal: 1, urut: "baru", d: null };
  el.classList.add("ds");
  el.innerHTML = `<div class="ds-atas"><button type="button" class="jm-tbl ds-suka" data-aksi="suka" aria-pressed="false">${ikon("suka", 18)}<span>${esc(t("ds.suka"))}</span><b>0</b></button>${bagikanHtml({ url, judul, kelas: "kecil", lengkap: true })}</div>
    <form class="ds-form" data-induk=""><label><span>${esc(t("ds.f.komentar"))}</span><textarea name="isi" rows="3" minlength="2" maxlength="2000" required></textarea></label>
      <p class="ds-ket">${esc(t("ds.f.ket"))}</p><div class="ds-baris"><button type="submit" class="jm-tbl jm-tbl-utama">${esc(t("ds.kirim"))}</button></div><p class="ds-pesan" role="alert" hidden></p></form>
    <div class="ds-urut" role="group" aria-label="${esc(t("ds.urut"))}"><button type="button" data-urut="baru" aria-pressed="true">${esc(t("ds.urut.baru"))}</button><button type="button" data-urut="suka" aria-pressed="false">${esc(t("ds.urut.suka"))}</button></div>
    <p class="ds-pesan ds-galat" role="alert" hidden></p><div class="ds-daftar">${hantuHtml(3)}</div>`;
  const $ = (s) => el.querySelector(s);
  const pesan = (p, x) => { p.hidden = false; p.textContent = galat(x); };
  const sukaUtama = (n, saya) => { const b = $(".ds-suka"); b.setAttribute("aria-pressed", String(saya)); b.querySelector("b").textContent = angka(n); b.dataset.n = n; };
  const cari = (k) => S.d.baris.flatMap((x) => [x, ...x.balasan]).find((x) => x.id === k);

  const sukaKHtml = (k) => `<button type="button" class="ds-taut ds-suka-k" data-aksi="suka-k" data-k="${Number(k.id)}" aria-pressed="${k.disukai ? "true" : "false"}">${ikon("suka", 16)}<span>${esc(t("ds.suka"))}</span><b>${angka(k.suka)}</b></button>`;
  const aksiButirHtml = (k, dasar) => {
    if (k.dihapus) return "";
    const tb = (aksi, ik, kunci) => `<button type="button" class="ds-taut" data-aksi="${esc(aksi)}" data-k="${Number(k.id)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;
    return `<div class="ds-aksi">${k.tersembunyi ? "" : sukaKHtml(k)}${dasar && !k.tersembunyi ? tb("balas", "diskusi", "ds.balas") : ""}${k.bisaSunting ? tb("sunting", "ubah", "ds.sunting") : ""}${k.milik ? tb("hapus", "silang", "ds.hapus") : k.tersembunyi ? "" : tb("lapor", "bendera", "ds.lapor")}</div>`;
  };
  const badanHtml = (k) => {
    const sembunyi = k.tersembunyi ? `<p class="ds-ket">${esc(t(k.tersembunyi === 2 ? "ds.ditinjau" : "ds.disembunyikan"))}</p>` : "";
    if (k.dihapus) return `<p class="ds-ket">${esc(t("ds.dihapus"))}</p>`;
    return `${sembunyi}${k.isi == null ? "" : `<p class="ds-isi">${teksHtml(k.isi)}</p>`}`;
  };
  const butirHtml = (k, dasar) => `<li class="ds-butir" data-id="${Number(k.id)}"><p class="ds-meta"><a href="/anggota/${Number(k.akun_id)}">${esc(k.nama)}</a><span>${tglHtml(k.dibuat)}</span>${k.diubah && !k.dihapus ? `<span>${esc(t("ds.disunting"))}</span>` : ""}</p>
    ${badanHtml(k)}${aksiButirHtml(k, dasar)}<div class="ds-slot"></div>${dasar && k.balasan.length ? `<ol class="ds-balasan">${k.balasan.map((b) => butirHtml(b, false)).join("")}</ol>` : ""}</li>`;

  function gambar() {
    const d = S.d;
    sukaUtama(d.suka, d.saya);
    $(".ds-daftar").innerHTML = (d.baris.length ? `<ol class="ds-utama">${d.baris.map((k) => butirHtml(k, true)).join("")}</ol>` : kosongHtml("ds.kosong")) + paginasiHtml({ hal: S.hal, total: d.total, per: d.per, satuan: "ds.pag" });
  }
  async function muat() {
    try {
      S.d = await api(`/api/diskusi?jenis=${jenis}&id=${encodeURIComponent(id)}&urut=${S.urut}&hal=${S.hal}`);
      $(".ds-galat").hidden = true;
      gambar();
    } catch (x) { $(".ds-daftar").replaceChildren(); pesan($(".ds-galat"), x); }
  }
  // Umpan balik seketika, kembali bila gagal.
  async function suka(tombol, jalur, badan, n, ke, tulis) {
    if (tombol.dataset.sibuk) return;
    tombol.dataset.sibuk = "1";
    tulis(n + (ke ? 1 : -1), ke);
    try { const r = await api(jalur, { metode: "POST", badan: { ...badan, suka: ke } }); tulis(r.suka, r.saya); $(".ds-galat").hidden = true; }
    catch (x) { tulis(n, !ke); pesan($(".ds-galat"), x); }
    delete tombol.dataset.sibuk;
  }

  el.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, b = f.querySelector('[type="submit"]'), isi = f.elements.isi.value.trim();
    b.disabled = true;
    try {
      if (f.dataset.sunting) await api(`/api/diskusi/komentar/${Number(f.dataset.sunting)}`, { metode: "PUT", badan: { isi } });
      else await api("/api/diskusi/komentar", { metode: "POST", badan: { jenis, id, isi, ...(f.dataset.induk ? { induk: Number(f.dataset.induk) } : {}) } });
      f.querySelector(".ds-pesan").hidden = true;
      f.reset();
      if (!f.dataset.induk && !f.dataset.sunting) { S.hal = 1; S.urut = "baru"; for (const x of $(".ds-urut").children) x.setAttribute("aria-pressed", String(x.dataset.urut === "baru")); }
      await muat();
    } catch (x) { pesan(f.querySelector(".ds-pesan"), x); }
    b.disabled = false;
  });

  el.addEventListener("click", async (e) => {
    const hal = e.target.closest(".ds-daftar [data-hal]");
    if (hal && !hal.disabled) { S.hal = +hal.dataset.hal; sorotHalaman(hal, S.hal); return void nanti(muat); }
    const u = e.target.closest("[data-urut]");
    if (u) { S.urut = u.dataset.urut; S.hal = 1; for (const x of u.parentElement.children) x.setAttribute("aria-pressed", String(x === u)); return void nanti(muat); }
    const b = e.target.closest("[data-aksi]"); if (!b || !S.d) return;
    const aksi = b.dataset.aksi, k = cari(Number(b.dataset.k));
    if (aksi === "suka") return void suka(b, "/api/diskusi/suka", { jenis, id }, Number(b.dataset.n || 0), b.getAttribute("aria-pressed") !== "true", sukaUtama);
    if (aksi === "batal") return void b.closest(".ds-slot").replaceChildren();
    if (!k) return;
    if (aksi === "suka-k") return void suka(b, `/api/diskusi/komentar/${k.id}/suka`, {}, k.suka, !k.disukai, (n, ya) => { k.suka = n; k.disukai = ya; b.setAttribute("aria-pressed", String(ya)); b.querySelector("b").textContent = angka(n); });
    if (aksi === "balas" || aksi === "sunting") {
      const slot = b.closest(".ds-butir").querySelector(".ds-slot"), sunting = aksi === "sunting";
      slot.innerHTML = `<form class="ds-form" data-induk="${sunting ? "" : Number(k.id)}" data-sunting="${sunting ? Number(k.id) : ""}"><label><span>${esc(t(sunting ? "ds.f.sunting" : "ds.f.balas"))}</span><textarea name="isi" rows="3" minlength="2" maxlength="2000" required></textarea></label>
        <div class="ds-baris"><button type="submit" class="jm-tbl jm-tbl-utama">${esc(t(sunting ? "ds.simpan" : "ds.kirim"))}</button><button type="button" class="jm-tbl" data-aksi="batal">${esc(t("ds.batal"))}</button></div><p class="ds-pesan" role="alert" hidden></p></form>`;
      const ta = slot.querySelector("textarea");
      if (sunting) ta.value = k.isi;
      return void ta.focus();
    }
    let jalan;
    if (aksi === "hapus") { if (!confirm(t("ds.hapus_tanya"))) return; jalan = () => api(`/api/diskusi/komentar/${k.id}`, { metode: "DELETE" }); }
    if (aksi === "lapor") {
      const alasan = prompt(t("ds.lapor_tanya")); if (alasan == null) return;
      jalan = () => api(`/api/diskusi/komentar/${k.id}/lapor`, { metode: "POST", badan: { alasan: alasan.trim() } });
    }
    b.disabled = true;
    try { await jalan(); if (aksi === "lapor") b.querySelector("span").textContent = t("ds.dilaporkan"); else await muat(); }
    catch (x) { b.disabled = false; pesan($(".ds-galat"), x); }
  });
  muat();
}
