"use client";

// GUARDAR / CARGAR DATOS: everything that was written down, in a single file.

import { readSettings } from "@/data/ajustes";
import { ymd } from "@/data/fechas";
import type { HabitData, MediaItem, Note, Profile, Project } from "@/data/registro";
import { habits, library, notes, profile, projects, settings } from "./almacen";

const CALENDAR = "calendario-eventos";   // the calendar keeps its plans in the browser
const KIND = "persona-portfolio";

interface Backup { biblioteca: MediaItem[]; habitos: HabitData; notas: Note[]; proyectos?: Project[]; perfil?: Profile; ajustes: unknown; calendario: unknown[] }

const stores = [library, habits, notes, projects, settings, profile];
const plans = (): unknown[] => { try { const p = JSON.parse(localStorage.getItem(CALENDAR) ?? "[]"); return Array.isArray(p) ? p : []; } catch { return []; } };

/** Downloads the file. False if something could not be read yet. */
export async function saveBackup(name = "persona-respaldo") {
  await Promise.all(stores.map(s => s.load()));
  if (stores.some(s => s.status() === "cargando" || s.status() === "sin leer")) return false;
  const data: Backup & { tipo: string; fecha: string } = {
    tipo: KIND, fecha: new Date().toISOString(),
    biblioteca: library.get(), habitos: habits.get(), notas: notes.get(), proyectos: projects.get(), perfil: profile.get(), ajustes: settings.get(), calendario: plans(),
  };
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  link.download = `${name}-${ymd(new Date())}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return true;
}

const is = (v: unknown, shape: Record<string, string>) =>
  !!v && typeof v === "object" && Object.entries(shape).every(([k, t]) => { const x = (v as Record<string, unknown>)[k]; return t === "array" ? Array.isArray(x) : typeof x === t; });
const every = (v: unknown, shape: Record<string, string>) => Array.isArray(v) && v.every(x => is(x, shape));

/** Reads and checks a file; undefined if it is not one of ours or it is damaged. */
export async function readBackup(file: File): Promise<Backup | undefined> {
  try {
    const d = JSON.parse(await file.text());
    const ok = d?.tipo === KIND
      && every(d.biblioteca, { id: "string", title: "string", category: "string", state: "string", progress: "number" })
      && is(d.habitos, { stats: "array", habits: "array" })
      && every(d.habitos.stats, { id: "string", name: "string", saved: "number" })
      && every(d.habitos.habits, { id: "string", name: "string", stat: "string", points: "number", plan: "array", done: "array" })
      && every(d.notas, { id: "string", title: "string", body: "string", tags: "array" })
      && (d.proyectos === undefined || every(d.proyectos, { id: "string", name: "string", status: "string", tasks: "array", url: "string" }))   // older files have none
      && (d.perfil === undefined || is(d.perfil, { name: "string", surname: "string" }))
      && every(d.calendario, { id: "string", date: "string", title: "string" });
    return ok ? d : undefined;
  } catch { return undefined; }
}

export function restore(b: Backup) {
  library.update(() => b.biblioteca);
  habits.update(() => b.habitos);
  notes.update(() => b.notas);
  const list = b.proyectos;
  if (list) projects.update(() => list);
  const who = b.perfil;
  if (who?.name) profile.update(() => who);
  settings.update(() => readSettings(b.ajustes));
  try { localStorage.setItem(CALENDAR, JSON.stringify(b.calendario)); } catch {}
}
