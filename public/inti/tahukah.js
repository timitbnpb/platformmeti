/* Kartu "Tahukah Anda" (GM-06, beranda dan 404): satu fakta bersumber dan bertanggal dari /data/ringkasan_eksekutif.json,
   kalimat dari /data/teks_tahukah.json (kamus sendiri, bukan muatTeks, supaya tidak menimpa kamus halaman).
   Data berada di balik login: untuk tamu (404) fetch tidak mengikuti pengalihan dan kartu tetap tersembunyi, tanpa galat. */
const esc = (s) => String(s ?? "").replace(/[\u2013\u2014]/g, "-").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const DESIMAL = { bauran: 1, investasi: 1, modul: 2, emisi: 1 };
const urlSah = (u) => (/^https:\/\//.test(u || "") || /^\/(?![/\\])/.test(u || "") ? u : null);

/** Hanya angka yang punya nilai, sumber berjudul, dan kalimat di kamus. */
export function susunFakta(data, kamus) {
  return (data?.angka || []).filter((a) => Number.isFinite(a?.nilai) && a.sumber?.judul && kamus?.["f." + a.kode])
    .map((a) => ({ kode: a.kode, nilai: a.nilai, desimal: DESIMAL[a.kode] || 0, tahun: a.tahun, satuan: a.satuan, est: !!a.est, ikon: a.ikon, sumber: { judul: a.sumber.judul, url: urlSah(a.sumber.url) } }));
}

/** Kalimat satu fakta di kamus bahasa k; satuan berbahasa Indonesia diterjemahkan lewat kunci "satuan.<satuan>". */
export function kalimatFakta(f, k, cadangan, n) {
  const p = { n, satuan: k["satuan." + f.satuan] || f.satuan, tahun: f.tahun };
  return String(k["f." + f.kode] ?? cadangan["f." + f.kode] ?? "").replace(/\{(\w+)\}/g, (m, x) => p[x] ?? m);
}

const json = async (u) => {
  const r = await fetch(u, { credentials: "same-origin", redirect: "manual" });
  if (!r.ok) throw new Error("data");
  return r.json();
};

/** fmt = modul /i18n.js milik halaman (diserahkan supaya tidak diunduh lagi). Isi wadah (tersembunyi di HTML) dengan kartu; gagal apa pun = wadah tetap tersembunyi. */
export async function pasangTahukah(wadah, fmt) {
  if (!wadah) return;
  let data, kamus;
  try { [data, kamus] = await Promise.all([json("/data/ringkasan_eksekutif.json"), json("/data/teks_tahukah.json")]); } catch (e) { return; }
  const jumlah = susunFakta(data, kamus.id).length;
  if (!jumlah) return;
  let i = Math.floor(Math.random() * jumlah);
  const gambar = () => {
    const k = { ...kamus.id, ...kamus[fmt.bahasaData()], ...kamus[fmt.bahasa?.()] }, f = susunFakta(data, kamus.id)[i];
    const tt = (kunci, p = {}) => String(k[kunci] ?? kamus.id[kunci] ?? "").replace(/\{(\w+)\}/g, (m, n) => p[n] ?? m);
    const n = fmt.angka(f.nilai, { desimal: f.desimal }), u = f.sumber.url;
    const sumberHtml = () => (u ? `<a href="${esc(u)}"${u.startsWith("/") ? "" : ' target="_blank" rel="noopener noreferrer"'}>${esc(f.sumber.judul)}</a>` : esc(f.sumber.judul));
    wadah.innerHTML = `<section class="jm-th" aria-labelledby="jmThJ"><h2 id="jmThJ"><svg class="jm-ik" width="18" height="18" aria-hidden="true" focusable="false"><use href="/img/ikon.svg?v=2#i-info"/></svg><span>${esc(tt("judul"))}</span></h2>
      <div aria-live="polite"><p class="jm-th-f">${esc(kalimatFakta(f, k, kamus.id, n))}${f.est ? ` <span class="jm-pil jm-pil-warn">EST</span>` : ""}</p>
      <p class="jm-th-s">${esc(tt("sumber"))} ${sumberHtml()}. ${esc(tt("diperiksa", { tgl: fmt.tanggal(data.dibangun_pada) }))}</p></div>
      <div class="jm-th-a"><a class="jm-tbl" href="/insight?angka=${encodeURIComponent(f.kode)}#ringkasan">${esc(tt("lihat"))}</a><button type="button" class="jm-tbl" data-th="lagi">${esc(tt("lagi"))}</button></div></section>`;
  };
  gambar();
  wadah.hidden = false;
  wadah.addEventListener("click", (e) => {
    if (!e.target.closest("[data-th=lagi]")) return;
    i = (i + 1) % jumlah;
    gambar();
    wadah.querySelector("[data-th=lagi]").focus();
  });
  document.addEventListener("jm:bahasa", gambar);
}
