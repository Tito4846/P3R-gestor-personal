"use client";

// The change between screens: something covers the old one, the new one is put behind, and
// only when it is ready the cover goes on its way. It all runs on the compositor (Web
// Animations on `transform`), so it stays smooth while the new screen is being built.

import { useEffect, useEffectEvent, useRef } from "react";
import { settings } from "./almacen";
import { F } from "./p3r";
import VelvetEntry from "./VelvetEntry";

export type Variant = "open" | "mail" | "back" | "close" | "disc" | "system" | "velvet";

// Bands from the first to arrive to the one that ends up covering everything
const BANDS: Record<Exclude<Variant, "disc" | "velvet">, string[]> = {
  open:  ["#7ff6ff", "#1a6aff", "#0a1a7a"],
  mail:  ["#00184c", "#00dff7", "#ffffff"],
  back:  ["#0a1a7a", "#33d8ff", "#ffffff"],   // ends in white: the menu's splash starts from it
  system: ["#0a1a7a", "#33d8ff", "#ffffff"], // in white too: the blue disc of SISTEMA opens on it
  close: ["#1a6aff", "#0a1a7a", "#000000"],   // ends in black: START is already behind
};

const IN = 260, OUT = 320, STAGGER = 45;      // ms
const DISC = 6 * F * 1000;                    // the calendar's white disc, with the game's timing

interface Props {
  onCovered: () => Promise<void>;   // puts the new screen; resolves when it can be seen
  onEnd: () => void;
}

export default function Transition({ variant, ...rest }: Props & { variant: Variant }) {
  return variant === "velvet" ? <VelvetEntry {...rest} /> : <Bands variant={variant} {...rest} />;
}

function Bands({ variant, onCovered, onEnd }: Props & { variant: Exclude<Variant, "velvet"> }) {
  const box = useRef<HTMLDivElement>(null);
  const covered = useEffectEvent(onCovered);
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    let alive = true;
    const parts = [...box.current!.children] as HTMLElement[];
    const from = variant === "back" || variant === "close" ? 1 : -1;   // going back comes from the right
    const at = (side: number) => `translateX(${side * 102}%) skewX(-14deg)`;
    const animations: Animation[] = [];
    const speed = settings.get().fast ? 2 : 1;
    const move = (el: HTMLElement, a: string, b: string, options: KeyframeAnimationOptions) => {
      const animation = el.animate({ transform: [a, b] }, { fill: "both", ...options });
      animation.playbackRate = speed;
      animations.push(animation);
      return animation.finished;
    };

    const run = async () => {
      if (variant === "disc") {
        await move(parts[0], "translate(-50%, -50%) scale(0)", "translate(-50%, -50%) scale(1)", { duration: DISC, easing: "cubic-bezier(0.5, 1, 0.89, 1)" });
      } else {
        await Promise.all(parts.map((el, i) =>
          move(el, at(from), at(0), { duration: IN, delay: i * STAGGER, easing: "cubic-bezier(0.45, 0, 0.25, 1)" })));
      }
      if (!alive) return;
      await covered();
      if (!alive) return;
      // The others leave from the top one down, and keep the direction they came with
      if (variant === "open" || variant === "mail") {
        await Promise.all(parts.map((el, i) =>
          move(el, at(0), at(-from), { duration: OUT, delay: (parts.length - 1 - i) * STAGGER, easing: "cubic-bezier(0.5, 0, 0.3, 1)" })));
      }
      if (alive) end();
    };
    run().catch(() => {});   // cancelled

    return () => { alive = false; animations.forEach(a => a.cancel()); };
  }, [variant]);

  return (
    <div ref={box} className="absolute inset-0 z-[999] overflow-hidden">
      {variant === "disc"
        ? <div style={{ position: "absolute", left: "23vw", top: "28vh", width: "220vmax", height: "220vmax", borderRadius: "50%", background: "#fff", transform: "translate(-50%, -50%) scale(0)", willChange: "transform" }} />
        : BANDS[variant].map(color => (
            <div key={color} style={{ position: "absolute", top: 0, bottom: 0, left: "-15vh", right: "-15vh", background: color, transform: "translateX(-300%)", willChange: "transform" }} />
          ))}
    </div>
  );
}
