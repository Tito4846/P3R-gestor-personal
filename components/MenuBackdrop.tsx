"use client";

// Everything behind the main menu: water, protagonist and the splash that opens it.

import { useEffect, useRef, useState } from "react";
import Hero from "./Hero";
import type { HeroScene } from "./heroEngine";
import { Shards } from "./camp";
import { FPS, WaterLight } from "./p3r";
import { MENU_FONT, useStageScale } from "./shared";

const SCENE: HeroScene = {
  intro: "CampTopStart", loop: "CampTopLoop",
  board: ctx => {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(-900, -400); ctx.lineTo(990, -400); ctx.lineTo(880, 0);
    ctx.quadraticCurveTo(690, 420, 690, 620);
    ctx.lineTo(140, 1080); ctx.lineTo(60, 1600); ctx.lineTo(-900, 1600);
    ctx.fill();

    // 01 MAIN, read downwards along the left edge
    ctx.save();
    ctx.translate(-8, 232);
    ctx.rotate(Math.PI / 2);
    ctx.font = `italic 900 372px ${MENU_FONT}`;
    ctx.letterSpacing = "-17px";
    ctx.fillStyle = "#747474";
    ctx.textAlign = "right";
    ctx.fillText("01", 6, 0);
    ctx.fillStyle = "#000";
    ctx.textAlign = "left";
    ctx.fillText("MAIN", 0, 0);
    ctx.restore();
  },
};

const WATER = "linear-gradient(#1beffe, #3ae4fe 9%, #34b4ff 18%, #2f98f2 28%, #2478dc 37%, #1160d8 46%, #0d4dcb 56%, #0b40c9 65%, #0d38c2 74%, #0526ac 84%, #0012ab)";

// ── SPLASH ────────────────────────────────────────────────────────────────────

// Suiteki: 10 drawings in 20 frames. Meanwhile the white opens from above, and from
// the sixth drawing on it is gone (shapes traced from the game, as fractions of the screen)
const HOLES: [number, number][][] = [
  [],
  [[.23, -.1], [.84, -.1], [.79, .2], [.71, .4], [.68, .65], [.6, .95], [.54, .98], [.46, .88], [.4, .6], [.33, .4], [.27, .15]],
  [[.04, -.1], [1.02, -.1], [.95, .15], [.82, .35], [.74, .62], [.67, 1.1], [.4, 1.1], [.36, .66], [.22, .48], [.1, .42], [.08, .15]],
  [[-.1, -.1], [1.1, -.1], [.99, .25], [.86, .45], [.7, .78], [.6, 1.1], [.29, 1.1], [.27, .72], [.16, .46], [0, .42], [-.1, .3]],
  [[-.1, -.1], [1.1, -.1], [1.1, .6], [.93, .78], [.86, 1.1], [.26, 1.1], [.2, .76], [.1, .5], [-.1, .4]],
];
const STEP = 2 / FPS;

let drawings: Promise<ImageBitmap[]> | undefined;
// Bitmaps, already decoded: an <img> may be decoded again in the middle of the splash
export const loadSplash = () => (drawings ??= Promise.all(
  Array.from({ length: 10 }, async (_, i) => createImageBitmap(await (await fetch(`/p3r/menu/agua-${i}.webp`)).blob())),
).catch(() => []));

function Splash({ go, onEnd }: { go: boolean; onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const end = useRef(onEnd);

  useEffect(() => {
    const el = canvas.current!, ctx = el.getContext("2d")!;
    const w = el.width = innerWidth, h = el.height = innerHeight;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    if (!go) return;

    let raf = 0, start = 0, drawn = -1, alive = true;
    loadSplash().then(images => {
      const tick = (now: number) => {
        if (!alive) return;
        start ||= now;
        const i = Math.floor((now - start) / 1000 / STEP);
        if (i >= images.length) { end.current(); return; }
        if (i !== drawn) {
          drawn = i;
          ctx.clearRect(0, 0, w, h);
          const hole = HOLES[i];
          if (hole) {
            ctx.fillStyle = "#fff";
            ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = "destination-out";
            ctx.beginPath();
            // Rounded corners: curves between the middles of the sides
            hole.forEach(([x, y], k) => {
              const [nx, ny] = hole[(k + 1) % hole.length];
              const mx = ((x + nx) / 2) * w, my = ((y + ny) / 2) * h;
              if (k) ctx.quadraticCurveTo(x * w, y * h, mx, my); else ctx.moveTo(mx, my);
            });
            if (hole.length) {
              const [x, y] = hole[0], [nx, ny] = hole[1];
              ctx.quadraticCurveTo(x * w, y * h, ((x + nx) / 2) * w, ((y + ny) / 2) * h);
            }
            ctx.fill();
            ctx.globalCompositeOperation = "source-over";
          }
          ctx.drawImage(images[i], 0, 0, w, h);
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [go]);

  return <canvas ref={canvas} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}

// ── ROOM ──────────────────────────────────────────────────────────────────────

// [x, width] of the pillars, the far ones first
const FAR_PILLARS = [[778, 22], [1004, 16], [1236, 24], [1662, 18], [1846, 20]], PILLARS = [[896, 40], [1112, 46], [1292, 58], [1452, 64], [1756, 50]];

/** Faint shapes of the place under the water: pillars that get lost in the light above and in the dark below. */
export function Room() {
  return (
    <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <defs>
        {[["dark", "#0628a0", 0.24], ["far", "#0628a0", 0.13], ["lit", "#78cdff", 0.2]].map(([id, color, top]) => (
          <linearGradient key={id} id={`room-${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1080">
            <stop offset="0" stopColor={color as string} stopOpacity="0" /><stop offset="0.2" stopColor={color as string} stopOpacity={top} />
            <stop offset="0.62" stopColor={color as string} stopOpacity={top} /><stop offset="0.94" stopColor={color as string} stopOpacity="0" />
          </linearGradient>
        ))}
        <linearGradient id="room-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#03108a" stopOpacity="0" /><stop offset="1" stopColor="#03108a" stopOpacity="0.45" /></linearGradient>
      </defs>
      {FAR_PILLARS.map(([x, w]) => <rect key={x} x={x} width={w} height="1080" fill="url(#room-far)" />)}
      {PILLARS.map(([x, w]) => (
        <g key={x}><rect x={x} width={w} height="1080" fill="url(#room-dark)" /><rect x={x + w} width={w * 0.22} height="1080" fill="url(#room-lit)" /></g>
      ))}
      <path d="M-200 720 Q960 600 2120 720 V1300 H-200Z" fill="url(#room-floor)" />
    </svg>
  );
}

// ── BACKDROP ──────────────────────────────────────────────────────────────────

export default function MenuBackdrop({ onOpen }: { onOpen: () => void }) {
  const scale = useStageScale();
  const [ready, setReady] = useState(false);   // the protagonist starts falling
  const [splash, setSplash] = useState(true);

  return (
    <div className="absolute inset-0 overflow-clip" style={{ background: WATER }}>
      <Room />
      <WaterLight src="/p3r/pantallas/comun/agua.bin" style={{ inset: 0 }} />
      <Hero scene={SCENE} onReady={() => { setReady(true); onOpen(); }} />
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${scale})`, pointerEvents: "none" }}>
        <Shards />
      </div>
      {splash && <Splash go={ready} onEnd={() => setSplash(false)} />}
    </div>
  );
}
