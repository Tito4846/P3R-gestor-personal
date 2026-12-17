"use client";

// Keeps Biblioteca, Hábitos, Proyectos, Notas, Ajustes and the name in memory and in `guardado/*.json` (see app/api/datos).

import { useSyncExternalStore } from "react";
import { DEFAULTS, readSettings, type Settings } from "@/data/ajustes";
import { NOBODY, NO_HABITS, type HabitData, type MediaItem, type Note, type Profile, type Project } from "@/data/registro";

export type Status = "cargando" | "listo" | "sin leer" | "sin guardar";
interface State<T> { data: T; status: Status }

const WAIT = 350;      // ms without changes before writing
const RETRY = 3000;

function createStore<T extends object>(name: string, empty: T, read: (raw: unknown) => T = raw => raw as T) {
  const url = `/api/datos/${name}`;
  const first: State<T> = { data: empty, status: "cargando" };
  let state = first;
  let dirty = false, saving = false;
  let timer: ReturnType<typeof setTimeout> | undefined, loading: Promise<void> | undefined;
  const listeners = new Set<() => void>();
  const put = (next: Partial<State<T>>) => { state = { ...state, ...next }; listeners.forEach(l => l()); };

  const load = () => (loading ??= (async () => {
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const { data } = await r.json();
      if (!dirty && !saving) put({ data: data ? read(data) : empty, status: "listo" });
    } catch {
      // Nothing can be changed until it is read, so the file is never written over
      if (state.status !== "listo") { put({ status: "sin leer" }); setTimeout(load, RETRY); }
    } finally { loading = undefined; }
  })());

  const save = async (leaving = false) => {
    clearTimeout(timer);
    if (!dirty || (saving && !leaving)) return;
    dirty = false;
    saving = true;
    try {
      const body = JSON.stringify(state.data);
      // `keepalive` lets it finish when the page is closing, but only up to 64 KB
      const r = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body, keepalive: leaving && body.length < 20_000 });
      if (!r.ok) throw new Error(String(r.status));
      if (state.status !== "listo") put({ status: "listo" });
    } catch {
      dirty = true;
      put({ status: "sin guardar" });
    }
    saving = false;
    if (dirty) timer = setTimeout(save, state.status === "listo" ? WAIT : RETRY);
  };

  if (typeof window !== "undefined") {
    addEventListener("pagehide", () => { save(true); });
    // It may have been changed in another tab
    addEventListener("focus", () => { if (listeners.size && !dirty && !saving) load(); });
  }

  const subscribe = (l: () => void) => {
    listeners.add(l);
    // Opening its screen reads it again: another tab may have added something meanwhile
    if (listeners.size === 1 && !dirty && !saving) load();
    return () => { listeners.delete(l); };
  };

  return {
    load,
    get: () => state.data,
    status: () => state.status,
    subscribe,
    use: () => useSyncExternalStore(subscribe, () => state, () => first),
    /** Changes the data and saves it a moment later. Does nothing until it has been read. */
    update(change: (data: T) => T) {
      if (state.status === "cargando" || state.status === "sin leer") return;
      const data = change(state.data);
      if (data === state.data) return;
      dirty = true;
      put({ data });
      clearTimeout(timer);
      timer = setTimeout(save, WAIT);
    },
  };
}

export const library = createStore<MediaItem[]>("biblioteca", []);
export const habits  = createStore<HabitData>("habitos", NO_HABITS);
export const notes   = createStore<Note[]>("notas", []);
export const projects = createStore<Project[]>("proyectos", []);
export const settings = createStore<Settings>("ajustes", DEFAULTS, readSettings);
export const profile = createStore<Profile>("perfil", NOBODY, raw => {
  const { name, surname } = raw as Partial<Profile>;
  return { name: typeof name === "string" ? name : "", surname: typeof surname === "string" ? surname : "" };
});
