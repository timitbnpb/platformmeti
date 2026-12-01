/* /direktori, modul "rinci": lembar rinci pakar (profil, karya, keahlian, SINTA, riset wilayah).
   Dimuat malas oleh direktori.js (muatModul) saat pertama dibutuhkan; bukan berkas mandiri. INTI = konteks inti (fungsi, tetapan, dan
   keadaan bersama); keadaan inti yang berubah dibaca dan ditulis lewat INTI.<nama> supaya selalu nilai terkini. Kontraknya dijaga tests/muat-malas.test.mjs. Semua teks dari luar di-escape. */
export default function pasang(INTI) {
  const {$, IKON_MAIL, IKON_PIN, IKON_TANDA, IKON_WEB, IKP, IK_GEDUNG, IK_KAMPUS, IK_LUAR, IK_ORANG, LAZY, LUAR, SEKTOR, ambilData, angka, bagB, barisB, barisKarya, barisPk, bersihWiki, bukaModal, cip, dlist, emailDari, esc, foto, grafik, hostDari2, ikon, indeksRiset, kapital, koreksiBtn, lgoIkon, logoLb, logoOrg, logoPemUrl, medsosPasang, metrik, namaKp, namaLb, nanti, navHal, nrm, pakarRiset, pakarSama, pilPeranKb, pilSektor, prodiDari, provO, provT, rapiJudul, sosok, srcIkon, t, tautanLuar, terhubungDi, tglID, urlOk, urlOrcid, yakinOrang} = INTI;
  /* ---------- lembar detail ---------- */
  /* karya paling banyak dikutip dari OpenAlex lewat worker (kunci API di secret); gagal = bagian tetap tersembunyi */
  let karyaId = "";

  /* rincian SINTA (panen): tabel Scopus vs GScholar, grafik Scopus per tahun, artikel berkuartil, ringkasan dari data bersumber */
  async function rinciSinta(o) {
    let x; try { const r = await fetch("/api/direktori/sinta/" + encodeURIComponent(o[10]), {credentials: "same-origin"}); if (!r.ok) return; x = await r.json(); } catch (e) { return; }
    if (karyaId !== o[0]) return;
    const tglS = x.diperiksa || x.tanggal || x.diambil || "", kakiS = el => { if (tglS && el && !el.querySelector(".ak-lkaki-s")) el.querySelector(".ak-disi, div")?.insertAdjacentHTML("beforeend", `<p class="ak-lkaki-s">Sumber: SINTA dan Scopus, diperiksa ${esc(tglID(tglS))}</p>`); };
    const T = x.tabel || {}, BARIS = [["Article", "Artikel"], ["Citation", "Sitasi"], ["Cited Document", "Dokumen dikutip"], ["H-Index", "h-index"], ["i10-Index", "i10-index"], ["G-Index", "G-index"]];
    const ada = BARIS.filter(([k]) => T[k]);
    if (ada.length) {
      const skor = x.skor?.["SINTA Score Overall"];
      $("akMetrik").querySelector("div").innerHTML = `<table class="jm-tabel ak-tabel"><thead><tr><th></th><th><em class="sc">Scopus</em></th><th><em class="gs">Google Scholar</em></th></tr></thead>
        <tbody>${ada.map(([k, l]) => `<tr><td>${l}</td><td>${angka(T[k][0] ?? 0)}</td><td>${angka(T[k][1] ?? 0)}</td></tr>`).join("")}</tbody></table>
        ${skor != null ? `<div class="ak-skor"><div><b>${angka(skor)}</b><span>Skor SINTA</span></div>${x.skor?.["SINTA Score 3Yr"] != null ? `<div><b>${angka(x.skor["SINTA Score 3Yr"])}</b><span>Skor SINTA 3 tahun</span></div>` : ""}</div>` : ""}`;
      $("akMetrik").hidden = false; kakiS($("akMetrik"));
    }
    const sc = x.grafik?.["scopus-chart-articles"];
    if (sc?.length > 1) {
      const gr = $("akTahunan"), lama = gr.querySelector(".ak-grafik2");
      lama.insertAdjacentHTML("afterbegin", grafik(sc.map(([t, v]) => [t, v]), "Artikel Scopus per tahun", "var(--meti-oranye)"));
      lama.querySelectorAll(".ak-grafik").forEach(f => { if (f.querySelector("figcaption").textContent === "Karya terbit per tahun") f.remove(); });
      gr.hidden = false; kakiS(gr);
    }
    if (x.artikel?.length) {
      const IKJ = '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>';
      $("akScopus").querySelector("ol").innerHTML = x.artikel.map(k => { const u = (k.urutan || "").match(/(\d+) of (\d+)/);
        return barisKarya({...k, q: (k.kuartil || "").match(/^Q(\d)/)?.[1], jenis: /Conference/i.test(k.kuartil || "") ? "Prosiding" : /Journal/i.test(k.kuartil || "") ? "Jurnal" : /Book/i.test(k.kuartil || "") ? "Buku" : "",
          urutan: u && +u[1] > 0 ? u[1] : null, jumlah_penulis: u?.[2]}); }).join("");
      $("akScopus").hidden = false; kakiS($("akScopus"));
    }
    /* ringkasan: hanya merangkai fakta yang ada di data, tanpa klaim tambahan */
    const kal = [`${o[1]} tercatat di ${o[2]}${x.prodi ? `, ${x.prodi.replace(/^(S\d|D\d|Sp-?\d) - (.*)$/, "program studi $2 ($1)")}` : ""}.`];
    if (x.subjek?.length) kal.push(`Bidang yang dicantumkan di SINTA: ${x.subjek.join(", ")}.`);
    if (T.Article) kal.push(`Tercatat ${angka(T.Article[0] ?? 0)} artikel di Scopus dengan h-index ${angka(T["H-Index"]?.[0] ?? 0)} dan ${angka(T.Article[1] ?? 0)} karya di Google Scholar dengan h-index ${angka(T["H-Index"]?.[1] ?? 0)}.`);
    const q1 = (x.artikel || []).filter(k => /^Q1/.test(k.kuartil || "")).length;
    if (x.artikel?.length) kal.push(`${q1 ? `${q1} dari ${x.artikel.length} artikel Scopus terbarunya terbit di jurnal Q1. ` : ""}Artikel terbaru terbit di ${x.artikel[0].terbitan || "jurnal bereputasi"} (${x.artikel[0].tahun}).`);
    $("akRingkas").querySelector("p").textContent = kal.join(" ");
    $("akRingkas").hidden = false;
  }
  const kst = {hal: 1, urut: "sitasi", jenis: "", cari: ""};
  /* analisa keahlian (permintaan pemilik 2 Nov 2026): sampai 200 karya terbaru dari OpenAlex, disimpulkan analisaKeahlian() (fungsi_direktori.js, aturan kata kunci).
     Tiap label bisa diklik untuk melihat karya buktinya; label otomatis, bukan penilaian. */
  const KH_BARIS = [["jenis", "Sektor"], ["fase", "Tahap"], ["wilayah", "Wilayah kajian"]];
  let khData = null;
  async function keahlian(o) {
    khData = null;
    let j; try { const r = await fetch(`/api/direktori/keahlian/${encodeURIComponent(o[0])}`, {credentials: "same-origin"}); if (!r.ok) return; j = await r.json(); } catch (e) { return; }
    const sek = $("akKeahlian"); if (karyaId !== o[0] || !sek) return;
    const ks = dlist(j.results).filter(w => !/^(dataset|paratext|erratum|retraction|peer-review)$/.test(w.type || "")).map(w => ({id: String(w.id || "").split("/").pop(), judul: w.title, tahun: w.publication_year, topik: dlist(w.topics).map(t => t.display_name), kunci: dlist(w.keywords).map(k => k.display_name)}));
    const h = window.analisaKeahlian(ks); if (!KH_BARIS.some(([k]) => h[k].length)) return;
    khData = h;
    const pil = (k, e) => k === "jenis" && SEKTOR[e.kunci] ? pilSektor(e.kunci).replace("<span", `<button type="button" data-kh="${k}|${esc(e.kunci)}" aria-pressed="false"`).replace(/<\/span>$/, ` <small>${angka(e.n)}</small></button>`)
      : `<button type="button" class="ak-r" data-kh="${k}|${esc(e.kunci)}" aria-pressed="false">${esc(kapital(e.label))} <small>${angka(e.n)}</small></button>`;
    const nmJ = k => (SEKTOR[k] || [kapital(k)])[0], tren = h.tren && h.tren.dulu.jenis.length && h.tren.kini.jenis.length
      ? `<div class="ak-kh-baris"><span class="ak-kh-lbl">Tren</span><p class="ak-kh-tren">${(() => { const d = h.tren.dulu.jenis.map(x => nmJ(x.kunci)).join(", "), k = h.tren.kini.jenis.map(x => nmJ(x.kunci)).join(", ");
        return d === k ? `Tetap di <b>${esc(k)}</b> pada ${h.tren.dulu.dari}-${h.tren.kini.sampai}` : `${h.tren.dulu.dari}-${h.tren.dulu.sampai}: <b>${esc(d)}</b><br>${h.tren.kini.dari}-${h.tren.kini.sampai}: <b>${esc(k)}</b>`; })()}</p></div>` : "";
    sek.querySelector(".ak-disi").innerHTML = `${KH_BARIS.filter(([k]) => h[k].length).map(([k, l]) => `<div class="ak-kh-baris"><span class="ak-kh-lbl">${l}</span><div class="ak-pil">${h[k].slice(0, 8).map(e => pil(k, e)).join("")}</div></div>`).join("")}${tren}
      <ol class="ak-karya ak-kh-bukti" hidden></ol>
      <small class="ak-lper">Label otomatis dari judul, topik, dan kata kunci ${angka(h.karya)} karya terbaru di OpenAlex; angka = jumlah karya yang cocok dengan label. Klik label untuk melihat karya buktinya.</small>`;
    sek.hidden = false;
    sek.querySelector(".ak-disi").onclick = e => { const b = e.target.closest("button[data-kh]"); if (!b) return;
      const [k, kunci] = b.dataset.kh.split("|"), on = b.getAttribute("aria-pressed") !== "true", ol = sek.querySelector(".ak-kh-bukti");
      sek.querySelectorAll("button[data-kh]").forEach(x => x.setAttribute("aria-pressed", String(x === b && on)));
      const e2 = on && khData[k].find(x => x.kunci === kunci);
      ol.innerHTML = e2 ? e2.bukti.map(x => `<li><a href="https://openalex.org/${esc(x.id)}" ${LUAR}><span class="ak-kisi"><b>${esc(rapiJudul(x.judul))}</b></span><span class="ak-kangka"><b>${esc(String(x.tahun || ""))}</b></span></a></li>`).join("") : "";
      ol.hidden = !e2; };
  }
  let karyaTunda = 0;
  /* ORCID publik: tautan muncul, riwayat pendidikan dan pekerjaan sebagai lini masa, biografi apa adanya (berlabel sumbernya) */
  function orcid(x, id) {
    $("akTautan").insertAdjacentHTML("beforeend", `<a href="https://orcid.org/${esc(id)}" ${LUAR}>ORCID${ikon('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', "currentColor")}</a>`);
    /* linimasa: kartu per jenis berikon; tahun sebagai pil di kolom kiri, peran tebal, unit dan institusi di bawahnya; jabatan berjalan bertitik penuh */
    const IKG = {p: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c2 2 10 2 12 0v-5M22 9v6"/>', k: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'};
    const garis = (l, judul, j) => l.length ? `<div class="ak-garis ak-garis-${j}"><h4><svg viewBox="0 0 24 24" aria-hidden="true">${IKG[j]}</svg>${judul}<small>${l.length}</small></h4><ol>${l.map(r => { const kini = r.mulai && !r.selesai && j === "k";
      return `<li${kini ? ' class="kini"' : ""}><span class="ak-gthn">${r.mulai || "-"}${r.selesai ? `-${r.selesai}` : kini ? "-kini" : ""}</span><div><b>${esc(r.peran || r.unit || r.institusi)}</b><small>${esc([r.peran || r.unit ? r.unit : "", r.institusi].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", "))}</small></div></li>`; }).join("")}</ol></div>` : "";
    const isi = (x.biografi ? `<p class="ak-bio">${esc(x.biografi)}</p>` : "") + `<div class="ak-garis2">${garis(x.pendidikan, "Pendidikan", "p")}${garis(x.pekerjaan, "Pekerjaan dan jabatan", "k")}</div>`;
    if (!x.biografi && !x.pendidikan.length && !x.pekerjaan.length) return;
    const sek = $("akOrcid"); sek.querySelector(".ak-disi").innerHTML = isi; sek.hidden = false;
  }
  async function karya(o, awal = true) {
    karyaId = o[0];
    if (awal) Object.assign(kst, {hal: 1, urut: "sitasi", jenis: "", cari: ""});
    const q = new URLSearchParams({hal: kst.hal, urut: kst.urut, ...(kst.jenis && {jenis: kst.jenis}), ...(kst.cari && {cari: kst.cari}), ...(awal && o[7] && {orcid: o[7]})});
    const sek = $("akKarya"); if (!awal && sek) sek.querySelector("ol").style.opacity = ".5";
    let j; try { const r = await fetch(`/api/direktori/karya/${encodeURIComponent(o[0])}?${q}`, {credentials: "same-origin"}); if (!r.ok) return; j = await r.json(); } catch (e) { return; }
    if (karyaId !== o[0] || !sek) return;
    const gr = $("akTahunan");
    if (awal && gr && j.tahunan?.length > 1) {
      const box = gr.querySelector("div"), adaScopus = [...box.querySelectorAll("figcaption")].some(f => f.textContent.startsWith("Artikel Scopus per tahun"));   // SINTA lebih panjang: menang
      box.insertAdjacentHTML("beforeend", (adaScopus ? "" : grafik(j.tahunan.map(x => [x[0], x[1]]), "Karya terbit per tahun", "var(--meti-oranye)")) + grafik(j.tahunan.map(x => [x[0], x[2]]), "Sitasi per tahun", "var(--data2)"));
      gr.hidden = false;
    }
    if (awal && j.orcid?.publik) orcid(j.orcid, o[7]);
    if (awal && !j.karya?.length) return;
    const ol = sek.querySelector("ol"); ol.style.opacity = "";
    ol.innerHTML = j.karya.length ? j.karya.map(barisKarya).join("") : `<li class="ak-khampa">Tidak ada karya yang cocok.</li>`;
    $("akKHal").innerHTML = navHal(j.hal || kst.hal, Math.min(j.jumlah || 0, 50 * (j.per_hal || 8)), j.per_hal || 8, "karya");
    sek.hidden = false;
    if (awal) {   // pasang kendali saringan sekali per lembar
      sek.querySelector(".ak-ksaring").addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (!b) return;
        kst[b.dataset.k] = b.dataset.v; kst.hal = 1; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); karya(o, false); });
      sek.querySelector("input").addEventListener("input", e => { clearTimeout(karyaTunda); karyaTunda = setTimeout(() => { kst.cari = e.target.value.trim(); kst.hal = 1; karya(o, false); }, 350); });
      $("akKHal").addEventListener("click", e => { const b = e.target.closest("button[data-hal]"); if (!b || b.disabled) return; kst.hal = +b.dataset.hal; JM.sorotHalaman(b, kst.hal); karya(o, false); sek.scrollIntoView({block: "start", behavior: "smooth"}); });
    }
  }

  const dpTombol = id => `<button type="button" data-dp-t="${esc(id)}" aria-pressed="${INTI.dp.has(id)}" class="ak-dptog ak-ib" title="${INTI.dp.has(id) ? "Ada di daftar pendek" : "Tambah ke daftar pendek"}" aria-label="${INTI.dp.has(id) ? "Ada di daftar pendek" : "Tambah ke daftar pendek"}">${ikon(IKON_TANDA, "currentColor")}</button>`;

  /* tubuh pakar hanya memuat yang belum ada di kepala: prodi dan kanal medsos (email, kampus, sektor, SINTA sudah di kepala) */
  const barisPakar = o => { const ms = medsosPasang(INTI.kontak[o[0]] || {}), sinta = o[10] ? `https://sinta.kemdiktisaintek.go.id/authors/profile/${o[10]}` : "";
    const isi = barisB("Program studi", o[11] ? `<b>${esc(prodiDari(o))}</b>` : "", o[11] ? (sinta || "") : "") + (ms ? `<div class="ak-bl2"><span class="ak-bk">Medsos</span><div class="ak-bn"><div class="ak-lkontak">${ms}</div></div></div>` : "");
    return isi ? `<div class="ak-bgrup">${isi}</div>` : ""; };
  const akhirPakar = o => { const urls = [`https://openalex.org/${o[0]}`, o[10] && `https://sinta.kemdiktisaintek.go.id/authors/profile/${o[10]}`, o[7] && urlOrcid(o[7]), urlOk(INTI.kampusInfo[o[2]]?.web)], e = emailDari(o),
      yk = yakinOrang(urls, [["peran", prodiDari(o)], ["foto", o[9]], ["email", e], ["sektor", o[3].length]], null), sj = INTI.semua.filter(y => y[0] !== o[0] && y[3].some(r => o[3].includes(r))).sort((a, b) => ((provO(b) === provO(o)) - (provO(a) === provO(o))) || b[4] - a[4]).slice(0, 6);
    const alasan = y => { const sama = y[3].filter(r => o[3].includes(r)).map(r => (SEKTOR[r] || [r])[0]).slice(0, 2); return [sama.length ? "sektor sama: " + sama.join(", ") : "", y[2] === o[2] ? "kampus sama" : ""].filter(Boolean).join("; "); };
    const sj2 = INTI.semua.filter(y => y[0] !== o[0] && y[3].some(r => o[3].includes(r))).sort((a, b) => ((provO(b) === provO(o)) - (provO(a) === provO(o))) || b[4] - a[4]).slice(0, 18);
    const baris = sj2.map(y => barisPk(y, undefined, alasan(y)));
    const lagi = baris.length > 6 ? (() => { const n = "lz" + (++INTI.lazyN); LAZY.set(n, () => `<ol class="ak-sdaftar ak-pkl ak-pkl-2s">${baris.slice(6).join("")}</ol>`); return `<details class="ak-terh-lagi" data-lazy="${n}"><summary>Lihat semua ${angka(baris.length)}</summary><div class="ak-lazyisi"></div></details>`; })() : "";
    return bagB("Pakar sejenis", baris.length ? `<ol class="ak-sdaftar ak-pkl ak-pkl-2s">${baris.slice(0, 6).join("")}</ol>${lagi}` : ""); };  const kiprahHtml = tk => riwayatTk(tk) + pendidikanTk(tk) + (dlist(tk?.kiprah).length ? `<section class="ak-dbagian"><h3>Kiprah EBT</h3><ol class="ak-linimasa">${dlist(tk.kiprah).toSorted((p, q) => (+q.tahun || 0) - (+p.tahun || 0)).map(k => `<li${k.tahun ? "" : ' class="tanpa-th"'}><b>${esc(k.tahun || "")}</b><span>${esc(bersihWiki(k.teks))} ${cip(k.sumber_url)}</span></li>`).join("")}</ol></section>` : "");
  /* ringkasan pakar: 3-4 kalimat dari baris direktori saja (tanpa klaim tambahan); SINTA menimpanya bila rincian tiba */
  const ringkasPakar = o => { const sek = o[3].slice(0, 3).map(r => (SEKTOR[r] || [r])[0].toLowerCase()), pr = prodiDari(o), top = o[8].slice(0, 3).join(", ");
    return [t("pk2.ring.1", {n: o[1], k: namaKp(o[2]), p: pr ? t("pk2.ring.prodi", {p: pr}) : ""}),
      sek.length ? t("pk2.ring.2", {s: sek.join(", "), tp: top ? t("pk2.ring.topik", {tp: top}) : ""}) : "",
      t("pk2.ring.3", {karya: angka(o[5] || 0), sitasi: angka(o[6] || 0), h: angka(o[4] || 0)}),
      t(o[13] === "s" ? "pk2.ring.sinta" : "pk2.ring.nosinta")].filter(Boolean).join(" "); };
  function buka(o, tk) {
    tk = tk || INTI.tkArr.find(t => t.pakar_id === o[0]) || INTI.tkArr.find(t => !t.pakar_id && pakarSama(t) === o); if (tk && !o[9] && urlOk(tk.foto_url)) o[9] = urlOk(tk.foto_url);
    const IK = {buka: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'};
    const tautan = [[`https://openalex.org/${o[0]}`, "OpenAlex"], o[10] && [`https://sinta.kemdiktisaintek.go.id/authors/profile/${o[10]}`, "SINTA"],
[`https://scholar.google.com/scholar?q=${encodeURIComponent('"' + o[1] + '"')}`, "Google Scholar"]].filter(Boolean);
    const status = o[13] === "s" ? ["ok", "Terdaftar di SINTA"] : o[13] === "x" ? ["", "Tidak ditemukan di SINTA"] : ["", "Belum dicocokkan dengan SINTA"];
    /* kepala lembar: foto, nama, institusi, label (prodi, SINTA, sektor) dan metrik semuanya di pita navy */
    const em = emailDari(o);
    $("akDIsi").innerHTML = `<div class="ak-dkepala ak-dk-pk"><div class="ak-pk-grid"><div class="ak-pk-foto">${sosok(o, true)}</div>
        <div class="ak-pk-tengah"><h2 id="akDNama">${esc(o[1])}</h2><p class="ak-pk-kp"><button type="button" class="ak-kp ak-kp-pil" data-kp="${esc(o[2])}" title="${esc(t("pk2.profil_kampus", {n: namaKp(o[2])}))}">${ikon(IK_KAMPUS, "currentColor")}${esc(namaKp(o[2]))}</button></p>
          <div class="ak-pil ak-mps">${status[0] === "ok" ? `<span class="ak-mp ak-mp-sinta">${ikon('<path d="m5 12 5 5 9-10"/>', "currentColor")}SINTA</span>` : `<span class="ak-mp ak-mp-redup">${esc(status[1])}</span>`}${tk ? pilPeranKb(tk.peran_energi) : ""}${o[15] === "diaspora" ? '<span class="ak-mp ak-mp-sinta">Diaspora</span>' : ""}${o[3].slice(0, 3).map(r => pilSektor(r)).join("")}${em ? `<a class="ak-mp ak-mp-a" href="mailto:${esc(em.list[0])}" title="Email kampus, bukan pribadi" aria-label="Email kampus, bukan pribadi">${ikon(IKON_MAIL, "currentColor")}Email</a>` : ""}${o[7] ? `<a class="ak-mp ak-mp-a" href="${esc(urlOrcid(o[7]))}" ${LUAR} title="ORCID" aria-label="ORCID">ORCID</a>` : ""}</div></div>
        <div class="ak-pk-angka">${metrik(o)}</div></div>
        <div class="ak-pojok">${dpTombol(o[0])}${koreksiBtn("pakar", o[0])}</div>${tk?.alasan ? `<p class="ak-rata ak-ringk">${esc(bersihWiki(tk.alasan))}</p>` : ""}<div class="ak-korw"></div></div>
      <div class="ak-dtubuh">${barisPakar(o)}${kiprahHtml(tk)}
        <section class="ak-dbagian" id="akRingkas"><h3>${esc(t("pk2.s.ringkas"))}</h3><p>${esc(ringkasPakar(o))}</p></section>
        <section class="ak-dbagian" id="akOrcid" hidden><h3>${esc(t("pk2.s.linimasa"))}</h3></section>
        ${o[12] ? `<section class="ak-dbagian"><h3>Bidang menurut SINTA</h3><p>${esc(o[12])}</p></section>` : ""}
        <section class="ak-dbagian"><h3>Topik riset utama</h3><div class="ak-topik">${o[8].map(t => `<span>${ikon('<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>', "currentColor")}${esc(t)}</span>`).join("")}</div></section>
        <section class="ak-dbagian" id="akKeahlian" hidden><h3>Bidang keahlian EBET</h3><div></div></section>
        <section class="ak-dbagian" id="akMetrik" hidden><h3>${esc(t("pk2.s.metrik"))}</h3><div></div></section>
        <section class="ak-dbagian" id="akTahunan" hidden><h3>Rekam jejak per tahun</h3><div class="ak-grafik2"></div></section>
        <section class="ak-dbagian" id="akScopus" hidden><h3>${esc(t("pk2.s.artikel"))}</h3><ol class="ak-karya"></ol></section>
        <section class="ak-dbagian" id="akKarya" hidden><h3>Karya ilmiah</h3>
          <div class="ak-ksaring"><div class="ak-seg" role="group" aria-label="Jenis karya"><button type="button" data-k="jenis" data-v="" aria-pressed="true">Semua</button><button type="button" data-k="jenis" data-v="jurnal" aria-pressed="false">Jurnal</button><button type="button" data-k="jenis" data-v="prosiding" aria-pressed="false">Prosiding</button><button type="button" data-k="jenis" data-v="buku" aria-pressed="false">Buku</button></div>
            <label class="ak-cari ak-kcari2"><span class="sr">Cari judul karya</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" autocomplete="off" placeholder="Cari judul karya"></label>
            <div class="ak-seg" role="group" aria-label="Urutkan karya"><button type="button" data-k="urut" data-v="sitasi" aria-pressed="true">Paling dikutip</button><button type="button" data-k="urut" data-v="terbaru" aria-pressed="false">Terbaru</button></div></div>
          <ol class="ak-karya"></ol><nav id="akKHal" class="ak-hal" aria-label="Halaman daftar karya"></nav></section>
        <section class="ak-dbagian" id="akAfl" hidden><h3>Afiliasi lain</h3><div></div></section>
        <section class="ak-dbagian" id="akBukuP" hidden><h3>Buku</h3><div></div></section>
        <section class="ak-dbagian" id="akBrP" hidden><h3>Berita terkait</h3><div></div></section>
        <section class="ak-dbagian" id="akRisetW" hidden><h3>Riset wilayah</h3><div class="ak-wchip"></div></section>
        <section class="ak-dbagian" id="akKolab" hidden><h3>Sering menulis bersama</h3><ol class="ak-sdaftar"></ol></section>
        <div id="akPkAkhir">${akhirPakar(o)}</div>${tk ? tautanTk(tk) : ""}
        <section class="ak-dbagian"><h3>Profil di luar</h3><div class="ak-tautan" id="akTautan">${tautan.map(([u, n]) => `<a href="${esc(u)}" ${LUAR}>${n}${ikon(IK.buka, "currentColor")}</a>`).join("")}</div></section>
      </div>`;
    /* tiap bagian jadi kontainer yang bisa dilipat; id dan hidden ikut pindah supaya pengisi async tetap menemukannya */
    for (const sc of $("akDIsi").querySelectorAll("section.ak-dbagian")) {
      const d = document.createElement("details"), sum = document.createElement("summary"), isi = document.createElement("div");
      d.className = "ak-dbagian"; if (sc.id) d.id = sc.id; d.hidden = sc.hidden; d.open = true; isi.className = "ak-disi";
      sum.append(sc.querySelector("h3")); isi.append(...sc.childNodes); d.append(sum, isi); sc.replaceWith(d);
    }
    bukaModal($("akLembar"));
    karya(o); keahlian(o);
    if (o[10]) rinciSinta(o);
    extraPakar(o); terhubungDi("P:" + o[0]);
    $("akLembar").querySelector(".ak-dlg").scrollTop = 0;
  }
  /* riwayat jabatan: linimasa vertikal, tahun di kiri, jabatan tebal + lembaga berlogo di kanan, "Kini" bila belum selesai */
  const riwayatTk = x => { const a = dlist(x?.riwayat).filter(r => r && (r.jabatan || r.lembaga)).toSorted((p, q) => (+String(q.mulai).slice(0, 4) || 0) - (+String(p.mulai).slice(0, 4) || 0)); if (!a.length) return "";
    const th = v => String(v || "").slice(0, 4);
    return `<section class="ak-dbagian"><div class="ak-disi"><h3>Riwayat jabatan</h3><ol class="ak-riw">${a.map(r => { const y = r.lembaga && INTI.lbArr.find(z => namaLb(z).includes(nrm(r.lembaga))), lg = y ? logoLb(y).replace('class="ak-lgo"', 'class="ak-lgo kecil"') : (r.lembaga && logoPemUrl(r.lembaga).length ? lgoIkon(logoPemUrl(r.lembaga), IK_GEDUNG, "var(--data1)", 1) : ""), kini = !r.selesai;
      return `<li><span class="ak-riw-t">${esc(th(r.mulai))}${kini || th(r.selesai) === th(r.mulai) ? "" : ` \u2013 ${esc(th(r.selesai))}`}</span><div class="ak-riw-i"><span class="ak-riw-j"><b>${esc(r.jabatan || "")}</b>${kini ? '<span class="ak-izin berlaku">Kini</span>' : ""}</span>${r.lembaga ? `<span class="ak-riw-l">${lg}${y ? `<button type="button" class="ak-pk" data-lb="${esc(y.id)}">${esc(r.lembaga)}</button>` : esc(r.lembaga)}</span>` : ""}</div>${urlOk(r.sumber_url) ? `<a class="ak-riw-s" href="${esc(urlOk(r.sumber_url))}" ${LUAR} title="Sumber: ${esc(hostDari2(urlOk(r.sumber_url)))}" aria-label="Sumber: ${esc(hostDari2(urlOk(r.sumber_url)))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>` : ""}</li>`; }).join("")}</ol></div></section>`; };
  const pendidikanTk = x => { const a = dlist(x?.pendidikan).filter(r => r && (r.institusi || r.bidang)).toSorted((p, q) => (+String(q.selesai || q.mulai).slice(0, 4) || 0) - (+String(p.selesai || p.mulai).slice(0, 4) || 0)); if (!a.length) return "";
    const th = v => String(v || "").slice(0, 4);
    return `<section class="ak-dbagian"><div class="ak-disi"><h3>${esc(t("dir.pendidikan", {}))}</h3><ol class="ak-riw">${a.map(r => { const y = r.institusi && INTI.lbArr.find(z => namaLb(z).includes(nrm(r.institusi))), u = urlOk(r.sumber_url);
      return `<li><span class="ak-riw-t">${esc(th(r.mulai))}${th(r.selesai) && th(r.selesai) !== th(r.mulai) ? ` \u2013 ${esc(th(r.selesai))}` : ""}</span><div class="ak-riw-i"><span class="ak-riw-j"><b>${esc([r.jenjang, r.bidang].filter(Boolean).join(", "))}</b>${r.gelar ? `<span class="ak-izin">${esc(r.gelar)}</span>` : ""}</span>${r.institusi ? `<span class="ak-riw-l">${y ? `<button type="button" class="ak-pk" data-lb="${esc(y.id)}">${esc(r.institusi)}</button>` : esc(r.institusi)}</span>` : ""}</div>${u ? `<a class="ak-riw-s" href="${esc(u)}" ${LUAR} title="Sumber: ${esc(hostDari2(u))}" aria-label="Sumber: ${esc(hostDari2(u))}">${srcIkon}</a>` : ""}</li>`; }).join("")}</ol></div></section>`; };
  /* TAUTAN (baru): LinkedIn, X, situs, Scholar; hanya https, dibuka di tab baru */
  const TAUTAN_JENIS = {linkedin: ["LinkedIn", '<path d="M5 9v10M5 5v.01M10 19v-6a3 3 0 0 1 6 0v6M10 9v10"/>'], x: ["X", '<path d="M5 5l14 14M19 5 5 19"/>'], web: ["Situs", IKON_WEB], scholar: ["Scholar", '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c2 2 10 2 12 0v-5"/>']};
  const tautanTk = x => { const a = dlist(x?.tautan).filter(r => r && urlOk(r.url) && /^https:/i.test(r.url)); if (!a.length) return "";
    return `<section class="ak-dbagian"><div class="ak-disi"><h3>${esc(t("dir.tautan", {}))}</h3><div class="ak-tautan">${a.map(r => { const j = TAUTAN_JENIS[r.jenis] || [kapital(r.jenis || "Tautan"), IK_LUAR]; return `<a href="${esc(r.url)}" ${LUAR}>${ikon(j[1], "currentColor")}${esc(j[0])}${ikon(IK_LUAR, "currentColor")}</a>`; }).join("")}</div></div></section>`; };

  /* ----- bagian tambahan di dialog pakar: riset wilayah dan penulis bersama ----- */
  function extraPakar(o) {
    const id = o[0];
    ambilData("pakar_ekstra").then(d => { const x = d?.[id], el = $("akDIsi"); if (!x || karyaId !== id || !el) return;
      if (x.orcid && !o[7] && !$("akTautan")?.querySelector('a[href*="orcid.org"]')) $("akTautan")?.insertAdjacentHTML("beforeend", `<a href="https://orcid.org/${esc(x.orcid)}" ${LUAR}>ORCID${ikon(IK_LUAR, "currentColor")}</a>`);
      if (dlist(x.dana).length) { el.querySelector(".ak-dana-p")?.remove();
        el.insertAdjacentHTML("beforeend", `<section class="ak-bg ak-dana-p"><h3><i class="ak-kotak"></i>PENYANDANG DANA RISET</h3><ul class="ak-lsumber">${dlist(x.dana).filter(f => f.nama && f.karya).map(f => `<li><b>${esc(f.nama)}</b> <small class="ak-lper">${esc(`${angka(f.karya)} karya${f.tahun ? ", terakhir " + f.tahun : ""}`)}</small>${f.contoh?.url && urlOk(f.contoh.url) ? ` <small class="ak-lper">${tautanLuar(urlOk(f.contoh.url), esc(f.contoh.judul || "contoh karya"))}</small>` : ""}</li>`).join("")}</ul><small class="ak-lper">Sumber OpenAlex, dari pernyataan pendanaan di makalah (Crossref Funder Registry); hanya karya 2015 ke atas</small></section>`); }
      if (x.jabatan) { el.querySelector(".ak-jabatan-p")?.remove(); const j = x.jabatan, th = (a, b) => [a, b].filter(Boolean).map(v => String(v).slice(0, 4)).join(" sampai ");
        el.insertAdjacentHTML("beforeend", `<section class="ak-bg ak-jabatan-p"><h3><i class="ak-kotak"></i>RIWAYAT JABATAN</h3><ul class="ak-lsumber">${j.sekarang ? `<li><b>${esc(j.sekarang.organisasi)}</b> <small class="ak-lper">${esc(["sekarang", j.sekarang.negara, j.sekarang.mulai ? "sejak " + String(j.sekarang.mulai).slice(0, 4) : ""].filter(Boolean).join(", "))}</small></li>` : ""}${dlist(j.riwayat).filter(r => !j.sekarang || r.organisasi !== j.sekarang.organisasi || r.selesai).map(r => `<li>${esc(r.organisasi)} <small class="ak-lper">${esc([r.peran, r.negara, th(r.mulai, r.selesai)].filter(Boolean).join(", "))}</small></li>`).join("")}</ul><small class="ak-lper">${urlOk(j.sumber_url) ? tautanLuar(urlOk(j.sumber_url), /orcid/.test(j.sumber_url) ? "Sumber ORCID" : "Sumber OpenAlex") : "Sumber ORCID"}, diisi sendiri oleh pakar</small></section>`); }
      if (dlist(x.dataset).length) { el.querySelector(".ak-dataset-p")?.remove();
        el.insertAdjacentHTML("beforeend", `<section class="ak-bg ak-dataset-p"><h3><i class="ak-kotak"></i>DATASET TERBUKA</h3><ul class="ak-lsumber">${dlist(x.dataset).map(t => `<li>${urlOk(t.url) ? tautanLuar(urlOk(t.url), esc(t.judul)) : esc(t.judul)} <small class="ak-lper">${esc([t.repositori, t.tahun].filter(Boolean).join(", "))}</small></li>`).join("")}</ul><small class="ak-lper">Dicocokkan lewat ORCID pembuat dataset</small></section>`); }
      /* bidang keahlian dan rekan penulis di direktori (OpenAlex, karya energi terbarukan 2015 ke atas) */
      if (dlist(x.topik).length) { el.querySelector(".ak-topik-p")?.remove();
        el.insertAdjacentHTML("beforeend", `<section class="ak-bg ak-topik-p"><h3><i class="ak-kotak"></i>BIDANG KEAHLIAN EBET</h3><ul class="ak-lsumber">${dlist(x.topik).filter(t => t.nama).map(t => `<li><b>${esc(t.nama)}</b>${t.karya ? ` <small class="ak-lper">${esc(angka(t.karya) + " karya")}</small>` : ""}</li>`).join("")}</ul><small class="ak-lper">Sumber OpenAlex, topik karya pakar; hanya topik energi terbarukan</small></section>`); }
      const rek = dlist(x.rekan).map(r => [r, INTI.peta.get(r.id)]).filter(([, p]) => p);
      if (rek.length) { el.querySelector(".ak-rekan-p")?.remove();
        el.insertAdjacentHTML("beforeend", `<section class="ak-bg ak-rekan-p"><h3><i class="ak-kotak"></i>REKAN PENULIS DI DIREKTORI</h3><ul class="ak-lsumber">${rek.map(([r, p]) => `<li><button type="button" class="ak-rk-b" data-buka="${esc(p[0])}">${esc(p[1])}</button> <small class="ak-lper">${esc(`${p[2]}, ${angka(r.karya)} karya bersama${r.tahun ? ", terakhir " + r.tahun : ""}`)}</small></li>`).join("")}</ul><small class="ak-lper">Sumber OpenAlex, karya energi terbarukan bersama sejak 2015</small></section>`); }
      if (!dlist(x.paten).length) return; el.querySelector(".ak-paten-p")?.remove();
      el.insertAdjacentHTML("beforeend", `<section class="ak-bg ak-paten-p"><h3><i class="ak-kotak"></i>PATEN</h3><ul class="ak-lsumber">${dlist(x.paten).map(p => `<li>${urlOk(p.sumber_url) ? tautanLuar(urlOk(p.sumber_url), esc(kapital(String(p.judul).toLowerCase()))) : esc(p.judul)} <small class="ak-lper">${esc([p.status === "diberi" ? "Paten diberi" : ["Permohonan", p.status].filter(Boolean).join(" "), p.jenis, p.nomor, tglID(p.tanggal), p.pemegang].filter(Boolean).join(", "))}</small></li>`).join("")}</ul><small class="ak-lper">Sumber PDKI DJKI; penemu dicocokkan dari nama dan afiliasi</small></section>`); });
    ambilData("tokoh").then(d => { const tkh = dlist(Array.isArray(d) ? d : d?.tokoh).find(x => x.pakar_id === id), el = $("akDIsi"); if (!tkh || karyaId !== id || !el || !dlist(tkh.kiprah).length) return; el.querySelector(".ak-kiprah-tk")?.remove();
      el.insertAdjacentHTML("beforeend", `<section class="ak-bg ak-kiprah-tk"><h3><i class="ak-kotak"></i>Kiprah EBT</h3>${tkh.peran_energi ? pilPeranKb(tkh.peran_energi) : ""}<ol class="ak-linimasa">${dlist(tkh.kiprah).toSorted((p, q) => (+q.tahun || 0) - (+p.tahun || 0)).map(k => `<li${k.tahun ? "" : ' class="tanpa-th"'}><b>${esc(k.tahun || "")}</b><span>${esc(bersihWiki(k.teks))} ${cip(k.sumber_url)}</span></li>`).join("")}</ol></section>`); });
    ambilData("buku").then(d => { const a = dlist(Array.isArray(d) ? d : d?.buku).filter(b => dlist(b.penulis).some(p => p.pakar_id === id)), sek = $("akBukuP"); if (!a.length || karyaId !== id || !sek) return;
      sek.querySelector("div").innerHTML = `<ul class="ak-lsumber">${a.slice(0, 8).map(b => `<li>${urlOk(b.url) ? tautanLuar(urlOk(b.url), esc(b.judul)) : esc(b.judul)} <small class="ak-lper">${esc([b.penerbit, b.tahun].filter(Boolean).join(", "))}</small></li>`).join("")}</ul>`; sek.hidden = false; });
    ambilData("afiliasi").then(d => { const a = dlist(d?.[id]).filter(x => x && x.nama_lembaga), sek = $("akAfl"); if (!a.length || karyaId !== id || !sek) return;
      sek.querySelector("div").innerHTML = `<div class="ak-afg">${a.map(x => { const th = [x.mulai, x.selesai].filter(Boolean), per = kapital(String(x.peran || x.peran_asli || "").trim());
        const isi = `${lgoIkon(logoOrg(x.nama_lembaga, x.lembaga_id), IK_GEDUNG, "var(--line-ctl)")}<span class="ak-afg-t"><b>${esc(x.nama_lembaga)}</b><span class="ak-pil">${per ? `<span class="ak-mp">${ikon(IK_ORANG, "currentColor")}${esc(per)}</span>` : ""}${th.length ? `<span class="ak-mp">${ikon(IKP.tahun, "currentColor")}${th.length > 1 ? esc(th.join(" sampai ")) : "Sejak " + esc(th[0])}</span>` : ""}</span></span>`;
        return x.lembaga_id ? `<button type="button" class="ak-afg-i" data-lb="${esc(x.lembaga_id)}">${isi}</button>` : `<div class="ak-afg-i">${isi}</div>`; }).join("")}</div>`; sek.hidden = false; });
    ambilData("berita").then(d => { const a = dlist(Array.isArray(d) ? d : d?.berita).filter(b => dlist(b?.entitas).some(e => e.jenis === "pakar" && e.id === id)).sort((x, y) => String(y.tanggal).localeCompare(String(x.tanggal))), sek = $("akBrP"); if (!a.length || karyaId !== id || !sek) return;
      sek.querySelector("div").innerHTML = `<ul class="ak-lsumber">${a.slice(0, 5).map(b => `<li>${urlOk(b.url) ? tautanLuar(urlOk(b.url), esc(b.judul)) : esc(b.judul)} <small class="ak-lper">${esc([b.media, tglID(b.tanggal)].filter(Boolean).join(", "))}</small></li>`).join("")}</ul>${a.length > 5 ? `<button type="button" class="ak-pk" data-brt="pakar:${esc(id)}">Lihat semua ${angka(a.length)} berita</button>` : ""}`; sek.hidden = false; });
    ambilData("riset").then(d => { if (!Array.isArray(d) || karyaId !== id) return; nanti(() => {
      indeksRiset(d); const a = pakarRiset.get(id) || [], sek = $("akRisetW"); if (!a.length || karyaId !== id || !sek) return;
      const n = {}; for (const x of a) for (const key of new Set(dlist(x.wilayah).filter(w => w && w.prov).map(w => w.kab ? w.prov + "|" + w.kab : String(w.prov)))) n[key] = (n[key] || 0) + 1;
      const top = Object.entries(n).sort((x, y) => y[1] - x[1]).slice(0, 10);
      if (!top.length) return;
      sek.querySelector(".ak-wchip").innerHTML = top.map(([key, c]) => { const i = key.indexOf("|"), lab = i < 0 ? provT(key) : `${key.slice(i + 1)}, ${provT(key.slice(0, i))}`;
        return `<button type="button" class="ak-wc" data-rw="${esc(key)}" title="Lihat riset wilayah ini">${ikon(IKON_PIN, "currentColor")}${esc(lab)}<small>${angka(c)}</small></button>`; }).join("");
      sek.hidden = false; }); });
    ambilData("kolaborasi").then(d => { if (!d || typeof d !== "object" || !Object.hasOwn(d, id) || karyaId !== id) return;
      const l = dlist(d[id]).filter(x => x && INTI.peta.has(x.id)).sort((x, y) => (y.n || 0) - (x.n || 0)).slice(0, 8), sek = $("akKolab"); if (!l.length || !sek) return;
      sek.querySelector("ol").innerHTML = l.map(x => { const p = INTI.peta.get(x.id), ct = dlist(x.contoh)[0]?.judul;
        return `<li><button type="button" class="ak-sbuka" data-pk="${esc(p[0])}"${ct ? ` title="${esc(ct)}"` : ""}>${foto(p)}<span><b>${esc(p[1])}</b><small>${esc(p[2])}</small></span></button><em class="ak-hp"><b>${angka(x.n)}</b> karya bersama</em></li>`; }).join("");
      sek.hidden = false; });
  }
  return {buka};
}
