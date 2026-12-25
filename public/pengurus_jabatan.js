/* Jabatan pengurus menurut SK di /calon-pengurus (SURAT-ANGGOTA-UNIT.md §7): jabatan milik akun ini beserta komitmennya,
   bagan pengurus yang berlaku hari ini (kursi kosong ikut tampil), dan usul pengisian kursi atau komite.
   Susunan hanya berubah lewat SK bernomor yang dicatat admin; halaman ini tidak mengubahnya.
   INP: kata cari dan nomor halaman berubah seketika; tabel menyusul lewat nanti(). */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, debounce, hantuHtml, pesanHtml } from "/inti/umum.js";
import { exHtml, cariHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman, perLayar } from "/inti/paginasi.js";
import { medanHtml, bacaBorang, kirimBorang, jendelaBorang } from "/inti/borang.js";
import { keadaanHtml } from "/keanggotaan_umum.js";

export const PIL_USUL = { diajukan: "jm-pil-warn", ditinjau: "", diterima: "jm-pil-ok", ditolak: "jm-pil-bad", ditarik: "jm-pil-mati" };
const PER = perLayar(20);
const norm = (s) => String(s || "").toLowerCase();
const waktu = (w) => tanggal(tanggalDariUnix(Number(w)));
export const masaTeks = (r) => (r.selesai ? t("pjb.masa", { a: tanggal(r.mulai), b: tanggal(r.selesai) }) : t("pjb.masa_buka", { a: tanggal(r.mulai) }));
const kabarHtml = (j, teks) => (teks ? pesanHtml(j, teks) : "");

/* ---------- jabatan saya dan bagan ---------- */
const jabatanHtml = (r) => `<li><div class="kg-bar"><span class="kg-sel"><b>${esc(r.jabatan)}</b><small>${esc(r.unit)}, ${esc(masaTeks(r))}</small></span>${r.komitmen_pada
  ? `<span class="jm-pil jm-pil-ok">${esc(t("pjb.komit_sudah", { tanggal: waktu(r.komitmen_pada) }))}</span>` : `<span class="jm-pil jm-pil-warn">${esc(t("pjb.komit_belum"))}</span>`}</div>
  ${r.komitmen_pada ? `<p class="jm-bantu">${esc(r.komitmen_teks || "")}</p>` : `<div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-komit="${Number(r.id)}">${ikon("centang", 16)}<span>${esc(t("pjb.komit_baca"))}</span></button></div>`}</li>`;
const selHtml = (label, isiHtml) => `<td data-l="${esc(t(label))}">` + isiHtml + "</td>";
const baganBarisHtml = (r) => `<tr><td>${esc(r.unit)}</td>${selHtml("pjb.k.jabatan", esc(r.jabatan))}${selHtml("pjb.k.nama", r.nama ? esc(r.nama) : `<span class="jm-pil jm-pil-warn">${esc(t("pjb.kursi_kosong"))}</span>`)}
  ${selHtml("pjb.k.masa", esc(masaTeks(r)))}${selHtml("pjb.k.sk", r.sk_nomor ? esc(r.sk_nomor) : "-")}</tr>`;

export function pasangJabatan(el) {
  let saya = null, bagan = null, q = "", hal = 1, kabar = "";
  const saring = () => (q ? bagan.baris.filter((r) => norm(`${r.unit} ${r.jabatan} ${r.nama || ""}`).includes(norm(q))) : bagan.baris);
  const tabelHtml = () => {
    const b = saring(), potong = b.slice((hal - 1) * PER, hal * PER);
    return b.length ? `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(t("pjb.bagan_j"))}"><table class="jm-tabel" data-urut="tidak"><thead><tr>${["unit", "jabatan", "nama", "masa", "sk"].map((k) => `<th scope="col">${esc(t("pjb.k." + k))}</th>`).join("")}</tr></thead>
      <tbody>${potong.map((r) => baganBarisHtml(r)).join("")}</tbody></table></div>${paginasiHtml({ hal, total: b.length, per: PER, satuan: "pjb.u.jabatan" })}`
      : `<p class="jm-bantu">${esc(t(q ? "pjb.cari_kosong" : "pjb.bagan_kosong"))}</p>`;
  };
  const gambarTabel = () => { const w = el.querySelector("#pjbTabel"); if (w) w.innerHTML = tabelHtml(); };
  function gambar() {
    const kosong = bagan.baris.filter((r) => !r.nama).length;
    el.innerHTML = `<div class="kg-papan"><div id="pjbSt" aria-live="polite">${kabarHtml("ok", kabar)}</div>
      ${exHtml({ id: "jabatan-saya", ikon: "medali", topik: t("pjb.ey"), judulHtml: esc(t("pjb.saya_j", { n: angka(saya.baris.length) })), subHtml: esc(t("pjb.saya_d")),
        isiHtml: saya.baris.length ? `<ul class="kg-tautan">${saya.baris.map((r) => jabatanHtml(r)).join("")}</ul>` : `<p class="jm-bantu">${esc(t("pjb.saya_kosong"))}</p>` })}
      ${exHtml({ id: "bagan", ikon: "sambung", topik: t("pjb.ey"), judulHtml: esc(t("pjb.bagan_j")), subHtml: esc(t("pjb.bagan_d", { tanggal: tanggal(bagan.per, { gaya: "panjang" }), n: angka(bagan.baris.length), kosong: angka(kosong) })),
        isiHtml: (bagan.baris.length ? `<div class="bo-saring">${cariHtml({ id: "pjbCari", label: t("pjb.cari") })}</div>` : "") + `<div id="pjbTabel">${tabelHtml()}</div>` })}</div>`;
    const c = el.querySelector("#pjbCari");
    if (c) { c.value = q; c.addEventListener("input", debounce(() => { q = c.value.trim(); hal = 1; nanti(gambarTabel); }, 150)); }
  }
  async function muat() {
    el.innerHTML = hantuHtml(5);
    try { [saya, bagan] = await Promise.all([api("/api/pengurus/jabatan/saya"), api("/api/pengurus/bagan")]); } catch (e) { el.innerHTML = keadaanHtml(e.kode); return; }
    nanti(gambar);
  }
  const bukaKomitmen = (r) => jendelaBorang({ judul: t("pjb.komit_j"), tombol: t("pjb.komit_setuju"),
    isiHtml: () => `<p><b>${esc(r.jabatan)}</b>, ${esc(r.unit)}</p><p>${esc(saya.komitmen)}</p><p class="jm-bantu">${esc(t("pjb.komit_d"))}</p>`,
    medan: [{ nama: "setuju", label: "pjb.komit_cek", jenis: "cek", wajib: true }],
    kirim: async () => { await api(`/api/pengurus/jabatan/${Number(r.id)}/komitmen`, { metode: "POST", badan: { setuju: true } }); kabar = t("pjb.komit_ok"); await muat(); } });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.aksi === "ulang") muat();
    else if (b.dataset.komit) bukaKomitmen(saya.baris.find((r) => r.id === Number(b.dataset.komit)));
    else if (b.dataset.hal && !b.disabled) { hal = Number(b.dataset.hal); sorotHalaman(b, hal); nanti(gambarTabel); }
  });
  document.addEventListener("jm:bahasa", () => { if (bagan && !el.hidden) gambar(); });
  return muat();
}

/* ---------- usul pengisian kursi atau komite ---------- */
const medanUsul = () => [
  { nama: "jenis", label: "pjb.u.jenis", jenis: "pilih", wajib: true, opsi: ["kursi", "komite"].map((k) => [k, t("pjb.u.j." + k)]), bantu: "pjb.u.jenis_b" },
  { nama: "unit", label: "pjb.u.unit", jenis: "teks", min: 2, maks: 80, bantu: "pjb.u.unit_b" },
  { nama: "nama", label: "pjb.u.nama", jenis: "teks", wajib: true, min: 3, maks: 160, penuh: true, bantu: "pjb.u.nama_b" },
  { nama: "alasan", label: "pjb.u.alasan", jenis: "panjang", wajib: true, min: 10, maks: 1000, bantu: "pjb.u.alasan_b" },
];
const usulHtml = (u) => `<li><div class="kg-bar"><span class="kg-sel"><b>${esc(u.nama)}</b><small>${esc([t("pjb.u.j." + u.jenis), u.unit, t("pjb.u.pada", { tanggal: waktu(u.dibuat) })].filter(Boolean).join(", "))}</small></span><span class="jm-pil ${PIL_USUL[u.status] ?? ""}">${esc(t("pjb.u.s." + u.status))}</span></div>
  <p>${esc(u.alasan)}</p>${u.putusan ? `<p class="jm-bantu">${esc(t("pjb.u.putusan", { isi: u.putusan }))}</p>` : ""}
  ${["diajukan", "ditinjau"].includes(u.status) ? `<div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-tarik="${Number(u.id)}">${ikon("silang", 16)}<span>${esc(t("pjb.u.tarik"))}</span></button></div>` : ""}</li>`;

export function pasangUsul(el) {
  let baris = null, kabar = "";
  function gambar() {
    el.innerHTML = `<div class="kg-papan"><div aria-live="polite">${kabarHtml("ok", kabar)}</div>
      ${exHtml({ id: "usul-baru", ikon: "ubah", topik: t("pjb.ey"), judulHtml: esc(t("pjb.u.form_j")), subHtml: esc(t("pjb.u.form_d")),
        isiHtml: `<form class="jm-form" id="pjbUsul"><div class="jm-form-grid">${medanUsul().map((m) => medanHtml(m)).join("")}</div><div class="bo-status" aria-live="polite"></div><div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("pjb.u.kirim"))}</span></button></div></form>` })}
      ${exHtml({ id: "usul-saya", ikon: "daftar", topik: t("pjb.ey"), judulHtml: esc(t("pjb.u.saya_j", { n: angka(baris.length) })),
        isiHtml: baris.length ? `<ul class="kg-tautan">${baris.map((u) => usulHtml(u)).join("")}</ul>` : `<p class="jm-bantu">${esc(t("pjb.u.saya_kosong"))}</p>` })}</div>`;
  }
  async function muat() {
    if (!baris) el.innerHTML = hantuHtml(5);
    try { baris = (await api("/api/pengurus/usul/saya")).baris; } catch (e) { el.innerHTML = keadaanHtml(e.kode); return; }
    nanti(gambar);
  }
  el.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.id !== "pjbUsul") return;
    const d = bacaBorang(f, medanUsul());
    if (await kirimBorang(f, () => api("/api/pengurus/usul", { metode: "POST", badan: Object.fromEntries(Object.entries(d).filter(([, v]) => v !== null)) }))) { kabar = t("pjb.u.terkirim"); await muat(); }
  });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.aksi === "ulang") { baris = null; muat(); }
    else if (b.dataset.tarik) {
      const u = baris.find((x) => x.id === Number(b.dataset.tarik));
      const d = jendelaBorang({ judul: t("pjb.u.tarik_j"), tombol: t("pjb.u.tarik_ya"), ikonTombol: "silang", isiHtml: () => `<p><b>${esc(u.nama)}</b></p><p>${esc(t("pjb.u.tarik_d"))}</p>`,
        kirim: async () => { try { await api(`/api/pengurus/usul/${Number(u.id)}/tarik`, { metode: "POST", badan: {} }); } catch (x) { throw x.kode === "konflik" ? { teks: t("pjb.u.tarik_gagal") } : x; } kabar = t("pjb.u.ditarik"); await muat(); } });
      d.querySelector("[data-tutup]").focus();
    }
  });
  document.addEventListener("jm:bahasa", () => { if (baris && !el.hidden) gambar(); });
  return muat();
}
