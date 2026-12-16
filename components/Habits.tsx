"use client";

// HÁBITOS: the daily routine. Each habit done adds points to a social stat.

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MAX_STATS, daysOf, isDue, levelName, levelOf, newId, pointsOf, streakOf, weekOf, weekRate, type Habit, type HabitData, type Stat } from "@/data/registro";
import { habits } from "./almacen";
import { CYAN, Camp, Guide, Txt, WATER, heading, poly } from "./camp";
import type { HeroScene } from "./heroEngine";
import { frames } from "./p3r";
import { Choice, Empty, FIELD, Field, NAVY, PINK, RED, Sheet, Unsaved, useKeys, useToday } from "./registro";
import { FONT, GEO, SFX, playSfx } from "./shared";
import SocialStats, { statIcon, statNumber } from "./SocialStats";

const VISIBLE = 7;
const ROW = { x: 46, y: 214, w: 930, h: 92, step: 106 };
const SHAPE = "polygon(0 0, 100% 0, 97% 100%, 0 100%)";
const DAYS = ["L", "M", "X", "J", "V", "S", "D"];
const STAT_COLORS = ["#12f2ff", "#ffee33", "#ff7fe0", "#7dffa0", "#ffa14a", "#c9b6ff"];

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

function HabitForm({ habit, stats, today, onSave, onCancel }: {
  habit?: Habit; stats: Stat[]; today: string; onSave: (d: Draft) => void; onCancel: () => void;
}) {
  const [name, setName]       = useState(habit?.name ?? "");
  const [stat, setStat]       = useState(habit?.stat ?? stats[0]?.id ?? "nueva");
  const [newStat, setNewStat] = useState("");
  const [points, setPoints]   = useState(habit?.points ?? 1);
  const [days, setDays]       = useState(habit ? daysOf(habit, today) : [0, 1, 2, 3, 4, 5, 6]);

  const toggle = (d: number) => setDays(all => (all.includes(d) ? all.filter(x => x !== d) : [...all, d].sort()));
  const save = () => { if (name.trim() && days.length && (stat !== "nueva" || newStat.trim())) onSave({ name: name.trim(), stat, newStat: newStat.trim(), points, days }); };

  return (
    <Sheet title={habit ? "EDITAR HÁBITO" : "NUEVO HÁBITO"} onSave={save} onCancel={onCancel}>
      <Field label="¿QUÉ QUERÉS HACER?"><input value={name} onChange={e => setName(e.target.value)} maxLength={60} style={FIELD} placeholder="—" /></Field>
      <Field label="¿QUÉ DÍAS?">
        <div style={{ display: "flex", gap: 10 }}>{DAYS.map((d, i) => <Choice key={d} on={days.includes(i)} onClick={() => toggle(i)}>{d}</Choice>)}</div>
        <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
          <Choice on={days.length === 7} onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])}>Todos los días</Choice>
          <Choice on={days.join() === "0,1,2,3,4"} onClick={() => setDays([0, 1, 2, 3, 4])}>Lunes a viernes</Choice>
          <Choice on={days.join() === "0,2,4"} onClick={() => setDays([0, 2, 4])}>Lun · Mié · Vie</Choice>
        </div>
      </Field>
      <Field label="¿QUÉ ESTADÍSTICA SUBE?">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {stats.map((s, i) => <Choice key={s.id} on={s.id === stat} color={STAT_COLORS[i]} onClick={() => setStat(s.id)} style={{ flex: "1 0 28%" }}>{s.name}</Choice>)}
          {stats.length < MAX_STATS && <Choice on={stat === "nueva"} color="#fff" onClick={() => setStat("nueva")} style={{ flex: "1 0 28%" }}>+ Otra</Choice>}
        </div>
        {stat === "nueva" && <input autoFocus value={newStat} onChange={e => setNewStat(e.target.value)} maxLength={16} placeholder="Nombre de la estadística" style={{ ...FIELD, marginTop: 12 }} />}
      </Field>
      <Field label="¿CUÁNTO SUMA CADA VEZ?">
        <div style={{ display: "flex", gap: 10 }}>{[1, 2, 3].map(n => <Choice key={n} on={n === points} onClick={() => setPoints(n)}>+{n}</Choice>)}</div>
      </Field>
    </Sheet>
  );
}

// ── PIECES ────────────────────────────────────────────────────────────────────

function Row({ habit, today, on, color, stat, confirming, onToggle }: {
  habit: Habit; today: string; on: boolean; color: string; stat: string; confirming: boolean; onToggle: (day: string) => void;
}) {
  const done = habit.done.includes(today), due = isDue(habit, today), streak = streakOf(habit, today);
  const ink = on ? "#000" : "#fff", paper = on ? "#fff" : "#0a0a3a";
  return (
    <>
      {on && <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={frames(5)} style={{ position: "absolute", left: 9, top: -7, width: ROW.w, height: ROW.h, clipPath: SHAPE, background: RED }} />}
      <div style={{ position: "absolute", inset: 0, clipPath: SHAPE, background: paper }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 14, background: color }} />
        {/* Check-in */}
        <div
          role="checkbox" aria-checked={done} aria-label={habit.name}
          onClick={e => { e.stopPropagation(); if (due || done) onToggle(today); }}
          style={{ position: "absolute", left: 36, top: 18, width: 58, height: 56, transform: "skewX(-12deg)", background: done ? color : "transparent", border: `4px solid ${done ? ink : due ? (on ? "#000" : color) : "#6d70a8"}`, opacity: due || done ? 1 : 0.5 }}
        >
          <AnimatePresence>
            {done && (
              <motion.svg initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={frames(5)} viewBox="0 0 50 48" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                <polygon points="6,24 14,16 22,26 42,4 48,12 23,43" fill="#05042e" />
              </motion.svg>
            )}
          </AnimatePresence>
        </div>
        <Txt size={habit.name.length > 22 ? 33 : 40} color={confirming ? RED : ink} style={{ position: "absolute", left: 120, top: habit.name.length > 22 ? 7 : 1, lineHeight: 1.3, maxWidth: 490, overflow: "hidden", textOverflow: "ellipsis" }}>
          {confirming ? "¿Borrar? Supr otra vez" : habit.name}
        </Txt>
        <span style={{ position: "absolute", left: 120, top: 53, whiteSpace: "nowrap", fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 25, color: on ? "#333" : color }}>
          {stat} +{habit.points}{!due && !done && <span style={{ color: on ? "#777" : "#8f93d8" }}> · hoy no toca</span>}
        </span>
        {/* The week; past days can be corrected with a click */}
        <div style={{ position: "absolute", left: 545, top: 25, display: "flex", gap: 6 }}>
          {weekOf(today).map((day, i) => {
            const ok = habit.done.includes(day), planned = isDue(habit, day), past = day <= today;
            return (
              <span
                key={day} onClick={e => { e.stopPropagation(); if (past && (planned || ok || day < habit.plan[0].from)) onToggle(day); }}
                style={{
                  width: 30, height: 42, transform: "skewX(-12deg)", textAlign: "center", lineHeight: "40px", fontFamily: FONT, fontWeight: 800, fontSize: 23,
                  background: ok ? color : planned && past && day !== today ? (on ? "#ddd" : "#24246b") : "transparent",
                  color: ok ? "#05042e" : planned ? ink : on ? "#b5b5b5" : "#4b4fa0",
                  border: `2px solid ${day === today ? (on ? "#000" : "#fff") : "transparent"}`,
                }}
              >{DAYS[i]}</span>
            );
          })}
        </div>
        <div style={{ position: "absolute", right: 48, top: 4, width: 90, textAlign: "center", color: streak ? (on ? RED : "#ffee33") : on ? "#aaa" : "#6d70a8" }}>
          <motion.div key={streak} initial={{ scale: 1.7 }} animate={{ scale: 1 }} transition={frames(6)} style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 48, lineHeight: "54px", letterSpacing: -3 }}>{streak}</motion.div>
          <div style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 20, lineHeight: "20px" }}>RACHA</div>
        </div>
      </div>
    </>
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

interface News { id: string; text: string; detail?: string; color: string }

/** Parallelogram that slides in when something is achieved. */
function Banner({ news }: { news: News }) {
  const big = !!news.detail;
  return (
    <motion.div
      initial={{ x: 1000 }} animate={{ x: 0 }} exit={{ x: 1000 }} transition={frames(7)}
      style={{ position: "absolute", right: -60, top: big ? 420 : 560, zIndex: 20, pointerEvents: "none" }}
    >
      <div style={{ position: "absolute", inset: 0, transform: "translate(-14px, 12px) skewX(-14deg)", background: big ? PINK : RED }} />
      <div style={{ position: "relative", transform: "skewX(-14deg)", background: big ? NAVY : "#fff", border: big ? "5px solid #fff" : undefined, padding: big ? "18px 130px 18px 60px" : "8px 120px 8px 44px" }}>
        <div style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: big ? 68 : 46, letterSpacing: -3, color: big ? "#fff" : "#000", whiteSpace: "nowrap" }}>{news.text}</div>
        {news.detail && <div style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 36, color: news.color }}>{news.detail}</div>}
      </div>
    </motion.div>
  );
}

// ── SCREEN ────────────────────────────────────────────────────────────────────

export default function Habits() {
  const { data, status } = habits.use();
  const today = useToday();
  const [chosen, setChosen] = useState<string | null>(null);
  const [form, setForm]     = useState<"new" | Habit | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [news, setNews]     = useState<News[]>([]);
  const [social, setSocial] = useState<{ rise?: { stat: string; from: number } } | null>(null);

  // Banners leave one at a time
  useEffect(() => {
    if (!news.length || social) return;
    const t = setTimeout(() => setNews(n => n.slice(1)), news[0].detail ? 2200 : 1000);
    return () => clearTimeout(t);
  }, [news, social]);

  // What is due today goes first
  const list = [...data.habits].sort((a, b) => Number(isDue(b, today)) - Number(isDue(a, today)));
  const active = Math.max(0, list.findIndex(h => h.id === chosen));
  const item = list[active] as Habit | undefined;
  const first = Math.max(0, Math.min(active - VISIBLE + 1, list.length - VISIBLE));
  const ready = status === "listo" || status === "sin guardar";

  const due  = data.habits.filter(h => isDue(h, today));
  const left = due.filter(h => !h.done.includes(today)).length;
  const week = weekRate(data.habits, today);
  const colorOf = (id: string) => STAT_COLORS[Math.max(0, data.stats.findIndex(s => s.id === id))];

  const pick = (i: number) => {
    const next = list[(i + list.length) % list.length];
    if (next && next.id !== item?.id) { setChosen(next.id); setConfirming(false); playSfx(SFX.move); }
  };

  const toggle = (habit: Habit, day: string) => {
    if (!ready) return;
    const was = habit.done.includes(day);
    const next: HabitData = {
      ...data,
      habits: data.habits.map(h => (h.id === habit.id ? { ...h, done: was ? h.done.filter(d => d !== day) : [...h.done, day].sort() } : h)),
    };
    habits.update(() => next);
    setChosen(habit.id); setConfirming(false);
    if (was) { playSfx(SFX.close); return; }
    playSfx(SFX.select);

    const stat = data.stats.find(s => s.id === habit.stat);
    if (!stat) return;
    const color = colorOf(stat.id), before = levelOf(pointsOf(data, stat)).level, after = levelOf(pointsOf(next, stat)).level;
    const add: News[] = [{ id: newId(), text: `+${habit.points} ${stat.name.toUpperCase()}`, color }];
    if (day === today && left === 1 && isDue(habit, today)) add.push({ id: newId(), text: "¡RUTINA COMPLETA!", detail: "Terminaste todo lo de hoy", color: CYAN });
    // A new level is celebrated on the stats screen, like in the game
    if (after > before) setSocial({ rise: { stat: stat.id, from: before } });
    setNews(after > before ? add.slice(1) : add);
  };
  const openSocial = () => { setSocial({}); playSfx(SFX.select); };
  const check = () => { if (item && (isDue(item, today) || item.done.includes(today))) toggle(item, today); };

  const openForm = (what: "new" | Habit | undefined) => { if (what && ready) { setConfirming(false); setForm(what); playSfx(SFX.select); } };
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
    if (!item) return;
    if (!confirming) { setConfirming(true); playSfx(SFX.move); return; }
    // The points it gave are kept
    habits.update(all => ({
      stats: all.stats.map(s => (s.id === item.stat ? { ...s, saved: s.saved + item.points * item.done.length } : s)),
      habits: all.habits.filter(h => h.id !== item.id),
    }));
    setChosen(list[active + 1]?.id ?? list[active - 1]?.id ?? null);
    setConfirming(false); playSfx(SFX.close);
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
  });

  const columns = Math.min(3, Math.max(1, data.stats.length));

  return (
    <Camp water="habilidad" colors={WATER} hero={SCENE}>
      <Unsaved status={status} />

      {/* Today and this week */}
      <motion.div initial={{ x: -800 }} animate={{ x: 0 }} transition={frames(8, 4)} style={{ position: "absolute", left: 46, top: 48, display: "flex", height: 116, alignItems: "stretch", transform: "skewX(-12deg)" }}>
        {[
          { label: "HOY", value: `${due.length - left}/${due.length}`, done: due.length > 0 && !left },
          { label: "ESTA SEMANA", value: week === undefined ? "—" : `${Math.round(week * 100)}%`, done: week === 1 },
          { label: "MEJOR RACHA", value: String(Math.max(0, ...data.habits.map(h => streakOf(h, today)))), done: false },
        ].map((box, i) => (
          <div key={box.label} style={{ background: i ? "#0a0a3a" : "#fff", boxShadow: i ? undefined : `10px 0 0 ${RED}`, marginRight: i ? 10 : 20, padding: "8px 34px", color: i ? "#fff" : "#000", minWidth: 220 }}>
            <div style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 24, color: i ? CYAN : "#1f3df0" }}>{box.label}</div>
            <div style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 60, lineHeight: "62px", letterSpacing: -3, color: box.done ? (i ? "#7dffa0" : "#00a860") : undefined }}>{box.value}</div>
          </div>
        ))}
      </motion.div>

      {/* Habits */}
      {list.slice(first, first + VISIBLE).map((h, k) => (
        <motion.div
          key={h.id}
          initial={{ x: -1000 }} animate={{ x: 0 }} transition={frames(6, 5 + k)}
          onMouseMove={e => { if (e.movementX || e.movementY) { if (h.id !== item?.id) pick(first + k); } }} onClick={() => setChosen(h.id)}
          style={{ position: "absolute", left: ROW.x, top: ROW.y + k * ROW.step, width: ROW.w, height: ROW.h, cursor: "pointer" }}
        >
          <Row habit={h} today={today} on={h.id === item?.id} color={colorOf(h.stat)} stat={data.stats.find(s => s.id === h.stat)?.name ?? "—"} confirming={confirming && h.id === item?.id} onToggle={day => toggle(h, day)} />
        </motion.div>
      ))}
      {list.length > VISIBLE && (
        <div style={{ position: "absolute", left: 16, top: ROW.y, width: 15, height: ROW.step * VISIBLE - 14, background: "#03031f" }}>
          <div style={{ position: "absolute", left: 4, right: 4, top: `${(first / list.length) * 100}%`, height: `${(VISIBLE / list.length) * 100}%`, background: "#fff" }} />
        </div>
      )}
      {!list.length && (
        <div style={{ position: "absolute", left: ROW.x, top: ROW.y, width: ROW.w, height: 190, background: "#0a0a3a", clipPath: SHAPE }}>
          <Empty status={status} x={44} y={34} width={800}>Todavía no hay rutina. Apretá N para crear tu primer hábito y elegir qué estadística sube.</Empty>
        </div>
      )}

      {/* Social stats */}
      <motion.div
        onClick={openSocial} role="button" aria-label="Ver estadísticas sociales"
        initial={{ opacity: 0, y: 80 }} animate={{ opacity: 1, y: 0 }} transition={frames(8, 8)}
        style={{ cursor: "pointer", position: "absolute", left: 1080, bottom: 172, width: 800, display: "flex", flexWrap: "wrap", gap: "12px 34px", padding: "18px 30px", background: "rgba(6,6,62,0.72)", clipPath: "polygon(2.5% 0, 100% 0, 97.5% 100%, 0 100%)" }}
      >
        {data.stats.map((s, i) => <StatBar key={s.id} index={i} stat={s} points={pointsOf(data, s)} color={STAT_COLORS[i]} width={(740 - 34 * (columns - 1)) / columns} />)}
      </motion.div>

      <AnimatePresence mode="wait">{news[0] && !social && <Banner key={news[0].id} news={news[0]} />}</AnimatePresence>

      <Guide
        text={!list.length ? "¿Con qué empezamos?" : left ? (left === 1 ? "Te queda 1 para hoy" : `Te quedan ${left} para hoy`) : "¿Qué hiciste hoy?"}
        keys={[
          ...(item ? [["↵", item.done.includes(today) ? "Desmarcar" : "Cumplido", check]] as [string, string, () => void][] : []),
          ["N", "Nuevo", () => openForm("new")],
          ...(item ? [["E", "Editar", () => openForm(item)]] as [string, string, () => void][] : []),
          ["X", "Est. sociales", openSocial],
          ["ESC", "Volver"],
        ]}
      />

      <AnimatePresence>
        {social && <SocialStats data={data} rise={social.rise} onClose={() => { setSocial(null); playSfx(SFX.close); }} />}
      </AnimatePresence>

      <AnimatePresence>
        {form && <HabitForm habit={form === "new" ? undefined : form} stats={data.stats} today={today} onSave={save} onCancel={() => { setForm(null); playSfx(SFX.close); }} />}
      </AnimatePresence>
    </Camp>
  );
}
