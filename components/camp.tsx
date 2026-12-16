"use client";

// Pieces shared by the screens copied from the game's menus
// (Proyectos, Redes, Sobre mí, Currículum, GitHub).

import { motion } from "framer-motion";
import { settings } from "./almacen";
import Hero from "./Hero";
import type { DrawBoard, HeroScene } from "./heroEngine";
import { CURVE_UP3, F, WaterLight, frames } from "./p3r";
import { FONT, GEO, useStageScale } from "./shared";

export const SKIP  = "Skip, 'Barlow Semi Condensed', sans-serif";   // the game's text font
export const AMRYS = "Amrys, 'Barlow Semi Condensed', sans-serif";  // its italics for headings
export const CYAN  = "#72ffff";

// DT_CampParamCommon / DT_CampParamCommu / DT_CampParamSkill
export const CURSOR_MOVE = frames(3);
export const LIST_IN     = (i: number) => frames(10, 4 + i);
export const DETAIL_IN   = frames(6, 0, CURVE_UP3);

// ── SCREEN ────────────────────────────────────────────────────────────────────

/** Water, protagonist and a 1920×1080 stage that scales with the window. */
export function Camp({ water, colors, hero, shards = true, children }: {
  water: string;                      // folder in public/p3r/pantallas
  colors: [string, string, string];   // water, from top to bottom
  hero: HeroScene;
  shards?: boolean;
  children: React.ReactNode;
}) {
  const scale = useStageScale();
  return (
    <div className="absolute inset-0 overflow-clip" style={{ background: `linear-gradient(${colors[0]}, ${colors[1]} 32%, ${colors[2]})` }}>
      <WaterLight src={`/p3r/pantallas/${water}/agua.bin`} style={{ inset: 0 }} />
      <Hero scene={hero} />
      <div style={{
        position: "absolute", left: "50%", top: "50%", width: 1920, height: 1080,
        transform: `translate(-50%, -50%) scale(${scale})`,
      }}>
        {shards && <Shards />}
        {children}
      </div>
    </div>
  );
}

/** Background used by most screens. */
export const WATER: [string, string, string] = ["#35d8fb", "#1287e8", "#0215ac"];

// ── BOARD DRAWING ─────────────────────────────────────────────────────────────

export const poly = (ctx: CanvasRenderingContext2D, color: string, points: [number, number][]) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
};

/** Huge heading, like the game's MISIÓN or HABILIDAD, stretched to the given width. */
export const heading = (
  ctx: CanvasRenderingContext2D, text: string,
  { x, y, size, width, angle = 0, color }: { x: number; y: number; size: number; width: number; angle?: number; color: string },
) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.font = `italic 900 ${size}px ${GEO}`;
  ctx.letterSpacing = `${-size * 0.07}px`;
  ctx.fillStyle = color;
  ctx.scale(width / ctx.measureText(text).width, 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
};

export type { DrawBoard };

// ── SHARDS ────────────────────────────────────────────────────────────────────

const SHAPES = [
  "polygon(12% 0, 100% 38%, 62% 100%, 0 70%)",
  "polygon(0 22%, 58% 0, 100% 100%)",
  "polygon(30% 0, 100% 12%, 78% 84%, 0 100%)",
  "polygon(0 0, 100% 46%, 22% 100%)",
];
const TINTS = ["rgba(255,60,160,0.5)", "rgba(0,150,255,0.5)", "rgba(90,230,255,0.45)", "rgba(255,120,80,0.35)", "rgba(20,40,255,0.55)"];
const roll = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

const SHARDS = Array.from({ length: 16 }, (_, i) => ({
  left: roll(i, 1) * 1900,
  size: 26 + roll(i, 2) * 52,
  time: (150 + roll(i, 3) * 50) * F * 2.2,   // CommuCardFrameMin / Max, slowed down
  delay: -roll(i, 4) * 15,
  drift: (roll(i, 5) - 0.5) * 320,
  turn: 360 * (roll(i, 6) > 0.5 ? 1 : -1),
}));

const SHARD_CSS = `@keyframes p3r-shard {
  from { transform: translate3d(0, -120px, 0) rotate3d(1, 0.6, 0.4, 0deg); }
  to   { transform: translate3d(var(--drift), 1260px, 0) rotate3d(1, 0.6, 0.4, var(--turn)); }
}`;

/** The coloured glass splinters that keep sinking through the menus. */
export function Shards({ tint }: { tint?: string }) {
  const { shards } = settings.use().data;
  if (!shards) return null;
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <style>{SHARD_CSS}</style>
      {SHARDS.map((s, i) => (
        <div key={i} style={{
          position: "absolute", top: 0, left: s.left, width: s.size, height: s.size,
          clipPath: SHAPES[i % SHAPES.length], background: tint ?? TINTS[i % TINTS.length],
          animation: `p3r-shard ${s.time}s linear ${s.delay}s infinite`,
          ["--drift" as string]: `${s.drift}px`, ["--turn" as string]: `${s.turn}deg`,
        }} />
      ))}
    </div>
  );
}

// ── PIECES OF THE GAME'S SHEETS ───────────────────────────────────────────────

/** One piece of public/p3r/pantallas (see catalogo.html), in any colour. `id`: "mision/0913". */
export function Piece({ id, w, h, scale = 1, color, style }: {
  id: string; w: number; h: number; scale?: number; color: string; style?: React.CSSProperties;
}) {
  const mask = `url(/p3r/pantallas/${id}.png) 0 0 / 100% 100% no-repeat`;
  return <div style={{ width: w * scale, height: h * scale, background: color, mask, WebkitMask: mask, flexShrink: 0, ...style }} />;
}

/** A number written with the game's digits, or a dash while it is still empty. */
export function Digits({ value, first, folder, w, h, gap, color, scale = 1 }: {
  value: string | number; first: number; folder: string; w: number; h: number; gap: number; color: string; scale?: number;
}) {
  const text = String(value);
  if (!/^\d+$/.test(text)) return <span style={{ fontFamily: AMRYS, fontStyle: "italic", fontSize: h * scale, lineHeight: `${h * scale}px`, color, whiteSpace: "nowrap" }}>{text}</span>;
  return (
    <div style={{ display: "flex" }}>
      {[...text].map((d, i) => (
        <Piece key={i} id={`${folder}/${String(first + Number(d)).padStart(4, "0")}`} w={w} h={h} scale={scale} color={color} style={{ marginLeft: i ? gap * scale : 0 }} />
      ))}
    </div>
  );
}

// ── TEXT ──────────────────────────────────────────────────────────────────────

/** The game squeezes its text font to about 85 % of its width. */
export const SQUEEZE = 0.85;

export function Txt({ size, color, align = "left", style, children }: {
  size: number; color: string; align?: "left" | "center" | "right"; style?: React.CSSProperties; children: React.ReactNode;
}) {
  return (
    <span style={{
      display: "inline-block", verticalAlign: "middle", whiteSpace: "nowrap", fontFamily: SKIP, fontSize: size, lineHeight: 1.15, color,
      transform: `scaleX(${SQUEEZE})`, transformOrigin: `${align} center`, ...style,
    }}>{children}</span>
  );
}

/** Paragraph with the same font; `width` is what it takes on screen. */
export function Par({ size, color, width, style, children }: {
  size: number; color: string; width: number; style?: React.CSSProperties; children: React.ReactNode;
}) {
  return (
    <div style={{
      width: width / SQUEEZE, fontFamily: SKIP, fontSize: size, lineHeight: 1.2, color, whiteSpace: "pre-line", overflowWrap: "break-word",
      transform: `scaleX(${SQUEEZE})`, transformOrigin: "left top", marginRight: width - width / SQUEEZE, ...style,
    }}>{children}</div>
  );
}

// ── CONTROLS ──────────────────────────────────────────────────────────────────

const KEYCAP: React.CSSProperties = {
  fontFamily: FONT, fontWeight: 800, color: "#fff", background: "#12154f", border: "3px solid #fff",
  boxShadow: "0 0 0 3px #12154f", display: "flex", alignItems: "center", justifyContent: "center",
};

/** White question over a thin line, bottom right, with the key help under it. */
export function Guide({ text, keys }: { text: string; keys: [key: string, label: string, action?: () => void][] }) {
  const outline = { WebkitTextStroke: "7px #3b3f5c", paintOrder: "stroke fill" } as const;
  return (
    <motion.div
      initial={{ x: 120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={frames(8, 8)}
      style={{ position: "absolute", right: 0, bottom: 0, pointerEvents: "none", display: "flex", flexDirection: "column", alignItems: "flex-end" }}
    >
      <div style={{ paddingRight: 52, fontFamily: FONT, fontStyle: "italic", fontWeight: 600, fontSize: 42, lineHeight: "44px", color: "#fff", ...outline }}>{text}</div>
      <div style={{ display: "flex", alignItems: "center", alignSelf: "stretch", minWidth: 250, height: 24 }}>
        <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 18, color: "#fff", paddingRight: 4, ...outline, WebkitTextStrokeWidth: 4 }}>Guía</span>
        <div style={{ flex: 1, height: 3, background: "#fff", boxShadow: "0 0 0 1.5px rgba(59,63,92,0.75)" }} />
      </div>
      <div style={{ display: "flex", gap: 22, padding: "10px 52px 24px 0" }}>
        {keys.map(([key, label, action]) => (
          <div key={key} onClick={action} style={{ display: "flex", alignItems: "center", gap: 10, cursor: action ? "pointer" : undefined, pointerEvents: action ? "all" : "none" }}>
            <span style={{ ...KEYCAP, minWidth: 34, height: 32, padding: "0 6px", borderRadius: 4, fontSize: 22 }}>{key}</span>
            <span style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 36, lineHeight: "40px", color: "#fff", ...outline, WebkitTextStroke: "6px #1b1f55" }}>{label}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

/** Q / E with the red arrow that keeps swaying (TabLoop: 22 frames). */
export function TabKey({ k, side, x, y, onClick }: { k: string; side: "left" | "right"; x: number; y: number; onClick: () => void }) {
  const left = side === "left";
  return (
    <motion.div
      onClick={onClick} whileTap={{ scale: 0.9, transition: frames(3) }}
      style={{ position: "absolute", left: x, top: y, display: "flex", flexDirection: left ? "row" : "row-reverse", alignItems: "center", gap: 34, cursor: "pointer" }}
    >
      <motion.svg width="62" height="66" viewBox="0 0 62 66" animate={{ x: left ? [0, -10, 0] : [0, 10, 0] }} transition={{ duration: 22 * F, repeat: Infinity, ease: "easeInOut" }} style={{ scaleX: left ? 1 : -1 }}>
        <polygon points="0,33 46,0 40,66" fill="#ff3346" />
        <polyline points="56,6 18,34 46,60" fill="none" stroke="#000" strokeWidth="12" />
        <polyline points="56,6 18,34 46,60" fill="none" stroke="#fff" strokeWidth="6" />
      </motion.svg>
      <span style={{ ...KEYCAP, width: 72, height: 72, borderRadius: 8, fontSize: 60, background: "#3a3d46", boxShadow: "0 0 0 3px #000", borderWidth: 4 }}>{k}</span>
    </motion.div>
  );
}

/** White bar behind the chosen row, with its red edge arriving a little later. */
export function Cursor({ x, y, w, h, red, dx, dy, radius = 8 }: {
  x: number; y: number; w: number; h: number; red: string; dx: number; dy: number; radius?: number | string;
}) {
  const box: React.CSSProperties = { position: "absolute", left: x, top: 0, width: w, height: h, borderRadius: radius };
  return (
    <>
      <motion.div initial={{ y, opacity: 0 }} animate={{ y, opacity: 1 }} transition={{ y: frames(6), opacity: frames(4, 8) }} style={box}>
        <div style={{ position: "absolute", inset: 0, transform: `translate(${dx}px, ${dy}px)`, background: red, borderRadius: radius }} />
      </motion.div>
      <motion.div initial={{ y, scaleX: 0 }} animate={{ y, scaleX: 1 }} transition={{ y: CURSOR_MOVE, scaleX: frames(6, 5) }} style={{ ...box, background: "#fff", transformOrigin: "left" }} />
    </>
  );
}
