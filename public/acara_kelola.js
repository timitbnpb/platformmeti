/* Formulir pengelola ruang acara (admin dan tim kelola atau keuangan), dimuat saat tombolnya pertama ditekan dari /acara dan /acara/<kode>.
   aksi(ctx, kata, a, c): ctx = { KODE, D, SP, EV, tombol, segarkan, kabari }. Hak ditegakkan server; layar hanya tidak menampilkan tombolnya.
   Semua formulir memakai borang() dari acara_umum.js (dialog bawaan peramban). Kosong = null; pada "tambah" medan kosong tidak dikirim supaya nilai bawaan server berlaku. */
import { t, angka } from "/i18n.js";
import { api, esc, galatTeks } from "/inti/umum.js";
import { unggahHtml } from "/inti/unggah.js";
import { gambarBersih } from "/unggah.js";
import { yakin } from "/admin_umum.js";
import { kirimMentah } from "/unit_umum.js";
import { TEMPLAT, TEMPLAT_KODE, BAGIAN } from "/inti/acara_templat.js";
import { tk, borang } from "/acara_umum.js";

const opsi = (awalan, daftar) => daftar.map((s) => [s, t(awalan + s)]);
const F = (nama, jenis, lain = {}) => ({ nama, label: "acr.f." + nama, jenis, ...lain });
const T = (nama, maks, lain = {}) => F(nama, "teks", { maks, ...lain });
const P = (nama, maks, lain = {}) => F(nama, "panjang", { maks, ...lain });
const N = (nama, lain = {}) => F(nama, "angka", { bulat: true, min: 0, ...lain });
const pilihSesi = (D, x) => F("sesi_id", "pilih", { nomor: true, opsi: [["", t("acr.tanpa_sesi")], ...D.sesi.map((s) => [s.id, s.judul])], nilai: x?.sesi_id ?? "" });
const pilihSponsor = (SP, x, wajib) => F("sponsor_id", "pilih", { nomor: true, wajib, opsi: [...(wajib ? [] : [["", "-"]]), ...SP.sponsor.map((s) => [s.id, s.nama])], nilai: x?.sponsor_id ?? "" });
const STATUS = { pembicara: ["acr.pb.", ["diusulkan", "diundang", "pasti", "hadir", "batal"]], tugas: ["acr.tg.", ["belum", "dikerjakan", "selesai", "batal"]], mou: ["acr.mou.", ["belum_dipastikan", "draf", "ditandatangani", "batal"]],
  rekomendasi: ["acr.rk.", ["usulan", "disahkan", "ditolak"]], sponsor: ["acr.sp.", ["prospek", "dihubungi", "berminat", "pasti", "lunas", "batal"]], booth: ["acr.bt.", ["kosong", "dipesan", "pasti", "lunas"]], kewajiban: ["acr.kw.", ["belum", "dikerjakan", "terpenuhi", "batal"]] };
const status = (b, x) => F("status", "pilih", { wajib: true, opsi: opsi(...STATUS[b]), nilai: x?.status ?? STATUS[b][1][0] });

/* medan tiap bagian; x = baris yang disunting (kosong saat tambah) */
const MEDAN = {
  sesi: ({ }, x) => [T("judul", 200, { wajib: true, min: 2, nilai: x?.judul, penuh: true }), F("mulai", "waktu", { mentah: true, nilai: x?.mulai?.length > 10 ? x.mulai : "" }), F("selesai", "waktu", { mentah: true, nilai: x?.selesai?.length > 10 ? x.selesai : "" }),
    T("jenis", 40, { nilai: x?.jenis }), T("tempat", 200, { nilai: x?.tempat }), T("moderator", 160, { nilai: x?.moderator }), N("urut", { maks: 9999, nilai: x?.urut ?? 0, wajib: true })],
  pembicara: ({ D }, x) => [T("nama", 160, { wajib: true, min: 2, nilai: x?.nama }), T("peran", 80, { nilai: x?.peran }), T("instansi", 160, { nilai: x?.instansi }), pilihSesi(D, x), status("pembicara", x)],
  undangan: ({ D }, x) => {
    const kel = [...new Set([...TEMPLAT[D.ruang.templat].kelompok, ...D.undangan.map((u) => u.kelompok)])];
    const kursi = D.kursi.filter((k) => !k.undangan_id || k.undangan_id === x?.id).slice(0, 500);
    return [F("kelompok", "pilih", { wajib: true, opsi: kel.map((k) => [k, tk(k)]), nilai: x?.kelompok ?? kel[0] }), T("surel", 160, { bantu: "acr.b.surel_akun" }), T("nama", 160, { nilai: x?.nama, bantu: "acr.b.nama_tamu" }), T("instansi", 160, { nilai: x?.instansi }),
      T("kode_prov", 2, { nilai: x?.kode_prov, bantu: "acr.b.kode_prov" }), F("jawaban", "pilih", { wajib: true, opsi: opsi("acr.jawab.", ["belum", "hadir", "tidak", "wakil"]), nilai: x?.jawaban ?? "belum" }), T("wakil", 160, { nilai: x?.wakil }),
      ...(D.ruang.bagian.includes("kursi") ? [F("kursi_id", "pilih", { nomor: true, opsi: [["", t("acr.tanpa_kursi")], ...kursi.map((k) => [k.id, `${k.blok} ${k.nomor}`])], nilai: x?.kursi_id ?? "" })] : []),
      F("ditahan", "cek", { nilai: !!x?.ditahan }), T("syarat", 300, { nilai: x?.syarat, penuh: true, bantu: "acr.b.syarat" }), T("syarat_bukti", 300, { nilai: x?.syarat_bukti, penuh: true, bantu: "acr.b.syarat_bukti" })];
  },
  tugas: ({ }, x) => [T("judul", 200, { wajib: true, min: 2, nilai: tk(x?.judul), penuh: true }), T("pj", 160, { nilai: x?.pj }), F("tenggat", "tanggal", { nilai: x?.tenggat }), status("tugas", x)],
  mou: ({ }, x) => [T("pihak", 300, { wajib: true, min: 2, nilai: x?.pihak, penuh: true }), T("perihal", 300, { nilai: x?.perihal, penuh: true }), { ...status("mou", x), bantu: "acr.b.mou_status" }, F("tanggal_ttd", "tanggal", { nilai: x?.tanggal_ttd }),
    T("bukti", 600, { nilai: x?.bukti, penuh: true, bantu: "acr.b.bukti" }), P("tindak_30", 1000, { nilai: x?.tindak_30 }), P("tindak_90", 1000, { nilai: x?.tindak_90 })],
  rekomendasi: ({ D }, x) => [P("isi", 4000, { wajib: true, min: 5, nilai: x?.isi }), pilihSesi(D, x), status("rekomendasi", x), N("urut", { maks: 9999, nilai: x?.urut ?? 0, wajib: true })],
  tim: ({ }, x) => [...(x ? [] : [T("surel", 160, { wajib: true, bantu: "acr.b.surel_akun" })]), T("tugas", 200, { nilai: x?.tugas }), F("hak", "pilih", { wajib: true, opsi: opsi("acr.hak.", ["lihat", "kelola", "keuangan"]), nilai: x?.hak ?? "lihat", bantu: "acr.b.hak" })],
  sponsor: ({ }, x) => [T("nama", 160, { wajib: true, min: 2, nilai: x?.nama }), T("paket", 120, { nilai: x?.paket }), N("nilai_idr", { maks: 1e12, nilai: x?.nilai_idr }), status("sponsor", x), T("kontak", 200, { nilai: x?.kontak, bantu: "acr.b.kontak" }), P("catatan", 1000, { nilai: x?.catatan })],
  booth: ({ SP }, x) => [T("nomor", 20, { wajib: true, nilai: x?.nomor }), T("ukuran", 40, { nilai: x?.ukuran }), N("nilai_idr", { maks: 1e12, nilai: x?.nilai_idr }), status("booth", x), pilihSponsor(SP, x, false), P("catatan", 1000, { nilai: x?.catatan })],
  // butir 69 dan 76: daftar yang diatur admin acara
  kriteria: ({ }, x) => [T("nama", 160, { wajib: true, min: 2, nilai: x?.nama, penuh: true }), N("bobot", { wajib: true, min: 1, maks: 100, nilai: x?.bobot, bantu: "acr.b.bobot" }), N("urut", { maks: 9999, nilai: x?.urut ?? 0, wajib: true })],
  calon: ({ }, x) => [T("nama", 160, { wajib: true, min: 2, nilai: x?.nama, penuh: true }), T("keterangan", 300, { nilai: x?.keterangan, penuh: true })],
  penilai: () => [T("surel", 160, { wajib: true, penuh: true, bantu: "acr.b.surel_akun" })],
  temu: ({ }, x) => [T("proyek", 200, { wajib: true, min: 2, nilai: x?.proyek }), T("surel_proyek", 160, { wajib: !x, bantu: x ? "acr.b.surel_tetap" : "acr.b.surel_akun" }), T("pemodal", 200, { wajib: true, min: 2, nilai: x?.pemodal }), T("surel_pemodal", 160, { wajib: !x, bantu: x ? "acr.b.surel_tetap" : "acr.b.surel_akun" }),
    F("jadwal", "waktu", { mentah: true, nilai: x?.jadwal?.length > 10 ? x.jadwal : "", bantu: "acr.b.jadwal_temu" }), T("tempat", 200, { nilai: x?.tempat }), P("hasil", 1000, { nilai: x?.hasil, bantu: "acr.b.hasil_temu" })],
  kewajiban: ({ SP }, x) => [pilihSponsor(SP, x, true), T("uraian", 300, { wajib: true, min: 2, nilai: x?.uraian, penuh: true }), F("tenggat", "tanggal", { nilai: x?.tenggat }), { ...status("kewajiban", x), bantu: "acr.b.kw_status" }, T("bukti", 600, { nilai: x?.bukti, penuh: true })],
};
const UANG = ["sponsor", "booth", "kewajiban"];
const sumber = ({ D, SP }, b) => (UANG.includes(b) ? SP[b] : D[b]);
const alamat = ({ KODE }, b, id) => `/api/${UANG.includes(b) ? "acara-sponsor" : "acara-ruang"}/${KODE}/isi/${b}${id ? "/" + id : ""}`;
/** Nilai medan bertanda `mentah` diambil apa adanya dari isian (waktu setempat 'YYYY-MM-DDTHH:MM'), bukan detik unix. */
const rapikan = (d, medan, form, baru) => {
  for (const m of medan) if (m.mentah) d[m.nama] = form.elements[m.nama].value || null;
  return baru ? Object.fromEntries(Object.entries(d).filter(([, v]) => v !== null && v !== "")) : d;
};
const selesai = async (ctx, kunci = "acr.tersimpan") => { await ctx.segarkan(); ctx.kabari("ok", t(kunci)); };

function borangBaris(ctx, b, id) {
  const x = id ? sumber(ctx, b).find((r) => r.id === id) : null, medan = MEDAN[b](ctx, x);
  borang({ judul: t(id ? "acr.ubah_j" : "acr.tambah_j", { apa: t("acr.n." + b) }), tombol: t("jm.simpan"), medan,
    kirim: async (d, form) => {
      const isi = rapikan(d, medan, form, !id);
      if (b === "undangan" && id && !isi.surel) delete isi.surel;
      if (b === "temu" && id) for (const k of ["surel_proyek", "surel_pemodal"]) if (!isi[k]) delete isi[k];
      if (b === "undangan" && !id && !isi.surel && !isi.nama) throw { teks: t("acr.b.nama_tamu") };
      await api(alamat(ctx, b, id), { metode: id ? "PUT" : "POST", badan: isi });
      await selesai(ctx);
    } });
}
async function hapus(ctx, b, id) {
  if (!yakin(ctx.tombol)) return;
  try { await api(b === "dokumen" ? `/api/acara-ruang-dokumen/${id}` : alamat(ctx, b, id), { metode: "DELETE" }); await selesai(ctx, "acr.terhapus"); }
  catch (e) { ctx.kabari("galat", galatTeks(e.kode || "jaringan")); }
}

/* ---------- ruang: buat dari templat, ubah ---------- */
const gabung = (tgl, jam) => (tgl ? (jam ? `${tgl}T${jam}` : tgl) : null);
const medanJadwal = (r) => [F("mulai_tgl", "tanggal", { nilai: r?.mulai?.slice(0, 10) }), F("mulai_jam", "jam", { nilai: r?.mulai?.slice(11) || "" }), F("selesai_tgl", "tanggal", { nilai: r?.selesai?.slice(0, 10) }), F("selesai_jam", "jam", { nilai: r?.selesai?.slice(11) || "" }),
  F("zona", "pilih", { wajib: true, opsi: ["WIB", "WITA", "WIT"].map((z) => [z, z]), nilai: r?.zona ?? "WIB" }), T("tempat", 200, { nilai: r?.tempat }), T("ruang_rapat", 80, { min: 2, nilai: r?.ruang_rapat, bantu: "acr.b.ruang_rapat" })];
const jadwal = ({ mulai_tgl, mulai_jam, selesai_tgl, selesai_jam, ...d }) => ({ ...d, mulai: gabung(mulai_tgl, mulai_jam), selesai: gabung(selesai_tgl, selesai_jam) });
const AKSES = ["panitia", "pengurus", "anggota", "semua"];
export function bukaBuat(ctx) {
  const medan = [T("nama", 160, { wajib: true, min: 3, penuh: true }), T("kode", 60, { wajib: true, min: 2, bantu: "acr.b.kode" }), F("templat", "pilih", { wajib: true, opsi: opsi("acr.templat.", TEMPLAT_KODE), nilai: "rapat", bantu: "acr.b.templat" }),
    F("akses", "pilih", { wajib: true, opsi: opsi("acr.akses.", AKSES), nilai: "panitia", bantu: "acr.b.akses" }), T("tema", 200, { penuh: true }), ...medanJadwal(null)];
  borang({ judul: t("acr.buat"), tombol: t("acr.buat"), ikonTombol: "tambah", medan, isiHtml: () => `<p class="jm-bantu">${esc(t("acr.buat_ket"))}</p>`,
    kirim: async (d) => {
      const isi = Object.fromEntries(Object.entries(jadwal(d)).filter(([, v]) => v !== null));
      if (!/^[a-z0-9-]{2,60}$/.test(isi.kode ?? "")) throw { teks: t("acr.b.kode") };
      await api("/api/acara-ruang", { metode: "POST", badan: isi });
      location.assign("/acara/" + isi.kode);
    } });
}
function bukaRuang(ctx) {
  const r = ctx.D.ruang;
  const medan = [T("nama", 160, { wajib: true, min: 3, nilai: r.nama, penuh: true }), T("tema", 200, { nilai: r.tema, penuh: true }), P("ringkas", 2000, { nilai: r.ringkas }),
    F("status", "pilih", { wajib: true, opsi: opsi("acr.status.", ["rancangan", "dikonfirmasi", "berlangsung", "selesai", "batal"]), nilai: r.status, bantu: "acr.b.status" }), F("akses", "pilih", { wajib: true, opsi: opsi("acr.akses.", AKSES), nilai: r.akses, bantu: "acr.b.akses" }),
    ...medanJadwal(r), F("tautan_daring", "tautan", { maks: 600, nilai: r.tautan_daring, penuh: true, bantu: "acr.b.daring" }), F("batas_jawab", "tanggal", { nilai: r.batas_jawab }), N("kuorum", { min: 1, maks: 100000, nilai: r.kuorum })];
  borang({ judul: t("acr.ubah_ruang"), tombol: t("jm.simpan"), medan,
    isiHtml: () => `<fieldset class="ac-bagian"><legend>${esc(t("acr.k.bagian"))}</legend><p class="jm-bantu">${esc(t("acr.b.bagian"))}</p>${BAGIAN.map((b) => `<label class="jm-cek"><input type="checkbox" name="bg" value="${esc(b)}"${r.bagian.includes(b) ? " checked" : ""}><span>${esc(t("acr.bagian." + b))}</span></label>`).join("")}</fieldset>`,
    kirim: async (d, form) => {
      await api("/api/acara-ruang/" + ctx.KODE, { metode: "PUT", badan: { ...jadwal(d), bagian: [...form.querySelectorAll("[name=bg]:checked")].map((x) => x.value) } });
      await selesai(ctx);
    } }).classList.add("ac-dlg-lebar");
}
/* pilihan tanggal dan tempat (R-4): paling banyak empat; hanya untuk yang berhak kelola dan keuangan supaya kolom biaya tidak terhapus */
function bukaPilihan(ctx) {
  const lama = ctx.D.ruang.pilihan, n = Math.min(4, lama.length + 1), kol = ["nama", "mulai", "tempat", "peserta", "biaya", "syarat", "risiko"];
  const medan = Array.from({ length: n }, (_, i) => kol.map((k) => ({ nama: `${k}${i}`, teks: `${t("acr.pilihan_n", { n: angka(i + 1) })}: ${t("acr.k." + (k === "mulai" ? "tanggal" : k))}`, jenis: k === "mulai" ? "tanggal" : ["syarat", "risiko"].includes(k) ? "panjang" : "teks",
    maks: ["syarat", "risiko"].includes(k) ? 1000 : k === "nama" ? 160 : 200, nilai: lama[i]?.[k]?.slice?.(0, k === "mulai" ? 10 : undefined) ?? "" }))).flat();
  borang({ judul: t("acr.j.pilihan"), tombol: t("jm.simpan"), medan, isiHtml: () => `<p class="jm-bantu">${esc(t("acr.b.pilihan"))}</p>`,
    kirim: async (d) => {
      const pilihan = Array.from({ length: n }, (_, i) => Object.fromEntries(kol.map((k) => [k, d[k + i]]).filter(([, v]) => v !== null))).filter((p) => p.nama);
      await api("/api/acara-ruang/" + ctx.KODE, { metode: "PUT", badan: { pilihan } });
      await selesai(ctx);
    } }).classList.add("ac-dlg-lebar");
}

/* ---------- bahan, risalah, setoran, kursi ---------- */
const JENIS_GAMBAR = ["image/jpeg", "image/png", "image/webp"];
function bukaUnggah(ctx) {
  const medan = [T("judul", 160, { wajib: true, min: 2, penuh: true, bantu: "acr.b.judul_dok" }), F("jenis", "pilih", { wajib: true, opsi: opsi("acr.dok.", ["bahan", "materi", "laporan", "foto"]), nilai: "bahan" }),
    F("akses", "pilih", { wajib: true, opsi: opsi("acr.da.", ["panitia", "peserta", "semua"]), nilai: "panitia", bantu: "acr.b.akses_dok" })];
  const d = borang({ judul: t("acr.unggah"), tombol: t("acr.unggah"), ikonTombol: "unggah", medan,
    isiHtml: () => unggahHtml({ id: "acBerkas", terima: ".pdf,.pptx,.docx,.xlsx,.png,.jpg,.jpeg,.webp", maks: 20 * 1024 * 1024, bantu: t("acr.b.berkas"), ikon: "unggah" }),
    kirim: async (isi) => {
      let f = d.querySelector("#acBerkas").files[0];
      if (!f) throw { teks: t("acr.berkas_wajib") };
      if (JENIS_GAMBAR.includes(f.type)) f = await gambarBersih(f).catch(() => f);   // buang metadata foto (lokasi, perangkat) sebelum dikirim
      await kirimMentah(`/api/acara-ruang/${ctx.KODE}/dokumen?${new URLSearchParams({ ...isi, nama: (f.name || "berkas").slice(0, 160) })}`, f);
      await selesai(ctx, "acr.terunggah");
    } });
}
function bukaRisalah(ctx, id) {
  const x = id ? ctx.D.risalah.find((r) => r.id === id) : null;
  borang({ judul: t(id ? "acr.risalah_ubah" : "acr.risalah_tulis"), tombol: t("jm.simpan"), medan: [P("isi", 40000, { wajib: true, min: 10, nilai: x?.isi, bantu: "acr.b.risalah" })],
    kirim: async (d) => { await api(id ? `/api/acara-risalah/${id}` : `/api/acara-ruang/${ctx.KODE}/risalah`, { metode: id ? "PUT" : "POST", badan: d }); await selesai(ctx); } }).classList.add("ac-dlg-lebar");
}
/* penanda tangan dipilih dari tim dan undangan yang punya akun; teks dibekukan server saat diajukan */
function bukaAjukan(ctx, id) {
  const { D } = ctx, calon = new Map([...D.tim.map((x) => [x.akun_id, x.nama]), ...D.undangan.filter((u) => u.akun_id).map((u) => [u.akun_id, u.nama_tampil])]);
  borang({ judul: t("acr.ajukan"), tombol: t("acr.ajukan"), ikonTombol: "unggah",
    isiHtml: () => `<p class="jm-bantu">${esc(t("acr.b.ajukan"))}</p>${calon.size ? `<fieldset class="ac-bagian"><legend>${esc(t("acr.penanda"))}</legend>${[...calon].map(([a, nama]) => `<label class="jm-cek"><input type="checkbox" name="pn" value="${Number(a)}"><span>${esc(nama)}</span></label>`).join("")}</fieldset>` : `<p class="jm-bantu">${esc(t("acr.penanda_kosong"))}</p>`}`,
    kirim: async (d, form) => {
      const penanda = [...form.querySelectorAll("[name=pn]:checked")].map((x) => Number(x.value));
      if (!penanda.length) throw { teks: t("acr.penanda_wajib") };
      await api(`/api/acara-risalah/${id}/ajukan`, { metode: "POST", badan: { penanda } });
      await selesai(ctx, "acr.diajukan_ok");
    } });
}
function bukaTinjau(ctx, unit) {
  const s = ctx.D.setoran.find((x) => x.unit === unit);
  borang({ judul: t("acr.tinjau"), tombol: t("jm.simpan"), medan: [F("status", "pilih", { wajib: true, opsi: opsi("acr.st.", ["belum", "disetor", "perbaikan", "siap"]), nilai: s?.status ?? "belum" }), P("catatan", 1000, { nilai: s?.catatan, bantu: "acr.b.catatan_setoran" })],
    kirim: async (d) => {
      if (d.status === "perbaikan" && !d.catatan) throw { teks: t("acr.b.catatan_setoran") };
      await api(`/api/acara-ruang/${ctx.KODE}/setoran/${unit}`, { metode: "PUT", badan: d });
      await selesai(ctx);
    } });
}
function bukaKursi(ctx) {
  borang({ judul: t("acr.kursi_buat"), tombol: t("acr.kursi_buat"), ikonTombol: "tambah", medan: [T("blok", 20, { wajib: true, bantu: "acr.b.blok" }), N("dari", { wajib: true, min: 1, maks: 9999, nilai: 1 }), N("sampai", { wajib: true, min: 1, maks: 9999, nilai: 50 })],
    kirim: async (d) => {
      if (d.sampai < d.dari || d.sampai - d.dari >= 1000) throw { teks: t("acr.b.rentang") };
      const r = await api(`/api/acara-ruang/${ctx.KODE}/kursi`, { metode: "POST", badan: d });
      await ctx.segarkan(); ctx.kabari("ok", t("acr.kursi_baru", { n: angka(r.baru) }));
    } });
}
async function sesiTemplat(ctx) {
  try {
    const kunci = TEMPLAT[ctx.D.ruang.templat].sesi;
    for (const [i, k] of kunci.entries()) await api(alamat(ctx, "sesi"), { metode: "POST", badan: { judul: t(k), urut: i + 1 } });
    await selesai(ctx);
  } catch (e) { await ctx.segarkan(); ctx.kabari("galat", galatTeks(e.kode || "jaringan")); }
}

/* ---------- butir 74: satu formulir pascaacara (ringkasan, tindak lanjut, foto, materi) ---------- */
function bukaPasca(ctx) {
  const r = ctx.D.ruang, berkasHtml = (id, kunci, terima) => `<div class="jm-medan jm-penuh"><label for="${esc(id)}">${esc(t(kunci))} <span class="bo-ops">${esc(t("bo.opsional"))}</span></label><input class="jm-isian" id="${esc(id)}" type="file" multiple accept="${esc(terima)}"></div>`;
  const d = borang({ judul: t("acr.j.pasca"), tombol: t("jm.simpan"), medan: [P("pasca_ringkasan", 4000, { nilai: r.pasca_ringkasan, bantu: "acr.b.pasca" }), P("pasca_tindak", 4000, { nilai: r.pasca_tindak })],
    isiHtml: () => `<p class="jm-bantu">${esc(t("acr.b.pasca_berkas"))}</p><div class="jm-form-grid">${berkasHtml("acFoto", "acr.dok.foto", ".png,.jpg,.jpeg,.webp")}${berkasHtml("acMateri", "acr.dok.materi", ".pdf,.pptx,.docx,.xlsx")}</div>`,
    kirim: async (isi) => {
      const antre = [["foto", "acFoto"], ["materi", "acMateri"]].flatMap(([jenis, id]) => [...d.querySelector("#" + id).files].map((f) => [jenis, f]));
      if (antre.length > 20 || antre.some(([, f]) => f.size > 20 * 1024 * 1024)) throw { teks: t("acr.b.berkas") };
      await api("/api/acara-ruang/" + ctx.KODE, { metode: "PUT", badan: isi });
      for (let [jenis, f] of antre) {
        const nama = (f.name || "berkas").slice(0, 160), judul = nama.replace(/\.[a-z0-9]+$/i, "").slice(0, 160).padEnd(2, "-");
        if (JENIS_GAMBAR.includes(f.type)) f = await gambarBersih(f).catch(() => f);
        await kirimMentah(`/api/acara-ruang/${ctx.KODE}/dokumen?${new URLSearchParams({ jenis, judul, akses: "peserta", nama })}`, f);
      }
      await selesai(ctx);
    } });
  d.classList.add("ac-dlg-lebar");
}
/* ---------- butir 60: lepas undangan satu kelompok yang ditahan ---------- */
function bukaLepas(ctx) {
  const kel = [...new Set(ctx.D.undangan.filter((u) => u.ditahan).map((u) => u.kelompok))];
  borang({ judul: t("acr.lepas"), tombol: t("acr.lepas"), ikonTombol: "kunci", isiHtml: () => `<p class="jm-bantu">${esc(t("acr.b.lepas"))}</p>`,
    medan: [F("kelompok", "pilih", { wajib: true, opsi: kel.map((k) => [k, tk(k)]), nilai: kel[0] }), T("bukti", 300, { wajib: true, min: 3, penuh: true, bantu: "acr.b.syarat_bukti" })],
    kirim: async (d) => { const r = await api(`/api/acara-ruang/${ctx.KODE}/lepas`, { metode: "POST", badan: d }); await ctx.segarkan(); ctx.kabari("ok", t("acr.dilepas", { n: angka(r.dilepas) })); } });
}
/* ---------- butir 69: lembar nilai penilai (sekali kirim per calon) dan mundur dari satu calon ---------- */
function bukaNilai(ctx, id) {
  const { PN } = ctx, c = PN.calon.find((x) => x.id === id);
  borang({ judul: t("acr.pn.lembar", { calon: c.nama }), tombol: t("acr.pn.kirim"), isiHtml: () => `<p class="jm-bantu">${esc(t("acr.pn.lembar_ket"))}</p>`,
    medan: PN.kriteria.map((k) => ({ nama: "k" + k.id, teks: `${k.nama} (${t("acr.pn.persen", { n: angka(k.bobot) })})`, jenis: "angka", bulat: true, min: 0, maks: 100, wajib: true })),
    kirim: async (d) => { await api(`/api/acara-ruang/${ctx.KODE}/nilai/${id}`, { metode: "PUT", badan: { skor: Object.fromEntries(PN.kriteria.map((k) => [k.id, d["k" + k.id]])) } }); await selesai(ctx, "acr.pn.terkirim"); } });
}
function bukaMundur(ctx, id) {
  const c = ctx.PN.calon.find((x) => x.id === id);
  borang({ judul: t("acr.pn.mundur_j", { calon: c.nama }), tombol: t("acr.pn.mundur_tbl"), ikonTombol: "silang", isiHtml: () => `<p class="jm-bantu">${esc(t("acr.pn.mundur_ket"))}</p>`,
    medan: [{ nama: "alasan", label: "acr.pt.alasan", jenis: "panjang", wajib: true, min: 3, maks: 300 }],
    kirim: async (d) => { await api(`/api/acara-ruang/${ctx.KODE}/nilai/${id}/mundur`, { metode: "POST", badan: d }); await selesai(ctx, "acr.pn.mundur_ok"); } });
}
/* ---------- butir 76: jawaban pihak atas usulan jadwal temu ---------- */
function jawabTemu(ctx, jawaban, id) {
  const jalur = `/api/acara-ruang/${ctx.KODE}/temu/${id}/jawab`;
  if (jawaban === "setuju") return api(jalur, { metode: "POST", badan: { jawaban } }).then(() => selesai(ctx, "acr.saya.jawab_ok"), (e) => ctx.kabari("galat", galatTeks(e.kode || "jaringan")));
  borang({ judul: t("acr.tm.j.tolak"), tombol: t("jm.simpan"), medan: [{ nama: "catatan", label: "acr.f.catatan", jenis: "teks", maks: 300, penuh: true, bantu: "acr.b.tolak_temu" }],
    kirim: async (d) => { await api(jalur, { metode: "POST", badan: { jawaban, ...(d.catatan ? { catatan: d.catatan } : {}) } }); await selesai(ctx, "acr.saya.jawab_ok"); } });
}

/* ---------- pendaftaran dan penutupan (admin; modul acara yang sudah ada) ---------- */
function bukaAturDaftar(ctx) {
  const id = "ruang-" + ctx.KODE, a = ctx.EV?.atur?.[id];
  borang({ judul: t("acr.daftar_atur"), tombol: t("jm.simpan"), medan: [F("terbuka", "cek", { nilai: !!a?.terbuka }), N("kuota", { min: 1, maks: 100000, nilai: a?.kuota }), F("batas", "tanggal", { nilai: a?.batas })],
    kirim: async (d) => { await api(`/api/event/${id}/atur`, { metode: "PUT", badan: d }); await selesai(ctx); } });
}
async function tutupAcara(ctx, tutup) {
  try { const r = await api(`/api/event/ruang-${ctx.KODE}/tutup`, { metode: "PUT", badan: { tutup } }); ctx.kabari("ok", t(r.ditutup ? "acr.ditutup" : "acr.dibuka")); }
  catch (e) { ctx.kabari("galat", galatTeks(e.kode || "jaringan")); }
}
async function dariMinat(ctx, id) {
  try { await api("/api/acara-sponsor/" + ctx.KODE + "/dari-minat", { metode: "POST", badan: { minat_id: id } }); await selesai(ctx); }
  catch (e) { ctx.kabari("galat", galatTeks(e.kode || "jaringan")); }
}

export function aksi(ctx, kata, a, c) {
  const id = c ? Number(c) : null;
  if (kata === "buat") return bukaBuat(ctx);
  if (kata === "hapus") return hapus(ctx, a, id);
  if (kata === "pasca") return bukaPasca(ctx);
  if (kata === "lepas") return bukaLepas(ctx);
  if (kata === "nilai") return bukaNilai(ctx, Number(a));
  if (kata === "mundur") return bukaMundur(ctx, Number(a));
  if (kata === "temu-jawab") return jawabTemu(ctx, a, id);
  if (kata === "ubah" && a === "ruang") return bukaRuang(ctx);
  if (kata === "ubah" && a === "pilihan") return bukaPilihan(ctx);
  if (a === "risalah") return kata === "ajukan" ? bukaAjukan(ctx, id) : bukaRisalah(ctx, id);
  if (kata === "tambah" || kata === "ubah") return borangBaris(ctx, a, id);
  if (kata === "templat") return sesiTemplat(ctx);
  if (kata === "unggah") return bukaUnggah(ctx);
  if (kata === "kursi") return bukaKursi(ctx);
  if (kata === "tinjau") return bukaTinjau(ctx, c);
  if (kata === "minat") return dariMinat(ctx, Number(a));
  if (kata === "atur-daftar") return bukaAturDaftar(ctx);
  if (kata === "tutup-acara") return tutupAcara(ctx, a === "1");
}
