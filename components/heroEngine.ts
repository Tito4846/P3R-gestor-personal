// The protagonist of the game's menus, in 3D (model built by scripts/personaje-p3r.mjs).
//
// Like in the game, his jacket and hair are not painted: they cut a hole in the screen's
// board, so the water behind shows through. That is why the board (white shapes, big grey
// title…) is drawn here, inside the 3D canvas, and not as HTML.

import type * as T from "three";
import { FPS } from "./p3r";

/** Draws the board, in 1920×1080 stage coordinates (it may go beyond them). */
export type DrawBoard = (ctx: CanvasRenderingContext2D) => void;

export interface HeroScene {
  intro?: string;            // animation played once…
  loop: string;              // …and the one that stays (names in public/p3r/personaje/animaciones.json)
  board?: DrawBoard;
  boardFrom?: [number, number];  // where the board slides in from, in stage pixels
  boardFrames?: number;
  shadow?: [number, number]; // grey copy on the board: offset in stage pixels
  dim?: number;              // instead of cutting the board, darken it by this much (Misión)
  bodyShadow?: boolean;      // false: only head and hands cast it
  gun?: boolean;
  card?: boolean;
  chair?: boolean;
  camera?: [number, number, number];  // DT_CampCameraTable, in cm (right, depth, up)
}

const BLEND = 0.12;          // seconds between two animations of the same screen
const FOV_X = 37.35;         // BP_Camp_Scene_Capture: FOVAngle
const ASSETS = "/p3r/personaje";

interface Engine {
  show: (host: HTMLElement, scene: HeroScene) => void;
  hide: (host: HTMLElement) => void;
}

let engine: Promise<Engine> | undefined;

/** Starts downloading the model; calling it early avoids the wait on the first screen. */
export const loadHero = () => (engine ??= build().catch(e => { engine = undefined; throw e; }));

const stage = () => {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  return { s, x: (innerWidth - 1920 * s) / 2, y: (innerHeight - 1080 * s) / 2 };
};

/** Paints the board on a window-sized canvas. */
export function paintBoard(canvas: HTMLCanvasElement, draw?: DrawBoard) {
  const ratio = Math.min(devicePixelRatio, 1.5);
  canvas.width = Math.max(1, Math.round(innerWidth * ratio));
  canvas.height = Math.max(1, Math.round(innerHeight * ratio));
  const ctx = canvas.getContext("2d")!;
  const { s, x, y } = stage();
  ctx.setTransform(s * ratio, 0, 0, s * ratio, x * ratio, y * ratio);
  draw?.(ctx);
}

async function build(): Promise<Engine> {
  const [THREE, { GLTFLoader }] = await Promise.all([
    import("three"),
    import("three/examples/jsm/loaders/GLTFLoader.js"),
  ]);
  THREE.ColorManagement.enabled = false;   // flat colours, straight from the game

  const textures = new THREE.TextureLoader();
  const load = async (name: string) => {
    const t = await textures.loadAsync(`${ASSETS}/${name}.png`);
    t.flipY = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const [body, face, eyes, card, gltf] = await Promise.all([
    load("cuerpo"), load("cara"), load("ojos"), load("carta"),
    new GLTFLoader().loadAsync(`${ASSETS}/protagonista.glb`),
  ]);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    (Math.atan((Math.tan((FOV_X * Math.PI) / 360) * 1080) / 1920) * 360) / Math.PI, 16 / 9, 0.05, 30,
  );
  scene.add(gltf.scene);

  // ── materials ──
  const boardCanvas = document.createElement("canvas");
  const boardTexture = new THREE.CanvasTexture(boardCanvas);
  boardTexture.premultiplyAlpha = true;
  boardTexture.generateMipmaps = false;
  boardTexture.minFilter = THREE.LinearFilter;

  const u = {
    board: { value: boardTexture as T.Texture },
    size: { value: new THREE.Vector2(1, 1) },
    slide: { value: new THREE.Vector2() },     // board offset, in fractions of the window
    keep: { value: 0 },                        // 0 = hole, 1 = darkened board
    dim: { value: 1 },
    shadow: { value: new THREE.Vector2() },
    line: { value: new THREE.Vector2() },      // contour width
  };

  const VERTEX = `
    #include <common>
    #include <skinning_pars_vertex>
    uniform vec2 shadow, line;
    varying vec3 vN; varying vec2 vUv;
    void main() {
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
      vN = transformedNormal; vUv = uv;
      #ifdef LINE
        vec2 n = -normalize(transformedNormal.xy + 1e-5);   // three flips it on back sides
        gl_Position.xy += n * line * gl_Position.w;
      #endif
      #ifdef SHADOW
        gl_Position.xy += shadow * gl_Position.w;
      #endif
    }`;

  // Everything is marked transparent (even when opaque) so that renderOrder alone decides:
  // board, shadow, lines, figure.

  // Two flat tones, with the colours of the game's materials
  const paint = (light: string, shade: string, map?: T.Texture) => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending,
    uniforms: {
      light: { value: new THREE.Color(light) }, shade: { value: new THREE.Color(shade) },
      map: { value: map ?? null }, shadow: u.shadow,
    },
    defines: map ? { MAP: "" } : {},
    vertexShader: VERTEX,
    fragmentShader: `
      uniform vec3 light, shade; uniform sampler2D map;
      varying vec3 vN; varying vec2 vUv;
      void main() {
        float d = dot(normalize(vN), normalize(vec3(-0.5, 0.45, 0.75)));
        vec3 c = mix(shade, light, smoothstep(0.0, 0.03, d + 0.05));
        #ifdef MAP
          c *= texture2D(map, vUv).rgb;
        #endif
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

  const hole = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending,
    uniforms: { board: u.board, size: u.size, slide: u.slide, keep: u.keep, dim: u.dim, shadow: u.shadow },
    vertexShader: VERTEX,
    fragmentShader: `
      uniform sampler2D board; uniform vec2 size, slide; uniform float keep, dim;
      void main() {
        vec4 b = texture2D(board, gl_FragCoord.xy / size - slide);
        gl_FragColor = vec4(b.rgb * dim, b.a) * keep;
      }`,
  });

  const shadowMaterial = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
    defines: { SHADOW: "" },
    uniforms: { shadow: u.shadow },
    vertexShader: VERTEX,
    fragmentShader: "void main() { gl_FragColor = vec4(0.64, 0.66, 0.73, 1.0); }",
    // Keeps the darker of both: shows on the white board, not on its title nor on the water
    blending: THREE.CustomBlending, blendEquation: THREE.MinEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });

  // Thin contour around the white parts: the back of the mesh, slightly inflated
  const contour = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, blending: THREE.NoBlending,
    defines: { LINE: "" }, uniforms: { shadow: u.shadow, line: u.line },
    vertexShader: VERTEX,
    fragmentShader: "void main() { gl_FragColor = vec4(0.16, 0.3, 0.62, 1.0); }",
  });

  const skin = { C002: paint("#ffffff", "#9bf6ff", body), F000: paint("#ffffff", "#9bf6ff", face), E000: paint("#ffffff", "#ffffff", eyes) };
  const tips = paint("#00e7f8", "#00c8ee");
  const gunMetal = paint("#46518a", "#343d70");
  const cardPaint = paint("#9aa6ff", "#9aa6ff", card);

  const bodies: T.Object3D[] = [], chairs: T.Object3D[] = [], guns: T.Object3D[] = [], cards: T.Object3D[] = [];
  const meshes: T.Mesh[] = [];
  gltf.scene.traverse(o => { if ((o as T.Mesh).isMesh) meshes.push(o as T.Mesh); });

  for (const mesh of meshes) {
    const name = (mesh.material as T.Material).name;
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    let casts = true;

    if (name === "Carta") { mesh.material = cardPaint; cards.push(mesh); }
    else if (name.includes("OlOp")) { mesh.visible = false; continue; }          // outline shell, unused
    else if (name.includes("CaEy")) mesh.material = skin.E000;
    else if (name.includes("H000") && name.includes("CaBa")) mesh.material = tips;
    else if (name.includes("CaBa")) mesh.material = name.includes("F000") ? skin.F000 : skin.C002;
    else if (/C002_03/.test(name)) { mesh.material = gunMetal; guns.push(mesh); }
    else if (/C002_0[2456]/.test(name)) { mesh.material = hole; chairs.push(mesh); }
    else if (/C002_01/.test(name)) mesh.material = skin.C002;
    else mesh.material = hole;

    if (name === "Carta") casts = false;
    if (!casts || !(mesh as T.SkinnedMesh).isSkinnedMesh) continue;
    const source = mesh as T.SkinnedMesh;
    const twin = (material: T.Material, label: string, order: number) => {
      const copy = new THREE.SkinnedMesh(source.geometry, material);
      copy.bind(source.skeleton, source.bindMatrix);
      copy.frustumCulled = false;
      copy.renderOrder = order;
      copy.name = label;
      source.parent!.add(copy);
      return copy;
    };
    if (mesh.material === skin.C002 || mesh.material === skin.F000) twin(contour, "contour", 2);
    const copy = twin(shadowMaterial, "shadow", 1);
    if (/C002_00_CaRt/.test(name)) bodies.push(copy);
    if (guns.includes(mesh)) guns.push(copy);
    if (chairs.includes(mesh)) chairs.push(copy);
  }
  const shadows: T.Object3D[] = [];
  gltf.scene.traverse(o => { if (o.name === "shadow") shadows.push(o); });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true,
    uniforms: { board: u.board, slide: u.slide },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      uniform sampler2D board; uniform vec2 slide; varying vec2 vUv;
      void main() {
        vec2 p = vUv - slide;
        gl_FragColor = texture2D(board, clamp(p, 0.0, 1.0));
      }`,
  }));
  quad.frustumCulled = false;
  quad.renderOrder = 0;
  scene.add(quad);

  // ── playing ──
  const mixer = new THREE.AnimationMixer(gltf.scene);
  let action: T.AnimationAction | undefined;
  // The new animation always starts before the old one goes: stopping first would show
  // the model's base pose for a frame
  const play = (name: string, once: boolean, blend = 0) => {
    const clip = gltf.animations.find(a => a.name === name);
    if (!clip) return;
    const before = action;
    action = mixer.clipAction(clip).reset();
    action.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    action.clampWhenFinished = once;
    action.setEffectiveWeight(1).play();
    if (!before || before === action) return;
    if (blend) before.crossFadeTo(action, blend, false);
    else before.stop();
  };

  let current: HeroScene | undefined, host: HTMLElement | undefined, sliding = 0, slideTime = 0, ended = false;
  mixer.addEventListener("finished", e => { if (e.action === action) ended = true; });

  let laidOut = "";
  const layout = () => {
    const { s, x, y } = stage();
    const size = `${innerWidth} ${innerHeight} ${devicePixelRatio}`, resized = size !== laidOut;
    laidOut = size;
    if (resized) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.setSize(innerWidth, innerHeight, false);
    }
    renderer.getDrawingBufferSize(u.size.value);
    u.line.value.set((1.6 * s * 2) / innerWidth, (1.6 * s * 2) / innerHeight);
    // The game's 16:9 picture sits on the stage; the rest of the window sees further
    camera.setViewOffset(1920 * s, 1080 * s, -x, -y, innerWidth, innerHeight);
    paintBoard(boardCanvas, current?.board);
    if (resized) boardTexture.dispose();   // a texture cannot change its size
    boardTexture.needsUpdate = true;
    const [dx, dy] = current?.shadow ?? [0, 0];
    u.shadow.value.set((dx * s * 2) / innerWidth, (-dy * s * 2) / innerHeight);
  };
  addEventListener("resize", () => host && layout());

  let last = 0;
  const frame = (now: number) => {
    // `now` may be a bit older than the moment the scene was shown
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = Math.max(now, last);
    mixer.update(dt);
    if (ended && current) {          // outside update(), where switching is safe
      ended = false;
      play(current.loop, false, BLEND);
      mixer.update(0);
    }
    if (sliding > 0) {
      slideTime = Math.min(sliding, slideTime + dt);
      const rest = (1 - slideTime / sliding) ** 2;      // CurveUp2
      const { s } = stage();
      const [fx, fy] = current?.boardFrom ?? [0, 0];
      u.slide.value.set((fx * s * rest) / innerWidth, (-fy * s * rest) / innerHeight);
      if (slideTime >= sliding) sliding = 0;
    }
    renderer.render(scene, camera);
  };

  // Draws everything once now, so the first real frame does not stutter
  layout();
  mixer.update(0);
  renderer.render(scene, camera);

  return {
    show(target, next) {
      const same = host === target;
      const before = current;
      host = target;
      current = next;
      const [cx, cy, cz] = next.camera ?? [0, 0, 0];
      camera.position.set(cx / 100, cz / 100, cy / 100);
      u.keep.value = next.dim === undefined ? 0 : 1;
      u.dim.value = next.dim ?? 1;
      for (const o of shadows) o.visible = !!next.shadow;
      for (const o of bodies) o.visible = !!next.shadow && next.bodyShadow !== false;
      for (const o of guns) o.visible = !!next.gun && (o.name !== "shadow" || !!next.shadow);
      for (const o of chairs) o.visible = !!next.chair && (o.name !== "shadow" || !!next.shadow);
      for (const o of cards) o.visible = !!next.card;
      if (!same || before?.loop !== next.loop || before?.intro !== next.intro) {
        ended = false;
        play(next.intro ?? next.loop, !!next.intro, same ? BLEND : 0);
        mixer.update(0);
      }
      if (!same) {
        slideTime = 0;
        sliding = next.boardFrom ? (next.boardFrames ?? 14) / FPS : 0;
        u.slide.value.set(0, 0);
        target.append(renderer.domElement);
        last = performance.now();
        renderer.setAnimationLoop(frame);
      }
      layout();
    },
    hide(target) {
      if (host !== target) return;     // another screen already took it
      host = current = undefined;
      renderer.setAnimationLoop(null);
      renderer.domElement.remove();
    },
  };
}
