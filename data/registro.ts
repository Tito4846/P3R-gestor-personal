// Biblioteca, Hábitos y Notas: qué se guarda de cada cosa y las cuentas de los hábitos.
// El contenido no se edita acá: se carga desde cada pantalla y queda en `guardado/`.

import { addDays, weekday } from "./fechas";

export const newId = () => crypto.randomUUID();

/** Quien firmó el contrato la primera vez que abrió la página. */
export interface Profile { name: string; surname: string }
export const NOBODY: Profile = { name: "", surname: "" };

// ══ BIBLIOTECA ═══════════════════════════════════════════════════════════════

export type Category = "libro" | "manga" | "serie" | "juego" | "curso" | "doc";
export type MediaState = "curso" | "pendiente" | "pausado" | "completado";

export const CATEGORIES: Record<Category, { label: string; color: string; unit: string }> = {
  libro: { label: "Libro",  color: "#ffee33", unit: "página" },
  manga: { label: "Manga",  color: "#ff7fe0", unit: "capítulo" },
  serie: { label: "Serie",  color: "#12f2ff", unit: "episodio" },
  juego: { label: "Juego",  color: "#7dffa0", unit: "capítulo" },
  curso: { label: "Curso",  color: "#ffa14a", unit: "módulo" },
  doc:   { label: "Técnico", color: "#c9b6ff", unit: "página" },
};

export const UNITS = ["capítulo", "episodio", "página", "módulo"];

export const MEDIA_STATES: Record<MediaState, { label: string; color: string }> = {
  curso:      { label: "En curso",   color: "#12f2ff" },
  pendiente:  { label: "Pendiente",  color: "#ffee33" },
  pausado:    { label: "Pausado",    color: "#ff7fe0" },
  completado: { label: "Completado", color: "#7dffa0" },
};

export interface MediaItem {
  id: string;
  title: string;
  category: Category;
  state: MediaState;
  unit: string;
  progress: number;
  total?: number;     // sin total no hay porcentaje
  score?: number;     // 1 a 10
  note: string;
  updated: number;    // lo último que tocaste aparece primero
}

/** Avanza o retrocede, y acomoda el estado si corresponde. */
export const advance = (m: MediaItem, by: number): MediaItem => {
  const progress = Math.max(0, Math.min(m.total ?? Infinity, m.progress + by));
  if (progress === m.progress) return m;
  const finished = m.total !== undefined && progress >= m.total;
  const state = finished ? "completado" : by > 0 || m.state === "completado" ? "curso" : m.state;
  return { ...m, progress, state, updated: Date.now() };
};

// ══ HÁBITOS ══════════════════════════════════════════════════════════════════

export interface Stat { id: string; name: string; saved: number }   // saved: puntos de hábitos ya borrados

export interface Habit {
  id: string;
  name: string;
  stat: string;                                  // id de la estadística que suma
  points: number;                                // cuánto suma cada vez
  plan: { from: string; days: number[] }[];      // días (0 = lunes) desde cada fecha: cambiar los días no toca la racha vieja
  done: string[];                                // fechas cumplidas
}

export interface HabitData { stats: Stat[]; habits: Habit[] }

export const NO_HABITS: HabitData = {
  stats: [
    { id: "intelecto", name: "Intelecto", saved: 0 },
    { id: "coraje",    name: "Coraje",    saved: 0 },
    { id: "encanto",   name: "Encanto",   saved: 0 },
  ],
  habits: [],
};

export const MAX_STATS = 6;
// Puntos para llegar a cada nivel, y cómo se llama
export const LEVELS = [0, 10, 30, 60, 100, 150];
const LEVEL_NAMES = ["Novato", "Constante", "Firme", "Destacado", "Experto", "Maestro"];
/** The three stats of the game have their own titles. */
const STAT_NAMES: Record<string, string[]> = {
  intelecto: ["Distraído", "Promedio", "Aplicado", "Listo", "Inteligente", "Genio"],
  coraje:    ["Tímido", "Normal", "Decidido", "Duro", "Intrépido", "Temerario"],
  encanto:   ["Corriente", "Con potencial", "Seguro", "Simpático", "Popular", "Carismático"],
};
export const levelName = (stat: Stat, level: number) => (STAT_NAMES[stat.id] ?? LEVEL_NAMES)[level];

export const daysOf = (h: Habit, day: string) => (h.plan.findLast(p => p.from <= day) ?? h.plan[0]).days;
export const isDue  = (h: Habit, day: string) => day >= h.plan[0].from && daysOf(h, day).includes(weekday(day));

/** Veces seguidas cumplidas. El día de hoy, mientras esté pendiente, no la corta. */
export const streakOf = (h: Habit, today: string) => {
  const done = new Set(h.done);
  const first = h.done.reduce((a, b) => (b < a ? b : a), today);
  let n = 0;
  for (let day = done.has(today) ? today : addDays(today, -1); day >= first; day = addDays(day, -1)) {
    if (done.has(day)) n++;
    else if (isDue(h, day)) break;
  }
  return n;
};

/** Los siete días de esta semana, de lunes a domingo. */
export const weekOf = (today: string) => Array.from({ length: 7 }, (_, i) => addDays(today, i - weekday(today)));

/** Cumplimiento de la semana hasta hoy, de 0 a 1 (undefined: todavía no tocaba nada). */
export const weekRate = (habits: Habit[], today: string) => {
  let due = 0, done = 0;
  for (const h of habits) for (const day of weekOf(today)) {
    if (day > today) continue;
    const ok = h.done.includes(day);
    if (ok) done++;
    if (ok || isDue(h, day)) due++;
  }
  return due ? done / due : undefined;
};

export const pointsOf = (d: HabitData, stat: Stat) =>
  stat.saved + d.habits.reduce((sum, h) => sum + (h.stat === stat.id ? h.points * h.done.length : 0), 0);

/** Nivel (desde 0) y avance hacia el siguiente, de 0 a 1. */
export const levelOf = (points: number) => {
  const level = LEVELS.findLastIndex(need => points >= need);
  const next = LEVELS[level + 1];
  return { level, next, rate: next === undefined ? 1 : (points - LEVELS[level]) / (next - LEVELS[level]) };
};

// ══ PROYECTOS ════════════════════════════════════════════════════════════════

export interface Task { id: string; text: string; done: boolean }

export interface Project {
  id: string;
  name: string;
  status: "idea" | "abierto" | "pausado" | "completado";
  deadline?: string;      // AAAA-MM-DD
  tasks: Task[];
  url: string;            // puede quedar vacío
}

/** Lo que dice el cartel, con los estados de las misiones del juego. Sale solo de las tareas y la fecha. */
export type ProjectState = "informar" | "caducada" | "progreso" | "disponible" | "suspendida" | "desconocida" | "completada";

export const projectState = (p: Project, today: string): ProjectState => {
  if (p.status === "idea") return "desconocida";
  if (p.status === "completado") return "completada";
  if (p.status === "pausado") return "suspendida";
  const done = p.tasks.filter(t => t.done).length;
  if (done && done === p.tasks.length) return "informar";
  if (p.deadline && p.deadline < today) return "caducada";
  return done ? "progreso" : "disponible";
};

// ══ NOTAS ════════════════════════════════════════════════════════════════════

export interface Note {
  id: string;
  title: string;
  body: string;       // Markdown
  tags: string[];
  pinned: boolean;
  updated: number;
}

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Fijadas primero, después las más nuevas; busca en título, texto y etiquetas, sin importar acentos. */
export const findNotes = (notes: Note[], query: string, tag: string | null) => {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return notes
    .filter(n => !tag || n.tags.includes(tag))
    .filter(n => { const text = plain(`${n.title}\n${n.body}\n${n.tags.join(" ")}`); return words.every(w => text.includes(w)); })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated);
};
