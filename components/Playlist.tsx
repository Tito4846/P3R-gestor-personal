"use client";

// The playlist inside AJUSTES (SPR_UI_Camp 1173-1177): which songs play, and the one playing now.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Settings } from "@/data/ajustes";
import { settings } from "./almacen";
import { Cursor, LIST_IN, Par, Piece, Txt } from "./camp";
import { addTracks, clock, loadTracks, play, removeTrack, seek, skip, toggle, trackName, useMusic } from "./musica";
import { frames } from "./p3r";
import { FIELD, Field, Sheet, useKeys } from "./registro";
import { FONT, SFX, playSfx } from "./shared";

export const AQUA = "#12f2ff", RED = "#ff204b", NAVY = "#161d44";

export const LIST_X = 800;   // the list is on the right: he goes to the left
const VISIBLE = 6, SONG_H = 62, SONG_Y = 196;
const minutes = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const put = (change: Partial<Settings>) => settings.update(s => ({ ...s, ...change }));

function Chip({ k, children, onClick }: { k: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button" tabIndex={-1} onClick={onClick} onMouseDown={e => e.preventDefault()}
      style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: 0, padding: 0, cursor: "pointer", fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 28, color: "#fff", whiteSpace: "nowrap" }}
    >
      <span style={{ fontStyle: "normal", fontSize: 20, fontWeight: 800, padding: "1px 9px", borderRadius: 4, background: AQUA, color: NAVY }}>{k}</span>{children}
    </button>
  );
}

function Player({ names }: { names: Settings["names"] }) {
  const { current, playing } = useMusic();
  const [now, setNow] = useState({ time: 0, total: 0 });
  useEffect(() => { const t = setInterval(() => setNow(clock()), 250); return () => clearInterval(t); }, []);
  const rate = now.total ? now.time / now.total : 0;

  return (
    <motion.div initial={{ y: 260, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={frames(8, 8)} style={{ position: "absolute", left: 90, top: 648, width: 960, height: 170 }}>
      <motion.div
        animate={playing ? { rotate: [-5, 6, -5], y: [0, -7, 0] } : { rotate: 0, y: 0 }}
        transition={playing ? { duration: 1.1, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
        style={{ position: "absolute", left: 0, top: 22 }}
      >
        <img src="/p3r/pantallas/ajustes/1175.png" alt="" width={137} height={113} />
      </motion.div>

      <div style={{ position: "absolute", left: 164, top: 8, right: 190, overflow: "hidden" }}>
        <div style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 24, color: AQUA }}>{current ? (playing ? "SONANDO AHORA" : "EN PAUSA") : "SIN MÚSICA"}</div>
        <Txt size={46} color="#fff" style={{ lineHeight: 1.3 }}>{current ? trackName(current, names) : "—"}</Txt>
      </div>

      <div style={{ position: "absolute", right: 0, top: 24, display: "flex", alignItems: "center" }}>
        {([-1, 0, 1] as const).map(by => (
          <button
            key={by} type="button" tabIndex={-1} aria-label={by < 0 ? "Anterior" : by ? "Siguiente" : playing ? "Pausar" : "Reproducir"}
            onMouseDown={e => e.preventDefault()} onClick={() => { if (by) skip(by); else toggle(); }}
            style={{ background: "none", border: 0, padding: 6, cursor: "pointer", display: "flex" }}
          >
            <svg width={by ? 42 : 56} height={by ? 42 : 56} viewBox="0 0 40 40" fill={by ? AQUA : "#fff"} style={{ transform: by < 0 ? "scaleX(-1)" : undefined }}>
              <path d={by ? "M6 6 L27 20 L6 34Z M28 6h6v28h-6z" : playing ? "M8 4h9v32H8z M23 4h9v32h-9z" : "M8 3 L36 20 L8 37Z"} />
            </svg>
          </button>
        ))}
      </div>

      <div
        onClick={e => { const r = e.currentTarget.getBoundingClientRect(); seek((e.clientX - r.left) / r.width); setNow(clock()); }}
        style={{ position: "absolute", left: 164, right: 190, top: 100, height: 34, display: "flex", alignItems: "center", cursor: "pointer" }}
      >
        <div style={{ width: "100%", height: 12, background: "rgba(18,242,255,0.2)", transform: "skewX(-12deg)" }}>
          <div style={{ width: `${rate * 100}%`, height: "100%", background: AQUA }} />
        </div>
      </div>
      <div style={{ position: "absolute", right: 6, top: 98, fontFamily: FONT, fontWeight: 700, fontSize: 28, color: "#fff", fontVariantNumeric: "tabular-nums" }}>{minutes(now.time)} / {minutes(now.total)}</div>
    </motion.div>
  );
}

export default function Playlist({ onSheet }: { onSheet: (open: boolean) => void }) {
  const { data: s } = settings.use();
  const { tracks, current, playing, ready } = useMusic();
  const [active, setActive]   = useState(() => Math.max(0, tracks.findIndex(t => t.id === current)));
  const [top, setTop]         = useState(() => Math.max(0, active - VISIBLE + 1));
  const [sheet, setSheet]     = useState<"nombre" | "borrar" | null>(null);
  const [name, setName]       = useState("");
  const [adding, setAdding]   = useState(false);
  const [problem, setProblem] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => { loadTracks(); }, []);

  const rows = tracks.length + 1;                    // the last one adds songs
  const at = Math.min(active, rows - 1), first = Math.max(0, Math.min(top, rows - VISIBLE));
  const track = tracks[at];
  const out = !!track && s.off.includes(track.id);

  const move = (to: number) => {
    const next = (to + rows) % rows;
    if (next === at) return;
    setActive(next);
    setTop(next < first ? next : next >= first + VISIBLE ? next - VISIBLE + 1 : first);
    playSfx(SFX.move);
  };
  const open = (which: typeof sheet) => { setSheet(which); onSheet(!!which); playSfx(which ? SFX.select : SFX.close); };
  const listen = (i: number) => {
    const t = tracks[i];
    if (!t) picker.current?.click();
    else if (t.id === current) toggle();
    else play(t.id);
  };
  const include = () => {
    if (!track) return;
    if (!out && tracks.filter(t => !s.off.includes(t.id)).length === 1) { setProblem("Tiene que quedar al menos una canción"); return; }
    setProblem("");
    playSfx(SFX.select);
    put({ off: out ? s.off.filter(x => x !== track.id) : [...s.off, track.id] });
  };
  const pin = () => { if (track) { playSfx(SFX.select); put({ pinned: s.pinned === track.id ? null : track.id }); } };
  const rename = () => { if (track) { setName(trackName(track.id, s.names)); open("nombre"); } };
  const add = async (files: File[]) => {
    if (!files.length || adding) return;
    setAdding(true);
    setProblem("");
    setProblem((await addTracks(files)).join(" · "));
    setAdding(false);
  };
  const saveName = () => {
    const text = name.trim(), names = { ...s.names };
    if (text) names[track.id] = text; else delete names[track.id];
    put({ names });
    open(null);
  };
  const remove = async () => {
    const { id } = track;
    open(null);
    if (!await removeTrack(id)) setProblem("No pude borrar esa canción. Probá de nuevo");
  };

  useKeys((key, e) => {
    if (sheet) return;
    if (key === " ") e.preventDefault();
    if (key !== "escape" && problem) setProblem("");
    if (key === "arrowdown") move(at + 1);
    if (key === "arrowup")   move(at - 1);
    if (key === "arrowleft" || key === "arrowright") {
      const c = clock();
      if (c.total) seek(Math.max(0, Math.min(0.999, (c.time + (key === "arrowleft" ? -10 : 10)) / c.total)));
    }
    if (e.repeat) return;
    if (key === "enter") listen(at);
    if (key === " ")     include();
    if (key === "f")     pin();
    if (key === "r")     { e.preventDefault(); rename(); }
    if (key === "a")     picker.current?.click();
    if (key === "delete" && track?.own) open("borrar");
  });

  return (
    <div style={{ position: "absolute", inset: 0 }} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); add([...e.dataTransfer.files]); }}>
      <div style={{ position: "absolute", left: LIST_X, top: 0 }}>
      <motion.div initial={{ x: 1200 }} animate={{ x: 0 }} transition={frames(8)} style={{ position: "absolute", left: 100, top: 112 }}>
        <Piece id="ajustes/1173" w={750} h={90} scale={0.68} color="#fff" />
      </motion.div>

      {/* Songs */}
      <div
        onWheel={e => setTop(Math.max(0, Math.min(rows - VISIBLE, first + Math.sign(e.deltaY))))}
        style={{ position: "absolute", left: 0, top: SONG_Y - 14, width: 1200, height: VISIBLE * SONG_H + 18, overflow: "hidden" }}
      >
        <motion.div initial={false} animate={{ y: 14 - first * SONG_H }} transition={frames(4)} style={{ position: "absolute", inset: 0 }}>
          <Cursor x={60} y={at * SONG_H + 1} w={1030} h={SONG_H - 4} red={RED} dx={5} dy={-7} />
          {Array.from({ length: rows }, (_, i) => {
            const t = tracks[i], on = i === at, off = !!t && s.off.includes(t.id), ink = on ? "#000" : AQUA;
            return (
              <motion.div
                key={t?.id ?? "+"} initial={{ x: 1200 }} animate={{ x: 0 }} transition={LIST_IN(Math.min(i, VISIBLE))}
                onMouseMove={e => { if ((e.movementX || e.movementY) && !on) { setActive(i); playSfx(SFX.move); } }} onClick={() => listen(i)}
                style={{ position: "absolute", left: 0, top: i * SONG_H, width: 1090, height: SONG_H, display: "flex", alignItems: "center", cursor: "pointer" }}
              >
                <div style={{ width: 56, marginLeft: 84, flexShrink: 0 }}>
                  {t && t.id === current && playing && <Piece id="ajustes/1174" w={137} h={113} scale={0.36} color={on ? RED : "#fff"} />}
                </div>
                <div style={{ flex: 1, minWidth: 0, overflow: "hidden", opacity: off ? 0.45 : 1 }}>
                  <Txt size={42} color={ink} style={{ lineHeight: 1.4 }}>{t ? trackName(t.id, s.names) : adding ? "Agregando…" : "+ Agregar canciones"}</Txt>
                </div>
                {t && s.pinned === t.id && <img src="/p3r/pantallas/ajustes/1176.png" alt="Fijada" width={86} height={50} style={{ marginRight: 14 }} />}
                {t && <Txt size={32} color={ink} align="right" style={{ width: 170, textAlign: "right", marginRight: 34, opacity: off ? 0.6 : 1 }}>{off ? "No suena" : "En la lista"}</Txt>}
              </motion.div>
            );
          })}
        </motion.div>
      </div>
      {rows > VISIBLE && (
        <div style={{ position: "absolute", left: 1110, top: SONG_Y, width: 8, height: VISIBLE * SONG_H, background: "rgba(18,242,255,0.2)" }}>
          <div style={{ position: "absolute", top: `${(first / rows) * 100}%`, height: `${(VISIBLE / rows) * 100}%`, width: "100%", background: AQUA }} />
        </div>
      )}

      {/* What can be done with the chosen one */}
      <div style={{ position: "absolute", left: 90, top: 590, display: "flex", gap: 26 }}>
        {problem
          ? <div role="alert" style={{ maxWidth: 960, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 28, background: RED, color: "#fff", padding: "0 18px" }}>{problem}</div>
          : !ready ? <Txt size={30} color={AQUA}>Cargando…</Txt>
          : track && (
              <>
                <Chip k="ESPACIO" onClick={include}>{out ? "Volver a la lista" : "Sacar de la lista"}</Chip>
                <Chip k="F" onClick={pin}>{s.pinned === track.id ? "Soltar" : "Arrancar con esta"}</Chip>
                <Chip k="R" onClick={rename}>Nombre</Chip>
                {track.own && <Chip k="SUPR" onClick={() => open("borrar")}>Borrar</Chip>}
              </>
            )}
      </div>

      <Player names={s.names} />
      </div>

      <input
        ref={picker} type="file" accept="audio/*,.mp3,.m4a,.ogg,.opus,.wav,.flac" multiple hidden
        onChange={e => { add([...(e.target.files ?? [])]); e.target.value = ""; }}
      />
      <AnimatePresence>
        {sheet && track && (
          <Sheet
            key={sheet} title={sheet === "nombre" ? "NOMBRE DE LA CANCIÓN" : "¿BORRAR LA CANCIÓN?"} saveLabel={sheet === "nombre" ? "Guardar" : "Borrar"}
            onSave={sheet === "nombre" ? saveName : remove} onCancel={() => open(null)}
          >
            {sheet === "nombre"
              ? <Field label="NOMBRE"><input value={name} maxLength={80} onFocus={e => e.target.select()} onChange={e => setName(e.target.value)} style={FIELD} /></Field>
              : <Par size={36} color="#fff" width={760}>{`“${trackName(track.id, s.names)}” se borra de la carpeta del portafolio. No se puede deshacer.`}</Par>}
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}
