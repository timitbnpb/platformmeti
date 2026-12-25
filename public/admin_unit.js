/* /admin tab Unit (SURAT-ANGGOTA-UNIT.md §4): isi profil unit, pimpinan unit, program kerja, kewajiban organisasi, dan AD dan ART.
   Hak ditegakkan server (admin, super). Nama pengurus di halaman bidang tetap dari pengurus-meti.json; pimpinan di sini hanya memberi hak memperbarui program unitnya.
   INP: bagian aktif berubah seketika; isi bagian menyusul lewat nanti(). */
import { t, angka } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { jendelaBorang } from "/inti/borang.js";
import { unggahHtml } from "/inti/unggah.js";
import { gambarBersih } from "/unggah.js";
import { pasangTabel } from "/admin_tabel.js";
import { kepalaTab, ubinKepala } from "/admin_umum.js";
import { panelProker } from "/proker_panel.js";
import { panelKewajiban, panelAdart } from "/adart_kelola.js";
import { namaUnit, pilHtml, kirimMentah, keadaanHtml, tombolHtml } from "/unit_umum.js";

const bukaMuat = (jenis, opsi) => import("/admin_unit_muat.js").then((m) => m.bukaMuat(jenis, opsi));

const BAGIAN = [["unit", "gedung"], ["proker", "bendera"], ["kewajiban", "kalender"], ["adart", "buku"]];
const baris = (s) => (s || "").split("\n").map((x) => x.trim()).filter(Boolean);

function bagianUnit(host, panel) {
  let D = null;
  const K = (k, tampil, lain = {}) => ({ k, judul: t("uad.k." + k), tampil, ...lain });
  const pimpinan = (u) => u.pimpinan.map((p) => `${p.nama} (${t("uad.j." + p.jabatan)})`).join(", ");
  function gambar() {
    ubinKepala(panel, [{ ikon: "gedung", nilai: D.unit.filter((u) => u.profil?.status === "terbit").length, label: t("uad.u.terbit") }, { ikon: "ubah", nilai: D.unit.filter((u) => u.profil?.status === "draf").length, label: t("uad.u.draf") },
      { ikon: "orang", nilai: D.unit.filter((u) => u.pimpinan.length).length, label: t("uad.u.pimpinan") }, { ikon: "bendera", nilai: D.unit.reduce((a, u) => a + u.jumlah_proker, 0), label: t("uad.u.proker") }]);
    pasangTabel(host, {
      baris: D.unit, per: 15, cari: true, kosong: "uad.kosong", idBaris: (u) => u.kode, galatHtml: keadaanHtml,
      kolom: [
        K("unit", (u) => `<span class="un-sel"><a href="/bidang/${esc(u.kode)}"><b>${esc(namaUnit(u.kode))}</b></a><small>${esc(t("uad.jenis." + u.jenis))}</small></span>`, { nilai: (u) => namaUnit(u.kode) }),
        K("isi", (u) => (u.profil ? pilHtml("uad.s.", u.profil.status) : `<span class="jm-bantu">${esc(t("uad.belum_isi"))}</span>`), { nilai: (u) => u.profil?.status || "" }),
        K("pimpinan", (u) => (u.pimpinan.length ? esc(pimpinan(u)) : `<span class="jm-bantu">${esc(t("uad.belum_pimpinan"))}</span>`), { nilai: pimpinan }),
        K("proker", (u) => esc(angka(u.jumlah_proker)), { num: true, nilai: (u) => u.jumlah_proker }),
        K("aksi", (u) => tombolHtml("isi", esc(u.kode), "ubah", "uad.ubah_isi") + tombolHtml("pimpin", esc(u.kode), "orang", "uad.atur_pimpinan"), { urut: false, cari: false }),
      ],
    });
  }
  async function muat() {
    try { D = await api("/api/unit"); } catch (e) { host.innerHTML = keadaanHtml(e.kode || "umum"); return; }
    nanti(gambar);
  }
  function bukaIsi(u) {
    const p = u.profil;
    const d = jendelaBorang({
      judul: t("uad.isi_j", { unit: namaUnit(u.kode) }), tombol: t("jm.simpan"),
      medan: [
        { nama: "ringkas", label: "uad.f.ringkas", jenis: "panjang", maks: 1500, nilai: p?.ringkas, bantu: "uad.b.ringkas" },
        { nama: "tugas", label: "uad.f.tugas", jenis: "panjang", maks: 6000, nilai: p?.tugas.join("\n"), bantu: "uad.b.daftar" }, { nama: "fokus", label: "uad.f.fokus", jenis: "panjang", maks: 6000, nilai: p?.fokus.join("\n"), bantu: "uad.b.daftar" },
        { nama: "kontak_url", label: "uad.f.kontak", jenis: "tautan", maks: 300, nilai: p?.kontak_url, penuh: true },
        { nama: "status", label: "uad.k.isi", jenis: "pilih", wajib: true, opsi: ["draf", "terbit"].map((s) => [s, t("uad.s." + s)]), nilai: p?.status ?? "draf", bantu: "uad.b.status" },
      ],
      isiHtml: () => unggahHtml({ id: "uadFoto", terima: "image/jpeg,image/png,image/webp", maks: 2 * 1024 * 1024, bantu: t(p?.foto_url ? "uad.b.foto_ganti" : "uad.b.foto"), ikon: "gambar" }),
      kirim: async (isi) => {
        await api("/api/unit/" + u.kode, { metode: "PUT", badan: { ...isi, tugas: baris(isi.tugas), fokus: baris(isi.fokus) } });
        const f = d.querySelector("#uadFoto").files[0];
        try { if (f) await kirimMentah(`/api/unit/${u.kode}/foto`, await gambarBersih(f).catch(() => f)); } finally { muat(); }
      },
    });
  }
  /* pimpinan unit: daftar sekarang (bisa dilepas) dan formulir menunjuk akun lewat surelnya */
  function bukaPimpin(kode) {
    const u = () => D.unit.find((x) => x.kode === kode);
    const daftarHtml = () => (u().pimpinan.length ? `<ul class="un-daftar">${u().pimpinan.map((p) => `<li><span class="un-sel"><b>${esc(p.nama)}</b><small>${esc(t("uad.j." + p.jabatan))}</small></span>${tombolHtml("lepas", Number(p.akun_id), "silang", "uad.lepas")}</li>`).join("")}</ul>` : `<p class="jm-bantu">${esc(t("uad.belum_pimpinan"))}</p>`);
    const d = jendelaBorang({
      judul: t("uad.pimpin_j", { unit: namaUnit(kode) }), tombol: t("uad.tunjuk"), ikonTombol: "tambah",
      isiHtml: () => `<p class="jm-bantu">${esc(t("uad.b.pimpinan"))}</p><div data-pimpinan>${daftarHtml()}</div>`,
      medan: [{ nama: "surel", label: "uad.f.surel", jenis: "teks", wajib: true, maks: 160, bantu: "uad.b.surel" }, { nama: "jabatan", label: "uad.f.jabatan", jenis: "pilih", wajib: true, opsi: ["ketua", "wakil"].map((j) => [j, t("uad.j." + j)]), nilai: "ketua" }],
      kirim: async (isi) => { await api(`/api/unit/${kode}/pimpinan`, { metode: "PUT", badan: isi }); muat(); },
    });
    d.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-lepas]");
      if (!b) return;
      b.disabled = true;
      try { await api(`/api/unit/${kode}/pimpinan/${b.dataset.lepas}`, { metode: "DELETE" }); D = await api("/api/unit"); d.querySelector("[data-pimpinan]").innerHTML = daftarHtml(); nanti(gambar); }
      catch (x) { b.disabled = false; d.querySelector(".bo-status").innerHTML = pesanHtml("galat", galatTeks(x.kode || "jaringan")); }
    });
  }
  host.onclick = (e) => {
    const i = e.target.closest("[data-isi]"), p = e.target.closest("[data-pimpin]");
    if (i && D) bukaIsi(D.unit.find((u) => u.kode === i.dataset.isi));
    else if (p && D) bukaPimpin(p.dataset.pimpin);
    else if (e.target.closest('[data-aksi="ulang"]')) { host.innerHTML = hantuHtml(4); nanti(muat); }
  };
  host.innerHTML = hantuHtml(4);
  nanti(muat);
}

export function panelUnit(panel) {
  let bagian = BAGIAN.some(([k]) => k === new URLSearchParams(location.search).get("bagian")) ? new URLSearchParams(location.search).get("bagian") : "unit";
  panel.innerHTML = `${kepalaTab("gedung", "uad.ey", "uad.j", "uad.d")}
    <div class="jm-tab jm-tab-rata" role="tablist" aria-label="${esc(t("uad.tab"))}">${BAGIAN.map(([k, ik]) => `<button type="button" role="tab" data-unit-bagian="${esc(k)}" aria-selected="${esc(k === bagian)}">${ikon(ik, 16)}<span>${esc(t("uad.t." + k))}</span></button>`).join("")}</div>
    <div class="un-bar" data-alat hidden></div><div data-host></div>`;
  const host = panel.querySelector("[data-host]"), alat = panel.querySelector("[data-alat]");
  function buka(k) {
    bagian = k;
    for (const b of panel.querySelectorAll("[data-unit-bagian]")) b.setAttribute("aria-selected", String(b.dataset.unitBagian === k)); // chrome urgent
    host.replaceChildren(); host.className = k === "unit" ? "" : "un-papan";
    alat.hidden = k !== "proker";
    let papan = null;
    alat.innerHTML = k === "proker" ? `<a class="jm-tbl jm-tbl-kecil" href="/program-kerja">${ikon("tautan", 14)}<span>${esc(t("uad.lihat_papan"))}</span></a>${tombolHtml("muat-proker", "", "csv", "umu.tombol")}` : "";
    alat.onclick = (e) => { if (e.target.closest("[data-muat-proker]")) bukaMuat("proker", { selesai: () => papan?.muat() }); };
    const isi = document.createElement("div");
    isi.className = "un-aksi";
    host.append(isi);
    nanti(() => {
      if (k === "unit") bagianUnit(isi, panel);
      else if (k === "proker") papan = panelProker(isi);
      else if (k === "kewajiban") panelKewajiban(isi);
      else panelAdart(isi);
    });
  }
  panel.addEventListener("click", (e) => { const b = e.target.closest("[data-unit-bagian]"); if (b) buka(b.dataset.unitBagian); });
  buka(bagian);
}
