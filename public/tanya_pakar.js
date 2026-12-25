/* Tanya pakar di /diskusi (RANCANGAN-INDUK-100 butir 94): anggota bertanya, admin meneruskan ke pakar, pakar menjawab, admin menyetujui, penanya membaca.
   Jawaban baru tampil ke penanya sesudah disetujui admin; server yang menegakkannya. Teks pengguna selalu teks polos lewat esc().
   INP: tombol dan nomor halaman berubah seketika; daftar menyusul lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { esc, ikon, api, nanti, hantuHtml, pesanHtml, galatTeks } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { jendelaBorang } from "/inti/borang.js";
import { navLokal as navLokalHtml, pasangLokal } from "/inti/paginasi.js";

const PER = 5;
const tglDetik = (u) => tanggal(new Date(u * 1000).toISOString().slice(0, 10));
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const pilHtml = (kelas, kunci, p) => `<span class="jm-pil ${esc(kelas)}">${esc(t(kunci, p))}</span>`;
const bantuHtml = (kunci) => `<p class="jm-bantu">${esc(t(kunci))}</p>`;
const isiHtml = (s) => String(s || "").split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join("");
const tautHtml = (x) => (x.jenis && x.sasaran_id ? `<a class="jm-pil" href="/diskusi?jenis=${encodeURIComponent(x.jenis)}&id=${encodeURIComponent(x.sasaran_id)}">${ikon("tautan", 14)}<span>${esc(t("ds.jenis." + x.jenis))}</span></a>` : "");
const butirHtml = (h, i) => "<li" + (i >= PER ? " hidden" : "") + ">" + h + "</li>"; // h = HTML dari pembuat *Html di berkas ini
const daftarHtml = (butir, kosong, satuan) => (butir.length ? `<ul class="tp-daftar" data-tp-daftar>${butir.map((h, i) => butirHtml(h, i)).join("")}</ul>${navLokalHtml({ total: butir.length, per: PER, satuan })}` : bantuHtml(kosong));
const galatKirim = (peta) => (e) => { throw { teks: peta[e.status] ? t(peta[e.status]) : undefined, kode: e.kode }; };
const kepalaSubHtml = (ik, kunci, n) => `<h3 class="tp-sub">${ikon(ik, 16)}<span>${esc(t(kunci))}</span>${n == null ? "" : `<span class="jm-pil">${esc(angka(n))}</span>`}</h3>`;

/* penanya: status pertanyaan tanpa menyebut siapa pakarnya sebelum jawaban disetujui */
const statusSayaHtml = (x) => (x.jawaban ? pilHtml("jm-pil-ok", "tp.s.terjawab") : x.diteruskan ? pilHtml("jm-pil-warn", "tp.s.diteruskan", { tgl: tanggal(x.batas) }) : pilHtml("", "tp.s.menunggu"));
const jawabanHtml = (j) => `<div class="tp-jawab">${isiHtml(j.isi)}<p class="tp-meta">${ikon("orang", 14)}<span>${esc(t("tp.dijawab", { nama: j.pakar_nama, tgl: tglDetik(j.dibuat) }))}</span></p></div>`;
const sayaHtml = (x) => `<div class="tp-tanya">${isiHtml(x.isi)}</div><p class="tp-meta"><span>${esc(tglDetik(x.dibuat))}</span>${tautHtml(x)}${statusSayaHtml(x)}</p>${x.jawaban ? jawabanHtml(x.jawaban) : ""}`;
const putusanHtml = (j) => (j.putusan === "setuju" ? pilHtml("jm-pil-ok", "tp.p.setuju") : j.putusan === "tolak" ? pilHtml("jm-pil-bad", "tp.p.tolak") : pilHtml("jm-pil-warn", "tp.p.menunggu"));
const jawabanSayaHtml = (j) => `<div class="tp-jawab">${isiHtml(j.isi)}<p class="tp-meta"><span>${esc(tglDetik(j.dibuat))}</span>${putusanHtml(j)}${j.alasan ? `<span>${esc(j.alasan)}</span>` : ""}</p></div>`;
const bisaJawab = (x) => !x.jawaban.some((j) => j.putusan !== "tolak");
const untukSayaHtml = (x) => `<div class="tp-tanya">${isiHtml(x.isi)}</div><p class="tp-meta">${tautHtml(x)}${pilHtml("jm-pil-warn", "tp.batas", { tgl: tanggal(x.batas) })}</p>${x.jawaban.map((j) => jawabanSayaHtml(j)).join("")}
  ${bisaJawab(x) ? `<div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-tp-jawab="${Number(x.id)}">${ikon("ubah", 16)}<span>${esc(t("tp.jawab"))}</span></button></div>` : ""}`;
const antreHtml = (x) => {
  const tunggu = x.jawaban.find((j) => !j.putusan), setuju = x.jawaban.some((j) => j.putusan === "setuju");
  return `<div class="tp-tanya">${isiHtml(x.isi)}</div><p class="tp-meta">${ikon("orang", 14)}<span>${esc(t("tp.adm.penanya", { nama: x.penanya_nama, tgl: tglDetik(x.dibuat) }))}</span>${tautHtml(x)}
    ${x.pakar_nama ? pilHtml("", "tp.adm.pakar", { nama: x.pakar_nama, tgl: tanggal(x.batas) }) : pilHtml("jm-pil-warn", "tp.adm.belum")}</p>
    ${x.jawaban.map((j) => `<details class="tp-jawab"${j.putusan ? "" : " open"}><summary>${esc(t("tp.adm.jawaban", { tgl: tglDetik(j.dibuat) }))} ${putusanHtml(j)}</summary>${isiHtml(j.isi)}${j.alasan ? `<p class="tp-meta"><span>${esc(j.alasan)}</span></p>` : ""}
      ${j.putusan ? "" : `<div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-tp-putus="setuju" data-id="${Number(j.id)}">${ikon("centang", 16)}<span>${esc(t("tp.adm.setujui"))}</span></button><button type="button" class="jm-tbl" data-tp-putus="tolak" data-id="${Number(j.id)}">${ikon("silang", 16)}<span>${esc(t("tp.adm.tolak"))}</span></button></div>`}</details>`).join("")}
    ${tunggu || setuju ? "" : `<div class="jm-aksi"><button type="button" class="jm-tbl${x.pakar_nama ? "" : " jm-tbl-utama"}" data-tp-terus="${Number(x.id)}">${ikon("surel", 16)}<span>${esc(t(x.pakar_nama ? "tp.adm.ganti" : "tp.adm.teruskan"))}</span></button></div>`}`;
};

/** sasaran = { jenis, id } pada halaman diskusi satu artikel; admin = akun admin atau super. */
export function pasangTanyaPakar(el, { sasaran = null, admin = false } = {}) {
  el.className = "ds-hal tp";
  el.innerHTML = exHtml({ id: "ex-tanya-pakar", ikon: "tanya", topik: t("tp.ey"), judulHtml: esc(t("tp.j")), subHtml: esc(t("tp.sub")),
    isiHtml: `<form class="tp-form" id="tpForm"><div class="jm-medan"><label for="tpIsi">${esc(t("tp.f.isi"))}</label><textarea class="jm-isian" id="tpIsi" rows="3" minlength="10" maxlength="2000" required aria-describedby="tpKet"></textarea>
      <p class="jm-bantu" id="tpKet">${esc(t(sasaran ? "tp.f.ket_taut" : "tp.f.ket"))}</p></div><div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("surel", 16)}<span>${esc(t("tp.kirim"))}</span></button></div><div id="tpPesan" aria-live="polite"></div></form>
      <div id="tpTerjawab"></div><div id="tpSaya" aria-live="polite">${hantuHtml(3)}</div>` })
    + (admin ? exHtml({ id: "ex-tanya-antre", ikon: "daftar2", topik: t("tp.adm.ey"), judulHtml: esc(t("tp.adm.j")), subHtml: esc(t("tp.adm.sub")), isiHtml: `<div id="tpAntre" aria-live="polite">${hantuHtml(3)}</div>` }) : "");
  const $ = (id) => el.querySelector("#" + id);
  const gagalHtml = (e) => pesanHtml("galat", galatTeks(e.kode || "umum"));
  let D = null;

  async function muat() {
    try { D = await api("/api/tanya-pakar"); } catch (e) { $("tpSaya").innerHTML = gagalHtml(e); return; }
    nanti(() => { $("tpSaya").innerHTML = (D.untuk_saya.length ? kepalaSubHtml("ubah", "tp.untuk_saya", D.untuk_saya.length) + daftarHtml(D.untuk_saya.map(untukSayaHtml), "tp.untuk_saya_kosong", "tp.satuan") : "")
      + kepalaSubHtml("orang", "tp.saya", D.saya.length) + daftarHtml(D.saya.map(sayaHtml), "tp.saya_kosong", "tp.satuan"); });
  }
  async function muatTerjawab() {
    if (!sasaran) return;
    try {
      const d = await api(`/api/tanya-pakar/terjawab?jenis=${encodeURIComponent(sasaran.jenis)}&sasaran_id=${encodeURIComponent(sasaran.id)}`);
      $("tpTerjawab").innerHTML = kepalaSubHtml("centang", "tp.terjawab", d.baris.length) + daftarHtml(d.baris.map((x) => `<div class="tp-tanya">${isiHtml(x.isi)}</div>${jawabanHtml(x.jawaban)}`), "tp.terjawab_kosong", "tp.satuan");
    } catch { /* daftar pelengkap: tanpa daftar pun formulir tetap bisa dipakai */ }
  }
  async function muatAntre() {
    if (!admin) return;
    let d;
    try { d = await api("/api/admin/tanya-pakar"); } catch (e) { $("tpAntre").innerHTML = gagalHtml(e); return; }
    nanti(() => { $("tpAntre").innerHTML = daftarHtml(d.baris.map(antreHtml), "tp.adm.kosong", "tp.satuan"); });
  }
  const segar = () => { muat(); muatAntre(); muatTerjawab(); };

  el.addEventListener("submit", async (e) => {
    if (e.target.id !== "tpForm") return;
    e.preventDefault();
    const b = e.target.querySelector("[type=submit]"), isi = $("tpIsi").value.trim();
    b.disabled = true; $("tpPesan").innerHTML = "";
    try {
      await api("/api/tanya-pakar", { metode: "POST", badan: { isi, ...(sasaran && { jenis: sasaran.jenis, sasaran_id: sasaran.id }) } });
      $("tpIsi").value = ""; $("tpPesan").innerHTML = pesanHtml("ok", t("tp.terkirim")); segar();
    } catch (x) { $("tpPesan").innerHTML = pesanHtml("galat", x.status === 422 ? t("tp.g.isi") : galatTeks(x.kode || "umum")); }
    b.disabled = false;
  });
  el.addEventListener("click", (e) => {
    const q = (s) => e.target.closest(s), jawab = q("[data-tp-jawab]"), terus = q("[data-tp-terus]"), putus = q("[data-tp-putus]");
    if (jawab) jendelaBorang({ judul: t("tp.jawab"), tombol: t("tp.jawab.kirim"), isiHtml: () => bantuHtml("tp.jawab.ket"),
      medan: [{ nama: "isi", label: "tp.jawab.isi", jenis: "panjang", wajib: true, min: 10, maks: 6000 }],
      kirim: async (v) => { await api(`/api/tanya-pakar/${Number(jawab.dataset.tpJawab)}/jawab`, { metode: "POST", badan: v }).catch(galatKirim({ 409: "tp.g.sudah", 404: "tp.g.hilang" })); segar(); } });
    else if (terus) jendelaBorang({ judul: t("tp.adm.teruskan"), tombol: t("tp.adm.teruskan"), ikonTombol: "surel", isiHtml: () => bantuHtml("tp.adm.terus_ket"),
      medan: [{ nama: "pakar_surel", label: "tp.adm.f.surel", jenis: "teks", wajib: true, maks: 200, bantu: "tp.adm.f.surel_b" }, { nama: "batas", label: "tp.adm.f.batas", jenis: "tanggal", wajib: true, nilai: new Date(Date.now() + 7 * 86400e3 + 7 * 3600e3).toISOString().slice(0, 10) }],
      kirim: async (v) => { if (v.batas < hariIni()) throw { teks: t("tp.g.batas") }; await api(`/api/admin/tanya-pakar/${Number(terus.dataset.tpTerus)}/teruskan`, { metode: "POST", badan: v }).catch(galatKirim({ 422: "tp.g.pakar", 409: "tp.g.sudah" })); segar(); } });
    else if (putus) {
      const tolak = putus.dataset.tpPutus === "tolak", kirim = (alasan) => api(`/api/admin/tanya-pakar/jawab/${Number(putus.dataset.id)}/putus`, { metode: "POST", badan: { putusan: putus.dataset.tpPutus, ...(alasan && { alasan }) } }).catch(galatKirim({ 404: "tp.g.diputus" })).then(segar);
      jendelaBorang({ judul: t(tolak ? "tp.adm.tolak" : "tp.adm.setujui"), tombol: t(tolak ? "tp.adm.tolak" : "tp.adm.setujui"), ikonTombol: tolak ? "silang" : "centang", isiHtml: () => bantuHtml(tolak ? "tp.adm.tolak_ket" : "tp.adm.setuju_ket"),
        medan: tolak ? [{ nama: "alasan", label: "tp.adm.f.alasan", jenis: "panjang", wajib: true, min: 3, maks: 500 }] : [], kirim: (v) => kirim(v.alasan) });
    }
  });
  pasangLokal(el, (w) => [...w.previousElementSibling.children]);
  segar();
}
