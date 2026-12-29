/* /admin tab Pemungutan suara (0066): susun acara, daftar pemilih, pengesahan oleh admin kedua, dan pemeriksaan data anggota. */
import { t, angka, tanggal, tanggalDariUnix, jam } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, kosongHtml, pesanHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { kepalaTab, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";
import { jendelaBorang } from "/inti/borang.js";

const PIL = { draf: "jm-pil-warn", terjadwal: "", berjalan: "jm-pil-ok", selesai: "", batal: "jm-pil-bad" };
const waktu = (u) => `${tanggal(tanggalDariUnix(u))}, ${jam(u)}`;
const opsi = (awalan, daftar) => daftar.map((k) => [k, t(awalan + k)]);
const tblHtml = (aksi, ik, kunci, id = 0, utama = false) => `<button type="button" class="jm-tbl${utama ? " jm-tbl-utama" : ""}" data-sva="${esc(aksi)}" data-id="${Number(id)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;
const acaraHtml = (a) => `<li class="bo-butir"><h3>${esc(a.judul)}</h3><p class="bo-meta"><span class="jm-pil ${esc(PIL[a.tahap])}">${esc(t("sv.th." + a.tahap))}</span><span>${esc(t("sv.jns." + a.jenis))}</span>${a.pemilih === "pengurus" ? `<span>${esc(t("asv.p.pengurus"))}</span>` : ""}<span>${esc(t("sv.masa", { a: waktu(a.mulai), b: waktu(a.selesai) }))}</span><span>${esc(t("asv.pemilih_n", { n: angka(a.dpt) }))}</span>${["berjalan", "selesai"].includes(a.tahap) ? `<span>${esc(t("asv.memilih_n", { n: angka(a.memilih) }))}</span>` : ""}</p>
  <p class="bo-isi">${esc(a.uraian)}</p><ul class="bo-titik">${a.calon.map((c) => `<li>${esc(c.nama)}</li>`).join("")}</ul>${a.alasan ? pesanHtml("galat", t("sv.batal_alasan", { a: a.alasan })) : ""}
  <div class="bo-aksi">${a.tahap === "draf" ? tblHtml("dpt", "daftar", "asv.dpt", a.id) + (a.dpt_pada && a.dpt ? (a.milik_saya ? `<span class="bo-meta">${esc(t("asv.tunggu_lain"))}</span>` : tblHtml("sahkan", "centang", "asv.sahkan", a.id, true)) : "") : ""}${a.dpt ? tblHtml("pemilih", "orang", "asv.dpt_lihat", a.id) : ""}${["draf", "terjadwal", "berjalan"].includes(a.tahap) ? tblHtml("batal", "silang", "asv.batal", a.id) : ""}${a.tahap === "selesai" ? `<a class="jm-tbl" href="/pemungutan-suara?id=${Number(a.id)}">${ikon("grafik", 16)}<span>${esc(t("sv.lihat_hasil"))}</span></a>` : ""}</div><div id="sva-${Number(a.id)}"></div></li>`;

export function panelSuara(panel) {
  let baris = [];
  panel.innerHTML = `${kepalaTab("survei", "asv.ey", "asv.j", "asv.d")}<div class="bo-saring">${tblHtml("baru", "tambah", "asv.baru", 0, true)}</div><div id="svaDaftar">${hantuHtml(4)}</div>${exHtml({ id: "svaPeriksa", ikon: "perisai", judulHtml: esc(t("asv.periksa")), subHtml: esc(t("asv.periksa_d")), isiHtml: hantuTemuanHtml() })}`;
  const muat = async () => {
    const el = panel.querySelector("#svaDaftar");
    try { baris = (await api("/api/admin/suara")).baris; } catch (e) { el.innerHTML = keadaanHtml(e.kode); return; }
    nanti(() => { el.innerHTML = baris.length ? `<ul class="bo-daftar">${baris.map((a) => acaraHtml(a)).join("")}</ul>` : kosongHtml("sv.kosong"); });
  };
  const periksa = async () => {
    const el = panel.querySelector("#svaTemuan");
    try {
      const r = await api("/api/admin/suara/periksa"), temuan = ["mirip", "nama_beda", "akun_tanpa_kta", "kta_tanpa_akun", "kedaluwarsa"].flatMap((k) => r[k].map((x) => ({ k: t("asv.k." + k), nama: x.nama })));
      el.innerHTML = `<dl class="bo-angka"><div><dt>${esc(t("asv.k.kta_aktif"))}</dt><dd>${angka(r.kta_aktif)}</dd></div><div><dt>${esc(t("asv.k.akun_aktif"))}</dt><dd>${angka(r.akun_aktif)}</dd></div></dl><div id="svaTabel"></div>`;
      pasangTabel(el.querySelector("#svaTabel"), { kolom: [{ k: "k", judul: t("asv.k.temuan") }, { k: "nama", judul: t("asv.k.nama") }], baris: temuan, per: 10, kosong: "asv.bersih" });
    } catch (e) { el.innerHTML = keadaanHtml(e.kode); }
  };
  const kirim = (jalur, badan) => api("/api/admin/suara" + jalur, { metode: "POST", badan }).then(muat);
  const AKSI = {
    baru: () => jendelaBorang({ judul: t("asv.baru"), tombol: t("rk.simpan"), medan: [
      { nama: "jenis", label: "asv.f.jenis", jenis: "pilih", wajib: true, opsi: opsi("sv.jns.", ["pemilu", "keputusan", "jajak"]) }, { nama: "pemilih", label: "asv.f.pemilih", jenis: "pilih", wajib: true, opsi: opsi("asv.p.", ["anggota", "akun", "pengurus"]), bantu: "asv.f.pemilih_b" },
      { nama: "judul", label: "asv.f.judul", jenis: "teks", wajib: true, min: 5, penuh: true }, { nama: "uraian", label: "asv.f.uraian", jenis: "panjang", wajib: true, min: 10, maks: 4000 }, { nama: "calon", label: "asv.f.calon", jenis: "panjang", wajib: true, maks: 8000, bantu: "asv.f.calon_b" },
      { nama: "maks_pilihan", label: "asv.f.maks", jenis: "angka", wajib: true, bulat: true, min: 1, maks: 20, nilai: 1 }, { nama: "kuorum", label: "asv.f.kuorum", jenis: "angka", bulat: true, min: 1, maks: 100 }, { nama: "mulai", label: "asv.f.mulai", jenis: "waktu", wajib: true }, { nama: "selesai", label: "asv.f.selesai", jenis: "waktu", wajib: true }],
      kirim: (d) => { if (d.jenis === "pemilu" && d.pemilih !== "anggota") throw { teks: t("asv.f.pemilih_b") }; return kirim("", { ...d, calon: d.calon.split("\n").map((b) => b.trim()).filter(Boolean).map((b) => { const i = b.indexOf(":"); return i > 0 ? { nama: b.slice(0, i).trim(), uraian: b.slice(i + 1).trim() || null } : { nama: b, uraian: null }; }) }); } }),
    dpt: (a, b) => { b.disabled = true; return kirim(`/${Number(a.id)}/dpt`, {}).catch((e) => { b.disabled = false; panel.querySelector("#sva-" + a.id).innerHTML = keadaanHtml(e.kode); }); },
    sahkan: (a) => jendelaBorang({ judul: t("asv.sahkan_t"), tombol: t("asv.sahkan"), isiHtml: () => `<p><b>${esc(a.judul)}</b></p><p>${esc(t("asv.sahkan_d", { n: angka(a.dpt) }))}</p>`, kirim: () => kirim(`/${Number(a.id)}/sahkan`, {}) }),
    batal: (a) => jendelaBorang({ judul: t("asv.batal_t"), tombol: t("asv.batal"), ikonTombol: "silang", medan: [{ nama: "alasan", label: "asv.alasan", jenis: "panjang", wajib: true, min: 5, maks: 500 }], kirim: (d) => kirim(`/${Number(a.id)}/batal`, d) }),
    pemilih: async (a) => {
      const el = panel.querySelector("#sva-" + a.id);
      if (el.firstElementChild) { el.innerHTML = ""; return; }
      el.innerHTML = hantuHtml(3);
      try { pasangTabel(el, { kolom: [{ k: "nama", judul: t("asv.k.nama") }], baris: (await api(`/api/admin/suara/${Number(a.id)}/pemilih`)).baris, per: 15 }); } catch (e) { el.innerHTML = keadaanHtml(e.kode); }
    },
  };
  panel.onclick = (e) => { const b = e.target.closest("[data-sva]"); if (b) AKSI[b.dataset.sva](baris.find((x) => x.id === Number(b.dataset.id)), b); };
  muat(); periksa();
}
const hantuTemuanHtml = () => `<div id="svaTemuan" class="jm-kisi">${hantuHtml(3)}</div>`;
const keadaanHtml = (k) => keadaan(k, true);
