/* Tab Program kerja di /bidang/<slug>, bagian bawah (RANCANGAN-INDUK-100 butir 9, 43, 44, 46; SURAT-ANGGOTA-UNIT.md §8):
   tugas tindak lanjut dari notulen dan kegiatan, rapor bulanan yang dihitung server, dan usulan percontohan beserta riwayat statusnya.
   Hak ditegakkan server; layar hanya tidak menampilkan tombol yang bukan haknya. Status dan bukti tugas diubah di rincian program kerja (#p-<id>).
   INP: pilihan bulan dan nomor halaman berubah seketika; daftar menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml } from "/inti/umum.js";
import { jendelaBorang } from "/inti/borang.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { pasangTabel } from "/admin_tabel.js";
import { pilHtml, tgl, waktu, paragrafHtml, keadaanHtml, tombolHtml } from "/unit_umum.js";

const SUMBER = ["notulen", "rapat", "acara", "mou", "lain"];
const TAHAP = ["diterima", "dinilai", "dicoba", "selesai"];
const PIL_PC = { diterima: "jm-pil-warn", dinilai: "jm-pil-warn", dicoba: "", selesai: "jm-pil-ok", ditolak: "jm-pil-bad" };
const pilPcHtml = (s) => `<span class="jm-pil ${PIL_PC[s] || ""}">${esc(t("tl.pc.s." + s))}</span>`;
const bantuHtml = (kunci) => `<p class="jm-bantu">${esc(t(kunci))}</p>`;
const galatKirim = (peta) => (e) => { throw { teks: peta[e.status] ? t(peta[e.status]) : undefined, kode: e.kode }; };
/* dua belas bulan terakhir, WIB */
function bulanOpsi() {
  const d = new Date(Date.now() + 7 * 3600e3), a = [];
  for (let i = 0; i < 12; i++) { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)); a.push(x.toISOString().slice(0, 7)); }
  return a;
}
const namaBulan = (b) => new Intl.DateTimeFormat(document.documentElement.lang || "id", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(b + "-01T00:00:00Z"));

export function pasangTindak(el, { unit }) {
  const S = { boleh: false, bulan: bulanOpsi()[0] };
  el.innerHTML = exHtml({ id: "tl-tugas", ikon: "centang", topik: t("tl.tg.ey"), judulHtml: esc(t("tl.tg.j")), subHtml: esc(t("tl.tg.sub")), aksiHtml: `<span data-tl-tambah></span>`, isiHtml: `<div data-tl="tugas">${hantuHtml(3)}</div>` })
    + exHtml({ id: "tl-rapor", ikon: "grafik", topik: t("tl.rp.ey"), judulHtml: esc(t("tl.rp.j")), subHtml: esc(t("tl.rp.sub")),
      isiHtml: `<div class="un-bar"><div class="jm-saring">${pilihHtml({ id: "tlBulan", ikon: "tahun", label: t("tl.rp.bulan"), opsi: bulanOpsi().map((b) => [b, namaBulan(b)]), nilai: S.bulan })}</div></div><div data-tl="rapor" aria-live="polite">${hantuHtml(3)}</div>` })
    + exHtml({ id: "tl-percontohan", ikon: "labu", topik: t("tl.pc.ey"), judulHtml: esc(t("tl.pc.j")), subHtml: esc(t("tl.pc.sub")), aksiHtml: tombolHtml("tl-usul", "", "tambah", "tl.pc.usul", "jm-tbl-utama"), isiHtml: `<div data-tl="percontohan">${hantuHtml(3)}</div>` });
  const host = (k) => el.querySelector(`[data-tl="${k}"]`);
  const K = (k, tampil, lain = {}) => ({ k, judul: t("tl.k." + k), tampil, ...lain });

  /* ---------- tugas (9, 43) ---------- */
  async function muatTugas() {
    let d;
    try { d = await api("/api/proker-tugas"); } catch (e) { host("tugas").innerHTML = keadaanHtml(e.kode || "umum"); return; }
    const baris = d.baris.filter((r) => r.unit === unit);
    nanti(() => pasangTabel(host("tugas"), {
      baris, per: 10, kosong: "tl.tg.kosong", satuan: "tl.tg.satuan", galatHtml: keadaanHtml, awal: { k: "tenggat", arah: 1 },
      kolom: [
        K("tugas", (r) => `<span class="un-sel"><b>${esc(r.judul)}</b><small>${esc(t("tl.sumber." + r.sumber_jenis))}${r.sumber_id ? ", " + esc(r.sumber_id) : ""}</small></span>`, { nilai: (r) => r.judul }),
        K("pj", (r) => `${esc(r.pj)}${r.saya ? ` <span class="jm-pil">${esc(t("tl.tg.saya"))}</span>` : ""}`, { nilai: (r) => r.pj }),
        K("tenggat", (r) => esc(tgl(r.tenggat)), { nilai: (r) => r.tenggat || "", kls: "jm-nowrap" }),
        K("status", (r) => `<span class="un-pils">${pilHtml("upk.s.", r.status)}${r.terlambat ? `<span class="jm-pil jm-pil-bad">${esc(t("tl.tg.terlambat"))}</span>` : ""}</span>`, { nilai: (r) => r.status }),
        K("kemajuan", (r) => esc(`${angka(r.kemajuan ?? 0)}%`), { nilai: (r) => r.kemajuan ?? 0, num: true }),
        K("aksi", (r) => (r.status === "usulan" && !S.boleh ? "-" : `<a class="jm-tbl jm-tbl-kecil" href="#p-${Number(r.id)}">${ikon("info", 14)}<span>${esc(t("tl.tg.buka"))}</span></a>`), { urut: false }),
      ],
    }));
  }
  const bukaTugas = () => jendelaBorang({
    judul: t("tl.tg.tambah"), tombol: t("jm.simpan"), isiHtml: () => bantuHtml("tl.tg.b.borang"),
    medan: [
      { nama: "judul", label: "tl.tg.f.judul", jenis: "teks", wajib: true, min: 3, maks: 200, penuh: true },
      { nama: "tenggat", label: "tl.tg.f.tenggat", jenis: "tanggal", wajib: true },
      { nama: "pj", label: "tl.tg.f.pj", jenis: "teks", wajib: true, min: 2, maks: 160 },
      { nama: "pj_surel", label: "tl.tg.f.pj_surel", jenis: "teks", maks: 200, bantu: "tl.tg.b.pj_surel" },
      { nama: "sumber_jenis", label: "tl.tg.f.sumber", jenis: "pilih", wajib: true, opsi: SUMBER.map((s) => [s, t("tl.sumber." + s)]) },
      { nama: "sumber_id", label: "tl.tg.f.sumber_id", jenis: "teks", maks: 80, bantu: "tl.tg.b.sumber_id" },
      { nama: "catatan", label: "tl.tg.f.catatan", jenis: "panjang", maks: 1000 },
    ],
    kirim: async (isi) => {
      await api("/api/proker-tugas", { metode: "POST", badan: { unit, ...Object.fromEntries(Object.entries(isi).filter(([, v]) => v !== null)) } }).catch(galatKirim({ 409: "tl.tg.g.sama", 422: "tl.tg.g.isian" }));
      muatTugas();
    },
  });

  /* ---------- rapor bulanan (44) ---------- */
  const kelompokHtml = (ik, kunci, butir, kelas) => `<section class="tl-rp-k"><h4>${ikon(ik, 16)}<span>${esc(t(kunci))}</span><span class="jm-pil ${esc(kelas)}">${esc(angka(butir.length))}</span></h4>
    ${butir.length ? `<ul class="un-daftar">${butir.map((b) => `<li><span class="un-sel"><a href="#p-${Number(b.id)}"><b>${esc(b.judul)}</b></a><small>${esc(t("tl.rp.tenggat", { tgl: tgl(b.tenggat) }))}</small></span></li>`).join("")}</ul>` : bantuHtml("tl.rp.nol")}</section>`;
  async function muatRapor() {
    const h = host("rapor"), bulan = S.bulan;
    let d;
    try { d = await api(`/api/proker-rapor?bulan=${encodeURIComponent(bulan)}&unit=${encodeURIComponent(unit)}`); } catch (e) { h.innerHTML = keadaanHtml(e.kode || "umum"); return; }
    if (bulan !== S.bulan) return;
    const u = d.ada_data ? d.unit.find((x) => x.unit === unit) : null;
    nanti(() => { h.innerHTML = u
      ? `<div class="un-kisi">${kelompokHtml("centang", "tl.rp.selesai", u.selesai, "jm-pil-ok")}${kelompokHtml("jam", "tl.rp.terlambat", u.terlambat, u.terlambat.length ? "jm-pil-bad" : "")}${kelompokHtml("pdf", "tl.rp.tanpa_bukti", u.tanpa_bukti, u.tanpa_bukti.length ? "jm-pil-warn" : "")}</div>`
      : `<div class="jm-kosong" role="status">${ikon("info", 32)}<p>${esc(t("tl.rp.tidak_ada", { bulan: namaBulan(bulan) }))}</p></div>`; });
  }

  /* ---------- percontohan (46) ---------- */
  async function muatPc() {
    let d;
    try { d = await api("/api/percontohan?unit=" + encodeURIComponent(unit)); } catch (e) { host("percontohan").innerHTML = keadaanHtml(e.kode || "umum"); return; }
    nanti(() => pasangTabel(host("percontohan"), {
      baris: d.baris, per: 10, kosong: "tl.pc.kosong", satuan: "tl.pc.satuan", galatHtml: keadaanHtml, awal: { k: "dibuat", arah: -1 },
      kolom: [
        K("usulan", (r) => `<span class="un-sel"><b>${esc(r.judul)}</b>${r.lokasi ? `<small>${esc(r.lokasi)}</small>` : ""}</span>`, { nilai: (r) => r.judul }),
        K("dibuat", (r) => esc(waktu(r.dibuat)), { nilai: (r) => r.dibuat, kls: "jm-nowrap" }),
        K("status", (r) => `<span class="un-pils">${pilPcHtml(r.status)}${r.milik ? `<span class="jm-pil">${esc(t("tl.pc.milik"))}</span>` : ""}</span>`, { nilai: (r) => TAHAP.indexOf(r.status) }),
        K("aksi", (r) => tombolHtml("tl-pc", Number(r.id), "info", "tl.pc.rinci"), { urut: false }),
      ],
    }));
  }
  const bukaUsul = () => jendelaBorang({
    judul: t("tl.pc.usul"), tombol: t("tl.pc.kirim"), isiHtml: () => bantuHtml("tl.pc.b.borang"),
    medan: [
      { nama: "judul", label: "tl.pc.f.judul", jenis: "teks", wajib: true, min: 3, maks: 200, penuh: true },
      { nama: "uraian", label: "tl.pc.f.uraian", jenis: "panjang", wajib: true, min: 10, maks: 4000, bantu: "tl.pc.b.uraian" },
      { nama: "lokasi", label: "tl.pc.f.lokasi", jenis: "teks", min: 2, maks: 160 },
    ],
    kirim: async (isi) => { await api("/api/percontohan", { metode: "POST", badan: { unit, judul: isi.judul, uraian: isi.uraian, ...(isi.lokasi && { lokasi: isi.lokasi }) } }); muatPc(); },
  });
  const riwayatHtml = (r) => `<ol class="un-daftar">${r.riwayat.map((h) => `<li><span class="un-sel"><b>${esc(t("tl.pc.s." + h.status))}</b><small>${esc([waktu(h.waktu), h.alasan].filter(Boolean).join(", "))}</small></span></li>`).join("")}</ol>`;
  function rinciPcHtml(r) {
    const i = TAHAP.indexOf(r.status), lanjut = i >= 0 && i < TAHAP.length - 1 ? TAHAP[i + 1] : null;
    return `<header class="un-dlg-kepala"><div><p class="jm-kh-ey">${ikon("labu", 16)}<span>${esc(t("tl.pc.ey"))}</span></p><h2 id="tlPcJ">${esc(r.judul)}</h2><p>${pilPcHtml(r.status)}${r.lokasi ? `<span class="jm-pil">${esc(r.lokasi)}</span>` : ""}</p></div>
      <button type="button" class="jm-tbl jm-tbl-kecil" data-tutup aria-label="${esc(t("jm.tutup"))}">${ikon("silang", 18)}</button></header>
      ${exHtml({ ikon: "teks", judulHtml: esc(t("tl.pc.f.uraian")), isiHtml: paragrafHtml(r.uraian), tingkat: "h3" })}
      ${exHtml({ ikon: "jejak", judulHtml: esc(t("tl.pc.riwayat")), isiHtml: r.riwayat.length ? riwayatHtml(r) : bantuHtml("tl.pc.riwayat_kosong"), tingkat: "h3" })}
      ${r.boleh && lanjut ? `<div class="jm-aksi">${tombolHtml("tl-ke", lanjut, "centang", "tl.pc.ke." + lanjut, "jm-tbl-utama")}${tombolHtml("tl-ke", "ditolak", "silang", "tl.pc.ke.ditolak", "")}</div>` : ""}`;
  }
  function bukaPc(id) {
    const d = document.createElement("dialog");
    d.className = "jm-dlg jm-dlg-lebar un-dlg"; d.setAttribute("aria-labelledby", "tlPcJ"); d.setAttribute("closedby", "any");
    d.innerHTML = hantuHtml(4);
    const isi = async () => { try { d.innerHTML = rinciPcHtml(await api("/api/percontohan/" + id)); } catch (e) { d.innerHTML = keadaanHtml(e.kode || "umum") + `<div class="jm-aksi"><button type="button" class="jm-tbl" data-tutup>${esc(t("jm.tutup"))}</button></div>`; } };
    const ubah = (status, alasan) => api(`/api/percontohan/${id}/status`, { metode: "POST", badan: { status, ...(alasan && { alasan }) } }).catch(galatKirim({ 409: "tl.pc.g.lompat" })).then(() => { isi(); muatPc(); });
    d.addEventListener("click", (e) => {
      const ke = e.target.closest("[data-tl-ke]");
      if (e.target === d || e.target.closest("[data-tutup]")) d.close();
      else if (e.target.closest('[data-aksi="ulang"]')) { d.innerHTML = hantuHtml(4); isi(); }
      else if (ke) jendelaBorang({ judul: t("tl.pc.ke." + ke.dataset.tlKe), tombol: t("jm.simpan"), isiHtml: () => bantuHtml(ke.dataset.tlKe === "ditolak" ? "tl.pc.b.tolak" : "tl.pc.b.lanjut"),
        medan: [{ nama: "alasan", label: "tl.pc.f.alasan", jenis: "panjang", wajib: ke.dataset.tlKe === "ditolak", min: 3, maks: 1000 }], kirim: (v) => ubah(ke.dataset.tlKe, v.alasan) });
    });
    d.addEventListener("close", () => d.remove());
    document.body.append(d); d.showModal(); isi();
  }

  el.addEventListener("click", (e) => {
    const q = (s) => e.target.closest(s), pc = q("[data-tl-pc]"), ulang = q('[data-aksi="ulang"]');
    if (pc) bukaPc(Number(pc.dataset.tlPc));
    else if (q("[data-tl-usul]")) bukaUsul();
    else if (q("[data-tl-baru]")) bukaTugas();
    else if (ulang) { const k = ulang.closest("[data-tl]")?.dataset.tl; ({ tugas: muatTugas, rapor: muatRapor, percontohan: muatPc })[k]?.(); }
  });
  el.addEventListener("change", (e) => { if (e.target.id === "tlBulan") { S.bulan = e.target.value; host("rapor").innerHTML = hantuHtml(3); nanti(muatRapor); } });
  api("/api/unit/" + encodeURIComponent(unit)).then((d) => { S.boleh = !!d.unit?.boleh?.proker; if (S.boleh) el.querySelector("[data-tl-tambah]").innerHTML = tombolHtml("tl-baru", "", "tambah", "tl.tg.tambah", "jm-tbl-utama"); }).catch(() => {}).finally(muatTugas);
  nanti(muatRapor); nanti(muatPc);
}
