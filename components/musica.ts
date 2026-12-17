"use client";

// The background music: one player for the whole page, outside React.

import { useSyncExternalStore } from "react";
import { trackName, type Settings } from "@/data/ajustes";
import { settings } from "./almacen";

export interface Track { id: string; own: boolean }
interface State { tracks: Track[]; current: string | null; playing: boolean; ready: boolean }

const EMPTY: State = { tracks: [], current: null, playing: false, ready: false };
let state = EMPTY;
const listeners = new Set<() => void>();
const put = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach(l => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

const url = (id: string) => `/api/musica/${encodeURIComponent(id)}`;
// The ear hears volume as a curve: this way each step sounds like the same jump
const gain = (v: number) => (v / 10) ** 2.5;

let audio: HTMLAudioElement | undefined;
let wanted = false;        // whether there should be music (nobody paused it)
let failed = 0;            // songs in a row that could not be played
let fading: ReturnType<typeof setInterval> | undefined;

// When this file is updated with the page open, its old copy would keep sounding with nobody able to stop it
if (typeof window !== "undefined") {
  const slot = window as Window & { musicaOff?: () => void };
  slot.musicaOff?.();
  slot.musicaOff = () => { wanted = false; clearInterval(fading); audio?.pause(); };
}

const config = () => settings.get();

const player = () => {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = "auto";
  audio.volume = gain(config().music);
  // Only one sounds at a time: when music starts here, any other open tab goes quiet
  const others = new BroadcastChannel("persona-musica");
  others.onmessage = () => { wanted = false; audio?.pause(); };
  audio.addEventListener("playing", () => { failed = 0; put({ playing: true }); others.postMessage("suena"); });
  audio.addEventListener("pause", () => put({ playing: false }));
  audio.addEventListener("ended", () => {
    if (config().mode === "uno" && state.current) play(state.current); else skip(1);
  });
  audio.addEventListener("error", () => { if (wanted && audio?.getAttribute("src") && ++failed <= state.tracks.length) skip(1); else put({ playing: false }); });
  settings.subscribe(() => { if (!fading && audio) audio.volume = gain(config().music); });
  document.addEventListener("visibilitychange", () => {
    if (!wanted || !config().hush) return;
    if (document.hidden) audio?.pause(); else audio?.play().catch(() => {});
  });
  return audio;
};

const fadeOut = (then: () => void) => {
  const a = player(), from = a.volume;
  clearInterval(fading);
  if (a.paused || !from) { fading = undefined; then(); return; }
  let step = 0;
  fading = setInterval(() => {
    a.volume = from * Math.max(0, 1 - ++step / 8);
    if (step < 8) return;
    clearInterval(fading);
    fading = undefined;
    then();
    a.volume = gain(config().music);
  }, 30);
};

/** The songs that can come up by themselves. */
const pool = (s: Settings) => state.tracks.filter(t => !s.off.includes(t.id));

export const loadTracks = async () => {
  try {
    const r = await fetch("/api/musica", { cache: "no-store" });
    if (r.ok) put({ tracks: (await r.json()).tracks, ready: true });
  } catch {}
};

export function play(id: string) {
  wanted = true;
  put({ current: id });
  fadeOut(() => {
    const a = player();
    a.src = url(id);
    if (wanted) a.play().catch(() => {});
  });
}

/** Next (1) or previous (-1) song, following the chosen order. */
export function skip(by: 1 | -1) {
  const s = config(), all = pool(s).map(t => t.id);
  if (!all.length) { if (state.current) play(state.current); return; }
  const at = all.indexOf(state.current ?? "");
  if (s.mode === "azar" && all.length > 1) {
    const others = all.filter(id => id !== state.current);
    play(others[Math.floor(Math.random() * others.length)]);
  } else play(all[at < 0 ? 0 : (at + by + all.length) % all.length]);
}

export function toggle() {
  if (!state.current) { skip(1); return; }
  wanted = !state.playing;
  if (wanted) player().play().catch(() => {}); else player().pause();
}

let begun = false;
/** The menu opened: the music begins, only once. */
export async function startMusic() {
  if (begun) return;
  begun = wanted = true;
  player();
  // Browsers keep quiet a page nobody has touched yet: in that case it starts with the first click or key
  const wake = () => {
    removeEventListener("pointerdown", wake, true);
    removeEventListener("keydown", wake, true);
    if (wanted && audio?.paused && audio.getAttribute("src")) audio.play().catch(() => {});
  };
  addEventListener("pointerdown", wake, true);
  addEventListener("keydown", wake, true);
  await Promise.all([state.ready ? undefined : loadTracks(), settings.load()]);
  if (!wanted) return;
  const { pinned } = config();
  if (pinned && state.tracks.some(t => t.id === pinned)) play(pinned);
  else {
    const all = pool(config());
    if (all.length) play(all[Math.floor(Math.random() * all.length)].id);
  }
}

/** Adds songs from the computer. Returns what went wrong, if anything. */
export async function addTracks(files: File[]) {
  const problems: string[] = [];
  for (const file of files) {
    try {
      const r = await fetch(url(file.name), { method: "PUT", body: file });
      if (!r.ok) problems.push(`${file.name}: ${(await r.json().catch(() => ({}))).error ?? "no se pudo guardar"}`);
    } catch { problems.push(`${file.name}: no se pudo guardar`); }
  }
  await loadTracks();
  return problems;
}

export async function removeTrack(id: string) {
  if (state.current === id) {
    if (pool(config()).some(t => t.id !== id)) skip(1); else { wanted = false; player().pause(); put({ current: null }); }
    await new Promise(done => setTimeout(done, 400));   // until the file is let go
  }
  const r = await fetch(url(id), { method: "DELETE" }).catch(() => undefined);
  await loadTracks();
  if (r?.ok) settings.update(s => {
    const names = { ...s.names };
    delete names[id];
    return { ...s, names, off: s.off.filter(x => x !== id), pinned: s.pinned === id ? null : s.pinned };
  });
  return !!r?.ok;
}

export const seek = (rate: number) => { const a = player(); if (a.duration) a.currentTime = a.duration * rate; };
export const clock = () => ({ time: audio?.currentTime ?? 0, total: Number.isFinite(audio?.duration) ? audio!.duration : 0 });
export const useMusic = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);
export { trackName };
