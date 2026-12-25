/* /teknologi (P17): patokan dunia lawan Indonesia per teknologi. Data /data/sota_teknologi.json, teks /data/teks_sota.json.
   Jarak dihitung di sini (EST); baris tanpa angka Indonesia tampil "belum ada data" dan tidak digambar. */
import { esc } from "/inti/umum.js";
import { muatData, batangHtml, pasangBar } from "/analisis.js";
import { muatTeks, tt, L, num, tgl, tautan, seksi, catatan, sumber, saatBahasa } from "/info_kerangka.js";

const tautanHtml = (u, teks) => tautan(u, teks), teksHtml = (x) => x;
const sumberDaftarHtml = (x) => sumber(x);
const des = (n) => (Number.isInteger(n) ? 0 : 2);
const angkaHtml = (b, x, src) => (x ? `<b>${esc(num(x.nilai, des(x.nilai)))}${x.atas ? esc(" - " + num(x.atas, des(x.atas))) : ""} ${esc(L(b.satuan))}</b><br><small>${esc(L(x.siapa))}, ${tautanHtml(src[x.s[0]].url, String(x.tahun))}</small>` : esc(tt("so.kosong")));
/** Jarak Indonesia terhadap patokan; null bila salah satu tidak ada. */
export function jarak(b) {
  const w = b.dunia, i = b.indonesia;
  if (!w || !i) return null;
  return b.arah === "tinggi" ? { poin: w.nilai - i.nilai, rasio: null } : { poin: null, rasio: (i.nilai / w.nilai) * 100 };
}
const teksJarak = (b) => {
  const j = jarak(b);
  if (!j) return tt("so.kosong");
  const s = j.rasio == null ? tt("so.poin", { p: num(j.poin) }) : tt(j.rasio >= 100 ? "so.mahal" : "so.murah", { p: num(Math.abs(j.rasio - 100)) });
  return b.dunia.tahun === b.indonesia.tahun ? s : `${s} (${tt("so.beda_tahun")})`;
};

export async function pasang(wadah) {
  if (!document.querySelector('link[href="/info.css"]')) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/info.css" }));
  const [d] = await Promise.all([muatData("sota_teknologi.json"), muatTeks("sota")]);
  const nama = (b) => `${tt("so.t." + b.tek)}: ${L(b.ukuran)}`;
  const gambar = () => {
    const banding = d.baris.filter((b) => jarak(b)?.rasio != null).sort((x, y) => jarak(y).rasio - jarak(x).rasio);
    const pb = jarak(d.baris.find((b) => b.id === "pb-capex"));
    const gambarHtml = batangHtml(banding.map((b) => ({ id: b.id, label: nama(b), teks: num(jarak(b).rasio), bagian: [{ nilai: jarak(b).rasio, kelas: "jm-an-c1" }] })), { ref: 100, label: tt("so.gambar") });
    const kepala = ["so.tek", "so.ukuran", "so.dunia", "so.id", "so.jarak"].map((k) => tt(k));
    const tabel = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak" aria-label="${esc(tt("so.topik"))}"><thead><tr>${kepala.map((k) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody>${d.baris.map((b) => `<tr><td data-label="${esc(kepala[0])}"><b>${esc(tt("so.t." + b.tek))}</b></td><td data-label="${esc(kepala[1])}">${esc(L(b.ukuran))}</td><td data-label="${esc(kepala[2])}"><span>${angkaHtml(b, b.dunia, d.sumber)}</span></td><td data-label="${esc(kepala[3])}"><span>${angkaHtml(b, b.indonesia, d.sumber)}</span></td><td data-label="${esc(kepala[4])}">${esc(teksJarak(b))}</td></tr>`).join("")}</tbody></table></div>`;
    wadah.innerHTML = seksi({ id: "sota", ik: "berlian", topik: tt("so.topik"), judul: tt("so.judul", { k: num(pb.rasio / 100, 1) }), sub: tt("so.sub"), csv: true,
      isi: `<h3 class="jm-bantu">${esc(tt("so.gambar"))}</h3>${teksHtml(gambarHtml)}${teksHtml(tabel)}${catatan(tt("so.cara"))}${sumberDaftarHtml(Object.values(d.sumber).map((s) => ({ sumber: s.judul, url: s.url, tanggal: s.tanggal_periksa })))}` });
    pasangBar(wadah);
    wadah.querySelector(".jm-ex").addEventListener("jm:csv", (e) => {
      const isi = (b, x) => (x ? `${x.nilai}${x.atas ? "-" + x.atas : ""} ${L(b.satuan)} (${x.tahun})` : tt("so.kosong"));
      e.detail.baris = [kepala, ...d.baris.map((b) => [tt("so.t." + b.tek), L(b.ukuran), isi(b, b.dunia), isi(b, b.indonesia), teksJarak(b)])];
    });
  };
  gambar();
  saatBahasa(gambar);
}
