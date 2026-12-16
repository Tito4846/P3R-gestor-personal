// Arma el protagonista de los menús (PC0051) en un solo GLB para la web:
// une cuerpo, cara y pelo en un esqueleto y le suma sus animaciones de menú.
// FModel no exporta animaciones en glTF, por eso se leen de los .psa (ActorX).
//
// Uso: node scripts/personaje-p3r.mjs "<carpeta Output/Exports de FModel>"
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const exportado = process.argv[2];
if (!exportado) {
  console.error('Uso: node scripts/personaje-p3r.mjs "<carpeta Output/Exports de FModel>"');
  process.exit(1);
}
const origen = join(exportado, "P3R/Content/Xrd777/Characters/Player/PC0051");
const destino = join(raiz, "public/p3r/personaje");
const cartas = join(exportado, "P3R/Content/Xrd777/Props/Pp2001");
const FPS = 30;

// ---------- Escritura del GLB ----------
const trozos = [];
let largo = 0;
const gltf = {
  asset: { version: "2.0", generator: "personaje-p3r" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [],
  meshes: [],
  skins: [],
  materials: [],
  animations: [],
  accessors: [],
  bufferViews: [],
  buffers: [],
};

function accesor(datos, tipo, count, extra = {}) {
  const buf = Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength);
  const relleno = (4 - (buf.length % 4)) % 4;
  gltf.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: buf.length });
  trozos.push(buf, Buffer.alloc(relleno));
  largo += buf.length + relleno;
  const componentType = { Float32Array: 5126, Uint32Array: 5125, Uint16Array: 5123, Int16Array: 5122, Uint8Array: 5121 }[datos.constructor.name];
  gltf.accessors.push({ bufferView: gltf.bufferViews.length - 1, componentType, count, type: tipo, ...extra });
  return gltf.accessors.length - 1;
}

// ---------- Mallas ----------
const ARREGLO = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
const COMPONENTES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function leerGlb(archivo) {
  const b = readFileSync(archivo);
  const largoJson = b.readUInt32LE(12);
  const json = JSON.parse(b.toString("utf8", 20, 20 + largoJson));
  const bin = b.subarray(28 + largoJson);
  const leer = (i) => {
    const a = json.accessors[i];
    const v = json.bufferViews[a.bufferView];
    const T = ARREGLO[a.componentType];
    const n = COMPONENTES[a.type];
    const paso = v.byteStride || n * T.BYTES_PER_ELEMENT;
    const salida = new T(a.count * n);
    const bytes = new Uint8Array(salida.buffer);
    const inicio = (v.byteOffset || 0) + (a.byteOffset || 0);
    const ancho = n * T.BYTES_PER_ELEMENT;
    for (let k = 0; k < a.count; k++) bytes.set(bin.subarray(inicio + k * paso, inicio + k * paso + ancho), k * ancho);
    return { datos: salida, def: a };
  };
  return { json, leer };
}

const nodo = new Map(); // nombre del hueso -> índice en el GLB
gltf.nodes.push({ name: "Protagonista", children: [] });

for (const parte of ["C002", "F000", "H000"]) {
  const { json, leer } = leerGlb(join(origen, "Models", `SK_PC0051_${parte}.glb`));

  const agregar = (i, padre) => {
    const n = json.nodes[i];
    if (!nodo.has(n.name)) {
      const { name, rotation, translation, scale } = n;
      gltf.nodes.push({ name, rotation, translation, scale });
      nodo.set(name, gltf.nodes.length - 1);
      (gltf.nodes[padre].children ??= []).push(nodo.get(name));
    }
    for (const h of n.children || []) agregar(h, nodo.get(n.name));
  };
  const raizHueso = json.nodes.findIndex((n) => n.name === "Root");
  agregar(raizHueso, 0);

  const piel = json.skins[0];
  const inversas = leer(piel.inverseBindMatrices);
  gltf.skins.push({
    joints: piel.joints.map((j) => nodo.get(json.nodes[j].name)),
    skeleton: nodo.get("Root"),
    inverseBindMatrices: accesor(inversas.datos, "MAT4", inversas.def.count),
  });

  const primitives = json.meshes[0].primitives.map((p) => {
    const nombre = json.materials[p.material].name;
    let material = gltf.materials.findIndex((m) => m.name === nombre);
    if (material < 0) material = gltf.materials.push({ name: nombre }) - 1;
    const attributes = {};
    for (const at of ["POSITION", "NORMAL", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0"]) {
      const { datos, def } = leer(p.attributes[at]);
      const extra = at === "POSITION" ? { min: def.min, max: def.max } : def.normalized ? { normalized: true } : {};
      attributes[at] = accesor(datos, def.type, def.count, extra);
    }
    const idx = leer(p.indices);
    return { attributes, indices: accesor(idx.datos, "SCALAR", idx.def.count), material };
  });
  gltf.meshes.push({ name: parte, primitives });
  gltf.nodes.push({ name: `Malla_${parte}`, mesh: gltf.meshes.length - 1, skin: gltf.skins.length - 1 });
  gltf.scenes[0].nodes.push(gltf.nodes.length - 1);
}

// ---------- Carta que sostiene en Vínculo social ----------
function bloques(archivo) {
  const b = readFileSync(archivo);
  const t = {};
  for (let o = 0; o + 32 <= b.length; ) {
    const id = b.toString("latin1", o, o + 20).replace(/\0.*/s, "");
    const tam = b.readInt32LE(o + 24);
    const n = b.readInt32LE(o + 28);
    t[id] = { o: o + 32, n };
    o += 32 + tam * n;
  }
  return { b, t };
}

const nodoCarta = {};
{
  const { b, t } = bloques(join(cartas, "Models/SK_Pp2001_000.psk"));
  const pos = new Float32Array(t.VTXW0000.n * 3);
  const uv = new Float32Array(t.VTXW0000.n * 2);
  const normal = new Float32Array(t.VTXW0000.n * 3).fill(1);
  for (let i = 0; i < t.VTXW0000.n; i++) {
    const o = t.VTXW0000.o + i * 16;
    const p = t.PNTS0000.o + b.readInt32LE(o) * 12;
    pos.set([b.readFloatLE(p) / 100, -b.readFloatLE(p + 4) / 100, -b.readFloatLE(p + 8) / 100], i * 3);
    uv.set([b.readFloatLE(o + 4), b.readFloatLE(o + 8)], i * 2);
  }
  const idx = new Uint16Array(t.FACE0000.n * 3);
  for (let i = 0; i < t.FACE0000.n; i++) {
    const o = t.FACE0000.o + i * 12;
    idx.set([b.readUInt16LE(o), b.readUInt16LE(o + 2), b.readUInt16LE(o + 4)], i * 3);
  }
  const n = t.VTXW0000.n;
  const extremo = (f) => [0, 1, 2].map((k) => f(...Array.from({ length: n }, (_, i) => pos[i * 3 + k])));
  gltf.materials.push({ name: "Carta" });
  gltf.meshes.push({
    name: "Carta",
    primitives: [{
      attributes: {
        POSITION: accesor(pos, "VEC3", n, { min: extremo(Math.min), max: extremo(Math.max) }),
        NORMAL: accesor(normal, "VEC3", n),
        TEXCOORD_0: accesor(uv, "VEC2", n),
      },
      indices: accesor(idx, "SCALAR", idx.length),
      material: gltf.materials.length - 1,
    }],
  });
  const i = gltf.nodes.length;
  gltf.nodes.push(
    { name: "CartaRaiz", children: [i + 1], rotation: [-Math.SQRT1_2, 0, 0, -Math.SQRT1_2] },
    { name: "CartaCentro", children: [i + 2] },
    { name: "Malla_Carta", mesh: gltf.meshes.length - 1 },
  );
  gltf.scenes[0].nodes.push(i);
  nodoCarta.Root = i;
  nodoCarta.Jnt_C_Center_00 = i + 1;
}

// ---------- Animaciones ----------
function leerPsa(archivo) {
  const { b, t } = bloques(archivo);
  const huesos = Array.from({ length: t.BONENAMES.n }, (_, i) =>
    b.toString("latin1", t.BONENAMES.o + i * 120, t.BONENAMES.o + i * 120 + 64).replace(/\0.*/s, "").trim(),
  );
  return { b, huesos, claves: t.ANIMKEYS.o, cuadros: t.ANIMKEYS.n / huesos.length };
}

const tiempos = new Map();
function lineaDeTiempo(n) {
  if (!tiempos.has(n)) {
    tiempos.set(n, accesor(Float32Array.from({ length: n }, (_, i) => i / FPS), "SCALAR", n, { min: [0], max: [(n - 1) / FPS] }));
  }
  return tiempos.get(n);
}

const varia = (a, n, tolerancia) => {
  for (let i = n; i < a.length; i++) if (Math.abs(a[i] - a[i % n]) > tolerancia) return true;
  return false;
};

function sumarCanales(anim, archivo, destinoDe) {
  const { b, huesos, claves, cuadros } = leerPsa(archivo);
  huesos.forEach((hueso, h) => {
    const destinoNodo = destinoDe(hueso);
    if (destinoNodo === undefined) return;
    const pos = new Float32Array(cuadros * 3);
    const rot = new Float32Array(cuadros * 4);
    for (let f = 0; f < cuadros; f++) {
      const o = claves + (f * huesos.length + h) * 32;
      const v = (i) => b.readFloatLE(o + i * 4);
      // ActorX -> glTF: (x, y, z) pasa a (x, z, -y) y de cm a m.
      pos.set([v(0) / 100, v(2) / 100, -v(1) / 100], f * 3);
      let q = [v(3), v(5), -v(4), hueso === "Root" ? v(6) : -v(6)];
      // Algunos cuadros traen el giro sin normalizar: achica el hueso un instante (tiembla)
      const largoQ = Math.hypot(...q);
      q = q.map((x) => x / largoQ);
      if (f) {
        const a = rot.subarray(f * 4 - 4, f * 4);
        if (q[0] * a[0] + q[1] * a[1] + q[2] * a[2] + q[3] * a[3] < 0) q = q.map((x) => -x);
      }
      rot.set(q, f * 4);
    }
    const canal = (datos, n, path, tolerancia) => {
      const fijo = !varia(datos, n, tolerancia);
      const total = fijo ? 1 : cuadros;
      let salida = fijo ? datos.slice(0, n) : datos;
      let extra = {};
      if (path === "rotation") {
        salida = Int16Array.from(salida, (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767));
        extra = { normalized: true };
      }
      anim.samplers.push({ input: lineaDeTiempo(total), output: accesor(salida, `VEC${n}`, total, extra), interpolation: "LINEAR" });
      anim.channels.push({ sampler: anim.samplers.length - 1, target: { node: destinoNodo, path } });
    };
    canal(pos, 3, "translation", 1e-5);
    canal(rot, 4, "rotation", 1e-5);
  });
  return cuadros;
}

const animCarta = new Map(
  readdirSync(join(cartas, "AnmUI")).filter((f) => f.endsWith(".psa")).map((f) => [f.replace(/^A_Pp2001_UIA\d+_(BASE_)?(.*)\.psa$/, "$2"), join(cartas, "AnmUI", f)]),
);

const resumen = [];
for (const archivo of readdirSync(join(origen, "AnmUI")).filter((f) => f.endsWith(".psa")).sort()) {
  const name = archivo.replace(/^A_PC0051_UIA\d+_BASE_(.*)\.psa$/, "$1");
  const anim = { name, samplers: [], channels: [] };
  const cuadros = sumarCanales(anim, join(origen, "AnmUI", archivo), (h) => nodo.get(h));
  if (animCarta.has(name)) sumarCanales(anim, animCarta.get(name), (h) => nodoCarta[h]);
  gltf.animations.push(anim);
  resumen.push({ nombre: name, cuadros, segundos: +((cuadros - 1) / FPS).toFixed(3) });
}

gltf.buffers.push({ byteLength: largo });
const json = Buffer.from(JSON.stringify(gltf));
const cuerpo = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const cab = Buffer.alloc(20);
cab.writeUInt32LE(0x46546c67, 0);
cab.writeUInt32LE(2, 4);
cab.writeUInt32LE(28 + cuerpo.length + largo, 8);
cab.writeUInt32LE(cuerpo.length, 12);
cab.writeUInt32LE(0x4e4f534a, 16);
const cabBin = Buffer.alloc(8);
cabBin.writeUInt32LE(largo, 0);
cabBin.writeUInt32LE(0x004e4942, 4);

mkdirSync(destino, { recursive: true });
writeFileSync(join(destino, "protagonista.glb"), Buffer.concat([cab, cuerpo, cabBin, ...trozos]));
writeFileSync(join(destino, "animaciones.json"), JSON.stringify(resumen, null, 1));
for (const [de, a] of [["C002", "cuerpo"], ["F000", "cara"], ["E000", "ojos"]]) {
  copyFileSync(join(origen, "Models", `T_PC0051_${de}_00_Col.png`), join(destino, `${a}.png`));
}
copyFileSync(join(cartas, "Models/T_Pp2001_Backside_00.png"), join(destino, "carta.png"));
console.log(`${nodo.size} huesos, ${resumen.length} animaciones, ${((largo + cuerpo.length) / 1e6).toFixed(1)} MB`);

// ---------- Visor ----------
const three = join(raiz, "node_modules/three");
for (const [de, a] of [
  ["build/three.module.js", "build/three.module.js"],
  ["build/three.core.js", "build/three.core.js"],
  ["examples/jsm/loaders/GLTFLoader.js", "jsm/loaders/GLTFLoader.js"],
  ["examples/jsm/controls/OrbitControls.js", "jsm/controls/OrbitControls.js"],
  ["examples/jsm/utils/BufferGeometryUtils.js", "jsm/utils/BufferGeometryUtils.js"],
  ["examples/jsm/utils/SkeletonUtils.js", "jsm/utils/SkeletonUtils.js"],
]) {
  mkdirSync(dirname(join(destino, "three", a)), { recursive: true });
  copyFileSync(join(three, de), join(destino, "three", a));
}
copyFileSync(join(raiz, "scripts/personaje-p3r.html"), join(raiz, "public/p3r/personaje.html"));
