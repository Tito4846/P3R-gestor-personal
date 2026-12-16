"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Habits from "./Habits";
import Library from "./Library";
import Notes from "./Notes";
import Projects from "./Projects";
import Transition, { type Variant } from "./Transition";
import MainMenu, { type MenuItem } from "./MainMenu";
import MenuBackdrop, { loadSplash } from "./MenuBackdrop";
import { loadHero } from "./heroEngine";
import { habits, library, notes, settings } from "./almacen";
import { loadTracks, startMusic, stopMusic } from "./musica";
import { SFX, playSfx } from "./shared";
import { loadWater } from "./p3r";
import { loadVelvet } from "./Velvet";
import Mail from "./Mail";
import Calendar from "./Calendar";
import Settings, { loadSettingsWord } from "./Settings";
import System from "./System";

// width: how wide the label is in the menu font, in em (sizes the cursor)
// slot: which of the game's entries gives it its place
const menuItems: MenuItem[] = [
  { label: "HÁBITOS",    screen: "habits",   width: 3.8, slot: "skill",    help: "Cumplir la rutina de hoy" },
  { label: "MENSAJES",   screen: "mail",     width: 4.9, slot: "item",     help: "Leer los mensajes" },
  { label: "PROYECTOS",  screen: "sideproj", width: 5.2, slot: "persona",  help: "Ver mis proyectos" },
  { label: "NOTAS",      screen: "notes",    width: 3.0, slot: "status",   help: "Consultar mis notas" },
  { label: "BIBLIOTECA", screen: "library",  width: 5.0, slot: "commu",    help: "Retomar algo pendiente" },
  { label: "CALENDARIO", screen: "calendar", width: 5.6, slot: "calendar", help: "Ver el calendario" },
  { label: "SISTEMA",    screen: "system",   width: 4.1, slot: "system",   help: "Abrir los ajustes y tus datos" },
];

const VARIANTS: Record<string, Variant> = { start: "close", mail: "mail", calendar: "disc", system: "system", library: "velvet" };
// Where Esc goes from each screen; the others go back to the menu
const PARENTS: Record<string, string> = { settings: "system", controls: "system" };
const WATERS = ["comun", "habilidad", "sistema", "ajustes", "vinculo", "mision", "calendario"].map(s => `/p3r/pantallas/${s}/agua.bin`);

const loadImages = () =>
  ["/p3r/sistema/sistema.svg", ...[1030, 1031, 1033, 1034, 1036].map(n => `/p3r/pantallas/sistema/${n}.png`)].forEach(src => { new Image().src = src; });

const nextFrame = () => new Promise(done => requestAnimationFrame(done));

export default function Menu() {

  const [started, setStarted]             = useState(false);
  const [showMenu, setShowMenu]           = useState(false);
  const [active, setActive]               = useState(0);
  const [animKey, setAnimKey]             = useState(0);
  const [currentScreen, setCurrentScreen] = useState("menu");
  const [change, setChange]               = useState<{ to: string; variant: Variant } | null>(null);   // where it is going

  const main = useRef<HTMLElement>(null);

  const activate = (idx: number) => {
    setActive(idx);
    setAnimKey(k => k + 1);
  };

  /* ---------------- START ---------------- */

  const handleStart = () => {
    setStarted(true);
    startMusic();
  };

  /* ---------------- MENU ---------------- */

  // While START is on screen, so the menu opens without waiting
  useEffect(() => { loadHero().catch(() => {}); loadSplash(); loadWater(WATERS); habits.load(); library.load(); notes.load(); settings.load(); loadTracks(); loadSettingsWord(); loadImages(); loadVelvet(); }, []);

  // The words come in when the splash is fading out
  const openTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const menuOpened = () => {
    clearTimeout(openTimer.current);
    openTimer.current = setTimeout(() => setShowMenu(true), 450);
  };

  const closeMenu = () => {
    stopMusic();
    setCurrentScreen("menu");
    setShowMenu(false);
    setStarted(false);
  };

  /* ---------------- TRANSITION ---------------- */

  const transitionTo = (screen: string) => {
    if (change) return;
    const back = screen === "menu" || screen === "start" || PARENTS[currentScreen] === screen;
    playSfx(back ? SFX.close : SFX.select);
    clearTimeout(openTimer.current);
    setChange({ to: screen, variant: back && screen !== "start" ? "back" : VARIANTS[screen] ?? "open" });
  };

  // With everything covered: puts the new screen and waits until it has something to show
  const swap = async () => {
    if (!change) return;
    if (change.to === "start") closeMenu();
    else {
      setShowMenu(false);
      setCurrentScreen(change.to);
    }
    for (let i = 0; i < 3; i++) await nextFrame();
    const video = main.current?.querySelector("video");
    if (video && video.readyState < 2) {
      await new Promise(done => { video.addEventListener("loadeddata", done, { once: true }); setTimeout(done, 600); });
    }
  };

  /* ---------------- KEYBOARD ---------------- */

  // useEffectEvent always sees the latest state, so the listener never goes stale
  const handleKeyDown = useEffectEvent((e: KeyboardEvent) => {
      if (change) return;
      if (e.key === "Escape" && currentScreen !== "menu") {
        transitionTo(PARENTS[currentScreen] ?? "menu");
        return;
      }

      if (currentScreen === "menu" && showMenu) {
        if (e.key === "Escape") transitionTo("start");
        if (e.key === "ArrowDown") {
          playSfx(SFX.move);
          activate((active + 1) % menuItems.length);
        }
        if (e.key === "ArrowUp") {
          playSfx(SFX.move);
          activate((active + menuItems.length - 1) % menuItems.length);
        }
        if (e.key === "Enter") {
          transitionTo(menuItems[active].screen);
        }
      }
  });

  useEffect(() => {
    if (!started) return;
    const onKeyDown = (e: KeyboardEvent) => handleKeyDown(e);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [started]);

  return (
    <main ref={main} className="relative w-screen h-screen overflow-hidden">

      {/* ── SPLASH ── */}
      <AnimatePresence>
        {!started && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleStart}
            className="absolute inset-0 z-[9999] flex flex-col items-center justify-center cursor-pointer select-none"
            style={{ background: "#000" }}
          >
            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              style={{ fontFamily: "Persona", fontSize: "clamp(1.2rem, 3vw, 2rem)", color: "#67e8f9", letterSpacing: "0.2em" }}
            >
              PRESIONÁ START
            </motion.div>
            <div style={{ marginTop: 16, fontFamily: "sans-serif", fontSize: 12, color: "rgba(255,255,255,0.2)", letterSpacing: "0.1em" }}>
              HACÉ CLIC O TOCÁ EN CUALQUIER LUGAR
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {started && (
        <>

          {currentScreen === "menu" && <MenuBackdrop onOpen={menuOpened} />}

          {/* ── MENU ── */}
          {showMenu && currentScreen === "menu" && (
            <MainMenu
              items={menuItems}
              active={active}
              animKey={animKey}
              onHover={(i) => { if (i !== active) { activate(i); playSfx(SFX.move); } }}
              onPick={(i) => { if (i !== active) activate(i); transitionTo(menuItems[i].screen); }}
              onClose={() => transitionTo("start")}
            />
          )}

          {/* SCREENS */}
          {currentScreen === "habits"    && <Habits />}
          {currentScreen === "library"   && <Library />}
          {currentScreen === "notes"     && <Notes />}
          {currentScreen === "sideproj"  && <Projects />}
          {currentScreen === "mail"      && <Mail />}
          {currentScreen === "calendar"  && <Calendar />}
          {currentScreen === "system"    && <System onOpen={page => transitionTo(page === "teclas" ? "controls" : "settings")} onTitle={() => transitionTo("start")} />}
          {currentScreen === "settings"  && <Settings />}
          {currentScreen === "controls"  && <Settings start="teclas" />}

        </>
      )}

      {/* TRANSITION */}
      {change && <Transition key={change.to} variant={change.variant} onCovered={swap} onEnd={() => setChange(null)} />}

    </main>
  );
}