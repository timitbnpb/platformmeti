/* /buat-event: undangan untuk saya, event buatan saya beserta statusnya, dan formulir buat, sunting, poster, undang anggota, serta peserta. */
import { t, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, galatHtml, galatTeks, kosongHtml, pesanHtml } from "/inti/umum.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { exHtml } from "/inti/komponen.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { jendelaBorang, medanHtml } from "/inti/borang.js";

await mulaiHalaman();
const akar = document.getElementById("isi"), $ = (id) => document.getElementById(id);
const PIL = { draf: "", menunggu: "jm-pil-warn", tayang: "jm-pil-ok", ditolak: "jm-pil-bad", batal: "jm-pil-bad" };
const PERAN = ["investor", "pengembang", "pemasok", "konsultan", "akademisi", "kontraktor", "teknisi"];
const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];
const PER_PESERTA = 20, MAKS_PILIH = 50;
const S = { saya: { hal: 1, baris: [] }, undangan: { hal: 1, baris: [] } };
let PROV = [], ORG = [];
const opsi = (awalan, daftar) => daftar.map((k) => [k, t(awalan + k)]);
const rentang = (r) => (r.akhir > r.tanggal ? t("evu.sampai", { a: tanggal(r.tanggal), b: tanggal(r.akhir) }) : tanggal(r.tanggal));
const jam = (r) => (r.jam_mulai ? `${[r.jam_mulai, r.jam_selesai].filter(Boolean).join("-").replaceAll(":", ".")} WIB` : "");
const metaHtml = (daftar) => daftar.filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("");
const tblHtml = (aksi, id, ik, kunci, kelas = "") => `<button type="button" class="jm-tbl ${esc(kelas)}" data-aksi="${esc(aksi)}" data-id="${Number(id)}">${ikon(ik, 16)}<span>${esc(t(kunci))}</span></button>`;
const bukaHtml = (slug) => `<a class="jm-tbl" href="/event/${encodeURIComponent(slug)}">${ikon("info", 16)}<span>${esc(t("evu.lihat"))}</span></a>`;

/* ---------- event saya ---------- */
const medan = (r = {}) => [
  ...(ORG.length ? [{ nama: "organisasi_id", label: "evu.f.organisasi", jenis: "pilih", wajib: true, penuh: true, nilai: r.organisasi_id ?? "-", opsi: [["-", t("evu.pribadi")], ...ORG.map((o) => [o.id, o.nama])] }] : []),
  { nama: "judul", label: "evu.f.judul", jenis: "teks", wajib: true, min: 5, maks: 140, penuh: true, nilai: r.judul },
  { nama: "jenis", label: "evu.f.jenis", jenis: "pilih", wajib: true, nilai: r.jenis, opsi: opsi("kal.jenis.", ["seminar", "konferensi", "audiensi", "lokakarya"]) },
  { nama: "terlihat", label: "evu.f.terlihat", jenis: "pilih", wajib: true, nilai: r.terlihat ?? "akun", opsi: opsi("evu.lht.", ["akun", "undangan"]) },
  { nama: "tanggal", label: "evu.f.tanggal", jenis: "tanggal", wajib: true, nilai: r.tanggal }, { nama: "akhir", label: "evu.f.akhir", jenis: "tanggal", nilai: r.akhir > r.tanggal ? r.akhir : "" },
  { nama: "jam_mulai", label: "evu.f.jam_mulai", jenis: "jam", nilai: r.jam_mulai }, { nama: "jam_selesai", label: "evu.f.jam_selesai", jenis: "jam", nilai: r.jam_selesai },
  { nama: "mode", label: "evu.f.mode", jenis: "pilih", wajib: true, nilai: r.mode, opsi: opsi("evu.mode.", ["tatap_muka", "daring", "keduanya"]) },
  { nama: "kuota", label: "evu.f.kuota", jenis: "angka", bulat: true, min: 1, maks: 100000, nilai: r.kuota },
  { nama: "lokasi", label: "evu.f.lokasi", jenis: "teks", wajib: true, min: 3, maks: 200, nilai: r.lokasi }, { nama: "prov", label: "evu.f.prov", jenis: "pilih", nilai: r.prov ?? "", opsi: [["", "-"], ...PROV] },
  { nama: "tautan", label: "evu.f.tautan", jenis: "tautan", wajib: true, maks: 600, penuh: true, nilai: r.tautan, bantu: "evu.f.tautan_b" },
  { nama: "uraian", label: "evu.f.uraian", jenis: "panjang", wajib: true, min: 10, maks: 2000, nilai: r.uraian, bantu: "evu.f.uraian_b" },
];
/* Satu formulir, satu tombol kirim: tombol utama menyimpan lalu mengirim ke admin, "Simpan draf" hanya menyimpan. Poster ikut di formulir ini. */
function formulir(r) {
  const bisaKirim = !r || (["draf", "ditolak"].includes(r.status) && !r.lewat);
  let id = r ? Number(r.id) : null, draf = false; // id diingat: bila poster atau kirim gagal, percobaan berikutnya menyunting draf yang sama
  const d = jendelaBorang({ judul: t(r ? "evu.sunting_j" : "evu.buat"), tombol: t(bisaKirim ? "evu.kirim" : "evu.simpan"), ikonTombol: bisaKirim ? "panah-kanan" : "centang", medan: medan(r),
    isiHtml: () => pesanHtml("info", t(r?.status === "tayang" ? "evu.sunting_tayang" : "evu.alur")),
    kirim: async (b, form) => {
      if (b.akhir && b.akhir < b.tanggal) throw Object.assign(new Error("akhir"), { teks: t("evu.s.akhir") });
      if (b.jam_selesai && (!b.jam_mulai || ((!b.akhir || b.akhir === b.tanggal) && b.jam_selesai <= b.jam_mulai))) throw Object.assign(new Error("jam"), { teks: t("evu.s.jam") });
      if (b.organisasi_id === "-") b.organisasi_id = null;
      const file = form.elements.poster.files[0], lain2 = form.querySelector("[data-draf]");
      if (lain2) lain2.disabled = true; // kirimBorang hanya mengunci tombol utama
      try {
        const h = await api("/api/event-usul" + (id ? "/" + id : ""), { metode: id ? "PUT" : "POST", badan: b });
        if (!id) { id = Number(h.id); S.saya.hal = 1; }
        if (file) await unggahPoster(id, file);
        if (bisaKirim && !draf) await api(`/api/event-usul/${id}/kirim`, { metode: "POST", badan: {} });
      } finally { if (lain2) lain2.disabled = false; if (id) muat("saya"); }
    } });
  const form = d.querySelector("form"), f = form.elements, kisi = form.querySelector(".jm-form-grid");
  kisi.insertAdjacentHTML("beforeend", `<div class="jm-medan jm-penuh"><label for="evuPosterBaru">${esc(t("evu.poster_f"))} <span class="bo-ops">${esc(t("bo.opsional"))}</span></label><input class="jm-isian" type="file" id="evuPosterBaru" name="poster" accept="image/jpeg,image/png,image/webp"><p class="jm-bantu">${esc(t(r?.status === "tayang" ? "evu.poster_bt" : "evu.poster_b"))}</p></div>
    <details class="jm-penuh"><summary class="jm-tbl jm-tbl-kecil">${ikon("tambah", 16)}<span>${esc(t("evu.lain"))}</span></summary><div class="jm-form-grid"></div></details>`);
  const lain = kisi.querySelector("details");
  lain.lastElementChild.append(...["akhir", "kuota", "prov"].map((n) => f[n].closest(".jm-medan")));
  lain.open = !!(r && (r.akhir > r.tanggal || r.kuota || r.prov));
  form.addEventListener("invalid", (e) => { if (lain.contains(e.target)) lain.open = true; }, true);
  if (bisaKirim) {
    form.querySelector("[data-tutup]").insertAdjacentHTML("beforebegin", `<button type="submit" class="jm-tbl" data-draf>${ikon("centang", 16)}<span>${esc(t("evu.draf"))}</span></button>`);
    form.addEventListener("click", (e) => { const b = e.target.closest("[type=submit]"); if (b) draf = b.hasAttribute("data-draf"); });
  }
  // isian tempat dan tautan mengikuti cara hadir; yang tidak dipakai disembunyikan dan tidak wajib
  const atur = () => { for (const [k, pakai, wajib] of [["lokasi", f.mode.value !== "daring", true], ["prov", f.mode.value !== "daring", false], ["tautan", f.mode.value !== "tatap_muka", true]]) { f[k].closest(".jm-medan").hidden = !pakai; f[k].required = pakai && wajib; f[k].disabled = !pakai; } };
  f.mode.addEventListener("change", atur); atur();
}
const butirSayaHtml = (r) => `<li class="bo-butir" data-butir="${Number(r.id)}"><h3>${esc(r.judul)}</h3><p class="bo-meta"><span class="jm-pil ${esc(PIL[r.status])}">${esc(t("evu.st." + r.status))}</span>${metaHtml([rentang(r), jam(r), t("evu.mode." + r.mode), r.organisasi_nama || t("evu.pribadi"), t("evu.lht." + r.terlihat)])}</p>
  ${r.alasan ? `<p class="bo-tanggapan"><b>${esc(t("evu.alasan"))}</b><br>${esc(r.alasan)}</p>` : ""}${r.status === "tayang" ? `<p class="bo-meta">${metaHtml([r.kuota ? t("evu.n_kuota", { n: angka(r.terdaftar), total: angka(r.kuota) }) : t("evu.n_daftar", { n: angka(r.terdaftar) }), t("evu.n_undang", { n: angka(r.diundang) })])}</p>` : ""}
  <div class="bo-aksi">${r.status === "tayang" ? bukaHtml(r.slug) : ""}${["draf", "ditolak"].includes(r.status) && !r.lewat ? tblHtml("kirim", r.id, "panah-kanan", "evu.kirim", "jm-tbl-utama") : ""}${r.status === "tayang" && !r.lewat ? tblHtml("undang", r.id, "orang", "evu.undang", "jm-tbl-utama") : ""}${r.terdaftar || r.diundang ? tblHtml("peserta", r.id, "daftar", "evu.peserta") : ""}${r.status === "batal" || (r.status === "tayang" && r.lewat) ? "" : tblHtml("sunting", r.id, "ubah", "evu.sunting") + tblHtml("poster", r.id, "gambar", r.poster ? "evu.poster_ganti" : "evu.poster") + tblHtml("batal", r.id, "silang", "evu.batalkan", "jm-tbl-bahaya")}</div><div class="bo-status" aria-live="polite"></div><div data-peserta></div></li>`;

/* ---------- undangan untuk saya ---------- */
const butirUndanganHtml = (r) => `<li class="bo-butir" data-butir="${Number(r.id)}"><h3>${esc(r.judul)}</h3><p class="bo-meta">${r.status === "batal" ? `<span class="jm-pil jm-pil-bad">${esc(t("evu.st.batal"))}</span>` : r.jawaban ? `<span class="jm-pil ${r.jawaban === "ikut" ? "jm-pil-ok" : ""}">${esc(t("evu.jwb." + r.jawaban))}</span>` : `<span class="jm-pil jm-pil-warn">${esc(t("evu.jwb.belum"))}</span>`}${metaHtml([rentang(r), r.jam, r.lokasi || t("evu.mode.daring"), t("evu.oleh", { nama: r.penyelenggara[0] })])}</p><p class="bo-isi">${esc(r.deskripsi)}</p>
  ${r.status === "batal" ? "" : `<div class="bo-aksi">${r.jawaban === "ikut" ? "" : tblHtml("ikut", r.id, "centang", "evu.ikut", "jm-tbl-utama")}${r.jawaban === "tidak" ? "" : tblHtml("tidak", r.id, "silang", "evu.tidak")}${bukaHtml(r.slug)}</div>`}<div class="bo-status" aria-live="polite"></div></li>`;
async function jawab(r, ya) {
  const daftar = `/api/event/${encodeURIComponent(r.slug)}/daftar`;
  if (ya && !r.terdaftar) await api(daftar, { metode: "POST", badan: { jumlah: 1 } });
  if (!ya && r.terdaftar) await api(daftar, { metode: "DELETE" });
  await api(`/api/event-usul/${Number(r.id)}/jawab`, { metode: "POST", badan: { jawaban: ya ? "ikut" : "tidak" } });
}

async function muat(k) {
  const el = $("evu-" + k), s = S[k], butirHtml = k === "saya" ? butirSayaHtml : butirUndanganHtml;
  try {
    const r = await api(`/api/event-usul${k === "undangan" ? "/undangan" : ""}?hal=${Number(s.hal)}`);
    s.baris = r.baris;
    if (r.organisasi) ORG = r.organisasi;
    nanti(() => { el.innerHTML = r.total ? `<ul class="bo-daftar">${r.baris.map((x) => butirHtml(x)).join("")}</ul>${paginasiHtml({ hal: s.hal, total: r.total, per: r.per })}` : kosongHtml("evu.kosong_" + k); });
  } catch (e) { el.innerHTML = e.kode === "fitur_belum_aktif" ? kosongHtml("sv.nonaktif") : galatHtml(e.kode || "umum"); if (k === "saya") $("evuBuat").hidden = e.kode === "fitur_belum_aktif"; }
}

/* ---------- undang anggota: hanya yang ikut direktori anggota ---------- */
function undang(r) {
  const pilih = new Set();
  let hal = 1;
  const saring = () => [["peran", PERAN, "dang.peran."], ["subsektor", TEK, "pj.tek."]].map(([n, d, a]) => ({ nama: n, label: "dang.f." + n, jenis: "pilih", nilai: "", opsi: [["", t("dang.semua")], ...opsi(a, d)] })).concat({ nama: "provinsi", label: "dang.f.provinsi", jenis: "pilih", nilai: "", opsi: [["", t("dang.semua")], ...PROV] });
  const d = jendelaBorang({ judul: t("evu.undang_j"), tombol: t("evu.undang_kirim"), ikonTombol: "surel",
    isiHtml: () => `<p class="jm-bantu">${esc(t("evu.undang_b", { n: angka(MAKS_PILIH) }))}</p><div class="jm-form-grid" data-saring>${saring().map((m) => medanHtml(m)).join("")}</div><p aria-live="polite" data-jumlah></p><div data-orang>${hantuHtml(3)}</div>`,
    kirim: async () => {
      if (!pilih.size) throw Object.assign(new Error("kosong"), { teks: t("evu.undang_nol") });
      const h = await api(`/api/event-usul/${Number(r.id)}/undang`, { metode: "POST", badan: { akun: [...pilih] } });
      await muat("saya");
      nanti(() => status(r.id, "ok", t("evu.undang_ok", { n: angka(h.diundang) })));
    } });
  const el = d.querySelector("[data-orang]"), nilai = () => Object.fromEntries([...d.querySelectorAll("[data-saring] select")].map((x) => [x.name, x.value]).filter((x) => x[1]));
  const jumlah = () => { d.querySelector("[data-jumlah]").textContent = t("evu.dipilih", { n: angka(pilih.size) }); };
  const orangHtml = (x) => `<label><input type="checkbox" value="${Number(x.akun_id)}"${pilih.has(x.akun_id) ? " checked" : ""}><span>${esc(x.nama)}<small>${esc([x.instansi, PROV.find((p) => p[0] === x.provinsi)?.[1]].filter(Boolean).join(", "))}</small></span></label>`;
  const cari = async () => {
    try {
      const h = await api("/api/direktori-anggota?" + new URLSearchParams({ ...nilai(), hal }));
      nanti(() => { el.innerHTML = h.total ? `<fieldset class="bo-pilih"><legend>${esc(t("evu.undang_siapa"))}</legend>${h.baris.map((x) => orangHtml(x)).join("")}</fieldset>${paginasiHtml({ hal, total: h.total, per: h.per })}` : kosongHtml("dang.kosong"); });
    } catch (e) { el.innerHTML = e.kode === "dilarang" ? pesanHtml("info", t("evu.undang_kta")) : galatHtml(e.kode || "umum"); }
  };
  d.addEventListener("change", (e) => {
    if (e.target.closest("[data-saring]")) { hal = 1; nanti(cari); return; }
    const id = Number(e.target.value);
    if (e.target.checked && pilih.size >= MAKS_PILIH) e.target.checked = false; else if (e.target.checked) pilih.add(id); else pilih.delete(id);
    jumlah();
  });
  d.addEventListener("click", (e) => { const h = e.target.closest("[data-hal]"); if (h && !h.disabled) { hal = Number(h.dataset.hal); sorotHalaman(h, hal); nanti(cari); } else if (e.target.closest("[data-aksi=ulang]")) cari(); });
  jumlah(); cari();
}

/* ---------- peserta ---------- */
async function peserta(el, r) {
  if (el.innerHTML) { el.innerHTML = ""; return; }
  const h = await api(`/api/event-usul/${Number(r.id)}/peserta`);
  let hal = 1;
  const barisHtml = (x) => `<tr><td data-l="${esc(t("evu.k.nama"))}">${esc(x.nama)}</td><td data-l="${esc(t("evu.k.instansi"))}">${esc(x.instansi || "-")}</td><td data-l="${esc(t("evu.k.telepon"))}">${esc(x.telepon || "-")}</td><td data-l="${esc(t("evu.k.jumlah"))}" class="num">${esc(angka(x.jumlah))}</td></tr>`;
  const undanganHtml = () => ["ikut", "tidak", null].map((j) => [j, h.undangan.filter((x) => x.jawaban === j).map((x) => x.nama)]).filter((x) => x[1].length).map(([j, n]) => `<li><b>${esc(t("evu.jwb." + (j || "belum")))}</b>: ${esc(n.join(", "))}</li>`).join("");
  const gambarPeserta = () => { el.innerHTML = `<div class="bo-susun">${h.peserta.length ? `<div class="jm-gulir"><table class="jm-tabel"><thead><tr>${["nama", "instansi", "telepon", "jumlah"].map((k) => `<th scope="col">${esc(t("evu.k." + k))}</th>`).join("")}</tr></thead><tbody>${h.peserta.slice((hal - 1) * PER_PESERTA, hal * PER_PESERTA).map((x) => barisHtml(x)).join("")}</tbody></table></div>${paginasiHtml({ hal, total: h.peserta.length, per: PER_PESERTA })}` : `<p>${esc(t("evu.peserta_nol"))}</p>`}${h.undangan.length ? `<ul class="bo-titik">${undanganHtml()}</ul>` : ""}</div>`; };
  gambarPeserta();
  el.onclick = (e) => { const b = e.target.closest("[data-hal]"); if (!b || b.disabled) return; e.stopPropagation(); hal = Number(b.dataset.hal); sorotHalaman(b, hal); nanti(gambarPeserta); };
}

/* ---------- poster: digambar ulang di peramban supaya data lokasi foto ikut terbuang ---------- */
async function posterBersih(file) {
  const g = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(g.width, g.height)), c = Object.assign(document.createElement("canvas"), { width: Math.round(g.width * k), height: Math.round(g.height * k) });
  c.getContext("2d").drawImage(g, 0, 0, c.width, c.height);
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("kanvas"))), "image/webp", 0.85));
}
async function unggahPoster(id, file) {
  const badan = await posterBersih(file).catch(() => { throw Object.assign(new Error("gambar"), { teks: t("evu.s.gambar") }); });
  const h = await fetch(`/api/event-usul/${Number(id)}/poster`, { method: "PUT", credentials: "same-origin", headers: { "x-pb": "1", "content-type": "application/octet-stream" }, body: badan });
  if (!h.ok) throw Object.assign(new Error("kirim"), { kode: (await h.json().catch(() => null))?.galat || "umum" });
}
function poster(r) {
  jendelaBorang({ judul: t("evu.poster"), tombol: t("evu.poster_kirim"), ikonTombol: "unggah",
    isiHtml: () => `${r.poster ? `<img src="${esc(r.poster)}" alt="${esc(t("evu.poster_kini"))}" class="evu-poster">` : ""}<div class="jm-medan"><label for="evuPoster">${esc(t("evu.poster_f"))}</label><input class="jm-isian" type="file" id="evuPoster" name="poster" accept="image/jpeg,image/png,image/webp" required aria-describedby="evuPosterB"><p class="jm-bantu" id="evuPosterB">${esc(t(r.status === "tayang" ? "evu.poster_bt" : "evu.poster_b"))}</p></div>`,
    kirim: async (_, f) => { await unggahPoster(r.id, f.elements.poster.files[0]); muat("saya"); } });
}

function status(id, jenis, teks) { const st = akar.querySelector(`#evu-saya [data-butir="${Number(id)}"] .bo-status`); if (st) st.innerHTML = pesanHtml(jenis, teks); }
function gambar() {
  akar.innerHTML = exHtml({ id: "undangan", ikon: "surel", judulHtml: esc(t("evu.undangan_j")), isiHtml: `<div id="evu-undangan">${hantuHtml(2)}</div>` })
    + exHtml({ id: "saya", ikon: "tiket", judulHtml: esc(t("evu.saya_j")), aksiHtml: `<button type="button" class="jm-tbl jm-tbl-utama" id="evuBuat">${ikon("tambah", 16)}<span>${esc(t("evu.buat"))}</span></button>`, isiHtml: `<div id="evu-saya">${hantuHtml(3)}</div>` });
  muat("undangan"); muat("saya");
}
akar.addEventListener("click", async (e) => {
  if (e.target.closest("#evuBuat")) return formulir();
  const h = e.target.closest("[data-hal]");
  if (h && !h.disabled) { const k = h.closest("#evu-saya") ? "saya" : "undangan"; S[k].hal = Number(h.dataset.hal); sorotHalaman(h, S[k].hal); nanti(() => muat(k)); return; }
  const b = e.target.closest("[data-aksi]");
  if (!b || b.disabled) return;
  const aksi = b.dataset.aksi;
  if (aksi === "ulang") return gambar();
  const li = b.closest("[data-butir]"), k = li.closest("#evu-saya") ? "saya" : "undangan", r = S[k].baris.find((x) => x.id === Number(b.dataset.id));
  if (aksi === "sunting") return formulir(r);
  if (aksi === "undang") return undang(r);
  if (aksi === "poster") return poster(r);
  if (aksi === "batal") return void jendelaBorang({ judul: t("evu.batal_j"), tombol: t("evu.batalkan"), ikonTombol: "silang", isiHtml: () => `<p>${esc(t("evu.batal_b", { judul: r.judul }))}</p>`, kirim: () => api(`/api/event-usul/${Number(r.id)}/batal`, { metode: "POST", badan: {} }).then(() => muat("saya")) });
  b.disabled = true;
  try {
    if (aksi === "peserta") await peserta(li.querySelector("[data-peserta]"), r);
    else if (aksi === "kirim") { await api(`/api/event-usul/${Number(r.id)}/kirim`, { metode: "POST", badan: {} }); await muat("saya"); }
    else { await jawab(r, aksi === "ikut"); await muat("undangan"); }
  } catch (x) { li.querySelector(".bo-status").innerHTML = pesanHtml("galat", galatTeks(x.kode || "umum")); }
  finally { b.disabled = false; }
});
document.addEventListener("jm:bahasa", gambar);
PROV = ((await fetch("/data/wilayah.json").then((r) => (r.ok ? r.json() : null)).catch(() => null))?.baris || []).map((p) => [p.kode, p.nama]);
gambar();
