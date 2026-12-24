/* Sambungan antarprofil (B43-B50, B54): analisis tertanam, proyek serupa, konteks tapak, garis waktu gabungan, rapor kelengkapan,
   tombol Bandingkan. Dipakai /wilayah, /p/<id>, /o/<id>. Fungsi atas berkas ini murni (diuji tests/terpadu.test.mjs);
   modul tampilan dimuat saat dipakai supaya node bisa mengimpornya. */

/** Proyek serupa: teknologi wajib sama, lalu provinsi sama (3) dan ukuran 0,5-2 kali (2). Tanpa salah satunya tidak ditampilkan. */
export function serupa(baris, id, n = 4) {
  const ini = baris.find((r) => r.id === id);
  if (!ini?.tek) return [];
  const jarak = (r) => (ini.mw > 0 && r.mw > 0 ? Math.abs(Math.log(r.mw / ini.mw)) : Infinity);
  return baris.filter((r) => r.id !== id && !r.ragu && r.profil && r.tek === ini.tek).map((r) => {
    const alasan = ["tek"];
    if (ini.prov && r.prov === ini.prov) alasan.push("prov");
    if (jarak(r) <= Math.LN2) alasan.push("ukuran");
    return { ...r, alasan, skor: (alasan.includes("prov") ? 3 : 0) + (alasan.includes("ukuran") ? 2 : 0) };
  }).filter((r) => r.skor).sort((a, z) => z.skor - a.skor || jarak(a) - jarak(z) || a.id.localeCompare(z.id)).slice(0, n);
}

/** Garis waktu gabungan, terbaru dulu. tgl boleh "YYYY-MM-DD" atau hanya tahun; tanpa tanggal dibuang (tidak dikarang). */
export function garisWaktu({ berita = [], regulasi = [], tahap = [], agenda = [] }) {
  const butir = [
    ...berita.map((x) => ({ tgl: x.terbit, jenis: "berita", judul: x.judul, url: x.url })),
    ...regulasi.map((x) => ({ tgl: x.tanggal_ditetapkan || x.tahun, jenis: "regulasi", judul: x.judul, url: x.id ? `/regulasi?id=${encodeURIComponent(x.id)}` : x.url })),
    ...tahap.map((x) => ({ ...x, jenis: "tahap" })),
    ...agenda.map((x) => ({ tgl: x.tanggal, jenis: "agenda", judul: x.judul, url: x.url || x.sumber?.[0]?.url })),
  ];
  const lihat = new Set();
  return butir.map((x) => ({ ...x, tgl: String(x.tgl ?? "").slice(0, 10) })).filter((x) => {
    const k = x.jenis + x.tgl + x.judul;
    if (!/^\d{4}/.test(x.tgl) || !x.judul || lihat.has(k)) return false;
    return lihat.add(k);
  }).sort((a, z) => z.tgl.localeCompare(a.tgl) || a.judul.localeCompare(z.judul));
}

/** Rapor kelengkapan: butir [{k, ada}]. */
export function rapor(butir) {
  const ada = butir.filter((b) => b.ada).length;
  return { ada, total: butir.length, kurang: butir.filter((b) => !b.ada) };
}

/* ---------- tampilan ---------- */
let ui;
async function alat() {
  if (!ui) {
    document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/inti/terpadu.css" }));
    ui = Promise.all([import("/i18n.js"), import("/inti/umum.js"), import("/inti/komponen.js")]).then(([i, u, k]) => ({ ...i, ...u, ...k }));
  }
  return ui;
}
const PER = 8;
const AMAN = /^(https?:\/\/|\/)/;

/** Gambar ulang saat bahasa berganti. */
async function pasang(el, gambar) {
  if (!el) return;
  const A = await alat();
  const jalan = () => { el.innerHTML = gambar(A); };
  jalan();
  document.addEventListener("jm:bahasa", jalan);
}
const bingkai = (A, o) => A.exHtml({ tingkat: "h2", ...o, aksiHtml: o.sumber ? A.sumberHtml(A.esc(o.sumber)) : "" });

export async function pasangSerupa(el, baris, id) {
  const daftar = serupa(baris, id);
  if (!daftar.length) return;
  const bdg = `/banding?m=pro&j=${[id, ...daftar.slice(0, 3).map((r) => r.id)].map(encodeURIComponent).join(",")}`;
  await pasang(el, (A) => {
    const { t, esc, angka } = A;
    const kartuHtml = () => daftar.map((r) => `<li><a href="/p/${encodeURIComponent(r.id)}"><b>${esc(r.nama)}</b></a>
      <small>${esc([r.mw == null ? "" : `${angka(r.mw, { desimal: r.mw % 1 ? 1 : 0 })} MW`, r.prov, r.status ? t("pj.st." + r.status) : ""].filter(Boolean).join(", "))}</small>
      <span class="tp-alasan">${r.alasan.map((a) => `<span class="jm-pil">${esc(t("tp.alasan." + a))}</span>`).join("")}</span></li>`).join("");
    return bingkai(A, { id: "serupa", ikon: "proyek", topik: t("tp.serupa.ey"), judulHtml: esc(t("tp.serupa.j")), subHtml: esc(t("tp.serupa.sub")), sumber: t("tp.serupa.sumber"),
      isiHtml: `<ul class="tp-kartu">${kartuHtml()}</ul><p class="tp-aksi"><a class="jm-tbl" href="${esc(bdg)}">${A.ikon("analisis", 16)}<span>${esc(t("tp.banding"))}</span></a></p>` });
  });
}

/** Konteks tapak dari potret /data/terpadu.json (scripts/pipa/terpadu.mjs). */
export async function pasangTapak(el, id) {
  let d;
  try { d = await (await fetch("/data/terpadu.json")).json(); } catch { return; }
  const x = d.baris?.[id];
  if (!x) return;
  await pasang(el, (A) => {
    const { t, esc, ikon, angka } = A;
    const barisHtml = (ik, k, nilaiHtml, ket) => `<li><span class="tp-ik">${ikon(ik, 20)}</span><span><small>${esc(t("tp.tapak." + k))}</small><b>${nilaiHtml()}</b><small>${esc(ket)}</small></span></li>`;
    const kosong = t("tp.kosong");
    const jauhHtml = (g) => `${esc(g[0])}, ${esc(angka(g[1], { desimal: 1 }))} km`;
    const sebab = x.presisi === "provinsi" ? t("tp.tapak.tak_tepat") : "";
    const kir = x.presisi === "titik_persis" ? "" : t("tp.tapak.kira");
    return bingkai(A, { id: "tapak", ikon: "peta", topik: t("tp.tapak.ey"), judulHtml: esc(t("tp.tapak.j")), sumber: t("tp.tapak.sumber", { tanggal: A.tanggal(d.dibangun_pada) }),
      isiHtml: "<ul class=\"tp-tapak\">" + [
        barisHtml("jaringan", "gardu", () => (x.g ? jauhHtml(x.g) : esc(kosong)), x.g ? [x.g[2] ? `${x.g[2]} kV` : "", "OpenStreetMap", kir].filter(Boolean).join(", ") : sebab),
        barisHtml("industri", "kawasan", () => (x.k ? `<a href="/kawasan/${encodeURIComponent(x.k[2])}">${jauhHtml(x.k)}</a>` : esc(kosong)), x.k ? ["HKI, kek.go.id", kir].filter(Boolean).join(", ") : sebab),
        barisHtml("peringatan", "risiko", () => (x.r ? `${esc(angka(x.r[0]))} / 100` : esc(kosong)), x.r ? `${t("tp.risiko." + x.r[1])}, ${t("tp.hipotesis")}` : ""),
        barisHtml("petir", "potensi", () => (x.p ? `${esc(angka(x.p[0]))} MW` : esc(kosong)), x.p ? t("tp.tapak.potensi_ket", { tahun: x.p[1] }) : ""),
      ].join("") + "</ul>" });
  });
}

/** Garis waktu berpaginasi. buat(t) mengembalikan butir dari garisWaktu(). */
export async function pasangWaktu(el, buat) {
  if (!el) return;
  const A = await alat();
  const P = await import("/inti/paginasi.js");
  const IK = { berita: "berita", regulasi: "regulasi", tahap: "linimasa", agenda: "kalender" };
  await pasang(el, ({ t, esc, ikon, tanggal, sumberHtml, exHtml }) => {
    const daftar = buat(t);
    if (!daftar.length) return "";
    const liHtml = () => daftar.map((x, i) => `<li${i < PER ? "" : " hidden"}><time datetime="${esc(x.tgl)}">${esc(x.tgl.length === 10 ? tanggal(x.tgl) : x.tgl)}</time><span class="jm-pil tp-jenis">${ikon(IK[x.jenis], 14)}${esc(t("tp.jenis." + x.jenis))}</span>${x.url && AMAN.test(x.url) ? `<a href="${esc(x.url)}"${x.url.startsWith("/") ? "" : ' target="_blank" rel="noopener noreferrer"'}>${esc(x.judul)}</a>` : `<span>${esc(x.judul)}</span>`}</li>`).join("");
    return exHtml({ tingkat: "h2", id: "waktu", ikon: "linimasa", topik: t("tp.waktu.ey"), judulHtml: esc(t("tp.waktu.j", { n: daftar.length })), aksiHtml: sumberHtml(esc(t("tp.waktu.sumber"))),
      isiHtml: `<ol class="tp-waktu">${liHtml()}</ol>` + P.navLokal({ total: daftar.length, per: PER }) });
  });
  P.pasangLokal(el, () => [...el.querySelectorAll(".tp-waktu > li")]);
}

/** Rapor kelengkapan. butir: [{k, ada}]; tombol(A, k) = HTML tombol usulan ke formulir koreksi yang sudah ada. */
export async function pasangRapor(el, butir, tombolHtml) {
  await import("/inti/koreksi.js");
  await pasang(el, (A) => {
    const { t, esc, ikon } = A, r = rapor(butir);
    const liHtml = () => butir.map((b) => `<li class="${b.ada ? "tp-ada" : "tp-tak"}">${ikon(b.ada ? "centang" : "peringatan", 16)}<span>${esc(t("tp.medan." + b.k))}<small>${esc(t(b.ada ? "tp.ada" : "tp.kosong"))}</small></span>${b.ada ? "" : tombolHtml(b.k, t("tp.medan." + b.k))}</li>`).join("");
    return bingkai(A, { id: "rapor", ikon: "daftar", topik: t("tp.rapor.ey"), judulHtml: esc(t("tp.rapor.j", { ada: r.ada, total: r.total })), subHtml: esc(t("tp.rapor.sub")), isiHtml: `<ul class="tp-rapor">${liHtml()}</ul>` });
  });
}

/** Kartu analisis tertanam, dimuat saat mendekati layar. daftar: [[id, param]]; hanya untuk analisis yang menerima param itu. */
export async function tanamAnalisis(el, daftar) {
  if (!el || !daftar.length) return;
  const { esc } = await alat();
  el.innerHTML = `<div class="tp-analisis">${daftar.map(([id]) => `<div data-an-id="${esc(id)}"></div>`).join("")}</div>`;
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    import("/inti/analisis_kartu.js").then(({ kartuAnalisis }) => { for (const [id, param] of daftar) kartuAnalisis(id, el.querySelector(`[data-an-id="${id}"]`), { ...param, ringkas: true }); });
  }, { rootMargin: "400px" });
  io.observe(el.firstElementChild);
}
