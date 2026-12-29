/* /banding?tab=dunia10 (P23): sepuluh besar dunia per teknologi (/data/dunia10.json, olahan IRENA) dan praktik yang bisa ditiru
   (/data/teks_dunia10.json: teks id/en + sumber per butir). */
import { muatTeks, tt, num, tgl, tautan as tautanHtml, seksi, tabel, catatan as catatanHtml, sumber as sumberHtml, saatBahasa } from "/info_kerangka.js";
import { bahasaData } from "/i18n.js";
import { esc, nanti, ikon, galatHtml } from "/inti/umum.js";

const TEK = [["surya", "tek-surya"], ["angin", "tek-bayu"], ["air", "tek-hidro"], ["panas", "tek-panas"], ["bio", "tek-bio"], ["simpan", "tek-listrik"]];
const negara = (k) => new Intl.DisplayNames([bahasaData()], { type: "region" }).of(k.toUpperCase());
const gw = (mw) => num(mw / 1000, mw < 10000 ? 2 : 1);
const benderaHtml = (k) => `<span class="jm-bd-n"><img class="jm-bd" src="/img/bendera/${esc(k)}.svg" width="20" height="15" alt="" loading="lazy" data-galat="hapus"><span>${esc(negara(k))}</span></span>`;

export async function pasang(el) {
  let D, P;
  try {
    const ambil = async (f) => { const r = await fetch("/data/" + f); if (!r.ok) throw new Error(f); return r.json(); };
    [D, P] = await Promise.all([ambil("dunia10.json"), ambil("teks_dunia10.json"), muatTeks("dunia10")]);
  } catch { el.innerHTML = galatHtml("layanan", true); return; }
  let k = new URLSearchParams(location.search).get("tek");
  if (!TEK.some((x) => x[0] === k)) k = "surya";

  const isi = () => {
    const w = el.querySelector("#w-isi"), t = D.tek.find((x) => x.k === k), nama = tt(k === "simpan" ? "w.pompa" : "w.t." + k);
    const praktikHtml = () => P.praktik.filter((p) => p.tek === k).map((p) => `<article><h3>${esc(tt(`p.${p.k}.judul`))}</h3><p>${benderaHtml(p.negara)}</p><dl>${["kebijakan", "hasil", "proyeksi", "tiru", "syarat"].filter((f) => f !== "proyeksi" || P.id[`p.${p.k}.proyeksi`]).map((f) => `<dt>${esc(tt("w." + f))}</dt><dd>${esc(tt(`p.${p.k}.${f}`))}</dd>`).join("")}</dl><p class="jm-bantu">${p.sumber.map((s) => tautanHtml(s.sumber_url, s.judul)).join("; ")}. ${esc(tt("w.periksa", { t: tgl(p.diperiksa) }))}</p></article>`).join("");
    w.innerHTML = seksi({ id: "ex-dunia10", ik: "globe", topik: tt("w.topik"), turunan: false, csv: !!t, sub: tt("w.sub"),
      judul: t ? tt("w.judul", { tek: nama, a: negara(t.baris[0][1]), gw: gw(t.baris[0][3]) }) : tt("w.judul_simpan"),
      isi: `${t ? `<div id="w-tabel"></div>${catatanHtml(t.id[3] ? tt("w.id", { r: t.id[0], a: gw(t.id[2]), b: gw(t.id[3]) }) : tt("w.id_nol"))}${catatanHtml(tt("w.n." + k))}${sumberHtml(D.sumber.map((s) => ({ sumber: s.judul, url: s.url, tanggal: s.tanggal })))}` : catatanHtml(tt("w.simpan_kosong"))}<h3>${esc(tt("w.praktik"))}</h3><div class="jl-praktik">${praktikHtml()}</div>${catatanHtml(tt("w.usulan"))}` });
    if (t) tabel(w.querySelector("#w-tabel"), {
      label: tt("w.topik"), per: 10, baris: t.baris,
      kolom: [
        { k: "negara", label: tt("w.negara"), v: (r) => negara(r[1]), f: (r) => benderaHtml(r[1]) },
        { k: "a", label: tt("w.k2015"), num: true, v: (r) => r[2] / 1000, f: (r) => esc(gw(r[2])) },
        { k: "b", label: tt("w.k2025"), num: true, v: (r) => r[3] / 1000, f: (r) => esc(gw(r[3])) },
        { k: "kali", label: tt("w.kali"), num: true, v: (r) => (r[2] ? r[3] / r[2] : null), f: (r) => (r[2] ? esc(tt("w.x", { n: num(r[3] / r[2], 1) })) : "-") },
      ],
    });
  };
  const gambar = () => {
    el.innerHTML = `<div class="jm-tab" role="tablist" aria-label="${esc(tt("w.tek"))}">${TEK.map(([x, ik]) => `<button type="button" role="tab" data-tek="${esc(x)}" aria-selected="${esc(x === k)}">${ikon(ik, 18)}<span>${esc(tt("w.t." + x))}</span></button>`).join("")}</div><div id="w-isi"></div><div id="w-mitra"></div>`;
    isi();
    import("/mitra_negara.js").then((m) => m.pasangMitra(el.querySelector("#w-mitra")));
  };
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tek]"); if (!b) return;
    k = b.dataset.tek;
    for (const x of b.parentElement.children) x.setAttribute("aria-selected", String(x === b));
    const q = new URLSearchParams(location.search); q.set("tek", k); history.replaceState(null, "", location.pathname + "?" + q + location.hash);
    nanti(isi);
  });
  gambar();
  saatBahasa(gambar);
}
