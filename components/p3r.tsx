"use client";

// Animation data and sprites taken from the game's own files (see scripts/importar-p3r.mjs).

import { useEffect, useRef } from "react";
import { settings } from "./almacen";
import type { WaterMessage } from "./water.worker";

/** The game stores every duration in frames. */
export const FPS = 30;
export const F = 1 / FPS;

/** The game's "CurveUp2" / "CurveUp3": ease-out, quadratic and cubic. */
export const CURVE_UP2 = [0.5, 1, 0.89, 1] as const;
export const CURVE_UP3 = [0.33, 1, 0.68, 1] as const;

/** Framer transition from a game (frames, delay in frames) pair. */
export const frames = (n: number, delay = 0, ease: readonly [number, number, number, number] = CURVE_UP2) =>
  ({ type: "tween" as const, duration: n * F, delay: delay * F, ease: [...ease] as [number, number, number, number] });

// ── CALENDAR SPRITES ──────────────────────────────────────────────────────────

type Rect = [x: number, y: number, w: number, h: number];

export const CAL = {
  month: (m: number): Rect => [602 + ((m - 1) % 6) * 227, m <= 6 ? 201 : 373, 226, 171],
  day:   (d: number): Rect => [1023 + ((d - 1) % 10) * 101, 1 + Math.floor((d - 1) / 10) * 50, 100, 49],
  week:  (w: number): Rect => [1124 + w * 131, 151, 130, 45],
  title:    [602, 545, 560, 84]   as Rect,
  today:    [605, 1, 118, 25]     as Rect,
  triangle: [605, 51, 186, 137]   as Rect,
  sun:      [905, 51, 58, 59]     as Rect,
  moon:     [964, 51, 58, 59]     as Rect,
  disc:     [1458, 720, 114, 109] as Rect,
  ring:     [1573, 720, 114, 109] as Rect,
};

/** One piece of the calendar sheet, painted in any colour. */
export function Sprite({ rect: [x, y, w, h], color, scale = 1, style }: {
  rect: Rect; color: string; scale?: number; style?: React.CSSProperties;
}) {
  const mask = `url(/p3r/calendario.png) ${-x * scale}px ${-y * scale}px / ${2048 * scale}px ${1024 * scale}px no-repeat`;
  return <div style={{ width: w * scale, height: h * scale, background: color, mask, WebkitMask: mask, ...style }} />;
}

// ── MAIL PORTRAITS ────────────────────────────────────────────────────────────

/** 0-22 characters, 23-37 shops and others; same order in both sizes. */
export const portraitThumb = (i: number, scale: number): React.CSSProperties => ({
  width: 231 * scale, height: 131 * scale,
  background: `url(/p3r/retratos.png) ${-(1 + (i % 8) * 232) * scale}px ${-(345 + Math.floor(i / 8) * 132) * scale}px / ${2048 * scale}px auto no-repeat`,
});
export const portraitLarge = (i: number) => `/p3r/retratos/${i}.png`;

// ── WATER LIGHT ───────────────────────────────────────────────────────────────

let worker: Worker | undefined, views = 0;
const tell = (message: WaterMessage, transfer: Transferable[] = []) => {
  worker ??= new Worker(new URL("./water.worker.ts", import.meta.url), { type: "module" });
  worker.postMessage(message, transfer);
};
const full = (src: string) => new URL(src, location.href).href;

/** Downloads the water of these screens, so they open with it already moving. */
export const loadWater = (sources: string[]) => sources.forEach(src => tell({ type: "load", src: full(src) }));

/** The hand-drawn light ripples behind each screen: the game's own 30-image loops. */
export function WaterLight({ src, style }: { src: string; style?: React.CSSProperties }) {
  const host = useRef<HTMLDivElement>(null);
  const { water } = settings.use().data;

  useEffect(() => {
    if (!water) return;
    // A canvas can be handed to the worker only once, so each run makes its own
    const canvas = document.createElement("canvas");
    canvas.width = 1920;
    canvas.height = 1080;
    canvas.style.cssText = "display:block;width:100%;height:100%;object-fit:cover";
    host.current!.append(canvas);
    const id = ++views;
    const off = canvas.transferControlToOffscreen();
    tell({ type: "start", id, src: full(src), canvas: off }, [off]);
    return () => { tell({ type: "stop", id }); canvas.remove(); };
  }, [src, water]);

  return <div ref={host} style={{ position: "absolute", pointerEvents: "none", ...style }} />;
}
