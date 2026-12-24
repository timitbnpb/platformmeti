// Gerbang statis (RATCHET): template literal berbentuk HTML di public/**/*.js (kecuali vendor) tidak boleh menyisipkan
// `${ekspresi}` mentah. Aman: esc(...), t(...) (kamus statis; param t() TIDAK di-escape, lihat public/i18n.js),
// *Html(...), angka/tanggal/ikon/Number/Math, literal, .length, .toFixed(); cabang ternary, &&, ||, + dan .map(cb).join() dinilai per cabang.
// Pelanggaran lama dicatat di tests/fixture/innerhtml-sisa.json (kunci berkas -> jumlah pelanggaran; menukar satu pelanggaran dengan lainnya di berkas yang sama tidak terdeteksi). Hanya boleh MENYUSUT.
// Tulis ulang daftar (hanya saat menyusut): INNERHTML_TULIS=1 node --test tests/gerbang-innerhtml.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SISA_BERKAS = path.join(R, 'tests/fixture/innerhtml-sisa.json');
const AMAN_PANGGIL = /^(esc|t|angka|tanggal|ikon|Number|Math\.\w+|encodeURIComponent|parseInt|parseFloat|bulat|\w*Html|\w*HTML)$/;

function* berkasJs(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    // xlsx.js menyusun XML (bukan HTML) dan meng-escape lewat x(); isinya diuji tests/xlsx.test.mjs.
    if (e.isDirectory()) { if (e.name !== 'vendor') yield* berkasJs(p); } else if (e.name.endsWith('.js') && !p.endsWith(path.join('inti', 'xlsx.js'))) yield p;
  }
}

// Pemindai: semua template literal (termasuk bersarang) {quasi, exprs:[teks bersih], baris}.
export function pindai(src) {
  const hasil = [];
  const baris = (i) => src.slice(0, i).split('\n').length;
  // Kode sampai `}` penutup (bila dalam ${ }); string/template/regex/komentar diganti "" pada teks bersih.
  function kode(i, dalam) {
    let bersih = '', depth = 0;
    while (i < src.length) {
      const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && d === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
      if (c === '"' || c === "'") { i++; while (src[i] !== c) i += src[i] === '\\' ? 2 : 1; i++; bersih += '""'; continue; }
      // Template bersarang dicatat nomornya: aturan field teks menelusurinya; ratchet menganggapnya aman seperti "".
      if (c === '`') { const r = templ(i); i = r.akhir; bersih += '"\x01' + r.no + '"'; continue; }
      if (c === '/' && /(^|[(,=:[!&|?{};<>+\-*%~^]|\breturn|\btypeof)$/.test(bersih.trimEnd())) { // literal regex
        i++; let kls = false;
        while (i < src.length && (kls || src[i] !== '/')) { if (src[i] === '\\') i++; else if (src[i] === '[') kls = true; else if (src[i] === ']') kls = false; i++; }
        i++; while (/[a-z]/.test(src[i] ?? '')) i++; bersih += '""'; continue;
      }
      if (c === '{') depth++;
      if (c === '}') { if (dalam && depth === 0) return { akhir: i + 1, bersih }; depth--; }
      bersih += c; i++;
    }
    return { akhir: i, bersih };
  }
  function templ(i) {
    const mulai = i; i++; let quasi = ''; const exprs = [];
    while (src[i] !== '`') {
      if (i >= src.length) throw new Error('template tak tertutup, baris ' + baris(mulai));
      if (src[i] === '\\') { quasi += src.slice(i, i + 2); i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') { const r = kode(i + 2, true); exprs.push(r.bersih.trim()); i = r.akhir; quasi += '\u0000'; continue; }
      quasi += src[i++];
    }
    hasil.push({ quasi, exprs, baris: baris(mulai) });
    return { akhir: i + 1, no: hasil.length - 1 };
  }
  kode(0, false);
  return hasil;
}

// Pisahkan pada operator tingkat atas (kedalaman kurung 0).
function pisah(s, op) {
  const out = []; let dp = 0, awal = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if ('([{'.includes(c)) dp++;
    else if (')]}'.includes(c)) dp--;
    else if (dp === 0 && s.startsWith(op, i)) {
      if (op === '?' && (s[i + 1] === '?' || s[i + 1] === '.' || s[i - 1] === '?')) continue;
      if (op === '+' && (s[i + 1] === '+' || s[i - 1] === '+')) continue;
      if (op === ':' && false) continue;
      out.push(s.slice(awal, i)); i += op.length - 1; awal = i + 1;
    }
  }
  out.push(s.slice(awal)); return out;
}
function balans(s, i) { let dp = 0; for (let k = i; k < s.length; k++) { if (s[k] === '(') dp++; else if (s[k] === ')' && --dp === 0) return k; } return -1; }

export function aman(e) {
  e = e.trim();
  while (e.startsWith('(') && balans(e, 0) === e.length - 1) e = e.slice(1, -1).trim();
  if (e === '' || /^(""|"\x01\d+"|[\d.]+|true|false|null|undefined)$/.test(e)) return true;
  const sam = pisah(e, '?');                       // cond ? a : b
  if (sam.length > 1) { const [a, ...b] = pisah(sam.slice(1).join('?'), ':'); return aman(a) && aman(b.join(':')); }
  for (const op of ['||', '??']) { const p = pisah(e, op); if (p.length > 1) return p.every(aman); }
  const dan = pisah(e, '&&'); if (dan.length > 1) return aman(dan[dan.length - 1]);
  const tam = pisah(e, '+'); if (tam.length > 1) return tam.every(aman);
  if (/\.length$/.test(e) || /^[\w.]+\.toFixed\(.*\)$/.test(e)) return true;
  let m = /^([\w.]+)\(/.exec(e);                    // satu pemanggilan utuh
  if (m && balans(e, m[0].length - 1) === e.length - 1) {
    if (m[1] === 't') {   // t() TIDAK meng-escape param: tiap nilai param wajib aman
      const arg = pisah(e.slice(2, -1), ',')[0].length + 3, ob = e.slice(arg, -1).trim();
      if (!ob.startsWith('{')) return true;
      return pisah(ob.slice(1, ob.lastIndexOf('}')), ',').every((kv) => { const k = kv.indexOf(':'); return k < 0 || aman(kv.slice(k + 1)); });
    }
    if (AMAN_PANGGIL.test(m[1])) return true;
    // penyebaran taint: pembantu lokal yang HANYA menerima argumen aman dianggap aman (pembantu tak bisa menambah data luar)
    return pisah(e.slice(m[0].length, -1), ',').every(aman);
  }
  if (/^[A-Z][A-Z0-9_]*(\[.*\])?$/.test(e)) return true;   // konstanta HURUF BESAR
  m = /^(.*?)\.map\(/.exec(e);                       // x.map(cb).join(...)
  if (m) {
    const a = m[0].length - 1, b = balans(e, a);
    if (b > 0 && /^\.join\(.*\)$/.test(e.slice(b + 1).trim())) {
      const cb = e.slice(a + 1, b), k = cb.indexOf('=>');
      return k >= 0 && (cb.slice(k + 2).trim().startsWith('{') || aman(cb.slice(k + 2)));
    }
  }
  return false;
}

export function pelanggaran(src) {
  const hasil = [];
  for (const tp of pindai(src)) {
    if (!/<[a-zA-Z/!]/.test(tp.quasi) || !tp.exprs.length) continue;
    for (const e of tp.exprs) if (!aman(e)) hasil.push({ baris: tp.baris, ekspresi: e.replace(/\s+/g, ' ').slice(0, 80) });
  }
  return hasil;
}

export function semua() {
  const kunci = {}, contoh = [];
  let n = 0;
  for (const p of berkasJs(path.join(R, 'public'))) {
    n++;
    const rel = path.relative(R, p);
    let pel;
    try { pel = pelanggaran(fs.readFileSync(p, 'utf8')); } catch (e) { throw new Error('pemindai gagal di ' + rel + ': ' + e.message); }
    for (const v of pel) { const k = rel; kunci[k] = (kunci[k] ?? 0) + 1; contoh.push(`${rel}:${v.baris} ${v.ekspresi}`); }
  }
  return { kunci, contoh, n };
}

test('pemindai: mengenali yang aman dan yang mentah (fixture jahat inline)', () => {
  const jahat = 'el.innerHTML = `<p>${d.nama}</p>${esc(d.x)}`; const k = `<i>${items.map(u => `<b>${u.a}</b>`).join("")}</i>`;';
  assert.deepEqual(pelanggaran(jahat).map((v) => v.ekspresi).sort(), ['d.nama', 'u.a']);
  assert.equal(pelanggaran('x.innerHTML = `<p>${t("k", { s: s.nama })}</p>`;').length, 1, 'param t() tidak di-escape');
  assert.equal(pelanggaran('x.innerHTML = `<p>${t("k", { s: esc(s.nama) })}</p>`;').length, 0);
  const bersih = 'a.innerHTML = `<p>${esc(d.nama)}${t("k")}${x ? `<b>${esc(1)}</b>` : ""}${d.ok && barHtml(d)}${items.map(u => `<b>${esc(u)}</b>`).join("")}${n.length}</p>`;';
  assert.deepEqual(pelanggaran(bersih), []);
});

test('ratchet innerHTML: tidak ada pelanggaran baru, daftar sisa hanya menyusut', () => {
  const { kunci, n } = semua();
  assert.ok(n >= 100, 'pemindai hanya membaca ' + n + ' berkas js');
  if (process.env.INNERHTML_TULIS) { fs.writeFileSync(SISA_BERKAS, JSON.stringify(Object.fromEntries(Object.entries(kunci).sort()), null, 1) + '\n'); return; }
  const sisa = JSON.parse(fs.readFileSync(SISA_BERKAS, 'utf8'));
  const baru = Object.keys(kunci).filter((k) => kunci[k] > (sisa[k] ?? 0));
  assert.deepEqual(baru, [], 'sisipan ${} mentah BARU ke HTML: bungkus dengan esc(...)');
  const susut = Object.keys(sisa).filter((k) => (kunci[k] ?? 0) < sisa[k]);
  assert.deepEqual(susut, [], 'sudah dibersihkan: perbarui tests/fixture/innerhtml-sisa.json (INNERHTML_TULIS=1)');
});

// Aturan tanpa ratchet (24 Des 2026): field teks isian orang (x.nama, x.judul, ...) tidak boleh masuk template HTML tanpa esc(),
// termasuk lewat template bersarang tanpa tag, ternary, ||, && dan +. Argumen pemanggilan tidak ditelusuri (pembantu meng-escape).
const FIELD_TEKS = /^[\w$]+(\??\.[\w$]+|\[[\w$]+\])*\??\.(nama|judul|uraian|pesan|deskripsi|ringkas|ringkasan|keterangan|catatan|alasan|alamat|instansi|jabatan|surel|bio|penerbit)$/;
const RE_HTML = /<[a-zA-Z/!]/;
// Nilai dari konstanta di kode (bukan isian orang): GRUP di terhubung.js, SOSMED di sosmed.js.
const DARI_KODE = new Set(['public/direktori/terhubung.js g.judul', 'public/inti/sosmed.js s.nama']);
export function fieldMentah(src) {
  const T = pindai(src), hasil = [];
  const daun = (e, baris) => {
    e = e.trim();
    while (e.startsWith('(') && balans(e, 0) === e.length - 1) e = e.slice(1, -1).trim();
    const tanya = pisah(e, '?');
    if (tanya.length > 1) return pisah(tanya.slice(1).join('?'), ':').forEach((x) => daun(x, baris));
    for (const op of ['||', '??', '+']) { const p = pisah(e, op); if (p.length > 1) return p.forEach((x) => daun(x, baris)); }
    const dan = pisah(e, '&&'); if (dan.length > 1) return daun(dan[dan.length - 1], baris);
    const sarang = /^"\x01(\d+)"$/.exec(e);
    if (sarang) { const t = T[sarang[1]]; if (!RE_HTML.test(t.quasi)) t.exprs.forEach((x) => daun(x, t.baris)); return; }
    if (FIELD_TEKS.test(e) && !/^[A-Z][A-Z0-9_]*\./.test(e)) hasil.push(`${baris} ${e}`);
  };
  for (const t of T) if (RE_HTML.test(t.quasi)) t.exprs.forEach((e) => daun(e, t.baris));
  return hasil;
}

test('field teks: tidak ada yang masuk template HTML tanpa esc()', () => {
  assert.deepEqual(fieldMentah('a.innerHTML = `<p>${d.nama}${x ? `${r.judul} (${n})` : ""}${d?.uraian || "-"}</p>`;').length, 3);
  assert.deepEqual(fieldMentah('a.innerHTML = `<p>${esc(d.nama)}${pil(`${r.judul}`)}${x ? `${esc(r.judul)}` : ""}</p>`; const k = `${d.nama}`;'), []);
  const temuan = [];
  for (const p of berkasJs(path.join(R, 'public'))) for (const v of fieldMentah(fs.readFileSync(p, 'utf8'))) {
    const [baris, e] = v.split(' '), rel = path.relative(R, p);
    if (!DARI_KODE.has(`${rel} ${e}`)) temuan.push(`${rel}:${baris} ${e}`);
  }
  assert.deepEqual(temuan, [], 'bungkus dengan esc(...)');
});
