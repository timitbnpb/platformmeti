import fs from "node:fs";
export const BENTUK_LAJUR = ["batang", "kolom", "tumpuk", "garis", "sebar", "panas", "dumbbell", "tabel", "peta"];
export const IKON_ADA = new Set([...fs.readFileSync(new URL("../../public/img/ikon.svg", import.meta.url), "utf8").matchAll(/id="i-([a-z0-9-]+)"/g)].map((m) => m[1]));
