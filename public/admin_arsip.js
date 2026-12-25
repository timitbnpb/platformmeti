/* /admin tab Arsip (ARSIP-GALERI): kelola dokumen, unggah banyak berkas, tanda hampir sama, impor zip obrolan (admin_arsip_lanjut.js), dan jawab permintaan berkas resmi.
   Unggah banyak: sidik SHA-256 tiap berkas dihitung di Worker peramban (inti/sidik.js), dicocokkan ke server sebelum ada yang dikirim (G-5),
   dan bila admin menyertakan daftar label, labelnya dipasang lewat sidik berkas (G-8). Hak tetap ditegakkan server.
   INP: tab, centang, dan nomor halaman berubah seketika; tabel menyusul lewat nanti(). */
import { t, tanggal, tanggalDariUnix, angka } from "/i18n.js";
import { esc, api, nanti, debounce, hantuHtml, kosongHtml, galatHtml, ikon, galatTeks, pesanHtml } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman, navLokal as navLokalHtml, pasangLokal } from "/inti/paginasi.js";
import { cariHtml, pilihHtml } from "/inti/komponen.js";
import { sidikBerkas, kirimBerkas } from "/inti/sidik.js";
import { miripRangka, miripHtml, pilahZip } from "/admin_arsip_lanjut.js";
import { PIL_AKSES, MAKS_ARSIP, ukuranTeks, namaProv, opsiProv, opsiHtml, opsiJenis, opsiAkses, bukaDialog } from "/arsip_umum.js";

const TAB = [["dokumen", "buku"], ["unggah", "unggah"], ["mirip", "salin"], ["minta", "surel"]];
const PIL_COCOK = { siap: "jm-pil-ok", tanpa_label: "jm-pil-warn", sudah_ada: "", ganda: "", jangan_dimuat: "jm-pil-bad", label_salah: "jm-pil-bad", terlalu_besar: "jm-pil-bad", tersimpan: "jm-pil-ok", gagal: "jm-pil-bad" };
const PER_UNGGAH = 20, MAKS_BERKAS = 1000;
// isi = HTML kendali yang sudah di-escape pembuatnya (teksHtml, selHtml, atau literal di berkas ini).
const medanHtml = (id, label, isi, bantu = "") => `<div class="jm-medan"><label for="${esc(id)}">${esc(label)}</label>` + isi + `${bantu ? `<small class="jm-bantu">${esc(bantu)}</small>` : ""}</div>`;
// lain = atribut tambahan yang ditulis di berkas ini, bukan data.
const teksHtml = (id, nilai, maks, lain = "") => `<input class="jm-isian" id="${esc(id)}" maxlength="${Number(maks)}" value="${esc(nilai ?? "")}"` + lain + ">";
const selHtml = (id, opsi, nilai, kosong) => `<select class="jm-pilih" data-ikon="jenis" id="${esc(id)}">${opsiHtml(opsi, nilai, kosong)}</select>`;
const tanpaEkstensi = (n) => n.replace(/\.[a-z0-9]{1,5}$/i, "").replace(/[_]+/g, " ").trim().slice(0, 200);

export function panelArsip(wadah) {
  const el = document.createElement("div");
  wadah.replaceChildren(el);
  const S = { tab: "dokumen", q: "", jenis: "", akses: "", status: "", hal: 1, d: null, urutan: 0, pilih: new Set(), unggah: [], daftar: null, sibuk: false };
  el.innerHTML = `<header class="jm-adm-bhd"><div><h3>${esc(t("aar.j"))}</h3><p class="jm-bantu">${esc(t("aar.bantu"))}</p></div></header>
    <div class="jm-tab" role="tablist" aria-label="${esc(t("aar.tab"))}">${TAB.map(([k, ik], i) => `<button type="button" role="tab" data-atab="${esc(k)}" aria-selected="${i === 0 ? "true" : "false"}" tabindex="${i ? "-1" : "0"}">${ikon(ik, 18)}<span>${esc(t("aar.tab." + k))}</span></button>`).join("")}</div>
    <div id="aarIsi"></div>`;
  const isi = el.querySelector("#aarIsi"), $ = (s) => el.querySelector(s);

  /* ---------- Dokumen ---------- */
  function dokumenRangka() {
    isi.innerHTML = `<div class="jm-bar ars-bar">${cariHtml({ id: "aarCari", label: t("ars.cari") })}
      ${pilihHtml({ id: "aarJenis", ikon: "jenis", label: t("ars.f.jenis"), opsi: [["", t("ars.f.jenis")], ...opsiJenis()], nilai: S.jenis })}
      ${pilihHtml({ id: "aarAkses", ikon: "kunci", label: t("aar.f.akses"), opsi: [["", t("aar.f.akses")], ...opsiAkses()], nilai: S.akses })}
      ${pilihHtml({ id: "aarStatus", ikon: "status", label: t("aar.f.status"), opsi: [["", t("aar.f.status")], ["aktif", t("aar.st.aktif")], ["ditarik", t("aar.st.ditarik")]], nilai: S.status })}</div>
      <div class="ars-pilihan" id="aarPilihan" aria-live="polite"></div><div id="aarTabel" aria-live="polite"></div>`;
    $("#aarCari").value = S.q;
    muat();
  }
  async function muat() {
    const host = $("#aarTabel"), urutan = ++S.urutan;
    if (!host) return;
    host.innerHTML = hantuHtml(5);
    const p = new URLSearchParams({ hal: S.hal });
    for (const k of ["q", "jenis", "akses", "status"]) if (S[k]) p.set(k, S[k]);
    let d;
    try { d = await api("/api/arsip?" + p); } catch (e) { if (urutan === S.urutan) host.innerHTML = galatHtml(e.kode || "umum"); return; }
    if (urutan !== S.urutan || !host.isConnected) return;
    if (!d.baris.length && S.hal > 1) { S.hal -= 1; return muat(); }
    S.d = d;
    nanti(() => { if (host.isConnected) { host.innerHTML = tabelHtml(); pilihan(); } });
  }
  function tabelHtml() {
    const { baris, total, per } = S.d;
    if (!baris.length) return kosongHtml(S.q || S.jenis || S.akses || S.status ? "ars.kosong.saring" : "aar.kosong");
    const kol = ["ars.c.dokumen", "ars.c.jenis", "ars.c.label", "ars.c.berkas", "aar.c.status", "ars.c.aksi"];
    return `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr><th scope="col" class="ars-cek"><label class="ars-kotak"><input type="checkbox" id="aarSemua"><span class="sr">${esc(t("aar.pilih.semua"))}</span></label></th>${kol.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${baris.map((r) => `<tr>
      <td class="ars-cek" data-l="${esc(t("aar.pilih"))}"><label class="ars-kotak"><input type="checkbox" data-pilih="${Number(r.id)}"${S.pilih.has(r.id) ? " checked" : ""}><span class="sr">${esc(t("aar.pilih.satu", { judul: r.judul }))}</span></label></td>
      <td data-l="${esc(t(kol[0]))}"><span class="jm-ringkas-sel"><b>${esc(r.judul)}</b>${r.nomor ? `<small>${esc(r.nomor)}</small>` : ""}<small>${r.tanggal ? esc(tanggal(r.tanggal)) : r.tahun ? esc(String(r.tahun)) : esc(t("aar.tanpa_tanggal"))}</small></span></td>
      <td data-l="${esc(t(kol[1]))}"><span class="jm-ringkas-sel"><span class="jm-pil">${esc(t("ars.j." + r.jenis))}</span><span class="jm-pil ${esc(PIL_AKSES[r.akses] || "")}">${esc(t("ars.a." + r.akses))}</span>${r.resmi ? `<span class="jm-pil jm-pil-ok">${esc(t("aar.resmi"))}</span>` : ""}</span></td>
      <td data-l="${esc(t(kol[2]))}">${esc([r.acara, r.unit, namaProv(r.kode_prov)].filter(Boolean).join(", ") || "-")}</td>
      <td data-l="${esc(t(kol[3]))}"><span class="jm-ringkas-sel"><span>${esc(String(r.tipe).toUpperCase())}, ${esc(ukuranTeks(r.ukuran))}</span><small>${esc(t("bks.versi", { n: Number(r.versi) }))}</small></span></td>
      <td data-l="${esc(t(kol[4]))}"><span class="jm-pil ${r.status === "aktif" ? "jm-pil-ok" : "jm-pil-bad"}">${esc(t("aar.st." + r.status))}</span></td>
      <td data-l="${esc(t(kol[5]))}"><span class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil" data-kelola="${Number(r.id)}">${ikon("ubah", 14)}<span>${esc(t("aar.kelola"))}</span></button><a class="jm-tbl jm-tbl-kecil" href="/api/arsip/${Number(r.id)}/unduh" download>${ikon("unduh", 14)}<span>${esc(t("ars.unduh"))}</span></a></span></td></tr>`).join("")}</tbody></table></div>
      ${paginasiHtml({ hal: S.hal, total, per, satuan: "jm.pag.u.dokumen" })}`;
  }
  function pilihan() {
    const host = $("#aarPilihan");
    if (!host) return;
    const n = S.pilih.size, semua = $("#aarSemua"), tampil = S.d?.baris || [];
    if (semua) { const k = tampil.filter((r) => S.pilih.has(r.id)).length; semua.checked = !!k && k === tampil.length; semua.indeterminate = !!k && k < tampil.length; }
    host.innerHTML = n ? `<span>${esc(t("aar.dipilih", { n: angka(n) }))}</span><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-label>${ikon("tag", 14)}<span>${esc(t("aar.label"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil" data-lepas>${esc(t("aar.lepas"))}</button>` : "";
  }
  // Isian label yang dikosongkan tidak diubah.
  function dialogLabel() {
    const ids = [...S.pilih].slice(0, 100);
    const d = bukaDialog(`<form class="jm-form" method="dialog"><h2 id="arsDlgJ">${esc(t("aar.label.j", { n: angka(ids.length) }))}</h2><p class="jm-bantu">${esc(t("aar.label.bantu"))}</p>
      <div class="ars-dua">${medanHtml("aalJenis", t("ars.l.jenis"), selHtml("aalJenis", opsiJenis(), "", t("aar.tetap")))}${medanHtml("aalAkses", t("aar.l.akses"), selHtml("aalAkses", opsiAkses(), "", t("aar.tetap")))}
      ${medanHtml("aalAcara", t("ars.l.acara"), teksHtml("aalAcara", "", 160))}${medanHtml("aalUnit", t("ars.l.unit"), teksHtml("aalUnit", "", 80))}
      ${medanHtml("aalProv", t("ars.l.prov"), selHtml("aalProv", opsiProv(), "", t("aar.tetap")))}${medanHtml("aalTahun", t("ars.l.tahun"), teksHtml("aalTahun", "", 4, ' inputmode="numeric" pattern="[0-9]{4}"'))}
      ${medanHtml("aalStatus", t("aar.l.status"), selHtml("aalStatus", [["aktif", t("aar.st.aktif")], ["ditarik", t("aar.st.ditarik")]], "", t("aar.tetap")))}</div>
      ${medanHtml("aalAkun", t("aar.akun"), teksHtml("aalAkun", "", 2000, ' autocomplete="off"'), t("aar.akun.bantu"))}
      <div id="aalGalat" aria-live="polite"></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-simpan>${ikon("centang", 16)}<span>${esc(t("aar.label.simpan"))}</span></button><button type="submit" class="jm-tbl">${esc(t("jm.batal"))}</button></div></form>`, "ars-dlg-lebar");
    d.querySelector("[data-simpan]").addEventListener("click", async (e) => {
      const v = (id) => d.querySelector("#" + id).value.trim(), badan = { ids };
      for (const [k, id] of [["jenis", "aalJenis"], ["akses", "aalAkses"], ["acara", "aalAcara"], ["unit", "aalUnit"], ["kode_prov", "aalProv"], ["status", "aalStatus"]]) if (v(id)) badan[k] = v(id);
      if (v("aalTahun")) badan.tahun = Number(v("aalTahun"));
      if (v("aalAkun")) badan.akun = v("aalAkun").split(/[\s,;]+/).filter(Boolean);
      if (Object.keys(badan).length < 2) { d.querySelector("#aalGalat").innerHTML = pesanHtml("galat", t("aar.label.kosong")); return; }
      e.currentTarget.disabled = true;
      try { await api("/api/admin/arsip/label", { metode: "POST", badan }); d.close(); S.pilih.clear(); muat(); }
      catch (x) { e.target.closest("button").disabled = false; d.querySelector("#aalGalat").innerHTML = pesanHtml("galat", galatTeks(x.kode)); }
    });
  }

  /* ---------- Kelola satu dokumen: isian, versi, tarik ---------- */
  async function kelola(id) {
    const d = bukaDialog(`<div id="akIsi">${hantuHtml(5)}</div>`, "ars-dlg-lebar");
    const host = d.querySelector("#akIsi"), q = (s) => d.querySelector(s);
    const galat = (x) => { q("#akGalat").innerHTML = pesanHtml("galat", x.kode === "arsip_ganda" ? t("galat.arsip_ganda") : galatTeks(x.kode)); };
    async function isiUlang(pesan) {
      let r;
      try { r = await api("/api/arsip/" + id); } catch (e) { host.innerHTML = `<h2 id="arsDlgJ">${esc(t("aar.kelola"))}</h2>${galatHtml(e.kode || "umum")}`; return; }
      host.innerHTML = `<form class="jm-form" method="dialog"><h2 id="arsDlgJ">${esc(t("aar.kelola.j"))}</h2>
        ${medanHtml("akJudul", t("aar.i.judul"), teksHtml("akJudul", r.judul, 200, " required"))}
        <div class="ars-dua">${medanHtml("akJenis", t("ars.l.jenis"), selHtml("akJenis", opsiJenis(), r.jenis))}${medanHtml("akAkses", t("aar.l.akses"), selHtml("akAkses", opsiAkses(), r.akses))}
        ${medanHtml("akTanggal", t("aar.i.tanggal"), `<input class="jm-isian" type="date" id="akTanggal" value="${esc(r.tanggal || "")}">`)}${medanHtml("akAcara", t("ars.l.acara"), teksHtml("akAcara", r.acara, 160))}
        ${medanHtml("akUnit", t("ars.l.unit"), teksHtml("akUnit", r.unit, 80))}${medanHtml("akProv", t("ars.l.prov"), selHtml("akProv", opsiProv(), r.kode_prov, t("aar.tanpa_prov")))}
        ${medanHtml("akNomor", t("aar.i.nomor"), teksHtml("akNomor", r.nomor, 120))}${medanHtml("akTtd", t("aar.i.ttd"), `<input class="jm-isian" type="date" id="akTtd" value="${esc(r.ditandatangani || "")}">`)}</div>
        ${medanHtml("akRingkas", t("aar.i.ringkas"), `<textarea class="jm-isian ars-area" id="akRingkas" maxlength="1000" rows="2">${esc(r.ringkas || "")}</textarea>`)}
        ${medanHtml("akAkun", t("aar.akun"), teksHtml("akAkun", (r.akun || []).map((a) => a.surel).join(", "), 2000, ' autocomplete="off"'), t("aar.akun.bantu"))}
        <label class="jm-cek"><input type="checkbox" id="akResmi"${r.resmi ? " checked" : ""}><span>${esc(t("aar.i.resmi"))}</span></label>
        ${medanHtml("akKode", t("aar.i.kode"), teksHtml("akKode", r.kode_resmi, 60, ' pattern="[a-z0-9-]{2,60}"'), t("aar.i.kode.bantu"))}
        <div id="akGalat" aria-live="polite">${pesan ? pesanHtml("ok", pesan) : ""}</div>
        <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-simpan>${ikon("centang", 16)}<span>${esc(t("jm.simpan"))}</span></button><button type="button" class="jm-tbl${r.status === "aktif" ? " jm-tbl-bahaya" : ""}" data-status="${r.status === "aktif" ? "ditarik" : "aktif"}">${esc(t(r.status === "aktif" ? "aar.tarik" : "aar.aktifkan"))}</button><button type="submit" class="jm-tbl">${esc(t("jm.tutup"))}</button></div>
        <h3 class="ars-sub">${esc(t("aar.versi.j"))}</h3>
        <ul class="ars-daftar">${(r.riwayat || []).map((v) => `<li class="ars-berkas"><span class="jm-ringkas-sel"><b>${esc(t("bks.versi", { n: Number(v.versi) }))}${v.berlaku ? ` <span class="jm-pil jm-pil-ok">${esc(t("aar.versi.berlaku"))}</span>` : ""}</b><small>${esc(v.nama)}, ${esc(ukuranTeks(v.ukuran))}, ${esc(tanggal(tanggalDariUnix(v.dibuat)))}</small>${v.catatan ? `<small>${esc(v.catatan)}</small>` : ""}</span>
          <span class="jm-aksi"><a class="jm-tbl jm-tbl-kecil" href="/api/arsip/${Number(id)}/unduh?versi=${Number(v.versi)}" download>${ikon("unduh", 14)}<span>${esc(t("ars.unduh"))}</span></a>${v.berlaku ? "" : `<button type="button" class="jm-tbl jm-tbl-kecil" data-berlaku="${Number(v.versi)}">${esc(t("aar.versi.jadikan"))}</button>`}</span></li>`).join("")}</ul>
        <div class="ars-dua">${medanHtml("akBerkas", t("aar.versi.berkas"), `<input class="jm-isian ars-berkas-in" type="file" id="akBerkas">`, t("aar.versi.bantu"))}${medanHtml("akCatatan", t("aar.versi.catatan"), teksHtml("akCatatan", "", 500))}</div>
        <div class="jm-aksi"><button type="button" class="jm-tbl" data-versi>${ikon("unggah", 16)}<span>${esc(t("aar.versi.unggah"))}</span></button></div></form>`;
    }
    host.addEventListener("click", async (e) => {
      const b = e.target.closest("button[data-simpan],button[data-status],button[data-berlaku],button[data-versi],button[data-aksi=ulang]");
      if (!b) return;
      if (b.dataset.aksi === "ulang") return void isiUlang();
      const v = (s) => q(s).value.trim();
      b.disabled = true;
      try {
        if ("simpan" in b.dataset) {
          if (!q("#akJudul").reportValidity() || !q("#akKode").reportValidity()) { b.disabled = false; return; }
          await api("/api/admin/arsip/" + id, { metode: "PATCH", badan: { judul: v("#akJudul"), jenis: v("#akJenis"), akses: v("#akAkses"), tanggal: v("#akTanggal"), acara: v("#akAcara"), unit: v("#akUnit"), kode_prov: v("#akProv"), nomor: v("#akNomor"), ditandatangani: v("#akTtd"), ringkas: v("#akRingkas"), resmi: q("#akResmi").checked, kode_resmi: v("#akKode"), akun: v("#akAkun").split(/[\s,;]+/).filter(Boolean) } });
        } else if (b.dataset.status) await api("/api/admin/arsip/" + id, { metode: "PATCH", badan: { status: b.dataset.status } });
        else if (b.dataset.berlaku) await api("/api/admin/arsip/" + id, { metode: "PATCH", badan: { berlaku: Number(b.dataset.berlaku) } });
        else {
          const f = q("#akBerkas").files[0];
          if (!f) { b.disabled = false; q("#akBerkas").focus(); return; }
          if (f.size > MAKS_ARSIP) throw { kode: "terlalu-besar" };
          await kirimBerkas(`/api/admin/arsip/${id}/versi`, { berkas: f, catatan: v("#akCatatan") });
        }
        await isiUlang(t("aar.tersimpan")); muat();
      } catch (x) { b.disabled = false; galat(x); }
    });
    isiUlang();
  }

  /* ---------- Unggah banyak ---------- */
  function unggahRangka() {
    isi.innerHTML = `<div class="ars-zona" id="aauZona"><p>${ikon("unggah", 28)}<b>${esc(t("aar.u.seret"))}</b><span>${esc(t("aar.u.batas"))}</span></p>
      <div class="jm-aksi"><label class="jm-tbl ars-pilih">${ikon("tambah", 16)}<span>${esc(t("aar.u.berkas"))}</span><input class="sr" type="file" id="aauBerkas" multiple></label>
      <label class="jm-tbl ars-pilih">${ikon("daftar", 16)}<span>${esc(t("aar.u.folder"))}</span><input class="sr" type="file" id="aauFolder" webkitdirectory multiple></label>
      <label class="jm-tbl ars-pilih">${ikon("tag", 16)}<span>${esc(t("aar.u.daftar"))}</span><input class="sr" type="file" id="aauDaftar" accept=".json,application/json"></label>
      <label class="jm-tbl ars-pilih">${ikon("diskusi", 16)}<span>${esc(t("aaz.pilih"))}</span><input class="sr" type="file" id="aauZip" accept=".zip,application/zip"></label></div>
      <p class="jm-bantu" id="aauDaftarKet">${esc(t("aar.u.daftar.bantu"))}</p><p class="jm-bantu">${esc(t("aaz.pilih.bantu"))}</p></div>
      <details class="ars-lipat"><summary>${esc(t("aar.u.bawaan"))}</summary><p class="jm-bantu">${esc(t("aar.u.bawaan.bantu"))}</p>
      <div class="ars-dua">${medanHtml("aauJenis", t("ars.l.jenis"), selHtml("aauJenis", opsiJenis(), "lainnya"))}${medanHtml("aauAkses", t("aar.l.akses"), selHtml("aauAkses", opsiAkses(), "admin"))}
      ${medanHtml("aauAcara", t("ars.l.acara"), teksHtml("aauAcara", "", 160))}${medanHtml("aauUnit", t("ars.l.unit"), teksHtml("aauUnit", "", 80))}
      ${medanHtml("aauProv", t("ars.l.prov"), selHtml("aauProv", opsiProv(), "", t("aar.tanpa_prov")))}${medanHtml("aauTahun", t("ars.l.tahun"), teksHtml("aauTahun", "", 4, ' inputmode="numeric"'))}</div></details>
      <div id="aauStatus" role="status" aria-live="polite"></div><div id="aauHasil"></div>`;
    unggahGambar();
  }
  const kabar = (teksnya, jenis) => { const h = $("#aauStatus"); if (h) h.innerHTML = teksnya ? (jenis ? pesanHtml(jenis, teksnya) : `<p class="ars-jalan">${esc(teksnya)}</p>`) : ""; };
  async function bacaDaftar(f) {
    try {
      const a = JSON.parse(await f.text());
      if (!Array.isArray(a) || a.length > 5000 || a.some((x) => !x || typeof x !== "object" || !/^[0-9a-f]{64}$/i.test(x.sha256 ?? ""))) throw 0;
      S.daftar = a.map((x) => ({ ...x, sha256: x.sha256.toLowerCase() }));
      $("#aauDaftarKet").textContent = t("aar.u.daftar.ada", { n: angka(a.length), nama: f.name });
    } catch { S.daftar = null; kabar(t("aar.u.daftar.salah"), "galat"); }
  }
  // Sidik dihitung satu per satu di Worker: layar tetap bisa dipakai, memori tidak menumpuk.
  async function terima(daftarBerkas) {
    if (S.sibuk) return;
    let berkas = [...daftarBerkas].filter((f) => !f.name.startsWith("."));
    const label = berkas.find((f) => /^daftar[-_ ]label\.json$/i.test(f.name));
    if (label) { await bacaDaftar(label); berkas = berkas.filter((f) => f !== label); }
    if (!berkas.length) return;
    if (berkas.length > MAKS_BERKAS) { kabar(t("aar.u.terlalu_banyak", { n: angka(MAKS_BERKAS) }), "galat"); berkas = berkas.slice(0, MAKS_BERKAS); }
    S.sibuk = true; S.unggah = [];
    const baris = [];
    for (const [i, f] of berkas.entries()) {
      kabar(t("aar.u.sidik", { a: angka(i + 1), b: angka(berkas.length) }));
      if (f.size > MAKS_ARSIP || !f.size) { baris.push({ f, nama: f.name, status: "terlalu_besar" }); continue; }
      try { baris.push({ f, nama: f.name, sha256: await sidikBerkas(f) }); } catch { baris.push({ f, nama: f.name, status: "gagal", alasan: t("aar.u.tak_terbaca") }); }
    }
    kabar(t("aar.u.cocok"));
    const diperiksa = baris.filter((b) => b.sha256), sidik = new Set(diperiksa.map((b) => b.sha256));
    try {
      const r = diperiksa.length ? await api("/api/admin/arsip/cocok", { metode: "POST", badan: { berkas: diperiksa.map(({ nama, sha256 }) => ({ nama, sha256 })), daftar: (S.daftar || []).filter((l) => sidik.has(l.sha256)) } }) : { hasil: [] };
      r.hasil.forEach((h, i) => Object.assign(diperiksa[i], h));
      for (const b of baris) { b.judul = b.label?.judul || tanpaEkstensi(b.nama); b.jenis = b.label?.jenis || ""; b.kirim = ["siap", "tanpa_label"].includes(b.status); }
      S.unggah = baris;
      S.tanpaBerkas = (S.daftar || []).filter((l) => !sidik.has(l.sha256) && l.muat !== false).length;
      kabar("");
    } catch (e) { kabar(galatTeks(e.kode), "galat"); }
    S.sibuk = false;
    nanti(unggahGambar);
  }
  const alasanTeks = (b) => (b.status === "jangan_dimuat" ? (b.alasan === "identitas_atau_rekening" ? t("galat.arsip_identitas") : b.alasan || "") : b.status === "gagal" ? b.alasan || "" : b.status === "sudah_ada" ? t("aar.u.s.sudah_ada.ket") : b.status === "tanpa_label" ? t("aar.u.s.tanpa_label.ket") : "");
  function unggahGambar() {
    const host = $("#aauHasil");
    if (!host) return;
    if (!S.unggah.length) { host.innerHTML = ""; return; }
    const hitung = {};
    for (const b of S.unggah) hitung[b.status] = (hitung[b.status] || 0) + 1;
    const nKirim = S.unggah.filter((b) => b.kirim).length;
    const kol = ["aar.u.c.berkas", "aar.u.c.status", "aar.i.judul", "ars.l.jenis"];
    host.innerHTML = `<p class="ars-ringkas">${Object.entries(hitung).map(([k, n]) => `<span class="jm-pil ${esc(PIL_COCOK[k] || "")}">${esc(t("aar.u.s." + k))}: ${esc(angka(n))}</span>`).join(" ")}${S.tanpaBerkas ? ` <span class="jm-pil">${esc(t("aar.u.tanpa_berkas", { n: angka(S.tanpaBerkas) }))}</span>` : ""}</p>
      <div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr><th scope="col" class="ars-cek"><span class="sr">${esc(t("aar.u.c.kirim"))}</span></th>${kol.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody id="aauBaris">${S.unggah.map((b, i) => {
        const boleh = ["siap", "tanpa_label"].includes(b.status);
        return `<tr data-i="${Number(i)}"${i >= PER_UNGGAH ? " hidden" : ""}><td class="ars-cek" data-l="${esc(t("aar.u.c.kirim"))}">${boleh ? `<label class="ars-kotak"><input type="checkbox" data-kirim${b.kirim ? " checked" : ""}><span class="sr">${esc(t("aar.u.kirim.satu", { nama: b.nama }))}</span></label>` : ""}</td>
        <td data-l="${esc(t(kol[0]))}"><span class="jm-ringkas-sel"><b class="ars-nama">${esc(b.nama)}</b><small>${esc(ukuranTeks(b.f.size))}</small></span></td>
        <td data-l="${esc(t(kol[1]))}"><span class="jm-ringkas-sel"><span class="jm-pil ${esc(PIL_COCOK[b.status] || "")}">${esc(t("aar.u.s." + b.status))}</span>${alasanTeks(b) ? `<small>${esc(alasanTeks(b))}</small>` : ""}${b.arsip_id && b.status !== "tersimpan" ? `<small><button type="button" class="ars-taut" data-kelola="${Number(b.arsip_id)}">${esc(t("aar.u.lihat"))}</button></small>` : ""}${boleh ? miripHtml(b) : ""}</span></td>
        <td data-l="${esc(t(kol[2]))}">${boleh ? `<input class="jm-isian ars-judul" data-judul maxlength="200" value="${esc(b.judul)}" aria-label="${esc(t("aar.i.judul"))}">` : esc(b.status === "tersimpan" ? b.judul : "-")}</td>
        <td data-l="${esc(t(kol[3]))}">${boleh ? `<select class="jm-pilih" data-ikon="jenis" data-jenis aria-label="${esc(t("ars.l.jenis"))}">${opsiHtml(opsiJenis(), b.jenis, t("aar.u.jenis.bawaan"))}</select>` : b.jenis ? esc(t("ars.j." + b.jenis)) : "-"}</td></tr>`;
      }).join("")}</tbody></table></div>
      ${navLokalHtml({ total: S.unggah.length, per: PER_UNGGAH, satuan: "aar.u.berkas_u" })}
      <div class="jm-aksi ars-simpan"><button type="button" class="jm-tbl jm-tbl-utama" id="aauSimpan"${nKirim ? "" : " disabled"}>${ikon("unggah", 16)}<span>${esc(t("aar.u.simpan", { n: angka(nKirim) }))}</span></button><button type="button" class="jm-tbl" id="aauBuang">${esc(t("aar.u.buang"))}</button></div>`;
  }
  async function simpanSemua() {
    if (S.sibuk) return;
    S.sibuk = true;
    const v = (id) => $("#" + id)?.value.trim() || "", bawaan = { jenis: v("aauJenis") || "lainnya", akses: v("aauAkses") || "admin", acara: v("aauAcara"), unit: v("aauUnit"), kode_prov: v("aauProv"), tahun: v("aauTahun") };
    const antre = S.unggah.filter((b) => b.kirim);
    let jadi = 0;
    for (const [i, b] of antre.entries()) {
      kabar(t("aar.u.kirim", { a: angka(i + 1), b: angka(antre.length) }));
      const isian = { ...bawaan, ...(b.label || {}), judul: b.judul, jenis: b.jenis || b.label?.jenis || bawaan.jenis };
      if (isian.resmi != null) isian.resmi = isian.resmi ? "1" : "0";
      try { const r = await kirimBerkas("/api/admin/arsip", { ...isian, berkas: b.f }); b.status = "tersimpan"; b.arsip_id = r.id; jadi++; }
      catch (x) {
        if (x.kode === "arsip_ganda") { b.status = "sudah_ada"; b.arsip_id = x.data?.id; }
        else { b.status = x.kode === "arsip_identitas" ? "jangan_dimuat" : "gagal"; b.alasan = x.kode === "arsip_identitas" ? "identitas_atau_rekening" : galatTeks(x.kode); }
      }
      b.kirim = false;
    }
    S.sibuk = false;
    kabar(t("aar.u.selesai", { a: angka(jadi), b: angka(antre.length) }), jadi === antre.length ? "ok" : "galat");
    nanti(unggahGambar);
  }

  /* ---------- Permintaan berkas resmi ---------- */
  async function mintaRangka() {
    isi.innerHTML = hantuHtml(4);
    let d;
    try { d = await api("/api/admin/arsip/minta"); } catch (e) { if (S.tab === "minta") isi.innerHTML = galatHtml(e.kode || "umum"); return; }
    if (S.tab !== "minta") return;
    if (!d.baris.length) { isi.innerHTML = kosongHtml("aar.m.kosong"); return; }
    const kol = ["aar.m.c.jenis", "aar.m.c.peminta", "aar.m.c.pesan", "aar.m.c.tanggal", "aar.c.status"];
    isi.innerHTML = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kol.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${d.baris.map((r) => `<tr>
      <td data-l="${esc(t(kol[0]))}"><b>${esc(t("ars.j." + r.jenis))}</b></td><td data-l="${esc(t(kol[1]))}">${esc(r.nama)}</td><td data-l="${esc(t(kol[2]))}">${esc(r.pesan || "-")}</td>
      <td class="jm-nowrap" data-l="${esc(t(kol[3]))}">${esc(tanggal(tanggalDariUnix(r.dibuat)))}</td>
      <td data-l="${esc(t(kol[4]))}">${r.status === "baru" ? `<span class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-putus="dipenuhi" data-id="${Number(r.id)}">${ikon("centang", 14)}<span>${esc(t("aar.m.dipenuhi"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil" data-putus="ditolak" data-id="${Number(r.id)}">${ikon("silang", 14)}<span>${esc(t("aar.m.ditolak"))}</span></button></span>` : `<span class="jm-pil ${r.status === "dipenuhi" ? "jm-pil-ok" : "jm-pil-bad"}">${esc(t("aar.m.st." + r.status))}</span>`}</td></tr>`).join("")}</tbody></table></div>`;
  }

  const buka = { dokumen: dokumenRangka, unggah: unggahRangka, mirip: () => miripRangka(isi, () => S.tab === "mirip"), minta: mintaRangka };
  el.addEventListener("click", async (e) => {
    const q = (s) => e.target.closest(s);
    let b;
    if ((b = q("[data-atab]"))) {
      S.tab = b.dataset.atab;
      for (const x of el.querySelectorAll("[data-atab]")) { const on = x === b; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; }
      return void nanti(buka[S.tab]);
    }
    if ((b = q(".jm-pag-b[data-hal]")) && !b.closest(".jm-pag-lokal")) { if (!b.disabled) { S.hal = +b.dataset.hal; sorotHalaman(b, S.hal); nanti(muat); } return; }
    if (q("[data-aksi=ulang]")) return void buka[S.tab]();
    if ((b = q("[data-kelola]"))) return void kelola(Number(b.dataset.kelola));
    if (q("[data-label]")) return void dialogLabel();
    if (q("[data-lepas]")) { S.pilih.clear(); for (const c of el.querySelectorAll("[data-pilih]")) c.checked = false; return void pilihan(); }
    if (q("#aauSimpan")) return void simpanSemua();
    if (q("#aauBuang")) { S.unggah = []; kabar(""); return void unggahGambar(); }
    if ((b = q("[data-putus]"))) {
      b.disabled = true;
      try { await api("/api/admin/arsip/minta/" + Number(b.dataset.id), { metode: "POST", badan: { status: b.dataset.putus } }); mintaRangka(); }
      catch (x) { b.disabled = false; b.closest("td").insertAdjacentHTML("beforeend", pesanHtml("galat", galatTeks(x.kode))); }
    }
  });
  el.addEventListener("change", (e) => {
    const x = e.target, baris = x.closest("#aauBaris tr");
    if (baris) {
      const b = S.unggah[Number(baris.dataset.i)];
      if ("kirim" in x.dataset) { b.kirim = x.checked; const n = S.unggah.filter((y) => y.kirim).length, s = $("#aauSimpan"); s.disabled = !n; s.querySelector("span").textContent = t("aar.u.simpan", { n: angka(n) }); }
      else if ("judul" in x.dataset) b.judul = x.value.trim();
      else if ("jenis" in x.dataset) b.jenis = x.value;
      return;
    }
    if (x.id === "aarSemua") { for (const r of S.d.baris) { if (x.checked) S.pilih.add(r.id); else S.pilih.delete(r.id); } for (const c of el.querySelectorAll("[data-pilih]")) c.checked = x.checked; return void pilihan(); }
    if (x.dataset.pilih) { const id = Number(x.dataset.pilih); if (x.checked) S.pilih.add(id); else S.pilih.delete(id); return void pilihan(); }
    if (x.id === "aauBerkas" || x.id === "aauFolder") { const f = [...x.files]; x.value = ""; return void terima(f); }
    if (x.id === "aauZip") { const f = x.files[0]; x.value = ""; if (f && !S.sibuk) { kabar(t("aaz.baca")); pilahZip(f, terima).then((g) => kabar(g, g ? "galat" : "")); } return; }
    if (x.id === "aauDaftar") { const f = x.files[0]; x.value = ""; if (f) bacaDaftar(f); return; }
    const k = { aarJenis: "jenis", aarAkses: "akses", aarStatus: "status" }[x.id];
    if (k) { S[k] = x.value; S.hal = 1; nanti(muat); }
  });
  el.addEventListener("input", debounce((e) => { if (e.target.id === "aarCari") { S.q = e.target.value.trim().slice(0, 80); S.hal = 1; muat(); } }, 300));
  el.addEventListener("dragover", (e) => { const z = e.target.closest(".ars-zona"); if (z) { e.preventDefault(); z.classList.add("seret"); } });
  el.addEventListener("dragleave", (e) => e.target.closest(".ars-zona")?.classList.remove("seret"));
  el.addEventListener("drop", (e) => { const z = e.target.closest(".ars-zona"); if (!z) return; e.preventDefault(); z.classList.remove("seret"); terima(e.dataTransfer.files); });
  pasangLokal(el, () => [...el.querySelectorAll("#aauBaris tr")]);
  dokumenRangka();
}
