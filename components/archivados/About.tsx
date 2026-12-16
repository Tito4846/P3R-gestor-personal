"use client";

// SOBRE MÍ, drawn like the game's HABILIDAD screen: the party panels on the left pick
// what is told on the right.

import { useEffect, useEffectEvent, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ABOUT_ITEMS } from "@/data/archivado";
import type { HeroScene } from "../heroEngine";
import { Camp, Digits, Guide, Par, Piece, Txt, heading, poly } from "../camp";
import { frames } from "../p3r";
import { SFX, playSfx } from "../shared";

// Each character's colour, as in the party panels
const TINTS = ["#1fb4f0", "#c012a8", "#1c40d8", "#8e8e8e", "#b01c22", "#e2752a", "#7c7a4e", "#e0bb20", "#8a3a2a", "#2fa48c"];
const HP = "#04f5fe", SP = "#ffee33", RED = "#e5283c";
const ROW_Y = (i: number) => 204 + i * 90;

const SCENE: HeroScene = {
  intro: "CampSkillStart", loop: "CampSkillLoop", gun: true,
  camera: [0, 0, 5], shadow: [10, 170], bodyShadow: false,
  boardFrom: [-300, 240], boardFrames: 10,
  board: ctx => {
    poly(ctx, "#fff", [[-448, -400], [52, 0], [1402, 1080], [2052, 1600], [-900, 1600], [-900, -400]]);
    poly(ctx, "#fff", [[1402, 1080], [1920, 490], [2704, -400], [2900, 1600], [945, 1600]]);
    heading(ctx, "SOBRE MÍ", { x: 190, y: 1130, size: 440, width: 1480, angle: -82.4, color: "#b6b6b6" });
  },
};

function Panel({ item, on, first }: { item: (typeof ABOUT_ITEMS)[number]; on: boolean; first: boolean }) {
  const ink = on ? "#000" : "#fff", paper = on ? "#fff" : "#000", tint = TINTS[item.face] ?? TINTS[0];
  const stat = (sprite: string, value: string, color: string, x: number, w: number) => (
    <div style={{ position: "absolute", left: x, top: 22, width: 112 }}>
      <Piece id={`habilidad/${sprite}`} w={w} h={17} color={on ? "#000" : color} style={{ position: "absolute", left: 4, top: 22 }} />
      <div style={{ position: "absolute", right: -10, top: 4 }}>
        <Digits value={value} first={262} folder="habilidad" w={39} h={37} gap={-14} color={on ? "#000" : color} />
      </div>
      <div style={{ position: "absolute", left: -2, top: 43, width: 111, height: 6, transform: "skewX(-30deg)", background: color, boxShadow: on ? "2px 2px 0 #000" : undefined }} />
    </div>
  );
  return (
    <>
      {on && (
        <motion.div
          initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={frames(5)}
          style={{ position: "absolute", left: 168, top: -4, width: 681, height: 84, clipPath: "polygon(0 0, 100% 0, 97.4% 100%, 0 100%)", background: RED }}
        />
      )}
      <div style={{ position: "absolute", left: 0, top: 0, width: 841, height: 85, clipPath: "polygon(0 0, 100% 0, 97.9% 100%, 0 100%)" }}>
        <img src={`/p3r/pantallas/habilidad/${String((on ? 220 : 200) + item.face).padStart(4, "0")}.png`} alt="" style={{ position: "absolute", left: 66, top: 0, width: 521, height: 103, maxWidth: "none" }} />
        <div style={{ position: "absolute", left: 366, right: 0, top: 0, bottom: 0, background: paper }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: 130, height: 85, background: "#000", clipPath: "polygon(0 0, 78% 0, 100% 100%, 0 100%)" }} />
        <Piece id={`habilidad/${first ? "0240" : "0241"}`} w={156} h={102} scale={0.94} color="#fff" style={{ position: "absolute", left: -8, top: -6, transform: "rotate(-18deg)" }} />
        <div style={{ position: "absolute", left: 240, width: 210, top: 20, textAlign: "center" }}>
          <Txt size={item.label.length > 11 ? 32 : 37} color={ink} align="center">{item.label.charAt(0) + item.label.slice(1).toLowerCase()}</Txt>
        </div>
        <Piece id="habilidad/0243" w={47} h={60} color={tint} style={{ position: "absolute", left: 458, top: 16 }} />
        <Piece id="habilidad/0258" w={37} h={17} color={ink} style={{ position: "absolute", left: 482, top: 56 }} />
        <div style={{ position: "absolute", left: 516, top: 40 }}><Digits value={item.level} first={248} folder="habilidad" w={33} h={36} gap={-11} color={ink} /></div>
        {stat("0259", item.ps, HP, 574, 31)}
        {stat("0260", item.pe, SP, 698, 30)}
      </div>
    </>
  );
}

export default function About() {
  const [active, setActive] = useState(0);
  const item = ABOUT_ITEMS[active];

  const move = (to: number) => {
    const next = (to + ABOUT_ITEMS.length) % ABOUT_ITEMS.length;
    if (next !== active) { setActive(next); playSfx(SFX.move); }
  };
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "ArrowDown") move(active + 1);
    if (e.key === "ArrowUp")   move(active - 1);
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <Camp water="habilidad" colors={["#1a6cf0", "#0a22b4", "#03027e"]} hero={SCENE}>
      {ABOUT_ITEMS.map((it, i) => (
        <motion.div
          key={it.id}
          initial={{ x: -900 }} animate={{ x: 0 }} transition={frames(6, 4 + i)}
          onMouseEnter={() => move(i)} onClick={() => move(i)}
          style={{ position: "absolute", left: 0, top: ROW_Y(i), width: 850, height: 85, cursor: "pointer" }}
        >
          <Panel item={it} on={i === active} first={i === 0} />
        </motion.div>
      ))}

      {/* What the chosen panel tells */}
      <AnimatePresence mode="wait">
        <motion.div
          key={item.id}
          initial={{ opacity: 0, x: -100 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: frames(2) }} transition={frames(10)}
          style={{ position: "absolute", left: 1190, top: 152, width: 700 }}
        >
          {item.upper.map((line, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: -9 * i }} transition={frames(5, 2 + i)}
              style={{ display: "flex", alignItems: "flex-start", marginBottom: 12 }}
            >
              <div style={{ width: 118, height: 38, marginTop: 4, marginRight: 16, flexShrink: 0, background: "#0b0f2c", clipPath: "polygon(14% 0, 100% 0, 86% 100%, 0 100%)", position: "relative" }}>
                <Piece id="habilidad/0356" w={139} h={134} scale={0.27} color="#34e8ec" style={{ position: "absolute", left: 40, top: 1 }} />
              </div>
              <Par size={40} color="#22e6f2" width={540}>{line}</Par>
            </motion.div>
          ))}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={frames(8, 8)} style={{ marginTop: 40, marginLeft: 60, borderTop: "3px solid rgba(255,255,255,0.65)", paddingTop: 16 }}>
            <Par size={38} color="#fff" width={560}>{item.lower}</Par>
          </motion.div>
        </motion.div>
      </AnimatePresence>

      <Guide text="¿Qué querés saber de mí?" keys={[["↑↓", "Elegir"], ["ESC", "Volver"]]} />
    </Camp>
  );
}
