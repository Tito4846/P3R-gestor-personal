"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CALENDAR_EVENTS, type CalendarEvent, type EventKind } from "@/data/portfolio";
import { CAL, CURVE_UP3, F, Sprite, WaterLight, frames } from "./p3r";
import { Guide, SKIP, Shards, TabKey, WATER } from "./camp";
import { FONT, GEO, KeyHint, SFX, moonPhase, playSfx, useStageScale } from "./shared";

// ── CONFIG ────────────────────────────────────────────────────────────────────

const STORE_KEY = "calendario-eventos";
const NAVY      = "#080543";
const RED       = "#ff2a3d";
const CYAN      = "#46e6fe";
const GOLD      = "#d9a521";
const PINK      = "#f772f7";

const COL_X     = (c: number) => 232 + c * 110;  // centre of each weekday column
const ROW_Y     = (r: number) => 390 + r * 110;  // centre of each week row
const CARD_H    = 124;
const CARD_GAP  = 12;
const VISIBLE_CARDS = 3;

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

// Opening: what appears, after how many frames, and for how long
// (DT_CampCalendarEditParameterDataTable)
const IN = {
  circle: frames(6, 3), year: frames(1, 3), help: frames(3, 3), info: frames(3, 4),
  month: frames(3, 7), title: frames(3, 7), arrows: frames(3, 9), days: frames(3, 9),
};
const BANNER_IN = 9, BANNER_CHANGE = 2;            // delay when opening / when the day changes
const MONTH_OUT = frames(2), MONTH_IN = frames(2);  // month change
const CURSOR_MOVE = frames(3);
const colourFade = { transition: `background ${3 * F}s` };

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
      exit={{ x: 700, rotate: 3, opacity: 0, transition: frames(2) }}
      transition={frames(4, 0, CURVE_UP3)}
      // Keep keys inside the form: Esc closes it instead of leaving the screen
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") onCancel();
        if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") { e.preventDefault(); save(); }
      }}
      style={{ position: "absolute", left: 1120, top: 150, width: 760, height: 800, pointerEvents: "all" }}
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

  const [today]       = useState(() => ymd(new Date()));
  const [cursor, setCursor]         = useState(today);
  const [dir, setDir]               = useState(0);          // -1 / +1 for month slide direction
  const [userEvents, setUserEvents] = useState<CalendarEvent[]>(loadUserEvents);
  const [focus, setFocus]           = useState<"grid" | "list">("grid");
  const [picked, setPicked]         = useState(0);          // selected card in the list
  const [formOpen, setFormOpen]     = useState(false);
  const [confirmId, setConfirmId]   = useState<string | null>(null);

  // After the opening, cards use the (shorter) day-change delay
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOpened(true), 20 * F * 1000);
    return () => clearTimeout(t);
  }, []);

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

  const dayColor = (col: number) => (col === 0 ? RED : col === 6 ? CYAN : "#fff");
  const cursorIdx = firstWeekday + cur.getDate() - 1;
  const cursorX = COL_X(cursorIdx % 7), cursorY = ROW_Y(Math.floor(cursorIdx / 7));

  const firstCard = Math.max(0, Math.min(picked - VISIBLE_CARDS + 1, dayEvents.length - VISIBLE_CARDS));
  const shownCards = dayEvents.slice(Math.max(0, firstCard), Math.max(0, firstCard) + VISIBLE_CARDS);

  const prevMonth = new Date(year, month - 1, 1).getMonth() + 1;
  const nextMonth = new Date(year, month + 1, 1).getMonth() + 1;

  const stage = (origin: string): React.CSSProperties => ({
    position: "absolute", width: 1920, height: 1080,
    transform: `scale(${scale})`, transformOrigin: origin,
    pointerEvents: "none",
  });


  return (
    <div className="absolute inset-0 overflow-clip" style={{ background: "linear-gradient(135deg, #ffffff 0%, #eef9ff 55%, #cdeeff 100%)" }}>

      {/* ══ LEFT STAGE: calendar ══ */}
      <div style={{ ...stage("top left"), left: 0, top: "50%", marginTop: -540 * scale }}>

        {/* Water, seen through a round hole in the white page */}
        <div style={{ position: "absolute", left: 0, top: -600, width: 1400, height: 2280, background: `linear-gradient(${WATER[0]} 26%, ${WATER[1]} 44%, ${WATER[2]} 74%)` }}>
          <WaterLight src="/p3r/pantallas/calendario/agua.bin" style={{ left: 0, top: 600, width: 1920, height: 1080, maxWidth: "none" }} />
        </div>
        <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <linearGradient id="cal-page" gradientUnits="userSpaceOnUse" x1="210" y1="-210" x2="1710" y2="1290">
              <stop offset="0" stopColor="#ffffff" /><stop offset="0.55" stopColor="#eef9ff" /><stop offset="1" stopColor="#cdeeff" />
            </linearGradient>
          </defs>
          <motion.circle
            cx={440} cy={170} fill="none" stroke="url(#cal-page)" strokeWidth={5000}
            initial={{ r: 2500 }} animate={{ r: 2500 + 915 }} transition={IN.circle}
          />
        </svg>

        {/* Big month number */}
        <AnimatePresence mode="wait">
          <motion.div
            key={monthKey}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: dir === 0 ? IN.month : MONTH_IN }}
            exit={{ opacity: 0, transition: MONTH_OUT }}
            style={{ position: "absolute", left: 442, top: -18 }}
          >
            <Sprite rect={CAL.month(month + 1)} scale={1.75} color={NAVY} />
          </motion.div>
        </AnimatePresence>

        {/* Title + year */}
        <motion.div
          initial={{ x: -500 }} animate={{ x: 0 }} transition={IN.title}
          style={{ position: "absolute", left: 10, top: 12 }}
        >
          <Sprite rect={CAL.title} color="#fff" />
        </motion.div>
        <motion.div
          key={year}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={IN.year}
          style={{ position: "absolute", left: 432, top: 88, fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 29, letterSpacing: 5, color: "#fff" }}
        >
          {String(year).split("").join(" ")}
        </motion.div>

        {/* Previous / next month */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={IN.arrows} style={{ pointerEvents: "all" }}>
          <Sprite rect={CAL.month(prevMonth)} scale={0.8} color={NAVY} style={{ position: "absolute", left: 18, top: 148 }} />
          <Sprite rect={CAL.month(nextMonth)} scale={0.8} color={NAVY} style={{ position: "absolute", left: 945, top: 148 }} />
          <TabKey k="Q" side="left" x={120} y={193} onClick={() => changeMonth(-1)} />
          <TabKey k="E" side="right" x={833} y={193} onClick={() => changeMonth(1)} />
        </motion.div>

        {/* Weekday labels */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={IN.days}>
          {WEEK_SHORT.map((w, c) => (
            <Sprite key={w} rect={CAL.week(c)} scale={0.9} color={dayColor(c)} style={{ position: "absolute", left: COL_X(c) - 58, top: 292 }} />
          ))}
        </motion.div>

        {/* Moon and today discs, under the cursor */}
        <motion.div key={`discs-${monthKey}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={dir === 0 ? IN.days : frames(2, 2)}>
          {cells.filter(c => isFullMoon(c.day)).map(({ day, col, row }) => (
            <motion.div
              key={day} title="Luna llena"
              animate={{ opacity: [1, 0.45, 1] }} transition={{ duration: 90 * F, repeat: Infinity, ease: "easeInOut" }}
              style={{
                position: "absolute", left: COL_X(col) - 48, top: ROW_Y(row) - 48, width: 96, height: 96, borderRadius: "50%",
                border: "3px solid rgba(255,255,255,0.5)",
                background: "linear-gradient(135deg, rgba(255,255,255,0.38) 50%, rgba(255,255,255,0.1) 50%)",
              }}
            />
          ))}
          {cells.filter(c => c.day === today).map(({ day, col, row }) => (
            <Sprite key={day} rect={CAL.disc} scale={0.94} color={GOLD} style={{ position: "absolute", left: COL_X(col) - 54, top: ROW_Y(row) - 51 }} />
          ))}
        </motion.div>

        {/* Cursor: glides between days in 3 frames */}
        <motion.div
          initial={{ x: cursorX, y: cursorY, opacity: 0 }}
          animate={{ x: cursorX, y: cursorY, opacity: 1 }}
          transition={{ x: CURSOR_MOVE, y: CURSOR_MOVE, opacity: IN.days }}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          <motion.div
            animate={{ scale: [1, 1.06, 1, 1] }}
            transition={{ duration: 10 * F, times: [0, 0.4, 0.8, 1], repeat: Infinity }}
            style={{ position: "absolute", left: -78, top: -62, width: 158, height: 116 }}
          >
            <Sprite rect={CAL.triangle} scale={0.85} color={PINK} />
          </motion.div>
          <Sprite rect={CAL.ring} scale={0.94} color={GOLD} style={{ position: "absolute", left: -54, top: -51 }} />
        </motion.div>

        {/* Days */}
        <AnimatePresence mode="wait">
          <motion.div
            key={monthKey}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: dir === 0 ? IN.days : MONTH_IN }}
            exit={{ opacity: 0, transition: MONTH_OUT }}
            style={{ position: "absolute", inset: 0 }}
          >
            {/* Range lines */}
            {segments.map(s => (
              <div key={s.key} style={{
                position: "absolute", left: COL_X(s.c1), width: COL_X(s.c2) - COL_X(s.c1), top: ROW_Y(s.row) + 35, height: 3, background: "#fff",
              }} />
            ))}

            {cells.map(({ day, n, col, row }) => {
              const isCursor = day === cursor;
              return (
                <div
                  key={day}
                  onClick={() => goTo(day)}
                  onDoubleClick={() => { goTo(day, false); openForm(); }}
                  style={{
                    position: "absolute", left: COL_X(col) - 55, top: ROW_Y(row) - 55, width: 110, height: 110, cursor: "pointer", pointerEvents: "all",
                    opacity: day < today && !isCursor ? 0.72 : 1,
                  }}
                >
                  {day === today && (
                    <Sprite rect={CAL.today} scale={0.9} color="#fff" style={{ position: "absolute", left: 2, top: -24 }} />
                  )}
                  <Sprite
                    rect={CAL.day(n)} scale={1.2} color={isCursor ? "#111" : dayColor(col)}
                    style={{ position: "absolute", left: -5, top: 26, ...colourFade }}
                  />
                  {eventsOn(day).length > 0 && (
                    <div style={{ position: "absolute", left: 47, top: 82, width: 16, height: 16, borderRadius: "50%", background: "#fff", boxShadow: "0 0 6px rgba(255,255,255,0.8)" }} />
                  )}
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ══ RIGHT STAGE: plans ══ */}
      <div style={{ ...stage("top right"), right: 0, top: 0 }}>

        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, clipPath: "polygon(1360px 0, 100% 0, 100% 100%, 760px 100%, 1180px 700px)" }}>
          <Shards tint="linear-gradient(120deg, rgba(120,200,255,0.55), rgba(235,248,255,0.8))" />
        </div>

        {/* Header band */}
        <motion.svg
          width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}
          initial={{ x: 700 }} animate={{ x: 0 }} transition={IN.help}
        >
          <polygon points="1210,0 1920,0 1920,390" fill={CYAN} />
        </motion.svg>
        <motion.div
          initial={{ opacity: 0, x: 400 }} animate={{ opacity: 1, x: 0 }} transition={IN.title}
          style={{ position: "absolute", right: -6, top: -14, display: "flex", alignItems: "flex-end", gap: 14 }}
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
                  layout="position"
                  initial={{ x: 600, opacity: 0 }}
                  animate={{ x: isPicked ? -20 : 0, opacity: 1 }}
                  exit={{ x: 600, opacity: 0, transition: frames(3) }}
                  transition={isPicked ? frames(3) : frames(3, (opened ? BANNER_CHANGE : BANNER_IN) + i)}
                  onClick={() => { setFocus("list"); setPicked(dayEvents.indexOf(ev)); playSfx(SFX.move); }}
                  style={{
                    position: "relative", height: CARD_H, marginBottom: CARD_GAP, cursor: "pointer", overflow: "hidden",
                    background: `linear-gradient(100deg, ${k.from} 0%, ${k.to} 100%)`,
                    boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
                  }}
                >
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, transparent 0 55%, rgba(255,255,255,0.1) 55% 70%, transparent 70%)" }} />
                  {/* Banner cursor: red arrives after the white */}
                  {isPicked && (
                    <>
                      <motion.div
                        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={frames(2, 5)}
                        style={{ position: "absolute", right: 0, bottom: 0, width: 116, height: 116, originX: 1, background: RED, clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }}
                      />
                      <motion.div
                        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={frames(3, 2)}
                        style={{ position: "absolute", inset: 0, originX: 0, border: "5px solid #fff" }}
                      />
                      <motion.div
                        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={frames(3, 2)}
                        style={{ position: "absolute", right: 0, bottom: 0, width: 90, height: 90, originX: 1, background: "#fff", clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }}
                      />
                    </>
                  )}
                  <div style={{ position: "absolute", left: 18, top: 30, display: "flex", gap: 4 }}>
                    <Sprite rect={CAL.sun}  color={night ? "rgba(255,255,255,0.3)" : "#ffd400"} />
                    <Sprite rect={CAL.moon} color={night ? "#9fd8ff" : "rgba(255,255,255,0.3)"} />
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
          initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={opened ? frames(2, 2) : IN.info}
          style={{ position: "absolute", left: 1250, top: 590, width: 640 }}
        >
          <div style={{ display: "inline-block", background: CYAN, padding: "2px 46px", fontFamily: SKIP, fontSize: 38, color: NAVY }}>
            {shortDate(cursor)}
          </div>
          <div style={{ marginTop: 22, marginLeft: 50, fontFamily: SKIP, fontSize: 36, lineHeight: 1.35, color: "#57607a" }}>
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

        <Guide
          text={focus === "list" ? "¿Qué querés hacer con este plan?" : "¿Qué planes querés ver?"}
          keys={focus === "list"
            ? [["Supr", "Borrar", deletePicked], ["Tab", "Calendario", () => { setFocus("grid"); setConfirmId(null); }], ["ESC", "Volver"]]
            : [
                ["↵", "Agendar", openForm],
                ...(dayEvents.length ? [["Tab", "Planes", () => { setFocus("list"); setPicked(0); }] as [string, string, () => void]] : []),
                ["T", "Hoy", () => goTo(today)],
                ["ESC", "Volver"],
              ]}
        />

        <AnimatePresence>
          {formOpen && <EventForm key="form" day={cursor} onSave={saveEvent} onCancel={closeForm} />}
        </AnimatePresence>
      </div>

    </div>
  );
}
