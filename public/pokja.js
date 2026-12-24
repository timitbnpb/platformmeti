/* /pokja: daftar kelompok kerja; /pokja?id=N: ruang pokja (anggota, dokumen, notulen). Hak diperiksa server. */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml, galatTeks, kosongHtml, pesanHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { jendelaBorang } from "/inti/borang.js";
import { kirimBerkas } from "/unggah.js";

await mulaiHalaman();
const akar = document.getElementById("isi");
const ID = /^\d{1,12}$/.test(new URLSearchParams(location.search).get("id") || "") ? new URLSearchParams(location.search).get("id") : null;
const PER = 10, HAL = { anggota: 1, dokumen: 1, rapat: 1 };
let R = null;
const tombolHtml = (nama, nilai, ik, teks, utama) => `<button type="button" class="jm-tbl jm-tbl-kecil${utama ? " jm-tbl-utama" : ""}" data-${esc(nama)}="${esc(nilai)}">${ikon(ik, 16)}<span>${esc(teks)}</span></button>`;
const tgl = (u) => tanggal(tanggalDariUnix(u));

const kartuHtml = (p) => `<li class="bo-butir"><h3>${esc(p.nama)}</h3><p class="bo-meta"><span class="jm-pil">${esc(t("pokja.bd." + p.bidang))}</span><span>${esc(t("pokja.n_anggota", { n: angka(p.anggota) }))}</span>${p.status ? `<span class="jm-pil ${p.status === "aktif" ? "jm-pil-ok" : "jm-pil-warn"}">${esc(p.status === "aktif" ? t("pokja.pr." + p.peran) : t("pokja.menunggu"))}</span>` : ""}</p>
  <p class="bo-isi">${esc(p.uraian)}</p><div class="bo-aksi"><a class="jm-tbl jm-tbl-kecil" data-buka="${Number(p.id)}" href="/pokja?id=${Number(p.id)}">${ikon("panah-kanan", 16)}<span>${esc(t("pokja.buka"))}</span></a>${p.status ? "" : tombolHtml("gabung", p.id, "tambah", t("pokja.gabung"))}</div></li>`;

const anggotaHtml = (a) => {
  const aturHtml = (aksi, ik) => tombolHtml("atur", Number(a.akun_id) + ":" + aksi, ik, t("pokja.a." + aksi), aksi === "setujui");
  const tblHtml = () => (a.status === "minta" ? aturHtml("setujui", "centang") + aturHtml("tolak", "tutup")
    : (R.admin ? tombolHtml("peran", a.akun_id, "ubah", t("pokja.a.peran")) : "") + (R.admin || (R.ketua && a.peran !== "ketua") ? aturHtml("keluarkan", "blokir") : ""));
  return `<li class="bo-butir"><h3>${esc(a.nama)}</h3><p class="bo-meta"><span class="jm-pil ${a.status === "minta" ? "jm-pil-warn" : ""}">${esc(a.status === "minta" ? t("pokja.menunggu") : t("pokja.pr." + a.peran))}</span></p>${(R.admin || R.ketua) && tblHtml() ? `<div class="bo-aksi">${tblHtml()}</div>` : ""}</li>`;
};
const dokumenHtml = (d) => `<li class="bo-butir"><h3>${esc(d.judul)}</h3><p class="bo-meta"><span>${esc(t("pokja.tipe." + d.tipe))}</span><span>${esc(d.nama)}</span><span>${esc(tgl(d.dibuat))}</span></p><div class="bo-aksi"><a class="jm-tbl jm-tbl-kecil" href="/api/pokja/${Number(ID)}/dokumen/${Number(d.id)}" download>${ikon("unduh", 16)}<span>${esc(t("pokja.unduh"))}</span></a></div></li>`;
const rapatHtml = (r) => `<li class="bo-butir"><h3>${esc(t("pokja.rapat_tgl", { tgl: tanggal(r.tanggal) }))}</h3><p class="bo-meta"><span class="jm-pil ${r.sah_pada ? "jm-pil-ok" : "jm-pil-warn"}">${esc(r.sah_pada ? t("pokja.sah", { nama: r.pengesah }) : t("pokja.belum_sah"))}</span><span>${esc(t("pokja.ditulis", { nama: r.penulis }))}</span></p>
  <p><b>${esc(t("pokja.f.hadir"))}</b></p><p class="bo-isi">${esc(r.hadir)}</p><p><b>${esc(t("pokja.f.isi"))}</b></p><p class="bo-isi">${esc(r.isi)}</p>${r.keputusan ? `<p class="bo-tanggapan"><b>${esc(t("pokja.f.keputusan"))}</b><br>${esc(r.keputusan)}</p>` : ""}
  ${!r.sah_pada && R.penulis ? `<div class="bo-aksi">${tombolHtml("rapat", r.id, "ubah", t("pokja.ubah_rapat"))}${R.ketua ? tombolHtml("sah", r.id, "centang", t("pokja.sahkan"), true) : ""}</div>` : ""}</li>`;

const ISI = { anggota: [anggotaHtml, "pokja.kosong_anggota"], dokumen: [dokumenHtml, "pokja.kosong_dok"], rapat: [rapatHtml, "pokja.kosong_rapat"] };
const butirHtml = (k, x) => ISI[k][0](x);
const daftarHtml = (k) => {
  const b = R[k];
  if (!b.length) return kosongHtml(ISI[k][1]);
  HAL[k] = Math.min(HAL[k], Math.ceil(b.length / PER));
  return `<ul class="bo-daftar">${b.slice((HAL[k] - 1) * PER, HAL[k] * PER).map((x) => butirHtml(k, x)).join("")}</ul>${paginasiHtml({ hal: HAL[k], total: b.length, per: PER })}`;
};
function gambarRuang() {
  const p = R.pokja;
  akar.innerHTML = exHtml({ id: "ruang", ikon: "sambung", judulHtml: esc(p.nama), isiHtml: `<div class="bo-form"><p class="bo-meta"><span class="jm-pil">${esc(t("pokja.bd." + p.bidang))}</span></p><p class="bo-isi">${esc(p.uraian)}</p><div class="bo-aksi"><a class="jm-tbl" href="/pokja">${ikon("panah-kiri", 16)}<span>${esc(t("pokja.kembali"))}</span></a><a class="jm-tbl" href="/ruang-kerja">${ikon("koper", 16)}<span>${esc(t("pokja.tugas"))}</span></a></div><div id="pesan" aria-live="polite"></div></div>` })
    + exHtml({ id: "rapat", ikon: "kalender", judulHtml: esc(t("pokja.rapat")), isiHtml: `<div class="bo-form">${R.penulis ? `<div class="bo-aksi">${tombolHtml("rapat", "", "tambah", t("pokja.tulis_rapat"), true)}</div>` : ""}<div id="d-rapat">${daftarHtml("rapat")}</div></div>` })
    + exHtml({ id: "dokumen", ikon: "buku", judulHtml: esc(t("pokja.dokumen")), isiHtml: `<div class="bo-form"><div class="bo-aksi">${tombolHtml("unggah", "1", "unggah", t("pokja.unggah"), true)}</div><div id="d-dokumen">${daftarHtml("dokumen")}</div></div>` })
    + exHtml({ id: "anggota", ikon: "orang", judulHtml: esc(t("pokja.anggota")), isiHtml: `<div id="d-anggota">${daftarHtml("anggota")}</div>` });
}
async function muat() {
  try {
    if (ID) { R = await api("/api/pokja/" + ID); nanti(gambarRuang); return; }
    const r = await api("/api/pokja");
    R = r; nanti(gambarDaftar);
  } catch (e) {
    akar.innerHTML = e.kode === "fitur_belum_aktif" ? kosongHtml("sv.nonaktif") : e.kode === "tidak_ditemukan" ? `${kosongHtml("pokja.bukan_anggota")}<p><a class="jm-tbl" href="/pokja">${esc(t("pokja.kembali"))}</a></p>` : galatHtml(e.kode || "umum");
  }
}
function gambarDaftar() {
  const b = R.baris;
  HAL.anggota = Math.min(HAL.anggota, Math.ceil(b.length / PER) || 1);
  akar.innerHTML = exHtml({ id: "daftar", ikon: "sambung", judulHtml: esc(t("pokja.daftar")), isiHtml: `<div id="pesan" aria-live="polite"></div>${b.length ? `<ul class="bo-daftar">${b.slice((HAL.anggota - 1) * PER, HAL.anggota * PER).map((x) => kartuHtml(x)).join("")}</ul>${paginasiHtml({ hal: HAL.anggota, total: b.length, per: PER })}` : kosongHtml("pokja.kosong")}` });
}
async function aksi(tbl, fn) {
  tbl.disabled = true;
  try { await fn(); await muat(); }
  catch (e) { tbl.disabled = false; document.getElementById("pesan").innerHTML = pesanHtml("galat", galatTeks(e.kode)); document.getElementById("pesan").scrollIntoView({ block: "nearest" }); }
}
const kirim = (jalur, badan) => api(jalur, { metode: "POST", badan });
function formRapat(x) {
  jendelaBorang({ judul: t(x ? "pokja.ubah_rapat" : "pokja.tulis_rapat"), tombol: t("pokja.simpan"), kirim: (d) => kirim(`/api/pokja/${ID}/rapat${x ? "/" + Number(x.id) : ""}`, d).then(muat), medan: [
    { nama: "tanggal", label: "pokja.f.tanggal", jenis: "tanggal", wajib: true, nilai: x?.tanggal }, { nama: "hadir", label: "pokja.f.hadir", jenis: "panjang", wajib: true, min: 2, maks: 2000, nilai: x?.hadir },
    { nama: "isi", label: "pokja.f.isi", jenis: "panjang", wajib: true, min: 5, maks: 8000, nilai: x?.isi }, { nama: "keputusan", label: "pokja.f.keputusan", jenis: "panjang", maks: 3000, nilai: x?.keputusan }] });
}
akar.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.aksi === "ulang") return void muat();
  if (d.hal) {
    const k = b.closest("#d-rapat") ? "rapat" : b.closest("#d-dokumen") ? "dokumen" : "anggota";
    HAL[k] = Number(d.hal); sorotHalaman(b, HAL[k]);
    return void nanti(() => { if (ID) document.getElementById("d-" + k).innerHTML = daftarHtml(k); else gambarDaftar(); });
  }
  if (d.gabung) return void aksi(b, () => kirim(`/api/pokja/${Number(d.gabung)}/gabung`, {}));
  if (d.atur) { const [akunId, jenis] = d.atur.split(":"); return void aksi(b, () => kirim(`/api/pokja/${ID}/anggota/${Number(akunId)}`, { aksi: jenis })); }
  if (d.sah && confirm(t("pokja.sahkan_tanya"))) return void aksi(b, () => kirim(`/api/pokja/${ID}/rapat/${Number(d.sah)}/sahkan`, {}));
  if (d.rapat !== undefined) return void formRapat(R.rapat.find((x) => x.id === Number(d.rapat)));
  if (d.peran) {
    const a = R.anggota.find((x) => x.akun_id === Number(d.peran));
    return void jendelaBorang({ judul: a.nama, tombol: t("pokja.simpan"), kirim: (v) => kirim(`/api/pokja/${ID}/anggota/${Number(a.akun_id)}`, v).then(muat), medan: [{ nama: "aksi", label: "pokja.a.peran", jenis: "pilih", wajib: true, nilai: a.peran, opsi: ["ketua", "sekretaris", "anggota"].map((k) => [k, t("pokja.pr." + k)]) }] });
  }
  if (b.hasAttribute("data-unggah")) jendelaBorang({ judul: t("pokja.unggah"), tombol: t("pokja.unggah"), ikonTombol: "unggah",
    isiHtml: () => `<div class="jm-medan"><label for="pkBerkas">${esc(t("pokja.f.berkas"))}</label><input class="jm-isian" id="pkBerkas" name="berkas" type="file" required accept=".pdf,.docx,.xlsx,.pptx,.csv,.png,.jpg,.jpeg,.webp"><p class="jm-bantu">${esc(t("pokja.f.berkas_b"))}</p></div>`,
    medan: [{ nama: "judul", label: "pokja.f.judul", jenis: "teks", wajib: true, min: 3, maks: 160, penuh: true }],
    kirim: (v, form) => kirimBerkas(`/api/pokja/${ID}/dokumen`, v, form.elements.berkas.files[0]).then(muat) });
});
document.addEventListener("jm:bahasa", muat);
akar.innerHTML = hantuHtml(4);
muat();
