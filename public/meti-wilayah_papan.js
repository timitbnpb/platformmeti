/* Papan METI Wilayah: 38 provinsi berdampingan dalam satu tabel (.jm-tabel) yang bisa diurutkan, berpaginasi bernomor, dan diunduh CSV.
   Kolom: status, ketua, tahun berdiri, bidang kerja, anggota perorangan dan organisasi, kegiatan, capaian RUED.
   Kegiatan dihitung dengan aturan yang sama dengan profil wilayah (meti-wilayah_profil.js isiKegiatan): acara kalender "METI Wilayah" yang
   menyebut provinsi + berita METI bertanda provinsi itu. Capaian = status capaian RUED (rued_capaian.json), selalu berlabel hipotesis.
   Tanpa angka = "-" beserta alasannya; anggota di bawah 10 ditulis "Kurang dari 10" (bukan angka). */
import { esc, ikon } from "/inti/umum.js";
import { t, angka } from "/i18n.js";
import { exHtml } from "/inti/komponen.js";
import { aksiHtml, hlHtml } from "/inti/aksi_ex.js";
import { buktiHtml } from "/inti/bukti.js";
import { tabel, muatTeks } from "/info_kerangka.js";

const IKON_ST = { berdiri: "centang", segera: "kalender", rencana: "linimasa", belum: "wilayah" };
const URUT_ST = { berdiri: 0, segera: 1, rencana: 2, belum: 3 };
const ST_CAP = { tercapai: ["ok", "centang"], "di-jalur": ["warn", "jam"], tertinggal: ["bad", "peringatan"] };
const ambil = (u) => fetch(u, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const stripHtml = (kunci) => `<span class="mw-kos" title="${esc(t(kunci))}">-</span>`;
const statusHtml = (s) => `<span class="jm-pil mw-pil mw-pil-${esc(s)}">${ikon(IKON_ST[s] || "wilayah", 12)}${esc(t("mw.st." + s))}</span>`;
const cacahTeks = (n) => (typeof n === "number" ? angka(n) : n ? t("mw.kurang10") : "");
const cacahHtml = (n) => (cacahTeks(n) ? esc(cacahTeks(n)) : stripHtml("mw.pp.tanpa_anggota"));
const capaianHtml = (b) => {
  const [warna, ik] = ST_CAP[b.capaian] || [];
  return warna ? `<a class="mw-pp-cap" href="/wilayah?prov=${encodeURIComponent(b.kode)}#rued"><span class="jm-pil jm-pil-${esc(warna)}">${ikon(ik, 14)}${esc(t("wp.cap.st." + b.capaian))}</span></a>` : stripHtml(b.punyaRued ? "mw.pp.tanpa_capaian" : "mw.pp.tanpa_rued");
};

/** Jumlah kegiatan per provinsi: { kode -> {acara, berita} } (fungsi murni; aturan sama dengan profil wilayah). */
export function hitungKegiatan(baris, berita = [], kalender = []) {
  const meti = /\bmeti\b|masyarakat energi terbarukan/i, out = {};
  for (const b of baris) {
    const nm = String(b.nama).toLowerCase();
    out[b.kode] = {
      acara: kalender.filter((x) => /meti wilayah/i.test(`${x.judul} ${x.mitra}`) && `${x.judul} ${x.mitra}`.toLowerCase().includes(nm)).length,
      berita: berita.filter((x) => meti.test(x.judul || "") && (x.wilayah || []).some((w) => String(w.prov || "").toLowerCase() === nm)).length,
    };
  }
  return out;
}

let DATA = null; // berita, kalender, capaian: dimuat sekali
async function muatPelengkap() { return (DATA ??= await Promise.all([ambil("/data/berita.json"), ambil("/data/kalender.json"), ambil("/data/rued_capaian.json"), muatTeks("katalog").catch(() => {})])); } // teks katalog = label kolom "No" milik tabel()

/** el = wadah seksi; baris = S.baris milik meti-wilayah.js (kode, nama, status, ketua, bidang, tgl_pelantikan, individu, organisasi). */
export async function papan(el, baris) {
  const [br, kal, cap] = await muatPelengkap();
  if (!el.isConnected) return;
  const kg = br && kal ? hitungKegiatan(baris, br.baris || [], kal.baris || []) : null, perCap = new Map((cap?.baris || []).map((c) => [c.kode, c]));
  const rows = baris.map((b) => ({ ...b, tahun: (b.tgl_pelantikan || "").slice(0, 4), nBidang: (b.bidang || []).length, kegiatan: kg ? kg[b.kode].acara + kg[b.kode].berita : null, kgRinci: kg?.[b.kode], capaian: perCap.get(b.kode)?.status || null, punyaRued: perCap.has(b.kode) }));
  const aktif = rows.filter((b) => b.status === "berdiri").length;
  el.innerHTML = exHtml({ id: "papan", ikon: "tabel", topik: t("mw.pp.t"), judulHtml: hlHtml("mw.pp.j", angka(aktif), { n: angka(rows.length) }), subHtml: `${esc(t("mw.pp.s"))} ${buktiHtml("hipotesis", { cara: t("wp.cap.hip_tip") })}`,
    aksiHtml: aksiHtml({ csv: true, png: false, pdf: false, bagi: false, sajian: false }), isiHtml: `<div id="mwPapan"></div>`, kakiHtml: `<p class="jm-bantu">${esc(t("mw.pp.c"))}</p>` });
  tabel(document.getElementById("mwPapan"), { baris: rows, per: 10, satuan: "mw.pp.u", label: t("mw.pp.t"), urut: { k: "status", arah: 1 }, kolom: [
    { k: "nama", label: t("mw.pp.k.prov"), v: (b) => b.nama, f: (b) => `<a class="mw-pp-n" href="/meti-wilayah/${encodeURIComponent(b.kode)}"><img class="mw-lb" src="/img/provinsi/${esc(b.kode)}.png" width="24" height="24" alt="" loading="lazy" decoding="async"><span>${esc(b.nama)}</span></a>` },
    { k: "status", label: t("mw.status"), tengah: true, v: (b) => URUT_ST[b.status] ?? 9, f: (b) => statusHtml(b.status) },
    { k: "ketua", label: t("mw.ketua"), v: (b) => b.ketua || null, f: (b) => (b.ketua ? `<span class="mw-pp-teks">${esc(b.ketua)}</span>` : stripHtml("mw.ketua_belum")) },
    { k: "tahun", label: t("mw.pp.k.tahun"), tengah: true, v: (b) => (b.tahun ? Number(b.tahun) : null), f: (b) => (b.tahun ? esc(b.tahun) : stripHtml("mw.pp.tanpa_tahun")) },
    { k: "bidang", label: t("mw.pp.k.bidang"), num: true, v: (b) => b.nBidang || null, f: (b) => (b.nBidang ? esc(angka(b.nBidang)) : stripHtml("mw.pp.tanpa_bidang")) },
    { k: "individu", label: t("mw.pp.k.individu"), num: true, v: (b) => (typeof b.individu === "number" ? b.individu : b.individu ? 1 : null), f: (b) => cacahHtml(b.individu) },
    { k: "organisasi", label: t("mw.pp.k.organisasi"), num: true, v: (b) => (typeof b.organisasi === "number" ? b.organisasi : b.organisasi ? 1 : null), f: (b) => cacahHtml(b.organisasi) },
    { k: "kegiatan", label: t("mw.pp.k.kegiatan"), num: true, v: (b) => b.kegiatan, f: (b) => (b.kegiatan == null ? stripHtml("mw.pp.tanpa_kegiatan") : `<a href="/meti-wilayah/${encodeURIComponent(b.kode)}#kegiatan" title="${esc(t("mw.pp.kg_rinci", { acara: angka(b.kgRinci.acara), berita: angka(b.kgRinci.berita) }))}">${esc(angka(b.kegiatan))}</a>`) },
    { k: "capaian", label: t("wp.cap.ey"), tengah: true, v: (b) => (b.capaian ? Object.keys(ST_CAP).indexOf(b.capaian) : null), f: capaianHtml },
  ] });
  /* CSV: nilai terbaca manusia (bukan angka urut); dipasang sesudah tabel agar berjalan terakhir */
  document.getElementById("papan").addEventListener("jm:csv", (e) => {
    e.detail.baris = [[t("mw.pp.k.prov"), t("mw.status"), t("mw.ketua"), t("mw.pp.k.tahun"), t("mw.u.bidang"), t("mw.u.individu"), t("mw.u.organisasi"), t("mw.pp.k.kegiatan"), t("wp.cap.ey")],
      ...rows.toSorted((a, z) => a.nama.localeCompare(z.nama, "id")).map((b) => [b.nama, t("mw.st." + b.status), b.ketua || "", b.tahun, b.nBidang || "", cacahTeks(b.individu), cacahTeks(b.organisasi), b.kegiatan ?? "", b.capaian ? t("wp.cap.st." + b.capaian) : ""])];
  });
}
