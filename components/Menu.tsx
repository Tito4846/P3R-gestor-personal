"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import About from "./About";
import Resume from "./Resume";
import Github from "./Github";
import Socials from "./Socials";
import Projects from "./Projects";
import Transition, { type Variant } from "./Transition";
import MainMenu, { type MenuItem } from "./MainMenu";
import MenuBackdrop, { loadSplash } from "./MenuBackdrop";
import { loadHero } from "./heroEngine";
import { loadWater } from "./p3r";
import Mail from "./Mail";
import Calendar from "./Calendar";

const TRACKS = [
  "/audio/reloadost-1.mp3",
  "/audio/reloadost-2.mp3",
  "/audio/reloadost-3.mp3",
  "/audio/reloadost-4.mp3",
];
// width: how wide the label is in the menu font, in em (sizes the cursor)
// slot: which of the game's entries gives it its place
const menuItems: MenuItem[] = [
  { label: "SOBRE MÍ",   screen: "about",    width: 4.1, slot: "skill",    help: "Conocer quién soy" },
  { label: "GITHUB",     screen: "github",   width: 3.4, slot: "item",     help: "Ver mi GitHub" },
  { label: "CURRÍCULUM", screen: "resume",   width: 5.8, slot: "persona",  help: "Ver mi currículum" },
  { label: "REDES",      screen: "socials",  width: 2.9, slot: "status",   help: "Ver mis redes" },
  { label: "PROYECTOS",  screen: "sideproj", width: 5.2, slot: "commu",    help: "Ver mis proyectos" },
  { label: "CALENDARIO", screen: "calendar", width: 5.6, slot: "calendar", help: "Ver el calendario" },
  { label: "MENSAJES",   screen: "mail",     width: 4.9, slot: "system",   help: "Leer los mensajes" },
];

const VARIANTS: Record<string, Variant> = { menu: "back", start: "close", mail: "mail", calendar: "disc" };
const WATERS = ["comun", "habilidad", "ajustes", "vinculo", "mision", "calendario"].map(s => `/p3r/pantallas/${s}/agua.bin`);

const nextFrame = () => new Promise(done => requestAnimationFrame(done));

export default function Menu() {

  const [started, setStarted]             = useState(false);
  const [showMenu, setShowMenu]           = useState(false);
  const [active, setActive]               = useState(0);
  const [animKey, setAnimKey]             = useState(0);
  const [currentScreen, setCurrentScreen] = useState("menu");
  const [change, setChange]               = useState<string | null>(null);   // where it is going

  const main = useRef<HTMLElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const activate = (idx: number) => {
    setActive(idx);
    setAnimKey(k => k + 1);
  };

  /* ---------------- START ---------------- */

  const handleStart = async () => {
    setStarted(true);
    if (audioRef.current) {
      // Pick a random track on start (client-only, avoids hydration mismatch)
      audioRef.current.src = TRACKS[Math.floor(Math.random() * TRACKS.length)];
      audioRef.current.volume = 0.05;
      try { await audioRef.current.play(); } catch {}
    }
  };

  /* ---------------- MENU ---------------- */

  // While START is on screen, so the menu opens without waiting
  useEffect(() => { loadHero().catch(() => {}); loadSplash(); loadWater(WATERS); }, []);

  // The words come in when the splash is fading out
  const openTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const menuOpened = () => {
    clearTimeout(openTimer.current);
    openTimer.current = setTimeout(() => setShowMenu(true), 450);
  };

  const closeMenu = () => {
    audioRef.current?.pause();
    setShowMenu(false);
    setStarted(false);
  };

  /* ---------------- SFX ---------------- */

  const playNavigationSfx = () => {
    const sfx = new Audio("/sfx/deck_ui_navigation.wav");
    sfx.volume = 0.85;
    sfx.play().catch(() => {});
  };

  const playSelectSfx = () => {
    const sfx = new Audio("/sfx/selectSfx.wav");
    sfx.volume = 0.85;
    sfx.play().catch(() => {});
  };

  const playCloseSfx = () => {
    const sfx = new Audio("/sfx/closeSfx.wav");
    sfx.volume = 0.85;
    sfx.play().catch(() => {});
  };

  /* ---------------- TRANSITION ---------------- */

  const transitionTo = (screen: string) => {
    if (change) return;
    if (screen === "menu" || screen === "start") playCloseSfx(); else playSelectSfx();
    clearTimeout(openTimer.current);
    setChange(screen);
  };

  // With everything covered: puts the new screen and waits until it has something to show
  const swap = async () => {
    if (!change) return;
    if (change === "start") closeMenu();
    else {
      setShowMenu(false);
      setCurrentScreen(change);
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
        transitionTo("menu");
        return;
      }

      if (currentScreen === "menu" && showMenu) {
        if (e.key === "Escape") transitionTo("start");
        if (e.key === "ArrowDown") {
          playNavigationSfx();
          activate((active + 1) % menuItems.length);
        }
        if (e.key === "ArrowUp") {
          playNavigationSfx();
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

      <audio ref={audioRef} loop preload="none" />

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
              onHover={(i) => { if (i !== active) { activate(i); playNavigationSfx(); } }}
              onPick={(i) => { if (i !== active) activate(i); transitionTo(menuItems[i].screen); }}
              onClose={() => transitionTo("start")}
            />
          )}

          {/* SCREENS */}
          {currentScreen === "about"   && <About />}
          {currentScreen === "resume"  && <Resume />}
          {currentScreen === "github"  && <Github />}
          {currentScreen === "socials"   && <Socials />}
          {currentScreen === "sideproj"  && <Projects />}
          {currentScreen === "mail"      && <Mail />}
          {currentScreen === "calendar"  && <Calendar />}

        </>
      )}

      {/* TRANSITION */}
      {change && <Transition key={change} variant={VARIANTS[change] ?? "open"} onCovered={swap} onEnd={() => setChange(null)} />}

    </main>
  );
}