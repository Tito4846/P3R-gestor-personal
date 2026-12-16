"use client";

// PROYECTOS, drawn like the game's MISIÓN screen.

import { useEffect, useEffectEvent, useState } from "react";
import { motion } from "framer-motion";
import { PROJECT_LISTS, openLink, type ProjectState } from "@/data/portfolio";
import type { HeroScene } from "./heroEngine";
import { AMRYS, CYAN, Camp, Cursor, Digits, Guide, LIST_IN, Par, Piece, TabKey, Txt, WATER, heading, poly } from "./camp";
import { frames } from "./p3r";
import { SFX, playSfx } from "./shared";

const STATES: Record<ProjectState, string> = {
  disponible: "0912", progreso: "0913", informar: "0914", completada: "0915", caducada: "0916", suspendida: "0919", desconocida: "0920",
};

const VISIBLE = 7;
const ROW_Y = (i: number) => 265 + i * 60;
const RED = "#ff176f";

// Lines of the grid behind the list, and the dots where they cross
const LINES = [
  [-40, 215, 985, -10], [100, 610, 1200, 400], [150, 1070, 1500, 800],
  [60, 20, 300, 1180], [505, -20, 725, 1080], [960, -10, 1190, 1090],
];
const DOTS = [[97, 183], [539, 88], [965, 2], [619, 521], [1054, 432], [273, 1043], [1142, 868]];

const PANEL: [number, number][] = [[-18, 202], [1231, -51], [1529, 1600], [265, 1600]];

const SCENE: HeroScene = {
  intro: "CampQUEST", loop: "CampQUESTLoop", dim: 0.6, chair: true,
  boardFrom: [-500, 0],
  board: ctx => {
    poly(ctx, "#fff", [[-123, 200], [650, 0], [2200, -400], [1231, -51], [-18, 202], [169, 1125]]);
    heading(ctx, "PROYECTOS", { x: 22, y: 262, size: 215, width: 900, angle: -11.5, color: "#b3b3b3" });
    ctx.beginPath();
    PANEL.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = "rgba(25,26,119,0.94)";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = ctx.fillStyle = "#0a0a40";
    ctx.lineWidth = 3;
    for (const [a, b, c, d] of LINES) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
    for (const [x, y] of DOTS) { ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fill(); }
    ctx.restore();
    poly(ctx, "rgba(8,8,60,0.55)", [[380, -1000], [780, 0], [870, 190], [1060, 190], [1465, 0], [3590, -1000]]);
  },
};

export default function Projects() {
  const [tab, setTab]       = useState(0);
  const [active, setActive] = useState(0);
  const [byNumber, setByNumber] = useState(false);

  const list  = PROJECT_LISTS[tab];
  const items = byNumber ? [...list.items].sort((a, b) => b.n - a.n) : list.items;
  const item  = items[active];
  const first = Math.max(0, Math.min(active - VISIBLE + 1, items.length - VISIBLE));
  const shown = items.slice(first, first + VISIBLE);

  const move = (to: number) => {
    if (!items.length) return;
    const next = (to + items.length) % items.length;
    if (next !== active) { setActive(next); playSfx(SFX.move); }
  };
  const change = (d: number) => {
    setTab(t => (t + d + PROJECT_LISTS.length) % PROJECT_LISTS.length);
    setActive(0);
    playSfx(SFX.move);
  };
  const sort = () => { setByNumber(v => !v); setActive(0); playSfx(SFX.move); };
  const open = () => { if (item?.url) { playSfx(SFX.select); openLink(item.url); } };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (key === "arrowdown") move(active + 1);
    if (key === "arrowup")   move(active - 1);
    if (key === "q" || key === "arrowleft")  change(-1);
    if (key === "e" || key === "arrowright") change(1);
    if (key === "x") sort();
    if (key === "enter") open();
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const head = (text: string, x: number) => (
    <div style={{ position: "absolute", left: x - 150, width: 300, top: 180, textAlign: "center", fontFamily: AMRYS, fontStyle: "italic", fontSize: 28, color: "#9a9cc4" }}>{text}</div>
  );

  return (
    <Camp water="mision" colors={WATER} hero={SCENE}>

      {/* Tabs */}
      <motion.div initial={{ y: -160 }} animate={{ y: 0 }} transition={frames(8, 6)}>
        <TabKey k="Q" side="left" x={305} y={61} onClick={() => change(-1)} />
        <TabKey k="E" side="right" x={1143} y={61} onClick={() => change(1)} />
        <div style={{ position: "absolute", left: 533, top: 69, width: 551, height: 57, borderRadius: 29, background: "#0b0d30" }} />
        <motion.div
          initial={false} animate={{ x: tab * 275 }} transition={frames(4)}
          style={{ position: "absolute", left: 533, top: 69, width: 275, height: 57, borderRadius: 29, background: "#fff" }}
        />
        {PROJECT_LISTS.map((l, i) => (
          <div
            key={l.label} onClick={() => i !== tab && change(i - tab)}
            style={{ position: "absolute", left: 533 + i * 275, top: 69, width: 275, lineHeight: "57px", textAlign: "center", cursor: "pointer", fontFamily: AMRYS, fontStyle: "italic", fontSize: 40, color: i === tab ? "#000" : "#fff" }}
          >{l.label}</div>
        ))}
      </motion.div>

      {/* Column names; the blue triangle points at the one in use */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={frames(8, 8)}>
        <motion.div initial={false} animate={{ x: byNumber ? -1037 : 0 }} transition={frames(5)} style={{ position: "absolute", left: 1126, top: 168 }}>
          <Piece id="mision/0873" w={146} h={79} color="#086bff" />
          <Piece id="mision/0874" w={108} h={26} color="#0f8cff" style={{ position: "absolute", left: -30, top: 4 }} />
        </motion.div>
        {head("N.º", 165)}{head("Proyecto", 550)}{head("Fecha límite", 1010)}{head("Estado", 1200)}
      </motion.div>

      {/* List */}
      {items.length > 0 && <Cursor x={76} y={ROW_Y(active - first) - 33} w={1265} h={66} red={RED} dx={0} dy={-9} />}
      {shown.map((p, k) => {
        const i = first + k, on = i === active, color = on ? "#000" : CYAN;
        return (
          <motion.div
            key={`${tab}-${byNumber}-${i}`}
            initial={{ x: -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={LIST_IN(k)}
            onMouseEnter={() => move(i)} onClick={open}
            style={{ position: "absolute", left: 76, top: ROW_Y(k) - 30, width: 1265, height: 60, cursor: "pointer" }}
          >
            <div style={{ position: "absolute", right: 1265 - 108, top: 12 }}>
              <Digits value={p.n} first={970} folder="mision" w={31} h={39} gap={-1} color={color} />
            </div>
            <Txt size={39} color={color} style={{ position: "absolute", left: 139, top: 7, maxWidth: 850, overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</Txt>
            <div style={{ position: "absolute", left: 830, width: 200, top: 7, textAlign: "center" }}>
              {p.deadline === "—"
                ? <Piece id="mision/0878" w={44} h={41} color={color} style={{ margin: "2px auto" }} />
                : <Txt size={33} color={color} align="center">{p.deadline}</Txt>}
            </div>
            <div style={{ position: "absolute", left: 1024, top: 8, width: 206, height: 46, borderRadius: 5, background: on ? "#000" : "#68fcfa" }}>
              <Piece id={`mision/${STATES[p.state]}`} w={212} h={52} color={on ? "#fff" : "#0a0a3c"} style={{ position: "absolute", left: -2, top: -2 }} />
            </div>
          </motion.div>
        );
      })}

      {/* Scroll bar */}
      {items.length > VISIBLE && (
        <div style={{ position: "absolute", left: 42, top: 465, width: 17, height: 230, background: "#000" }}>
          <div style={{ position: "absolute", left: 4, right: 4, top: 4 + (first / items.length) * 222, height: (VISIBLE / items.length) * 222, background: "#fff" }} />
        </div>
      )}

      {/* What is left to do */}
      {item && (
        <motion.div key={`${tab}-${byNumber}-${active}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={frames(6)}>
          <Piece id="mision/0939" w={374} h={56} color="#1fe0ff" style={{ position: "absolute", left: 226, top: 696 }} />
          <div style={{ position: "absolute", left: 257, top: 758, width: 900, maxHeight: 300, overflow: "hidden" }}>
            {item.task.map((t, i) => (
              <div key={i} style={{ display: "flex", marginBottom: 4 }}>
                <div style={{ width: 18, height: 18, borderRadius: 9, background: "#fff", margin: "14px 20px 0 0", flexShrink: 0 }} />
                <Par size={36} color="#fff" width={820}>{t}</Par>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      <Guide
        text="¿Qué proyecto querés ver?"
        keys={[["X", byNumber ? "Ordenar por estado" : "Ordenar por número", sort], ...(item?.url ? [["↵", "Abrir", open] as [string, string, () => void]] : []), ["ESC", "Volver"]]}
      />
    </Camp>
  );
}
