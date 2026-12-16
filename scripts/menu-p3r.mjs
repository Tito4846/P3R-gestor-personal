// Recorta lo que usa el menú principal: la explosión de agua de la entrada
// (10 dibujos que el juego muestra en 20 cuadros) y los números del dinero.
// Uso: node scripts/menu-p3r.mjs "C:/.../Output/Exports"
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const raiz = process.argv[2];
if (!raiz) { console.error("Falta la carpeta Exports de FModel"); process.exit(1); }

const ui = path.join(raiz, "P3R/Content/Xrd777/UI");
const salida = path.join(import.meta.dirname, "../public/p3r/menu");
fs.mkdirSync(salida, { recursive: true });

// SPR_UI_Camp, 140 a 149
for (let i = 0; i < 10; i++) {
  const hoja = path.join(ui, `Camp/Root/Texture/T_UI_Camp_0${3 + Math.floor(i / 4)}_texture.png`);
  const col = i % 2, fila = Math.floor((i % 4) / 2);
  await sharp(hoja)
    .extract({ left: col ? 962 : 1, top: fila ? 950 : 1, width: 960, height: 948 })
    .webp({ quality: 88 }).toFile(path.join(salida, `agua-${i}.webp`));
}

// SPR_UI_Money_00: 21 a 30 son los números finos, 31 la coma y 12 el signo ¥
const dinero = path.join(ui, "Money/T_UI_Money_00_texture.png");
const numeros = [[1, 222], [377, 169], [330, 169], [283, 169], [236, 169], [189, 169], [142, 169], [95, 169], [48, 169], [1, 169]];
for (const [i, [left, top]] of numeros.entries())
  await sharp(dinero).extract({ left, top, width: 46, height: 52 }).toFile(path.join(salida, `n${i}.png`));
await sharp(dinero).extract({ left: 48, top: 222, width: 46, height: 52 }).toFile(path.join(salida, "coma.png"));
await sharp(dinero).extract({ left: 50, top: 108, width: 88, height: 50 }).toFile(path.join(salida, "yen.png"));
console.log("Listo:", salida);
