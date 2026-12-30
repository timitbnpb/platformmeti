/* /event/<slug> untuk pembuat event anggota yang sudah tayang: catat hadir dari kode tiket dan tutup acara. Hak ditegakkan server.
   Sertifikat peserta baru terbit sesudah sekretariat METI meninjau. Dimuat malas, hanya bagi pembuatnya. */
import { t, angka, jam, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, pesanHtml, galatTeks, kodeTiket } from "/inti/umum.js";

/** kode = isi QR tiket yang baru dipindai: terisi di kotaknya, pencatatan tetap menunggu ketukan. */
export function pasangPembuat(el, slug, awal, kode = "") {
  let K = awal?.kelola?.[slug];
  if (!el || !K) return;
  const url = `/api/event/${encodeURIComponent(slug)}`;
  const waktu = (u) => `${tanggal(tanggalDariUnix(u))} ${jam(u)}`;
  const gambar = () => {
    el.innerHTML = `<div class="ev-blok"><h3>${ikon("centang", 18)}<span>${esc(t("ev.pb.j"))}</span></h3><p class="jm-bantu">${esc(t("ev.pb.bantu"))}</p>
      <p>${esc(t("ev.pb.n_hadir", { n: angka(K.hadir) }))}</p>
      ${K.ditutup ? `<p class="ev-tk-st ev-tk-ok">${ikon("kunci", 18)}<span>${esc(t(K.disahkan ? "ev.pb.disahkan" : "ev.pb.menunggu", { waktu: waktu(K.ditutup) }))}</span></p>`
        : `<form id="evPbForm" novalidate><div class="jm-medan"><label for="evPbKode">${esc(t("ev.tk.kode"))}</label><input class="jm-isian" id="evPbKode" maxlength="300" autocomplete="off" autocapitalize="off" spellcheck="false"></div><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("ev.pb.catat"))}</span></button></form>`}
      <div role="status" aria-live="polite" data-hasil></div>
      ${K.disahkan ? "" : `<div class="jm-aksi"><button type="button" class="jm-tbl" data-pb-tutup="${K.ditutup ? 0 : 1}">${esc(t(K.ditutup ? "ev.pb.buka" : "ev.pb.tutup"))}</button></div>`}</div>`;
  };
  const hasil = (j, teks) => { el.querySelector("[data-hasil]").innerHTML = pesanHtml(j, teks); };
  const muatUlang = async () => { K = (await api("/api/event")).kelola?.[slug] ?? K; gambar(); };
  el.addEventListener("submit", async (e) => {
    e.preventDefault();
    const m = el.querySelector("#evPbKode"), tbl = e.target.querySelector("button"), kode = kodeTiket(m.value);
    if (!kode) return m.focus();
    tbl.disabled = true;
    try {
      const r = await api(url + "/hadir", { metode: "POST", badan: { kode } });
      await muatUlang();
      hasil("ok", t(r.baru ? "adm.event.h.ok" : "adm.event.h.sudah", { nama: r.nama, n: angka(r.jumlah), waktu: waktu(r.hadir_pada) }));
      el.querySelector("#evPbKode")?.focus();
    } catch (err) { hasil("galat", err.kode === "tidak_ditemukan" ? t("adm.event.h.tak_sah") : galatTeks(err.kode || "umum")); tbl.disabled = false; }
  });
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-pb-tutup]");
    if (!b) return;
    b.disabled = true;
    try { await api(url + "/tutup", { metode: "PUT", badan: { tutup: b.dataset.pbTutup === "1" } }); await muatUlang(); }
    catch (err) { hasil("galat", galatTeks(err.kode || "umum")); b.disabled = false; }
  });
  gambar();
  const kotak = kode && el.querySelector("#evPbKode");
  if (kotak) { kotak.value = kode; el.scrollIntoView({ block: "center" }); el.querySelector("#evPbForm button").focus(); }
}
