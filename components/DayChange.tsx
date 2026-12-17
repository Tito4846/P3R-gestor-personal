"use client";

// The days of HÁBITOS, as in the game's change of day: shapes, colors and times come from
// PLG_UI_DayChange, SPR_UI_DayChange, UIP_DayChange and the CRV_DayChange curves.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { addDays, daysBetween, parse, weekday } from "@/data/fechas";
import { isDue, type Habit } from "@/data/registro";
import { CURVE_UP3, F, frames } from "./p3r";
import { stay } from "./registro";
import { FONT } from "./shared";

const SRC = "/p3r/dias/";
const W = 930, H = 152, SLANT = 29;
// The chosen day never moves: the others go by it, along the white line
const CELL = 118, RISE = 8, LEFT = 3, RIGHT = 1, START = 208, AT = { x: START + CELL * (LEFT + 0.5), y: 54 };
const MOON = { x: 12, y: 49 };   // from the middle of its day
const NUMBER_H = 35, WIDTHS = [611, 382, 569, 605, 627, 608, 613, 568, 620, 613];   // of 741
const DARK = "#1a1a26", BLUE = "#0048a0", RIPPLE = "#4088e8", YELLOW = "#e6d200";
const WEEKEND: Record<number, string> = { 5: "#29a8e0", 6: "#e8401f" };
const NAMES = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"];
const NAME_W = [284, 321, 260, 264, 256, 301, 312], NAME_H = [85, 83, 111, 86, 83, 112, 87];

/** A curve of the game: time, value and slope of each key. */
const curve = (keys: [number, number, number][]) => (p: number) => {
  const t = p * keys[keys.length - 1][0], i = Math.max(1, keys.findIndex(k => k[0] >= t));
  const [t0, a, m0] = keys[i - 1], [t1, b, m1] = keys[i], d = t1 - t0, s = Math.min(1, (t - t0) / d);
  return (2 * s ** 3 - 3 * s ** 2 + 1) * a + (s ** 3 - 2 * s ** 2 + s) * d * m0 + (3 * s ** 2 - 2 * s ** 3) * b + (s ** 3 - s ** 2) * d * m1;
};
const MOVE  = curve([[0, 0, 1.887], [0.367, 0.83, 1.564], [0.567, 1, 0]]);
const GROW  = curve([[0, 0, 1.887], [0.067, 0.379, 8.827], [0.133, 0.9, 1.037], [0.467, 1, 0]]);
const WAVE  = curve([[0, 0.1, 0], [0.033, 0.1, 0.812], [0.347, 0.866, 0.284], [0.567, 0.936, 0.196], [0.967, 0.986, 0]]);
const PLATE = curve([[0, 0, 9.726], [0.1, 0.887, 1.762], [0.233, 1, 0]]);

// DAY_1_MOVE_FRAME, DAY_3… and DAY_8…: longer trips would keep one waiting
const trip = (days: number) => (days <= 1 ? 22 : days <= 3 ? 23 : Math.min(40, 23 + (days - 3) * 3.4)) * F;

// From a known new moon; the game has 30 drawings, the 14 is full and the 29 is new
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14), MONTH = 29.530588;
const moonOf = (day: string) => {
  const d = parse(day), age = ((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12) - NEW_MOON) / 86_400_000) % MONTH;
  return (Math.round(((age + MONTH) % MONTH / MONTH) * 30) + 29) % 30;
};

const masked = (src: string): React.CSSProperties => { const m = `url(${src}) center / 100% 100% no-repeat`; return { mask: m, WebkitMask: m, flexShrink: 0 }; };
const centered = (x: number, y: number): React.CSSProperties => ({ position: "absolute", left: x, top: y, width: 0, height: 0, display: "flex", alignItems: "center", justifyContent: "center" });
/** The slanted plate that goes from one x to another, measured at its top. */
const plate = (from: number, to: number) => `polygon(${from}px 0, ${to}px 0, ${to - SLANT}px 100%, ${from && from - SLANT}px 100%)`;
/** The blue band goes down while the line goes up. */
const bandAt = (x: number, side: number) => `${x}px ${AT.y + 25 + (x - AT.x) * 0.085 + side * 52}px`;
const BAND = `polygon(${bandAt(0, -1)}, ${bandAt(W, -1)}, ${bandAt(W, 1)}, ${bandAt(0, 1)})`;

/** The numbers of the calendar, side by side. */
function Digits({ value, h, narrow = 1, color }: { value: number; h: number; narrow?: number; color: string }) {
  return (
    <div style={{ display: "flex", gap: h * 0.05 * narrow }}>
      {[...String(value)].map((d, i) => <div key={i} style={{ width: (WIDTHS[+d] / 741) * h * narrow, height: h, background: color, ...masked(`/p3r/rutina/n${d}.svg`) }} />)}
    </div>
  );
}

function Moon({ age, d, lit, dark }: { age: number; d: number; lit: string; dark: string }) {
  return (
    <div style={{ position: "absolute", width: d, height: d }}>
      <div style={{ position: "absolute", inset: 0.5, borderRadius: "50%", background: dark }} />
      {age !== 29 && <div style={{ position: "absolute", inset: 0, background: lit, ...masked(`${SRC}luna-${age}.svg`) }} />}
    </div>
  );
}

const Ring = ({ d, rate, rest }: { d: number; rate: number; rest: string }) => (
  <div style={{ position: "absolute", width: d, height: d, background: `conic-gradient(${YELLOW} ${rate * 360}deg, ${rest} 0)`, ...masked(`${SRC}aro.svg`) }} />
);

interface Count { total: number; done: number }

function Day({ n, pos, date, today, chosen, count, onPick }: { n: number; pos: MotionValue<number>; date: string; today: string; chosen: boolean; count: Count; onPick: () => void }) {
  const wd = weekday(date), later = date > today;
  // The one that leaves by the left goes out before the month covers it
  const seen = useTransform(pos, p => (later ? 0.4 : 1) * Math.max(0, Math.min(1, (n - p + LEFT + 0.5) * 2.2)));
  return (
    <motion.button
      type="button" onMouseDown={stay} disabled={later} aria-pressed={chosen} aria-label={`${NAMES[wd]} ${parse(date).getDate()}: ${count.done} de ${count.total}`}
      title={later ? undefined : count.total ? `${count.done} de ${count.total}` : "Nada ese día"} onClick={onPick} whileHover={later || chosen ? undefined : { y: -3 }} transition={frames(4)}
      style={{ position: "absolute", left: (n - 0.5) * CELL, top: -n * RISE - 22, width: CELL, height: 96, padding: 0, border: "none", background: "none", cursor: later ? "default" : "pointer", opacity: seen }}
    >
      <div style={{ ...centered(CELL / 2, 22), alignItems: "center" }}>
        <div style={{ height: NUMBER_H, display: "flex", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
          <Digits value={parse(date).getDate()} h={NUMBER_H} color="#fff" />
          <div style={{ position: "relative", paddingBottom: 1 }}>
            <div style={{ width: NAME_W[wd] * 0.135, height: NAME_H[wd] * 0.135, background: "#fff", ...masked(`${SRC}dia-${wd}.svg`) }} />
            {WEEKEND[wd] && <div style={{ position: "absolute", left: 0, right: 0, bottom: -6, height: 4, background: WEEKEND[wd] }} />}
          </div>
        </div>
      </div>
      <div style={centered(CELL / 2 + MOON.x, 22 + MOON.y)}>
        {count.done > 0 && <Ring d={39} rate={count.done / count.total} rest="rgba(255,255,255,0.22)" />}
        <Moon age={moonOf(date)} d={27} lit="#fff" dark="#8e8e96" />
      </div>
    </motion.button>
  );
}

/** Any day up to today can be chosen. The ring of its moon fills with what was done. */
export default function DayChange({ habits, day, today, onPick }: { habits: Habit[]; day: string; today: string; onPick: (day: string) => void }) {
  const of = (d: string): Count => {
    const list = habits.filter(h => isDue(h, d) || h.done.includes(d));
    return { total: list.length, done: list.filter(h => h.done.includes(d)).length };
  };
  // Places are counted from the day it opened on. It opens one day behind, and that day goes by
  const [origin] = useState(day);
  const to = daysBetween(origin, day);
  const pos = useMotionValue(to - 1);
  const x = useTransform(pos, p => AT.x - p * CELL), y = useTransform(pos, p => AT.y + p * RISE);

  // Days in sight until it stops
  const [way, setWay] = useState({ from: to - 1, till: to, still: false });
  if (to < way.from || to > way.till || (way.still && way.till !== to)) setWay({ from: Math.min(way.from, to), till: Math.max(way.till, to), still: false });
  useEffect(() => {
    const run = animate(pos, to, { duration: trip(Math.abs(to - pos.get())), ease: MOVE, onComplete: () => setWay({ from: to, till: to, still: true }) });
    return () => run.stop();
  }, [to, pos]);
  const wheel = useRef(0);

  const date = parse(day), month = date.getMonth() + 1;
  const now = of(day), rate = now.total ? now.done / now.total : 0, full = rate === 1;
  const first = way.from - LEFT - 1, end = START + CELL * (LEFT + 1 + RIGHT) + 6;
  const lineAt = (px: number) => AT.y + 32 - (px - AT.x) * (RISE / CELL);

  return (
    <motion.div
      initial={{ x: -1100 }} animate={{ x: 0 }} transition={{ duration: 7 * F, delay: 3 * F, ease: PLATE }}
      onWheel={e => { if (Math.abs(e.deltaY) > 20 && e.timeStamp - wheel.current > 110) { wheel.current = e.timeStamp; onPick(addDays(day, Math.sign(e.deltaY))); } }}
      style={{ position: "absolute", left: 46, top: 26, width: W, height: H, background: DARK, clipPath: plate(0, W), userSelect: "none" }}
    >
      {/* The blue band, with the ripples that come when a day arrives */}
      <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 14 * F, delay: 8 * F, ease: GROW }} style={{ position: "absolute", inset: 0, transformOrigin: `${AT.x}px ${AT.y}px` }}>
        <div style={{ position: "absolute", inset: 0, background: BLUE, clipPath: BAND }}>
          <AnimatePresence>
            {way.still && (
              <motion.div key={day} exit={{ opacity: 0, transition: frames(4) }}>
                {[[41, 14, 0], [88, 10, 3]].map(([radius, width, wait]) => (
                  <motion.div
                    key={radius} initial={{ scale: 0.1, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    transition={{ scale: { duration: 29 * F, delay: wait * F, ease: WAVE }, opacity: frames(8, wait) }}
                    style={{ position: "absolute", left: AT.x - 18 - radius, top: AT.y - radius, width: radius * 2, height: radius * 2, borderRadius: "50%", border: `${width}px solid ${RIPPLE}` }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <motion.svg initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }} transition={{ duration: 10 * F, delay: 10 * F, ease: PLATE }} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <line x1={0} x2={W} y1={lineAt(0)} y2={lineAt(W)} stroke="#fff" strokeWidth={3.5} />
      </motion.svg>

      {/* The days */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={frames(8, 9)} style={{ position: "absolute", inset: 0 }}>
        <motion.div style={{ position: "absolute", left: 0, top: 0, x, y, willChange: "transform" }}>
          {Array.from({ length: way.till + RIGHT + 2 - first }, (_, i) => {
            const n = first + i, d = addDays(origin, n);
            return <Day key={n} n={n} pos={pos} date={d} today={today} chosen={d === day} count={of(d)} onPick={() => onPick(d)} />;
          })}
        </motion.div>
      </motion.div>

      {/* Its moon lights up once it stops */}
      <AnimatePresence>
        {way.still && (
          <motion.div
            key={day} initial={{ opacity: 0, scale: 0.83 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.83, transition: frames(4) }} transition={frames(9)}
            style={{ ...centered(AT.x + MOON.x, AT.y + MOON.y + 2), pointerEvents: "none" }}
          >
            <div style={{ position: "absolute", left: -18, top: -17, width: 46, height: 46, borderRadius: "50%", background: "#003c7c" }} />
            <div style={{ position: "absolute", width: 45, height: 45, borderRadius: "50%", background: BLUE }} />
            <Ring d={48} rate={rate} rest="#fff" />
            <Moon age={moonOf(day)} d={35} lit={YELLOW} dark={DARK} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Year and month */}
      <motion.div initial={{ opacity: 0, x: -120 }} animate={{ opacity: 1, x: 0 }} transition={frames(9, 11)} style={{ position: "absolute", left: 24, top: 12, height: 66, display: "flex", alignItems: "center", gap: 13, pointerEvents: "none" }}>
        <div>
          <Digits value={date.getFullYear()} h={25} narrow={0.78} color="#fff" />
          <img src={`${SRC}nombre-${month}.png`} alt={`Mes ${month}`} draggable={false} style={{ height: 23, maxWidth: "none", marginTop: 4, display: "block" }} />
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.img key={month} src={`${SRC}mes-${month}.svg`} alt="" draggable={false} initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -50, opacity: 0, transition: frames(4) }} transition={frames(7)} style={{ height: 62, maxWidth: "none" }} />
        </AnimatePresence>
      </motion.div>

      {/* What was done that day. It turns yellow when there is nothing left */}
      <div style={{ position: "absolute", inset: 0, background: DARK, clipPath: plate(end, W) }}>
        <motion.div initial={false} animate={{ x: full ? 0 : W }} transition={frames(8, 0, CURVE_UP3)} style={{ position: "absolute", inset: 0, background: YELLOW }} />
        <div style={{ position: "absolute", left: end - 14, right: 16, top: 0, height: H, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
          {day === today
            ? <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 24, lineHeight: "28px", letterSpacing: 3, color: full ? DARK : "#fff" }}>HOY</span>
            : <motion.button type="button" onMouseDown={stay} onClick={() => onPick(today)} whileHover={{ scale: 1.08 }} transition={frames(4)} style={{ padding: "0 9px", border: "none", background: full ? DARK : RIPPLE, transform: "skewX(-11deg)", cursor: "pointer", fontFamily: FONT, fontWeight: 800, fontSize: 21, lineHeight: "28px", color: "#fff", whiteSpace: "nowrap" }}>IR A HOY</motion.button>}
          {now.total > 0 && (
            <motion.div key={now.done} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={frames(6)} style={{ display: "flex", alignItems: "flex-end", gap: 5 }}>
              <Digits value={now.done} h={44} color={full ? DARK : "#fff"} />
              <div style={{ width: 4, height: 38, background: full ? DARK : RIPPLE, transform: "skewX(-18deg)", margin: "0 3px" }} />
              <Digits value={now.total} h={26} color={full ? DARK : "#fff"} />
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
