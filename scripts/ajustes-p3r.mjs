// Las palabras SISTEMA (curvada) y AJUSTES, con su forma original.
// Uso: node scripts/ajustes-p3r.mjs "C:/.../Output/Exports"
import fs from "node:fs";
import path from "node:path";

const raiz = process.argv[2];
if (!raiz) { console.error("Falta la carpeta Exports de FModel"); process.exit(1); }

const formas = JSON.parse(fs.readFileSync(path.join(raiz, "P3R/Content/L10N/es/Xrd777/UI/Camp/Root/Plg/PLG_UI_Camp.json"), "utf8"))[0].Properties.PlgData.PlgDatas;
const salida = path.join(import.meta.dirname, "../public/p3r/sistema");
fs.mkdirSync(salida, { recursive: true });

for (const [nombre, id] of [["sistema", "system"], ["ajustes", "CONFIG"]]) {
  const f = formas.find(p => p.Name === id);
  const punto = i => `${f.Vertices[i].X.toFixed(2)} ${f.Vertices[i].Y.toFixed(2)}`;
  let d = "";
  for (let i = 0; i < f.Indices.length; i += 3) d += `M${f.Indices.slice(i, i + 3).map(punto).join("L")}Z`;
  const caja = [f.MinX, f.MinY, f.MaxX - f.MinX, f.MaxY - f.MinY].map(v => v.toFixed(2));
  const color = nombre === "ajustes" ? "#b6b6b6" : "#000";
  fs.writeFileSync(path.join(salida, `${nombre}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caja.join(" ")}" width="${caja[2]}" height="${caja[3]}"><path d="${d}" fill="${color}" stroke="${color}" stroke-width="1"/></svg>`);
  console.log(nombre, caja.join(" "));
}
