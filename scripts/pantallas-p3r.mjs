// Ordena por pantalla las piezas de los menús del juego y arma un catálogo para verlas.
// Uso: node scripts/pantallas-p3r.mjs "C:/.../Output/Exports"
// Resultado: public/p3r/pantallas/<pantalla>/ y public/p3r/catalogo.html
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.argv[2];
if (!root) { console.error("Falta la carpeta Exports de FModel"); process.exit(1); }

const base = path.join(root, "P3R/Content/Xrd777/UI");
const es   = path.join(root, "P3R/Content/L10N/es/Xrd777/UI");
const font = path.join(root, "P3R/Content/Xrd777/Font");
const out  = path.join(import.meta.dirname, "../public/p3r");
const json = f => JSON.parse(fs.readFileSync(f, "utf8"))[0];

// hojas: láminas de gráficos · agua: nombre de su luz de agua · colores: medidos sobre capturas del juego
const PANTALLAS = {
  sistema:    { hojas: ["12"], agua: "System", param: "System", layout: ["CampSystem"], cursor: "CampSystem",
                colores: { "fondo arriba": "#00015e", "fondo abajo": "#00047b", opción: "#69fbfa", "opción clara": "#ccf9ff", elegida: "#ff0201", "cursor rosa": "#f63bb0" } },
  ajustes:    { hojas: ["13", "15"], agua: "Config", layout: ["CampConfig"],
                colores: { panel: "#161d44", "borde cursor": "#ff204b", "título gris": "#b6b6b6" } },
  calendario: { hojas: ["14"], agua: "Calendar", layout: ["CampOthers"],
                colores: { mes: "#080543", banda: "#46e6fe", fecha: "#4ff9ff", triángulo: "#f772f7", "agua arriba": "#3aeaff", "agua abajo": "#0215ac", flecha: "#ff4a7c" } },
  vinculo:    { hojas: ["10"], agua: "Commu", param: "Commu", layout: ["CampOthers"],
                colores: { fila: "#0e0e55", celeste: "#72ffff", "borde cursor": "#fd0001", "título gris": "#a8a8a8" } },
  habilidad:  { hojas: ["06", "07", "08", "01"], agua: "Skill", param: "Skill", layout: ["CampSkill", "CampSkill2"],
                colores: { fila: "#000000", PS: "#04f5fe", PE: "#ffee33", "borde cursor": "#d41d30", "título gris": "#b3b3b3" } },
  mision:     { hojas: ["11"], agua: "Quest", layout: ["CampQuest", "CampQuestTextPos"],
                colores: { panel: "#191a77", silueta: "#0f0f58", estado: "#68fcfa", "borde cursor": "#ff176f", "flecha de orden": "#086bff", "título gris": "#b3b3b3" } },
  comun:      { hojas: ["00", "02"], agua: "Top", param: "Common", colores: {} },
};

// ── luz del agua: mismo formato que agua-calendario.bin ──
const agua = nombre => {
  const dir = path.join(base, `Camp/${nombre === "Top" ? "Root" : nombre}/Uim`);
  const chunks = [];
  for (const capa of ["a", "b"]) for (let f = 0; f < 30; f++) {
    const u = json(path.join(dir, `UIM_UI_Camp_${nombre}_WaterLight_${capa}_${String(f).padStart(2, "0")}.json`)).Properties.UimData;
    const pos = Int16Array.from(u.p2DGeomVertex.flatMap(p => [p.x, p.y]), v => Math.max(-32768, Math.min(32767, Math.round(v * 10))));
    const idx = Uint16Array.from(u.Indices);
    chunks.push(Buffer.from(Uint32Array.of(u.p2DGeomVertex.length, idx.length).buffer), Buffer.from(pos.buffer), Buffer.from(idx.buffer), Buffer.alloc(idx.length % 2 ? 2 : 0));
  }
  return Buffer.concat(chunks);
};

// ── tiempos: { TopInMenu: { AnimType, Frame, Wait } } ──
const tiempos = nombre => {
  const fila = Object.values(json(path.join(base, `Camp/Param/DT_CampParam${nombre}.json`)).Rows)[0];
  const r = {};
  for (const [k, v] of Object.entries(fila)) {
    const val = typeof v === "string" ? v.split("::").pop() : v;
    const m = k.match(/^(.+?)_?(AnimType|Frame|Wait|Original|Target)$/);
    if (m) (r[m[1]] ??= {})[m[2]] = val; else r[k] = val;
  }
  return r;
};

const tabla = nombre => {
  const f = `Camp/Layout/DT_${nombre}.json`;
  return json(fs.existsSync(path.join(es, f)) ? path.join(es, f) : path.join(base, f)).Rows;
};

const sprites = json(path.join(es, "Camp/Root/Texture/SPR_UI_Camp.json")).Properties.SprDatas[0].Value.SprDatas;
const catalogo = {};
fs.rmSync(path.join(out, "pantallas"), { recursive: true, force: true });

for (const [id, p] of Object.entries(PANTALLAS)) {
  const dir = path.join(out, "pantallas", id);
  fs.mkdirSync(dir, { recursive: true });
  const piezas = [], vistos = new Set();

  for (const hoja of p.hojas) {
    const img = sharp(path.join(es, `Camp/Root/Texture/T_UI_Camp_${hoja}_texture.png`));
    const { width: W, height: H } = await img.metadata();
    for (const [n, s] of sprites.entries()) {
      if (!s.Texture?.ObjectName.includes(`T_UI_Camp_${hoja}_texture`)) continue;
      const left = Math.max(0, Math.round(Math.min(s.U0, s.U1) * W)), top = Math.max(0, Math.round(Math.min(s.V0, s.V1) * H));
      const width = Math.min(W - left, Math.round(Math.abs(s.U1 - s.U0) * W)), height = Math.min(H - top, Math.round(Math.abs(s.V1 - s.V0) * H));
      const clave = [hoja, left, top, width, height].join();
      if (width < 2 || height < 2 || vistos.has(clave)) continue;
      vistos.add(clave);
      const nombre = `${String(n).padStart(4, "0")}.png`;
      await img.clone().extract({ left, top, width, height }).toFile(path.join(dir, nombre));
      piezas.push([nombre, width, height]);
    }
  }

  fs.writeFileSync(path.join(dir, "agua.bin"), agua(p.agua));
  const datos = {
    cuadrosPorSegundo: 30,   // estimado: el juego solo guarda cuadros
    colores: p.colores,
    tiempos: id === "calendario" ? json(path.join(base, "Camp/Calendar/DataTable/DT_CampCalendarEditParameterDataTable.json")).Rows
           : p.param ? tiempos(p.param) : {},
    posiciones: Object.assign({}, ...(p.layout ?? []).map(l => tabla(`UILayout_${l}`))),
    ...(p.cursor ? { cursor: tabla(`UITriangularCursor_${p.cursor}`) } : {}),
  };
  fs.writeFileSync(path.join(dir, "datos.json"), JSON.stringify(datos, null, 1));
  catalogo[id] = { piezas, datos };
  console.log(id, piezas.length, "piezas");
}

// ── extras del vínculo social, ayudas de teclas y fuentes ──
const copiar = (de, a, filtro) => {
  fs.mkdirSync(path.join(out, a), { recursive: true });
  const fs_ = fs.readdirSync(de).filter(f => f.endsWith(".png") && (!filtro || filtro.test(f)));
  fs_.forEach(f => fs.copyFileSync(path.join(de, f), path.join(out, a, f)));
  return fs_.map(f => `${a.split("pantallas/")[1]}/${f}`);
};
const extras = {
  arcanos:  copiar(path.join(es, "Community/Arcana/Normal"), "pantallas/vinculo/arcanos"),
  personas: copiar(path.join(base, "Camp/Commu/Textures"), "pantallas/vinculo/personas"),
  teclas:   [...copiar(path.join(es, "KeyHelp"), "pantallas/comun/teclas", /Camp|Keyhelp_00/),
             ...copiar(path.join(base, "KeyHelp/Platforms/_Win64"), "pantallas/comun/teclas", /Camp|Keyhelp_00/)],
};
fs.mkdirSync(path.join(out, "fuentes"), { recursive: true });
fs.copyFileSync(path.join(font, "FOT-SkipPro-E.ufont"), path.join(out, "fuentes/Skip.otf"));
fs.copyFileSync(path.join(font, "Amrys-Medium.ufont"), path.join(out, "fuentes/Amrys.otf"));

const plantilla = fs.readFileSync(path.join(import.meta.dirname, "catalogo-p3r.html"), "utf8");
fs.writeFileSync(path.join(out, "catalogo.html"), plantilla.replace("/*DATOS*/null", () => JSON.stringify({ catalogo, extras })));
console.log("Listo:", path.join(out, "catalogo.html"));
