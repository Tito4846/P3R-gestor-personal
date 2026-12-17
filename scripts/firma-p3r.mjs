// Recorta las piezas de la pantalla donde el juego pide el nombre (el contrato), en español.
// Son blancas: el color lo pone la página, usándolas como máscara.
// Uso: node scripts/firma-p3r.mjs "C:/.../Output/Exports"
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const raiz = process.argv[2];
if (!raiz) { console.error("Falta la carpeta Exports de FModel"); process.exit(1); }

const carpeta = path.join(raiz, "P3R/Content/L10N/es/Xrd777/UI/NameEntry");
const salida = path.join(import.meta.dirname, "../public/p3r/firma");
fs.mkdirSync(salida, { recursive: true });

const { SprDatas } = JSON.parse(fs.readFileSync(path.join(carpeta, "SPR_UI_NameEntry.json"), "utf8"))[0].Properties;
const piezas = SprDatas[0].Value.SprDatas;
const hoja = path.join(carpeta, "T_UI_NameEntry_00_texture.png");
const { width: W, height: H } = await sharp(hoja).metadata();

const NOMBRES = {
  0: "luz-arriba", 1: "firma", 4: "raya-corta", 5: "raya-larga", 6: "contrato", 7: "pedido", 9: "triangulo",
  10: "confirmar", 11: "confirmar-brillo", 12: "linea", 13: "clausula", 14: "haz", 15: "luz-abajo", 16: "haz-ancho", 17: "haz-chico",
};
for (const [n, nombre] of Object.entries(NOMBRES)) {
  const q = piezas[n];
  const left = Math.round(q.U0 * W), top = Math.round(q.V0 * H);
  const info = await sharp(hoja)
    .extract({ left, top, width: Math.min(W - left, Math.round((q.U1 - q.U0) * W)), height: Math.min(H - top, Math.round((q.V1 - q.V0) * H)) })
    .webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(salida, `${nombre}.webp`));
  console.log(nombre, info.width, info.height, info.size);
}
