"use client";

// REDES, drawn like the game's VÍNCULO SOCIAL screen: each network is a bond with its rank.

import { useEffect, useEffectEvent, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SOCIALS, openLink } from "@/data/archivado";
import type { HeroScene } from "../heroEngine";
import { CYAN, Camp, Digits, Guide, Piece, Txt, WATER, heading, poly } from "../camp";
import { frames } from "../p3r";
import { FONT, GEO, SFX, playSfx } from "../shared";

const NAVY = "#0e0e55", RED = "#fd0001";
const VISIBLE = 5;
const ROW = { x: 83, y: 257, dx: 25, dy: 150 };
const SHAPE = "polygon(0 0, 96.2% 0, 100% 100%, 3.8% 100%)";
const BUTTON = "polygon(0 0, 97% 0, 100% 100%, 3% 100%)";

// He raises the card, shows it when a network is opened, and takes it back
const LIST: HeroScene = {
  intro: "CommuStart", loop: "CommuLoop", card: true,
  camera: [0, 0.42, 0], shadow: [72, 20], boardFrom: [500, -440],
  board: ctx => {
    poly(ctx, "#fff", [[-900, 1855], [0, 1060], [1200, 0], [1653, -400], [2931, -400], [1920, 490], [1290, 1045], [660, 1600], [-900, 2974]]);
    heading(ctx, "REDES", { x: 1275, y: 1030, size: 300, width: 900, angle: -41.4, color: "#a8a8a8" });
  },
};

const DETAIL: HeroScene = { ...LIST, intro: "CommuListStart", loop: "CommuListLoop" };
const BACK: HeroScene   = { ...LIST, intro: "CommuListCancel" };

const numeral = (i: number) => `vinculo/${String(725 + Math.min(i, 21)).padStart(4, "0")}`;

function Row({ item, index, on }: { item: (typeof SOCIALS)[number]; index: number; on: boolean }) {
  const ink = on ? "#000" : CYAN, paper = on ? "#fff" : NAVY;
  return (
    <>
      {on && (
        <motion.div
          initial={{ opacity: 0, x: -8, y: 6 }} animate={{ opacity: 1, x: 0, y: 0 }} transition={frames(6)}
          style={{ position: "absolute", left: 12, top: -4, width: 608, height: 137, clipPath: SHAPE, background: RED }}
        />
      )}
      <div style={{ position: "absolute", left: 0, top: 0, width: on ? 598 : 608, height: 138, clipPath: SHAPE, background: paper }} />
      {/* The numbered card */}
      <Piece id="vinculo/0751" w={115} h={134} scale={0.93} color={paper} style={{ position: "absolute", left: -4, top: -11 }} />
      <Piece id="vinculo/0750" w={115} h={134} scale={0.87} color={ink} style={{ position: "absolute", left: 1, top: -8 }} />
      <Piece id={numeral(index)} w={81} h={57} scale={0.9} color={paper} style={{ position: "absolute", left: 17, top: 24 }} />
      <div style={{ position: "absolute", left: 102, top: 8, maxWidth: 300, overflow: "hidden", whiteSpace: "nowrap", fontFamily: FONT, fontStyle: "italic", fontSize: 56, lineHeight: "68px", color: ink, letterSpacing: -1 }}>
        {item.label}
      </div>
      {item.rank >= 10
        ? <Piece id="vinculo/0805" w={210} h={95} scale={0.96} color={ink} style={{ position: "absolute", right: 14, top: -5 }} />
        : <>
            <Piece id="vinculo/0780" w={116} h={35} scale={0.9} color={ink} style={{ position: "absolute", left: 392, top: 48 }} />
            {item.rank > 0
              ? <Piece id={`vinculo/0${780 + item.rank}`} w={227} h={193} scale={0.4} color={ink} style={{ position: "absolute", left: 495, top: 8 }} />
              : <div style={{ position: "absolute", left: 506, top: 44, width: 56, height: 12, transform: "skewX(-14deg)", background: ink }} />}
          </>}
      <div style={{ position: "absolute", left: 36, top: 80, width: 540, height: 50, borderRadius: 3, background: ink, textAlign: "center" }}>
        <Txt size={40} color={on ? "#fff" : NAVY} align="center">{item.handle}</Txt>
      </div>
    </>
  );
}

export default function Socials() {
  const [active, setActive] = useState(0);
  const [detail, setDetail] = useState(false);
  const [link, setLink]     = useState(0);
  const [scene, setScene]   = useState(LIST);

  const item  = SOCIALS[active];
  const first = Math.max(0, Math.min(active - VISIBLE + 1, SOCIALS.length - VISIBLE));
  const shown = SOCIALS.slice(first, first + VISIBLE);

  const move = (to: number) => {
    const next = (to + SOCIALS.length) % SOCIALS.length;
    if (next !== active) { setActive(next); playSfx(SFX.move); }
  };
  const open  = (i = active) => { setActive(i); setLink(0); setDetail(true); setScene(DETAIL); playSfx(SFX.select); };
  const close = () => { setDetail(false); setScene(BACK); playSfx(SFX.close); };
  const go    = (i = link) => { const url = item.links[i]?.url || item.href; if (url) { playSfx(SFX.select); openLink(url); } };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!detail) {
      if (e.key === "ArrowDown") move(active + 1);
      if (e.key === "ArrowUp")   move(active - 1);
      if (e.key === "Enter" || e.key === "ArrowRight") open();
      return;
    }
    const n = item.links.length;
    if (e.key === "ArrowDown" && n > 1) { setLink(l => (l + 1) % n); playSfx(SFX.move); }
    if (e.key === "ArrowUp" && n > 1)   { setLink(l => (l + n - 1) % n); playSfx(SFX.move); }
    if (e.key === "ArrowLeft" || e.key === "Backspace") close();
    if (e.key === "Enter") go();
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <Camp water="vinculo" colors={WATER} hero={scene}>
      <AnimatePresence mode="wait">
        {!detail ? (
          <motion.div key="list" exit={{ x: -700, opacity: 0 }} transition={frames(6)} style={{ position: "absolute", inset: 0 }}>
            <motion.div
              initial={{ x: -400 }} animate={{ x: 0 }} transition={frames(5, 4)}
              style={{ position: "absolute", left: 72, top: 146, fontFamily: GEO, fontStyle: "italic", fontWeight: 900, fontSize: 88, letterSpacing: -4, color: "#fff" }}
            >LISTA</motion.div>

            {shown.map((s, k) => {
              const i = first + k;
              return (
                <motion.div
                  key={s.id}
                  initial={{ x: -700 }} animate={{ x: 0 }} transition={frames(5, 5 + k)}
                  onMouseEnter={() => move(i)} onClick={() => open(i)}
                  style={{ position: "absolute", left: ROW.x + k * ROW.dx, top: ROW.y + k * ROW.dy, width: 620, height: 138, cursor: "pointer", zIndex: i === active ? 2 : 1 }}
                >
                  <Row item={s} index={i} on={i === active} />
                </motion.div>
              );
            })}

            {SOCIALS.length > VISIBLE && (
              <div style={{ position: "absolute", left: 142, top: 826, width: 22, height: 210, transform: "skewX(9deg)", background: NAVY }}>
                <div style={{ position: "absolute", left: 5, right: 5, top: 5 + (first / SOCIALS.length) * 200, height: (VISIBLE / SOCIALS.length) * 200, background: "#fff" }} />
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key="detail" initial={{ x: -700, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -700, opacity: 0 }} transition={frames(6)} style={{ position: "absolute", inset: 0 }}>
            <div style={{ position: "absolute", left: 83, top: 190 }}><Row item={item} index={active} on /></div>

            <div style={{ position: "absolute", left: 112, top: 362, width: 640, height: 78 + item.stats.length * 74, background: NAVY, clipPath: "polygon(0 0, 94% 0, 100% 100%, 6% 100%)" }} />
            {item.stats.map((s, i) => (
              <div key={s.tag} style={{ position: "absolute", left: 172 + i * 14, top: 398 + i * 74, width: 500, display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `4px solid ${CYAN}` }}>
                <span style={{ fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 38, color: CYAN }}>{s.tag}</span>
                <Digits value={s.value} first={970} folder="mision" w={31} h={39} gap={0} color="#fff" scale={1.15} />
              </div>
            ))}

            {item.links.map((l, i) => (
              <div
                key={l.label} onMouseEnter={() => setLink(i)} onClick={() => go(i)}
                style={{ position: "absolute", left: 160 + i * 16, top: 480 + item.stats.length * 74 + i * 92, width: 560, height: 76, cursor: "pointer" }}
              >
                {i === link && <div style={{ position: "absolute", inset: 0, transform: "translate(8px, -7px)", background: RED, clipPath: BUTTON }} />}
                <div style={{ position: "absolute", inset: 0, background: i === link ? "#fff" : NAVY, clipPath: BUTTON }} />
                <div style={{ position: "relative", textAlign: "center", lineHeight: "76px" }}>
                  <Txt size={42} color={i === link ? "#000" : CYAN} align="center">{l.label}</Txt>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <Guide
        text={detail ? "¿Qué enlace querés abrir?" : "¿Qué red querés ver?"}
        keys={detail ? [["↵", "Abrir", () => go()], ["←", "Lista", close], ["ESC", "Volver"]] : [["↵", "Confirmar", () => open()], ["ESC", "Volver"]]}
      />
    </Camp>
  );
}
