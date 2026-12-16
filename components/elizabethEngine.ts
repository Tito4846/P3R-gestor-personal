// Elizabeth in 3D with the Compendium (model built by scripts/elizabeth-p3r.mjs).
// Her two loops and their cameras are the game's: A_SC0202_UIA0016/0017 and
// A_CombineCapCam_UIA0016. Blinking, lips and smile are added on top of them.

import type * as T from "three";

/** Waiting with the book, reading it, or taking a card out of it. */
export type Pose = "Espera" | "Lee" | "Carta";
export interface Mood { pose: Pose; happy: boolean; line: string; look: number }   // look: -1 (up) to 1 (down)

// The part of the 1920×1080 stage that is drawn; it goes beyond its edges for other window shapes
export const VIEW = { x: -500, y: 120, w: 1500, h: 1360 };

// The game's camera for her (A_CombineCapCam_UIA0016_Book), in cm and degrees
const CAMERA = { at: [-104.774, 143.101, 146.882], pitch: 1.212, yaw: -34.798, fov: 16.812, zoom: 0.84 };

// Where that picture goes on the stage (in pixels, it depends on how she stands) and where the animation starts
const POSES: Record<Pose, { clip: string; from: number; move: [number, number] }> = {
  Espera: { clip: "Espera", from: 0, move: [250, 195] },
  Lee:    { clip: "Lee", from: 0, move: [380, 10] },
  Carta:  { clip: "Lee", from: 6.2, move: [380, 10] },
};
const BLEND = 0.45;                        // seconds between two poses

interface Engine {
  show: (host: HTMLElement, mood: Mood) => void;
  hide: (host: HTMLElement) => void;
}

let engine: Promise<Engine> | undefined;
export const loadElizabeth = () => (engine ??= build().catch(e => { engine = undefined; throw e; }));

async function build(): Promise<Engine> {
  const [THREE, { GLTFLoader }] = await Promise.all([import("three"), import("three/examples/jsm/loaders/GLTFLoader.js")]);
  THREE.ColorManagement.enabled = false;

  const DIR = "/p3r/velvet/elizabeth";
  const textures = new THREE.TextureLoader();
  const load = async (name: string) => {
    const t = await textures.loadAsync(`${DIR}/${name}.webp`);
    t.flipY = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  // Colour, colour in the shade, drawn lines and light mask (r: where light may fall, g: painted glints, b: shine)
  const set = async (name: string) => {
    const [map, shade, lines, light] = await Promise.all([load(name), load(`${name}-sombra`), load(`${name}-lineas`), load(`${name}-luz`)]);
    return { map, shade, lines, light };
  };
  const [body, book, face, hair, card, eyes, gltf] = await Promise.all([
    set("cuerpo"), set("libro"), set("cara"), set("pelo"), load("carta"), load("ojos"),
    new GLTFLoader().loadAsync(`${DIR}/elizabeth.glb`),
  ]);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const scene = new THREE.Scene();
  scene.add(gltf.scene);
  const camera = new THREE.PerspectiveCamera(20, 16 / 9, 0.05, 30);

  // ── light: what it sees is drawn first, so hat, hair, chin and arms cast their shadow ──
  const TO_LIGHT = new THREE.Vector3(0.42, 0.72, 0.62).normalize();      // seen from the camera
  const sun = new THREE.OrthographicCamera(-0.62, 0.62, 0.62, -0.62, 0.1, 4);
  const seen = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048) });
  const sunView = { value: new THREE.Matrix4() };

  // ── materials: the game's two tones, with its masks ──
  const VERTEX = `
    #include <common>
    #include <skinning_pars_vertex>
    uniform mat4 sunView;
    varying vec3 vN, vP, vL; varying vec2 vUv;
    void main() {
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
    varying vec3 vN, vP, vL; varying vec2 vUv;
    // The game's colour: greyer whites, deeper blues
    vec3 grade(vec3 c) {
      vec3 grey = vec3(dot(c, vec3(0.3, 0.59, 0.11)));
      #if defined(SKIN)
        return max(mix(grey, c, 1.12), 0.0) * vec3(1.0, 0.96, 0.98);
      #elif defined(HAIR)
        return max(mix(grey, c, 1.35), 0.0) * vec3(0.86, 0.87, 0.97);
      #else
        return max(mix(grey, c, 1.35), 0.0) * vec3(0.9, 0.92, 1.14);
      #endif
    }`;
  const uniforms = (maps: Record<string, T.Texture>) => ({
    ...Object.fromEntries(Object.entries(maps).map(([k, value]) => [k, { value }])),
    seen: { value: seen.depthTexture }, toLight: { value: TO_LIGHT }, sunView,
  });
  const paint = (maps: Record<string, T.Texture>, kind: "CLOTH" | "SKIN" | "HAIR") => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: uniforms(maps), defines: { [kind]: "" }, vertexShader: VERTEX,
    fragmentShader: `${HEAD}
      // How much light arrives, looking around the point: small radius for the shadow's edge, big one for the soft shade near it
      float open(float radius, float bias) {
        float sum = 0.0, turn = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) * 0.5;
        for (int i = 0; i < 16; i++) {
          float a = float(i) * 2.39996 + turn, d = sqrt((float(i) + 0.5) / 16.0) * radius;
          sum += step(vL.z - bias, texture2D(seen, vL.xy + vec2(cos(a), sin(a)) * d).r);
        }
        return sum / 16.0;
      }
      void main() {
        vec3 n = normalize(vN), eye = normalize(-vP), m = texture2D(light, vUv).rgb;
        vec3 c = texture2D(map, vUv).rgb;
        #ifndef SKIN
          c += (c - texture2D(map, vUv, 3.5).rgb) * 1.1;                  // brings out strands and folds
        #endif
        float facing = dot(n, toLight), bias = 0.0022 + 0.004 * (1.0 - max(facing, 0.0));
        #ifdef SKIN
          float lit = smoothstep(-0.12, 0.16, facing) * smoothstep(0.1, 0.65, m.r);
          float reach = open(0.005, bias);
        #else
          float lit = smoothstep(0.0, 0.12, facing);
          float reach = open(0.0035, bias);
        #endif
        lit *= smoothstep(0.15, 0.85, reach);
        float soft = open(0.045, bias + 0.006);                           // contact shade

        vec3 tint = texture2D(shade, vUv).rgb;
        #if defined(SKIN)
          vec3 dark = tint * tint * vec3(0.78, 0.67, 0.75);
        #elif defined(HAIR)
          vec3 dark = tint * tint * vec3(0.6, 0.6, 0.72);
        #else
          vec3 dark = tint * vec3(0.56, 0.57, 0.74);
        #endif
        vec3 tone = mix(dark, vec3(1.0), lit);
        #ifdef SKIN
          tone += vec3(0.07, 0.0, 0.0) * lit * (1.0 - lit) * 4.0;      // warm edge of the shadow
        #endif
        tone *= mix(0.82, 1.0, soft) * mix(0.8, 1.06, smoothstep(-0.5, 0.9, facing));
        c = grade(c * tone);

        // Shine
        vec3 halfway = normalize(toLight + eye);
        float shine = max(dot(n, halfway), 0.0);
        #if defined(HAIR)
          c += vec3(0.8, 0.84, 0.95) * m.g * (0.25 + 0.6 * lit);
          c += vec3(0.16, 0.17, 0.21) * smoothstep(0.35, 0.65, m.b) * smoothstep(0.3, 0.9, facing) * lit;
        #elif defined(SKIN)
          c += vec3(0.16, 0.13, 0.1) * m.b * pow(shine, 14.0) * lit + vec3(0.5) * m.g;
        #else
          c += (c * 0.9 + 0.05) * pow(shine, 9.0) * lit * (0.35 + m.b);    // satin
          c += vec3(0.5, 0.45, 0.35) * m.g * (0.3 + 0.7 * lit);
        #endif

        c *= mix(0.22, 1.0, smoothstep(0.15, 0.85, texture2D(lines, vUv).b));

        // The room's light on her edges: blue on the dark side, white on the lit one
        float rim = 1.0 - max(dot(n, eye), 0.0);
        c += vec3(0.05, 0.3, 0.8) * smoothstep(0.58, 0.82, rim) * smoothstep(0.0, 0.5, -n.x) * 0.75;
        c += vec3(0.5, 0.55, 0.65) * smoothstep(0.72, 0.8, rim) * smoothstep(0.25, 0.7, n.x + n.y * 0.5) * lit * 0.45;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const plain = (map: T.Texture) => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: uniforms({ map }), vertexShader: VERTEX,
    fragmentShader: `${HEAD} void main() { gl_FragColor = vec4(grade(texture2D(map, vUv).rgb) * 1.08, 1.0); }`,
  });
  const depth = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERTEX, uniforms: { sunView }, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }" });
  const outline = new THREE.ShaderMaterial({ side: THREE.FrontSide, vertexShader: VERTEX, uniforms: { sunView }, fragmentShader: "void main() { gl_FragColor = vec4(0.02, 0.02, 0.13, 1.0); }" });
  const shadow = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, side: THREE.DoubleSide,
    vertexShader: VERTEX, uniforms: { sunView }, fragmentShader: "void main() { gl_FragColor = vec4(0.72, 0.62, 0.74, 1.0); }",
  });
  const paints = { body: paint(body, "CLOTH"), skin: paint(body, "SKIN"), book: paint(book, "CLOTH"), face: paint(face, "SKIN"), hair: paint(hair, "HAIR"), hat: paint(hair, "CLOTH"), card: plain(card), eyes: plain(eyes) };
  const noShadow: T.Mesh[] = [];            // outlines and painted shadows, which the light must not see

  gltf.scene.traverse(o => {
    const mesh = o as T.Mesh;
    if (!mesh.isMesh) return;
    const name = (mesh.material as T.Material).name;
    mesh.frustumCulled = false;
    mesh.material = name.includes("OlMk") ? outline : name.includes("MsTr") ? shadow
      : name.includes("E000") ? paints.eyes : name.includes("F000") ? paints.face : name.includes("HaMk") ? paints.hair : name.includes("H000") ? paints.hat
      : name.includes("C006_01") ? paints.book : name.includes("C006_02") ? paints.card : name.includes("SkMk") ? paints.skin : paints.body;
    if (mesh.material === outline || mesh.material === shadow) noShadow.push(mesh);
  });

  // ── movement ──
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const clip = (name: string) => gltf.animations.find(a => a.name === name)!;
  const poses = Object.fromEntries(Object.entries(POSES).map(([pose, { clip: name }]) => [pose, mixer.clipAction(clip(name).clone())])) as Record<Pose, T.AnimationAction>;
  const gesture = (name: string, rest: string) => {
    const action = mixer.clipAction(THREE.AnimationUtils.makeClipAdditive(clip(name).clone(), 0, clip(rest)));
    action.blendMode = THREE.AdditiveAnimationBlendMode;
    action.setEffectiveWeight(0).play();
    return action;
  };
  const blink = gesture("Parpadeo", "Base"), smile = gesture("Sonrisa", "Base");
  const lips = [gesture("A", "Reposo"), gesture("E", "Reposo"), gesture("O", "Reposo")];
  const head = gltf.scene.getObjectByName("Jnt_C_Head_00")!;
  const turn = new THREE.Quaternion(), UP_AXIS = new THREE.Vector3(0, 0, 1);

  let host: HTMLElement | undefined, mood: Mood | undefined;
  let time = 0, talkUntil = 0, nextBlink = 2, smiling = 0, look = 0;

  const place = { x: 0, y: 0 };
  const aim = () => camera.setViewOffset(
    1920 * CAMERA.zoom, 1080 * CAMERA.zoom,
    VIEW.x - place.x - 960 * (1 - CAMERA.zoom), VIEW.y - place.y - 540 * (1 - CAMERA.zoom), VIEW.w, VIEW.h,
  );
  {
    const { at, pitch, yaw, fov } = CAMERA, rad = Math.PI / 180, flat = Math.cos(pitch * rad);
    camera.fov = fov;
    camera.position.set(at[0] / 100, at[2] / 100, at[1] / 100);
    camera.lookAt(camera.position.x + Math.cos(yaw * rad) * flat, camera.position.y + Math.sin(pitch * rad), camera.position.z + Math.sin(yaw * rad) * flat);
  }

  const middle = new THREE.Vector3();
  const draw = () => {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    head.getWorldPosition(middle).y -= 0.16;
    sun.position.copy(TO_LIGHT).transformDirection(camera.matrixWorld).multiplyScalar(2).add(middle);
    sun.lookAt(middle);
    sun.updateMatrixWorld();
    sunView.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
    noShadow.forEach(m => { m.visible = false; });
    scene.overrideMaterial = depth;
    renderer.setRenderTarget(seen);
    renderer.render(scene, sun);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    noShadow.forEach(m => { m.visible = true; });
    renderer.render(scene, camera);
  };

  const measure = () => {
    if (!host) return;
    const box = host.getBoundingClientRect();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(Math.max(1, Math.round(box.width)), Math.max(1, Math.round(box.height)), false);
  };
  addEventListener("resize", () => requestAnimationFrame(measure));

  const pulse = (t: number, length: number) => (t < 0 || t > length ? 0 : Math.sin((t / length) * Math.PI));
  let last = 0;
  const frame = (now: number) => {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = Math.max(now, last);
    time += dt;
    const near = 1 - Math.exp(-dt * 10);
    smiling += ((mood?.happy ? 1 : 0) - smiling) * near;
    look += ((mood?.look ?? 0) - look) * (1 - Math.exp(-dt * 5));
    const [goX, goY] = POSES[mood?.pose ?? "Espera"].move, glide = 1 - Math.exp(-dt * 7);
    place.x += (goX - place.x) * glide;
    place.y += (goY - place.y) * glide;
    aim();
    if (time > nextBlink + 0.16) nextBlink = time + 1.6 + Math.random() * 3.4;
    blink.setEffectiveWeight(Math.min(1, pulse(time - nextBlink, 0.16) * 1.4) * (1 - smiling * 0.8));
    smile.setEffectiveWeight(smiling);
    const talking = time < talkUntil ? 1 : 0;
    lips.forEach((l, i) => l.setEffectiveWeight(talking * Math.max(0, Math.sin(time * 17 + i * 2.1)) * 0.8));
    mixer.update(dt);
    head.quaternion.multiply(turn.setFromAxisAngle(UP_AXIS, look * 0.06));   // follows the list with her head
    draw();
  };

  // Everything is drawn once now, so the first real frame does not stutter
  poses.Espera.play();
  [place.x, place.y] = POSES.Espera.move;
  aim();
  mixer.update(0);
  draw();

  return {
    show(target, next) {
      const before = mood, fresh = host !== target;
      host = target;
      mood = next;
      if (fresh) {
        mixer.stopAllAction();
        for (const action of [blink, smile, ...lips]) action.play();
        poses[next.pose].reset().setEffectiveWeight(1).play();
        [place.x, place.y] = POSES[next.pose].move;
      } else if (before && before.pose !== next.pose) {
        const action = poses[next.pose].reset().setEffectiveWeight(1);
        action.time = POSES[next.pose].from;
        action.play().crossFadeFrom(poses[before.pose], BLEND, false);
      }
      if (fresh || before?.line !== next.line) talkUntil = time + Math.min(1.6, 0.35 + next.line.length * 0.04);
      if (fresh) {
        target.append(renderer.domElement);
        measure();
        last = performance.now();
        renderer.setAnimationLoop(frame);
      }
    },
    hide(target) {
      if (host !== target) return;
      host = mood = undefined;
      renderer.setAnimationLoop(null);
      renderer.domElement.remove();
    },
  };
}
