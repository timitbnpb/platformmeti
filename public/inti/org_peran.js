/* org_peran.js (G45-106): aturan peran organisasi untuk layar. Murni; server (hak.js) tetap hakimnya, ini hanya menentukan tombol apa yang tampil. ALUR gelombang 4 §1. */

export const PERAN_ORG = ["pemilik", "pengelola", "anggota"];
export const KATEGORI_ORG = ["pelajar", "individu", "ngo", "usaha_kecil", "usaha_besar", "utama"];

/** Peran yang boleh diundang oleh `saya`. */
export const bisaUndang = (saya) => (saya === "pemilik" ? ["pengelola", "anggota"] : saya === "pengelola" ? ["anggota"] : []);
/** Cabut orang lain: pemilik siapa pun, pengelola hanya anggota. */
export const bisaCabut = (saya, sasaran) => saya === "pemilik" || (saya === "pengelola" && sasaran === "anggota");
/** Ubah peran dan pindah kepemilikan: pemilik saja. */
export const bisaAtur = (saya) => saya === "pemilik";
/** Token undangan dari fragmen URL (#undangan=<64 hex>); selain itu null. */
export const tokenUndangan = (hash) => /^#undangan=([0-9a-f]{64})$/.exec(String(hash ?? ""))?.[1] ?? null;
