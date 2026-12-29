/* /admin tab Galeri (ARSIP-GALERI G-5 sampai G-7): album per acara, unggah banyak foto, penanda ganda dan mirip, izin tayang massal.
   Foto diperkecil, data lokasinya dibuang, dan sidik gambarnya dihitung di Worker peramban (inti/sidik.js) sebelum dikirim.
   Sistem hanya menandai foto mirip; admin yang memilih mana yang disimpan. Foto baru tayang sesudah diberi izin. */
import { t, tanggal, angka } from "/i18n.js";
import { esc, api, nanti, hantuHtml, kosongHtml, galatHtml, ikon, galatTeks, pesanHtml } from "/inti/umum.js";
import { navLokal as navLokalHtml, pasangLokal } from "/inti/paginasi.js";
import { pilihHtml } from "/inti/komponen.js";
import { olahFoto, kirimBerkas, sidikBerkas } from "/inti/sidik.js";
import { namaProv, opsiProv, opsiHtml, bukaDialog, KATEGORI_ALBUM } from "/arsip_umum.js";

const PER = 24, MAKS_FOTO = 200;
const PIL_IZIN = { belum: "jm-pil-warn", tayang: "jm-pil-ok", ditolak: "jm-pil-bad" };
const kecil = (id) => `/api/galeri/foto/${Number(id)}?kecil=1`;
// isi = HTML kendali yang sudah di-escape pembuatnya (literal di berkas ini).
const medanHtml = (id, label, isi, bantu = "") => `<div class="jm-medan"><label for="${esc(id)}">${esc(label)}</label>` + isi + `${bantu ? `<small class="jm-bantu">${esc(bantu)}</small>` : ""}</div>`;

export function panelGaleriAlbum(wadah) {
  const el = document.createElement("div");
  wadah.replaceChildren(el);
  const S = { album: null, daftar: [], saring: "", pilih: new Set(), sibuk: false, urutan: 0 };
  el.innerHTML = `<header class="jm-adm-bhd"><div><h3>${esc(t("aga.j"))}</h3><p class="jm-bantu">${esc(t("aga.bantu"))}</p></div><span class="jm-aksi"><button type="button" class="jm-tbl" data-muat-folder>${ikon("unggah", 16)}<span>${esc(t("aga.fl.tombol"))}</span></button><button type="button" class="jm-tbl jm-tbl-utama" data-album-baru>${ikon("tambah", 16)}<span>${esc(t("aga.album.baru"))}</span></button></span></header><div id="agaIsi"></div>`;
  const isi = el.querySelector("#agaIsi"), $ = (s) => el.querySelector(s);

  /* ---------- daftar album ---------- */
  async function daftar() {
    S.album = null; S.pilih.clear();
    const urutan = ++S.urutan;
    isi.innerHTML = hantuHtml(4);
    try { S.daftar = (await api("/api/galeri/album")).baris; } catch (e) { if (urutan === S.urutan) isi.innerHTML = galatHtml(e.kode || "umum"); return; }
    if (urutan !== S.urutan) return;
    if (!S.daftar.length) { isi.innerHTML = kosongHtml("aga.kosong"); return; }
    const kol = ["aga.c.album", "aga.c.foto", "aga.c.periksa", "aga.c.status", "ars.c.aksi"];
    isi.innerHTML = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${kol.map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${S.daftar.map((a) => `<tr>
      <td data-l="${esc(t(kol[0]))}"><span class="jm-ringkas-sel"><b>${esc(a.judul)}</b><small>${esc([a.acara, a.tanggal ? tanggal(a.tanggal) : "", a.unit, namaProv(a.kode_prov)].filter(Boolean).join(", ") || "-")}</small></span></td>
      <td data-l="${esc(t(kol[1]))}">${esc(angka(a.jumlah))}</td>
      <td data-l="${esc(t(kol[2]))}"><span class="jm-ringkas-sel">${a.belum ? `<span class="jm-pil jm-pil-warn">${esc(t("aga.n.belum", { n: angka(a.belum) }))}</span>` : ""}${a.kembar ? `<span class="jm-pil jm-pil-warn">${esc(t("aga.n.mirip", { n: angka(a.kembar) }))}</span>` : ""}${a.belum || a.kembar ? "" : "-"}</span></td>
      <td data-l="${esc(t(kol[3]))}"><span class="jm-pil ${a.status === "aktif" ? "jm-pil-ok" : "jm-pil-bad"}">${esc(t("aar.st." + a.status))}</span></td>
      <td data-l="${esc(t(kol[4]))}"><span class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-buka="${Number(a.id)}">${ikon("gambar", 14)}<span>${esc(t("aga.buka"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil" data-ubah="${Number(a.id)}">${ikon("ubah", 14)}<span>${esc(t("aga.ubah"))}</span></button></span></td></tr>`).join("")}</tbody></table></div>`;
  }
  function dialogAlbum(a) {
    const d = bukaDialog(`<form class="jm-form" method="dialog"><h2 id="arsDlgJ">${esc(t(a ? "aga.album.ubah" : "aga.album.baru"))}</h2>
      ${medanHtml("agJudul", t("aga.i.judul"), `<input class="jm-isian" id="agJudul" minlength="3" maxlength="160" required value="${esc(a?.judul || "")}">`)}
      ${medanHtml("agKategori", t("alb.f.kategori"), `<select class="jm-pilih" data-ikon="gambar" id="agKategori">${opsiHtml(KATEGORI_ALBUM.map(([k]) => [k, t("alb.kat." + k)]), a?.kategori || "lainnya")}</select>`)}
      ${medanHtml("agAcara", t("ars.l.acara"), `<input class="jm-isian" id="agAcara" maxlength="160" value="${esc(a?.acara || "")}">`)}
      <div class="ars-dua">${medanHtml("agTanggal", t("aar.i.tanggal"), `<input class="jm-isian" type="date" id="agTanggal" value="${esc(a?.tanggal || "")}">`)}${medanHtml("agUnit", t("ars.l.unit"), `<input class="jm-isian" id="agUnit" maxlength="80" value="${esc(a?.unit || "")}">`)}
      ${medanHtml("agProv", t("ars.l.prov"), `<select class="jm-pilih" data-ikon="lokasi" id="agProv">${opsiHtml(opsiProv(), a?.kode_prov, t("aar.tanpa_prov"))}</select>`)}${a ? medanHtml("agStatus", t("aar.l.status"), `<select class="jm-pilih" data-ikon="status" id="agStatus">${opsiHtml([["aktif", t("aar.st.aktif")], ["ditarik", t("aar.st.ditarik")]], a.status)}</select>`) : ""}</div>
      <div id="agGalat" aria-live="polite"></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-simpan>${ikon("centang", 16)}<span>${esc(t("jm.simpan"))}</span></button><button type="submit" class="jm-tbl">${esc(t("jm.batal"))}</button></div></form>`);
    d.querySelector("[data-simpan]").addEventListener("click", async (e) => {
      const b = e.currentTarget, v = (s) => d.querySelector(s)?.value.trim();
      if (!d.querySelector("#agJudul").reportValidity()) return;
      const badan = { judul: v("#agJudul"), kategori: v("#agKategori"), acara: v("#agAcara") || null, unit: v("#agUnit") || null, kode_prov: v("#agProv") || null, tanggal: v("#agTanggal") || null };
      if (a) badan.status = v("#agStatus");
      b.disabled = true;
      try {
        const r = await api(a ? "/api/admin/galeri/album/" + Number(a.id) : "/api/admin/galeri/album", { metode: a ? "PATCH" : "POST", badan });
        d.close();
        if (a && S.album?.id === a.id) album(a.id); else if (a) daftar(); else album(r.id);
      } catch (x) { b.disabled = false; d.querySelector("#agGalat").innerHTML = pesanHtml("galat", galatTeks(x.kode)); }
    });
  }

  /* ---------- satu album ---------- */
  async function album(id, pesan) {
    const urutan = ++S.urutan;
    if (S.album?.id !== id) { isi.innerHTML = hantuHtml(5); S.pilih.clear(); S.saring = ""; }
    let a;
    try { a = await api("/api/galeri/album/" + Number(id)); } catch (e) { if (urutan === S.urutan) isi.innerHTML = galatHtml(e.kode || "umum"); return; }
    if (urutan !== S.urutan) return;
    S.album = a;
    for (const x of [...S.pilih]) if (!a.foto.some((f) => f.id === x)) S.pilih.delete(x);
    nanti(() => { albumGambar(); if (pesan) kabar(pesan.teks, pesan.jenis); });
  }
  // Kelompok mirip: akar (kembar_dari) beserta semua yang menunjuknya; akar bisa berada di album lain.
  function kelompok() {
    const g = new Map();
    for (const f of S.album.foto) if (f.kembar_dari) { if (!g.has(f.kembar_dari)) g.set(f.kembar_dari, []); g.get(f.kembar_dari).push(f); }
    return [...g].map(([akar, anggota]) => ({ akar, asal: S.album.foto.find((f) => f.id === akar) || null, anggota }));
  }
  const tampil = () => S.album.foto.filter((f) => !S.saring || f.izin === S.saring);
  const fotoHtml = (f, i) => `<li${i >= PER ? " hidden" : ""}><label class="aga-foto"><input type="checkbox" data-pilih="${Number(f.id)}"${S.pilih.has(f.id) ? " checked" : ""}><img src="${esc(kecil(f.id))}" alt="${esc(f.keterangan || t("aga.foto.alt", { n: Number(f.id) }))}" loading="lazy" decoding="async" width="${Number(f.lebar)}" height="${Number(f.tinggi)}">
    <span class="aga-tanda"><span class="jm-pil">#${Number(f.id)}</span><span class="jm-pil ${esc(PIL_IZIN[f.izin] || "")}">${esc(t("aga.izin." + f.izin))}</span>${f.kembar_dari ? `<span class="jm-pil jm-pil-warn">${esc(t("aga.mirip"))}</span>` : ""}</span></label></li>`;
  const fotoMiripHtml = (f, lain) => `<figure class="aga-banding"><img src="${esc(kecil(f?.id ?? lain))}" alt="${esc(t("aga.foto.alt", { n: Number(f?.id ?? lain) }))}" loading="lazy" decoding="async">
    <figcaption>${f ? `<span class="jm-pil ${esc(PIL_IZIN[f.izin] || "")}">${esc(t("aga.izin." + f.izin))}</span><small>${esc(angka(f.lebar))} x ${esc(angka(f.tinggi))}</small><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-bahaya" data-buang="${Number(f.id)}">${ikon("silang", 14)}<span>${esc(t("aga.buang"))}</span></button>` : `<small>${esc(t("aga.mirip.lain"))}</small>`}</figcaption></figure>`;
  function miripHtml() {
    const g = kelompok();
    if (!g.length) return "";
    return `<section class="aga-mirip" aria-labelledby="agaMiripJ"><h4 id="agaMiripJ">${ikon("banding", 18)}<span>${esc(t("aga.mirip.j", { n: angka(g.length) }))}</span></h4><p class="jm-bantu">${esc(t("aga.mirip.bantu"))}</p>
      ${g.map((k) => `<div class="aga-kelompok"><div class="aga-sejajar">${fotoMiripHtml(k.asal, k.akar)}${k.anggota.map((f) => fotoMiripHtml(f)).join("")}</div>
        <button type="button" class="jm-tbl jm-tbl-kecil" data-lepas="${esc(k.anggota.map((f) => f.id).join(","))}">${ikon("centang", 14)}<span>${esc(t("aga.mirip.lepas"))}</span></button></div>`).join("")}</section>`;
  }
  function albumGambar() {
    const a = S.album, foto = tampil();
    isi.innerHTML = `<p class="alb-balik"><button type="button" class="jm-tbl jm-tbl-kecil" data-kembali>${ikon("panah-kiri", 16)}<span>${esc(t("alb.semua"))}</span></button></p>
      <div class="aga-kepala"><div><h4>${esc(a.judul)}</h4><p class="jm-bantu">${esc([a.acara, a.tanggal ? tanggal(a.tanggal) : "", namaProv(a.kode_prov), t("alb.n_foto", { n: angka(a.foto.length) })].filter(Boolean).join(", "))}</p></div>
        <span class="jm-pil ${a.status === "aktif" ? "jm-pil-ok" : "jm-pil-bad"}">${esc(t("aar.st." + a.status))}</span><button type="button" class="jm-tbl jm-tbl-kecil" data-ubah="${Number(a.id)}">${ikon("ubah", 14)}<span>${esc(t("aga.ubah"))}</span></button></div>
      <div class="ars-zona" id="agaZona"><p>${ikon("kamera", 28)}<b>${esc(t("aga.u.seret"))}</b><span>${esc(t("aga.u.batas"))}</span></p>
        <div class="jm-aksi"><label class="jm-tbl ars-pilih">${ikon("tambah", 16)}<span>${esc(t("aga.u.pilih"))}</span><input class="sr" type="file" id="agaBerkas" accept="image/jpeg,image/png,image/webp" multiple></label></div>
        <div class="ars-dua">${medanHtml("agaKredit", t("aga.i.kredit"), `<input class="jm-isian" id="agaKredit" maxlength="120">`, t("aga.i.kredit.bantu"))}</div></div>
      <div id="agaStatus" role="status" aria-live="polite"></div>
      ${miripHtml()}
      ${a.foto.length ? `<div class="jm-bar ars-bar">${pilihHtml({ id: "agaSaring", ikon: "status", label: t("aga.f.izin"), opsi: [["", t("aga.f.izin")], ...Object.keys(PIL_IZIN).map((k) => [k, t("aga.izin." + k), "", angka(a.foto.filter((f) => f.izin === k).length)])], nilai: S.saring })}
        <button type="button" class="jm-tbl jm-tbl-kecil" data-semua>${esc(t("aga.pilih.semua"))}</button></div>
        <div class="ars-pilihan" id="agaPilihan" aria-live="polite"></div>
        ${foto.length ? `<ul class="aga-kisi" id="agaKisi">${foto.map((f, i) => fotoHtml(f, i)).join("")}</ul>${navLokalHtml({ total: foto.length, per: PER, satuan: "alb.u.foto" })}` : kosongHtml("aga.kosong.saring")}` : kosongHtml("aga.kosong.foto")}`;
    pilihan();
  }
  function pilihan() {
    const host = $("#agaPilihan");
    if (!host) return;
    const n = S.pilih.size;
    host.innerHTML = n ? `<span>${esc(t("aar.dipilih", { n: angka(n) }))}</span><button type="button" class="jm-tbl jm-tbl-kecil jm-tbl-utama" data-izin="tayang">${ikon("centang", 14)}<span>${esc(t("aga.a.tayang"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil" data-izin="ditolak">${ikon("silang", 14)}<span>${esc(t("aga.a.tolak"))}</span></button><button type="button" class="jm-tbl jm-tbl-kecil" data-izin="belum">${esc(t("aga.a.belum"))}</button><button type="button" class="jm-tbl jm-tbl-kecil" data-kosongkan>${esc(t("aar.lepas"))}</button>` : "";
  }
  const kabar = (teksnya, jenis) => { const h = $("#agaStatus"); if (h) h.innerHTML = teksnya ? (jenis ? pesanHtml(jenis, teksnya) : `<p class="ars-jalan">${esc(teksnya)}</p>`) : ""; };

  // Satu per satu: olah di Worker, kirim, lalu foto berikutnya. Yang sama persis ditolak server (409), yang mirip ditandai.
  async function unggah(daftarBerkas) {
    if (S.sibuk || !S.album) return;
    let berkas = [...daftarBerkas].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    const dilewati = daftarBerkas.length - berkas.length;
    if (berkas.length > MAKS_FOTO) berkas = berkas.slice(0, MAKS_FOTO);
    if (!berkas.length) { kabar(t("aga.u.bukan_foto"), "galat"); return; }
    S.sibuk = true;
    const id = S.album.id, kredit = $("#agaKredit")?.value.trim() || "", n = { jadi: 0, ganda: 0, mirip: 0, gagal: 0 };
    for (const [i, f] of berkas.entries()) {
      kabar(t("aga.u.jalan", { a: angka(i + 1), b: angka(berkas.length) }));
      try {
        const o = await olahFoto(f);
        const r = await kirimBerkas(`/api/admin/galeri/album/${Number(id)}/foto`, { foto: o.foto, kecil: o.kecil, sidik: o.sidik, lebar: o.lebar, tinggi: o.tinggi, kredit });
        n.jadi++; if (r.kembar_dari) n.mirip++;
      } catch (x) { if (x.kode === "foto_ganda") n.ganda++; else n.gagal++; }
    }
    S.sibuk = false;
    const teks = [t("aga.u.h.jadi", { n: angka(n.jadi) }), n.ganda && t("aga.u.h.ganda", { n: angka(n.ganda) }), n.mirip && t("aga.u.h.mirip", { n: angka(n.mirip) }), (n.gagal || dilewati) && t("aga.u.h.gagal", { n: angka(n.gagal + dilewati) })].filter(Boolean).join(" ");
    if (S.album?.id === id) album(id, { teks, jenis: n.gagal || dilewati ? "galat" : "ok" });
  }
  // Daftar label + folder: foto dicocokkan lewat sidik berkas, album dibuat atau dipakai lagi menurut judul dan tanggalnya (G-8).
  function dialogFolder() {
    if (S.sibuk) return;
    const d = bukaDialog(`<form class="jm-form" method="dialog"><h2 id="arsDlgJ">${esc(t("aga.fl.tombol"))}</h2><p>${esc(t("aga.fl.bantu"))}</p>
      ${medanHtml("agfLabel", t("aga.fl.label"), `<input class="jm-isian" type="file" id="agfLabel" accept=".json,application/json" required>`)}
      ${medanHtml("agfFolder", t("aga.fl.folder"), `<input class="jm-isian" type="file" id="agfFolder" webkitdirectory multiple required>`)}
      ${medanHtml("agfKredit", t("aga.i.kredit"), `<input class="jm-isian" id="agfKredit" maxlength="120">`, t("aga.i.kredit.bantu"))}
      <div id="agfStatus" role="status" aria-live="polite"></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-mulai>${ikon("unggah", 16)}<span>${esc(t("aga.fl.mulai"))}</span></button><button type="submit" class="jm-tbl">${esc(t("jm.tutup"))}</button></div></form>`);
    const lapor = (teksnya, jenis) => { d.querySelector("#agfStatus").innerHTML = jenis ? pesanHtml(jenis, teksnya) : `<p class="ars-jalan">${esc(teksnya)}</p>`; };
    d.addEventListener("close", () => { if (!S.album) daftar(); });
    d.querySelector("[data-mulai]").addEventListener("click", async (e) => {
      const b = e.currentTarget, [labelnya] = d.querySelector("#agfLabel").files, kredit = d.querySelector("#agfKredit").value.trim();
      const foto = [...d.querySelector("#agfFolder").files].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
      let label;
      try { label = new Map(JSON.parse(await labelnya.text()).filter((x) => x.album?.judul && /^[0-9a-f]{64}$/.test(x.sha256)).map((x) => [x.sha256, x])); } catch (x) { return lapor(t("aga.fl.label_salah"), "galat"); }
      if (!label.size) return lapor(t("aga.fl.label_salah"), "galat");
      if (!foto.length) return lapor(t("aga.u.bukan_foto"), "galat");
      b.disabled = S.sibuk = true;
      const n = { jadi: 0, ganda: 0, mirip: 0, gagal: 0 }, kunci = (a) => JSON.stringify([a.judul, a.tanggal || null]);
      try {
        const album = new Map((await api("/api/galeri/album")).baris.map((a) => [kunci(a), a.id])), pakai = [], sudah = new Set();
        let tanpa = 0;
        for (const [i, f] of foto.entries()) {
          if (!d.open) return;
          if (i % 10 === 0) lapor(t("aga.fl.cocok", { a: angka(i), b: angka(foto.length) }));
          const h = await sidikBerkas(f), l = label.get(h);
          if (l && !sudah.has(h)) pakai.push([f, l]); else if (l) n.ganda++; else tanpa++;
          sudah.add(h);
        }
        for (const [i, [f, l]] of pakai.entries()) {
          if (!d.open) return;
          lapor(t("aga.u.jalan", { a: angka(i + 1), b: angka(pakai.length) }));
          try {
            const k = kunci(l.album);
            if (!album.has(k)) album.set(k, (await api("/api/admin/galeri/album", { metode: "POST", badan: { judul: l.album.judul, kategori: l.album.kategori || "lainnya", acara: l.album.acara || null, unit: l.album.unit || null, kode_prov: l.album.kode_prov || null, tanggal: l.album.tanggal || null } })).id);
            const o = await olahFoto(f);
            const r = await kirimBerkas(`/api/admin/galeri/album/${Number(album.get(k))}/foto`, { foto: o.foto, kecil: o.kecil, sidik: o.sidik, lebar: o.lebar, tinggi: o.tinggi, kredit });
            n.jadi++; if (r.kembar_dari) n.mirip++;
          } catch (x) { if (x.kode === "foto_ganda") n.ganda++; else n.gagal++; }
        }
        lapor([t("aga.u.h.jadi", { n: angka(n.jadi) }), n.ganda && t("aga.u.h.ganda", { n: angka(n.ganda) }), n.mirip && t("aga.u.h.mirip", { n: angka(n.mirip) }), n.gagal && t("aga.u.h.gagal", { n: angka(n.gagal) }), t("aga.fl.tanpa", { n: angka(tanpa) })].filter(Boolean).join(" "), n.gagal ? "galat" : "ok");
      } catch (x) { lapor(galatTeks(x.kode), "galat"); }
      finally { b.disabled = S.sibuk = false; }
    });
  }
  async function ubahFoto(ids, badan, tombol) {
    if (tombol) tombol.disabled = true;
    try { await api("/api/admin/galeri/foto", { metode: "POST", badan: { ids, ...badan } }); S.pilih.clear(); album(S.album.id); }
    catch (x) { if (tombol) tombol.disabled = false; kabar(galatTeks(x.kode), "galat"); }
  }
  // Izin tayang hanya sesudah admin menyatakan sudah memeriksa isi fotonya (G-7).
  function dialogTayang() {
    const ids = [...S.pilih].slice(0, 100);
    const d = bukaDialog(`<form class="jm-form" method="dialog"><h2 id="arsDlgJ">${esc(t("aga.tayang.j", { n: angka(ids.length) }))}</h2><p>${esc(t("aga.tayang.ket"))}</p>
      <label class="jm-cek"><input type="checkbox" id="agtCek"><span>${esc(t("aga.tayang.cek"))}</span></label>
      <div class="jm-medan"><label for="agtCatatan">${esc(t("aga.tayang.catatan"))}</label><input class="jm-isian" id="agtCatatan" maxlength="300"></div>
      <div id="agtGalat" aria-live="polite"></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-utama" data-ya disabled>${ikon("centang", 16)}<span>${esc(t("aga.a.tayang"))}</span></button><button type="submit" class="jm-tbl">${esc(t("jm.batal"))}</button></div></form>`);
    const ya = d.querySelector("[data-ya]");
    d.querySelector("#agtCek").addEventListener("change", (e) => { ya.disabled = !e.target.checked; });
    ya.addEventListener("click", async () => {
      ya.disabled = true;
      try { await api("/api/admin/galeri/foto", { metode: "POST", badan: { ids, izin: "tayang", izin_catatan: d.querySelector("#agtCatatan").value.trim() || null } }); d.close(); S.pilih.clear(); album(S.album.id); }
      catch (x) { ya.disabled = false; d.querySelector("#agtGalat").innerHTML = pesanHtml("galat", galatTeks(x.kode)); }
    });
  }
  function dialogBuang(id) {
    const d = bukaDialog(`<form class="jm-form" method="dialog"><h2 id="arsDlgJ">${esc(t("aga.buang.j"))}</h2><p>${esc(t("aga.buang.ket"))}</p><div id="agbGalat" aria-live="polite"></div>
      <div class="jm-aksi"><button type="button" class="jm-tbl jm-tbl-bahaya" data-ya>${ikon("silang", 16)}<span>${esc(t("aga.buang"))}</span></button><button type="submit" class="jm-tbl">${esc(t("jm.batal"))}</button></div></form>`);
    d.querySelector("[data-ya]").addEventListener("click", async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try { await api("/api/admin/galeri/foto/" + Number(id), { metode: "DELETE" }); d.close(); S.pilih.delete(id); album(S.album.id); }
      catch (x) { b.disabled = false; d.querySelector("#agbGalat").innerHTML = pesanHtml("galat", galatTeks(x.kode)); }
    });
  }

  el.addEventListener("click", (e) => {
    const q = (s) => e.target.closest(s);
    let b;
    if (q("[data-album-baru]")) return void dialogAlbum(null);
    if (q("[data-muat-folder]")) return void dialogFolder();
    if (q("[data-aksi=ulang]")) return void (S.album ? album(S.album.id) : daftar());
    if ((b = q("[data-buka]"))) return void album(Number(b.dataset.buka));
    if ((b = q("[data-ubah]"))) return void dialogAlbum(S.album?.id === Number(b.dataset.ubah) ? S.album : S.daftar.find((a) => a.id === Number(b.dataset.ubah)));
    if (q("[data-kembali]")) return void daftar();
    if ((b = q("[data-buang]"))) return void dialogBuang(Number(b.dataset.buang));
    if ((b = q("[data-lepas]"))) return void ubahFoto(b.dataset.lepas.split(",").map(Number), { kembar_dari: null }, b);
    if (q("[data-semua]")) { for (const f of tampil().slice(0, 100)) S.pilih.add(f.id); for (const c of el.querySelectorAll("#agaKisi [data-pilih]")) c.checked = S.pilih.has(Number(c.dataset.pilih)); return void pilihan(); }
    if (q("[data-kosongkan]")) { S.pilih.clear(); for (const c of el.querySelectorAll("#agaKisi [data-pilih]")) c.checked = false; return void pilihan(); }
    if ((b = q("[data-izin]"))) { if (b.dataset.izin === "tayang") dialogTayang(); else ubahFoto([...S.pilih].slice(0, 100), { izin: b.dataset.izin }, b); }
  });
  el.addEventListener("change", (e) => {
    const x = e.target;
    if (x.dataset.pilih) { const id = Number(x.dataset.pilih); if (x.checked) S.pilih.add(id); else S.pilih.delete(id); return void pilihan(); }
    if (x.id === "agaBerkas") { const f = [...x.files]; x.value = ""; return void unggah(f); }
    if (x.id === "agaSaring") { S.saring = x.value; S.pilih.clear(); nanti(() => { albumGambar(); $("#agaSaring")?.focus(); }); }
  });
  el.addEventListener("dragover", (e) => { const z = e.target.closest(".ars-zona"); if (z) { e.preventDefault(); z.classList.add("seret"); } });
  el.addEventListener("dragleave", (e) => e.target.closest(".ars-zona")?.classList.remove("seret"));
  el.addEventListener("drop", (e) => { const z = e.target.closest(".ars-zona"); if (!z) return; e.preventDefault(); z.classList.remove("seret"); unggah([...e.dataTransfer.files]); });
  pasangLokal(el, () => [...el.querySelectorAll("#agaKisi > li")]);
  daftar();
}
