"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CALENDAR_EVENTS, type CalendarEvent, type EventKind } from "@/data/portfolio";
import { FONT, GEO, KeyHint, SFX, moonPhase, playSfx, randomBackground, useStageScale } from "./shared";

// ── CONFIG ────────────────────────────────────────────────────────────────────

const STORE_KEY = "calendario-eventos";
const NAVY      = "#0a0f5e";
const RED       = "#ff2a3d";
const CYAN      = "#3ee8ff";
const GOLD      = "#d9a521";
const PINK      = "#ff3fa3";

const COL_X     = (c: number) => 232 + c * 110;  // centre of each weekday column
const ROW_Y     = (r: number) => 390 + r * 110;  // centre of each week row
const CARD_H    = 124;
const CARD_GAP  = 12;
const VISIBLE_CARDS = 3;

const WEEK_LABELS = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
const WEEK_SHORT  = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];

const KINDS: Record<EventKind, { label: string; from: string; to: string }> = {
  importante: { label: "Importante", from: "#5c0710", to: "#b0182a" },
  cumple:     { label: "Cumpleaños", from: "#5e1450", to: "#c4389a" },
  plan:       { label: "Plan",       from: "#0b2160", to: "#1d55b8" },
  otro:       { label: "Otro",       from: "#262626", to: "#4c4c4c" },
};

// ── DATES (local, as "YYYY-MM-DD") ────────────────────────────────────────────

const pad   = (n: number) => String(n).padStart(2, "0");
const ymd   = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays   = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const daysIn    = (y: number, m: number) => new Date(y, m + 1, 0).getDate();   // m: 0-11
const shortDate = (s: string) => { const d = parse(s); return `${d.getDate()}/${d.getMonth() + 1} (${WEEK_SHORT[d.getDay()]})`; };

// Same day in another month (clamped: 31 → 30, 28…)
const moveMonth = (s: string, delta: number) => {
  const d = parse(s);
  const target = new Date(d.getFullYear(), d.getMonth() + delta, 1);
  target.setDate(Math.min(d.getDate(), daysIn(target.getFullYear(), target.getMonth())));
  return ymd(target);
};

const isFullMoon = (s: string) => {
  const d = parse(s);
  d.setHours(12);
  return Math.abs(moonPhase(d) - 0.5) <= 0.5 / 29.53;
};

// Start/end of an event in a given year (yearly events repeat every year)
const spanIn = (e: CalendarEvent, year: number): [string, string] => {
  if (!e.yearly) return [e.date, e.end ?? e.date];
  const start = `${year}${e.date.slice(4)}`;
  const length = e.end ? Math.round((parse(e.end).getTime() - parse(e.date).getTime()) / 86_400_000) : 0;
  return [start, addDays(start, length)];
};

const occursOn = (e: CalendarEvent, day: string) => {
  const year = parse(day).getFullYear();
  // A yearly range may start the previous year (e.g. 30/12 → 2/1)
  return [year, year - 1].some(y => { const [a, b] = spanIn(e, y); return a <= day && day <= b; });
};

const loadUserEvents = (): CalendarEvent[] => {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) ?? "[]"); } catch { return []; }
};

// ── SMALL PIECES ──────────────────────────────────────────────────────────────

function Sun({ on }: { on: boolean }) {
  return (
    <svg width="58" height="58" viewBox="0 0 58 58" style={{ opacity: on ? 1 : 0.3 }}>
      <circle cx="29" cy="29" r="12" fill={on ? "#ffd400" : "#fff"} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return <circle key={i} cx={29 + Math.cos(a) * 22} cy={29 + Math.sin(a) * 22} r="3.4" fill={on ? "#ffd400" : "#fff"} />;
      })}
    </svg>
  );
}

function Crescent({ on }: { on: boolean }) {
  return (
    <svg width="50" height="58" viewBox="0 0 50 58" style={{ opacity: on ? 1 : 0.3 }}>
      <path d="M34 6 A23 23 0 1 0 44 46 A18 18 0 1 1 34 6 Z" fill={on ? "#9fd8ff" : "#fff"} />
    </svg>
  );
}

function Shards() {
  const shards = [
    { x: 1700, y: 600, s: 1.0, r: 20 }, { x: 1530, y: 760, s: 0.7, r: -30 }, { x: 1840, y: 840, s: 0.8, r: 50 },
    { x: 1460, y: 900, s: 0.5, r: 10 }, { x: 1780, y: 980, s: 0.6, r: -15 }, { x: 1620, y: 520, s: 0.45, r: 70 },
  ];
  return (
    <>
      {shards.map((sh, i) => (
        <motion.svg
          key={i}
          width="90" height="110" viewBox="0 0 90 110"
          style={{ position: "absolute", left: sh.x, top: sh.y }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.55, y: [0, -14, 0], rotate: [sh.r, sh.r + 8, sh.r] }}
          transition={{ opacity: { delay: 0.6 + i * 0.08 }, y: { duration: 5 + i, repeat: Infinity, ease: "easeInOut" }, rotate: { duration: 7 + i, repeat: Infinity, ease: "easeInOut" } }}
        >
          <polygon points={`${10 * sh.s},${0} ${90 * sh.s},${30 * sh.s} ${50 * sh.s},${110 * sh.s}`} fill="#a9dcff" />
        </motion.svg>
      ))}
    </>
  );
}

// ── FORM ──────────────────────────────────────────────────────────────────────

function EventForm({ day, onSave, onCancel }: {
  day: string;
  onSave: (e: Omit<CalendarEvent, "id">) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("");
  const [time, setTime]   = useState("");
  const [end, setEnd]     = useState("");
  const [kind, setKind]   = useState<EventKind>("plan");
  const [note, setNote]   = useState("");

  const save = () => {
    if (!title.trim()) return;
    onSave({
      title: title.trim(), date: day, kind,
      ...(time ? { time } : {}),
      ...(end && end > day ? { end } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    });
  };

  const field: React.CSSProperties = {
    width: "100%", background: "rgba(255,255,255,0.08)", border: "none", borderBottom: `3px solid ${CYAN}`,
    padding: "8px 14px", color: "#fff", fontFamily: FONT, fontWeight: 600, fontSize: 34, outline: "none",
    colorScheme: "dark",
  };
  const label: React.CSSProperties = {
    fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 26, letterSpacing: 1, color: CYAN, marginBottom: 6,
  };

  return (
    <motion.div
      initial={{ x: 700, rotate: 3, opacity: 0 }}
      animate={{ x: 0, rotate: -1.5, opacity: 1 }}
      exit={{ x: 700, rotate: 3, opacity: 0, transition: { duration: 0.2, ease: [0.64, 0, 0.78, 0] } }}
      transition={{ type: "spring", stiffness: 280, damping: 26 }}
      // Keep keys inside the form: Esc closes it instead of leaving the screen
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") onCancel();
        if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") { e.preventDefault(); save(); }
      }}
      style={{ position: "absolute", left: 1120, top: 170, width: 760, height: 760, pointerEvents: "all" }}
    >
      <div style={{ position: "absolute", inset: 0, transform: "translate(16px, 16px) rotate(1.5deg)", background: PINK }} />
      <div style={{ position: "absolute", inset: 0, background: NAVY, border: "6px solid #fff", padding: "26px 40px", display: "flex", flexDirection: "column", gap: 18 }}>

        <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
          <span style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 64, color: "#fff", letterSpacing: -3 }}>AGENDAR</span>
          <span style={{ fontFamily: FONT, fontWeight: 600, fontSize: 34, color: NAVY, background: CYAN, padding: "0 14px" }}>{shortDate(day)}</span>
        </div>

        <div>
          <div style={label}>¿QUÉ PASA ESE DÍA?</div>
          <input autoFocus value={title} onChange={e => setTitle(e.target.value)} maxLength={60} style={field} placeholder="—" />
        </div>

        <div style={{ display: "flex", gap: 24 }}>
          <div style={{ flex: 1 }}>
            <div style={label}>HORA (OPCIONAL)</div>
            <input type="time" value={time} onChange={e => setTime(e.target.value)} style={field} />
          </div>
          <div style={{ flex: 1.3 }}>
            <div style={label}>HASTA (OPCIONAL)</div>
            <input type="date" value={end} min={addDays(day, 1)} onChange={e => setEnd(e.target.value)} style={field} />
          </div>
        </div>

        <div>
          <div style={label}>TIPO</div>
          <div style={{ display: "flex", gap: 12 }}>
            {(Object.keys(KINDS) as EventKind[]).map(k => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                style={{
                  flex: 1, padding: "8px 0", cursor: "pointer", transform: "skewX(-12deg)",
                  background: `linear-gradient(90deg, ${KINDS[k].from}, ${KINDS[k].to})`,
                  border: kind === k ? "4px solid #fff" : "4px solid transparent",
                  opacity: kind === k ? 1 : 0.55,
                  fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 26, color: "#fff",
                }}
              >
                {KINDS[k].label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={label}>NOTA (OPCIONAL)</div>
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} maxLength={300} style={{ ...field, resize: "none", fontSize: 30 }} />
        </div>

        <div style={{ display: "flex", gap: 24, marginTop: "auto" }}>
          <KeyHint k="↵" label="Guardar" onClick={save} />
          <KeyHint k="ESC" label="Cancelar" onClick={onCancel} />
        </div>
      </div>
    </motion.div>
  );
}

// ── COMPONENT ─────────────────────────────────────────────────────────────────

export default function Calendar() {

  const scale = useStageScale();

  const [background]  = useState(randomBackground);
  const [today]       = useState(() => ymd(new Date()));
  const [cursor, setCursor]         = useState(today);
  const [dir, setDir]               = useState(0);          // -1 / +1 for month slide direction
  const [userEvents, setUserEvents] = useState<CalendarEvent[]>(loadUserEvents);
  const [focus, setFocus]           = useState<"grid" | "list">("grid");
  const [picked, setPicked]         = useState(0);          // selected card in the list
  const [formOpen, setFormOpen]     = useState(false);
  const [confirmId, setConfirmId]   = useState<string | null>(null);

  const cur   = parse(cursor);
  const year  = cur.getFullYear();
  const month = cur.getMonth();
  const monthKey = `${year}-${pad(month + 1)}`;

  const allEvents = [...CALENDAR_EVENTS, ...userEvents];
  const eventsOn  = (day: string) =>
    allEvents.filter(e => occursOn(e, day)).sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
  const dayEvents = eventsOn(cursor);
  const pickedEvent = focus === "list" ? dayEvents[picked] : undefined;

  const persist = (next: CalendarEvent[]) => {
    setUserEvents(next);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch {}
  };

  // ── navigation ──
  const goTo = (day: string, sound = true) => {
    if (day === cursor) return;
    const sameMonth = day.slice(0, 7) === cursor.slice(0, 7);
    if (!sameMonth) setDir(day > cursor ? 1 : -1);
    if (sound) playSfx(SFX.move);
    setCursor(day);
    setFocus("grid");
    setPicked(0);
    setConfirmId(null);
  };

  const changeMonth = (delta: number) => {
    playSfx(SFX.select, 0.6);
    setDir(delta);
    setCursor(c => moveMonth(c, delta));
    setFocus("grid");
    setPicked(0);
    setConfirmId(null);
  };

  const openForm = () => {
    playSfx(SFX.select);
    setFormOpen(true);
  };

  const closeForm = () => {
    playSfx(SFX.close);
    setFormOpen(false);
  };

  const saveEvent = (data: Omit<CalendarEvent, "id">) => {
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
    persist([...userEvents, { ...data, id }]);
    playSfx(SFX.select);
    setFormOpen(false);
  };

  const deletePicked = () => {
    const ev = dayEvents[picked];
    if (!ev || !userEvents.some(u => u.id === ev.id)) return;
    if (confirmId !== ev.id) { setConfirmId(ev.id); playSfx(SFX.move); return; }
    persist(userEvents.filter(u => u.id !== ev.id));
    playSfx(SFX.close);
    setConfirmId(null);
    const left = dayEvents.length - 1;
    if (left === 0) setFocus("grid");
    setPicked(p => Math.max(0, Math.min(p, left - 1)));
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (formOpen) return;
    const target = e.target as HTMLElement | null;
    if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
    const key = e.key.toLowerCase();

    if (key === "tab") {
      e.preventDefault();
      if (focus === "grid" && dayEvents.length) { playSfx(SFX.move); setFocus("list"); setPicked(0); }
      else if (focus === "list") { playSfx(SFX.move); setFocus("grid"); setConfirmId(null); }
      return;
    }

    if (focus === "list") {
      if (key === "arrowdown") { setPicked(p => Math.min(dayEvents.length - 1, p + 1)); setConfirmId(null); playSfx(SFX.move); }
      if (key === "arrowup")   { setPicked(p => Math.max(0, p - 1)); setConfirmId(null); playSfx(SFX.move); }
      if (key === "arrowleft") { setFocus("grid"); setConfirmId(null); playSfx(SFX.move); }
      if (key === "delete" || key === "backspace") deletePicked();
      return;
    }

    if (key === "arrowleft")  goTo(addDays(cursor, -1));
    if (key === "arrowright") goTo(addDays(cursor, 1));
    if (key === "arrowup")    goTo(addDays(cursor, -7));
    if (key === "arrowdown")  goTo(addDays(cursor, 7));
    if (key === "q" || key === "pageup")   changeMonth(-1);
    if (key === "e" || key === "pagedown") changeMonth(1);
    if (key === "t") { if (cursor.slice(0, 7) !== today.slice(0, 7)) setDir(today > cursor ? 1 : -1); goTo(today); }
    if (key === "enter") openForm();
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // ── month grid ──
  const firstWeekday = new Date(year, month, 1).getDay();
  const totalDays    = daysIn(year, month);
  const rows         = Math.ceil((firstWeekday + totalDays) / 7);
  const cells = Array.from({ length: totalDays }, (_, i) => {
    const idx = firstWeekday + i;
    const day = `${monthKey}-${pad(i + 1)}`;
    return { day, n: i + 1, col: idx % 7, row: Math.floor(idx / 7) };
  });

  // Multi-day events: one line per week row, between the first and last day in that row
  const segments: { key: string; row: number; c1: number; c2: number }[] = [];
  allEvents.forEach(ev => {
    const [a, b] = spanIn(ev, year);
    if (a === b && !ev.end) return;
    for (let r = 0; r < rows; r++) {
      const inRow = cells.filter(c => c.row === r && c.day >= a && c.day <= b);
      if (inRow.length > 1) segments.push({ key: `${ev.id}-${r}`, row: r, c1: inRow[0].col, c2: inRow[inRow.length - 1].col });
    }
  });

  const firstCard = Math.max(0, Math.min(picked - VISIBLE_CARDS + 1, dayEvents.length - VISIBLE_CARDS));
  const shownCards = dayEvents.slice(Math.max(0, firstCard), Math.max(0, firstCard) + VISIBLE_CARDS);

  const prevMonth = new Date(year, month - 1, 1).getMonth() + 1;
  const nextMonth = new Date(year, month + 1, 1).getMonth() + 1;

  const stage = (origin: string): React.CSSProperties => ({
    position: "absolute", width: 1920, height: 1080,
    transform: `scale(${scale})`, transformOrigin: origin,
    pointerEvents: "none",
  });

  const outlined = (stroke: string, w = 3) => ({ WebkitTextStroke: `${w}px ${stroke}`, paintOrder: "stroke fill" } as const);

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: "linear-gradient(135deg, #ffffff 0%, #eef9ff 55%, #cdeeff 100%)" }}>

      {/* ══ LEFT STAGE: calendar ══ */}
      <div style={{ ...stage("top left"), left: 0, top: "50%", marginTop: -540 * scale }}>

        {/* Big circle with a tinted scene inside */}
        <motion.div
          initial={{ scale: 0, rotate: -40 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
          style={{ position: "absolute", left: -500, top: -600, width: 1800, height: 1800, borderRadius: "50%", overflow: "hidden", background: "#0b2bd6" }}
        >
          <video key={background} autoPlay loop muted playsInline style={{ position: "absolute", left: 500, top: 600, width: 1920, height: 1080, objectFit: "cover", filter: "grayscale(1)" }}>
            <source src={background} type="video/mp4" />
          </video>
          <div style={{ position: "absolute", inset: 0, mixBlendMode: "multiply", background: "linear-gradient(180deg, #57d2ff 30%, #1a46f0 55%, #08105e 85%)" }} />
          <div style={{ position: "absolute", inset: 0, opacity: 0.55, background: "linear-gradient(180deg, #3cc4ff 30%, #1638e0 58%, #060c4a 85%)" }} />
        </motion.div>

        {/* Big month number */}
        <AnimatePresence initial custom={dir}>
          <motion.div
            key={monthKey}
            custom={dir}
            variants={{
              enter: (d: number) => ({ x: d * 520, y: d === 0 ? -220 : 0, rotate: d * 10, opacity: 0 }),
              center: { x: 0, y: 0, rotate: 0, opacity: 1 },
              exit:  (d: number) => ({ x: d * -520, rotate: d * -10, opacity: 0 }),
            }}
            initial="enter" animate="center" exit="exit"
            transition={{ type: "spring", stiffness: 260, damping: 28, delay: dir === 0 ? 0.2 : 0 }}
            style={{
              position: "absolute", left: 380, width: 520, top: -70, textAlign: "center",
              fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 440, lineHeight: 1,
              letterSpacing: month + 1 >= 10 ? -18 : 0, color: NAVY, userSelect: "none",
            }}
          >
            {month + 1}
          </motion.div>
        </AnimatePresence>

        {/* Title + year */}
        <motion.div
          initial={{ x: -500 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26, delay: 0.15 }}
          style={{ position: "absolute", left: -6, top: 10 }}
        >
          <div style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 100, lineHeight: 1, letterSpacing: -6, color: "#fff" }}>
            CALENDARIO
          </div>
          <div style={{ marginTop: 2, textAlign: "right", fontFamily: GEO, fontStyle: "italic", fontWeight: 800, fontSize: 36, letterSpacing: 16, color: "#fff" }}>
            {String(year).split("").join(" ")}
          </div>
        </motion.div>

        {/* Previous / next month */}
        <motion.div
          initial={{ opacity: 0, x: -80 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          onClick={() => changeMonth(-1)}
          style={{ position: "absolute", left: 40, top: 140, display: "flex", alignItems: "center", cursor: "pointer", pointerEvents: "all" }}
        >
          <span style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 190, lineHeight: 1, letterSpacing: -6, color: NAVY }}>{prevMonth}</span>
          <motion.span animate={{ x: [0, -8, 0] }} transition={{ duration: 1.1, repeat: Infinity }} style={{ fontFamily: GEO, fontWeight: 900, fontSize: 80, color: RED, marginLeft: 6, ...outlined("#fff", 3) }}>‹</motion.span>
          <span style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 92, color: "#fff", letterSpacing: -4, ...outlined(NAVY, 4) }}>Q</span>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
          onClick={() => changeMonth(1)}
          style={{ position: "absolute", left: 810, top: 140, display: "flex", alignItems: "center", cursor: "pointer", pointerEvents: "all" }}
        >
          <span style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 92, color: "#fff", letterSpacing: -4, ...outlined(NAVY, 4) }}>E</span>
          <motion.span animate={{ x: [0, 8, 0] }} transition={{ duration: 1.1, repeat: Infinity }} style={{ fontFamily: GEO, fontWeight: 900, fontSize: 80, color: RED, marginRight: 6, ...outlined("#fff", 3) }}>›</motion.span>
          <span style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 190, lineHeight: 1, letterSpacing: -6, color: NAVY }}>{nextMonth}</span>
        </motion.div>

        {/* Weekday labels */}
        {WEEK_LABELS.map((w, c) => (
          <motion.div
            key={w}
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + c * 0.03 }}
            style={{
              position: "absolute", left: COL_X(c) - 60, width: 120, top: 288, textAlign: "center",
              fontFamily: FONT, fontWeight: 800, fontSize: 40, letterSpacing: 1,
              color: c === 0 ? RED : c === 6 ? CYAN : "#fff",
            }}
          >
            {w}
          </motion.div>
        ))}

        {/* Days */}
        <AnimatePresence initial custom={dir} mode="popLayout">
          <motion.div
            key={monthKey}
            custom={dir}
            variants={{
              enter: (d: number) => ({ x: d * 160, opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit:  (d: number) => ({ x: d * -160, opacity: 0, transition: { duration: 0.16 } }),
            }}
            initial="enter" animate="center" exit="exit"
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            style={{ position: "absolute", inset: 0 }}
          >
            {/* Range lines */}
            {segments.map(s => (
              <div key={s.key} style={{
                position: "absolute", left: COL_X(s.c1), width: COL_X(s.c2) - COL_X(s.c1), top: ROW_Y(s.row) + 35, height: 3, background: "#fff",
              }} />
            ))}

            {cells.map(({ day, n, col, row }) => {
              const isToday  = day === today;
              const isCursor = day === cursor;
              const hasEvent = eventsOn(day).length > 0;
              const full     = isFullMoon(day);
              const color    = isToday ? (col === 0 ? RED : "#fff") : col === 0 ? RED : col === 6 ? CYAN : "#fff";
              return (
                <motion.div
                  key={day}
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: day < today && !isCursor ? 0.72 : 1, scale: 1 }}
                  transition={{ delay: 0.25 + (row + col) * 0.025, type: "spring", stiffness: 420, damping: 24 }}
                  onClick={() => goTo(day)}
                  onDoubleClick={() => { goTo(day, false); openForm(); }}
                  style={{ position: "absolute", left: COL_X(col) - 55, top: ROW_Y(row) - 55, width: 110, height: 110, cursor: "pointer", pointerEvents: "all" }}
                >
                  {full && (
                    <div title="Luna llena" style={{
                      position: "absolute", left: 7, top: 7, width: 96, height: 96, borderRadius: "50%",
                      border: "3px solid rgba(255,255,255,0.35)",
                      background: "linear-gradient(135deg, rgba(255,255,255,0.28) 50%, rgba(255,255,255,0.06) 50%)",
                    }} />
                  )}
                  {isToday && (
                    <motion.div
                      animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2.4, repeat: Infinity }}
                      style={{ position: "absolute", left: 7, top: 7, width: 96, height: 96, borderRadius: "50%", background: `radial-gradient(circle at 40% 35%, #f3c443, ${GOLD} 70%)`, boxShadow: "0 0 18px rgba(217,165,33,0.6)" }}
                    />
                  )}
                  {isCursor && (
                    <>
                      <motion.svg
                        key={`tri-${day}`}
                        width="150" height="150" viewBox="0 0 150 150"
                        style={{ position: "absolute", left: -20, top: -20 }}
                        initial={{ rotate: -120, scale: 0.2, opacity: 0 }}
                        animate={{ rotate: 0, scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 22 }}
                      >
                        <polygon points="10,128 70,20 140,104" fill={PINK} />
                      </motion.svg>
                      <motion.div
                        key={`ring-${day}`}
                        initial={{ scale: 1.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.2 }}
                        style={{ position: "absolute", left: 7, top: 7, width: 96, height: 96, borderRadius: "50%", border: `3px solid ${GOLD}` }}
                      />
                    </>
                  )}
                  {isToday && (
                    <div style={{ position: "absolute", left: 0, right: 0, top: -30, textAlign: "center", fontFamily: GEO, fontWeight: 800, fontSize: 22, letterSpacing: 1, color: "#fff" }}>
                      HOY
                    </div>
                  )}
                  <div style={{
                    position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: GEO, fontStyle: "italic", fontWeight: 600, fontSize: 58, letterSpacing: -3,
                    color: isCursor ? "#111" : color,
                    textShadow: isCursor ? "none" : "0 2px 6px rgba(0,0,0,0.25)",
                  }}>
                    {n}
                  </div>
                  {hasEvent && (
                    <motion.div
                      animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 1.8, repeat: Infinity, delay: (row + col) * 0.1 }}
                      style={{ position: "absolute", left: 47, top: 82, width: 16, height: 16, borderRadius: "50%", background: "#fff", boxShadow: "0 0 6px rgba(255,255,255,0.8)" }}
                    />
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ══ RIGHT STAGE: plans ══ */}
      <div style={{ ...stage("top right"), right: 0, top: 0 }}>

        <Shards />

        {/* Header band */}
        <motion.svg
          width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}
          initial={{ x: 700 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 220, damping: 26, delay: 0.1 }}
        >
          <polygon points="1240,0 1920,0 1920,300 1700,300 1580,150 1480,150" fill={CYAN} />
        </motion.svg>
        <motion.div
          initial={{ opacity: 0, y: -60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, type: "spring", stiffness: 300, damping: 22 }}
          style={{ position: "absolute", right: -6, top: -26, display: "flex", alignItems: "flex-end", gap: 14 }}
        >
          <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 36, color: NAVY, marginBottom: 58 }}>Tus</span>
          <span style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 170, lineHeight: 1, letterSpacing: -10, color: NAVY }}>PLANES</span>
        </motion.div>

        {/* Cards */}
        <div style={{ position: "absolute", left: 1395, top: 165, width: 560, pointerEvents: "all" }}>
          <AnimatePresence mode="popLayout">
            {shownCards.map((ev, i) => {
              const k = KINDS[ev.kind] ?? KINDS.otro;
              const isPicked = focus === "list" && dayEvents[picked]?.id === ev.id;
              const night = ev.time ? ev.time >= "18:00" || ev.time < "06:00" : false;
              const isMine = userEvents.some(u => u.id === ev.id);
              return (
                <motion.div
                  key={`${cursor}-${ev.id}`}
                  layout
                  initial={{ x: 600, opacity: 0 }}
                  animate={{ x: isPicked ? -20 : 0, opacity: 1 }}
                  exit={{ x: 600, opacity: 0, transition: { duration: 0.15 } }}
                  transition={{ type: "spring", stiffness: 420, damping: 32, delay: i * 0.05 }}
                  onClick={() => { setFocus("list"); setPicked(dayEvents.indexOf(ev)); playSfx(SFX.move); }}
                  style={{
                    position: "relative", height: CARD_H, marginBottom: CARD_GAP, cursor: "pointer", overflow: "hidden",
                    background: `linear-gradient(100deg, ${k.from} 0%, ${k.to} 100%)`,
                    border: isPicked ? "5px solid #fff" : "5px solid transparent",
                    boxShadow: isPicked ? `8px 0 0 ${RED}, 0 8px 22px rgba(0,0,0,0.35)` : "0 6px 16px rgba(0,0,0,0.25)",
                  }}
                >
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, transparent 0 55%, rgba(255,255,255,0.1) 55% 70%, transparent 70%)" }} />
                  {isPicked && <div style={{ position: "absolute", right: 0, bottom: 0, width: 90, height: 90, background: "#fff", clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }} />}
                  <div style={{ position: "absolute", left: 18, top: 30, display: "flex", gap: 4 }}>
                    <Sun on={!night} />
                    <Crescent on={night} />
                  </div>
                  <div style={{
                    position: "absolute", left: 150, right: 30, top: 10,
                    fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 52, color: "#fff", letterSpacing: -1,
                    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  }}>
                    {ev.title}
                  </div>
                  <div style={{ position: "absolute", left: 150, top: 72, display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ background: "#fff", color: "#222", fontFamily: FONT, fontWeight: 700, fontSize: 26, padding: "0 8px", borderRadius: 4 }}>
                      {ev.time ? "Hora" : "Día"}
                    </span>
                    <span style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 30, color: "#fff" }}>
                      {ev.time ?? "Todo el día"}
                    </span>
                    {confirmId === ev.id && (
                      <span style={{ marginLeft: 12, background: RED, color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: 24, padding: "0 10px" }}>
                        ¿Borrar? Supr otra vez
                      </span>
                    )}
                    {!isMine && isPicked && (
                      <span style={{ marginLeft: 12, color: "rgba(255,255,255,0.7)", fontFamily: FONT, fontStyle: "italic", fontSize: 22 }}>fijo</span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {dayEvents.length > VISIBLE_CARDS && (
            <div style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 26, color: NAVY, textAlign: "right", paddingRight: 30 }}>
              {Math.max(0, firstCard) + 1}–{Math.min(dayEvents.length, Math.max(0, firstCard) + VISIBLE_CARDS)} de {dayEvents.length}
            </div>
          )}
        </div>

        {/* Info */}
        <motion.div
          key={cursor + focus + picked}
          initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}
          style={{ position: "absolute", left: 1250, top: 590, width: 640 }}
        >
          <div style={{ display: "inline-block", background: CYAN, padding: "2px 46px 2px 46px", fontFamily: FONT, fontWeight: 600, fontSize: 38, color: NAVY }}>
            {shortDate(cursor)}
          </div>
          <div style={{ marginTop: 22, marginLeft: 50, fontFamily: FONT, fontWeight: 600, fontSize: 36, lineHeight: 1.35, color: "#57607a" }}>
            {pickedEvent ? (
              <div style={{ display: "flex", gap: 18 }}>
                <span style={{ flexShrink: 0, height: 30, marginTop: 8, padding: "0 14px", border: "2px solid #57607a", borderRadius: 15, fontSize: 20, lineHeight: "26px" }}>Info</span>
                <div>
                  <div style={{ color: NAVY }}>{pickedEvent.title}</div>
                  <div>Tipo: {(KINDS[pickedEvent.kind] ?? KINDS.otro).label}{pickedEvent.yearly ? " (cada año)" : ""}</div>
                  <div>Hora: {pickedEvent.time ?? "Todo el día"}</div>
                  {pickedEvent.end && <div>Hasta: {shortDate(spanIn(pickedEvent, year)[1])}</div>}
                  {pickedEvent.note && <div style={{ whiteSpace: "pre-line" }}>{pickedEvent.note}</div>}
                </div>
              </div>
            ) : dayEvents.length ? (
              dayEvents.slice(0, 4).map(ev => <div key={ev.id}>• {ev.title}</div>)
            ) : (
              <div style={{ color: "#a9b2c4" }}>• Nada en particular</div>
            )}
            {isFullMoon(cursor) && !pickedEvent && (
              <div style={{ color: "#8a6f12", fontStyle: "italic" }}>☾ Luna llena</div>
            )}
          </div>
        </motion.div>

        {/* Guide prompt */}
        <div style={{ position: "absolute", right: 55, top: 930 }}>
          <span style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 46, color: "#fff", letterSpacing: -1, ...outlined(NAVY, 4) }}>
            {focus === "list" ? "¿Qué querés hacer con este plan?" : "¿Qué planes querés ver?"}
          </span>
        </div>
        <div style={{ position: "absolute", left: 1330, right: 0, top: 986, height: 3, background: NAVY }} />
        <div style={{ position: "absolute", left: 1335, top: 966, fontFamily: FONT, fontWeight: 700, fontSize: 18, color: NAVY }}>Guía</div>

        {/* Hints */}
        <div style={{ position: "absolute", right: 50, top: 1004, display: "flex", gap: 20 }}>
          {focus === "list" ? (
            <>
              <KeyHint k="Supr" label="Borrar" onClick={deletePicked} />
              <KeyHint k="Tab" label="Calendario" onClick={() => { setFocus("grid"); setConfirmId(null); }} />
            </>
          ) : (
            <>
              <KeyHint k="↵" label="Agendar" onClick={openForm} />
              {dayEvents.length > 0 && <KeyHint k="Tab" label="Planes" onClick={() => { setFocus("list"); setPicked(0); }} />}
              <KeyHint k="T" label="Hoy" onClick={() => goTo(today)} />
            </>
          )}
          <KeyHint k="ESC" label="Volver" />
        </div>

        <AnimatePresence>
          {formOpen && <EventForm key="form" day={cursor} onSave={saveEvent} onCancel={closeForm} />}
        </AnimatePresence>
      </div>

    </div>
  );
}
