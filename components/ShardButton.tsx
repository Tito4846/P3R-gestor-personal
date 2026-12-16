"use client";

// Our own button: a piece of broken glass with its key on a diamond. Pointing at it fills it
// with colour and spins the key; pressing it (with the mouse or its key) breaks it.

import { motion, type Variants } from "framer-motion";
import { CURVE_UP3, frames } from "./p3r";
import { FONT } from "./shared";

const PLATE = "polygon(16px 0, 100% 8%, calc(100% - 20px) 100%, 0 88%)";
const PIECES = ["polygon(0 0, 100% 30%, 40% 100%)", "polygon(50% 0, 100% 100%, 0 70%)", "polygon(0 40%, 100% 0, 70% 100%)"];
const BURST = Array.from({ length: 11 }, (_, i) => {
  const angle = (i / 11) * Math.PI * 2 + 0.4, far = 70 + ((i * 37) % 60);
  return { x: Math.cos(angle) * far * 1.7, y: Math.sin(angle) * far, turn: ((i * 83) % 300) - 150, size: 12 + ((i * 17) % 20) };
});

const back: Variants  = { rest: { x: 7, y: 8, rotate: 0 }, hover: { x: 12, y: -5, rotate: -2.5 }, press: { x: 0, y: 0, rotate: 0 } };
const fill: Variants  = { rest: { x: "-115%" }, hover: { x: "0%" }, press: { x: "0%" } };
const cap: Variants   = { rest: { rotate: 45, scale: 1 }, hover: { rotate: 225, scale: 1.14 }, press: { rotate: 225, scale: 0.8 } };
const glyph: Variants = { rest: { rotate: -45 }, hover: { rotate: -225 }, press: { rotate: -225 } };
const whole: Variants = { rest: { y: 0, scale: 1 }, hover: { y: -4, scale: 1.04 }, press: { y: 3, scale: 0.95 } };

export interface ShardButtonProps {
  k?: string;                // its key
  label?: string;
  w: number;
  h?: number;
  onClick: () => void;
  hits?: number;             // raise it to break the glass, when its key was pressed
  color?: string;
  accent?: string;
  angle?: number;
  off?: boolean;
  shaking?: boolean;         // asks to be pressed again
  focusable?: boolean;       // only where Enter is not a shortcut of the screen
  style?: React.CSSProperties;
}

export default function ShardButton({ k, label, w, h = 60, onClick, hits = 0, color = "#00ffe6", accent = "#5b2cff", angle = 0, off = false, shaking = false, focusable = false, style }: ShardButtonProps) {
  const ink = { rest: { color: "#ffffff" }, hover: { color: "#05032c" }, press: { color: "#05032c" } };
  return (
    <motion.div animate={shaking ? { x: [0, -7, 6, -4, 3, 0] } : { x: 0 }} transition={{ duration: 0.4 }} style={{ position: "relative", width: w, height: h, rotate: angle, flexShrink: 0, ...style }}>
      <motion.button
        type="button" disabled={off} tabIndex={focusable ? 0 : -1} aria-label={label ?? k}
        onMouseDown={e => e.preventDefault()} onClick={onClick}
        variants={whole} initial="rest" animate="rest" whileHover={off ? undefined : "hover"} whileFocus="hover" whileTap={off ? undefined : "press"} transition={frames(4, 0, CURVE_UP3)}
        style={{ position: "absolute", inset: 0, padding: 0, border: "none", background: "none", outline: "none", cursor: off ? "default" : "pointer", opacity: off ? 0.35 : 1 }}
      >
        <motion.span variants={back} transition={frames(5, 0, CURVE_UP3)} style={{ position: "absolute", inset: 0, background: accent, clipPath: PLATE }} />
        <span style={{ position: "absolute", inset: 0, background: color, clipPath: PLATE }} />
        <span style={{ position: "absolute", inset: 3, background: "#05042e", clipPath: PLATE, overflow: "hidden" }}>
          <motion.span variants={fill} transition={frames(6, 0, CURVE_UP3)} style={{ position: "absolute", inset: 0, background: color, clipPath: "polygon(0 0, 100% 0, 90% 100%, 0 100%)" }} />
        </span>
        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 18, paddingRight: label && k ? 8 : 0 }}>
          {k && (
            <motion.span variants={cap} transition={frames(8, 0, CURVE_UP3)} style={{ width: h * 0.54, height: h * 0.54, background: "#fff", border: `3px solid ${accent}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <motion.span variants={glyph} transition={frames(8, 0, CURVE_UP3)} style={{ color: "#05032c", fontFamily: FONT, fontWeight: 800, fontSize: k.length > 1 ? h * 0.26 : h * 0.42, lineHeight: 1 }}>{k}</motion.span>
            </motion.span>
          )}
          {label && <motion.span variants={ink} transition={frames(3)} style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: h * 0.52, letterSpacing: -0.3, whiteSpace: "nowrap" }}>{label}</motion.span>}
        </span>
      </motion.button>
      {hits > 0 && (
        <div key={hits} aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <motion.div initial={{ opacity: 0.95, scale: 1 }} animate={{ opacity: 0, scale: 1.25 }} transition={frames(8)} style={{ position: "absolute", inset: 0, background: "#fff", clipPath: PLATE }} />
          {BURST.map((p, i) => (
            <motion.div
              key={i} initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }} animate={{ x: p.x, y: p.y, rotate: p.turn, opacity: 0, scale: 0.4 }} transition={frames(14, 0, CURVE_UP3)}
              style={{ position: "absolute", left: w / 2 - p.size / 2, top: h / 2 - p.size / 2, width: p.size, height: p.size, background: [color, accent, "#fff"][i % 3], clipPath: PIECES[i % 3] }}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}
