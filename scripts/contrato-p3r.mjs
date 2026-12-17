// Arma la escena del contrato (Event_Main_100_040_B) con los modelos del juego:
//   protagonista.glb  PC0001 con el uniforme de invierno y las animaciones con las que firma
//   pluma.glb         Pp0021_620: la carpeta con el contrato y la pluma, y sus animaciones; y el mostrador
// Con un segundo argumento deja ahí el salón (F102_102 en la Hora Oscura, con su luz ya
// calculada) para sacarle la foto del fondo con scripts/contrato-p3r.html.
//
// Uso: node scripts/contrato-p3r.mjs "<carpeta Output/Exports de FModel>" ["<carpeta para el salón>"]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import sharp from "sharp";
import { nuevoGlb, porMatriz } from "./actorx.mjs";

const [exportado, paraSalon] = process.argv.slice(2);
if (!exportado) {
  console.error('Uso: node scripts/contrato-p3r.mjs "<carpeta Output/Exports de FModel>" ["<carpeta para el salón>"]');
  process.exit(1);
}
const juego = join(exportado, "P3R/Content/Xrd777"), destino = join(import.meta.dirname, "../public/p3r/firma/escena");
mkdirSync(destino, { recursive: true });

// ---------- Protagonista ----------
const PC = join(juego, "Characters/Player/PC0001"), el = nuevoGlb("Protagonista");
for (const parte of ["C002", "F000", "H000"]) el.malla(join(PC, `Models/SK_PC0001_${parte}.psk`), parte, { mallaDe: m => `${parte}:${m}` });
for (const [name, n] of [["Entra", "0591"], ["Espera", "0592"], ["Firma", "0604"]]) console.log(name, el.animacion(name, join(PC, `AnmEventsBC/A_PC0001_EVC${n}_BASE_Main_100_040.psa`)).toFixed(2), "s");
console.log("protagonista.glb", el.guardar(join(destino, "protagonista.glb")).toFixed(1), "MB");

// ---------- Pluma y contrato ----------
const PP = join(juego, "Props/Pp0021"), pluma = nuevoGlb("Pluma");
pluma.malla(join(PP, "Models/SK_Pp0021_620.psk"), "Pluma");
pluma.malla(join(juego, "Field/Resource/F102/102_Dormitory/S_F102_102_EntCounter.pskx"), "Mesa", { fija: true });   // el mostrador, para que tape y reciba sombra
for (const [name, n] of [["Entra", "0043"], ["Espera", "0044"], ["Firma", "0045"]]) console.log(name, pluma.animacion(name, join(PP, `AnmEventsBC/A_Pp0021_620_EVC${n}_BASE_Main_100_040.psa`), 1).toFixed(2), "s");
console.log("pluma.glb", pluma.guardar(join(destino, "pluma.glb")).toFixed(2), "MB");

// ---------- Texturas: color, color en sombra, máscara de luz y líneas dibujadas ----------
for (const [de, a, lado] of [
  [join(PC, "Models/T_PC0001_C002_00"), "cuerpo", 2048], [join(PC, "Models/T_PC0001_C351_00"), "cinta", 512], [join(PC, "Models/T_PC0001_F000_00"), "cara", 1024],
  [join(PC, "Models/T_PC0001_H000_00"), "pelo", 2048], [join(PC, "Models/T_PC0001_E000_00"), "ojos", 512], [join(PP, "Models/T_Pp0021_620_00"), "pluma", 1024],
]) for (const [cual, fin, calidad] of [["Col", "", 92], ["ShC", "-sombra", 90], ["MkA", "-luz", 95], ["MkB", "-lineas", 95]]) {
  if (!existsSync(`${de}_${cual}.png`)) continue;
  await sharp(`${de}_${cual}.png`).removeAlpha().resize({ width: lado, withoutEnlargement: true }).webp({ quality: calidad, smartSubsample: true }).toFile(join(destino, `${a}${fin}.webp`));
}

// ---------- Salón ----------
if (paraSalon) {
  mkdirSync(paraSalon, { recursive: true });
  const mapa = n => JSON.parse(readFileSync(join(juego, `Maps/Field/F102/BG/${n}.json`), "utf8"));
  const luces = mapa("LV_F102_102_BG_Shadow_Only_BuiltData").find(o => o.Type === "MapBuildDataRegistry").MeshBuildData;
  const RES = ["102_Dormitory", "101", "Common"].map(c => join(juego, "Field/Resource/F102", c)), busca = f => RES.map(r => join(r, f)).find(existsSync);
  const salon = nuevoGlb("Salon"), material = {}, usadas = new Set(), puestas = [];
  const grado = Math.PI / 180;
  // Matrices de Unreal pasadas a los ejes del GLB: (x, y, z) -> (x, z, y), en metros
  const local = (p = {}, quat) => {
    const l = p.RelativeLocation ?? { X: 0, Y: 0, Z: 0 }, e = p.RelativeScale3D ?? { X: 1, Y: 1, Z: 1 }, r = p.RelativeRotation ?? { Pitch: 0, Yaw: 0, Roll: 0 };
    let ejes;
    if (quat) {
      const { X: x, Y: y, Z: z, W: w } = quat;
      ejes = [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]];
    } else {
      const [sp, cp, sy, cy, sr, cr] = [r.Pitch, r.Yaw, r.Roll].flatMap(a => [Math.sin(a * grado), Math.cos(a * grado)]);
      ejes = [[cp * cy, cp * sy, sp], [sr * sp * cy - cr * sy, sr * sp * sy + cr * cy, -sr * cp], [-(cr * sp * cy + sr * sy), cy * sr - cr * sp * sy, cr * cp]];
    }
    const [X, Y, Z] = ejes.map((a, i) => a.map(v => v * [e.X, e.Y, e.Z][i])), v = a => [a[0], a[2], a[1], 0];
    return [...v(X), ...v(Z), ...v(Y), l.X / 100, l.Z / 100, l.Y / 100, 1];
  };
  const pone = (malla, matrix, luz, cambio) => {
    const archivo = busca(`${malla}.pskx`) ?? busca(`${malla}.psk`);
    if (!archivo) return;
    const m = luz && luces[luz]?.LightMap, id = `${malla}#${puestas.length}`;
    salon.malla(archivo, id, { matrix, fija: true, uv2: "EXTRAUVS0", mallaDe: (nombre, i) => { const n = cambio?.[i] ?? nombre; usadas.add(n); return n; } });
    if (m) { const t = m.Textures[0].ObjectName.split(":").pop().replace("'", ""); puestas.push({ id, textura: t, escala: m.CoordinateScale, corre: m.CoordinateBias, por: m.ScaleVectors, mas: m.AddVectors }); } else puestas.push({ id });
  };
  for (const nivel of ["LV_F102_102_001_BG", "LV_F102_102_BG_Shadow_Only"]) {
    const l = mapa(nivel), indice = r => (r?.ObjectPath ? l[+r.ObjectPath.split(".").pop()] : undefined);
    const mundo = o => { const m = local(o.Properties), padre = indice(o.Properties?.AttachParent); return padre ? porMatriz(mundo(padre), m) : m; };
    for (const o of l) {
      const p = o.Properties ?? {}, malla = p.StaticMesh && basename(p.StaticMesh.ObjectPath).replace(/\.\d+$/, "");
      if (/Chair_C$/.test(o.Type)) { const raiz = indice(p.RootComponent); if (raiz) pone("S_F102_102_Obj_Chair", mundo(raiz)); }
      if (/EntranceDoor_C$/.test(o.Type)) {
        pone("S_F102_EntranceDoorFrame", mundo(indice(p.Frame)));
        pone("SK_F102_EntranceDoor", mundo(indice(p.SkeletalMesh)), "", [,,,, "MI_F102_102_WinGlassShadow01"]);
      }
      if (!malla) continue;
      const cambio = p.OverrideMaterials?.map(x => x && basename(x.ObjectPath).replace(/\.\d+$/, "")), luz = (o.LODData?.[0]?.MapBuildDataId ?? "").replaceAll("-", "");
      if (o.PerInstanceSMData) for (const { TransformData: t } of o.PerInstanceSMData) pone(malla, porMatriz(mundo(o), local({ RelativeLocation: t.Translation, RelativeScale3D: t.Scale3D }, t.Rotation)), luz, cambio);
      else pone(malla, mundo(o), luz, cambio);
    }
  }
  // De cada material: su textura, su color y lo que emite
  const copia = new Set();
  for (const m of usadas) {
    const f = busca(`${m}.json`);
    if (!f) { console.log("sin material:", m); continue; }
    const j = JSON.parse(readFileSync(f, "utf8")), p = Array.isArray(j) ? j[0].Properties : null;
    const lista = (a, v) => Object.fromEntries((a ?? []).map(x => [x.ParameterInfo.Name, v(x.ParameterValue)]));
    const nombre = t => t?.ObjectName?.split("'")[1];
    const T = p ? lista(p.TextureParameterValues, nombre) : Object.fromEntries(Object.entries(j.Textures).map(([k, t]) => [k, nombre(t)]));
    const C = p ? lista(p.VectorParameterValues, v => v) : j.Colors, S = p ? lista(p.ScalarParameterValues, v => v) : j.Scalars;
    const color = c => (c ? [c.R, c.G, c.B] : undefined), propia = t => (t && busca(`${t}.png`) ? (copia.add(t), t) : undefined);
    material[m] = { mapa: propia(T["カラーマップ"]), color: color(C["マテリアルカラー"]), emite: color(C["発光カラー"]), fuerza: S["発光パワー"], mascara: propia(T["発光マスク"]), opaco: S["透明度"], mezcla: j.BlendMode ?? p?.BasePropertyOverrides?.BlendMode };
  }
  for (const t of copia) await sharp(busca(`${t}.png`)).resize({ width: 1024, withoutEnlargement: true }).webp({ quality: 92 }).toFile(join(paraSalon, `${t}.webp`));
  for (const t of new Set(puestas.map(p => p.textura).filter(Boolean))) await sharp(join(juego, `Maps/Field/F102/BG/LV_F102_102_BG_Shadow_Only_BuiltData/${t}.png`)).png().toFile(join(paraSalon, `${t}.png`));
  writeFileSync(join(paraSalon, "salon.json"), JSON.stringify({ material, puestas }));
  console.log("salon.glb", salon.guardar(join(paraSalon, "salon.glb")).toFixed(1), "MB,", puestas.length, "objetos,", puestas.filter(p => p.textura).length, "con luz,", copia.size, "texturas");
}
