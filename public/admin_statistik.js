/* /admin: tab Statistik. "Orang dan AI, dihitung terpisah" (GET /api/admin/lalin?r=) + statistik lama (cari, halaman: GET /api/admin/statistik?hari=N).
   Tanpa data pribadi: pengunjung = hash bergaram harian, tanpa IP; kata cari yang menyerupai surel/nomor disamarkan. */
import { t, ada, angka, tanggal, tanggalDariUnix, bahasa } from "/i18n.js";
import { esc, api, nanti, hantuHtml, kosongHtml, ikon } from "/inti/umum.js";
import { kepalaTab, ubinKepala, keadaan } from "/admin_umum.js";
import { exHtml } from "/inti/komponen.js";
import { pasangTabel } from "/admin_tabel.js";
import "/inti/tip_grafik.js"; // sorot, ketuk, atau fokus titik menampilkan nilainya

const HARI = [7, 30, 90], TAK_HARI = [30, 90];
const RENTANG = [["24j", "lal.r.24j"], ["7h", "lal.r.7h"], ["30h", "lal.r.30h"], ["semua", "lal.r.semua"]];
const W = 640, H = 200, KIRI = 36, BAWAH = 22, ATAS = 8;
const samar = (s) => (/@|\d{6,}|https?:/i.test(s) ? t("sta.samar") : s);
const pct = (a, b) => (b > 0 ? angka((a / b) * 100, { desimal: 1 }) + "%" : "-");
// Satuan sama untuk semua bagian: halaman dibaca. Pengunjung unik (orang) tidak dicampur dengan hitungan halaman.
const KOMPOSISI = [["tampilan", "lal.k.orang", 1], ["ai_jawab", "lal.k.ai_jawab", 3], ["ai_crawl", "lal.k.ai_crawl", 4], ["mesin_cari", "lal.k.mesin_cari", 5]];

/* ---------- grafik garis generik: titik = [{ label, v }] ---------- */
function garis(titik, kelas, judul) {
  const maks = Math.max(1, ...titik.map((d) => d.v)), n = titik.length;
  const x = (i) => KIRI + (n > 1 ? (i / (n - 1)) * (W - KIRI - 8) : 0), y = (v) => ATAS + (1 - v / maks) * (H - ATAS - BAWAH);
  const tick = [0, maks / 2, maks].map((v) => `<line class="sta-grid" x1="${KIRI}" x2="${W - 8}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="sta-sb" x="${KIRI - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${esc(angka(Math.round(v)))}</text>`).join("");
  const pts = titik.map((d, i) => `${x(i).toFixed(1)},${y(d.v).toFixed(1)}`).join(" ");
  const bulat = titik.map((d, i) => `<circle class="${kelas}-t" cx="${x(i).toFixed(1)}" cy="${y(d.v).toFixed(1)}" r="2.5"><title>${esc(d.label)}: ${esc(angka(d.v))}</title></circle>`).join("");
  return `<svg class="sta-svg jm-gx" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(judul)}" preserveAspectRatio="xMidYMid meet">${tick}
    <text class="sta-sb" x="${KIRI}" y="${H - 4}">${esc(titik[0].label)}</text><text class="sta-sb" x="${W - 8}" y="${H - 4}" text-anchor="end">${esc(titik[n - 1].label)}</text>
    <polyline class="${kelas}" fill="none" points="${pts}"/>${bulat}</svg>`;
}
const kartuGrafik = (judulKunci, ik, titik, kelas) => `<section class="jm-adm-kartu"><header class="jm-adm-kh">${ikon(ik, 20)}<h3>${esc(t(judulKunci))}</h3><span class="jm-hitung">${esc(angka(titik.reduce((s, d) => s + d.v, 0)))}</span></header><div class="jm-adm-isi">${titik.length ? garis(titik, kelas, t(judulKunci)) : kosongHtml("sta.kosong")}</div></section>`;

/* ---------- komposisi total: batang bertumpuk (grafik, bukan progress per baris) ---------- */
function komposisi(tot) {
  const jml = KOMPOSISI.reduce((s, [k]) => s + (tot[k] || 0), 0);
  let x = 0;
  const seg = jml ? KOMPOSISI.map(([k, , c]) => { const w = ((tot[k] || 0) / jml) * 100, r = `<rect class="sta-s${c}" x="${x.toFixed(3)}" y="0" width="${w.toFixed(3)}" height="10"><title>${esc(t("lal.k." + k))}: ${esc(angka(tot[k] || 0))}</title></rect>`; x += w; return r; }).join("") : "";
  const legenda = KOMPOSISI.map(([k, kk, c]) => `<li><i class="sta-b${c}"></i><span>${esc(t(kk))}</span><b>${esc(angka(tot[k] || 0))}</b><small>${esc(pct(tot[k] || 0, jml))}</small></li>`).join("");
  return { jml, html: `<svg class="sta-komp jm-gx" viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="${esc(t("lal.komposisi"))}"><rect class="sta-s0" x="0" y="0" width="100" height="10"/>${seg}</svg><ul class="sta-legenda sta-legenda-n">${legenda}</ul>` };
}
const kartuTotal = (judulKunci, ikn, tot, sub) => {
  const k = komposisi(tot);
  return `<section class="jm-adm-kartu"><header class="jm-adm-kh">${ikon(ikn, 20)}<h3>${esc(t(judulKunci))}</h3></header><div class="jm-adm-isi sta-total"><p class="jm-kh-angka"><b>${esc(angka(k.jml))}</b><span>${esc(t("lal.kunjungan"))}</span></p><p class="jm-bantu">${esc(sub)}</p>${k.html}</div></section>`;
};

/* ---------- label tabel ---------- */
const lab = (awal, k) => (ada(awal + k) ? t(awal + k) : k);
function negara(k) { try { return new Intl.DisplayNames([bahasa()], { type: "region" }).of(k) || k; } catch { return k; } }
const veri = (v) => (v === "terverifikasi" ? t("lal.v.terverifikasi") : v === "palsu" ? t("lal.v.palsu") : t("lal.v.tak"));
const tak = (k) => (k === "bot lain" ? t("lal.tak.bot") : k === "jaringan hosting/cloud" ? t("lal.tak.hosting") : k === "tanpa tanda peramban" ? t("lal.tak.tanpa") : k.startsWith("perayap palsu: ") ? t("lal.tak.palsu", { n: k.slice(15) }) : k);
const kolom2 = (kolomKunci, fn = (k) => esc(k)) => [
  { k: "kunci", judul: t(kolomKunci), nilai: (r) => String(r[0]), tampil: (r) => fn(r[0]) },
  { k: "n", judul: t("lal.c.jumlah"), num: true, nilai: (r) => r[1], tampil: (r) => esc(angka(r[1])) }];

const tabelKartu = (id, judulKunci, ik) => `<section class="jm-adm-kartu"><header class="jm-adm-kh">${ikon(ik, 20)}<h3>${esc(t(judulKunci))}</h3></header><div class="jm-adm-isi" id="${id}"></div></section>`;

const TABEL_ORANG = [["lHal", "lal.t.halaman", "berita"], ["lRuj", "lal.t.rujukan", "tautan"], ["lKan", "lal.t.kanal", "topik"], ["lNeg", "lal.t.negara", "wilayah"], ["lPer", "lal.t.perangkat", "laptop"]];
const TABEL_AI = [["lAgen", "lal.t.agen", "info"], ["lAih", "lal.t.ai_halaman", "berita"], ["lBot", "lal.t.jalur_bot", "direktori"], ["lCr", "lal.t.crawler", "analisis"], ["lTak", "lal.t.tak", "blokir"]];
const kisi = (daftar) => daftar.map((x) => tabelKartu(...x)).join("");

/* ---------- tab ---------- */
export function panelStatistik(panel) {
  const S = { r: "7h", hari: 30, tp: 30, ctl: null, ctl2: null, ctl3: null };
  panel.innerHTML = `${kepalaTab("analisis", "sta.ey", "sta.j", "sta.d")}
    <div class="jm-tab sta-seg" role="tablist" aria-label="${esc(t("lal.r.label"))}">${RENTANG.map(([k, kk]) => `<button type="button" role="tab" data-r="${k}" aria-selected="${k === S.r}" tabindex="${k === S.r ? 0 : -1}">${esc(t(kk))}</button>`).join("")}</div>
    <div id="sLalin" aria-live="polite"></div>
    <div class="sta-lama"><h3 class="jm-adm-sub">${ikon("cari", 20)}${esc(t("lal.lama"))}</h3>
    <div class="jm-bar jm-adm-bar1"><select data-ikon="tahun" class="jm-pilih" id="sHari" aria-label="${esc(t("sta.rentang"))}">${HARI.map((h) => `<option value="${h}"${h === S.hari ? " selected" : ""}>${esc(t("sta.hari", { n: h }))}</option>`).join("")}</select></div>
    <div id="sIsi" aria-live="polite"></div></div>
    <div class="sta-lama" id="sAi" hidden></div>
    <div class="sta-lama"><h3 class="jm-adm-sub">${ikon("blokir", 20)}${esc(t("lal.tp.j"))}</h3><p class="jm-bantu sta-tp-ket">${esc(t("lal.tp.d"))}</p>
    <div class="jm-tab sta-seg" role="tablist" aria-label="${esc(t("sta.rentang"))}">${TAK_HARI.map((h) => `<button type="button" role="tab" data-tp="${Number(h)}" aria-selected="${h === S.tp ? "true" : "false"}" tabindex="${h === S.tp ? "0" : "-1"}">${esc(t("sta.hari", { n: h }))}</button>`).join("")}</div>
    <div id="sTak" aria-live="polite"></div></div>`;
  const lalin = panel.querySelector("#sLalin"), isi = panel.querySelector("#sIsi");
  panel.addEventListener("change", (e) => { if (e.target.id === "sHari") { S.hari = +e.target.value; muatLama(); } });
  panel.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) { muat(); muatLama(); muatTak(); return; }
    const tp = e.target.closest("[data-tp]");
    if (tp) {
      if (tp.getAttribute("aria-selected") === "true") return;
      for (const x of panel.querySelectorAll("[data-tp]")) { x.setAttribute("aria-selected", String(x === tp)); x.tabIndex = x === tp ? 0 : -1; } // chrome urgent
      S.tp = +tp.dataset.tp;
      muatTak();
      return;
    }
    const b = e.target.closest("[data-r]");
    if (b && b.getAttribute("aria-selected") !== "true") {
      for (const x of panel.querySelectorAll(".sta-seg [data-r]")) { x.setAttribute("aria-selected", String(x === b)); x.tabIndex = x === b ? 0 : -1; } // chrome urgent
      S.r = b.dataset.r;
      muat();
    }
  });
  muat(); muatLama(); muatTak();

  /* ---------- halaman tak terpakai (sisa audit 98): GET /api/admin/lalin/tak-terpakai?hari=30|90, urut paling sepi dulu ---------- */
  async function muatTak() {
    const el = panel.querySelector("#sTak");
    if (S.ctl3) S.ctl3.abort();
    S.ctl3 = new AbortController();
    el.innerHTML = hantuHtml(4);
    let d;
    try { d = await api(`/api/admin/lalin/tak-terpakai?hari=${S.tp}`, { signal: S.ctl3.signal }); } catch (e) { if (e.name !== "AbortError") el.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(() => {
      /* jujur soal jangkauan: bila pencatatan baru mulai sesudah awal rentang, angka 0 belum tentu berarti tak pernah dibuka */
      const pendek = d.data_mulai && d.dari && d.data_mulai > d.dari;
      el.innerHTML = `<p class="jm-bantu sta-tp-ket">${d.data_mulai ? esc(t("lal.tp.ringkas", { nol: angka(d.nol), n: angka((d.baris || []).length), hari: angka(d.hari) })) : esc(t("lal.tp.tanpa_data"))}${pendek ? " " + esc(t("lal.tp.pendek", { tgl: tanggal(d.data_mulai) })) : ""}</p><div id="sTakT"></div><p class="jm-bantu">${esc(t("lal.tp.batas"))}</p>`;
      pasangTabel(el.querySelector("#sTakT"), { baris: d.baris || [], per: 10, satuan: "jm.pag.u.halaman", awal: { k: "kunjungan", arah: 1 }, kolom: [
        { k: "halaman", judul: t("lal.c.halaman"), tampil: (r) => (r.halaman.includes("*") ? esc(r.halaman) : `<a href="${esc(r.halaman)}">${esc(r.halaman)}</a>`) },
        { k: "berkas", judul: t("lal.tp.c.berkas"), tampil: (r) => esc(r.berkas) },
        { k: "kunjungan", judul: t("lal.tp.c.kunjungan"), num: true, tampil: (r) => (r.kunjungan ? esc(angka(r.kunjungan)) : `<span class="jm-pil jm-pil-warn">${esc(angka(0))}</span>`) }] });
    });
  }

  async function muat() {
    if (S.ctl) S.ctl.abort();
    S.ctl = new AbortController();
    lalin.innerHTML = hantuHtml(5);
    let d;
    try { d = await api(`/api/admin/lalin?r=${S.r}`, { signal: S.ctl.signal }); } catch (e) { if (e.name !== "AbortError") lalin.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(() => gambar(d));
  }

  function gambarKini(d) {
    lalin.querySelector("#lOnline").textContent = angka(d.online);
    lalin.querySelector("#lKini").innerHTML = d.buka.length ? `<ul class="sta-daftar">${d.buka.map(([j, n]) => `<li><span>${esc(j)}</span><b>${esc(angka(n))}</b></li>`).join("")}</ul>` : `<p class="jm-bantu">${esc(t("lal.kini.kosong"))}</p>`;
  }
  // Segarkan "sedang membaca" tiap 30 detik selama tab ini terbuka dan terlihat; berhenti sendiri saat panel diganti.
  const detak = setInterval(async () => {
    if (!lalin.isConnected) return clearInterval(detak);
    if (document.hidden || !lalin.querySelector("#lOnline")) return;
    try { const d = await api("/api/admin/lalin?r=kini"); if (lalin.querySelector("#lOnline")) gambarKini(d); } catch { /* coba lagi pada detak berikutnya */ }
  }, 30000);

  function gambar(d) {
    const dim = d.dim || {}, seri = d.seri || [];
    const jumlah = (k) => (d.rentang === "24j" ? d.total24[k] : seri.reduce((s, x) => s + (x[k] || 0), 0));
    ubinKepala(panel, [{ ikon: "orang", nilai: d.online, label: t("lal.kini.satuan") }, { ikon: "berita", nilai: jumlah("tampilan"), label: t("lal.u.tampilan") }, { ikon: "info", nilai: jumlah("ai_jawab"), label: t("lal.u.ai_jawab") }]);
    const sekarang = `<section class="jm-adm-kartu sta-kini"><header class="jm-adm-kh">${ikon("orang", 20)}<h3>${esc(t("lal.kini"))}</h3></header><div class="jm-adm-isi"><p class="jm-kh-angka"><b id="lOnline">${esc(angka(d.online))}</b><span>${esc(t("lal.kini.satuan"))}</span></p><div id="lKini"></div></div></section>`;
    const kartu = `<div class="jm-adm-dua">${kartuTotal("lal.t24", "linimasa", d.total24, t("lal.t24.sub"))}${kartuTotal("lal.tsemua", "kalender", d.sejak, t("lal.tsemua.sub", { tgl: tanggal(d.mulai) }))}</div>`;
    const ubin = [d.rentang === "24j" ? ["orang_hari", "orang", d.orang_hari_ini] : ["orang", "orang", jumlah("orang")], ["tampilan", "berita", jumlah("tampilan")], ["ai_jawab", "info", jumlah("ai_jawab")], ["klik_ai", "tautan", jumlah("klik_ai")], ["ai_crawl", "analisis", jumlah("ai_crawl")], ["mesin_cari", "cari", jumlah("mesin_cari")]]
      .map(([k, ik, n]) => `<li>${ikon(ik, 20)}<b>${esc(angka(n))}</b><span>${esc(t("lal.u." + k))}</span></li>`).join("");
    const titik = (k) => (d.rentang === "24j" ? (d.per_jam || []).map((p) => ({ label: p.jam + ":00", v: p[k] || 0 })) : seri.map((p) => ({ label: tanggal(p.tgl), v: p[k] || 0 })));
    const grafikIsi = `<div class="sta-tiga">${kartuGrafik("lal.g.tampilan", "orang", titik("tampilan"), "sta-g1")}${kartuGrafik("lal.g.ai", "info", titik("ai_jawab"), "sta-g3")}${kartuGrafik("lal.g.klik", "tautan", titik("klik_ai"), "sta-g4")}</div>`;
    const sumber = d.rentang === "24j" ? t("lal.dim.24j") : "";
    lalin.innerHTML = `${sekarang}${kartu}
      <h3 class="jm-adm-sub">${ikon("analisis", 20)}${esc(t("lal.ubin"))}</h3><ul class="sta-ubin">${ubin}</ul>
      ${grafikIsi}
      ${sumber ? `<p class="jm-bantu">${esc(sumber)}</p>` : ""}
      <h3 class="jm-adm-sub">${ikon("orang", 20)}${esc(t("lal.b.orang"))}</h3>
      <div class="sta-masonry">${kisi(TABEL_ORANG)}</div>
      <h3 class="jm-adm-sub">${ikon("analisis", 20)}${esc(t("lal.b.ai"))}</h3>
      <div class="sta-masonry">${kisi(TABEL_AI)}</div>
      ${exHtml({ ikon: "metode", topik: t("sta.ey"), tingkat: "h3", judulHtml: esc(t("lal.cara")), subHtml: esc(t("lal.cara.sub")), isiHtml: `<ul class="sta-cara">${[1, 2, 3, 4, 5, 6, 7].map((i) => `<li>${esc(t("lal.cara." + i))}</li>`).join("")}</ul><p class="jm-bantu">${esc(d.rentang_ip.operator ? t("lal.ip.ada", { n: d.rentang_ip.operator, tgl: tanggalDariUnix(d.rentang_ip.diambil) }) : t("lal.ip.kosong"))}</p>` })}`;
    const q = (id) => lalin.querySelector("#" + id);
    const lihat = (id, kolomK, daftar, fn, per = 10) => pasangTabel(q(id), { kolom: kolom2(kolomK, fn), baris: daftar || [], per, satuan: "jm.pag.u.data" });
    gambarKini(d);
    lihat("lHal", "lal.c.halaman", dim.halaman);
    lihat("lRuj", "lal.c.rujukan", dim.rujukan, (k) => esc(k === "(langsung)" ? t("lal.langsung") : k));
    lihat("lKan", "lal.c.kanal", dim.kanal, (k) => esc(lab("lal.kanal.", k)));
    lihat("lNeg", "lal.c.negara", dim.negara, (k) => esc(k === "?" ? t("lal.tak_tahu") : negara(k)));
    lihat("lPer", "lal.c.perangkat", dim.perangkat, (k) => esc(lab("lal.perangkat.", k)));
    lihat("lAgen", "lal.c.asisten", dim.ai_agen, (k) => { const [n, v] = k.split("|"); return `${esc(n)} <span class="jm-pil ${v === "terverifikasi" ? "jm-pil-ok" : "jm-pil-mati"}">${esc(veri(v))}</span>`; });
    lihat("lAih", "lal.c.halaman", dim.ai_halaman);
    lihat("lBot", "lal.c.halaman", dim.jalur_bot);
    lihat("lTak", "lal.c.alasan", dim.tak, (k) => esc(tak(k)));
    const cr = (dim.perayap || []).map(([k, n]) => { const [j, nama, v] = k.split("|"); return { j, nama, v, n }; });
    pasangTabel(q("lCr"), { per: 10, satuan: "jm.pag.u.data", baris: cr, kolom: [
      { k: "nama", judul: t("lal.c.perayap"), nilai: (r) => r.nama, tampil: (r) => esc(r.nama) },
      { k: "j", judul: t("lal.c.jenis"), nilai: (r) => t("lal.jenis." + r.j), tampil: (r) => `<span class="jm-pil">${esc(t("lal.jenis." + r.j))}</span>` },
      { k: "v", judul: t("lal.c.status"), nilai: (r) => r.v, tampil: (r) => `<span class="jm-pil ${r.v === "terverifikasi" ? "jm-pil-ok" : "jm-pil-mati"}">${esc(veri(r.v))}</span>` },
      { k: "n", judul: t("lal.c.jumlah"), num: true, nilai: (r) => r.n, tampil: (r) => esc(angka(r.n)) }] });
  }

  /* ---------- Tanya dan kuota AI (30 hari; pemakaian hari ini terhadap plafon) ---------- */
  function gambarAi(ai) {
    const el = panel.querySelector("#sAi");
    el.hidden = !ai;
    if (!ai) return;
    el.innerHTML = `<h3 class="jm-adm-sub">${ikon("info", 20)}${esc(t("sta.ai.j"))}</h3><p class="jm-bantu">${esc(t("sta.ai.kuota", { n: angka(Math.min(ai.hari_ini, ai.plafon)), p: angka(ai.plafon) }))}${ai.hari_ini > ai.plafon ? ` <span class="jm-pil jm-pil-warn">${esc(t("sta.ai.habis"))}</span>` : ""}</p>
      <div class="sta-masonry">${tabelKartu("sAiAlasan", "sta.ai.alasan", "info")}${tabelKartu("sAiHal", "sta.ai.halaman", "berita")}${tabelKartu("sAiGalat", "sta.ai.galat", "blokir")}</div>`;
    const pasang = (id, kolomK, a, f) => pasangTabel(el.querySelector("#" + id), { kolom: kolom2(kolomK), baris: a.map(f), per: 10, satuan: "jm.pag.u.data" });
    pasang("sAiAlasan", "lal.c.alasan", ai.alasan, (r) => [lab("thal.a.", r.kunci), r.jumlah]);
    pasang("sAiHal", "sta.c.halaman", ai.halaman, (r) => [r.kunci, r.jumlah]);
    pasang("sAiGalat", "sta.ai.model", ai.galat, (r) => [`${r.fitur}: ${r.model}`, r.galat]);
  }

  /* ---------- statistik lama: halaman dan pencarian ---------- */
  async function muatLama() {
    if (S.ctl2) S.ctl2.abort();
    S.ctl2 = new AbortController();
    isi.innerHTML = hantuHtml(3);
    let d;
    try { d = await api(`/api/admin/statistik?hari=${S.hari}`, { signal: S.ctl2.signal }); } catch (e) { if (e.name !== "AbortError") isi.innerHTML = keadaan(e.kode || "umum"); return; }
    nanti(() => {
      const h = d.harian || [];
      const titik = (k) => h.map((p) => ({ label: tanggal(p.tanggal), v: p[k] || 0 }));
      isi.innerHTML = `<div class="jm-adm-dua">${kartuGrafik("sta.halaman", "berita", titik("halaman"), "sta-g1")}${kartuGrafik("sta.cari", "cari", titik("cari"), "sta-g2")}</div>
        <div class="sta-masonry">${tabelKartu("sHal", "sta.top_halaman", "berita")}${tabelKartu("sCari", "sta.top_cari", "cari")}</div>`;
      const baris = (a, f) => (a || []).map((r) => [f(r.kunci), r.jumlah]);
      gambarAi(d.ai);
      pasangTabel(isi.querySelector("#sHal"), { kolom: kolom2("sta.c.halaman"), baris: baris(d.halaman, String), per: 10, satuan: "jm.pag.u.data" });
      const tabelCari = (a) => pasangTabel(isi.querySelector("#sCariT"), { kolom: kolom2("sta.c.kata"), baris: baris(a, (k) => samar(String(k))), per: 10, satuan: "jm.pag.u.data" });
      isi.querySelector("#sCari").innerHTML = `<label class="jm-centang"><input type="checkbox" id="sKosong"><span>${esc(t("sta.kosong_saja"))}</span></label><div id="sCariT"></div>`;
      isi.querySelector("#sKosong").addEventListener("change", (e) => nanti(() => tabelCari(e.target.checked ? d.kosong : d.cari)));
      tabelCari(d.cari);
    });
  }
}
