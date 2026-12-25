// urai_undangan.js: mengusulkan tanggal, jam, tempat, batas jawab, dan perihal dari teks undangan (SURAT-ANGGOTA-UNIT.md §7, butir 7).
// Aturan biasa, tanpa layanan luar, murni. Hasilnya USULAN: orang memeriksa sebelum disimpan.
const BULAN = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];
const POLA_TGL = new RegExp(`\\b(?:(\\d{4})-(\\d{2})-(\\d{2})|(\\d{1,2})\\s*(?:(?:-|s\\.?d\\.?|sampai)\\s*(\\d{1,2})\\s*)?(${BULAN.join("|")})\\s+(\\d{4})|(\\d{1,2})[/](\\d{1,2})[/](\\d{4}))\\b`, "gi");
const iso = (t, b, h) => {
  const s = `${t}-${String(b).padStart(2, "0")}-${String(h).padStart(2, "0")}`;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : null;
};
const tanggalDi = (baris) => [...baris.matchAll(POLA_TGL)].map((m) => {
  if (m[1]) return { mulai: iso(m[1], m[2], m[3]) };
  if (m[6]) { const b = BULAN.indexOf(m[6].toLowerCase()) + 1; return { mulai: iso(m[7], b, m[4]), selesai: m[5] ? iso(m[7], b, m[5]) : null }; }
  return { mulai: iso(m[10], m[9], m[8]) };
}).filter((x) => x.mulai);
const BATAS = /paling lambat|selambat|sebelum tanggal|batas (?:waktu |akhir )?(?:konfirmasi|jawab|pendaftaran|rsvp)|konfirmasi.*(?:sebelum|pada)|rsvp/i;
const nilaiBaris = (teks, label) => teks.match(new RegExp(`^\\s*(?:${label})\\s*:\\s*(.+)$`, "im"))?.[1].trim() ?? null;

export function uraiUndangan(teks) {
  const baris = String(teks ?? "").replace(/\r\n?/g, "\n").split("\n");
  const semua = [], acara = [];
  let batas = null, utama = null;
  for (const b of baris) {
    const t = tanggalDi(b);
    if (!t.length) continue;
    semua.push(...t.map((x) => x.mulai));
    if (BATAS.test(b)) { batas ??= t.at(-1).mulai; continue; }
    if (/^\s*(?:hari\s*(?:\/|,| dan )?\s*)?(?:tanggal|waktu pelaksanaan)\s*:/i.test(b) || /^\s*hari\s*(?:\/[^:]*)?:/i.test(b)) utama ??= t[0];
    else if (!/^\s*[\p{L} .]{3,30},\s*\d{1,2}\s+\p{L}+\s+\d{4}\s*$/u.test(b)) acara.push(t[0]); // baris "Kota, tanggal surat" dilewati
  }
  utama ??= acara[0] ?? null;
  const gabung = baris.join("\n");
  const jam = gabung.match(/(?:pukul|jam|waktu\s*:)\s*(\d{1,2})[.:](\d{2})(?:[^\n]*?\b(WIB|WITA|WIT)\b)?/i);
  const jamSah = jam && Number(jam[1]) < 24 && Number(jam[2]) < 60;
  return {
    perihal: nilaiBaris(gabung, "perihal|hal")?.slice(0, 200) ?? null,
    tanggal: utama?.mulai ?? null,
    selesai: utama?.selesai ?? null,
    jam: jamSah ? `${jam[1].padStart(2, "0")}:${jam[2]}` : null,
    zona: jamSah && jam[3] ? jam[3].toUpperCase() : null,
    tempat: nilaiBaris(gabung, "tempat|lokasi|venue")?.slice(0, 200) ?? null,
    batas_jawab: batas,
    tanggal_lain: [...new Set(semua)].filter((x) => x !== utama?.mulai && x !== batas).slice(0, 10),
  };
}
