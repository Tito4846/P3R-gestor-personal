"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Habits from "./Habits";
import Library from "./Library";
import Notes from "./Notes";
import Projects from "./Projects";
import Transition, { type Variant } from "./Transition";
import MainMenu, { type MenuItem } from "./MainMenu";
import MenuBackdrop, { loadSplash } from "./MenuBackdrop";
import { loadHero } from "./heroEngine";
import { habits, library, notes, profile, projects, settings } from "./almacen";
import { loadMoney } from "./dinero";
import { loadTracks, startMusic } from "./musica";
import { SFX, playSfx } from "./shared";
import type { Profile } from "@/data/registro";
import { loadWater } from "./p3r";
import { loadVelvet } from "./Velvet";
import Contract from "./Contract";
import { loadContract } from "./contractEngine";
import Mail from "./Mail";
import Calendar from "./Calendar";
import Settings, { loadSettingsWord } from "./Settings";
import System from "./System";

// width: how wide the label is in the menu font, in em (sizes the cursor)
// slot: which of the game's entries gives it its place
const menuItems: MenuItem[] = [
  { label: "HÁBITOS",    screen: "habits",   width: 3.8, slot: "skill",    help: "Cumplir la rutina de hoy" },
  { label: "MENSAJES",   screen: "mail",     width: 4.9, slot: "item",     help: "Leer los mensajes" },
  { label: "PROYECTOS",  screen: "sideproj", width: 5.2, slot: "persona",  help: "Avanzar con mis proyectos" },
  { label: "NOTAS",      screen: "notes",    width: 3.0, slot: "status",   help: "Consultar mis notas" },
  { label: "BIBLIOTECA", screen: "library",  width: 5.0, slot: "commu",    help: "Retomar algo pendiente" },
  { label: "CALENDARIO", screen: "calendar", width: 5.6, slot: "calendar", help: "Ver el calendario" },
  { label: "SISTEMA",    screen: "system",   width: 4.1, slot: "system",   help: "Abrir los ajustes y tus datos" },
];

const VARIANTS: Record<string, Variant> = { mail: "mail", calendar: "disc", system: "system", library: "velvet" };
// Where Esc goes from each screen; the others go back to the menu
const PARENTS: Record<string, string> = { settings: "system", controls: "system", contract: "settings" };
const WATERS = ["comun", "habilidad", "sistema", "ajustes", "vinculo", "mision", "calendario"].map(s => `/p3r/pantallas/${s}/agua.bin`);

const loadImages = () =>
  ["/p3r/sistema/sistema.svg", ...[1030, 1031, 1033, 1034, 1036].map(n => `/p3r/pantallas/sistema/${n}.png`)].forEach(src => { new Image().src = src; });

const nextFrame = () => new Promise(done => requestAnimationFrame(done));

export default function Menu() {

  const [showMenu, setShowMenu]           = useState(false);
  const [active, setActive]               = useState(0);
  const [animKey, setAnimKey]             = useState(0);
  const [opened, setOpened]               = useState<string | null>(null);   // null: the page has just been loaded
  const [change, setChange]               = useState<{ to: string; variant: Variant } | null>(null);   // where it is going

  // The first time there is no name yet, and the contract comes before the menu
  const { data: person, status } = profile.use();
  const currentScreen = opened ?? (status === "cargando" ? "" : status === "listo" && !person.name ? "contract" : "menu");
  const first = opened === null;

  const main = useRef<HTMLElement>(null);

  const activate = (idx: number) => {
    setActive(idx);
    setAnimKey(k => k + 1);
  };

  /* ---------------- MENU ---------------- */

  // Everything the screens need, so that none of them opens with a wait
  useEffect(() => { profile.load(); loadHero().catch(() => {}); loadSplash(); loadWater(WATERS); habits.load(); library.load(); notes.load(); projects.load(); settings.load(); loadMoney(); loadTracks(); loadSettingsWord(); loadImages(); loadVelvet(); }, []);

  useEffect(() => {
    if (currentScreen === "menu") startMusic();
    if (currentScreen === "contract") loadContract().catch(() => {});
  }, [currentScreen]);

  // The words come in when the splash is fading out
  const openTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const menuOpened = () => {
    clearTimeout(openTimer.current);
    openTimer.current = setTimeout(() => setShowMenu(true), 450);
  };

  const sign = (signed: Profile) => {
    setOpened("contract");               // it stays until the menu covers it, although the name is already there
    profile.update(() => signed);
    transitionTo(first ? "menu" : "settings");
  };

  /* ---------------- TRANSITION ---------------- */

  const transitionTo = (screen: string) => {
    if (change) return;
    const back = screen === "menu" || PARENTS[currentScreen] === screen;
    playSfx(back ? SFX.close : SFX.select);
    clearTimeout(openTimer.current);
    setChange({ to: screen, variant: back ? "back" : VARIANTS[screen] ?? "open" });
  };

  // With everything covered: puts the new screen and waits until it has something to show
  const swap = async () => {
    if (!change) return;
    setShowMenu(false);
    setOpened(change.to);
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
      if (e.key === "Escape" && currentScreen !== "menu" && !first) {
        transitionTo(PARENTS[currentScreen] ?? "menu");
        return;
      }

      if (currentScreen === "menu" && showMenu) {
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
    const onKeyDown = (e: KeyboardEvent) => handleKeyDown(e);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <main ref={main} className="relative w-screen h-screen overflow-hidden" style={{ background: "#060a16" }}>

      {currentScreen === "menu" && <MenuBackdrop onOpen={menuOpened} />}

      {/* ── MENU ── */}
      {showMenu && currentScreen === "menu" && (
        <MainMenu
          items={menuItems}
          active={active}
          animKey={animKey}
          onHover={(i) => { if (i !== active) { activate(i); playSfx(SFX.move); } }}
          onPick={(i) => { if (i !== active) activate(i); transitionTo(menuItems[i].screen); }}
        />
      )}

      {/* SCREENS */}
      {currentScreen === "contract"  && <Contract profile={person} onSign={sign} onCancel={first ? undefined : () => transitionTo("settings")} />}
      {currentScreen === "habits"    && <Habits />}
      {currentScreen === "library"   && <Library />}
      {currentScreen === "notes"     && <Notes />}
      {currentScreen === "sideproj"  && <Projects />}
      {currentScreen === "mail"      && <Mail />}
      {currentScreen === "calendar"  && <Calendar />}
      {currentScreen === "system"    && <System onOpen={page => transitionTo(page === "teclas" ? "controls" : "settings")} />}
      {currentScreen === "settings"  && <Settings onName={() => transitionTo("contract")} />}
      {currentScreen === "controls"  && <Settings start="teclas" />}

      {/* TRANSITION */}
      {change && <Transition key={change.to} variant={change.variant} onCovered={swap} onEnd={() => setChange(null)} />}

    </main>
  );
}