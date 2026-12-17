// Recorta lo que usa el cuadro de rutina del menú: la cabeza del protagonista del panel
// del grupo, el paralelogramo de Vínculo social, los títulos MISIÓN y COMPLETADA, los
// números y las estrellas. Y, en public/p3r/dias, el calendario del cambio de día: días de la
// semana, meses, lunas y el aro.
// Uso: node scripts/rutina-p3r.mjs "C:/.../Output/Exports"
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const raiz = process.argv[2];
if (!raiz) { console.error("Falta la carpeta Exports de FModel"); process.exit(1); }

const es = path.join(raiz, "P3R/Content/L10N/es/Xrd777/UI"), ui = path.join(raiz, "P3R/Content/Xrd777/UI");
const salida = path.join(import.meta.dirname, "../public/p3r/rutina");
fs.mkdirSync(salida, { recursive: true });
const props = f => JSON.parse(fs.readFileSync(f, "utf8"))[0].Properties;

// SPR_UI_Camp_PartyPanel, número 14
const panel = path.join(es, "PartyPanel");
const s = props(path.join(panel, "SPR_UI_Camp_PartyPanel.json")).SprDatas[0].Value.SprDatas[14];
const hoja = path.join(panel, "T_UI_Camp_PartyPanel_00_texture.png");
const { width: W, height: H } = await sharp(hoja).metadata();
await sharp(hoja)
  .extract({ left: Math.round(s.U0 * W), top: Math.round(s.V0 * H), width: Math.round((s.U1 - s.U0) * W), height: Math.round((s.V1 - s.V0) * H) })
  .toFile(path.join(salida, "cabeza.png"));

// Los nombres de las estadísticas, sin el aire de los costados (SPR_UI_Camp, lámina 09)
const nombres = props(path.join(es, "Camp/Root/Texture/SPR_UI_Camp.json")).SprDatas[0].Value.SprDatas;
const lamina = path.join(es, "Camp/Root/Texture/T_UI_Camp_09_texture.png");
const tam = await sharp(lamina).metadata();
for (const [nombre, n] of [["encanto", 695], ["coraje", 696], ["intelecto", 697]]) {
  const q = nombres[n];
  const pieza = await sharp(lamina)
    .extract({ left: Math.round(q.U0 * tam.width), top: Math.round(q.V0 * tam.height), width: Math.round((q.U1 - q.U0) * tam.width), height: Math.round((q.V1 - q.V0) * tam.height) })
    .png().toBuffer();
  await sharp(pieza).trim().toFile(path.join(salida, `${nombre}.png`));
}

// Las formas vienen en triángulos; el borde fino tapa las juntas. Se usan como máscara, así el color lo pone la página
const forma = (nombre, f, caja) => {
  const punto = i => `${f.Vertices[i].X.toFixed(2)} ${f.Vertices[i].Y.toFixed(2)}`;
  let d = "";
  for (let i = 0; i < f.Indices.length; i += 3) d += `M${f.Indices.slice(i, i + 3).map(punto).join("L")}Z`;
  const [x, y, w, h] = caja ?? [f.MinX - 1, f.MinY - 1, f.MaxX - f.MinX + 2, f.MaxY - f.MinY + 2].map(v => v.toFixed(2));
  fs.writeFileSync(path.join(salida, `${nombre}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="none" width="${w}" height="${h}"><path d="${d}" fill="#fff" stroke="#fff" stroke-width=".5"/></svg>`);
  console.log(nombre, w, h);
};
const plg = f => props(f).PlgData.PlgDatas;
const camp = plg(path.join(es, "Camp/Root/Plg/PLG_UI_Camp.json")), comu = plg(path.join(ui, "Community/RankUp/PLG_UI_Community.json")), dia = plg(path.join(ui, "DayChange/Texture/PLG_UI_DayChange.json"));
const de = (lista, nombre) => lista.find(f => f.Name === nombre);
forma("panel", de(camp, "COMMU_Parallelogram"));
forma("mision", de(camp, "QUEST"));
forma("completada", de(camp, "COMPLETE"));
forma("estrella", de(comu, "Star_RANK1"));
forma("estrella-linea", de(comu, "StarLine_RANK1"));
for (let n = 0; n < 10; n++) forma(`n${n}`, de(dia, `Calendar ${n}`));

// Cambio de día (PLG_UI_DayChange y SPR_UI_DayChange). Las lunas comparten caja para que encajen
const dias = path.join(es, "DayChange/Texture"), cambio = plg(path.join(dias, "PLG_UI_DayChange.json"));
fs.mkdirSync(path.join(salida, "../dias"), { recursive: true });
["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((d, i) => forma(`../dias/dia-${i}`, de(cambio, `Calendar ${d}`)));
for (let n = 1; n <= 12; n++) forma(`../dias/mes-${n}`, de(cambio, `Month ${n}`));
for (let n = 0; n < 30; n++) forma(`../dias/luna-${n}`, cambio.find(f => new RegExp(`^Calendar moon +${n}( |$)`).test(f.Name)), [-163, -163, 326, 326]);
forma("../dias/aro", de(cambio, "Calendar Ling"));
const meses = props(path.join(dias, "SPR_UI_DayChange.json")).SprDatas[0].Value.SprDatas, letras = path.join(dias, "T_UI_DayChange_00_texture.png");
for (let n = 1; n <= 12; n++) {
  const q = meses[15 + n], lado = (await sharp(letras).metadata()).width;
  const pieza = await sharp(letras)
    .extract({ left: Math.round(q.U0 * lado), top: Math.round(q.V0 * lado), width: Math.round((q.U1 - q.U0) * lado), height: Math.round((q.V1 - q.V0) * lado) })
    .png().toBuffer();
  // Solo se recorta el aire de la derecha: así todos apoyan en el mismo renglón
  const { info } = await sharp(pieza).trim().toBuffer({ resolveWithObject: true });
  const alto = (await sharp(pieza).metadata()).height, izq = -info.trimOffsetLeft;
  await sharp(pieza).extract({ left: izq, top: 0, width: info.width, height: alto }).toFile(path.join(salida, `../dias/nombre-${n}.png`));
}
console.log("Listo:", salida);
