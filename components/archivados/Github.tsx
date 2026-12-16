"use client";

// GITHUB, drawn like the game's EQUIPAR screen.

import { useEffect, useEffectEvent, useState } from "react";
import { motion } from "framer-motion";
import { GITHUB, openLink } from "@/data/archivado";
import type { HeroScene } from "../heroEngine";
import { CYAN, Camp, Cursor, Digits, Guide, LIST_IN, Txt, WATER, heading, poly } from "../camp";
import { frames } from "../p3r";
import { SFX, playSfx } from "../shared";

const ROW_Y = (i: number) => 520 + i * 84;

const SCENE: HeroScene = {
  intro: "Campequip", loop: "CampequipLoop",
  shadow: [64, 0],
  boardFrom: [-500, -300], boardFrames: 12,
  board: ctx => {
    poly(ctx, "#fff", [[484, -400], [884, 0], [1760, 880], [2000, 620], [1680, 410], [1200, 0], [1000, -400]]);
    poly(ctx, "#fff", [[1440, 0], [1300, -400], [1816, -400], [1816, 245]]);
    poly(ctx, "#121a56", [[424, 0], [654, -230], [884, 0], [1600, 716], [1600, 1600], [668, 1600], [-240, 692]]);
    heading(ctx, "GITHUB", { x: 96, y: 1030, size: 400, width: 1080, color: "#0e1442" });
  },
};

export default function Github() {
  const [active, setActive] = useState(0);
  const links = GITHUB.links;

  const move = (to: number) => {
    const next = (to + links.length) % links.length;
    if (links.length && next !== active) { setActive(next); playSfx(SFX.move); }
  };
  const open = (i = active) => { const url = links[i]?.url || GITHUB.href; if (url) { playSfx(SFX.select); openLink(url); } };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "ArrowDown") move(active + 1);
    if (e.key === "ArrowUp")   move(active - 1);
    if (e.key === "Enter") open();
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <Camp water="comun" colors={WATER} hero={SCENE}>
      <motion.div initial={{ x: -700, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={frames(8, 4)}>
        <Txt size={72} color="#fff" style={{ position: "absolute", left: 350, top: 150 }}>{GITHUB.handle}</Txt>
        {GITHUB.stats.map((s, i) => (
          <div key={s.tag} style={{ position: "absolute", left: 300 + i * 300, top: 290, width: 250, display: "flex", alignItems: "flex-end", justifyContent: "space-between", borderBottom: `6px solid ${i % 2 ? "#ffee33" : "#04f5fe"}`, paddingBottom: 6 }}>
            <Txt size={34} color={i % 2 ? "#ffee33" : "#04f5fe"}>{s.tag}</Txt>
            <Digits value={s.value} first={262} folder="habilidad" w={39} h={37} gap={-14} scale={1.5} color="#fff" />
          </div>
        ))}
      </motion.div>

      {links.length > 0 && <Cursor x={170} y={ROW_Y(active) - 37} w={860} h={76} red="#ff204b" dx={5} dy={-8} />}
      {links.map((l, i) => (
        <motion.div
          key={l.label}
          initial={{ x: -700 }} animate={{ x: 0 }} transition={LIST_IN(i)}
          onMouseEnter={() => move(i)} onClick={() => open(i)}
          style={{ position: "absolute", left: 170, top: ROW_Y(i) - 38, width: 860, height: 76, cursor: "pointer" }}
        >
          <Txt size={44} color={i === active ? "#000" : CYAN} style={{ position: "absolute", left: 60, top: 12 }}>{l.label}</Txt>
        </motion.div>
      ))}

      <Guide text="¿Qué enlace querés abrir?" keys={[["↵", "Abrir", () => open()], ["ESC", "Volver"]]} />
    </Camp>
  );
}
