/* Rumus tabel admin (murni, tanpa DOM): cari tahan salah ketik, saringan pil, saran, urut, alamat, CSV.
   Keadaan: { q, pil: [[kolom, nilai]], urut: { k, arah } | null, hal }. Pil satu kolom = ATAU, antar kolom = DAN. */

export const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Jarak sunting (tukar huruf bersebelahan = 1).
function jarak(a, b) {
  let dua = [], satu = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const kini = [i];
    for (let j = 1; j <= b.length; j++) {
      kini[j] = Math.min(satu[j] + 1, kini[j - 1] + 1, satu[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) kini[j] = Math.min(kini[j], dua[j - 2] + 1);
    }
    dua = satu; satu = kini;
  }
  return satu[b.length];
}
// Salah ketik kecil: kata >= 4 huruf boleh meleset 1, >= 8 boleh 2, dibandingkan dengan awalan tiap kata. Kata berangka harus tepat.
function cocokKata(teks, kata) {
  if (teks.includes(kata)) return true;
  const n = kata.length;
  if (n < 4 || /\d/.test(kata)) return false;
  const maks = n >= 8 ? 2 : 1;
  return teks.split(/[^a-z0-9]+/).some((w) => {
    if (w.length < n - maks) return false;
    for (let l = n - maks; l <= n + maks; l++) if (jarak(kata, w.slice(0, l)) <= maks) return true;
    return false;
  });
}
export const cocok = (teks, q) => { const t = norm(teks); return norm(q).split(/\s+/).filter(Boolean).every((k) => cocokKata(t, k)); };

export const mentah = (kol, r) => { const v = kol.nilai ? kol.nilai(r) : r[kol.k]; return v == null || v === "" ? null : v; };
export const nilaiFaset = (kol, r) => [].concat((kol.faset ? kol.faset(r) : mentah(kol, r)) ?? []).filter((v) => v !== "" && v != null).map(String);
export const labelNilai = (kol, v) => String(kol.label ? kol.label(v) : v);
export const teksSel = (kol, r) => String((kol.teks ? kol.teks(r) : kol.saring ? nilaiFaset(kol, r).map((v) => labelNilai(kol, v)).join(", ") : mentah(kol, r)) ?? "");

export function saringBaris(baris, kolom, { q = "", pil = [] }, kecuali = null) {
  const per = new Map();
  for (const [k, v] of pil) if (k !== kecuali) per.set(k, [...(per.get(k) || []), v]);
  const syarat = [...per].map(([k, vs]) => [kolom.find((c) => c.k === k), vs]).filter(([c]) => c);
  const dicari = kolom.filter((c) => c.cari !== false);
  return baris.filter((r) => syarat.every(([c, vs]) => nilaiFaset(c, r).some((v) => vs.includes(v))) && (!q || cocok(dicari.map((c) => teksSel(c, r)).join(" "), q)));
}
/* semua nilai kolom (urut label) berikut jumlahnya di bawah cari dan saringan kolom LAIN */
export function faset(baris, kol, kolom, st) {
  const n = new Map();
  for (const r of baris) for (const v of nilaiFaset(kol, r)) n.set(v, 0);
  for (const r of saringBaris(baris, kolom, st, kol.k)) for (const v of new Set(nilaiFaset(kol, r))) n.set(v, n.get(v) + 1);
  return [...n].sort((a, z) => labelNilai(kol, a[0]).localeCompare(labelNilai(kol, z[0]), "id", { numeric: true }));
}
/* saran "Kolom: Nilai (n)" untuk teks yang sedang diketik */
export function saranNilai(baris, kolom, st, ketik, maks = 8) {
  if (!norm(ketik).trim()) return [];
  const hasil = [];
  for (const c of kolom) {
    if (!c.saring) continue;
    for (const [v, n] of faset(baris, c, kolom, { ...st, q: "" })) {
      if (!n || st.pil.some(([k, x]) => k === c.k && x === v) || !cocok(`${c.judul} ${labelNilai(c, v)}`, ketik)) continue;
      hasil.push({ k: c.k, v, judul: c.judul, label: labelNilai(c, v), n });
      if (hasil.length >= maks) return hasil;
    }
  }
  return hasil;
}

export function urutkan(baris, kol, arah) {
  if (!kol) return baris;
  return baris.toSorted((a, z) => {
    const x = mentah(kol, a), y = mentah(kol, z);
    if (x === null || y === null) return (x === null) - (y === null); // kosong selalu di bawah
    return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "id", { numeric: true })) * arah;
  });
}
/* naik -> turun -> lepas */
export const putarUrut = (u, k) => (u?.k !== k ? { k, arah: 1 } : u.arah > 0 ? { k, arah: -1 } : null);

const teksPil = (pil) => pil.map(([k, v]) => `${k}:${v}`);
const teksUrut = (u) => (u ? (u.arah > 0 ? "" : "-") + u.k : "");
export function bacaUrl(search, bawaan) {
  const p = new URLSearchParams(search), u = p.get("u");
  return {
    q: p.get("q") || "",
    pil: p.has("f") ? p.getAll("f").filter((x) => x.includes(":")).map((x) => [x.slice(0, x.indexOf(":")), x.slice(x.indexOf(":") + 1)]) : bawaan.pil.map((x) => [...x]),
    urut: u === null ? bawaan.urut : u ? { k: u.replace(/^-/, ""), arah: u.startsWith("-") ? -1 : 1 } : null,
    hal: Math.max(1, parseInt(p.get("h"), 10) || 1),
  };
}
/* parameter lain (tab, dst.) dipertahankan; nilai bawaan tidak ditulis; "f=" dan "u=" kosong = bawaan sengaja dilepas */
export function tulisUrl(search, st, bawaan) {
  const p = new URLSearchParams(search);
  for (const k of ["q", "f", "u", "h"]) p.delete(k);
  if (st.q) p.set("q", st.q);
  const pil = teksPil(st.pil);
  if (pil.join("\n") !== teksPil(bawaan.pil).join("\n")) { if (pil.length) for (const x of pil) p.append("f", x); else p.set("f", ""); }
  if (teksUrut(st.urut) !== teksUrut(bawaan.urut)) p.set("u", teksUrut(st.urut));
  if (st.hal > 1) p.set("h", String(st.hal));
  const s = p.toString();
  return s ? "?" + s : "";
}

/* awalan = + - @ (juga tab/CR) dinetralkan agar tidak dijalankan spreadsheet */
export const csvSel = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
export const csvIsi = (kepala, baris) => [kepala, ...baris].map((r) => r.map(csvSel).join(",")).join("\r\n");
