"use client";

// SISTEMA, copied from the game: PLG_UI_Camp ("system"), SPR_UI_Camp 1030-1036,
// DT_UILayout_CampSystem, DT_UITriangularCursor_CampSystem and DT_CampParamSystem.

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Guide, Par, Shards } from "./camp";
import { CURSOR_CSS } from "./MainMenu";
import { Room } from "./MenuBackdrop";
import { WaterLight, frames, F } from "./p3r";
import { Sheet, useKeys } from "./registro";
import { readBackup, restore, saveBackup } from "./respaldo";
import { FONT, MENU_FONT, SFX, playSfx, useStageScale } from "./shared";

type Tri = [number, number, number, number, number, number];
interface Entry {
  id: string; piece: string; w: number; help: string;
  x: number; y: number; angle: number; off: number; on: number; color: string; back?: boolean;
  cursor: { angle: number; sx: number; sy: number; white: Tri; pink: Tri };
}

// The game has seven entries; these are the five that do something here, with the gaps closed (y)
const ENTRIES: Entry[] = [
  { id: "teclas", piece: "1030", w: 880, help: "Ver los controles", x: -30, y: 0, angle: -7, off: 0.65, on: 0.95, color: "#69fbfa",
    cursor: { angle: 12.5, sx: 1.5, sy: 1.3, white: [254, -131, 191, 23, -189, 72], pink: [266, -134, 198, 25, -218, 68] } },
  { id: "ajustes", piece: "1031", w: 880, help: "Cambiar la música y los ajustes", x: 6, y: 72, angle: 1, off: 0.7, on: 0.9, color: "#69fbfa",
    cursor: { angle: 12, sx: 1.5, sy: 1.3, white: [257, -100, 132, 39, -159, 49], pink: [263, -86, 132, 47, -162, 39] } },
  { id: "cargar", piece: "1033", w: 1200, help: "Cargar una copia de tus datos", x: 70, y: 164, angle: 2, off: 0.6, on: 0.95, color: "#12c8ff", back: true,
    cursor: { angle: 8, sx: 1.3, sy: 1, white: [331, -105, 209, 90, -331, 53], pink: [348, -102, 221, 84, -333, 46] } },
  { id: "guardar", piece: "1034", w: 1200, help: "Guardar una copia de tus datos", x: 0, y: 240, angle: -4, off: 0.7, on: 0.95, color: "#ccf9ff",
    cursor: { angle: 10, sx: 1.2, sy: 1.1, white: [330, -110, 213, 57, -388, 102], pink: [338, -96, 217, 67, -384, 90] } },
  { id: "titulo", piece: "1036", w: 1200, help: "Volver a la pantalla de inicio", x: 0, y: 350, angle: 7, off: 0.6, on: 0.75, color: "#12c8ff", back: true,
    cursor: { angle: 11, sx: 1.3, sy: 1, white: [365, -120, 173, 69, -315, 46], pink: [382, -110, 187, 79, -318, 46] } },
];
const ORIGIN = { x: 1424, y: 205 };
const DISC = { x: 1547, y: -193, r: 1109 };   // the letters go around this circle
const PINK = "#f63bb0";

const GHOSTS: [string, number, number, number][] = [
  ["HÁBITOS", 735, 112, -20], ["NOTAS", 722, 178, -8], ["PROYECTOS", 765, 262, -16], ["MENSAJES", 752, 336, -6], ["BIBLIOTECA", 790, 396, -11], ["CALENDARIO", 830, 512, 6],
];

const cursorPoints = ({ angle, sx, sy }: Entry["cursor"], t: Tri) => {
  const a = (angle * Math.PI) / 180, out: string[] = [];
  for (let i = 0; i < 6; i += 2) {
    const x = t[i] * sx, y = t[i + 1] * sy;
    out.push(`${(x * Math.cos(a) - y * Math.sin(a) - 12).toFixed(1)},${(x * Math.sin(a) + y * Math.cos(a) - 20).toFixed(1)}`);
  }
  return out.join(" ");
};

export default function System({ onOpen, onTitle }: { onOpen: (page: "ajustes" | "teclas") => void; onTitle: () => void }) {
  const scale = useStageScale();
  const [active, setActive] = useState(1);
  const [moved, setMoved]   = useState(0);
  const [notice, setNotice] = useState<{ text: string; n: number } | null>(null);
  const [loaded, setLoaded] = useState<NonNullable<Awaited<ReturnType<typeof readBackup>>> | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const item = ENTRIES[active];

  const say = (text: string) => setNotice(n => ({ text, n: (n?.n ?? 0) + 1 }));
  const pick = (i: number) => {
    const next = (i + ENTRIES.length) % ENTRIES.length;
    if (next !== active) { setActive(next); setMoved(m => m + 1); playSfx(SFX.move); }
  };
  const choose = async (i: number) => {
    const { id } = ENTRIES[i];
    if (i !== active) { setActive(i); setMoved(m => m + 1); }
    if (id === "ajustes" || id === "teclas") onOpen(id);
    if (id === "titulo") onTitle();
    if (id === "cargar") { playSfx(SFX.select); picker.current?.click(); }
    if (id === "guardar") {
      playSfx(SFX.select);
      say(await saveBackup() ? "Copia guardada en tus descargas" : "No pude leer tus datos. Probá de nuevo");
    }
  };
  const onFile = async (file?: File) => {
    if (!file) return;
    const backup = await readBackup(file);
    if (backup) setLoaded(backup); else say("Ese archivo no es una copia de este portafolio");
  };
  const accept = async () => {
    if (!loaded) return;
    // What there was is downloaded first, in case this was a mistake
    if (!await saveBackup("persona-antes-de-cargar")) { say("No pude leer tus datos. Probá de nuevo"); return; }
    restore(loaded);
    setLoaded(null); playSfx(SFX.select); say("Datos cargados");
  };

  useKeys((key, e) => {
    if (loaded) return;
    if (key === "arrowdown") pick(active + 1);
    if (key === "arrowup")   pick(active - 1);
    if (key === "enter" && !e.repeat) choose(active);
  });

  const at = (e: Entry) => `translate(${ORIGIN.x + e.x} ${ORIGIN.y + e.y})`;
  const word = (e: Entry, i: number) => {
    const on = i === active, s = on ? e.on : e.off, box = { x: (-e.w / 2) * s, y: -80 * s, width: e.w * s, height: 160 * s };
    return (
      <g key={e.id} transform={at(e)}>
        <g style={{ animation: `p3r-item ${24 * F}s cubic-bezier(0.5, 1, 0.89, 1) ${(4 + i * 2) * F}s backwards` }}>
          {on && <clipPath id="sis-white"><polygon points={cursorPoints(e.cursor, e.cursor.white)} /></clipPath>}
          <mask id={`sis-${e.id}`} maskUnits="userSpaceOnUse" {...box}><image href={`/p3r/pantallas/sistema/${e.piece}.png`} {...box} /></mask>
          <g transform={`rotate(${e.angle})`}><rect {...box} fill={on ? "#000" : e.color} mask={`url(#sis-${e.id})`} /></g>
          {on && <g clipPath="url(#sis-white)"><g transform={`rotate(${e.angle})`}><rect {...box} fill="#ff0201" mask={`url(#sis-${e.id})`} /></g></g>}
          <rect
            transform={`rotate(${e.angle})`} x={-240} y={-34} width={480} height={68} fill="transparent" style={{ cursor: "pointer" }}
            onMouseMove={ev => { if (ev.movementX || ev.movementY) pick(i); }} onClick={() => choose(i)}
          />
        </g>
      </g>
    );
  };
  const others = ENTRIES.map((e, i) => [e, i] as const).filter(([, i]) => i !== active);

  return (
    <div className="absolute inset-0 overflow-clip" style={{ background: "linear-gradient(#1c6dff, #1233c4 14%, #0a1a9c 45%, #00015e)" }}>
      <Room />
      <WaterLight src="/p3r/pantallas/sistema/agua.bin" style={{ inset: 0 }} />
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${scale})` }}>
        <svg viewBox="0 0 1920 1080" width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <style>{CURSOR_CSS}</style>
          <defs>
            <clipPath id="sis-left"><rect x="-3000" y="-1500" width="4085" height="4000" /></clipPath>
            <filter id="sis-blur" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3.5" /></filter>
          </defs>

          {/* SystemTopInAoIta: the blue disc opens. Its darker edge keeps swaying */}
          <motion.g initial={{ scale: 0.35, x: 500, y: -300 }} animate={{ scale: 1, x: 0, y: 0 }} transition={frames(12)} style={{ transformBox: "view-box", transformOrigin: `${DISC.x}px ${DISC.y}px` }}>
            <g clipPath="url(#sis-left)">
              <motion.path
                animate={{ x: [0, 16, 0] }} transition={{ duration: 400 * F, repeat: Infinity, ease: "easeInOut" }}
                fillRule="evenodd" fill="#01013f" opacity="0.74"
                d={`M${DISC.x - 1300} ${DISC.y} a1300 1300 0 1 0 2600 0 a1300 1300 0 1 0 -2600 0Z M599 111 a755 755 0 1 0 1510 0 a755 755 0 1 0 -1510 0Z`}
              />
            </g>
            <path fillRule="evenodd" fill="#fff" d={`M-9000 -9000 H12000 V9000 H-9000Z M${DISC.x - DISC.r} ${DISC.y} a${DISC.r} ${DISC.r} 0 1 0 ${DISC.r * 2} 0 a${DISC.r} ${DISC.r} 0 1 0 ${-DISC.r * 2} 0Z`} />
          </motion.g>

          {/* The menu it came from, out of focus */}
          <motion.g initial={{ opacity: 0, x: 600 }} animate={{ opacity: 0.82, x: 0 }} transition={frames(14, 2)}>
            <motion.g animate={{ rotate: [0, 3, 0] }} transition={{ duration: 800 * F, repeat: Infinity, ease: "easeInOut" }} style={{ transformBox: "view-box", transformOrigin: `${DISC.x}px ${DISC.y}px` }}>
              {GHOSTS.map(([text, x, y, angle]) => (
                <text key={text} transform={`translate(${x} ${y}) rotate(${angle})`} textAnchor="middle" fontFamily={MENU_FONT} fontSize="62" fontWeight={900} fontStyle="italic" fill="#00001c" filter="url(#sis-blur)" style={{ letterSpacing: "-0.06em" }}>{text}</text>
              ))}
            </motion.g>
          </motion.g>

          {/* SystemTopInTitle: the word turns into place around the disc */}
          <motion.g initial={{ rotate: 48 }} animate={{ rotate: 0 }} transition={frames(12, 3)} style={{ transformBox: "view-box", transformOrigin: `${DISC.x}px ${DISC.y}px` }}>
            <image href="/p3r/sistema/sistema.svg" x={DISC.x - 1185.6} y={DISC.y + 589.4} />
          </motion.g>
        </svg>
        <Shards />

        <svg viewBox="0 0 1920 1080" width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {others.filter(([e]) => e.back).map(([e, i]) => word(e, i))}
          {others.filter(([e]) => !e.back).map(([e, i]) => word(e, i))}
          <g key={moved} transform={at(item)}>
            <g style={{ animation: moved ? `p3r-bounce ${7 * F}s linear` : `p3r-cursor-in ${10 * F}s cubic-bezier(0.5, 1, 0.89, 1) ${16 * F}s backwards` }}>
              <polygon points={cursorPoints(item.cursor, item.cursor.pink)} fill={PINK} style={{ animation: `p3r-pulse ${24 * F}s linear ${(moved ? 7 : 26) * F}s infinite` }} />
              <polygon points={cursorPoints(item.cursor, item.cursor.white)} fill="#fff" />
            </g>
          </g>
          {word(item, active)}
        </svg>

        <AnimatePresence>
          {notice && (
            <motion.div
              key={notice.n} role="status" initial={{ x: -900 }} animate={{ x: [-900, 0, 0, -900] }} transition={{ duration: 3.6, times: [0, 0.07, 0.93, 1] }}
              onAnimationComplete={() => setNotice(n => (n === notice ? null : n))}
              style={{ position: "absolute", left: -30, top: 300, background: "#05042e", boxShadow: `10px 10px 0 ${PINK}`, padding: "12px 60px 12px 70px", transform: "skewX(-12deg)", fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 38, color: "#fff", zIndex: 30 }}
            >{notice.text}</motion.div>
          )}
        </AnimatePresence>

        <Guide text={item.help} keys={[["↵", "Confirmar", () => choose(active)], ["ESC", "Atrás"]]} />

        <input ref={picker} type="file" accept=".json,application/json" hidden onChange={e => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
        <AnimatePresence>
          {loaded && (
            <Sheet title="¿CARGAR ESTA COPIA?" saveLabel="Cargar" onSave={accept} onCancel={() => { setLoaded(null); playSfx(SFX.close); }}>
              <Par size={36} color="#fff" width={760}>
                {`Hábitos: ${loaded.habitos.habits.length} · Biblioteca: ${loaded.biblioteca.length} · Notas: ${loaded.notas.length} · Calendario: ${loaded.calendario.length}\n\nReemplaza lo que tenés ahora. Por las dudas, antes te descargo una copia de lo actual. Las canciones no se tocan.`}
              </Par>
            </Sheet>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
