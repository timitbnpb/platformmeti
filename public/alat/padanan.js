/* Topik yang sama di dua pintu: id alat /hitung (rancangan terpandu) -> id kalkulator cepat /alat. Dipakai dua layarnya untuk saling menaut. */
export const PADANAN = {
  "plts-rumah": ["B01", "C04", "C12"], "plts-usaha": ["B02", "C07", "C08", "C09"], "plts-darat": ["B16"], "pompa-surya": ["C11"], pltmh: ["B13"], pltb: ["B14"],
  biogas: ["B12"], biomassa: ["B15"], "desa-mandiri": ["B03", "B09", "C10"], baterai: ["C05", "C06"], kendaraan: ["B10", "B11"], pendanaan: ["B05", "B17", "B18"], karbon: ["B07", "B06"],
};
/** id alat /hitung yang topiknya sama dengan sebuah kalkulator /alat, atau undefined. */
export const terpandu = (id) => Object.keys(PADANAN).find((k) => PADANAN[k].includes(id));
