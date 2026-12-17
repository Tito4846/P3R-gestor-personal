// Recorta lo que usa BIBLIOTECA: el Compendio de la Velvet Room (títulos, tarjetas, números),
// Elizabeth con sus ojos y bocas, la luz del agua y la reja de la puerta.
// Uso: node scripts/velvet-p3r.mjs "C:/.../Output/Exports"
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const raiz = process.argv[2];
if (!raiz) { console.error("Falta la carpeta Exports de FModel"); process.exit(1); }

const ui = path.join(raiz, "P3R/Content/Xrd777/UI"), es = path.join(raiz, "P3R/Content/L10N/es/Xrd777/UI");
const salida = path.join(import.meta.dirname, "../public/p3r/velvet");
fs.mkdirSync(salida, { recursive: true });

// ── Piezas de las hojas ──
const piezas = async (carpeta, nombre, lista) => {
  const json = JSON.parse(fs.readFileSync(path.join(carpeta, `SPR_${nombre}.json`), "utf8"));
  const hoja = path.join(carpeta, `T_${nombre}_00_texture.png`);
  const { width, height } = await sharp(hoja).metadata();
  const datos = json[0].Properties.SprDatas[0].Value.SprDatas;
  for (const [archivo, i] of Object.entries(lista)) {
    const { U0, V0, Width, Height } = datos[i];
    await sharp(hoja).extract({ left: Math.round(U0 * width), top: Math.round(V0 * height), width: Width, height: Height }).png().toFile(path.join(salida, `${archivo}.png`));
  }
};
const cifras = Object.fromEntries([11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((i, n) => [`n${n}`, i]));          // itálicas (nivel)
const grandes = Object.fromEntries([68, 69, 70, 71, 72, 73, 74, 75, 76, 77].map((i, n) => [`g${n}`, i]));        // del porcentaje
await piezas(path.join(es, "Facility/Combine/Textures"), "UI_Facility_Combine", { titulo: 18 });
await piezas(path.join(es, "Facility/Combine/Textures"), "UI_Facility_Combine_Common", {
  ...cifras, ...grandes, nv: 21, nombre: 22, etiqueta: 27, carta: 51, tilde: 62, "carta-gris": 63, brillo: 56, giro: 83, completado: 66, porciento: 67,
});

// ── Elizabeth (SC0202, pose A). En estas imágenes la opacidad llega hasta la mitad ──
const bustup = n => path.join(ui, `Bustup/Textures/SC0202/T_BU_SC0202_${n}.png`);
const CORTE = { left: 425, top: 627, width: 1530, height: 1421 }, ESCALA = 0.75;
const opaca = async archivo => {
  const { data, info } = await sharp(archivo).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) data[i] = Math.min(255, data[i] * 2);
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
};
await (await opaca(bustup("PoseA_C006"))).extract(CORTE).png().toBuffer()
  .then(b => sharp(b).resize(Math.round(CORTE.width * ESCALA)).webp({ quality: 92 }).toFile(path.join(salida, "elizabeth.webp")));
for (const cara of ["F00", "F01"]) for (const parte of ["E1", "E2", "E3", "M1", "M2", "M3"]) {
  const archivo = bustup(`${cara}_C900_${parte}`);
  if (!fs.existsSync(archivo)) continue;          // la sonrisa tiene los ojos cerrados
  await (await opaca(archivo)).png().toBuffer()
    .then(b => sharp(b).resize(Math.round(512 * ESCALA)).webp({ quality: 92 }).toFile(path.join(salida, `${cara}-${parte}.webp`)));
}

// ── Dorso de las cartas (está en la textura de la que sostiene Elizabeth) ──
await sharp(path.join(raiz, "P3R/Content/Xrd777/Characters/Sub/SC0202/Models/T_SC0202_C006_02_Col.png")).removeAlpha()
  .extract({ left: 3, top: 2, width: 180, height: 251 }).png().toFile(path.join(salida, "carta-dorso.png"));

// ── Luz del agua: el brillo pasa a ser la opacidad ──
const agua = await sharp(path.join(ui, "Common/2D/Textures/T_UI_2D_WaterCaustics_01_Alp.png")).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
await sharp({ create: { width: agua.info.width, height: agua.info.height, channels: 3, background: "#5b8cff" } })
  .joinChannel(agua.data, { raw: { width: agua.info.width, height: agua.info.height, channels: agua.info.channels } }).webp({ quality: 85 }).toFile(path.join(salida, "agua.webp"));

// ── Entrada (UI/Wipe/VelvetRoom): reja, una puerta suelta, niebla, luz del piso, viñeteado y la silueta de Elizabeth ──
const entrada = path.join(ui, "Wipe/VelvetRoom/Texture/T_UI_Wipe_VelvetRoom_00_texture.png");
for (const [archivo, left, top, width, height] of [
  ["reja", 1, 1, 2046, 896], ["puerta", 498, 1, 704, 896], ["niebla", 1, 898, 679, 679], ["luz", 1054, 898, 960, 245], ["vineta", 1054, 1145, 480, 270], ["silueta", 681, 898, 372, 960],
]) await sharp(entrada).extract({ left, top, width, height }).webp({ quality: 85 }).toFile(path.join(salida, `${archivo}.webp`));
console.log("Listo:", salida);
