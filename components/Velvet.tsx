"use client";

// The Velvet Room behind BIBLIOTECA: glass shards, water light and Elizabeth.
// Pieces cut by scripts/velvet-p3r.mjs (UI/Facility/Combine, Bustup/SC0202 and Wipe/VelvetRoom).

import { useEffect, useRef, useState } from "react";
import { animate, motion } from "framer-motion";
import { settings } from "./almacen";
import { ENTRY_IMAGES } from "./VelvetEntry";
import { VIEW, loadElizabeth, type Mood } from "./elizabethEngine";
import { CURVE_UP3, frames } from "./p3r";
import { FONT } from "./shared";

export const TEAL = "#00ffe6", VIOLET = "#4a1fc4";

const file = (name: string) => `/p3r/velvet/${name}`;

/** Downloads the big images, so the room opens complete. */
export const loadVelvet = () => { ["agua", ...ENTRY_IMAGES].forEach(n => { new Image().src = file(`${n}.webp`); }); };

/** A white piece painted in any colour. */
export function Tinted({ name, w, h, color, style }: { name: string; w: number; h: number; color: string; style?: React.CSSProperties }) {
  const mask = `url(${file(`${name}.png`)}) 0 0 / 100% 100% no-repeat`;
  return <div style={{ width: w, height: h, background: color, mask, WebkitMask: mask, flexShrink: 0, ...style }} />;
}

/** A number in the italics of the list ("n") or in the thick ones of the percentage ("g"). */
export function Numerals({ value, set, scale, color }: { value: number; set: "n" | "g"; scale: number; color: string }) {
  const [w, h, gap] = set === "n" ? [48, 56, -22] : [100, 122, -31];
  return (
    <div style={{ display: "flex" }}>
      {[...String(value)].map((d, i) => <Tinted key={i} name={set + d} w={w * scale} h={h * scale} color={color} style={{ marginLeft: i ? gap * scale : 0 }} />)}
    </div>
  );
}

/** A number that counts up to its value. */
export function useCount(value: number) {
  const now = useRef(0);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const run = animate(now.current, value, { duration: 0.8, delay: 0.25, ease: CURVE_UP3, onUpdate: v => { now.current = v; setShown(Math.round(v)); } });
    return () => run.stop();
  }, [value]);
  return shown;
}

/** Light that crosses a piece from time to time. */
export function Sweep({ seconds, width = 90, opacity = 0.75 }: { seconds: number; width?: number; opacity?: number }) {
  return <div aria-hidden style={{ position: "absolute", top: 0, bottom: 0, left: 0, width, opacity, background: "linear-gradient(90deg, transparent, #fff, transparent)", animation: `velvet-sweep ${seconds}s linear infinite` }} />;
}

/** "Compendio Invocar", with a glint. */
export function Title() {
  const mask = `url(${file("titulo.png")}) 0 0 / 100% 100% no-repeat`;
  return (
    <motion.div initial={{ x: 500, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={frames(8, 6)} style={{ position: "absolute", left: 1285, top: 8, width: 630, height: 282, pointerEvents: "none" }}>
      <img src={file("titulo.png")} alt="Compendio" width={630} height={282} />
      <div style={{ position: "absolute", inset: 0, mask, WebkitMask: mask, overflow: "hidden" }}><Sweep seconds={6} width={130} opacity={0.9} /></div>
    </motion.div>
  );
}

// ── SUMMON ────────────────────────────────────────────────────────────────────

const GLASS = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2, far = 260 + ((i * 97) % 340);
  return { x: Math.cos(angle) * far, y: Math.sin(angle) * far * 0.8, turn: ((i * 131) % 540) - 270, size: 22 + ((i * 29) % 46), shape: ["0 0, 100% 35%, 35% 100%", "50% 0, 100% 100%, 0 65%", "0 30%, 100% 0, 60% 100%"][i % 3] };
});
const CARD = { w: 190, h: 266, x: 560, y: 560 };
const SPIN = 1.25;             // seconds until the card breaks

/** The card Elizabeth takes out of the book: it rises, spins, shows its name and breaks into glass. */
export function Summon({ arcana, title, onDone }: { arcana: string; title: string; onDone: () => void }) {
  const side: React.CSSProperties = { position: "absolute", inset: 0, backfaceVisibility: "hidden", borderRadius: 10, overflow: "hidden", boxShadow: "0 0 0 3px #bfe8ff, 0 0 46px #2f8dff" };
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 30 }}>
      <motion.div initial={{ opacity: 0, scale: 0.2, rotate: 0 }} animate={{ opacity: [0, 0.9, 0.9, 0], scale: [0.2, 1.1, 1.25, 2.6], rotate: 70 }} transition={{ duration: SPIN + 0.3, times: [0, 0.35, 0.8, 1] }}
        style={{ position: "absolute", left: CARD.x - 330, top: CARD.y - 330, width: 660, height: 660, background: `url(${file("brillo.png")}) center / contain no-repeat` }} />
      <motion.div
        initial={{ x: -190, y: 330, scale: 0.35, opacity: 0 }} animate={{ x: 0, y: 0, scale: [0.35, 1.25, 1.25, 1.5], opacity: [0, 1, 1, 0] }}
        transition={{ x: frames(16, 0, CURVE_UP3), y: frames(16, 0, CURVE_UP3), scale: { duration: SPIN + 0.12, times: [0, 0.4, 0.9, 1] }, opacity: { duration: SPIN + 0.12, times: [0, 0.12, 0.9, 1] } }}
        style={{ position: "absolute", left: CARD.x - CARD.w / 2, top: CARD.y - CARD.h / 2, width: CARD.w, height: CARD.h, perspective: 900 }}
      >
        <motion.div initial={{ rotateY: 0, rotateZ: -16 }} animate={{ rotateY: 900, rotateZ: -5 }} transition={{ duration: SPIN * 0.72, ease: CURVE_UP3 }} style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d" }}>
          <div style={{ ...side, background: `url(${file("carta-dorso.png")}) center / 100% 100%` }} />
          <div style={{ ...side, transform: "rotateY(180deg)", background: "linear-gradient(160deg, #0b1a9c, #2f7dff 55%, #06083c)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "16px 10px", color: "#fff", textAlign: "center" }}>
            <span style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 30, color: TEAL }}>{arcana}</span>
            <img src={file("brillo.png")} alt="" width={92} height={92} />
            <span style={{ fontFamily: "'Instrument Serif', serif", fontSize: title.length > 26 ? 21 : 27, lineHeight: 1.1, maxHeight: 92, overflow: "hidden" }}>{title}</span>
          </div>
        </motion.div>
      </motion.div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.55, 0] }} transition={{ duration: SPIN + 0.5, times: [0, 0.66, 0.72, 1] }} onAnimationComplete={onDone} style={{ position: "absolute", inset: -900, background: "radial-gradient(circle at 46% 49%, #fff, #39b6ff 22%, transparent 46%)" }} />
      {GLASS.map((g, i) => (
        <motion.div key={i} initial={{ x: 0, y: 0, rotate: 0, opacity: 0, scale: 0.4 }} animate={{ x: g.x, y: g.y, rotate: g.turn, opacity: [0, 1, 1, 0], scale: 1 }}
          transition={{ ...frames(16, 0, CURVE_UP3), delay: SPIN - 0.05 }}
          style={{ position: "absolute", left: CARD.x - g.size / 2, top: CARD.y - g.size / 2, width: g.size, height: g.size, background: [TEAL, "#fff", "#3f7bff", "#a874ff"][i % 4], clipPath: `polygon(${g.shape})` }} />
      ))}
    </div>
  );
}

// ── BACKGROUND ────────────────────────────────────────────────────────────────

type Shard = { points: string; fill: string; lace?: number; from: [number, number] };

const SHARDS: Shard[] = [
  { points: "-900,-500 340,-500 365,180 440,346 -900,700", fill: "url(#v-blue)", lace: 0.16, from: [-300, -100] },
  { points: "365,178 330,-300 700,-500 745,82 394,216", fill: "#1226ff", lace: 0.2, from: [0, -300] },
  { points: "820,235 1178,100 1243,286 840,286", fill: "#0a6f9e", lace: 0.35, from: [0, -200] },
  { points: "1178,100 1030,-500 1430,-500 1567,0 1652,278 1243,286", fill: "#17bfe6", lace: 0.55, from: [60, -300] },
  { points: "1567,0 1430,-500 2900,-500 2900,60 1652,278", fill: "#0b0858", lace: 0.22, from: [300, -200] },
  { points: "1652,278 2900,40 2900,560 1824,711 1745,460", fill: "#1530ee", lace: 0.12, from: [300, 0] },
  { points: "1745,728 1824,711 2900,470 2900,1600 1600,1600 1474,917 1745,917", fill: "url(#v-deep)", lace: 0.14, from: [300, 200] },
  { points: "1085,917 1474,917 1600,1600 1350,1600", fill: "#0b12a8", lace: 0.2, from: [0, 300] },
  { points: "1085,917 1306,917 1104,965", fill: "#1ea6ff", from: [0, 200] },
  { points: "-900,740 0,730 110,922 -900,1130", fill: "#1222e6", lace: 0.12, from: [-300, 0] },
];
const LINES = "M440,346 L365,178 L330,-300 M1178,100 L1243,286 M1567,0 L1652,278 M1652,278 L2900,40 M1652,278 L1824,711 L2900,470 M1474,917 L1600,1600 M-900,700 L440,346";
const DOTS = [[440, 346], [40, 497], [1178, 100], [1652, 278], [1824, 711], [365, 178]];

export function Room() {
  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
      <defs>
        <linearGradient id="v-blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a0a78" /><stop offset="1" stopColor="#1531ff" /></linearGradient>
        <linearGradient id="v-deep" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor="#1e8dff" /><stop offset="0.45" stopColor="#1128e0" /><stop offset="1" stopColor="#070a7c" /></linearGradient>
        <pattern id="v-lace" patternUnits="userSpaceOnUse" width="1230" height="538" patternTransform="rotate(-14)"><image href={file("reja.webp")} width="1230" height="538" /></pattern>
      </defs>
      <rect x="-900" y="-900" width="3800" height="2900" fill="#000" />
      {SHARDS.map((s, i) => (
        <motion.g key={i} initial={{ x: s.from[0], y: s.from[1], opacity: 0 }} animate={{ x: 0, y: 0, opacity: 1 }} transition={frames(10, i, CURVE_UP3)}>
          <polygon points={s.points} fill={s.fill} />
          {s.lace && <polygon points={s.points} fill="url(#v-lace)" opacity={s.lace} />}
        </motion.g>
      ))}
      <path d={LINES} fill="none" stroke="#000" strokeWidth="5" />
      {DOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="11" fill="#000" />)}
    </svg>
  );
}

// MB_UI_2D_Caustics_00: the same drawing twice, each one drifting its own way
const TILE = 960, SMALL = 672;
const CSS = `
  @keyframes velvet-a { to { transform: translate3d(${TILE}px, ${TILE}px, 0); } }
  @keyframes velvet-b { to { transform: translate3d(${-SMALL}px, ${SMALL}px, 0); } }
  @keyframes velvet-blink { 0%, 100% { opacity: 0; } 95% { opacity: 1; } 98% { opacity: 0; } }
  @keyframes velvet-talk { 0% { opacity: 1; } 50%, 100% { opacity: 0; } }
  @keyframes velvet-breath { 50% { transform: translate3d(0, 5px, 0); } }
  @keyframes velvet-shine { 0%, 100% { transform: rotate(0) scale(0.75); opacity: 0.65; } 50% { transform: rotate(24deg) scale(1.1); opacity: 1; } }
  @keyframes velvet-sweep { 0%, 55% { transform: translateX(-130%) skewX(-24deg); } 100% { transform: translateX(420%) skewX(-24deg); } }
  @keyframes velvet-turn { 0%, 70% { transform: rotate(0); } 100% { transform: rotate(180deg); } }
`;

export function Caustics() {
  const { water } = settings.use().data;
  const layer = (size: number, animation: string, opacity: number): React.CSSProperties => ({
    position: "absolute", inset: -TILE * 1.6, background: `url(${file("agua.webp")}) 0 0 / ${size}px ${size}px`, opacity, animation, willChange: "transform",
  });
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <style>{CSS}</style>
      {water && <><div style={layer(TILE, "velvet-a 60s linear infinite", 0.32)} /><div style={layer(SMALL, "velvet-b 48s linear infinite", 0.2)} /></>}
    </div>
  );
}

// ── ELIZABETH ─────────────────────────────────────────────────────────────────

const W = 765, H = 710.5;               // her picture at half size
const EYES = { x: 207, y: 84 }, MOUTH = { x: 207, y: 335 };

function Face({ set, part, style }: { set: string; part: string; style?: React.CSSProperties }) {
  const eyes = part[0] === "E", at = eyes ? EYES : MOUTH;
  return <img src={file(`${set}-${part}.webp`)} alt="" style={{ position: "absolute", left: at.x, top: at.y, width: 256, height: eyes ? 256 : 128, ...style }} />;
}

/** Elizabeth in 3D. She is not on screen for now: to bring her back, put <Elizabeth pose="Espera" … /> after <Shards /> in Library.tsx.
 *  Without 3D, the drawing of the conversations takes her place. */
export function Elizabeth(mood: Mood) {
  const host = useRef<HTMLDivElement>(null);
  const [flat, setFlat] = useState(false);
  const { pose, happy, line, look } = mood;

  useEffect(() => {
    let alive = true;
    const target = host.current;
    if (target) loadElizabeth().then(e => { if (alive) e.show(target, { pose, happy, line, look }); }).catch(() => { if (alive) setFlat(true); });
    return () => { alive = false; };
  }, [pose, happy, line, look]);
  useEffect(() => {
    const target = host.current;
    return () => { if (target) loadElizabeth().then(e => e.hide(target)).catch(() => {}); };
  }, []);

  if (flat) return <Portrait line={line} happy={happy} />;
  return (
    <motion.div key="3d" initial={{ x: -900 }} animate={{ x: 0 }} transition={frames(12, 4, CURVE_UP3)} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div ref={host} style={{ position: "absolute", left: VIEW.x, top: VIEW.y, width: VIEW.w, height: VIEW.h }} />
    </motion.div>
  );
}

/** She blinks, breathes, moves her lips for a moment every time `line` changes, and smiles. */
function Portrait({ line, happy }: { line: string; happy: boolean }) {
  const set = happy ? "F01" : "F00";
  return (
    <motion.div initial={{ x: -800 }} animate={{ x: 0 }} transition={frames(12, 4, CURVE_UP3)} style={{ position: "absolute", left: -14, top: 376, width: W, height: H, pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, animation: "velvet-breath 5s ease-in-out infinite" }}>
        <img src={file("elizabeth.webp")} alt="Elizabeth" style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />
        {/* Both faces stay in the page, so changing from one to the other never flashes */}
        {["F00", "F01"].map(f => (
          <div key={f} style={{ visibility: f === set ? "visible" : "hidden" }}>
            <Face set={f} part="E1" />
            {f === "F00" && <Face set={f} part="E3" style={{ opacity: 0, animation: "velvet-blink 4.6s step-end infinite" }} />}
            <Face set={f} part="M1" />
            {f === set && (
              <div key={line}>
                <Face set={f} part="M2" style={{ opacity: 0, animation: "velvet-talk 0.24s step-end 4" }} />
                <Face set={f} part="M3" style={{ opacity: 0, animation: "velvet-talk 0.34s step-end 0.1s 3" }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}

/** What she says, over the white line (COMPENDIUM_HELP / COMPENDIUM_LINE). */
export function Line({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
      <motion.svg width="640" height="600" viewBox="0 0 640 600" initial={{ x: -700 }} animate={{ x: 0 }} transition={frames(8, 8)} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <polygon points="-900,676 622,468 623,474 -900,690" fill="#fff" />
      </motion.svg>
      <motion.div
        key={text} role="status" initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={frames(6, 2)}
        style={{
          position: "absolute", left: 30, top: 408, width: 560, rotate: -7.8, transformOrigin: "right center", textAlign: "right", whiteSpace: "nowrap",
          fontFamily: "'Instrument Serif', 'Times New Roman', serif", fontSize: text.length > 28 ? 44 : 56, lineHeight: "64px", color: "#fff",
          WebkitTextStroke: "0.9px #fff", textShadow: "0 0 8px #000, 0 0 5px #000, 2px 4px 5px #000",
        }}
      >{text}</motion.div>
    </div>
  );
}
