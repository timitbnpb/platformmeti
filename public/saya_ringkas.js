/* /saya: kartu ringkasan perubahan data (B60), deterministik dan tanpa model. Sumber utama /data/perubahan_data.json (B51, beda
   antarpotret); bila belum ada, /data/beranda_rinci.json ("minggu": tujuh hari sampai tanggal potret, bukan sampai hari ini). */
import { t, ada, tanggal, angka, bahasaData } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";

/** Butir bertanggal dalam tujuh hari sampai tanggal potret, terbaru dulu, dan cacah per jenis. Murni. */
export function ringkasMinggu(d) {
  const sampai = String(d?.dibangun_pada || "").slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(sampai)) return null;
  const dari = new Date(Date.parse(sampai) - 6 * 864e5).toISOString().slice(0, 10);
  const butir = (d.minggu || []).filter((x) => x.tanggal >= dari && x.tanggal <= sampai).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const jenis = {};
  for (const x of butir) jenis[x.jenis] = (jenis[x.jenis] || 0) + 1;
  const lama = butir.length ? [] : (d.minggu || []).filter((x) => x.tanggal < dari).sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 3);
  return { dari, sampai, butir, jenis, lama };
}

/** Jumlah baris baru, berubah, hilang dan kumpulan yang berubah (terbanyak dulu). Murni; null bila berkas tak berbentuk. */
export function ringkasPotret(d) {
  if (!Array.isArray(d?.kumpulan) || !d.acuan?.tanggal) return null;
  const n = (k) => (k.baru || 0) + (k.berubah || 0) + (k.hilang || 0), kumpulan = d.kumpulan.filter((k) => n(k) > 0).sort((a, b) => n(b) - n(a));
  const total = (f) => kumpulan.reduce((s, k) => s + (k[f] || 0), 0);
  return { acuan: d.acuan.tanggal, potret: d.dibangun_pada, kumpulan, baru: total("baru"), berubah: total("berubah"), hilang: total("hilang") };
}

const aman = (u) => (typeof u === "string" && /^(\/(?![/\\])\S*|https:\/\/\S+)$/.test(u) ? u : "");
function kartuHtml(r) {
  const cacahHtml = () => Object.entries(r.jenis).map(([k, n]) => `<span class="jm-pil">${esc(t("syr.j." + k, { n: angka(n) }))}</span>`).join("");
  const barisHtml = (x) => { const u = aman(x.tautan); return `<li><span class="sy-tgl">${ikon("kalender", 14)}<time>${esc(tanggal(x.tanggal))}</time></span><span class="sy-baru-tx"><b>${u ? `<a href="${esc(u)}"${u.startsWith("https:") ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(x.judul)}</a>` : esc(x.judul)}</b><span>${esc(x.sumber || "")}</span></span></li>`; };
  return exHtml({ id: "syMinggu", ikon: "linimasa", topik: t("syr.topik"), judulHtml: esc(t("syr.judul", { n: angka(r.butir.length) })), subHtml: esc(t("syr.sub", { dari: tanggal(r.dari), sampai: tanggal(r.sampai) })),
    isiHtml: r.butir.length ? `<p class="sy-ident">${cacahHtml()}</p><ul class="sy-baru">${r.butir.slice(0, 5).map((x) => barisHtml(x)).join("")}</ul>` : `<p>${esc(t("syr.kosong"))}</p>${r.lama.length ? `<ul class="sy-baru">${r.lama.map((x) => barisHtml(x)).join("")}</ul>` : ""}` });
}

function potretHtml(r) {
  const cacahHtml = (x) => esc(t("syr.cacah", { baru: angka(x.baru || 0), berubah: angka(x.berubah || 0), hilang: angka(x.hilang || 0) }));
  const judul = (k) => { const f = "br2.kp." + String(k.berkas).replace(/\.json$/, ""); return ada(f) ? t(f) : k.judul?.[bahasaData()] || k.judul?.id || k.id; };   // sama dengan /baru
  const barisHtml = (k) => `<li><span class="sy-tgl">${ikon("tabel", 14)}</span><span class="sy-baru-tx"><b>${esc(judul(k))}</b><span>${cacahHtml(k)}</span></span></li>`;
  return exHtml({ id: "syMinggu", ikon: "linimasa", topik: t("syr.p.topik"), judulHtml: esc(t("syr.p.judul", { n: angka(r.kumpulan.length) })), subHtml: `${esc(t("syr.p.sub", { acuan: tanggal(r.acuan), potret: tanggal(r.potret) }))} ${cacahHtml(r)}`,
    aksiHtml: `<a class="jm-tbl jm-tbl-kecil" href="/baru">${esc(t("syr.p.semua"))}</a>`, isiHtml: r.kumpulan.length ? `<ul class="sy-baru">${r.kumpulan.slice(0, 5).map((k) => barisHtml(k)).join("")}</ul>` : `<p>${esc(t("syr.p.kosong"))}</p>` });
}

const muat = async (url) => { try { const x = await fetch(url); return x.ok ? await x.json() : null; } catch { return null; } };
export async function pasangRingkasSaya(el) {
  const p = ringkasPotret(await muat("/data/perubahan_data.json"));
  const r = p || ringkasMinggu(await muat("/data/beranda_rinci.json"));
  if (!r) return;
  const gambar = () => { el.innerHTML = p ? potretHtml(p) : kartuHtml(r); };
  document.addEventListener("jm:bahasa", gambar);
  gambar();
}
