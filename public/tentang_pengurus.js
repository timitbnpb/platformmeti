/* Logika murni daftar pengurus di /tentang: susun kelompok per unit, saring nama atau jabatan, hitung per tingkat.
   Tanpa impor supaya bisa diuji node:test (tests/tampilan-pengurus.test.mjs). Judul kelompok = kunci kamus + par, diterjemahkan di layar. */
export const normCari = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
export const terisi = (o) => !!(o && o.nama && !o.kosong);

/** p = pengurus-meti.json; wilayah = baris GET /api/meti-wilayah (hanya yang berdiri dan sudah punya nama pengurus); provinsi = [{kode, nama}].
    Hasil: [{ id, tingkat: "pusat" | "wilayah", ik, kunci, par?, nama?, a: [orang] }]. Unit yang tidak ada di data tidak dibuat. */
export function kelompokPengurus(p, { wilayah = [], provinsi = [] } = {}) {
  const U = p.unit || {}, d = U.dewan, iP = d ? d.findIndex((o) => /Ketua Dewan Pakar/.test(o.jabatan)) : -1;
  const g = (id, ik, kunci, a, x) => ({ id, tingkat: "pusat", ik, kunci, a, ...x });
  const pusat = [
    g("penasihat", "kompas", "tn.u.penasihat", U.penasihat), g("pengawas", "perisai", "tn.u.pengawas", d && (iP < 0 ? d : d.slice(0, iP))), g("pakar", "wisuda", "tn.u.pakar", d && iP >= 0 ? d.slice(iP) : null),
    g("ketum", "orang", "tn.u.ketum", U.ketum), g("waketum", "orang", "tn.u.waketum", U.waketum), g("eksekutif", "orang", "tn.u.eksekutif", U.eksekutif),
    g("sekjen", "orang", "tn.u.sekjen", U.sekjen), g("bendahara", "orang", "tn.u.bendahara", U.bendahara),
    ...(p.bidang || []).filter((b) => b.nama).map((b, i) => g("bk" + (i + 1), "daftar", "tn.u.bk", b.anggota || [], { par: { n: i + 1 }, nama: b.nama })),
    g("institute", "orang", "tn.u.institute", U.institute), g("wilayah", "wilayah", "tn.u.wilayah", U.wilayah), g("muda", "orang", "tn.u.muda", U.muda), g("komite", "orang", "tn.u.komite", U.komite),
    g("sdu", "direktori", "tn.u.sdu", U.sdu && U.sdu.map((o) => (o.pmo ? { ...o, jabatan: o.jabatan.replace(/^PMO\s+/, "") } : o))), g("staf", "orang", "tn.u.staf", U.staf),
  ].filter((x) => Array.isArray(x.a));
  const namaProv = new Map(provinsi.map((x) => [String(x.kode), x.nama]));
  const daerah = wilayah.filter((w) => w.status === "berdiri" && namaProv.has(String(w.kode_prov))).map((w) => {
    const prov = namaProv.get(String(w.kode_prov));
    const a = [["Ketua", w.ketua], ["Sekretaris", w.sekretaris], ["Bendahara", w.bendahara]].map(([j, n]) => {
      const nama = String(n || "").trim(), jabatan = `${j} METI Wilayah ${prov}`;
      return nama ? { nama, jabatan, tanpa_profil: true } : { nama: null, jabatan, kosong: true };
    });
    return { id: "w" + w.kode_prov, tingkat: "wilayah", ik: "wilayah", kunci: "tn.dir.wil", par: { prov }, a };
  }).filter((x) => x.a.some(terisi)); // wilayah berdiri yang pengurusnya belum tercatat tidak dibuat kelompoknya
  return [...pusat, ...daerah];
}

/** Saring tingkat lalu kata cari (nama atau jabatan, tanpa beda huruf besar dan tanda baca). Saat mencari, kelompok tanpa hasil dibuang. */
export function saringPengurus(K, { q = "", tingkat = "" } = {}) {
  const s = normCari(q);
  return K.filter((g) => !tingkat || g.tingkat === tingkat)
    .map((g) => (s ? { ...g, a: g.a.filter((o) => normCari(`${o.nama || ""} ${o.jabatan || ""}`).includes(s)) } : g))
    .filter((g) => !s || g.a.length);
}

/** Jumlah orang bernama, satu orang dihitung sekali walau merangkap. */
export const jumlahOrang = (K) => new Set(K.flatMap((g) => g.a).filter(terisi).map((o) => normCari(o.nama))).size;
export const hitungTingkat = (K) => ({ semua: jumlahOrang(K), pusat: jumlahOrang(K.filter((g) => g.tingkat === "pusat")), wilayah: jumlahOrang(K.filter((g) => g.tingkat === "wilayah")) });
