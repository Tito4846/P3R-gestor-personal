"use client";

// AJUSTES, copied from the game: PLG_UI_Camp ("CONFIG"), SPR_UI_Camp 1145-1186, the panel of
// CampConfig and the animations SYSTEMCONFIG / SYSTEMCONFIGBGM.

import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DEFAULTS, type PlayMode, type Settings as Config } from "@/data/ajustes";
import { settings } from "./almacen";
import { loadMoney, useMoney } from "./dinero";
import type { HeroScene } from "./heroEngine";
import { Camp, Cursor, Guide, LIST_IN, Par, Piece, Txt, heading, poly } from "./camp";
import { frames } from "./p3r";
import Playlist, { AQUA, LIST_X, NAVY, RED } from "./Playlist";
import { Sheet, Unsaved, useKeys } from "./registro";
import { FONT, SFX, playSfx } from "./shared";
import { gmailKey } from "@/lib/gmail";
import { openLink } from "@/data/portfolio";

const ROW_Y = (i: number) => 236 + i * 78;

type Page = "inicio" | "musica" | "sonido" | "pantalla" | "conexiones" | "teclas";

// ── BOARD ─────────────────────────────────────────────────────────────────────

let word: HTMLImageElement | undefined;
/** The word AJUSTES, ready before the screen opens. */
export const loadSettingsWord = () => { if (!word) { word = new Image(); word.src = "/p3r/sistema/ajustes.svg"; } };

const title = (ctx: CanvasRenderingContext2D) => {
  if (word?.naturalWidth) ctx.drawImage(word, -36, 843, 1145, 216);
  else heading(ctx, "AJUSTES", { x: 0, y: 1057, size: 296, width: 1110, color: "#b6b6b6" });
};

const SCENE: HeroScene = {
  intro: "SYSTEMCONFIG", loop: "SYSTEMCONFIGLOOP", shadow: [26, 34],
  boardFrom: [-700, 0], boardFrames: 12,
  board: ctx => {
    poly(ctx, "#fff", [[-900, 845], [2900, 845], [2900, 1600], [-900, 1600]]);
    poly(ctx, "#fff", [[1845, 0], [1945, -400], [2900, -400], [2900, 90], [1812, 92]]);
    poly(ctx, "rgba(22,29,68,0.97)", [[-900, -400], [655, -400], [1290, 235], [1290, 420], [1060, 845], [50, 845], [-900, -105]]);
    title(ctx);
  },
};
// With the playlist he goes to the left, so the panel is on the other side
const MUSIC_SCENE: HeroScene = {
  ...SCENE, intro: "SYSTEMCONFIGBGM", loop: "SYSTEMCONFIGBGMLOOP",
  camera: [6, 0, 0],
  board: ctx => {
    poly(ctx, "#fff", [[-900, 845], [2900, 845], [2900, 1600], [-900, 1600]]);
    poly(ctx, "rgba(22,29,68,0.97)", [[2900, -400], [1345, -400], [710, 235], [710, 420], [940, 845], [1950, 845], [2900, -105]]);
    title(ctx);
  },
};

// ── FULL SCREEN ───────────────────────────────────────────────────────────────

const onFull = (cb: () => void) => { document.addEventListener("fullscreenchange", cb); return () => document.removeEventListener("fullscreenchange", cb); };
const useFull = () => useSyncExternalStore(onFull, () => !!document.fullscreenElement, () => false);

const toggleFull = async () => {
  try {
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    await document.documentElement.requestFullscreen();
    // Where the browser allows it, Esc keeps going back instead of leaving full screen
    await (navigator as { keyboard?: { lock?: (keys: string[]) => Promise<void> } }).keyboard?.lock?.(["Escape"]);
  } catch {}
};

// ── ROWS WITH A VALUE ─────────────────────────────────────────────────────────

interface Row {
  label: string; help: string; value: string | number;
  change: (by: 1 | -1, around: boolean) => void;   // around: with Enter, which has no direction
  set?: (v: number) => void;
  plain?: boolean;                                 // only told: no arrows
}

const MODES: [PlayMode, string][] = [["azar", "Al azar"], ["orden", "En orden"], ["uno", "Repetir una"]];

const put = (change: Partial<Config>) => settings.update(s => ({ ...s, ...change }));
const volume = (key: "music" | "sfx", now: number) => ({
  value: now,
  set: (v: number) => put({ [key]: v }),
  change: (by: 1 | -1, around: boolean) => put({ [key]: around ? (now ? 0 : DEFAULTS[key]) : Math.max(0, Math.min(10, now + by)) }),
});
const onOff = (key: "water" | "shards" | "fast" | "wallet" | "hush", now: boolean, yes = "Sí", no = "No") => ({
  value: now ? yes : no,
  change: () => put({ [key]: !now }),
});

const soundRows = (s: Config): Row[] => {
  const at = MODES.findIndex(([m]) => m === s.mode);
  return [
    { label: "Música de fondo", help: "Volumen de la música", ...volume("music", s.music) },
    { label: "Efectos", help: "Volumen de los sonidos del menú", ...volume("sfx", s.sfx) },
    { label: "Orden de las canciones", help: "Qué suena cuando termina una canción", value: MODES[at][1], change: by => put({ mode: MODES[(at + by + MODES.length) % MODES.length][0] }) },
    { label: "Al cambiar de pestaña", help: "Qué hace la música cuando mirás otra cosa", ...onOff("hush", s.hush, "Se calla", "Sigue") },
  ];
};

const screenRows = (s: Config, full: boolean): Row[] => [
  { label: "Pantalla completa", help: "Usar toda la pantalla", value: full ? "Sí" : "No", change: () => { toggleFull(); } },
  { label: "Transiciones rápidas", help: "Pasar más rápido de una pantalla a otra", ...onOff("fast", s.fast) },
  { label: "Luz del agua", help: "Reflejos en movimiento detrás de los menús", ...onOff("water", s.water) },
  { label: "Cristales", help: "Pedacitos de color que van cayendo", ...onOff("shards", s.shards) },
  { label: "Dinero en el menú", help: "El recuadro de arriba a la izquierda", ...onOff("wallet", s.wallet) },
];

const GMAIL = { falta: ["Sin conectar", "Enter abre Google. Los pasos están en CONEXIONES.md"], mal: ["Clave inválida", "El ID tiene que terminar en .apps.googleusercontent.com"], bien: ["Lista", "Entrá a MENSAJES y pulsá G para ver tu bandeja"] };
const ago = (iso: string) => { const d = new Date(iso); return `${d.getDate()}/${d.getMonth() + 1} a las ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };

const linkRows = ({ state, updated, busy }: ReturnType<typeof useMoney>): Row[] => [
  { label: "Gmail", plain: true, value: GMAIL[gmailKey][0], help: GMAIL[gmailKey][1], change: (_, enter) => { if (enter && gmailKey !== "bien") openLink("https://console.cloud.google.com/auth/clients"); } },
  {
    label: "Mercado Pago", plain: true,
    value: busy ? "Consultando…" : { "sin clave": "Sin conectar", listo: "Conectado", preparando: "Preparando", error: "Con problemas" }[state],
    help: busy ? "Leyendo el saldo" : state === "sin clave" ? "Enter abre Mercado Pago. Los pasos están en CONEXIONES.md" : state === "error" ? "Enter vuelve a probar" : (state === "preparando" ? "El reporte tarda unos minutos; se actualiza solo" : `Saldo del ${ago(updated ?? "")}. Enter lo actualiza`),
    change: (_, enter) => { if (!enter) return; if (state === "sin clave" && !busy) openLink("https://www.mercadopago.com.ar/developers/panel/app"); else loadMoney(true); },
  },
];

function Value({ row, on, change }: { row: Row; on: boolean; change: (by: 1 | -1) => void }) {
  const ink = on ? NAVY : AQUA;
  if (typeof row.value === "number") {
    const value = row.value;
    return (
      <div style={{ position: "absolute", left: 620, top: 12, width: 446, height: 52, display: "flex", alignItems: "center", gap: 7 }}>
        {Array.from({ length: 10 }, (_, i) => (
          <div
            key={i} onClick={e => { e.stopPropagation(); row.set?.(value === i + 1 ? i : i + 1); playSfx(SFX.move); }}
            style={{ flex: 1, height: "100%", display: "flex", alignItems: "center", cursor: "pointer" }}
          >
            <div style={{ width: "100%", height: 34, transform: "skewX(-12deg)", background: i < value ? (on ? RED : AQUA) : on ? "rgba(22,29,68,0.18)" : "rgba(18,242,255,0.18)" }} />
          </div>
        ))}
        <Txt size={42} color={ink} align="right" style={{ width: 56, textAlign: "right" }}>{value}</Txt>
      </div>
    );
  }
  const arrow = (by: 1 | -1) => (
    <div onClick={e => { e.stopPropagation(); change(by); }} style={{ padding: "6px 14px", opacity: on ? 1 : 0.35, cursor: "pointer" }}>
      <Piece id="ajustes/1149" w={47} h={58} scale={0.7} color={on ? RED : AQUA} style={{ transform: by < 0 ? "scaleX(-1)" : undefined }} />
    </div>
  );
  return (
    <div style={{ position: "absolute", left: 606, top: 8, width: 460, height: 60, display: "flex", alignItems: "center", justifyContent: row.plain ? "center" : "space-between" }}>
      {!row.plain && arrow(-1)}<Txt size={42} color={ink} align="center">{row.value}</Txt>{!row.plain && arrow(1)}
    </div>
  );
}

// ── CONTROLS ──────────────────────────────────────────────────────────────────

const KEYS: [string, [string, string][]][] = [
  ["En todos lados", [["↑ ↓", "Moverse"], ["Enter", "Entrar o abrir"], ["Esc", "Volver"]]],
  ["Hábitos", [["Enter", "Marcar el de hoy"], ["N / E", "Crear / editar"], ["X", "Estadísticas"], ["Supr ×2", "Borrar"]]],
  ["Mensajes", [["G", "Tus mensajes o Gmail"], ["C / R", "Escribir / responder"]]],
  ["Biblioteca", [["← →", "Progreso"], ["S", "Estado"], ["Q E / X", "Filtrar"], ["N", "Agregar"]]],
  ["Notas", [["N / E", "Crear / editar"], ["/ y T", "Buscar, etiquetas"], ["F", "Fijar"], ["B", "Ocultar la lista"]]],
  ["Calendario", [["Q E", "Cambiar de mes"], ["T", "Hoy"], ["Tab", "Planes del día"]]],
];

const Controls = () => (
  <div style={{ position: "absolute", left: 110, top: 130, display: "flex", gap: 50 }}>
    {[0, 1].map(col => (
      <motion.div key={col} initial={{ x: -1100 }} animate={{ x: 0 }} transition={LIST_IN(col * 3)} style={{ width: 455 }}>
        {KEYS.filter((_, i) => i % 2 === col).map(([title, keys]) => (
          <div key={title} style={{ marginBottom: 16 }}>
            <div style={{ background: "#fff", boxShadow: `5px -6px 0 ${RED}`, borderRadius: 6, padding: "0 18px", margin: "8px 8px 8px 0" }}>
              <Txt size={34} color="#000">{title}</Txt>
            </div>
            {keys.map(([k, what]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", height: 41, paddingLeft: 18 }}>
                <div style={{ width: 126, flexShrink: 0 }}>
                  <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 24, background: AQUA, color: NAVY, borderRadius: 4, padding: "1px 10px" }}>{k}</span>
                </div>
                <Txt size={32} color="#fff">{what}</Txt>
              </div>
            ))}
          </div>
        ))}
      </motion.div>
    ))}
  </div>
);

// ── SCREEN ────────────────────────────────────────────────────────────────────

const INDEX: { page?: Page; name?: boolean; label: string; help: string }[] = [
  { page: "musica",   label: "Música de fondo",          help: "Elegir las canciones que suenan" },
  { page: "sonido",   label: "Ajustes de sonido",        help: "Cambiar el volumen y el orden" },
  { page: "pantalla", label: "Ajustes de visualización", help: "Cambiar lo que se ve" },
  { page: "conexiones", label: "Conexiones",             help: "Gmail y Mercado Pago" },
  { page: "teclas",   label: "Controles",                help: "Ver qué hace cada tecla" },
  { name: true, label: "Tu nombre",              help: "Volver a firmar el contrato" },
  { label: "Restablecer ajustes", help: "Volver a los valores del principio" },
];

const QUESTION: Record<Page, string> = {
  inicio: "¿Qué querés cambiar?", musica: "¿Qué querés escuchar?", sonido: "¿Cómo querés cambiarlo?", pantalla: "¿Cómo querés cambiarlo?", conexiones: "¿Qué querés conectar?", teclas: "Controles",
};

export default function Settings({ start = "inicio", onName }: { start?: Page; onName?: () => void }) {
  const { data: s, status } = settings.use();
  const full = useFull(), money = useMoney();
  const [page, setPage]   = useState<Page>(start);
  const [home, setHome]   = useState(0);      // chosen row of the index…
  const [line, setLine]   = useState(0);      // …and of the page that is open
  const [sheet, setSheet] = useState(false);

  const rows = page === "sonido" ? soundRows(s) : page === "pantalla" ? screenRows(s, full) : page === "conexiones" ? linkRows(money) : null;

  const open = (i: number) => {
    setHome(i);
    if (INDEX[i].name) { onName?.(); return; }
    playSfx(SFX.select);
    const to = INDEX[i].page;
    if (to) { setPage(to); setLine(0); if (to === "conexiones") loadMoney(); } else setSheet(true);
  };
  const back = () => { playSfx(SFX.close); setPage("inicio"); };
  const pickHome = (i: number) => { if (i !== home) { setHome(i); playSfx(SFX.move); } };
  const pickLine = (i: number) => { if (i !== line) { setLine(i); playSfx(SFX.move); } };
  // The sound comes after the change, so the new volume is heard
  const change = (row: Row, by: 1 | -1, around = false) => { row.change(by, around); playSfx(SFX.move); };
  const reset = () => {
    settings.update(v => ({ ...DEFAULTS, names: v.names }));
    setSheet(false);
    playSfx(SFX.select);
  };

  // Inside a page Esc goes back to the index, before the menu hears it
  const onEscape = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== "Escape" || page === start || sheet) return;
    e.stopPropagation();
    back();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onEscape(e);
    window.addEventListener("keydown", listener, true);
    return () => window.removeEventListener("keydown", listener, true);
  }, []);

  useKeys((key, e) => {
    if (sheet) return;
    const step = key === "arrowdown" ? 1 : key === "arrowup" ? -1 : 0;
    if (page === "inicio") {
      if (step) pickHome((home + step + INDEX.length) % INDEX.length);
      if ((key === "enter" || key === "arrowright") && !e.repeat) open(home);
    } else if (rows) {
      if (step) pickLine((line + step + rows.length) % rows.length);
      if (key === "arrowleft")  change(rows[line], -1);
      if (key === "arrowright") change(rows[line], 1);
      if (key === "enter" && !e.repeat) change(rows[line], 1, true);
    }
  });

  const help = page === "inicio" ? INDEX[home].help : rows ? rows[line].help : page === "musica" ? "Las canciones de la lista van sonando solas" : "Qué hace cada tecla";

  return (
    <Camp water="ajustes" colors={["#1557ee", "#081a86", "#02031f"]} hero={page === "musica" ? MUSIC_SCENE : SCENE}>
      <motion.div key={page === "musica" ? "right" : "left"} initial={{ y: -140 }} animate={{ y: 0 }} transition={frames(8, 6)} style={{ position: "absolute", left: page === "musica" ? 110 + LIST_X : 110, top: 56, display: "flex", alignItems: "center", gap: 6 }}>
        <Piece id="comun/0193" w={124} h={32} color={AQUA} />
        <Txt size={40} color={AQUA}>{help}</Txt>
      </motion.div>

      <AnimatePresence mode="wait">
        <motion.div key={page} exit={{ x: page === "musica" ? 1300 : -1300 }} transition={frames(5)} style={{ position: "absolute", inset: 0 }}>
          {page === "inicio" && (
            <>
              <Cursor x={-20} y={ROW_Y(home) - 37} w={709} h={76} red={RED} dx={5} dy={-8} />
              {INDEX.map((r, i) => (
                <motion.div
                  key={r.label} initial={{ x: -700 }} animate={{ x: 0 }} transition={LIST_IN(i)}
                  onMouseMove={e => { if (e.movementX || e.movementY) pickHome(i); }} onClick={() => open(i)}
                  style={{ position: "absolute", left: 0, top: ROW_Y(i) - 38, width: 690, height: 76, cursor: "pointer" }}
                >
                  <Txt size={44} color={i === home ? "#000" : AQUA} align="right" style={{ position: "absolute", right: 120, top: 12 }}>{r.label}</Txt>
                </motion.div>
              ))}
            </>
          )}
          {rows && (
            <>
              <Cursor x={60} y={ROW_Y(line) - 37} w={1030} h={76} red={RED} dx={5} dy={-8} />
              {rows.map((r, i) => (
                <motion.div
                  key={r.label} initial={{ x: -1100 }} animate={{ x: 0 }} transition={LIST_IN(i)}
                  onMouseMove={e => { if (e.movementX || e.movementY) pickLine(i); }} onClick={() => { setLine(i); change(r, 1, true); }}
                  style={{ position: "absolute", left: 0, top: ROW_Y(i) - 38, width: 1090, height: 76, cursor: "pointer" }}
                >
                  <Txt size={44} color={i === line ? "#000" : AQUA} style={{ position: "absolute", left: 110, top: 12 }}>{r.label}</Txt>
                  <Value row={r} on={i === line} change={by => change(r, by)} />
                </motion.div>
              ))}
            </>
          )}
          {page === "conexiones" && line === 1 && money.error && !money.busy && <div style={{ position: "absolute", left: 110, top: ROW_Y(2) }}><Par size={36} color="#fff" width={940}>{money.error}</Par></div>}
          {page === "musica" && <Playlist onSheet={setSheet} />}
          {page === "teclas" && <Controls />}
        </motion.div>
      </AnimatePresence>

      <Guide
        text={QUESTION[page]}
        keys={page === "inicio" ? [["↵", "Confirmar", () => open(home)], ["ESC", "Atrás"]]
          : page === "musica" ? [["↵", "Escuchar o pausar"], ["ESC", "Atrás", back]]
          : page === "teclas" ? [["ESC", "Atrás", start === "teclas" ? undefined : back]]
          : page === "conexiones" ? [["↵", line === 0 || money.state === "sin clave" ? "Abrir" : "Actualizar"], ["ESC", "Atrás", back]]
          : [["← →", "Cambiar"], ["ESC", "Atrás", back]]}
      />
      <Unsaved status={status} />

      <AnimatePresence>
        {sheet && page === "inicio" && (
          <Sheet title="¿RESTABLECER LOS AJUSTES?" saveLabel="Restablecer" onSave={reset} onCancel={() => { setSheet(false); playSfx(SFX.close); }}>
            <Par size={36} color="#fff" width={760}>{"El volumen, la lista y la pantalla vuelven a como estaban al principio.\n\nTus canciones y sus nombres quedan, y tu nombre también."}</Par>
          </Sheet>
        )}
      </AnimatePresence>
    </Camp>
  );
}
