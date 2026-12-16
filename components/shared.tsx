"use client";

// Pieces shared by the P3R-style screens (Mensajes, Calendario).

import { useSyncExternalStore } from "react";
import { settings } from "./almacen";

export const BLUE = "#1f3df0";
export const FONT = "'Barlow Semi Condensed', sans-serif";
export const GEO  = "Montserrat, sans-serif"; // heavy geometric italics (calendar numerals)
export const MENU_FONT = "'Inter Tight', Montserrat, sans-serif"; // main menu: close to the game's heavy Helvetica

// Videos that can play behind a screen, one picked at random per visit
export const BACKGROUNDS = [
  "/videos/status.mp4",
  "/videos/skills.mp4",
  "/videos/equip.mp4",
  "/videos/menu.mp4",
];

export const randomBackground = () => BACKGROUNDS[Math.floor(Math.random() * BACKGROUNDS.length)];

// Screens are drawn on a 1920×1080 canvas and scaled to fit the window
const subscribeResize = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};
const getScale = () => Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
export const useStageScale = () => useSyncExternalStore(subscribeResize, getScale, () => 1);

export const playSfx = (src: string, volume = 0.85) => {
  const level = settings.get().sfx;
  if (!level) return;
  const sfx = new Audio(src);
  sfx.volume = Math.min(1, (volume * level) / 8);
  sfx.play().catch(() => {});
};

export const SFX = {
  move:   "/sfx/deck_ui_navigation.wav",
  select: "/sfx/selectSfx.wav",
  close:  "/sfx/closeSfx.wav",
};

// 0 = new moon, 0.5 = full moon
export const moonPhase = (d: Date) => {
  const SYNODIC = 29.530588853;
  const days = (d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000;
  return (((days % SYNODIC) + SYNODIC) % SYNODIC) / SYNODIC;
};

/** Game-style key prompt: a round key cap followed by an italic outlined label. */
export function KeyHint({ k, label, onClick, dark = false }: {
  k: string;
  label: string;
  onClick?: () => void;
  dark?: boolean; // dark label (for light backgrounds)
}) {
  return (
    <div
      onClick={onClick}
      style={{ display: "flex", alignItems: "center", gap: 6, cursor: onClick ? "pointer" : "default", pointerEvents: "all" }}
    >
      <span style={{
        minWidth: 46, height: 46, padding: "0 10px", borderRadius: 23,
        background: "#fff", color: "#1a1a1a", border: "3px solid #1a1a1a",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: FONT, fontWeight: 800, fontSize: k.length > 1 ? 20 : 28,
      }}>{k}</span>
      <span style={{
        fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 40,
        color: dark ? "#10135a" : "#fff",
        WebkitTextStroke: dark ? "1.5px #fff" : "1.5px #1a1a1a", paintOrder: "stroke fill", letterSpacing: -0.5,
      }}>{label}</span>
    </div>
  );
}
