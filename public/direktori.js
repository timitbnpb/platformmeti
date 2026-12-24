/* /direktori: direktori Jaringan METI untuk anggota ke atas (cek sesi di router). Data dari GET /api/direktori (R2 potret anggota; src/direktori.js).
   Baris pakar = [id, nama, kampus, [sektor], h, karya, sitasi, orcid, [topik], foto, idSinta, prodi, subjek, status (s terdaftar SINTA,
   x tidak ada, "" belum dicek), logo kampus]. Semua teks dari luar di-escape. Port dari akademisi.js (KP D3, ADR-05: kelas .ak-*). */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  /* proyek, regulasi, wilayah punya satu rumah sendiri: tautan ?tampil= lama dialihkan, id ikut terbawa */
  const RUMAH = {proyek: "/proyek", regulasi: "/regulasi", wilayah: "/wilayah"};
  function aliheLama() { const qs = new URLSearchParams(location.search), k = qs.get("tampil") || (location.hash.match(/^#(?:tampil=)?(proyek|regulasi|wilayah)\b/) || [])[1]; if (!RUMAH[k]) return false;
    const id = qs.get("id") || qs.get(k) || (k === "wilayah" ? qs.get("prov") || qs.get("wilayah") : "") || (location.hash.match(/[#&]id=([^&]+)/) || [])[1] || (/^#(?!tampil=)(?!(?:proyek|regulasi|wilayah)\b)./.test(location.hash) ? decodeURIComponent(location.hash.slice(1)) : "");
    location.replace(RUMAH[k] + (!id ? "" : k === "proyek" ? "#" + encodeURIComponent(id) : k === "regulasi" ? "?id=" + encodeURIComponent(id) : "?prov=" + encodeURIComponent(id.split("|")[0]))); return true; }
  if (aliheLama()) return;
  /* kamus i18n (public/i18n.js, kunci dir.*) */
  const t = (k, v) => (globalThis.JM && JM.ada && JM.ada(k) ? JM.t(k, v) : k);
  /* CSP tanpa style= inline: template memakai data-st, diterapkan lewat CSSOM (cssText) begitu node masuk DOM; nilai warna = var(--token) */
  /* daftar putih properti + nilai: warna dari data tidak bisa menyelundupkan deklarasi lain (position:fixed dst.) */
  const ST_PROP = new Set(["--gw", "--n", "--w0", "--w", "-webkit-line-clamp", "background", "color", "fill", "height", "width"]), ST_NILAI = /^[#\w\s.%(),-]{1,80}$/;
  const terapSt = n => { if (n.nodeType !== 1) return; for (const e of n.matches("[data-st]") ? [n, ...n.querySelectorAll("[data-st]")] : n.querySelectorAll("[data-st]")) {
    for (const d of e.getAttribute("data-st").split(";")) { const i = d.indexOf(":"), k = d.slice(0, i).trim(), v = d.slice(i + 1).trim(); if (i > 0 && ST_PROP.has(k) && ST_NILAI.test(v) && !/url\(/i.test(v)) e.style.setProperty(k, v); }
    e.removeAttribute("data-st"); } };
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) terapSt(n); }).observe(document.documentElement, {childList: true, subtree: true});
  document.addEventListener("keydown", e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { const c = document.getElementById("akCari"); if (c) { e.preventDefault(); c.focus(); c.select(); } } });
  document.addEventListener("mouseover", e => { const b = e.target.closest?.(".ak-kbtn"); if (b) b.title = b.textContent.trim(); });
  /* warna untuk MapLibre dan kanvas tidak mengenal var(): selesaikan token ke nilai terhitung (ikut tema) */
  const rv = c => { const m = /^var\((--[\w-]+)\)$/.exec(String(c)); return m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || "gray" : c; };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const angka = n => (globalThis.JM && JM.angka ? JM.angka(Number(n || 0)) : String(Number(n || 0)));
  const fmt1 = n => (globalThis.JM && JM.angka ? JM.angka(Number(n), {desimal: 1}) : String(Math.round(Number(n) * 10) / 10));
  const nol = n => n == null || n === "" || Number.isNaN(Number(n)) ? "\u2013" : angka(n);
  const inisial = n => n.replace(/[^\p{L} ]/gu, "").split(/\s+/).filter(w => w.length > 1).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
  const LUAR = 'target="_blank" rel="noopener noreferrer"';
  const PER_HAL = 24;
  const RE_KAMPUS = /universitas|university|institut|institute|politeknik|polytechnic|sekolah tinggi|akademi|college|school/i;
  const jenisK = k => k === "Afiliasi belum diketahui" ? "l" : RE_KAMPUS.test(k) ? "k" : "l";
  /* SEKTOR = taksonomi kepakaran K16 (19 kode, dua kelompok). Label ID tertanam = utang i18n. Warna hanya token. */
  const SEKTOR = {
    "surya": ["Surya", '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>', "var(--accent-isi)"],
    "bayu": ["Bayu (angin)", '<path d="M12 12V21M12 12V3M12 12l7.5 4M12 12l-7.5 4"/><circle cx="12" cy="12" r="1.6"/>', "var(--accent-isi)"],
    "hidro": ["Hidro", '<path d="M12 3s-5 6-5 9a5 5 0 0 0 10 0c0-3-5-9-5-9z"/><path d="M2 21c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1"/>', "var(--accent-isi)"],
    "panas-bumi": ["Panas bumi", '<path d="m3 20 6-10 2 3 2-4 8 11z"/><path d="M12 6c0-2 1-3 3-3M10 5c-1-1-1-2 0-3"/>', "var(--accent-isi)"],
    "bioenergi": ["Bioenergi", '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19c3-4 6-6 10-8"/>', "var(--accent-isi)"],
    "biomassa-sampah": ["Biomassa dan sampah", '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', "var(--accent-isi)"],
    "nuklir": ["Nuklir", '<circle cx="12" cy="12" r="2"/><path d="M12 4a8 8 0 0 1 6.9 4M4 12a8 8 0 0 1 4-6.9M12 20a8 8 0 0 1-6.9-4M20 12a8 8 0 0 1-4 6.9"/>', "var(--accent-isi)"],
    "hidrogen": ["Hidrogen", '<circle cx="8" cy="12" r="3"/><circle cx="16" cy="12" r="3"/><path d="M11 12h2"/>', "var(--accent-isi)"],
    "laut": ["Energi laut", '<path d="M2 16c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/><path d="M2 11c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/>', "var(--accent-isi)"],
    "penyimpanan": ["Penyimpanan", '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M7 10v4M11 10v4"/>', "var(--accent-isi)"],
    "jaringan": ["Jaringan", '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M11 7.3 6 16.8M13 7.3l5 9.5M7.5 19h9"/>', "var(--accent-isi)"],
    "efisiensi": ["Efisiensi", '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>', "var(--accent-isi)"],
    "elektrifikasi": ["Elektrifikasi", '<path d="M13 3 6 13h5l-1 8 7-10h-5z"/>', "var(--accent-isi)"],
    "karbon": ["Karbon", '<path d="M7 15a4 4 0 1 1 1-8 5 5 0 0 1 9 2 3 3 0 0 1 0 6z"/>', "var(--accent-isi)"],
    "pembiayaan": ["Pembiayaan", '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.7c0 2.3-5 1.3-5 3.6 0 1 1 1.7 2.5 1.7s2.5-.6 2.5-1.5M12 6.5v1.5M12 16v1.5"/>', "var(--accent-isi)"],
    "kebijakan": ["Kebijakan", '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>', "var(--accent-isi)"],
    "industri": ["Industri", '<path d="M3 21V9l6 4V9l6 4V5h6v16z"/>', "var(--accent-isi)"],
    "transisi-adil": ["Transisi adil", '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M15.5 14.5c3 0 5.5 1.7 5.5 4.5"/>', "var(--accent-isi)"],
    "riset-data": ["Riset dan data", '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', "var(--accent-isi)"],
  };
  const SEKTOR_GRUP = [["Teknologi", ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "nuklir", "hidrogen", "laut", "penyimpanan", "jaringan", "efisiensi", "elektrifikasi"]], ["Lintas bidang", ["karbon", "pembiayaan", "kebijakan", "industri", "transisi-adil", "riset-data"]]];
  const SEKTOR_TERKAIT = new Set();
  /* tiap sektor punya warna sendiri (chip, pil, kartu topik); oklch tua supaya teks putih terbaca di tema terang dan gelap */
  const WARNA_SEKTOR = {surya: [52, .14, 65], bayu: [50, .10, 210], hidro: [48, .17, 258], "panas-bumi": [50, .19, 28], bioenergi: [50, .13, 148], "biomassa-sampah": [50, .12, 122], nuklir: [46, .20, 305], hidrogen: [50, .12, 235], laut: [48, .09, 185], penyimpanan: [48, .20, 330], jaringan: [46, .19, 275], efisiensi: [56, .13, 92], elektrifikasi: [54, .17, 48], karbon: [46, .03, 250], pembiayaan: [46, .13, 40], kebijakan: [50, .19, 355], industri: [40, .03, 255], "transisi-adil": [50, .10, 172]};
  for (const [k, [l, c, h]] of Object.entries(WARNA_SEKTOR)) if (SEKTOR[k]) SEKTOR[k][2] = `oklch(${l}% ${c} ${h})`;
  const ikon = (d, w) => `<svg class="ak-ikon" viewBox="0 0 24 24" aria-hidden="true" data-st="--w:${w}">${d}</svg>`;
  const pilSektor = (r, utama) => { const [l, d, w] = SEKTOR[r] || [r, "", "var(--ink2)"];
    return `<span class="ak-r${utama ? " utama" : ""}" data-st="--w0:${w}">${d ? ikon(d, w) : ""}${esc(l)}</span>`; };
  /* judul HURUF BESAR SEMUA dari sumber jadi Huruf Judul; nama jurnal OpenAlex "A/A" kembar diambil satu */
  const KECIL = new Set("a an and as at by for from in into of on or the to with via di dan untuk dari pada yang ke dengan atau dalam terhadap sebagai oleh".split(" "));
  const rapiJudul = t => { t = String(t || "").trim(); if (!t || /\p{Ll}/u.test(t) || t.length < 16) return t;
    return t.toLowerCase().replace(/[\p{L}\d][\p{L}\d'’-]*/gu, (w, i) => i && KECIL.has(w) && !/[:\u2013\u2014]\s*$/.test(t.slice(0, i)) ? w : w[0].toUpperCase() + w.slice(1)); };
  const rapiJurnal = t => { const p = String(t || "").split("/"), n = x => x.trim().toLowerCase().replace(/^the\s+/, "");
    return p.length === 2 && n(p[0]) === n(p[1]) ? p[0].trim() : String(t || ""); };
  const METRIK = [[4, "h-index", "Pengaruh riset", '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
    [5, "Karya", "Publikasi ilmiah", '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'],
    [6, "Sitasi", "Dikutip peneliti lain", '<path d="M7 7h4v6H5v-2c0-2 1-4 2-4zM15 7h4v6h-6v-2c0-2 1-4 2-4z"/>']];
  const metrik = o => `<div class="ak-metrik">${METRIK.map(([i, l, t, d]) => `<div title="${t}"><span class="ak-mlabel">${ikon(d, "currentColor")}${l}</span><b>${nol(o[i])}</b></div>`).join("")}</div>`;

  const st = {q: "", prov: new Set(), kampus: new Set(), prodi: "", sumber: "", urut: 4, sektor: new Set(), bidang: "", hal: 1, kJenis: "k", baru: false};
  let baruSet = new Set();
  let semua = [], hasil = [], perK = {}, tunda = 0;
  /* logo kampus: dari data pakar, lalu field logo di kampus.json (dibaca lewat Proxy supaya semua pemakai logoK ikut) */
  const logoK = new Proxy({}, {get: (t, k) => t[k] || (typeof k === "string" ? LKAMP.get(kunciKp(k))?.logo || kampusInfo?.[k]?.logo : undefined)});
  const PROV = {11: "Aceh", 12: "Sumatera Utara", 13: "Sumatera Barat", 14: "Riau", 15: "Jambi", 16: "Sumatera Selatan", 17: "Bengkulu", 18: "Lampung", 19: "Kepulauan Bangka Belitung", 21: "Kepulauan Riau",
    31: "DKI Jakarta", 32: "Jawa Barat", 33: "Jawa Tengah", 34: "DI Yogyakarta", 35: "Jawa Timur", 36: "Banten", 51: "Bali", 52: "Nusa Tenggara Barat", 53: "Nusa Tenggara Timur",
    61: "Kalimantan Barat", 62: "Kalimantan Tengah", 63: "Kalimantan Selatan", 64: "Kalimantan Timur", 65: "Kalimantan Utara", 71: "Sulawesi Utara", 72: "Sulawesi Tengah", 73: "Sulawesi Selatan",
    74: "Sulawesi Tenggara", 75: "Gorontalo", 76: "Sulawesi Barat", 81: "Maluku", 82: "Maluku Utara", 91: "Papua", 92: "Papua Barat", 93: "Papua Selatan", 94: "Papua Tengah", 95: "Papua Pegunungan", 96: "Papua Barat Daya"};
  let kampusInfo = {}, kontak = {}, peta = new Map(), dp = new Set(), tokenS = 0, sibuk = false;
  const DP_KEY = "ak-dp", PERLU_KEY = "ak-dp-perlu";
  const nanti = f => { let s = 0; const go = () => { if (!s++) f(); }; requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 120); };
  const provK = k => kampusInfo[k]?.prov || null, provO = o => provK(o[2]);
  const provNama = v => PROV[v] || "";
  /* provinsi, kampus, sektor: multi pilih (Set); kosong = semua. "?" = lokasi belum diketahui */
  const cocokProv = o => !st.prov.size || st.prov.has(provO(o) || "?");
  const cocokProvK = k => !st.prov.size || st.prov.has(provK(k) || "?");
  /* tandai centang di daftar pop-up tanpa menggambar ulang (gulir daftar tetap) */
  const tandai = (box, kunci, s) => box.querySelectorAll("button[role=option]").forEach(b => b.setAttribute("aria-selected", String(b.dataset[kunci] ? s.has(b.dataset[kunci]) : !s.size)));
  /* L10: himpunan saringan multi-pilih per tab (lihat msTandai dan seterusnya) */
  const MSG = {}, dalam = (s, v) => !s.size || [].concat(v).some(y => s.has(y));
  const balik = (s, v) => { const t = new Set(v ? s : []); if (v) t.has(v) ? t.delete(v) : t.add(v); return t; };
  const emailOk = e => typeof e === "string" && /^[^\s@<>"']+@[^\s@<>"']+$/.test(e);
  const IKON_PIN = '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', IKON_MAIL = '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    IKON_TANDA = '<path d="M6 4h12v17l-6-4-6 4z"/>', IKON_WEB = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>';
  /* email: dari ORCID (kontak.json), kalau tidak ada email resmi kampus; tak ada keduanya = null */
  const emailDari = o => { const a = [].concat(kontak[o[0]]?.email || []).filter(emailOk); if (a.length) return {list: a, sumber: "ORCID"};
    const k = [].concat(kampusInfo[o[2]]?.email || []).filter(emailOk); return k.length ? {list: k, sumber: "Email kampus"} : null; };

  /* foto pakar: foto induk, lalu foto_pakar.json (statis, dimuat malas); tanpa foto = siluet netral, bukan inisial */
  const FOTO_PAKAR = new Map(); let fotoPakarMuat = false;
  const idOA = k => String(k).replace(/^https?:\/\/openalex\.org\//, "").replace(/^oa-/, "");
  const muatFotoPakar = () => { if (fotoPakarMuat) return; fotoPakarMuat = true; ambilJson("/data/foto_pakar.json").then(d => { if (!d || typeof d !== "object" || Array.isArray(d)) return; for (const [k, v] of Object.entries(d)) if (urlOk(v?.foto_url)) FOTO_PAKAR.set(idOA(k), v.foto_url); if (FOTO_PAKAR.size) gambar(false); }); };
  /* kampus: nama baku, singkatan, alias Inggris, logo dari logo_kampus.json (agent pipa; skema dibaca longgar); tanpa berkas dipakai tabel kecil ini */
  const LKAMP = new Map(); let lkMuat = false;
  const kunciKp = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const KP_BAKU = [["UI", "Universitas Indonesia", "university of indonesia"], ["ITB", "Institut Teknologi Bandung", "bandung institute of technology"], ["BRIN", "Badan Riset dan Inovasi Nasional", "national research and innovation agency"],
    ["UGM", "Universitas Gadjah Mada", "gadjah mada university"], ["ITS", "Institut Teknologi Sepuluh Nopember", "sepuluh nopember institute of technology"], ["UNS", "Universitas Sebelas Maret", "sebelas maret university"],
    ["Undip", "Universitas Diponegoro", "diponegoro university"], ["UB", "Universitas Brawijaya", "university of brawijaya|brawijaya university"], ["Unpad", "Universitas Padjadjaran", "padjadjaran university|padjajaran university"], ["IPB", "IPB University", "bogor agricultural university|institut pertanian bogor"],
    ["UM", "Universitas Negeri Malang", "state university of malang"], ["Unri", "Universitas Riau", "riau university|university of riau"], ["Unsri", "Universitas Sriwijaya", "sriwijaya university"], ["USK", "Universitas Syiah Kuala", "syiah kuala university"], ["USU", "Universitas Sumatera Utara", "university of north sumatra|north sumatra university"], ["Unud", "Universitas Udayana", "udayana university"], ["UNP", "Universitas Negeri Padang", "state university of padang|padang state university"]];
  for (const [pendek, nama, al] of KP_BAKU) { const r = {nama, pendek, logo: ""}; [nama, pendek, ...al.split("|")].forEach(n => LKAMP.set(kunciKp(n), r)); }
  const ciNama = n => (String(n || "").trim().toUpperCase().charCodeAt(0) || 0) % 5;   /* warna per huruf pertama dari 5 pasangan token */
  const infoKp = k => LKAMP.get(kunciKp(k));
  const namaKp = k => infoKp(k)?.nama || k, pendekKp = k => infoKp(k)?.pendek || potong(k, 16);
  const monoKp = k => (infoKp(k)?.pendek || String(k || "?").replace(/\b(universitas|university|institut|institute|of|the|dan)\b/gi, "").split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 3) || "?").toUpperCase().slice(0, 4);
  const muatLogoKampus = () => { if (lkMuat) return; lkMuat = true; ambilJson("/data/logo_kampus.json").then(d => { if (!d || typeof d !== "object") return;
    const a = Array.isArray(d) ? d : Array.isArray(d.kampus) ? d.kampus : Array.isArray(d.baris) ? d.baris : Object.entries(d.kampus || d).map(([k, v]) => typeof v === "string" ? {nama_baku: k, logo: v} : Object.assign({_k: k}, v));
    for (const e of a) { const baku = e && (e.lengkap || e.nama_baku || e.nama); if (!baku) continue;   /* skema logo_kampus.json: {nama: singkatan, lengkap: nama baku, alias: [...], logo} */
      const r = {nama: baku, pendek: e.singkatan || e.pendek || (e.lengkap ? e.nama : "") || infoKp(baku)?.pendek || "", logo: urlOk(e.logo || e.logo_url || e.url || "")};
      [baku, e._k, e.nama, e.singkatan, e.pendek, ...[].concat(e.alias || [], e.alias_en || [], e.nama_en || [])].filter(Boolean).forEach(n => LKAMP.set(kunciKp(n), r)); }
    if (LKAMP.size) gambar(false); }); };
  /* lencana logo kampus di pojok foto: monogram singkatan di bawah, gambar di atasnya; gambar gagal = dibuang, monogram tinggal */
  const lencanaKp = (k, lg) => `<span class="ak-pk2-lb" title="${esc(namaKp(k))}"><b>${esc(monoKp(k))}</b>${urlOk(lg || logoK[k]) ? `<img src="${esc(urlOk(lg || logoK[k]))}" alt="" loading="lazy" referrerpolicy="no-referrer" width="40" height="40" decoding="async">` : ""}</span>`;
  const pilKp = k => `<button type="button" class="ak-pk2-kp" data-kp="${esc(k)}" title="${esc(t("pk2.profil_kampus", {n: namaKp(k)}))}">${ikon(IK_KAMPUS, "currentColor")}<span>${esc(namaKp(k))}</span></button>`;
  const foto = (o, besar) => { const u = o[9] || FOTO_PAKAR.get(o[0]);
    return u ? `<img class="ak-foto${besar ? " besar" : ""}" src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" width="48" height="48" decoding="async">` : `<span class="ak-foto ak-pk2-sil${besar ? " besar" : ""}" aria-hidden="true"><svg viewBox="0 0 24 24">${SIL}</svg></span>`; };
  /* institusi dulu, prodi (bila ada) sebagai label di bawahnya */
  const sub = o => `<p>${esc(o[2])}</p>${o[11] ? `<span class="ak-prodi">${esc(prodiDari(o))}</span>` : ""}`;
  const logo = o => lencanaKp(o[2], o[14]);
  const sosok = (o, besar) => `<span class="ak-sosok${besar ? " besar" : ""}">${foto(o, besar)}${logo(o)}</span>`;
  const logoKecil = k => denganBintang(urlOk(logoK[k]) ? `<img class="ak-klogo" src="${esc(urlOk(logoK[k]))}" alt="" loading="lazy" referrerpolicy="no-referrer" width="30" height="30" decoding="async">` : `<span class="ak-klogo kosong" aria-hidden="true">${ikon(IK_KAMPUS, "currentColor")}</span>`, "K:" + k);

  /* kartu: foto bulat berlogo kampus dan nama; di bawahnya label yang bisa diklik
     untuk menyaring (institusi, prodi, sektor), lalu metrik. Kartu = div berperan tombol supaya label di dalamnya boleh jadi tombol. */
  /* F: teks sumber wiki ("== Judul ==", [[a|b]], {{...}}, <ref>) dibersihkan di satu tempat */
  const bersihWiki = t => String(t ?? "").replace(/<ref[^>]*>.*?<\/ref>|<ref[^>]*\/>/gis, " ").replace(/\{\{[^{}]*\}\}/g, " ").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/'{2,}/g, "").replace(/<[^>]+>/g, " ").replace(/=+\s*[^=\n]*?\s*=+/g, " ").replace(/=+/g, " ").replace(/^\s*waktu baca\s*\d+\s*menit\s*/i, "").replace(/^[^.\n]{2,60}\((?:antara|kompas|detik|cnn|tempo|liputan6|republika|kumparan|[^)]{2,25})\)\s*[-\u2013\u2014]\s*/i, "").replace(/\s*(\.{3}|…)\s*$/, "").replace(/\s+/g, " ").trim();
  /* C: tag (prodi, subjek, bidang) huruf kalimat; HURUF BESAR SEMUA diturunkan, singkatan <=5 huruf tanpa vokal atau yang dikenal tetap */
  const SINGKATAN = /^(GIS|SIG|ITB|UGM|IPB|UI|UNS|ITS|UIN|II|III|IV|S\d|D\d|IT|AI)$/;
  const KECIL_TAG = new Set(["dan", "di", "dari", "untuk", "ke", "pada", "dengan", "atau", "yang"]);
  const tagKal = t => { t = String(t ?? "").replace(/\s+/g, " ").trim(); if (!t || /\p{Ll}/u.test(t)) return t;
    return t.split(" ").map((w, i) => { const b = w.replace(/[^\p{L}\d]/gu, ""); if (SINGKATAN.test(b) || (b.length <= 5 && !/[AIUEO]/.test(b) && b.length > 1)) return w; const k = w.toLowerCase(); return i && KECIL_TAG.has(k) ? k : k.replace(/\p{L}/u, c => c.toUpperCase()); }).join(" "); };
  /* daftar pil tag: urut menurun, maks 12 lalu "+n lainnya", hitungan di pil abu kecil */
  const pilTags = (rows, maks = 12) => { const a = rows.map(r => Array.isArray(r) ? r : [r]).filter(r => r[0]); if (a.some(r => r[1] != null)) a.sort((x, y) => (y[1] || 0) - (x[1] || 0));
    return a.slice(0, maks).map(([t, n]) => `<span class="ak-lbl-prodi">${esc(tagKal(t))}${n != null ? `<small class="ak-tn">${angka(n)}</small>` : ""}</span>`).join("") + (a.length > maks ? `<span class="ak-r">+${angka(a.length - maks)} lainnya</span>` : ""); };
  const prodiDari = o => o[11] ? tagKal(o[11].replace(/\s*\((S\d|D\d|Sp-?\d)\)$/, "")) : "";
  let AF = null;
  const afOk = id => dlist(AF?.[id]).filter(a => a && a.nama_lembaga);
  function muatAfiliasi() { ambilData("afiliasi").then(d => { if (!d || typeof d !== "object" || Array.isArray(d)) return; AF = d; semua.forEach(o => { const a = afOk(o[0]); if (a.length) o._cari += " " + a.map(x => x.nama_lembaga).join(" ").toLowerCase(); }); gambar(false); }); }
  const IK_JUGA = '<path d="M3 21h18M5 21V8l7-4 7 4v13M9 12h.01M15 12h.01M9 16h.01M15 16h.01"/>';
  /* afiliasi lain: satu baris teks kecil "Juga di: AGU, IABI +2", bukan pil navy besar */
  const afPil = o => { const k = nrm(o[2]), a = afOk(o[0]).filter(x => nrm(x.nama_lembaga) !== k); if (!a.length) return "";
    const pendek = x => x.singkatan || (x.nama_lembaga.length > 22 ? "" : x.nama_lembaga) || x.nama_lembaga;
    return `<small class="ak-juga" title="${esc(a.map(x => x.nama_lembaga).join(", "))}">${ikon(IK_JUGA, "currentColor")}<span>Juga di:</span> ${a.slice(0, 2).map(x => x.lembaga_id ? `<button type="button" data-lb="${esc(x.lembaga_id)}" title="Profil ${esc(x.nama_lembaga)}">${esc(pendek(x))}</button>` : `<button type="button" data-fq="${esc(x.nama_lembaga)}" title="Saring pakar berafiliasi ${esc(x.nama_lembaga)}">${esc(pendek(x))}</button>`).join(", ")}${a.length > 2 ? ` <b>+${a.length - 2}</b>` : ""}</small>`; };
  /* chip sektor warna --tp-* (token tema); sektor tanpa token jatuh ke abu */
  const TPK = {surya: "surya", bayu: "bayu", hidro: "hidro", "panas-bumi": "panas", bioenergi: "bio", "biomassa-sampah": "sampah", nuklir: "nuklir", hidrogen: "hidrogen", penyimpanan: "simpan", jaringan: "jaringan", efisiensi: "efisiensi", elektrifikasi: "listrik", karbon: "karbon", pembiayaan: "biaya", kebijakan: "kebijakan", industri: "industri", "transisi-adil": "adil", laut: "bayu"};
  const tpW = r => TPK[r] ? `var(--tp-${TPK[r]})` : "var(--ink2)";
  const chipSk = (r, tombol) => { const [l, d] = SEKTOR[r] || [r, ""], w = tpW(r), isi = `${d ? ikon(d, "currentColor") : ""}${esc(l)}`;
    return tombol ? `<button type="button" class="ak-pk2-sk" data-fk="sektor" data-v="${esc(r)}" data-st="--w0:${w}">${isi}</button>` : `<span class="ak-pk2-sk" data-st="--w0:${w}">${isi}</span>`; };
  const kartu = (o, i) => { const prodi = prodiDari(o), lenc = [baruSet.has(o[0]) ? `<em class="ak-l-baru">${esc(t("pk2.baru"))}</em>` : "", o[13] === "s" ? `<em class="ak-l-sinta" title="${esc(t("pk2.sinta_tip"))}">SINTA</em>` : "", o[15] === "diaspora" && DIA.get(o[0]) ? `<em class="ak-l-negara" title="${esc(t("pk2.diaspora"))}">${esc(bendera(DIA.get(o[0])))} ${esc(NEGARA_NAMA[DIA.get(o[0])] || DIA.get(o[0]))}</em>` : ""].join("");
    return `<div class="ak-orang ak-pk2" role="button" tabindex="0" data-i="${i}" aria-label="${esc(t("pk2.buka", {n: o[1]}))}">
      <label class="ak-pilih" title="${esc(t("pk2.dp_tambah_tip"))}"><input type="checkbox" data-dp="${esc(o[0])}" aria-label="${esc(t("pk2.dp_tambah", {n: o[1]}))}"${dp.has(o[0]) ? " checked" : ""}><span class="ak-cek"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg></span></label>
      <span class="ak-atas">${sosok(o)}<span class="ak-nama"><h3>${esc(o[1])}</h3>${lenc ? `<span class="ak-lencana">${lenc}</span>` : ""}</span></span>
      <span class="ak-kartu-label">${pilKp(o[2])}${prodi ? `<button type="button" class="ak-lbl-prodi" data-fk="prodi" data-v="${esc(prodi)}" title="${esc(t("pk2.saring_prodi"))}">${esc(prodi)}</button>` : ""}</span>
      ${afPil(o)}<span class="ak-pil ak-pk2-sek">${o[3].slice(0, 3).map(r => chipSk(r, true)).join("")}${o[3].length > 3 ? `<span class="ak-r">+${o[3].length - 3}</span>` : ""}</span>
      ${metrik(o)}
    </div>`; };

  /* kolom 16 "asing" (perbarui.py: karier mayoritas di luar negeri): keluar dari daftar, tetap ketemu lewat cari nama */
  const asing = o => o[15] === "asing";
  function saring() {
    const q = st.q.toLowerCase();
    hasil = semua.filter(o => cocokProv(o) && (!st.sektor.size || o[3].some(r => st.sektor.has(r))) && (!st.bidang || o[3].includes(st.bidang)) && (!st.kampus.size || st.kampus.has(o[2])) && (!st.prodi || prodiDari(o) === st.prodi)
      && (!st.baru || baruSet.has(o[0])) && (st.sumber === "d" ? o[15] === "diaspora" : (q || st.baru || (st.sumber === "s" ? o[13] === "s" : !asing(o) && (st.sumber === "" || o[13] !== "x")))) && (!q || o._cari.includes(q)));   // cari nama = semua sumber
    const u = st.urut;
    hasil.sort(u === 1 ? (a, b) => a[1].localeCompare(b[1], "id") : (a, b) => b[u] - a[u] || b[4] - a[4]);
    st.hal = 1;
    chromeSaring();
    gambar(false);
  }
  /* chrome filter (chip, label tombol) diperbarui seketika di jalur klik; saring() yang berat lewat nanti */
  function chromeSaring() {
    $("akBd")?._label?.();
    $("akPIsi").innerHTML = `<em>${esc(st.prodi || "Semua program studi")}</em>`;
  }

  function gambar(gulir) {
    const nHal = Math.max(1, Math.ceil(hasil.length / PER_HAL)), a = (st.hal - 1) * PER_HAL;
    $("akDaftar").innerHTML = hasil.slice(a, a + PER_HAL).map((o, j) => kartu(o, a + j)).join("");
    $("akHampa").hidden = hasil.length > 0;
    $("akHal").innerHTML = navHal(st.hal, hasil.length, PER_HAL, "pakar");
    if (gulir) document.querySelector(".ak-hasil").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start"});
  }

  /* ---------- pemilih kampus dan lembaga ---------- */
  function daftarKampus() {
    const q = $("akKQ").value.trim().toLowerCase();
    const isi = Object.entries(perK).filter(([k]) => jenisK(k) === st.kJenis && cocokProvK(k) && (!q || k.toLowerCase().includes(q))).sort((a, b) => b[1] - a[1]);
    const semuaBtn = `<button type="button" role="option" data-k="" aria-selected="${!st.kampus.size}"><span>${st.kJenis === "k" ? "Semua universitas dan kampus" : "Semua lembaga"}</span></button>`;
    $("akKDaftar").innerHTML = (q ? "" : semuaBtn) + (isi.length ? isi.slice(0, 300).map(([k, n]) =>
      `<button type="button" role="option" data-k="${esc(k)}" aria-selected="${st.kampus.has(k)}">${logoKecil(k)}<span>${esc(k)}</span><small>${angka(n)}</small></button>`).join("")
      : `<p>Tidak ada ${st.kJenis === "k" ? "kampus" : "lembaga"} bernama itu.</p>`);
    document.querySelectorAll("#akKJenis button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.j === st.kJenis)));
  }
  function bukaKampus(buka) {
    $("akKPop").hidden = !buka; $("akKBtn").setAttribute("aria-expanded", String(buka));
    if (buka) { $("akKQ").value = ""; daftarKampus(); $("akKQ").focus(); }
  }
  const lepasProdi = () => { if (st.prodi && !semua.some(o => cocokProv(o) && (!st.kampus.size || st.kampus.has(o[2])) && prodiDari(o) === st.prodi)) st.prodi = ""; };   // prodi yang tidak ada di pilihan ini dilepas
  const isiKampus = () => { const n = st.kampus.size, k = [...st.kampus][0];
    $("akKIsi").innerHTML = !n ? "<em>Semua kampus dan lembaga</em>" : n === 1 ? `${logoKecil(k)}<em>${esc(k)}</em>` : `<em>${angka(n)} kampus dan lembaga</em>`; };
  function aturKampus(s) { st.kampus = s; lepasProdi(); isiKampus(); saring(); }
  function pilihKampus(k) { aturKampus(new Set(k ? [k] : [])); bukaKampus(false); }

  /* ---------- pemilih provinsi: lewat kampus.json; tanpa data = disembunyikan ---------- */
  function daftarProv() {
    const q = $("akVQ").value.trim().toLowerCase(), n = {};
    semua.forEach(o => { const v = provO(o) || "?"; n[v] = (n[v] || 0) + 1; });
    const isi = Object.entries(n).filter(([v]) => v !== "?" && (!q || provNama(v).toLowerCase().includes(q))).sort((a, b) => b[1] - a[1]);
    const btn = (v, t, c) => `<button type="button" role="option" data-v="${v}" aria-selected="${v ? st.prov.has(v) : !st.prov.size}">${/^\d{2}$/.test(v) ? lambangHtml(lambangUrl(v, ""), 22) : ""}<span>${esc(t)}</span>${c != null ? `<small>${angka(c)}</small>` : ""}</button>`;
    $("akVDaftar").innerHTML = (q ? "" : btn("", "Semua provinsi")) + isi.map(([v, c]) => btn(v, provNama(v) || v, c)).join("")
      + (n["?"] && (!q || "lokasi belum diketahui".includes(q)) ? btn("?", "Lokasi belum diketahui", n["?"]) : "") + (!isi.length && q ? "<p>Tidak ada provinsi bernama itu.</p>" : "");
  }
  function bukaProv(buka) {
    $("akVPop").hidden = !buka; $("akVBtn").setAttribute("aria-expanded", String(buka));
    if (buka) { $("akVQ").value = ""; daftarProv(); $("akVQ").focus(); }
  }
  const labelProv = v => v === "?" ? "Lokasi belum diketahui" : v ? provNama(v) || v : "Semua provinsi";
  const isiProv = () => { const s = [...st.prov]; $("akVIsi").innerHTML = `<em>${esc(s.length > 1 ? `${angka(s.length)} provinsi` : labelProv(s[0] || ""))}</em>`; };
  function aturProv(s) {
    st.prov = s; isiProv();
    const kp = new Set([...st.kampus].filter(cocokProvK)); if (kp.size !== st.kampus.size) { st.kampus = kp; isiKampus(); }   // kampus di luar provinsi terpilih dilepas
    lepasProdi(); saring();
  }
  function pilihProv(v) { aturProv(new Set(v ? [v] : [])); bukaProv(false); }

  /* ---------- pemilih program studi: daftar ikut kampus terpilih ---------- */
  function daftarProdi() {
    const q = $("akPQ").value.trim().toLowerCase(), n = {};
    semua.forEach(o => { const p = prodiDari(o); if (p && cocokProv(o) && (!st.kampus.size || st.kampus.has(o[2]))) n[p] = (n[p] || 0) + 1; });
    const isi = Object.entries(n).filter(([p]) => !q || p.toLowerCase().includes(q)).sort((a, b) => b[1] - a[1]);
    $("akPDaftar").innerHTML = (q ? "" : `<button type="button" role="option" data-p="" aria-selected="${!st.prodi}"><span>Semua program studi</span></button>`)
      + (isi.length ? isi.slice(0, 300).map(([p, c]) => `<button type="button" role="option" data-p="${esc(p)}" aria-selected="${p === st.prodi}"><span>${esc(p)}</span><small>${angka(c)}</small></button>`).join("")
      : `<p>Tidak ada program studi bernama itu.</p>`);
  }
  function bukaProdi(buka) {
    $("akPPop").hidden = !buka; $("akPBtn").setAttribute("aria-expanded", String(buka));
    if (buka) { $("akPQ").value = ""; daftarProdi(); $("akPQ").focus(); }
  }
  /* grafik area per tahun, SVG tulisan tangan: kurva halus (Catmull-Rom), angka di atas tiap titik, sumbu tahun di bawah */
  function grafik(seri, judul, warna) {
    const per = new Map(seri.map(([t, v]) => [+t, v])), th = [...per.keys()];   // tahun tanpa data diisi nol supaya sumbu berurutan
    seri = th.length ? Array.from({length: Math.max(...th) - Math.min(...th) + 1}, (_, i) => [Math.min(...th) + i, per.get(Math.min(...th) + i) ?? 0]) : seri;
    seri = seri.slice(Math.max(0, seri.findIndex(x => x[1] > 0)));   // tahun nol di awal dipangkas
    const W = 940, H = 190, kiri = 14, kanan = 14, atas = 28, bawah = 26, n = seri.length, maks = Math.max(1, ...seri.map(x => x[1]));
    const X = i => kiri + (n === 1 ? (W - kiri - kanan) / 2 : i * (W - kiri - kanan) / (n - 1)), Y = v => atas + (1 - v / maks) * (H - atas - bawah);
    const t = seri.map(([th, v], i) => [X(i), Y(v)]), dasar = H - bawah;
    /* kurva monoton (Fritsch-Carlson): tidak menembus di bawah nol atau di atas puncak antara dua titik */
    const dx = t.slice(1).map((p, i) => p[0] - t[i][0]), m = t.slice(1).map((p, i) => (p[1] - t[i][1]) / dx[i]);
    const tg = t.map((_, i) => i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : 3 * (dx[i - 1] + dx[i]) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]));
    let d = `M${t[0][0]},${t[0][1]}`;
    for (let i = 0; i < n - 1; i++) d += ` C${t[i][0] + dx[i] / 3},${t[i][1] + (tg[i] || 0) * dx[i] / 3} ${t[i + 1][0] - dx[i] / 3},${t[i + 1][1] - (tg[i + 1] || 0) * dx[i] / 3} ${t[i + 1][0]},${t[i + 1][1]}`;
    /* label: tahun paling banyak ~14, angka di titik bertanda (tiap langkah, puncak, terakhir) */
    const langkah = Math.max(1, Math.ceil(n / 14)), iMaks = seri.findIndex(x => x[1] === maks), tandai = i => i % langkah === 0 || i === n - 1 || i === iMaks;
    const satuan = judul.startsWith("Sitasi") ? "sitasi" : judul.startsWith("Artikel") ? "artikel" : "karya";
    const g = "g" + Math.random().toString(36).slice(2, 8);
    const lebar = n === 1 ? W : (W - kiri - kanan) / (n - 1);
    return `<figure class="ak-grafik" data-seri="${esc(JSON.stringify(seri.map(([th, v], i) => [th, v, t[i][0], t[i][1]])))}" data-w="${W}" data-h="${H}" data-st="--gw:${warna}"><figcaption>${judul}</figcaption><div class="ak-gcap"><em>${seri[0][0]} sampai ${seri[n - 1][0]}</em><span>Puncak ${seri[iMaks][0]}: <b>${angka(maks)}</b> ${satuan}</span></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${judul}">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${warna}" stop-opacity=".26"/><stop offset="1" stop-color="${warna}" stop-opacity="0"/></linearGradient></defs>
      ${[.5, 1].map(f => `<line x1="${kiri}" x2="${W - kanan}" y1="${Y(maks * f)}" y2="${Y(maks * f)}" class="ak-gr-garis"/>`).join("")}
      <line x1="${kiri}" x2="${W - kanan}" y1="${dasar}" y2="${dasar}" class="ak-gr-dasar"/>
      <path d="${d} L${t[n - 1][0]},${dasar} L${t[0][0]},${dasar}Z" fill="url(#${g})"/><path d="${d}" fill="none" stroke="${warna}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <line class="ak-gr-bantu" x1="0" x2="0" y1="${atas - 8}" y2="${dasar}"/><circle class="ak-gr-sorot" r="5.5" cx="0" cy="0" fill="${warna}" stroke="var(--card)" stroke-width="2.5"/>
      ${t.map(([x, y], i) => tandai(i) ? `<circle cx="${x}" cy="${y}" r="3.4" fill="var(--card)" stroke="${warna}" stroke-width="2"/><text x="${x}" y="${y - 10}" class="ak-gr-nilai" data-st="fill:${warna}">${angka(seri[i][1])}</text><text x="${x}" y="${H - 6}" class="ak-gr-tahun">${seri[i][0]}</text>` : "").join("")}
      ${t.map(([x], i) => `<rect class="ak-gr-hit" data-i="${i}" x="${x - lebar / 2}" y="0" width="${lebar}" height="${H}"/>`).join("")}
    </svg><div class="ak-gr-tip" hidden></div></figure>`;
  }
  /* sorot grafik: tahun terdekat dengan penunjuk mendapat garis bantu, titik, dan tooltip; keluar = sembunyi */
  function sorotGrafik(e) {
    const r = e.target.closest?.(".ak-gr-hit"), fig = e.target.closest?.(".ak-grafik");
    if (!fig) return;
    if (!r) { fig.classList.remove("aktif"); fig.querySelector(".ak-gr-tip").hidden = true; return; }
    const seri = fig._seri || (fig._seri = JSON.parse(fig.dataset.seri)), [th, v, x, y] = seri[+r.dataset.i], prev = seri[+r.dataset.i - 1];
    const bantu = fig.querySelector(".ak-gr-bantu"), sorot = fig.querySelector(".ak-gr-sorot"), tip = fig.querySelector(".ak-gr-tip");
    bantu.setAttribute("x1", x); bantu.setAttribute("x2", x); sorot.setAttribute("cx", x); sorot.setAttribute("cy", y);
    const beda = prev ? v - prev[1] : null;
    tip.innerHTML = `<b>${th}</b><span><i></i>${angka(v)}</span>${beda != null ? `<small class="${beda > 0 ? "naik" : beda < 0 ? "turun" : ""}">${beda > 0 ? "+" : beda < 0 ? "-" : "="}${angka(Math.abs(beda))} dari ${prev[0]}</small>` : ""}`;
    const svg = fig.querySelector("svg").getBoundingClientRect(), fb = fig.getBoundingClientRect(), k = svg.width / +fig.dataset.w;
    tip.hidden = false; fig.classList.add("aktif");
    const px = svg.left - fb.left + x * k, py = svg.top - fb.top + y * k, tw = tip.offsetWidth;
    tip.style.left = Math.min(Math.max(px - tw / 2, 6), fb.width - tw - 6) + "px"; tip.style.top = (py - tip.offsetHeight - 14) + "px";
  }
  /* navigasi halaman bersama: daftar pakar dan daftar karya memakai bentuk yang sama */
  function navHal(hal, total, per, benda) { return JM.paginasiHtml({hal, total, per, satuan: "jm.pag.u." + benda}); }  /* komponen bersama /inti/paginasi.js */
  const IKJ = '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>';
  const IKL = {jenis: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>', orang: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/>',
    tahun: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', kuartil: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>'};
  /* satu baris karya (OpenAlex atau Scopus): judul + label berikon di kiri, kutipan di kolom kanan */
  const barisKarya = k => `<li><a href="${esc(k.url)}" ${LUAR}><span class="ak-kisi"><b>${esc(rapiJudul(k.judul))}</b>
      <span class="ak-klabel">${k.q ? `<em class="q q${k.q}">${ikon(IKL.kuartil, "var(--on-brand)")}Q${k.q}</em>` : ""}${k.jenis ? `<em class="j">${ikon(IKL.jenis, "var(--on-brand)")}${esc(k.jenis)}</em>` : ""}${k.terbitan ? `<em class="t" title="${esc(rapiJurnal(k.terbitan))}">${ikon(IKJ, "currentColor")}<span>${esc(rapiJurnal(k.terbitan))}</span></em>` : ""}${k.urutan ? `<em>${ikon(IKL.orang, "currentColor")}Penulis ke-${k.urutan} dari ${k.jumlah_penulis}</em>` : ""}${k.tahun ? `<em>${ikon(IKL.tahun, "currentColor")}${k.tahun}</em>` : ""}</span></span>
      <span class="ak-kangka"><b>${angka(k.sitasi ?? 0)}</b><small>kutipan</small></span></a></li>`;
  const kontakHtml = o => { const e = emailDari(o), ms = typeof medsosPasang === "function" ? medsosPasang(kontak[o[0]] || {}) : ""; if (!e && !ms) return "";
    return (e ? `<div class="ak-kontak">${ikon(IKON_MAIL, "currentColor")}${e.list.map(m => `<a href="mailto:${esc(m)}">${esc(m)}</a>`).join("")}<em class="ak-sumber">${e.sumber}</em></div>` : "") + (ms ? `<div class="ak-lkontak ak-lk-putih">${ms}</div>` : ""); };

  /* ---------- daftar pendek ---------- */
  const dpSimpan = () => { try { localStorage.setItem(DP_KEY, JSON.stringify([...dp])); } catch (e) {} };
  const modeL = () => tampilSkrg === "lembaga", setDp = () => modeL() ? dpl : dp;
  function dpSegarkan() {
    const n = setDp().size; $("akDpN").textContent = angka(n); $("akDpNoun").textContent = modeL() ? "lembaga" : "pakar"; $("akDpBar").hidden = !n; document.body.classList.toggle("ak-ada-dp", n > 0);
    if (!n) { $("akDpMenu").hidden = true; document.querySelector('[data-dpa="unduh"]').setAttribute("aria-expanded", "false"); }
    document.querySelectorAll("input[data-dp]").forEach(c => { c.checked = dp.has(c.dataset.dp); });
    document.querySelectorAll("input[data-dpl]").forEach(c => { c.checked = dpl.has(c.dataset.dpl); });
    document.querySelectorAll("[data-dpl-t]").forEach(b => { const a = dpl.has(b.dataset.dplT); b.setAttribute("aria-pressed", String(a)); b.title = b.ariaLabel = a ? "Ada di daftar pendek" : "Tambah ke daftar pendek"; });
    document.querySelectorAll("[data-dp-t]").forEach(b => { const a = dp.has(b.dataset.dpT); b.setAttribute("aria-pressed", String(a)); b.title = b.ariaLabel = a ? "Ada di daftar pendek" : "Tambah ke daftar pendek"; });
  }
  function dpUbah(id, ada) { if (ada) dp.add(id); else dp.delete(id); dpSimpan(); dpSegarkan(); if ($("akSheet").dataset.mode === "dp" && $("akSheet").open) daftarDp(); }
  function dpTambahBanyak(ors) { ors.forEach(o => dp.add(o[0])); dpSimpan(); dpSegarkan(); pesanDp(`${angka(ors.length)} pakar ditambahkan`); }
  let pesanT = 0;
  function pesanDp(t) { $("akDpPesan").textContent = t; clearTimeout(pesanT); if (t) pesanT = setTimeout(() => { $("akDpPesan").textContent = ""; }, 4000); }

  /* Lembar dan dialog pakar memakai <dialog> + showModal(): jebakan fokus, Esc, dan fokus kembali ke pemicu diurus peramban.
     Tooltip bersama ikut pindah ke dialog teratas, sebab isi di luar lapisan atas tertutup dialog. */
  const kePuncak = () => { const d = [...document.querySelectorAll("dialog.ak-lembar[open]")].pop() || document.body; for (const id of ["akTip", "akPdTip"]) { const el = $(id); if (el && el.parentElement !== d) d.append(el); } };
  const bukaModal = d => { if (d.open) d.querySelector(".ak-x").focus(); else d.showModal(); kePuncak(); };
  /* lembar bawah bersama: daftar pendek dan profil kampus. Kepala tampil seketika, isi berat ditunda. */
  function bukaSheet(mode, kepala, isiFn) {
    const sh = $("akSheet"), tk = ++tokenS; sh.dataset.mode = mode;
    $("akSIsi").innerHTML = kepala + '<div class="ak-dtubuh" id="akSTubuh"><div class="ak-hantu"></div></div>';
    bukaModal(sh);
    nanti(() => { if (tk === tokenS && sh.open) $("akSTubuh").innerHTML = isiFn(); });
  }
  function tutupSheet() { $("akSheet").close(); tokenS++; $("akTip").hidden = true; kePuncak(); }
  const IK_ORANG = '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c3 0 5.5 2 5.5 5"/>';
  /* baris pakar kaya: foto + lencana logo kampus, nama, SINTA, prodi, sektor, tiga metrik rata tengah; klik = profil pakar */
  const barisPk = (o, attr, alasan) => { if (typeof alasan !== "string") alasan = "";   // .map(barisPk) mengirim indeks + larik, bukan alasan
    return `<li class="ak-pkb"><button type="button" class="ak-sbuka ak-pkbtn" ${typeof attr === "string" ? attr : `data-buka="${esc(o[0])}"`}><span class="ak-sosok">${foto(o)}</span><span class="ak-pkn"><span class="ak-pkt"><b>${esc(o[1])}</b>${o[13] === "s" ? '<em class="ak-l-sinta">SINTA</em>' : ""}</span><small title="${esc([prodiDari(o), namaKp(o[2])].filter(Boolean).join(", "))}">${esc([prodiDari(o), namaKp(o[2])].filter(Boolean).join(", "))}</small><span class="ak-pkr">${o[3].slice(0, 2).map(r => `<span class="ak-r" data-st="--w0:${(SEKTOR[r] || [])[2] || "var(--ink2)"}">${(SEKTOR[r] || [])[1] ? ikon(SEKTOR[r][1], SEKTOR[r][2]) : ""}${esc((SEKTOR[r] || [r])[0])}</span>`).join("")}${o[3].length > 2 ? `<span class="ak-r ak-r-n">+${o[3].length - 2}</span>` : ""}</span>${alasan ? `<small class="ak-pk-alasan">${esc(alasan)}</small>` : ""}</span><span class="ak-pkm">${METRIK.map(([n, l]) => `<span><small>${l}</small><b>${nol(o[n])}</b></span>`).join("")}</span></button></li>`; };
  const barisTkRow = (x, attr) => { const l = (x.lembaga_id && lbMap.get(x.lembaga_id)) || (x.lembaga ? lbArr.find(y => namaLb(y).includes(nrm(x.lembaga))) : null), lg = l ? chainLogo(l).find(u => urlOk(u)) : "";
    const afil = x.lembaga && !/^[-–\s]*$/.test(x.lembaga) ? `<span class="ak-mp ak-mp-l">${lg ? `<img src="${esc(lg)}" alt="" loading="lazy" referrerpolicy="no-referrer" width="40" height="40" decoding="async">` : ikon(IK_GEDUNG, "currentColor")}${esc(potong(x.lembaga, 34))}</span>` : "";
    const pk = pakarSama(x);
    return `<li class="ak-pkb"><button type="button" class="ak-sbuka ak-pkbtn ak-pkbtn-tk" ${attr}><span class="ak-sosok">${fotoTk(x)}</span><span class="ak-pkn"><span class="ak-pkt"><b>${esc(x.nama)}</b>${bintangI(l ? "L:" + l.id : "")}</span><small title="${esc(x.peran || "")}">${esc(x.peran || "")}</small><span class="ak-pkr">${x.peran_energi ? pilPeranKb(x.peran_energi) : ""}${x.jenis ? pilMini(IK_ORANG, kapital(x.jenis)) : ""}${afil}</span></span>${pk ? `<span class="ak-pkm">${METRIK.map(([n, lb]) => `<span><small>${lb}</small><b>${nol(pk[n])}</b></span>`).join("")}</span>` : ""}</button></li>`; }; let topPk = [];
  /* kotak cari di lembar kampus: nama atau prodi; tanpa kata kunci tampil 10 teratas, dengan kata kunci sampai 50 yang cocok */
  let KPQ = "";
  const nrmQ = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const cocokKpq = o => !KPQ || nrmQ(o[1] + " " + (prodiDari(o) || "")).includes(KPQ);
  const urutPk = n => { const a = topPk.filter(cocokKpq); return a.length ? `<ol class="ak-sdaftar ak-pkl">${a.sort((x, y) => y[n] - x[n] || y[4] - x[4]).slice(0, KPQ ? 50 : 10).map(barisPk).join("")}</ol>` : '<p class="ak-khampa">Tidak ada pakar yang cocok.</p>'; };
  const KOLASI = new Intl.Collator("id", {numeric: true});
  document.addEventListener("click", e => { const th = e.target.closest(".ak-bpt th[data-s]"); if (th) { const tb = th.closest("table"), n = th.dataset.s, naik = th.getAttribute("aria-sort") !== "ascending"; tb.querySelectorAll("th").forEach(x => x.setAttribute("aria-sort", "none")); th.setAttribute("aria-sort", naik ? "ascending" : "descending");
      nanti(() => { const tr = [...tb.tBodies[0].rows].sort((a, b) => (naik ? 1 : -1) * KOLASI.compare(a.dataset["k" + n], b.dataset["k" + n])); tb.tBodies[0].append(...tr); }); return; }
    const b = e.target.closest("[data-urut]"); if (!b) return; b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); const n = +b.dataset.urut; nanti(() => { $("akTopPk").innerHTML = urutPk(n); }); });
  const kecil = o => `<button type="button" class="ak-sbuka" data-buka="${esc(o[0])}">${foto(o)}<span><b>${esc(o[1])}</b><small>${esc(prodiDari(o) || o[2])}</small></span></button>`;
  let dpUrut = "pilih";
  const IK_UNDUH = '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>', IK_SALINK = '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>', IK_HAPUS = '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>';
  function daftarDp() {
    let ors = [...dp].map(id => peta.get(id)).filter(Boolean);
    const tubuh = $("akSTubuh"); if (!tubuh) return;
    if (!ors.length) { tubuh.innerHTML = `<div class="ak-kosong-dp">${ikon(IK_ORANG, "currentColor")}<p>Belum ada pakar di daftar pendek. Tandai pakar dari daftar atau profil untuk menyusun daftar pendek.</p></div>`; const sm = $("akSJudul")?.nextElementSibling; if (sm) sm.innerHTML = "Kosong"; return; }
    if (dpUrut === "hindex") ors = ors.toSorted((a, b) => b[4] - a[4]); else if (dpUrut === "kampus") ors = ors.toSorted((a, b) => a[2].localeCompare(b[2], "id") || b[4] - a[4]);
    const kam = new Set(ors.map(o => o[2])), per = {}; ors.forEach(o => o[3].forEach(r => { per[r] = (per[r] || 0) + 1; }));
    const ring = Object.entries(per).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([r, n]) => `<span class="ak-r" data-st="--w0:${(SEKTOR[r] || [])[2] || "var(--ink2)"}">${(SEKTOR[r] || [])[1] ? ikon(SEKTOR[r][1], SEKTOR[r][2]) : ""}${esc((SEKTOR[r] || [r])[0])}<small class="ak-tn">${angka(n)}</small></span>`).join("");
    const sm = $("akSJudul")?.nextElementSibling; if (sm) sm.innerHTML = `<b>${angka(ors.length)}</b> pakar dari <b>${angka(kam.size)}</b> kampus`;
    const rr = $("akDpRingkas"); if (rr) rr.innerHTML = ring;
    tubuh.innerHTML = `<div class="ak-urut" role="group" aria-label="Urutkan daftar pendek">${[["pilih", "Urutan dipilih", IK_UNDUH.replace(/.*/, '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>')], ["hindex", "h-index", METRIK[0][3]], ["kampus", "Kampus", IK_KAMPUS]].map(([v, l, d]) => `<button type="button" data-dpu="${v}" aria-pressed="${v === dpUrut}">${ikon(d, "currentColor")}${l}</button>`).join("")}</div>
${(() => { const baris = (o, n) => barisPk(o).replace('<li class="ak-pkb">', `<li class="ak-pkb">${n ? `<span class="ak-no">${n}</span>` : ""}`).replace("</li>", `<button type="button" class="ak-ib ak-dphapus" data-hapus="${esc(o[0])}" title="Hapus dari daftar pendek" aria-label="Hapus ${esc(o[1])} dari daftar pendek">${ikon('<path d="M6 6l12 12M18 6 6 18"/>', "currentColor")}</button></li>`);
        if (dpUrut === "kampus") { const g = new Map(); ors.forEach(o => (g.get(o[2]) || g.set(o[2], []).get(o[2])).push(o)); return [...g].map(([k, a]) => `<h4 class="ak-dpgrup">${logoKecil(k)}<b>${esc(k)}</b><small class="ak-hit">${angka(a.length)}</small></h4><ol class="ak-sdaftar ak-pkl ak-dpl">${a.sort((x, y) => y[4] - x[4]).map(o => baris(o)).join("")}</ol>`).join(""); }
        return `<ol class="ak-sdaftar ak-pkl ak-dpl${dpUrut === "pilih" ? " ak-dpno" : ""}">${ors.map((o, n) => baris(o, dpUrut === "pilih" ? n + 1 : 0)).join("")}</ol>`; })()}
      <div class="ak-dpfoot"><button type="button" data-dpx="xlsx">${ikon(IK_UNDUH, "currentColor")}Unduh Excel</button><button type="button" data-dpx="pdf">${ikon(IK_UNDUH, "currentColor")}Unduh PDF</button><button type="button" data-dpx="salin">${ikon(IK_SALINK, "currentColor")}Salin kontak</button><button type="button" data-dpx="kosong">${ikon(IK_HAPUS, "currentColor")}Kosongkan</button></div>`;
  }
  function lihatDp() {
    bukaSheet("dp", `<div class="ak-dkepala"><div class="ak-dk-atas"><div class="ak-nama"><h2 id="akSJudul">Daftar pendek pakar</h2><p><b>${angka(dp.size)}</b> pakar terpilih</p></div></div><div class="ak-pil ak-mps" id="akDpRingkas"></div></div>`, () => { daftarDp(); return $("akSTubuh").innerHTML; });
  }
  document.addEventListener("click", e => { const u = e.target.closest("[data-dpu]"); if (u) { dpUrut = u.dataset.dpu; nanti(daftarDp); u.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === u))); return; }
    const x = e.target.closest("[data-dpx]"); if (!x) return; const a = x.dataset.dpx;
    if (a === "kosong") { dp.clear(); dpSimpan(); dpSegarkan(); nanti(daftarDp); return; }
    if (a === "salin") { const em = [...dp].map(id => peta.get(id)).filter(Boolean).map(o => emailDari(o)?.list[0]).filter(Boolean); try { navigator.clipboard.writeText(em.join("; ")); pesanDp(em.length ? `${angka(em.length)} email kampus disalin` : "Tidak ada email tercatat"); } catch (er) {} return; }
    nanti(() => eksporDp(a)); });
  const urlHost = w => String(w).replace(/^https?:\/\//i, "").replace(/\/$/, "");
  /* "Pakar per sektor" di lembar kampus: batang multi-pilih (OR) menyaring daftar pakar di bawahnya, tanpa menutup lembar atau menggulir */
  let KPSET = new Set(), KPORS = [];
  function segarKp() {
    const on = KPSET.size > 0, fil = on ? KPORS.filter(o => o[3].some(r => KPSET.has(r))) : KPORS;
    document.querySelectorAll("#akSheet [data-kpt]").forEach(el => { const a = KPSET.has(el.dataset.kpt); el.setAttribute("aria-pressed", String(a)); el.classList.toggle("ak-bsel", a); el.classList.toggle("ak-bredup", on && !a); });
    topPk = fil; const n = +($("akSheet").querySelector("[data-urut][aria-pressed=true]")?.dataset.urut || 4);
    if ($("akTopPk")) $("akTopPk").innerHTML = fil.length ? urutPk(n) : '<p class="ak-khampa">Tidak ada pakar di sektor terpilih.</p>';
    if ($("akKpN")) $("akKpN").textContent = angka(KPQ ? fil.filter(cocokKpq).length : fil.length);
    if ($("akKpFil")) $("akKpFil").innerHTML = on ? `<div class="ak-pil ak-mps">${[...KPSET].map(r => `<button type="button" class="ak-mp ak-mp-x" data-kpx="${esc(r)}" title="Hapus saringan">${esc((SEKTOR[r] || [r])[0])} &times;</button>`).join("")}<button type="button" class="ak-mp ak-mp-b ak-mp-sem" data-kpx="semua">Hapus semua</button></div>` : "";
  }
  let kpqT = 0; document.addEventListener("input", e => { if (e.target.id !== "akKpQ") return; clearTimeout(kpqT); kpqT = setTimeout(() => { KPQ = nrmQ(e.target.value.trim()); segarKp(); }, 150); });
  document.addEventListener("click", e => { const b = e.target.closest("[data-kpt]"), x = e.target.closest("[data-kpx]"); if (!b && !x) return; e.stopPropagation();
    if (b) KPSET.has(b.dataset.kpt) ? KPSET.delete(b.dataset.kpt) : KPSET.add(b.dataset.kpt); else if (x.dataset.kpx === "semua") KPSET.clear(); else KPSET.delete(x.dataset.kpx);
    b?.setAttribute("aria-pressed", String(KPSET.has(b.dataset.kpt))); nanti(segarKp); }, true);
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[data-kpt]")) { e.preventDefault(); e.target.click(); } });
  document.addEventListener("pointermove", e => { const b = e.target.closest?.(".ak-pk2-tr"), tip = $("akTip"); if (!tip || (!b && !tip.dataset.pk2)) return;
    if (!b) { tip.hidden = true; delete tip.dataset.pk2; return; }
    tip.dataset.pk2 = "1"; tip.innerHTML = `<b>${esc(b.dataset.tt)}</b><span><i data-st="background:${esc(b.dataset.tc)}"></i>${esc(b.dataset.tv)}</span><small>${esc(b.dataset.tk)}</small>`; tip.hidden = false;
    tip.style.left = Math.min(Math.max(8, e.clientX + 12), innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + "px"; });
  document.addEventListener("click", e => { const b = e.target.closest("[data-bandingk]"); if (b) bandingkanKp(b.dataset.bandingk); });
  const kartuJur = j => { const w = urlOk(j.web), issn = dlist(j.issn);
    return `<article class="ak-jk"${w ? ` role="link" tabindex="0" ${hrefAttr(w)}` : ""}><div class="ak-jkatas"><span class="ak-jav" aria-hidden="true">${ikon(IKJ, "currentColor")}</span><div class="ak-jnama"><h4>${esc(j.nama)}</h4>${j.penerbit ? `<p>${esc(j.penerbit)}</p>` : ""}</div>${j.doaj ? '<em class="ak-jdoaj" title="Terindeks Directory of Open Access Journals">DOAJ</em>' : ""}</div>
      ${dlist(j.subjek).length ? `<div class="ak-pil">${pilTags(dlist(j.subjek), 3)}</div>` : ""}
      <div class="ak-jkbawah">${issn.length ? `<span class="ak-issn"><b>ISSN</b>${issn.map(esc).join(", ")}</span>` : "<span></span>"}${w ? `<a class="ak-lnk" href="${esc(w)}" ${LUAR}>${ikon(IKON_WEB, "currentColor")}Kunjungi jurnal</a>` : ""}</div></article>`; };
  const urlOrcid = v => /^https?:/.test(v) ? v : "https://orcid.org/" + v;
  const potongC = (t, n) => { t = String(t || ""); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
  let bpCetakData = null;
  function tutup() { $("akLembar").close(); kePuncak(); }

  function siapkan(d) {
    const per = {};
    perK = {};
    semua.forEach(o => { o[3].forEach(r => { per[r] = (per[r] || 0) + 1; }); perK[o[2]] = (perK[o[2]] || 0) + 1; if (o[14] && !logoK[o[2]]) logoK[o[2]] = o[14]; });
    semua.forEach(o => { if (!o[14] && logoK[o[2]]) o[14] = logoK[o[2]]; });   // logo kampus dipinjam dari rekan sekampus yang sudah tercocokkan SINTA
    const kampus = Object.keys(perK).filter(k => jenisK(k) === "k").length;
    const IK = ['<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c3 0 5.5 2 5.5 5"/>', IK_GEDUNG, KAT.inovasi[1], IKP.data];
    /* statistik hero: angka nyata dari ringkas.json (potret); tanpa potret: dihitung dari data yang termuat */
    const TIL = [["proyek", "akProyekN", "/proyek", '<path d="M3 21V9l6 4V9l6 4V5h6v16z"/>'], ["MW tercatat", "akMwN", "/proyek", '<path d="M13 3 6 13h5l-1 8 7-10h-5z"/>'], ["organisasi", "akLembagaN", "lembaga", IK_GEDUNG], ["orang", "akTokohN", "tokoh", '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'],
      ...(semua.length ? [["pakar", "akPakarN", "pakar", IK[0]]] : []), [t("dir.til.sistem_data"), "akSdN", "sistem_data", '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'], [t("dir.til.pendanaan"), "akPdN", "pendanaan", '<circle cx="12" cy="12" r="9"/><path d="M12 6.500v11M9.200 9.500c0-1 1.200-1.700 2.800-1.700s2.800.7 2.800 1.700-1.200 1.500-2.800 2-2.800 1-2.800 2.100 1.200 1.700 2.800 1.700 2.800-.7 2.800-1.700"/>'], ["regulasi", "akRegN", "/regulasi", IKJ], ["program", "akProgN", "/program", IKP.data], ["berita", "akBeritaN", "/berita", '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 16h4"/>']];
    $("akAngka").innerHTML = TIL.map(([l, id, go, ic]) => `<div role="${go[0] === "/" ? "link" : "button"}" tabindex="0" data-go="${go}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b id="${id}">${id === "akPakarN" ? angka(semua.length) : "..."}</b><span>${l}</span></div>`).join("");
    $("akAngka").style.setProperty("--n", TIL.length);
    const isi = (id, n) => { const e = $(id); if (e) e.textContent = n == null ? "-" : angka(n); };
    nanti(() => ambilData("ringkas").then(r => { const h = r?.hitung || {}, mw = dlist(r?.kartu).find(k => k.kode === "kapasitas");
      isi("akProyekN", h.proyek); isi("akMwN", mw?.nilai); isi("akLembagaN", h.organisasi); isi("akTokohN", h.orang); isi("akRegN", h.regulasi); isi("akProgN", h.program); isi("akBeritaN", h.berita);
      ambilData("sistem_data").then(d => isi("akSdN", d ? dlist(Array.isArray(d) ? d : d.sistem).length : null)); ambilData("pendanaan").then(d => isi("akPdN", d ? dlist(Array.isArray(d) ? d : d.pendanaan).length : null));
      if (!r) [["lembaga", "akLembagaN"], ["tokoh", "akTokohN"]].forEach(([nm, id]) => ambilData(nm).then(d => isi(id, dlist(d).length))); }));
    const goTil = e => { const t = e.target.closest("[data-go]"); if (!t || (e.type === "keydown" && e.key !== "Enter")) return; if (t.dataset.go[0] === "/") location.assign(t.dataset.go); else if (t.dataset.go === "tokoh") { pilihKelompok("profesional"); tampil("pakar"); } else if (t.dataset.go === "pakar") { pilihKelompok("akademisi"); tampil("pakar"); } else tampil(t.dataset.go); };
    $("akAngka").addEventListener("click", goTil); $("akAngka").addEventListener("keydown", goTil);
    const bdIk = r => { const x = SEKTOR[r]; return x ? [x[1], x[2]] : null };
    $("akBdSlot")?.remove();   // dropdown bidang keahlian dibuang: bidang lintas sektor belum didefinisikan di ALG
    segarSektor();
  }

  function segmen(id, kunci, ubah) {
    $(id).addEventListener("click", e => {
      const b = e.target.closest("button[data-v]"); if (!b) return;
      st[kunci] = ubah(b.dataset.v);
      $(id).querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      nanti(() => { saring(); if (kunci === "sumber") segarSektor(); });   // angka bilah sektor ikut sumber (Semua/SINTA/...)
    });
  }

  /* ---------- tampilan lain: data staf dari /api/direktori/data/<nama>, dimuat saat tampilannya dibuka (404/503 = disembunyikan) ---------- */
  const TAMPIL_KEY = "ak-tampil";
  const DATA = {};
  /* adapter Pustaka: /data/pustaka.json (statis) -> bentuk "dokumen" tab; tiap butir menaut ke /pustaka?id= */
  const adaptDok = d => dlist(d?.baris).map(x => ({id: x.id, judul: x.judul, jenis: x.jenis, tahun: parseInt(String(x.tanggal || "").slice(0, 4), 10) || 0, penerbit: x.penerbit || "", sektor: x.kepakaran || [], url: "/pustaka?id=" + encodeURIComponent(x.id)}));
  const STATIS_RISET = new Set(["riset", "pusat_studi", "aset_riset", "topik_riset", "pakar_riset", "hibah_riset", "dataset_riset"]);   // tab Riset: berkas statis hasil scripts/pipa/riset.mjs
  /* ambilLama0 = tanpa tembolok: dipakai ambilData saat potret tidak ada. Lewat ambilLama, DATA[n] sudah berisi janji ambilData itu sendiri sehingga keduanya saling menunggu dan tab tidak pernah muncul. */
  const ambilLama = n => DATA[n] ||= ambilLama0(n);
  const ambilLama0 = n => fetch(n === "dokumen" ? "/data/pustaka.json" : n === "inovasi" ? "/data/inovasi.json" : n === "sistem_data" ? "/data/sistem_data.json" : n === "pendanaan" || n === "negara_donor" ? "/data/pendanaan.json" : n === "logo_pemilik" ? "/data/logo_pemilik.json" : STATIS_RISET.has(n) ? `/data/${n}.json` : `/api/direktori/data/${n}`, {credentials: "same-origin"}).then(r => r.ok ? r.json() : null).catch(() => null).then(x => { if (n === "dokumen" && x) x = adaptDok(x); if (x == null) delete DATA[n]; return x; });
  /* ---- potret baru (SKEMA-POTRET.md): organisasi, orang, proyek, regulasi dari /api/direktori/potret/<benda> (publik+anggota[+pengurus] sudah digabung Worker); diadaptasi ke bentuk layar ---- */
  const PB = {};
  const potretBaru = b => PB[b] ||= fetch(`/api/direktori/potret/${b}`, {credentials: "same-origin"}).then(r => r.ok ? r.json() : null).catch(() => null)
    .then(async p => { /* potret orang di R2 bisa tertinggal: lengkapi foto dari peta statis /data/foto_orang.json (id -> foto; hanya yang masih kosong) */
      if (b !== "orang" || !p?.baris) return p;
      const m = await fetch("/data/foto_orang.json").then(r => r.ok ? r.json() : {}).catch(() => ({}));
      for (const o of p.baris) if (!o.foto && m[o.id]) o.foto = m[o.id];
      await JM.terapkanRevisi(p.baris); /* revisi oleh yang bersangkutan menimpa (inti/revisi_orang.js) */
      return p; });
  const kodeSektor = a => [...new Set((Array.isArray(a) ? a : []).map(x => typeof x === "string" ? x : x?.kode).filter(k => SEKTOR[k]))];
  let PROV_KODE = null; const provKode = nama => { if (!PROV_KODE) PROV_KODE = Object.fromEntries(Object.entries(PROV).map(([k, v]) => [String(v).toLowerCase(), k])); return PROV_KODE[String(nama || "").toLowerCase()] || ""; };
  const fotoUrl = f => { if (/^\/img\/(orang|pengurus)\/[a-z0-9_-]+\.(webp|jpg|png)$/.test(f) || /^\/api\/profil\/[\w-]+\/foto\?v=\d+$/.test(f)) return f; const b = String(f?.berkas || f || "").split("/").pop(); return /^[a-z]{1,3}_[a-z0-9]{4,40}\.(jpg|jpeg|png|webp)$/.test(b) ? "/api/gambar/foto/" + b : ""; };
  const adaptOrg = o => { const L = o.lokasi || {}, ki = o.kontak_internal || {}; return {id: o.id, nama: JM.namaBaku(o.nama).nama, singkatan: o.singkatan || "", alias: dlist(o.nama_lain), kategori: o.kategori?.kode || "", skala: "", prov: provKode(L.provinsi), kab: L.kota || "", lat: L.lat, lon: L.lng, presisi: L.presisi || "", lokasi_sumber: L.presisi && L.presisi !== "tepat" ? (L.presisi === "kota" ? "perkiraan pusat kota/kabupaten (bukan alamat kantor)" : "perkiraan pusat provinsi (bukan alamat kantor)") : "", alamat: L.alamat || "", web: o.situs || "", logo: o.logo || "",
    sektor: kodeSektor(o.kepakaran), bidang: dlist(o.peran_rantai).map(String), meti: o.meti || (o.anggota_meti || o.keanggotaan_meti ? "anggota" : (EH_METI.test(o.nama || "") ? "pengurus" : null)), didirikan: o.tahun_berdiri, induk: typeof o.induk === "string" ? o.induk : "", diperiksa: o.diperiksa || "", telepon: dlist(ki.telepon), email: dlist(ki.surel), ringkasan: "",
    sumber: dlist(o.sumber).filter(x => x?.url).map(x => ({butir: "profil", url: x.url, diperiksa: x.tanggal})), anggota_meti: o.anggota_meti || o.keanggotaan_meti || null, pengurus_foto: dlist(o.pengurus_foto), pengurus_ormawa: dlist(o.pengurus_ormawa), _org: o}; };
  /* toggle keanggotaan METI (Semua, Anggota METI termasuk pengurus, Belum anggota) dengan hitungan; field meti = "pengurus" | "anggota" | null */
  const cocokMeti = (v, x) => !v || (v === "anggota" ? !!x.meti : !x.meti);
  const segMeti = (id, arr, aktif) => { const n = {"": arr.length, anggota: arr.filter(x => x.meti).length, belum: arr.filter(x => !x.meti).length};
    return `<div class="ak-seg ak-segmeti" id="${id}" role="group" aria-label="${esc(t("dir.meti.judul"))}">${[["", t("dir.meti.semua")], ["anggota", t("dir.meti.anggota")], ["belum", t("dir.meti.belum")]].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === (aktif || "")}"><span class="ak-sl">${esc(l)}</span><small>${angka(n[v])}</small></button>`).join("")}</div>`; };
  const segarMeti = (id, arr) => { const b = $(id); if (!b) return; const n = {"": arr.length, anggota: arr.filter(x => x.meti).length, belum: arr.filter(x => !x.meti).length}; b.querySelectorAll("button").forEach(x => { x.querySelector("small").textContent = angka(n[x.dataset.v]); }); };
  /* organisasi METI (pengurus/anggota): kartu memakai logo kecil, bukan pil panjang */
  const EH_METI = /^(masyarakat energi terbarukan indonesia|meti)\b/i;
  /* gelar di awal nama ("MSc Elrika Hamdi", "Dr. Ir. Budi") dipisah dari nama tampil */
  const RE_GELAR_AWAL = /^((?:prof|dr|dra|drs|ir|h|hj|msc|m\.?\s?sc|mt|m\.?\s?t|st|s\.?\s?t|se|s\.?\s?e|mm|m\.?\s?m|mba|phd|ph\.?\s?d|ipu|m\.?\s?eng)\.?,?\s+)+/i;
  const pecahGelar = n => { const s = String(n || "").trim(), m = s.match(RE_GELAR_AWAL); return m && s.length > m[0].length ? {nama: s.slice(m[0].length).trim(), gelar: m[0].trim().replace(/,$/, "")} : {nama: s, gelar: ""}; };
  /* afiliasi orang: organisasi utama (jabatan berlaku bukan METI), organisasi lain, jabatan METI; sumber jabatan[] (publik) + afiliasi[] (lapis anggota) */
  /* angka jabatan METI seragam romawi; sama dengan seragam() di tentang.js (direktori.js klasik, tak bisa impor modul) */
  const ROMAWI = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  const seragamJab = j => String(j || "").replace(/^(Wakil (?:Ketua Umum|Sekretaris Jenderal|Bendahara Umum|Direktur Eksekutif)|Sekretaris Jenderal)\s+(\d{1,2})$/, (m, a, n) => `${a} ${ROMAWI[+n] || n}`);
  const afilOrang = o => { const isM = n => EH_METI.test(n || ""), pil = new Map(), jb = dlist(o.jabatan);
    const tambah = (nama, id, jab, kini) => { if (!nama || isM(nama)) return; const k = id || nrm(nama), e = pil.get(k); if (!e) pil.set(k, {nama, id: id || "", jab: jab || "", kini: !!kini}); else { if (kini && !e.kini) Object.assign(e, {jab: jab || e.jab, kini: true}); if (!e.id && id) e.id = id; } };
    tambah(o.organisasi_terkini, o.organisasi_id, o.jabatan_terkini, true);
    jb.forEach(j => tambah(j.organisasi, j.organisasi_id, j.jabatan, j.kini)); dlist(o.afiliasi).forEach(a => tambah(a.organisasi, a.organisasi_id, a.jabatan, true));
    const semua = [...pil.values()].sort((a, b) => b.kini - a.kini), mj = (jb.find(j => isM(j.organisasi) && j.kini) || jb.find(j => isM(j.organisasi)) || {}).jabatan || (isM(o.organisasi_terkini) ? o.jabatan_terkini : "") || "";
    return semua.length || mj ? {utama: semua[0]?.kini ? semua[0] : null, lain: semua.filter((e, i) => i || !semua[0].kini), semua, mj: seragamJab(mj)} : null; };
  const adaptOrang = o => { const pg = pecahGelar(o.nama); return {id: o.id, foto: o.foto || "", nama: pg.nama, gelar_awal: (o._revisi && o.gelar) || pg.gelar, _revisi: o._revisi || null, meti: o.meti || (EH_METI.test(o.organisasi_terkini || "") ? "pengurus" : null), peran: o.jabatan_terkini || "", jenis: o.kelompok?.kode || "", lembaga: o.organisasi_terkini || "", lembaga_id: o.organisasi_id || "", afil: afilOrang(o), afiliasi: afilOrang(o)?.semua.map(e => ({nama_lembaga: e.nama})) || [], sektor: kodeSektor(o.kepakaran), prov: o.wilayah ? (o.wilayah.lingkup === "nasional" ? "nasional" : o.wilayah.provinsi || "") : "", wilayah: o.wilayah || null, meti_wilayah: o.meti_wilayah || null, kelompok_label: o.kelompok?.label || "", peran_energi: "",
    alasan: "", ringk: o.ringkasan || "", status: o.status || "", pernah_birokrasi: !!o.pernah_birokrasi, riwayat: dlist(o.jabatan).map(j => ({jabatan: j.jabatan, lembaga: j.organisasi, mulai: j.mulai, selesai: j.kini ? "" : j.selesai || "", sumber_url: j.sumber_url})), pendidikan: dlist(o.pendidikan), kiprah: dlist(o.kiprah),
    tautan: dlist(o.tautan).map(t => ({jenis: t.jenis === "profil-resmi" ? "web" : t.jenis, url: t.url})), foto_url: fotoUrl(o.foto), sumber: o.sumber_url ? [{butir: "profil", url: o.sumber_url, diperiksa: o.diperiksa}] : [], diperiksa: o.diperiksa || ""}; };
  /* METI Wilayah (berdiri atau segera) sebagai entri kategori "meti-wilayah": kontak resmi kantor, tertaut ke /meti-wilayah/<kode>. Gagal = tanpa entri. */
  const orgWilayahMeti = async () => { try {
    const [k, a] = await Promise.all([fetch("/data/meti-wilayah.json", {credentials: "same-origin"}).then(r => r.json()), fetch("/api/meti-wilayah", {credentials: "same-origin", headers: {"x-pb": "1"}}).then(r => r.ok ? r.json() : null)]);
    const nm = Object.fromEntries(dlist(k.provinsi).map(p => [p.kode, p.nama]));
    return dlist(a && a.wilayah).filter(w => nm[w.kode_prov] && (w.status === "berdiri" || w.status === "segera")).map(w => ({id: "mw_" + w.kode_prov, nama: "METI Wilayah " + nm[w.kode_prov], singkatan: "", alias: [], kategori: "meti-wilayah", skala: "provinsi", prov: w.kode_prov, kab: "", lat: null, lon: null, presisi: "", lokasi_sumber: "", alamat: w.sekretariat || "", web: location.origin + "/meti-wilayah/" + w.kode_prov, logo: "", sektor: [], bidang: [], meti: "pengurus", didirikan: null, induk: "", diperiksa: w.status_per || "", telepon: w.kontak_telp ? [w.kontak_telp] : [], email: w.kontak_surel ? [w.kontak_surel] : [], ringkasan: "", sumber: [], anggota_meti: null, pengurus_foto: [], pengurus_ormawa: [], _org: {}}));
  } catch (e) { return []; } };
  const ADAPTER = {lembaga: ["organisasi", async p => [...dlist(p.baris).map(adaptOrg), ...await orgWilayahMeti()]], tokoh: ["orang", p => dlist(p.baris).map(adaptOrang)], proyek: ["proyek", p => dlist(p.baris)], regulasi: ["regulasi", p => ({baris: dlist(p.baris), posisi_topik: dlist(p.posisi_topik)})], ringkas: ["ringkas", p => p]};
  const ambilData = n => ADAPTER[n] ? DATA[n] ||= potretBaru(ADAPTER[n][0]).then(p => p && (p.baris || n === "ringkas") ? ADAPTER[n][1](p) : (n === "proyek" || n === "regulasi" || n === "ringkas" ? null : ambilLama0(n))).then(x => { if (x == null) delete DATA[n]; return x; }) : ambilLama(n);
  const urlOk = u => typeof u === "string" && /^(https?:\/\/|\/api\/gambar\/(logo|foto)\/|\/api\/profil\/[\w-]+\/foto\?v=\d+$|\/img\/(logo|orang|pengurus|pakar|kampus|inovasi|bendera)\/)/i.test(u.trim()) ? u.trim() : "";
  const urlDoi = d => d ? urlOk(/^https?:\/\//i.test(d) ? d : "https://doi.org/" + String(d).replace(/^doi:\s*/i, "")) : "";
  const urlOA = id => id ? urlOk(/^https?:\/\//i.test(id) ? id : "https://openalex.org/" + id) : "";
  const tglID = s => { if (!s) return ""; if (/^\d{4}$/.test(String(s))) return String(s); const d = new Date(String(s).slice(0, 10) + "T00:00:00Z");
    return isNaN(d) ? String(s) : (globalThis.JM && JM.tanggal ? JM.tanggal(String(s).slice(0, 10), {gaya: "panjang"}) : String(s).slice(0, 10)); };
  const provT = v => PROV[v] || (v == null ? "" : String(v));
  const kapital = s => s ? s[0].toUpperCase() + s.slice(1) : "";
  const dlist = a => Array.isArray(a) ? a : [];
  /* bulatkan dulu; >= 1000 naik satuan */
  const SATUAN = [[1e12, "triliun"], [1e9, "miliar"], [1e6, "juta"]];
  const ringkasUang = (n, awal) => { n = Number(n) || 0; for (let i = SATUAN.length - 1; i >= 0; i--) { if (n < SATUAN[i][0]) continue; let k = i, v = Math.round(n / SATUAN[k][0] * 10) / 10; while (v >= 1000 && k > 0) { k--; v = Math.round(n / SATUAN[k][0] * 10) / 10; } return `${awal} ${(v % 1 ? fmt1 : angka)(v)} ${t("mk.u." + SATUAN[k][1])}`; } return awal + " " + angka(Math.round(n)); };
  const rpRingkas = n => ringkasUang(n, "Rp");
  const IK_KAMPUS = '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c2 2 10 2 12 0v-5"/>', IK_SEMUA = '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>';
  const lbl = (c, ik, t) => `<em${c ? ` class="${c}"` : ""} title="${esc(t)}">${ik ? ikon(ik, "currentColor") : ""}<span>${esc(t)}</span></em>`;
  const hantuHtml = '<div class="ak-hantu"></div>';
  const kosongHtml = () => "";   // pemilik: tanpa kotak galat; tab yang datanya tak ada disembunyikan (lihat sembunyiTab)
  const cariKotak = (id, ph) => `<label class="ak-cari"><span class="sr">${ph}</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="${id}" type="search" autocomplete="off" placeholder="${ph}"></label>`;
  /* pilihan "Semua" selalu paling kiri (aturan pemilik); tombol aktif awal tetap butir pertama aslinya */
  const segHtml = (id, judul, a) => { const v0 = a[0]?.[0], b = [...a.filter(x => /^semua\b/i.test(x[1])), ...a.filter(x => !/^semua\b/i.test(x[1]))]; return `<div class="ak-seg" id="${id}" role="group" aria-label="${judul}">${b.map(([v, l, ik]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${v === v0}">${ik ? `<svg class="ak-ikon" viewBox="0 0 24 24" aria-hidden="true">${ik}</svg>` : ""}${l}</button>`).join("")}</div>`; };
  const setSeg = (id, v) => $(id).querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
  const tabelHtml = (kol, baris) => `<div class="ak-tw jm-gulir"><table class="jm-tabel ak-t2"><thead><tr>${kol.map(([l, c]) => `<th class="${c || ""}">${l}</th>`).join("")}</tr></thead><tbody>${baris.map(r => `<tr>${r.map((x, i) => `<td class="${kol[i][1] || ""}">${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const tautanLuar = (u, t) => u ? `<a href="${esc(u)}" ${LUAR}>${t}</a>` : "";
  const hostLabel = u => esc(urlHost(u));

  /* pemilih bergaya kampus (tombol + popup bercari). opsi() = [[nilai, label, jumlah]]; mengembalikan fungsi penyegar label */
  const opsiBtn = (v, l, c, a, ik) => `<button type="button" role="option" data-v="${esc(v)}" aria-selected="${a}">${ik || ""}<span>${esc(l)}</span>${c != null ? `<small>${angka(c)}</small>` : ""}</button>`;
  const htmlPilih = (id, ik, cari) => `<div class="ak-kampus-pilih" id="${id}" data-gen><button type="button" class="ak-kbtn" aria-haspopup="listbox" aria-expanded="false"><svg class="ak-ikon ak-kik" viewBox="0 0 24 24" aria-hidden="true">${ik}</svg><span><em></em></span><svg class="ak-panah" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="ak-kpop" hidden><label class="ak-kcari"><span class="sr">${cari}</span><input type="search" autocomplete="off" placeholder="${cari}"></label><div class="ak-kdaftar" role="listbox" aria-label="${cari}"></div></div></div>`;
  function pasangPilih(id, {opsi, nilai, pilih, semua, ik, lg, multi}) {
    if (!lg && /provinsi/i.test(semua || "")) lg = v => /^\d{2}$/.test(String(v)) ? [lambangUrl(String(v), "")] : null;   // pemilih provinsi: lambang provinsi tiap opsi
    const k = $(id), btn = k.querySelector(".ak-kbtn"), pop = k.querySelector(".ak-kpop"), q = k.querySelector("input"), dft = k.querySelector(".ak-kdaftar");
    const label = () => { const v = nilai(); let t; if (multi) { const a = [...v].map(y => opsi().find(x => x[0] === y)?.[1] || y); t = !a.length ? semua : a.length <= 2 ? a.join(", ") : a.length + " dipilih"; } else t = v ? (opsi().find(x => x[0] === v)?.[1] || v) : semua; k.querySelector(".ak-kbtn > span").innerHTML = `<em>${esc(t)}</em>`; };
    const dflt = btn.querySelector(".ak-kik")?.innerHTML || "", dik = (v, semuaOpsi) => { const lu = !semuaOpsi && lg ? lg(v) : null; if (lu && lu.length) return /^\/lambang\//.test(lu[0]) ? lambangHtml(lu[0], 22) : lgoIkon(lu, IK_GEDUNG, "var(--ink2)", 1); const sp = !semuaOpsi && ik ? ik(v) : null; return sp ? `<svg class="ak-ikon ak-opik" viewBox="0 0 24 24" aria-hidden="true" data-st="--w:${sp[1]}">${sp[0]}</svg>` : semuaOpsi && ik ? `<svg class="ak-ikon ak-opik" viewBox="0 0 24 24" aria-hidden="true">${IK_SEMUA}</svg>` : dflt ? `<svg class="ak-ikon ak-opik" viewBox="0 0 24 24" aria-hidden="true">${dflt}</svg>` : ""; };
    if (multi) { dft.setAttribute("aria-multiselectable", "true"); if (!k.querySelector(".ak-kselesai")) { const f = document.createElement("div"); f.className = "ak-kselesai"; f.innerHTML = '<button type="button">Selesai</button>'; pop.append(f); f.firstChild.addEventListener("click", () => tutupP()); } }
    const isi = () => { const t = q.value.trim().toLowerCase(), cur = nilai(), on = x => multi ? cur.has(x) : x === cur, o = opsi().filter(x => !t || x[1].toLowerCase().includes(t));
      dft.innerHTML = (t ? "" : opsiBtn("", semua, null, multi ? !cur.size : !cur, dik(null, true))) + (o.length ? o.slice(0, 300).map(x => opsiBtn(x[0], x[1], x[2], on(x[0]), dik(x[0]))).join("") : "<p>Tidak ada yang cocok.</p>"); };
    const tutupP = () => { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", () => { const b = pop.hidden; document.querySelectorAll(".ak-kampus-pilih[data-gen]").forEach(x => x._tutup?.());
      if (b) { pop.hidden = false; btn.setAttribute("aria-expanded", "true"); q.value = ""; isi(); q.focus(); } });
    q.addEventListener("input", isi);
    dft.addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b) return; if (multi) { const y = dft.scrollTop; pilih(b.dataset.v); label(); isi(); dft.scrollTop = y; return; } tutupP(); pilih(b.dataset.v); label(); });
    k._tutup = tutupP; label(); return label;
  }
  document.addEventListener("click", e => { if (!e.target.isConnected) return; document.querySelectorAll(".ak-kampus-pilih[data-gen]").forEach(x => { if (!x.contains(e.target)) x._tutup?.(); }); });
  document.addEventListener("keydown", e => { if (e.key !== "Escape") return; const a = [...document.querySelectorAll(".ak-kampus-pilih[data-gen] .ak-kpop:not([hidden])")];
    if (!a.length) return; e.preventDefault(); e.stopImmediatePropagation(); a.forEach(p => p.parentElement._tutup()); });
  const pasangHal = (id, fn) => $(id).addEventListener("click", e => { const b = e.target.closest("button[data-hal]"); if (b && !b.disabled) (JM.sorotHalaman(b, +b.dataset.hal), fn(+b.dataset.hal)); });
  const gulirKe = id => $(id).scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start"});

  /* ----- riset daerah: indeks sekali, saring sesuai permintaan ----- */
  const R = {rset: new Set(), prov: "", kab: "", sektor: "", sumber: "", q: "", hal: 1, urut: "sitasi", tahun: ""}, RPER = 20;
  let risetArr = null, risetHasil = [], pakarRiset = new Map(), risetProv = {}, risetKab = {}, risetSektor = {}, risetSegar = null, rtok = 0;
  function indeksRiset(arr) {
    if (risetArr) return;
    risetArr = dlist(arr).filter(x => x && x.judul);
    for (const x of risetArr) {
      const w = new Set();
      for (const a of dlist(x.wilayah)) { if (!a || !a.prov) continue; w.add(String(a.prov)); if (a.kab) w.add(a.prov + "|" + a.kab); }
      x._w = w;
      for (const key of w) { const i = key.indexOf("|"); if (i < 0) risetProv[key] = (risetProv[key] || 0) + 1; else { const p = key.slice(0, i), kb = key.slice(i + 1); (risetKab[p] ||= {})[kb] = (risetKab[p][kb] || 0) + 1; } }
      x._cari = [x.judul, dlist(x.penulis).join(" "), x.jurnal, x.kampus].filter(Boolean).join(" ").toLowerCase();
      for (const r of dlist(x.sektor)) risetSektor[r] = (risetSektor[r] || 0) + 1;
      for (const id of dlist(x.pakar)) { if (!pakarRiset.has(id)) pakarRiset.set(id, []); pakarRiset.get(id).push(x); }
    }
    risetArr.sort((a, b) => (b.sitasi || 0) - (a.sitasi || 0) || (b.tahun || 0) - (a.tahun || 0));
  }
  const IK_LINK = '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>';
  /* kartu riset (ak-rs2): lencana jenis, judul 2 baris, meta satu baris, penulis berfoto, kampus berlogo, pil sektor --tp-*, kutipan + peringkat */
  const TPR = {surya: "surya", bayu: "bayu", hidro: "hidro", "panas-bumi": "panas", bioenergi: "bio", "biomassa-sampah": "sampah", nuklir: "nuklir", hidrogen: "hidrogen", penyimpanan: "simpan", jaringan: "jaringan", efisiensi: "efisiensi", elektrifikasi: "listrik", karbon: "karbon", pembiayaan: "biaya", kebijakan: "kebijakan", industri: "industri", "transisi-adil": "adil"};
  const warnaRs = r => TPR[r] ? `var(--tp-${TPR[r]})` : r === "laut" ? "var(--data5)" : "var(--ink2)";
  const pilSekRs = r => { const [l, d] = SEKTOR[r] || [r, ""]; return `<span class="ak-rs2-sk" data-st="--w0:${warnaRs(r)}">${d ? ikon(d, "currentColor") : ""}${esc(String(l).replace(/ dan sampah$/i, "").replace(/ \(angin\)$/i, ""))}</span>`; };
  const csvSel = v => { v = String(v ?? "").replace(/"/g, '""'); return /^[=+\-@]/.test(v) ? `"'${v}"` : `"${v}"`; };
  /* L45: ringkasan kebijakan per sektor dan provinsi (POST /api/direktori/ringkasan, Workers AI dari abstrak, cache R2 30 hari) */
  let rkSibuk = false, rktok = 0;
  const PESAN_RK = {401: "Masuk dulu sebagai anggota.", 400: "Pilihan sektor atau provinsi tidak sah.", 404: "Riset terlalu sedikit untuk diringkas. Pilih sektor atau provinsi yang lebih luas.", 429: "Batas ringkasan per jam tercapai. Coba lagi nanti.", 503: "Ringkasan otomatis belum tersedia.", 502: "Ringkasan gagal disusun. Coba lagi nanti."};
  async function ringkasTemuan() {
    if (!R.sektor || rkSibuk) return; rkSibuk = true; const tk = ++rktok, h = $("akRRh"); $("akRRk").disabled = true; h.innerHTML = hantuHtml;
    let r, d; try { r = await fetch("/api/direktori/ringkasan", {method: "POST", credentials: "same-origin", headers: {"content-type": "application/json"}, body: JSON.stringify({sektor: R.sektor, prov: R.prov})}); d = await r.json().catch(() => ({})); } catch (e) { r = null; }
    rkSibuk = false; $("akRRk").disabled = !R.sektor; if (tk !== rktok) return;
    if (!r || !r.ok) { h.innerHTML = `<p class="ak-panel ak-rcatat">${esc(PESAN_RK[r?.status] || d?.galat || "Gagal memuat ringkasan. Periksa koneksi lalu coba lagi.")}</p>`; return; }
    nanti(() => { if (tk !== rktok) return;
      const kr = new Map(dlist(d.karya).map(k => [k.id, k])), tautan = id => { const k = kr.get(id), x = risetArr?.find(y => String(y.id || "").includes(id)), u = (x && (urlOk(x.url) || urlDoi(x.doi))) || urlOA(id);
        return u ? `<a class="ak-cip" href="${esc(u)}" ${LUAR} title="${esc(k?.judul || id)}">Sumber${k?.tahun ? " " + esc(k.tahun) : ""}</a>` : ""; };
      h.innerHTML = `<section class="ak-panel ak-lA"><div class="ak-pil"><span class="ak-r utama" data-st="--w0:var(--meti-oranye)">Ringkasan otomatis</span>${d.cache ? '<span class="ak-izin contoh">Dari simpanan</span>' : ""}${d.dibuat ? `<span class="ak-prodi">Dibuat ${esc(tglID(d.dibuat))}</span>` : ""}</div>
        <h2 class="ak-judulv"><b>${angka(dlist(d.temuan).length)}</b> temuan kunci, ${esc((SEKTOR[d.sektor] || [d.sektor])[0].toLowerCase())}, ${d.prov ? esc(provT(d.prov)) : "seluruh Indonesia"}</h2>
        <ol class="ak-rbutir ak-rkl">${dlist(d.temuan).map(t => `<li><span class="ak-rata">${esc(t.teks)}</span> ${dlist(t.karya).map(tautan).join(" ")}</li>`).join("")}</ol>
        ${dlist(d.implikasi).length ? `<div class="ak-rsimpul"><h4>Implikasi untuk pengembangan energi terbarukan</h4><ul class="ak-rbutir">${d.implikasi.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
        <p class="ak-lkaki">Ringkasan otomatis dari abstrak, periksa karya aslinya. Sumber: ${angka(dlist(d.karya).length)} riset teratas menurut sitasi dan kebaruan di tab Riset daerah (OpenAlex).</p></section>`; });
  }
  /* lembar riset: kepala seketika; ringkasan, penjelasan, kesimpulan (Workers AI dari abstrak), abstrak asli, topik, sitasi per tahun dimuat dari worker */
  const IK_LUAR = '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', IK_PDF = '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M12 11v6m-3-3 3 3 3-3"/>';
  const OAFIELD = "abstract_inverted_index,topics,keywords,authorships,primary_location,open_access,counts_by_year,referenced_works_count,related_works,funders,sustainable_development_goals";
  function setWilRiset(prov, kab) { Object.assign(R, {rset: new Set(), prov, kab, sektor: "", sumber: "", q: "", hal: 1, tahun: ""}); if (risetSegar) risetSegar(); }

  /* ----- kejadian besar ----- */
  const K = {jset: new Set(), jenis: "", hal: 1}, KPER = 18;
  const bagS = (j, isi) => `<section class="ak-dbagian"><div class="ak-disi"><h3>${j}</h3>${isi}</div></section>`;

  /* ----- jurnal ----- */
  const J = {q: "", hal: 1}, JPER = 25;
  let jurArr = [], jurHasil = [];
  function gambarJur(gulir) {
    const q = J.q.toLowerCase(); jurHasil = jurArr.filter(j => !q || j._cari.includes(q));
    const n = jurHasil.length, a = (J.hal - 1) * JPER;
    $("akJJ").innerHTML = `<b>${angka(n)}</b> jurnal energi terbarukan`;
    $("akJL").innerHTML = n ? `<div class="ak-jgrid">${jurHasil.slice(a, a + JPER).map(kartuJur).join("")}</div>` : `<p class="ak-khampa">Tidak ada jurnal yang cocok.</p>`;
    $("akJH").innerHTML = navHal(J.hal, n, JPER, "jurnal");
    if (gulir) gulirKe("akJJ");
  }
  function bangunJur(p, d) {
    jurArr = d.filter(j => j && j.nama).map(j => Object.assign(j, {_cari: [j.nama, j.penerbit, ...dlist(j.issn), ...dlist(j.subjek)].filter(Boolean).join(" ").toLowerCase()}));
    p.innerHTML = `<div class="ak-saring"><div class="ak-alat">${cariKotak("akJQ", "Cari nama jurnal, penerbit, ISSN, atau subjek")}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akJJ"></h2><div id="akJL"></div><nav id="akJH" class="ak-hal" aria-label="Halaman daftar jurnal" aria-live="polite"></nav></div>`;
    let tt = 0; $("akJQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => { J.q = e.target.value.trim(); J.hal = 1; nanti(() => gambarJur(false)); }, 250); });
    pasangHal("akJH", h => { J.hal = h; gambarJur(true); });
    gambarJur(false);
  }

  /* ----- pusat studi: hanya yang namanya terverifikasi ----- */
  const PS = {fs: {prov: new Set()}}; MSG.ps = {st: PS.fs, f: ["prov"], h: () => {}, g: () => gambarPs(), lab: (f, v) => provT(v)};
  let psArr = [];
  function gambarPs() {
    const l = psArr.filter(x => dalam(PS.fs.prov, [x.prov])), grup = Object.groupBy(l, x => x.prov || "");
    $("akPJ").innerHTML = `<b>${angka(l.length)}</b> pusat studi energi terbarukan${msAda("ps") ? " " + msChips("ps") : ""}`; msTandai("ps");
    $("akPL").innerHTML = Object.entries(grup).sort((a, b) => (provT(a[0]) || "~").localeCompare(provT(b[0]) || "~", "id")).map(([pv, a]) =>
      `<section class="ak-psgrup"><h3 class="ak-psh">${esc(provT(pv) || "Provinsi belum diketahui")}<small>${angka(a.length)}</small></h3><div class="ak-psgrid">${a.sort((x, y) => x.nama.localeCompare(y.nama, "id")).map(kartuPs).join("")}</div></section>`).join("")
      || `<p class="ak-khampa">Tidak ada pusat studi di provinsi ini.</p>`;
  }
  /* nama induk di data pusat studi yang ditulis lain di data pakar: disamakan supaya logo dan profil kampus ketemu */
  const INDUK_PS = {"IPB University": "Institut Pertanian Bogor", "Bina Nusantara University": "Universitas Bina Nusantara", "UIN Sultan Syarif Kasim Riau": "Universitas Islam Negeri Sultan Syarif Kasim Riau",
    "UIN Sunan Kalijaga Yogyakarta": "Universitas Islam Negeri Sunan Kalijaga", "UIN Walisongo Semarang": "Universitas Islam Negeri Walisongo Semarang", "Universitas Khairun": "Khairun University",
    "Universitas Kristen Satya Wacana": "Satya Wacana Christian University", "Universitas Maritim Raja Ali Haji": "Universitas Maritim Raja Ali Haji (UMRAH)",
    "Universitas Negeri Manado": "Manado State University", "Universitas Pertahanan Republik Indonesia": "Universitas Pertahanan"};
  const pilFokus = f => { const k = Object.keys(SEKTOR).find(r => (SEKTOR[r][0] || "").toLowerCase() === String(f).toLowerCase() || r === String(f).toLowerCase()); return k ? pilSektor(k) : pilMini(IKL.jenis, kapital(String(f))); };
  function kartuPs(x) {
    const ix = psArr.indexOf(x);
    x = x.induk && INDUK_PS[x.induk] && !perK[x.induk] ? {...x, induk: INDUK_PS[x.induk]} : x;
    const inst = x.kontak_level === "institusi", web = urlOk(x.web), em = emailOk(x.email) ? x.email : "", tel = typeof x.telepon === "string" ? x.telepon.trim() : "";
    const ada = x.induk && (perK[x.induk] || kampusInfo[x.induk]);
    return `<article class="ak-psk ak-ps" role="button" tabindex="0" data-ps="${ix}" aria-label="Buka ${esc(x.nama)}"><div class="ak-psatas">${x.logo ? lgoIkon(x.logo, IK_KAMPUS, "var(--data2)") : x.induk ? logoKecil(x.induk) : ""}<h4>${esc(x.nama)}${x.singkatan ? ` <small>(${esc(x.singkatan)})</small>` : ""}</h4></div>
      <div class="ak-pil ak-mps">${x.induk ? (ada ? `<button type="button" class="ak-mp ak-mp-b" data-kp="${esc(x.induk)}" title="Profil kampus">${ikon(IK_KAMPUS, "currentColor")}${esc(x.induk)}</button>` : pilMini(IK_KAMPUS, x.induk)) : ""}${x.kota ? pilMini(IKON_PIN, x.kota) : ""}${dlist(x.fokus).slice(0, 5).map(pilFokus).join("")}</div>
      ${kontakIkon([web ? ikL(web, IKON_WEB, "Situs " + web, hostDari2(web), 1) : "", em ? ikL("mailto:" + em, IKON_MAIL, (inst ? "Email kampus " : "Email ") + em) : "", tel ? ikL("tel:" + tel.replace(/[^\d+]/g, ""), IK_TEL, (inst ? "Telepon kampus " : "Telepon ") + tel) : "", urlOk(x.sumber_url) ? ikL(x.sumber_url.trim(), IK_LUAR, "Sumber", "", 1) : ""])}</article>`;
  }

  /* ----- pengadaan kajian: pagu rencana (SIRUP), bukan nilai kontrak ----- */
  const A = {fs: {prov: new Set(), tahun: new Set(), jenis: new Set()}, hal: 1}, APER = 25; MSG.pg = {st: A.fs, f: ["prov", "tahun", "jenis"], h: () => { A.hal = 1; }, g: () => gambarPeng(false), lab: (f, v) => f === "prov" ? provT(v) : kapital(String(v))};
  let pengArr = [], pengHasil = [];
  function gambarPeng(gulir) {
    pengHasil = pengArr.filter(x => dalam(A.fs.prov, [x.prov]) && dalam(A.fs.tahun, [String(x.tahun)]) && dalam(A.fs.jenis, [x.jenis]));
    const n = pengHasil.length, a = (A.hal - 1) * APER, total = pengHasil.reduce((s, x) => s + (Number(x.nilai_rp) || 0), 0);
    const wil = [A.fs.tahun.size && "tahun " + [...A.fs.tahun].sort().join(", "), A.fs.prov.size ? "di " + [...A.fs.prov].map(provT).join(", ") : !A.fs.tahun.size ? "di seluruh Indonesia" : ""].filter(Boolean).join(" ");
    $("akGJ").innerHTML = `<b>${esc(rpRingkas(total))}</b> pagu kajian energi ${esc(wil)}<em class="ak-tanda">Rencana pengadaan (SIRUP), bukan nilai kontrak</em>${msAda("pg") ? " " + msChips("pg") : ""}`; msTandai("pg");
    $("akGL").innerHTML = n ? tabelHtml([["Tahun", "c"], ["Instansi"], ["Judul"], ["Provinsi"], ["Pagu", "r"], ["Metode"]], pengHasil.slice(a, a + APER).map(x => { const u = urlOk(x.url);
      return [esc(x.tahun ?? ""), esc(x.instansi || ""), u ? tautanLuar(u, esc(x.judul)) : esc(x.judul), esc([x.kab, provT(x.prov)].filter(Boolean).join(", ")), x.nilai_rp != null ? "Rp " + angka(x.nilai_rp) : "Tidak tercatat", esc(x.metode || "")]; })) : `<p class="ak-khampa">Tidak ada pengadaan yang cocok.</p>`;
    $("akGH").innerHTML = navHal(A.hal, n, APER, "pengadaan");
    if (gulir) gulirKe("akGJ");
  }
  function bangunPeng(p, d) {
    pengArr = d.filter(x => x && x.judul).sort((a, b) => (b.tahun || 0) - (a.tahun || 0) || (b.nilai_rp || 0) - (a.nilai_rp || 0));
    const hit = f => { const n = {}; pengArr.forEach(x => { const v = f(x); if (v != null && v !== "") n[v] = (n[v] || 0) + 1; }); return n; };
    const nP = hit(x => x.prov), nT = hit(x => x.tahun), nJ = hit(x => x.jenis);
    p.innerHTML = `<div class="ak-saring"><div class="ak-baris ak-baris3">${htmlPilih("akGP", IKON_PIN, "Cari provinsi")}${htmlPilih("akGT", '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', "Cari tahun")}${htmlPilih("akGE", IKL.jenis, "Cari jenis")}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akGJ"></h2><div id="akGL"></div><nav id="akGH" class="ak-hal" aria-label="Halaman daftar pengadaan" aria-live="polite"></nav></div>`;
    const ubah = (k, v) => { A[k] = v; A.hal = 1; nanti(() => gambarPeng(false)); };
    msPilih("akGP", "pg", "prov", {semua: "Semua provinsi", opsi: () => Object.entries(nP).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, provT(v), c])});
    msPilih("akGT", "pg", "tahun", {semua: "Semua tahun", opsi: () => Object.entries(nT).sort((a, b) => b[0] - a[0]).map(([v, c]) => [v, v, c])});
    msPilih("akGE", "pg", "jenis", {semua: "Semua jenis", opsi: () => Object.entries(nJ).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, kapital(v), c])});
    pasangHal("akGH", h => { A.hal = h; gambarPeng(true); });
    gambarPeng(false);
  }

  /* ----- lembaga mitra (docs/perencanaan): daftar, profil, analisa, proyek mitra; aset riset di tab Pusat studi -----
     Data staf dari /api/direktori/data/{lembaga,lembaga_3w,aset_riset} (R2). Layar membaca apa adanya; satu-satunya hitungan klien adalah agregat analisa. */
  const IK_TEL = '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>', IK_WA = '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 .8c-1-.5-2-1.5-2.5-2.5l.8-1-1-2z"/>';
  const IK_GEDUNG = '<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6M8 10h.01M16 10h.01"/>', IK_BAR = '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', IK_UANG = '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>';
  /* KAT = kategori organisasi K19d (14). Label ID tertanam = utang i18n; warna hanya token. 'penerbit' = pseudo-kategori jurnal kampus. */
  const IK_PIN2 = '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>';
  const KAT = {
    "bumn": ["BUMN", IK_GEDUNG, "var(--data1)"],
    "bumd": ["BUMD", IK_GEDUNG, "var(--data2)"],
    "swasta": ["Swasta", '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>', "var(--data3)"],
    "internasional": ["Internasional", '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', "var(--data4)"],
    "kementerian-lembaga": ["Kementerian dan lembaga", IK_GEDUNG, "var(--data5)"],
    "pemda": ["Pemerintah daerah", IK_PIN2, "var(--data1)"],
    "perguruan-tinggi": ["Perguruan tinggi", '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c2 2 10 2 12 0v-5"/>', "var(--data2)"],
    "think-tank": ["Think tank", '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>', "var(--data3)"],
    "lsm-yayasan": ["LSM dan yayasan", '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M15.5 14.5c3 0 5.5 1.7 5.5 4.5"/>', "var(--data4)"],
    "donor": ["Donor", '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.7c0 2.3-5 1.3-5 3.6 0 1 1 1.7 2.5 1.7s2.5-.6 2.5-1.5M12 6.5v1.5M12 16v1.5"/>', "var(--data5)"],
    "asosiasi": ["Asosiasi", '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M11 7.3 6 16.8M13 7.3l5 9.5M7.5 19h9"/>', "var(--data1)"],
    "keuangan": ["Keuangan", '<path d="M3 10h18M5 10V7l7-4 7 4v3M6 10v8M10 10v8M14 10v8M18 10v8M4 21h16"/>', "var(--data2)"],
    "ormawa": ["Organisasi mahasiswa", '<path d="M12 3 3 8l9 5 9-5zM7 11v5c1.5 1.5 8.5 1.5 10 0v-5"/>', "var(--data3)"],
    "meti-wilayah": ["METI Wilayah", IK_PIN2, "var(--data2)"],
    "koperasi": ["Koperasi", '<path d="M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>', "var(--data4)"],
    penerbit: ["Penerbit jurnal", IKJ, "var(--data5)"]};
  Object.defineProperty(KAT, "inovasi", {value: KAT["think-tank"]}); Object.defineProperty(KAT, "riset", {value: KAT["perguruan-tinggi"]});   // alias ikon, tidak ikut daftar kategori
  const BIDANG = ["tanggap darurat", "SAR", "logistik", "kesehatan", "psikososial", "air dan sanitasi", "hunian", "pangan", "pendidikan", "perlindungan", "rehab-rekon", "PRB dan kesiapsiagaan", "pendanaan", "komunikasi", "data dan pemetaan", "riset"];
  const SKALA_L = {nasional: "Nasional", provinsi: "Provinsi", "kab/kota": "Kabupaten dan kota", internasional: "Internasional", regional: "Regional"};
  const KURS_USD = 18150, KURS_TGL = "30 Oktober 2026";   // kurs pasar open.er-api.com pada tanggal itu, tertulis di layar; perbarui bersama data bulanan
  const nrm = s => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const skalaKey = s => { s = String(s || "").toLowerCase().trim(); return /kab|kota/.test(s) ? "kab/kota" : s; };
  const norm62 = t => { const d = String(t).replace(/\D/g, ""); return d.startsWith("0") ? "62" + d.slice(1) : d; };
  const telF = t => { const d = norm62(t); if (!d.startsWith("62") || d.length < 9) return String(t);
    const r = d.slice(2), a = r[0] === "8" ? 3 : ["21", "22", "24", "31", "61"].includes(r.slice(0, 2)) ? 2 : 3, s = r.slice(a);
    return `+62 ${r.slice(0, a)}-${s.length > 4 ? s.slice(0, s.length - 4) + "-" + s.slice(-4) : s}`; };
  const telHref = t => /^\s*0/.test(String(t)) ? "tel:+" + norm62(t) : "tel:" + String(t).replace(/[^\d+]/g, ""), waHref = t => "https://wa.me/" + norm62(t);
  const strs = a => dlist(a).filter(v => typeof v === "string" && v.trim()).map(v => v.trim());
  const kabProv = x => [x.kab, provT(x.prov)].filter(Boolean).join(", ");
  const chainLogo = x => (window.JM?.logoOrg ? window.JM.logoOrg(x.id, x.nama, x.logo) : [x.logo]).filter(u => urlOkLogo(u));   /* resolver bersama /inti/logo_org.js */
  /* partner strategis: bintang emas dari strategis.json (kunci simpul graf L:/K:/G:) */
  let STRAT = null; const STAR_D = '<path d="m12 2.5 2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5-4.9-4.5 6.6-.8z"/>';
  const stratAktif = () => PT.lapis.strat && STRAT && Object.keys(STRAT).length > 0;
  const stratOn = () => PT.lapis.strat && STRAT && Object.keys(STRAT).length > 0;
  const strat = k => STRAT?.[k]?.bintang ? STRAT[k] : null;
  const bintangI = k => strat(k) ? `<i class="ak-bintang" title="Partner strategis" aria-label="Partner strategis"><svg viewBox="0 0 24 24" aria-hidden="true">${STAR_D}</svg></i>` : "";
  const denganBintang = (html, k) => strat(k) ? `<span class="ak-bw">${html}${bintangI(k)}</span>` : html;
  const pilStrat = k => strat(k) ? `<span class="ak-pstrat"><svg viewBox="0 0 24 24" aria-hidden="true">${STAR_D}</svg>Partner strategis</span>` : "";
  /* alasan strategis jadi ubin: angka besar di depan, label pendek di bawah */
  const ubinAlasan = v => { const m = String(v).match(/\d[\d.]*/); if (!m) return null; const n = m[0], t = String(v).toLowerCase();
    const lab = /pakar dan tokoh/.test(t) ? "pakar dan tokoh" : /mendanai/.test(t) ? "proyek didanai" : /sistem, inovasi/.test(t) ? "sistem dan inovasi" : /induk dari/.test(t) ? "cabang" : /rekam jejak/.test(t) ? "rekam jejak" : /simpul/.test(t) ? "simpul terhubung" : String(v).replace(m[0], "").replace(/\s+/g, " ").trim();
    return [n, lab, /pakar dan tokoh/.test(t) ? IK_ORANG : /mendanai|rekam jejak/.test(t) ? IK_JBT : /sistem, inovasi/.test(t) ? IK_BKU : IK_NET, String(v)]; };
  const IK_BKU = '<path d="M3 7h18v13H3zM8 7V4h8v3M3 13h18"/>', IK_JBT = '<path d="M2 12l5-4 4 2 4-2 5 4-6 6-3-2-3 2zM7 8l5 5"/>', IK_NET = '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M12 7.2v4.3M12 11.5 6 16.2M12 11.5l6 4.7"/>';
  const alasanStrat = k => { const t = strat(k), a = dlist(t?.alasan).map(ubinAlasan).filter(Boolean); return t ? `<section class="ak-dbagian ak-strat"><div class="ak-disi"><h3>${ikon(STAR_D, "currentColor")}Mengapa partner strategis</h3>${a.length ? `<div class="ak-strip" data-st="--n:${a.length}">${a.map(([n, l, ik, ket]) => `<button type="button" data-lompat="${esc(l)}" title="${esc(ket)}, klik untuk melihat">${ikon(ik, "currentColor")}<span><b>${esc(n)}</b><small>${esc(l)}</small></span></button>`).join("")}</div>` : '<p class="ak-khampa">Masuk peringkat teratas menurut keterhubungan di direktori.</p>'}</div></section>` : ""; };
  /* ubin alasan strategis: klik melompat ke bagian profil yang memuat rinciannya */
  const LOMPAT = [[/pakar|tokoh/, /pakar|anggota|tokoh|alumni|orang|bekerja/], [/sistem|inovasi|aset|jurnal/, /sistem|inovasi|aset|jurnal|produk/], [/rekam|bantuan|penghargaan|kemitraan|proyek|dana/, /rekam|pendana|proyek|bantuan|penghargaan|mitra|dana/], [/simpul|cabang/, /jaringan|terhubung|cabang|induk/]];
  document.addEventListener("click", e => { const b = e.target.closest("[data-lompat]"); if (!b) return; const lab = b.dataset.lompat.toLowerCase(), cari = (LOMPAT.find(([k]) => k.test(lab)) || [, /terhubung/])[1];
    const akar = b.closest("[role=dialog], .ak-sheet, #akDrawer, .ak-lembar, .ak-modal") || document, sek = [...akar.querySelectorAll(".ak-bg, .ak-dbagian, section")].find(x => !x.contains(b) && cari.test((x.querySelector("h3, summary")?.textContent || "").toLowerCase()));
    if (!sek) return; if (sek.tagName === "DETAILS") sek.open = true; sek.scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start"}); sek.classList.add("ak-sorot"); setTimeout(() => sek.classList.remove("ak-sorot"), 1600); });
  const muatStrat = () => { if (STRAT) return; STRAT = {}; ambilData("strategis").then(d => { if (!d || typeof d !== "object" || Array.isArray(d)) return; STRAT = d; nanti(() => { if (lbArr.length && $("akLL")) { saringLb(); gambarLb(false); } segarPeta(); }); }); };
  const logoLb = x => { const k = KAT[x.kategori] || [x.kategori, KAT.riset[1], "var(--ink2)"]; return denganBintang(lgoIkon(chainLogo(x), k[1], k[2]), "L:" + x.id); };
  const sumberButir = (x, butir) => dlist(x.sumber).find(s => s && s.butir === butir && urlOk(s.url));
  const lSum = (u, tgl) => u ? `<a class="ak-cip" href="${esc(u)}" ${LUAR} title="${esc(tgl ? "Diperiksa " + tglID(tgl) : "Buka sumber")}">${esc(hostDari2(u) || "sumber")}</a>` : "";
  const hostDari2 = u => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch (e) { return ""; } };
  const pihak3 = (x, u) => { const h = hostDari2(u), w = hostDari2(urlOk(x.web) || ""); return h && !/\.(go|or|ac|mil)\.id$|\.go\.id$/.test(h) && !(w && (h === w || h.endsWith("." + w) || w.endsWith("." + h))) ? '<small class="ak-izin contoh" title="Sumber bukan domain lembaga atau situs resmi pemerintah">Direktori pihak ketiga</small>' : ""; };
  const lSumB = (x, butir) => { const s = sumberButir(x, butir); return s ? lSum(urlOk(s.url), s.diperiksa) + pihak3(x, urlOk(s.url)) : ""; };
  const IK_SALIN = '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>';
  const pendekSos = (k, u) => { try { const U = new URL(u), ps = U.pathname.split("/").filter(Boolean), seg = (/^(user|c|channel)$/i.test(ps[0] || "") ? ps[1] : ps[0]) || "";   // youtube.com/user/Nama, /c/Nama
    return ["instagram", "tiktok", "x", "youtube", "facebook"].includes(k) && seg && !/^(profile\.php|pages|groups)$/i.test(seg) ? (seg.startsWith("@") ? seg : "@" + seg) : U.hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
  const potong = (t, n) => { t = String(t || ""); return t.length > n ? t.slice(0, n - 1).trimEnd() + "..." : t; };
  const sosBtn = (k, u) => `<a class="ak-sos" href="${esc(u)}" ${LUAR} title="${esc(u)}" aria-label="${esc(kapital(k))}"><span class="ak-sosi">${ikon(IKM[k] || IKON_WEB, "currentColor")}</span><small>${esc(potong(pendekSos(k, u), 22))}</small></a>`;
  const sosMs = x => Object.entries({...(x.medsos && typeof x.medsos === "object" ? x.medsos : {}), ...(x.linkedin ? {linkedin: x.linkedin} : {}), ...(x.medsos_resmi && typeof x.medsos_resmi === "object" ? x.medsos_resmi : {})}).filter(([, v]) => urlOk(v)).map(([k, v]) => sosBtn(k, urlOk(v))).join("");
  const izinStatus = z => { if (!z || typeof z !== "object") return null;
    if (z.status === "dicabut") return ["dicabut", "Izin dicabut"];
    const d = z.berlaku_sampai ? new Date(String(z.berlaku_sampai).slice(0, 10) + "T23:59:59Z") : null;
    if (z.status === "habis" || (d && !isNaN(d) && d < new Date())) return ["habis", "Izin habis"];
    return z.status === "berlaku" || d ? ["berlaku", "Izin berlaku"] : ["belum", "Izin belum diperiksa"]; };
  const pilIzin = x => { const s = izinStatus(x.izin); if (!s) return "";
    return `<span class="ak-izin ${s[0]}" title="${esc([x.izin.jenis, x.izin.nomor, x.izin.berlaku_sampai && "berlaku sampai " + tglID(x.izin.berlaku_sampai)].filter(Boolean).join(", "))}">${s[1]}</span>`; };
  const pilMitra = x => x.mitra_meti?.bukti ? `<span class="ak-izin mitra" title="${esc([x.mitra_meti.bukti, x.mitra_meti.tahun].filter(Boolean).join(", "))}">Mitra METI</span>` : "";
  const pilContoh = () => "";
  const basi = x => x.diperiksa && Date.now() - new Date(String(x.diperiksa).slice(0, 10)).getTime() > 183 * 864e5;
  const lbPeriksa = x => x.diperiksa ? `<small class="ak-lper${basi(x) ? " basi" : ""}">Diperiksa ${esc(tglID(x.diperiksa))}${basi(x) ? ", lebih dari 6 bulan lalu" : ""}</small>` : "";
  const waktuMaks = a => a.map(x => String(x.diperiksa || "")).filter(Boolean).sort().pop() || "";

  const urlPeta = x => { const q = x.lokasi_sumber === "alamat" && Number.isFinite(x.lat) && Number.isFinite(x.lon) ? `${x.lat},${x.lon}` : [x.alamat, x.kab, provT(x.prov)].filter(Boolean).join(", "); return q ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q) : ""; };
  /* ---- kartu proyek (3W dan pendanaan): judul dinormalkan, sektor tanpa kode DAC, pelaksana dirapikan ---- */
  const STOP_ID = new Set("a an and as at by for from in into of on or the to with via di dan untuk dari pada yang ke dengan atau dalam terhadap sebagai oleh".split(" ")), AKR = new Set("who fao ilo iom un undp usaid unicef wfp unhcr unesco ocha jica koica giz kfw adb aiib ngo ngos redd wash covid hiv aids gef gcf lipi brin ipb ugm itb world bank".split(" ").filter(w => w.length <= 5));
  const SEKTOR_ID = {"11120": "Fasilitas dan pelatihan pendidikan", "11182": "Riset pendidikan", "11220": "Pendidikan dasar", "11231": "Kecakapan hidup remaja", "11430": "Pelatihan teknis tingkat lanjut", "12110": "Kebijakan kesehatan", "12182": "Riset kesehatan", "12191": "Layanan kesehatan medis", "12196": "Statistik kesehatan", "12220": "Layanan kesehatan dasar", "12240": "Gizi dasar", "12250": "Pengendalian penyakit menular", "12261": "Pendidikan kesehatan", "12310": "Penyakit tidak menular", "12340": "Promosi kesehatan mental", "12350": "Pencegahan penyakit tidak menular lain", "13010": "Kebijakan kependudukan", "13020": "Kesehatan reproduksi", "13030": "Keluarga berencana", "13081": "Tenaga kesehatan reproduksi", "13096": "Data dan statistik kependudukan", "14010": "Kebijakan sumber daya air", "14015": "Perlindungan sumber daya air", "14030": "Air minum dan sanitasi dasar", "14031": "Air minum dasar", "14032": "Sanitasi dasar", "14040": "Pengembangan daerah aliran sungai", "14081": "Pendidikan air dan sanitasi", "15110": "Kebijakan sektor publik", "15111": "Manajemen keuangan publik", "15112": "Desentralisasi dan pemerintah daerah", "15113": "Antikorupsi", "15114": "Mobilisasi pendapatan daerah", "15126": "Statistik dan data", "15130": "Pengembangan hukum dan peradilan", "15142": "Pengawasan makroekonomi", "15143": "Pengawasan perpajakan", "15150": "Partisipasi demokratis dan masyarakat sipil", "15152": "Lembaga legislatif", "15153": "Media dan informasi", "15160": "Hak asasi manusia", "15170": "Organisasi dan gerakan perempuan", "15180": "Kekerasan terhadap perempuan", "15185": "Pemerintahan daerah", "16010": "Perlindungan sosial", "16011": "Jaminan sosial", "16050": "Bantuan multisektor layanan dasar", "16062": "Kapasitas statistik", "16066": "Budaya", "21010": "Kebijakan transportasi", "21011": "Infrastruktur transportasi", "22040": "Teknologi informasi dan komunikasi", "23110": "Kebijakan energi", "23111": "Kebijakan energi", "23112": "Regulasi energi", "23183": "Efisiensi energi", "23210": "Pembangkit energi terbarukan", "23231": "Pembangkit tenaga surya", "23631": "Jaringan listrik", "23642": "Mobilitas listrik", "24010": "Kebijakan keuangan", "24030": "Lembaga keuangan formal", "24040": "Keuangan mikro", "25010": "Kebijakan bisnis", "25030": "Layanan pengembangan usaha", "31110": "Kebijakan pertanian", "31120": "Pengembangan pertanian", "31150": "Input pertanian", "31161": "Produksi tanaman pangan", "31163": "Peternakan", "31165": "Pembangunan pertanian alternatif", "31166": "Penyuluhan pertanian", "31181": "Pendidikan pertanian", "31182": "Riset pertanian", "31193": "Layanan keuangan pertanian", "31210": "Kebijakan kehutanan", "31220": "Pengembangan kehutanan", "31261": "Kayu bakar dan arang", "31281": "Pendidikan kehutanan", "31282": "Riset kehutanan", "31291": "Layanan kehutanan", "31310": "Kebijakan perikanan", "31320": "Pengembangan perikanan", "31381": "Pendidikan perikanan", "32110": "Kebijakan industri", "32161": "Agroindustri", "32182": "Riset teknologi", "33110": "Kebijakan perdagangan", "33181": "Pendidikan perdagangan", "33210": "Pariwisata", "41010": "Kebijakan lingkungan", "41020": "Perlindungan atmosfer", "41030": "Keanekaragaman hayati", "41040": "Pelestarian situs", "41050": "Pengendalian air", "41081": "Pendidikan lingkungan", "41082": "Riset lingkungan", "43010": "Pembangunan multisektor", "43030": "Pembangunan perkotaan", "43040": "Pembangunan perdesaan", "43050": "Pembangunan alternatif", "43060": "Pengurangan risiko", "43071": "Ketahanan pangan", "43072": "Akses pangan", "43073": "Keamanan pangan", "43082": "Lembaga riset multisektor", "52010": "Bantuan pangan", "72010": "Bantuan material darurat", "72011": "Layanan kesehatan dasar darurat", "72012": "Pendidikan darurat", "72040": "Bantuan pangan darurat", "72050": "Koordinasi bantuan", "73010": "Rekonstruksi", "74010": "Pencegahan", "74020": "Kesiapsiagaan multi-bahaya", "91010": "Biaya administrasi donor", "99810": "Sektor tidak ditentukan", "99820": "Promosi kesadaran pembangunan"};
  const kataAkr = w => w.length <= 5 && (!/[AEIOU]/.test(w) || AKR.has(w.toLowerCase()));
  const kalimat = t => { t = String(t || "").trim(); if (!t) return ""; if (/[a-z]/.test(t) || t.length < 12) return t;
    return t.toLowerCase().replace(/[a-z0-9'’-]+/gi, (w, i) => { const u = w.toUpperCase(); if (kataAkr(u) && /[A-Z]/.test(u) && !STOP_ID.has(w)) return u; return i === 0 ? w[0].toUpperCase() + w.slice(1) : w; }); };
  const judulCase = t => { t = String(t || "").trim(); if (/[a-z]/.test(t)) return t; return t.toLowerCase().replace(/[a-z0-9'’-]+/gi, (w, i) => (kataAkr(w.toUpperCase()) && !STOP_ID.has(w)) ? w.toUpperCase() : (i && STOP_ID.has(w) ? w : w[0].toUpperCase() + w.slice(1))); };
  const sektorNama = v => { const m = String(v || "").match(/^(\d{4,5})\s*(.*)$/); if (!m) return kalimat(v); return SEKTOR_ID[m[1]] || kalimat(m[2]); };
  const pelaksanaList = v => [...new Set((Array.isArray(v) ? v : String(v || "").split(";")).map(x => String(x).trim()).filter(x => x && !/redacted/i.test(x)).map(judulCase))];   // IATI menulis "Supplier Name Redacted" untuk penerima yang dirahasiakan: dibuang
  const tahunSaja = (a, b) => { const t = [...new Set([a, b].filter(Boolean).map(t => String(t).slice(0, 4)))]; return t.join("-"); };
  const dari3w = p => ({id: p.id, judul: p.judul, donor: p.donor, pelaksana: p.pelaksana, sektor: p.sektor, prov: p.prov, usd: p.nilai_usd, asli: p.nilai_asli, mata: p.mata_uang_asli, mulai: p.mulai, selesai: p.selesai, status: p.status, url: p.sumber_url, ringkasan_id: p.ringkasan_id, judul_en: p.judul_en, salur: p.nilai_salur_usd, dok: p.tautan_dokumen});
  const dariDana = x => ({id: x.id, judul: x.nama, donor: x.pemberi, pelaksana: x.pelaksana?.length ? x.pelaksana : x.penerima, sektor: x.sektor || [], ringkasan_id: x.ringkasan_id, judul_en: x.judul_en, salur: x.nilai_salur_usd, prov: x.prov, usd: x.nilai_usd, asli: x.nilai, mata: x.mata_uang, mulai: x.tahun, selesai: x.selesai, status: x.status, url: urlOk(x.url) || urlOk(dlist(x.sumber)[0]?.url)});
  const gridProyek = (a, tanpaKurs) => `<div class="ak-pjg">${a.map(p => kartuPj(p)).join("")}</div>`;
  /* ---- daftar ---- */
  const lbMs = () => { MSG.lb = {st: LB.fs, f: ["prov", "skala", "bidang"], h: () => { LB.hal = 1; }, g: () => { saringLb(); gambarLb(false); }, lab: (f, v) => f === "prov" ? provT(v) : f === "skala" ? (SKALA_L[v] || kapital(v)) : kapital(String(v))}; };
  const LB = {katSet: new Set(), q: "", fs: {prov: new Set(), skala: new Set(), bidang: new Set()}, kat: "", sub: "", sensor: false, hal: 1}, LPER = 24;
  let lbArr = [], lbMap = new Map(), lbCabang = new Map(), lbHasil = [], ltok = 0, lbSub = "sensus", dpl = new Set();
  const DPL_KEY = "ak-dpl";
  const bacaDpl = () => { try { return new Set(JSON.parse(localStorage.getItem(DPL_KEY)) || []); } catch (e) { return new Set(); } };
  const RE_NAMA = [];   // pola nama lembaga -> sektor; diisi dari data METI bila perlu
  const RE_SENSOR = [];
  function turunSektor(x) {
    const m = new Map(), add = (r, a) => { if (!m.has(r)) m.set(r, a); };
    strs(x.sektor).forEach(r => add(r, "sektor tercatat di laman lembaga"));
    dlist(x.sensor).forEach(sn => RE_SENSOR.forEach(([re, rs]) => { if (re.test(sn?.jenis || "")) rs.forEach(r => add(r, `punya ${sn.jenis}`)); }));
    const t = [x.nama, x.singkatan, x.sub, ...strs(x.alias)].join(" "); RE_NAMA.forEach(([re, rs, l]) => { if (re.test(t)) rs.forEach(r => add(r, `lembaga ${l}`)); });
    return m;
  }
  const alasanLb = x => { if (!GL.r) return ""; for (const r of glList()) { const v = x._rum?.get(r); if (v) return v; } return ""; };
  async function perkayaSektor() {
    const [iv, sd] = await Promise.all([ambilData("inovasi"), ambilData("sistem_data")]);
    dlist(Array.isArray(iv) ? iv : iv?.inovasi).forEach(i => dlist(i.pembuat).forEach(b => { const x = lbMap.get(b.lembaga_id); if (x) strs(i.sektor).forEach(r => { if (!x._rum.has(r)) x._rum.set(r, `pembuat ${i.nama}`); }); }));
    dlist(Array.isArray(sd) ? sd : sd?.sistem).forEach(i => { const x = lbMap.get(i.lembaga_id); if (x) strs(i.sektor).forEach(r => { if (!x._rum.has(r)) x._rum.set(r, `pemilik ${i.nama}`); }); });
    if (GL.r && $("akLJ")) { saringLb(); gambarLb(false); }
    ambilBrc(() => { if ($("akLJ")) gambarLb(false); if ($("akTkL")) gambarTk(false); if ($("akInL")) gambarIn(false); });
  }
  function indeksLb(d) {
    lbArr = dlist(Array.isArray(d) ? d : d?.lembaga).filter(x => x && x.id && x.nama); lbMap = new Map(); lbCabang = new Map();
    for (const x of lbArr) { lbMap.set(x.id, x); if (x.induk) { if (!lbCabang.has(x.induk)) lbCabang.set(x.induk, []); lbCabang.get(x.induk).push(x); }
      x.prov = x.prov == null || x.prov === "" ? null : String(x.prov); x._skala = skalaKey(x.skala);
      x._cari = [x.nama, x.singkatan, x.kab, x.sub, ...strs(x.alias)].filter(Boolean).join(" ").toLowerCase(); }
    lbArr.sort((a, b) => a.nama.localeCompare(b.nama, "id")); lbArr.forEach(x => { x._rum = turunSektor(x); }); nanti(perkayaSektor);
    for (const x of lbArr) x._skor = [strs(x.telepon).length, strs(x.wa).length, strs(x.email).length, urlOk(x.web), x.alamat, x.pimpinan?.nama, x.izin, strs(x.bidang).length, urlOk(x.logo), Number.isFinite(x.lat)].filter(Boolean).length;
    lbArr.toSorted((a, b) => b._skor - a._skor).forEach((x, i) => { x._rank = i + 1; });
    for (const a of sub1(lbArr, x => x.kategori).values()) a.toSorted((p, q) => q._skor - p._skor).forEach((x, i) => { x._rankK = i + 1; x._nK = a.length; });
    dpl = new Set([...bacaDpl()].filter(id => lbMap.has(id)));
  }
  /* grup pil saring multi-pilih: chrome (aria-pressed) diset seketika, "" = semua */
  /* angka tiap pil dihitung ulang dalam saringan aktif lainnya (faceted); pil 0 redup */
  const kemasChip = (id, cnt) => { document.querySelectorAll(`#${id} button[data-r]`).forEach(b => { const k = b.dataset.r; if (k === "") return; const n = cnt[k] || 0, sp = b.querySelector("span"); if (sp) sp.textContent = angka(n); if (n === 0 && b.getAttribute("aria-pressed") !== "true") b.setAttribute("data-nol", ""); else b.removeAttribute("data-nol"); }); kemasUrut(id); };
  /* chip bernilai 0 turun ke akhir (urutan asli disimpan di data-i) */
  const kemasUrut = (id) => { const w = document.getElementById(id); if (!w) return; const bs = [...w.querySelectorAll(":scope>button[data-r]")]; bs.forEach((b, i) => { if (b.dataset.i == null) b.dataset.i = i; }); bs.sort((a, b) => (a.hasAttribute("data-nol") - b.hasAttribute("data-nol")) || a.dataset.i - b.dataset.i).forEach((b) => w.appendChild(b)); };
  const tandaiPil = (id, set) => document.querySelectorAll(`#${id} button[data-r]`).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.r === "" ? !set.size : set.has(b.dataset.r))));
  /* pola kartu pakar dipakai semua kartu direktori: foto/logo bulat, nama, lencana status, pil navy dan biru muda, sektor, 3 metrik */
  const BRC = new Map(); let brcMuat = false;
  const ambilBrc = cb => { if (brcMuat) return; brcMuat = true; ambilData("berita").then(d => { dlist(Array.isArray(d) ? d : d?.berita).forEach(b => dlist(b?.entitas).forEach(e => BRC.set(e.jenis + ":" + e.id, (BRC.get(e.jenis + ":" + e.id) || 0) + 1))); cb?.(); }); };
  const IKP = {kontak: IK_TEL, cabang: IK_GEDUNG, sensor: IK_BAR, berita: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 16h4"/>', kiprah: '<path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.3 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>', medsos: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 11 7.6-4M8.2 13l7.6 4"/>',
    lokasi: IKON_PIN, tahun: IKL.tahun, bantuan: '<path d="M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>', data: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/>', frek: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', uang: IK_UANG, proyek: IK_BAR, tenggat: IKL.tahun};
  const sosokPola = (logoUrl, nama, badge) => `<span class="ak-sosok"><span class="ak-foto ak-fl">${urlOk(logoUrl) ? `<img src="${esc(urlOk(logoUrl))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-inisial="${esc(inisial(nama))}" width="40" height="40" decoding="async">` : esc(inisial(nama))}</span>${urlOk(badge) ? `<img class="ak-logo" src="${esc(urlOk(badge))}" alt="" loading="lazy" referrerpolicy="no-referrer" width="40" height="40" decoding="async">` : ""}</span>`;
  const kartuPola = ({attr, cek, extra, sosok, nama, status, navy, navyLb, biru, sektor, metrik = [], ket2 = "", meti = false, gelar = "", wil = "", afil = ""}) => { const rp = strs(sektor), mt = metrik.filter(([k, l, v]) => v !== "-" && v !== "0" && v !== 0 && v !== "").map(([k, l, v, t]) => `<div title="${esc(l)}"><span class="ak-mlabel">${ikon(IKP[k], "currentColor")}${esc(l)}</span><b${t ? ' class="t"' : ""}>${esc(v)}</b></div>`).join("");
    return `<div class="ak-orang" role="button" tabindex="0" ${attr} aria-label="Buka ${esc(nama)}"${gelar ? ` title="${esc(gelar + " " + nama)}"` : ""}>${cek || ""}${extra || ""}<span class="ak-atas">${meti ? sosok.replace(/<\/span>$/, `<img class="ak-logo ak-mt-logo" src="/img/logo-meti-tanda.png" width="24" height="24" alt="" title="${esc(t(meti === "pengurus" ? "dir.pengurus_meti" : "dir.anggota_meti"))}" decoding="async"></span>`) : sosok}<span class="ak-nama"><h3>${esc(nama)}</h3>${status ? `<span class="ak-lencana"><em class="ak-l-${status[0]}">${esc(status[1])}</em></span>` : ""}${wil}</span></span>
      ${afil || `<span class="ak-kartu-label">${navy && navy !== "-" && !meti ? `<button type="button" class="ak-lbl-inst" ${navyLb ? `data-lb="${esc(navyLb)}" title="Buka profil ${esc(navy)}"` : `data-fq="${esc(navy)}" title="Cari ${esc(navy)}"`}>${esc(navy)}</button>` : ""}${biru && biru !== "-" ? `<button type="button" class="ak-lbl-prodi${String(biru).length > 26 ? " ak-dua" : ""}" data-fq="${esc(biru)}" title="Cari ${esc(biru)}">${esc(biru)}</button>` : ""}</span>`}
      ${ket2}<span class="ak-pil">${rp.slice(0, 3).map((r, j) => `<button type="button" class="ak-r${j === 0 ? " utama" : ""}" data-rpn="${esc(r)}" data-st="--w0:${(SEKTOR[r] || [])[2] || "var(--ink2)"}">${(SEKTOR[r] || [])[1] ? ikon(SEKTOR[r][1], SEKTOR[r][2]) : ""}${esc((SEKTOR[r] || [r])[0])}</button>`).join("")}${rp.length > 3 ? `<span class="ak-r">+${rp.length - 3}</span>` : ""}</span>
      <div class="ak-metrik">${mt}</div></div>`; };
  function saringLb() {
    const q = LB.q.toLowerCase();
    if (LB.kat && !LB.katSet.size) LB.katSet = new Set([LB.kat]);
    lbHasil = lbArr.filter(x => cocokMeti(LB.meti, x) && dalam(LB.fs.prov, [x.prov]) && cocokSektor(LB.katSet, [x.kategori]) && dalam(LB.fs.skala, [x._skala]) && dalam(LB.fs.bidang, strs(x.bidang)) && (!LB.sensor || dlist(x.sensor).length > 0) && (!LB.strat || strat("L:" + x.id)) && (!LB.sub || String(x.sub || "").toLowerCase() === LB.sub) && (!GL.r || glList().some(r => x._rum.has(r)) || x._rum.size === 0) && (!q || x._cari.includes(q)));
    lbHasil.sort((a, b) => !!strat("L:" + b.id) - !!strat("L:" + a.id) || (strat("L:" + b.id)?.skor || 0) - (strat("L:" + a.id)?.skor || 0));
  }

  /* ---- daftar pendek lembaga: bilah dan mesin ekspor pakar dipakai bersama ---- */
  const dplSimpan = () => { try { localStorage.setItem(DPL_KEY, JSON.stringify([...dpl])); } catch (e) {} };
  function dplUbah(id, ada) { if (ada) dpl.add(id); else dpl.delete(id); dplSimpan(); dpSegarkan(); if ($("akSheet").dataset.mode === "dpl" && $("akSheet").open) daftarDpl(); }
  const pilMini = (ik, t, w) => t ? `<span class="ak-mp"${w ? ` data-st="--w0:${esc(w)}"` : ""}>${ik ? ikon(ik, w || "currentColor") : ""}${esc(t)}</span>` : "";
  const pilLok = x => (x.kab ? pilMini(IKON_PIN, x.kab) : "") + (x.prov ? pilMini(IKON_PIN, provT(x.prov)) : "");
  function daftarDpl() {
    const ls = [...dpl].map(id => lbMap.get(id)).filter(Boolean);
    if (!ls.length) { tutupSheet(); return; }
    $("akSJudul").nextElementSibling.querySelector("b").textContent = angka(ls.length);
    $("akSTubuh").innerHTML = `<ol class="ak-sdaftar">${ls.map(x => `<li><button type="button" class="ak-sbuka" data-lb="${esc(x.id)}">${logoLb(x)}<span><b>${esc(x.nama)}</b><small>${esc(KAT[x.kategori]?.[0] || x.kategori)}</small></span></button><button type="button" class="ak-shapus" data-hapusl="${esc(x.id)}" aria-label="Hapus ${esc(x.nama)} dari daftar pendek"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>`).join("")}</ol>`;
  }
  function lihatDpl() { bukaSheet("dpl", `<div class="ak-dkepala"><div class="ak-dk-atas"><div class="ak-nama"><h2 id="akSJudul">Daftar pendek lembaga</h2><p><b>${angka(dpl.size)}</b> lembaga terpilih</p></div></div></div>`, () => { daftarDpl(); return $("akSTubuh").innerHTML; }); }

  /* ---- profil lembaga (L41) ---- */
  const isiNanti = (cek, id, html) => { const c = (n = 0) => { if (!cek()) return; const el = $(id); if (!el) { if (n < 20) nanti(() => c(n + 1)); return; } el.outerHTML = html; }; nanti(c); };
  const namaLb = x => [...new Set([x.nama, x.singkatan, ...strs(x.alias)].map(nrm).filter(s => s.length >= 3))];
  const usdR = n => ringkasUang(n, "US$");
  const tabelProyek = (a, tanpaKurs) => gridProyek(a.map(dari3w), tanpaKurs);
  /* ---- profil lengkap (PRD 6.15): baris berlabel dengan cip domain, bagian bergaris, jaringan, keyakinan, sumber, sebanding ---- */
  const cip = u => { const h = hostDari2(urlOk(u) || ""); return h ? `<a class="ak-cip" href="${esc(urlOk(u))}" ${LUAR}>${esc(h)}</a>` : ""; };
  const barisB = (label, nilai, u, catatan) => nilai ? `<div class="ak-bl2"><span class="ak-bk">${esc(label)}</span><div class="ak-bn"><span>${nilai}${u ? " " + cip(u) : ""}</span>${catatan ? `<small>${esc(catatan)}</small>` : ""}</div></div>` : "";
  /* "Peran kini" hanya bila jabatannya masih berjalan; jabatan bertahun selesai atau berkata mantan/pernah = "Pernah menjabat" */
  const labelPeran = p => { const t = String(p || ""), th = [...t.matchAll(/(\d{4})\s*[-–]\s*(\d{4})/g)].map(m => +m[2]), kini = new Date().getFullYear();
    const lampau = /^(mantan|eks|pernah)\b/i.test(t.trim()) || (th.length && Math.max(...th) < kini && !/\bsejak\b/i.test(t));
    return lampau ? "Pernah menjabat" : "Peran"; };
  const bagB = (judul, isi) => isi ? `<section class="ak-bg"><h3><i class="ak-kotak"></i>${esc(judul)}</h3>${isi}</section>` : "";
  const BUKTI = {resmi: "RESMI", iati: "IATI", berita: "BERITA", "pihak-ketiga": "PIHAK KETIGA"};
  const miniJar = a => `<div class="ak-minijar">${a.map(j => { const y = j.ke_id && lbMap.get(j.ke_id), thn = j.tanggal ? String(j.tanggal).slice(0, 4) : "", u = urlOk(j.sumber_url);
    const isi = `${y ? logoLb(y) : lgoIkon([], IK_GEDUNG, "var(--data1)")}<span><b>${esc(y ? judulCase(y.nama) : j.ke_nama || "")}</b><small>${esc([y ? kabProv(y) : "", thn, j.bukti && j.bukti !== "resmi" ? (BUKTI[j.bukti] || "").toLowerCase() : ""].filter(Boolean).join(", "))}</small></span>`;
    return y ? `<button type="button" class="ak-mj" data-lb="${esc(y.id)}">${isi}${u ? "" : ""}</button>` : `<div class="ak-mj">${isi}${u ? `<a class="ak-gmaps" href="${esc(u)}" ${LUAR} title="Sumber" aria-label="Sumber">${ikon(IK_LUAR, "currentColor")}</a>` : ""}</div>`; }).join("")}</div>`;
  const linkJar = j => `<li><span class="ak-izin ${j.bukti === "resmi" ? "berlaku" : j.bukti === "pihak-ketiga" ? "contoh" : "mitra"}">${esc(BUKTI[j.bukti] || "BUKTI")}</span> <small class="ak-lper">${esc(kapital(j.relasi || ""))}</small> ${j.ke_id && lbMap.has(j.ke_id) ? `<button type="button" class="ak-pk" data-lb="${esc(j.ke_id)}">${esc(lbMap.get(j.ke_id).nama)}</button>` : `<b>${esc(j.ke_nama || "")}</b>`} ${cip(j.sumber_url)}${j.tanggal ? ` <small class="ak-lper">${esc(tglID(j.tanggal))}</small>` : ""}</li>`;
  document.addEventListener("input", e => { const q = e.target.closest?.("[data-grupcari]"); if (!q) return; const g = q.closest(".ak-disi"), t = nrm(q.value);
    g.querySelectorAll("details[data-lazy]").forEach(d => { if (t && d.dataset.lazy) { const f = LAZY.get(d.dataset.lazy); if (f) { LAZY.delete(d.dataset.lazy); d.querySelector(".ak-lazyisi").innerHTML = f(); } } });
    g.querySelectorAll("details.ak-prov-g").forEach(d => { let ada = false; d.querySelectorAll(".ak-bkr,.ak-pkb").forEach(r => { const ok = !t || nrm(r.textContent).includes(t); r.hidden = !ok; if (ok) ada = true; }); d.hidden = !!t && !ada; if (t && ada) d.open = true; }); });
  document.addEventListener("click", e => { const w = e.target.closest("[data-wl]"); if (!w) return; const [pv, kab] = String(WL.kode || "").split("|"), k = w.dataset.wl;
    if (k === "pakar") { st.prov = new Set([pv]); pkSub = "akademisi"; tampil("pakar"); nanti(() => { chromeSaring?.(); isiProv?.(); saring(); }); return; }
    Object.assign(LB, {fs: {prov: new Set(pv ? [pv] : []), skala: new Set(), bidang: new Set()}, kab: kab || "", q: "", strat: k === "strat", hal: 1, katSet: new Set(), kat: "", sub: "", sensor: false}); lbMs(); delete sudah.lembaga; lbSub = "daftar"; tampil("lembaga"); setTimeout(() => { try { subLb("daftar"); } catch (er) {} }, 700); });
  let NAMA_IDX = null; const namaIdx = () => { if (!NAMA_IDX || NAMA_IDX.n !== lbArr.length) { NAMA_IDX = new Map(); NAMA_IDX.n = lbArr.length; for (const z of lbArr) for (const k of namaLb(z)) if (!NAMA_IDX.has(k)) NAMA_IDX.set(k, z.id); } return NAMA_IDX; };
  const LAZY = new Map(); let lazyN = 0;
  document.addEventListener("toggle", e => { const d = e.target; if (!d.matches?.("details[data-lazy]") || !d.open) return; const f = LAZY.get(d.dataset.lazy); if (f) { LAZY.delete(d.dataset.lazy); nanti(() => { d.querySelector(".ak-lazyisi").innerHTML = f(); }); } }, true);
  function jaringanTurunan(x, w3, pd) {
    const nm = new Set(namaLb(x)), cocok = v => nm.has(nrm(v)), a = [];
    const bukaId = n => { const y = namaIdx().get(nrm(n)); return y ? {ke_id: y} : {ke_nama: n}; };
    if (x.induk && lbMap.has(x.induk)) a.push({relasi: "induk", ke_id: x.induk, bukti: "resmi"});
    (lbCabang.get(x.id) || []).slice(0, 15).forEach(c => a.push({relasi: "cabang", ke_id: c.id, bukti: "resmi"}));
    dlist(w3).forEach(p => { if ([].concat(p.pelaksana).some(cocok) && p.donor) a.push({relasi: "pendana", ...bukaId(p.donor), bukti: "iati", sumber_url: p.sumber_url, tanggal: p.mulai}); if (cocok(p.donor) && p.pelaksana) a.push({relasi: "penerima", ...bukaId(String(p.pelaksana)), bukti: "iati", sumber_url: p.sumber_url, tanggal: p.mulai}); });
    dlist(Array.isArray(pd) ? pd : pd?.pendanaan).forEach(p => { if (p.lembaga_id === x.id || cocok(p.pemberi)) a.push({relasi: "penerima", ke_nama: p.penerima || strs(p.pelaksana).join(", "), bukti: "resmi", sumber_url: p.url, tanggal: p.tahun && String(p.tahun)}); if (cocok(p.penerima) || strs(p.pelaksana).some(cocok)) a.push({relasi: "pendana", ...bukaId(p.pemberi), bukti: "resmi", sumber_url: p.url, tanggal: p.tahun && String(p.tahun)}); });
    return a.filter(j => (j.ke_id || j.ke_nama) && j.ke_id !== x.id && !nm.has(nrm(j.ke_nama || "")));
  }
  const yakinHtml = y => { if (!y) return ""; const lv = y.label === "tinggi" ? 3 : y.label === "sedang" ? 2 : y.label ? 1 : (y.skor >= .7 ? 3 : y.skor >= .4 ? 2 : 1), nama = ["", "Rendah", "Sedang", "Tinggi"][lv], w = ["", "var(--bad)", "var(--meti-oranye)", "var(--ok)"][lv], al = strs(y.alasan);
    return `<div class="ak-yakin2"><div class="ak-yl" data-st="color:${w}">${nama}</div><div class="ak-yseg">${[1, 2, 3].map(k => `<i data-st="background:${k <= lv ? w : "var(--line)"}"></i>`).join("")}</div>${al[0] ? `<p class="ak-rata">${esc(String(al[0]).replace(/\d{4}-\d{2}-\d{2}/g, d => tglID(d)))}</p>` : ""}${(() => { const tdk = al.slice(1, 4).map(t => String(t)).filter(t => /\b0 (persen|dari)\b|belum|tidak|rendah/i.test(t)); return tdk.length ? `<p class="ak-lper ak-yring">Perlu dilengkapi: ${esc(tdk.map(t => t.replace(/^kelengkapan:\s*/i, "").replace(/^belum ada\s*/i, "")).join("; ").slice(0, 140))}</p>` : ""; })()}</div>`; };
  const RESMI_RE = /\.go\.id|\.ac\.id|\.mil\.id|orcid\.org|sinta|wikidata\.org|openalex\.org|\.edu(\/|$)/i;
  function yakinOrang(urls, lengkap, tgl) {
    const u = urls.filter(Boolean), porsi = u.length ? u.filter(x => RESMI_RE.test(x)).length / u.length : 0, kel = lengkap.length ? lengkap.filter(a => a[1]).length / lengkap.length : 0;
    const umur = tgl ? (Date.now() - new Date(String(tgl).slice(0, 10)).getTime()) / 864e5 : null, segar = umur == null || isNaN(umur) ? .5 : umur < 183 ? 1 : umur < 365 ? .5 : .2, skor = Math.round((.5 * porsi + .35 * kel + .15 * segar) * 100) / 100;
    return {skor, label: skor >= .7 ? "tinggi" : skor >= .4 ? "sedang" : "rendah", alasan: [`${Math.round(porsi * 100)}% sumber dari laman resmi, institusi, atau katalog ilmiah (${u.length} sumber)`, `Kelengkapan: ${lengkap.filter(a => a[1]).map(a => a[0]).join(", ") || "belum ada"}${lengkap.some(a => !a[1]) ? `; belum ada ${lengkap.filter(a => !a[1]).map(a => a[0]).join(", ")}` : ""}`, tgl ? `Diperiksa ${tglID(tgl)}` : "Tanggal periksa belum tercatat"]};
  }
  /* satu komponen Sumber untuk semua profil: sebaris satu tautan, ikon jenis, host tebal, judul dari jalur, ikon luar */
  const IK_BUKU = '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6"/>', IK_KORAN = '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 13h7"/>';
  const judulJalur = u => { try { const U = new URL(u), s = U.pathname.split("/").filter(Boolean).filter(t => !/^(id|en|berita|news|read|detail|\d{1,4})$/i.test(t)).pop() || ""; const t = decodeURIComponent(s).replace(/\.[a-z0-9]{2,5}$/i, "").split(/[-_+]+/).filter((w, i, z) => !(i === z.length - 1 && z.length > 1 && /^(id|en)$/i.test(w)) && !(i === z.length - 1 && z.length > 3 && /^(?=.*[A-Z])(?=.*[a-z])\S{3,7}$/.test(w) && /[A-Z]/.test(w.slice(1)))).join(" ").trim(); return t ? kapital(t) : ""; } catch (e) { return ""; } };
  const ikSumber = (h, u) => /wikipedia|wikidata/.test(h) ? IK_BUKU : /\.go\.id$|\.gov$|\.mil\.id$/.test(h) ? IK_LUAR : /detik|kompas|republika|antaranews|tempo|cnn|liputan6|tribun|kumparan|rmol|tirto|bbc|reuters|mongabay|\/(berita|news|read)\//.test(h + u) ? IK_KORAN : IK_LUAR;
  const sumberRapi = urls => { const m = new Map(); urls.forEach(u => { u = urlOk(u); if (u) m.set(u.replace(/\/$/, ""), u); });
    return m.size ? `<ul class="ak-sumb">${[...m.values()].map(u => { const h = hostDari2(u), t = judulJalur(u); return `<li><a href="${esc(u)}" ${LUAR} title="${esc(u)}">${ikon(ikSumber(h, u), "currentColor")}<b>${esc(h || u)}</b><span>${esc(t)}</span>${ikon(IK_LUAR, "currentColor")}</a></li>`; }).join("")}</ul>` : ""; };
  const sumberList0 = sumberRapi;
  const sumberUnik = x => { const m = new Map(); [...dlist(x.sumber).map(s => s?.url), x.web, x.pimpinan?.sumber_url, x.izin?.sumber_url, x.mitra_meti?.sumber_url, x.sdm?.sumber_url, ...dlist(x.kapasitas).map(k => k?.sumber_url), ...dlist(x.potensi_bantuan).map(k => k?.sumber_url), ...dlist(x.sensor).map(k => k?.sumber_url)].forEach(u => { u = urlOk(u); if (u) m.set(u, hostDari2(u)); }); return [...m]; };
  const sumberList = sumberRapi;
  const sumberHtmlLama = x => sumberRapi(sumberUnik(x).map(a => a[0]));
  /* SUNTING (staf saja): usulan koreksi ke POST /api/koreksi {entitas, jenis, usulan, sumber_url}; tidak mengubah data, masuk antrean kurator */
  const stafSunting = () => ["pengurus", "kurator", "admin", "super"].includes(globalThis.JM?.saya?.peran);
  const eidDari = key => { const [j, ...r] = String(key).split(":"), id = r.join(":"), x = j === "P" ? tkArr.find(q => q.pakar_id === id) : j === "T" ? tkArr.find(q => q.id === id) : j === "L" ? lbMap.get(id) : null; return Number.isInteger(x?.eid) ? x.eid : null; };
  const koreksiBtn = (jenis, id) => { const e = stafSunting() && eidDari({pakar: "P:", tokoh: "T:", lembaga: "L:"}[jenis] + id); return e ? `<button type="button" class="ak-ib" data-kor="${e}" title="${esc(t("dir.koreksi.sunting"))}" aria-label="${esc(t("dir.koreksi.sunting"))}">${ikon('<path d="M4 21v-4L17 4l4 4L8 21z"/>', "currentColor")}</button>` : ""; };
  const formKor = () => "";
  const apiJ = (u, metode, badan) => fetch(u, {method: metode || "GET", credentials: "same-origin", headers: {"x-pb": "1", ...(badan ? {"content-type": "application/json"} : {})}, body: badan ? JSON.stringify(badan) : undefined});
  document.addEventListener("click", e => { const b = e.target.closest("[data-kor]"); if (!b) return; const w = b.closest(".ak-dkepala")?.querySelector(".ak-korw"); if (!w) return;
    if (w.firstElementChild) { w.textContent = ""; return; }
    w.innerHTML = `<form class="ak-kor" data-korf="${esc(b.dataset.kor)}"><label>${esc(t("dir.koreksi.jenis"))}<select data-ikon="jenis" name="jenis"><option value="ubah">${esc(t("dir.koreksi.ubah"))}</option><option value="tambah">${esc(t("dir.koreksi.tambah"))}</option></select></label><label>${esc(t("dir.koreksi.usulan"))}<textarea name="usulan" required maxlength="1000" rows="3"></textarea></label><label>${esc(t("dir.koreksi.sumber"))}<input name="sumber_url" type="url" required placeholder="https://"></label><button type="submit" class="ak-tbl">${esc(t("dir.koreksi.kirim"))}</button><span role="status"></span></form>`; w.querySelector("textarea").focus(); });
  document.addEventListener("submit", async e => { const f = e.target.closest("[data-korf]"); if (!f) return; e.preventDefault(); const st2 = f.querySelector("[role=status]"), v = Object.fromEntries(new FormData(f)); st2.textContent = t("dir.memuat"); f.querySelector("button").disabled = true;
    try { const r = await apiJ("/api/koreksi", "POST", {entitas: +f.dataset.korf, jenis: v.jenis, usulan: v.usulan, sumber_url: v.sumber_url}); st2.textContent = r.ok ? t("dir.koreksi.terkirim") : t("dir.galat"); if (r.ok) f.reset(); } catch (er) { st2.textContent = t("dir.galat"); } f.querySelector("button").disabled = false; });
  const kirimKoreksi = () => {};
  /* rakitan profil dipakai dua wadah: lembar bawah (daftar) dan panel kanan (peta) */
  /* PENGURUS METI (lapis anggota): foto pengurus dari R2 potret/anggota/foto, nama dan jabatan dari catatan orang; hak cipta di tautan sumber */
  /* titik info di pojok foto: popover "Foto: <sumber>" bertaut; sama pola dengan sumberHtml di inti/komponen.js */
  const infoFoto = (u, teks) => { const h = esc(teks || hostDari2(urlOk(u))); return globalThis.JM?.sumberHtml ? JM.sumberHtml(`Foto: <a href="${esc(urlOk(u))}" ${LUAR}>${h}</a>`) : `<a class="ak-fi" href="${esc(urlOk(u))}" ${LUAR} title="Foto: ${h}" aria-label="Foto: ${h}">i</a>`; };
  /* izin, badan hukum, daftar hitam LKPP, dan identitas silang (lembaga_ekstra, panen 30 Okt 2026); semua dicocokkan dari nama, jadi sumbernya ditulis */
  const IZIN_L = {"laz berizin": "LAZ berizin Kemenag", "baznas resmi": "BAZNAS resmi", "laz direkomendasikan baznas": "Direkomendasikan BAZNAS", "izin pub tercatat di laman lembaga": "Izin PUB tertulis di laman lembaga", "izin laz berakhir": "Izin LAZ Kemenag sudah berakhir"};
  let drTok = 0;
  const tutupDrawerAman = () => { const d = $("akDrawer"); if (d) tutupDrawer(); };
  const tutupDrawer = () => { drTok++; $("akDrawer").close(); };

  /* ---- analisa (L42): peta di atas indeks risiko provinsi, kesenjangan wilayah, matriks provinsi x bidang, komposisi ---- */
  let risikoP = null, geoP = null;
  const ambilJson = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const kelasWarna = ["var(--warn-bg)", "var(--data4)", "var(--meti-oranye)", "var(--bad)"];

  /* ---- proyek mitra / 3W (L43) ---- */
  const PJ = {q: "", fs: {prov: new Set(), donor: new Set(), sektor: new Set(), status: new Set()}, hal: 1}, PJPER = 25; MSG.pj = {st: PJ.fs, f: ["prov", "donor", "sektor", "status"], h: () => { PJ.hal = 1; }, g: () => gambarPj(false), lab: (f, v) => f === "prov" ? provT(v) : f === "sektor" ? sektorNama(v) : String(v)};
  const WARNA_SENSOR = {seismik: "var(--meti-oranye)", pasut: "var(--data5)", gnss: "var(--line-ctl)", cuaca: "var(--line-ctl)", hidrologi: "var(--data5)", "gunung api": "var(--bad)", buoy: "var(--data2)", satelit: "var(--ink2)"};
  const PT = {map: null, mode: "pin", kat: new Set(), sens: "", lapis: {lembaga: true, kampus: true, pusat: false, proyek: false, sensor: false, strat: !/[?&]strat=0/.test(location.search)}, pulau: "", tingkat: "prov", ukuran: "jumlah", pins: new Map(), geoProv: null, kabCache: {}, pusatArr: [], proyekArr: [], sensorArr: [], snOff: new Set(), items: [], itemsCho: [], siap: false};
  const bbox = f => { let a = 180, b = 90, c = -180, d = -90; const w = g => { if (typeof g[0] === "number") { a = Math.min(a, g[0]); c = Math.max(c, g[0]); b = Math.min(b, g[1]); d = Math.max(d, g[1]); } else g.forEach(w); }; w(f.geometry.coordinates); return [a, b, c, d]; };
  const bobot = x => (x._skala === "nasional" || x._skala === "internasional" ? 3 : 0) + (lbCabang.get(x.id)?.length || 0) * .5 + (x._skor || 0) * .4 + (urlOk(x.logo) ? 2 : 0);
  /* singkatan generik (Dinas, Kantor, Balai) tidak membedakan daerah: label pin memakai nama lengkap yang dipendekkan */
  const SING_GENERIK = /^(Dinas|Kantor|Balai|Badan|Asosiasi|Pusat)$/i;
  const labelPin = x => { const sg = x.singkatan; if (!sg) return x.nama; if (!SING_GENERIK.test(sg.trim()) && !(/^BMKG$/i.test(sg.trim()) && x._skala !== "nasional" && x._skala !== "internasional")) return sg;
    const n = String(x.nama).replace(/\bKabupaten\b/g, "Kab.").replace(/\bProvinsi\s+/g, "").replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim(); return n.length > 30 ? n.slice(0, 29) + "\u2026" : n; };
  function itemPeta() {
    const L = [];
    /* lapisan Strategis berdiri sendiri: Mitra/Kampus dimatikan, partner strategis tetap tampil */
    if (!PT.cent && !PT.centMuat) { PT.centMuat = true; geoProvinsi().then(() => nanti(segarPeta)).catch(() => {}); }
    /* lembaga tanpa koordinat: pusat provinsi sebagai perkiraan (presisi "provinsi"), seperti peta proyek */
    const tt = x => Number.isFinite(x.lat) && Number.isFinite(x.lon) ? x : (x.prov && PT.cent?.[x.prov] ? {lat: PT.cent[x.prov][1], lon: PT.cent[x.prov][0], presisi: "provinsi"} : null);
    if (PT.lapis.lembaga || PT.lapis.strat) for (const x of lbArr) { const p = tt(x); if (p && (PT.lapis.lembaga || strat("L:" + x.id)) && x.kategori !== "penerbit" && (!PT.kat.size || PT.kat.has(x.kategori)))
      L.push({key: "l:" + x.id, jenis: "lembaga", lat: p.lat, lon: p.lon, nama: labelPin(x), tip: x.nama + (p.presisi && p.presisi !== "tepat" ? " (lokasi perkiraan)" : ""), perkiraan: !!p.presisi && p.presisi !== "tepat", ini: inisPin(x.singkatan || x.nama), sub: KAT[x.kategori]?.[0] || x.kategori, logo: chainLogo(x), ik: (KAT[x.kategori] || [])[1], warna: (KAT[x.kategori] || [])[2] || "var(--ink2)", redup: !!GL.r && x._rum.size > 0 && !glList().some(r => x._rum.has(r)), w: bobot(x) + (strat("L:" + x.id) ? 30 : 0), bintang: !!strat("L:" + x.id), buka: () => bukaLb(x)}); }   // pemilik: lembaga dibuka sebagai pop-up seperti kampus
    if (PT.lapis.kampus || PT.lapis.strat) for (const [k, v] of Object.entries(kampusInfo)) if ((PT.lapis.kampus || strat("K:" + k)) && (!PT.kat.size || PT.kat.has("kampus")) && Number.isFinite(v?.lat) && Number.isFinite(v?.lon))
      L.push({key: "k:" + k, jenis: "kampus", lat: v.lat, lon: v.lon, nama: k, tip: k, sub: "Kampus", ik: IK_KAMPUS, logo: [urlOk(logoK[k])].filter(Boolean), warna: "var(--data1)", w: 1 + (perK[k] || 0) / 8 + (strat("K:" + k) ? 30 : 0), bintang: !!strat("K:" + k), buka: () => profilKampus(k)});
    if (PT.lapis.pusat) PT.pusatArr.forEach((x, i) => { const v = kampusInfo[x.induk]; if (Number.isFinite(v?.lat)) L.push({key: "p:" + i, jenis: "pusat", lat: v.lat + (i % 5) * .004, lon: v.lon + (i % 7) * .004, nama: x.singkatan || x.nama, tip: x.nama, sub: "Pusat studi", ik: IK_KAMPUS, logo: [urlOk(logoK[x.induk])].filter(Boolean), warna: "var(--ok)", w: .5, buka: () => profilKampus(x.induk)}); });
    if (PT.lapis.proyek) PT.proyekArr.forEach(x => { const o = x.lokasi || {}; if (Number.isFinite(o.lat) && Number.isFinite(o.lng)) L.push({key: "j:" + x.id, jenis: "proyek", lat: o.lat, lon: o.lng, nama: x.nama, tip: x.nama + (o.presisi && o.presisi !== "tepat" ? " (titik perkiraan)" : ""), sub: "Proyek", ik: IK_BAR, warna: "var(--meti-oranye)", w: .3, label: false, buka: () => location.assign("/proyek#" + encodeURIComponent(x.id))}); });
    /* titik berkoordinat identik digabung jadi satu pin bertumpuk "N lembaga": satu pin = satu item, tidak ada label, logo, atau klik yang tercampur */
    const kel = new Map(); L.forEach(it => { if (it.jenis === "pusat" || it.jenis === "proyek" || it.bintang) return; const k = it.lat.toFixed(4) + "," + it.lon.toFixed(4); (kel.get(k) || kel.set(k, []).get(k)).push(it); });
    const gabung = new Set(), grup = [];
    kel.forEach((a, k) => { if (a.length < 2) return; a.forEach(it => gabung.add(it)); const kw = a.toSorted((x, y) => y.w - x.w);
      grup.push({key: "g:" + k, jenis: "grup", lat: a[0].lat, lon: a[0].lon, nama: `${a.length} lembaga`, tip: `${a.length} lembaga dan kampus di titik yang sama`, sub: "Titik bersama", ik: IK_GEDUNG, logo: [], warna: "var(--data1)", w: kw[0].w + a.length, bintang: a.some(x => x.bintang), ref: kw, buka: () => bukaGrupPin(kw)}); });
    return L.filter(it => !gabung.has(it)).concat(grup);
  }
  /* baris modal titik bersama: pil hanya kategori + kota + sektor utama (provinsi = kota di titik yang sama, dibuang) */
  const barisLbGrup = y => { const k = KAT[y.kategori] || [y.kategori, KAT.riset[1], "var(--ink2)"], r0 = strs(y.sektor)[0];
    return barisKaya({attr: `data-lb="${esc(y.id)}"`, logo: logoLb(y), nama: judulCase(y.nama) + (y.singkatan && !nrm(y.nama).includes(nrm(y.singkatan)) ? ` (${y.singkatan})` : ""), pil: pilMini(k[1], k[0], k[2]) + (y.kab ? pilMini(IKON_PIN, y.kab) : "") + (r0 ? pilSektor(r0) : "")}); };
  function bukaGrupPin(a) {
    bukaSheet("detail", `<div class="ak-dkepala"><div class="ak-dk-atas"><span class="ak-lgo ak-lgo-k ak-lgo-grup" data-st="--w0:var(--data1)">${ikon(IK_GEDUNG, "var(--data1)")}</span><div class="ak-nama"><h2 id="akSJudul">${angka(a.length)} lembaga di titik yang sama</h2><p>Koordinat peta identik, pilih salah satu untuk membuka profilnya.</p></div></div></div>`, () => daftarBkr(a.map(it => { if (it.jenis === "lembaga") { const x = lbMap.get(it.key.slice(2)); if (x) return barisLbGrup(x); } return barisKaya({attr: `data-kp="${esc(it.tip)}"`, logo: logoKecil(it.tip), nama: it.tip, sub: "Kampus"}); })));
  }
  const geoPts = a => ({type: "FeatureCollection", features: a.map(i => ({type: "Feature", properties: {key: i.key, warna: rv(i.warna), op: i.redup ? .2 : 1}, geometry: {type: "Point", coordinates: [i.lon, i.lat]}}))});
  const SN_KLS = [];   // lapisan sensor asal (jaringan) dinonaktifkan; menunggu data METI bila ada
  const snKls = s => /muka air sungai/i.test(s.jenis || "") ? (/SIHKA/i.test(s.jaringan || "") ? "tmas" : "tmad") : /muka laut|pasang/i.test(s.jenis || "") ? (s.pemilik === "big" ? "mlg" : "mlb") : /^IA\b/.test(s.jaringan || "") ? "ia" : "int";
  const snSvg = (b, w, k) => `<svg viewBox="0 0 20 20" width="${k || 16}" height="${k || 16}" aria-hidden="true">${b === "c" ? '<circle cx="10" cy="10" r="7"/>' : b === "t" ? '<path d="M10 2.5 18 16.5H2z"/>' : '<path d="M10 1.5 18.5 10 10 18.5 1.5 10z"/>'}</svg>`.replace("<svg ", `<svg fill="${w}" stroke="var(--on-brand)" stroke-width="1.6" `);
  const geoSens = () => ({type: "FeatureCollection", features: PT.sensorArr.filter(s => (!PT.sens || s.jenis === PT.sens) && !PT.snOff.has(snKls(s)) && Number.isFinite(s.lat) && Number.isFinite(s.lon)).map(s => ({type: "Feature", properties: {id: s.id, nama: s.nama, jenis: s.jenis, jaringan: s.jaringan || "", pemilik: s.pemilik || "", status: s.status || "", ikon: "sn-" + snKls(s), warna: WARNA_SENSOR[s.jenis] || "var(--ink2)"}, geometry: {type: "Point", coordinates: [s.lon, s.lat]}}))});
  function segarSnLeg() { const k = $("akSnLeg"); if (!k) return; const aktif = PT.lapis.sensor && PT.sensorArr.length; k.hidden = !aktif; if (!aktif) return; const n = {}; PT.sensorArr.forEach(x => { const c = snKls(x); n[c] = (n[c] || 0) + 1; });
    k.classList.toggle("lipat", !!PT.snLipat); k.innerHTML = `<h4 role="button" tabindex="0" data-snlipat="1" aria-expanded="${!PT.snLipat}">Jaringan sensor, ${angka(PT.sensorArr.length)} titik<svg class="ak-panah" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></h4>` + SN_KLS.filter(x => n[x[0]]).map(([id, l, w, b]) => `<button type="button" data-sn="${id}" aria-pressed="${!PT.snOff.has(id)}" title="Klik untuk menampilkan atau menyembunyikan">${snSvg(b, w, 10)}<span>${esc(l)}</span><b>${angka(n[id])}</b></button>`).join(""); }
  const inisPin = n => { const k = String(n || "").replace(/\([^)]*\)/g, " ").split(/[\s/-]+/).filter(w => /^[A-Za-z0-9]/.test(w) && !/^(PT|CV|Tbk|dan|of|the|Persero)$/i.test(w)); return (k.length > 1 && String(n).length > 6 ? k.slice(0, 2).map(w => w[0]).join("") : (k[0] || "?").slice(0, 3)).toUpperCase(); };
  const elPin = i => { const b = document.createElement("button"); b.type = "button"; b.className = "ak-pin" + (i.redup ? " redup" : ""); b.title = i.tip; b.setAttribute("aria-label", i.tip || i.nama || "");
    b.innerHTML = `<span class="ak-pinlogo" data-st="--w0:${esc(i.warna)}">${i.ini ? `<b class="ak-pini">${esc(i.ini)}</b>` : ikon(i.ik || IK_GEDUNG, i.warna)}${(() => { const a = [].concat(i.logo || []).filter(u => urlOkLogo(u)); return a.length ? `<img src="${esc(urlOk(a[0]))}" alt="" referrerpolicy="no-referrer" loading="lazy" data-next="${esc(a.slice(1).join("|"))}" width="40" height="40" decoding="async">` : ""; })()}</span>${i.bintang ? bintangI(i.key.replace(/^l:/, "L:").replace(/^k:/, "K:")) : ""}<span class="ak-pinlabel${i.label === false ? " sembunyi" : ""}">${esc(i.nama)}</span>`;
    b.addEventListener("click", e => { e.stopPropagation(); i.buka(); }); return b; };
  /* decluttering: urut bobot, tolak pin yang kotaknya menimpa pin terpilih; batas jumlah menurut zoom */
  const _kv = document.createElement("canvas").getContext("2d"); _kv.font = "700 12px sans-serif"; const ukurTeks = t => _kv.measureText(t).width;
  function gambarPin() {
    const m = PT.map; if (!m || !PT.siap) return;
    const z = m.getZoom(), b = m.getBounds(), kotak = [], pilih = [], lebar = i => 40 + Math.min(ukurTeks(String(i.nama)) + 18, 168);
    const tabrak = (p, w) => kotak.some(k => p.x - 19 < k[2] && p.x - 19 + w > k[0] && p.y - 20 < k[3] && p.y + 20 > k[1]);
    /* tanpa angka: semua lembaga selalu pin logo. Pin yang berdekatan (sel 40 px) disebar melingkar bertingkat dalam piksel layar */
    const dalam = PT.items.filter(i => b.contains([i.lon, i.lat])), sel = new Map();
    dalam.forEach(i => { const p = m.project([i.lon, i.lat]), k = Math.floor(p.x / 40) + "," + Math.floor(p.y / 40); (sel.get(k) || sel.set(k, []).get(k)).push(i); });
    sel.forEach(a => { a.sort((x, y) => String(x.key).localeCompare(String(y.key))); a.forEach((i, n) => { if (a.length < 2) { i._off = [0, 0]; return; } let c = 8, g = 1, j = n; while (j >= c) { j -= c; g++; c = 8 * g; } const t = -Math.PI / 2 + 2 * Math.PI * j / Math.min(c, a.length - (n - j)), r = 26 * g; i._off = [Math.round(r * Math.cos(t)), Math.round(r * Math.sin(t))]; }); });
    /* label nama hanya untuk pin yang tidak bertabrakan (atau zoom >= 7); sisanya tampil saat hover/fokus */
    for (const i of dalam.sort((a, c) => c.w - a.w)) { const p0 = m.project([i.lon, i.lat]), p = {x: p0.x + i._off[0], y: p0.y + i._off[1]}, w = lebar(i), t = tabrak(p, w); i._tl = t && z < 7; kotak.push([p.x - 19, p.y - 20, p.x - 19 + (t ? 40 : w), p.y + 20]); pilih.push(i); }
    const ada = new Set(pilih.map(i => i.key));
    for (const [k, mk] of PT.pins) { const it = pilih.find(i => i.key === k); if (!it || mk._tl !== it._tl || mk._off !== String(it._off)) { mk.remove(); PT.pins.delete(k); } }
    for (const i of pilih) if (!PT.pins.has(i.key)) { const it = i._tl ? {...i, label: false} : i, mk = new maplibregl.Marker({element: elPin(it), anchor: "left", offset: [-19 + (i._off?.[0] || 0), i._off?.[1] || 0]}).setLngLat([i.lon, i.lat]).addTo(m); mk._tl = i._tl; mk._off = String(i._off); PT.pins.set(i.key, mk); }
  }
  function segarLayerBtn() { const a = $("akPtLayer"); if (!a) return; const set = (ly, n) => { const b = a.querySelector(`[data-ly="${ly}"]`); if (!b) return; b.hidden = !(n > 0); let sm = b.querySelector("small"); if (!sm) { sm = document.createElement("small"); b.append(sm); } sm.textContent = angka(n); };
    set("strat", STRAT ? Object.values(STRAT).filter(v => v?.bintang).length : 0); set("pusat", PT.pusatArr.length); set("sensor", PT.sensorArr.length); }
  function segarPeta() {   // dipanggil setelah lapisan/kategori/data berubah
    const m = PT.map; if (!m || !PT.siap) return; segarLayerBtn();
    PT.items = itemPeta(); if (PT.fitKat) { PT.fitKat = false; const ks = PT.kat.size ? PT.items : []; if (ks.length) { const lo = ks.map(i => i.lon), la = ks.map(i => i.lat); m.fitBounds([[Math.min(...lo) - .5, Math.min(...la) - .5], [Math.max(...lo) + .5, Math.max(...la) + .5]], {padding: innerWidth > 700 ? {top: 80, bottom: 50, left: Math.round(($("akPita")?.getBoundingClientRect().width || 340) + 36), right: 70} : {top: 70, bottom: 260, left: 40, right: 40}, maxZoom: 9, duration: 400}); } } if (!PT.fitStrat && stratOn()) { const st2 = PT.items.filter(i => i.bintang && i.lon > 94 && i.lon < 142 && i.lat > -12 && i.lat < 7); if (st2.length) { PT.fitStrat = true; const lo = st2.map(i => i.lon), la = st2.map(i => i.lat); m.fitBounds([[Math.min(...lo) - 1, Math.min(...la) - 1], [Math.max(...lo) + 1, Math.max(...la) + 1]], {padding: innerWidth > 700 ? {top: 80, bottom: 50, left: Math.round(($("akPita")?.getBoundingClientRect().width || 340) + 36), right: 70} : {top: 70, bottom: 260, left: 40, right: 40}, animate: false, maxZoom: 6}); } } m.getSource("pts")?.setData(geoPts(PT.items)); m.getSource("sns")?.setData(geoSens());
    for (const mk of PT.pins.values()) mk.remove(); PT.pins.clear(); gambarPin();
    const vis = (id, v) => { if (m.getLayer(id)) m.setLayoutProperty(id, "visibility", v ? "visible" : "none"); };
    vis("pts-dot", PT.mode === "pin"); vis("sns-dot", PT.lapis.sensor); segarSnLeg();
    document.querySelectorAll("#akPtLayer [data-ly]").forEach(b => b.setAttribute("aria-pressed", String(!!PT.lapis[b.dataset.ly])));
  }
  /* kartu tip wilayah peta: judul, angka ukuran terpilih dengan satuan, lalu baris fakta berlabel */
  /* lambang wilayah (lambang_wilayah.json: {prov: {kode: {logo}}, kab: {"kode|Nama Kab": {logo}}}), dimuat malas, opsional */
  const muatLambang = () => Promise.resolve();
  const lambangUrl = (kode, kab) => !kab && /^\d{2}$/.test(String(kode)) ? `/img/provinsi/${kode}.png` : "";   // berkas hilang -> ikon pin (pendengar error di bawah)
  const lambangHtml = (url, px) => url ? `<img class="ak-lw" src="${esc(url)}" alt="" width="${px}" height="${px}" loading="lazy" referrerpolicy="no-referrer" decoding="async">` : `<span class="ak-lw ak-lw0" data-st="width:${px}px;height:${px}px">${ikon(IKON_PIN, "currentColor")}</span>`;
  const turunanLb = x => /^(stasiun|balai|pos |kantor sar|lpp rri|rri |tvri|unit )/i.test(String(x.nama || "")) || /^(bmkg|sar|rri)$/i.test(String(x.sub || ""));
  const tipLogos = a => { const pakai = new Set(), hasil = [], skor = x => (strat("L:" + x.id) ? 1000 : 0) + (terhLb(x.id)[0] || 0) + bobot(x), urut = a.toSorted((p, q) => skor(q) - skor(p)), kat = new Set();
    const ambil = x => { const k = (chainLogo(x)[0] || x.id); if (pakai.has(k) || hasil.length >= 5) return false; pakai.add(k); hasil.push(x); return true; };
    urut.forEach(x => { if (!kat.has(x.kategori) && !turunanLb(x) && ambil(x)) kat.add(x.kategori); }); urut.forEach(x => { if (!turunanLb(x)) ambil(x); }); urut.forEach(x => ambil(x)); return hasil; };
  const tipTerbesar = a => { const pool = a.filter(x => !turunanLb(x)); return (pool.length ? pool : a).toSorted((p, q) => ((strat("L:" + q.id) ? 1000 : 0) + (terhLb(q.id)[0] || 0) + bobot(q)) - ((strat("L:" + p.id) ? 1000 : 0) + (terhLb(p.id)[0] || 0) + bobot(p)))[0]; };
  const tipPeta = (e, html) => { const t = $("akTip"); if (!html) { t.hidden = true; return; } t.innerHTML = html; t.hidden = false; const x = e.originalEvent.clientX, y = e.originalEvent.clientY;
    t.style.left = Math.min(Math.max(8, x + 12), innerWidth - t.offsetWidth - 8) + "px"; t.style.top = Math.max(8, y - t.offsetHeight - 12) + "px"; };
  const sub1 = (L, f) => { const m = new Map(); L.forEach(x => { const k = f(x); if (k == null) return; (m.get(k) || m.set(k, []).get(k)).push(x); }); return m; };
  const adaKontakLb = x => strs(x.telepon).length || strs(x.wa).length || strs(x.email).length;
  /* pil kategori: maks 3 terbesar + "+n" (title berisi rincian sisanya); m = [[kategori, jumlah], ...] terurut */
  const labKat = k => (CHIP_KAT.find(c => c[0] === k) || [])[1] || (KAT[k] || [k])[0];
  /* deret ikon kategori kecil + angka, tanpa bingkai; maks 4 terbesar lalu "+n" (title berisi sisanya) */
  const ikKatP = (m, maks = 4) => `<span class="ak-sdp-k">${m.slice(0, maks).map(([k, n]) => { const kk = KAT[k] || []; return `<span class="ak-sdp-i" title="${esc(labKat(k))}">${ikon(kk[1] || KAT.riset[1], kk[2] || "var(--ink2)")}<b>${angka(n)}</b></span>`; }).join("")}${m.length > maks ? `<span class="ak-sdp-s" title="${esc(m.slice(maks).map(([k, n]) => labKat(k) + " " + angka(n)).join(", "))}">+${angka(m.length - maks)}</span>` : ""}</span>`;
  /* lebar sidebar dan drawer bisa digeser (min 300px, maks 60% layar), tersimpan di localStorage */
  const LEBAR_KEY = {side: "ak-lebar-side", drawer: "ak-lebar-drawer"};
  document.addEventListener("pointerdown", e => { const g = e.target.closest?.("[data-grip]"); if (!g) return; e.preventDefault(); const k = g.dataset.grip, el = k === "side" ? $("akPita") : $("akDrawer"), mulaiX = e.clientX, w0 = el.getBoundingClientRect().width, maks = innerWidth * (k === "drawer" ? .7 : .6), min = k === "drawer" ? 360 : 300;
    g.setPointerCapture?.(e.pointerId); const gerak = ev => { const dx = ev.clientX - mulaiX, w = Math.max(min, Math.min(maks, k === "side" ? w0 + dx : w0 - dx)); el.style.width = w + "px"; };
    const lepas = () => { removeEventListener("pointermove", gerak); removeEventListener("pointerup", lepas); try { localStorage.setItem(LEBAR_KEY[k], String(Math.round(el.getBoundingClientRect().width))); } catch (er) {} PT.map?.resize(); };
    addEventListener("pointermove", gerak); addEventListener("pointerup", lepas); });
  async function geoProvinsi() { if (!PT.geoProv) PT.geoProv = await ambilJson("/geo/provinsi.json"); if (!PT.cent && PT.geoProv?.features) { PT.cent = {}; for (const f of PT.geoProv.features) { const b = bbox(f); PT.cent[String(f.properties.kode)] = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; } } return PT.geoProv; }
  const padAwal = () => innerWidth > 700 ? {top: 104, bottom: 24, left: 492, right: 60} : {top: 110, bottom: Math.round(innerHeight * .46) + 8, left: 10, right: 10};   /* seluruh Indonesia pas di area kanan panel */
  const UKURAN = [["jumlah", "Jumlah lembaga", IK_GEDUNG], ["kontak", "Berkontak", IK_TEL], ["perjuta", "Per juta penduduk", IK_ORANG], ["gap", "Kesenjangan risiko", '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>']];
  function segarUk() { const k = $("akSideUk"); if (!k) return; const dis = v => $("akPtUkuran")?.querySelector(`[data-v="${v}"]`)?.disabled, u = UKURAN.find(x => x[0] === PT.ukuran) || UKURAN[0];
    k.querySelector(".ak-ukb > span").innerHTML = `${ikon(u[2], "currentColor")}<b>${esc(u[1])}</b>`;
    k.querySelector(".ak-ukm").innerHTML = UKURAN.map(([v, l, d]) => `<button type="button" role="option" data-uk="${v}" aria-selected="${v === PT.ukuran}"${dis(v) ? " disabled" : ""}>${ikon(d, "currentColor")}${l}</button>`).join(""); }
  document.addEventListener("click", e => { const k = $("akSideUk"); if (!k) return; const b = e.target.closest(".ak-ukb"), o = e.target.closest("[data-uk]"), m = k.querySelector(".ak-ukm");
    if (o && k.contains(o)) { $("akPtUkuran").querySelector(`[data-v="${o.dataset.uk}"]`)?.click(); m.hidden = true; k.querySelector(".ak-ukb").setAttribute("aria-expanded", "false"); setTimeout(segarUk, 0); return; }
    if (b && k.contains(b)) { m.hidden = !m.hidden; b.setAttribute("aria-expanded", String(!m.hidden)); return; }
    m.hidden = true; });
  /* pemilih lapisan peta: kisi chip multi-pilih (Semua + tiap kategori organisasi + Proyek), titik warna kategori dan hitungan */
  const CHIP_KAT = [["bumn", "BUMN"], ["swasta", "Swasta/IPP"], ["internasional", "Internasional"], ["asosiasi", "Asosiasi"], ["kementerian-lembaga", "Kementerian/Lembaga"], ["pemda", "Pemda"], ["bumd", "BUMD"], ["perguruan-tinggi", "Perguruan tinggi"], ["think-tank", "Think tank"], ["lsm-yayasan", "LSM/Yayasan"], ["koperasi", "Koperasi"], ["ormawa", "Organisasi mahasiswa"], ["donor", "Donor"], ["keuangan", "Keuangan"]];
  const muatMapLib = () => import("/inti/maplibre.js").then(m => m.muatMapLibre());

  /* ---- aset riset (L46), sub-tampilan di tab Pusat studi ---- */
  const AS = {q: "", fs: {jenis: new Set(), prov: new Set(), pemilik: new Set(), sektor: new Set()}, hal: 1}, ASPER = 24; MSG.as = {st: AS.fs, f: ["jenis", "prov", "pemilik", "sektor"], h: () => { AS.hal = 1; }, g: () => gambarAs(false), lab: (f, v) => f === "prov" ? provT(v) : f === "sektor" ? (SEKTOR[v] || [v])[0] : kapital(String(v))};
  let asArr = [], asHasil = [], asSiap = false, astok = 0;
  const kontakIkon = (it) => { const a = it.filter(Boolean); return a.length ? `<div class="ak-qrow ak-kk2">${a.join("")}</div>` : ""; };
  const ikL = (href, d, tt, teks, ext) => `<a class="ak-qk${teks ? " ak-qk-t" : ""}" href="${esc(href)}"${ext ? ` ${LUAR}` : ""} title="${esc(tt)}" aria-label="${esc(tt)}">${ikon(d, "currentColor")}${teks ? `<span>${esc(teks)}</span>` : ""}</a>`;
  const IK_ASET = () => ({drone: IKJENIS.drone, server: IKJENIS.sistem, satelit: IKJENIS.satelit, air: '<path d="M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3z"/>', gelombang: '<path d="M2 12h4l2-6 4 12 3-9 2 3h5"/>', mikroskop: '<path d="M8 3h4v8H8zM10 11v3M6 21h12M9 17a4 4 0 0 0 8-4M7 17h4"/>', tanah: '<path d="M3 8c3-2 6 2 9 0s6-2 9 0M3 13c3-2 6 2 9 0s6-2 9 0M3 18c3-2 6 2 9 0s6-2 9 0"/>'});
  const ikAset = j => { const I = IK_ASET(); j = String(j || "").toLowerCase(); return /drone|uav/.test(j) ? I.drone : /komputer|hpc|server|data/.test(j) ? I.server : /satelit|stasiun bumi|penginderaan/.test(j) ? I.satelit : /air|limnolog|hidro/.test(j) ? I.air : /seismik|gelombang|sensor/.test(j) ? I.gelombang : /tanah|geoteknik/.test(j) ? I.tanah : I.mikroskop; };
  const unitPendek = a => [a.pemilik, String(a.unit || "").split(",")[0].trim()].filter(Boolean).join(", ");
  const kartuAs = a => { const web = urlOk(a.web), em = emailOk(a.kontak?.email) ? a.kontak.email : "", tel = typeof a.kontak?.telepon === "string" ? a.kontak.telepon.trim() : "";
    const lg = lgoIkon(logoPemilik(a.pemilik).concat(logoPemUrl(a.pemilik)), KAT.riset[1], "var(--data2)"), rp = strs(a.sektor);
    return `<article class="ak-psk ak-as" role="button" tabindex="0" data-as="${asArr.indexOf(a)}" aria-label="Buka ${esc(a.nama)}"><div class="ak-as-h">${lg}<div><h4>${esc(a.nama)}</h4><small>${esc(unitPendek(a))}</small></div></div>
      <div class="ak-pil ak-mps">${pilMini(ikAset(a.jenis), kapital(a.jenis || "aset"), "var(--data2)")}${a.kota ? pilMini(IKON_PIN, a.kota) : ""}${a.bisa_disewa === true ? '<span class="ak-izin berlaku">Bisa disewa</span>' : a.bisa_disewa === false ? '<span class="ak-izin contoh">Tidak disewakan</span>' : ""}${rp.slice(0, 2).map(r => pilSektor(r)).join("")}${rp.length > 2 ? `<span class="ak-r ak-r-n">+${rp.length - 2}</span>` : ""}${pilContoh(a)}</div>
      ${a.guna_energi ? `<p class="ak-as-guna">${esc(a.guna_energi)}</p>` : ""}
      ${kontakIkon([tel ? ikL(telHref(tel), IK_TEL, "Telepon " + telF(tel)) : "", em ? ikL("mailto:" + em, IKON_MAIL, "Email " + em) : "", web ? ikL(web, IKON_WEB, "Situs " + web, hostDari2(web), 1) : "", urlOk(a.sumber_url) ? ikL(urlOk(a.sumber_url), IK_LUAR, "Sumber", "", 1) : "", a.diperiksa ? `<span class="ak-info" title="Diperiksa ${esc(tglID(a.diperiksa))}${a.guna_ket ? ". " + esc(a.guna_ket) : ""}" aria-label="Info pemeriksaan">${ikon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', "currentColor")}</span>` : ""])}</article>`; };
  function gambarAs(gulir) {
    asHasil = asArr.filter(a => dalam(AS.fs.jenis, [a.jenis]) && dalam(AS.fs.prov, [String(a.prov)]) && dalam(AS.fs.pemilik, [a.pemilik]) && dalam(AS.fs.sektor, strs(a.sektor)) && (!AS.q || a._cari.includes(AS.q.toLowerCase())));
    const n = asHasil.length, p0 = (AS.hal - 1) * ASPER;
    $("akAsJ").innerHTML = `<b>${angka(n)}</b> aset riset${msAda("as") ? " " + msChips("as") : ""}`; msTandai("as");
    $("akAsL").innerHTML = n ? `<div class="ak-psgrid">${asHasil.slice(p0, p0 + ASPER).map(kartuAs).join("")}</div>` : `<p class="ak-khampa">Tidak ada aset yang cocok.</p>`;
    $("akAsH").innerHTML = navHal(AS.hal, n, ASPER, "aset");
    if (gulir) gulirKe("akAsJ");
  }

  /* ---- tombol dummy (DUMMY.md): dua ikon, Super Admin saja, isi mengikuti tab yang terbuka; data contoh hidup di klien, tanpa tulis ke server ---- */
  /* uji layar (tests/agen/direktori-layar.test.mjs) memakai data contoh yang sama dengan tombol dummy, supaya contoh dan layar tidak menyimpang */
  /* ---- tab Inovasi (L4I, PRD 6.7): ringkasan, saringan, kartu, peta penerapan ---- */
  const STATUS_IN = {"purwarupa": "var(--line-ctl)", "uji lapangan": "var(--meti-oranye)", "terpasang": "var(--ok)", "dikomersialkan": "var(--data5)", "berhenti": "var(--bad)"};
  /* kesiapan dari TKT 1-9: siap dipakai bila tercantum di e-Katalog atau TKT 8-9 */
  const SIAP_IN = {"siap dipakai": "var(--ok)", "diuji di lapangan": "var(--meti-oranye)", "laboratorium": "var(--line-ctl)", "belum dinilai": "var(--line)"};
  const siapIn = x => x.ekatalog_url || x.trl >= 8 ? "siap dipakai" : x.trl >= 5 ? "diuji di lapangan" : x.trl >= 1 ? "laboratorium" : "belum dinilai";
  const TKT_DESK = ["", "Prinsip dasar diamati", "Konsep teknologi dirumuskan", "Bukti konsep di laboratorium", "Komponen divalidasi di laboratorium", "Komponen divalidasi di lingkungan relevan", "Purwarupa diuji di lingkungan relevan", "Purwarupa diuji di lingkungan nyata", "Sistem lengkap teruji dan memenuhi syarat", "Terbukti dipakai berulang atau dijual"];
  const tktHtml = x => { if (!x.trl && !x.trl_kurang) return ""; const s = siapIn(x), w = SIAP_IN[s], bk = dlist(x.trl_bukti), pg = dlist(x.pengguna);
    return `<div class="ak-tktn"><div class="ak-tktn-k"><b>${x.trl ? "TKT " + esc(x.trl) : "Belum dinilai"}</b><em class="ak-izin" data-st="background:${w}">${esc(kapital(s))}</em>${x.trl_dasar === "perkiraan" ? '<em class="ak-izin contoh" title="Dinilai dari bukti publik dengan rubrik TKT, bukan angka resmi pembuat">Perkiraan</em>' : x.trl_dasar === "resmi" ? '<em class="ak-izin berlaku">Resmi</em>' : ""}</div>
      <ol class="ak-tktn-tg" aria-label="Tangga TKT 1 sampai 9">${TKT_DESK.slice(1).map((d, i) => `<li class="${i < (x.trl || 0) ? "isi" : ""}" data-st="--w0:${w}" title="TKT ${i + 1}: ${d}">${i + 1}</li>`).join("")}</ol>
      ${x.trl ? `<p class="ak-ket">${esc(TKT_DESK[x.trl] || "")}.</p>` : ""}
      ${bk.length ? `<ul class="ak-tktn-bk">${bk.map(b => `<li><b>TKT ${esc(b.tingkat)}</b><span>${esc(b.teks)}</span>${cip(b.url)}</li>`).join("")}</ul>` : ""}
      ${x.trl_kurang ? `<p class="ak-lper"><b>Untuk naik satu tingkat:</b> ${esc(x.trl_kurang)}</p>` : ""}
      <p class="ak-lper"><b>E-Katalog:</b> ${urlOk(x.ekatalog_url) ? tautanLuar(urlOk(x.ekatalog_url), "tercantum, buka halaman produk") : "belum ditemukan"}</p>
      ${pg.length ? `<div class="ak-pil"><small class="ak-lper">Pengguna</small>${pg.map(g => urlOk(g.url) ? tautanLuar(urlOk(g.url), esc(g.nama)) : `<span class="ak-prodi">${esc(g.nama)}</span>`).join("")}</div>` : ""}</div>`; };
  const IN = {sektor: "", jenis: "", status: "", prov: "", pembuat: "", q: "", hal: 1}, INPER = 24;
  let inArr = [], inHasil = [], intok = 0, inMap = null;
  const inProv = x => dlist(x.penerapan).map(p => p?.prov).filter(Boolean).map(String);
  const kartuIn = x => { const pb = dlist(x.pembuat), web = urlOk(x.web), sm = dlist(x.sumber).filter(s => s && urlOk(s.url));
    return `<article class="ak-psk" id="in-${esc(x.id)}"><div class="ak-psatas"><h4>${esc(x.nama)}</h4></div>
      <div class="ak-pil">${x.status ? `<span class="ak-izin" data-st="background:${STATUS_IN[x.status] || "var(--ink2)"}">${esc(kapital(x.status))}</span>` : ""}${x.jenis ? `<span class="ak-prodi">${esc(kapital(x.jenis))}</span>` : ""}${x.tahun ? `<span class="ak-prodi">${esc(x.tahun)}</span>` : ""}${strs(x.sektor).map(r => pilSektor(r)).join("")}${pilContoh(x)}</div>
      ${x.ringkasan ? `<p class="ak-rata">${esc(x.ringkasan)}</p>` : ""}
      ${pb.length ? `<div class="ak-pil"><small class="ak-lper">Pembuat</small>${pb.map(b => b.lembaga_id && lbMap.has(b.lembaga_id) ? `<button type="button" class="ak-pk" data-lb="${esc(b.lembaga_id)}">${esc(b.nama)}</button>` : `<span class="ak-prodi">${esc(b.nama)}</span>`).join("")}</div>` : ""}
      ${dlist(x.penerapan).length ? `<div class="ak-pil"><small class="ak-lper">Penerapan</small>${dlist(x.penerapan).map(p => Number.isFinite(p.lat) ? `<a class="ak-pk" href="https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}" ${LUAR} title="${esc(p.keterangan || "Buka di Google Maps")}">${ikon(IKON_PIN, "currentColor")}${esc(p.lokasi || "Lokasi")}${p.tahun ? ", " + esc(p.tahun) : ""}</a>` : `<span class="ak-prodi">${esc(p.lokasi || "")}</span>`).join("")}</div>` : ""}
      ${strs(x.mitra).length ? `<p class="ak-lper">Mitra: ${esc(strs(x.mitra).join(", "))}</p>` : ""}${dlist(x.paten).length ? `<p class="ak-lper">Paten: ${dlist(x.paten).map(t => urlOk(t.sumber_url) ? tautanLuar(urlOk(t.sumber_url), esc(t.nomor)) : esc(t.nomor)).join(", ")}</p>` : ""}
      ${x.klaim ? `<p class="ak-lper"><span class="ak-izin contoh">Klaim pembuat</span> ${esc(x.klaim)}</p>` : ""}
      <div class="ak-lfoot">${web ? `<a class="ak-lnk" href="${esc(web)}" ${LUAR}>${ikon(IKON_WEB, "currentColor")}<em>Situs</em>${esc(urlHost(web))}</a>` : ""}${sm.map(s => lSum(urlOk(s.url), x.diperiksa)).join("")}<button type="button" class="ak-pk" data-brt="inovasi:${esc(x.id)}">Berita terkait</button>${lbPeriksa(x)}</div></article>`; };
  /* lembar inovasi: kepala navy (foto/ikon, pil, angka kunci), kartu Tentang, Fakta, Dokumentasi, Dipakai di, Berita, Sumber */
  const lbDariNama = n => { const k = nrm(n); return k ? lbArr.find(y => namaLb(y).includes(k)) || null : null; };
  const pilLbKlik = (id, nama) => { const l = (id && lbMap.get(id)) || lbDariNama(nama); return l ? `<button type="button" class="ak-mp ak-mp-l ak-pk" data-lb="${esc(l.id)}">${lgoIkon(chainLogo(l), IK_GEDUNG, "var(--ink2)", 1)}${esc(potong(nama, 60))}</button>` : `<span class="ak-mp ak-mp-l">${lgoIkon(logoOrg(nama, null), IK_GEDUNG, "var(--ink2)", 1)}${esc(potong(nama, 60))}</span>`; };
  const fkIn = (l, v) => v ? `<div class="ak-in-f"><span class="ak-mlabel">${l}</span><div>${v}</div></div>` : "";
  let lbCoba = false;
  const lbDulu = (x, f) => { if (lbArr.length || lbCoba) return false; lbCoba = true; ambilData("lembaga").then(l => { if (l && !lbArr.length) indeksLb(l); f(x); }); return true; };
  document.addEventListener("click", e => { if (e.target.closest("[data-inclear]")) { IN.sektor = ""; IN.hal = 1; nanti(() => gambarIn(false)); } });
  /* L10: saringan multi-pilih untuk batang ringkasan, dropdown, dan pil aktif; satu himpunan per bidang, tanpa gulir otomatis.
     MSG[tab] = {st: objek berisi Set per bidang, f: bidang, h: reset halaman, g: gambar ulang, lab: (bidang, nilai) => teks} */
  function msTandai(tab) { const m = MSG[tab]; if (!m) return; document.querySelectorAll(`[data-bar^="${tab}|"]`).forEach(el => { const [, f, ...v] = el.dataset.bar.split("|"); if (!m.f.includes(f)) return; const on = m.st[f].has(v.join("|")); el.setAttribute("aria-pressed", String(on)); el.classList.toggle("ak-bsel", on); el.classList.toggle("ak-bredup", !on && m.st[f].size > 0); }); m.lbl?.forEach(l => l()); }
  function msUbah(tab, f, v) { const m = MSG[tab]; m.st[f] = togglePilihan(m.st[f], v); m.h(); msTandai(tab); nanti(m.g); }
  const msAda = tab => MSG[tab].f.some(f => MSG[tab].st[f].size);
  const msChips = tab => { const m = MSG[tab]; return m.f.flatMap(f => [...m.st[f]].map(v => `<button type="button" class="ak-mp ak-mp-x" data-msx="${esc(tab + "|" + f + "|" + v)}" title="Hapus saringan">${esc(m.lab(f, v))} &times;</button>`)).join("") + (msAda(tab) ? `<button type="button" class="ak-mp ak-mp-b ak-mp-sem" data-msx="${tab}|*">Hapus semua</button>` : ""); };
  /* dropdown multi: pil "Semua" mengosongkan, tiap butir menyalakan/mematikan */
  const msPilih = (id, tab, f, o) => { const l = pasangPilih(id, Object.assign({multi: true, nilai: () => MSG[tab].st[f], pilih: v => msUbah(tab, f, v)}, o)); (MSG[tab].lbl ||= []).push(l); return l; };
  document.addEventListener("click", e => { const x = e.target.closest("[data-msx]"); if (!x) return; const [tab, f, ...v] = x.dataset.msx.split("|"), m = MSG[tab]; if (!m) return;
    if (f === "*") m.f.forEach(k => m.st[k] = new Set()); else m.st[f] = togglePilihan(m.st[f], v.join("|")); m.h(); msTandai(tab); nanti(m.g); });
  function gambarIn(gulir) {
    inHasil = inArr.filter(x => cocokSektor(IN.fs.sektor, strs(x.sektor)) && dalam(IN.fs.jenis, [x.jenis]) && dalam(IN.fs.status, [x.status]) && dalam(IN.fs.prov, inProv(x)) && dalam(IN.fs.pembuat, dlist(x.pembuat).map(b => b.jenis)) && dalam(IN.fs.siap, [siapIn(x)]) && (!IN.q || x._cari.includes(IN.q.toLowerCase())));
    const n = inHasil.length, a = (IN.hal - 1) * INPER;
    const pilIn = msChips("in");
    $("akInJ").innerHTML = `<b>${angka(n)}</b> inovasi energi terbarukan${pilIn ? ` ${pilIn}` : ""}`; msTandai("in");
    $("akInL").innerHTML = n ? `<div class="ak-daftar ak-prodgrid">${inHasil.slice(a, a + INPER).map(kartuInP).join("")}</div>` : hampa("inovasi");
    $("akInH").innerHTML = navHal(IN.hal, n, INPER, "inovasi");
    petaIn(); if (gulir) gulirKe("akInJ");
  }
  function petaIn() {
    if (!inMap?.siap) return; const f = inHasil.flatMap(x => dlist(x.penerapan).filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon)).map(p => ({type: "Feature", properties: {id: x.id, nama: x.nama, lokasi: p.lokasi || "", status: x.status || "", warna: STATUS_IN[x.status] || "var(--ink2)"}, geometry: {type: "Point", coordinates: [p.lon, p.lat]}})));
    inMap.m.getSource("inv").setData({type: "FeatureCollection", features: f});
  }

  /* ---- tab Sistem data (L4D, PRD 6.8): sistem dan sumber data lembaga lain, mana yang bisa diambil ---- */
  const AKSES = {"terbuka": ["Terbuka tanpa login", "var(--ok)"], "api-terbuka": ["API terbuka", "var(--data5)"], "api-kunci": ["API berkunci gratis", "var(--data5)"], "login": ["Perlu login", "var(--meti-oranye)"], "permohonan": ["Permohonan resmi", "var(--line-ctl)"], "tertutup": ["Tertutup", "var(--bad)"]};
  let sdArr = [], sdHasil = [], sdtok = 0;
  /* lembar sistem data: kepala navy (logo pemilik, nama, pil, tombol ikon) lalu kartu Tentang, Fakta, Pemilik, Sumber; Terhubung menyusul */
  /* ---- komponen bersama tab Sistem data dan Pendanaan: logo (asli, atau monogram berwarna), info, kisi, lembar ---- */
  let pLP = null; const pastiLogoPem = () => pLP ||= ambilData("logo_pemilik").then(d => { if (d && typeof d === "object" && !Array.isArray(d)) LOGO_PEM = d; });
  const iniNama = n => String(n || "?").replace(/\([^)]*\)/g, "").split(/\s+/).filter(w => /^\p{L}/u.test(w) && !/^(dan|of|the|and|di|untuk)$/i.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
  const lgoPem = (nama, id, kecil, kelas) => { const a = logoOrg(nama, id).filter(u => urlOk(u));
    return `<span class="ak-lgo${kecil ? " kecil" : ""} ak-lgo-d${kelas ? " " + kelas : ""}" data-st="--w0:${esc(warnaNama(nama))}"><b class="ak-ini">${esc(iniNama(nama))}</b>${a.length ? `<img src="${esc(urlOk(a[0]))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-next="${esc(a.slice(1).join("|"))}" width="40" height="40" decoding="async">` : ""}</span>`; };
  const IK_INFO = '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', IK_PERISAI = '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', IK_TARGET = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', IK_BANK = '<path d="M3 10h18M5 10V7l7-4 7 4v3M6 10v8M10 10v8M14 10v8M18 10v8M3 21h18"/>';
  const infoIkon = teks => `<span class="ak-info" tabindex="0" role="note" title="${esc(teks)}" aria-label="${esc(teks)}">${ikon(IK_INFO, "currentColor")}</span>`;
  const tmbl = (ik, lab, attr, utama, tag) => `<${tag || "a"} class="ak-rbtn ${utama ? "ak-rbtn-utama" : "ak-rbtn-b"} ak-rbtn-i" ${attr}>${ikon(ik, "currentColor")}${esc(lab)}</${tag || "a"}>`;
  const salinBtn = u => tmbl(IK_SALIN, "Salin tautan", `data-salin="${esc(u)}"`, false, "button").replace("<button", '<button type="button"');
  const kartuFakta = fk => fk.length ? `<div class="ak-fkart">${fk.map(([k, ik, v]) => `<div><span class="ak-fk-i">${ikon(ik, "var(--brand)")}</span><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join("")}</div>` : "";
  const daftarPoin = a => a.length ? `<ul class="ak-poin">${a.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
  const sumberIkon = urls => { const a = sumberRapi(urls); return a ? `<div class="ak-lsum">${infoIkon("Sumber isi lembar ini")}${a}</div>` : ""; };
  function lembarKaya(o) {
    const kep = `<div class="ak-dkepala"><div class="ak-dk-atas">${o.logo}<div class="ak-nama"><h2 id="akSJudul">${esc(o.nama)}</h2>${o.sub ? `<p>${esc(o.sub)}</p>` : ""}${o.oleh ? `<p class="ak-dk-oleh">${o.oleh}</p>` : ""}</div></div>
      <div class="ak-pil">${o.pil}${o.info ? infoIkon(o.info) : ""}</div><div class="ak-pil ak-dk-aksi">${o.tombol}</div></div>`;
    bukaSheet("detail", kep, () => `<div class="ak-lk2"><div class="ak-lk-k">${o.kiri}</div><div class="ak-lk-r">${o.kanan}</div></div>${o.bawah || ""}`);
  }
  /* peringkat: nomor bulat, logo, nama satu baris (elipsis + tooltip), angka tebal dan pil persen; tanpa batang */
  function peringkat(rows, o) {
    barTabAktif = o.tab; const tot = o.tot || rows.reduce((a, r) => a + r[1], 0);
    return `<ol class="ak-rk">${rows.map(([k, c], i) => `<li role="button" tabindex="0" data-bar="${esc(o.tab + "|" + o.field + "|" + k)}" title="${esc(k)}"><span class="ak-rk-n">${i + 1}</span>${lgoPem(k, null, true)}<span class="ak-rk-nm">${esc(k)}</span><b>${angka(c)}</b><span class="ak-rk-p">${persenTxt(c, tot)}</span></li>`).join("")}</ol>`; }

  /* ---- pilih sektor global (berlaku di semua tab) ---- */
  const SIL = '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>';
  const GL = {r: "", set: new Set()}, glList = () => [...GL.set], cocokGL = arr => cocokSektor(GL.set, arr), namaGL = () => [...GL.set].map(k => namaSektor(k)).join(", "), GLR = () => glList()[0] || "";   /* GL.r = teks gabungan untuk cek aktif */ let pkSub = "tokoh", TKKEL = "profesional";
  const GLB = [["", "Semua sektor"], ...SEKTOR_GRUP.flatMap(g => g[1].map(k => [k, SEKTOR[k][0]]))];
  const BIDANG_PK = [];   // bidang keahlian lintas sektor belum didefinisikan di ALG: dropdown disembunyikan
  /* bilah sektor di atas = satu-satunya saringan sektor; angkanya mengikuti tab aktif */
  let sbMemo = {k: "", c: {}, tot: null}, saringKotor = false;
  function segarSektor() {
    const v = tampilSkrg; let c = {}, tot = null, a = null;
    if (v === "pakar") a = pkSub === "tokoh" || pkSub === "diaspora" ? tkView.filter(x => !TKKEL || x.jenis === TKKEL) : semua.filter(o => st.sumber === "s" ? o[13] === "s" : !asing(o) && (st.sumber === "" || o[13] !== "x"));
    else a = {lembaga: lbArr, proyek: prArr, inovasi: inArr, sistem_data: sdArr, pustaka: bkArr.concat(puArr), berita: brArr, pendanaan: pdArr}[v];
    const kk = [v, pkSub, st.sumber, a?.length || 0].join("|");
    if (sbMemo.k === kk) { c = sbMemo.c; tot = sbMemo.tot; } else { if (a && a.length) { tot = a.length; a.forEach(x => (Array.isArray(x) ? x[3] : strs(x.sektor)).forEach(r => { c[r] = (c[r] || 0) + 1; })); } sbMemo = {k: kk, c, tot}; }
    const chip = ([k, l]) => { const ic = SEKTOR[k], n = k ? (tot == null ? null : c[k] || 0) : tot;
      return `<button type="button" data-r="${esc(k)}" aria-pressed="${k === "" ? !GL.set.size : GL.set.has(k)}"${n === 0 ? " data-nol" : ""}${` title="${esc(l)}${n != null ? ": " + angka(n) : ""}"`}>${ic ? ikon(ic[1], ic[2]) : ikon(IK_SEMUA, "currentColor")}<span class="ak-sl">${esc(l)}</span>${n != null ? `<span class="ak-sn">${angka(n)}</span>` : ""}</button>`; };
    $("akSektor").innerHTML = SEKTOR_GRUP.map(([jd, ks], i) => `<div class="ak-sg"><span class="ak-sg-h">${ikon(i === 0 ? '<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>' : '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8 7l3 9M16 7l-3 9M8.5 6h7"/>', "currentColor")}<span>${esc(jd)}</span><em>${ks.length}</em></span><div class="ak-sg-b">${(i === 0 ? chip(GLB[0]) : "") + ks.map(k => chip([k, SEKTOR[k][0]])).join("")}</div></div>`).join("");
  }
  const namaSektor = r => (GLB.find(x => x[0] === r) || [r, (SEKTOR[r] || [kapital(r)])[0]])[1];
  /* multi-pilih: GL.set = himpunan sektor terpilih (OR). Chrome (aria-pressed) diset seketika oleh pemanggil, saring lewat nanti. */
  function setSektorSet(arr) {
    GL.set = new Set(arr); GL.r = tulisSektor(GL.set); st.sektor = new Set(glList()); K.hal = 1;
    document.querySelectorAll("#akSektor button[data-r]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.r === "" ? !GL.set.size : GL.set.has(b.dataset.r))));
    for (const v of ["lembaga", "pendanaan", "sistem_data", "pustaka", "berita", "tokoh"]) delete sudah[v];
    try { const u = new URL(location.href); GL.set.size ? u.searchParams.set("sektor", GL.r) : u.searchParams.delete("sektor"); history.replaceState(null, "", u); } catch (e) {}
    if (tampilSkrg === "pakar") saring(); else saringKotor = true; if (MUAT[tampilSkrg]) nanti(() => bukaView(tampilSkrg === "pakar" ? "tokoh" : tampilSkrg));
    nanti(segarSektor);
  }
  const setSektor = r => setSektorSet(r ? [r] : []);

  /* ---- tokoh publik (segmen di tab Pakar) ---- */
  const TK = {q: "", fs: {jenis: new Set(), prov: new Set()}, hal: 1}, TKPER = 18;
  let tkArr = [], tkView = [], tkHasil = [], tktok = 0, tkMode = "";
  /* tokoh tanpa foto: pakai foto pakar bernama sama persis (tanpa gelar/diakritik) bila unik; dipetakan sekali */
  const PERAN_KB = {"pengambil kebijakan": "var(--data1)", "pemimpin respons": "var(--bad)", "pelaksana teknis": "var(--data5)", "komunikator": "var(--meti-oranye)", "donatur": "var(--meti-oranye)", "penggerak relawan": "var(--ok)", "peneliti/ahli": "var(--line-ctl)", "pemuka masyarakat": "var(--warn)"};
  const pilPeranKb = t => { const k = String(t || "").toLowerCase(); return k ? `<span class="ak-izin" data-st="background:${PERAN_KB[k] || "var(--ink2)"}">${esc(kapital(k))}</span>` : ""; };
  const namaInti = n => nrm(String(n || "").replace(/,.*$/, " ").replace(/\b(prof|dr|drs|dra|ir|h|hj|dipl|ing|m\.?sc|ph\.?d|s\.?t|m\.?t|s\.?si|m\.?si|s\.?e|m\.?e|m\.?a|b\.?sc)\b\.?/gi, " "));
  let PK_NAMA = null; const pakarSama = x => { if (x.pakar_id && peta.has(x.pakar_id)) return peta.get(x.pakar_id); if (!PK_NAMA) { PK_NAMA = new Map(); semua.forEach(o => { const k = namaInti(o[1]); if (k) PK_NAMA.set(k, PK_NAMA.has(k) ? null : o); }); } return PK_NAMA.get(namaInti(x.nama)) || null; };
  const fotoTk = (x, besar) => { const pk = !urlOk(x.foto_url) && pakarSama(x), u = urlOk(x.foto_url) || (pk && pk[9]), ci = ciNama(x.nama); return u ? `<img class="ak-foto${besar ? " besar" : ""}" src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-inisial="${esc(inisial(x.nama))}" data-ci="${ci}" width="48" height="48" decoding="async">` : `<span class="ak-foto ak-ini ak-ci${ci}${besar ? " besar" : ""}" aria-hidden="true">${esc(inisial(x.nama))}</span>`; };
  const chipWil = w => w?.label ? `<span class="ak-wil" title="${esc(w.lengkap || w.label)}">${ikon(w.lingkup === "nasional" ? IKON_WEB : IKON_PIN, "currentColor")}${esc(w.label)}</span>` : "";
  const afilAttr = e => e.id ? `data-lb="${esc(e.id)}"` : `data-fq="${esc(e.nama)}"`;
  /* pil "METI Sumut": lambang provinsi + teks, bertaut ke /meti-wilayah/<kode>; kode kosong = METI Wilayah pusat (tanpa lambang) */
  const pilWilayah = x => { const w = x.meti_wilayah; if (!w?.label) return ""; const k = JM.PROV?.[w.kode] ? w.kode : "";
    return `<a class="ak-mw" href="/meti-wilayah${k ? "/" + k : ""}" title="${esc(w.label)}">${k ? `<img src="/img/provinsi/${k}.png" width="14" height="14" alt="" loading="lazy" decoding="async">` : ""}<span>${esc(w.label)}</span></a>`; };
  const afilHtml = x => { const a = x.afil; if (!a) { const w = pilWilayah(x); return w ? `<span class="ak-af">${w}</span>` : ""; } const lg = e => lgoIkon(chainLogo({id: e.id, nama: e.nama}), IK_GEDUNG, "var(--data1)", 1), u = a.utama, jab = u ? u.jab : "";
    return `<span class="ak-af">${u ? `<button type="button" class="ak-af-u" ${afilAttr(u)} title="${esc(u.nama)}">${lg(u)}<span>${esc(u.nama)}</span></button>` : ""}${jab ? `<span class="ak-af-j">${esc(jab)}</span>` : ""}${a.mj && x.meti ? `<span class="ak-af-m">${esc(a.mj)}</span>` : ""}${pilWilayah(x)}`
      + (a.lain.length ? `<span class="ak-af-l" aria-label="${esc(t("dir.af.lain"))}">${a.lain.slice(0, 3).map(e => `<button type="button" class="ak-af-b" ${afilAttr(e)} title="${esc(e.nama + (e.jab ? ", " + e.jab : "") + (e.kini ? "" : " (" + t("dir.af.dulu") + ")"))}" aria-label="${esc(e.nama)}">${lg(e)}</button>`).join("")}${a.lain.length > 3 ? `<span class="ak-r ak-r-n" title="${esc(a.lain.slice(3).map(e => e.nama).join(", "))}">+${angka(a.lain.length - 3)}</span>` : ""}</span>` : "") + `</span>`; };
  const kartuTk = (x, i) => kartuPola({afil: afilHtml(x), meti: x.meti || "", gelar: x.gelar_awal || "", attr: `data-tk="${i}"`, sosok: `<span class="ak-sosok">${fotoTk(x)}</span>`, nama: x.nama, status: x.kelompok_label ? (TKKEL ? null : ["kel", x.kelompok_label]) : (x.jenis && x.jenis !== TKKEL ? ["sinta", kapital(x.jenis)] : null), wil: chipWil(x.wilayah), navy: x.lembaga || x.institusi, navyLb: x.lembaga_id || ((x.lembaga || x.institusi) && lbArr.find(y => namaLb(y).includes(nrm(x.lembaga || x.institusi)))?.id) || "", biru: seragamJab(x.peran), sektor: x.sektor, ket2: (x.negara ? `<span class="ak-lencana"><em class="ak-l-diaspora">${esc(NEGARA_NAMA[x.negara] || x.negara)}</em></span>` : "") + (pakarSama(x) ? '<span class="ak-lencana"><em class="ak-l-sinta">Juga pakar</em></span>' : "") + ((x.peran_energi || x.alasan) ? `<span class="ak-tk-ket">${x.peran_energi ? `<b>${esc(kapital(x.peran_energi))}</b> ` : ""}${esc(bersihWiki(x.alasan || ""))}</span>` : ""),
    metrik: []});   // pemilik: kartu tokoh tanpa angka kiprah/medsos
  /* PENDIDIKAN (baru, bukan dari asal): linimasa gelar, bidang, institusi (tertaut ke profil lembaga bila ada), tahun, sumber */
  const srcIkon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  const kanalTk = () => "";   // kanal donasi asal dibuang (bukan domain METI)
  function gambarTk(gulir) {
    segarMeti("akTkM", tkView.filter(x => !TKKEL || x.jenis === TKKEL));
    tkHasil = tkView.filter(x => (!TKKEL || x.jenis === TKKEL) && cocokMeti(TK.meti, x) && (!GL.set.size || cocokGL(strs(x.sektor))) && dalam(TK.fs.jenis, [x.jenis]) && dalam(TK.fs.prov, [String(x.prov)]) && (!TK.q || x._cari.includes(TK.q.toLowerCase())));
    const n = tkHasil.length, a = (TK.hal - 1) * TKPER;
    $("akTkJ").innerHTML = `<b>${angka(n)}</b> ${esc(KEL_LABEL[TKKEL] || "orang")}${msAda("tk") ? " " + msChips("tk") : ""}`; msTandai("tk");
    $("akTkL").innerHTML = n ? `<div class="ak-daftar">${tkHasil.slice(a, a + TKPER).map((x, j) => kartuTk(x, a + j)).join("")}</div>` : hampa("tokoh");
    $("akTkH").innerHTML = navHal(TK.hal, n, TKPER, "tokoh");
    if (gulir) gulirKe("akTkJ");
  }
  function bangunTokoh(p, d, dia) {
    const arr = dlist(Array.isArray(d) ? d : d?.tokoh).filter(x => x && x.id && x.nama).map(x => Object.assign(x, {_cari: [x.nama, x.peran, x.lembaga, x.institusi, x.negara, ...dlist(x.afiliasi).map(a => a.nama_lembaga)].filter(Boolean).join(" ").toLowerCase()}));
    /* urutan: sesuai urutan data */
    const UTAMA_TK = [], AKHIR_TK = [];
    const bobotTk = x => { const u = UTAMA_TK.indexOf(x.id); if (u >= 0) return u; const z = AKHIR_TK.indexOf(x.id); if (z >= 0) return 100 + z; const pr = String(x.peran || ""), aktif = labelPeran(pr) !== "Pernah menjabat"; return aktif ? 10 : 20; };
    arr.sort((a, b) => bobotTk(a) - bobotTk(b));
    if (!dia) tkArr = arr; tkView = arr; tkMode = dia ? "diaspora" : "tokoh";
    Object.assign(TK, {q: "", meti: "", fs: {jenis: new Set(), prov: new Set()}, hal: 1}); MSG.tk = {st: TK.fs, f: ["jenis", "prov"], h: () => { TK.hal = 1; }, g: () => gambarTk(false), lab: (f, v) => f === "prov" ? (v === "nasional" ? "Nasional" : provT(v)) : kapital(String(v))};
    const hit = f => { const n = {}; tkView.forEach(x => { const k = f(x); if (k) n[k] = (n[k] || 0) + 1; }); return n; }, nJ = hit(x => x.jenis), nP = hit(x => x.prov == null ? "" : String(x.prov));
    p.innerHTML = `<div class="ak-saring"><div class="ak-alat">${cariKotak("akTkQ", "Cari nama, peran, atau lembaga")}</div>${segMeti("akTkM", tkView.filter(x => !TKKEL || x.jenis === TKKEL), TK.meti)}<div class="ak-baris">${htmlPilih("akTkJn", IKL.jenis, "Cari jenis tokoh")}${htmlPilih("akTkP", IKON_PIN, "Cari wilayah")}</div></div>
      <div class="ak-hasil"><h2 class="ak-judulv" id="akTkJ"></h2><div id="akTkL"></div><nav id="akTkH" class="ak-hal" aria-label="Halaman daftar tokoh" aria-live="polite"></nav></div>`;
    const jalan = () => { const t = ++tktok; nanti(() => { if (t === tktok) gambarTk(false); }); }, ubah = (k, v) => { TK[k] = v; TK.hal = 1; jalan(); };
    /* ikon per jenis tokoh: [path svg, warna] */
    const IK_TKJ = {pejabat: ['<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>', "var(--data1)"], "mantan pejabat": ['<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', "var(--ink2)"], "figur publik peduli": ['<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', "var(--bad)"], "peneliti non-kampus": ['<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>', "var(--line-ctl)"], "tokoh agama": ['<path d="M12 3v4M10 5h4M6 21V11l6-4 6 4v10M10 21v-4h4v4"/>', "var(--ok)"], "komunikator publik": ['<path d="M3 11v2h3l5 4V7L6 11H3zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>', "var(--data5)"], "filantropis/donatur": ['<path d="M12 2v20M17 6H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6"/>', "var(--meti-oranye)"], praktisi: ['<path d="m14 7 3-3 3 3-3 3M17 4l-9 9-3 1 1-3 9-9M4 20h16"/>', "var(--data5)"]};
    msPilih("akTkJn", "tk", "jenis", {ik: v => IK_TKJ[String(v).toLowerCase()] || null, semua: "Semua jenis", opsi: () => Object.entries(nJ).sort((a, b) => b[1] - a[1]).map(([v, c]) => [v, kapital(v), c])});
    msPilih("akTkP", "tk", "prov", {semua: "Wilayah: Semua", opsi: () => Object.entries(nP).filter(([v]) => v).sort((a, b) => (b[0] === "nasional") - (a[0] === "nasional") || b[1] - a[1]).map(([v, c]) => [v, v === "nasional" ? "Nasional" : provT(v), c])});
    $("akTkM").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b) return; TK.meti = b.dataset.v; setSeg("akTkM", TK.meti); TK.hal = 1; jalan(); });
    let tt = 0; $("akTkQ").addEventListener("input", e => { clearTimeout(tt); tt = setTimeout(() => ubah("q", e.target.value.trim()), 250); });
    pasangHal("akTkH", h => { TK.hal = h; gambarTk(true); });
    const buka1 = e => { if (e.target.closest("a.ak-mw")) return; const c = e.target.closest("[data-tk]"); if (c && tkHasil[+c.dataset.tk]) sheetTk(tkHasil[+c.dataset.tk]); };
    $("akTkL").addEventListener("click", buka1); $("akTkL").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-tk]")) { e.preventDefault(); buka1(e); } });
    gambarTk(false);
  }
  const NEGARA_NAMA = {ES: "Spanyol", RU: "Rusia", HU: "Hungaria", TW: "Taiwan", KR: "Korea Selatan", TH: "Thailand", SA: "Arab Saudi", CN: "Tiongkok", AE: "Uni Emirat Arab", HK: "Hong Kong", SD: "Sudan", PH: "Filipina", DZ: "Aljazair", TR: "Turki", BN: "Brunei", AT: "Austria", BE: "Belgia", CH: "Swiss", SE: "Swedia", NO: "Norwegia", DK: "Denmark", FI: "Finlandia", IT: "Italia", PL: "Polandia", CZ: "Ceko", IE: "Irlandia", PT: "Portugal", IN: "India", PK: "Pakistan", BD: "Bangladesh", VN: "Vietnam", AU: "Australia", US: "Amerika Serikat", GB: "Inggris", NL: "Belanda", DE: "Jerman", JP: "Jepang", SG: "Singapura", MY: "Malaysia", CA: "Kanada", FR: "Prancis", NZ: "Selandia Baru", KR: "Korea Selatan", CH: "Swiss", SE: "Swedia", NO: "Norwegia", BE: "Belgia", IT: "Italia", AT: "Austria", DK: "Denmark", FI: "Finlandia", AE: "Uni Emirat Arab", SA: "Arab Saudi", CN: "Tiongkok", HK: "Hong Kong", TW: "Taiwan", TH: "Thailand", IN: "India"};
  /* diaspora masuk daftar akademisi: dimuat malas sekali; yang openalex id-nya sudah ada hanya diberi tanda, yang belum ditambahkan sebagai baris pakar */
  const DIA = new Map(); let diaMuat = false;
  function muatDiaspora() { if (diaMuat) return; diaMuat = true; ambilData("diaspora").then(d => { const a = dlist(Array.isArray(d) ? d : d?.diaspora); if (!a.length) return;
    a.forEach(x => { const id = String(x.openalex_id || "").replace(/^https?:\/\/openalex\.org\//, ""), o = id && peta.get(id); if (o) { o[15] = "diaspora"; if (!o[9] && urlOk(x.foto_url)) o[9] = urlOk(x.foto_url); DIA.set(o[0], x.negara || ""); return; }
      const nid = id || "dia-" + x.id, r = [nid, x.nama, x.institusi || x.lembaga || "", strs(x.sektor), null, dlist(x.karya_indonesia).length || null, null, x.orcid || "", [], urlOk(x.foto_url) || null, null, "", "", "x", null, "diaspora"]; r._cari = [x.nama, x.institusi, x.negara].filter(Boolean).join(" ").toLowerCase(); semua.push(r); peta.set(nid, r); DIA.set(nid, x.negara || ""); });
    nanti(() => { saring(); segarSektor(); }); }); }
  function pasangPkSeg(v) {
    if (pkSub === "diaspora") { pkSub = "akademisi"; st.sumber = "d"; setSeg("akS", "d"); }
    const ada = v === "pakar"; $("akPkSeg").hidden = !ada; const tok = ada && pkSub === "tokoh";
    $("akIsi").hidden = !ada || tok; $("akv-tokoh").hidden = !tok;
    if (tok && tkMode !== "tokoh") { delete sudah.tokoh; bukaView("tokoh"); }
    setSeg("akPkSeg", TKKEL); letakSektor();
  }
  const KEL_LABEL = {profesional: "profesional", praktisi: "praktisi", akademisi: "akademisi dan pakar", "tokoh-publik": "tokoh publik", "aktivis-tokoh-daerah": "aktivis dan tokoh daerah"};
  function pilihKelompok(v) { TKKEL = v; pkSub = v === "akademisi" && semua.length ? "akademisi" : "tokoh"; TK.hal = 1; if ($("akTkL")) gambarTk(false); setSeg("akPkSeg", v); pasangPkSeg("pakar"); }
  let puArr = [], puHasil = [], putok = 0;
  const wilDok = d => dlist(d.wilayah).filter(w => w && w.prov);

  /* ---- tab Wilayah (F-W2, bagian F0): hitungan pakar dan lembaga per provinsi dari data direktori; potensi, kapasitas, dan skor menyusul di F2 (JM-F06) ---- */
  const WL = {kode: ""};
  const BR = {fs: {kat: new Set(), jenis: new Set(), media: new Set()}, ent: "", dari: "", sampai: "", q: "", hal: 1}, BRPER = 15;
  let brArr = [], brHasil = [], brtok = 0;
  /* bagian BERITA TERKAIT di profil: maks 5, "lihat semua" membuka tab Berita tersaring ke entitas itu */
  let BFOTO = null; const muatBFoto = () => { if (BFOTO) return; BFOTO = {}; ambilData("berita_foto").then(d => { if (d && typeof d === "object" && !Array.isArray(d)) BFOTO = d; }); };
  const brtBaris = b => { const f = urlOk(BFOTO?.[b.id]?.foto_url), u = urlOk(b.url), th = f ? `<img src="${esc(f)}" alt="" loading="lazy" referrerpolicy="no-referrer" width="40" height="40" decoding="async">` : ikon(IK_KORAN, "currentColor");
    return `<li class="ak-brt-r"><${u ? `a href="${esc(u)}" ${LUAR}` : "span"} class="ak-brt-t${f ? "" : " kosong"}">${th}</${u ? "a" : "span"}><div><${u ? `a href="${esc(u)}" ${LUAR}` : "b"} class="ak-brt-j">${esc(b.judul)}</${u ? "a" : "b"}><small>${esc([b.media, tglID(b.tanggal)].filter(Boolean).join(", "))}</small></div></li>`; };
  const brtHtml = (jenis, id, d) => { const a = dlist(Array.isArray(d) ? d : d?.berita).filter(b => dlist(b?.entitas).some(e => e.jenis === jenis && e.id === id)).sort((x, y) => String(y.tanggal).localeCompare(String(x.tanggal)));
    return a.length ? bagS(`Berita terkait<small> ${angka(a.length)}</small>`, `<ul class="ak-brt">${a.slice(0, 5).map(brtBaris).join("")}</ul>${a.length > 5 ? `<button type="button" class="ak-rbtn ak-rbtn-b ak-kecilb" data-brt="${esc(jenis + ":" + id)}">${ikon(IK_KORAN, "currentColor")}Lihat semua ${angka(a.length)} berita</button>` : ""}`) : ""; };
  const lihatBerita = ent => { BR.ent = ent; BR.hal = 1; delete sudah.berita; tutupSheet(); tutupDrawerAman(); tutup(); tampil("berita"); };
  /* ikon medsos: glyph garis sederhana, bukan logo merek */
  const IKM = {instagram: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.8 7.2h.01"/>', tiktok: '<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.3 2 3.8 4.5 4"/>', facebook: '<path d="M14 21v-8h3l.5-3.5H14V7.5c0-1 .5-1.8 2-1.8h1.6V3c-.6 0-1.7-.2-2.9-.2C12 2.8 10.4 4.4 10.4 7v2.5H7.5V13h2.9v8z"/>',
    x: '<path d="M5 4l14 16M19 4 5 20"/>', youtube: '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>', linkedin: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 11v5M8 8h.01M12 16v-5M12 13c0-1.5 1-2 2-2s2 .6 2 2v3"/>'};
  const medsosPasang = x => { const h = sosMs(x); return h ? `<div class="ak-sosrow">${h}</div>` : ""; };

  /* ---- pendanaan (L4F, PRD 6.14): skema yang bisa dilamar dan proyek yang sudah mengalir ---- */
  /* ikon per jenis dana, warnanya sama dengan grafik */
  const IK_DANA = {"pinjaman": '<path d="M3 10h18M5 10V7l7-4 7 4v3M6 10v8M10 10v8M14 10v8M18 10v8M3 21h18"/>', "hibah G2G": '<path d="M4 21V4M4 4h11l-2 4 2 4H4"/>', "hibah multilateral": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', "dana iklim": '<path d="M7 17a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4 4 0 0 1-1 8z"/><path d="M9 20l1-2M13 20l1-2"/>', "dana riset": '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7 15h10"/>', "instrumen domestik": '<path d="M4 21V9l8-6 8 6v12z"/><path d="M9 21v-6h6v6"/>', "asuransi risiko": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>', "hibah": '<path d="M12 21s-8-4.4-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.6-8 11-8 11z"/>', "pinjaman lunak": '<path d="M12 3v18M16.5 7.5C15.5 6 14 5.5 12 5.5c-2.5 0-4 1.2-4 3s1.5 2.7 4 3.2 4 1.4 4 3.3-1.5 3-4 3c-2 0-3.700-.6-4.700-2.200"/>', "blended": '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>', "obligasi hijau": '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19c3-4 6-6 10-8"/>', "JETP": '<path d="M13 3 6 13h5l-1 8 7-10h-5z"/>', "kredit karbon": '<path d="M7 15a4 4 0 1 1 1-8 5 5 0 0 1 9 2 3 3 0 0 1 0 6z"/>', "insentif fiskal": '<path d="M5 4h14v17l-3-2-2 2-2-2-2 2-2-2-3 2zM9 9h6M9 13h6"/>'};
  const JENIS_DANA = {"pinjaman": "var(--data5)", "hibah G2G": "var(--ok)", "hibah multilateral": "var(--data5)", "dana iklim": "var(--line-ctl)", "dana riset": "var(--meti-oranye)", "instrumen domestik": "var(--ink2)", "asuransi risiko": "var(--line-ctl)", "hibah": "var(--ok)", "pinjaman lunak": "var(--data5)", "blended": "var(--line-ctl)", "obligasi hijau": "var(--ok)", "JETP": "var(--meti-oranye)", "kredit karbon": "var(--ink2)", "insentif fiskal": "var(--data5)"};
  Object.assign(IK_DANA, {"hibah": '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-2-4-6-3-5 0M12 8c2-4 6-3 5 0"/>', "pinjaman lunak": '<circle cx="12" cy="12" r="9"/><path d="M9 15l6-6"/><circle cx="9.5" cy="9.5" r="1"/><circle cx="14.5" cy="14.5" r="1"/>', "blended": '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/><path d="M12 7.2a5.5 5.5 0 0 1 0 9.6"/>'});
  Object.assign(JENIS_DANA, {"hibah": "var(--ok)", "pinjaman lunak": "var(--tp-bayu)", "blended": "var(--tp-simpan)", "obligasi hijau": "var(--tp-bio)", "JETP": "var(--tp-panas)", "kredit karbon": "var(--tp-karbon)", "insentif fiskal": "var(--tp-biaya)", "dana riset": "var(--tp-hidrogen)"});
  /* tooltip bersama: elemen ber-data-pdtt (HTML sudah di-esc oleh pembuatnya) */
  document.addEventListener("pointermove", e => { const t = e.target.closest?.("[data-pdtt]"); let tip = document.getElementById("akPdTip");
    if (!t) { if (tip) tip.hidden = true; return; }
    if (!tip) { tip = document.createElement("div"); tip.id = "akPdTip"; tip.className = "ak-pd-tip"; tip.setAttribute("role", "tooltip"); document.body.append(tip); kePuncak(); }
    tip.innerHTML = t.dataset.pdtt; tip.hidden = false; tip.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)) + "px"; tip.style.top = Math.max(8, Math.min(e.clientY + 14, innerHeight - tip.offsetHeight - 8)) + "px"; });
  addEventListener("scroll", () => { const tp = document.getElementById("akPdTip"); if (tp) tp.hidden = true; }, {passive: true, capture: true});
  const PD = {sumberP: "", tingkat: "", sub: "skema", jenis: "", pemberi: "", sasaran: "", status: "", prov: "", q: "", hal: 1}, PDPER = 18;
  /* nama donor baku: satu donor satu nama (World Bank = Bank Dunia, ADB = Asian Development Bank) */
  const DONOR_BAKU = {"world bank": "Bank Dunia", "the world bank": "Bank Dunia", "bank dunia": "Bank Dunia", "bank dunia (ibrd/ida)": "Bank Dunia", "world bank trust funds": "Bank Dunia", "international bank for reconstruction and development": "Bank Dunia", "adb": "Asian Development Bank (ADB)", "asian development bank": "Asian Development Bank (ADB)", "aiib": "Asian Infrastructure Investment Bank (AIIB)", "islamic development bank": "Islamic Development Bank (IsDB)", "jica": "JICA", "japan international cooperation agency": "JICA", "jica / jst": "JICA", "ministry of foreign affairs in japan": "Kementerian Luar Negeri Jepang", "pemerintah jepang": "Kementerian Luar Negeri Jepang", "afd": "AFD (Badan Pembangunan Prancis)", "agence française de développement": "AFD (Badan Pembangunan Prancis)", "federal ministry for economic cooperation and development (bmz)": "BMZ Jerman", "federal ministry for economic cooperation and development": "BMZ Jerman", "kfw untuk bmz jerman": "BMZ Jerman", "gis / bmz jerman": "BMZ Jerman", "giz / bmz jerman": "BMZ Jerman", "germany - federal foreign office": "Kementerian Luar Negeri Jerman", "green climate fund": "Green Climate Fund (GCF)", "gcf": "Green Climate Fund (GCF)", "global environment facility": "Global Environment Facility (GEF)", "uk - foreign, commonwealth development office (fcdo)": "FCDO Inggris", "fcdo": "FCDO Inggris", "united nations development programme": "UNDP", "world health organization": "WHO", "united nations population fund": "UNFPA", "unicef": "UNICEF", "world food programme": "WFP", "food and agriculture organization (fao)": "FAO", "international organization for migration (iom)": "IOM", "swiss agency for development and cooperation (sdc)": "SDC Swiss", "sdc": "SDC Swiss", "ministry of foreign affairs, denmark": "Kementerian Luar Negeri Denmark", "ministry for foreign affairs of finland": "Kementerian Luar Negeri Finlandia", "ministry of foreign affairs of the netherlands": "Kementerian Luar Negeri Belanda", "new zealand ministry of foreign affairs and trade": "MFAT Selandia Baru", "mfat": "MFAT Selandia Baru", "australia aid": "DFAT Australia", "dfat": "DFAT Australia", "department of foreign affairs and trade": "DFAT Australia", "directorate-general for european civil protection and humanitarian aid operations (echo)": "ECHO Uni Eropa", "echo": "ECHO Uni Eropa", "european commission - directorate-general for international partnerships": "Uni Eropa", "uni eropa": "Uni Eropa", "norad - norwegian agency for development cooperation": "Norad Norwegia", "foreign affairs, trade and development canada (dfatd)": "Global Affairs Canada", "international development research centre": "IDRC Kanada", "korea international cooperation agency": "KOICA", "koica": "KOICA", "office for government policy coordination": "Pemerintah Korea Selatan (OPC)"};
  const donorBaku = n => { if (typeof n !== "string") return n; const k = n.trim().toLowerCase(); return DONOR_BAKU[k] || DONOR_BAKU[k.replace(/\s*\([^)]*\)\s*/g, " ").trim()] || n; };
  let pdArr = [], pdHasil = [], pdtok = 0;
  const nilaiAsli = x => x.nilai != null ? `${x.mata_uang && x.mata_uang !== "USD" ? esc(x.mata_uang) + " " : "US$ "}${esc(angka(x.nilai))}` : "";
  const skUmum = x => x.isi_status === "sebagian" || /pengetahuan umum/i.test(x.isi_catatan || "");
  const skBesaran = x => nilaiAsli(x) || (x.besaran ? esc(x.besaran) : "");
  const skCara = x => (Array.isArray(x.cara) ? x.cara : String(x.cara || "").split(/\n|;\s+|(?<=\.)\s+(?=\d+[.)]\s)/)).map(t => String(t).replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);
  const lencanaUmum = x => skUmum(x) ? `<span class="ak-umum" title="${esc(x.isi_catatan || "Sebagian isi ditulis dari pengetahuan umum")}">${ikon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', "currentColor")}Ringkasan umum, periksa laman resmi</span>` : "";
  const kartuSkema = (x, i) => `<article class="ak-psk"><div class="ak-psatas"><h4>${esc(x.nama)}</h4>${skUmum(x) ? `<span class="ak-umum ak-umum-i" title="Ringkasan umum, periksa laman resmi">${ikon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', "currentColor")}</span>` : ""}</div>
    <div class="ak-pil"><span class="ak-izin" data-st="background:${JENIS_DANA[x.jenis] || "var(--ink2)"}">${esc(kapital(x.jenis || "skema"))}</span>${x.status ? `<span class="ak-prodi">${esc(kapital(x.status))}</span>` : ""}${strs(x.sektor).map(r => pilSektor(r)).join("")}${pilContoh(x)}</div>
    <div class="ak-pil"><small class="ak-lper">Pemberi</small>${x.lembaga_id && lbMap.has(x.lembaga_id) ? `<button type="button" class="ak-pk" data-lb="${esc(x.lembaga_id)}">${esc(x.pemberi)}</button>` : `<span class="ak-prodi">${esc(x.pemberi || "Tidak tercatat")}</span>`}</div>
    <dl class="ak-sdl">${[["Sasaran", strs(x.sasaran).join(", ")], ["Besaran", skBesaran(x)], ["Tenggat", x.tenggat]].filter(r => r[1]).map(([k, v]) => `<dt>${k}</dt><dd>${typeof v === "string" && k === "Besaran" ? v : esc(v)}</dd>`).join("")}</dl>
    <details class="ak-cara"><summary class="ak-rbtn ak-rbtn-b">Cara mengajukan</summary><div class="ak-disi">${skCara(x).length ? `<ol class="ak-langkah">${skCara(x).map(t => `<li>${esc(t)}</li>`).join("")}</ol>` : '<p class="ak-khampa">Cara belum tercatat.</p>'}<div class="ak-lkontak">${strs(x.kontak?.email).filter(emailOk).map(m => `<span class="ak-kt"><a class="ak-lnk" href="mailto:${esc(m)}">${ikon(IKON_MAIL, "currentColor")}<em>Email</em>${esc(m)}</a></span>`).join("")}${strs(x.kontak?.telepon).map(t => `<span class="ak-kt"><a class="ak-lnk" href="${esc(telHref(t))}">${ikon(IK_TEL, "currentColor")}<em>Telepon</em>${esc(telF(t))}</a></span>`).join("")}${urlOk(x.url) ? `<span class="ak-kt"><a class="ak-lnk" href="${esc(urlOk(x.url))}" ${LUAR}>${ikon(IKON_WEB, "currentColor")}<em>Situs resmi</em>${esc(urlHost(x.url))}</a></span>` : ""}</div></div></details>
    <div class="ak-lfoot">${dlist(x.sumber).filter(s => urlOk(s?.url)).map(s => lSum(urlOk(s.url), x.diperiksa)).join("")}${lbPeriksa(x)}</div></article>`;
  const barisProyek = x => { const d = urlOk(x.url) || urlOk(dlist(x.sumber)[0]?.url);
    return [d ? tautanLuar(d, esc(x.nama)) : esc(x.nama), esc(x.pemberi || ""), esc(x.penerima || strs(x.pelaksana).join(", ")), `${nilaiAsli(x) || "Tidak tercatat"}${x.nilai_usd != null && x.mata_uang && x.mata_uang !== "USD" ? `<small class="ak-lper"> ${esc(usdR(x.nilai_usd))}</small>` : ""}`, esc([x.tahun, x.selesai].filter(Boolean).join(" sampai ")), esc(kapital(x.status || "")),
      `<span title="${esc(strs(x.prov).map(provT).join(", "))}">${esc(strs(x.prov).map(provT).join(", "))}</span>`, esc(strs(x.sektor).map(r => (SEKTOR[r] || [r])[0]).join(", "))]; };
  const KOL_PROYEK = [["Proyek"], ["Pemberi"], ["Penerima"], ["Nilai", "r"], ["Tahun", "n"], ["Status"], ["Provinsi", "n"], ["Sektor", "n"]];
  const bendera = c => /^[A-Za-z]{2}$/.test(c || "") ? String.fromCodePoint(...[...c.toUpperCase()].map(ch => 127397 + ch.charCodeAt(0))) : "";
  let ngArr = null;
  /* rincian bantuan negara: kartu per kejadian (tahun, kejadian, nilai, penerima berlabel), bisa diurutkan */
  const kejadianID = t => String(t || "").replace(/\(tanpa label emergensi\)/i, "(bantuan umum, tanpa kejadian tertentu)").replace(/\s+-\s+/g, ", ").replace(/\b([A-Z]{3,})\b/g, w => w[0] + w.slice(1).toLowerCase());
  const rincianNg = (a, urut) => { const r = a.toSorted(urut === "tahun" ? (x, y) => (+y.tahun || 0) - (+x.tahun || 0) : (x, y) => (+y.usd || 0) - (+x.usd || 0));
    const mx = Math.max(1, ...r.map(x => +x.usd || 0));
    return `<div class="ak-seg ak-rng-urut" role="group" aria-label="Urutkan rincian"><button type="button" data-rng="nilai" aria-pressed="${urut !== "tahun"}">${ikon(IK_UANG, "currentColor")}Nilai terbesar</button><button type="button" data-rng="tahun" aria-pressed="${urut === "tahun"}">${ikon(IKP.tahun, "currentColor")}Terbaru</button></div>
      <ol class="ak-rng">${r.map(x => { const pn = strs(x.penerima); return `<li><div class="ak-rng-a"><span class="ak-rng-th">${esc(x.tahun ?? "")}</span><b>${esc(x.kejadian)}</b><span class="ak-rng-v">${esc(usdR(+x.usd || 0))}</span></div>
        <i class="ak-rng-b"><u data-st="width:${Math.max(2, (+x.usd || 0) / mx * 100).toFixed(1)}%"></u></i>
        ${pn.length ? `<div class="ak-rng-p"><span>Penerima</span>${pn.map(v => { const y = lbArr.find(z => namaLb(z).includes(nrm(v.replace(/,\s*government of$/i, "")))); const t = v.replace(/^Indonesia, Government of$/i, "Pemerintah Indonesia"); return y ? `<button type="button" class="ak-mp" data-lb="${esc(y.id)}">${ikon(IK_GEDUNG, "currentColor")}${esc(t)}</button>` : `<span class="ak-mp">${ikon(IK_GEDUNG, "currentColor")}${esc(t)}</span>`; }).join("")}${urlOk(x.sumber_url) ? `<a class="ak-rng-s" href="${esc(urlOk(x.sumber_url))}" ${LUAR} title="Sumber proyek">Sumber ↗</a>` : ""}</div>` : ""}</li>`; }).join("")}</ol>`; };
  document.addEventListener("click", e => { const b = e.target.closest("[data-rng]"); if (!b) return; const box = b.closest(".ak-bg, .ak-dbagian, section"); const n = ngArr?.find(x => document.getElementById("akSJudul")?.textContent.includes(x.negara)); if (!box || !n) return;
    const host = b.closest(".ak-rng-urut").parentElement; host.innerHTML = rincianNg(dlist(n.rincian), b.dataset.rng); });
  const namaFts = v => String(v || "").replace(/^(.*), Government of$/i, (m, a) => "Pemerintah " + ({Indonesia: "Indonesia", Japan: "Jepang", "United States": "Amerika Serikat", Australia: "Australia", Germany: "Jerman", "United Kingdom": "Inggris"}[a] || a));
  const BENTUK_W = {"Tunai": "var(--ok)", "Barang/in-kind": "var(--meti-oranye)", "Jasa": "var(--line-ctl)", "Lainnya": "var(--ink2)"}, STATUS_FTS = {"Dibayar": "var(--ok)", "Komitmen": "var(--data5)", "Janji": "var(--meti-oranye)"};
  const aliranNg = (a, urut) => { const r = a.toSorted(urut === "tahun" ? (x, y) => String(y.tanggal || y.tahun).localeCompare(String(x.tanggal || x.tahun)) : (x, y) => (+y.usd || 0) - (+x.usd || 0)), mx = Math.max(1, ...r.map(x => +x.usd || 0));
    return `<div class="ak-seg ak-rng-urut" role="group" aria-label="Urutkan aliran"><button type="button" data-aln="nilai" aria-pressed="${urut !== "tahun"}">${ikon(IK_UANG, "currentColor")}Nilai terbesar</button><button type="button" data-aln="tahun" aria-pressed="${urut === "tahun"}">${ikon(IKP.tahun, "currentColor")}Terbaru</button></div>
      <ol class="ak-rng">${r.slice(0, 60).map(x => `<li><div class="ak-rng-a"><span class="ak-rng-th">${esc(x.tahun ?? "")}</span><b>${esc(x.kejadian || "Bantuan umum")}</b><span class="ak-rng-v">${esc(usdR(+x.usd || 0))}</span></div>
        <i class="ak-rng-b"><u data-st="width:${Math.max(2, (+x.usd || 0) / mx * 100).toFixed(1)}%"></u></i>
        <div class="ak-rng-p"><span>Pemberi</span><span class="ak-mp">${ikon(IK_GEDUNG, "currentColor")}${esc(x.badan_terdeteksi || namaFts(x.pemberi))}</span>${x.bentuk ? pilStatus(x.bentuk, BENTUK_W[x.bentuk] || "var(--ink2)") : ""}${x.status ? pilStatus(x.status, STATUS_FTS[x.status] || "var(--ink2)") : ""}${strs(x.sektor).slice(0, 2).map(t => `<span class="ak-mp">${esc(t)}</span>`).join("")}</div>
        ${strs(x.penerima).length ? `<div class="ak-rng-p"><span>Penerima</span>${strs(x.penerima).slice(0, 4).map(v => { const t = namaFts(v), y = lbArr.find(z => namaLb(z).includes(nrm(t))); return y ? `<button type="button" class="ak-mp" data-lb="${esc(y.id)}">${ikon(IK_GEDUNG, "currentColor")}${esc(t)}</button>` : `<span class="ak-mp">${ikon(IK_GEDUNG, "currentColor")}${esc(t)}</span>`; }).join("")}${strs(x.daerah_disebut).map(d => `<span class="ak-mp">${ikon(IKON_PIN, "currentColor")}${esc(d)}</span>`).join("")}${urlOk(x.sumber_url) ? `<a class="ak-rng-s" href="${esc(urlOk(x.sumber_url))}" ${LUAR}>FTS ↗</a>` : ""}</div>` : ""}
        ${strs(x.juga_untuk_negara).length ? `<small class="ak-lper">Satu aliran untuk ${angka(strs(x.juga_untuk_negara).length + 1)} negara; nilai penuh, bukan porsi Indonesia.</small>` : ""}</li>`).join("")}</ol>${r.length > 60 ? `<p class="ak-lkaki-s">Menampilkan 60 dari ${angka(r.length)} aliran.</p>` : ""}`; };
  document.addEventListener("click", e => { const b = e.target.closest("[data-aln]"); if (!b) return; const n = ngArr?.find(x => document.getElementById("akSJudul")?.textContent.includes(x.negara)); if (!n) return; b.closest(".ak-rng-urut").parentElement.innerHTML = aliranNg(dlist(n.aliran), b.dataset.aln); });
  let reStk = null;

  const bukuOrang = (jenis, id, d) => { const a = dlist(Array.isArray(d) ? d : d?.buku).filter(b => dlist(b.penulis).some(p => p[jenis + "_id"] === id)); return a.length ? bagB(`Buku ${angka(a.length)}`, `<ul class="ak-lsumber">${a.slice(0, 8).map(b => `<li>${urlOk(b.url) ? tautanLuar(urlOk(b.url), esc(b.judul)) : esc(b.judul)} <small class="ak-lper">${esc([b.penerbit, b.tahun].filter(Boolean).join(", "))}</small></li>`).join("")}</ul>`) : ""; };
  let bkArr = [], bkHasil = [], bktok = 0;

  /* ---- bentuk kartu menurut sifat: organisasi, produk, layanan, peluang; baris untuk dokumen. Tiap kartu menerangkan APA itu. ---- */
  const IK_DB = '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>';
  const IKJENIS = {sensor: '<circle cx="12" cy="12" r="2.2"/><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.6 4.6a10.5 10.5 0 0 0 0 14.8M19.4 4.6a10.5 10.5 0 0 1 0 14.8"/>', ews: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"/>', aplikasi: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    model: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9.5 3v4M14.5 3v4M9.5 17v4M14.5 17v4M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>', drone: '<circle cx="5.5" cy="6" r="2.5"/><circle cx="18.5" cy="6" r="2.5"/><circle cx="5.5" cy="18" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/><rect x="9" y="9" width="6" height="6" rx="1.5"/>', satelit: '<rect x="9" y="9" width="6" height="6" rx="1"/><path d="M3 9l4 4M17 11l4 4M7 3l4 4M13 17l4 4"/>',
    material: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12 4 7.5"/>', alat: '<path d="M14.5 6a4 4 0 0 0-5 5L3 17.5 6.5 21l6.5-6.5a4 4 0 0 0 5-5l-3 3-2.5-.5-.5-2.5z"/>', sistem: IK_DB, lain: KAT.inovasi[1]};
  const ikJenis = j => { j = String(j || "").toLowerCase(); return IKJENIS[/sensor/.test(j) ? "sensor" : /ews|sirene|peringatan/.test(j) ? "ews" : /aplikasi|app/.test(j) ? "aplikasi" : /model|ai\b/.test(j) ? "model" : /drone/.test(j) ? "drone" : /satelit/.test(j) ? "satelit" : /material/.test(j) ? "material" : /alat/.test(j) ? "alat" : /sistem|informasi/.test(j) ? "sistem" : "lain"]; };
  const lgoIkon = (logo, path, warna, kecil) => { const a = [].concat(logo).filter(u => urlOkLogo(u)); return `<span class="ak-lgo${kecil ? " kecil" : ""}" data-st="--w0:${esc(warna)}">${ikon(path, warna)}${a.length ? `<img src="${esc(urlOk(a[0]))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-next="${esc(a.slice(1).join("|"))}" width="40" height="40" decoding="async">` : ""}</span>`; };
  const ket = (t, n) => (t = bersihWiki(t)) ? `<p class="ak-ket"${n ? ` data-st="--n:${n}"` : ""}>${esc(t)}</p>` : "";
  /* uraian generik "<nama> adalah ..." yang hanya mengulang nama dan kategori tidak ditampilkan; yang bermakna tetap */
  const generikLb = (x, t) => { t = typeof t === "string" ? t : ""; const n = String(x.nama || "").trim(); return !t || (t.startsWith(n) && / adalah /i.test(t)) || /^\s*$/.test(t); };
  const ringkasLb = x => { try { if (!x.ringkasan && !x.uraian) return ""; const t = penjelasanLb(x); return typeof t === "string" && !generikLb(x, t) ? t : ""; } catch (e) { return ""; } };
  function penjelasanLb(x) {
    const tt = x.ringkasan || x.uraian; if (tt) return tt;
    const lok = kabProv(x), bid = strs(x.bidang).slice(0, 4).join(", ");
    return `${x.nama} adalah ${(KAT[x.kategori] || [x.kategori])[0].toLowerCase()}${lok ? " yang berkedudukan di " + lok : ""}${bid ? ", bergerak di bidang " + bid : ""}.`;   // teks tertanam = utang i18n
  }
  /* BARIS KAYA: satu komponen untuk semua daftar ringkas (pop-up kelompok, lembaga sejenis, sistem/inovasi/pendanaan/proyek di profil).
     kiri logo/ikon 44px; tengah nama tebal, "oleh <logo> pembuat", penjelasan 2 baris, pil; kanan satu fakta kunci + panah. */
  /* logo organisasi (pemberi dana, pemilik, pembuat) dari graf.json: dicocokkan lewat id lembaga atau nama ternormalkan tanpa kurung */
  const GRAFLOGO = new Map(); let grafMuat = false;
  const kunciOrg = n => nrm(String(n || "").replace(/\([^)]*\)/g, " "));
  const muatGrafLogo = () => { if (grafMuat) return; grafMuat = true; ambilData("graf").then(g => { if (!g?.simpul) return; for (const [id, v] of Object.entries(g.simpul)) if (v?.logo && urlOkLogo(v.logo)) { GRAFLOGO.set(id, v.logo); const k = kunciOrg(v.n); if (k && !GRAFLOGO.has("n:" + k)) GRAFLOGO.set("n:" + k, v.logo); } }); };
  const urlOkLogo = u => /^\/api\/gambar\/logo\/[a-f0-9]{16,64}\.(png|jpe?g|webp)$/.test(String(u)) || /^\/img\/(logo\/(org\/|sd\/)?|penerbit\/|bendera\/)[A-Za-z0-9_.-]+\.(png|ico|svg)$/.test(String(u));   // logo hanya dari R2 kita (CSP img-src self; tanpa hotlink, R10 8.13)
  const LOGO_DONOR = {"nasa": "https://commons.wikimedia.org/wiki/Special:FilePath/NASA_logo.svg?width=128", "noaa": "https://commons.wikimedia.org/wiki/Special:FilePath/NOAA_logo.svg?width=128", "bank dunia": "https://commons.wikimedia.org/wiki/Special:FilePath/The_World_Bank_logo.svg?width=128", "world bank": "https://commons.wikimedia.org/wiki/Special:FilePath/The_World_Bank_logo.svg?width=128", "adb": "https://commons.wikimedia.org/wiki/Special:FilePath/Asian_Development_Bank_logo.svg?width=128", "asian development bank": "https://commons.wikimedia.org/wiki/Special:FilePath/Asian_Development_Bank_logo.svg?width=128", "jica": "https://commons.wikimedia.org/wiki/Special:FilePath/Japan_International_Cooperation_Agency_logo.svg?width=128", "usaid": "https://commons.wikimedia.org/wiki/Special:FilePath/USAID-Identity.svg?width=128", "undp": "https://commons.wikimedia.org/wiki/Special:FilePath/UNDP_logo.svg?width=128", "unicef": "https://commons.wikimedia.org/wiki/Special:FilePath/Logo_of_UNICEF.svg?width=128", "who": "https://commons.wikimedia.org/wiki/Special:FilePath/World_Health_Organization_Logo.svg?width=128", "iom": "https://commons.wikimedia.org/wiki/Special:FilePath/IOM_logo.svg?width=128", "gcf": "https://commons.wikimedia.org/wiki/Special:FilePath/Green_Climate_Fund_logo.svg?width=128", "islamic development bank": "https://commons.wikimedia.org/wiki/Special:FilePath/Islamic_Development_Bank_Logo.svg?width=128", "isdb": "https://commons.wikimedia.org/wiki/Special:FilePath/Islamic_Development_Bank_Logo.svg?width=128"};
  const logoDonorUrl = n => LOGO_DONOR[nrm(String(n || "").replace(/\(.*?\)/g, " ")).trim()] || "";
  const logoOrg = (nama, id) => { const l = id && lbMap.get(id); const a = l ? chainLogo(l) : []; const g = GRAFLOGO.get("L:" + id) || GRAFLOGO.get("n:" + kunciOrg(nama)); const r = (g && !a.length ? [g] : a).filter(u => urlOk(u)); const pm = logoPemUrl(nama); if (r.length) return [...new Set([...r, ...pm])]; return pm.length ? pm : [logoDonorUrl(nama)].filter(Boolean); };   /* logo_pemilik jadi cadangan terakhir bila logo lembaga gagal dimuat */
  const STATUS_ID = {implementation: ["Berjalan", "var(--ok)"], finalisation: ["Penyelesaian", "var(--ink2)"], penyelesaian: ["Penyelesaian", "var(--ink2)"], completion: ["Selesai", "var(--ink2)"], active: ["Berjalan", "var(--ok)"], berjalan: ["Berjalan", "var(--ok)"], closed: ["Selesai", "var(--ink2)"], selesai: ["Selesai", "var(--ink2)"], pipeline: ["Persiapan", "var(--meti-oranye)"], persiapan: ["Persiapan", "var(--meti-oranye)"], dropped: ["Batal", "var(--bad)"], batal: ["Batal", "var(--bad)"]};
  const pilStatusId = t => { const [l, w] = STATUS_ID[String(t || "").toLowerCase()] || [kapital(String(t || "")), "var(--ink2)"]; return t ? pilStatus(l, w) : ""; };
  const pilSektorN = rs => { rs = strs(rs); return rs.slice(0, 3).map(r => pilSektor(r)).join("") + (rs.length > 3 ? `<span class="ak-r">+${rs.length - 3}</span>` : ""); };
  const pilStatus = (t, w) => t ? `<span class="ak-izin" data-st="background:${esc(w || "var(--ink2)")}">${esc(kapital(t))}</span>` : "";
  const pilJenis = t => t ? `<span class="ak-lbl-prodi">${esc(kapital(t))}</span>` : "";
  const ALIAS_KAMPUS = {"ipb university": "Institut Pertanian Bogor", "ipb": "Institut Pertanian Bogor", "ugm": "Universitas Gadjah Mada", "itb": "Institut Teknologi Bandung", "its": "Institut Teknologi Sepuluh Nopember", "ui": "Universitas Indonesia", "unsyiah": "Universitas Syiah Kuala", "brin": "Badan Riset dan Inovasi Nasional", "badan riset dan inovasi nasional": "Badan Riset dan Inovasi Nasional"};
  const kampusDariNama = n => { const k = nrm(n); if (!k) return ""; if (ALIAS_KAMPUS[k] && (perK[ALIAS_KAMPUS[k]] || kampusInfo[ALIAS_KAMPUS[k]])) return ALIAS_KAMPUS[k]; const ks = Object.keys(perK).concat(Object.keys(kampusInfo)); return ks.find(x => nrm(x) === k) || (k.length >= 10 ? ks.find(x => { const m = nrm(x); return m.length >= 10 && (m.includes(k) || k.includes(m)); }) : "") || ""; };
  const logoPemilik = n => { const l = lbDariNama(n), kp = !l && kampusDariNama(n); const a = l ? chainLogo(l) : kp ? [urlOk(logoK[kp])].filter(Boolean) : logoOrg(n, null); return a.length ? a : logoPemUrl(n); };
  const olehHtml = (id, nama) => { if (GRUPAKTIF && (GRUPAKTIF.field === "pemilik" || GRUPAKTIF.field === "pemberi") && nrm(GRUPAKTIF.value) === nrm(nama || "")) return ""; const n0 = nama || (id && lbMap.get(id)?.nama), l = (id && lbMap.get(id)) || (n0 && lbArr.find(y => namaLb(y).includes(nrm(n0)))), n = n0 || l?.nama; if (!n) return ""; const k = l && (KAT[l.kategori] || KAT.riset), kp = !l && kampusDariNama(n);
    if (kp) return `<small class="ak-bkr-o">oleh ${lgoIkon([urlOk(logoK[kp])].filter(Boolean), IK_KAMPUS, "var(--data1)", 1)}<button type="button" class="ak-pk" data-kp="${esc(kp)}">${esc(potong(n, 56))}</button></small>`;
    return `<small class="ak-bkr-o">oleh ${l ? lgoIkon(chainLogo(l), k[1], k[2], 1) + `<button type="button" class="ak-pk" data-lb="${esc(l.id)}">${esc(potong(n, 56))}</button>` : lgoIkon(logoOrg(n, null), IK_GEDUNG, "var(--ink2)", 1) + `<span>${esc(potong(n, 56))}</span>`}</small>`; };
  const barisKaya = ({attr = "", logo, nama, sub = "", subHtml = "", oleh = "", jelas = "", pil = "", fakta = "", fakta2 = ""}) =>
    `<div class="ak-bkr"${attr ? ` role="button" tabindex="0" ${attr} aria-label="Buka ${esc(nama)}"` : ""}><span class="ak-bkr-l">${logo}</span><div class="ak-bkr-t"><b class="ak-bkr-n">${esc(nama)}</b>${subHtml ? `<small class="ak-bkr-s ak-kepada">${subHtml}</small>` : sub ? `<small class="ak-bkr-s">${esc(sub)}</small>` : ""}${oleh}${jelas ? ket(jelas, 2) : ""}${pil ? `<span class="ak-pil">${pil}</span>` : ""}</div><span class="ak-bkr-r"><span class="ak-bkr-f">${fakta ? `<b>${esc(fakta)}</b>` : ""}${fakta2 ? `<small>${esc(fakta2)}</small>` : ""}</span>${attr ? '<svg class="ak-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>' : ""}</span></div>`;
  const daftarBkr = a => a.length && a.every(h => h.startsWith('<li class="ak-pkb"')) ? `<ol class="ak-sdaftar ak-pkl${a.some(h => h.includes('class="ak-pkm"')) ? "" : " ak-pkl-2"}">${a.join("")}</ol>` : `<div class="ak-bkl">${a.join("")}</div>`;
  const hrefAttr = u => u ? `data-href="${esc(u)}"` : "";
  const warnaStatus = t => /berjalan|aktif|terpasang|hidup/i.test(t) ? "var(--ok)" : /selesai|penyelesaian|tutup/i.test(t) ? "var(--data5)" : "var(--ink2)";
  let GRAFNOW = null;
  const terhLb = id => { const lis = GRAFNOW?.adj.get("L:" + id) || []; let p = 0, n = 0; lis.forEach(e => { if (e.to[0] === "P") p++; else if (e.to[0] === "I") n++; }); return [p, n]; };
  /* ringkas: dipakai di daftar yang sudah dikelompokkan per kategori dalam satu wilayah, jadi pil kategori dan lokasi tidak diulang; kab/kota jadi baris abu-abu */
  const barisLb = (y, attr, ringkas) => { const k = KAT[y.kategori] || [y.kategori, KAT.riset[1], "var(--ink2)"];
    const [tp, ti] = terhLb(y.id); return barisKaya({attr: typeof attr === "string" ? attr : `data-lb="${esc(y.id)}"`, fakta: tp ? `${angka(tp)} pakar` : "", fakta2: ti ? `${angka(ti)} inovasi` : "", logo: logoLb(y), nama: judulCase(y.nama) + (y.singkatan && !nrm(y.nama).includes(nrm(y.singkatan)) ? ` (${y.singkatan})` : ""), sub: ringkas ? String(y.kab || "") : "", jelas: ringkas ? "" : ringkasLb(y), pil: ringkas ? pilIzin(y) + pilMitra(y) : pilMini(k[1], k[0], k[2]) + pilLok(y) + pilIzin(y) + pilMitra(y) + (y.didirikan ? pilMini(IKL.tahun, "Sejak " + String(y.didirikan).slice(0, 4)) : "") + pilSektorN(y.sektor)}); };
  /* thumbnail inovasi 56 px: foto (cover) bila ada, selain itu ikon jenis di kotak berwarna sektor pertama */
  const inThumb = (x, w) => `<span class="ak-th56" data-st="--w0:${esc(w)}"><img src="${esc(fotoIn(x).src)}" alt="" loading="lazy" width="48" height="48" decoding="async"></span>`;
  const olehPlain = pb => { const n = pb?.nama; if (!n) return ""; const l = (pb.lembaga_id && lbMap.get(pb.lembaga_id)) || lbArr.find(y => namaLb(y).includes(nrm(n))), kp = !l && kampusDariNama(n), lg = l ? chainLogo(l).find(u => urlOk(u)) : kp ? urlOk(logoK[kp]) : "";
    const ik = lg ? `<img class="ak-ol-lg" src="${esc(lg)}" alt="" loading="lazy" referrerpolicy="no-referrer" width="18" height="18" decoding="async">` : "", at = l ? `data-lb="${esc(l.id)}"` : kp ? `data-kp="${esc(kp)}"` : "";
    return `<span class="ak-oleh">oleh ${ik}${at ? `<button type="button" class="ak-oleh-n" ${at}>${esc(n)}</button>` : `<span>${esc(n)}</span>`}</span>`; };
  const barisInovasi = (x, attr) => { const pb = dlist(x.pembuat)[0], w = (SEKTOR[strs(x.sektor)[0]] || [])[2] || "var(--data5)", np = dlist(x.penerapan).length;
    const [pdk, pjg0] = namaInovasi(x), pjg = pjg0 && nrm(pjg0) !== nrm(pb?.nama || "") && nrm(pjg0) !== nrm(pb?.singkatan || "@@") ? pjg0 : "";
    return barisKaya({attr: typeof attr === "string" ? attr : `data-inid="${esc(x.id)}"`, logo: inThumb(x, w), nama: pdk, sub: pjg, oleh: olehPlain(pb),
      jelas: x.ringkasan || `${kapital(x.jenis || "inovasi")}${x.tahun ? ", sejak " + x.tahun : ""}.`, pil: pilStatus(x.status, STATUS_IN[x.status]) + pilJenis(x.jenis) + pilSektorN(x.sektor) + (x.trl ? pilMini(IK_BAR, "TKT " + x.trl) : "") + (dlist(x.paten).length || x.paten === true ? pilMini(IKL.jenis, "Paten") : "") + (x.tahun ? pilMini(IKL.tahun, "Sejak " + x.tahun) : "") + (np ? pilMini(IKON_PIN, angka(np) + " lokasi pakai") : "") + pilContoh(x)}); };
  /* logo pemilik sistem data: lembaga di direktori, lalu logo_pemilik.json (nama pemilik persis), lalu ikon; pemilik ganda "A dan B" = dua logo kecil bertumpuk */
  let LOGO_PEM = null; const muatLogoPem = () => { if (LOGO_PEM) return; LOGO_PEM = {}; ambilData("logo_pemilik").then(d => { if (d && typeof d === "object" && !Array.isArray(d)) { LOGO_PEM = d; nanti(() => { try { if ($("akPjL")) gambarPj(false); if ($("akPdL")) gambarPd(false); if ($("akLL") && lbHasil.length) gambarLb(false); } catch (er) {} }); } }); };
  const ALIAS_ORG = {"badan perencanaan pembangunan nasional": "Bappenas", "kementerian ppn": "Bappenas", "brr": "BRR NAD-Nias", "badan rehabilitasi dan rekonstruksi": "BRR NAD-Nias", "kantor menteri negara lingkungan hidup": "KLHK", "kementerian lingkungan hidup": "KLHK", "klh": "KLHK", "kementerian lingkungan hidup dan kehutanan": "KLHK", "world bank": "World Bank", "bank dunia": "World Bank", "asian development bank": "ADB", "kementerian kehutanan": "Kementerian Lingkungan Hidup", "kementerian pu": "Kementerian PU", "noaa": "NOAA NCEI"};
  /* satu resolver logo organisasi untuk seluruh halaman: lembaga di direktori, logo_pemilik (nama persis), alias umum; kosong = pemanggil memakai ikon/inisial */
  const logoPemUrl = n => { n = String(n || "").trim(); const e = LOGO_PEM?.[n]; if (urlOk(e?.logo)) return [e.logo];
    const al = ALIAS_ORG[nrm(n)] || ALIAS_ORG[nrm(n.replace(/\([^)]*\)/g, " "))]; if (al && urlOk(LOGO_PEM?.[al]?.logo)) return [LOGO_PEM[al].logo];
    const y = n && lbArr.find(z => namaLb(z).includes(nrm(n))); if (y) { const c = chainLogo(y); if (c.length) return c; }
    const g = n && GRAFNOW && Object.entries(GRAFNOW.simpul).find(([id, v]) => id[0] === "L" && v.logo && urlOkLogo(v.logo) && nrm(v.n || "") === nrm(n)); return g ? [g[1].logo] : []; };
  const logoSd = (x, own, aw) => { const a = [...(own ? chainLogo(own) : []), ...logoPemUrl(x.pemilik)]; if (a.length) return lgoIkon(a, IK_DB, aw);
    const bagi = String(x.pemilik || "").split(/\s+dan\s+|\s*[\/;&]\s*/).map(t => t.trim()).filter(Boolean).slice(0, 2); if (bagi.length > 1) { const l = bagi.map(logoPemUrl); if (l.some(z => z.length)) return `<span class="ak-lg2">${l.map(z => lgoIkon(z, IK_DB, aw, true)).join("")}</span>`; }
    return lgoPem(x.pemilik, own?.id || x.lembaga_id); };
  const barisSd = (x, attr) => { const own = x.lembaga_id && lbMap.get(x.lembaga_id), [al, aw] = AKSES[x.akses] || [x.akses || "Akses belum tercatat", "var(--ink2)"], nJ = strs(x.jenis_data).length;
    return barisKaya({attr: typeof attr === "string" ? attr : `data-sd="${esc(x.id)}"`, logo: logoSd(x, own, aw), nama: x.nama, sub: x.kepanjangan, oleh: olehHtml(x.lembaga_id, x.pemilik),
      jelas: x.uraian || `${x.nama} menyediakan data ${strs(x.jenis_data).slice(0, 4).join(", ") || "energi terbarukan"}.`, pil: pilStatus(al, aw) + pilJenis(strs(x.jenis_data)[0]) + pilSektorN(x.sektor) + pilContoh(x), fakta: nJ ? `${angka(nJ)} jenis data` : ""}); };
  /* "Kepada <logo> A, <logo> B +n": pelaksana dicocokkan ke lembaga, bisa diklik ke profilnya */
  const kepadaHtml = (pel, tambah) => { const a = pel.filter(v => !/^(republic of )?indonesia$|^pemerintah indonesia$/i.test(String(v).trim())); const bagian = a.slice(0, 2).map(v => { const k = nrm(v), l = lbArr.find(y => namaLb(y).includes(k) || (y.singkatan && nrm(y.singkatan) === k)); const kt = l && (KAT[l.kategori] || KAT.riset);
      const lg = lgoIkon(l ? chainLogo(l) : logoOrg(v, null), kt ? kt[1] : IK_GEDUNG, kt ? kt[2] : "var(--ink2)", 1);
      return lg + (l ? `<button type="button" class="ak-pk" data-lb="${esc(l.id)}">${esc(potong(l.singkatan || v, 40))}</button>` : `<span>${esc(potong(v, 40))}</span>`); });
    const t = [tambah].filter(Boolean).join(", "); if (!bagian.length) return esc(t);
    return `Kepada ${bagian.join(" ")}${a.length > 2 ? ` <b>+${a.length - 2}</b>` : ""}${t ? ", " + esc(t) : ""}`; };
  const SASARAN_ID = {pinjaman: "Pinjaman", hibah: "Hibah", "bantuan teknis": "Bantuan teknis"};
  const barisDana = x => { const l = (x.lembaga_id && lbMap.get(x.lembaga_id)) || (x.pemberi && lbArr.find(y => namaLb(y).includes(nrm(x.pemberi)))), w = JENIS_DANA[x.jenis] || "var(--ok)", u = urlOk(x.url) || urlOk(dlist(x.sumber)[0]?.url);
    const pel = pelaksanaList(x.pelaksana?.length ? x.pelaksana : []).filter(v => !/^(republic of )?indonesia$/i.test(String(v).trim())), rn = strs(x.sektor).map(r => (SEKTOR[r] || [r])[0].toLowerCase());
    const jelas = x.uraian || x.ringkasan || (x.jenis_entri === "proyek" ? `${kapital(x.jenis || "Pendanaan")}${rn.length ? " untuk energi terbarukan " + rn.slice(0, 3).join(", ") : " energi terbarukan"}.` : `${x.pemberi || "Pemberi"} menyediakan ${x.jenis || "pendanaan"}${strs(x.sasaran).length ? " untuk " + strs(x.sasaran).join(", ") : ""}.`);
    const baris2 = [pel.length ? "Pelaksana: " + pel.slice(0, 2).join(", ") + (pel.length > 2 ? ` +${pel.length - 2}` : "") : "", tahunSaja(x.tahun, x.selesai), strs(x.prov).slice(0, 1).map(provT).join("")].filter(Boolean).join(", ");
    return barisKaya({attr: x.jenis_entri === "skema" ? `data-sk="${esc(x.id)}"` : hrefAttr(u), logo: lgoPem(x.pemberi, l?.id || x.lembaga_id), nama: x.nama, subHtml: kepadaHtml(pel, [tahunSaja(x.tahun, x.selesai), strs(x.prov).slice(0, 1).map(provT).join("")].filter(Boolean).join(", ")), oleh: olehHtml(l?.id || x.lembaga_id, x.pemberi),
      jelas, pil: pilStatusId(x.status) + pilJenis(x.jenis || x.jenis_entri) + pilContoh(x), fakta: x.nilai_usd != null ? usdR(x.nilai_usd) : "", fakta2: x.tahun ? `Tanda tangan ${x.tahun}` : ""}); };
  /* kartu proyek mitra: pemberi + status di atas, judul, nilai besar, lalu fakta berlabel (penerima, periode, sektor, provinsi) */
  const warnaNama = n => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 45% 38%)`; };
  const logoDonor = (nama, id) => { const a = logoOrg(nama, id).filter(u => urlOk(u)), ini = String(nama || "?").replace(/\([^)]*\)/g, "").split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
    return `<span class="ak-lgo kecil ak-lgo-d" data-st="--w0:${warnaNama(nama)}"><b class="ak-ini">${esc(ini)}</b>${a.length ? `<img src="${esc(urlOk(a[0]))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-next="${esc(a.slice(1).join("|"))}" width="40" height="40" decoding="async">` : ""}</span>`; };
  const nonLatin = t => /[^\u0000-\u024F\u2000-\u206F\u00A0-\u00FF]/.test(String(t || ""));
  const simpulInfo = id => { if (!GRAFNOW) return null; const t = id[0], rid = id.slice(2), v = GRAFNOW.simpul[id]; if (t === "L" && lbMap.has(rid)) { const y = lbMap.get(rid); return {nama: judulCase(y.nama), logo: logoLb(y), attr: `data-lb="${esc(y.id)}"`}; }
    if (t === "K") return {nama: rid, logo: logoKecil(rid), attr: `data-kp="${esc(rid)}"`}; if (!v) return null;
    return {nama: v.n || rid, logo: v.logo && urlOkLogo(v.logo) ? lgoIkon([v.logo], IK_GEDUNG, "var(--data1)") : logoDonor(v.n, null), attr: ATTR_NODE[t] ? ATTR_NODE[t](rid) : ""}; };
  /* profil = simpul profil yang sedang dibuka (Terhubung): pemberi atau penerima yang sama dengan profil itu tidak diulang di tiap kartu */
  const kartuPj = (p, profil, simpul) => { const gl = GRAFNOW?.adj.get(simpul || "J:" + p.id) || [], eDon = gl.find(e => !e.out && /mendanai/.test(e.rel)), gDon = simpulInfo(eDon?.to || ""), gPel = gl.filter(e => e.out && /dilaksanakan/.test(e.rel) && e.to !== profil).map(e => simpulInfo(e.to)).filter(Boolean);
    const nDon = nrm(gDon?.nama || p.donor || "");
    return kartuPj0(p, gDon, gPel.filter(g => !nDon || nrm(g.nama) !== nDon), !!profil && eDon?.to === profil); };
  const kartuPj0 = (p, gDon, gPel, tanpaDonor) => { const l = p.donor && lbArr.find(y => namaLb(y).includes(nrm(p.donor)) || nrm(p.donor).includes(nrm(y.singkatan || "@@"))), nD = [gDon?.nama, p.donor].filter(Boolean).map(nrm), pel = pelaksanaList(p.pelaksana).filter(v => !/^(republic of )?indonesia$|^pemerintah indonesia$/i.test(v) && !nD.includes(nrm(v))), sek = [...new Set(strs(p.sektor).map(sektorNama).filter(Boolean))], pv = strs(p.prov).map(provT), u = urlOk(p.url), th = tahunSaja(p.mulai, p.selesai);
    const asli = nonLatin(p.judul), en = p.judul_en || p.judul_inggris || "", judul = (asli || /^[A-Z0-9 .,()\-:&\/]+$/.test(String(p.judul || "")) && en) && en ? en : p.judul;
    const chipPel = v => { const y = lbArr.find(z => namaLb(z).includes(nrm(v))); return y ? `<button type="button" class="ak-pjk-pn" data-lb="${esc(y.id)}" title="Profil ${esc(y.nama)}">${logoLb(y).replace('class="ak-lgo"', 'class="ak-lgo kecil"')}<span>${esc(potong(v, 34))}</span></button>` : `<span class="ak-pjk-pn ak-pjk-pn0">${logoPemUrl(v).length ? lgoIkon(logoPemUrl(v), IK_GEDUNG, "var(--data1)", 1) : ""}<span>${esc(potong(v, 34))}</span></span>`; };
    const fakta = [[IKP.tahun, "Periode", th], [IK_BAR, "Sektor", sek.slice(0, 2).join(", ")], [IKON_PIN, "Provinsi", pv.slice(0, 2).join(", ")]].filter(r => r[2]);
    return `<article class="ak-pjk"${u ? ` role="link" tabindex="0" ${hrefAttr(u)}` : ""}><div class="ak-pjk-a">${tanpaDonor ? "" : `${gDon && /<img/.test(gDon.logo) ? gDon.logo : logoDonor(p.donor, l?.id)}<span class="ak-pjk-d">${esc(gDon ? gDon.nama : p.donor ? judulCase(p.donor) : "Pemberi tidak tercatat")}</span>`}${pilStatusId(p.status)}</div>
      <h4 class="ak-pjk-j" title="${esc(kalimat(judul))}">${esc(kalimat(judul))}</h4>${asli && !en ? '<span class="ak-mp ak-pjk-asli">Judul asli</span>' : ""}
      ${p.usd != null ? `<div class="ak-pjk-n"><b>${esc(usdR(p.usd))}</b><small>\u2248 ${esc(rpRingkas(p.usd * KURS_USD))}</small>${p.salur ? `<small class="ak-salur">tersalur ${esc(usdR(p.salur))}</small>` : ""}</div>` : ""}
      ${p.ringkasan_id ? `<p class="ak-pjk-r">${esc(p.ringkasan_id)}</p>` : ""}
      ${gPel.length ? `<div class="ak-pjk-pel"><small>Penerima</small><div>${gPel.slice(0, 2).map(g => `<button type="button" class="ak-pjk-pn" ${g.attr} title="${esc(g.nama)}">${g.logo}<span>${esc(potong(g.nama, 34))}</span></button>`).join("")}${gPel.length > 2 ? `<span class="ak-r ak-r-n">+${gPel.length - 2}</span>` : ""}</div></div>` : pel.length ? `<div class="ak-pjk-pel"><small>Penerima</small><div>${pel.slice(0, 2).map(chipPel).join("")}${pel.length > 2 ? `<span class="ak-r ak-r-n">+${pel.length - 2}</span>` : ""}</div></div>` : ""}
      ${fakta.length ? `<dl class="ak-pjk-f">${fakta.map(([ik, k, v]) => `<div>${ikon(ik, "currentColor")}<dt>${k}</dt><dd title="${esc(v)}">${esc(v)}</dd></div>`).join("")}</dl>` : ""}</article>`; };
  const namaInovasi = x => { const n = String(x.nama || ""), m = n.match(/^(.+?)\s*\((.+)\)\s*$/) || n.match(/^([^\-–]{2,22}?)\s+[\-–]\s+(.+)$/); return x.singkatan ? [x.singkatan, n] : m ? [m[1], m[2]] : [n, ""]; };
  /* ---- kartu inovasi: foto + pil status/jenis di atas, logo pembuat di pojok foto, label lengkap di badan ---- */
  const STATUS_KART = {"purwarupa": ["oklch(50% .13 80)", '<path d="M9 3h6M10 3v6L5 19a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-10V3"/><path d="M8 15h8"/>'], "terpasang": ["var(--ok)", '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'], "dikomersialkan": ["var(--data5)", '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'], "uji lapangan": ["var(--meti-oranye)", IKON_PIN], "riset": ["oklch(45% .12 300)", '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M9 7h6"/>'], "berhenti": ["var(--bad)", '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>']};
  const pilStatusK = s => { const k = STATUS_KART[s]; return s ? `<span class="ak-izin ak-prod-st" data-st="background:${k ? k[0] : "var(--ink2)"}">${k ? ikon(k[1], "currentColor") : ""}${esc(kapital(s))}</span>` : ""; };
  /* foto ilustrasi per sektor/kata kunci dari public/img/beranda (Wikimedia Commons, kredit di KREDIT.md); foto resmi hanya bila sudah tersimpan lokal */
  const FOTO_KATA = [[/photovoltaic|agrivoltaik|plts|panel surya|tenaga surya|pju/, "surya-cirata"], [/bioavtur|jelantah|biodiesel|nyamplung|pirolisis|dipofuel/, "bioenergi-sawit"], [/biogas|biodigester|chpp|limbah|sampah/, "biomassa-bantargebang"], [/baterai|charging|pengisian|penyimpanan|storage/, "penyimpanan-baterai"], [/hidram|hidro|turbin air/, "hidro-saguling"], [/angin|bayu/, "bayu-sidrap"], [/rumput laut|tebu|etanol/, "bioetanol-tebu"]];
  const FOTO_SEKTOR = {surya: "surya-cirata", bayu: "bayu-sidrap", hidro: "hidro-saguling", "panas-bumi": "panas-bumi-sibayak", bioenergi: "bioenergi-sawit", "biomassa-sampah": "biomassa-bantargebang", nuklir: "nuklir-siwabessy", hidrogen: "hidrogen-spbu", laut: "hidro-saguling", penyimpanan: "penyimpanan-baterai", jaringan: "surya-cirata", efisiensi: "surya-cirata", elektrifikasi: "surya-cirata"};
  const fotoIn = x => { const f = String(x.foto_url || ""); if (/^\/img\/[\w\/.-]+\.(webp|jpg|png)$/.test(f) && !x.foto_blokir) return {src: f, asli: true};
    const t = [x.nama, x.ringkasan].join(" ").toLowerCase(), k = FOTO_KATA.find(([re]) => re.test(t)), b = k ? k[1] : FOTO_SEKTOR[strs(x.sektor)[0]] || "surya-cirata"; return {src: `/img/beranda/${b}.webp`, asli: false}; };
  const orgIn = (nama, id) => { const l = (id && lbMap.get(id)) || lbDariNama(nama), lg = (l ? chainLogo(l) : logoOrg(nama, null)).find(u => urlOk(u));
    return {l, logo: lg ? urlOk(lg) : "", html: l ? `<button type="button" class="ak-pk ak-orgt" data-lb="${esc(l.id)}" title="${esc(t("in.buka_profil", {n: nama}))}">${esc(nama)}</button>` : `<span class="ak-orgt">${esc(nama)}</span>`}; };
  const singkatIn = n => String(n || "").replace(/\b(PT|CV|Tbk|Persero)\b\.?/g, "").split(/\s+/).filter(w => /^[A-Z]/.test(w)).map(w => w[0]).join("").slice(0, 3) || String(n || "?")[0];
  const logoBadge = pb => { if (!pb?.nama) return ""; const o = orgIn(pb.nama, pb.lembaga_id); return `<span class="ak-prod-lg" title="${esc(pb.nama)}">${o.logo ? `<img src="${esc(o.logo)}" alt="" loading="lazy" referrerpolicy="no-referrer" width="40" height="40" decoding="async">` : `<b>${esc(singkatIn(pb.nama))}</b>`}</span>`; };
  const specKunci = x => { const s = dlist(x.spesifikasi)[0]; if (s?.nilai) return potong(`${s.nama ? s.nama + " " : ""}${s.nilai}`, 34); const m = String(x.ringkasan || "").match(/TKDN[^.]*?nilai ([\d.,]+(?: sampai [\d.,]+)?) persen/) || String(x.ringkasan || "").match(/nilai ([\d.,]+(?: sampai [\d.,]+)?) persen/); return m ? `TKDN ${m[1]} persen` : ""; };
  /* kartu inovasi (ak-in2): foto asli dari foto_url, bila tidak ada ilustrasi ikon teknologi bergradien --tp-* berlabel "Ilustrasi"; logo pembuat dan mitra (monogram bila gambar gagal); meta grid label|nilai */
  const JENIS_IN = {alat: "var(--tp-bayu)", sistem: "var(--tp-jaringan)", produk: "var(--tp-industri)", proses: "var(--tp-bio)", material: "var(--tp-sampah)", layanan: "var(--tp-hidrogen)"};
  const lgIn = (nama, id) => { const o = orgIn(nama, id); return `<span class="ak-in2-lg" title="${esc(nama)}"><b>${esc(singkatIn(nama))}</b>${o.logo ? `<img src="${esc(o.logo)}" alt="" loading="lazy" referrerpolicy="no-referrer" width="40" height="40" decoding="async">` : ""}</span>`; };
  const metaIn = (l, v) => v ? `<div><dt>${esc(l)}</dt><dd>${v}</dd></div>` : "";
  const kartuInP = (x, i) => { const pb = dlist(x.pembuat)[0], r0 = strs(x.sektor)[0], w = tpW(r0), [pendek, panjang] = namaInovasi(x), np = dlist(x.penerapan);
    const jelas = x.ringkasan || `${kapital(x.jenis || "inovasi")}${strs(x.sektor).length ? " untuk " + strs(x.sektor).map(r => (SEKTOR[r] || [r])[0].toLowerCase()).join(", ") : ""}${pb ? ", dibuat " + pb.nama : ""}${x.tahun ? ", sejak " + x.tahun : ""}.`;
    const ft = fotoIn(x), po = pb ? orgIn(pb.nama, pb.lembaga_id) : null, mt = strs(x.mitra), lok = [x.lokasi_uji?.kota, x.lokasi_uji?.provinsi].filter(Boolean).join(", ") || x.lokasi || np[0]?.lokasi || "", spec = specKunci(x);
    const asli = ft.asli, ik = (SEKTOR[r0] || [])[1] || ikJenis(x.jenis) && IKJENIS[ikJenis(x.jenis)] || SIL, jw = JENIS_IN[x.jenis] || "var(--ink2)";
    const media = asli ? `<img class="ak-prod-foto" src="${esc(ft.src)}" alt="" loading="lazy" width="320" height="200" decoding="async">${x.foto_kredit ? `<span class="ak-prod-kredit">${esc(t("in.foto"))} ${esc(x.foto_kredit)}</span>` : ""}`
      : `<span class="ak-in2-ilus" aria-hidden="true"><svg viewBox="0 0 24 24">${ik}</svg></span><span class="ak-in2-ilab">${esc(t("in2.ilustrasi"))}</span>`;
    const logos = (pb ? lgIn(pb.nama, pb.lembaga_id) : "") + (mt[0] ? lgIn(mt[0], null) : "");
    const meta = metaIn(t("in.pembuat"), po ? po.html : "") + metaIn(t("in.mitra"), mt.length ? `${orgIn(mt[0], null).html}${mt.length > 1 ? ` <span class="ak-lper">+${mt.length - 1}</span>` : ""}` : "") + metaIn(t("in.lokasi"), lok ? esc(lok) : "");
    return `<article class="ak-prod ak-in2-kartu" id="in-${esc(x.id)}"><div class="ak-prod-top ak-in2-top${asli ? "" : " ilus"}" data-st="--w0:${w}">${media}${pilStatusK(x.status || (x.asal === "tkdn" ? "dikomersialkan" : ""))}${x.jenis ? `<span class="ak-prod-jn ak-in2-jn" data-st="--w0:${jw}">${ikon(ikJenis(x.jenis) && IKJENIS[ikJenis(x.jenis)] || SIL, "currentColor")}${esc(t("in.j." + x.jenis))}</span>` : ""}${logos ? `<span class="ak-in2-lgs">${logos}</span>` : ""}</div>
      <div class="ak-prod-body"><h3><a class="ak-prod-tl" href="#in-${esc(x.id)}" data-in="${i}">${esc(pendek)}</a></h3>${panjang ? `<small class="ak-lper">${esc(potong(panjang, 90))}</small>` : ""}${ket(jelas, 3)}
      ${meta ? `<dl class="ak-in2-meta">${meta}</dl>` : ""}
      <div class="ak-pil">${strs(x.sektor).slice(0, 2).map(r => chipSk(r, true).replace('data-fk="sektor" data-v=', 'data-rpn=').replace("ak-pk2-sk", "ak-pk2-sk ak-rk")).join("")}${strs(x.sektor).length > 2 ? `<span class="ak-r ak-rk">+${strs(x.sektor).length - 2}</span>` : ""}${x.tahun ? pilMini(IKL.tahun, String(x.tahun)) : ""}${spec ? pilMini(IK_BAR, spec) : ""}${x.trl ? pilMini(IK_BAR, "TKT " + x.trl) : ""}</div></div></article>`; };
  /* kartu dan lembar SKEMA pendanaan: logo pemberi, pil jenis berwarna, hanya fakta yang terisi */
  const nilaiAsliTeks = x => `${x.mata_uang && x.mata_uang !== "USD" ? x.mata_uang + " " : "US$ "}${angka(x.nilai)}`;
  const skOk = v => v != null && String(v).trim() !== "" && !/ikuti pengumuman|lihat syarat di situs|^-+$/i.test(String(v).trim());
  const skFakta = x => [["Besaran", IK_UANG, x.nilai != null ? nilaiAsli(x) : ""], ["Sasaran", IK_ORANG, strs(x.sasaran).map(kapital).join(", ")], [x.siklus ? "Siklus" : "Tenggat", IKP.tahun, skOk(x.siklus) ? x.siklus : skOk(x.tenggat) ? x.tenggat : ""], ["Penerima", IK_GEDUNG, dlist(x.contoh_penerima_indonesia).map(c => typeof c === "string" ? c : c?.nama).filter(Boolean).slice(0, 3).join(", ")]].filter(r => skOk(r[2]));
  const mitraNeg = x => strs(x.mitra_negara).map(n => { const iso = Object.keys(NEGARA_NAMA).find(k => NEGARA_NAMA[k] === String(n).replace(/\s*\(.*\)$/, "")); return (iso ? bendera(iso) + " " : "") + n; });
  /* grafik ringkasan bisa diklik: daftar butir kelompok dengan penjelasannya, plus tombol saring */
  let PRE = null, GRUPAKTIF = null;
  const aplikasiPre = (tab, obj) => { if (PRE?.tab === tab && obj[PRE.field] instanceof Set) { obj[PRE.field] = new Set([PRE.value]); PRE = null; } };
  const GRUP = {
    sd: {judul: "sistem data", arr: () => sdArr, kel: (x, f) => f === "sektor" ? strs(x.sektor) : f === "akses" ? [x.akses] : [x.pemilik], view: "sistem_data"},
    "in": {judul: "inovasi", arr: () => inArr, kel: (x, f) => f === "sektor" ? strs(x.sektor) : [x[f]], view: "inovasi"},
    dn: {judul: "proyek pendanaan", arr: () => pdArr.filter(x => x.jenis_entri === "proyek"), kel: (x, f) => [x[f]], view: "pendanaan"},
    lb: {judul: "lembaga", arr: () => lbArr.filter(x => x.kategori !== "penerbit"), kel: (x, f) => [f === "kategori" ? x.kategori : x._skala], view: "lembaga"},
    bk: {judul: "buku", arr: () => bkArr, kel: (x, f) => strs(x.sektor), view: "pustaka"}};
  const itemGrup = (tab, x) => tab === "sd" ? barisSd(x) : tab === "in" ? barisInovasi(x) : tab === "dn" ? barisDana(x) : tab === "lb" ? barisLb(x)
    : barisKaya({attr: hrefAttr(urlOk(x.url)), logo: lgoIkon([], IKJ, (SEKTOR[strs(x.sektor)[0]] || [])[2] || "var(--data1)"), nama: x.judul, jelas: x.ringkas, pil: pilJenis(x.jenis) + pilSektorN(x.sektor), fakta: [x.penerbit, x.tahun].filter(Boolean).join(", ")});
  /* pop-up kelompok: kepala navy berikon, ringkasan pil berangka yang menyaring isi, lalu baris kaya */
  const SEK_FIELD = {sd: "akses", "in": "status", dn: "status", bk: "jenis"};
  function sekGrup() { const {tab, field} = GRUPAKTIF, f = tab === "lb" ? (field === "kategori" ? "_skala" : "kategori") : SEK_FIELD[tab]; return f && f !== field ? f : ""; }
  const sekNilai = (x, f) => f === "jenis" ? [x.jenis] : GRUP[GRUPAKTIF.tab].kel(x, f);
  const sekInfo = (f, v) => f === "status" ? (STATUS_ID[String(v).toLowerCase()] || [kapital(String(v)), STATUS_IN[v] || "var(--ink2)"]) : f === "akses" ? [(AKSES[v] || [v])[0], (AKSES[v] || [])[1] || "var(--ink2)"] : f === "kategori" ? [(KAT[v] || [v])[0], (KAT[v] || [])[2] || "var(--ink2)"] : f === "_skala" ? [kapital(String(SKALA_L[v] || v)), "var(--ink2)"] : [kapital(String(v || "")), "var(--ink2)"];
  function isiGrup() {
    const G = GRUPAKTIF, f = sekGrup(), n = {}; if (f) G.a.forEach(x => { for (const v of sekNilai(x, f)) if (v) n[v] = (n[v] || 0) + 1; });
    const ring = f && Object.keys(n).length > 1 ? `<div class="ak-gring" role="group" aria-label="Saring isi">${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([v, c]) => { const [l, w] = sekInfo(f, v); return `<button type="button" class="ak-gpil" data-gf="${esc(v)}" aria-pressed="${G.gf.has(v)}" data-st="--w0:${w}"><i data-st="background:${w}"></i>${esc(l)}<b>${angka(c)}</b></button>`; }).join("")}</div>` : "";
    const a = G.gf.size ? G.a.filter(x => sekNilai(x, f).some(z => G.gf.has(z))) : G.a;
    return ring + daftarBkr(a.slice(0, 60).map(x => itemGrup(G.tab, x))) + (a.length > 60 ? `<p class="ak-lper">Menampilkan 60 dari ${angka(a.length)}. Saring daftar untuk melihat semuanya.</p>` : "");
  }
  document.addEventListener("click", e => {
    const gg = e.target.closest("[data-g]"); if (gg && !e.target.closest("button[data-lb]")) { e.stopPropagation(); sheetG(gg.dataset.g); return; }
    const lt = e.target.closest(".ak-linimasa li span"); if (lt && !e.target.closest("a")) { lt.classList.toggle("terbuka"); return; }
    const sc = e.target.closest("[data-skcara]"); if (sc) { e.stopPropagation(); $("akSkCara")?.scrollIntoView({behavior: "smooth", block: "start"}); return; }
    const gf = e.target.closest("[data-gf]"); if (gf && GRUPAKTIF) { e.stopPropagation(); const v = gf.dataset.gf; GRUPAKTIF.gf = togglePilihan(GRUPAKTIF.gf, v); gf.parentElement.querySelectorAll("[data-gf]").forEach(b => b.setAttribute("aria-pressed", String(GRUPAKTIF.gf.has(b.dataset.gf)))); nanti(() => { const t = $("akSTubuh"); if (t) t.innerHTML = isiGrup(); }); return; }
    const ap = e.target.closest("[data-grapply]"); if (ap && GRUPAKTIF) { e.stopPropagation(); const {tab, field, value} = GRUPAKTIF, g = GRUP[tab]; tutupSheet();
      if (tab === "bk") { pustakaSub = "buku"; setSektor(value); return; }
      PRE = {tab, field: tab === "lb" ? (field === "kategori" ? "kat" : "skala") : field, value}; if (tab === "dn") PD.sub = "proyek"; if (tab === "lb") lbSub = "daftar"; delete sudah[g.view]; tampil(g.view); bukaView(g.view); return; }
    const br = e.target.closest("[data-bar]"); if (br) { const [tab, field, ...v] = br.dataset.bar.split("|"); if (MSG[tab]?.f.includes(field)) { e.stopPropagation(); msUbah(tab, field, v.join("|")); return; }   /* pemilik: memilih batang tidak menggulir halaman */
      grupSheet(tab, field, v.join("|")); } }, true);
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches?.("[data-bar]")) { e.preventDefault(); e.target.click(); } });
  let pustakaSub = "dok";

  /* grafik batang universal: label berikon, nilai lengkap (di luar batang bila pendek), bisa diklik/Enter, tooltip tetap */
  const IKAKSES = {"terbuka": '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>', "api-terbuka": '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>', "api-kunci": '<circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H21M17 12v3M20 12v2"/>', "login": '<circle cx="9" cy="8" r="3"/><path d="M3 19c0-3 2.5-5 6-5"/><rect x="14" y="13" width="7" height="6" rx="1.5"/><path d="M15.5 13v-1.5a2 2 0 0 1 4 0V13"/>', "permohonan": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', "tertutup": '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'};
  function ikBar(f, k) {
    if (f === "sektor") { const r = SEKTOR[k]; return r ? ikon(r[1], r[2]) : ""; }
    if (f === "akses") return ikon(IKAKSES[k] || IK_DB, (AKSES[k] || [])[1] || "currentColor");
    if (f === "kategori") { const c = KAT[k]; return c ? ikon(c[1], c[2]) : ""; }
    if (f === "jenis" && IN_TAB()) return ikon(ikJenis(k), "var(--data5)");
    if (f === "jenis") return ikon(IK_UANG, JENIS_DANA[k] || "currentColor");
    if (f === "status") return `<i class="ak-dot" data-st="background:${STATUS_IN[k] || "var(--ink2)"}"></i>`;
    if (f === "pemilik" || f === "pemberi") { const y = lbArr.find(z => namaLb(z).includes(nrm(k))); return y ? logoLb(y).replace('class="ak-lgo"', 'class="ak-lgo kecil"') : lgoPem(k, null, true); }
    return ikon(IK_GEDUNG, "currentColor");
  }
  let barTabAktif = "";
  const IN_TAB = () => barTabAktif === "in";
  /* satu baris batang untuk semua grafik: label berikon, batang tipis 10px, angka tebal + persen kecil di kanan */
  const persenTxt = (c, tot) => { const p = tot ? c / tot * 100 : 0; return (p > 0 && p < 1 ? "<1" : angka(Math.round(p))) + "%"; };
  const barHtml = ({attr = "", cls = "", warna, label, lebar, nilai, persen}) => `<div class="ak-br ${cls}" tabindex="0" ${attr} data-st="--w0:${warna}"><span class="ak-bl">${label}</span><span class="ak-bt"><i data-st="width:${Math.max(3, Math.min(100, lebar))}%"></i></span><span class="ak-bv"><b>${nilai}</b>${persen ? `<small>(${persen})</small>` : ""}</span></div>`;
  function batang(rows, o) {
    barTabAktif = o.tab; const mx = Math.max(1, ...rows.map(r => r[1])), tot = o.tot || rows.reduce((a, r) => a + r[1], 0);
    return `<div class="ak-bars">${rows.map(([k, c]) => { const w = o.warna(k) || "var(--ink2)", l = o.lab(k), v = o.fmt ? o.fmt(c) : angka(c), pt = persenTxt(c, tot);
      return barHtml({cls: "ak-brx", warna: w, lebar: c / mx * 100, nilai: esc(v), persen: pt, label: ikBar(o.field, k) + esc(l),
        attr: `role="button" data-bar="${esc(o.tab + "|" + o.field + "|" + k)}" data-tt="${esc(l)}" data-tv="${esc(v + (o.sat ? " " + o.sat : ""))}" data-tk="${esc(pt + " dari total. Klik untuk daftar")}" data-tc="${esc(w)}"`}); }).join("")}</div>`; }
  /* keadaan kosong menyebut saringan aktif dan menawarkan jalan keluar */
  const TOTAL_NOUN = {lembaga: () => lbArr.length, inovasi: () => inArr.length, sistem: () => sdArr.length, dokumen: () => puArr.length, buku: () => bkArr.length, berita: () => brArr.length, tokoh: () => tkArr.length, proyek: () => pdArr.length, skema: () => pdArr.length};
  const hampa = noun => { const tot = (TOTAL_NOUN[noun] || (() => 0))();
    return `<div class="ak-hampa2"><p class="ak-khampa">${GL.r ? `Belum ada ${esc(noun)} untuk ${esc(namaGL())}.` : `Tidak ada ${esc(noun)} yang cocok dengan saringan ini.`}${tot ? ` ${angka(tot)} ${esc(noun)} tersedia tanpa saringan ini.` : ""}</p><div class="ak-pil">${GL.r ? '<button type="button" class="ak-rbtn ak-rbtn-b" data-semuasektor="1">Tampilkan semua sektor</button>' : ""}<button type="button" class="ak-rbtn" data-hapussaring="1">Hapus semua saringan</button></div></div>`; };
  /* ----- pengalih tampilan ----- */
  const VIEW = {
    dunia: [window.JM.t("dir.tab.dunia"), '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'],
    pakar: ["Orang", IK_ORANG], lembaga: ["Organisasi", IK_GEDUNG], proyek: ["Proyek", '<path d="M3 21V9l6 4V9l6 4V5h6v16z"/>'], regulasi: ["Regulasi", IKJ], wilayah: ["Wilayah", IKON_PIN], inovasi: ["Inovasi", KAT.inovasi[1]], sistem_data: ["Sistem data", '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'], pendanaan: ["Pendanaan", IK_UANG], pustaka: ["Pustaka", IKJ], berita: ["Berita", '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 16h4"/>'], riset: ["Riset", '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 17v-3M12 17v-6M15 17v-2"/>'], kejadian: ["Topik", '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>'],
    pusat: ["Pusat studi", '<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6M8 10h.01M16 10h.01"/>'], pakar_riset: ["Pakar", IK_ORANG], hibah: ["Hibah riset", IK_UANG], dataset: ["Dataset", '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'], aset_ik: ["Aset riset", '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>']};
  /* Tab Jurnal disembunyikan 30 Okt 2026: jurnal kini tampil di profil kampus/lembaga penerbitnya (jurnalKampus). Pulihkan tab:
     jurnal: ["Jurnal", IKJ] di VIEW dan jurnal: ["jurnal", bangunJur, d => Array.isArray(d) && d.length] di MUAT. */
  /* Pengadaan kajian disembunyikan atas permintaan pemilik 30 Okt 2026. Pulihkan: tambah lagi ke VIEW dan MUAT
     pengadaan: ["Pengadaan kajian", '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>'] dan pengadaan: ["pengadaan", bangunPeng, d => Array.isArray(d) && d.length] */
  DATA.wilayah = Promise.resolve([{}]); DATA.dunia = Promise.resolve([{}]);
  const MUAT = {dunia: ["dunia", p => import("/dunia.js").then(m => m.pasangPemain(p, {awal: "organisasi"})), () => true], proyek: ["proyek", bangunProyekBaru, d => Array.isArray(d) && d.length], regulasi: ["regulasi", bangunRegulasi, d => Array.isArray(d?.baris) && d.baris.length], pendanaan: ["pendanaan", bangunDana, d => Array.isArray(d?.pendanaan ?? d) && (d?.pendanaan ?? d).length], wilayah: ["wilayah", bangunWilayah, () => true], pustaka: ["dokumen", bangunPustaka, d => Array.isArray(d?.dokumen ?? d) && (d?.dokumen ?? d).length > 0], berita: ["berita", bangunBerita, d => Array.isArray(d?.berita ?? d) && (d?.berita ?? d).length], tokoh: ["tokoh", bangunTokoh, d => Array.isArray(d?.tokoh ?? d) && (d?.tokoh ?? d).length], sistem_data: ["sistem_data", bangunSd, d => Array.isArray(d?.sistem ?? d) && (d?.sistem ?? d).length], inovasi: ["inovasi", bangunInovasi, d => Array.isArray(d?.inovasi ?? d) && (d?.inovasi ?? d).length], lembaga: ["lembaga", bangunLembaga, d => Array.isArray(d?.lembaga ?? d) && (d?.lembaga ?? d).length], riset: ["riset", (p, d) => { indeksRiset(d); bangunRiset(p); }, d => Array.isArray(d) && d.length], kejadian: ["topik_riset", bangunKej, d => Array.isArray(d?.kejadian) && d.kejadian.length],
    pusat: ["pusat_studi", bangunPs, d => Array.isArray(d) && d.length],
    pakar_riset: ["pakar_riset", bangunPakarRiset, d => Array.isArray(d) && d.length], hibah: ["hibah_riset", bangunHibahRiset, d => Array.isArray(d) && d.length], dataset: ["dataset_riset", bangunDatasetRiset, d => Array.isArray(d) && d.length]};
  const sudah = {}, MODUL_VIEW = {lembaga: "lembaga", inovasi: "inovasi", sistem_data: "sistem_data", pendanaan: "pendanaan", pustaka: "pustaka", berita: "pustaka", riset: "riset", kejadian: "riset", pusat: "riset", pakar_riset: "riset", hibah: "riset", dataset: "riset", proyek: "proyek", regulasi: "regulasi", wilayah: "wilayah"};   // view -> modul malas; view muka (tokoh) tinggal di inti
  let tampilSkrg = "pakar";
  const bacaTampil = () => { try { const v = localStorage.getItem(TAMPIL_KEY); return RUMAH[v] ? null : v; } catch (e) { return null; } };
  /* tab yang datanya gagal/kosong hilang dari bilah (tanpa kotak galat); sub-tab yang gagal dilepas, tab tanpa sub-tab tersisa jatuh ke Orang */
  function sembunyiTab(view) {
    const tab = TABS.find(k => k === view || (SUBTAB[k] || []).some(x => x[2] === view)); if (!tab || tab === "pakar" || tab === "lembaga") return;
    const sisa = (SUBTAB[tab] || []).filter(x => x[2] !== view); SUBTAB[tab] && (SUBTAB[tab] = sisa);
    if (sisa.length) { if (tabSkrg === tab && tampilSkrg === view) tampil(tab, sisa[0][0]); return; }
    const b = $("akTampil").querySelector(`[data-t="${tab}"]`); if (b) b.hidden = true; if (tabSkrg === tab) tampil("pakar");
  }
  const TAB_DATA = ["inovasi", "riset", "sistem_data", "pendanaan", "pustaka"];
  const tabAda = tab => { const m = MUAT[tab]; return m ? ambilData(m[0]).then(d => { try { return !!m[2](d); } catch (e) { return false; } }) : Promise.resolve(false); };
  function bukaView(v) {
    const [nama, bangun, sah] = MUAT[v], p = $("akv-" + v);
    if (sudah[v]) return;
    sudah[v] = true; p.innerHTML = hantuHtml;
    const gagal = () => { delete sudah[v]; p.replaceChildren(); sembunyiTab(v); };
    const mod = MODUL_VIEW[v];   // modul view (JS + CSS) dimuat bersamaan dengan datanya; kerangka hantu tampil sampai keduanya siap
    Promise.all([ambilData(nama), mod ? muatModul(mod) : null]).then(([d]) => { if (!sah(d)) { gagal(); return; } nanti(() => { try { p.replaceChildren(); bangun(p, d); segarSektor(); } catch (e) { console.error(e); delete sudah[v]; p.replaceChildren(); sembunyiTab(v); } }); }).catch(e => { console.error(e); gagal(); });
  }
  function pasangTampil(v, sub) {
    muatLogoPem(); pasangCari(); nanti(() => siapGraf().then(() => { if ($("akLL") && lbHasil.length) gambarLb(false); if ($("akPjL") && typeof gambarPj === "function") gambarPj(false); if ($("akPdStack") && reStk) reStk(); })); nanti(muatGrafLogo); nanti(muatFotoPakar); nanti(muatStrat); nanti(muatDiaspora); nanti(muatBFoto); nanti(muatLambang); nanti(muatLogoPem);
    segarSektor(); $("akSektor").hidden = false;
    $("akSektor").addEventListener("click", e => { const b = e.target.closest("button[data-r]"); if (!b) return; const k = b.dataset.r, baru = new Set(GL.set); if (!k) baru.clear(); else baru.has(k) ? baru.delete(k) : baru.add(k);
      document.querySelectorAll("#akSektor button[data-r]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.r === "" ? !baru.size : baru.has(x.dataset.r)))); nanti(() => setSektorSet([...baru])); });
    $("akPkSeg").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (b) pilihKelompok(b.dataset.v); });
    $("akTampil").innerHTML = TABS.map(k => `<button type="button" data-t="${k}" aria-pressed="false">${ikon(VIEW[k][1], "currentColor")}${TAB_LABEL[k] || VIEW[k][0]}</button>`).join("");
    TAB_DATA.forEach(k => { const b = $("akTampil").querySelector(`[data-t="${k}"]`); if (b) b.hidden = true; if (k !== "pustaka") tabAda(k).then(ok => { if (ok && b) b.hidden = false; }); });   // tab data muncul hanya bila datanya termuat
    $("akSubTab").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (b) tampil(tabSkrg, b.dataset.v); });
    document.querySelectorAll(".ak-tabpanah").forEach(b => b.addEventListener("click", () => $("akTampil").scrollBy({left: +b.dataset.d * 220, behavior: "smooth"})));
    $("akTampil").hidden = false;
    $("akTampil").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (b) tampil(b.dataset.t); });
    periksaSub();
    /* lembar yang paling sering dibuka dari muka (tokoh, pakar, panel Terhubung) dihangatkan saat peramban senggang supaya klik pertama tidak menunggu jaringan */
    (globalThis.requestIdleCallback || (f => setTimeout(f, 1500)))(() => { for (const m of ["tokoh", "rinci", "terhubung"]) muatModul(m).catch(() => {}); });
    const tujuan = VIEW[v] || LAMA[v] ? v : "pakar", tabT = (LAMA[tujuan] || [tujuan])[0];
    if (tabT === "pustaka") { location.replace("/pustaka"); return; }   /* pemilik 8 Nov 2026: Pustaka satu rumah di /pustaka */
    if (TAB_DATA.includes(tabT)) tabAda(tabT).then(ok => tampil(ok ? tujuan : "pakar", ok ? sub : "")); else tampil(tujuan, sub);   // tautan ke tab tanpa data jatuh ke Orang
  }
  const INTRO = {};   // kalimat pembuka dimatikan (pemilik 30 Okt 2026)
  function setBuka(v) { const el = $("akBuka"); if (el) el.hidden = true; return; /* kalimat pembuka dihilangkan atas permintaan pemilik 30 Okt 2026; pulihkan: hapus baris ini */ const t = INTRO[v]; if (!t) { el.hidden = true; return; } if (typeof t === "string") { el.textContent = t + "."; el.hidden = false; return; }
    el.textContent = t[0] + "."; el.hidden = false; ambilData(t[1]).then(d => { const a = dlist(Array.isArray(d) ? d : d && Object.values(d).find(Array.isArray)), tg = a.map(x => String(x?.diperiksa || "")).filter(Boolean).sort().pop(); if (tampilSkrg === v) el.textContent = t[0] + (tg ? `; diperiksa ${tglID(tg)}` : "") + "."; }); }
  /* 8 tab utama; Pustaka dan Riset punya sub-tab. ?tampil= lama (berita, riset, kejadian, pusat, aset) diarahkan ke tab+sub baru */
  const TABS = ["pakar", "lembaga", "inovasi", "riset", "sistem_data", "pendanaan", "pustaka"], TAB_LABEL = {riset: "Riset", pakar: "Orang", lembaga: "Organisasi"};
  const SUBTAB = {pustaka: [["dok", "Dokumen", "pustaka"], ["buku", "Buku", "pustaka"], ["berita", "Berita", "berita"]], riset: [["riset", "Riset", "riset"], ["jejak-isu", "Topik", "kejadian"], ["pusat", "Pusat studi", "pusat"], ["aset", "Aset riset", "pusat"], ["pakar-riset", "Pakar", "pakar_riset"], ["hibah", "Hibah riset", "hibah"], ["dataset", "Dataset", "dataset"]]};
  const LAMA = {berita: ["pustaka", "berita"], riset: ["riset", "riset"], kejadian: ["riset", "jejak-isu"], "jejak-isu": ["riset", "jejak-isu"], pusat: ["riset", "pusat"], aset: ["riset", "aset"], pustaka: ["pustaka", "dok"], buku: ["pustaka", "buku"], dokumen: ["pustaka", "dok"], tokoh: ["pakar", ""]};
  let tabSkrg = "pakar";
  /* sub-tab yang datanya kosong dilepas dari bilah; tiap tab dan sub-tab berikon 18px */
  const SUB_DATA = {dok: "dokumen", buku: "buku", berita: "berita", riset: "riset", "jejak-isu": "topik_riset", pusat: "pusat_studi", aset: "aset_riset", "pakar-riset": "pakar_riset", hibah: "hibah_riset", dataset: "dataset_riset"};
  const adaIsi = d => Array.isArray(d) ? d.length > 0 : !!d && typeof d === "object" && Object.values(d).some(v => Array.isArray(v) && v.length);
  const ikSub = (tab, v) => ikon((VIEW[v] || VIEW[tab] || VIEW.pakar)[1], "currentColor");
  const gambarSub = sub => { const sl = SUBTAB[tabSkrg], b = $("akSubTab"); b.hidden = !sl || sl.length < 2; if (sl) b.innerHTML = sl.map(([k, l, v]) => `<button type="button" data-v="${k}" aria-pressed="${k === sub}">${ikSub(tabSkrg, k === "aset" ? "aset_ik" : v)}${l}</button>`).join(""); };
  function periksaSub() { for (const tab of Object.keys(SUBTAB)) for (const [k] of SUBTAB[tab].slice()) ambilData(SUB_DATA[k]).then(d => { if (adaIsi(d)) return; const sl = SUBTAB[tab]; if (!sl || sl.length < 2) return; SUBTAB[tab] = sl.filter(x => x[0] !== k);
    if (tabSkrg === tab) { const ada = SUBTAB[tab].some(x => x[0] === (new URL(location.href).searchParams.get("sub"))); ada ? gambarSub(new URL(location.href).searchParams.get("sub")) : tampil(tab, SUBTAB[tab][0][0]); } }); }
  const sinkron = (id, val, n = 0) => { const b = document.querySelector(`#${id} [data-v="${val}"]`); if (b) { if (b.getAttribute("aria-pressed") !== "true") b.click(); } else if (n < 40) setTimeout(() => sinkron(id, val, n + 1), 150); };
  /* urutan: tab utama, sub-tab (sub-tab di dalam panel ikut dihitung), baru pilihan sektor */
  /* segmen sub-tampilan tiap view (Peta/Daftar/Proyek mitra, Skema/Proyek/Negara donor, dst.) dipindah ke wadah kepala navy, hanya yang view aktif tampil; panel sektor tetap di bawah kepala */
  /* pilihan sektor hanya tampil di tab yang benar-benar disaringnya; Riset daerah punya chip sektor sendiri, Aset riset, Pusat studi, dan Wilayah tidak disaring */
  const SEKTOR_VIEW = new Set(["pakar", "proyek", "pustaka", "dok", "buku", "berita"]);
  function letakSektor() { const bp = document.querySelector(".ak-bpanel"), ak = document.querySelector(".ak"), nav = document.querySelector(".ak-kepala-nav"); if (!bp || !ak || !nav) return;
    document.querySelectorAll("[id^=akv-]").forEach(v => { const f = v.firstElementChild; if (f?.matches?.(".ak-seg")) { const vw = v.id.slice(4); nav.querySelectorAll(`[data-hero-view="${vw}"]`).forEach(lama => lama.remove()); if (f.id) nav.querySelectorAll(`#${CSS.escape(f.id)}`).forEach(lama => lama.remove());   // panel digambar ulang: segmen lama dibuang, jangan menumpuk
      f.dataset.heroView = vw; f.classList.remove("ak-segmeng"); nav.append(f); } });
    nav.querySelectorAll("[data-hero-view]").forEach(e => { e.hidden = e.dataset.heroView !== tampilSkrg; });
    if (ak.firstElementChild !== bp) ak.prepend(bp);
    bp.hidden = !SEKTOR_VIEW.has(tampilSkrg);   // satu-satunya penentu visibilitas panel sektor
    if (bp.hidden && GL.set.size) nanti(() => { if (bp.hidden && GL.set.size) setSektorSet([]); }); }   // panel tersembunyi = saringan sektor dilepas, ?sektor= tidak terbawa ke tab lain
  /* panel diisi asinkron: tiap kali isi panel tingkat atas berganti, letak pilihan sektor dihitung ulang */
  const amatPanel = new MutationObserver(() => letakSektor());
  document.querySelectorAll("[id^=akv-]").forEach(v => amatPanel.observe(v, {childList: true}));
  function tampil(v, sub) {
    if (sub === "analisa") sub = "daftar"; if (v === "lembaga" && sub === "proyek") { v = "pendanaan"; sub = "proyek"; PD.sub = "proyek"; }
    const [tab, sb] = LAMA[v] || [v, ""], sl = SUBTAB[tab]; sub = sub || sb; if (sl && !sl.some(x => x[0] === sub)) sub = sl[0][0];
    const view = sl ? sl.find(x => x[0] === sub)[2] : tab; tabSkrg = tab;
    tampilSkrg = view;
    $("akTampil").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.t === tab)));
    $("akTampil").querySelector(`[aria-pressed=true]`)?.scrollIntoView({block: "nearest", inline: "center"});
    gambarSub(sub);
    $("akIsi").hidden = view !== "pakar";
    Object.keys(MUAT).forEach(k => { $("akv-" + k).hidden = k !== view; });
    nanti(() => { dpSegarkan(); setBuka(view); segarSektor(); if (view === "pakar" && saringKotor) { saringKotor = false; saring(); } });
    try { const u = new URL(location.href); if (tab === "pakar") u.searchParams.delete("tampil"); else u.searchParams.set("tampil", tab); sl ? u.searchParams.set("sub", sub) : u.searchParams.delete("sub"); history.replaceState(null, "", u); localStorage.setItem(TAMPIL_KEY, tab); } catch (e) {}
    pasangPkSeg(view); letakSektor(); { const bp = document.querySelector(".ak-bpanel"); if (bp) bp.classList.toggle("ak-sembunyi", view === "wilayah"); } if (view !== "pakar") nanti(async () => { await bukaView(view); letakSektor(); });
    if (sub === "dok" || sub === "buku") sinkron("akPuS", sub); else if (sub === "pusat" || sub === "aset") sinkron("akPS", sub);
  }

  /* ----- baru bulan ini: pil di kartu dan saringan ----- */
  async function muatBaru() {
    const d = await ambilData("baru"), ids = dlist(d?.baru).filter(id => peta.has(id));
    if (!ids.length) return;
    baruSet = new Set(ids); $("akBaruN").textContent = angka(ids.length); $("akBaruTog").hidden = false; gambar(false);
  }
  document.addEventListener("click", e => {
    if (e.target.closest("[data-semuasektor]")) { e.stopPropagation(); nanti(() => setSektor("")); return; }
    if (e.target.closest("[data-hapussaring]")) { e.stopPropagation(); nanti(() => setSektor("")); return; }
    const sl = e.target.closest("[data-salin]"); if (sl) { e.stopPropagation(); try { navigator.clipboard.writeText(sl.dataset.salin); sl.classList.add("ok"); setTimeout(() => sl.classList.remove("ok"), 1200); } catch (er) {} return; }
    const pm = e.target.closest("[data-pelmore]"); if (pm) { e.stopPropagation(); pm.nextElementSibling.hidden = false; pm.remove(); return; }
    const rp = e.target.closest("[data-rpn]"); if (rp) { e.stopPropagation(); nanti(() => setSektor(rp.dataset.rpn)); return; }
    const tki = e.target.closest("[data-tkid]"); if (tki) { e.stopPropagation(); const x = tkArr.find(t => t.id === tki.dataset.tkid); if (x) sheetTk(x); return; }
    const lbk = e.target.closest("[data-lb]"); if (lbk && !lbk.closest("#akSheet")) { e.stopPropagation(); (async () => { if (!lbArr.length) { const l = await ambilData("lembaga"); if (l) indeksLb(l); } const x = lbMap.get(lbk.dataset.lb); if (x) bukaLb(x); })(); return; }
    const fq = e.target.closest("[data-fq]"); if (fq) { e.stopPropagation(); const i = document.querySelector(".ak-tampilan:not([hidden]) input[type=search]") || (!$("akIsi").hidden && $("akQ")); if (i) { i.value = fq.dataset.fq; i.dispatchEvent(new Event("input", {bubbles: true})); i.scrollIntoView({block: "center"}); } return; }
    const tl = e.target.closest("a.ak-prod-tl"); if (tl) { e.preventDefault(); const x = inHasil[+tl.dataset.in]; if (x) sheetIn(x); return; }
    if (e.target.closest("a,button,.ak-pilih")) return;
    const c = e.target.closest("[data-in],[data-inid],[data-sd],[data-sk],[data-href]"); if (!c) return;
    if (c.dataset.href) { window.open(c.dataset.href, "_blank", "noopener"); return; }
    if (c.dataset.inid) { (async () => { let x = inArr.find(y => y.id === c.dataset.inid); if (!x) { const d = await ambilData("inovasi"); x = dlist(Array.isArray(d) ? d : d?.inovasi).find(y => y.id === c.dataset.inid); } if (x) sheetIn(x); })(); return; }
    if (c.dataset.in != null) { const x = inHasil[+c.dataset.in]; if (x) sheetIn(x); } else if (c.dataset.sd) { (async () => { let x = sdArr.find(y => y.id === c.dataset.sd); if (!x) { const d = await ambilData("sistem_data"); x = dlist(Array.isArray(d) ? d : d?.sistem).find(y => y.id === c.dataset.sd); } if (x) { sheetSd(x); } })(); } else { (async () => { let x = pdArr.find(y => y.id === c.dataset.sk); if (!x) { const d = await ambilData("pendanaan"); x = dlist(Array.isArray(d) ? d : d?.pendanaan).find(y => y.id === c.dataset.sk); } if (x) lembarSkema(x); })(); } }, true);
  document.addEventListener("load", e => { const i = e.target; if (i.tagName === "IMG" && i.closest?.(".ak-pinlogo") && (i.naturalWidth < 10 || i.naturalHeight < 10)) i.remove(); }, true);
  document.addEventListener("click", e => { const k = e.target.closest?.("[data-ket]"); if (k && !e.target.closest("a, button")) k.classList.toggle("terbuka"); });
  document.addEventListener("error", e => {
    if (e.target.tagName === "IMG" && e.target.classList?.contains("ak-lw")) { const sp = document.createElement("span"); sp.className = "ak-lw ak-lw0"; sp.style.cssText = `width:${e.target.width}px;height:${e.target.width}px`; sp.innerHTML = ikon(IKON_PIN, "currentColor"); e.target.replaceWith(sp); return; } if (e.target.matches?.(".ak-prod-foto")) e.target.remove(); }, true);   /* foto gagal muat: kembali ke area warna sektor */
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[data-in],[data-inid],[data-sd],[data-sk],[data-href],[data-lb].ak-bkr,article[data-bk]")) { e.preventDefault(); e.target.click(); } });
  document.addEventListener("click", e => {
    const pk = e.target.closest("[data-pk]"); if (pk) { const o = peta.get(pk.dataset.pk); if (o) buka(o); return; }
    const tks = e.target.closest("[data-tks]"); if (tks) { const x = tkArr.find(y => y.id === tks.dataset.tks); if (x) sheetTk(x); return; }
    const wl = e.target.closest("[data-wl],[data-wlbuka]"); if (wl) { location.assign("/wilayah?prov=" + encodeURIComponent(String(wl.dataset.wlbuka || wl.dataset.wl).split("|")[0])); return; }
    const bt = e.target.closest("[data-brt]"); if (bt) { lihatBerita(bt.dataset.brt); return; }
    const rw = e.target.closest("[data-rw]"); if (rw) { const [p, k] = rw.dataset.rw.split("|"); tutup(); setWilRiset(p, k || ""); tampil("riset"); }
  });
  let prArr = [], prHasil = [], prPeta = null;
  const selectIsi = (id, semuaTeks, rows) => `<label class="ak-sel"><span class="sr">${esc(semuaTeks)}</span><select data-ikon="topik" id="${id}" title="${esc(semuaTeks)}"><option value="">${esc(semuaTeks)}</option>${rows.map(([v, c]) => `<option value="${esc(v)}">${esc(kapital(String(v)))} (${angka(c)})</option>`).join("")}</select></label>`;

  /* ----- TERHUBUNG: tetangga di graf.json dikelompokkan per relasi, tiap kelompok baris kaya ----- */
  let GRAF = null;
  const siapGraf = () => GRAF ||= ambilData("graf").then(g => { const adj = new Map(); if (g?.sisi) for (const [a, b, rel, src] of g.sisi) { (adj.get(a) || adj.set(a, []).get(a)).push({to: b, rel, src, out: true}); (adj.get(b) || adj.set(b, []).get(b)).push({to: a, rel, src, out: false}); } return (GRAFNOW = {simpul: g?.simpul || {}, adj}); });
  const JENIS_NODE = {pakar: "Pakar", lembaga: "Lembaga", organisasi: "Organisasi", buku: "Buku", kampus: "Kampus", proyek: "Proyek", dokumen: "Dokumen", inovasi: "Inovasi", sistem: "Sistem data", dana: "Skema dana", jurnal: "Jurnal", aset: "Aset riset", tokoh: "Tokoh", paten: "Paten"};
  const ATTR_NODE = {L: id => `data-lb="${esc(id)}"`, P: id => `data-pk="${esc(id)}"`, T: id => `data-tkid="${esc(id)}"`, K: id => `data-kp="${esc(id)}"`, I: id => `data-inid="${esc(id)}"`, S: id => `data-sd="${esc(id)}"`, D: id => `data-sk="${esc(id)}"`, G: id => `data-g="${esc("G:" + id)}"`};
  /* Riwayat dengan METI: rute /api/riwayat (PG, AD, SA) milik modul lain; belum dihubungkan di F0 */
  /* RIWAYAT DENGAN METI (internal, lapis pengurus): GET/POST /api/riwayat, PATCH/DELETE /api/riwayat/:id (DT 4.3); gagal/403/404 = bagian disembunyikan */
  const RW_JENIS = ["undangan", "narasumber", "audiensi", "mou", "sponsor", "kegiatan", "kerja-sama", "keanggotaan", "lainnya"];
  const rwBaris = r => `<li class="ak-rw-b" data-rwid="${esc(r.id)}"><span class="ak-rw-t">${esc(tglID(r.tanggal) || r.tanggal)}${r.tanggal_selesai ? ` - ${esc(tglID(r.tanggal_selesai))}` : ""}</span><div><div class="ak-pil"><em class="ak-izin">${esc(kapital(String(r.jenis || "").replace(/-/g, " ")))}</em></div><b>${esc(r.judul)}</b>${r.catatan ? `<p class="ak-ket">${esc(r.catatan)}</p>` : ""}${r.penilaian ? `<small class="ak-lper">${esc(t("dir.riwayat.nilai"))} ${angka(r.penilaian)}/5</small>` : ""}</div>${r.milik ? `<button type="button" class="ak-ib" data-rwhapus="${esc(r.id)}" title="${esc(t("dir.riwayat.hapus"))}" aria-label="${esc(t("dir.riwayat.hapus"))}">${ikon('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', "currentColor")}</button>` : ""}</li>`;
  const rwForm = eid => `<form class="ak-rw-f" data-rweid="${eid}"><select data-ikon="jenis" name="jenis" aria-label="${esc(t("dir.riwayat.jenis"))}">${RW_JENIS.map(k => `<option value="${k}">${esc(kapital(k.replace(/-/g, " ")))}</option>`).join("")}</select>
      <input type="date" name="tanggal" required aria-label="${esc(t("dir.riwayat.tanggal"))}"><input type="date" name="tanggal_selesai" aria-label="${esc(t("dir.riwayat.selesai"))}">
      <input type="text" name="judul" required maxlength="200" placeholder="${esc(t("dir.riwayat.judul"))}" aria-label="${esc(t("dir.riwayat.judul"))}">
      <select data-ikon="status" name="penilaian" aria-label="${esc(t("dir.riwayat.nilai"))}"><option value="">${esc(t("dir.riwayat.tanpaNilai"))}</option>${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${n}</option>`).join("")}</select>
      <textarea name="catatan" maxlength="2000" rows="2" placeholder="${esc(t("dir.riwayat.catatan"))}" aria-label="${esc(t("dir.riwayat.catatan"))}"></textarea><button type="submit" class="ak-tbl">${esc(t("dir.riwayat.simpan"))}</button><span class="ak-rw-msg" role="status"></span></form>`;
  async function riwayatDi(key, el) {
    if (!stafSunting() || !el) return; const eid = eidDari(key); if (eid == null) return;
    let d = null; try { const r = await apiJ("/api/riwayat?target=" + eid); if (!r.ok) return; d = await r.json(); } catch (e) { return; }
    const a = dlist(Array.isArray(d) ? d : d?.riwayat);
    el.querySelector(".ak-rwmeti")?.remove();
    el.insertAdjacentHTML("beforeend", `<section class="ak-bg ak-rwmeti" data-rwk="${esc(key)}"><h3><i class="ak-kotak"></i>${esc(t("dir.riwayat.judulBagian"))} <small class="ak-hit">${angka(a.length)}</small><span class="ak-izin contoh" title="${esc(t("dir.riwayat.internalTip"))}">${esc(t("dir.riwayat.internal"))}</span></h3>
      ${a.length ? `<ol class="ak-rw-l">${a.map(rwBaris).join("")}</ol>` : `<p class="ak-ket">${esc(t("dir.riwayat.kosong"))}</p>`}
      <details class="ak-rw-tambah"><summary>${esc(t("dir.riwayat.tambah"))}</summary>${rwForm(eid)}</details></section>`);
  }
  document.addEventListener("submit", async e => { const f = e.target.closest(".ak-rw-f"); if (!f) return; e.preventDefault();
    const v = Object.fromEntries(new FormData(f)), msg = f.querySelector(".ak-rw-msg"), sec = f.closest(".ak-rwmeti"), body = {target_id: +f.dataset.rweid, jenis: v.jenis, tanggal: v.tanggal, judul: v.judul, catatan: v.catatan || null, penilaian: v.penilaian ? +v.penilaian : null};
    if (v.tanggal_selesai) body.tanggal_selesai = v.tanggal_selesai;
    msg.textContent = t("dir.memuat"); f.querySelector("button").disabled = true;
    try { const r = await apiJ("/api/riwayat", "POST", body); if (!r.ok) throw new Error("x"); riwayatDi(sec.dataset.rwk, sec.parentElement); }
    catch (er) { msg.textContent = t("dir.galat"); f.querySelector("button").disabled = false; } });
  document.addEventListener("click", async e => { const b = e.target.closest("[data-rwhapus]"); if (!b || !confirm(t("dir.riwayat.konfirmasiHapus"))) return;
    const r = await apiJ("/api/riwayat/" + encodeURIComponent(b.dataset.rwhapus), "DELETE").catch(() => null); if (r?.ok) b.closest(".ak-rw-b").remove(); });
  function sheetG(gid) { const nama = gid; siapGraf().then(async G => { const v = G.simpul[gid]; if (!v) return; bukaSheet("detail", `<div class="ak-dkepala"><div class="ak-dk-atas">${lgoIkon(v.logo && urlOkLogo(v.logo) ? [v.logo] : [], IK_GEDUNG, "var(--data1)")}<div class="ak-nama"><h2 id="akSJudul">${esc(v.n)}</h2><p>Organisasi</p></div></div></div>`, () => ""); $("akSheet").dataset.k = ""; terhubungDi(gid); }); }
  /* ----- satu kotak cari untuk semua tab: indeks dimuat malas sekali, tanpa diakritik, hasil dikelompokkan per jenis ----- */
  const nrmCari = t => String(t ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
  let CARI_IDX = null, cariAktif = -1;
  const siapCari = () => CARI_IDX ||= (async () => {
    const [tk, lb, inv, sd, pd, dk, bk, br] = await Promise.all(["tokoh", "lembaga", "inovasi", "sistem_data", "pendanaan", "dokumen", "buku", "berita"].map(ambilData));
    const L = (d, k) => dlist(Array.isArray(d) ? d : d?.[k]), I = [], tambah = (t, id, n, extra, kota, sumber) => I.push({t, id, n, ex: extra, k: kota || "", s: nrmCari([n, extra, kota, sumber].filter(Boolean).join(" "))});
    L(tk, "tokoh").forEach(x => { tambah("tokoh", x.id, x.nama, x.peran, x.lembaga, strs(x.sektor).join(" ")); I[I.length - 1].pid = x.pakar_id || ""; });
    L(lb, "lembaga").forEach(x => tambah("lembaga", x.id, x.nama, (KAT[x.kategori] || [x.kategori])[0], x.kab || (x.prov ? provT(x.prov) : ""), [x.singkatan, ...strs(x.alias), ...strs(x.bidang)].join(" ")));
    L(inv, "inovasi").forEach(x => tambah("inovasi", x.id, x.nama, kapital(x.jenis || ""), "", [x.singkatan, dlist(x.pembuat)[0]?.nama, ...strs(x.sektor)].join(" ")));
    L(sd, "sistem").forEach(x => tambah("sistem_data", x.id, x.nama, "Sistem data", "", [x.kepanjangan, x.pemilik].join(" ")));
    L(pd, "pendanaan").forEach(x => tambah("pendanaan", x.id, x.nama, kapital(x.jenis || x.jenis_entri || ""), "", x.pemberi));
    L(dk, "dokumen").forEach(x => tambah("dokumen", x.id, x.judul, kapital(x.jenis || "Dokumen"), x.tahun ? String(x.tahun) : "", x.penerbit));
    L(bk, "buku").forEach(x => tambah("buku", x.id, x.judul, "Buku", x.tahun ? String(x.tahun) : "", [x.penerbit, x.subjudul].join(" ")));
    L(br, "berita").forEach(x => tambah("berita", x.id || x.url, x.judul, x.media || x.sumber_nama || "Berita", "", ""));
    Object.entries(PROV).forEach(([k, v]) => tambah("wilayah", k, v, "Provinsi", "", ""));
    Object.entries(perK || {}).forEach(([k, c]) => tambah("kampus", k, k, `${angka(c)} pakar`, "", kampusInfo[k]?.kota));
    return I; })();
  function pasangCari() {
    const inp = $("akCari"), box = $("akCariPanel"); let tm = 0;
    inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => nanti(() => jalankanCari(inp.value)), 120); });
    inp.addEventListener("focus", () => { siapCari(); if (inp.value.trim().length >= 2 && box.innerHTML) box.hidden = false; });
    const butir = () => [...box.querySelectorAll("[data-cr],[data-crall]")];
    const tandaiAktif = () => { const a = butir(); a.forEach((e, i) => e.classList.toggle("aktif", i === cariAktif)); a[cariAktif]?.scrollIntoView({block: "nearest"}); };
    inp.addEventListener("keydown", e => { const a = butir();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!a.length) return; cariAktif = (cariAktif + (e.key === "ArrowDown" ? 1 : -1) + a.length) % a.length; tandaiAktif(); }
      else if (e.key === "Enter") { const el = a[cariAktif] || a[0]; if (el) { e.preventDefault(); el.click(); } }
      else if (e.key === "Escape") { box.hidden = true; inp.blur(); } });
    box.addEventListener("click", e => { const h = e.target.closest("[data-cr]"); if (h) { if (e.target.closest("button[data-lb]")) return; const [t, ...r] = h.dataset.cr.split("|"); bukaHasilCari(t, r.join("|"), inp.value.trim()); return; }
      const all = e.target.closest("[data-crall]"); if (all) { const [t, ...r] = all.dataset.crall.split("|"); bukaHasilCari(t, null, r.join("|")); } });
    document.addEventListener("click", e => { if (!e.target.closest(".ak-cari-besar")) box.hidden = true; });
    document.addEventListener("keydown", e => { if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && !document.activeElement?.isContentEditable) { e.preventDefault(); inp.focus(); inp.select(); } });
  }
  /* catatan orang (riwayat, pendidikan, kiprah, tautan) dimuat di awal supaya lembar pakar langsung memuatnya */
  const muatTokohAwal = async () => { if (tkArr.length) return; const d = await ambilData("tokoh"); tkArr = dlist(Array.isArray(d) ? d : d?.tokoh).filter(x => x && x.id && x.nama).map(x => Object.assign(x, {_cari: [x.nama, x.peran, x.lembaga, x.institusi, x.negara, ...dlist(x.afiliasi).map(a => a.nama_lembaga)].filter(Boolean).join(" ").toLowerCase()})); };
  async function mulai() {
    $("akMuat").innerHTML = '<div class="ak-hantu"></div>'.repeat(6);
    const galat = t => { $("akMuat").textContent = ""; $("akGalat").textContent = t; $("akGalat").hidden = false; };
    let r;
    try { r = await fetch("/api/direktori", {credentials: "same-origin"}); } catch (e) { galat("Gagal memuat data. Periksa koneksi lalu muat ulang halaman."); return; }
    $("akMuat").textContent = "";
    if (r.status === 401) { $("akMasuk").hidden = false; return; }
    if (!r.ok) { galat((await r.json().catch(() => ({}))).galat || `Gagal memuat (${r.status})`); return; }
    const d = await r.json();
    /* nama instansi pemerintah Indonesia dari OpenAlex masih berbahasa Inggris: tampilkan nama resminya */
    const INDO = {"Ministry of Public Works, Republic of Indonesia": "Kementerian Pekerjaan Umum", "Ministry of Public Works and Housing": "Kementerian Pekerjaan Umum", "Ministry of Environment and Forestry, Republic of Indonesia": "Kementerian Lingkungan Hidup dan Kehutanan", "Ministry of Environment and Forestry": "Kementerian Lingkungan Hidup dan Kehutanan", "Ministry of Agriculture": "Kementerian Pertanian", "Indonesian Agency for Agricultural Research and Development": "Badan Litbang Pertanian", "National Nuclear Energy Agency of Indonesia": "Badan Tenaga Nuklir Nasional", "Indonesian Oil Palm Research Institute": "Pusat Penelitian Kelapa Sawit", "Ministry of Finance": "Kementerian Keuangan", "Ministry of Education and Culture": "Kementerian Pendidikan dan Kebudayaan", "Ministry of Religious Affairs": "Kementerian Agama", "Ministry of Population and Family Planning": "Badan Kependudukan dan Keluarga Berencana Nasional", "Ministry of Research, Technology and Higher Education": "Kementerian Riset, Teknologi, dan Pendidikan Tinggi", "Indonesian Pediatric Society": "Ikatan Dokter Anak Indonesia", "National Institute of Science and Technology": "Institut Sains dan Teknologi Nasional", "Pertamina (Indonesia)": "Pertamina", "PT. Riset Perkebunan Nusantara": "Riset Perkebunan Nusantara", "Sekolah Tingi Pertanian Kutai Timur": "Sekolah Tinggi Pertanian Kutai Timur", "Tamansiswa Palembang University": "Universitas Tamansiswa Palembang", "Southeast Asian Regional Centre for Tropical Biology": "SEAMEO BIOTROP", "Gatot Soebroto Army Hospital": "Rumah Sakit Pusat Angkatan Darat Gatot Soebroto", "Informatics and Business Institute Darmajaya": "Institut Informatika Dan Bisnis Darmajaya", "Widya Karya Catholic University": "Universitas Katolik Widya Karya", "Sunan Kalijaga State Islamic University Yogyakarta": "Universitas Islam Negeri Sunan Kalijaga", "Manado State University": "Universitas Negeri Manado", "Mercu Buana University": "Universitas Mercu Buana", "Siliwangi University": "Universitas Siliwangi", "University of Surabaya": "Universitas Surabaya", "Pakuan University": "Universitas Pakuan", "UIN Sunan Ampel Surabaya": "Universitas Islam Negeri Sunan Ampel Surabaya", "Muhammadiyah University Purwokerto": "Universitas Muhammadiyah Purwokerto", "Duta Wacana Christian University": "Universitas Kristen Duta Wacana", "Walisongo State Islamic University": "Universitas Islam Negeri Walisongo Semarang", "Muhammadiyah University of Ponorogo": "Universitas Muhammadiyah Ponorogo", "University of Sarjanawiyata Tamansiswa": "Universitas Sarjanawiyata Tamansiswa", "Janabadra University": "Universitas Janabadra", "University of August 17, 1945 Banyuwangi": "Universitas 17 Agustus 1945 Banyuwangi", "Nasional University": "Universitas Nasional", "Serang Raya University": "Universitas Serang Raya", "Institute of Transportation and Logistic Trisakti": "Institut Transportasi dan Logistik Trisakti", "Trilogi University": "Universitas Trilogi", "University of HKBP Nommensen": "Universitas HKBP Nommensen", "Artha Wacana Christian University": "Universitas Kristen Artha Wacana", "De La Salle Catholic University": "Universitas Katolik De La Salle Manado", "Sanata Dharma University": "Universitas Sanata Dharma", "University of Bunda Mulia": "Universitas Bunda Mulia", "Bina Bangsa Getsempena University": "Universitas Bina Bangsa Getsempena", "Bogor Agricultural Development Polytechnic": "Politeknik Pembangunan Pertanian Bogor", "Widya Gama Mahakam University": "Universitas Widya Gama Mahakam Samarinda", "University of Darussalam Gontor": "Universitas Darussalam Gontor", "Surya University": "Universitas Surya", "IAIN Kudus": "Institut Agama Islam Negeri Kudus"};
    d.orang.forEach(o => { if (INDO[o[2]]) o[2] = INDO[o[2]]; });
    semua = d.orang.map(o => Object.assign(o, {_cari: [o[1], o[2], o[11], o[12], ...o[8], ...o[3]].join(" ").toLowerCase()}));
    siapkan(d); muatFotoPakar(); muatLogoKampus();
    /* kampus.json dan kontak.json bisa belum ada (404/503): fitur provinsi dan email diam-diam hilang */
    const ambil = async u => { try { const x = await fetch(u, {credentials: "same-origin"}); return x.ok ? await x.json() : null; } catch (e) { return null; } };
    const [kj, kt] = await Promise.all([ambil("/api/direktori/kampus"), ambil("/api/direktori/kontak")]);
    kampusInfo = kj && typeof kj === "object" && !Array.isArray(kj) ? kj : {}; kontak = kt && typeof kt === "object" && !Array.isArray(kt) ? kt : {};
    peta = new Map(semua.map(o => [o[0], o]));
    try { dp = new Set((JSON.parse(localStorage.getItem(DP_KEY)) || []).filter(id => peta.has(id))); $("akDpPerlu").value = localStorage.getItem(PERLU_KEY) || ""; } catch (e) { dp = new Set(); }
    if (Object.values(kampusInfo).some(v => v?.prov)) $("akVBox").hidden = false;
    /* tautan dalam: ?prov=32&sektor=surya saring daftar, ?pakar=<id OpenAlex> membuka dialog pakar (id tak dikenal diabaikan) */
    const qs = new URLSearchParams(location.search); if (qs.get("wilayah")) WL.kode = qs.get("wilayah"); { const dp = bacaSektor(qs.get("sektor"), GLB.map(x => x[0]).filter(Boolean)); if (dp.length) { GL.set = new Set(dp); GL.r = tulisSektor(GL.set); st.sektor = new Set(glList()); } }
    const pv = qs.get("prov"), pk = qs.get("pakar");
    if (pv && !$("akVBox").hidden) { st.prov = new Set(pv.split(",").filter(v => PROV[v] || v === "?")); isiProv(); }   // ?prov=32,33 boleh banyak
    $("akIsi").hidden = false;
    $("akQ").addEventListener("input", () => { clearTimeout(tunda); tunda = setTimeout(() => { st.q = $("akQ").value.trim(); saring(); }, 200); });
    segmen("akS", "sumber", v => v);
    segmen("akU", "urut", v => +v);
    $("akHal").addEventListener("click", e => { const b = e.target.closest("button[data-hal]"); if (!b || b.disabled) return; st.hal = +b.dataset.hal; JM.sorotHalaman(b, st.hal); nanti(() => gambar(true)); });
    $("akKBtn").addEventListener("click", () => bukaKampus($("akKPop").hidden));
    $("akKQ").addEventListener("input", daftarKampus);
    $("akKJenis").addEventListener("click", e => { const b = e.target.closest("button[data-j]"); if (!b) return; st.kJenis = b.dataset.j; daftarKampus(); $("akKQ").focus(); });
    $("akKDaftar").addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (!b) return; const s = balik(st.kampus, b.dataset.k); tandai($("akKDaftar"), "k", s); st.kampus = s; isiKampus(); nanti(() => aturKampus(s)); });
    $("akVBtn").addEventListener("click", () => bukaProv($("akVPop").hidden));
    $("akVQ").addEventListener("input", daftarProv);
    $("akVDaftar").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b) return; const s = balik(st.prov, b.dataset.v); tandai($("akVDaftar"), "v", s); st.prov = s; isiProv(); nanti(() => aturProv(s)); });
    $("akPBtn").addEventListener("click", () => bukaProdi($("akPPop").hidden));
    $("akPQ").addEventListener("input", daftarProdi);
    $("akPDaftar").addEventListener("click", e => { const b = e.target.closest("button[data-p]"); if (b) { st.prodi = b.dataset.p; bukaProdi(false); chromeSaring(); nanti(saring); } });
    document.addEventListener("click", e => {
      const w = e.target.closest(".ak-kampus-pilih");
      if (!$("akKPop").hidden && w !== $("akKPop").parentElement) bukaKampus(false);
      if (!$("akPPop").hidden && w !== $("akPPop").parentElement) bukaProdi(false);
      if (!$("akVPop").hidden && w !== $("akVPop").parentElement) bukaProv(false);
      if (!$("akDpMenu").hidden && !e.target.closest("#akDpMenu,[data-dpa=unduh]")) { $("akDpMenu").hidden = true; document.querySelector("[data-dpa=unduh]").setAttribute("aria-expanded", "false"); }
    });
    /* label di kartu menyaring; klik di bagian lain kartu membuka profil */
    $("akDaftar").addEventListener("click", e => {
      if (e.target.closest(".ak-pilih")) { if (e.target.tagName === "INPUT") dpUbah(e.target.dataset.dp, e.target.checked); return; }
      const kp = e.target.closest("[data-kp]"); if (kp) { profilKampus(kp.dataset.kp); return; }
      const f = e.target.closest("[data-fk]");
      if (f) { const v = f.dataset.v;
        st[f.dataset.fk] = st[f.dataset.fk] instanceof Set ? new Set([v]) : v; chromeSaring(); isiKampus(); isiProv();
        nanti(() => { saring(); }); return; }
      const b = e.target.closest(".ak-orang"); if (b) buka(hasil[+b.dataset.i]);
    });
    $("akDaftar").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("ak-orang")) { e.preventDefault(); buka(hasil[+e.target.dataset.i]); } });
    $("akLembar").addEventListener("click", e => { if (e.target.closest("[data-tutup]")) { tutup(); return; }
      const t = e.target.closest("[data-dp-t]"); if (t) { dpUbah(t.dataset.dpT, !dp.has(t.dataset.dpT)); return; }
      const bk = e.target.closest(".ak-rk-b[data-buka]"); if (bk) { const o = peta.get(bk.dataset.buka); if (o) buka(o); return; }
      const kp = e.target.closest("[data-kp]"); if (kp) profilKampus(kp.dataset.kp); });
    /* bilah daftar pendek */
    $("akDpBar").addEventListener("click", e => {
      const a = e.target.closest("[data-dpa]"), f = e.target.closest("[data-dpf]");
      if (f) { $("akDpMenu").hidden = true; document.querySelector("[data-dpa=unduh]").setAttribute("aria-expanded", "false"); nanti(() => eksporDp(f.dataset.dpf)); return; }
      if (!a) return;
      if (a.dataset.dpa === "lihat") (modeL() ? lihatDpl : lihatDp)();
      else if (a.dataset.dpa === "kosong") { if (modeL()) { dpl.clear(); dplSimpan(); } else { dp.clear(); dpSimpan(); } dpSegarkan(); }
      else { const buka = $("akDpMenu").hidden; $("akDpMenu").hidden = !buka; a.setAttribute("aria-expanded", String(buka)); if (buka) $("akDpPerlu").focus(); } });
    /* Esc bawaan menutup tanpa lewat tutupSheet(): rapikan token dan tooltip di sini. Peristiwa close datang belakangan, jadi lewati bila lembar sudah dibuka lagi. */
    $("akSheet").addEventListener("close", () => { if (!$("akSheet").open) { tokenS++; $("akTip").hidden = true; } kePuncak(); });
    $("akLembar").addEventListener("close", kePuncak);
    /* lembar bawah */
    $("akSheet").addEventListener("click", e => {
      if (e.target.closest("[data-tutup-s]")) { tutupSheet(); return; }
      const h = e.target.closest("[data-hapus]"); if (h) { dpUbah(h.dataset.hapus, false); return; }
      const hl = e.target.closest("[data-hapusl]"); if (hl) { dplUbah(hl.dataset.hapusl, false); return; }
      const tl = e.target.closest("[data-dpl-t]"); if (tl) { dplUbah(tl.dataset.dplT, !dpl.has(tl.dataset.dplT)); return; }
      const lb = e.target.closest("[data-lb]"); if (lb) { const x = lbMap.get(lb.dataset.lb); if (x) bukaLb(x); return; }
      const b = e.target.closest("[data-buka]"); if (b) { const o = peta.get(b.dataset.buka); tutupSheet(); if (o) buka(o); return; }
      const krm = e.target.closest("[data-ksektor]"); if (krm) { const kk = krm.dataset.kpK; st.kJenis = jenisK(kk); pilihKampus(kk); st.prodi = ""; st.bidang = krm.dataset.ksektor; $("akBd")?._label?.(); tutupSheet(); chromeSaring(); isiKampus(); nanti(() => { saring(); document.querySelector(".ak-hasil")?.scrollIntoView({block: "start"}); }); return; }
      const kpr = e.target.closest("[data-kprodi]"); if (kpr) { const kk = kpr.dataset.kpK; st.kJenis = jenisK(kk); pilihKampus(kk); st.prodi = kpr.dataset.kprodi; tutupSheet(); chromeSaring(); isiKampus(); nanti(() => { saring(); document.querySelector(".ak-hasil")?.scrollIntoView({block: "start"}); }); return; }
      const sa = e.target.closest("[data-sa]"); if (!sa) return;
      const k = $("akSheet").dataset.k;
      if (sa.dataset.sa === "tambah") dpTambahBanyak(semua.filter(o => o[2] === k).sort((x, y) => y[4] - x[4] || y[6] - x[6]).slice(0, 10));
      else { st.kJenis = jenisK(k); if (st.prov.size && !cocokProvK(k)) pilihProv(""); pilihKampus(k); tutupSheet(); } });
    /* tooltip batang sektor: berlaku untuk pointer dan fokus papan ketik */
    const tipBar = (e, br) => { const tip = $("akTip"); if (!br) { tip.hidden = true; return; }
      tip.innerHTML = `<b>${esc(br.dataset.t)}</b><span><i data-st="background:${br.style.getPropertyValue("--w0")}"></i>${angka(br.dataset.n)} pakar</span><small>${esc(br.dataset.p)}% dari ${angka(br.dataset.tot)} pakar kampus</small>`;
      tip.hidden = false; const r = br.getBoundingClientRect(), x = e.clientX ?? r.left + 40, y = e.clientY ?? r.top;
      tip.style.left = Math.min(Math.max(8, x + 12), innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + "px"; };
    $("akSheet").addEventListener("pointermove", e => tipBar(e, e.target.closest(".ak-br")));
    $("akSheet").addEventListener("pointerleave", () => { $("akTip").hidden = true; });
    $("akSheet").addEventListener("focusin", e => { const b = e.target.closest(".ak-br"); if (b) tipBar({}, b); });
    $("akSheet").addEventListener("focusout", () => { $("akTip").hidden = true; });
    $("akLembar").addEventListener("pointermove", sorotGrafik); $("akSheet").addEventListener("pointermove", sorotGrafik);
    $("akLembar").addEventListener("pointerleave", () => document.querySelectorAll(".ak-grafik.aktif").forEach(f => { f.classList.remove("aktif"); f.querySelector(".ak-gr-tip").hidden = true; }));
    $("akLembar").addEventListener("pointerout", e => { const f = e.target.closest?.(".ak-grafik"); if (f && !f.contains(e.relatedTarget)) { f.classList.remove("aktif"); f.querySelector(".ak-gr-tip").hidden = true; } });
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape" || document.querySelector("dialog:modal")) return;   // dialog modal ditutup Esc oleh peramban
      if ($("akDrawer")?.open) tutupDrawer(); else if (!$("akDpMenu").hidden) { $("akDpMenu").hidden = true; document.querySelector("[data-dpa=unduh]").setAttribute("aria-expanded", "false"); } else if (!$("akVPop").hidden) { bukaProv(false); $("akVBtn").focus(); } else if (!$("akKPop").hidden) { bukaKampus(false); $("akKBtn").focus(); } else if (!$("akPPop").hidden) { bukaProdi(false); $("akPBtn").focus(); }
    });
    $("akReset").addEventListener("click", () => {
      Object.assign(st, {q: "", sektor: new Set(), bidang: "", sumber: "", prodi: "", baru: false, prov: new Set()}); $("akBaruTog").setAttribute("aria-pressed", "false"); $("akQ").value = ""; isiProv();
      $("akS").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.v === "")));
      pilihKampus("");
    });
    saring(); dpSegarkan();
    $("akBaruTog").addEventListener("click", () => { st.baru = !st.baru; $("akBaruTog").setAttribute("aria-pressed", String(st.baru)); nanti(saring); });
    nanti(muatBaru); nanti(muatAfiliasi);   // tombol dummy 🧪/🧹 disembunyikan atas permintaan pemilik 31 Okt; pulihkan: nanti(pasangDummyAk)
    await muatTokohAwal().catch(() => {});
    pasangTampil((qs.get("tampil") || (!pk && !pv && bacaTampil()) || "pakar"), qs.get("sub") || "");
    if (qs.get("tampil") === "lembaga" && (qs.get("sub") === "analisa" || qs.get("sub") === "daftar")) { let n = 0; const t = setInterval(() => { if ($("akLS") && lbArr.length) { clearInterval(t); subLb("daftar"); } else if (++n > 40) clearInterval(t); }, 300); }
    const o = pk && peta.get(pk); if (o) nanti(() => buka(o));
  }

  // foto gagal dimuat (Scholar menghapus/menolak): ganti lingkaran inisial; logo gagal: buang
  document.addEventListener("error", e => {
    const img = e.target;
    if (img.tagName !== "IMG") return;
    if (img.closest?.(".ak-lgo, .ak-pk2-lb, .ak-in2-lg")) { const n = (img.dataset.next || "").split("|").filter(Boolean); if (n.length) { img.dataset.next = n.slice(1).join("|"); img.src = n[0]; } else img.remove(); return; }
    if (img.classList.contains("ak-fav") || img.classList.contains("ak-bsmp-img")) { img.remove(); return; }
    if (img.closest?.(".ak-pinlogo")) { const n = (img.dataset.next || "").split("|").filter(Boolean); if (n.length) { img.dataset.next = n.slice(1).join("|"); img.src = n[0]; } else img.remove(); return; }
    if (img.classList.contains("ak-logo") || img.classList.contains("ak-klogo") || img.classList.contains("ak-sampul-logo")) { img.remove(); return; }
    const sp = img.parentElement?.classList.contains("ak-sampul") ? img.parentElement : null;
    if (sp && img === sp.firstElementChild) { sp.classList.add("kosong"); const i = document.createElement("span"); i.className = "ak-sampul-inisial"; i.textContent = img.dataset.inisial || ""; img.replaceWith(i); return; }
    if (!img.classList.contains("ak-foto")) return;
    const s = document.createElement("span"); s.className = img.className + (img.dataset.ci ? " ak-ini ak-ci" + img.dataset.ci : ""); if (img.dataset.inisial) s.textContent = img.dataset.inisial; else s.innerHTML = SIL; s.setAttribute("aria-hidden", "true");
    img.replaceWith(s);
  }, true);

  /* semua deretan pilihan wajib berikon: tombol .ak-seg tanpa ikon dilengkapi menurut teksnya */
  const IKON_SEG = {semua: IK_SEMUA, jurnal: IKL.jenis, prosiding: IKL.jenis, buku: IKL.jenis, "paling dikutip": METRIK[2][3], terbaru: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', titik: IKON_PIN, sebaran: IK_SEMUA, provinsi: IKON_PIN, "kab/kota": IKON_PIN, dokumen: IKL.jenis, berita: IKL.jenis, peta: IKON_PIN, daftar: IKL.jenis, analisa: METRIK[0][3], "proyek mitra": IK_UANG, pusat: IK_KAMPUS, aset: KAT.riset[1], "pusat studi": IK_KAMPUS};
  const IK_TITIK = '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="8.5"/>';
  let hiasT = 0;
  function hiasSeg() { cancelAnimationFrame(hiasT); hiasT = requestAnimationFrame(() => document.querySelectorAll(".ak-seg button:not([data-ik]), .ak-subtab button:not([data-ik])").forEach(b => { b.dataset.ik = "1"; if (b.querySelector("svg")) return; const t = b.textContent.trim().toLowerCase(), d = IKON_SEG[t] || IKON_SEG[t.split(" ")[0]] || IK_TITIK; b.insertAdjacentHTML("afterbegin", ikon(d, "currentColor")); })); }
  new MutationObserver(hiasSeg).observe(document.body, {childList: true, subtree: true}); hiasSeg();
  /* logo pin yang terlalu kecil atau kosong (favicon 16px, piksel transparan) dibuang supaya ikon kategori tampil */
  document.addEventListener("error", e => { const i = e.target; if (i.tagName === "IMG" && i.classList?.contains("ak-lw")) { const px = i.getAttribute("width") || 20, sp = document.createElement("span"); sp.className = "ak-lw ak-lw0"; sp.style.cssText = `width:${px}px;height:${px}px`; sp.innerHTML = ikon(IKON_PIN, "currentColor"); i.replaceWith(sp); } }, true);
  document.addEventListener("load", e => { const img = e.target; if (img.tagName === "IMG" && img.closest?.(".ak-pinlogo") && (img.naturalWidth < 24 || img.naturalHeight < 24)) img.remove(); }, true);
  /* ----- modul malas (public/direktori/<nama>.js): view dan lembar yang tidak tampil di muka dimuat saat pertama dibutuhkan -----
     Tiap modul mengekspor pasang(INTI) yang mengembalikan pintu-pintunya. Rintisan di bawah meneruskan panggilan: sesudah modul
     termuat panggilannya sinkron seperti semula; sebelum itu ia memuat modul (dan CSS-nya) dulu lalu memanggil.
     Menambah modul atau pintu: daftarkan di MODUL_PINTU + rintisannya; nama inti yang dipakai modul masuk konteks() (yang nilainya
     berubah pakai get/set, dibaca modul sebagai INTI.<nama>); view tab masuk MODUL_VIEW. Dijaga tests/muat-malas.test.mjs. */
  const MODUL_PINTU = {rinci: ["buka"], kampus: ["profilKampus", "bandingkanKp"], lembaga: ["bangunLembaga", "bangunPeta", "bangunDaftarLb", "bangunProyek", "gambarLb", "gambarPj", "subLb"], org: ["bukaLb", "bukaDrawer"], inovasi: ["bangunInovasi", "sheetIn"], sistem_data: ["bangunSd", "sheetSd"], tokoh: ["sheetTk"], pendanaan: ["bangunDana", "lembarSkema", "gambarPd"], pustaka: ["bangunPustaka", "bangunBerita", "sheetBk"], riset: ["bangunRiset", "bangunKej", "bangunPs", "bangunPakarRiset", "bangunHibahRiset", "bangunDatasetRiset", "sheetRiset", "sheetKej", "sheetPs"], proyek: ["bangunProyekBaru", "sheetProyek"], regulasi: ["bangunRegulasi", "sheetReg"], wilayah: ["bangunWilayah"], cari: ["jalankanCari", "bukaHasilCari"], cetak: ["cetakDp", "eksporDp", "cetakDpl", "cetakTabel"], terhubung: ["terhubungDi", "grupSheet"]};
  const MODUL_CSS = new Set(["rinci","lembaga","org","inovasi","sistem_data","tokoh","pendanaan","pustaka","riset"]), modul = {}, modulJanji = {};
  let konteksIsi = null;
  function konteks() {
    return konteksIsi ||= {
      $, AKSES, AS, ATTR_NODE, BENTUK_W, BR, BRPER, CHIP_KAT, DATA, FOTO_PAKAR, GL, GRUP, IKAKSES, IKJ, IKJENIS, IKL, IKON_MAIL, IKON_PIN, IKON_TANDA, IKON_WEB, IKP, IK_BANK, IK_BAR, IK_DANA,
      IK_DB, IK_GEDUNG, IK_INFO, IK_KAMPUS, IK_KORAN, IK_LUAR, IK_ORANG, IK_PDF, IK_PERISAI, IK_SALIN, IK_SEMUA, IK_TARGET, IK_TEL, IK_TITIK, IK_UANG, IK_UNDUH, IK_WA, IN, INDUK_PS, JENIS_DANA, K,
      KAT, KECIL_TAG, KPER, KURS_TGL, KURS_USD, LAZY, LB, LEBAR_KEY, LPER, LUAR, METRIK, MSG, PD, PDPER, PERLU_KEY, PJ, PJPER, PROV, PT, R, RPER, SEKTOR, SIAP_IN, SIL, SINGKATAN, SKALA_L, SN_KLS,
      STAR_D, STATUS_ID, STATUS_IN, TKT_DESK, VIEW, adaKontakLb, afilAttr, alasanStrat, aliranNg, ambilData, ambilJson, angka, aplikasiPre, bagB, bagS, barHtml, barisB, barisDana, barisInovasi,
      barisKarya, barisKaya, barisLb, barisPk, barisSd, barisTkRow, batang, bbox, bendera, bersihWiki, bobot, brtBaris, brtHtml, buka, bukaDrawer, bukaLb, bukaModal, bukaSheet, cariKotak,
      chainLogo, ciNama, cip, cocokGL, csvSel, daftarBkr, daftarPoin, dalam, dari3w, dariDana, denganBintang, dlist, donorBaku, dpSegarkan, dplUbah, emailDari, emailOk, esc, fmt1, foto, fotoIn,
      fotoTk, fotoUrl, gambarAs, gambarIn, gambarPin, gambarPs, geoProvinsi, geoPts, geoSens, glList, grafik, gridProyek, gulirKe, hampa, hantuHtml, hostDari2, hrefAttr, htmlPilih, ikAset, ikBar,
      ikJenis, ikon, inProv, indeksLb, indeksRiset, infoIkon, infoKp, inisial, isiGrup, isiNanti, isiProv, izinStatus, judulCase, judulJalur, kabProv, kalimat, kampusDariNama, kapital, kartuAs,
      kartuJur, kartuPj, kartuPs, kemasChip, kepadaHtml, ket, kodeSektor, koreksiBtn, kosongHtml, kunciKp, labKat, lambangHtml, lambangUrl, lbDariNama, lbDulu, lbMs, lbPeriksa, lembarKaya, lgoIkon,
      lgoPem, logoDonor, logoK, logoKecil, logoLb, logoOrg, logoPemUrl, logoPemilik, medsosPasang, metrik, modeL, monoKp, msAda, msChips, msPilih, msTandai, msUbah, muatMapLib, namaFts, namaGL,
      namaInovasi, namaKp, namaLb, namaSektor, nanti, navHal, nrm, nrmCari, olehHtml, orgIn, padAwal, pakarRiset, pakarSama, pasangHal, pasangPilih, pastiLogoPem, pelaksanaList, pendekKp,
      persenTxt, pesanDp, petaIn, pihak3, pilContoh, pilFokus, pilIzin, pilJenis, pilLok, pilMini, pilMitra, pilPeranKb, pilSekRs, pilSektor, pilSektorN, pilStatus, pilStatusId, pilStatusK,
      pilStrat, pilWilayah, potong, potongC, prodiDari, profilKampus, provNama, provO, provT, rapiJudul, rapiJurnal, rincianNg, ringkasLb, risetKab, risetProv, risetSektor, riwayatDi, rpRingkas,
      rv, salinBtn, saring, saringLb, segHtml, segMeti, segarPeta, segarSnLeg, segarUk, sektorNama, selectIsi, setDp, setSeg, sheetBk, sheetTk, siapCari, siapGraf, siapIn, singkatIn, sinkron,
      skBesaran, skCara, skOk, skUmum, snKls, snSvg, sosBtn, sosMs, sosok, srcIkon, st, strat, strs, sub1, sumberButir, sumberIkon, sumberList, sumberRapi, sumberUnik, t, tabelProyek, tahunSaja,
      tampil, tandaiPil, tautanLuar, telF, telHref, terhLb, terhubungDi, tglID, tipPeta, tmbl, tpW, tutupDrawer, tutupDrawerAman, tutupSheet, urlDoi, urlHost, urlOA, urlOk, urlOkLogo, urlOrcid,
      urlPeta, urutPk, usdR, waHref, warnaRs, wilDok, yakinOrang,
      get BFOTO() { return BFOTO; }, set BFOTO(v) { BFOTO = v; },
      get CARI_IDX() { return CARI_IDX; }, set CARI_IDX(v) { CARI_IDX = v; },
      get GRAFNOW() { return GRAFNOW; }, set GRAFNOW(v) { GRAFNOW = v; },
      get GRUPAKTIF() { return GRUPAKTIF; }, set GRUPAKTIF(v) { GRUPAKTIF = v; },
      get KPORS() { return KPORS; }, set KPORS(v) { KPORS = v; },
      get KPQ() { return KPQ; }, set KPQ(v) { KPQ = v; },
      get KPSET() { return KPSET; }, set KPSET(v) { KPSET = v; },
      get STRAT() { return STRAT; }, set STRAT(v) { STRAT = v; },
      get asArr() { return asArr; }, set asArr(v) { asArr = v; },
      get asSiap() { return asSiap; }, set asSiap(v) { asSiap = v; },
      get astok() { return astok; }, set astok(v) { astok = v; },
      get barTabAktif() { return barTabAktif; }, set barTabAktif(v) { barTabAktif = v; },
      get bkArr() { return bkArr; }, set bkArr(v) { bkArr = v; },
      get bkHasil() { return bkHasil; }, set bkHasil(v) { bkHasil = v; },
      get bktok() { return bktok; }, set bktok(v) { bktok = v; },
      get brArr() { return brArr; }, set brArr(v) { brArr = v; },
      get brHasil() { return brHasil; }, set brHasil(v) { brHasil = v; },
      get brtok() { return brtok; }, set brtok(v) { brtok = v; },
      get cariAktif() { return cariAktif; }, set cariAktif(v) { cariAktif = v; },
      get dp() { return dp; }, set dp(v) { dp = v; },
      get dpUrut() { return dpUrut; }, set dpUrut(v) { dpUrut = v; },
      get dpl() { return dpl; }, set dpl(v) { dpl = v; },
      get drTok() { return drTok; }, set drTok(v) { drTok = v; },
      get inArr() { return inArr; }, set inArr(v) { inArr = v; },
      get inMap() { return inMap; }, set inMap(v) { inMap = v; },
      get intok() { return intok; }, set intok(v) { intok = v; },
      get kampusInfo() { return kampusInfo; }, set kampusInfo(v) { kampusInfo = v; },
      get kontak() { return kontak; }, set kontak(v) { kontak = v; },
      get lazyN() { return lazyN; }, set lazyN(v) { lazyN = v; },
      get lbArr() { return lbArr; }, set lbArr(v) { lbArr = v; },
      get lbHasil() { return lbHasil; }, set lbHasil(v) { lbHasil = v; },
      get lbMap() { return lbMap; }, set lbMap(v) { lbMap = v; },
      get lbSub() { return lbSub; }, set lbSub(v) { lbSub = v; },
      get ltok() { return ltok; }, set ltok(v) { ltok = v; },
      get ngArr() { return ngArr; }, set ngArr(v) { ngArr = v; },
      get pdArr() { return pdArr; }, set pdArr(v) { pdArr = v; },
      get pdHasil() { return pdHasil; }, set pdHasil(v) { pdHasil = v; },
      get pdtok() { return pdtok; }, set pdtok(v) { pdtok = v; },
      get perK() { return perK; }, set perK(v) { perK = v; },
      get peta() { return peta; }, set peta(v) { peta = v; },
      get pkSub() { return pkSub; }, set pkSub(v) { pkSub = v; },
      get prArr() { return prArr; }, set prArr(v) { prArr = v; },
      get prHasil() { return prHasil; }, set prHasil(v) { prHasil = v; },
      get psArr() { return psArr; }, set psArr(v) { psArr = v; },
      get puArr() { return puArr; }, set puArr(v) { puArr = v; },
      get puHasil() { return puHasil; }, set puHasil(v) { puHasil = v; },
      get putok() { return putok; }, set putok(v) { putok = v; },
      get reStk() { return reStk; }, set reStk(v) { reStk = v; },
      get risetArr() { return risetArr; }, set risetArr(v) { risetArr = v; },
      get risetHasil() { return risetHasil; }, set risetHasil(v) { risetHasil = v; },
      get risetSegar() { return risetSegar; }, set risetSegar(v) { risetSegar = v; },
      get rktok() { return rktok; }, set rktok(v) { rktok = v; },
      get rtok() { return rtok; }, set rtok(v) { rtok = v; },
      get sdArr() { return sdArr; }, set sdArr(v) { sdArr = v; },
      get sdHasil() { return sdHasil; }, set sdHasil(v) { sdHasil = v; },
      get sdtok() { return sdtok; }, set sdtok(v) { sdtok = v; },
      get semua() { return semua; }, set semua(v) { semua = v; },
      get sibuk() { return sibuk; }, set sibuk(v) { sibuk = v; },
      get tkArr() { return tkArr; }, set tkArr(v) { tkArr = v; },
      get tokenS() { return tokenS; }, set tokenS(v) { tokenS = v; },
      get topPk() { return topPk; }, set topPk(v) { topPk = v; },
    };
  }
  /* CSS modul disisipkan sekali dan ditunggu sampai termuat supaya view tidak sempat tampil tanpa gaya; gagal muat CSS tidak menahan isi */
  const gayaModul = m => !MODUL_CSS.has(m) ? null : new Promise(ok => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = `/direktori/${m}.css`; l.onload = l.onerror = ok; (document.querySelector('link[href^="/direktori.css"]') || document.head.lastChild).after(l); });
  function muatModul(m) { return modulJanji[m] ||= Promise.all([import(`/direktori/${m}.js`), gayaModul(m)]).then(([x]) => (modul[m] = x.default(konteks()))).catch(e => { delete modulJanji[m]; throw e; }); }
  const malas = (m, n, a) => modul[m] ? modul[m][n](...a) : muatModul(m).then(x => x[n](...a));
  function buka(...a) { return malas("rinci", "buka", a); }
  function profilKampus(...a) { return malas("kampus", "profilKampus", a); }
  function bandingkanKp(...a) { return malas("kampus", "bandingkanKp", a); }
  function bangunLembaga(...a) { return malas("lembaga", "bangunLembaga", a); }
  function bangunPeta(...a) { return malas("lembaga", "bangunPeta", a); }
  function bangunDaftarLb(...a) { return malas("lembaga", "bangunDaftarLb", a); }
  function bangunProyek(...a) { return malas("lembaga", "bangunProyek", a); }
  function gambarLb(...a) { return malas("lembaga", "gambarLb", a); }
  function gambarPj(...a) { return malas("lembaga", "gambarPj", a); }
  function subLb(...a) { return malas("lembaga", "subLb", a); }
  function bukaLb(...a) { return malas("org", "bukaLb", a); }
  function bukaDrawer(...a) { return malas("org", "bukaDrawer", a); }
  function bangunInovasi(...a) { return malas("inovasi", "bangunInovasi", a); }
  function sheetIn(...a) { return malas("inovasi", "sheetIn", a); }
  function bangunSd(...a) { return malas("sistem_data", "bangunSd", a); }
  function sheetSd(...a) { return malas("sistem_data", "sheetSd", a); }
  function sheetTk(...a) { return malas("tokoh", "sheetTk", a); }
  function bangunDana(...a) { return malas("pendanaan", "bangunDana", a); }
  function lembarSkema(...a) { return malas("pendanaan", "lembarSkema", a); }
  function gambarPd(...a) { return malas("pendanaan", "gambarPd", a); }
  function bangunPustaka(...a) { return malas("pustaka", "bangunPustaka", a); }
  function bangunBerita(...a) { return malas("pustaka", "bangunBerita", a); }
  function sheetBk(...a) { return malas("pustaka", "sheetBk", a); }
  function bangunRiset(...a) { return malas("riset", "bangunRiset", a); }
  function bangunKej(...a) { return malas("riset", "bangunKej", a); }
  function bangunPs(...a) { return malas("riset", "bangunPs", a); }
  function bangunPakarRiset(...a) { return malas("riset", "bangunPakarRiset", a); }
  function bangunHibahRiset(...a) { return malas("riset", "bangunHibahRiset", a); }
  function bangunDatasetRiset(...a) { return malas("riset", "bangunDatasetRiset", a); }
  function sheetRiset(...a) { return malas("riset", "sheetRiset", a); }
  function sheetKej(...a) { return malas("riset", "sheetKej", a); }
  function sheetPs(...a) { return malas("riset", "sheetPs", a); }
  function bangunProyekBaru(...a) { return malas("proyek", "bangunProyekBaru", a); }
  function sheetProyek(...a) { return malas("proyek", "sheetProyek", a); }
  function bangunRegulasi(...a) { return malas("regulasi", "bangunRegulasi", a); }
  function sheetReg(...a) { return malas("regulasi", "sheetReg", a); }
  function bangunWilayah(...a) { return malas("wilayah", "bangunWilayah", a); }
  function jalankanCari(...a) { return malas("cari", "jalankanCari", a); }
  function bukaHasilCari(...a) { return malas("cari", "bukaHasilCari", a); }
  function cetakDp(...a) { return malas("cetak", "cetakDp", a); }
  function eksporDp(...a) { return malas("cetak", "eksporDp", a); }
  function cetakDpl(...a) { return malas("cetak", "cetakDpl", a); }
  function cetakTabel(...a) { return malas("cetak", "cetakTabel", a); }
  function terhubungDi(...a) { return malas("terhubung", "terhubungDi", a); }
  function grupSheet(...a) { return malas("terhubung", "grupSheet", a); }
  mulai();
})();
