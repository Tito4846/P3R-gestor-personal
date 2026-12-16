// Arma a Elizabeth (SC0202) con el libro del Compendio en un solo GLB para la web:
// une cuerpo, cara y pelo, y le suma sus dos animaciones de la Velvet Room y sus gestos.
// Todo se lee de los .psk y .psa (ActorX).
//
// Uso: node scripts/elizabeth-p3r.mjs "<carpeta Output/Exports de FModel>"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const exportado = process.argv[2];
if (!exportado) {
  console.error('Uso: node scripts/elizabeth-p3r.mjs "<carpeta Output/Exports de FModel>"');
  process.exit(1);
}
const origen = join(exportado, "P3R/Content/Xrd777/Characters/Sub/SC0202");
const destino = join(import.meta.dirname, "../public/p3r/velvet/elizabeth");
const FPS = 30, PASO = 2;             // se guarda un cuadro de cada dos: el resto se interpola

// ---------- GLB ----------
const trozos = [];
let largo = 0;
const gltf = {
  asset: { version: "2.0", generator: "elizabeth-p3r" }, scene: 0, scenes: [{ nodes: [0] }],
  nodes: [{ name: "Elizabeth", children: [] }], meshes: [], skins: [], materials: [], animations: [], accessors: [], bufferViews: [], buffers: [],
};
function accesor(datos, tipo, count, extra = {}) {
  const buf = Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength), relleno = (4 - (buf.length % 4)) % 4;
  gltf.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: buf.length });
  trozos.push(buf, Buffer.alloc(relleno));
  largo += buf.length + relleno;
  const componentType = { Float32Array: 5126, Uint16Array: 5123, Int16Array: 5122, Uint8Array: 5121 }[datos.constructor.name];
  return gltf.accessors.push({ bufferView: gltf.bufferViews.length - 1, componentType, count, type: tipo, ...extra }) - 1;
}

// ---------- ActorX ----------
function bloques(archivo) {
  const b = readFileSync(archivo), t = {};
  for (let o = 0; o + 32 <= b.length; ) {
    const tam = b.readInt32LE(o + 24), n = b.readInt32LE(o + 28);
    t[b.toString("latin1", o, o + 20).replace(/\0.*/s, "")] = { o: o + 32, n, tam };
    o += 32 + tam * n;
  }
  return { b, t };
}
const texto = (b, o) => b.toString("latin1", o, o + 64).replace(/\0.*/s, "").trim();
// ActorX -> glTF: (x, y, z) pasa a (x, z, -y), y de cm a m
const punto = (b, o, k = 0.01) => [b.readFloatLE(o) * k, b.readFloatLE(o + 8) * k, -b.readFloatLE(o + 4) * k];
const giro = (b, o, raiz) => {
  const [x, y, z, w] = [0, 4, 8, 12].map(i => b.readFloatLE(o + i)), l = Math.hypot(x, y, z, w);
  return [x / l, z / l, -y / l, (raiz ? w : -w) / l];
};
const porMatriz = (a, c) => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + (i % 4)] * c[(i >> 2) * 4 + k], 0));
const matriz = ([x, y, z, w], p) => [
  1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
  2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
  2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, ...p, 1,
];
/** Inversa de una matriz que solo gira y mueve. */
const inversa = m => {
  const r = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0];
  return [...r, ...[0, 1, 2].map(i => -(r[i] * m[12] + r[4 + i] * m[13] + r[8 + i] * m[14])), 1];
};

// ---------- Mallas ----------
const nodo = new Map();               // hueso -> índice en el GLB
const deLaCara = new Set();
const reposo = new Map();

for (const parte of ["C006", "F000", "H000"]) {
  const { b, t } = bloques(join(origen, `Models/SK_SC0202_${parte}.psk`));
  const mundo = [], joints = [], inversas = [];
  for (let i = 0; i < t.REFSKELT.n; i++) {
    const o = t.REFSKELT.o + i * 120, name = texto(b, o), padre = b.readInt32LE(o + 72);
    const rotation = giro(b, o + 76, !i), translation = punto(b, o + 92);
    const local = matriz(rotation, translation);
    mundo.push(i ? porMatriz(mundo[padre], local) : local);
    inversas.push(...inversa(mundo[i]));
    if (!nodo.has(name)) {
      nodo.set(name, gltf.nodes.push({ name, rotation, translation }) - 1);
      const p = i ? nodo.get(texto(b, t.REFSKELT.o + padre * 120)) : 0;
      (gltf.nodes[p].children ??= []).push(nodo.get(name));
      reposo.set(name, { rotation, translation });
      if (parte === "F000") deLaCara.add(name);
    }
    joints.push(nodo.get(name));
  }
  gltf.skins.push({ joints, skeleton: nodo.get("Root"), inverseBindMatrices: accesor(Float32Array.from(inversas), "MAT4", joints.length) });

  const n = t.VTXW0000.n, pos = new Float32Array(n * 3), normal = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const pesos = Array.from({ length: t.PNTS0000.n }, () => []);
  for (let i = 0; i < t.RAWWEIGHTS.n; i++) {
    const o = t.RAWWEIGHTS.o + i * 12;
    pesos[b.readInt32LE(o + 4)].push([b.readInt32LE(o + 8), b.readFloatLE(o)]);
  }
  const hueso = new Uint8Array(n * 4), peso = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const o = t.VTXW0000.o + i * 16, p = b.readInt32LE(o);
    pos.set(punto(b, t.PNTS0000.o + p * 12), i * 3);
    normal.set(punto(b, t.VTXNORMS.o + p * 12, 1), i * 3);
    uv.set([b.readFloatLE(o + 4), b.readFloatLE(o + 8)], i * 2);
    const cuatro = pesos[p].sort((x, y) => y[1] - x[1]).slice(0, 4), total = cuatro.reduce((s, x) => s + x[1], 0) || 1;
    cuatro.forEach(([h, w], k) => { hueso[i * 4 + k] = h; peso[i * 4 + k] = w / total; });
  }
  const limite = f => [0, 1, 2].map(k => { let m = pos[k]; for (let i = 1; i < n; i++) m = f(m, pos[i * 3 + k]); return m; });
  const attributes = {
    POSITION: accesor(pos, "VEC3", n, { min: limite(Math.min), max: limite(Math.max) }), NORMAL: accesor(normal, "VEC3", n),
    TEXCOORD_0: accesor(uv, "VEC2", n), JOINTS_0: accesor(hueso, "VEC4", n), WEIGHTS_0: accesor(peso, "VEC4", n),
  };
  const caras = Array.from({ length: t.MATT0000.n }, () => []);
  for (let i = 0; i < t.FACE0000.n; i++) {
    const o = t.FACE0000.o + i * 12;
    caras[b.readUInt8(o + 6)].push(b.readUInt16LE(o), b.readUInt16LE(o + 2), b.readUInt16LE(o + 4));
  }
  const primitives = [];
  caras.forEach((idx, i) => {
    const name = `${parte}:${texto(b, t.MATT0000.o + i * 88)}`;
    if (!idx.length) return;
    const material = gltf.materials.push({ name }) - 1;
    primitives.push({ attributes, indices: accesor(Uint16Array.from(idx), "SCALAR", idx.length), material });
  });
  gltf.meshes.push({ name: parte, primitives });
  gltf.scenes[0].nodes.push(gltf.nodes.push({ name: `Malla_${parte}`, mesh: gltf.meshes.length - 1, skin: gltf.skins.length - 1 }) - 1);
}

// ---------- Animaciones ----------
const tiempos = new Map();
const linea = (n, paso) => {
  const k = `${n}/${paso}`;
  if (!tiempos.has(k)) tiempos.set(k, accesor(Float32Array.from({ length: n }, (_, i) => (i * paso) / FPS), "SCALAR", n, { min: [0], max: [((n - 1) * paso) / FPS] }));
  return tiempos.get(k);
};
const fijo = (a, n) => { for (let i = n; i < a.length; i++) if (Math.abs(a[i] - a[i % n]) > 2e-5) return false; return true; };

/** `leer(hueso)` devuelve { pos, rot } con un valor por cuadro. */
function animacion(name, huesos, leer, paso = 1) {
  const anim = { name, samplers: [], channels: [] };
  for (const h of huesos) {
    const { pos, rot } = leer(h);
    for (const [datos, n, ruta] of [[pos, 3, "translation"], [rot, 4, "rotation"]]) {
      const quieto = fijo(datos, n), total = quieto ? 1 : datos.length / n;
      const valores = datos.slice(0, total * n);
      const salida = ruta === "rotation" ? Int16Array.from(valores, x => Math.round(Math.max(-1, Math.min(1, x)) * 32767)) : Float32Array.from(valores);
      anim.samplers.push({ input: linea(total, paso), output: accesor(salida, `VEC${n}`, total, ruta === "rotation" ? { normalized: true } : {}), interpolation: "LINEAR" });
      anim.channels.push({ sampler: anim.samplers.length - 1, target: { node: nodo.get(h), path: ruta } });
    }
  }
  gltf.animations.push(anim);
}

function psa(archivo) {
  const { b, t } = bloques(join(origen, archivo));
  const huesos = Array.from({ length: t.BONENAMES.n }, (_, i) => texto(b, t.BONENAMES.o + i * 120));
  const cuadros = t.ANIMKEYS.n / huesos.length;
  return {
    huesos, leer: (h, paso = 1) => {
      const i = huesos.indexOf(h), pos = [], rot = [];
      for (let f = 0; f < cuadros; f += paso) {
        const o = t.ANIMKEYS.o + (f * huesos.length + i) * 32;
        pos.push(...punto(b, o));
        let q = giro(b, o + 12, h === "Root");
        const a = rot.slice(-4);
        if (f && q[0] * a[0] + q[1] * a[1] + q[2] * a[2] + q[3] * a[3] < 0) q = q.map(x => -x);
        rot.push(...q);
      }
      return { pos, rot };
    },
  };
}

for (const [name, archivo] of [["Espera", "AnmUI/A_SC0202_UIA0016_BASE_Combine_Book.psa"], ["Lee", "AnmUI/A_SC0202_UIA0017_BASE_Combine_BookRead.psa"]]) {
  const { huesos, leer } = psa(archivo);
  animacion(name, huesos.filter(h => nodo.has(h)), h => leer(h, PASO), PASO);
}
// Los gestos son poses sueltas de la cara; la web los suma por encima de lo que esté haciendo
animacion("Reposo", deLaCara, h => ({ pos: [...reposo.get(h).translation], rot: [...reposo.get(h).rotation] }));
for (const [name, archivo] of [["Base", "CMF0000_POSE_Base"], ["Parpadeo", "CMF0020_POSE_Blink"], ["Sonrisa", "CMF0001_POSE_Smile"], ["A", "CMF0200_ADDP_A"], ["E", "CMF0203_ADDP_E"], ["O", "CMF0204_ADDP_O"]]) {
  const { huesos, leer } = psa(`AnmCommon/A_SC0202_${archivo}.psa`);
  animacion(name, huesos.filter(h => deLaCara.has(h)), h => { const { pos, rot } = leer(h); return { pos: pos.slice(0, 3), rot: rot.slice(0, 4) }; });
}

gltf.buffers.push({ byteLength: largo });
const json = Buffer.from(JSON.stringify(gltf)), cuerpo = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const cab = Buffer.alloc(20), cabBin = Buffer.alloc(8);
[0x46546c67, 2, 28 + cuerpo.length + largo, cuerpo.length, 0x4e4f534a].forEach((v, i) => cab.writeUInt32LE(v, i * 4));
[largo, 0x004e4942].forEach((v, i) => cabBin.writeUInt32LE(v, i * 4));
mkdirSync(destino, { recursive: true });
writeFileSync(join(destino, "elizabeth.glb"), Buffer.concat([cab, cuerpo, cabBin, ...trozos]));

// ---------- Texturas: color, color en sombra (el juego los multiplica), líneas dibujadas y máscara de luz
// (rojo: dónde puede dar la luz, verde: brillos pintados, azul: cuánto brilla) ----------
for (const [de, a, lado] of [["C006_00", "cuerpo", 2048], ["C006_01", "libro", 1024], ["C006_02", "carta", 512], ["F000_00", "cara", 1024], ["H000_00", "pelo", 2048], ["E000_00", "ojos", 512]]) {
  const foto = cual => sharp(join(origen, `Models/T_SC0202_${de}_${cual}.png`)).removeAlpha();
  await foto("Col").resize({ width: lado }).webp({ quality: 90 }).toFile(join(destino, `${a}.webp`));
  if (a !== "ojos" && a !== "carta") await foto("ShC").webp({ quality: 88 }).toFile(join(destino, `${a}-sombra.webp`));
  if (a === "ojos" || a === "carta") continue;
  await foto("MkA").resize({ width: lado }).webp({ quality: 95, smartSubsample: true }).toFile(join(destino, `${a}-luz.webp`));
  await foto("MkB").extractChannel(2).resize({ width: lado }).webp({ quality: 88 }).toFile(join(destino, `${a}-lineas.webp`));
}
console.log(`${nodo.size} huesos, ${gltf.animations.length} animaciones, ${(largo / 1e6).toFixed(1)} MB en ${destino}`);
