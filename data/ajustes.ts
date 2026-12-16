// AJUSTES: qué se puede cambiar y con qué valores empieza.

export type PlayMode = "azar" | "orden" | "uno";

export interface Settings {
  music: number;                     // volumen, de 0 a 10
  sfx: number;
  hush: boolean;                     // callar la música al pasar a otra pestaña
  mode: PlayMode;
  pinned: string | null;             // con la que arranca siempre
  off: string[];                     // canciones sacadas de la lista
  names: Record<string, string>;     // nombres puestos a mano
  water: boolean;
  shards: boolean;
  fast: boolean;                     // transiciones más cortas
  wallet: boolean;
  routine: boolean;
}

export const DEFAULTS: Settings = {
  music: 3, sfx: 8, hush: false, mode: "azar", pinned: null, off: [], names: {},
  water: true, shards: true, fast: false, wallet: true, routine: true,
};

const volume = (v: unknown, or: number) => (typeof v === "number" && v >= 0 && v <= 10 ? Math.round(v) : or);

/** Completa lo que falte y descarta lo que no sirva (el archivo se puede editar a mano). */
export const readSettings = (raw: unknown): Settings => {
  const r = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const s = { ...DEFAULTS };
  for (const k of ["hush", "water", "shards", "fast", "wallet", "routine"] as const) if (typeof r[k] === "boolean") s[k] = r[k];
  s.music = volume(r.music, s.music);
  s.sfx = volume(r.sfx, s.sfx);
  if (r.mode === "azar" || r.mode === "orden" || r.mode === "uno") s.mode = r.mode;
  if (typeof r.pinned === "string") s.pinned = r.pinned;
  if (Array.isArray(r.off)) s.off = r.off.filter(x => typeof x === "string");
  if (r.names && typeof r.names === "object") s.names = Object.fromEntries(Object.entries(r.names).filter(([, v]) => typeof v === "string"));
  return s;
};

export const trackName = (id: string, names: Settings["names"]) =>
  names[id] || id.replace(/\.[^.]+$/, "").replace(/^reloadost-/i, "Reload OST ").replace(/[_]+/g, " ").trim();
