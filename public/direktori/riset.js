/* /direktori, modul "riset": tab Riset (riset daerah, topik, pusat studi, aset, pakar, hibah, dataset) dan lembarnya.
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, AS, DATA, IKJ, IKL, IKON_MAIL, IKON_PIN, IKON_WEB, IK_BAR, IK_GEDUNG, IK_KAMPUS, IK_LUAR, IK_ORANG, IK_PDF, IK_SEMUA, IK_TEL, IK_UANG, INDUK_PS, K, KAT, KPER, LUAR, METRIK, R, RPER, SEKTOR, VIEW, ambilData, angka, bagB, bagS, barisInovasi, barisKarya, barisKaya, barisLb, barisPk, barisSd, brtBaris, bukaSheet, cariKotak, cip, csvSel, daftarBkr, dlist, emailOk, esc, foto, gambarAs, gambarPs, grafik, gulirKe, hantuHtml, hostDari2, hrefAttr, htmlPilih, ikAset, ikon, infoKp, isiNanti, kampusDariNama, kapital, kartuAs, kemasChip, kosongHtml, lambangHtml, lambangUrl, lbDariNama, lbPeriksa, lgoIkon, logoK, logoKecil, logoPemUrl, logoPemilik, monoKp, msPilih, namaKp, nanti, navHal, nrm, pasangHal, pasangPilih, pendekKp, persenTxt, pilFokus, pilJenis, pilMiniHtml, pilSekRs, pilSektor, potong, profilKampus, provO, provT, rapiJudul, rapiJurnal, risetKab, risetProv, risetSektor, segHtml, setSeg, strs, t, tandaiPil, tautanLuarHtml, telF, telHref, tglID, urlDoi, urlOA, urlOk, warnaRs, wilDok} = INTI;
  /* 10 kampus teratas: logo, nama pendek baku (nama lengkap di tooltip), batang proporsional halus, klik membuka profil kampus */
  const kampusTeratas = (top, total) => { const mx = top[0]?.[1] || 1;
    return `<figure class="ak-rg-kp ak-pk2-top"><figcaption>${esc(t("pk2.top10"))}</figcaption><ol>${top.map(([n, c], i) => `<li><button type="button" class="ak-pk2-tr" data-kp="${esc(n)}" data-tt="${esc(namaKp(n))}" data-tv="${esc(t("pk2.top_nilai", {n: angka(c)}))}" data-tk="${esc(t("pk2.top_tip", {p: persenTxt(c, total), o: i + 1}))}" data-tc="var(--data2)"><span class="ak-pk2-no">${i + 1}</span><span class="ak-pk2-lb" aria-hidden="true"><b>${esc(monoKp(n))}</b>${urlOk(logoK[n]) ? `<img src="${esc(urlOk(logoK[n]))}" alt="" loading="lazy" referrerpolicy="no-referrer" width="40" height="40" decoding="async">` : ""}</span><b class="ak-pk2-nm">${esc(pendekKp(n))}</b><span class="ak-pk2-bt" data-st="--w0:var(--data2)"><i data-st="width:${Math.max(4, Math.round(c / mx * 100))}%"></i></span><span class="ak-pk2-n">${angka(c)}</span></button></li>`).join("")}</ol></figure>`; };
  const SEK_PENDEK = {"biomassa-sampah": "Biomassa", "transisi-adil": "Transisi adil", "penyimpanan": "Penyimpanan"};
  const chipsSektor = (rows, pendek, tot) => `<button type="button" data-r="" aria-pressed="true">${ikon(IK_SEMUA, "currentColor")}<em>Semua sektor</em>${tot != null ? `<span>${angka(tot)}</span>` : ""}</button>` + rows.map(([r, n]) => { const [l, ic, w] = SEKTOR[r] || [r, "", "var(--ink2)"];
    return `<button type="button" data-r="${esc(r)}" aria-pressed="false" title="${esc(l)}">${ic ? ikon(ic, pendek ? warnaRs(r) : w) : ""}<em>${esc(pendek && SEK_PENDEK[r] || String(l).replace(/ dan sampah$/i, "").replace(/ \(angin\)$/i, ""))}</em><span>${angka(n)}</span></button>`; }).join("");
  const setChip = (id, v) => $(id).querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.r === v)));
  let risetDasar = [];
  function saringRiset() {
    const q = R.q.toLowerCase(), key = R.kab ? R.prov + "|" + R.kab : R.prov;
    risetDasar = INTI.risetArr.filter(x => (!key || x._w.has(key)) && cocokSektor(R.rset, dlist(x.sektor)) && (!R.sumber || (R.sumber === "int") === (x.sumber === "openalex")) && (!q || x._cari.includes(q)));
    INTI.risetHasil = R.tahun ? risetDasar.filter(x => String(x.tahun) === R.tahun) : risetDasar.slice();   // grafik tahunan memakai risetDasar (tanpa saringan tahun) supaya semua batang tetap tampak
    if (R.urut === "tahun") INTI.risetHasil.sort((a, b) => (b.tahun || 0) - (a.tahun || 0) || (b.sitasi || 0) - (a.sitasi || 0));   // bawaan: kutipan, lalu terbaru (risetArr sudah terurut begitu)
  }
  const JENIS_RS = {jur: ["dir.rs2.jur", "var(--data5)", IKJ], pros: ["dir.rs2.pros", "var(--tp-industri)", '<path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6"/>'], buku: ["dir.rs2.buku", "var(--tp-biaya)", '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6"/>'], repo: ["dir.rs2.repo", "var(--tp-hidrogen)", '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>']};
  const jenisRiset = x => x.sumber !== "openalex" ? "repo" : /prosiding|proceeding|conference|symposium|seminar|congress|workshop/i.test(x.jurnal || "") ? "pros" : /\bbook\b|\bbuku\b|handbook|chapter/i.test(x.jurnal || "") ? "buku" : "jur";
  const lencanaRs = x => { const [k, w, ik] = JENIS_RS[jenisRiset(x)]; return `<span class="ak-rs2-jn" data-st="--w0:${w}">${ikon(ik, "currentColor")}${esc(t(k))}</span>`; };
  function barisRiset(x, i) {
    const pk = dlist(x.pakar).map(id => INTI.peta.get(id)).filter(Boolean), nm = new Set(pk.map(o => o[1].toLowerCase())), rp = dlist(x.sektor);
    const lain = dlist(x.penulis).filter(n => !nm.has(String(n).toLowerCase())), tampil = [...pk.slice(0, 3).map(o => ({o})), ...lain.slice(0, Math.max(0, 3 - Math.min(pk.length, 3))).map(n => ({n}))], sisa = pk.length + lain.length - tampil.length;
    const jr = x.jurnal && rapiJurnal(x.jurnal), baca = urlDoi(x.doi) || urlOk(x.sumber_url) || urlOA(x.id), w = jenisRiset(x);
    return `<li class="ak-rr2 ak-rs2" role="button" tabindex="0" data-ri="${i}" aria-label="Buka ringkasan ${esc(rapiJudul(x.judul))}" data-st="--w0:${JENIS_RS[w][1]}">
      <div class="ak-rs2-m"><div class="ak-rs2-top">${lencanaRs(x)}${rp.slice(0, 2).map(pilSekRs).join("")}${rp.length > 2 ? `<span class="ak-rs2-lebih">+${angka(rp.length - 2)}</span>` : ""}</div>
      <b class="ak-rr2-j">${esc(rapiJudul(x.judul))}</b>
      <div class="ak-rs2-meta">${jr ? `<i class="ak-rs2-jr" title="${esc(jr)}">${esc(jr)}</i>` : ""}${x.tahun ? `<span>${esc(x.tahun)}</span>` : ""}${x.oa ? `<span class="ak-rs2-oa">${ikon('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>', "currentColor")}${esc(t("dir.rs2.oa"))}</span>` : ""}${baca ? `<a class="ak-rs2-baca" href="${esc(baca)}" ${LUAR} aria-label="${esc(t("dir.rs2.baca"))}: ${esc(rapiJudul(x.judul))}">${ikon(IK_LUAR, "currentColor")}${esc(t("dir.rs2.baca"))}</a>` : ""}</div>
      ${tampil.length ? `<div class="ak-rs2-p">${tampil.map(q => q.o ? `<button type="button" class="ak-rr2-pk" data-pk="${esc(q.o[0])}" title="Buka profil pakar"><span class="ak-sosok">${foto(q.o)}</span><b>${esc(q.o[1])}</b></button>` : `<span>${esc(q.n)}</span>`).join("")}${sisa > 0 ? `<small>${esc(t("dir.rs2.penulis_lain", {n: angka(sisa)}))}</small>` : ""}</div>` : ""}
      ${x.kampus ? `<div class="ak-rr2-af">${lgoIkon(infoKp(x.kampus)?.logo ? [infoKp(x.kampus).logo] : logoPemUrl(x.kampus), IK_KAMPUS, "var(--data2)", true)}<small>${esc(namaKp(x.kampus))}</small></div>` : ""}</div>
      ${x.sitasi != null ? `<span class="ak-rs2-k" title="${esc(t("dir.rs2.kutip", {n: angka(x.sitasi)}))}"><b>${angka(x.sitasi)}</b><small>${esc(t("dir.rs2.kutip_l"))}</small><em>#${angka(i + 1)}</em></span>` : ""}</li>`;
  }
  /* grafik kecil di atas daftar: riset per tahun (kolom, tooltip) dan 10 kampus teratas (pil angka dan logo, tanpa bar) */
  /* riset per tahun: batang bertumpuk per sektor utama (--tp-*), klik menyaring tahun, tooltip tahun/jumlah/perubahan/3 sektor teratas */
  let rsTh = {};
  function grafikTahunHtml() {
    const th = {}; risetDasar.forEach(x => { if (!(x.tahun >= 2019)) return; const o = th[x.tahun] ||= {n: 0, s: {}}, r = dlist(x.sektor)[0] || "?"; o.n++; o.s[r] = (o.s[r] || 0) + 1; });
    const ys = Object.keys(th).map(Number).sort((a, b) => a - b), maks = Math.max(1, ...ys.map(y => th[y].n)), thn = new Date().getFullYear(), tot = {};
    rsTh = {}; if (!ys.length) return "";
    ys.forEach((y, i) => { const o = th[y], pr = th[y - 1]; o.sek = Object.entries(o.s).sort((a, b) => b[1] - a[1]); o.prev = pr ? pr.n : 0; o.sebagian = y === thn; rsTh[y] = o; o.sek.forEach(([r, c]) => { tot[r] = (tot[r] || 0) + c; }); });
    const lg = Object.entries(tot).sort((a, b) => b[1] - a[1]), inti = new Set(lg.map(x => x[0])), wTum = r => inti.has(r) ? warnaRs(r) : "var(--line-ctl)";
    return `<figure class="ak-rg-th ak-rs2-th"><figcaption><span>${esc(t("dir.rs2.th"))}</span><small>${esc(t("dir.rs2.th_petunjuk"))}</small></figcaption>
      <div class="ak-rs2-kol" role="group" aria-label="${esc(t("dir.rs2.th"))}">${ys.map(y => { const o = th[y];
        return `<button type="button" class="ak-rs2-kb" data-th="${y}" aria-pressed="${String(y) === R.tahun}" aria-label="${y}: ${esc(t("dir.rs2.th_riset", {n: angka(o.n)}))}${o.sebagian ? ", " + esc(t("dir.rs2.th_sebagian")) : ""}"><b>${angka(o.n)}</b><span class="ak-rs2-bd"><span class="ak-rs2-st${o.sebagian ? " sebagian" : ""}" data-st="height:${Math.max(3, Math.round(o.n / maks * 100))}%">${(() => { const g = {}; o.sek.forEach(([r, c]) => { const k = inti.has(r) ? r : "~"; g[k] = (g[k] || 0) + c; }); return Object.entries(g).sort((a, b) => a[1] - b[1]); })().map(([r, c]) => `<i data-st="height:${(c / o.n * 100).toFixed(1)}%;background:${wTum(r)}"></i>`).join("")}</span></span><em>${y}${o.sebagian ? "*" : ""}</em></button>`; }).join("")}</div>
      <div class="ak-rs2-lg">${lg.map(([r]) => `<span><i data-st="background:${warnaRs(r)}"></i>${esc(String((SEKTOR[r] || [r])[0]).replace(/ dan sampah$/i, "").replace(/ \(angin\)$/i, ""))}</span>`).join("")}</div></figure>`;
  }
  function tipTahun(klien, el) {
    const tip = $("akTip"); if (!el) { tip.hidden = true; return; }
    const y = +el.dataset.th, o = rsTh[y]; if (!o) return;
    const ub = o.prev ? Math.round((o.n - o.prev) / o.prev * 100) : null;
    tip.innerHTML = `<div class="ak-tipw"><span class="ak-tipw-j">${y}${o.sebagian ? ` (${esc(t("dir.rs2.th_sebagian"))})` : ""}</span><span class="ak-tipw-u"><b>${angka(o.n)}</b> ${esc(t("dir.rs2.th_riset_l"))}</span>${ub == null ? "" : `<span class="ak-rs2-tipl">${esc(t("dir.rs2.th_ubah", {p: (ub > 0 ? "+" : "") + angka(ub) + "%", y: y - 1}))}</span>`}
      <span class="ak-rs2-tipsek">${o.sek.slice(0, 3).map(([r, c]) => `<span><i data-st="background:${warnaRs(r)}"></i>${esc(String((SEKTOR[r] || [r])[0]))}<b>${angka(c)}</b></span>`).join("")}</span></div>`;
    tip.hidden = false; const r = el.getBoundingClientRect(), x = klien ? klien.x : r.left + r.width / 2, yy = klien ? klien.y : r.top;
    tip.style.left = Math.min(Math.max(8, x + 12), innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = Math.max(8, yy - tip.offsetHeight - 12) + "px";
  }
  function grafikRiset() {
    const kp = {}; INTI.risetHasil.forEach(x => { if (x.kampus) kp[x.kampus] = (kp[x.kampus] || 0) + 1; });
    const top = Object.entries(kp).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
    $("akRG").innerHTML = grafikTahunHtml()
      + (top.length ? kampusTeratas(top, INTI.risetHasil.length) : "");
  }
  function unduhRisetCsv() {
    const baris = [["judul", "jurnal", "tahun", "kutipan", "doi", "sektor", "sumber"], ...INTI.risetHasil.map(x => [x.judul, x.jurnal, x.tahun, x.sitasi, x.doi, dlist(x.sektor).join("; "), x.sumber_url])];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + baris.map(r => r.map(csvSel).join(",")).join("\r\n")], {type: "text/csv;charset=utf-8"})); a.download = "riset-energi-terbarukan.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function gambarRiset(gulir) {
    const n = INTI.risetHasil.length, a = (R.hal - 1) * RPER, wil = R.kab ? `${R.kab}, ${provT(R.prov)}` : R.prov ? provT(R.prov) : "Indonesia", top = INTI.risetHasil.toSorted((x, y) => (y.sitasi || 0) - (x.sitasi || 0))[0];
    const sek = R.rset.size ? [...R.rset].map(k => (SEKTOR[k] || [k])[0].toLowerCase()).join(" / ") : "";
    $("akRJ").innerHTML = n ? `<span class="jm-hl">${angka(n)}</span> ${esc(sek ? t("dir.rs2.judul_s", {sektor: sek, wil}) : t("dir.rs2.judul", {wil}))}${R.tahun ? ` <button type="button" class="ak-rs2-th-x" id="akRTx" title="${esc(t("dir.rs2.bersih"))}" aria-label="${esc(t("dir.rs2.bersih"))}">${esc(R.tahun)}${ikon('<path d="M6 6l12 12M18 6 6 18"/>', "currentColor")}</button>` : ""}` : `Tidak ada riset yang cocok`;
    { const ti = top?.sitasi ? INTI.risetHasil.indexOf(top) : -1; $("akRSor").innerHTML = ti < 0 ? "" : `<div class="ak-rs2-sor" role="button" tabindex="0" data-ri="${ti}" aria-label="${esc(rapiJudul(top.judul))}"><span class="ak-rs2-sor-i">${ikon('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>', "currentColor")}</span><span class="ak-rs2-sor-t"><small>${esc(t("dir.rs2.top"))}</small><b>${esc(rapiJudul(top.judul))}</b></span><span class="ak-rs2-sor-k"><b>${angka(top.sitasi)}</b><small>${esc(t("dir.rs2.kutip_l"))}</small></span></div>`; }
    $("akRL").innerHTML = n ? `<ol class="ak-rlist">${INTI.risetHasil.slice(a, a + RPER).map((x, j) => barisRiset(x, a + j)).join("")}</ol>` : `<p class="ak-khampa">Tidak ada riset yang cocok. Longgarkan saringan.</p>`;
    $("akRH").innerHTML = navHal(R.hal, n, RPER, "riset"); grafikRiset();
    { const q2 = R.q.toLowerCase(), key = R.kab ? R.prov + "|" + R.kab : R.prov, c = {}; INTI.risetArr.forEach(x => { if ((!key || x._w.has(key)) && (!R.sumber || (R.sumber === "int") === (x.sumber === "openalex")) && (!q2 || x._cari.includes(q2))) for (const r of dlist(x.sektor)) c[r] = (c[r] || 0) + 1; }); kemasChip("akRR", c); }
    if (gulir) gulirKe("akRJ");
  }
  function segarRk() { const b = $("akRRk"), n = $("akRRn"); if (!b) return; INTI.rktok++; b.disabled = true;   // Posko meringkas dengan Workers AI; di sini nonaktif sampai pemilik memutuskan memakai AI
    n.textContent = t("dir.riset.ringkas_tunda"); $("akRRh").replaceChildren(); }
  function bangunRiset(p) {
    p.innerHTML = `<section class="jm-ex ak-rex"><header class="jm-ex-hd"><div class="jm-ex-teks"><span class="jm-ex-ey">${ikon(VIEW.riset[1], "currentColor")}Riset daerah</span><h2 class="jm-ex-j" id="akRJ"></h2></div>
      <div class="jm-ex-aksi"><span class="ak-mp">OpenAlex dan Garuda</span><button type="button" class="jm-aksi-b" id="akRCsv" title="Unduh daftar sebagai CSV" aria-label="Unduh daftar sebagai CSV">${ikon('<path d="M12 4v11m-4-4 4 4 4-4M5 19h14"/>', "currentColor")}</button></div></header>
      <div class="jm-ex-bd"><div class="ak-saring ak-rsar"><div class="ak-rsar-a">${cariKotak("akRQ", "Cari judul, penulis, jurnal, atau kampus")}${htmlPilih("akRP", IKON_PIN, "Cari provinsi")}${htmlPilih("akRK", IKON_PIN, "Cari kabupaten atau kota")}
        ${segHtml("akRS", "Sumber riset", [["", "Semua sumber", IK_SEMUA], ["int", "Jurnal internasional", IKJ], ["lokal", "Repositori kampus", IK_KAMPUS]])}</div>
        <div id="akRR" class="ak-chip ak-rs2-sek" role="group" aria-label="Sektor">${chipsSektor(Object.entries(risetSektor).sort((a, b) => b[1] - a[1]), true, INTI.risetArr.length)}</div></div>
      <div id="akRSor"></div><div id="akRG" class="ak-rg"></div>
      <div class="ak-rurut">${segHtml("akRU", "Urutan daftar", [["sitasi", "Terbanyak dikutip", METRIK[2][3]], ["tahun", "Terbaru", IKL.tahun]])}</div>
      <div class="ak-hasil" id="akRHasil"><div id="akRL"></div><nav id="akRH" class="ak-hal" aria-label="Halaman daftar riset" aria-live="polite"></nav></div></div>
      <footer class="jm-ex-ft"><span>Sampel: karya paling banyak dikutip per sektor (sekitar 100 sampai 250), 2019-2026; bukan seluruh publikasi. Ringkasan abstrak butuh keputusan pemilik.</span><span>OpenAlex CC0, Garuda Kemdiktisaintek (metadata)</span></footer></section>`;
    $("akRCsv").addEventListener("click", unduhRisetCsv);
    $("akRG").addEventListener("click", e => { const b = e.target.closest("button[data-th]"); if (!b) return; R.tahun = R.tahun === b.dataset.th ? "" : b.dataset.th; R.hal = 1; $("akRG").querySelectorAll("button[data-th]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.th === R.tahun))); $("akTip").hidden = true; jalan(false); });
    $("akRG").addEventListener("pointermove", e => tipTahun({x: e.clientX, y: e.clientY}, e.target.closest("button[data-th]")));
    $("akRG").addEventListener("pointerleave", () => { $("akTip").hidden = true; });
    $("akRG").addEventListener("focusin", e => tipTahun(null, e.target.closest("button[data-th]")));
    $("akRG").addEventListener("focusout", () => { $("akTip").hidden = true; });
    $("akRJ").addEventListener("click", e => { if (!e.target.closest("#akRTx")) return; R.tahun = ""; R.hal = 1; jalan(false); });
    $("akRSor").addEventListener("click", e => { const q = e.target.closest("[data-ri]"); if (q) sheetRiset(INTI.risetHasil[+q.dataset.ri]); });
    $("akRSor").addEventListener("keydown", e => { const q = e.target.closest("[data-ri]"); if (q && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); sheetRiset(INTI.risetHasil[+q.dataset.ri]); } });
    $("akRU").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b) return; R.urut = b.dataset.v; R.hal = 1; setSeg("akRU", R.urut); jalan(false); });
    const jalan = gulir => { const t = ++INTI.rtok; segarRk(); nanti(() => { if (t !== INTI.rtok) return; saringRiset(); gambarRiset(gulir); }); };
    const kabBox = () => { $("akRK").hidden = !(R.prov && risetKab[R.prov]); };
    const lP = pasangPilih("akRP", {semua: "Semua provinsi", nilai: () => R.prov, opsi: () => Object.entries(risetProv).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, provT(v), c]),
      pilih: v => { R.prov = v; R.kab = ""; R.hal = 1; kabBox(); lK(); jalan(false); }});
    const lK = pasangPilih("akRK", {semua: "Semua kabupaten dan kota", nilai: () => R.kab, opsi: () => Object.entries(risetKab[R.prov] || {}).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, v, c]),
      pilih: v => { R.kab = v; R.hal = 1; jalan(false); }});
    let tt = 0;
    $("akRQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => { R.q = e.target.value.trim(); R.hal = 1; jalan(false); }, 250); });
    $("akRS").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b) return; R.sumber = b.dataset.v; R.hal = 1; setSeg("akRS", R.sumber); jalan(false); });
    $("akRR").addEventListener("click", e => { const b = e.target.closest("button[data-r]"); if (!b) return; R.rset = togglePilihan(R.rset, b.dataset.r); R.sektor = R.rset.size === 1 ? [...R.rset][0] : ""; R.hal = 1; tandaiPil("akRR", R.rset); nanti(() => jalan(false)); });
    pasangHal("akRH", h => { R.hal = h; gambarRiset(true); });
    const bukaR = e => { if (e.target.closest("[data-pk],a")) return; const li = e.target.closest("[data-ri]"); if (li) sheetRiset(INTI.risetHasil[+li.dataset.ri]); };
    $("akRL").addEventListener("click", bukaR);
    $("akRL").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-ri]")) { e.preventDefault(); bukaR(e); } });
    INTI.risetSegar = () => { $("akRQ").value = R.q; R.tahun = ""; setSeg("akRU", R.urut); lP(); lK(); kabBox(); tandaiPil("akRR", R.rset); setSeg("akRS", R.sumber); jalan(false); };
    INTI.risetSegar();
  }
  let risetId = "";
  /* data tambahan karya dari OpenAlex langsung (tanpa kunci): abstrak dari indeks terbalik, topik, penulis berafiliasi, pendana, sitasi per tahun */
  const abstrakDari = ix => { if (!ix || typeof ix !== "object") return ""; const a = []; for (const [w, ps] of Object.entries(ix)) for (const p of ps) a[p] = w; return a.filter(Boolean).join(" "); };
  const ambilOA = wid => Promise.resolve(null).then(o => o && ({abstrak: abstrakDari(o.abstract_inverted_index), topik: dlist(o.topics).map(t => ({nama: t.display_name, bidang: t.field?.display_name || ""})), kunci: dlist(o.keywords).map(k => k.display_name).filter(Boolean),
    tahunan: dlist(o.counts_by_year).map(c => [c.year, c.cited_by_count]), pdf: urlOk(o.open_access?.oa_url) || "", oa: !!o.open_access?.is_oa, penulis: dlist(o.authorships).map(a => ({nama: a.author?.display_name || "", id: String(a.author?.id || "").replace("https://openalex.org/", ""), inst: dlist(a.institutions).map(i => ({nama: i.display_name, negara: i.country_code}))})),
    pendana: dlist(o.funders).map(f => f.display_name).filter(Boolean), sdg: dlist(o.sustainable_development_goals).map(g => g.display_name).filter(Boolean), rujukan: o.referenced_works_count || 0, terkait: dlist(o.related_works).length}));
  function sheetRiset(x) {
    if (!x) return;
    const u = urlOk(x.url) || urlDoi(x.doi) || urlOA(x.id), wid = String(x.id || "").match(/W\d{4,12}/)?.[0] || "", tk = risetId = wid || x.judul;
    const pk = dlist(x.pakar).map(id => INTI.peta.get(id)).filter(Boolean), nPen = Math.max(dlist(x.penulis).length, pk.length), wil = dlist(x.wilayah).filter(w => w && w.prov);
    const kepala = `<div class="ak-dkepala ak-rkepala"><div class="ak-dk-atas"><div class="ak-nama"><h2 id="akSJudul">${esc(rapiJudul(x.judul))}</h2><p>${esc([x.jurnal && rapiJurnal(x.jurnal), x.tahun].filter(Boolean).join(", "))}</p></div>
        <div class="ak-metrik ak-mt-t">${[["Kutipan", METRIK[2][3], angka(x.sitasi ?? 0)], ["Penulis", IK_ORANG, angka(nPen)], ["Pakar", IK_ORANG, angka(pk.length)], ["Tahun", IKL.tahun, x.tahun || "-"]].map(([l, d, v]) => `<div><span class="ak-mlabel">${ikon(d, "currentColor")}${l}</span><b>${esc(String(v))}</b></div>`).join("")}</div></div>
      <div class="ak-pil ak-mps">${dlist(x.sektor).map(r => pilSektor(r)).join("")}${x.oa ? '<span class="ak-mp ak-mp-sinta">Akses terbuka</span>' : ""}${u ? `<a class="ak-mp ak-mp-a" href="${esc(u)}" ${LUAR} title="Buka naskah" aria-label="Buka naskah">${ikon(IK_LUAR, "currentColor")}Buka naskah</a>` : ""}<span id="akRPdf"></span></div></div>`;
    bukaSheet("riset", kepala, () => `<div id="akRAb"></div><div id="akRAi"></div><div id="akRLain"></div><div id="akRPen"></div><div id="akRLem"></div><div id="akRPend"></div>`
      + (wil.length ? bagS("Wilayah kajian", `<div class="ak-pil ak-mps">${wil.slice(0, 12).map(w => `<span class="ak-mp">${lambangHtml(lambangUrl(String(w.prov), w.kab || ""), 14)}${esc(w.kab ? `${w.kab}, ${provT(w.prov)}` : provT(w.prov))}</span>`).join("")}</div>`) : ""));
    $("akSheet").dataset.k = "";
    /* penulis: yang ada di direktori memakai baris pakar seragam, lainnya teks biasa (diperkaya afiliasi dari OpenAlex bila tersedia) */
    const tulisPenulis = oa => { const el = $("akRPen"); if (!el) return; const pkNama = new Set(pk.map(o => o[1].toLowerCase())), ls = oa?.penulis?.length ? oa.penulis : dlist(x.penulis).map(n => ({nama: String(n), inst: []})).filter(a => a.nama);
      const lain = ls.filter(a => !pkNama.has(a.nama.toLowerCase())), kam = new Map(); ls.forEach(a => a.inst.forEach(i => { if (i.nama) kam.set(i.nama, (kam.get(i.nama) || 0) + 1); }));
      el.innerHTML = (pk.length || lain.length ? bagS(`Penulis, ${angka(ls.length || nPen)}`, `${pk.length ? `<ol class="ak-sdaftar ak-pkl ak-pkl-2s">${pk.map(o => barisPk(o)).join("")}</ol>` : ""}${lain.length ? `<ul class="ak-rpen">${lain.slice(0, 24).map(a => `<li><b>${esc(a.nama)}</b>${a.inst[0] ? `<small>${esc(potong(a.inst[0].nama, 60))}</small>` : ""}</li>`).join("")}${lain.length > 24 ? `<li><small>+${angka(lain.length - 24)} penulis lain</small></li>` : ""}</ul>` : ""}`) : "")
        ; const ll = $("akRLem"); if (ll && kam.size) ll.innerHTML = bagS(`Lembaga penulis, ${angka(kam.size)}`, `<div class="ak-ublg">${[...kam].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, c]) => `<div class="ak-ubl2">${lgoIkon(logoPemUrl(n), IK_GEDUNG, "var(--data1)")}<span><b>${esc(potong(n, 44))}</b><small>${angka(c)} penulis</small></span></div>`).join("")}</div>`); };
    tulisPenulis(null);
    if (!wid) return;
    Promise.all([fetch("/api/direktori/riset/" + wid, {credentials: "same-origin"}).then(r => r.ok ? r.json() : null).catch(() => null), ambilOA(wid)]).then(([d0, oa]) => nanti(() => {
      if (risetId !== tk || !$("akSheet").open) return;
      const d = Object.assign({}, oa || {}, d0 || {}); if (oa) { for (const f of ["abstrak", "topik", "kunci", "tahunan", "pdf"]) if (!d0 || !(d0[f]?.length)) d[f] = oa[f]; }
      const ab = $("akRAb"), ai = $("akRAi"), ln = $("akRLain"); if (!ab || !ai || !ln) return;
      if (d.abstrak) ab.innerHTML = bagS("Abstrak", `<p class="ak-rata ak-ket-t" data-st="--n:6" data-ket="1" title="Klik untuk selengkapnya">${esc(d.abstrak)}</p>`);
      if (d.ai) ai.innerHTML = bagS(`Ringkasan <span class="ak-mp ak-mp-redup">ringkasan mesin</span>`.replace(/<[^>]+>/g, "").trim(), `<p class="ak-rata">${esc(d.ai.ringkasan)}</p>${dlist(d.ai.penjelasan).length ? `<ul class="ak-rbutir">${d.ai.penjelasan.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}${d.ai.kesimpulan ? `<p class="ak-rata"><b>Kesimpulan.</b> ${esc(d.ai.kesimpulan)}</p>` : ""}<small class="ak-lper">Ringkasan mesin dari abstrak. Periksa naskah asli sebelum dikutip.</small>`);
      if (d.pdf && $("akRPdf")) $("akRPdf").innerHTML = `<a class="ak-mp ak-mp-a" href="${esc(d.pdf)}" ${LUAR} title="Unduh PDF">${ikon(IK_PDF, "currentColor")}PDF</a>`;
      ln.innerHTML = (dlist(d.tahunan).length > 1 ? bagS("Kutipan per tahun", grafik(d.tahunan, "Sitasi per tahun", "var(--meti-oranye)")) : "")
        + (dlist(d.topik).length || dlist(d.kunci).length ? bagS("Topik dan kata kunci", `<div class="ak-pil ak-mps">${dlist(d.topik).map(t => `<span class="ak-mp" title="${esc(t.bidang)}">${esc(t.nama)}</span>`).join("")}${dlist(d.kunci).slice(0, 12).map(k => `<span class="ak-mp ak-mp-redup">${esc(kapital(k))}</span>`).join("")}</div>`) : "");
      if (oa) { tulisPenulis(oa); if ($("akRPend") && oa.pendana.length) $("akRPend").innerHTML = bagS("Pendana", `<div class="ak-pil ak-mps">${oa.pendana.map(f => `<span class="ak-mp">${ikon(IK_UANG, "currentColor")}${esc(f)}</span>`).join("")}</div>`); }
    }));
  }

  /* ----- Riset: pakar per sektor, hibah, dataset (daftar bernomor generik, data statis hasil scripts/pipa/riset.mjs) ----- */
  const DR = {}, DRPER = 20;
  function bangunDaftarRiset(p, arr, c) {
    const st = DR[c.id] = {q: "", sektor: "", hal: 1, arr: arr.filter(x => x && x.nama).map(x => Object.assign(x, {_cari: c.cari(x).filter(Boolean).join(" ").toLowerCase()})), hasil: []}, n = {};
    st.arr.forEach(x => dlist(x.sektor).forEach(r => { n[r] = (n[r] || 0) + 1; }));
    p.innerHTML = `<div class="ak-saring"><div class="ak-alat">${cariKotak(c.id + "Q", c.cariLabel)}</div><div id="${c.id}C" class="ak-chip" role="group" aria-label="Sektor">${chipsSektor(Object.entries(n).sort((a, b) => b[1] - a[1]))}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="${c.id}J"></h2><ol class="ak-rlist" id="${c.id}L"></ol><nav id="${c.id}H" class="ak-hal" aria-label="Halaman ${esc(c.satuan)}" aria-live="polite"></nav></div>`;
    const gambar = gulir => { const q = st.q.toLowerCase(); st.hasil = st.arr.filter(x => (!st.sektor || dlist(x.sektor).includes(st.sektor)) && (!q || x._cari.includes(q)));
      const a = (st.hal - 1) * DRPER; $(c.id + "J").innerHTML = `<b>${angka(st.hasil.length)}</b> ${esc(c.satuan)}`;
      $(c.id + "L").innerHTML = st.hasil.length ? st.hasil.slice(a, a + DRPER).map(c.baris).join("") : `<li class="ak-khampa">Tidak ada yang cocok. Longgarkan saringan.</li>`;
      $(c.id + "H").innerHTML = navHal(st.hal, st.hasil.length, DRPER, c.id); if (gulir) gulirKe(c.id + "J"); };
    let tt = 0; $(c.id + "Q").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => { st.q = e.target.value.trim(); st.hal = 1; gambar(false); }, 250); });
    $(c.id + "C").addEventListener("click", e => { const b = e.target.closest("button[data-r]"); if (!b) return; st.sektor = b.dataset.r; st.hal = 1; setChip(c.id + "C", st.sektor); nanti(() => gambar(false)); });
    pasangHal(c.id + "H", h => { st.hal = h; gambar(true); }); gambar(false);
  }
  const barisR = (ik, j, meta, sektor, kanan) => `<li class="ak-rr2" data-st="--w0:${(SEKTOR[dlist(sektor)[0]] || [])[2] || "var(--data1)"}"><span class="ak-rr2-ik">${ikon(ik, "currentColor")}</span><div class="ak-rr2-m">${j}<div class="ak-rr2-meta">${meta}${dlist(sektor).slice(0, 3).map(r => pilSektor(r)).join("")}</div></div>${kanan}</li>`;
  const kananR = (v, l) => v != null ? `<span class="ak-rr2-k"><b>${angka(v)}</b><small>${l}</small></span>` : "";
  const karyaPakarHtml = x => x.karya_daftar ? `<details><summary>${esc(document.documentElement.lang.startsWith("id") ? "Karya di daftar riset" : "Works in the research list")} (${angka(x.n_daftar)})</summary><ul>${x.karya_daftar.map(k => `<li><a href="${esc(urlOk(k.url) || "#")}" ${LUAR}>${esc(k.judul)}</a>${k.tahun ? ", " + esc(k.tahun) : ""}</li>`).join("")}</ul></details>` : "";
  function bangunPakarRiset(p, d) { bangunDaftarRiset(p, d, {id: "akPkR", satuan: "pakar riset energi terbarukan", cariLabel: "Cari nama pakar atau kampus", cari: x => [x.nama, x.kampus, x.kota],
    baris: x => { const o = x.orang_id && INTI.peta.get(x.orang_id); return barisR(IK_ORANG, o ? `<button type="button" class="ak-rr2-pk" data-pk="${esc(x.orang_id)}" title="Buka profil pakar"><b>${esc(x.nama)}</b></button>` : `<b class="ak-rr2-j">${esc(x.nama)}</b>`,
      `${esc([x.kampus, x.kota].filter(Boolean).join(", "))}${urlOk(x.sumber_url) ? `<a class="ak-mp ak-mp-a" href="${esc(x.sumber_url)}" ${LUAR}>OpenAlex</a>` : ""}${karyaPakarHtml(x)}`, x.sektor, kananR(x.karya, "karya")); }}); }
  function bangunHibahRiset(p, d) { bangunDaftarRiset(p, d, {id: "akHbR", satuan: "pendana riset energi terbarukan", cariLabel: "Cari nama pendana", cari: x => [x.nama],
    baris: x => barisR(IK_UANG, `<b class="ak-rr2-j">${esc(x.nama)}</b>`, `${urlOk(x.sumber_url) ? `<a class="ak-mp ak-mp-a" href="${esc(x.sumber_url)}" ${LUAR}>OpenAlex</a>` : ""}`, x.sektor, kananR(x.total, "karya")) });
    p.insertAdjacentHTML("afterbegin", '<div id="akHbG"></div>');
    import("/riset_dana.js").then(m => m.gambarDana($("akHbG"), d, k => String((SEKTOR[k] || [k])[0]))).catch(() => $("akHbG").remove()); }
  function bangunDatasetRiset(p, d) { bangunDaftarRiset(p, d, {id: "akDsR", satuan: "dataset terbuka", cariLabel: "Cari dataset atau penyedia", cari: x => [x.nama, x.penyedia, x.jenis, x.cakupan],
    baris: x => barisR(IKL.jenis, `<a class="ak-rr2-j" href="${esc(urlOk(x.web) || "#")}" ${LUAR}><b>${esc(x.nama)}</b></a>`, `${esc([x.penyedia, x.jenis, x.cakupan].filter(Boolean).join(", "))}`, x.sektor, "") }); }
  let kejArr = [], kejHasil = [];
  const lokasiKej = k => [...dlist(k.kab), ...dlist(k.prov).map(provT)].filter(Boolean).join(", ");
  const pakarKej = k => dlist(k.riset?.pakar).filter(p => p && INTI.peta.has(p.id));
  function gambarKej(gulir) {
    kejHasil = kejArr.filter(k => cocokSektor(K.jset, [k.jenis]));
    const n = kejHasil.length, a = (K.hal - 1) * KPER;
    $("akKjJ").innerHTML = `<b>${angka(n)}</b> ${esc(t("dir.isu.satuan"))}${K.jenis ? ` ${esc((SEKTOR[K.jenis] || [K.jenis])[0].toLowerCase())}` : ""}${DATA._kejDiperbarui ? `<em class="ak-tanda">Diperbarui ${esc(tglID(DATA._kejDiperbarui))}</em>` : ""}`;
    $("akKjL").innerHTML = kejHasil.slice(a, a + KPER).map((k, j) => { const lok = lokasiKej(k), r = k.riset, rr = SEKTOR[k.jenis] || [], w = rr[2] || "var(--ink2)", nK = r ? (r.works_total ?? dlist(r.works).length) : 0, nP = r ? pakarKej(k).length : 0, pv0 = dlist(k.prov)[0];
      return `<article class="ak-kjk2" role="button" tabindex="0" data-kj="${a + j}" aria-label="Buka ${esc(k.nama)}" data-st="--w0:${w}">
        <div class="ak-kj2-a"><span class="ak-kj2-ik">${rr[1] ? ikon(rr[1], "var(--on-brand)") : ""}</span><span class="ak-mp ak-kj2-j">${esc((rr[0] || kapital(k.jenis || "")))}</span><span class="ak-kj2-tgl">${esc(tglID(k.tanggal) || "")}</span>${k.jejak?.kronologi?.length ? '<span class="ak-izin berlaku" title="Kronologi, dampak, pelajaran, dokumen, dan riset sesudahnya">Jejak lengkap</span>' : ""}</div>
        <h3>${esc(k.nama)}</h3>${lok ? `<p class="ak-kj2-l">${pv0 ? lambangHtml(lambangUrl(pv0, ""), 14) : ikon(IKON_PIN, "currentColor")}<span>${esc(lok)}</span></p>` : ""}
        <div class="ak-kj2-u"><div class="${nK ? "" : "nol"}">${ikon(IKL.jenis, "currentColor")}<b>${angka(nK)}</b><span>karya</span></div><div class="${nP ? "" : "nol"}">${ikon(IK_ORANG, "currentColor")}<b>${angka(nP)}</b><span>pakar</span></div>${k.n_berita != null ? `<div class="${k.n_berita ? "" : "nol"}">${ikon(VIEW.berita[1], "currentColor")}<b>${angka(k.n_berita)}</b><span>berita</span></div><div class="${k.n_proyek ? "" : "nol"}">${ikon(VIEW.proyek[1], "currentColor")}<b>${angka(k.n_proyek)}</b><span>proyek</span></div>` : ""}</div>${k.program ? `<a class="ak-kj2-p" href="/program/${esc(k.program)}">${ikon(IK_LUAR, "currentColor")}${esc(t("dir.topik.program"))}</a>` : ""}</article>`; }).join("");
    $("akKjH").innerHTML = navHal(K.hal, n, KPER, "kejadian");
    if (gulir) gulirKe("akKjJ");
  }
  /* jejak kejadian: ringkasan, angka dampak, kronologi, respons, pelajaran (berhasil, kurang, strategi berlabel analisis), dokumen, riset sesudahnya; tiap butir bersumber */
  const besar = (v, sat) => { const s = String(sat || ""), uang = /^(Rp|US\$)/.test(s); if (!uang) return `<b>${angka(v)}</b><small>${esc(s)}</small>`;
    const [b, t] = v >= 1e12 ? [1e12, "triliun"] : v >= 1e9 ? [1e9, "miliar"] : v >= 1e6 ? [1e6, "juta"] : [1, ""]; return `<b>${esc(s.split(" ")[0])} ${String(Math.round(v / b * 10) / 10).replace(".", ",")}</b><small>${t}${s.includes(" ") ? " " + esc(s.split(" ").slice(1).join(" ")) : ""}</small>`; };
  const daftarSm = (a, f) => `<ul class="ak-jj-ul">${a.map(x => `<li>${f(x)}</li>`).join("")}</ul>`;
  function jejakHtml(j) {
    if (!j) return "";
    const pl = j.pelajaran || {}, ok = dlist(pl.bagus), kr = dlist(pl.kurang), st = dlist(pl.strategi);
    const kolHtml = (judul, cls, a, f) => a.length ? `<div class="ak-jj-pl ${cls}"><h4>${judul}</h4><ol>${a.map((x, i) => `<li>${f(x, i)}</li>`).join("")}</ol></div>` : "";
    const smb = x => dlist(x.sumber).map(cip).join("");
    return (j.ringkasan ? bagS("Ringkasan", `<p class="ak-rata">${esc(j.ringkasan)}</p>`) : "")
      + (dlist(j.dampak).length ? bagS("Angka dampak", `<div class="ak-jj-dmp">${dlist(j.dampak).filter(d => Number.isFinite(d.nilai)).map(d => `<a href="${esc(urlOk(d.sumber) || "#")}" ${LUAR} title="Sumber: ${esc(hostDari2(urlOk(d.sumber) || ""))}"><strong class="ak-jj-v">${besar(d.nilai, d.satuan)}</strong><em>${esc(d.label)}</em></a>`).join("")}</div>`) : "")
      + (dlist(j.kronologi).length ? bagS("Kronologi", `<ol class="ak-linimasa ak-jj-kr">${dlist(j.kronologi).map(c => `<li><b>${esc(tglID(c.tanggal) || c.tanggal || "")}</b><span>${esc(c.teks)} ${cip(c.sumber)}</span></li>`).join("")}</ol>`) : "")
      + (dlist(j.respons).length ? bagS("Respons dan pemulihan", daftarSm(dlist(j.respons), x => `${esc(x.teks)} ${cip(x.sumber)}`)) : "")
      + (ok.length || kr.length || st.length ? bagS("Pelajaran", `<div class="ak-jj-pls">${kolHtml("Yang berhasil", "ok", ok, x => `${esc(x.teks)} ${smb(x)}`)}${kolHtml("Yang kurang", "kr", kr, x => `${esc(x.teks)} ${smb(x)}`)}${kolHtml('Strategi untuk kejadian berikutnya <em class="ak-izin contoh" title="Disusun dari butir berhasil dan kurang di sebelahnya, bukan kutipan dokumen">Analisis</em>', "st", st, x => `${esc(x.teks)}${dlist(x.dasar).length ? ` <small class="ak-lper">dasar: ${dlist(x.dasar).map(d => { const [g, n] = String(d).split(":"); return (g === "bagus" ? "berhasil " : "kurang ") + (Number(n) + 1); }).join(", ")}</small>` : ""}`)}</div>`) : "")
      + (dlist(j.dokumen).length ? bagS("Dokumen kaji cepat dan evaluasi", daftarBkr(dlist(j.dokumen).map(q => barisKaya({attr: hrefAttr(urlOk(q.url)), logo: lgoIkon([], IKJ, "var(--data1)"), nama: q.judul, pil: pilJenis(q.jenis) + (q.tahun ? pilMiniHtml(IKL.tahun, String(q.tahun)) : "") + (q.penerbit ? `<span class="ak-lper">${esc(q.penerbit)}</span>` : "")})))) : "")
      + (dlist(j.riset).length ? bagS("Riset kunci sesudah kejadian", `<ol class="ak-jj-rs">${dlist(j.riset).map(w => `<li><div class="ak-jj-rsk">${tautanLuarHtml(urlOk(w.url), `<b>${esc(w.judul)}</b>`) || `<b>${esc(w.judul)}</b>`}<small>${esc(w.penulis || "")}${w.tahun ? ", " + esc(w.tahun) : ""}</small></div>${w.temuan ? `<p>${esc(w.temuan)}</p>` : ""}</li>`).join("")}</ol>`) : "");
  }
  function sheetKej(k) {
    const lok = lokasiKej(k), r = k.riset, rr = SEKTOR[k.jenis] || [], prv = dlist(k.prov).map(String);
    const kepala = `<div class="ak-dkepala"><div class="ak-dk-atas"><span class="ak-kj2-ik" data-st="--w0:${rr[2] || "var(--ink2)"};width:44px;height:44px">${rr[1] ? ikon(rr[1], "var(--on-brand)") : ""}</span><div class="ak-nama"><h2 id="akSJudul">${esc(k.nama)}</h2><p>${esc(tglID(k.tanggal))}${lok ? (k.tanggal ? ", " : "") + esc(lok) : ""}</p></div></div><div class="ak-pil">${pilSektor(k.jenis)}</div></div>`;
    bukaSheet("kejadian", kepala, () => {
      const pk = r ? pakarKej(k).slice(0, 10) : [], kr = r ? dlist(r.works).toSorted((a, b) => (b.sitasi || 0) - (a.sitasi || 0)).slice(0, 10) : [];
      const sama = INTI.semua.filter(o => o[3].includes(k.jenis)), prov = sama.filter(o => prv.includes(String(provO(o)))).sort((a, b) => b[4] - a[4]).slice(0, 6), pakarId = new Set(pk.map(q => q.id)), nas = sama.filter(o => !pakarId.has(o[0]) && !prov.includes(o)).sort((a, b) => b[4] - a[4]).slice(0, 5);
      const lb = INTI.lbArr.filter(x => x.kategori !== "penerbit" && prv.includes(String(x.prov))).slice(0, 8);
      return jejakHtml(k.jejak) + (kr.length ? bagS(`Karya riset tertaut, ${angka(r.works_total ?? dlist(r.works).length)}`, `<ol class="ak-karya">${kr.map(w => barisKarya({url: urlDoi(w.doi) || urlOA(w.id), judul: w.judul, tahun: w.tahun, terbitan: w.jurnal, sitasi: w.sitasi})).join("")}</ol>`) : "")
        + (pk.length ? bagS("Pakar penulis di direktori", `<ol class="ak-sdaftar ak-pkl ak-pkl-2s">${pk.map(p => barisPk(INTI.peta.get(p.id))).join("")}</ol>`) : "")
        + (prov.length ? bagS(`Pakar ${esc((rr[0] || k.jenis || "").toLowerCase())} di provinsi ini`, `<ol class="ak-sdaftar ak-pkl ak-pkl-2s">${prov.map(o => barisPk(o)).join("")}</ol>`) : "")
        + (nas.length ? bagS(`Pakar ${esc((rr[0] || k.jenis || "").toLowerCase())} teratas nasional`, `<ol class="ak-sdaftar ak-pkl ak-pkl-2s">${nas.map(o => barisPk(o)).join("")}</ol>`) : "")
        + (lb.length ? bagS("Lembaga di lokasi", daftarBkr(lb.map(x => barisLb(x)))) : "") + '<div id="akKjPl"></div><div id="akKjSd"></div><div id="akKjBr"></div><div id="akKjDk"></div>';
    });
    $("akSheet").dataset.k = ""; const tk = INTI.tokenS;
    ambilData("temuan_riset").then(T => { const h = T ? pilarRiset(T.kejadian?.[k.id], T, "Temuan riset tentang kejadian ini") : ""; if (h) isiNanti(() => tk === INTI.tokenS, "akKjPl", h); });
    ambilData("sistem_data").then(d => { const a = dlist(Array.isArray(d) ? d : d?.sistem).filter(q => strs(q.sektor).includes(k.jenis)).slice(0, 6); if (a.length) isiNanti(() => tk === INTI.tokenS, "akKjSd", bagS(`Sistem data untuk ${esc((rr[0] || k.jenis || "").toLowerCase())}`, daftarBkr(a.map(q => barisSd(q))))); });
    ambilData("berita").then(d => { const tok = nrm(k.nama).split(" ").filter(w => w.length >= 5), a = dlist(Array.isArray(d) ? d : d?.berita).filter(b => tok.some(t => nrm(b.judul).includes(t))).slice(0, 5); if (a.length) isiNanti(() => tk === INTI.tokenS, "akKjBr", bagS("Berita terkait", `<ul class="ak-brt">${a.map(brtBaris).join("")}</ul>`)); });
    ambilData("dokumen").then(d => { const a = dlist(Array.isArray(d) ? d : d?.dokumen).filter(q => wilDok(q).some(w => prv.includes(String(w.prov))) && /renkon|laporan|kajian|RPB|krb/i.test(String(q.jenis))).slice(0, 5); if (a.length) isiNanti(() => tk === INTI.tokenS, "akKjDk", bagS("Dokumen terkait", daftarBkr(a.map(q => barisKaya({attr: hrefAttr(urlOk(q.url)), logo: lgoIkon([], IKJ, "var(--data1)"), nama: q.judul, pil: pilJenis(q.jenis) + (q.tahun ? pilMiniHtml(IKL.tahun, String(q.tahun)) : "")}))))); });
  }
  function bangunKej(p, d) {
    DATA._kejDiperbarui = d.diperbarui || "";
    kejArr = dlist(d.kejadian).filter(k => k && k.nama).sort((a, b) => String(b.tanggal || "").localeCompare(String(a.tanggal || "")));
    const n = {}; kejArr.forEach(k => { if (k.jenis) n[k.jenis] = (n[k.jenis] || 0) + 1; });
    p.innerHTML = `<div class="ak-saring"><div id="akKjC" class="ak-chip" role="group" aria-label="Sektor">${chipsSektor(Object.entries(n).sort((a, b) => b[1] - a[1]))}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akKjJ"></h2><div class="ak-kjgrid" id="akKjL"></div><nav id="akKjH" class="ak-hal" aria-label="Halaman kejadian" aria-live="polite"></nav></div>`;
    $("akKjC").addEventListener("click", e => { const b = e.target.closest("button[data-r]"); if (!b) return; K.jset = togglePilihan(K.jset, b.dataset.r); K.jenis = K.jset.size === 1 ? [...K.jset][0] : ""; K.hal = 1; tandaiPil("akKjC", K.jset); nanti(() => gambarKej(false)); });
    pasangHal("akKjH", h => { K.hal = h; gambarKej(true); });
    const buka1 = e => { if (e.target.closest("a")) return; const c = e.target.closest("[data-kj]"); if (c && kejHasil[+c.dataset.kj]) sheetKej(kejHasil[+c.dataset.kj]); };
    $("akKjL").addEventListener("click", buka1);
    $("akKjL").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset.kj != null) { e.preventDefault(); buka1(e); } });
    tandaiPil("akKjC", K.jset); gambarKej(false);
  }
  function sheetPs(x0) {
    const x = x0.induk && INDUK_PS[x0.induk] && !INTI.perK[x0.induk] ? {...x0, induk: INDUK_PS[x0.induk]} : x0, web = urlOk(x.web), em = emailOk(x.email) ? x.email : "", tel = typeof x.telepon === "string" ? x.telepon.trim() : "", fk = dlist(x.fokus), rk = fk.map(f => Object.keys(SEKTOR).find(r => (SEKTOR[r][0] || "").toLowerCase() === String(f).toLowerCase())).filter(Boolean);
    const kepala = `<div class="ak-dkepala"><div class="ak-dk-atas">${x.induk ? logoKecil(x.induk) : ""}<div class="ak-nama"><h2 id="akSJudul">${esc(x.nama)}${x.singkatan ? ` <small>(${esc(x.singkatan)})</small>` : ""}</h2><p>${x.induk ? `<button type="button" class="ak-pk" data-kp="${esc(x.induk)}">${esc(x.induk)}</button>` : ""}${x.kota ? `, ${esc(x.kota)}` : ""}</p></div></div><div class="ak-pil ak-mps">${fk.map(pilFokus).join("")}${web ? `<a class="ak-mp ak-mp-a" href="${esc(web)}" ${LUAR}>${ikon(IKON_WEB, "currentColor")}${esc(hostDari2(web))}</a>` : ""}${em ? `<a class="ak-mp ak-mp-a" href="mailto:${esc(em)}" title="${esc(em)}">${ikon(IKON_MAIL, "currentColor")}Email</a>` : ""}${tel ? `<a class="ak-mp ak-mp-a" href="${esc(telHref(tel))}">${ikon(IK_TEL, "currentColor")}${esc(telF(tel))}</a>` : ""}</div></div>`;
    bukaSheet("detail", kepala, () => {
      const pk = x.induk ? INTI.semua.filter(o => o[2] === x.induk && (!rk.length || o[3].some(r => rk.includes(r)))).sort((a, b) => b[4] - a[4]).slice(0, 8) : [];
      return (pk.length ? bagB(`Pakar kampus ini dengan sektor yang cocok, ${angka(pk.length)} orang`, `<ol class="ak-sdaftar ak-pkl ak-pkl-2s">${pk.map(o => barisPk(o)).join("")}</ol>`) : "") + '<div id="akPsAs"></div><div id="akPsIn"></div>';
    });
    $("akSheet").dataset.k = ""; const tk = INTI.tokenS;
    if (x.induk) { ambilData("aset_riset").then(d => { const a = dlist(d).filter(q => q && nrm(String(q.pemilik || "")).includes(nrm(x.induk))); if (a.length) isiNanti(() => tk === INTI.tokenS, "akPsAs", bagB(`Aset riset kampus ini, ${angka(a.length)}`, `<div class="ak-psgrid">${a.slice(0, 6).map(kartuAs).join("")}</div>`)); });
      ambilData("inovasi").then(d => { const a = dlist(Array.isArray(d) ? d : d?.inovasi).filter(q => dlist(q.pembuat).some(b => b.nama && nrm(b.nama).includes(nrm(x.induk)))); if (a.length) isiNanti(() => tk === INTI.tokenS, "akPsIn", bagB(`Inovasi kampus ini, ${angka(a.length)}`, daftarBkr(a.slice(0, 8).map(q => barisInovasi(q))))); }); }
  }
  function bangunPs(p, d) {
    INTI.psArr = d.filter(x => x && x.nama && x.nama_terverifikasi === true);
    if (!INTI.psArr.length) throw new Error("kosong");
    const n = {}; INTI.psArr.forEach(x => { n[x.prov || ""] = (n[x.prov || ""] || 0) + 1; });
    p.innerHTML = `${segHtml("akPS", "Tampilan pusat studi", [["pusat", "Pusat studi", IK_KAMPUS], ["aset", "Aset riset", KAT.riset[1]]])}<div id="akPsA" class="ak-tampilan"></div><div id="akPsB" class="ak-tampilan" hidden></div>`;
    $("akPS").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (b) subPs(b.dataset.v); });
    const bukaPs = e => { if (e.target.closest("a, button")) return; const c = e.target.closest("[data-ps]"); if (c && INTI.psArr[+c.dataset.ps]) sheetPs(INTI.psArr[+c.dataset.ps]); };
    p.addEventListener("click", bukaPs); p.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset?.ps != null) { e.preventDefault(); bukaPs(e); } });
    INTI.asSiap = false;
    $("akPsA").innerHTML = `<div class="ak-saring"><div class="ak-baris">${htmlPilih("akPP", IKON_PIN, "Cari provinsi")}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akPJ"></h2><div id="akPL"></div></div>`;
    msPilih("akPP", "ps", "prov", {semua: "Semua provinsi", opsi: () => Object.entries(n).filter(([v]) => v).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, provT(v), c])});
    $("akPL").addEventListener("click", e => { const kp = e.target.closest("[data-kp]"); if (kp) profilKampus(kp.dataset.kp); });
    gambarPs(); subPs(psSub);
  }
  function sheetAs(a) {
    const web = urlOk(a.web), em = emailOk(a.kontak?.email) ? a.kontak.email : "", tel = typeof a.kontak?.telepon === "string" ? a.kontak.telepon.trim() : "", lok = [a.kota, provT(a.prov)].filter(Boolean).join(", "), lay = a.layanan ? (typeof a.layanan === "string" ? a.layanan : strs(a.layanan).join(", ")) : "";
    bukaSheet("detail", `<div class="ak-dkepala"><div class="ak-dk-atas">${lgoIkon(logoPemilik(a.pemilik).concat(logoPemUrl(a.pemilik)), KAT.riset[1], "var(--data2)")}<div class="ak-nama"><h2 id="akSJudul">${esc(a.nama)}</h2><p>${(() => { const l = lbDariNama(a.pemilik), kp = !l && kampusDariNama(a.pemilik); return l ? `<button type="button" class="ak-pk" data-lb="${esc(l.id)}">${esc(a.pemilik)}</button>` : kp ? `<button type="button" class="ak-pk" data-kp="${esc(kp)}">${esc(a.pemilik)}</button>` : esc(a.pemilik || ""); })()}${a.unit ? `, ${esc(a.unit)}` : ""}</p></div></div><div class="ak-pil ak-mps">${pilMiniHtml(ikAset(a.jenis), kapital(a.jenis || "aset"), "var(--data2)")}${lok ? pilMiniHtml(IKON_PIN, lok) : ""}${strs(a.sektor).map(r => pilSektor(r)).join("")}${web ? `<a class="ak-mp ak-mp-a" href="${esc(web)}" ${LUAR}>${ikon(IKON_WEB, "currentColor")}${esc(hostDari2(web))}</a>` : ""}${em ? `<a class="ak-mp ak-mp-a" href="mailto:${esc(em)}">${ikon(IKON_MAIL, "currentColor")}Email</a>` : ""}${tel ? `<a class="ak-mp ak-mp-a" href="${esc(telHref(tel))}">${ikon(IK_TEL, "currentColor")}${esc(telF(tel))}</a>` : ""}</div></div>`,
      () => (lay ? bagB("Layanan", `<p class="ak-rata">${esc(lay)}</p>`) : "") + (a.guna_energi ? bagB("Berguna untuk", `<p class="ak-rata">${esc(a.guna_energi)}</p>${a.guna_ket ? `<small class="ak-lper">${esc(a.guna_ket)}</small>` : ""}`) : "") + (a.diperiksa ? bagB("Pemeriksaan", lbPeriksa(a)) : ""));
    $("akSheet").dataset.k = "";
  }
  function bangunAset(el) {
    if (INTI.asSiap) return; INTI.asSiap = true; el.innerHTML = hantuHtml;
    ambilData("aset_riset").then(d => nanti(() => {
      if (!Array.isArray(d) || !d.length) { INTI.asSiap = false; el.innerHTML = kosongHtml("Aset riset"); return; }
      INTI.asArr = d.filter((a, i, arr) => a && a.nama && arr.findIndex(b => b && nrm(b.nama) === nrm(a.nama) && nrm(b.kota || "") === nrm(a.kota || "")) === i).map(a => Object.assign(a, {prov: a.prov == null ? "" : String(a.prov), _cari: [a.nama, a.jenis, a.pemilik, a.unit, a.kota, typeof a.layanan === "string" ? a.layanan : strs(a.layanan).join(" ")].filter(Boolean).join(" ").toLowerCase()}));
      const hit = f => { const n = {}; INTI.asArr.forEach(a => { const k = f(a); if (k) n[k] = (n[k] || 0) + 1; }); return n; }, nJ = hit(a => a.jenis), nP = hit(a => a.prov), nM = hit(a => a.pemilik);
      el.innerHTML = `<div class="ak-saring"><div class="ak-alat">${cariKotak("akAsQ", "Cari nama alat, pemilik, atau layanan")}</div>
        <div class="ak-baris ak-baris4">${htmlPilih("akAsRp", IK_SEMUA, "Cari sektor")}${htmlPilih("akAsJn", IKL.jenis, "Cari jenis")}${htmlPilih("akAsP", IKON_PIN, "Cari provinsi")}${htmlPilih("akAsM", IK_GEDUNG, "Cari pemilik")}</div></div>
        <div class="ak-hasil"><h2 class="ak-judulv" id="akAsJ"></h2><div id="akAsL"></div><nav id="akAsH" class="ak-hal" aria-label="Halaman daftar aset" aria-live="polite"></nav></div>`;
      const jalan = () => { const t = ++INTI.astok; nanti(() => { if (t === INTI.astok) gambarAs(false); }); }, ubah = (k, v) => { AS[k] = v; AS.hal = 1; jalan(); };
      msPilih("akAsJn", "as", "jenis", {semua: "Semua jenis", opsi: () => Object.entries(nJ).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, kapital(v), c])});
      msPilih("akAsP", "as", "prov", {semua: "Semua provinsi", opsi: () => Object.entries(nP).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, provT(v), c])});
      msPilih("akAsRp", "as", "sektor", {ik: k => SEKTOR[k] ? [SEKTOR[k][1], SEKTOR[k][2]] : null, semua: "Semua sektor", opsi: () => Object.entries(hit(a => strs(a.sektor))).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, (SEKTOR[v] || [v])[0], c])});
      msPilih("akAsM", "as", "pemilik", {lg: logoPemilik, semua: "Semua pemilik", opsi: () => Object.entries(nM).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, v, c])});
      let tt = 0; $("akAsQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => ubah("q", e.target.value.trim()), 250); });
      pasangHal("akAsH", h => { AS.hal = h; gambarAs(true); });
      const bukaAs = e => { if (e.target.closest("a, button, [data-ket]")) return; const c = e.target.closest("[data-as]"); if (c && INTI.asArr[+c.dataset.as]) sheetAs(INTI.asArr[+c.dataset.as]); };
      $("akAsL").addEventListener("click", bukaAs); $("akAsL").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.dataset?.as != null) { e.preventDefault(); bukaAs(e); } });
      gambarAs(false); }));
  }
  let psSub = "pusat";
  function subPs(v) { psSub = v; setSeg("akPS", v); $("akPsA").hidden = v !== "pusat"; $("akPsB").hidden = v !== "aset"; if (v === "aset") nanti(() => bangunAset($("akPsB"))); }
  /* ----- temuan riset per empat pilar (prediksi, penanganan, teknologi, dampak) dari pembacaan mendalam abstrak karya pakar ----- */
  const PILAR = [["prediksi", "Prediksi", IK_BAR, "var(--data5)"], ["penanganan", "Penanganan", IK_ORANG, "var(--ok)"], ["teknologi", "Teknologi dan inovasi", '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>', "var(--line-ctl)"], ["dampak", "Dampak", IK_GEDUNG, "var(--bad)"]];
  function pilarRiset(ids, T, judul) {
    const m = T._m ||= new Map(dlist(T.temuan).map(x => [x.id, x])), a = [...new Set(dlist(ids))].map(i => m.get(i)).filter(Boolean)
      .sort((x, y) => ({tinggi: 0, sedang: 1, rendah: 2}[x.kualitas] ?? 3) - ({tinggi: 0, sedang: 1, rendah: 2}[y.kualitas] ?? 3) || (y.tahun || 0) - (x.tahun || 0));
    if (!a.length) return "";
    const blok = ([k, l, ik, w]) => { const b = a.filter(x => x.pilar.includes(k)).slice(0, 4); if (!b.length) return "";
      return `<div class="ak-pilar"><h4 data-st="--w0:${w}">${ikon(ik, w)}${esc(l)} <small class="ak-hit">${angka(a.filter(x => x.pilar.includes(k)).length)}</small></h4><ul class="ak-lsumber">${b.map(x => {
        const ang = k === "prediksi" || k === "dampak" ? dlist(x.angka).filter(n => k === "prediksi" ? n.jenis !== "statistik" : n.jenis === "statistik").slice(0, 2) : [];
        const pk = dlist(x.pakar).map(i => INTI.peta.get(i)).filter(Boolean).slice(0, 2);
        return `<li>${esc(k === "teknologi" && x.teknologi ? x.teknologi : k === "penanganan" && x.rekomendasi ? x.rekomendasi : x.temuan)}${ang.length ? `<br><span class="ak-pil">${ang.map(n => pilMiniHtml(ik, `${n.besaran}: ${n.nilai}${n.satuan ? " " + n.satuan : ""}`, w)).join("")}</span>` : ""}<br><small class="ak-lper">${urlOk(x.doi) ? tautanLuarHtml(urlOk(x.doi), esc(x.judul)) : esc(x.judul)}${x.tahun ? `, ${esc(x.tahun)}` : ""}${pk.length ? ", " + pk.map(o => `<button type="button" class="ak-rk-b" data-pk="${esc(o[0])}">${esc(o[1])}</button>`).join(", ") : ""}</small></li>`; }).join("")}</ul></div>`; };
    return `<section class="ak-dbagian"><div class="ak-disi"><h3>${esc(judul)} <small class="ak-hit">${angka(a.length)}</small></h3><div class="ak-pilar-g">${PILAR.map(blok).join("")}</div><small class="ak-lper">Ringkasan ditulis ulang dari abstrak karya pakar direktori (OpenAlex); angka hanya yang disebut penulis dan belum diuji di sistem ini; klik judul untuk membaca karyanya</small></div></section>`;
  }
  return {bangunRiset, bangunKej, bangunPs, bangunPakarRiset, bangunHibahRiset, bangunDatasetRiset, sheetRiset, sheetKej, sheetPs};
}
