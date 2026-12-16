"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { WALLET } from "@/data/portfolio";
import { habits, settings } from "./almacen";
import { Guide } from "./camp";
import { useToday } from "./registro";
import { isDue, levelOf, pointsOf, streakOf } from "@/data/registro";
import { F, frames } from "./p3r";
import { FONT, GEO, MENU_FONT, useStageScale } from "./shared";

export interface MenuItem {
  label: string;
  screen: string;
  width: number;   // of the label in the menu font, in em
  slot: keyof typeof SLOTS;
  help: string;
}

// ── GAME DATA ─────────────────────────────────────────────────────────────────

type Tri = [number, number, number, number, number, number];

// DT_UILayout_CampRoot (angle, scale, x) + DT_UITriangularCursor_CampRoot (white / red).
// The game has nine entries; the seven here take these places, with the gaps closed (y).
// `back`: darker, and behind its neighbours.
const SLOTS = {
  skill:    { x: 0,  y: 0,   angle: -28, scale: 0.65, white: [204, -135, 173, -12, -109, 69], red: [213, -137, 178, -13, -131, 69] },
  item:     { x: 42, y: 78,  angle: -15, scale: 0.6,  white: [189, -105, 123, 40, -166, 49],  red: [217, -106, 135, 37, -212, 58], back: true },
  persona:  { x: 37, y: 164, angle: -20, scale: 0.6,  white: [275, -146, 219, 38, -248, 56],  red: [284, -126, 220, 54, -247, 55] },
  status:   { x: 58, y: 246, angle: -1,  scale: 0.65, white: [240, -89, 158, 39, -232, 58],   red: [252, -89, 168, 42, -233, 53], back: true },
  commu:    { x: 70, y: 324, angle: -8,  scale: 0.6,  white: [297, -77, 205, 62, -306, 31],   red: [283, -90, 198, 53, -311, 44] },
  calendar: { x: 30, y: 398, angle: -4,  scale: 0.61, white: [354, -92, 241, 63, -312, 41],   red: [358, -76, 245, 75, -290, 40] },
  system:   { x: 55, y: 480, angle: 10,  scale: 0.6,  white: [318, -24, 101, 113, -288, -53], red: [322, -43, 111, 108, -300, -40], back: true },
} satisfies Record<string, { x: number; y: number; angle: number; scale: number; white: Tri; red: Tri; back?: boolean }>;

// DT_CampParamTop
const ITEM_FRAMES = 24, ITEM_INTERVAL = 2, ITEM_DIST = -50;
const WHITE_WAIT = 20, RED_WAIT = 28, CURSOR_FRAMES = 10;

// UIM_UI_Camp_Cursor_In_Bounce: x offset per frame, relative to where it rests
const BOUNCE = [-20, -10, 0, 10, 2.5, -5, -2.5, 0];
// UIM_UI_Camp_Cursor_On: growth per frame (24-frame loop, still from frame 8 on)
const PULSE = [0, 9.8, 16.5, 20.6, 22.6, 23.2, 17.2, 6, 0].map(v => 1 + v / 232);

const ORIGIN = { x: 930, y: 404 };
const FONT_SIZE = 132;          // the game's words at scale 1
const SPACING = -0.065;         // em
const CHOSEN_WIDTH = 375;       // the chosen word grows to scale 1, or up to this width
const FRONT = "#6af0fa", BACK = "#2cb9f6", PINK = "#fb7fe9";

const pct = (i: number, n: number) => ((i / n) * 100).toFixed(2);

export const CURSOR_CSS = `
  @keyframes p3r-item { from { transform: translateX(${ITEM_DIST}px); opacity: 0; } }
  @keyframes p3r-cursor-in { from { transform: scale(0); } }
  @keyframes p3r-bounce { ${BOUNCE.map((v, i) => `${pct(i, 7)}% { transform: translateX(${v}px); }`).join(" ")} }
  @keyframes p3r-pulse { ${PULSE.map((v, i) => `${pct(i, 24)}% { transform: scale(${v.toFixed(4)}); }`).join(" ")} 100% { transform: scale(1); } }
`;
const UP2 = "cubic-bezier(0.5, 1, 0.89, 1)";

// The letters of the game are cut a little unevenly
const uneven = (label: string) => [...label].map((_, i) => [0, -1.6, 1.2, -0.6, 1.8, -1.2][(i * 5 + label.length) % 6]).join(" ");

// ── WALLET ────────────────────────────────────────────────────────────────────

const mask = (src: string): React.CSSProperties => {
  const m = `url(/p3r/menu/${src}.png) 0 0 / 100% 100% no-repeat`;
  return { mask: m, WebkitMask: m, background: "#000" };
};

function Wallet() {
  // 73797 → "73,797"; anything that is not a number is written as it is
  const text = typeof WALLET.amount === "number" ? String(WALLET.amount).replace(/\B(?=(\d{3})+$)/g, ",") : String(WALLET.amount);
  const digits = /^[\d,]+$/.test(text);
  return (
    <motion.div
      initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={frames(10, 8)}
      style={{ position: "absolute", left: 168, top: 56, minWidth: 256, height: 100, background: "#fff", border: "2px solid #1c1c1c", padding: "16px 20px 0 15px", pointerEvents: "none" }}
    >
      <div style={{ display: "flex", alignItems: "center", height: 36 }}>
        <div style={{ ...mask("yen"), width: 30, height: 34, marginRight: 4, flexShrink: 0 }} />
        {digits
          ? [...text].map((c, i) => (
              <div key={i} style={{ position: "relative", width: c === "," ? 8 : c === "1" ? 15 : 18.6, height: 40, flexShrink: 0 }}>
                <div style={{ ...mask(c === "," ? "coma" : `n${c}`), position: "absolute", left: "50%", top: 0, width: 35.4, height: 40, marginLeft: -17.7 }} />
              </div>
            ))
          : <span style={{ fontFamily: MENU_FONT, fontSize: 32 }}>{text}</span>}
      </div>
      <div style={{ marginTop: 5, fontFamily: MENU_FONT, fontStyle: "italic", fontWeight: 800, fontSize: 16.5, lineHeight: "20px", letterSpacing: -0.4, color: "#000", whiteSpace: "nowrap" }}>{WALLET.label}</div>
    </motion.div>
  );
}

// ── TODAY'S ROUTINE ───────────────────────────────────────────────────────────

/** Small summary of HÁBITOS, top right. */
function Routine() {
  const { data } = habits.use();
  const today = useToday();
  if (!data.habits.length) return null;
  const due = data.habits.filter(h => isDue(h, today)), done = due.filter(h => h.done.includes(today)).length;
  const streak = Math.max(...data.habits.map(h => streakOf(h, today)));
  const complete = done === due.length;
  return (
    <motion.div
      initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} transition={frames(10, 12)}
      style={{ position: "absolute", right: 60, top: 56, width: 330, pointerEvents: "none", fontFamily: FONT, fontStyle: "italic", fontWeight: 800, color: "#fff" }}
    >
      <div style={{ transform: "skewX(-12deg)", background: "rgba(4,8,70,0.82)", borderLeft: `10px solid ${complete ? "#7dffa0" : PINK}`, padding: "10px 22px 12px" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <span style={{ fontSize: 24, color: FRONT }}>{due.length ? (complete ? "RUTINA COMPLETA" : "RUTINA DE HOY") : "HOY DESCANSÁS"}</span>
          {due.length > 0 && <span style={{ marginLeft: "auto", fontFamily: GEO, fontWeight: 900, fontSize: 38, lineHeight: "38px", letterSpacing: -2 }}>{done}/{due.length}</span>}
        </div>
        {due.length > 0 && (
          <div style={{ display: "flex", gap: 4, margin: "8px 0" }}>
            {due.map((h, i) => <div key={h.id} style={{ flex: 1, height: 10, background: i < done ? (complete ? "#7dffa0" : FRONT) : "rgba(255,255,255,0.2)" }} />)}
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 14, fontSize: 21, whiteSpace: "nowrap" }}>
          <span style={{ whiteSpace: "nowrap" }}>Racha <b style={{ color: "#ffee33" }}>{streak}</b></span>
          {complete && due.length > 0 && <span style={{ color: "#7dffa0" }}>¡Bien ahí!</span>}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0 16px", marginTop: 4, fontSize: 21 }}>
          {data.stats.map(s => <span key={s.id} style={{ whiteSpace: "nowrap" }}>{s.name.slice(0, 3).toUpperCase()} <b style={{ color: FRONT }}>{levelOf(pointsOf(data, s)).level + 1}</b></span>)}
        </div>
      </div>
    </motion.div>
  );
}

// ── COMPONENT ─────────────────────────────────────────────────────────────────

export default function MainMenu({ items, active, animKey, onHover, onPick, onClose }: {
  items: MenuItem[];
  active: number;
  animKey: number;                 // changes every time the selection moves
  onHover: (i: number) => void;
  onPick: (i: number) => void;
  onClose: () => void;
}) {
  const scale = useStageScale();
  const { wallet, routine } = settings.use().data;
  // Until the selection moves, the cursor plays its opening; afterwards, the bounce
  const [firstKey] = useState(animKey);
  const opening = animKey === firstKey;
  // The words change order in the page when the selection moves, which would restart their entrance
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setEntered(true), (ITEM_FRAMES + items.length * ITEM_INTERVAL) * F * 1000);
    return () => clearTimeout(t);
  }, [items.length]);

  const slot: { x: number; y: number; white: Tri | number[]; red: Tri | number[] } = SLOTS[items[active].slot];
  const natural = items[active].width * FONT_SIZE;
  const chosen  = Math.min(1, CHOSEN_WIDTH / natural);
  // Cursors were drawn for the game's words: enlarge them to fit a longer label
  const fit = Math.max(1, (natural * chosen * 1.1) / (slot.white[0] - slot.white[4]));
  const points = (t: number[]) => `${t[0] * fit},${t[1] * fit} ${t[2] * fit},${t[3] * fit} ${t[4] * fit},${t[5] * fit}`;

  const at = (s: { x: number; y: number }) => `translate(${ORIGIN.x + s.x} ${ORIGIN.y + s.y})`;
  const cursorIn = (wait: number) =>
    opening ? { animation: `p3r-cursor-in ${CURSOR_FRAMES * F}s ${UP2} ${wait * F}s backwards` } : undefined;

  const text = (i: number, fill: string, size: number) => {
    const s = SLOTS[items[i].slot];
    return (
      <text
        transform={`rotate(${s.angle}) skewX(-4)`}
        textAnchor="middle" y={FONT_SIZE * size * 0.36} rotate={uneven(items[i].label)}
        fontFamily={MENU_FONT} fontSize={FONT_SIZE * size} fontWeight={900} fontStyle="italic" fill={fill}
        style={{ userSelect: "none", letterSpacing: `${SPACING}em`, wordSpacing: "0.12em" }}
      >
        {items[i].label}
      </text>
    );
  };

  const entry = (i: number) => {
    const s = SLOTS[items[i].slot], on = i === active;
    return (
      <g key={items[i].label} transform={at(s)}>
        <g style={entered ? undefined : { animation: `p3r-item ${ITEM_FRAMES * F}s ${UP2} ${i * ITEM_INTERVAL * F}s backwards` }}>
          <g onClick={() => onPick(i)} onMouseMove={e => { if (entered && (e.movementX || e.movementY)) onHover(i); }} style={{ cursor: "pointer", pointerEvents: "all" }}>
            {on
              ? <>{text(i, "#000", chosen)}<g clipPath="url(#p3r-white)">{text(i, "#ff0002", chosen)}</g></>
              : text(i, "back" in s ? BACK : FRONT, s.scale)}
          </g>
        </g>
      </g>
    );
  };

  const order = items.map((_, i) => i);
  const isBack = (i: number) => "back" in SLOTS[items[i].slot];

  return (
    <div className="absolute z-20" style={{ left: "50%", top: "50%", width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${scale})`, pointerEvents: "none" }}>
      {wallet && <Wallet />}
      {routine && <Routine />}

      <svg viewBox="0 0 1920 1080" width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <style>{CURSOR_CSS}</style>
        <clipPath id="p3r-white"><polygon points={points(slot.white)} /></clipPath>

        {order.filter(i => i !== active && isBack(i)).map(entry)}
        {order.filter(i => i !== active && !isBack(i)).map(entry)}

        {/* Cursor: pink triangle (beating) behind the white one */}
        <g key={animKey} transform={at(slot)}>
          <g style={opening ? undefined : { animation: `p3r-bounce ${7 * F}s linear` }}>
            <g style={cursorIn(RED_WAIT)}>
              <polygon
                points={points(slot.red)} fill={PINK}
                style={{ animation: `p3r-pulse ${24 * F}s linear ${opening ? (RED_WAIT + CURSOR_FRAMES) * F : 7 * F}s infinite` }}
              />
            </g>
            <g style={cursorIn(WHITE_WAIT)}>
              <polygon points={points(slot.white)} fill="#fff" />
            </g>
          </g>
        </g>

        {entry(active)}
      </svg>

      <Guide text={items[active].help} keys={[["↵", "Confirmar", () => onPick(active)], ["ESC", "Cerrar", onClose]]} />
    </div>
  );
}
