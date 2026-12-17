// The contract scene of the game in 3D (Event_Main_100_040_B): the protagonist signing at the
// dormitory's counter. Models, animations, camera and places are the original ones, built by
// scripts/contrato-p3r.mjs; the room behind (fondo.webp) is a picture of the same place taken
// with the same camera.

import type * as T from "three";

interface Engine {
  show: (host: HTMLElement) => void;
  hide: (host: HTMLElement) => void;
  sign: () => void;
}

let engine: Promise<Engine> | undefined;
export const loadContract = () => (engine ??= build().catch(e => { engine = undefined; throw e; }));

const DIR = "/p3r/firma/escena";
// The game's numbers, in cm and degrees
const CAMERA = { at: [-346.184, 699.05, 136.138], pitch: -1.985, yaw: 16.137, fov: 32.27 };
const HIM = { at: [-153.091, 716.452, -0.4], yaw: 88.319 };
const QUILL = { at: [-216.995, 733.333, 104.537], yaw: -91.641 };
// The 1920×1080 stage is a part of the camera's picture (the same one scripts/contrato-p3r.html uses)
const FRAME = { w: 2252.6, h: 1267, x: 322.3, y: 16.5 };

type Clip = "Entra" | "Espera" | "Firma";

async function build(): Promise<Engine> {
  const [THREE, { GLTFLoader }] = await Promise.all([import("three"), import("three/examples/jsm/loaders/GLTFLoader.js")]);
  THREE.ColorManagement.enabled = false;

  const textures = new THREE.TextureLoader(), models = new GLTFLoader();
  const load = async (name: string) => {
    const t = await textures.loadAsync(`${DIR}/${name}.webp`);
    t.flipY = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  // Colour, colour in the shade, light mask (r: where light may fall, g: painted glints, b: shine) and drawn lines
  const set = async (name: string, ...more: string[]) => Object.fromEntries(await Promise.all(
    [["map", name], ["shade", `${name}-sombra`], ["light", `${name}-luz`], ...more.map(k => [k, `${name}-lineas`])].map(async ([k, file]) => [k, await load(file)] as const),
  ));
  const [body, strap, face, hair, quill, eyes, him, prop] = await Promise.all([
    set("cuerpo", "lines"), set("cinta", "lines"), set("cara", "lines"), set("pelo", "lines"), set("pluma"), load("ojos"),
    models.loadAsync(`${DIR}/protagonista.glb`), models.loadAsync(`${DIR}/pluma.glb`),
  ]);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(CAMERA.fov, 16 / 9, 0.05, 30);

  // Unreal's (x, y, z) in cm is (x, z, y) here, in metres
  const rad = Math.PI / 180;
  const put = (o: T.Object3D, { at, yaw }: typeof HIM) => {
    o.position.set(at[0] / 100, at[2] / 100, at[1] / 100);
    o.rotation.y = -yaw * rad;
    scene.add(o);
  };
  const counter = prop.scene.getObjectByName("Mesa") as T.Mesh;
  put(him.scene, HIM);
  put(prop.scene, QUILL);
  scene.add(counter);
  {
    const { at, pitch, yaw } = CAMERA, flat = Math.cos(pitch * rad), p = camera.position.set(at[0] / 100, at[2] / 100, at[1] / 100);
    camera.lookAt(p.x + Math.cos(yaw * rad) * flat, p.y + Math.sin(pitch * rad), p.z + Math.sin(yaw * rad) * flat);
    camera.updateMatrixWorld();
  }

  // ── light: what it sees is drawn first, so fringe, jacket and hand cast their shadow ──
  const TO_LIGHT = new THREE.Vector3(-0.3, 0.62, 0.72).normalize();      // seen from the camera
  const sun = new THREE.OrthographicCamera(-0.75, 0.75, 0.75, -0.75, 0.1, 4);
  const seen = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048) });
  const sunView = { value: new THREE.Matrix4() };

  const VERTEX = `
    #include <common>
    #include <skinning_pars_vertex>
    uniform mat4 sunView;
    varying vec3 vN, vP, vL, vO; varying vec2 vUv;
    void main() {
      vO = position;
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
      vN = transformedNormal; vP = mvPosition.xyz; vUv = uv;
      vL = (sunView * modelMatrix * vec4(transformed, 1.0)).xyz * 0.5 + 0.5;
    }`;
  const HEAD = `
    uniform sampler2D map, shade, lines, light, seen; uniform vec3 toLight;
    varying vec3 vN, vP, vL, vO; varying vec2 vUv;
    // The light of that scene (BP_CharaDirLight_Shadow)
    const vec3 SHADOW = vec3(0.42, 0.508667, 0.7), HIGH = vec3(0.312442, 0.604, 0.245224), RIM = vec3(0.1422, 0.3, 0.23951);
    // The Dark Hour's filter: dimmer and towards green, and towards blue near the contract's light
    vec3 filtered(vec3 c) {
      vec3 grey = vec3(dot(c, vec3(0.3, 0.59, 0.11)));
      return mix(grey, c, 0.9) * mix(vec3(0.7, 0.7, 0.54), vec3(0.68, 0.68, 0.62), smoothstep(-0.75, -0.1, vP.x));
    }
    // How much light arrives: a small even grid for the edge of a shadow, a wide spiral for the soft shade near things
    float reach(float bias) {
      float sum = 0.0;
      for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) sum += step(vL.z - bias, texture2D(seen, vL.xy + vec2(i, j) * 0.0011).r);
      return smoothstep(0.3, 0.7, sum / 25.0);
    }
    float open(float radius, float bias) {
      float sum = 0.0;
      for (int i = 0; i < 32; i++) {
        float a = float(i) * 2.39996, d = sqrt((float(i) + 0.5) / 32.0) * radius;
        sum += smoothstep(-0.002, 0.002, texture2D(seen, vL.xy + vec2(cos(a), sin(a)) * d).r - vL.z + bias);
      }
      return sum / 32.0;
    }
`;
  // The folds of the jacket, which in the game come from its cloth: on the model's rest pose
  // (arms open, in metres), across the sleeves, fanning out of the elbow and down the chest
  const TAILOR = `
    float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 p) {
      vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
    }
    float bump(float x, float w) { return exp(-x * x / (w * w)); }
    float folds(vec3 p) {
      float s = abs(p.x), arm = smoothstep(0.13, 0.17, s) * step(1.2, p.y), side = sign(p.x);
      vec2 around = vec2(p.y - 1.379, p.z + 0.016);
      float a = atan(around.x, around.y), elbow = bump(s - 0.385, 0.075), shoulder = bump(s - 0.175, 0.045), cuff = bump(s - 0.56, 0.06);
      float sleeve = noise(vec3(s * 34.0 + a * 1.6 * side, a * 1.3, side * 3.0)) * (0.35 + elbow * 1.5 + shoulder * 0.9 + cuff * 0.8);
      float fan = sin(atan(around.x, s - 0.385) * 5.0 + noise(p * 18.0) * 2.5) * elbow * 0.6;
      float chest = noise(vec3(p.x * 22.0 - p.y * 9.0 * side, p.y * 7.0, p.z * 10.0)) * (0.55 + bump(length(vec2(s - 0.15, p.y - 1.3)), 0.07));
      return mix(chest, sleeve + fan, arm);
    }
    // The same normal, pushed by the slope of the height h
    vec3 pushed(vec3 n, float h) {
      vec3 dx = dFdx(vP), dy = dFdy(vP), a = cross(dy, n), b = cross(n, dx);
      float det = dot(dx, a);
      return normalize(abs(det) * n - sign(det) * (dFdx(h) * a + dFdy(h) * b));
    }`;
  const uniforms = (maps: Record<string, T.Texture>) => ({
    ...Object.fromEntries(Object.entries(maps).map(([k, value]) => [k, { value }])),
    seen: { value: seen.depthTexture }, toLight: { value: TO_LIGHT }, sunView,
  });
  const paint = (maps: Record<string, T.Texture>, kind: "CLOTH" | "SKIN" | "HAIR" | "METAL" | "PROP", more = {}) => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: uniforms(maps), defines: { [kind]: "", ...more }, vertexShader: VERTEX,
    fragmentShader: `${HEAD}${TAILOR}
      void main() {
        vec3 eye = normalize(-vP), m = texture2D(light, vUv).rgb, c = texture2D(map, vUv).rgb, tint = texture2D(shade, vUv).rgb;
        vec3 smoothN = normalize(vN), n = smoothN;
        #ifdef PROP
          float coat = 0.0;
        #else
          vec3 k = texture2D(lines, vUv).rgb;
          float coat = 1.0 - smoothstep(0.6, 0.85, k.r);                  // the dark cloth, apart from shirt and skin
        #endif
        #ifdef CLOTH
          n = pushed(n, folds(vO) * 0.009 * coat);
        #endif
        #if defined(CLOTH) || defined(HAIR)
          c += (c - texture2D(map, vUv, 3.0).rgb) * 0.7;                  // brings out strands and folds
        #endif
        float facing = dot(n, toLight), bias = 0.0022 + 0.004 * (1.0 - max(dot(smoothN, toLight), 0.0));
        float thrown = reach(bias), soft = open(0.05, bias + 0.005), rim = 1.0 - max(dot(smoothN, eye), 0.0);

        #if defined(CLOTH)
          float lit = smoothstep(mix(0.0, 0.24, coat), mix(0.06, 0.34, coat), facing) * smoothstep(0.1, 0.65, m.r);
          lit *= mix(mix(0.1, 0.35, coat), 1.0, thrown);
          lit = max(lit, coat * smoothstep(0.42, 0.52, dot(n, normalize(vec3(0.35, 0.5, 0.8)))) * smoothstep(0.02, 0.05, vO.x) * 0.75);   // his left side takes the light of the window
          vec3 dark = tint * mix(vec3(0.74, 0.72, 0.86), vec3(0.52, 0.6, 0.74), coat);
          c *= mix(dark, vec3(1.0), lit) * mix(0.72, 1.0, soft);
          c *= mix(vec3(0.8, 0.82, 0.86), vec3(1.0, 1.02, 0.94) * mix(0.82, 1.14, smoothstep(0.0, 0.7, facing)) * mix(0.74, 1.04, smoothstep(-0.42, 0.02, vP.y)), coat);
        #elif defined(FACE)
          float lit = smoothstep(0.0, 0.06, dot(n, normalize(vec3(0.04, 0.74, 0.67))) - 0.1) * mix(0.8, 1.0, thrown);
          c *= mix(tint * tint * vec3(0.74, 0.68, 0.7), vec3(1.0), lit) * mix(0.9, 1.0, soft);
          c = max(mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 1.22), 0.0) * vec3(1.12, 1.06, 0.95);
        #elif defined(SKIN)
          float lit = smoothstep(0.22, 0.3, facing) * mix(0.15, 1.0, thrown);
          c *= mix(tint * vec3(0.64, 0.6, 0.74), vec3(1.0), lit) * mix(0.8, 1.0, soft);
          c *= vec3(0.93, 0.91, 1.0);      // the hand is next to the contract's light
        #elif defined(HAIR)
          float lit = smoothstep(-0.05, 0.22, facing + (dot(c, vec3(1.0)) - dot(texture2D(map, vUv, 4.0).rgb, vec3(1.0))) * 1.5) * mix(0.45, 1.0, thrown);
          c *= mix(tint * vec3(0.55, 0.66, 0.78), vec3(1.0), lit) * mix(0.75, 1.0, soft) * vec3(0.8, 1.06, 1.02);
          float shine = max(dot(smoothN, normalize(vec3(-0.42, 0.3, 0.86))), 0.0);
          c += vec3(0.07, 0.17, 0.15) * pow(shine, 22.0) * (0.5 + m.g * 1.2) * (0.6 + 0.6 * noise(vec3(vUv * vec2(90.0, 12.0), 0.0)));        // the soft glow of the crown
        #elif defined(METAL)
          float shine = max(dot(n, normalize(toLight + eye)), 0.0);
          vec3 back = reflect(-eye, n);
          float lit = smoothstep(0.0, 0.08, facing) * thrown;
          c *= mix(tint * vec3(0.5, 0.56, 0.56), vec3(1.0), lit) * (0.62 + smoothstep(0.35, 0.8, back.y * 0.5 + 0.5) * 0.35);
          c += vec3(0.6, 0.66, 0.5) * (smoothstep(0.9, 0.94, shine) * 0.55 + smoothstep(0.55, 0.62, back.y) * (1.0 - smoothstep(0.72, 0.8, back.y)) * 0.18);
        #else
          float lit = smoothstep(0.0, 0.08, facing) * mix(0.2, 1.0, thrown);
          c *= mix(tint * vec3(0.66, 0.66, 0.78), vec3(1.0), lit) * mix(0.8, 1.0, soft);
          float cover = step(vUv.x, 0.718) * max(step(0.225, vUv.y), step(0.6, vUv.x));                        // the folder, grey at that hour
          c = mix(c, vec3(0.21, 0.26, 0.28) * (0.7 + c.r * 1.2), cover);
        #endif
        #ifndef PROP
          c *= mix(0.3, 1.0, smoothstep(0.15, 0.85, k.b));
        #endif
        c = filtered(c);

        // The reflections of that hour: the green moon on what looks up, cut out by the folds, and a thin line of cold light on the edges
        #ifdef CLOTH
          vec3 high = normalize(vec3(-0.18, 0.94, -0.2));
          float moon = dot(pushed(smoothN, folds(vO * vec3(0.45, 1.0, 1.0)) * 0.0065), high) + 0.16 * smoothstep(0.03, 0.07, vO.x);
          float flash = smoothstep(0.68, 0.75, moon) * smoothstep(0.1, 0.4, rim) * smoothstep(1.1, 1.2, vO.y) * mix(1.0, 0.45, smoothstep(0.44, 0.57, abs(vO.x)));
          c = mix(c, HIGH * vec3(1.0, 0.86, 0.95), flash * 0.8 * coat) + HIGH * smoothstep(0.35, 0.78, moon) * smoothstep(0.1, 0.45, rim) * mix(0.04, 0.1, coat);
          c += vec3(0.1, 0.26, 0.26) * smoothstep(0.74, 0.84, rim) * smoothstep(0.1, 0.5, -smoothN.y) * coat;
          c += RIM * smoothstep(0.7, 0.82, rim) * smoothstep(0.2, 0.6, smoothN.x) * 0.3 * coat;
        #endif
        #ifdef HAIR
          c += vec3(0.12, 0.34, 0.36) * smoothstep(0.76, 0.88, rim) * max(smoothstep(0.35, 0.75, smoothN.y), smoothstep(0.5, 0.85, smoothN.x) * 0.9);
        #endif
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const flat = (color: string, more: T.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ vertexShader: VERTEX, uniforms: { sunView }, fragmentShader: `void main() { gl_FragColor = ${color}; }`, ...more });
  const depth = flat("vec4(1.0)", { side: THREE.DoubleSide });
  const outline = flat("vec4(0.03, 0.045, 0.06, 1.0)");
  const shadow = flat("vec4(0.62, 0.6, 0.68, 1.0)", { transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, side: THREE.DoubleSide });
  const paints = {
    cloth: paint(body, "CLOTH"), metal: paint(body, "METAL"), skin: paint(body, "SKIN"), strap: paint(strap, "CLOTH"),
    face: paint(face, "SKIN", { FACE: "" }), hair: paint(hair, "HAIR"), prop: paint(quill, "PROP"),
    eyes: new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: uniforms({ map: eyes }), vertexShader: VERTEX, fragmentShader: `${HEAD} void main() { gl_FragColor = vec4(filtered(texture2D(map, vUv).rgb) * vec3(0.72, 0.78, 0.8), 1.0); }` }),
  };
  const noShadow: T.Mesh[] = [];            // outlines and painted shadows, which the light must not see
  him.scene.traverse(o => {
    const mesh = o as T.Mesh;
    if (!mesh.isMesh) return;
    const name = (mesh.material as T.Material).name;
    mesh.frustumCulled = false;
    mesh.material = name.includes("OlMk") ? outline : name.includes("MsTr") ? shadow
      : name.includes("E000") ? paints.eyes : name.includes("F000_00") ? paints.face : name.includes("HaMk") ? paints.hair
      : name.includes("C351") ? paints.strap : name.includes("MeMk") ? paints.metal : name.includes("SkMk") ? paints.skin : paints.cloth;
    if (mesh.material === outline || mesh.material === shadow) noShadow.push(mesh);
  });
  prop.scene.traverse(o => { const mesh = o as T.Mesh; if (mesh.isMesh) { mesh.frustumCulled = false; mesh.material = paints.prop; } });
  // The counter is already in the picture: here it only hides what is under it and takes the shadow
  counter.material = new THREE.ShaderMaterial({
    uniforms: uniforms({}), vertexShader: VERTEX,
    fragmentShader: `${HEAD} void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, (1.0 - open(0.02, 0.004)) * 0.5); }`,
  });
  counter.renderOrder = -1;

  // ── movement: both start each animation together ──
  const actors = [him, prop].map(({ scene: root, animations }) => {
    const mixer = new THREE.AnimationMixer(root);
    const actions = Object.fromEntries(animations.map(a => [a.name, mixer.clipAction(a)])) as Record<Clip, T.AnimationAction>;
    for (const c of ["Entra", "Firma"] as const) { actions[c].setLoop(THREE.LoopOnce, 1); actions[c].clampWhenFinished = true; }
    return { mixer, actions };
  });
  let now: Clip | undefined, left = 0;
  const play = (clip: Clip, blend = 0.2) => {
    for (const { actions } of actors) {
      const next = actions[clip].reset().setEffectiveWeight(1).play();
      if (now && now !== clip) next.crossFadeFrom(actions[now], blend, false);
    }
    now = clip;
    left = clip === "Entra" ? actors[0].actions.Entra.getClip().duration : Infinity;
  };
  const stop = () => { now = undefined; actors.forEach(a => a.mixer.stopAllAction()); };

  const aim = () => {
    const scale = Math.min(innerWidth / 1920, innerHeight / 1080), w = innerWidth / scale, h = innerHeight / scale;
    camera.setViewOffset(FRAME.w, FRAME.h, FRAME.x - (w - 1920) / 2, FRAME.y - (h - 1080) / 2, w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio * 1.5, 2));      // finer than the screen: the lines of the uniform are thin
    renderer.setSize(innerWidth, innerHeight, false);
  };

  const middle = new THREE.Vector3(-1.75, 1.3, 7.2);
  sun.position.copy(TO_LIGHT).transformDirection(camera.matrixWorld).multiplyScalar(2).add(middle);
  sun.lookAt(middle);
  sun.updateMatrixWorld();
  sunView.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  const draw = () => {
    noShadow.forEach(m => { m.visible = false; });
    counter.visible = false;
    scene.overrideMaterial = depth;
    renderer.setRenderTarget(seen);
    renderer.render(scene, sun);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    noShadow.forEach(m => { m.visible = true; });
    counter.visible = true;
    renderer.render(scene, camera);
  };

  let host: HTMLElement | undefined, last = 0;
  const frame = (time: number) => {
    const dt = Math.max(0, Math.min(0.1, (time - last) / 1000));
    last = Math.max(time, last);
    if ((left -= dt) <= 0) play("Espera");
    actors.forEach(a => a.mixer.update(dt));
    draw();
  };
  addEventListener("resize", () => host && aim());

  // Everything is drawn once now, so the first real frame does not stutter
  aim();
  play("Entra");
  actors.forEach(a => a.mixer.update(0));
  draw();

  return {
    show(to) {
      host = to;
      stop();
      play("Entra");
      aim();
      to.append(renderer.domElement);
      last = performance.now();
      renderer.setAnimationLoop(frame);
    },
    hide(from) {
      if (host !== from) return;
      host = undefined;
      renderer.setAnimationLoop(null);
      renderer.domElement.remove();
    },
    sign: () => play("Firma"),
  };
}
