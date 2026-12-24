// Murni (tanpa DOM, diuji di Node): nilai mentah tabel, CSV, kode tautan tampilan, sitasi APA/BibTeX. Dipakai inti/aksi_menu.js.

/** Teks sel terformat -> nilai mentah: angka jadi Number, "-" jadi kosong (bukan 0), selain itu apa adanya. */
export function angkaMentah(teks, bahasa = "id") {
  const s = String(teks ?? "").replace(/\s+/g, " ").trim();
  if (s === "-" || s === "") return "";
  const re = bahasa === "id" ? /^-?(\d{1,3}(\.\d{3})+|[1-9]\d*|0)(,\d+)?$/ : /^-?(\d{1,3}(,\d{3})+|[1-9]\d*|0)(\.\d+)?$/;
  if (!re.test(s) || s.replace(/\D/g, "").length > 15) return s;
  return Number(bahasa === "id" ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""));
}

/** CSV Excel: BOM, pemisah ';', desimal koma untuk bahasa Indonesia, teks berawalan rumus diberi petik. */
export function keCsv(baris, bahasa = "id") {
  const sel = (v) => {
    let s = v == null ? "" : String(v);
    if (typeof v === "number") s = bahasa === "id" ? s.replace(".", ",") : s;
    else if (/^[=+\-@\t\r]/.test(s) && !/^[+-]\d[\d.,]*( ?%| poin)?$/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return "\uFEFF" + baris.map((r) => r.map(sel).join(";")).join("\r\n") + "\r\n";
}

/* Tampilan = { q: {idKontrol: nilai}, u: [[tabel, kolom, arah]], k: {kunciTabel: [kolom tersembunyi]} } */
export const kodeTampilan = (t) => {
  const isi = {};
  for (const k of ["q", "u", "k"]) if (t[k] && Object.keys(t[k]).length) isi[k] = t[k];
  return Object.keys(isi).length ? JSON.stringify(isi) : "";
};
export function bacaTampilan(s) {
  try {
    const t = JSON.parse(s);
    if (!t || typeof t !== "object") return null;
    const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
    return {
      q: Object.fromEntries(Object.entries(obj(t.q)).filter(([, v]) => typeof v === "string")),
      u: (Array.isArray(t.u) ? t.u : []).filter((x) => Array.isArray(x) && Number.isInteger(x[0]) && Number.isInteger(x[1]) && ["ascending", "descending"].includes(x[2])),
      k: Object.fromEntries(Object.entries(obj(t.k)).filter(([, v]) => Array.isArray(v) && v.every(Number.isInteger))),
    };
  } catch { return null; }
}

export const sitasiApa = ({ judul, merek, tahun, url, diakses }, label = "Diakses") =>
  `${merek}. (${tahun || "n.d."}). ${String(judul).replace(/[.\s]+$/, "")} [Data]. ${label} ${diakses}, ${url}`;
export const sitasiBibtex = ({ judul, merek, tahun, url, diakses, sumber }) => {
  const b = (s) => String(s ?? "").replace(/[{}\\]/g, "").replace(/([&%#_$])/g, "\\$1");
  const kunci = "meti" + (tahun || "") + (String(judul).toLowerCase().match(/[a-z]{4,}/)?.[0] ?? "data");
  return `@misc{${kunci},\n  author = {{${b(merek)}}},\n  title = {${b(judul)}},\n${tahun ? `  year = {${tahun}},\n` : ""}  url = {${url}},\n  urldate = {${diakses}}${sumber ? `,\n  note = {${b(sumber)}}` : ""}\n}`;
};
