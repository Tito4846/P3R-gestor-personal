"use client";

// BIBLIOTECA: what is being read, watched or studied, as the game's Compendium in the
// Velvet Room (CombineSummon: DT_UILayout_CombineSummon and SPR_UI_Facility_Combine).

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CATEGORIES, MEDIA_STATES, UNITS, advance, newId, type Category, type MediaItem, type MediaState } from "@/data/registro";
import { library, profile } from "./almacen";
import { CURSOR_MOVE, LIST_IN, Par, SQUEEZE, Shards, Txt } from "./camp";
import { useMoney, walletText } from "./dinero";
import { CURVE_UP3, frames } from "./p3r";
import { Choice, FIELD, Field, Sheet, Unsaved, useKeys } from "./registro";
import { FONT, KeyHint, SFX, playSfx, useStageScale } from "./shared";
import { Caustics, Line, Numerals, Room, Summon, Sweep, TEAL, Tinted, Title, VIOLET, useCount } from "./Velvet";

type Filter = MediaState | "todo";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "todo", label: "Todo" },
  ...(Object.keys(MEDIA_STATES) as MediaState[]).map(id => ({ id, label: MEDIA_STATES[id].label })),
];
const CATEGORY_IDS = Object.keys(CATEGORIES) as Category[];
const STATE_IDS = Object.keys(MEDIA_STATES) as MediaState[];

const rateOf = (m: MediaItem) => (m.state === "completado" ? 1 : m.total ? Math.min(1, m.progress / m.total) : 0);

// ── FORM ──────────────────────────────────────────────────────────────────────

const number = (s: string) => { const n = Math.floor(Number(s)); return s.trim() && Number.isFinite(n) && n >= 0 ? n : undefined; };

function MediaForm({ item, onSave, onCancel }: { item?: MediaItem; onSave: (m: MediaItem) => void; onCancel: () => void }) {
  const [title, setTitle]       = useState(item?.title ?? "");
  const [category, setCategory] = useState<Category>(item?.category ?? "libro");
  const [state, setState]       = useState<MediaState>(item?.state ?? "pendiente");
  const [unit, setUnit]         = useState(item?.unit ?? CATEGORIES.libro.unit);
  const [progress, setProgress] = useState(item?.progress ? String(item.progress) : "");
  const [total, setTotal]       = useState(item?.total ? String(item.total) : "");
  const [score, setScore]       = useState(item?.score);
  const [note, setNote]         = useState(item?.note ?? "");

  const save = () => {
    if (!title.trim()) return;
    const top = number(total) || undefined;
    onSave({
      id: item?.id ?? newId(), title: title.trim(), category, state, unit, score, note: note.trim(), updated: Date.now(),
      total: top, progress: state === "completado" && top ? top : Math.min(number(progress) ?? 0, top ?? Infinity),
    });
  };

  return (
    <Sheet title={item ? "EDITAR" : "AGREGAR"} width={940} onSave={save} onCancel={onCancel}>
      <Field label="TÍTULO"><input value={title} onChange={e => setTitle(e.target.value)} maxLength={120} style={FIELD} placeholder="—" /></Field>
      <Field label="CATEGORÍA">
        <div style={{ display: "flex", gap: 10 }}>
          {CATEGORY_IDS.map(c => <Choice key={c} on={c === category} color={CATEGORIES[c].color} onClick={() => { setCategory(c); setUnit(CATEGORIES[c].unit); }}>{CATEGORIES[c].label}</Choice>)}
        </div>
      </Field>
      <Field label="ESTADO">
        <div style={{ display: "flex", gap: 10 }}>
          {STATE_IDS.map(s => <Choice key={s} on={s === state} color={MEDIA_STATES[s].color} onClick={() => setState(s)}>{MEDIA_STATES[s].label}</Choice>)}
        </div>
      </Field>
      <div style={{ display: "flex", gap: 24 }}>
        <Field label="VOY POR" flex={1}><input type="number" min={0} value={progress} onChange={e => setProgress(e.target.value)} style={FIELD} placeholder="0" /></Field>
        <Field label="DE TOTAL" flex={1}><input type="number" min={0} value={total} onChange={e => setTotal(e.target.value)} style={FIELD} placeholder="—" /></Field>
        <Field label="SE CUENTA POR" flex={3}>
          <div style={{ display: "flex", gap: 8 }}>{UNITS.map(u => <Choice key={u} on={u === unit} onClick={() => setUnit(u)}>{u}</Choice>)}</div>
        </Field>
      </div>
      <Field label="PUNTUACIÓN (OPCIONAL)">
        <div style={{ display: "flex", gap: 8 }}>
          {Array.from({ length: 10 }, (_, i) => i + 1).map(n => <Choice key={n} on={n === score} onClick={() => setScore(n === score ? undefined : n)}>{n}</Choice>)}
        </div>
      </Field>
      <Field label="NOTA O RESEÑA (OPCIONAL)">
        <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} maxLength={600} style={{ ...FIELD, resize: "none", fontSize: 28 }} />
      </Field>
    </Sheet>
  );
}

// ── PIECES OF THE SCREEN ──────────────────────────────────────────────────────

const LIST = { x: 773, y: 286, w: 970, h: 630 };
const ROW_H = 63, VISIBLE = 7;             // the game shows ten: the last three are for the details
const TAB = { x: 505, y: 224, dx: 136, dy: -40, angle: -16.5 };

const black: React.CSSProperties = { position: "absolute", background: "#000", transform: "rotate(-5deg)" };

/** Level and name, and below the money and what is left of the chosen one. */
function Profile({ level, left }: { level: number; left: string }) {
  const money = useMoney(), { name, surname } = profile.use().data, who = `${name} ${surname}`.trim() || "—";
  return (
    <motion.div initial={{ x: -500 }} animate={{ x: 0 }} transition={frames(8, 2)} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
      <div style={{ ...black, left: -40, top: 22, width: 460, height: 138, background: "rgba(122,110,255,0.45)" }} />
      <div style={{ ...black, left: 36, top: 30, width: 350, height: 130 }}>
        <div style={{ position: "absolute", right: 46, top: 6, display: "flex", alignItems: "center", gap: 6 }}>
          <Tinted name="nv" w={66} h={56} color="#fff" style={{ marginRight: -8 }} />
          <motion.div key={level} initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={frames(8, 4, CURVE_UP3)}><Numerals value={level} set="n" scale={1.12} color="#fff" /></motion.div>
        </div>
        <Tinted name="nombre" w={336} h={24} color="#a874ff" style={{ position: "absolute", left: 8, top: 58 }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 76, textAlign: "center" }}><Txt size={39} color="#b07cff" align="center" style={{ fontSize: Math.min(39, 560 / (who.length || 1)) }}>{who}</Txt></div>
      </div>
      <div style={{ ...black, left: 4, top: 172, width: 318, height: 128 }}>
        <Tinted name="../menu/yen" w={42} h={47} color="#fff" style={{ position: "absolute", left: 18, top: 12 }} />
        <Txt size={46} color="#fff" align="right" style={{ position: "absolute", right: 30, top: 8 }}>{walletText(money).amount}</Txt>
        <div style={{ position: "absolute", left: 100, right: 26, top: 64, height: 2, background: "#a874ff" }} />
        <span style={{ position: "absolute", left: 14, top: 66, fontFamily: FONT, fontWeight: 600, fontSize: 17, color: "#a874ff" }}>te faltan</span>
        <Txt size={38} color="#b07cff" align="right" style={{ position: "absolute", right: 30, top: 72 }}>{left}</Txt>
      </div>
    </motion.div>
  );
}

function Key({ k, onClick, style }: { k: string; onClick: () => void; style: React.CSSProperties }) {
  return (
    <motion.div onClick={onClick} whileHover={{ scale: 1.18 }} whileTap={{ scale: 0.85 }} transition={frames(3)} style={{
      position: "absolute", width: 62, height: 44, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "8px 14px",
      background: "#0a1c8c", border: "4px solid #1fd4ff", color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: 30, cursor: "pointer", rotate: -14, ...style,
    }}>{k}</motion.div>
  );
}

/** The card next to each row: shining while it is in course, ticked when it is finished. It turns over when that changes. */
function StateCard({ state, on }: { state: MediaState; on: boolean }) {
  const going = state === "curso";
  return (
    <motion.div animate={{ scale: on ? 1.16 : 1, rotate: on ? -9 : 0 }} transition={frames(5, 0, CURVE_UP3)} style={{ position: "absolute", left: going ? -64 : -52, top: going ? -34 : -7, width: going ? 104 : 75, height: going ? 118 : 77, perspective: 500 }}>
      <motion.div key={state} initial={{ rotateY: -270, scale: 1.5 }} animate={{ rotateY: 0, scale: 1 }} transition={frames(12, 0, CURVE_UP3)} style={{ position: "absolute", inset: 0 }}>
        {going ? (
          <>
            <img src="/p3r/velvet/carta.png" alt="" width={104} height={118} />
            <img src="/p3r/velvet/brillo.png" alt="" width={104} height={104} style={{ position: "absolute", left: -8, top: -14, animation: "velvet-shine 2.4s ease-in-out infinite" }} />
          </>
        ) : <img src="/p3r/velvet/carta-gris.png" alt="" width={75} height={77} style={{ opacity: state === "pausado" ? 0.45 : 1 }} />}
      </motion.div>
      {state === "completado" && <motion.img src="/p3r/velvet/tilde.png" alt="" width={74} height={55} initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={frames(6, 8, CURVE_UP3)} style={{ position: "absolute", left: 0, top: 8 }} />}
    </motion.div>
  );
}

/** What there is to know about the chosen one, in the rows the list does not use. */
function Details({ item }: { item: MediaItem }) {
  const state = MEDIA_STATES[item.state], rate = rateOf(item);
  return (
    <motion.div key={item.id} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} transition={frames(5)} style={{ position: "absolute", left: 24, top: VISIBLE * ROW_H + 12, width: LIST.w - 60 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, height: 44, whiteSpace: "nowrap" }}>
        <span style={{ background: state.color, color: "#05042e", padding: "0 16px", borderRadius: 5, fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 27 }}>{state.label}</span>
        <Txt size={33} color="#fff">{item.unit.charAt(0).toUpperCase() + item.unit.slice(1)} <motion.span key={item.progress} initial={{ scale: 1.7, color: TEAL }} animate={{ scale: 1, color: "#fff" }} transition={frames(6)} style={{ display: "inline-block" }}>{item.progress}</motion.span>{item.total !== undefined && ` de ${item.total}`}</Txt>
        <span style={{ marginLeft: "auto" }}><Txt size={33} color={TEAL} align="right">{item.score ? `Puntuación ${item.score}/10` : "Sin puntuar"}</Txt></span>
      </div>
      <div style={{ height: 12, margin: "8px 0 10px", background: "#073f3a", transform: "skewX(-24deg)", overflow: "hidden" }}>
        <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: rate }} transition={frames(10, 2)} style={{ height: "100%", background: TEAL, transformOrigin: "left" }} />
        {rate > 0 && rate < 1 && <Sweep seconds={3.2} width={70} />}
      </div>
      <div style={{ height: 94, overflowY: "auto", scrollbarWidth: "none" }}>
        <Par size={29} color={item.note ? "#d9fffb" : "#3c8f88"} width={LIST.w - 60}>{item.note || "Sin nota."}</Par>
      </div>
    </motion.div>
  );
}

// ── SCREEN ────────────────────────────────────────────────────────────────────

export default function Library() {
  const { data, status } = library.use();
  const [filter, setFilter]     = useState<Filter>("todo");
  const [category, setCategory] = useState<Category | null>(null);
  const [chosen, setChosen]     = useState<string | null>(null);
  const [form, setForm]         = useState<"new" | MediaItem | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [summon, setSummon]     = useState<{ n: number; item: MediaItem } | null>(null);   // the card of something new or finished
  const [said, setSaid]         = useState<{ text: string; happy?: boolean } | null>(null);   // a comment on what was just done
  const scale = useStageScale();

  const items = data
    .filter(m => (filter === "todo" || m.state === filter) && (!category || m.category === category))
    .sort((a, b) => b.updated - a.updated);
  const active = Math.max(0, items.findIndex(m => m.id === chosen));
  const item = items[active] as MediaItem | undefined;
  const first = Math.max(0, Math.min(active - VISIBLE + 1, items.length - VISIBLE));
  const ready = status === "listo" || status === "sin guardar";
  const finished = data.filter(m => m.state === "completado").length;
  const tab = FILTERS.findIndex(f => f.id === filter);

  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(null), 3200);
    return () => clearTimeout(t);
  }, [said]);

  const celebrate = (m: MediaItem) => setSummon(before => ({ n: (before?.n ?? 0) + 1, item: m }));
  const clear = () => { setConfirming(false); setSaid(null); };
  const pick = (i: number) => {
    const next = items[(i + items.length) % items.length];
    if (next && next.id !== item?.id) { setChosen(next.id); clear(); playSfx(SFX.move); }
  };
  const showFilter = (i: number) => {
    const { id } = FILTERS[(i + FILTERS.length) % FILTERS.length];
    if (id !== filter) { setFilter(id); setChosen(null); clear(); playSfx(SFX.move); }
  };
  const nextCategory = () => {
    const all = [null, ...CATEGORY_IDS];
    setCategory(all[(all.indexOf(category) + 1) % all.length]);
    setChosen(null); clear(); playSfx(SFX.move);
  };
  const done = (before: MediaItem, next: MediaItem) => next.state === "completado" && before.state !== "completado";
  const replace = (next: MediaItem) => {
    library.update(all => all.map(m => (m.id === next.id ? next : m)));
    setChosen(next.id); setConfirming(false);
  };
  const step = (by: number) => {
    if (!item) return;
    const next = advance(item, by);
    if (next === item) return;
    replace(next);
    if (done(item, next)) { setSaid({ text: "Espléndido. Una más.", happy: true }); celebrate(next); }
    playSfx(done(item, next) ? SFX.select : SFX.move);
  };
  const nextState = () => {
    if (!item) return;
    const next = { ...item, state: STATE_IDS[(STATE_IDS.indexOf(item.state) + 1) % STATE_IDS.length] };
    replace(next);
    if (done(item, next)) { setSaid({ text: "Espléndido. Una más.", happy: true }); celebrate(next); }
    playSfx(SFX.move);
  };
  const openForm = (what: "new" | MediaItem | undefined) => { if (what && ready) { clear(); setForm(what); playSfx(SFX.select); } };
  const save = (m: MediaItem) => {
    const fresh = form === "new";
    library.update(all => (all.some(x => x.id === m.id) ? all.map(x => (x.id === m.id ? m : x)) : [...all, m]));
    // If the filters would hide it, show everything
    if (filter !== "todo" && filter !== m.state) setFilter("todo");
    if (category && category !== m.category) setCategory(null);
    setChosen(m.id); setForm(null); setSaid({ text: fresh ? "Ya está en el compendio." : "Queda anotado.", happy: fresh }); playSfx(SFX.select);
    if (fresh || done(form as MediaItem, m)) celebrate(m);
  };
  const remove = () => {
    if (!item) return;
    if (!confirming) { setSaid(null); setConfirming(true); playSfx(SFX.move); return; }
    library.update(all => all.filter(m => m.id !== item.id));
    setChosen(items[active + 1]?.id ?? items[active - 1]?.id ?? null);
    clear(); playSfx(SFX.close);
  };

  useKeys((key, e) => {
    if (form) return;
    if (key === "arrowdown")  pick(active + 1);
    if (key === "arrowup")    pick(active - 1);
    if (key === "arrowright" || key === "+") step(1);
    if (key === "arrowleft" || key === "-")  step(-1);
    if (key === "q") showFilter(tab - 1);
    if (key === "e") showFilter(tab + 1);
    if (key === "x") nextCategory();
    if (key === "s") nextState();
    if (key === "n") { e.preventDefault(); openForm("new"); }   // or the letter would be typed in the form
    if (key === "enter") { e.preventDefault(); openForm(item); }
    if (key === "delete" && !e.repeat) remove();
  });

  const line = confirming ? "¿Borrarla? Supr otra vez." : said?.text ?? (status === "cargando" ? "Un momento…" : status === "sin leer" ? "No pude abrir el libro." : item ? "¿Qué querés retomar?" : data.length ? "No hay nada acá." : "¿Qué querés registrar?");
  const left = !item || item.state === "completado" ? "0" : item.total === undefined ? "—" : item.total > item.progress ? `-${item.total - item.progress}` : "0";
  const percent = useCount(data.length ? Math.round((finished / data.length) * 100) : 0);

  return (
    <div className="absolute inset-0 overflow-clip" style={{ background: "#000" }}>
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${scale})` }}>
        <Room />
        <Shards tint="#3f7bff" />
        <Line text={line} />
        <Profile level={finished + 1} left={left} />

        {/* By state: the chosen tab straightens up */}
        <motion.div initial={{ x: 300, y: -300 }} animate={{ x: 0, y: 0 }} transition={frames(8, 4)}>
          <Key k="Q" onClick={() => showFilter(tab - 1)} style={{ left: TAB.x - 140, top: TAB.y - 10 }} />
          {FILTERS.map((f, i) => {
            const on = f.id === filter;
            return (
              <motion.div
                key={f.id} onClick={() => showFilter(i)} initial={false}
                animate={{ rotate: on ? 0 : TAB.angle, backgroundColor: on ? TEAL : "#2c2f36", color: on ? "#00100f" : TEAL, scale: on ? 1.08 : 1 }} transition={frames(5)}
                style={{ position: "absolute", left: TAB.x + i * TAB.dx - 64, top: TAB.y + i * TAB.dy - 11, width: 128, height: 46, borderRadius: 15, zIndex: on ? 2 : 1, textAlign: "center", cursor: "pointer" }}
              ><Txt size={25} color="inherit" align="center" style={{ lineHeight: "45px" }}>{f.label}</Txt></motion.div>
            );
          })}
          <Key k="E" onClick={() => showFilter(tab + 1)} style={{ left: TAB.x + FILTERS.length * TAB.dx - 34, top: TAB.y + FILTERS.length * TAB.dy - 12 }} />
        </motion.div>

        {/* By category */}
        <motion.div initial={{ x: -160, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={frames(8, 8)} style={{ position: "absolute", left: 640, top: 228, width: 620, height: 60 }}>
          <div onClick={nextCategory} style={{ position: "absolute", left: 0, top: 0, display: "flex", alignItems: "center", gap: 10, transform: "rotate(-18deg)", transformOrigin: "0 100%", cursor: "pointer", whiteSpace: "nowrap" }}>
            <span style={{ width: 262, textAlign: "right", fontFamily: FONT, fontWeight: 800, fontSize: 37, letterSpacing: -0.5, color: TEAL, WebkitTextStroke: "7px #000", paintOrder: "stroke fill" }}>{category ? `Solo ${CATEGORIES[category].label.toLowerCase()}` : "Todo el registro"}</span>
            <div style={{ position: "relative", width: 72, height: 72, borderRadius: 36, background: "#000", flexShrink: 0 }}>
              <div style={{ position: "absolute", inset: 3, animation: "velvet-turn 3s ease-in-out infinite" }}><img src="/p3r/velvet/giro.png" alt="" width={66} height={66} /></div>
              <span style={{ position: "absolute", left: 18, top: 18, width: 36, height: 36, borderRadius: 18, background: "#0a1c8c", color: "#fff", textAlign: "center", lineHeight: "36px", fontFamily: FONT, fontWeight: 800, fontSize: 26 }}>X</span>
            </div>
          </div>
        </motion.div>

        <Title />

        {/* List */}
        <motion.div initial={{ x: 1300 }} animate={{ x: 0 }} transition={frames(10, 5, CURVE_UP3)} style={{ position: "absolute", left: LIST.x, top: LIST.y, width: LIST.w, height: LIST.h, background: "rgba(19,20,24,0.95)" }}>
          {Array.from({ length: VISIBLE + 1 }, (_, i) => (
            <div key={i} style={{ position: "absolute", left: 0, right: 0, top: i * ROW_H - 2, height: 4, background: "#000" }}>
              <div style={{ position: "absolute", right: -9, top: -7, width: 18, height: 18, borderRadius: 9, background: "#000" }} />
            </div>
          ))}
          <div style={{ position: "absolute", right: -9, bottom: -9, width: 18, height: 18, borderRadius: 9, background: "#000" }} />

          {item && <motion.div initial={false} animate={{ y: (active - first) * ROW_H + 2 }} transition={CURSOR_MOVE} style={{ position: "absolute", left: 0, top: 0, width: LIST.w, height: ROW_H - 4, background: TEAL, overflow: "hidden" }}><Sweep seconds={3.6} width={150} /></motion.div>}

          <div key={`${filter}${category}`}>{items.slice(first, first + VISIBLE).map((m, k) => {
            const on = m.id === item?.id, ink = on ? VIOLET : TEAL, going = m.state === "curso";
            return (
              <motion.div
                key={m.id} initial={{ opacity: 0, x: 120 }} animate={{ opacity: 1, x: 0 }} transition={first ? frames(2) : LIST_IN(k)}
                onMouseMove={e => { if ((e.movementX || e.movementY) && !on) pick(first + k); }} onClick={() => openForm(m)}
                style={{ position: "absolute", left: 0, top: k * ROW_H, width: LIST.w, height: ROW_H, cursor: "pointer" }}
              >
                <StateCard state={m.state} on={on} />
                <div style={{ position: "absolute", left: 22, top: 10, width: 214, height: 43, borderRadius: 5, background: on ? VIOLET : going ? TEAL : "#07453f", color: !on && going ? "#04302c" : TEAL, textAlign: "center", fontFamily: FONT, fontStyle: "italic", fontWeight: 600, fontSize: 34, lineHeight: "41px" }}>{CATEGORIES[m.category].label}</div>
                <div style={{ position: "absolute", left: 236, top: 5, width: 84, display: "flex", justifyContent: "center" }}>
                  {m.score ? <Numerals value={m.score} set="n" scale={0.95} color={ink} /> : <span style={{ lineHeight: "52px", fontSize: 34, color: ink, opacity: 0.6 }}>–</span>}
                </div>
                <div style={{ position: "absolute", left: 331, top: 28, width: 8, height: 8, borderRadius: 4, background: ink }} />
                <motion.div initial={false} animate={{ x: on ? 12 : 0 }} transition={frames(4)} style={{ position: "absolute", left: 364, right: 34, top: 6, display: "flex", alignItems: "center", gap: 4 }}>
                  <div style={{ flex: 1, minWidth: 0 }}><Txt size={40} color={ink} style={{ maxWidth: `${100 / SQUEEZE}%`, lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis" }}>{m.title}</Txt></div>
                  <Txt size={36} color={ink} align="right" style={{ flexShrink: 0 }}>{m.progress}{m.total !== undefined && ` / ${m.total}`}</Txt>
                </motion.div>
              </motion.div>
            );
          })}</div>
          {items.length > VISIBLE && (
            <div style={{ position: "absolute", right: 8, top: 8, width: 6, height: VISIBLE * ROW_H - 16, background: "#000" }}>
              <div style={{ position: "absolute", width: "100%", top: `${(first / items.length) * 100}%`, height: `${(VISIBLE / items.length) * 100}%`, background: item && active === first ? VIOLET : TEAL }} />
            </div>
          )}

          {item ? <Details key={item.id} item={item} /> : (
            <Par size={36} color={TEAL} width={820} style={{ position: "absolute", left: 60, top: 80 }}>
              {status === "cargando" ? "Cargando…" : status === "sin leer" ? "No pude leer lo guardado. Probando de nuevo…"
                : data.length ? "No hay nada con este filtro. Cambialo con Q, E o X." : "El compendio está vacío. Apretá N para registrar un libro, una serie, un juego o lo que estés siguiendo."}
            </Par>
          )}
        </motion.div>

        {/* How much of the registry is finished */}
        <motion.div initial={{ x: 500 }} animate={{ x: 0 }} transition={frames(8, 10)} style={{ position: "absolute", right: 34, top: 922, display: "flex", alignItems: "flex-end", rotate: -9, transformOrigin: "100% 100%", pointerEvents: "none" }}>
          <Tinted name="completado" w={285} h={66} color="#1fb4ff" style={{ marginBottom: 26, marginRight: -22 }} />
          <Numerals value={percent} set="g" scale={1} color="#1fb4ff" />
          <Tinted name="porciento" w={88} h={88} color="#1fb4ff" style={{ marginLeft: -12, marginBottom: 8 }} />
        </motion.div>

        <Caustics />
        <Unsaved status={status} />

        <motion.div initial={{ y: 120 }} animate={{ y: 0 }} transition={frames(8, 10)} style={{ position: "absolute", left: 44, bottom: 14, display: "flex", gap: 26, scale: 0.78, transformOrigin: "0 100%", whiteSpace: "nowrap" }}>
          <KeyHint k="N" label="Agregar" onClick={() => openForm("new")} />
          {item && <>
            <KeyHint k="↵" label="Editar" onClick={() => openForm(item)} />
            <KeyHint k="← →" label="Progreso" onClick={() => step(1)} />
            <KeyHint k="S" label="Estado" onClick={nextState} />
          </>}
          <KeyHint k="ESC" label="Volver" onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))} />
        </motion.div>

        {summon && <Summon key={summon.n} arcana={CATEGORIES[summon.item.category].label} title={summon.item.title} onDone={() => setSummon(null)} />}

        <AnimatePresence>
          {form && <MediaForm item={form === "new" ? undefined : form} onSave={save} onCancel={() => { setForm(null); playSfx(SFX.close); }} />}
        </AnimatePresence>
      </div>
    </div>
  );
}
