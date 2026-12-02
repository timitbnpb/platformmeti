/* Klub pembeli hijau di /pasar-listrik-hijau (G45-1105; ALUR gelombang 4 §10). Syarat versi 0 tampil berlabel draf (Q-04).
   Gabung dan keluar hanya untuk pemilik atau pengelola organisasi (server yang menjaga); agregat hanya untuk anggota klub aktif, admin, dan super.
   Sel di bawah ambang datang null dari server dan tampil "<3": layar tidak menghitung ulang, tidak menjumlah sel tertekan, dan tidak menebak.
   Tanpa unduhan. INP: pilihan tahun dan nomor halaman berubah seketika; peta dan tabel digambar lewat nanti(). */
import { t, angka, tanggal, tanggalDariUnix } from "/i18n.js";
import { api, esc, ikon, nanti, galatTeks, hantuHtml, pesanHtml } from "/inti/umum.js";
import { exHtml, pilihHtml } from "/inti/komponen.js";
import { pasangTabel } from "/admin_tabel.js";
import { PROV } from "/inti/prov_singkat.js";
import { K_ANON_KLUB } from "/inti/anon.js";
import { siapTautan, naikkan, tautOrg, rinci } from "/inti/tautan.js";

for (const href of ["/klub.css", "/info.css"]) if (!document.querySelector(`link[href="${href}"]`)) document.head.insertAdjacentHTML("beforeend", `<link rel="stylesheet" href="${esc(href)}">`);

const PIL = { menunggu: "jm-pil-warn", aktif: "jm-pil-ok", ditolak: "jm-pil-bad", keluar: "jm-pil-mati" };
const SYARAT = ["minat", "tanpa_janji", "tanpa_uang", "nama", "keluar", "setuju_admin"];
const HIDUP = ["menunggu", "aktif"];
const namaProv = (k) => PROV[k]?.[0] || String(k);
const orgHtml = (id) => tautOrg(id); // tautOrg meng-escape nama dan id

export async function pasangKlub(el) {
  const S = { saya: null, ag: null, agGalat: null, tahun: null, galat: null, keluar: null };
  const k = () => S.ag?.k || K_ANON_KLUB;
  const tekanHtml = () => `<span class="klb-tekan">${esc(t("klb.tekan", { k: angka(k()) }))}</span>`;
  const bungkus = (isiHtml) => exHtml({ id: "klub", ikon: "petir", topik: t("klb.ey"), judulHtml: esc(t("klb.j")), subHtml: esc(t("klb.sub")), isiHtml });
  const syaratHtml = () => `<section class="klb-syarat" aria-labelledby="klbSyaratJ"><header><h3 id="klbSyaratJ">${esc(t("klb.syarat.j"))}</h3><span class="jm-pil jm-pil-warn">${ikon("ubah", 14)}<span>${esc(t("klb.syarat.draf"))}</span></span></header>
    <p class="jm-bantu">${esc(t("klb.syarat.d"))}</p><ul>${SYARAT.map((s) => `<li>${esc(t("klb.syarat." + s))}</li>`).join("")}</ul></section>`;

  async function muat() {
    el.innerHTML = bungkus(hantuHtml(4));
    try { [S.saya] = await Promise.all([api("/api/klub/saya"), siapTautan("org").catch(() => {})]); S.galat = null; } catch (e) { S.galat = e.kode || "umum"; S.saya = null; }
    S.ag = null; S.agGalat = null;
    if (S.saya) { try { S.ag = await api("/api/klub/agregat"); } catch (e) { S.agGalat = e.status === 403 ? "tutup" : e.kode || "umum"; } }
    nanti(gambar);
  }

  function anggotaHtml() {
    const org = S.saya.organisasi || [], baris = new Map((S.saya.baris || []).map((b) => [b.organisasi_id, b]));
    if (!org.length) return `<p class="klb-catat">${ikon("info", 16)}<span>${esc(t("klb.tanpa_org"))} <a href="/portal">${esc(t("klb.ke_portal"))}</a></span></p>`;
    const daftarHtml = () => org.map((id) => {
      const b = baris.get(id);
      return `<li><span class="klb-org">${orgHtml(id)}</span>${b ? `<span class="jm-pil ${PIL[b.status] || ""}">${esc(t("klb.st." + b.status))}</span>` : `<span class="jm-pil jm-pil-mati">${esc(t("klb.st.belum"))}</span>`}
        ${b && HIDUP.includes(b.status) ? `<small>${esc(t(b.tampil_nama ? "klb.nama_ya" : "klb.nama_tidak"))}, ${esc(t("klb.sejak", { tgl: tanggal(tanggalDariUnix(b.dibuat)) }))}</small><button type="button" class="jm-tbl jm-tbl-kecil" data-klb="keluar" data-id="${esc(id)}">${ikon("keluar", 16)}<span>${esc(t("klb.keluar"))}</span></button>` : ""}
        ${b?.status === "ditolak" && b.alasan ? `<small class="klb-alasan">${esc(t("klb.alasan", { alasan: b.alasan }))}</small>` : ""}</li>`;
    }).join("");
    const bisa = org.filter((id) => !HIDUP.includes(baris.get(id)?.status));
    const formHtml = () => bisa.length ? `<form class="klb-form" id="klbForm" novalidate><h4>${esc(t("klb.gabung.j"))}</h4>
      ${bisa.length > 1 ? `<div class="jm-medan"><span class="klb-l">${esc(t("klb.f.org"))}</span>${pilihHtml({ id: "klbOrg", ikon: "gedung", label: t("klb.f.org"), opsi: bisa.map((id) => [id, rinci("org", id)?.nama || id]), nilai: bisa[0] })}</div>` : `<input type="hidden" id="klbOrg" value="${esc(bisa[0])}">`}
      <label class="klb-cek"><input type="checkbox" id="klbSetuju" required aria-describedby="klbSetujuB"><span>${esc(t("klb.f.setuju"))}</span></label><small class="jm-bantu" id="klbSetujuB">${esc(t("klb.f.setuju_b"))}</small>
      <label class="klb-cek"><input type="checkbox" id="klbNama" aria-describedby="klbNamaB"><span>${esc(t("klb.f.nama"))}</span></label><small class="jm-bantu" id="klbNamaB">${esc(t("klb.f.nama_b", { k: angka(K_ANON_KLUB) }))}</small>
      <div id="klbFormPesan" aria-live="polite"></div>
      <div class="jm-aksi"><button type="submit" class="jm-tbl jm-tbl-utama">${ikon("centang", 16)}<span>${esc(t("klb.gabung.kirim"))}</span></button></div></form>` : "";
    return `<h4>${esc(t("klb.milik.j"))}</h4><ul class="klb-milik">${daftarHtml()}</ul>${formHtml()}`;
  }

  function gambar() {
    if (S.galat === "fitur_belum_aktif") { el.innerHTML = ""; return; }
    if (S.galat) { el.innerHTML = bungkus(`<div class="jm-galat" role="alert">${ikon("peringatan", 32)}<p>${esc(galatTeks(S.galat))}</p><button type="button" class="jm-tbl" data-aksi="ulang">${esc(t("jm.galat.ulang"))}</button></div>`); return; }
    el.innerHTML = bungkus(`<div class="klb-belah"><div class="klb-kiri">${syaratHtml()}</div><div class="klb-kanan"><div id="klbPesan" aria-live="polite"></div>${anggotaHtml()}</div></div>
      <section class="klb-ag" aria-labelledby="klbAgJ"><h3 id="klbAgJ">${esc(t("klb.ag.j"))}</h3><div id="klbAg"></div></section>
      <dialog class="jm-dlg klb-dlg" id="klbDlg" aria-labelledby="klbDlgJ"></dialog>`);
    naikkan(el);
    agregat();
  }

  function agregat() {
    const w = el.querySelector("#klbAg"); if (!w) return;
    if (S.agGalat === "tutup") { w.innerHTML = `<p class="klb-catat">${ikon("kunci", 16)}<span>${esc(t("klb.ag.tutup"))}</span></p>`; return; }
    if (!S.ag) { w.innerHTML = `<p class="klb-catat">${ikon("info", 16)}<span>${esc(galatTeks(S.agGalat || "umum"))}</span></p>`; return; }
    const a = S.ag, tahun = [...new Set(a.sel.map((x) => x.tahun_mulai))].sort((x, y) => x - y);
    if (!a.sel.length) { w.innerHTML = `<div class="jm-kosong" role="status">${ikon("petir", 32)}<p>${esc(t("klb.ag.kosong"))}</p></div>`; return; }
    if (!tahun.includes(S.tahun)) S.tahun = tahun[0];
    const namaHtml = () => a.anggota?.length ? `<div class="klb-nama-w"><h4>${esc(t("klb.ag.nama_j", { n: angka(a.anggota.length) }))}</h4><ul class="klb-nama-d">${a.anggota.map((id) => `<li>${orgHtml(id)}</li>`).join("")}</ul></div>` : "";
    w.innerHTML = `<dl class="klb-ubin"><div><dt>${esc(t("klb.ag.anggota"))}</dt><dd>${a.anggota_klub === null ? tekanHtml() : esc(angka(a.anggota_klub))}</dd></div>
        <div><dt>${esc(t("klb.ag.pembeli"))}</dt><dd>${a.total ? esc(angka(a.total.pembeli)) : `<span class="klb-tekan">${esc(t("klb.ag.total_tutup"))}</span>`}</dd></div>
        <div><dt>${esc(t("klb.ag.mwh"))}</dt><dd>${a.total ? `${esc(angka(a.total.mwh_tahun))}<small>MWh</small>` : `<span class="klb-tekan">${esc(t("klb.ag.total_tutup"))}</span>`}</dd></div></dl>
      <div class="sy-seg klb-seg" role="group" aria-label="${esc(t("klb.ag.tahun"))}">${tahun.map((y) => `<button type="button" data-klb-tahun="${esc(y)}" aria-pressed="${esc(y === S.tahun)}">${esc(String(y))}</button>`).join("")}</div>
      <div id="klbPeta" class="klb-peta"></div><div id="klbTabel"></div>${namaHtml()}
      <p class="klb-catat">${ikon("kunci", 16)}<span>${esc(t("klb.ag.aturan", { k: angka(k()) }))}</span></p>`;
    naikkan(w);
    petaDanTabel();
  }
  async function petaDanTabel() {
    const sel = S.ag.sel.filter((x) => x.tahun_mulai === S.tahun), tahun = S.tahun;
    const maks = Math.max(1, ...sel.map((x) => x.pembeli || 0));
    const wadah = document.createElement("div"); el.querySelector("#klbTabel")?.replaceChildren(wadah);
    pasangTabel(wadah, { baris: sel, per: 10, kosong: "klb.ag.kosong", satuan: "klb.u_prov", awal: { k: "pembeli", arah: -1 }, kolom: [
      { k: "prov", judul: t("klb.k.prov"), nilai: (r) => namaProv(r.prov), tampil: (r) => `<a href="/wilayah/${encodeURIComponent(r.prov)}">${esc(namaProv(r.prov))}</a>` },
      { k: "pembeli", judul: t("klb.k.pembeli"), num: true, tampil: (r) => (r.tekan ? tekanHtml() : esc(angka(r.pembeli))) },
      { k: "mwh_tahun", judul: t("klb.k.mwh"), num: true, tampil: (r) => (r.tekan ? tekanHtml() : esc(angka(r.mwh_tahun))) }] });
    const data = new Map(sel.map((x) => [String(x.prov), x.tekan ? { kelas: 0, tip: t("klb.tip_tekan", { prov: namaProv(x.prov), k: angka(k()) }) } : { kelas: Math.min(4, 1 + Math.floor(((x.pembeli - 1) / maks) * 4)), tip: t("klb.tip", { prov: namaProv(x.prov), n: angka(x.pembeli), mwh: angka(x.mwh_tahun) }) }]));
    const legenda = [{ kelas: "inf-k0", teks: t("klb.tekan", { k: angka(k()) }) }, { kelas: "inf-k1", teks: angka(k()) }, { kelas: "inf-k4", teks: angka(maks) }, { kelas: "inf-kx", teks: t("klb.leg_kosong") }];
    try {
      const { petaKoroplet } = await import("/peta_koroplet.js");
      const html = await petaKoroplet({ data, nama: namaProv, label: t("klb.peta", { tahun }), legenda });
      const p = el.querySelector("#klbPeta");
      if (p && S.tahun === tahun) p.innerHTML = html;
    } catch { /* tanpa peta: tabel tetap memuat semua angka */ }
  }

  const kabari = (jenis, teks) => { const p = el.querySelector("#klbPesan"); if (p) p.innerHTML = teks ? pesanHtml(jenis, teks) : ""; };
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-aksi=ulang]")) return muat();
    const dlg = el.querySelector("#klbDlg");
    if (e.target.closest("[data-aksi=tutup]")) return dlg?.close();
    const y = e.target.closest("[data-klb-tahun]");
    if (y) { S.tahun = +y.dataset.klbTahun; for (const b of y.parentElement.children) b.setAttribute("aria-pressed", String(b === y)); nanti(petaDanTabel); return; }
    const b = e.target.closest("[data-klb=keluar]");
    if (b && dlg) {
      S.keluar = b.dataset.id;
      dlg.innerHTML = `<form class="jm-form"><h2 id="klbDlgJ">${esc(t("klb.keluar_j"))}</h2><p>${esc(t("klb.keluar_d"))}</p><div id="klbDlgPesan" aria-live="polite"></div>
        <div class="jm-aksi"><button type="button" class="jm-tbl" data-aksi="tutup" autofocus>${esc(t("jm.batal"))}</button><button type="submit" class="jm-tbl jm-tbl-bahaya">${ikon("keluar", 16)}<span>${esc(t("klb.keluar"))}</span></button></div></form>`;
      dlg.showModal();
    }
  });
  el.addEventListener("submit", async (e) => {
    e.preventDefault();
    const kirim = e.target.querySelector("button[type=submit]");
    if (e.target.id === "klbForm") {
      const pesan = el.querySelector("#klbFormPesan"), setuju = el.querySelector("#klbSetuju");
      if (!setuju.checked) { pesan.innerHTML = pesanHtml("galat", t("klb.g.setuju")); setuju.focus(); return; }
      kirim.disabled = true;
      try { await api("/api/klub/gabung", { metode: "POST", badan: { organisasi_id: el.querySelector("#klbOrg").value, tampil_nama: el.querySelector("#klbNama").checked, setuju: true } }); await muat(); nanti(() => kabari("ok", t("klb.ok.gabung"))); }
      catch (er) { kirim.disabled = false; pesan.innerHTML = pesanHtml("galat", er.status === 403 ? t("klb.g.bukan_pengelola") : er.status === 409 ? t("klb.g.sudah") : galatTeks(er.kode || "umum")); }
      return;
    }
    kirim.disabled = true;
    try { await api("/api/klub/keluar", { metode: "POST", badan: { organisasi_id: S.keluar } }); el.querySelector("#klbDlg")?.close(); await muat(); nanti(() => kabari("ok", t("klb.ok.keluar"))); }
    catch (er) { kirim.disabled = false; el.querySelector("#klbDlgPesan").innerHTML = pesanHtml("galat", galatTeks(er.kode || "umum")); }
  });
  document.addEventListener("jm:bahasa", () => { if (S.saya || S.galat) nanti(gambar); });
  await muat();
}
