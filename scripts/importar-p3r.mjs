// Copia al proyecto lo que se usa de tu exportación de FModel.
// Uso: node scripts/importar-p3r.mjs "C:/.../Output/Exports"
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2];
if (!root) { console.error("Falta la carpeta Exports de FModel"); process.exit(1); }

const base = path.join(root, "P3R/Content/Xrd777/UI");
const es   = path.join(root, "P3R/Content/L10N/es/Xrd777/UI");
const out  = path.join(import.meta.dirname, "../public/p3r");
fs.mkdirSync(path.join(out, "retratos"), { recursive: true });

const copy = (from, to) => fs.copyFileSync(from, path.join(out, to));
copy(path.join(es,   "Camp/Root/Texture/T_UI_Camp_14_texture.png"), "calendario.png");
copy(path.join(base, "Mail/Texture/T_UI_Mail_Main_00_texture.png"), "retratos.png");

// Retratos grandes: 001-023 y 100-114, en el mismo orden que la hoja de miniaturas
const ids = [...Array.from({ length: 23 }, (_, i) => i + 1), ...Array.from({ length: 15 }, (_, i) => i + 100)];
ids.forEach((id, i) =>
  copy(path.join(base, `Mail/Texture/T_UI_Mail_Main_Bustup${String(id).padStart(3, "0")}.png`), `retratos/${i}.png`));

// Luz del agua: 2 capas x 30 cuadros de triángulos.
// Binario por cuadro: uint32 vértices, uint32 índices, int16 x/y (x10), uint16 índices
const chunks = [];
for (const layer of ["a", "b"]) for (let f = 0; f < 30; f++) {
  const file = path.join(base, `Camp/Calendar/Uim/UIM_UI_Camp_Calendar_WaterLight_${layer}_${String(f).padStart(2, "0")}.json`);
  const u = JSON.parse(fs.readFileSync(file, "utf8"))[0].Properties.UimData;
  const pos = Int16Array.from(u.p2DGeomVertex.flatMap(p => [p.x, p.y]), v => Math.max(-32768, Math.min(32767, Math.round(v * 10))));
  const idx = Uint16Array.from(u.Indices);
  const pad = idx.length % 2 ? Buffer.alloc(2) : Buffer.alloc(0);
  chunks.push(Buffer.from(Uint32Array.of(u.p2DGeomVertex.length, idx.length).buffer), Buffer.from(pos.buffer), Buffer.from(idx.buffer), pad);
}
fs.writeFileSync(path.join(out, "agua-calendario.bin"), Buffer.concat(chunks));
console.log("Listo:", out);
