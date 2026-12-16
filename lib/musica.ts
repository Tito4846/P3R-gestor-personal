// Dónde está la música: la que vino con el proyecto y la que se agrega desde AJUSTES.

import fs from "node:fs/promises";
import path from "node:path";

export const OWN  = path.join(/* turbopackIgnore: true */ process.cwd(), "guardado", "musica");
const BASE = path.join(/* turbopackIgnore: true */ process.cwd(), "public", "audio");

export const TYPES: Record<string, string> = {
  ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".ogg": "audio/ogg", ".opus": "audio/ogg",
  ".wav": "audio/wav", ".flac": "audio/flac", ".webm": "audio/webm",
};
export const typeOf = (name: string) => TYPES[path.extname(name).toLowerCase()];

/** Un nombre de archivo común, sin carpetas ni caracteres raros. */
export const valid = (name: string) =>
  name.length <= 180 && !/[\\/:*?"<>|\u0000-\u001f]/.test(name) && !name.startsWith(".") && !!typeOf(name) && path.basename(name) === name;

const names = async (folder: string) => {
  try { return (await fs.readdir(/* turbopackIgnore: true */ folder)).filter(valid); } catch { return []; }
};

export const list = async () => {
  const [base, own] = await Promise.all([names(BASE), names(OWN)]);
  const sort = (a: string, b: string) => a.localeCompare(b, "es", { numeric: true });
  return [...base.sort(sort).map(id => ({ id, own: false })), ...own.filter(n => !base.includes(n)).sort(sort).map(id => ({ id, own: true }))];
};

export const find = async (name: string) => {
  for (const folder of [BASE, OWN]) {
    const file = path.join(/* turbopackIgnore: true */ folder, name);
    try { return { file, size: (await fs.stat(/* turbopackIgnore: true */ file)).size }; } catch {}
  }
};
