"use client";

// The way into the Velvet Room, like in the game: the camera flies between white doors that
// throw blue light on the floor, the world leans over, and at the end Elizabeth shows a last
// door that swallows the screen. The pieces and the lean are from the game's UI/Wipe/VelvetRoom.
// Any key or click hurries it.

import { useEffect, useEffectEvent, useRef } from "react";
import { settings } from "./almacen";

export const ENTRY_IMAGES = ["reja", "niebla", "vineta", "silueta"];

// ── WHAT HAPPENS WHEN (ms) ────────────────────────────────────────────────────

const FADE = 220, FLY = 1650, HALL = 850, ENTER = 700, REVEAL = 650;
const TOTAL = FLY + HALL + ENTER;

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => n * n * (3 - 2 * n);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

// ── THE PLACE ─────────────────────────────────────────────────────────────────
// A door is 1 tall. x goes right, y up, z away; the floor is y = 0.

type Point = [x: number, y: number, z: number];
const NEAR = 0.06;
const PAIRS = Array.from({ length: 7 }, (_, i) => 2.5 + i * 4.9);
const LAST = 41, STOP = LAST - 3;             // the door at the end, and where the camera waits
const HALF = 0.285;                           // of its width
const DUST = Array.from({ length: 70 }, (_, i) => { const r = (n: number) => (Math.sin((i + 1) * n) * 43758.5453) % 1; return [r(12.9) * 4, Math.abs(r(78.2)) * 2.2, Math.abs(r(37.7)) * 9, 0.4 + Math.abs(r(5.1))]; });

/** Where the camera is at that moment. */
const camera = (t: number) => {
  const fly = clamp(t / FLY), hall = clamp((t - FLY) / HALL), enter = clamp((t - FLY - HALL) / ENTER);
  const go = 0.7 * smooth(fly) + 0.3 * (1 - (1 - fly) ** 2);
  const gap = LAST - STOP - 0.4 * hall;
  return {
    hall: smooth(clamp((t - FLY * 0.62) / (FLY * 0.38))), enter,
    z: enter ? LAST - gap * (0.1 / gap) ** (enter ** 1.7) : mix(0, STOP, go) + 0.4 * hall,
    y: mix(0.4, 0.5, smooth(fly)),
    x: Math.sin(fly * Math.PI * 2) * 0.16,
    roll: (enter ? mix(-13, 0, smooth(enter)) : fly < 1 ? mix(9, -12, smooth(fly)) : -12 - hall) * Math.PI / 180,
  };
};

// ── DRAWING ───────────────────────────────────────────────────────────────────

const tinted = (img: HTMLImageElement, color: string) => {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
};
type Art = Record<"grille" | "fog" | "edges" | "lady", CanvasImageSource | undefined>;

function draw(g: CanvasRenderingContext2D, W: number, H: number, t: number, art: Art) {
  const cam = camera(t);
  const flat = ([x, y, z]: Point): [number, number] => [(H * (x - cam.x)) / z, (H * (cam.y - y)) / z];
  /** Fills a flat shape, cutting what is behind the camera. */
  const shape = (points: Point[], fill: string | CanvasGradient) => {
    const here = points.map(([x, y, z]): Point => [x, y, z - cam.z]), cut: Point[] = [];
    here.forEach((a, i) => {
      const b = here[(i + 1) % here.length];
      if (a[2] >= NEAR) cut.push(a);
      if ((a[2] >= NEAR) !== (b[2] >= NEAR)) { const k = (NEAR - a[2]) / (b[2] - a[2]); cut.push([mix(a[0], b[0], k), mix(a[1], b[1], k), NEAR]); }
    });
    if (cut.length < 3) return;
    g.beginPath();
    cut.forEach(p => g.lineTo(...flat(p)));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  /** Light on the floor, from the foot of a door (a-b) towards da and db. */
  const beam = (a: Point, b: Point, da: [number, number], db: [number, number], long: number, power: number, color = "10,92,240") => {
    const mid: Point = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2 - cam.z], z = Math.max(0.25, mid[2] + (da[1] + db[1]) * 1.6);
    if (mid[2] < -long) return;
    const from = flat([mid[0], 0, Math.max(0.25, mid[2])]), to = flat([mid[0] + (da[0] + db[0]) * 1.6, 0, z]);
    const light = g.createLinearGradient(...from, ...to);
    light.addColorStop(0, `rgba(${color},${power})`);
    light.addColorStop(0.25, `rgba(${color},${power * 0.82})`);
    light.addColorStop(1, `rgba(${color},${power * 0.55})`);
    shape([a, b, [b[0] + db[0] * long, 0, b[2] + db[1] * long], [a[0] + da[0] * long, 0, a[2] + da[1] * long]], light);
  };
  const halo = (x: number, y: number, z: number, size: number, power: number) => {
    const far = z - cam.z;
    if (far < 0.3 || power <= 0) return;
    const [cx, cy] = flat([x, y, far]), r = (H * size) / far;
    const light = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    light.addColorStop(0, `rgba(60,130,255,${power})`);
    light.addColorStop(1, "rgba(20,60,255,0)");
    g.fillStyle = light;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
  };

  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "#05031a";
  g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2);
  g.rotate(cam.roll);
  const R = Math.hypot(W, H);

  // Back wall and floor; the horizon is y = 0
  const wall = g.createLinearGradient(0, -H * 0.75, 0, 0);
  wall.addColorStop(0, "#04031c"); wall.addColorStop(1, "#0a0c4a");
  g.fillStyle = wall;
  g.fillRect(-R, -R, R * 2, R);
  const floor = g.createLinearGradient(0, 0, 0, H * 0.6);
  floor.addColorStop(0, "#090730"); floor.addColorStop(1, "#07041c");
  g.fillStyle = floor;
  g.fillRect(-R, 0, R * 2, R);

  g.globalCompositeOperation = "lighter";
  const near = 1 + cam.enter ** 2 * 1.5 + clamp((t - FLY) / HALL) * 0.06;
  if (art.grille && cam.hall) {
    const h = H * 0.86 * near * mix(0.72, 1, cam.hall), w = (h * 2046) / 896;
    g.globalAlpha = cam.hall * 0.3;
    g.drawImage(art.grille, -w * 0.44 - cam.x * H * 0.1, -h, w, h);
  }
  if (art.fog) {
    const s = H * 1.3 * near;
    g.globalAlpha = 0.14 + cam.hall * 0.06;
    g.drawImage(art.fog, H * 0.1 - t * 0.03, -s * 0.8, s, s);
    g.drawImage(art.fog, -H * 1.25 + t * 0.04, -s * 0.55, s, s);
  }
  // The line where they meet
  g.globalAlpha = 0.35 + cam.hall * 0.5;
  g.fillStyle = "#2a3cff";
  g.fillRect(-R, -H * 0.0012, R * 2, H * 0.0026);
  g.globalAlpha *= 0.3;
  g.fillRect(-R, -H * 0.005, R * 2, H * 0.01);
  g.globalAlpha = 1;

  // All the light first, so it adds up where it crosses
  for (const z of PAIRS) {
    const power = clamp(1.15 - (z - cam.z) / 34) * 0.95;
    for (const s of [-1, 1]) beam([s * 1.45, 0, z], [s * 1.1, 0, z + 0.45], [-s * 0.42, -0.91], [-s * 0.985, -0.17], 16, power);
  }
  beam([-HALF, 0, LAST], [HALF, 0, LAST], [0.01, -1], [0.02, -1], 14, 0.25 + cam.hall * 0.72, "20,122,255");

  // Dust in the light
  g.fillStyle = "#7db4ff";
  for (const [x, y, z, size] of DUST) {
    const far = (((z - cam.z * 0.9) % 9) + 9) % 9 + 0.25, [px, py] = flat([x + cam.x, y + Math.sin(t / 700 + z) * 0.05, far]);
    g.globalAlpha = clamp(far) * clamp((9 - far) / 4) * 0.5;
    const d = Math.min(5, (H * 0.0035 * size) / far);
    g.fillRect(px, py, d, d * (1 + (1 - cam.hall) * 2));
  }
  g.globalAlpha = 1;

  // The doors, from far to near
  for (const z of [...PAIRS].reverse()) for (const s of [-1, 1]) {
    const far = z - cam.z, seen = clamp(1.25 - far / 34);
    if (far < -0.5) continue;
    halo(s * 1.28, 0.5, z + 0.2, 1.15, 0.3 * seen);
    const door = (by: number): Point[] => [[s * 1.45, 0, z + by], [s * 1.45, 1, z + by], [s * 1.1, 1, z + 0.45 + by], [s * 1.1, 0, z + 0.45 + by]];
    // A trail when they go by
    if (far < 6 && !cam.hall) [0.35, 0.18].forEach(by => shape(door(by), "rgba(40,110,255,0.35)"));
    g.globalCompositeOperation = "source-over";
    shape(door(0), `rgba(${Math.round(mix(90, 255, seen))},${Math.round(mix(130, 255, seen))},255,${seen})`);
    g.globalCompositeOperation = "lighter";
  }

  // The last one
  halo(0, 0.5, LAST, 1.5, 0.25 + cam.hall * 0.15);
  g.globalCompositeOperation = "source-over";
  const pale = Math.round(mix(224, 255, cam.enter));
  shape([[-HALF, 0, LAST], [-HALF, 1, LAST], [HALF, 1, LAST], [HALF, 0, LAST]], `rgb(${pale},${pale},255)`);

  if (art.lady && cam.hall) {
    const far = LAST - cam.z, h = (H * 0.76) / far, w = (h * 372) / 960, [x, y] = flat([-0.5, 0, far]);
    if (h < H * 12) {
      g.globalAlpha = cam.hall;
      g.drawImage(art.lady, x - w * 0.55, y - h, w, h);
      // On the floor, faint
      g.globalAlpha = cam.hall * 0.13;
      g.scale(1, -1);
      g.drawImage(art.lady, x - w * 0.55, -y - h * 0.98, w, h);
      g.scale(1, -1);
    }
  }

  g.setTransform(1, 0, 0, 1, 0, 0);
  if (art.edges) { g.globalAlpha = 1 - smooth(cam.enter); g.drawImage(art.edges, 0, 0, W, H); }
  const white = clamp((cam.enter - 0.8) / 0.2);
  if (white) { g.globalAlpha = white; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); }
}

// ── ON SCREEN ─────────────────────────────────────────────────────────────────

export default function VelvetEntry({ onCovered, onEnd }: { onCovered: () => Promise<void>; onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), flash = useRef<HTMLDivElement>(null);
  const covered = useEffectEvent(onCovered);
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    const el = canvas.current!, light = flash.current!, g = el.getContext("2d", { alpha: false })!;
    const size = Math.min(1, 1920 / innerWidth);
    el.width = Math.round(innerWidth * size); el.height = Math.round(innerHeight * size);

    const art: Art = { grille: undefined, fog: undefined, edges: undefined, lady: undefined };
    const bring = (name: string, put: (img: HTMLImageElement) => void) => { const img = new Image(); img.src = `/p3r/velvet/${name}.webp`; img.decode().then(() => put(img), () => {}); };
    bring("reja",    img => { art.grille = tinted(img, "#1b38d8"); });
    bring("niebla",  img => { art.fog = tinted(img, "#1230c8"); });
    bring("vineta",  img => { art.edges = img; });
    bring("silueta", img => { art.lady = img; });

    let alive = true, speed = settings.get().fast ? 2 : 1, t = 0, last = 0, frame = 0;
    let leaving: Animation | undefined;
    const hurry = (e: Event) => { if ((e as KeyboardEvent).repeat) return; speed = 5; if (leaving) leaving.playbackRate = speed; };
    addEventListener("keydown", hurry);
    addEventListener("pointerdown", hurry);

    const open = async () => {
      light.style.opacity = "1";
      await covered();
      if (!alive) return;
      el.style.display = "none";
      leaving = light.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.6)" }], { duration: REVEAL, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "both" });
      leaving.playbackRate = speed;
      await leaving.finished;
      if (alive) end();
    };
    const step = (now: number) => {
      // A slow frame doesn't make it jump
      if (last) t += Math.min(50, now - last) * speed;
      last = now;
      draw(g, el.width, el.height, Math.min(t, TOTAL), art);
      el.style.opacity = String(clamp(t / FADE));
      if (t < TOTAL) frame = requestAnimationFrame(step);
      else open().catch(() => {});   // cancelled
    };
    frame = requestAnimationFrame(step);

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      leaving?.cancel();
      removeEventListener("keydown", hurry);
      removeEventListener("pointerdown", hurry);
    };
  }, []);

  return (
    <div aria-hidden className="absolute inset-0 z-[999] overflow-hidden">
      <canvas ref={canvas} data-part="entry" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0 }} />
      {/* What is on the other side of the door */}
      <div ref={flash} style={{ position: "absolute", inset: 0, opacity: 0, background: "radial-gradient(circle, #fff 45%, #d6ecff 75%, #8cc4ff)" }} />
    </div>
  );
}
