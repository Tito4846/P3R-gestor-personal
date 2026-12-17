"use client";

// PROYECTOS, drawn like the game's MISIÓN screen: each project is a mission and its steps are ticked off.

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { openLink } from "@/data/portfolio";
import { addDays, daysBetween, parse } from "@/data/fechas";
import { newId, projectState, type Project, type ProjectState, type Task } from "@/data/registro";
import type { HeroScene } from "./heroEngine";
import { projects } from "./almacen";
import { AMRYS, CYAN, Camp, Cursor, Digits, Guide, Piece, TabKey, Txt, WATER, heading, poly } from "./camp";
import { CURVE_UP3, frames } from "./p3r";
import { Choice, Empty, FIELD, Field, NAVY, PINK, Sheet, Small, Undo, Unsaved, stay, useKeys, useToday } from "./registro";
import { FONT, GEO, SFX, playSfx } from "./shared";

const GREEN = "#7dffa0", YELLOW = "#ffee33", RED = "#ff176f", PLATE = "#68fcfa", INK = "#0a0a3c", SOON = "#ff8fa8";

// Piece with the word, color of its plate, and place when they are sorted by it
const STATES: Record<ProjectState, { id: string; color: string; order: number }> = {
  informar:    { id: "0914", color: GREEN,     order: 0 },
  caducada:    { id: "0916", color: SOON,      order: 1 },
  progreso:    { id: "0913", color: YELLOW,    order: 2 },
  disponible:  { id: "0912", color: PLATE,     order: 3 },
  suspendida:  { id: "0919", color: "#9aa0d8", order: 4 },
  desconocida: { id: "0920", color: "#c9b6ff", order: 5 },
  completada:  { id: "0915", color: GREEN,     order: 6 },
};

const TABS: { label: string; has: (p: Project) => boolean }[] = [
  { label: "En marcha",   has: p => p.status === "abierto" || p.status === "pausado" },
  { label: "Ideas",       has: p => p.status === "idea" },
  { label: "Completados", has: p => p.status === "completado" },
];
const IDEAS = 1, TAB = { x: 496, w: 210 };
const tabOf = (p: Project) => TABS.findIndex(t => t.has(p));

const SORTS = [{ label: "estado", x: 1203 }, { label: "fecha", x: 1008 }, { label: "número", x: 165 }];

const VISIBLE = 5, STEPS = 5;
const ROW_Y = (i: number) => 265 + i * 60;
const STEP = { x: 226, y: 630, w: 700, h: 50 };

const LABEL: React.CSSProperties = { fontFamily: FONT, fontStyle: "italic", fontWeight: 800 };
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const doneOf = (p: Project) => p.tasks.filter(t => t.done).length;
const short = (day: string) => `${parse(day).getDate()}/${parse(day).getMonth() + 1}`;
const until = (day: string, today: string) => {
  const n = daysBetween(today, day);
  return n === 0 ? "Vence hoy" : n === 1 ? "Vence mañana" : n > 0 ? `Quedan ${n} días` : n === -1 ? "Venció ayer" : `Venció hace ${-n} días`;
};
/** First row shown: it only moves when the chosen one would be left out. */
const windowOf = (from: number, at: number, total: number, size: number) => Math.max(0, Math.min(Math.max(from, at - size + 1), at, total - size));

/** "github.com/algo" → "https://github.com/algo"; undefined if it is not a web address. */
const webLink = (text: string) => {
  const clean = text.trim();
  if (!clean) return "";
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(clean) ? clean : `https://${clean}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") || url.hostname === "localhost" ? url.href : undefined;
  } catch { return undefined; }
};

// Lines of the grid behind the list, and the dots where they cross
const LINES = [
  [-40, 215, 985, -10], [100, 610, 1200, 400], [150, 1070, 1500, 800],
  [60, 20, 300, 1180], [505, -20, 725, 1080], [960, -10, 1190, 1090],
];
const DOTS = [[97, 183], [539, 88], [965, 2], [619, 521], [1054, 432], [273, 1043], [1142, 868]];

const PANEL: [number, number][] = [[-18, 202], [1231, -51], [1529, 1600], [265, 1600]];

const SCENE: HeroScene = {
  intro: "CampQUEST", loop: "CampQUESTLoop", dim: 0.6, chair: true,
  boardFrom: [-500, 0],
  board: ctx => {
    poly(ctx, "#fff", [[-123, 200], [650, 0], [2200, -400], [1231, -51], [-18, 202], [169, 1125]]);
    heading(ctx, "PROYECTOS", { x: 22, y: 262, size: 215, width: 900, angle: -11.5, color: "#b3b3b3" });
    ctx.beginPath();
    PANEL.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = "rgba(25,26,119,0.94)";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = ctx.fillStyle = "#0a0a40";
    ctx.lineWidth = 3;
    for (const [a, b, c, d] of LINES) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
    for (const [x, y] of DOTS) { ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fill(); }
    ctx.restore();
    poly(ctx, "rgba(8,8,60,0.55)", [[380, -1000], [780, 0], [870, 190], [1060, 190], [1465, 0], [3590, -1000]]);
  },
};

// ── FORM ──────────────────────────────────────────────────────────────────────

type Draft = Omit<Project, "id">;

/** The steps as they were written, keeping the ticks of the ones that were there. */
const tasksFrom = (text: string, old: Task[]): Task[] => {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean), left = [...old];
  const same = lines.map(l => { const i = left.findIndex(t => t.text === l); return i < 0 ? undefined : left.splice(i, 1)[0]; });
  // One that was only reworded is still the same step
  return lines.map((l, i) => {
    const was = same[i] ?? (lines.length === old.length && left.includes(old[i]) ? old[i] : undefined);
    return was ? { ...was, text: l } : { id: newId(), text: l, done: false };
  });
};

function ProjectForm({ project, idea, today, onSave, onCancel }: { project?: Project; idea: boolean; today: string; onSave: (d: Draft) => void; onCancel: () => void }) {
  const [name, setName]         = useState(project?.name ?? "");
  const [status, setStatus]     = useState<Project["status"]>(project?.status ?? (idea ? "idea" : "abierto"));
  const [deadline, setDeadline] = useState(project?.deadline ?? "");
  const [steps, setSteps]       = useState(project?.tasks.map(t => t.text).join("\n") ?? "");
  const [url, setUrl]           = useState(project?.url ?? "");
  const [tries, setTries]       = useState(0);      // saving with something missing says what it is

  const link = webLink(url);
  const missing = !name.trim() ? "name" : link === undefined ? "url" : undefined;
  const save = () => {
    if (missing) { setTries(n => n + 1); playSfx(SFX.close); return; }
    onSave({ name: name.trim(), status, deadline: deadline || undefined, tasks: tasksFrom(steps, project?.tasks ?? []), url: link ?? "" });
  };
  const warn = (what: typeof missing, text: string) => tries > 0 && missing === what && (
    <motion.div key={tries} role="alert" initial={{ x: -24 }} animate={{ x: [-24, 16, -8, 0] }} transition={frames(8)} style={{ ...LABEL, marginTop: 6, fontSize: 25, color: "#ff7d95" }}>{text}</motion.div>
  );
  const dates = [["Sin fecha", ""], ["En 1 semana", addDays(today, 7)], ["En 1 mes", addDays(today, 30)]];

  return (
    <Sheet title={project ? "EDITAR PROYECTO" : "NUEVO PROYECTO"} width={920} onSave={save} onCancel={onCancel}>
      <Field label="¿CÓMO SE LLAMA?">
        <input value={name} onChange={e => setName(e.target.value)} maxLength={60} style={FIELD} placeholder="Escribilo acá" />
        {warn("name", "Ponele un nombre")}
      </Field>
      {(!project || project.status === "idea") && (
        <Field label="¿QUÉ ES?">
          <div style={{ display: "flex", gap: 14 }}>
            <Choice on={status === "abierto"} onClick={() => setStatus("abierto")}>Lo empiezo ahora</Choice>
            <Choice on={status === "idea"} color="#c9b6ff" onClick={() => setStatus("idea")}>Es una idea para después</Choice>
          </div>
        </Field>
      )}
      <Field label="¿QUÉ HAY QUE HACER? (UNA TAREA POR LÍNEA)">
        <textarea value={steps} onChange={e => setSteps(e.target.value)} rows={4} style={{ ...FIELD, display: "block", fontSize: 28, lineHeight: 1.3, resize: "none" }} placeholder={"Primera tarea\nSegunda tarea"} />
      </Field>
      <Field label="¿PARA CUÁNDO?">
        <div style={{ display: "flex", gap: 14, alignItems: "stretch" }}>
          <input type="date" aria-label="Fecha límite" value={deadline} onChange={e => setDeadline(e.target.value)} style={{ ...FIELD, width: 260, fontSize: 26 }} />
          {dates.map(([label, day]) => <Choice key={label} on={deadline === day} onClick={() => setDeadline(day)}>{label}</Choice>)}
        </div>
      </Field>
      <Field label="ENLACE (SI TIENE)">
        <input value={url} onChange={e => setUrl(e.target.value)} style={{ ...FIELD, fontSize: 28 }} placeholder="github.com/…" />
        {warn("url", "Ese enlace no parece una página web")}
      </Field>
    </Sheet>
  );
}

// ── PIECES ────────────────────────────────────────────────────────────────────

/** Bar of slanted cells, one per step (a single one if there are too many). */
function Progress({ done, total, height, color, empty }: { done: number; total: number; height: number; color: string; empty: string }) {
  const cells = total > 12 ? 1 : Math.max(1, total);
  return (
    <div style={{ display: "flex", gap: 4 }}>
      {Array.from({ length: cells }, (_, i) => (
        <div key={i} style={{ flex: 1, height, transform: "skewX(-20deg)", background: empty, overflow: "hidden" }}>
          <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: !total ? 0 : cells === 1 ? done / total : Number(i < done) }} transition={frames(7, 0, CURVE_UP3)} style={{ height: "100%", background: color, transformOrigin: "left" }} />
        </div>
      ))}
    </div>
  );
}

function Step({ task, on, onToggle, onRemove }: { task: Task; on: boolean; onToggle: () => void; onRemove: () => void }) {
  return (
    <motion.div
      role="checkbox" aria-checked={task.done} aria-label={task.text} title={task.text.length > 45 ? task.text : undefined} onClick={onToggle} initial="rest" animate="rest" whileHover="over" whileTap={{ scale: 0.985 }}
      style={{ position: "relative", height: STEP.h - 6, display: "flex", alignItems: "center", gap: 20, padding: "0 14px", cursor: "pointer" }}
    >
      <motion.div variants={{ rest: { opacity: on ? 1 : 0 }, over: { opacity: on ? 1 : 0.45 } }} transition={frames(4)} style={{ position: "absolute", inset: 0, transform: "skewX(-12deg)", background: "rgba(31,224,255,0.24)", borderLeft: `7px solid ${CYAN}` }} />
      <div style={{ position: "relative", width: 30, height: 30, flexShrink: 0, transform: "skewX(-12deg)", border: `3px solid ${task.done ? GREEN : "#fff"}`, background: task.done ? GREEN : "transparent", transition: "background 0.15s" }}>
        <AnimatePresence initial={false}>
          {task.done && (
            <motion.svg key="tick" initial={{ scale: 2.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={frames(6)} viewBox="0 0 50 48" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
              <polygon points="6,24 14,16 22,26 42,4 48,12 23,43" fill={INK} />
            </motion.svg>
          )}
        </AnimatePresence>
      </div>
      <div style={{ position: "relative", flex: 1, minWidth: 0 }}>
        {/* The line goes inside the text, so it is as long as it is */}
        <Txt size={32} color={task.done ? "#8f97dd" : "#fff"} style={{ position: "relative", maxWidth: 640, overflow: "hidden", textOverflow: "ellipsis", lineHeight: "44px", transition: "color 0.2s" }}>
          {task.text}
          <motion.span initial={false} animate={{ scaleX: task.done ? 1 : 0 }} transition={frames(7, 0, CURVE_UP3)} style={{ position: "absolute", left: 0, right: 0, top: 22, height: 4, background: GREEN, transformOrigin: "left" }} />
        </Txt>
      </div>
      <motion.button
        type="button" aria-label={`Borrar ${task.text}`} onMouseDown={stay} onClick={e => { e.stopPropagation(); onRemove(); }} variants={{ rest: { opacity: on ? 0.8 : 0 }, over: { opacity: 1 } }} transition={frames(4)}
        style={{ position: "relative", width: 34, height: 34, padding: 0, border: "none", background: "none", cursor: "pointer" }}
      >
        <svg viewBox="0 0 34 34" width="34" height="34"><path d="M9 9L25 25M25 9L9 25" stroke="#ff7d95" strokeWidth="5" /></svg>
      </motion.button>
    </motion.div>
  );
}

/** "¡Conseguida!" over its triangle, when a project is finished. */
function Achieved({ name }: { name: string }) {
  return (
    <motion.div role="status" exit={{ opacity: 0, x: 260 }} transition={frames(6)} style={{ position: "absolute", left: 480, top: 330, zIndex: 30, pointerEvents: "none" }}>
      <motion.div initial={{ scale: 0, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={frames(9, 0, CURVE_UP3)} style={{ position: "relative", width: 1000, height: 360 }}>
        <svg viewBox="0 0 1000 360" width="1000" height="360" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <polygon points="-50,185 1035,-35 820,405" fill={PINK} /><polygon points="0,170 1000,0 790,360" fill="#fff" />
        </svg>
        <motion.div initial={{ clipPath: "inset(-20% 100% -20% 0%)" }} animate={{ clipPath: "inset(-20% 0% -20% 0%)" }} transition={frames(14, 7)} style={{ position: "absolute", left: 340, top: 58 }}>
          <Piece id="mision/0948" w={520} h={191} color="#1f3df0" />
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} transition={frames(7, 14)} style={{ ...LABEL, position: "absolute", left: 330, top: 262, maxWidth: 520, padding: "4px 26px", transform: "skewX(-12deg)", background: NAVY, fontSize: 34, color: GREEN, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</motion.div>
      </motion.div>
    </motion.div>
  );
}

// ── SCREEN ────────────────────────────────────────────────────────────────────

/** What was just deleted, and where it was. */
interface Gone { id: string; name: string; project?: { value: Project; at: number }; task?: { of: string; value: Task; at: number } }
type Key = [key: string, label: string, action?: () => void];

export default function Projects() {
  const { data, status } = projects.use();
  const today = useToday();
  const [tab, setTab]         = useState(0);
  const [sort, setSort]       = useState(0);
  const [chosen, setChosen]   = useState<string | null>(null);
  const [scroll, setScroll]   = useState(0);
  const [inSteps, setInSteps] = useState(false);          // the keys move over the steps
  const [step, setStep]       = useState(0);              // after the last one comes "Agregar tarea"
  const [stepScroll, setStepScroll] = useState(0);
  const [adding, setAdding]   = useState(false);
  const [text, setText]       = useState("");
  const [form, setForm]       = useState<"new" | Project | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [gone, setGone]       = useState<Gone | null>(null);
  const [won, setWon]         = useState<{ id: string; name: string } | null>(null);
  const wheel = useRef(0);

  useEffect(() => { if (!gone) return; const t = setTimeout(() => setGone(null), 7000); return () => clearTimeout(t); }, [gone]);
  useEffect(() => { if (!won) return; const t = setTimeout(() => setWon(null), 2600); return () => clearTimeout(t); }, [won]);

  const ready = status === "listo" || status === "sin guardar";
  const byDate = (a: Project, b: Project) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999");
  const orderOf = (p: Project) => STATES[projectState(p, today)].order;
  const items = data.filter(TABS[tab].has).map((p, i) => ({ p, n: i + 1 }));
  if (sort < 2) items.sort((a, b) => (sort === 0 ? orderOf(a.p) - orderOf(b.p) : 0) || byDate(a.p, b.p));

  const active = Math.max(0, items.findIndex(x => x.p.id === chosen));
  const item = items[active]?.p as Project | undefined;
  const first = windowOf(scroll, active, items.length, VISIBLE);
  const total = item?.tasks.length ?? 0, done = item ? doneOf(item) : 0;
  const at = Math.min(step, total);
  const firstStep = windowOf(stepScroll, Math.min(at, total - 1), total, STEPS);
  const state = item && projectState(item, today);
  const running = item?.status === "abierto" || item?.status === "pausado";

  // ── moving around
  const select = (id: string | null) => { setChosen(id); setStep(0); setStepScroll(0); setAdding(false); setText(""); setConfirming(false); };
  const neighbour = () => items[active + 1]?.p.id ?? items[active - 1]?.p.id ?? null;
  const pick = (i: number) => {
    if (!items.length) return;
    const to = (i + items.length) % items.length;
    setInSteps(false);
    if (items[to].p.id === item?.id) return;
    select(items[to].p.id); setScroll(windowOf(first, to, items.length, VISIBLE)); playSfx(SFX.move);
  };
  const pickStep = (i: number) => {
    const to = (i + total + 1) % (total + 1);
    setStep(to); setStepScroll(windowOf(firstStep, Math.min(to, total - 1), total, STEPS)); playSfx(SFX.move);
  };
  const show = (i: number) => { setTab((i + TABS.length) % TABS.length); setScroll(0); setInSteps(false); select(null); playSfx(SFX.move); };
  const order = (i: number) => { setSort(i % SORTS.length); setScroll(0); if (item) setChosen(item.id); playSfx(SFX.move); };
  const enter = () => { if (item) { setInSteps(true); setStep(Math.max(0, item.tasks.findIndex(t => !t.done))); setConfirming(false); playSfx(SFX.select); } };

  // ── changing things
  const change = (id: string, by: (p: Project) => Project) => projects.update(all => all.map(p => (p.id === id ? by(p) : p)));
  const toggle = (task: Task) => {
    if (!item || !ready) return;
    change(item.id, p => ({ ...p, tasks: p.tasks.map(t => (t.id === task.id ? { ...t, done: !t.done } : t)) }));
    setChosen(item.id); setStep(item.tasks.indexOf(task)); setStepScroll(firstStep); setConfirming(false);
    playSfx(task.done ? SFX.close : SFX.select);
  };
  const startAdding = () => {
    if (!item || !ready || item.status === "completado") return;
    setChosen(item.id); setStep(total); setStepScroll(Math.max(0, total - STEPS)); setConfirming(false); setAdding(true); playSfx(SFX.select);
  };
  /** Enter writes it down and waits for the next one; with nothing written it is over. */
  const add = (more: boolean) => {
    const clean = text.trim();
    if (item && clean) {
      change(item.id, p => ({ ...p, tasks: [...p.tasks, { id: newId(), text: clean, done: false }] }));
      setText(""); setStep(total + 1); setStepScroll(Math.max(0, total + 1 - STEPS)); playSfx(SFX.select);
    }
    setAdding(more && !!clean);
  };
  const removeStep = (task: Task) => {
    if (!item || !ready) return;
    setChosen(item.id); setStep(item.tasks.indexOf(task)); setStepScroll(firstStep);
    setGone({ id: newId(), name: task.text, task: { of: item.id, value: task, at: item.tasks.indexOf(task) } });
    change(item.id, p => ({ ...p, tasks: p.tasks.filter(t => t.id !== task.id) })); playSfx(SFX.close);
  };
  /** Idea → running → finished → running again. */
  const advance = () => {
    if (!item || !ready) return;
    change(item.id, p => ({ ...p, status: running ? "completado" : "abierto" }));
    if (running) { setWon({ id: newId(), name: item.name }); setInSteps(false); select(neighbour()); playSfx(SFX.select); }
    else { show(0); setChosen(item.id); }
  };
  const pause = () => {
    if (!item || !ready || !running) return;
    change(item.id, p => ({ ...p, status: p.status === "pausado" ? "abierto" : "pausado" })); setChosen(item.id); playSfx(SFX.move);
  };
  const openForm = (what: "new" | Project | undefined) => { if (what && ready) { setConfirming(false); setAdding(false); setForm(what); playSfx(SFX.select); } };
  const save = (d: Draft) => {
    const editing = form === "new" || !form ? undefined : form, saved: Project = { ...d, id: editing?.id ?? newId() };
    projects.update(all => (editing ? all.map(p => (p.id === saved.id ? saved : p)) : [...all, saved]));
    setTab(tabOf(saved)); setForm(null); setInSteps(false); select(saved.id); playSfx(SFX.select);
  };
  const remove = () => {
    if (!item || !ready) return;
    if (!confirming) { setConfirming(true); setInSteps(false); playSfx(SFX.move); return; }
    setGone({ id: newId(), name: item.name, project: { value: item, at: data.indexOf(item) } });
    projects.update(all => all.filter(p => p.id !== item.id));
    select(neighbour()); playSfx(SFX.close);
  };
  const undo = () => {
    if (!gone) return;
    const { project, task } = gone;
    if (project) { projects.update(all => all.toSpliced(project.at, 0, project.value)); setTab(tabOf(project.value)); setInSteps(false); select(project.value.id); }
    if (task) change(task.of, p => ({ ...p, tasks: p.tasks.toSpliced(task.at, 0, task.value) }));
    setGone(null); playSfx(SFX.select);
  };
  const go = () => { if (item?.url) { playSfx(SFX.select); openLink(item.url); } };
  const act = () => { if (!inSteps) enter(); else if (item?.tasks[at]) toggle(item.tasks[at]); else startAdding(); };

  useKeys((key, e) => {
    if (form) return;
    if (key === "enter" || key === " ") { e.preventDefault(); if (!e.repeat) act(); }
    if (key === "arrowdown") { if (inSteps) pickStep(at + 1); else pick(active + 1); }
    if (key === "arrowup")   { if (inSteps) pickStep(at - 1); else pick(active - 1); }
    if (key === "arrowright" && !inSteps) enter();
    if (key === "arrowleft" && inSteps) { setInSteps(false); playSfx(SFX.close); }
    if (key === "q") show(tab - 1);
    if (key === "e") show(tab + 1);
    if (key === "x") order(sort + 1);
    if (e.repeat) return;
    if (key === "delete") { if (!inSteps) remove(); else if (item?.tasks[at]) removeStep(item.tasks[at]); }
    if (key === "n") { e.preventDefault(); openForm("new"); }   // or the letter would be typed in the form
    if (key === "a") { e.preventDefault(); startAdding(); }
    if (key === "m") { e.preventDefault(); openForm(item); }
    if (key === "c") advance();
    if (key === "p") pause();
    if (key === "o") go();
    if (key === "z") undo();
  });

  // Esc goes back one thing at a time, before the menu hears it
  const onEscape = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== "Escape" || form || (e.target as HTMLElement | null)?.tagName === "INPUT" || !(confirming || inSteps)) return;
    if (confirming) setConfirming(false); else setInSteps(false);
    e.stopImmediatePropagation(); playSfx(SFX.close);
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onEscape(e);
    window.addEventListener("keydown", listener, true);
    return () => window.removeEventListener("keydown", listener, true);
  }, []);

  /** One notch of the wheel at a time. */
  const notch = (e: React.WheelEvent, to: (by: number) => void) => {
    if (Math.abs(e.deltaY) > 20 && e.timeStamp - wheel.current > 110) { wheel.current = e.timeStamp; to(Math.sign(e.deltaY)); }
  };
  const scrollSteps = (by: number) => {
    if (total <= STEPS) return;
    const to = clamp(firstStep + by, 0, total - STEPS);
    setStepScroll(to); setStep(clamp(at, to, to + STEPS - 1));
  };

  const head = (name: string, x: number, by?: number) => (
    <div onClick={by === undefined ? undefined : () => order(by)} style={{ position: "absolute", left: x - 90, width: 180, top: 180, textAlign: "center", cursor: by === undefined ? undefined : "pointer", fontFamily: AMRYS, fontStyle: "italic", fontSize: 28, color: by === sort ? "#fff" : "#9a9cc4" }}>{name}</div>
  );

  return (
    <Camp water="mision" colors={WATER} hero={SCENE}>
      <Unsaved status={status} />

      {/* Tabs */}
      <motion.div initial={{ y: -160 }} animate={{ y: 0 }} transition={frames(8, 6)}>
        <TabKey k="Q" side="left" x={268} y={61} onClick={() => show(tab - 1)} />
        <TabKey k="E" side="right" x={1184} y={61} onClick={() => show(tab + 1)} />
        <div style={{ position: "absolute", left: TAB.x, top: 69, width: TAB.w * TABS.length, height: 57, borderRadius: 29, background: "#0b0d30" }} />
        <motion.div initial={false} animate={{ x: tab * TAB.w }} transition={frames(5, 0, CURVE_UP3)} style={{ position: "absolute", left: TAB.x, top: 69, width: TAB.w, height: 57, borderRadius: 29, background: "#fff" }} />
        {TABS.map((t, i) => {
          const n = data.filter(t.has).length;
          return (
            <div key={t.label} onClick={() => i !== tab && show(i)} style={{ position: "absolute", left: TAB.x + i * TAB.w, top: 69, width: TAB.w, height: 57, display: "flex", alignItems: "center", justifyContent: "center", gap: 9, cursor: "pointer", fontFamily: AMRYS, fontStyle: "italic", fontSize: 30, color: i === tab ? "#000" : "#fff" }}>
              {t.label}{n > 0 && <span style={{ ...LABEL, fontSize: 23, color: i === tab ? RED : CYAN }}>{n}</span>}
            </div>
          );
        })}
      </motion.div>

      {/* Column names; the blue triangle points at the one in use */}
      {items.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={frames(8, 8)}>
          <motion.div initial={false} animate={{ x: SORTS[sort].x - 73 }} transition={frames(6, 0, CURVE_UP3)} style={{ position: "absolute", left: 0, top: 168 }}>
            <Piece id="mision/0873" w={146} h={79} color="#086bff" />
          </motion.div>
          {head("N.º", 165, 2)}{head("Proyecto", 420)}{head("Avance", 838)}{head("Fecha límite", 1008, 1)}{head("Estado", 1203, 0)}
        </motion.div>
      )}

      {/* List */}
      <div onWheel={e => notch(e, by => pick(clamp(active + by, 0, items.length - 1)))}>
        {items.length > 0 && <Cursor x={76} y={ROW_Y(active - first) - 33} w={1265} h={66} red={RED} dx={0} dy={-9} />}
        <AnimatePresence>
          {items.slice(first, first + VISIBLE).map(({ p, n }, k) => {
            const on = p.id === item?.id, color = on ? "#000" : CYAN, s = projectState(p, today), plate = STATES[s], got = doneOf(p);
            const soon = p.deadline && p.status !== "completado" && daysBetween(today, p.deadline) <= 3;
            return (
              <motion.div
                key={p.id}
                initial={{ x: -120, y: ROW_Y(k) - 30, opacity: 0 }} animate={{ x: 0, y: ROW_Y(k) - 30, opacity: 1 }} exit={{ x: -140, opacity: 0, transition: frames(4) }} transition={{ ...frames(6, 0, CURVE_UP3), x: frames(6, k) }}
                onClick={() => pick(first + k)} onDoubleClick={() => openForm(p)}
                style={{ position: "absolute", left: 76, top: 0, width: 1265, height: 60, cursor: "pointer" }}
              >
                <div style={{ position: "absolute", right: 1265 - 108, top: 12 }}><Digits value={n} first={970} folder="mision" w={31} h={39} gap={-1} color={color} /></div>
                <Txt size={39} color={color} style={{ position: "absolute", left: 139, top: 2, lineHeight: 1.4, maxWidth: 645, overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</Txt>
                <div style={{ position: "absolute", left: 704, top: 9, width: 116, textAlign: "center" }}>
                  <div style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 25, lineHeight: "27px", letterSpacing: -1, color: on ? "#000" : "#fff" }}>{p.tasks.length ? `${got}/${p.tasks.length}` : "—"}</div>
                  <Progress done={got} total={p.tasks.length} height={9} color={on ? "#1f6bff" : plate.color} empty={on ? "#cfd3e6" : "rgba(255,255,255,0.18)"} />
                </div>
                <div style={{ position: "absolute", left: 842, width: 180, top: 7, textAlign: "center" }}>
                  {p.deadline
                    ? <Txt size={35} color={soon ? (on ? "#e00038" : SOON) : color} align="center">{short(p.deadline)}</Txt>
                    : <Piece id="mision/0878" w={44} h={41} color={color} style={{ margin: "2px auto" }} />}
                </div>
                <motion.div key={s} initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={frames(6)} style={{ position: "absolute", left: 1024, top: 8, width: 206, height: 46, borderRadius: 5, background: on ? "#000" : plate.color }}>
                  <Piece id={`mision/${plate.id}`} w={212} h={52} color={on ? plate.color : INK} style={{ position: "absolute", left: -2, top: -2 }} />
                </motion.div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {items.length > VISIBLE && (
          <div style={{ position: "absolute", left: 42, top: 238, width: 17, height: VISIBLE * 60 - 6, background: "#000" }}>
            <motion.div initial={false} animate={{ top: `${(first / items.length) * 100}%` }} transition={frames(5)} style={{ position: "absolute", left: 4, right: 4, height: `${(VISIBLE / items.length) * 100}%`, background: "#fff" }} />
          </div>
        )}
      </div>

      {/* Nothing yet */}
      {!items.length && (
        <div key={tab}>
          <Empty status={status} x={150} y={290} width={960}>
            {tab === 0 ? "No hay proyectos en marcha. Creá uno, anotá las tareas y andá tildándolas." : tab === IDEAS ? "Anotá acá lo que te gustaría hacer algún día. Cuando te decidas, lo empezás con un clic." : "Todavía no terminaste ninguno. Cuando completes un proyecto, queda guardado acá."}
          </Empty>
          {ready && tab <= IDEAS && <div style={{ position: "absolute", left: 160, top: 430, transform: "scale(1.35)", transformOrigin: "left top" }}><Small k="N" label={tab === IDEAS ? "Anotar una idea" : "Crear un proyecto"} color={CYAN} onClick={() => openForm("new")} /></div>}
        </div>
      )}

      {/* The chosen one: its steps, and what can be done with it */}
      {item && (
        <motion.div key={item.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={frames(6, 0, CURVE_UP3)}>
          <Piece id="mision/0939" w={374} h={56} color="#1fe0ff" style={{ position: "absolute", left: 210, top: 566 }} />
          <div style={{ position: "absolute", left: 350, top: 598, width: 576, height: 3, background: inSteps ? CYAN : "rgba(31,224,255,0.35)" }} />

          <div onWheel={e => notch(e, scrollSteps)} style={{ position: "absolute", left: STEP.x, top: STEP.y, width: STEP.w, height: STEP.h * (STEPS + 1) }}>
            <AnimatePresence initial={false}>
              {item.tasks.slice(firstStep, firstStep + STEPS).map((t, k) => (
                <motion.div key={t.id} initial={{ opacity: 0, x: -40, y: k * STEP.h }} animate={{ opacity: 1, x: 0, y: k * STEP.h }} exit={{ opacity: 0, x: -60, transition: frames(3) }} transition={frames(5, 0, CURVE_UP3)} style={{ position: "absolute", left: 0, top: 0, width: STEP.w }}>
                  <Step task={t} on={inSteps && at === firstStep + k} onToggle={() => toggle(t)} onRemove={() => removeStep(t)} />
                </motion.div>
              ))}
            </AnimatePresence>
            {total > STEPS && (
              <div style={{ position: "absolute", left: -24, top: 0, width: 10, height: STEP.h * STEPS - 6, background: "#05052e" }}>
                <motion.div initial={false} animate={{ top: `${(firstStep / total) * 100}%` }} transition={frames(5)} style={{ position: "absolute", left: 2, right: 2, height: `${(STEPS / total) * 100}%`, background: CYAN }} />
              </div>
            )}
            {item.status !== "completado" && (
              <motion.div initial={false} animate={{ y: Math.min(total, STEPS) * STEP.h }} transition={frames(5, 0, CURVE_UP3)} style={{ position: "absolute", left: 0, top: 0, width: STEP.w }}>
                {adding ? (
                  <input
                    autoFocus value={text} maxLength={120} aria-label="Nueva tarea" placeholder="Escribí la tarea y apretá Enter" onChange={e => setText(e.target.value)} onBlur={() => add(false)}
                    onKeyDown={e => { e.stopPropagation(); if (e.key === "Enter") add(true); if (e.key === "Escape") { setText(""); setAdding(false); } }}
                    style={{ ...FIELD, fontSize: 28, padding: "3px 14px" }}
                  />
                ) : (
                  <button type="button" onMouseDown={stay} onClick={startAdding} style={{ ...LABEL, width: 330, height: STEP.h - 6, border: "none", borderLeft: `7px solid ${inSteps && at === total ? CYAN : "transparent"}`, transform: "skewX(-12deg)", background: inSteps && at === total ? "rgba(31,224,255,0.24)" : "rgba(5,5,46,0.5)", color: CYAN, textAlign: "left", paddingLeft: 12, cursor: "pointer", fontSize: 26 }}>
                    <span style={{ fontFamily: GEO, fontWeight: 900, fontSize: 34, lineHeight: "30px", verticalAlign: "-4px", marginRight: 22 }}>+</span>Agregar tarea
                  </button>
                )}
              </motion.div>
            )}
          </div>

          <div style={{ ...LABEL, position: "absolute", left: 968, top: 570, width: 400, color: "#fff" }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
              <motion.div key={done} initial={{ scale: 1.3 }} animate={{ scale: 1 }} transition={frames(6)} style={{ transformOrigin: "left bottom", fontFamily: GEO, fontWeight: 900, fontSize: 82, lineHeight: "76px", letterSpacing: -6, color: total > 0 && done === total ? GREEN : "#fff" }}>{total ? Math.round((done / total) * 100) : 0}<span style={{ fontSize: 42 }}>%</span></motion.div>
              <div style={{ fontSize: 27, lineHeight: "31px", paddingBottom: 4 }}>
                <div style={{ color: CYAN }}>{!total ? "Sin tareas" : done === total ? "Todo hecho" : total - done === 1 ? "Falta 1 tarea" : `Faltan ${total - done} tareas`}</div>
                {item.deadline && item.status !== "completado" && <div style={{ color: daysBetween(today, item.deadline) <= 3 ? SOON : "#cfd3ff" }}>{until(item.deadline, today)}</div>}
              </div>
            </div>
            <div style={{ margin: "12px 0 22px 8px", width: 360 }}><Progress done={done} total={total} height={16} color={total > 0 && done === total ? GREEN : "#1fe0ff"} empty="rgba(255,255,255,0.16)" /></div>
            {confirming ? (
              <motion.div initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={frames(5)} style={{ marginLeft: 16, padding: "12px 20px 18px", background: "#4a0622", borderLeft: `8px solid ${RED}`, width: 350 }}>
                <div style={{ fontSize: 30, marginBottom: 12 }}>¿Borrar este proyecto?</div>
                <div style={{ display: "flex", gap: 18 }}><Small k="Supr" label="Sí, borrar" color="#ff7d95" onClick={remove} /><Small k="Esc" label="No" onClick={() => { setConfirming(false); playSfx(SFX.close); }} /></div>
              </motion.div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "14px 18px", marginLeft: 16 }}>
                <motion.div key={state} animate={{ scale: state === "informar" ? [1, 1.07, 1] : 1 }} transition={state === "informar" ? { duration: 1, repeat: Infinity, ease: "easeInOut" } : frames(4)}>
                  <Small k="C" label={item.status === "idea" ? "Empezarlo" : running ? "Darlo por completado" : "Volver a abrirlo"} color={state === "informar" ? GREEN : YELLOW} onClick={advance} />
                </motion.div>
                {item.url && <Small k="O" label="Abrir enlace" color={CYAN} onClick={go} />}
                {running && <Small k="P" label={item.status === "pausado" ? "Retomar" : "Pausar"} onClick={pause} />}
                <Small k="M" label="Modificar" onClick={() => openForm(item)} />
                <Small k="Supr" label="Borrar" color="#ff7d95" onClick={remove} />
              </div>
            )}
          </div>
        </motion.div>
      )}

      <AnimatePresence>{gone && <Undo key={gone.id} name={gone.name} onUndo={undo} />}</AnimatePresence>
      <AnimatePresence>{won && <Achieved key={won.id} name={won.name} />}</AnimatePresence>

      <Guide
        text={!item ? (tab === IDEAS ? "¿Qué te gustaría hacer?" : "¿Qué proyecto empezamos?") : state === "informar" ? "¡Ya está todo hecho!" : inSteps ? "¿Qué pudiste avanzar?" : "¿Con cuál seguimos?"}
        keys={[
          ...(item ? [["↵", !inSteps ? "Tareas" : !item.tasks[at] ? "Agregar" : item.tasks[at].done ? "Desmarcar" : "Hecha", act] as Key] : []),
          ["N", "Nuevo", () => openForm("new")],
          ...(items.length > 1 && !inSteps ? [["X", "Ordenar", () => order(sort + 1)] as Key] : []),
          ["ESC", inSteps ? "A la lista" : "Volver"],
        ]}
      />

      <AnimatePresence>
        {form && <ProjectForm project={form === "new" ? undefined : form} idea={tab === IDEAS} today={today} onSave={save} onCancel={() => { setForm(null); playSfx(SFX.close); }} />}
      </AnimatePresence>
    </Camp>
  );
}
