"use client";

// CURRÍCULUM, drawn like the game's AJUSTES screen. Enter opens the full detail.

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EXPANDED_PANELS, RESUME_ITEMS, SUMMARY_PANELS } from "@/data/archivado";
import type { HeroScene } from "../heroEngine";
import { Camp, Cursor, Guide, LIST_IN, Par, Piece, Txt, heading, poly } from "../camp";
import { frames } from "../p3r";
import { SFX, playSfx } from "../shared";

const AQUA = "#12f2ff", RED = "#ff204b";
const ROW_Y = (i: number) => 236 + i * 78;
const UNDER = ROW_Y(RESUME_ITEMS.length);

const SCENE: HeroScene = {
  intro: "SYSTEMCONFIG", loop: "SYSTEMCONFIGLOOP", shadow: [26, 34],
  boardFrom: [-700, 0], boardFrames: 12,
  board: ctx => {
    poly(ctx, "#fff", [[-900, 845], [2900, 845], [2900, 1600], [-900, 1600]]);
    poly(ctx, "#fff", [[1845, 0], [1945, -400], [2900, -400], [2900, 90], [1812, 92]]);
    poly(ctx, "rgba(22,29,68,0.97)", [[-900, -400], [655, -400], [1290, 235], [1290, 420], [1060, 845], [50, 845], [-900, -105]]);
    heading(ctx, "CURRÍCULUM", { x: 0, y: 1057, size: 296, width: 1110, color: "#b3b3b3" });
  },
};

export default function Resume() {
  const [active, setActive]     = useState(0);
  const [expanded, setExpanded] = useState(false);
  const body = useRef<HTMLDivElement>(null);

  const item = RESUME_ITEMS[active], summary = SUMMARY_PANELS[active], full = EXPANDED_PANELS[active];

  const move = (to: number) => {
    const next = (to + RESUME_ITEMS.length) % RESUME_ITEMS.length;
    if (next !== active) { setActive(next); playSfx(SFX.move); }
  };
  const open  = () => { setExpanded(true); playSfx(SFX.select); };
  const close = () => { setExpanded(false); playSfx(SFX.close); };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (expanded) {
      if (e.key === "ArrowDown") body.current?.scrollBy({ top: 120, behavior: "smooth" });
      if (e.key === "ArrowUp")   body.current?.scrollBy({ top: -120, behavior: "smooth" });
      if (e.key === "ArrowLeft" || e.key === "Backspace") close();
      return;
    }
    if (e.key === "ArrowDown") move(active + 1);
    if (e.key === "ArrowUp")   move(active - 1);
    if (e.key === "Enter" || e.key === "ArrowRight") open();
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <Camp water="ajustes" colors={["#1557ee", "#081a86", "#02031f"]} hero={SCENE}>

      {/* Help line */}
      <motion.div initial={{ y: -140 }} animate={{ y: 0 }} transition={frames(8, 6)} style={{ position: "absolute", left: 110, top: 56, display: "flex", alignItems: "center", gap: 6 }}>
        <Piece id="comun/0193" w={124} h={32} color={AQUA} />
        <Txt size={40} color={AQUA}>{expanded ? full?.title : summary?.title ?? item.title}</Txt>
      </motion.div>

      <AnimatePresence mode="wait">
        {!expanded ? (
          <motion.div key="list" exit={{ x: -900 }} transition={frames(6)} style={{ position: "absolute", inset: 0 }}>
            <Cursor x={-20} y={ROW_Y(active) - 37} w={709} h={76} red={RED} dx={5} dy={-8} />
            {RESUME_ITEMS.map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ x: -700 }} animate={{ x: 0 }} transition={LIST_IN(i)}
                onMouseEnter={() => move(i)} onClick={open}
                style={{ position: "absolute", left: 0, top: ROW_Y(i) - 38, width: 690, height: 76, cursor: "pointer" }}
              >
                <Txt size={44} color={i === active ? "#000" : AQUA} align="right" style={{ position: "absolute", right: 120, top: 12 }}>
                  {r.title.charAt(0) + r.title.slice(1).toLowerCase()}
                </Txt>
                {r.subtitle && r.subtitle !== "—" && (
                  <Txt size={32} color={AQUA} style={{ position: "absolute", left: 714, top: 20, opacity: i === active ? 1 : 0.6 }}>{r.subtitle}</Txt>
                )}
              </motion.div>
            ))}

            {/* Summary of the chosen one */}
            {summary && (
              <motion.div key={active} initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={frames(8, 3)}>
                <div style={{ position: "absolute", left: 60, top: UNDER - 12, width: 920, height: 3, background: "rgba(18,242,255,0.45)" }} />
                <Txt size={32} color={AQUA} align="right" style={{ position: "absolute", right: 940, top: UNDER - 56 }}>{summary.progress}</Txt>
                <div style={{ position: "absolute", left: 80, top: UNDER + 12, width: 430 }}>
                  {summary.rows.map(r => (
                    <div key={r.index} style={{ display: "flex", justifyContent: "space-between", height: 56 }}>
                      <Txt size={34} color="#fff">{r.index}&ensp;{r.title}</Txt>
                      <Txt size={34} color={AQUA} align="right">{r.status}</Txt>
                    </div>
                  ))}
                </div>
                <div style={{ position: "absolute", left: 610, top: UNDER + 12, width: 385, maxHeight: 270, overflow: "hidden" }}>
                  <Par size={34} color={AQUA} width={380}>{summary.bottom.title}</Par>
                  {summary.bottom.bullets.map((b, i) => <Par key={i} size={30} color="#fff" width={380} style={{ marginTop: 8 }}>{b}</Par>)}
                </div>
              </motion.div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="full" ref={body}
            initial={{ x: -900 }} animate={{ x: 0 }} exit={{ x: -900 }} transition={frames(8)}
            style={{ position: "absolute", left: 110, top: 140, width: 880, height: 690, overflowY: "auto", scrollbarWidth: "none" }}
          >
            {full?.sections.map((s, i) => (
              <div key={i} style={{ marginBottom: 34 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", borderRadius: 8, padding: "8px 24px", margin: "10px 10px 14px 0", boxShadow: `6px -7px 0 ${RED}` }}>
                  <Txt size={40} color="#000">{s.heading}</Txt>
                  <Txt size={32} color="#161d44" align="right">{s.date}</Txt>
                </div>
                {s.bullets.map((b, j) => (
                  <div key={j} style={{ display: "flex", margin: "0 0 8px 24px" }}>
                    <div style={{ width: 14, height: 14, borderRadius: 7, background: AQUA, margin: "15px 18px 0 0", flexShrink: 0 }} />
                    <Par size={36} color="#fff" width={790}>{b}</Par>
                  </div>
                ))}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <Guide
        text={expanded ? "Detalle completo" : "¿Qué querés ver?"}
        keys={expanded ? [["↑↓", "Desplazar"], ["←", "Lista", close], ["ESC", "Volver"]] : [["↵", "Confirmar", open], ["ESC", "Volver"]]}
      />
    </Camp>
  );
}
