// beranda_saya.js (G45-1301, fitur 91): GET /api/beranda/saya. Satu JSON ringkas per peran; kunci yang bukan hak peran itu tidak pernah dikirim (tanpa tabel baru, hanya penghitung yang ada).
import * as hak from "./hak.js";
import { json, perlu, PRIVAT } from "./util.js";

export const rute = {
  "GET /api/beranda/saya": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return json(await hak.berandaSaya(env, akun), 200, PRIVAT);
  },
};
