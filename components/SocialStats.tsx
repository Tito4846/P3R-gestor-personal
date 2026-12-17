"use client";

// EST. SOCIALES, copied from the game. Shapes, colors and times come from PLG_UI_Camp,
// SPR_UI_Camp and DT_CampParamRankUp (the rows called Human…); times are in frames.

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { animate, motion } from "framer-motion";
import { LEVELS, levelName, levelOf, pointsOf, type HabitData, type Stat } from "@/data/registro";
import { Guide, SKIP } from "./camp";
import { CURVE_UP3, F, frames } from "./p3r";
import { FONT, GEO, SFX, playSfx } from "./shared";

const SRC = "/p3r/estadisticas/";
const R = 307;
const LAST = 5;

// Where everything goes on the 1920×1080 stage. The game adds these colors to what is behind.
const SLOTS = [
  { id: "intelecto", color: "#001fb5", x: 1375, y: 751, num: [1382, 742], name: [1646, 649], max: [1536, 621], bar: [1649, 780], reach: [112, 104], align: "left" },
  { id: "coraje",    color: "#2e6cd6", x: 965,  y: 671, num: [960, 669],  name: [696, 728],  max: [806, 770],  bar: [918, 815],  reach: [-135, 59], align: "right" },
  { id: "encanto",   color: "#3d94ff", x: 1240, y: 372, num: [1238, 363], name: [1499, 256], max: [1370, 245], bar: [1494, 400], reach: [26, -132], align: "left" },
] as const;
const CENTER = { x: 1193, y: 598 };
const PAGE = SLOTS.length;

const at = ([x, y]: readonly [number, number] | readonly number[], angle: number): React.CSSProperties =>
  ({ position: "absolute", left: x, top: y, width: 0, height: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: `rotate(${angle}deg)` });
/** Grows with the level and with the points towards the next one. */
const grown = (points: number) => { const { level, rate } = levelOf(points); return Math.min(1, (level + (level < LAST ? rate : 0)) / LAST); };

// Its own transition: without it, what repeats forever would never finish leaving
const GONE = { opacity: 0, transition: frames(4) };
const YELLOW = "#f8d83c";
// Going up starts once the screen has come in; its own times count from here
const T0 = 22;
/** Points a stat goes from and to. With enough of them it goes up a level. */
export interface Rise { stat: string; from: number; to: number }
const rankUp = (r: Rise) => levelOf(r.to).level > levelOf(r.from).level;

export const statIcon = (i: number) => `url(${SRC}barra-${SLOTS[i % PAGE].id}.png)`;
export const statNumber = (level: number) => `${SRC}${level + 1}.svg`;

type Slot = (typeof SLOTS)[number];

function Circle({ slot, points, rise, calm, i }: { slot: Slot; points: number; rise?: Rise; calm: boolean; i: number }) {
  const { level } = levelOf(points), r = R * (0.76 + 0.24 * grown(points)), maxed = level === LAST;
  const size = { position: "absolute", left: slot.x - r, top: slot.y - r, width: r * 2, height: r * 2, borderRadius: "50%" } as const;
  const before = rise ? (0.76 + 0.24 * grown(rise.from)) / (0.76 + 0.24 * grown(points)) : 1;
  const flash = rise && (rankUp(rise) ? "#fff" : "#00deff");
  return (
    <>
      <motion.div
        initial={{ scale: 0 }} animate={{ scale: rise ? [0, before, before, 1.04, 1] : 1 }} exit={{ scale: 0, transition: frames(12, 2, CURVE_UP3) }}
        transition={rise ? { ...frames(T0 + 15), times: [0, 14, T0 + 2, T0 + 8, T0 + 15].map(n => n / (T0 + 15)) } : frames(14)}
        style={{ ...size, background: slot.color, mixBlendMode: "plus-lighter" }}
      />
      {/* Ripple: comes in, then breathes forever */}
      {!calm && (
        <motion.div
          initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0, transition: frames(4) }}
          transition={frames(12, 12 + [0, 3, 8][i])} style={{ ...size, mixBlendMode: "plus-lighter" }}
        >
          <motion.div
            animate={{ scale: [1, 0.86, 0.86, 1, 1] }} transition={{ ...frames(147, 30 + i * 12), times: [0, 0.1, 0.51, 0.71, 1], repeat: Infinity }}
            style={{ position: "absolute", inset: 6, borderRadius: "50%", border: "6px solid #0e5a5f" }}
          />
        </motion.div>
      )}
      {maxed && !calm && (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: [0.9, 1.12], opacity: [0, 0.8, 0] }} exit={{ opacity: 0, transition: frames(4) }} transition={{ ...frames(60, 36 + i * 12), repeat: Infinity, repeatDelay: 1 }}
          style={{ ...size, border: "5px solid #2b8fd0", mixBlendMode: "plus-lighter" }}
        />
      )}
      {rise && <>
        {/* The circle lights up (a whole level: white; some points: light blue) and lets two ripples go */}
        <motion.div
          initial={{ opacity: 0, scale: before }} animate={{ opacity: [0, 1, 0], scale: [before, 1.14, 1] }} exit={GONE}
          transition={{ opacity: { ...frames(11, T0), times: [0, 0.09, 1] }, scale: { ...frames(11, T0, CURVE_UP3), times: [0, 0.36, 1] } }} style={{ ...size, background: flash }}
        />
        {[0, 5].map(wait => (
          <motion.div
            key={wait} initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1.45, opacity: [0, 1, 1, 0] }} exit={GONE}
            transition={{ scale: frames(15, T0 + 20 + wait, CURVE_UP3), opacity: { ...frames(15, T0 + 20 + wait), times: [0, 0.05, 0.75, 1], ease: "linear" } }}
            style={{ ...size, border: `${wait ? 6 : 16}px solid ${flash}` }}
          />
        ))}
        {/* A yellow ring that turns blue as it grows, over and over */}
        <motion.div
          initial={{ scale: 0.1, opacity: 0 }} animate={{ scale: [0.1, 1], opacity: [0, 0.9, 0.9, 0], borderColor: ["#fbce00", "#fbce00", "#3d94ff", "#3d94ff"] }} exit={GONE}
          transition={{ ...frames(50, T0 + 46), opacity: { ...frames(50, T0 + 46), times: [0, 0.12, 0.4, 1], repeat: Infinity, repeatDelay: 6 * F }, borderColor: { ...frames(50, T0 + 46), times: [0, 0.12, 0.5, 1], repeat: Infinity, repeatDelay: 6 * F }, repeat: Infinity, repeatDelay: 6 * F }}
          style={{ ...size, border: "4px solid #fbce00" }}
        />
      </>}
    </>
  );
}

/** "9 / 10", counting up when there are new points. */
function Count({ points, from }: { points: number; from?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { next } = levelOf(points);
  const text = (n: number) => (next === undefined ? `${n} puntos` : `${n} / ${next}`);
  useEffect(() => {
    if (from === undefined) return;
    const run = animate(from, points, { ...frames(10, T0 + 24), onUpdate: n => { ref.current!.textContent = text(Math.round(n)); } });
    return () => run.stop();
  });
  return <span ref={ref}>{text(from ?? points)}</span>;
}

function Labels({ slot, stat, points, rise, bare }: { slot: Slot; stat: Stat; points: number; rise?: Rise; bare?: boolean }) {
  const { level } = levelOf(points), rank = rise && rankUp(rise), old = rise ? levelOf(rise.from).level : level;
  const side = slot.align === "left" ? 1 : -1;
  const out = { opacity: 0, transition: frames(3) };
  const tint = rise ? "url(#stat-yellow)" : undefined, ink = rise ? YELLOW : "#fff";
  const number = (n: number) => (
     
    <img src={statNumber(n)} alt="" style={{ transform: "scale(1.15)", maxWidth: "none", filter: tint }} />
  );
  const leave = { initial: { opacity: 1 }, animate: { opacity: 0 }, exit: GONE, transition: frames(10, T0 + 4) };
  return (
    <>
      <div style={at(slot.num, -20)}>
        <motion.div initial={{ opacity: 0, x: -60 }} animate={{ opacity: 1, x: 0 }} exit={out} transition={frames(6, 18)}>
          {rank ? <motion.div {...leave}>{number(old)}</motion.div> : number(level)}
        </motion.div>
        {rank && <motion.div initial={{ opacity: 0, x: -160, scale: 1.5 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={out} transition={frames(4, T0 + 24, CURVE_UP3)} style={{ position: "absolute" }}>{number(level)}</motion.div>}
      </div>
      <div style={at(slot.name, -20)}>
        <motion.div initial={{ opacity: 0, x: 120 * side }} animate={{ opacity: 1, x: 0 }} exit={out} transition={frames(6, 18)} style={{ flex: "none", width: 387, textAlign: slot.align }}>
          {stat.id === slot.id
             
            ? <img src={`${SRC}nombre-${slot.id}.png`} alt={stat.name} style={{ maxWidth: "none", filter: tint }} />
            : <span style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: stat.name.length > 9 ? 60 : 84, letterSpacing: -2, color: ink, whiteSpace: "nowrap" }}>{stat.name}</span>}
        </motion.div>
      </div>
      {level === LAST && (
        <div style={at(slot.max, -20)}>
          { }
          <motion.img src={`${SRC}max.png`} alt="Máximo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={out} transition={frames(8, rank ? T0 + 28 : 24)} style={{ maxWidth: "none", filter: tint }} />
        </div>
      )}
      <div style={at(slot.bar, -8.8)}>
        <motion.div
          initial={{ clipPath: "inset(0 100% 0 0)", x: -60 }} animate={{ clipPath: "inset(0 0% 0 0)", x: 0 }} exit={{ clipPath: "inset(0 100% 0 0)", transition: frames(3) }} transition={frames(8, 18)}
          style={{ flex: "none", position: "relative", width: 462, height: 58, background: `url(${SRC}barra-${slot.id}.png)`, fontFamily: SKIP, fontSize: 38, lineHeight: "56px", color: ink, textAlign: "center" }}
        >
          {rank && <motion.span {...leave} style={{ position: "absolute", left: 100, right: 0 }}>{levelName(stat, old)}</motion.span>}
          <motion.span
            initial={rank ? { opacity: 0, x: -50 } : false} animate={{ opacity: 1, x: 0 }} transition={frames(4, T0 + 24, CURVE_UP3)} style={{ position: "absolute", left: 100, right: 0 }}
          >{levelName(stat, level)}</motion.span>
        </motion.div>
        {!bare && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={out} transition={frames(8, 26)}
            style={{ position: "absolute", top: 32, left: -120, width: 351, textAlign: "right", fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 27, color: rise ? YELLOW : "#cfe9ff", whiteSpace: "nowrap" }}
          >
            {rise && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={frames(4, T0 + 24)} style={{ marginRight: 18, fontWeight: 900, fontSize: 40 }}>+{rise.to - rise.from}</motion.span>}
            <Count points={points} from={rise?.from} />
          </motion.div>
        )}
      </div>
    </>
  );
}

/** Three stats at a time: the game's own keep their place and the others fill the gaps. */
const arrange = (all: Stat[], page: number) => {
  const start = Math.max(0, Math.min(page * PAGE, all.length - PAGE));
  const shown = all.slice(start, start + PAGE), extra = shown.filter(s => !SLOTS.some(slot => slot.id === s.id));
  return SLOTS.map(slot => shown.find(s => s.id === slot.id) ?? extra.shift());
};

/** The three circles, the triangle and the names, on a 1920×1080 stage. */
function Model({ data, page, rise }: { data: HabitData; page: number; rise?: Rise }) {
  const stats = arrange(data.stats, page);
  const riseOf = (i: number) => (rise && rise.stat === stats[i]?.id ? rise : undefined);
  const points = SLOTS.map((_, i) => riseOf(i)?.to ?? (stats[i] ? pointsOf(data, stats[i]) : 0));
  const corners = (of: number[]) => SLOTS.map((s, i) => { const k = stats[i] ? 0.3 + 0.7 * grown(of[i]) : 0.15; return `${CENTER.x + s.reach[0] * k},${CENTER.y + s.reach[1] * k}`; }).join(" ");
  const triangle = corners(points), before = corners(points.map((p, i) => riseOf(i)?.from ?? p));
  const grow = { initial: { points: before }, animate: { points: triangle }, transition: frames(6, T0 + 2) };
  return (
    <>
      {/* The three circles turn into place */}
      <motion.div initial={{ rotate: -150 }} animate={{ rotate: 0 }} exit={{ rotate: 120, transition: frames(12, 2, CURVE_UP3) }} transition={frames(14)} style={{ position: "absolute", inset: 0, transformOrigin: `${CENTER.x}px ${CENTER.y}px`, mixBlendMode: "plus-lighter" }}>
        {SLOTS.map((s, i) => stats[i] && <Circle key={s.id} slot={s} i={i} points={points[i]} rise={riseOf(i)} calm={!!rise} />)}
      </motion.div>

      {/* Triangle: white, with a green and a red copy a frame later */}
      <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <linearGradient id="stat-tri" x1="0.4" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="0.38" stopColor="#e9ffff" /><stop offset="0.62" stopColor="#fff" /></linearGradient>
          <filter id="stat-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="22" /></filter>
          {rise && <filter id="stat-yellow" colorInterpolationFilters="sRGB"><feColorMatrix values=".973 0 0 0 0  0 .847 0 0 0  0 0 .235 0 0  0 0 0 1 0" /></filter>}
        </defs>
        {[["#8ffff0", 2, 6, 4], ["#ff9ad0", 2, -4, -3], ["url(#stat-tri)", 1, 0, 0]].map(([fill, wait, dx, dy], i) => (
          <motion.g
            key={i} initial={{ scale: 0, rotate: 90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0, rotate: 60, transition: frames(6, 7) }} transition={frames(8, wait as number)}
            style={{ transformBox: "view-box", transformOrigin: `${CENTER.x}px ${CENTER.y}px` }}
          >
            {i === 0 && <motion.polygon points={triangle} fill="#bff8ff" filter="url(#stat-blur)" animate={{ opacity: [0.25, 0.8, 0.25] }} transition={{ ...frames(60), repeat: Infinity }} />}
            {/* When something goes up it is only an outline */}
            {rise
              ? <motion.polygon {...grow} fill={i === 2 ? "#adffff" : "none"} stroke={i === 2 ? "#fff" : fill as string} strokeWidth={17} transform={`translate(${dx} ${dy})`} />
              : <polygon points={triangle} fill={fill as string} transform={`translate(${dx} ${dy})`} />}
          </motion.g>
        ))}
      </svg>

      {SLOTS.map((s, i) => stats[i] && <Labels key={s.id} slot={s} stat={stats[i]} points={points[i]} rise={riseOf(i)} bare={rise && rankUp(rise)} />)}
    </>
  );
}

// RANKUP and POINTUP: slide in past their place, wait a moment and come back
const HEADLINE = { ...frames(12, T0 + 24), times: [0, 0.33, 0.5, 1] };

/** Full screen. `rise` plays the points a stat has just won, and its level-up if it got there. */
export default function SocialStats({ data, rise: won, onClose }: { data: HabitData; rise?: Rise; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const pages = Math.ceil(data.stats.length / PAGE);
  const pageOf = (stat: string) => Math.floor(Math.max(0, data.stats.findIndex(s => s.id === stat)) / PAGE);
  const [page, setPage] = useState(() => (won ? pageOf(won.stat) : 0));
  const [demo, setDemo] = useState<Rise | null>(null);      // seen from here, with made-up points
  const [turns, setTurns] = useState(0);
  const rise = demo ?? won, rank = !!rise && rankUp(rise);
  useEffect(() => { box.current?.focus(); }, []);

  const turn = (by: number) => { if (pages > 1 && !rise) { setPage(p => (p + by + pages) % pages); playSfx(SFX.move); } };
  const close = () => { if (demo) { setDemo(null); playSfx(SFX.close); } else onClose(); };
  /** Shows each stat in turn going up. Nothing is saved. */
  const preview = (whole: boolean) => {
    const stat = data.stats[turns % data.stats.length];
    if (!stat || rise) return;
    const now = pointsOf(data, stat), goal = LEVELS[Math.min(levelOf(now).level, LAST - 1) + 1];
    const from = whole ? goal - 1 : now + 1 === goal ? now - 1 : now;
    setDemo({ stat: stat.id, from, to: from + 1 }); setPage(pageOf(stat.id)); setTurns(n => n + 1); playSfx(SFX.select);
  };

  // A few points leave on their own; a new level waits for the OK
  const leave = useEffectEvent(close);
  const ding = useEffectEvent(() => playSfx(SFX.select));
  useEffect(() => {
    if (!rise) return;
    const sound = setTimeout(ding, (T0 + 24) * F * 1000), gone = rank ? undefined : setTimeout(leave, 3400);
    return () => { clearTimeout(sound); clearTimeout(gone); };
  }, [rise, rank]);

  return (
    <motion.div
      ref={box} tabIndex={-1} role="dialog" aria-label="Estadísticas sociales"
      onKeyDown={e => {
        e.stopPropagation();
        const key = e.key.toLowerCase();
        if (key === "q") turn(-1);
        if (key === "e") turn(1);
        if (e.repeat) return;
        if (key === "v") preview(true);
        if (key === "p") preview(false);
        if (["escape", "x", "c", "enter", " "].includes(key)) { e.preventDefault(); close(); }
      }}
      onClick={close}
      exit={{ opacity: 1, transition: frames(15) }}
      style={{ position: "absolute", inset: 0, zIndex: 40, outline: "none" }}
    >
      {/* What is behind goes dark (wide, so it also covers other screen shapes) */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: frames(8, 7) }} transition={frames(3)} style={{ position: "absolute", inset: "-1000px -2000px", background: "rgba(0,0,0,0.48)" }} />

      <div style={{ position: "absolute", inset: "-1000px -2000px", isolation: "isolate", overflow: "hidden" }}>
        <motion.svg
          initial={{ x: 2600, y: -700 }} animate={{ x: 0, y: 0 }} exit={{ x: 2600, y: -700, transition: frames(8, 7) }} transition={frames(8)}
          viewBox="-2000 -1000 5920 3080" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        >
          <polygon points="2020,-850 -1030,2000 2640,2080" fill="#222430" opacity="0.45" transform="translate(-330 -60)" />
          <polygon points="1085,0 1965,-824 1270,-824 2400,1850 2500,2080 -1100,2080 0,1013" fill="#222430" />
          <polygon points="1085,0 1670,0 2260,1240 2600,2080 -1100,2080 0,1013" fill="#222430" />
        </motion.svg>

        <div key={`${page} ${turns} ${!!demo}`} style={{ position: "absolute", left: 2000, top: 1000, width: 1920, height: 1080 }}>
          <Model data={data} page={page} rise={rise} />
        </div>
      </div>

      {rise && (
        <div key={`title ${turns}`} style={at([552, 222], -11.9)}>
          <motion.img
            src={`${SRC}${rank ? "sube-rango" : "nuevo-punto"}.svg`} alt={rank ? "¡Sube de rango!" : "¡Nuevo punto!"}
            initial={{ x: -400, opacity: 0 }} animate={{ x: [-400, 20, 20, 0], opacity: [0, 1, 1, 1] }} exit={{ x: -1400, transition: frames(6) }} transition={HEADLINE}
            style={{ maxWidth: "none", width: 1040 }}
          />
        </div>
      )}
      <div style={at([630, 360], -11.45)}>
        { }
        <motion.img src={`${SRC}titulo.svg`} alt="Estadísticas sociales" initial={{ x: -900 }} animate={{ x: 0 }} exit={{ x: -1100, transition: frames(6) }} transition={frames(8)} style={{ maxWidth: "none", width: 600, filter: rise ? "brightness(0.8)" : undefined }} />
      </div>

      {rise ? (
        <motion.div
          key={`ok ${turns}`} role="button" aria-label="OK" onClick={e => { e.stopPropagation(); close(); }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.3, transition: frames(6) }} transition={frames(6, T0 + 36)}
          style={{ position: "absolute", left: 1690, top: 925, width: 180, height: 88, cursor: "pointer" }}
        >
          <svg viewBox="0 0 180 88" style={{ overflow: "visible", width: "100%", height: "100%" }}>
            <path d="M3 3 85 85M85 3 3 85" stroke="#d6d6d6" strokeWidth="10" />
            <text x="56" y="74" fill="none" stroke="#fff" strokeWidth="3" style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 84, letterSpacing: -6 }} textLength="118" lengthAdjust="spacingAndGlyphs">OK</text>
          </svg>
        </motion.div>
      ) : (
        <div onClick={e => e.stopPropagation()}>
          <Guide text="" keys={[
            ...(pages > 1 ? [["Q", "Anterior", () => turn(-1)], ["E", "Más", () => turn(1)]] as [string, string, () => void][] : []),
            ["V", "Ver sube de rango", () => preview(true)], ["P", "Ver nuevo punto", () => preview(false)], ["ESC", "Volver", onClose],
          ]} />
        </div>
      )}
    </motion.div>
  );
}
