// Recorta lo que usa la pantalla de estadísticas sociales de HÁBITOS:
// nombres, barras con icono, MÁX., las formas de los títulos y los números, y la nota
// musical que salta al ganar puntos.
// Uso: node scripts/estadisticas-p3r.mjs "C:/.../Output/Exports"
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const raiz = process.argv[2];
if (!raiz) { console.error("Falta la carpeta Exports de FModel"); process.exit(1); }

const camp = path.join(raiz, "P3R/Content/L10N/es/Xrd777/UI/Camp/Root");
const salida = path.join(import.meta.dirname, "../public/p3r/estadisticas");
fs.mkdirSync(salida, { recursive: true });
const json = f => JSON.parse(fs.readFileSync(path.join(camp, f), "utf8"))[0].Properties;

// Números de SPR_UI_Camp (lámina 09)
const sprites = json("Texture/SPR_UI_Camp.json").SprDatas[0].Value.SprDatas;
const hoja = path.join(camp, "Texture/T_UI_Camp_09_texture.png");
const { width: W, height: H } = await sharp(hoja).metadata();
const piezas = { "nombre-encanto": 695, "nombre-coraje": 696, "nombre-intelecto": 697, "barra-encanto": 698, "barra-coraje": 699, "barra-intelecto": 700, max: 701 };
for (const [nombre, n] of Object.entries(piezas)) {
  const s = sprites[n];
  await sharp(hoja)
    .extract({ left: Math.round(s.U0 * W), top: Math.round(s.V0 * H), width: Math.round((s.U1 - s.U0) * W), height: Math.round((s.V1 - s.V0) * H) })
    .toFile(path.join(salida, `${nombre}.png`));
}

// Las formas vienen en triángulos
const forma = (nombre, f, color = "#fff") => {
  const punto = i => { const v = f.Vertices[i]; return `${v.X.toFixed(2)} ${v.Y.toFixed(2)}`; };
  let d = "";
  for (let i = 0; i < f.Indices.length; i += 3) d += `M${f.Indices.slice(i, i + 3).map(punto).join("L")}Z`;
  const caja = [f.MinX - 1, f.MinY - 1, f.MaxX - f.MinX + 2, f.MaxY - f.MinY + 2].map(v => v.toFixed(2));
  // El borde fino tapa las juntas entre triángulos
  fs.writeFileSync(path.join(salida, `${nombre}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caja.join(" ")}" width="${caja[2]}" height="${caja[3]}"><path d="${d}" fill="${color}" stroke="${color}" stroke-width=".5"/></svg>`);
};

// PLG_UI_Camp: los títulos y los números del 1 al 6
const formas = json("Plg/PLG_UI_Camp.json").PlgData.PlgDatas;
const titulo = formas.findIndex(f => f.Name === "Status_SOCIALSTATS");
forma("titulo", formas[titulo]);
for (const i of [1, 2, 3, 4, 5, 6]) forma(String(i), formas[titulo + i]);
forma("sube-rango", formas.find(f => f.Name === "RANKUP"), "#0ff");
forma("nuevo-punto", formas.find(f => f.Name === "POINTUP"), "#0ff");

// La nota y cómo salpica al caer (6 cuadros de 500×500, en 2 columnas)
const nota = path.join(raiz, "P3R/Content/Xrd777/UI/Community/PointUp");
forma("nota", JSON.parse(fs.readFileSync(path.join(nota, "PLG_UI_PointUp_00.json"), "utf8"))[0].Properties.PlgData.PlgDatas[0], "#00f6ff");
await sharp(path.join(nota, "T_UI_PointUp_00_texture.png")).extract({ left: 1, top: 1, width: 1002, height: 1503 }).webp({ lossless: true }).toFile(path.join(salida, "salpica.webp"));
console.log("Listo:", salida);
