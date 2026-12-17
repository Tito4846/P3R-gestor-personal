"use client";

// The contract where the game asks for the name when everything begins: SPR_UI_NameEntry and
// DT_UILayout_NameEntry over the 3D scene of contractEngine. It is shown the first time, and
// from AJUSTES when the name is to be changed.

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Profile } from "@/data/registro";
import { AMRYS } from "./camp";
import { loadContract } from "./contractEngine";
import { CURVE_UP3, frames } from "./p3r";
import { useKeys } from "./registro";
import { SFX, playSfx, useStageScale } from "./shared";

const SLOTS = 10, MAX = 18;                 // dashes of each half, as in the game, and letters that fit
const FIELD = { x: [865, 1320], y: 354, w: 350 };
const LABELS = ["Nombre", "Apellido"];
const SIGNING = 2500;                       // ms
const CYAN = "#1fd6ff";

/** A white piece of the game, painted with `color`. */
const Ink = ({ name, w, h, color, style }: { name: string; w: number; h: number; color: string; style?: React.CSSProperties }) => (
  <div style={{ width: w, height: h, background: color, maskImage: `url(/p3r/firma/${name}.webp)`, maskSize: "100% 100%", WebkitMaskImage: `url(/p3r/firma/${name}.webp)`, WebkitMaskSize: "100% 100%", ...style }} />
);

const forever = (seconds: number) => ({ duration: seconds, repeat: Infinity, ease: "easeInOut" as const });
const capital = (text: string) => text.replace(/(^|[\s'-])(\p{Ll})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());

// ── HIM ───────────────────────────────────────────────────────────────────────

function Scene({ onReady }: { onReady: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const ready = useRef(onReady);
  useEffect(() => {
    let alive = true;
    const at = host.current!;
    loadContract().then(e => { if (alive) { e.show(at); ready.current(); } }).catch(() => { if (alive) ready.current(); });   // it can be signed without him
    return () => { alive = false; loadContract().then(e => e.hide(at)).catch(() => {}); };
  }, []);
  return <div ref={host} style={{ position: "absolute", inset: 0 }} />;
}

// ── SCREEN ────────────────────────────────────────────────────────────────────

export default function Contract({ profile, onSign, onCancel }: { profile: Profile; onSign: (p: Profile) => void; onCancel?: () => void }) {
  const scale = useStageScale();
  const [ready, setReady]   = useState(false);
  const [texts, setTexts]   = useState([profile.name, profile.surname]);
  const [focus, setFocus]   = useState(0);              // 0 and 1: the fields, 2: confirm
  const [signed, setSigned] = useState(false);
  const [missing, setMissing] = useState(0);            // times it was confirmed with something empty
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const full = texts.every(t => t.trim());

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (ready) inputs.current[0]?.focus(); }, [ready]);

  const go = (to: number) => {
    if (signed) return;
    if (to < 2) inputs.current[to]?.focus(); else { inputs.current.forEach(i => i?.blur()); setFocus(2); }
  };
  const type = (i: number, value: string) => {
    if (signed) return;
    const text = capital(value.replace(/\s+/g, " ").trimStart()).slice(0, MAX);
    if (text === texts[i]) return;
    setTexts(t => t.map((x, k) => (k === i ? text : x)));
    playSfx(SFX.move, 0.35);
  };
  const confirm = () => {
    if (signed) return;
    const empty = texts.findIndex(t => !t.trim());
    if (empty >= 0) { setMissing(n => n + 1); playSfx(SFX.close); go(empty); return; }
    const [name, surname] = texts.map(t => t.trim());
    inputs.current.forEach(i => i?.blur());
    setFocus(2);
    setSigned(true);
    playSfx(SFX.select);
    loadContract().then(e => e.sign()).catch(() => {});
    timer.current = setTimeout(() => onSign({ name, surname }), SIGNING);
  };
  // With the fields, the keys arrive through them
  useKeys((key, e) => {
    if (focus !== 2 || signed) return;
    if (key === "enter" && !e.repeat) confirm();
    if (key === "arrowup" || key === "arrowleft") go(1);
  });
  const onKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.repeat) {
      e.preventDefault(); e.stopPropagation();
      if (!texts[i].trim()) { setMissing(n => n + 1); playSfx(SFX.close); } else if (i === 0 && !texts[1].trim()) go(1); else confirm();
    }
    if (e.key === "Tab" && !e.shiftKey && i === 1) { e.preventDefault(); go(2); }
    if (e.key === "ArrowDown") { e.preventDefault(); go(i + 1); }
    if (e.key === "ArrowUp" && i) { e.preventDefault(); go(0); }
    if (e.key === "Backspace" && !texts[i] && i) { e.preventDefault(); go(0); }
  };

  const show = (delay: number, n = 14) => ({ initial: { opacity: 0 }, animate: { opacity: ready ? 1 : 0 }, transition: frames(n, ready ? delay : 0, CURVE_UP3) });

  return (
    <div className="absolute inset-0 overflow-clip" style={{ background: "#060a16" }}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: 1.1, ease: "easeOut" }} style={{ position: "absolute", inset: 0 }}>
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${scale})` }}>
          {/* The dormitory, seen by the scene's camera; it is bigger than the stage for other window shapes */}
          <img src="/p3r/firma/escena/fondo.webp" alt="" width={2560} height={1440} style={{ position: "absolute", left: -320, top: -180, maxWidth: "none" }} />
        </div>
        <Scene onReady={() => setReady(true)} />
        {/* The haze of the Dark Hour, and the contract's blue light from above and from below */}
        <div style={{ position: "absolute", inset: 0, background: "rgba(70,84,104,0.17)" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(38,48,150,0.1), rgba(38,46,150,0.3) 32%, rgba(34,42,160,0.56) 62%)", maskImage: "url(/p3r/firma/luz-abajo.webp)", maskSize: "100% 100%", WebkitMaskImage: "url(/p3r/firma/luz-abajo.webp)", WebkitMaskSize: "100% 100%" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "64%", background: "#0f2aa8", opacity: 0.5, maskImage: "url(/p3r/firma/luz-arriba.webp)", maskSize: "100% 100%", WebkitMaskImage: "url(/p3r/firma/luz-arriba.webp)", WebkitMaskSize: "100% 100%" }} />
      </motion.div>

      <div style={{ position: "absolute", left: "50%", top: "50%", width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${scale}) translateX(-30px)` }}>

        {/* Beams, with their straight edge on the left */}
        <motion.div initial={{ opacity: 0, x: -120, y: -160 }} animate={ready ? { opacity: 1, x: 0, y: 0 } : undefined} transition={frames(24, 6, CURVE_UP3)} style={{ position: "absolute", left: 650, top: -170, mixBlendMode: "screen", pointerEvents: "none" }}>
          <motion.div animate={{ opacity: [0.85, 1, 0.85] }} transition={forever(5)}>
            <Ink name="haz" w={812} h={918} color="#0a63ff" />
            <Ink name="haz-chico" w={445} h={486} color="#18f4ff" style={{ position: "absolute", left: 14, top: 60 }} />
          </motion.div>
        </motion.div>
        <motion.div {...show(16)} style={{ position: "absolute", left: 1672, top: 200, mixBlendMode: "screen", pointerEvents: "none" }}>
          <motion.div animate={{ opacity: [0.35, 0.6, 0.35] }} transition={forever(7)}><Ink name="haz-ancho" w={372} h={732} color="#1440ff" /></motion.div>
        </motion.div>
        {[{ left: 1741, top: -60, h: 900, turn: -13.2, delay: 10 }, { left: 1570, top: 922, h: 560, turn: 77.4, delay: 16 }, { left: 686, top: -60, h: 420, turn: -13.8, delay: 8 }].map(l => (
          <motion.div key={l.left} initial={{ scaleY: 0, opacity: 0 }} animate={ready ? { scaleY: 1, opacity: 0.75 } : undefined} transition={frames(22, l.delay, CURVE_UP3)} style={{ position: "absolute", left: l.left, top: l.top, rotate: l.turn, originY: 0, pointerEvents: "none" }}>
            <Ink name="raya-larga" w={7} h={l.h} color={CYAN} />
          </motion.div>
        ))}

        {/* What is being signed, going up slowly */}
        <motion.div initial={{ opacity: 0, y: 70 }} animate={ready ? { opacity: signed ? 1 : 0.62, y: 0 } : undefined} transition={frames(50, 14, CURVE_UP3)} style={{ position: "absolute", left: 845, top: -8, pointerEvents: "none" }}>
          <motion.div animate={{ y: [0, -7, 0], opacity: [1, 0.75, 1] }} transition={forever(8)}><Ink name="clausula" w={840} h={228} color="#25b9ff" /></motion.div>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 120 }} animate={ready ? { opacity: 1, x: 0 } : undefined} transition={frames(60, 20, CURVE_UP3)} style={{ position: "absolute", left: 1470, top: 790, pointerEvents: "none" }}>
          <motion.div animate={{ x: [0, -46, 0], opacity: [0.75, 0.45, 0.75] }} transition={forever(14)} style={{ filter: "blur(3px)" }}><Ink name="contrato" w={520} h={195} color="#2746ff" /></motion.div>
        </motion.div>

        {/* Signature */}
        <motion.div initial={{ clipPath: "inset(0 50% 0 50%)", opacity: 0 }} animate={ready ? { clipPath: "inset(0 0% 0 0%)", opacity: 1 } : undefined} transition={frames(26, 22, CURVE_UP3)} style={{ position: "absolute", left: 865, top: 262, pointerEvents: "none" }}>
          <Ink name="firma" w={800} h={82} color={CYAN} />
        </motion.div>
        <motion.div {...show(34)} style={{ position: "absolute", left: 897, top: 306, pointerEvents: "none" }}><Ink name="pedido" w={736} h={58} color="#dff3ff" /></motion.div>

        {/* The triangle points to the half that is being written */}
        <motion.div initial={{ opacity: 0, x: 0 }} animate={{ opacity: ready && focus < 2 ? 0.95 : 0, x: focus === 0 ? 0 : 455 }} transition={frames(8, 0, CURVE_UP3)} style={{ position: "absolute", left: 958, top: 362, pointerEvents: "none" }}>
          <motion.div animate={{ rotate: [0, -3, 0], scale: [1, 1.05, 1] }} transition={forever(2.4)}><Ink name="triangulo" w={214} h={106} color="#1c45ff" /></motion.div>
        </motion.div>

        {texts.map((text, i) => {
          const count = Math.max(SLOTS, text.length), w = FIELD.w / count, at = Math.min(text.length, count - 1);
          return (
            <motion.div key={LABELS[i]} {...show(36 + i * 5)} style={{ position: "absolute", left: FIELD.x[i], top: FIELD.y, width: FIELD.w, height: 92 }}>
              <motion.div key={missing} animate={missing && !text.trim() ? { x: [0, -14, 12, -8, 5, 0] } : undefined} transition={{ duration: 0.35 }} style={{ position: "absolute", inset: 0 }}>
                {Array.from({ length: count }, (_, k) => (
                  <div key={k} style={{ position: "absolute", left: k * w, top: 0, width: w, height: 70, display: "flex", justifyContent: "center", alignItems: "flex-end" }}>
                    {k < text.length
                      ? <motion.span initial={{ opacity: 0, y: -8, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={frames(6, signed ? k : 0)} style={{ fontFamily: AMRYS, fontSize: Math.min(50, w * 1.5), lineHeight: "60px", whiteSpace: "pre", color: "#f2fcff", textShadow: `0 0 10px ${CYAN}, 0 0 ${signed ? 34 : 22}px #0a7bff` }}>{text[k]}</motion.span>
                      : <motion.div animate={{ opacity: focus === i && k === at ? [1, 0.15, 1] : 1 }} transition={focus === i && k === at ? forever(1) : { duration: 0.1 }} style={{ width: 14, height: 4, marginBottom: 14, background: focus === i && k === at ? CYAN : "#e8f7ff", boxShadow: "0 0 8px #49c8ff" }} />}
                  </div>
                ))}
              </motion.div>
              <div style={{ position: "absolute", left: 0, right: 0, top: 96, textAlign: "center", fontFamily: AMRYS, fontSize: 27, letterSpacing: "0.12em", color: focus === i ? "#c8f4ff" : "#3c9fd8", textShadow: "0 0 10px #0a63ff" }}>{LABELS[i]}</div>
              <input
                ref={el => { inputs.current[i] = el; }} value={text} maxLength={MAX} aria-label={LABELS[i]} autoComplete="off" spellCheck={false} readOnly={signed}
                onChange={e => type(i, e.target.value)} onFocus={e => { setFocus(i); e.target.setSelectionRange(text.length, text.length); }} onKeyDown={e => onKey(i, e)}
                onSelect={e => { const el = e.currentTarget; if (el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length); }}
                style={{ position: "absolute", left: 0, top: -6, width: "100%", height: 134, opacity: 0, cursor: "text", fontSize: 40 }}
              />
            </motion.div>
          );
        })}

        <motion.div initial={{ scaleX: 0, opacity: 0 }} animate={ready ? { scaleX: 1, opacity: 1 } : undefined} transition={frames(24, 28, CURVE_UP3)} style={{ position: "absolute", left: 796, top: 416, pointerEvents: "none" }}>
          <Ink name="linea" w={941} h={48} color={CYAN} />
          {signed && <motion.div initial={{ x: 0, opacity: 0 }} animate={{ x: 900, opacity: [0, 1, 1, 0] }} transition={{ duration: 0.9, ease: "easeInOut" }} style={{ position: "absolute", left: -60, top: -36, width: 160, height: 120, background: "radial-gradient(closest-side, #fff, #36e0ff 28%, transparent)", mixBlendMode: "screen" }} />}
        </motion.div>

        <motion.div {...show(44)} style={{ position: "absolute", left: 1265 - 160, top: 516 }}>
          <motion.button
            type="button" aria-label="Confirmar" onClick={confirm} onMouseEnter={() => { if (!signed && full && focus !== 2) go(2); }}
            animate={{ opacity: full ? 1 : 0.35, scale: focus === 2 ? 1.1 : 1 }} transition={frames(5)}
            style={{ position: "relative", width: 320, height: 120, background: "none", border: 0, cursor: "pointer" }}
          >
            <Ink name="confirmar" w={320} h={120} color={focus === 2 ? "#fff" : "#9fe6ff"} style={{ position: "absolute", inset: 0 }} />
            <motion.div animate={{ opacity: focus === 2 ? [0.5, 1, 0.5] : 0 }} transition={focus === 2 ? forever(1.6) : { duration: 0.15 }} style={{ position: "absolute", inset: 0 }}><Ink name="confirmar-brillo" w={320} h={120} color={CYAN} /></motion.div>
          </motion.button>
        </motion.div>
        {onCancel && !signed && (
          <motion.button type="button" {...show(48)} onClick={onCancel} style={{ position: "absolute", right: 60, bottom: 40, background: "none", border: 0, cursor: "pointer", fontFamily: AMRYS, fontSize: 30, color: "#9fe6ff", textShadow: "0 0 10px #0a63ff" }}>Esc · Volver sin cambiar</motion.button>
        )}
      </div>
    </div>
  );
}
