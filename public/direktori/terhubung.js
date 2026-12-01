/* /direktori, modul "terhubung": panel Terhubung (tetangga graf) dan lembar kelompok.
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, AKSES, ATTR_NODE, GRUP, IKJ, IKON_PIN, IK_BAR, IK_DB, IK_GEDUNG, IK_KAMPUS, IK_ORANG, IK_TEL, IK_UANG, JENIS_DANA, KAT, LAZY, SEKTOR, SKALA_L, STAR_D, STATUS_IN, adaKontakLb, ambilData, angka, barisDana, barisInovasi, barisKaya, barisLb, barisPk, barisSd, barisTkRow, bukaSheet, chainLogo, daftarBkr, dari3w, dariDana, denganBintang, dlist, esc, hrefAttr, ikBar, ikon, indeksLb, isiGrup, judulCase, kalimat, kapital, kartuPj, kepadaHtml, lbDariNama, lgoIkon, logoK, logoLb, logoOrg, namaLb, nrm, olehHtml, pelaksanaList, pilJenis, pilMini, pilStatusId, pilStrat, provT, riwayatDi, sektorNama, siapGraf, strat, strs, tahunSaja, urlOk, urlOkLogo, usdR} = INTI;
  const barisPjKaya = p => { const l = p.donor && INTI.lbArr.find(y => namaLb(y).includes(nrm(p.donor)) || nrm(p.donor).includes(nrm(y.singkatan || "@@"))), pel = pelaksanaList(p.pelaksana), sek = [...new Set(strs(p.sektor).map(sektorNama).filter(Boolean))], pv = strs(p.prov).map(provT);
    /* donor ditulis singkat (FCDO, bukan "UK - Foreign, Commonwealth Development Office (FCDO)"); sektor cukup sebagai pil, tanpa kalimat "Sektor: ..." yang mengulang */
    const dPendek = p.donor && ((String(p.donor).match(/\(([A-Z][A-Za-z&]{1,12})\)\s*$/) || [])[1] || l?.singkatan || judulCase(p.donor));
    return barisKaya({attr: hrefAttr(urlOk(p.url)), logo: lgoIkon(logoOrg(p.donor, l?.id), IK_UANG, "var(--data5)"), nama: kalimat(p.judul), oleh: olehHtml(l?.id, dPendek),
      subHtml: kepadaHtml(pel, tahunSaja(p.mulai, p.selesai)), jelas: "", pil: pilStatusId(p.status) + sek.slice(0, 2).map(pilJenis).join("") + pv.slice(0, 1).map(t => `<span class="ak-ptl ak-ptl2">${ikon(IKON_PIN, "currentColor")}${esc(t)}</span>`).join(""), fakta: p.usd != null ? usdR(p.usd) : "", fakta2: p.mulai ? `Mulai ${String(p.mulai).slice(0, 4)}` : ""}); };
  const MUAT_GRUP = {sd: ["sistem_data", "sistem", a => { INTI.sdArr = a; }], "in": ["inovasi", "inovasi", a => { INTI.inArr = a; }], dn: ["pendanaan", "pendanaan", a => { INTI.pdArr = a; }]};
  function grupSheet(tab, field, value) {
    const g = GRUP[tab]; if (!g) return;
    if (!g.arr().length && MUAT_GRUP[tab]) { const [n, kunci, set] = MUAT_GRUP[tab]; ambilData(n).then(d => { const a = dlist(Array.isArray(d) ? d : d?.[kunci]); if (a.length) { set(a); grupSheet(tab, field, value); } }); return; }   /* kelompok dari tab lain: muat dulu supaya lembar tidak kosong */
    const a = g.arr().filter(x => g.kel(x, field).includes(value)); INTI.GRUPAKTIF = {tab, field, value, a, gf: new Set()};
    const lab = field === "sektor" ? (SEKTOR[value] || [value])[0] : field === "akses" ? (AKSES[value] || [value])[0] : field === "kategori" ? (KAT[value] || [value])[0] : kapital(String(SKALA_L[value] || value));
    const own = (field === "pemilik" || field === "pemberi") && INTI.lbArr.find(y => namaLb(y).includes(nrm(value)));
    const w = field === "sektor" ? (SEKTOR[value] || [])[2] : field === "akses" ? (AKSES[value] || [])[1] : field === "kategori" ? (KAT[value] || [])[2] : field === "status" ? STATUS_IN[value] : field === "jenis" && tab === "dn" ? JENIS_DANA[value] : "var(--data5)";
    bukaSheet("grup", `<div class="ak-dkepala"><div class="ak-dk-atas">${own ? logoLb(own) : (field === "pemilik" || field === "pemberi") && logoOrg(value, null).length ? lgoIkon(logoOrg(value, null), IK_GEDUNG, "var(--data1)") : `<span class="ak-lgo ak-lgo-k" data-st="--w0:${esc(w || "var(--data5)")}">${ikBar(field, value)}</span>`}<div class="ak-nama"><h2 id="akSJudul">${esc(lab)}</h2><p><b>${angka(a.length)}</b> ${g.judul}${own ? ` <button type="button" class="ak-pk" data-lb="${esc(own.id)}">Profil lembaga</button>` : ""}</p></div></div>${(() => { const st = tab === "in" ? [["Pembuat", IK_ORANG, new Set(a.flatMap(x => dlist(x.pembuat).map(b => b.nama))).size], ["TRL 7 ke atas", IK_BAR, a.filter(x => +x.trl >= 7).length], ["Sudah dipakai", IKON_PIN, a.filter(x => dlist(x.penerapan).length).length]] : tab === "lb" ? [["Berkontak", IK_TEL, a.filter(adaKontakLb).length], ["Strategis", STAR_D, a.filter(x => strat("L:" + x.id)).length], ["Provinsi", IKON_PIN, new Set(a.map(x => x.prov).filter(Boolean)).size]] : tab === "sd" ? [["Pemilik", IK_GEDUNG, new Set(a.map(x => x.pemilik).filter(Boolean)).size], ["Data terbuka", IK_DB, a.filter(x => /terbuka/.test(x.akses || "")).length], ["Dipakai", IK_BAR, a.filter(x => x.dipakai_pantau).length]] : []; return st.some(r => r[2]) ? `<div class="ak-metrik ak-mt-t">${st.map(([l, d, n]) => `<div><span class="ak-mlabel">${ikon(d, "currentColor")}${l}</span><b>${angka(n)}</b></div>`).join("")}</div>` : ""; })()}<button type="button" class="ak-ib ak-ib-saring" data-grapply="1" title="Saring daftar ke kelompok ini" aria-label="Saring daftar ke kelompok ini">${ikon('<path d="M3 5h18l-7 8v6l-4 2v-8z"/>', "currentColor")}</button></div></div>`, isiGrup);
    $("akSheet").dataset.k = "";
  }
  const ANGGOTA_RE = /^(anggota|pengurus|ketua|lainnya|dewan redaksi|tim ahli|editor|managing editor|editor-in-chief)/i;
  function judulTerh(rel, out, nb) {
    const r = String(rel).toLowerCase(), N = nb[0];
    if (/muncul bersama/.test(r)) return "Sering disebut bersama di berita";
    if (r === "bekerja di") return out ? "Bekerja di" : "Pakar yang bekerja di sini";
    if (/^(dewan redaksi|editor|managing editor|editor-in-chief)/.test(r) && N === "U") return out ? "Dewan redaksi" : "Dewan redaksi jurnal ini";
    if (ANGGOTA_RE.test(r)) return out ? "Anggota dan pengurus" : "Anggota dan pengurus";
    if (r === "menulis") return out ? "Menulis buku" : "Penulis dan penerbit";
    if (r === "menerbitkan") return out ? (N === "U" ? "Jurnal terbitan" : "Dokumen terbitan") : "Diterbitkan oleh";
    if (r === "membuat") return out ? "Inovasi buatan" : "Pembuat";
    if (r === "memiliki") return out ? "Sistem dan aset milik" : "Pemilik";
    if (r === "memberi") return out ? "Memberi dana (skema)" : "Pemberi dana";
    if (r === "mendanai") return out ? "Mendanai proyek" : "Didanai oleh";
    if (r === "mendanai riset") return out ? "Mendanai riset" : "Didanai oleh";
    if (r === "dilaksanakan oleh") return out ? "Dilaksanakan oleh" : "Proyek yang dilaksanakan";
    if (r === "cabang dari") return out ? "Induk" : "Cabang";
    if (r === "menemukan") return out ? "Paten" : "Penemu";
    if (r === "memegang paten") return out ? "Paten yang dipegang" : "Pemegang paten";
    if (r === "menyalurkan bantuan") return out ? "Menyalurkan bantuan ke" : "Menerima bantuan dari";
    if (r === "memberi penghargaan") return out ? "Memberi penghargaan ke" : "Penghargaan dari";
    if (r === "kepala pelaksana" || r === "berperan di") return out ? "Berperan di" : "Tokoh terkait";
    return kapital(rel);
  }
  const IKON_NODE = {pakar: IK_ORANG, lembaga: IK_GEDUNG, organisasi: IK_GEDUNG, buku: IKJ, kampus: IK_KAMPUS, proyek: IK_UANG, dokumen: IKJ, inovasi: KAT.inovasi[1], sistem: IK_DB, dana: IK_UANG, jurnal: IKJ, aset: KAT.riset[1], tokoh: IK_ORANG, paten: IKJ};
  let W3MAP = null;
  const proyNode = id => { const t = id[0], rid = id.slice(2); if (t === "J") { const p = W3MAP?.get(rid); return p ? dari3w(p) : null; } if (t === "D") { const x = INTI.pdArr.find(y => y.id === rid); return x && x.jenis_entri === "proyek" ? dariDana(x) : null; } return null; };
  function barisNode(id, v) { const t = id[0], rid = id.slice(2), j = v.j;
    { const py = proyNode(id); if (py) return barisPjKaya(py); }
    try {
      if (t === "P" && INTI.peta.has(rid)) return barisPk(INTI.peta.get(rid));
      if (t === "L" && INTI.lbMap.has(rid)) return barisLb(INTI.lbMap.get(rid));
      if (t === "T") { const x = INTI.tkArr.find(y => y.id === rid); if (x) return barisTkRow(x, `data-tkid="${esc(rid)}"`); }
      if (t === "I") { const x = INTI.inArr.find(y => y.id === rid); if (x) return barisInovasi(x); }
      if (t === "S") { const x = INTI.sdArr.find(y => y.id === rid); if (x) return barisSd(x); }
      if (t === "D") { const x = INTI.pdArr.find(y => y.id === rid); if (x) return barisDana(x); }
    } catch (e) { /* jatuh ke baris umum */ }
    if (t === "K") { const kk = INTI.kampusInfo[rid] || {}, n = INTI.perK[rid] || 0; return barisKaya({attr: ATTR_NODE.K(rid), logo: denganBintang(lgoIkon([urlOk(logoK[rid])].filter(Boolean), IK_KAMPUS, "var(--data1)"), "K:" + rid), nama: rid, pil: pilMini(IK_KAMPUS, "Kampus") + (kk.kab || kk.kota ? pilMini(IKON_PIN, kk.kab || kk.kota) : "") + (strat("K:" + rid) ? pilStrat("K:" + rid) : ""), fakta: n ? `${angka(n)} pakar` : "", fakta2: (() => { const e = INTI.GRAFNOW?.adj.get("K:" + rid) || []; const i = e.filter(x => x.to[0] === "I").length, j = e.filter(x => x.to[0] === "R" || x.to[0] === "S").length; return i ? `${angka(i)} inovasi` : j ? `${angka(j)} jurnal dan sistem` : ""; })()}); }
    const ok = ATTR_NODE[t] && !(t === "P") && !(t === "T") && !(t === "L" && INTI.lbArr.length) && !(t === "I" && INTI.inArr.length) && !(t === "S" && INTI.sdArr.length) && !(t === "D" && INTI.pdArr.length);
    const logo = denganBintang(lgoIkon(v.logo && urlOkLogo(v.logo) ? [v.logo] : (t === "L" && INTI.lbMap.get(rid) ? chainLogo(INTI.lbMap.get(rid)) : (t === "K" ? [urlOk(logoK[rid])].filter(Boolean) : [])), IKON_NODE[j] || IK_GEDUNG, "var(--data1)"), t === "K" ? "K:" + rid : "L:" + rid);
    if (t === "G") { const lbn = lbDariNama(v.n); if (lbn) return barisLb(lbn); }
    const lg2 = t === "G" && !(v.logo && urlOkLogo(v.logo)) ? logoOrg(v.n, null) : [];
    return barisKaya({attr: ok ? ATTR_NODE[t](rid) : "", logo: lg2.length ? denganBintang(lgoIkon(lg2, IKON_NODE[j] || IK_GEDUNG, "var(--data1)"), "L:" + rid) : logo, nama: v.n || rid, pil: pilMini(IKON_NODE[j] || IK_GEDUNG, kapital(j === "lembaga" ? "lembaga" : j || "organisasi"))}); }
  async function htmlTerhubung(key) {
    const G = await siapGraf(), lis = G.adj.get(key); if (!lis?.length) return "";
    /* baris Terhubung menjelaskan isinya: muat data per jenis simpul yang ada, lalu pakai pembangun baris yang sama dengan tab-nya */
    const jenisAda = new Set(lis.map(e => e.to[0])), muatJenis = async (c, arr, nama, kunci, tetapkan) => { if (jenisAda.has(c) && !arr().length) { const d = await ambilData(nama); const a = dlist(Array.isArray(d) ? d : d?.[kunci]).filter(x => x && x.id); if (a.length) tetapkan(a); } };
    if (jenisAda.has("L") && !INTI.lbArr.length) { const l = await ambilData("lembaga"); if (l && !INTI.lbArr.length) indeksLb(l); }
    if (jenisAda.has("J") && !W3MAP) { const d = await ambilData("proyek_mitra"); W3MAP = new Map(dlist(Array.isArray(d) ? d : d?.proyek).filter(x => x && x.id).map(x => [x.id, x])); }
    await Promise.all([muatJenis("I", () => INTI.inArr, "inovasi", "inovasi", a => { INTI.inArr = a; }), muatJenis("S", () => INTI.sdArr, "sistem_data", "sistem", a => { INTI.sdArr = a; }), muatJenis("D", () => INTI.pdArr, "pendanaan", "pendanaan", a => { INTI.pdArr = a; }), muatJenis("T", () => INTI.tkArr, "tokoh", "tokoh", a => { INTI.tkArr = a; })]);
    const grup = new Map(); for (const e of lis) { const v = G.simpul[e.to]; if (!v || /sama/i.test(e.rel)) continue; const jd = judulTerh(e.rel, e.out, e.to); if (key[0] === "K" && jd === "Pakar yang bekerja di sini") continue; if (key[0] === "P" && e.rel === "menemukan") continue;   /* paten pakar sudah tampil lengkap di bagian Paten */ (grup.get(jd) || grup.set(jd, new Map()).get(jd)).set(e.to, v); }
    const urut0 = [...grup].sort((a, b) => (/berita/.test(a[0]) ? 1 : 0) - (/berita/.test(b[0]) ? 1 : 0) || b[1].size - a[1].size);
    /* lembaga yang mendanai sekaligus melaksanakan proyek yang sama: satu kelompok, bukan dua daftar kembar */
    const kembar = new Map(), urut = []; for (const [jd, m] of urut0) { const k = [...m.keys()].sort().join("|"), ada = kembar.get(k); if (ada) { ada[0] = ada[0] === "Mendanai proyek" && jd === "Proyek yang dilaksanakan" ? "Mendanai dan melaksanakan proyek" : ada[0] + " dan " + jd.toLowerCase(); continue; } const e = [jd, m]; kembar.set(k, e); urut.push(e); }
    return urut.map(([jd0, m]) => { const a = [...m], jd = jd0;
      const pyAll = a.every(([id]) => (id[0] === "J" || id[0] === "D") && proyNode(id)); let totP = 0;
      if (pyAll) { a.sort((x, y) => (proyNode(y[0])?.usd || 0) - (proyNode(x[0])?.usd || 0)); totP = a.reduce((q, e) => q + (proyNode(e[0])?.usd || 0), 0); }
      const tulis = (arr) => pyAll ? `<div class="ak-pjg">${arr.map(([id]) => kartuPj(proyNode(id), key, id)).join("")}</div>` : daftarBkr(arr.map(([id, v]) => barisNode(id, v)));
      let isi;
      if (a.length > 30 && a.every(([id]) => id[0] === "L")) { const pv = new Map(); a.forEach(e => { const k = INTI.lbMap.get(e[0].slice(2))?.prov || ""; (pv.get(k) || pv.set(k, []).get(k)).push(e); });
        isi = `<label class="ak-cari ak-grup-cari"><span class="sr">Cari di kelompok ini</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" autocomplete="off" placeholder="Cari di kelompok ini" data-grupcari></label>`
          + [...pv].sort((x, y) => y[1].length - x[1].length).map(([k, arr]) => { const n = "lz" + (++INTI.lazyN); LAZY.set(n, () => tulis(arr)); return `<details class="ak-terh-lagi ak-prov-g" data-lazy="${n}"><summary>${esc(k ? provT(k) : "Provinsi tidak tercatat")} <small class="ak-hit">${angka(arr.length)}</small></summary><div class="ak-lazyisi"></div></details>`; }).join(""); }
      else isi = tulis(a.slice(0, 8)) + (a.length > 8 ? (() => { const n = "lz" + (++INTI.lazyN); LAZY.set(n, () => tulis(a.slice(8, 120))); return `<details class="ak-terh-lagi" data-lazy="${n}"><summary>Lihat semua ${angka(a.length)}</summary><div class="ak-lazyisi"></div></details>`; })() : "");
      return `<section class="ak-dbagian ak-terh-g"><div class="ak-disi"><h3>${esc(jd)} <small class="ak-hit">${pyAll ? `${angka(a.length)} proyek${totP ? ", " + esc(usdR(totP)) : ""}` : angka(a.length)}</small></h3>${isi}</div></section>`; }).join(""); }  let terhKey = "";

  function terhubungDi(key) {
    terhKey = key; const tk = INTI.tokenS, tkD = INTI.drTok;
    htmlTerhubung(key).then(h => { if (terhKey !== key) return; const cari = (n = 0) => { const el = [...document.querySelectorAll("#akSTubuh,#akDrTubuh,#akDIsi")].find(e => !e.closest("[hidden]") && e.offsetParent !== null);
        if (!el) { if (n < 25) setTimeout(() => cari(n + 1), 120); return; } if (el.id === "akSTubuh" && el.querySelector(".ak-hantu") && n < 25) { setTimeout(() => cari(n + 1), 120); return; }
        el.querySelector(".ak-terh")?.remove(); if (h) el.insertAdjacentHTML("beforeend", `<section class="ak-bg ak-terh"><h3><i class="ak-kotak"></i>Terhubung</h3>${h}</section>`); riwayatDi(key, el); }; cari(); }); }
  return {terhubungDi, grupSheet};
}
