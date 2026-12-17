"use client";

// Pieces shared by the screens where things are written down (Biblioteca, Hábitos, Notas).

import { useEffect, useEffectEvent, useRef, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { ymd } from "@/data/fechas";
import type { Status } from "./almacen";
import { CYAN, Txt } from "./camp";
import { CURVE_UP3, frames } from "./p3r";
import ShardButton from "./ShardButton";
import { FONT, GEO } from "./shared";

export const STAT_COLORS = ["#12f2ff", "#ffee33", "#ff7fe0", "#7dffa0", "#ffa14a", "#c9b6ff"];
export const NAVY = "#080543", PINK = "#f772f7", RED = "#ff204b";

// ── KEYBOARD AND CLOCK ────────────────────────────────────────────────────────

/** Keyboard shortcuts of a screen; they stay quiet while writing or with Ctrl / Alt. */
export function useKeys(handler: (key: string, e: KeyboardEvent) => void) {
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || e.ctrlKey || e.metaKey || e.altKey) return;
    handler(e.key.toLowerCase(), e);
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}

const everyMinute = (cb: () => void) => {
  const t = setInterval(cb, 20_000);
  window.addEventListener("focus", cb);
  return () => { clearInterval(t); window.removeEventListener("focus", cb); };
};
/** Today's date; changes by itself after midnight. */
export const useToday = () => useSyncExternalStore(everyMinute, () => ymd(new Date()), () => "2000-01-01");

// ── FORM ──────────────────────────────────────────────────────────────────────

export const FIELD: React.CSSProperties = {
  width: "100%", background: "rgba(255,255,255,0.08)", border: "none", borderBottom: `3px solid ${CYAN}`,
  padding: "8px 14px", color: "#fff", fontFamily: FONT, fontWeight: 600, fontSize: 32, outline: "none", colorScheme: "dark",
};

export function Field({ label, flex, children }: { label: string; flex?: number; children: React.ReactNode }) {
  return (
    <div style={{ flex, minWidth: 0 }}>
      <div style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 24, letterSpacing: 1, color: CYAN, marginBottom: 6 }}>{label}</div>
      {children}
    </div>
  );
}

/** Slanted button that can be on or off. */
export function Choice({ on, color = CYAN, onClick, children, style }: {
  on: boolean; color?: string; onClick: () => void; children: React.ReactNode; style?: React.CSSProperties;
}) {
  return (
    <motion.button
      type="button" onClick={onClick} aria-pressed={on} initial={false}
      animate={{ y: 0, scale: on ? [1, 1.13, 1] : 1 }} whileHover={{ y: -5, scale: 1.05 }} whileTap={{ y: 2, scale: 0.92 }} transition={frames(5)}
      style={{
        flex: 1, padding: "6px 10px", cursor: "pointer", skewX: -12, whiteSpace: "nowrap",
        background: on ? color : "rgba(255,255,255,0.1)", color: on ? "#05032c" : "#fff", border: `3px solid ${on ? "#fff" : "transparent"}`,
        fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 25, ...style,
      }}
    >{children}</motion.button>
  );
}

/** Form that slides in over the screen. Enter saves, Esc closes only the form. */
export function Sheet({ title, width = 860, saveLabel = "Guardar", onSave, onCancel, children }: {
  title: string; width?: number; saveLabel?: string; onSave: () => void; onCancel: () => void; children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { (box.current?.querySelector("input") ?? box.current)?.focus(); }, []);

  return (
    <motion.div exit={{ opacity: 0 }} transition={frames(3)} style={{ position: "absolute", inset: 0, zIndex: 50 }}>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={frames(4)}
        onMouseDown={e => e.preventDefault()}   // a click outside must not take the keys away from the form
        style={{ position: "absolute", inset: -2000, background: "rgba(2,2,30,0.6)" }}
      />
      <motion.div
        ref={box} tabIndex={-1}
        initial={{ x: 900, rotate: 3, opacity: 0 }} animate={{ x: 0, rotate: -1.2, opacity: 1 }} transition={frames(5, 0, CURVE_UP3)}
        onKeyDown={e => {
          e.stopPropagation();
          const tag = (e.target as HTMLElement).tagName;
          if (e.key === "Escape") { (e.target as HTMLElement).blur(); onCancel(); }
          if (e.key === "Enter" && tag !== "BUTTON" && (tag !== "TEXTAREA" || e.ctrlKey)) { e.preventDefault(); onSave(); }
        }}
        style={{ position: "absolute", left: (1920 - width) / 2, top: 34, width, outline: "none" }}
      >
        <div style={{ position: "absolute", inset: 0, transform: "translate(16px, 16px) rotate(1.2deg)", background: PINK }} />
        <div style={{ position: "relative", background: NAVY, border: "6px solid #fff", padding: "16px 40px 22px", display: "flex", flexDirection: "column", gap: 17 }}>
          <div style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 58, lineHeight: 1.1, color: "#fff", letterSpacing: -3 }}>{title}</div>
          {children}
          <div style={{ display: "flex", gap: 24, marginTop: 6 }}>
            <ShardButton k="↵" label={saveLabel} w={saveLabel.length * 18 + 130} onClick={onSave} focusable />
            <ShardButton k="ESC" label="Cancelar" w={260} color={PINK} onClick={onCancel} focusable />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── SMALL BUTTON ──────────────────────────────────────────────────────────────

/** A click on a button must not take the keys with it. */
export const stay = (e: React.MouseEvent) => e.preventDefault();

/** Small slanted button, with its key. */
export function Small({ k, label, color = "#fff", onClick }: { k: string; label: string; color?: string; onClick: () => void }) {
  return (
    <motion.button
      type="button" onMouseDown={stay} onClick={e => { e.stopPropagation(); onClick(); }} whileHover={{ y: -4, scale: 1.06 }} whileTap={{ scale: 0.92 }} transition={frames(4)}
      style={{ skewX: -12, display: "flex", alignItems: "center", gap: 9, padding: "5px 16px 5px 9px", border: `3px solid ${color}`, background: "#05042e", color, cursor: "pointer", fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 24, lineHeight: "30px", whiteSpace: "nowrap" }}
    >
      <span style={{ minWidth: 28, padding: "0 6px", background: color, color: "#05042e", fontSize: 18, lineHeight: "26px", textAlign: "center" }}>{k}</span>{label}
    </motion.button>
  );
}

/** For a few seconds after deleting something. Goes inside an AnimatePresence. */
export function Undo({ name, onUndo }: { name: string; onUndo: () => void }) {
  return (
    <motion.div role="status" initial={{ x: -900 }} animate={{ x: 0 }} exit={{ x: -900 }} transition={frames(7)} style={{ position: "absolute", left: -30, bottom: 34, zIndex: 20, display: "flex", alignItems: "center", gap: 26, padding: "10px 34px 10px 76px", background: "#fff", clipPath: "polygon(0 0, 100% 0, 97% 100%, 0 100%)", fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 28, color: "#000" }}>
      <span style={{ maxWidth: 420, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Borraste «{name}»</span>
      <Small k="Z" label="Deshacer" color={CYAN} onClick={onUndo} />
    </motion.div>
  );
}

// ── MESSAGES ──────────────────────────────────────────────────────────────────

/** What to show instead of an empty list. */
export function Empty({ status, children, x, y, width }: { status: Status; children: React.ReactNode; x: number; y: number; width: number }) {
  return (
    <motion.div initial={{ opacity: 0, x: -60 }} animate={{ opacity: 1, x: 0 }} transition={frames(8, 6)} style={{ position: "absolute", left: x, top: y, width }}>
      <Txt size={38} color={CYAN} style={{ whiteSpace: "normal", width: width / 0.85 }}>
        {status === "cargando" ? "Cargando…" : status === "sin leer" ? "No pude leer lo guardado. Probando de nuevo…" : children}
      </Txt>
    </motion.div>
  );
}

/** Warning while the last changes could not be written. */
export function Unsaved({ status }: { status: Status }) {
  if (status !== "sin guardar") return null;
  return (
    <div role="alert" style={{ position: "absolute", left: 700, top: 6, zIndex: 60, background: RED, color: "#fff", padding: "4px 26px", transform: "skewX(-12deg)", fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 28 }}>
      Sin guardar: ¿está levantado el servidor? Reintentando…
    </div>
  );
}
