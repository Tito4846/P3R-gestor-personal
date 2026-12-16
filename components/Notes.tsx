"use client";

// NOTAS: lasting notes in Markdown. List on the left (it can be folded), reader or editor next to it.

import { useDeferredValue, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { findNotes, newId, type Note } from "@/data/registro";
import { notes } from "./almacen";
import { CYAN, Camp, Guide, Txt, heading, poly } from "./camp";
import type { HeroScene } from "./heroEngine";
import Markdown from "./Markdown";
import { frames } from "./p3r";
import { Choice, Empty, FIELD, RED, Unsaved, useKeys } from "./registro";
import { FONT, GEO, SFX, playSfx } from "./shared";

const SIDE = { x: 44, w: 500 };
const VISIBLE = 7;
const ROW_H = 92;

const SCENE: HeroScene = {
  intro: "SYSTEMCONFIG", loop: "SYSTEMCONFIGLOOP", shadow: [26, 34],
  camera: [-14, 0, 0],
  boardFrom: [-700, 0], boardFrames: 12,
  board: ctx => {
    poly(ctx, "#fff", [[-900, 780], [2900, 780], [2900, 1600], [-900, 1600]]);
    poly(ctx, "#fff", [[-900, -400], [2900, -400], [2900, 70], [-900, 160]]);
    heading(ctx, "NOTAS", { x: 24, y: 1058, size: 250, width: 760, color: "#b3b3b3" });
  },
};

const date = (t: number) => new Date(t).toLocaleDateString("es-AR", { day: "numeric", month: "numeric", year: "2-digit" });
const tagsFrom = (s: string) => [...new Set(s.split(/[,#]/).map(t => t.trim().toLowerCase()).filter(Boolean))];
const summary = (n: Note) => n.body.split("\n").map(l => l.replace(/^[#>\-*\s`]+/, "").trim()).find(Boolean) ?? "Vacía";

function TagChip({ tag, on, onClick }: { tag: string; on?: boolean; onClick?: () => void }) {
  return (
    <span
      onClick={onClick}
      style={{ display: "inline-block", padding: "0 12px", lineHeight: "30px", transform: "skewX(-12deg)", cursor: onClick ? "pointer" : undefined, whiteSpace: "nowrap", background: on ? "#ffee33" : "#12f2ff", color: "#05042e", fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 22 }}
    >#{tag}</span>
  );
}

// ── EDITOR ────────────────────────────────────────────────────────────────────

/** Everything typed is saved by itself. */
function Editor({ note, onChange, onDone }: { note: Note; onChange: (n: Partial<Note>) => void; onDone: () => void }) {
  const [tags, setTags]       = useState(note.tags.join(", "));
  const [preview, setPreview] = useState(true);
  const body = useRef<HTMLTextAreaElement>(null);
  const text = useDeferredValue(note.body);   // typing goes first, the preview catches up

  const onTab = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    document.execCommand("insertText", false, "  ");   // keeps Ctrl+Z working
  };

  return (
    <div
      onKeyDown={e => { e.stopPropagation(); if (e.key === "Escape" || (e.key === "Enter" && e.ctrlKey)) { e.preventDefault(); onDone(); } }}
      style={{ position: "absolute", inset: 0, padding: "24px 34px", display: "flex", flexDirection: "column", gap: 14 }}
    >
      <div style={{ display: "flex", gap: 20, alignItems: "flex-end" }}>
        <input
          autoFocus={!note.title} value={note.title} onChange={e => onChange({ title: e.target.value })} maxLength={140} placeholder="Título"
          onKeyDown={e => { if (e.key === "Enter" && !e.ctrlKey) { e.preventDefault(); body.current?.focus(); } }}
          style={{ ...FIELD, flex: 1.6, fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 40, letterSpacing: -1 }}
        />
        <input value={tags} onChange={e => { setTags(e.target.value); onChange({ tags: tagsFrom(e.target.value) }); }} placeholder="etiquetas, separadas por comas" style={{ ...FIELD, flex: 1, fontSize: 28 }} />
        <Choice on={preview} onClick={() => setPreview(p => !p)} style={{ flex: "none" }}>Vista previa</Choice>
        <Choice on color="#ffee33" onClick={onDone} style={{ flex: "none" }}>Listo</Choice>
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 24 }}>
        <textarea
          ref={body} className="nota-lector" autoFocus={!!note.title} value={note.body} onChange={e => onChange({ body: e.target.value })} onKeyDown={onTab} spellCheck={false}
          placeholder={"Escribí en Markdown:\n\n# Título\n**negrita**, *cursiva*, - lista\n\n```bash\nnpm run dev\n```"}
          style={{ flex: 1, minWidth: 0, resize: "none", outline: "none", border: "none", borderLeft: `6px solid ${CYAN}`, background: "rgba(0,0,20,0.55)", color: "#eef2ff", padding: "16px 22px", fontFamily: "Consolas, 'Cascadia Mono', monospace", fontSize: 25, lineHeight: 1.5 }}
        />
        {preview && <div className="nota-lector" style={{ flex: 1, minWidth: 0, overflowY: "auto", paddingRight: 14 }}><Markdown text={text} /></div>}
      </div>
    </div>
  );
}

// ── SCREEN ────────────────────────────────────────────────────────────────────

export default function Notes() {
  const { data, status } = notes.use();
  const [query, setQuery]     = useState("");
  const [tag, setTag]         = useState<string | null>(null);
  const [chosen, setChosen]   = useState<string | null>(null);
  const [folded, setFolded]   = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const reader = useRef<HTMLDivElement>(null);

  const tags = [...new Set(data.flatMap(n => n.tags))].sort((a, b) => a.localeCompare(b));
  const usedTag = tag && tags.includes(tag) ? tag : null;
  const found = findNotes(data, query, usedTag);
  // While editing, the note stays put even if it no longer matches the search
  const note = (editing ? data.find(n => n.id === chosen) : undefined) ?? found.find(n => n.id === chosen) ?? found[0] as Note | undefined;
  const active = Math.max(0, found.findIndex(n => n.id === note?.id));
  const first = Math.max(0, Math.min(active - VISIBLE + 1, found.length - VISIBLE));
  const ready = status === "listo" || status === "sin guardar";

  const pick = (i: number) => {
    const next = found[Math.max(0, Math.min(found.length - 1, i))];
    if (next && next.id !== note?.id) { setChosen(next.id); setConfirming(false); playSfx(SFX.move); }
  };
  const change = (id: string, part: Partial<Note>, touch = true) =>
    notes.update(all => all.map(n => (n.id === id ? { ...n, ...part, ...(touch ? { updated: Date.now() } : {}) } : n)));

  const create = () => {
    if (!ready) return;
    const id = newId();
    notes.update(all => [...all, { id, title: "", body: "", tags: usedTag ? [usedTag] : [], pinned: false, updated: Date.now() }]);
    setQuery(""); setChosen(id); setEditing(true); setConfirming(false); playSfx(SFX.select);
  };
  const edit = () => { if (note && ready) { setChosen(note.id); setEditing(true); setConfirming(false); playSfx(SFX.select); } };
  const done = () => {
    // A note left blank is not kept
    if (note && !note.title.trim() && !note.body.trim()) notes.update(all => all.filter(n => n.id !== note.id));
    setEditing(false); playSfx(SFX.close);
  };
  const pin = () => { if (note) { setChosen(note.id); change(note.id, { pinned: !note.pinned }, false); playSfx(SFX.move); } };
  const fold = () => { setFolded(f => !f); playSfx(SFX.move); };
  const nextTag = () => { if (tags.length) { const all = [null, ...tags]; setTag(all[(all.indexOf(usedTag) + 1) % all.length]); playSfx(SFX.move); } };
  const remove = () => {
    if (!note) return;
    if (!confirming) { setConfirming(true); playSfx(SFX.move); return; }
    notes.update(all => all.filter(n => n.id !== note.id));
    setChosen(found[active + 1]?.id ?? found[active - 1]?.id ?? null);
    setConfirming(false); playSfx(SFX.close);
  };
  const scroll = (by: number) => reader.current?.scrollBy({ top: by, behavior: "smooth" });

  useKeys((key, e) => {
    if (editing) return;
    if (key === "arrowdown") { if (folded) scroll(160); else pick(active + 1); }
    if (key === "arrowup")   { if (folded) scroll(-160); else pick(active - 1); }
    if (key === "pagedown" || key === " ") { e.preventDefault(); scroll(560); }
    if (key === "pageup")     scroll(-560);
    if (key === "arrowright" && !folded) fold();   // read at full width
    if (key === "arrowleft" && folded)   fold();
    if (key === "b") fold();
    if (key === "/") { e.preventDefault(); setFolded(false); setTimeout(() => search.current?.focus()); }
    if (key === "n") { e.preventDefault(); create(); }
    if (key === "enter" || key === "e") { e.preventDefault(); edit(); }
    if (key === "f") pin();
    if (key === "t") nextTag();
    if (key === "delete") remove();
  });

  const left = folded ? 60 : SIDE.x + SIDE.w + 26;

  return (
    <Camp water="ajustes" colors={["#2b7bf5", "#0a22a8", "#02031f"]} hero={SCENE}>
      <Unsaved status={status} />

      {/* Search, tags and list */}
      <motion.div
        initial={{ x: -700 }} animate={{ x: folded ? -620 : 0 }} transition={frames(8, folded ? 0 : 3)} inert={folded}
        style={{ position: "absolute", left: SIDE.x, top: 46, width: SIDE.w }}
      >
        <div style={{ display: "flex", alignItems: "center", background: "#fff", boxShadow: `8px -7px 0 ${RED}`, height: 64, padding: "0 18px" }}>
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="#05042e" strokeWidth="5"><circle cx="13" cy="13" r="9" /><path d="M20 20 L30 30" /></svg>
          <input
            ref={search} value={query} placeholder="Buscar  ( / )" aria-label="Buscar notas"
            onChange={e => { setQuery(e.target.value); setChosen(null); setConfirming(false); }}
            onKeyDown={e => {
              e.stopPropagation();
              if (e.key === "Escape") { if (query) setQuery(""); else e.currentTarget.blur(); }
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "ArrowDown") { e.preventDefault(); pick(active + 1); }
              if (e.key === "ArrowUp")   { e.preventDefault(); pick(active - 1); }
            }}
            style={{ flex: 1, minWidth: 0, marginLeft: 14, border: "none", outline: "none", background: "none", color: "#000", fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 32 }}
          />
          <span style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 28, color: "#1f3df0" }}>{found.length}</span>
        </div>
        <div style={{ display: "flex", gap: 8, height: 34, margin: "14px 0 12px 6px", overflowX: "auto", scrollbarWidth: "none" }}>
          {tags.map(t => <TagChip key={t} tag={t} on={t === usedTag} onClick={() => { setTag(t === usedTag ? null : t); playSfx(SFX.move); }} />)}
        </div>

        {found.slice(first, first + VISIBLE).map(n => {
          const on = n.id === note?.id;
          return (
            <motion.div
              key={n.id} layout="position" transition={frames(4)}
              onClick={() => { if (!editing) { setChosen(n.id); setConfirming(false); if (!on) playSfx(SFX.move); } }}
              style={{ position: "relative", height: ROW_H - 8, marginBottom: 8, cursor: "pointer" }}
            >
              {on && <div style={{ position: "absolute", inset: 0, transform: "translate(8px, -6px)", background: RED }} />}
              <div style={{ position: "absolute", inset: 0, background: on ? "#fff" : "rgba(8,8,66,0.92)", borderLeft: n.pinned ? "12px solid #ffee33" : "12px solid #12f2ff" }}>
                <Txt size={35} color={confirming && on ? RED : on ? "#000" : "#fff"} style={{ position: "absolute", left: 16, top: 2, lineHeight: 1.3, maxWidth: 520, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {confirming && on ? "¿Borrar? Supr otra vez" : n.title || "Sin título"}
                </Txt>
                <div style={{ position: "absolute", left: 16, right: 14, top: 48, display: "flex", gap: 12, fontFamily: FONT, fontWeight: 600, fontSize: 22, color: on ? "#444" : "#9fb4ff", whiteSpace: "nowrap" }}>
                  <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>{summary(n)}</span>
                  <span>{n.pinned ? "Fijada · " : ""}{date(n.updated)}</span>
                </div>
              </div>
            </motion.div>
          );
        })}
        {!found.length && data.length > 0 && <Txt size={34} color={CYAN} style={{ marginTop: 10 }}>No encontré nada con eso.</Txt>}
      </motion.div>

      {/* Reader or editor */}
      <motion.div
        initial={{ x: 1600 }} animate={{ x: 0 }} transition={frames(9, 4)}
        style={{ position: "absolute", left, top: 46, width: editing ? 1860 - left : folded ? 1330 : 960, height: 860, background: "rgba(7,7,56,0.95)", borderTop: `6px solid ${CYAN}`, zIndex: 5 }}
      >
        {note && editing ? (
          <Editor key={note.id} note={note} onChange={part => change(note.id, part)} onDone={done} />
        ) : note ? (
          <>
            <div style={{ padding: "20px 40px 14px", borderBottom: "3px solid rgba(114,255,255,0.35)" }}>
              <div style={{ fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 48, lineHeight: 1.1, letterSpacing: -2, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{note.title || "Sin título"}</div>
              <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8, minHeight: 32, fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 24, color: "#9fb4ff" }}>
                {note.pinned && <span style={{ color: "#ffee33" }}>FIJADA</span>}
                <span>{date(note.updated)}</span>
                {note.tags.map(t => <TagChip key={t} tag={t} on={t === usedTag} onClick={() => setTag(t === usedTag ? null : t)} />)}
              </div>
            </div>
            <div key={note.id} ref={reader} className="nota-lector" style={{ position: "absolute", left: 0, right: 0, top: 124, bottom: 0, overflowY: "auto", padding: "22px 40px 40px" }}>
              {note.body.trim() ? <Markdown text={note.body} /> : <Txt size={34} color="#9fb4ff">Esta nota está vacía. Apretá E para escribir.</Txt>}
            </div>
          </>
        ) : (
          <Empty status={status} x={50} y={50} width={820}>
            {data.length ? "Probá con otra búsqueda o etiqueta." : "El archivo está vacío. Apretá N para escribir tu primera nota: acepta Markdown y bloques de código."}
          </Empty>
        )}
      </motion.div>

      <AnimatePresence>
        {!editing && (
          <Guide
            text={note ? "¿Qué querés consultar?" : "¿Qué querés guardar?"}
            keys={[
              ["/", "Buscar", () => { setFolded(false); setTimeout(() => search.current?.focus()); }],
              ["N", "Nueva", create],
              ...(note ? [["E", "Editar", edit], ["F", note.pinned ? "Soltar" : "Fijar", pin], ["B", folded ? "Ver lista" : "Ocultar lista", fold]] as [string, string, () => void][] : []),
              ["ESC", "Volver"],
            ]}
          />
        )}
      </AnimatePresence>
      {editing && (
        <div style={{ position: "absolute", right: 52, bottom: 60, fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 34, color: "#fff", WebkitTextStroke: "6px #1b1f55", paintOrder: "stroke fill" }}>
          Se guarda solo · ESC para terminar
        </div>
      )}
    </Camp>
  );
}
