"use client";

// EST. SOCIALES, copied from the game. Shapes, colors and times come from PLG_UI_Camp,
// SPR_UI_Camp and DT_CampParamRankUp (the rows called Human…); times are in frames.

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { levelName, levelOf, pointsOf, type HabitData, type Stat } from "@/data/registro";
import { Guide, SKIP } from "./camp";
import { CURVE_UP3, frames } from "./p3r";
import { FONT, SFX, playSfx } from "./shared";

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

export const statIcon = (i: number) => `url(${SRC}barra-${SLOTS[i % PAGE].id}.png)`;
export const statNumber = (level: number) => `${SRC}${level + 1}.svg`;

function Circle({ slot, points, rising, i }: { slot: (typeof SLOTS)[number]; points: number; rising: boolean; i: number }) {
  const { level } = levelOf(points), r = R * (0.76 + 0.24 * grown(points)), maxed = level === LAST;
  const size = { position: "absolute", left: slot.x - r, top: slot.y - r, width: r * 2, height: r * 2, borderRadius: "50%" } as const;
  return (
    <>
      <motion.div
        initial={{ scale: 0 }} animate={{ scale: rising ? [1, 1.07, 1] : 1 }} exit={{ scale: 0, transition: frames(12, 2, CURVE_UP3) }}
        transition={rising ? { ...frames(17, 20), times: [0, 0.35, 1] } : frames(14)}
        style={{ ...size, background: slot.color, mixBlendMode: "plus-lighter" }}
      />
      {/* Ripple: comes in, then breathes forever */}
      <motion.div
        initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0, transition: frames(4) }}
        transition={frames(12, 12 + [0, 3, 8][i])} style={{ ...size, mixBlendMode: "plus-lighter" }}
      >
        <motion.div
          animate={{ scale: [1, 0.86, 0.86, 1, 1] }} transition={{ ...frames(147, 30 + i * 12), times: [0, 0.1, 0.51, 0.71, 1], repeat: Infinity }}
          style={{ position: "absolute", inset: 6, borderRadius: "50%", border: "6px solid #0e5a5f" }}
        />
      </motion.div>
      {maxed && (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: [0.9, 1.12], opacity: [0, 0.8, 0] }} exit={{ opacity: 0 }} transition={{ ...frames(60, 36 + i * 12), repeat: Infinity, repeatDelay: 1 }}
          style={{ ...size, border: "5px solid #2b8fd0", mixBlendMode: "plus-lighter" }}
        />
      )}
      {rising && [0, 6].map(wait => (
        <motion.div key={wait} initial={{ scale: 0, opacity: 0.95 }} animate={{ scale: 1.5, opacity: 0 }} transition={frames(18, 20 + wait, CURVE_UP3)} style={{ ...size, background: wait ? undefined : "#fff", border: "14px solid #fff" }} />
      ))}
    </>
  );
}

function Labels({ slot, stat, points, from }: { slot: (typeof SLOTS)[number]; stat: Stat; points: number; from?: number }) {
  const { level, next } = levelOf(points), rising = from !== undefined;
  const side = slot.align === "left" ? 1 : -1;
  const out = { opacity: 0, transition: frames(3) };
  const number = (n: number) => (
     
    <img src={statNumber(n)} alt="" style={{ transform: "scale(1.15)", maxWidth: "none" }} />
  );
  return (
    <>
      <div style={at(slot.num, -20)}>
        {rising && <motion.div initial={{ opacity: 1 }} animate={{ opacity: 0, scale: 1.5 }} transition={frames(10, 18)} style={{ position: "absolute" }}>{number(from)}</motion.div>}
        <motion.div key={level} initial={{ opacity: 0, x: rising ? -90 : -60 }} animate={{ opacity: 1, x: 0 }} exit={out} transition={rising ? frames(4, 28, CURVE_UP3) : frames(6, 18)}>{number(level)}</motion.div>
      </div>
      <div style={at(slot.name, -20)}>
        <motion.div initial={{ opacity: 0, x: 120 * side }} animate={{ opacity: 1, x: 0 }} exit={out} transition={frames(6, 18)} style={{ flex: "none", width: 387, textAlign: slot.align }}>
          {stat.id === slot.id
             
            ? <img src={`${SRC}nombre-${slot.id}.png`} alt={stat.name} style={{ maxWidth: "none" }} />
            : <span style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: stat.name.length > 9 ? 60 : 84, letterSpacing: -2, color: "#fff", whiteSpace: "nowrap" }}>{stat.name}</span>}
        </motion.div>
      </div>
      {level === LAST && (
        <div style={at(slot.max, -20)}>
          { }
          <motion.img src={`${SRC}max.png`} alt="Máximo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={out} transition={frames(8, 24)} style={{ maxWidth: "none" }} />
        </div>
      )}
      <div style={at(slot.bar, -8.8)}>
        <motion.div
          initial={{ clipPath: "inset(0 100% 0 0)", x: -60 }} animate={{ clipPath: "inset(0 0% 0 0)", x: 0 }} exit={{ clipPath: "inset(0 100% 0 0)", transition: frames(3) }} transition={frames(8, 18)}
          style={{ flex: "none", position: "relative", width: 462, height: 58, background: `url(${SRC}barra-${slot.id}.png)`, fontFamily: SKIP, fontSize: 38, lineHeight: "56px", color: "#fff", textAlign: "center" }}
        >
          {rising && <motion.span initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={frames(10, 4)} style={{ position: "absolute", left: 100, right: 0 }}>{levelName(stat, from)}</motion.span>}
          <motion.span
            key={level} initial={rising ? { opacity: 0, x: -50, color: "#f8d83c" } : false} animate={{ opacity: 1, x: 0, color: rising ? ["#f8d83c", "#f8d83c", "#ffffff"] : "#ffffff" }}
            transition={rising ? { ...frames(4, 24, CURVE_UP3), color: frames(60, 24) } : undefined} style={{ position: "absolute", left: 100, right: 0 }}
          >{levelName(stat, level)}</motion.span>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={out} transition={frames(8, 26)} style={{ position: "absolute", top: 32, left: -120, width: 351, textAlign: "right", fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 27, color: "#cfe9ff", whiteSpace: "nowrap" }}>
          {next === undefined ? `${points} puntos` : `${points} / ${next}`}
        </motion.div>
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

/** Full screen. `rise` plays the level-up of one stat (its id and the level it had). */
export default function SocialStats({ data, rise, onClose }: {
  data: HabitData; rise?: { stat: string; from: number }; onClose: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const pages = Math.ceil(data.stats.length / PAGE);
  const [page, setPage] = useState(() => (rise ? Math.floor(Math.max(0, data.stats.findIndex(s => s.id === rise.stat)) / PAGE) : 0));
  useEffect(() => { box.current?.focus(); }, []);

  const stats = arrange(data.stats, page);
  const points = SLOTS.map((_, i) => (stats[i] ? pointsOf(data, stats[i]) : 0));
  const tips = SLOTS.map((s, i) => { const k = stats[i] ? 0.3 + 0.7 * grown(points[i]) : 0.15; return [CENTER.x + s.reach[0] * k, CENTER.y + s.reach[1] * k]; });
  const triangle = tips.map(t => t.join()).join(" ");
  const turn = (by: number) => { if (pages > 1) { setPage(p => (p + by + pages) % pages); playSfx(SFX.move); } };

  return (
    <motion.div
      ref={box} tabIndex={-1} role="dialog" aria-label="Estadísticas sociales"
      onKeyDown={e => {
        e.stopPropagation();
        const key = e.key.toLowerCase();
        if (key === "q") turn(-1);
        if (key === "e") turn(1);
        if (!e.repeat && ["escape", "x", "c", "enter"].includes(key)) { e.preventDefault(); onClose(); }
      }}
      onClick={onClose}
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

        <div key={page} style={{ position: "absolute", left: 2000, top: 1000, width: 1920, height: 1080 }}>
          {/* The three circles turn into place */}
          <motion.div initial={{ rotate: -150 }} animate={{ rotate: 0 }} exit={{ rotate: 120, transition: frames(12, 2, CURVE_UP3) }} transition={frames(14)} style={{ position: "absolute", inset: 0, transformOrigin: `${CENTER.x}px ${CENTER.y}px`, mixBlendMode: "plus-lighter" }}>
            {SLOTS.map((s, i) => stats[i] && <Circle key={s.id} slot={s} i={i} points={points[i]} rising={rise?.stat === stats[i]?.id} />)}
          </motion.div>

          {/* Triangle: white, with a green and a red copy a frame later */}
          <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <defs>
              <linearGradient id="stat-tri" x1="0.4" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="0.38" stopColor="#e9ffff" /><stop offset="0.62" stopColor="#fff" /></linearGradient>
              <filter id="stat-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="22" /></filter>
            </defs>
            {[["#8ffff0", 2, 6, 4], ["#ff9ad0", 2, -4, -3], ["url(#stat-tri)", 1, 0, 0]].map(([fill, wait, dx, dy], i) => (
              <motion.g
                key={i} initial={{ scale: 0, rotate: 90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0, rotate: 60, transition: frames(6, 7) }} transition={frames(8, wait as number)}
                style={{ transformBox: "view-box", transformOrigin: `${CENTER.x}px ${CENTER.y}px` }}
              >
                {i === 0 && <motion.polygon points={triangle} fill="#bff8ff" filter="url(#stat-blur)" animate={{ opacity: [0.25, 0.8, 0.25] }} transition={{ ...frames(60), repeat: Infinity }} />}
                <polygon points={triangle} fill={fill as string} transform={`translate(${dx} ${dy})`} />
              </motion.g>
            ))}
          </svg>

          {SLOTS.map((s, i) => stats[i] && <Labels key={s.id} slot={s} stat={stats[i]} points={points[i]} from={rise?.stat === stats[i].id ? rise.from : undefined} />)}
        </div>
      </div>

      <div style={at([630, 360], -11.45)}>
        { }
        <motion.img src={`${SRC}titulo.svg`} alt="Estadísticas sociales" initial={{ x: -900 }} animate={{ x: 0 }} exit={{ x: -1100, transition: frames(6) }} transition={frames(8)} style={{ maxWidth: "none", width: 600 }} />
      </div>

      <div onClick={e => e.stopPropagation()}>
        <Guide text="" keys={[...(pages > 1 ? [["Q", "Anterior", () => turn(-1)], ["E", "Más", () => turn(1)]] as [string, string, () => void][] : []), ["ESC", "Volver", onClose]]} />
      </div>
    </motion.div>
  );
}
