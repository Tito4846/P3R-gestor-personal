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

/** Faint shapes of the place under the water. */
export function Room() {
  const dark = "rgba(6,40,160,0.22)", light = "rgba(120,205,255,0.16)";
  return (
    <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <g fill={dark}>
        <rect x="778" y="110" width="26" height="460" /><rect x="1112" y="70" width="24" height="640" />
        <rect x="1232" y="60" width="26" height="680" /><rect x="1286" y="80" width="54" height="1000" />
        <rect x="1448" y="30" width="52" height="1050" /><rect x="1768" y="280" width="18" height="300" />
        <path d="M700 572 Q1100 560 1320 632 T1920 618 V640 Q1600 676 1300 654 T700 596Z" />
        <path d="M1340 548 H1920 V566 H1340Z M1655 560 h14 v270 h-14Z M1520 640 h40 v66 h-40Z M1610 650 h44 v60 h-44Z M1780 650 h34 v62 h-34Z M1870 650 h50 v66 h-50Z" />
        <path d="M690 900 Q1200 860 1920 910 V1080 H690Z" opacity="0.5" />
      </g>
      <g fill={light}>
        <rect x="895" y="60" width="14" height="520" /><rect x="1136" y="80" width="5" height="600" />
        <rect x="1504" y="30" width="26" height="1010" /><rect x="1316" y="420" width="20" height="640" />
        <path d="M905 76 Q1150 44 1450 66 V72 Q1150 52 905 84Z M1520 262 L1920 186 V196 L1520 272Z M1520 238 L1920 206 V212 L1520 246Z" />
        <path d="M1000 100 h116 v112 q-60 18 -116 4Z" opacity="0.7" />
      </g>
      <g stroke={light} strokeWidth="3" fill="none">
        <path d="M700 650 Q1000 690 1290 690 M820 740 Q1050 700 1290 750 M1530 530 L1920 518 M1530 586 L1920 600 M760 960 Q1200 900 1290 905 M1530 880 Q1700 872 1920 884" />
      </g>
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
