/* Tempelan dari Excel, Google Sheets, atau CSV menjadi baris sel. Murni: tanpa DOM, dipakai layar anggota, akun, jabatan, dan isian. */

/** Pemisah ditebak dari baris pertama: tab bila ada, lalu titik koma, lalu koma; tanpa ketiganya tempelan satu kolom, jadi koma di nama bergelar bukan pemisah. Kutip ganda gaya CSV dihormati, jadi sel boleh memuat baris baru. Baris kosong dibuang. */
export function uraiTempelan(teks) {
  const s = String(teks ?? "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const awal = s.split("\n", 1)[0], pemisah = awal.includes("\t") ? "\t" : awal.includes(";") ? ";" : awal.includes(",") ? "," : "\n";
  const baris = [[]];
  let sel = "", kutip = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (kutip) { if (c !== '"') sel += c; else if (s[i + 1] === '"') { sel += '"'; i++; } else kutip = false; }
    else if (c === '"' && sel === "") kutip = true;
    else if (c === pemisah || c === "\n") { baris.at(-1).push(sel.trim()); sel = ""; if (c === "\n") baris.push([]); }
    else sel += c;
  }
  baris.at(-1).push(sel.trim());
  return baris.filter((b) => b.some(Boolean));
}
