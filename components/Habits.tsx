"use client";

// HÁBITOS: the daily routine. Each habit done adds points to a social stat.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { addDays, parse, weekday } from "@/data/fechas";
import { MAX_STATS, daysOf, isDue, levelName, levelOf, newId, pointsOf, streakOf, weekRate, type Habit, type HabitData, type Stat } from "@/data/registro";
import { habits } from "./almacen";
import DayChange from "./DayChange";
import { CYAN, Camp, Guide, Txt, WATER, heading, poly } from "./camp";
import type { HeroScene } from "./heroEngine";
import { CURVE_UP3, frames } from "./p3r";
import { STAT_COLORS, Small, Undo, stay, Choice, Empty, FIELD, Field, NAVY, PINK, RED, Sheet, Unsaved, useKeys, useToday } from "./registro";
import { FONT, GEO, SFX, playSfx } from "./shared";
import SocialStats, { statIcon, statNumber, type Rise } from "./SocialStats";

const VISIBLE = 6;
const ROW = { x: 46, y: 240, w: 930, h: 84, gap: 10, more: 96 };   // `more`: its details, when they are open
const SHAPE = "polygon(0 0, 100% 0, 97% 100%, 0 100%)";
const DAYS = ["L", "M", "X", "J", "V", "S", "D"];
const DAY_NAMES = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"];
const LONG_NAMES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const GREEN = "#7dffa0", INK = "#05042e", PANEL = "#0a0a3a";
const dateOf = (day: string) => parse(day).getDate();

const SCENE: HeroScene = {
  intro: "CampSTATUSStart", loop: "CampSTATUSLoop",
  shadow: [-60, 14],
  boardFrom: [500, -200], boardFrames: 12,
  board: ctx => {
    poly(ctx, "#fff", [[-900, -400], [700, -400], [470, 0], [-40, 1080], [-280, 1600], [-900, 1600]]);
    poly(ctx, "#fff", [[860, -400], [2900, -400], [2900, 1600], [1400, 1600], [1180, 1080], [860, 320]]);
    heading(ctx, "HÁBITOS", { x: 930, y: 214, size: 250, width: 960, color: "#b3b3b3" });
  },
};

// ── FORM ──────────────────────────────────────────────────────────────────────

interface Draft { name: string; stat: string; newStat: string; points: number; days: number[] }
type Idea = Pick<Draft, "name" | "stat" | "points" | "days">;

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const IDEAS: Idea[] = [
  { name: "Leer 20 minutos", stat: "intelecto", points: 1, days: ALL_DAYS },
  { name: "Estudiar", stat: "intelecto", points: 2, days: [0, 1, 2, 3, 4] },
  { name: "Entrenar", stat: "coraje", points: 2, days: [0, 2, 4] },
  { name: "Ordenar la pieza", stat: "encanto", points: 1, days: [5] },
];
const EFFORT = ["Fácil", "Normal", "Difícil"];

function HabitForm({ habit, idea, stats, today, onSave, onCancel }: {
  habit?: Habit; idea?: Idea; stats: Stat[]; today: string; onSave: (d: Draft) => void; onCancel: () => void;
}) {
  const [name, setName]       = useState(habit?.name ?? idea?.name ?? "");
  const [stat, setStat]       = useState(habit?.stat ?? stats.find(s => s.id === idea?.stat)?.id ?? stats[0]?.id ?? "nueva");
  const [newStat, setNewStat] = useState("");
  const [points, setPoints]   = useState(habit?.points ?? idea?.points ?? 1);
  const [days, setDays]       = useState(habit ? daysOf(habit, today) : idea?.days ?? ALL_DAYS);
  const [tries, setTries]     = useState(0);      // saving with something missing says what it is

  const toggle = (d: number) => setDays(all => (all.includes(d) ? all.filter(x => x !== d) : [...all, d].sort()));
  const missing = !name.trim() ? "name" : !days.length ? "days" : stat === "nueva" && !newStat.trim() ? "stat" : undefined;
  const save = () => { if (missing) { setTries(n => n + 1); playSfx(SFX.close); } else onSave({ name: name.trim(), stat, newStat: newStat.trim(), points, days }); };
  const fill = (i: Idea) => { setName(i.name); setPoints(i.points); setDays(i.days); if (stats.some(s => s.id === i.stat)) setStat(i.stat); playSfx(SFX.move); };
  const warn = (what: typeof missing, text: string) => tries > 0 && missing === what && (
    <motion.div key={tries} role="alert" initial={{ x: -24 }} animate={{ x: [-24, 16, -8, 0] }} transition={frames(8)} style={{ marginTop: 6, fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 25, color: "#ff7d95" }}>{text}</motion.div>
  );

  return (
    <Sheet title={habit ? "EDITAR HÁBITO" : "NUEVO HÁBITO"} onSave={save} onCancel={onCancel}>
      <Field label="¿QUÉ QUERÉS HACER?">
        <input value={name} onChange={e => setName(e.target.value)} maxLength={60} style={FIELD} placeholder="Escribilo acá" />
        {warn("name", "Escribí qué querés hacer")}
        {!habit && <div style={{ display: "flex", gap: 10, marginTop: 10 }}>{IDEAS.map(i => <Choice key={i.name} on={name === i.name} onClick={() => fill(i)} style={{ fontSize: 21, padding: "4px 8px" }}>{i.name}</Choice>)}</div>}
      </Field>
      <Field label="¿QUÉ DÍAS?">
        <div style={{ display: "flex", gap: 10 }}>{DAYS.map((d, i) => <Choice key={d} on={days.includes(i)} onClick={() => toggle(i)}>{d}</Choice>)}</div>
        <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
          <Choice on={days.length === 7} onClick={() => setDays(ALL_DAYS)}>Todos los días</Choice>
          <Choice on={days.join() === "0,1,2,3,4"} onClick={() => setDays([0, 1, 2, 3, 4])}>Lunes a viernes</Choice>
          <Choice on={days.join() === "0,2,4"} onClick={() => setDays([0, 2, 4])}>Lun · Mié · Vie</Choice>
        </div>
        {warn("days", "Elegí al menos un día")}
      </Field>
      <Field label="¿QUÉ ESTADÍSTICA SUBE?">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {stats.map((s, i) => <Choice key={s.id} on={s.id === stat} color={STAT_COLORS[i]} onClick={() => setStat(s.id)} style={{ flex: "1 0 28%" }}>{s.name}</Choice>)}
          {stats.length < MAX_STATS && <Choice on={stat === "nueva"} color="#fff" onClick={() => setStat("nueva")} style={{ flex: "1 0 28%" }}>+ Otra</Choice>}
        </div>
        {stat === "nueva" && <input autoFocus value={newStat} onChange={e => setNewStat(e.target.value)} maxLength={16} placeholder="Nombre de la estadística" style={{ ...FIELD, marginTop: 12 }} />}
        {warn("stat", "Ponele nombre a la estadística")}
      </Field>
      <Field label="¿CUÁNTO CUESTA?">
        <div style={{ display: "flex", gap: 10 }}>{[1, 2, 3].map(n => <Choice key={n} on={n === points} onClick={() => setPoints(n)}>{EFFORT[n - 1]} +{n}</Choice>)}</div>
      </Field>
    </Sheet>
  );
}

// ── PIECES ────────────────────────────────────────────────────────────────────

const MONTH = 28;

function Row({ habit, day, today, on, open, color, stat, confirming, onToggle, onOpen, onDay, onEdit, onRemove, onKeep }: {
  habit: Habit; day: string; today: string; on: boolean; open: boolean; color: string; stat: string; confirming: boolean;
  onToggle: () => void; onOpen: () => void; onDay: (day: string) => void; onEdit: () => void; onRemove: () => void; onKeep: () => void;
}) {
  const done = habit.done.includes(day), due = isDue(habit, day), streak = streakOf(habit, today);
  const ink = done ? INK : on ? "#000" : "#fff";
  return (
    <motion.div animate={{ x: on ? 16 : 0, opacity: on || due || done ? 1 : 0.62 }} transition={frames(5, 0, CURVE_UP3)} style={{ position: "relative", height: "100%" }}>
      {/* Details: its last four weeks and what can be done with it */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ y: -ROW.more, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -ROW.more, opacity: 0 }} transition={frames(6, 0, CURVE_UP3)}
            style={{ position: "absolute", left: 0, top: ROW.h, width: ROW.w * 0.97, height: ROW.more, background: confirming ? "#4a0622" : "#05042e", clipPath: "polygon(0 0, 100% 0, 97.6% 100%, 0 100%)", borderLeft: `14px solid ${confirming ? RED : color}`, display: "flex", alignItems: "center", gap: 18, padding: "0 56px 0 22px" }}
          >
            {confirming ? (
              <>
                <div style={{ flex: 1, fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 32, color: "#fff", whiteSpace: "nowrap" }}>¿Borrar? <span style={{ fontSize: 24, color: "#ffb3c1" }}>Los puntos que dio quedan</span></div>
                <Small k="Supr" label="Sí, borrar" color="#ff7d95" onClick={onRemove} /><Small k="↑↓" label="No" onClick={onKeep} />
              </>
            ) : (
              <>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 20, lineHeight: "26px", color: CYAN }}>
                    ÚLTIMAS 4 SEMANAS <span style={{ color: "#fff", marginLeft: 12 }}>{habit.done.length === 1 ? "1 vez" : `${habit.done.length} veces`} en total</span>
                  </div>
                  <div style={{ display: "flex", marginTop: 6 }}>
                    {Array.from({ length: MONTH }, (_, i) => {
                      const d = addDays(today, i - MONTH + 1), ok = habit.done.includes(d), planned = isDue(habit, d);
                      return (
                        <div key={d} title={`${DAY_NAMES[weekday(d)]} ${dateOf(d)}`} onClick={e => { e.stopPropagation(); onDay(d); }} style={{ width: 17, height: 34, paddingRight: 4, marginLeft: weekday(d) === 0 && i ? 8 : 0, cursor: "pointer" }}>
                          <div style={{ height: "100%", transform: "skewX(-12deg)", background: ok ? color : planned ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.09)", outline: d === day ? "2px solid #fff" : undefined, outlineOffset: 2 }} />
                        </div>
                      );
                    })}
                  </div>
                </div>
                <Small k="E" label="Editar" color={CYAN} onClick={onEdit} /><Small k="Supr" label="Borrar" color="#ff7d95" onClick={onRemove} />
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div initial={false} animate={{ opacity: on ? 1 : 0, x: on ? 0 : -9 }} transition={frames(5)} style={{ position: "absolute", left: 9, top: -6, width: ROW.w, height: ROW.h, clipPath: SHAPE, background: RED }} />
      {/* The whole bar is the button */}
      <motion.div
        role="checkbox" aria-checked={done} aria-label={habit.name} onClick={onToggle} whileTap={{ scale: 0.985 }} transition={frames(3)}
        style={{ position: "absolute", left: 0, top: 0, width: ROW.w, height: ROW.h, clipPath: SHAPE, background: on ? "#fff" : PANEL, cursor: "pointer" }}
      >
        {/* Done: its color floods the bar */}
        <motion.div initial={false} animate={{ x: done ? "0%" : "-112%" }} transition={frames(8, 0, CURVE_UP3)} style={{ position: "absolute", inset: "0 -40px 0 -40px", background: color, transform: "skewX(-20deg)" }} />
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 14, background: done ? INK : color }} />

        <div style={{ position: "absolute", left: 36, top: 15, width: 56, height: 54, transform: "skewX(-12deg)", background: done ? INK : "transparent", border: `4px solid ${done ? INK : on ? "#000" : color}`, transition: "background 0.15s" }}>
          <AnimatePresence>
            {done && (
              <motion.svg initial={{ scale: 2.6, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0, opacity: 0 }} transition={frames(6)} viewBox="0 0 50 48" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                <polygon points="6,24 14,16 22,26 42,4 48,12 23,43" fill={color} />
              </motion.svg>
            )}
          </AnimatePresence>
        </div>

        <Txt size={habit.name.length > 30 ? 31 : 39} color={ink} style={{ position: "absolute", left: 118, top: habit.name.length > 30 ? 8 : 2, lineHeight: 1.25, maxWidth: 680, overflow: "hidden", textOverflow: "ellipsis" }}>{habit.name}</Txt>
        <div style={{ position: "absolute", left: 118, top: 50, whiteSpace: "nowrap", fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 23, lineHeight: "28px", color: done ? INK : on ? "#333" : color }}>
          {done ? "¡HECHO!" : due ? "" : day === today ? "Hoy no toca, pero suma igual" : "Ese día no tocaba"}{(done || !due) && "  ·  "}{stat} +{habit.points}
        </div>

        <motion.button
          type="button" onMouseDown={stay} aria-expanded={open} aria-label={`Detalle de ${habit.name}`} onClick={e => { e.stopPropagation(); onOpen(); }} whileHover={{ scale: 1.25 }} whileTap={{ scale: 0.85 }} transition={frames(4)}
          style={{ position: "absolute", right: 156, top: 12, width: 64, height: 60, padding: 0, border: "none", background: "none", cursor: "pointer" }}
        >
          <motion.svg viewBox="0 0 64 60" initial={false} animate={{ rotate: open ? 180 : 0 }} transition={frames(6, 0, CURVE_UP3)} style={{ width: "100%", height: "100%" }}>
            <polyline points="18,23 32,38 46,23" fill="none" stroke={done ? INK : on ? "#000" : CYAN} strokeWidth="7" />
          </motion.svg>
        </motion.button>
        <div style={{ position: "absolute", right: 44, top: 3, width: 104, textAlign: "center", color: done ? INK : streak ? (on ? RED : "#ffee33") : on ? "#999" : "#7d81c4" }}>
          <motion.div key={streak} initial={{ scale: 1.7 }} animate={{ scale: 1 }} transition={frames(6)} style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 46, lineHeight: "50px", letterSpacing: -3 }}>{streak}</motion.div>
          <div style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 19, lineHeight: "20px" }}>RACHA</div>
        </div>
      </motion.div>
    </motion.div>
  );
}

const SEGMENTS = 10;

function StatBar({ stat, points, color, width, index }: { stat: Stat; points: number; color: string; width: number; index: number }) {
  const { level, next, rate } = levelOf(points);
  return (
    <div style={{ width }}>
      <div style={{ display: "flex", alignItems: "center", height: 46 }}>
        <div style={{ flex: 1, minWidth: 0, height: 34, background: `${statIcon(index)} left / auto 34px no-repeat #000`, paddingLeft: 62, fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 27, lineHeight: "32px", color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{stat.name}</div>
        { }
        <motion.img key={level} src={statNumber(level)} alt={`Nivel ${level + 1}`} initial={{ scale: 2 }} animate={{ scale: 1 }} transition={frames(8)} style={{ height: 44, width: 56, objectFit: "contain" }} />
      </div>
      <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <div key={i} style={{ flex: 1, height: 12, transform: "skewX(-24deg)", background: "rgba(0,0,40,0.65)", overflow: "hidden" }}>
            <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0, Math.min(1, rate * SEGMENTS - i)) }} transition={frames(4, 8 + i)} style={{ height: "100%", background: color, transformOrigin: "left" }} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 2, fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 21, color: "#cfe9ff", whiteSpace: "nowrap" }}>
        <span>{levelName(stat, level)}</span><span>{points}{next !== undefined && ` / ${next}`}</span>
      </div>
    </div>
  );
}

interface News { id: string; text: string; detail: string; color: string }

/** Parallelogram that slides in when something is achieved. */
function Banner({ news }: { news: News }) {
  return (
    <motion.div
      initial={{ x: 1000 }} animate={{ x: 0 }} exit={{ x: 1000 }} transition={frames(7)}
      style={{ position: "absolute", right: -60, top: 420, zIndex: 20, pointerEvents: "none" }}
    >
      <div style={{ position: "absolute", inset: 0, transform: "translate(-14px, 12px) skewX(-14deg)", background: PINK }} />
      <div style={{ position: "relative", transform: "skewX(-14deg)", background: NAVY, border: "5px solid #fff", padding: "18px 130px 18px 60px" }}>
        <div style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 68, letterSpacing: -3, color: "#fff", whiteSpace: "nowrap" }}>{news.text}</div>
        <div style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 36, color: news.color }}>{news.detail}</div>
      </div>
    </motion.div>
  );
}

// ── POINTS WON ────────────────────────────────────────────────────────────────

// Like in the game, points jump out of the head as notes, fall and splash
const CROWN = { x: 1420, y: 330 }, NOTES_LAST = 1000;   // ms
const LANDINGS = [[-250, 120], [190, 60], [-20, 210]];

function Note({ i }: { i: number }) {
  const [dx, dy] = LANDINGS[i % LANDINGS.length], wait = i * 4, fall = 18;
  return (
    <div style={{ position: "absolute", left: CROWN.x, top: CROWN.y }}>
      <motion.div initial={{ x: 0 }} animate={{ x: dx }} transition={{ ...frames(fall, wait), ease: "linear" }} style={{ position: "absolute" }}>
        {/* Up and down */}
        <motion.div
          initial={{ y: 0, opacity: 0, scale: 0.3 }} animate={{ y: [0, -170, dy], opacity: [0, 1, 1, 1, 0], scale: [0.3, 1, 1] }}
          transition={{ ...frames(fall, wait), y: { ...frames(fall, wait), times: [0, 0.42, 1], ease: ["easeOut", "easeIn"] }, opacity: { ...frames(fall, wait), times: [0, 0.05, 0.5, 0.99, 1], ease: "linear" } }}
        >
          <motion.img src="/p3r/estadisticas/nota.svg" alt="" initial={{ rotate: -25 }} animate={{ rotate: 12 }} transition={frames(fall, wait)} style={{ position: "absolute", left: -75, top: -120, width: 150, maxWidth: "none", filter: "drop-shadow(3px 4px 0 #05042e)" }} />
        </motion.div>
      </motion.div>
      {/* Six drawings, two to a row */}
      <motion.div
        initial={{ opacity: 0, backgroundPosition: "0px 0px" }}
        animate={{ opacity: [0, 1, 1, 0], backgroundPosition: Array.from({ length: 6 }, (_, k) => `${-260 * (k % 2)}px ${-260 * (k >> 1)}px`) }}
        transition={{ opacity: { ...frames(12, wait + fall), times: [0, 0.01, 0.99, 1], ease: "linear" }, backgroundPosition: { ...frames(12, wait + fall), times: [0, 1, 2, 3, 4, 5].map(k => k / 6), ease: Array(5).fill((p: number) => Math.floor(p)) } }}
        style={{ position: "absolute", left: dx - 130, top: dy - 150, width: 260, height: 260, backgroundImage: "url(/p3r/estadisticas/salpica.webp)", backgroundSize: "520px 780px" }}
      />
    </div>
  );
}

// ── SCREEN ────────────────────────────────────────────────────────────────────

export default function Habits() {
  const { data, status } = habits.use();
  const today = useToday();
  const [chosen, setChosen] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);      // whose details are seen
  const [scroll, setScroll] = useState(0);
  const [seeing, setSeeing] = useState<string | null>(null);      // another day; null is today
  const [form, setForm]     = useState<"new" | Habit | null>(null);
  const [idea, setIdea]     = useState<Idea>();
  const [gone, setGone]     = useState<{ habit: Habit; at: number } | null>(null);   // just deleted
  const [entered, setEntered] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [news, setNews]     = useState<News[]>([]);
  const [social, setSocial] = useState<{ rise?: Rise } | null>(null);
  const [won, setWon]       = useState<{ id: string; notes: number; rise: Rise } | null>(null);   // the notes are in the air

  // Banners leave one at a time
  useEffect(() => {
    if (!news.length || social || won) return;
    const t = setTimeout(() => setNews(n => n.slice(1)), 2200);
    return () => clearTimeout(t);
  }, [news, social, won]);

  const wheel = useRef(0);
  // Once the notes have fallen, the stats open
  const seen = useRef<string>(undefined);
  useEffect(() => {
    if (!won || form) return;
    const t = setTimeout(() => { setWon(null); setSocial({ rise: won.rise }); }, seen.current === won.id ? 0 : NOTES_LAST);
    seen.current = won.id;
    return () => clearTimeout(t);
  }, [won, form]);

  useEffect(() => { const t = setTimeout(() => setEntered(true), 700); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!gone) return;
    const t = setTimeout(() => setGone(null), 7000);
    return () => clearTimeout(t);
  }, [gone]);

  const day = seeing ?? today;
  // What is due that day goes first
  const list = [...data.habits].sort((a, b) => Number(isDue(b, day)) - Number(isDue(a, day)));
  const active = Math.max(0, list.findIndex(h => h.id === chosen));
  const item = list[active] as Habit | undefined;
  // It only moves when the chosen one would be left out
  const firstFor = (i: number) => Math.max(0, Math.min(Math.max(scroll, i - VISIBLE + 1), i, list.length - VISIBLE));
  const first = firstFor(active), openAt = list.findIndex(h => h.id === opened);
  const ready = status === "listo" || status === "sin guardar";

  const due  = data.habits.filter(h => isDue(h, today));
  const left = due.filter(h => !h.done.includes(today)).length;
  const week = weekRate(data.habits, today);
  const colorOf = (id: string) => STAT_COLORS[Math.max(0, data.stats.findIndex(s => s.id === id))];

  /** With the keys, the open details go along; with the mouse nothing moves under it. */
  const pick = (i: number, along = true) => {
    const to = (i + list.length) % list.length, next = list[to] as Habit | undefined;
    if (next && next.id !== item?.id) { setChosen(next.id); setScroll(firstFor(to)); if (along && opened) setOpened(next.id); setConfirming(false); playSfx(SFX.move); }
  };

  const goTo = (to: string) => { if (to > today || to === day) return; setSeeing(to === today ? null : to); setConfirming(false); playSfx(SFX.move); };

  const toggle = (habit: Habit) => {
    if (!ready) return;
    const was = habit.done.includes(day);
    const next: HabitData = {
      ...data,
      habits: data.habits.map(h => (h.id === habit.id ? { ...h, done: was ? h.done.filter(d => d !== day) : [...h.done, day].sort() } : h)),
    };
    habits.update(() => next);
    setChosen(habit.id); setConfirming(false);
    if (was) { setWon(null); playSfx(SFX.close); return; }
    playSfx(SFX.select);

    const stat = data.stats.find(s => s.id === habit.stat);
    if (!stat) return;
    if (day === today && left === 1 && isDue(habit, today)) setNews([{ id: newId(), text: "¡RUTINA COMPLETA!", detail: "Terminaste todo lo de hoy", color: CYAN }]);
    // Two in a row for the same stat are told together
    const from = won?.rise.stat === stat.id ? won.rise.from : pointsOf(data, stat);
    setWon({ id: newId(), notes: habit.points, rise: { stat: stat.id, from, to: pointsOf(next, stat) } });
  };
  const openSocial = () => { setWon(null); setSocial({}); playSfx(SFX.select); };
  const details = (h: Habit | undefined) => { if (!h) return; setChosen(h.id); setConfirming(false); setOpened(opened === h.id ? null : h.id); playSfx(opened === h.id ? SFX.close : SFX.select); };
  const check = () => { if (item) toggle(item); };

  const openForm = (what: "new" | Habit | undefined, start?: Idea) => { if (what && ready) { setConfirming(false); setIdea(start); setForm(what); playSfx(SFX.select); } };
  const save = (d: Draft) => {
    const editing = form === "new" ? undefined : form;
    const id = editing?.id ?? newId();
    habits.update(all => {
      let { stats } = all, { stat } = d;
      if (stat === "nueva") {
        const same = stats.find(s => s.name.toLowerCase() === d.newStat.toLowerCase());
        stat = same?.id ?? newId();
        if (!same) stats = [...stats, { id: stat, name: d.newStat, saved: 0 }];
      }
      const build = (h?: Habit): Habit => {
        const plan = !h ? [{ from: today, days: d.days }]
          : daysOf(h, today).join() === d.days.join() ? h.plan
          : [...h.plan.filter(p => p.from !== today), { from: today, days: d.days }];
        return { id, name: d.name, stat, points: d.points, plan, done: h?.done ?? [] };
      };
      return { stats, habits: editing ? all.habits.map(h => (h.id === id ? build(h) : h)) : [...all.habits, build()] };
    });
    setChosen(id); setForm(null); playSfx(SFX.select);
  };
  const remove = () => {
    if (!item || !ready) return;
    if (!confirming) { setConfirming(true); setOpened(item.id); playSfx(SFX.move); return; }
    // The points it gave are kept
    habits.update(all => ({
      stats: all.stats.map(s => (s.id === item.stat ? { ...s, saved: s.saved + item.points * item.done.length } : s)),
      habits: all.habits.filter(h => h.id !== item.id),
    }));
    setGone({ habit: item, at: data.habits.indexOf(item) });
    setChosen(list[active + 1]?.id ?? list[active - 1]?.id ?? null);
    setConfirming(false); playSfx(SFX.close);
  };
  const undo = () => {
    if (!gone) return;
    const { habit, at } = gone;
    habits.update(all => ({
      stats: all.stats.map(s => (s.id === habit.stat ? { ...s, saved: s.saved - habit.points * habit.done.length } : s)),
      habits: all.habits.toSpliced(at, 0, habit),
    }));
    setChosen(habit.id); setGone(null); playSfx(SFX.select);
  };

  useKeys((key, e) => {
    if (form || social) return;
    if (key === "arrowdown") pick(active + 1);
    if (key === "arrowup")   pick(active - 1);
    if ((key === "enter" || key === " ") && !e.repeat) { e.preventDefault(); check(); }
    if (key === "n") { e.preventDefault(); openForm("new"); }
    if (key === "e") { e.preventDefault(); openForm(item); }
    if (key === "x") openSocial();
    if (key === "delete") remove();
    if (key === "z") undo();
    if (key === "d") details(item);
    if (key === "arrowleft")  goTo(addDays(day, -1));
    if (key === "arrowright") goTo(addDays(day, 1));
  });

  const top = (k: number) => ROW.y + k * (ROW.h + ROW.gap) + (openAt >= first && first + k > openAt ? ROW.more : 0);
  const shown = list.slice(first, first + VISIBLE);
  const best = Math.max(0, ...data.habits.map(h => streakOf(h, today)));
  const columns = Math.min(3, Math.max(1, data.stats.length));

  return (
    <Camp water="habilidad" colors={WATER} hero={SCENE}>
      <Unsaved status={status} />

      <DayChange habits={data.habits} day={day} today={today} onPick={goTo} />

      {list.length > 0 && (
        <motion.div initial={{ opacity: 0, x: -300 }} animate={{ opacity: 1, x: 0 }} transition={frames(7, 7)} style={{ position: "absolute", left: ROW.x, top: 186, width: ROW.w, height: 36, display: "flex", alignItems: "center", gap: 26, padding: "0 46px 0 16px", background: "#1a1a26", clipPath: "polygon(0 0, 100% 0, 98.6% 100%, 0 100%)", fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 23, color: "#fff" }}>
          <span style={{ color: CYAN, flex: 1 }}>{day === today ? "CLIC EN UN HÁBITO PARA MARCARLO" : "ESTÁS CORRIGIENDO UN DÍA PASADO"}</span>
          <span>Esta semana <b style={{ color: week === 1 ? GREEN : "#ffee33" }}>{week === undefined ? "—" : `${Math.round(week * 100)}%`}</b></span>
          <span>Mejor racha <b style={{ color: "#ffee33" }}>{best}</b></span>
        </motion.div>
      )}

      {/* Habits */}
      <div onWheel={e => { if (list.length > 1 && Math.abs(e.deltaY) > 20 && e.timeStamp - wheel.current > 130) { wheel.current = e.timeStamp; pick(Math.max(0, Math.min(list.length - 1, active + Math.sign(e.deltaY)))); } }}>
        <AnimatePresence>
          {shown.map((h, k) => (
            <motion.div
              key={h.id}
              initial={entered ? { opacity: 0, x: -80, y: top(k) } : { x: -1000, y: top(k) }} animate={{ opacity: 1, x: 0, y: top(k) }} exit={{ opacity: 0, x: -120, transition: frames(4) }}
              transition={{ ...frames(6, 0, CURVE_UP3), x: frames(6, entered ? 0 : 6 + k) }}
              onMouseMove={e => { if ((e.movementX || e.movementY) && h.id !== item?.id) pick(first + k, false); }}
              style={{ position: "absolute", left: ROW.x, top: 0, width: ROW.w, height: ROW.h + (h.id === opened ? ROW.more : 0) }}
            >
              <Row
                habit={h} day={day} today={today} on={h.id === item?.id} open={h.id === opened} color={colorOf(h.stat)} stat={data.stats.find(s => s.id === h.stat)?.name ?? "—"} confirming={confirming && h.id === item?.id}
                onToggle={() => toggle(h)} onOpen={() => details(h)} onDay={goTo} onEdit={() => openForm(h)} onRemove={remove} onKeep={() => { setConfirming(false); playSfx(SFX.move); }}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {list.length > VISIBLE && (
        <div style={{ position: "absolute", left: 16, top: ROW.y, width: 13, height: VISIBLE * (ROW.h + ROW.gap) - ROW.gap, background: "#03031f" }}>
          <motion.div initial={false} animate={{ top: `${(first / list.length) * 100}%` }} transition={frames(5)} style={{ position: "absolute", left: 3, right: 3, height: `${(VISIBLE / list.length) * 100}%`, background: "#fff" }} />
        </div>
      )}

      {/* Always at hand, under the last one */}
      {ready && list.length > 0 && (
        <motion.button
          type="button" onMouseDown={stay} onClick={() => openForm("new")} initial={{ x: -1000, y: top(shown.length) }} animate={{ x: 0, y: top(shown.length) }} whileHover={{ x: 14 }} whileTap={{ scale: 0.97 }}
          transition={{ ...frames(6, 0, CURVE_UP3), x: frames(6, entered ? 0 : 7 + shown.length) }}
          style={{ position: "absolute", left: ROW.x, top: 0, width: 420, height: 56, border: "none", clipPath: SHAPE, background: "rgba(10,10,58,0.78)", color: CYAN, textAlign: "left", paddingLeft: 36, cursor: "pointer", fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 29 }}
        >
          <span style={{ fontFamily: GEO, fontWeight: 900, fontSize: 40, lineHeight: "40px", verticalAlign: "-5px", marginRight: 24 }}>+</span>Nuevo hábito
        </motion.button>
      )}
      {!list.length && (
        <div style={{ position: "absolute", left: ROW.x, top: ROW.y, width: ROW.w, height: ready ? 400 : 130, background: PANEL, clipPath: "polygon(0 0, 100% 0, 95% 100%, 0 100%)" }}>
          <Empty status={status} x={44} y={28} width={800}>Todavía no hay rutina. Empezá con una de estas, o creá la tuya:</Empty>
          {ready && (
            <div style={{ position: "absolute", left: 52, top: 138, width: 780, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 22px" }}>
              {IDEAS.map(i => <Choice key={i.name} on={false} onClick={() => openForm("new", i)} style={{ fontSize: 31, padding: "12px 10px" }}>{i.name}</Choice>)}
              <Choice on onClick={() => openForm("new")} style={{ fontSize: 31, padding: "12px 10px", gridColumn: "1 / 3" }}>+ Crear el mío</Choice>
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {gone && <Undo key={gone.habit.id} name={gone.habit.name} onUndo={undo} />}
      </AnimatePresence>

      {/* Social stats */}
      <motion.div
        onClick={openSocial} role="button" aria-label="Ver estadísticas sociales"
        initial={{ opacity: 0, y: 80 }} animate={{ opacity: 1, y: 0 }} transition={frames(8, 8)}
        style={{ cursor: "pointer", position: "absolute", left: 1080, bottom: 172, width: 800, display: "flex", flexWrap: "wrap", gap: "12px 34px", padding: "18px 30px", background: "rgba(6,6,62,0.72)", clipPath: "polygon(2.5% 0, 100% 0, 97.5% 100%, 0 100%)" }}
      >
        {data.stats.map((s, i) => <StatBar key={s.id} index={i} stat={s} points={pointsOf(data, s)} color={STAT_COLORS[i]} width={(740 - 34 * (columns - 1)) / columns} />)}
      </motion.div>

      {won && Array.from({ length: won.notes }, (_, i) => <Note key={won.id + i} i={i} />)}
      <AnimatePresence mode="wait">{news[0] && !social && !won && <Banner key={news[0].id} news={news[0]} />}</AnimatePresence>

      <Guide
        text={!list.length ? "¿Con qué empezamos?" : day !== today ? `¿Qué hiciste el ${LONG_NAMES[weekday(day)]} ${dateOf(day)}?` : left ? (left === 1 ? "Te queda 1 para hoy" : `Te quedan ${left} para hoy`) : due.length ? "¡Todo listo por hoy!" : "Hoy descansás"}
        keys={[
          ...(item ? [["↵", item.done.includes(day) ? "Desmarcar" : "Cumplido", check]] as [string, string, () => void][] : []),
          ["N", "Nuevo", () => openForm("new")],
          ["← →", "Día"],
          ...(item ? [["D", "Detalle", () => details(item)]] as [string, string, () => void][] : []),
          ["X", "Est. sociales", openSocial],
          ["ESC", "Volver"],
        ]}
      />

      <AnimatePresence>
        {social && <SocialStats data={data} rise={social.rise} onClose={() => { setSocial(null); playSfx(SFX.close); }} />}
      </AnimatePresence>

      <AnimatePresence>
        {form && <HabitForm habit={form === "new" ? undefined : form} idea={idea} stats={data.stats} today={today} onSave={save} onCancel={() => { setForm(null); playSfx(SFX.close); }} />}
      </AnimatePresence>
    </Camp>
  );
}
