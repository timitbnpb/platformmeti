/* /investasi#pembiayaan (GM-11): daftar komitmen per pemberi dan matriks instrumen x teknologi dari /data/pendanaan.json.
   Peringkat pemberi sudah ada di keuangan_hijau.js, tidak diulang. Rumus murni di bagian atas; impor layar dimuat di mulai() agar berkas bisa diuji di Node. */
export const INSTRUMEN = ["hibah", "pinjaman lunak", "blended", "JETP", "obligasi hijau", "kredit karbon", "insentif fiskal", "dana riset"];
export const TEK = ["surya", "hidro", "bayu", "panas-bumi", "bioenergi", "biomassa-sampah", "jaringan", "elektrifikasi", "efisiensi"];
const BATAL = ["batal", "ditarik"];
const BELUM = [...BATAL, "persiapan"];
export const slugIn = (j) => j.toLowerCase().replace(/ /g, "-");

/** Porsi energi terpakai (0-100) bila nilai dijumlahkan lebih kecil daripada nilai aktivitas; null = dihitung penuh atau tak bernilai. */
export const porsiEnergi = (b) => (b.nilai_usd != null && b.nilai_aktivitas_usd > b.nilai_usd ? (b.nilai_usd / b.nilai_aktivitas_usd) * 100 : null);

/** Aktivitas (bukan skema) per pemberi, urut nilai. total memakai aturan yang sama dengan peringkat (semua nilai_usd); belum = bagian batal/ditarik/persiapan. */
export function perPemberi(daftar) {
  const m = new Map();
  for (const b of daftar) {
    if (b.jenis_entri !== "proyek" || !b.pemberi) continue;
    const x = m.get(b.pemberi) || m.set(b.pemberi, { pemberi: b.pemberi, total: 0, belum: 0, n: 0, baris: [] }).get(b.pemberi);
    x.baris.push(b);
    if (b.nilai_usd == null) continue;
    x.total += b.nilai_usd; x.n++;
    if (BELUM.includes(b.status)) x.belum += b.nilai_usd;
  }
  return [...m.values()].sort((a, z) => z.total - a.total || a.pemberi.localeCompare(z.pemberi, "id"));
}

/** sel: "instrumen|tek" -> entri. Hanya entri yang menyebut instrumen dan teknologi, tidak batal/ditarik. */
export function matriks(daftar) {
  const sel = new Map(); let n = 0;
  for (const b of daftar) {
    const tek = (b.sektor || []).filter((s) => TEK.includes(s));
    if (!INSTRUMEN.includes(b.jenis) || !tek.length || BATAL.includes(b.status)) continue;
    n++;
    for (const k of tek) { const kunci = b.jenis + "|" + k; (sel.get(kunci) || sel.set(kunci, []).get(kunci)).push(b); }
  }
  return { sel, n, total: daftar.length, baris: INSTRUMEN.filter((j) => TEK.some((k) => sel.has(j + "|" + k))), kolom: TEK.filter((k) => INSTRUMEN.some((j) => sel.has(j + "|" + k))) };
}

const tahunSah = (t) => Number.isInteger(t) && t >= 1970 && t <= 2100;
const deret = (m, kosong) => (m.size ? Array.from({ length: Math.max(...m.keys()) - Math.min(...m.keys()) + 1 }, (_, i) => Math.min(...m.keys()) + i).map((tahun) => m.get(tahun) || { tahun, ...kosong() }) : []);

/** Komitmen per tahun (USD) untuk baris pendanaan.json: batal/ditarik/persiapan di `belum`; tanpa nilai dan tahun tak sah dihitung terpisah. */
export function perTahun(baris) {
  const m = new Map(); let tanpaNilai = 0, luarTahun = 0;
  for (const b of baris) {
    if (!Number.isFinite(b.nilai_usd)) { tanpaNilai++; continue; }
    if (!tahunSah(b.tahun)) { luarTahun++; continue; }
    const x = m.get(b.tahun) || m.set(b.tahun, { tahun: b.tahun, ok: 0, belum: 0 }).get(b.tahun);
    x[BELUM.includes(b.status) ? "belum" : "ok"] += b.nilai_usd;
  }
  return { tahun: deret(m, () => ({ ok: 0, belum: 0 })), tanpaNilai, luarTahun };
}

export const DAC = ["232", "231", "236", "230", "lain"];
/** Komitmen internasional per tahun x kode DAC pertama (tiap kegiatan sekali). Nilai diambil dari pendanaan.json: sudah dikali porsi energi,
    fasilitas multinegara kosong. intl = baris pendanaan_internasional.json. */
export function dacPerTahun(intl, pendanaan, dari = 2010) {
  const per = new Map(pendanaan.map((b) => [b.id, b])), m = new Map(), lewat = { tanpaTahun: 0, lama: 0, tanpaNilai: 0, belum: 0 };
  let n = 0;
  for (const a of intl) {
    const b = per.get(a.id);
    if (!tahunSah(a.tahun)) lewat.tanpaTahun++;
    else if (a.tahun < dari) lewat.lama++;
    else if (!Number.isFinite(b?.nilai_usd)) lewat.tanpaNilai++;
    else if (BELUM.includes(b.status)) lewat.belum++;
    else {
      const k = DAC.includes(a.sektor_dac?.[0]) ? a.sektor_dac[0] : "lain";
      const x = m.get(a.tahun) || m.set(a.tahun, { tahun: a.tahun, nilai: {} }).get(a.tahun);
      x.nilai[k] = (x.nilai[k] || 0) + b.nilai_usd; n++;
    }
  }
  return { tahun: deret(m, () => ({ nilai: {} })), n, total: intl.length, ...lewat };
}

/** Pinjaman Tiongkok (AidData) per periode `lebar` tahun x fosil/ebt/tak tentu (USD juta). Satu sumber saja, tidak dijumlah lintas sumber:
    BU CGEF memuat pinjaman yang sama dengan AidData, PPI mencatat investasi total proyek (termasuk porsi domestik). */
export const SUMBER_LUAR = "aiddata";
export function periodeLuar(semuaBaris, lebar = 5) {
  const baris = semuaBaris.filter((b) => b.sumber_data === SUMBER_LUAR);
  const m = new Map(), total = { fosil: 0, ebt: 0, tak: 0 }; let n = 0, tanpaNilai = 0, luarTahun = 0;
  for (const b of baris) {
    if (!Number.isFinite(b.nilai_usd_juta)) { tanpaNilai++; continue; }
    if (!tahunSah(b.tahun)) { luarTahun++; continue; }
    const a = Math.floor(b.tahun / lebar) * lebar, k = b.ebt === true ? "ebt" : b.ebt === false ? "fosil" : "tak";
    const x = m.get(a) || m.set(a, { a, b: a + lebar - 1, nilai: { fosil: 0, ebt: 0, tak: 0 } }).get(a);
    x.nilai[k] += b.nilai_usd_juta; total[k] += b.nilai_usd_juta; n++;
  }
  return { periode: [...m.values()].sort((x, y) => x.a - y.a), total, n, semua: baris.length, tanpaNilai, luarTahun };
}

/** Penerbitan hijau ber-kupon urut tahun; yang tanpa kupon dikembalikan terpisah. */
export function kuponBaris(baris) {
  const ada = (r) => Number.isFinite(r.kupon_persen);
  return { ber: baris.filter(ada).sort((a, z) => a.tahun - z.tahun || a.instrumen.localeCompare(z.instrumen, "id")), tanpa: baris.filter((r) => !ada(r)) };
}

export const stKunci = (s) => "st." + String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-");

/* ---------- layar ---------- */
let siap;
/** Dipanggil tiap tab Pembiayaan dibuka; memuat sekali. */
export function mulai() { return (siap ??= pasang().catch((e) => { siap = null; throw e; })); }

async function pasang() {
  const [{ esc, nanti, hantuHtml }, { pilihHtml }, { muatData, tampilGalat }, K, { kolomSvg, legendaHtml }] = await Promise.all([import("/inti/umum.js"), import("/inti/komponen.js"), import("/analisis.js"), import("/info_kerangka.js"), import("/info_hijau.js")]);
  const { tt, num, tgl, tautan: tautanHtml, seksi, catatan, sumber, tabel, saatBahasa } = K;
  const catatanHtml = catatan, sumberHtml = sumber;
  const akar = document.getElementById("invPemberi");
  akar.innerHTML = hantuHtml(3);
  let d, intl = null;
  try { [d, , intl] = await Promise.all([muatData("pendanaan.json"), K.muatTeks("investasi"), muatData("pendanaan_internasional.json").catch(() => null)]); } catch (e) { tampilGalat(akar, () => { siap = null; mulai(); }); return; }
  let pilihan = "", sel = "";
  const $ = (id) => document.getElementById(id);
  const usd = (v) => tt("km.usd_juta", { n: num(v / 1e6, 1) });
  const namaIn = (j) => (j ? tt("in." + slugIn(j)) : tt("km.tak_lapor"));

  const statusTeks = (s) => (!s ? tt("km.tak_lapor") : tt(stKunci(s)) === stKunci(s) ? s : tt(stKunci(s)));
  const KLS_DAC = { 232: "ih-ebt", 231: "ih-s2", 236: "ih-lain", 230: "ih-s6", lain: "ih-netral" };

  function grafikDac() {
    const el = $("kmDac"); if (!el || !intl) return;
    const r = dacPerTahun(intl.baris, d.pendanaan), ada = DAC.filter((k) => r.tahun.some((x) => x.nilai[k])), puncak = r.tahun.reduce((a, x) => { const v = ada.reduce((s, k) => s + (x.nilai[k] || 0), 0); return v > a.v ? { v, tahun: x.tahun } : a; }, { v: 0 });
    if (!puncak.v) return;
    el.innerHTML = `<h3 class="iv-sub">${esc(tt("dac.judul", { t: puncak.tahun, v: num(puncak.v / 1e6, 0) }))} <span class="jm-pil jm-pil-warn">${esc(tt("km.est"))}</span></h3>${legendaHtml(ada.map((k) => ({ kelas: KLS_DAC[k], label: tt("dac." + k) })))}<div id="kmDacG" class="ih-bagan"></div>${catatanHtml(tt("dac.cakupan", { n: num(r.n), m: num(r.total), th: num(r.tanpaTahun), lama: num(r.lama), nilai: num(r.tanpaNilai), belum: num(r.belum) }))}${sumberHtml([{ sumber: tt("dac.sumber"), url: intl.sumber[0]?.url, tanggal: intl.dibangun_pada }])}`;
    $("kmDacG").innerHTML = kolomSvg({ el: $("kmDacG"), satuan: tt("km.satuan"), label: tt("dac.label"), seri: ada.map((k) => ({ k, kelas: KLS_DAC[k] })),
      kategori: r.tahun.map((x) => ({ label: String(x.tahun), nilai: Object.fromEntries(ada.map((k) => [k, (x.nilai[k] || 0) / 1e6])), tip: `${x.tahun}: ${ada.filter((k) => x.nilai[k]).map((k) => `${tt("dac." + k)} ${usd(x.nilai[k])}`).join(", ") || "-"}` })) });
  }

  function grafikPemberi(x) {
    const el = $("kmGrafik"), r = perTahun(x.baris), sisa = tt("km.luar", { n: num(r.tanpaNilai), th: num(r.luarTahun) });
    if (!r.tahun.length) { el.innerHTML = catatanHtml(sisa); return; }
    const puncak = r.tahun.reduce((a, y) => (y.ok + y.belum > a.ok + a.belum ? y : a));
    el.innerHTML = `<h3 class="iv-sub">${esc(tt("km.tahun_judul", { t: puncak.tahun, v: num((puncak.ok + puncak.belum) / 1e6, 1) }))}</h3>${legendaHtml([{ kelas: "ih-ebt", label: tt("km.seri_ok") }, { kelas: "ih-netral", label: tt("km.seri_belum") }])}<div class="ih-bagan" id="kmGrafikG"></div>${catatanHtml(sisa)}`;
    $("kmGrafikG").innerHTML = kolomSvg({ el: $("kmGrafikG"), satuan: tt("km.satuan"), label: x.pemberi, seri: [{ k: "ok", kelas: "ih-ebt" }, { k: "belum", kelas: "ih-netral" }],
      kategori: r.tahun.map((y) => {
        const rinci = [usd(y.ok)];
        if (y.belum) rinci.push(`${tt("km.seri_belum")} ${usd(y.belum)}`);
        return { label: String(y.tahun), nilai: { ok: y.ok / 1e6, belum: y.belum / 1e6 }, tip: `${y.tahun}: ${rinci.join(", ")}` };
      }) });
  }

  function daftar(semua) {
    const x = semua.find((p) => p.pemberi === pilihan) || semua[0];
    $("kmRingkas").textContent = (x.n ? tt("km.ringkas", { usd: usd(x.total), n: num(x.n), m: num(x.baris.length) }) : tt("km.ringkas_kosong", { m: num(x.baris.length) })) + (x.belum ? " " + tt("km.belum", { usd: usd(x.belum) }) : "");
    grafikPemberi(x);
    const t = document.createElement("div");
    $("kmTabel").replaceChildren(t);
    tabel(t, { baris: x.baris, per: 8, urut: { k: "tahun", arah: -1 }, label: x.pemberi, kolom: [
      { k: "nama", label: tt("km.c.nama"), v: (r) => r.nama, f: (r) => tautanHtml(r.sumber_url, r.nama) },
      { k: "tahun", label: tt("km.c.tahun"), num: true, v: (r) => r.tahun ?? null, f: (r) => esc(r.tahun ?? "-") },
      { k: "instrumen", label: tt("km.c.instrumen"), v: (r) => namaIn(r.jenis) },
      { k: "status", label: tt("km.c.status"), v: (r) => statusTeks(r.status) },
      { k: "nilai", label: tt("km.c.nilai"), num: true, v: (r) => r.nilai_usd ?? null, f: (r) => (r.nilai_usd == null ? "-" : esc(num(r.nilai_usd / 1e6, 1))) },
      { k: "porsi", label: tt("km.c.porsi"), v: (r) => porsiEnergi(r) ?? (r.nilai_usd == null ? null : 100), f: (r) => { const p = porsiEnergi(r); return esc(p != null ? tt("km.porsi", { p: num(p, 0), usd: usd(r.nilai_aktivitas_usd) }) : r.nilai_usd == null ? "-" : tt("km.porsi_penuh")); } },
    ] });
  }

  function isiSel(m) {
    const [j, k] = sel.split("|"), l = m.sel.get(sel);
    $("mxSel").innerHTML = l ? `<h3 class="iv-sub">${esc(tt("mx.sel", { j: namaIn(j), tek: tt("tek." + k), n: num(l.length) }))}</h3><ul class="inf-daftar">${l.map((b) => `<li><b>${tautanHtml(b.sumber_url, b.nama)}</b><span>${esc([b.pemberi, tgl(b.tanggal_periksa)].filter(Boolean).join(", "))}</span></li>`).join("")}</ul>` : `<p class="jm-bantu">${esc(tt("mx.klik"))}</p>`;
  }

  function gambar() {
    const semua = perPemberi(d.pendanaan), m = matriks(d.pendanaan), maks = Math.max(1, ...[...m.sel.values()].map((l) => l.length));
    const srcHtml = () => sumber([{ sumber: tt("sumber.pendanaan"), url: d.sumber[0]?.url, tanggal: d.dibangun_pada }]);
    akar.innerHTML = seksi({
      id: "komitmen", ik: "gedung", topik: tt("km.topik"), judul: tt("km.judul", { n: semua.length, m: num(semua.reduce((a, x) => a + x.baris.length, 0)) }), sub: tt("km.sub"), csv: true,
      isi: `<div id="kmDac"></div><div class="inf-sel">${pilihHtml({ id: "kmPemberi", ikon: "gedung", label: tt("km.pilih"), opsi: semua.map((p) => [p.pemberi, p.pemberi]), nilai: pilihan || semua[0].pemberi })}</div><p id="kmRingkas" role="status"></p><div id="kmGrafik"></div><div id="kmTabel"></div>${catatan(tt("km.catatan"))}${srcHtml()}`,
    }) + seksi({
      id: "matriks", ik: "tabel", topik: tt("mx.topik"), judul: tt("mx.judul", { n: num(m.n), m: num(m.total) }), sub: tt("mx.sub"),
      isi: `<div class="jm-gulir"><table class="iv-mx" aria-label="${esc(tt("mx.topik"))}"><thead><tr><th scope="col">${esc(tt("mx.instrumen"))}</th>${m.kolom.map((k) => `<th scope="col">${esc(tt("tek." + k))}</th>`).join("")}</tr></thead><tbody>${m.baris.map((j) => `<tr><th scope="row">${esc(namaIn(j))}</th>${m.kolom.map((k) => { const n = m.sel.get(j + "|" + k)?.length; return `<td>${n ? `<button type="button" class="iv-mx-b iv-mx-${Math.ceil((3 * n) / maks)}" data-sel="${esc(j + "|" + k)}" aria-pressed="${sel === j + "|" + k ? "true" : "false"}" aria-label="${esc(tt("mx.sel", { j: namaIn(j), tek: tt("tek." + k), n: num(n) }))}">${esc(num(n))}</button>` : "-"}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div><div id="mxSel" aria-live="polite"></div>${catatan(tt("mx.catatan"))}${srcHtml()}`,
    });
    grafikDac(); daftar(semua); isiSel(m);
  }

  gambar();
  akar.addEventListener("change", (e) => { if (e.target.id === "kmPemberi") { pilihan = e.target.value; nanti(() => daftar(perPemberi(d.pendanaan))); } });
  akar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sel]"); if (!b) return;
    sel = b.dataset.sel;
    for (const x of akar.querySelectorAll("[data-sel]")) x.setAttribute("aria-pressed", String(x === b));
    nanti(() => isiSel(matriks(d.pendanaan)));
  });
  saatBahasa(gambar);
  if (/^#(komitmen|matriks)$/.test(location.hash)) $(location.hash.slice(1))?.scrollIntoView();
}
