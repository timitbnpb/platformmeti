/* Kotak aman di /profil-saya (KEPUTUSAN-METI E-70, ARSIP-GALERI.md G-10): berkas identitas yang disandikan di server, dibuka dan dihapus
   pemiliknya sendiri, terhapus sendiri sesudah 7, 30, atau 90 hari. Pemilik melihat siapa yang membuka, kapan, dan alasannya.
   Isi berkas tidak pernah disimpan di peramban: hanya diunduh saat diminta, lalu alamat sementaranya dicabut.
   Server membalas 503 selama kuncinya belum dipasang; bagian ini lalu tidak tampil sama sekali. */
import { t, angka, tanggal, tanggalDariUnix, jam } from "/i18n.js";
import { api, esc, ikon, nanti, galatHtml, galatTeks, pesanHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { medanHtml, kirimBorang, jendelaBorang } from "/inti/borang.js";

const TERIMA = "application/pdf,image/jpeg,image/png,image/webp";
export const ukuranTeks = (n) => (n >= 1048576 ? t("kba.mb", { n: angka(n / 1048576, { desimal: 1 }) }) : t("kba.kb", { n: angka(Math.max(1, Math.round(n / 1024))) }));
export const kapan = (u) => `${tanggal(tanggalDariUnix(Number(u)))}, ${jam(Number(u))}`;
export const sisaHari = (u) => Math.max(0, Math.ceil((Number(u) - Date.now() / 1000) / 86400));
const galatKirim = async (r) => { const d = r ? await r.json().catch(() => null) : null; return { kode: !r ? "jaringan" : typeof d?.kode === "string" ? d.kode : r.status === 413 ? "terlalu-besar" : "umum", status: r?.status ?? 0 }; };

/** Minta isi berkas lalu serahkan ke unduhan peramban. Alamat sementara dicabut sesudah unduhan dimulai; tidak ada salinan lain. Melempar { kode, status }. */
export async function unduhKotak(jalur, badan, nama) {
  const r = await fetch(jalur, { method: "POST", credentials: "same-origin", headers: { "x-pb": "1", "content-type": "application/json" }, body: JSON.stringify(badan) }).catch(() => null);
  if (!r?.ok) throw await galatKirim(r);
  const url = URL.createObjectURL(await r.blob()), a = document.createElement("a");
  a.href = url; a.download = nama; a.hidden = true;
  document.body.append(a);
  try { a.click(); } finally { a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500); }
}
export const namaUnduh = (r) => `kotak-aman-${r.jenis}.${r.tipe}`;

const aksesHtml = (x) => `<li>${esc(x.sendiri ? t("kba.buka_sendiri", { waktu: kapan(x.pada) }) : t("kba.buka_admin", { nama: x.oleh_nama || t("kba.admin"), waktu: kapan(x.pada), alasan: x.alasan || "-" }))}</li>`;
const berkasHtml = (r, akses) => {
  const buka = akses.filter((x) => x.berkas_id === r.id && x.aksi === "buka"), lain = buka.filter((x) => !x.sendiri), diri = buka.filter((x) => x.sendiri).slice(0, 1);
  return `<li><div class="kg-bar"><span class="kg-sel"><b>${esc(t("kba.jns." + r.jenis))}</b><small>${esc(r.keperluan)}</small></span><span class="jm-pil ${lain.length ? "jm-pil-warn" : ""}">${esc(lain.length ? t("kba.dibuka_n", { n: angka(lain.length) }) : t("kba.belum_dibuka"))}</span></div>
    <dl class="kg-dl"><div><dt>${esc(t("kba.k.berkas"))}</dt><dd>${esc(r.tipe.toUpperCase())}, ${esc(ukuranTeks(r.ukuran))}</dd></div><div><dt>${esc(t("kba.k.disimpan"))}</dt><dd>${esc(kapan(r.dibuat))}</dd></div>
    <div><dt>${esc(t("kba.k.hapus"))}</dt><dd>${esc(t("kba.hapus_pada", { tanggal: tanggal(tanggalDariUnix(Number(r.hapus_pada)), { gaya: "panjang" }), n: angka(sisaHari(r.hapus_pada)) }))}</dd></div></dl>
    ${lain.length || diri.length ? `<p class="jm-bantu"><b>${esc(t("kba.riwayat"))}</b></p><ul class="bo-titik">${[...lain, ...diri].map((x) => aksesHtml(x)).join("")}</ul>` : ""}
    <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-buka="${esc(r.id)}">${ikon("unduh", 16)}<span>${esc(t("kba.buka"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-hapus="${esc(r.id)}">${ikon("silang", 16)}<span>${esc(t("kba.hapus"))}</span></button></div></li>`;
};

export function pasangKotakAman(el) {
  if (!el) return;
  let D = null, kabar = null;
  const medan = () => [
    { nama: "jenis", label: "kba.f.jenis", jenis: "pilih", wajib: true, opsi: D.jenis.map((k) => [k, t("kba.jns." + k)]) },
    { nama: "hari", label: "kba.f.hari", jenis: "pilih", wajib: true, opsi: D.hari.map((h) => [h, t("kba.hari_n", { n: angka(h) })]), nilai: D.hari[0], bantu: "kba.f.hari_b" },
    { nama: "keperluan", label: "kba.f.keperluan", jenis: "teks", wajib: true, min: 5, maks: 200, penuh: true, bantu: "kba.f.keperluan_b" },
  ];
  const borangHtml = () => `<form class="jm-form" id="kbaForm"><div class="jm-form-grid"><div class="jm-medan jm-penuh"><label for="kbaBerkas">${esc(t("kba.f.berkas"))}</label><input class="jm-isian" type="file" id="kbaBerkas" name="berkas" accept="${esc(TERIMA)}" required aria-describedby="kbaBerkasB"><p class="jm-bantu" id="kbaBerkasB">${esc(t("kba.f.berkas_b"))}</p></div>
    ${medan().map((m) => medanHtml(m)).join("")}${medanHtml({ nama: "setuju", label: "kba.f.setuju", jenis: "cek", wajib: true })}</div><div class="bo-status" aria-live="polite"></div>
    <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("unggah", 16)}<span>${esc(t("kba.simpan"))}</span></button></div></form>`;
  const kartuHtml = (isiHtml, subHtml = "") => exHtml({ id: "kotak-aman", ikon: "kunci", topik: t("kba.ey"), judulHtml: esc(t("kba.j")), subHtml, isiHtml });
  function gambar() {
    const penuh = D.berkas.length >= D.maks;
    el.innerHTML = kartuHtml(`<div class="bo-susun" aria-live="polite">${kabar ? `<div id="kbaSt">${pesanHtml(kabar[0], kabar[1])}</div>` : ""}
      ${D.berkas.length ? `<ul class="kg-tautan">${D.berkas.map((r) => berkasHtml(r, D.akses)).join("")}</ul>` : `<p class="jm-bantu">${esc(t("kba.kosong"))}</p>`}
      <h3>${esc(t("kba.tambah"))}</h3>${penuh ? pesanHtml("galat", t("kba.penuh", { n: angka(D.maks) })) : borangHtml()}</div>`, esc(t("kba.d", { n: angka(D.maks) })));
  }
  async function muat() {
    try { D = await api("/api/kotak-aman"); } catch (e) { el.innerHTML = e.kode === "fitur_belum_aktif" ? "" : kartuHtml(galatHtml(e.kode || "umum")); return; }
    nanti(gambar);
  }
  const kabari = (j, teks) => { kabar = [j, teks]; gambar(); };
  el.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.id !== "kbaForm") return;
    const berkas = f.elements.berkas.files[0];
    if (berkas && berkas.size > 5 * 1048576) { f.querySelector(".bo-status").innerHTML = pesanHtml("galat", t("kba.g.besar")); f.elements.berkas.focus(); return; }
    const fd = new FormData(f);
    fd.set("setuju", "1");
    const lulus = await kirimBorang(f, async () => {
      const r = await fetch("/api/kotak-aman", { method: "POST", credentials: "same-origin", headers: { "x-pb": "1" }, body: fd }).catch(() => null);
      if (r?.ok) return;
      const g = await galatKirim(r), khusus = { kotak_penuh: "kba.penuh_g", terlalu_besar: "kba.g.besar", "terlalu-besar": "kba.g.besar" }[g.kode] || (g.status === 415 ? "kba.g.tipe" : "");
      throw khusus ? { teks: t(khusus) } : g;
    });
    if (lulus) { kabar = ["ok", t("kba.tersimpan")]; await muat(); }
  });
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.aksi === "ulang") muat();
    else if (b.dataset.buka) {
      const r = D.berkas.find((x) => x.id === b.dataset.buka);
      b.disabled = true;
      try { await unduhKotak(`/api/kotak-aman/${encodeURIComponent(r.id)}/buka`, {}, namaUnduh(r)); kabar = ["ok", t("kba.diunduh")]; await muat(); }
      catch (x) { b.disabled = false; kabari("galat", galatTeks(x.kode || "jaringan")); }
    } else if (b.dataset.hapus) {
      const r = D.berkas.find((x) => x.id === b.dataset.hapus);
      const d = jendelaBorang({ judul: t("kba.hapus_j"), tombol: t("kba.hapus_ya"), ikonTombol: "silang", isiHtml: () => `<p><b>${esc(t("kba.jns." + r.jenis))}</b>, ${esc(r.keperluan)}</p><p>${esc(t("kba.hapus_d"))}</p>`,
        kirim: async () => { await api(`/api/kotak-aman/${encodeURIComponent(r.id)}`, { metode: "DELETE" }); kabar = ["ok", t("kba.terhapus")]; await muat(); } });
      d.querySelector("[data-tutup]").focus(); // tindakan tidak bisa dibatalkan: fokus awal di Batal
    }
  });
  document.addEventListener("jm:bahasa", () => { if (D && el.firstElementChild) gambar(); });
  muat();
}
