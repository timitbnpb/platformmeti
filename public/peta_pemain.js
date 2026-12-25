/* /sektor tab "Peta pemain" (P16): matriks teknologi x peran dari /data/peta_pemain.json (scripts/pipa/peta_pemain.mjs).
   Warna sel = jumlah pihak; klik sel membuka daftar pihak di <dialog>. Teks: /data/teks_peta_pemain.json. */
import { esc, ikon } from "/inti/umum.js";
import { muatData } from "/analisis.js";
import { muatTeks, tt, num, tgl, seksi, catatan, sumber, saatBahasa } from "/info_kerangka.js";
import { t } from "/i18n.js";

const PERAN = ["pengembang", "pembuat", "pemodal", "pembeli", "regulator"];
const sumberDaftarHtml = (x) => sumber(x);
let d, dlg;
const namaTek = (k) => t("an.tek." + k);
const tingkat = (n) => (n >= 30 ? 4 : n >= 10 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0);
const ukuran = (s) => (s.proyek == null ? (s.jumlah ? tt("pp.tanpa_proyek") : tt("pp.kosong")) : tt("pp.ukuran", { p: num(s.proyek), mw: num(s.mw) }));

const selHtml = (b, r) => {
  const s = b.peran[r];
  return `<td data-label="${esc(tt("pp.r." + r))}"><button type="button" class="ar-sel pp-${Number(tingkat(s.jumlah))}" data-sel="${esc(b.tek)}|${esc(r)}" aria-haspopup="dialog"${s.jumlah ? "" : " disabled"}><b>${esc(s.jumlah ? num(s.jumlah) : tt("pp.kosong"))}</b>${s.jumlah ? `<small>${esc(ukuran(s))}</small>` : ""}</button></td>`;
};

function buka(tek, r) {
  const s = d.baris.find((b) => b.tek === tek).peran[r];
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.className = "ar-panel";
    dlg.setAttribute("aria-labelledby", "ppJudul");
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-tutup]")) dlg.close(); });
    document.body.append(dlg);
  }
  const itemHtml = (x) => `<li>${x.id ? `<a href="/o/${encodeURIComponent(x.id)}">${esc(x.nama)}</a>` : esc(x.nama)}${x.n ? ` (${esc(tt("pp.n_proyek", { n: num(x.n) }))})` : ""}</li>`;
  dlg.innerHTML = `<div class="ar-isi"><h3 id="ppJudul">${esc(`${namaTek(tek)}: ${tt("pp.r." + r)}`)}</h3><p>${esc(ukuran(s))}</p><ul>${s.pihak.map((x) => itemHtml(x)).join("")}</ul><p><a href="/proyek?tek=${encodeURIComponent(tek)}">${esc(tt("pp.ke_proyek"))}</a></p><button type="button" class="jm-tbl" data-tutup>${esc(tt("pp.tutup"))}</button></div>`;
  dlg.showModal();
}

export async function pasang(wadah) {
  for (const href of ["/info.css", "/arah.css"]) if (!document.querySelector(`link[href="${href}"]`)) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href }));
  [d] = await Promise.all([muatData("peta_pemain.json"), muatTeks("peta_pemain")]);
  const gambar = () => {
    const kepala = ["pp.tek", ...PERAN.map((r) => "pp.r." + r)];
    const teratas = d.baris.toSorted((a, b) => b.peran.pengembang.jumlah - a.peran.pengembang.jumlah)[0];
    wadah.innerHTML = seksi({ id: "peta-pemain", ik: "topik", topik: tt("pp.topik"), judul: tt("pp.judul", { tek: namaTek(teratas.tek), n: num(teratas.peran.pengembang.jumlah) }), sub: tt("pp.sub"), csv: true,
      isi: `<div class="jm-gulir"><table class="jm-tabel ar-matriks" data-urut="tidak" aria-label="${esc(tt("pp.topik"))}"><thead><tr>${kepala.map((k) => `<th scope="col">${esc(tt(k))}</th>`).join("")}</tr></thead><tbody>${d.baris.map((b) => `<tr><td data-label="${esc(tt("pp.tek"))}"><b>${esc(namaTek(b.tek))}</b><br><small>${esc(tt("pp.ukuran", { p: num(b.proyek), mw: num(b.mw) }))}</small></td>${PERAN.map((r) => selHtml(b, r)).join("")}</tr>`).join("")}</tbody></table></div>${catatan(tt("pp.cara"))}${sumberDaftarHtml([{ sumber: tt("pp.sumber"), url: "/proyek", tanggal: d.dibangun_pada }])}` });
    wadah.querySelector(".jm-ex").addEventListener("jm:csv", (e) => {
      e.detail.baris = [[tt("pp.tek"), ...PERAN.flatMap((r) => [tt("pp.r." + r), `${tt("pp.r." + r)}: ${tt("pp.csv_proyek")}`, `${tt("pp.r." + r)}: MW`])],
        ...d.baris.map((b) => [namaTek(b.tek), ...PERAN.flatMap((r) => [b.peran[r].jumlah, b.peran[r].proyek ?? tt("pp.kosong"), b.peran[r].mw ?? tt("pp.kosong")])])];
    });
  };
  wadah.addEventListener("click", (e) => { const s = e.target.closest("[data-sel]"); if (s) buka(...s.dataset.sel.split("|")); });
  gambar();
  saatBahasa(gambar);
}
