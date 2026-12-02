// Tautan bagikan murni (tanpa DOM, bisa diuji di Node). Dipakai bagikanHtml di komponen.js.
export const urlMutlak = (u) => (/^https?:\/\//i.test(u) ? u : (typeof location !== "undefined" ? location.origin : "") + u);
export const tautanBagi = (url, judul) => {
  const u = encodeURIComponent(url), j = encodeURIComponent(judul);
  return {
    fb: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    x: `https://twitter.com/intent/tweet?url=${u}&text=${j}`,
    wa: `https://wa.me/?text=${encodeURIComponent(judul + " " + url)}`,
    tg: `https://t.me/share/url?url=${u}&text=${j}`,
    surel: `mailto:?subject=${j}&body=${u}`,
    li: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
  };
};

/** Sitasi murni untuk tombol "Kutip": bagian kosong dilewati, titik ganda dan awalan "Sumber:" rangkap dibuang.
    label = { sumber, per, diakses } sudah diterjemahkan pemanggil. */
export function sitasiTeks({ judul = "", sumber = "", per = "", merek = "", url = "", diakses = "" }, label = { sumber: "Sumber", per: "Data per", diakses: "Diakses" }) {
  const rapi = (x) => String(x ?? "").replace(/\s+/g, " ").trim().replace(/[.\s|]+$/, "");
  const s = rapi(sumber).replace(/^(sumber|source|来源)\s*[::]\s*/i, "");
  return [rapi(judul), s && `${label.sumber}: ${s}`, rapi(per) && `${label.per} ${rapi(per)}`, [rapi(merek), rapi(url)].filter(Boolean).join(", "), rapi(diakses) && `${label.diakses} ${rapi(diakses)}`].filter(Boolean).join(". ") + ".";
}
