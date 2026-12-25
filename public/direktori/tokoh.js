/* /direktori, modul "tokoh": tokoh (kartu, daftar, lembar).
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, DATA, IKL, IKON_WEB, IKP, IK_GEDUNG, IK_LUAR, IK_ORANG, LUAR, afilAttr, angka, barisTkRow, bersihWiki, buka, bukaSheet, chainLogo, cip, dlist, esc, fotoTk, hostDari2, ikon, isiNanti, judulJalur, koreksiBtn, lbDulu, lgoIkon, logoLb, logoPemUrl, medsosPasang, namaLb, nrm, pakarSama, pilMini, pilSektor, pilWilayah, srcIkon, strs, t, terhubungDi, tglID, tutupSheet, urlHost, urlOk, yakinOrang} = INTI;
  const kItem = (x, butir, ik, lab, href, teks) => `<span class="ak-kt"><a class="ak-lnk" href="${esc(href)}"${href.startsWith("http") ? " " + LUAR : ""}>${ikon(ik, "currentColor")}<em>${lab}</em>${esc(teks)}</a></span>`;
  /* PROFIL ORANG: satu wadah dua kolom; kepala (foto, jabatan kini + logo, lencana, 4 ubin nyata), kolom utama (ringkasan, jabatan, pendidikan, kiprah, berita, acara), kolom samping (organisasi, rekan, keahlian, sumber). Bagian tanpa data tidak dirender. */
  const jmGet = u => (DATA["j:" + u] ||= fetch(u, {credentials: "same-origin"}).then(r => r.ok ? r.json() : null).catch(() => null));
  const jmBag = (judul, isi, id) => isi ? `<section class="jm-pb"${id ? ` id="${id}"` : ""}><h3>${esc(judul)}</h3>${isi}</section>` : "";
  const jmOrgPendek = n => String(n || "").replace(/^PT\s+/i, "").replace(/\s*\((Persero|Tbk)\)/gi, "").replace(/\s+Tbk\.?$/i, "").trim();
  const jmThn = v => String(v || "").slice(0, 4);
  const jmRiwayat = x => dlist(x.riwayat).filter(r => r && (r.jabatan || r.lembaga)).toSorted((p, q) => (!q.selesai - !p.selesai) || (+jmThn(q.mulai) || 0) - (+jmThn(p.mulai) || 0));
  const jmLini = (a, tanpaTahun) => `<ol class="jm-lini">${a.map(r => `<li${r.th ? "" : ' class="tanpa"'}>${r.th ? `<span class="jm-th">${esc(r.th)}</span>` : ""}<div><span class="jm-lj"><b>${esc(r.judul)}</b>${r.kini ? `<span class="ak-izin berlaku">${esc(t("dir.pr.kini"))}</span>` : ""}${r.badge ? `<span class="ak-izin">${esc(r.badge)}</span>` : ""}</span>${r.sub || ""}</div>${r.src || ""}</li>`).join("")}</ol>`;
  const jmSumber = (urls, org) => { const m = new Map(); urls.forEach(u => { u = urlOk(u); if (u) m.set(u.replace(/\/$/, ""), u); });
    return m.size ? `<ul class="ak-sumb jm-sumb">${[...m.values()].map(u => { const h = hostDari2(u); let j = judulJalur(u); if (j && org && /^(jajaran|direksi|dewan|profil|tentang|pimpinan)/i.test(j) && !j.toLowerCase().includes(org.toLowerCase())) j += " " + org;
      return `<li><a href="${esc(u)}" ${LUAR} title="${esc(u)}">${ikon('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>', "currentColor")}<b>${esc(h || u)}</b><span>${esc(j)}</span>${ikon(IK_LUAR, "currentColor")}</a></li>`; }).join("")}</ul>` : ""; };
  /* revisi oleh yang bersangkutan: tanggal pil + tombol klaim/perbaiki (klaim akun sendiri dari /api/portal/orang-saya, sekali) */
  const tglRevisi = v => { const n = Number(v), d = n ? new Date(n < 1e11 ? n * 1000 : n) : new Date(String(v || "")); return isNaN(d) ? "" : tglID(d.toISOString().slice(0, 10)); };
  let KLAIM_SAYA = null; const klaimSaya = () => KLAIM_SAYA ||= fetch("/api/portal/orang-saya", {credentials: "same-origin"}).then(r => r.ok ? r.json() : null).then(d => d?.klaim || null).catch(() => null);
  function aksiKlaim(x) { klaimSaya().then(k => { const h = $("akSIsi")?.querySelector(".ak-nama"); if (!h || h.querySelector(".jm-rv-aksi")) return;
    const milik = k && k.status === "setuju" && k.orang_id === x.id, aktif = k && (k.status === "baru" || k.status === "setuju");
    if (!milik && (x._revisi || aktif)) return;
    h.insertAdjacentHTML("beforeend", `<a class="jm-tbl jm-tbl-kecil jm-rv-aksi" href="${milik ? "/profil-saya" : "/profil-saya?klaim=" + encodeURIComponent(x.id)}">${ikon(IK_ORANG, "currentColor")}<span>${esc(t(milik ? "dir.rv.perbaiki" : "dir.rv.ini"))}</span></a>`); }); }
  function tampilTk(x, srcs, web) {
    const pendek = jmOrgPendek(x.lembaga), lem = (x.lembaga_id && INTI.lbMap.get(x.lembaga_id)) || (x.lembaga && INTI.lbArr.find(y => namaLb(y).includes(nrm(x.lembaga)))), af = x.afil, ri = jmRiwayat(x), tkId = INTI.tokenS + 1;
    const lgo = e => lgoIkon(chainLogo({id: e.id, nama: e.nama}), IK_GEDUNG, "var(--data1)", 1), nm = nrm(x.nama), duaKata = nm.split(" ").length >= 2;
    const orgBtn = lem ? `<button type="button" class="jm-pk-org" data-lb="${esc(lem.id)}">${logoLb(lem).replace('class="ak-lgo"', 'class="ak-lgo kecil"')}<span>${esc(x.lembaga)}</span></button>` : x.lembaga ? `<span class="jm-pk-org">${esc(x.lembaga)}</span>` : "";
    const ubin = [["jab", t("dir.pr.u.jabatan"), IK_ORANG, ri.length], ["org", t("dir.pr.u.org"), IK_GEDUNG, af ? af.semua.length : 0], ["brt", t("dir.pr.u.berita"), IKP.berita, 0], ["acr", t("dir.pr.u.acara"), IKL.tahun, 0]];
    const u = web, ub = r => `<div id="akPrU${r[0]}"${r[3] ? "" : " hidden"}><span class="ak-mlabel">${ikon(r[2], "currentColor")}${esc(r[1])}</span><b>${angka(r[3])}</b></div>`;
    const kepala = `<div class="ak-dkepala jm-pk"><div class="jm-pk-atas"><div class="jm-pk-foto">${fotoTk(x, true)}</div><div class="ak-nama"><h2 id="akSJudul">${esc(x.nama)}${x.gelar_awal ? `<span class="jm-gelar">, ${esc(x.gelar_awal)}</span>` : ""}</h2>${x.peran ? `<p class="jm-pk-j">${esc(x.peran)}</p>` : ""}${orgBtn}<div class="ak-pil">${x.status === "menjabat" ? pilMini(IK_ORANG, t("dir.pr.menjabat")) : ""}${x.kelompok_label ? pilMini(IKL.jenis, x.kelompok_label) : ""}${x.meti ? pilMini(IK_ORANG, "METI") : ""}${x._revisi ? pilMini(IK_ORANG, t("dir.rv.pil", {tgl: tglRevisi(x._revisi.diubah)})) : ""}${pilWilayah(x)}${strs(x.sektor).map(r => pilSektor(r)).join("")}</div></div><div class="ak-pojok">${u ? `<a class="ak-ib" href="${esc(u)}" ${LUAR} title="${esc(t("dir.pr.situs"))}" aria-label="${esc(t("dir.pr.situs"))}">${ikon(IK_LUAR, "currentColor")}</a>` : ""}${koreksiBtn("tokoh", x.id)}</div></div><div class="ak-metrik ak-mt-t jm-pk-u">${ubin.map(ub).join("")}</div><div class="ak-korw"></div></div>`;
    /* ringkasan 2 sampai 4 kalimat, semuanya dari fakta bersumber di baris orang */
    const bag = [], lain = af ? af.semua.filter(e => nrm(e.nama) !== nrm(x.lembaga)).map(e => e.nama) : [];
    bag.push(x.ringk || (x.peran && x.lembaga ? t(x.status === "menjabat" ? "dir.pr.r1" : "dir.pr.r1b", {nama: x.nama, jabatan: x.peran, org: x.lembaga}) : x.lembaga ? t("dir.pr.r1c", {nama: x.nama, org: x.lembaga}) : ""));
    if (lain.length) bag.push(t("dir.pr.r2", {n: angka(lain.length + 1), lain: lain.slice(0, 2).join(", ")}));
    if (x.wilayah?.label) bag.push(t("dir.pr.r3", {w: x.wilayah.label}));
    const tgl = x.diperiksa ? tglID(x.diperiksa) : "", h0 = hostDari2(urlOk(dlist(x.sumber)[0]?.url) || "");
    if (tgl && h0) bag.push(t("dir.pr.r4", {tgl, host: h0}));
    const ring = bag.filter(Boolean).join(" ");
    const riw = ri.map(r => { const y = r.lembaga && INTI.lbArr.find(z => namaLb(z).includes(nrm(r.lembaga))), lg = y ? logoLb(y).replace('class="ak-lgo"', 'class="ak-lgo kecil"') : (r.lembaga && logoPemUrl(r.lembaga).length ? lgoIkon(logoPemUrl(r.lembaga), IK_GEDUNG, "var(--data1)", 1) : ""), kini = !r.selesai, a1 = jmThn(r.mulai), a2 = jmThn(r.selesai), su = urlOk(r.sumber_url);
      return {th: a1 ? a1 + (kini || a2 === a1 || !a2 ? "" : " – " + a2) : "", judul: r.jabatan || "", kini, sub: r.lembaga ? `<span class="ak-riw-l">${lg}${y ? `<button type="button" class="ak-pk" data-lb="${esc(y.id)}">${esc(r.lembaga)}</button>` : esc(r.lembaga)}</span>` : "", src: su ? `<a class="ak-riw-s" href="${esc(su)}" ${LUAR} title="${esc(t("dir.pr.sumber"))}: ${esc(hostDari2(su))}" aria-label="${esc(t("dir.pr.sumber"))}: ${esc(hostDari2(su))}">${srcIkon}</a>` : ""}; });
    const pdd = dlist(x.pendidikan).filter(r => r && (r.institusi || r.bidang)).toSorted((p, q) => (+jmThn(q.selesai || q.mulai) || 0) - (+jmThn(p.selesai || p.mulai) || 0)).map(r => { const y = r.institusi && INTI.lbArr.find(z => namaLb(z).includes(nrm(r.institusi))), a1 = jmThn(r.mulai), a2 = jmThn(r.selesai);
      return {th: a2 && a2 !== a1 ? (a1 ? a1 + " – " + a2 : a2) : a1, judul: [r.jenjang, r.bidang].filter(Boolean).join(", "), badge: r.gelar || "", sub: r.institusi ? `<span class="ak-riw-l">${y ? `<button type="button" class="ak-pk" data-lb="${esc(y.id)}">${esc(r.institusi)}</button>` : esc(r.institusi)}</span>` : "", src: urlOk(r.sumber_url) ? `<a class="ak-riw-s" href="${esc(urlOk(r.sumber_url))}" ${LUAR} aria-label="${esc(t("dir.pr.sumber"))}">${srcIkon}</a>` : ""}; });
    const kip = dlist(x.kiprah).toSorted((p, q) => (+q.tahun || 0) - (+p.tahun || 0)).map(k => ({th: k.tahun ? String(k.tahun) : "", judul: bersihWiki(k.teks), sub: cip(k.sumber_url)}));
    const orgs = af && af.semua.length > 1 ? `<ul class="jm-orgl">${af.semua.map(e => `<li><button type="button" class="jm-org" ${afilAttr(e)}>${lgo(e)}<span><b>${esc(e.nama)}</b>${e.jab || !e.kini ? `<small>${esc([e.jab, e.kini ? "" : t("dir.af.dulu")].filter(Boolean).join(", "))}</small>` : ""}</span></button></li>`).join("")}</ul>` : "";
    const rekan = INTI.tkArr.filter(y => y.id !== x.id && ((x.lembaga_id && y.lembaga_id === x.lembaga_id) || (!x.lembaga_id && x.lembaga && y.lembaga === x.lembaga))).sort((p, q) => !!urlOk(q.foto_url) - !!urlOk(p.foto_url)).slice(0, 6);
    const rk = rekan.length ? `<ol class="ak-sdaftar ak-pkl jm-rekan">${rekan.map(y => barisTkRow(y, `data-tks="${esc(y.id)}"`)).join("")}</ol>` : "";
    const ahli = strs(x.sektor).length ? `<div class="ak-pil">${strs(x.sektor).map(r => pilSektor(r)).join("")}</div>` : "";
    const sum = jmSumber([...srcs, ...dlist(x.tautan).map(q => q.url), ...ri.map(r => r.sumber_url)], pendek);
    bukaSheet("tokoh", kepala, () => `<div class="jm-prof"><div class="jm-pu">${jmBag(t("dir.pr.ringkasan"), ring ? `<p class="jm-ring">${esc(ring)}</p>` : "")}${jmBag(t("dir.pr.jabatan"), riw.length ? jmLini(riw) : "")}${jmBag(t("dir.pendidikan"), pdd.length ? jmLini(pdd) : "")}${jmBag(t("dir.pr.kiprah"), kip.length ? jmLini(kip) : "")}<div id="akPrBrt"></div><div id="akPrAcr"></div></div><aside class="jm-ps">${jmBag(t("dir.pr.org"), orgs)}${jmBag(t("dir.pr.rekan"), rk)}${jmBag(t("dir.pr.ahli"), ahli)}${jmBag(t("dir.pr.sumber"), sum)}</aside></div>`);
    aksiKlaim(x);
    const namaSurat = $("akSIsi")?.querySelector(".ak-nama"); import("/inti/surat.js").then(m => m.pasangTombolSurat(namaSurat, "orang:" + x.id, "jm-tbl jm-tbl-kecil")).catch(() => {}); // hanya bila profil sudah diklaim akun
    /* riwayat perubahan profil (G1): "Diperbarui" + tombol Riwayat di bawah nama */
    import("/inti/riwayat.js").then(m => { const h = $("akSIsi").querySelector(".ak-nama"); if (h && !h.querySelector(".jm-rw")) { h.insertAdjacentHTML("beforeend", m.diperbaruiHtml({jenis: "orang", id: x.id, nama: x.nama, tgl: x.diperiksa || ""})); m.pasangRiwayat($("akSIsi")); } }).catch(() => {});
    $("akSheet").dataset.k = ""; terhubungDi("T:" + x.id); const tk = INTI.tokenS, hidup = () => tk === INTI.tokenS, isi = (id, uid, jml, h) => { if (!hidup() || !jml) return; const e = $(uid); if (e) { e.hidden = false; e.querySelector("b").textContent = angka(jml); } isiNanti(hidup, id, h); };
    const cocok = (...v) => duaKata && v.some(z => nrm(String(z || "")).includes(nm));
    jmGet("/data/berita.json").then(d => { const a = dlist(Array.isArray(d) ? d : d?.baris || d?.berita).filter(b => b && urlOk(b.url) && (dlist(b.entitas).some(e => e.jenis === "tokoh" && e.id === x.id) || cocok(b.judul))).sort((p, q) => String(q.terbit || q.tanggal).localeCompare(String(p.terbit || p.tanggal)));
      isi("akPrBrt", "akPrUbrt", a.length, jmBag(t("dir.pr.berita"), `<ul class="jm-brt">${a.slice(0, 6).map(b => `<li><a href="${esc(urlOk(b.url))}" ${LUAR}>${esc(b.judul)}</a><small>${esc([b.media, tglID(b.terbit || b.tanggal)].filter(Boolean).join(", "))}</small></li>`).join("")}</ul>`, "akPrBrt")); });
    jmGet("/data/kalender.json").then(d => { const a = dlist(d?.baris).filter(k => k && cocok(k.judul, k.deskripsi, [].concat(k.penyelenggara || []).join(" "))).sort((p, q) => String(q.tanggal).localeCompare(String(p.tanggal)));
      isi("akPrAcr", "akPrUacr", a.length, jmBag(t("dir.pr.acara"), `<ul class="jm-brt">${a.slice(0, 6).map(k => `<li><b>${esc(k.judul)}</b><small>${esc([tglID(k.tanggal), k.mitra].filter(Boolean).join(", "))}</small></li>`).join("")}</ul>`, "akPrAcr")); });
  }
  function sheetTk(x) {
    if (lbDulu(x, sheetTk)) return;
    { const ps = pakarSama(x); if (ps) { tutupSheet(); buka(ps, x); return; } }
    const web = urlOk(x.web), wd = /^Q\d+$/.test(x.wikidata || "") ? `https://www.wikidata.org/wiki/${x.wikidata}` : "", lem = x.lembaga && INTI.lbArr.find(y => namaLb(y).includes(nrm(x.lembaga))), srcs = [...dlist(x.sumber).map(s => s?.url), web, wd, ...dlist(x.kiprah).map(k => k.sumber_url), ...Object.values(x.medsos_resmi || {})];
    const yk = x.yakin || yakinOrang(srcs, [["peran", x.peran], ["foto", urlOk(x.foto_url)], ["situs resmi", web], ["kiprah", dlist(x.kiprah).length]], x.diperiksa), kon = medsosPasang(x) + (web ? kItem(x, "web", IKON_WEB, "Situs", web, urlHost(web)) : "");
    const ahli = !!x.pakar_id || /peneliti|ahli/i.test(x.peran_energi || ""), pkSm = pakarSama(x), ring = x.alasan ? bersihWiki(x.alasan) : `${x.nama}${x.peran ? ` berperan sebagai ${x.peran}` : ""}${x.lembaga ? ` di ${x.lembaga}` : ""}.`;
    const sj = INTI.tkArr.filter(y => y.id !== x.id && strs(y.sektor).some(r => strs(x.sektor).includes(r))).sort((a, b) => (String(b.prov) === String(x.prov)) - (String(a.prov) === String(x.prov)) || dlist(b.kiprah).length - dlist(a.kiprah).length).slice(0, 6);
    const thn = Math.max(0, ...dlist(x.kiprah).map(k => +k.tahun || 0)), met = [["Kiprah", IKL.jenis, dlist(x.kiprah).length ? angka(dlist(x.kiprah).length) : ""], ["Terakhir", IKL.tahun, thn || ""]].filter(r => r[2]);
    tampilTk(x, srcs, web);
  }
  return {sheetTk};
}
