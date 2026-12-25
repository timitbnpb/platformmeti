/* /program-kerja: papan program kerja semua unit (SURAT-ANGGOTA-UNIT.md §4). Isinya proker_panel.js; #p-<id> membuka rincian program. */
import { mulaiHalaman } from "/inti/kepala.js";
import { panelProker } from "/proker_panel.js";

await mulaiHalaman();
const panel = panelProker(document.getElementById("papan"));
document.addEventListener("jm:bahasa", () => panel.muat());
