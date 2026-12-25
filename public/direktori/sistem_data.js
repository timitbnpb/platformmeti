/* /direktori, modul "sistem_data": tab Sistem data dan lembarnya.
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, AKSES, IKAKSES, IKL, IKON_PIN, IKP, IK_DB, IK_GEDUNG, IK_INFO, IK_LUAR, IK_PDF, IK_PERISAI, IK_SEMUA, IK_UNDUH, LUAR, MSG, SEKTOR, ambilData, angka, aplikasiPre, bendera, cariKotak, daftarPoin, dalam, dlist, esc, gulirKe, hampa, htmlPilih, ikBar, ikon, indeksLb, infoIkon, kapital, ket, lembarKaya, lgoIkon, lgoPem, logoOrg, logoPemilik, msAda, msChips, msPilih, msTandai, namaLb, namaSektor, nanti, navHal, nrm, pasangHal, pastiLogoPem, persenTxt, pilSekRs, potong, salinBtn, segHtml, setSeg, strs, sumberIkon, sumberRapi, t, tautanLuar, terhubungDi, tglID, tmbl, urlHost, urlOk, warnaRs} = INTI;
  const AKSES_W = {"terbuka": "var(--ok)", "api-terbuka": "var(--tp-bayu)", "api-kunci": "var(--tp-surya)", "login": "var(--tp-panas)", "tertutup": "var(--bad)", "permohonan": "var(--line-ctl)"}, AKSES_URUT = ["terbuka", "api-terbuka", "api-kunci", "login", "tertutup", "permohonan"];
  const JENIS_SD_IK = [[/statistik|indikator|angka|data energi|neraca|outlook/i, '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'], [/peta|spasial|geospasial|lokasi|wilayah|citra/i, '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>'], [/cuaca|iklim|radiasi|angin|suhu|reanalisis/i, '<path d="M7 15a4 4 0 1 1 1-8 5 5 0 0 1 9 2 3 3 0 0 1 0 6z"/>'], [/emisi|karbon/i, '<path d="M12 3s-5 6-5 9a5 5 0 0 0 10 0c0-3-5-9-5-9z"/>'], [/harga|biaya|investasi|keuangan|pasar|tarif/i, '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.7c0 2.3-5 1.3-5 3.6 0 1 1 1.7 2.5 1.7s2.5-.6 2.5-1.5"/>'], [/regulasi|kebijakan|peraturan|dokumen|laporan|artikel|jurnal|publikasi/i, '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'], [/pembangkit|kapasitas|listrik|jaringan|kelistrikan|energi/i, '<path d="M13 3 6 13h5l-1 8 7-10h-5z"/>'], [/kode|api|perangkat lunak|model/i, '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>']];
  const ikJenisSd = v => (JENIS_SD_IK.find(([re]) => re.test(String(v))) || [0, '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'])[1];
  const SD = {sektor: "", akses: "", pemilik: "", jenis: "", pakai: "", q: "", hal: 1}, SDPER = 18;
  const siapAmbil = x => (x.akses === "terbuka" || x.akses === "api-terbuka") && !x.dipakai_pantau;
  const IK_API = '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>';
  const ikBtn = (lab, ik, attr, tag) => `<${tag || "a"} class="ak-ikb" ${attr} title="${esc(lab)}" aria-label="${esc(lab)}">${ikon(ik, "currentColor")}</${tag || "a"}>`;
  /* kisi ringkasan: ubin sama besar (ikon, angka besar, persen kecil, label), bisa diklik menyaring; menggantikan batang per baris */
  function kisi(rows, o) {
    INTI.barTabAktif = o.tab; const tot = o.tot || rows.reduce((a, r) => a + r[1], 0);
    return `<div class="ak-kisi">${rows.map(([k, c]) => { const l = o.lab(k), pt = persenTxt(c, tot);
      return `<div class="ak-kt2" role="button" tabindex="0" data-bar="${esc(o.tab + "|" + o.field + "|" + k)}" data-st="--w0:${esc(o.warna(k) || "var(--ink2)")}" title="${esc(l + ": " + angka(c) + " (" + pt + ")")}"><span class="ak-kt2-i">${o.ikon(k)}</span><span class="ak-kt2-a"><b>${angka(c)}</b><small>${pt}</small></span><span class="ak-kt2-l">${esc(l)}</span>${o.extra ? o.extra(k) : ""}</div>`; }).join("")}</div>`; }
  const sd2Bag = (j, ik, isi) => isi ? `<section class="ak-sd2-bag"><h3>${ikon(ik, "currentColor")}${j}</h3>${isi}</section>` : "";
  function sheetSd(x) {
    const [al, aw] = AKSES[x.akses] || [x.akses || "Akses belum tercatat", "var(--ink2)"], portal = urlOk(x.portal_url), api = urlOk(x.api_url), sm = sumberRapi(dlist(x.sumber).map(s => s && s.url));
    const own = (x.lembaga_id && INTI.lbMap.get(x.lembaga_id)) || (x.pemilik && INTI.lbArr.find(y => namaLb(y).includes(nrm(x.pemilik))));
    const ver = strs(x.diverifikasi), tg = x.diperiksa ? tglID(x.diperiksa) : "";
    const LABV = {nama: "nama", portal_url: "alamat portal", lisensi: "lisensi", api_url: "API"}, vtxt = ver.map(v => LABV[v] || v).join(", ");
    const info = (ver.length ? `Dicocokkan ke halaman sumber${tg ? " pada " + tg : ""}: ${vtxt}; isi lainnya belum dicocokkan.` : `Isi belum dicocokkan ke halaman sumber${tg ? "; halaman dapat dijangkau pada " + tg : ""}.`) + (x.catatan_periksa ? " Halaman sumber belum dapat diperiksa." : "");
    const fk = [["Jenis data", IKL.jenis, strs(x.jenis_data).map(kapital).join(", ")], ["Cakupan", IKON_PIN, x.cakupan], ["Pembaruan", IKP.tahun, x.frekuensi], ["Format", IK_PDF, strs(x.format).join(", ")], ["Lisensi", IK_PERISAI, x.lisensi], ["Cara akses", IKAKSES[x.akses] || IK_DB, x.cara_minta], ["Rentang", IKP.tahun, x.rentang], ["Isi dan sensor", IK_DB, strs(x.sensor).join(", ")]].filter(r => r[2]);
    const terkait = INTI.sdArr.filter(y => y.id !== x.id && (y.pemilik === x.pemilik || strs(y.sektor).some(r => strs(x.sektor).includes(r) && r !== "riset-data"))).sort((a, b) => (b.pemilik === x.pemilik) - (a.pemilik === x.pemilik)).slice(0, 5);
    const unduh = [...dlist(x.unduhan).filter(u => urlOk(u?.url)).map(u => tmbl(IK_PDF, u.label, `href="${esc(urlOk(u.url))}" ${LUAR}`, false)), ...(api ? [tmbl(IK_API, "Buka API", `href="${esc(api)}" ${LUAR}`, false)] : [])].join("");
    const langkah = [t(`dir.sd2.l.${AKSES[x.akses] ? x.akses : "terbuka"}.1`), t(`dir.sd2.l.${AKSES[x.akses] ? x.akses : "terbuka"}.2`), x.cara_minta].filter(Boolean);
    lembarKaya({logo: lgoPem(x.pemilik, own?.id || x.lembaga_id, false, "ak-lgo-h"), nama: x.nama, sub: x.kepanjangan,
      oleh: x.pemilik ? `${lgoPem(x.pemilik, own?.id || x.lembaga_id, true)}${own ? `<button type="button" class="ak-pk" data-lb="${esc(own.id)}">${esc(x.pemilik)}</button>` : `<span>${esc(x.pemilik)}</span>`}` : "",
      pil: `${pilAkses(x)}${x.status === "hidup" ? `<span class="ak-izin berlaku">Dapat dijangkau</span>` : ""}${strs(x.sektor).map(r => pilSekRs(r)).join("")}`, info,
      tombol: (portal ? tmbl(IK_LUAR, t("dir.sd2.portal"), `href="${esc(portal)}" ${LUAR}`, true) : "") + (portal || api ? salinBtn(portal || api) : ""),
      kiri: sd2Bag(t("dir.sd2.tentang"), IK_INFO, (x.uraian ? `<p class="ak-sd2-p">${esc(x.uraian)}</p>` : "") + (x.contoh_ebt ? `<p class="ak-sd2-p ak-sd2-ct"><b>${esc(t("dir.sd2.contoh"))}</b> ${esc(x.contoh_ebt)}</p>` : ""))
        + sd2Bag(t("dir.sd2.cara"), IKAKSES[x.akses] || IK_DB, `<ol class="ak-sd2-lk">${langkah.map(l => `<li>${esc(l)}</li>`).join("")}</ol>`)
        + sd2Bag(`${t("dir.sd2.fakta")} ${infoIkon(info)}`, IK_INFO, `<div class="ak-sd2-fk">${fk.filter(r => !["Jenis data", "Cakupan", "Format", "Rentang", "Pembaruan", "Cara akses"].includes(r[0])).map(([k, ik, v]) => `<div><span class="ak-fk-i">${ikon(ik, "var(--brand)")}</span><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join("")}</div>${tg ? `<p class="ak-lper">Diperiksa ${esc(tg)}</p>` : ""}`)
        + sd2Bag(t("dir.sd2.fitur"), IKL.jenis, daftarPoin(strs(x.fitur)))
        + sd2Bag(t("dir.sd2.apiunduh"), IK_API, unduh ? `<div class="ak-pil">${unduh}</div>` : "") + sd2Bag(t("dir.sd2.kontak"), IK_INFO, x.kontak?.url ? `<p class="ak-sd2-p">${tautanLuar(urlOk(x.kontak.url), esc(x.kontak.teks || urlHost(x.kontak.url)))}</p>` : ""),
      kanan: sd2Bag(t("dir.sd2.cakupan"), IKON_PIN, `<div class="ak-pil">${strs(x.jenis_data).map(j => `<span class="ak-sd2-jd">${ikon(ikJenisSd(j), "currentColor")}${esc(kapital(j))}</span>`).join("")}</div>`
          + `<ul class="ak-sd2-cv">${[[IKON_PIN, "Cakupan", x.cakupan], [IKP.tahun, "Rentang", x.rentang], [IKP.tahun, "Pembaruan", x.frekuensi], [IK_PDF, "Format", strs(x.format).join(", ")]].filter(r => r[2]).map(([ik, l, v]) => `<li>${ikon(ik, "var(--brand)")}<span><small>${l}</small>${esc(v)}</span></li>`).join("")}</ul>`)
        + sd2Bag(t("dir.sd2.terkait"), IK_DB, terkait.length ? `<ul class="ak-sd2-tk">${terkait.map(y => `<li><button type="button" data-sd="${esc(y.id)}">${lgoPem(y.pemilik, y.lembaga_id, true)}<span><b>${esc(potong(y.nama, 40))}</b><small>${esc(potong(y.pemilik || "", 44))}</small></span></button></li>`).join("")}</ul>` : ""),
      bawah: sumberIkon(dlist(x.sumber).map(s => s && s.url))});
    $("akSheet").dataset.k = ""; terhubungDi("S:" + x.id);
  }
  function gambarSd(gulir) {
    INTI.sdHasil = INTI.sdArr.filter(x => (!SD.cakupan || (SD.cakupan === "intl") === !!x.cakupan_internasional) && dalam(SD.fs.sektor, strs(x.sektor)) && dalam(SD.fs.akses, [x.akses]) && dalam(SD.fs.pemilik, [x.pemilik]) && dalam(SD.fs.jenis, strs(x.jenis_data)) && (!SD.pakai || (SD.pakai === "sudah") === !!x.dipakai_pantau) && (!SD.q || x._cari.includes(SD.q.toLowerCase())));
    const n = INTI.sdHasil.length, a = (SD.hal - 1) * SDPER;
    $("akSdJ").innerHTML = `<b>${angka(n)}</b> sistem dan sumber data${msAda("sd") ? " " + msChips("sd") : ""}`; msTandai("sd");
    $("akSdL").innerHTML = n ? `<div class="ak-daftar ak-sdgrid">${INTI.sdHasil.slice(a, a + SDPER).map(kartuSdP).join("")}</div>` : hampa("sistem");
    $("akSdH").innerHTML = navHal(SD.hal, n, SDPER, "sistem");
    if (gulir) gulirKe("akSdJ");
  }
  async function bangunSd(p, d) {
    await pastiLogoPem(); if (!INTI.lbArr.length) { const l = await ambilData("lembaga"); if (l) indeksLb(l); }
    INTI.sdArr = dlist(Array.isArray(d) ? d : d?.sistem).filter(x => x && x.id && x.nama).map(x => Object.assign(x, {_cari: [x.nama, x.kepanjangan, x.pemilik, x.uraian, ...strs(x.jenis_data), ...strs(x.sensor)].filter(Boolean).join(" ").toLowerCase()}));
    Object.assign(SD, {cakupan: "", fs: {sektor: new Set(), akses: new Set(), pemilik: new Set(), jenis: new Set()}, pakai: "", q: "", hal: 1}); aplikasiPre("sd", SD.fs); MSG.sd = {st: SD.fs, f: ["sektor", "akses", "pemilik", "jenis"], h: () => { SD.hal = 1; }, g: () => gambarSd(false), lab: (f, v) => f === "sektor" ? (SEKTOR[v] || [v])[0] : f === "akses" ? (AKSES[v] || [v])[0] : kapital(String(v))};
    const hit = f => { const n = {}; INTI.sdArr.forEach(x => { for (const k of [].concat(f(x))) if (k) n[k] = (n[k] || 0) + 1; }); return n; }, nA = hit(x => x.akses), nR = hit(x => strs(x.sektor)), nP = hit(x => x.pemilik), nJ = hit(x => strs(x.jenis_data)), belum = INTI.sdArr.filter(siapAmbil);
    const bar = (n, warna, lab, maks, field) => kisi(Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, maks || 99), {tab: "sd", field, warna, lab, tot: INTI.sdArr.length, ikon: k => ikBar(field, k)});
    const persen = (c, tot) => (tot ? c / tot * 100 : 0).toFixed(1);
    const tipD = (judul, w, c, tot) => `data-tt="${esc(judul)}" data-tc="${esc(w)}" data-tv="${esc(t("dir.sd2.n_sistem", {n: angka(c)}) + " (" + persenTxt(c, tot) + ")")}" data-tk="${esc(t("dir.sd2.klik"))}"`;
    const aksesRows = AKSES_URUT.filter(k => nA[k]).map(k => [k, nA[k]]);
    const aksesHtml = `<div class="ak-sd2-sg" role="group" aria-label="${esc(t("dir.sd2.akses"))}">${aksesRows.map(([k, c]) => `<button type="button" class="ak-sd2-s" data-bar="${esc("sd|akses|" + k)}" ${tipD(AKSES[k][0], AKSES_W[k], c, INTI.sdArr.length)} aria-label="${esc(AKSES[k][0])}: ${angka(c)}" data-st="width:${persen(c, INTI.sdArr.length)}%;background:${AKSES_W[k]}"></button>`).join("")}</div>
      <ul class="ak-sd2-lgd">${aksesRows.map(([k, c]) => `<li><button type="button" class="ak-sd2-lg" data-bar="${esc("sd|akses|" + k)}" ${tipD(AKSES[k][0], AKSES_W[k], c, INTI.sdArr.length)} data-st="--w0:${AKSES_W[k]}"><span class="ak-sd2-ik">${ikon(IKAKSES[k] || IK_DB, "currentColor")}</span><span class="ak-sd2-nm">${esc(AKSES[k][0])}</span><b>${angka(c)}</b><small>${persenTxt(c, INTI.sdArr.length)}</small></button></li>`).join("")}</ul>`;
    const sektorRows = Object.entries(hit(x => strs(x.sektor))).sort((a, b) => b[1] - a[1]), mS = Math.max(1, ...sektorRows.map(r => r[1]));
    const sektorHtml = `<div class="ak-sd2-bars">${sektorRows.map(([r, c]) => `<button type="button" class="ak-sd2-b" data-bar="${esc("sd|sektor|" + r)}" ${tipD(namaSektor(r), warnaRs(r), c, INTI.sdArr.length)} data-st="--w0:${warnaRs(r)}"><span class="ak-sd2-ik">${(SEKTOR[r] || [])[1] ? ikon(SEKTOR[r][1], "currentColor") : ""}</span><span class="ak-sd2-nm">${esc(namaSektor(r))}</span><span class="ak-sd2-tr"><i data-st="width:${(c / mS * 100).toFixed(1)}%"></i></span><b>${angka(c)}</b></button>`).join("")}</div>`;
    const pemRows = Object.entries(nP).sort((a, b) => b[1] - a[1]).slice(0, 10), mP = Math.max(1, ...pemRows.map(r => r[1]));
    const pemHtml = `<ol class="ak-sd2-pm">${pemRows.map(([k, c], i) => `<li class="ak-sd2-b" role="button" tabindex="0" data-bar="${esc("sd|pemilik|" + k)}" ${tipD(k, "var(--data2)", c, INTI.sdArr.length)} data-st="--w0:var(--data2)"><span class="ak-sd2-no">${i + 1}</span>${lgoPem(k, null, true)}<span class="ak-sd2-nm" title="${esc(k)}">${esc(k)}</span><span class="ak-sd2-tr"><i data-st="width:${(c / mP * 100).toFixed(1)}%"></i></span><b>${angka(c)}</b></li>`).join("")}</ol>`;
    const IKS = {sektor: '<path d="M13 3 6 13h5l-1 8 7-10h-5z"/>', akses: IKAKSES.terbuka};
    p.innerHTML = `<section class="ak-panel ak-lA ak-sd2-ring"><div class="ak-pil"><span class="ak-r utama" data-st="--w0:var(--data5)">${esc(t("dir.sd2.ringkasan"))}</span></div>
        <div class="ak-sd2-g"><div class="ak-sd2-kol"><div class="ak-sd2-bk"><h3 class="ak-lh">${esc(t("dir.sd2.akses"))}</h3>${aksesHtml}</div>
          <div class="ak-sd2-bk"><h3 class="ak-lh">${esc(t("dir.sd2.langsung"))}</h3><div class="ak-pil">${belum.slice(0, 30).map(x => `<span class="ak-prodi" title="${esc(x.pemilik || "")}">${esc(x.nama)}</span>`).join("") || `<span class="ak-lper">${esc(t("dir.sd2.tidak_ada"))}</span>`}</div></div></div>
          <div class="ak-sd2-bk"><h3 class="ak-lh">${esc(t("dir.sd2.sektor"))}</h3>${sektorHtml}</div></div>
        <div class="ak-sd2-bk"><h3 class="ak-lh">${esc(t("dir.sd2.pemilik"))}</h3>${pemHtml}</div>
        <p class="ak-lkaki">${infoIkon("Sumber: direktori sistem data; akses diuji hanya dengan membuka halaman atau endpoint publik. Tanggal periksa tercatat di tiap kartu.")}Sumber dan cara periksa</p></section>
      <div class="ak-saring ak-sd2-sar">${segHtml("akSdCk", "Cakupan", [["", "Semua", IK_SEMUA], ["nas", "Nasional", IKON_PIN], ["intl", "Internasional", IK_DB]])}
        <div class="ak-sd2-bar">${cariKotak("akSdQ", "Cari sistem, pemilik, atau jenis data")}${htmlPilih("akSdRp", IKS.sektor, "Cari sektor")}${htmlPilih("akSdAk", IKS.akses, "Cari akses")}${htmlPilih("akSdPm", IK_GEDUNG, "Cari pemilik")}${htmlPilih("akSdJn", IKL.jenis, "Cari jenis data")}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akSdJ"></h2><div id="akSdL"></div><nav id="akSdH" class="ak-hal" aria-label="Halaman daftar sistem" aria-live="polite"></nav></div><div id="akSdKode"></div>`;
    ambilData("kode_terbuka").then(k => { const a = dlist(k?.repo).filter(r => urlOk(r.url)), el = $("akSdKode"); if (!a.length || !el) return;
      el.innerHTML = bagW("Kode terbuka energi terbarukan di GitHub", `<div class="ak-bpt jm-gulir"><table class="jm-tabel"><thead><tr><th>Repositori</th><th>Uraian</th><th>Bintang</th><th>Bahasa</th><th>Terakhir aktif</th></tr></thead><tbody>${a.slice(0, 60).map(r => `<tr><td>${tautanLuar(urlOk(r.url), esc(r.repo))}${r.jenis_pemilik === "org" ? ` <span class="ak-mp">Organisasi</span>` : ""}</td><td>${esc(potong(r.deskripsi || "", 110))}</td><td class="ak-n">${angka(r.bintang)}</td><td>${esc(r.bahasa || "")}</td><td>${r.terakhir_aktif ? esc(tglID(r.terakhir_aktif)) : ""}</td></tr>`).join("")}</tbody></table></div>`,
        `pencarian repositori GitHub (kata kunci energi terbarukan), disaring ke yang bertopik energi terbarukan, diperiksa ${tglID(k.diperiksa)}; bintang = tanda disukai pengguna GitHub, bukan ukuran mutu`, a.length); });
    const jalan = () => { const t = ++INTI.sdtok; nanti(() => { if (t === INTI.sdtok) gambarSd(false); }); }, ubah = (k, v) => { SD[k] = v; SD.hal = 1; jalan(); }, op = (n, lab) => () => Object.entries(n).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, lab(v), c]);
    msPilih("akSdRp", "sd", "sektor", {ik: v => [(SEKTOR[v] || [])[1] || IK_DB, warnaRs(v)], semua: "Semua sektor", opsi: op(nR, r => (SEKTOR[r] || [r])[0])});
    msPilih("akSdAk", "sd", "akses", {ik: v => [IKAKSES[v] || IK_DB, AKSES_W[v] || "var(--ink2)"], semua: "Semua akses", opsi: op(nA, k => (AKSES[k] || [k])[0])});
    msPilih("akSdPm", "sd", "pemilik", {lg: logoPemilik, semua: "Semua pemilik", opsi: op(nP, k => k)});
    msPilih("akSdJn", "sd", "jenis", {ik: v => [ikJenisSd(v), "var(--accent-isi)"], semua: "Semua jenis data", opsi: op(nJ, kapital)});
    $("akSdCk").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b) return; setSeg("akSdCk", b.dataset.v); ubah("cakupan", b.dataset.v); }); setSeg("akSdCk", "");
    let tt = 0; $("akSdQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => ubah("q", e.target.value.trim()), 250); });
    pasangHal("akSdH", h => { SD.hal = h; gambarSd(true); });
    const tip = $("akTip"); p.addEventListener("pointermove", e => { const t = e.target.closest("[data-tt]"); if (!t) { tip.hidden = true; return; }
      tip.innerHTML = `<b>${esc(t.dataset.tt)}</b><span><i data-st="background:${esc(t.dataset.tc)}"></i>${esc(t.dataset.tv)}</span><small>${esc(t.dataset.tk)}</small>`; tip.hidden = false; tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + "px"; });
    p.addEventListener("pointerleave", () => { tip.hidden = true; });
    gambarSd(false);
  }
  const bagW = (judul, isi, sumber, n) => !isi ? "" : `<section class="ak-panel ak-lA${/^Ringkasan/.test(judul) ? " ak-rw" : ""}"><h2 class="ak-judulv">${judul}${n != null ? `<small class="ak-lper"> ${angka(n)}</small>` : ""}</h2>${isi}<p class="ak-lkaki">Sumber: ${sumber}</p></section>`;
  const pilAkses = x => { const [al] = AKSES[x.akses] || [x.akses || "Akses belum tercatat"], w = AKSES_W[x.akses] || "var(--ink2)"; return `<span class="ak-sd2-ak" data-st="--w0:${w}">${ikon(IKAKSES[x.akses] || IK_DB, "currentColor")}${esc(al)}</span>`; };
  const singkatanSd = x => { const kata = s0 => String(s0 || "").trim().split(/\s+/)[0], ok = w => /^[A-Z][A-Z0-9&.+-]{1,9}$/.test(w), m = String(x.nama).match(/\(([A-Z][A-Z0-9&.+-]{1,9})\)/); const r = m ? m[1] : ok(kata(x.kepanjangan)) ? kata(x.kepanjangan) : ok(kata(x.nama)) ? kata(x.nama) : ""; return r && r !== x.nama ? r : ""; };
  const kartuSdP = x => { const own = (x.lembaga_id && INTI.lbMap.get(x.lembaga_id)) || (x.pemilik && INTI.lbArr.find(y => namaLb(y).includes(nrm(x.pemilik)))), portal = urlOk(x.portal_url), api = urlOk(x.api_url), intl = !!x.cakupan_internasional;
    const logos = [...logoOrg(x.pemilik, own?.id || x.lembaga_id)].filter(Boolean), unduh = urlOk(dlist(x.unduhan).find(u => urlOk(u?.url))?.url);
    const jelas = (intl && x.relevansi_indonesia) || x.uraian || `${x.nama} menyediakan data ${strs(x.jenis_data).slice(0, 4).join(", ") || "energi terbarukan"}.`, sg = singkatanSd(x), iso = String(x.iso2 || x.negara_iso2 || "").toUpperCase();
    const oleh = x.pemilik ? `<small class="ak-sd2-o">${intl && iso ? `<span class="ak-bendera" title="${esc(x.negara || iso)}">${esc(bendera(iso))}</span>` : ""}${own ? `<button type="button" class="ak-pk" data-lb="${esc(own.id)}">${esc(potong(x.pemilik, 48))}</button>` : `<span>${esc(potong(x.pemilik, 48))}</span>`}</small>` : "";
    return `<article class="ak-org ak-sdk ak-sd2-k" role="button" tabindex="0" data-sd="${esc(x.id)}" aria-label="Buka ${esc(x.nama)}"><div class="ak-orghead">${lgoIkon(logos, IK_DB, AKSES_W[x.akses] || "var(--ink2)")}<div class="ak-sd2-h"><h3>${esc(x.nama)}${sg ? `<span class="ak-sd2-sg">${esc(sg)}</span>` : ""}</h3>${oleh}</div></div>
      ${ket(jelas, 2)}
      <div class="ak-sd2-kaki">${pilAkses(x)}<span class="ak-sd2-aksi">${portal ? ikBtn(t("dir.sd2.portal"), IK_LUAR, `href="${esc(portal)}" ${LUAR}`) : ""}${api ? ikBtn(t("dir.sd2.api"), IK_API, `href="${esc(api)}" ${LUAR}`) : ""}${unduh ? ikBtn(t("dir.sd2.unduh"), IK_UNDUH, `href="${esc(unduh)}" ${LUAR}`) : ""}</span></div></article>`; };
  return {bangunSd, sheetSd};
}
