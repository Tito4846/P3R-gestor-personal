"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { loadHero, paintBoard, type HeroScene } from "./heroEngine";

/**
 * The 3D protagonist plus the screen's board. Pass a constant `scene`: each change of
 * object plays its animations again. Covers the whole window; goes under the texts.
 */
export default function Hero({ scene, onReady }: { scene: HeroScene; onReady?: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLCanvasElement>(null);

  const ready = useEffectEvent(() => onReady?.());   // on screen, or there is no 3D

  // Until the model is ready (or if 3D is not available) the board is drawn flat
  useEffect(() => {
    let alive = true, shown = false;
    const draw = () => { if (!shown && flat.current) paintBoard(flat.current, scene.board); };
    draw();
    document.fonts.ready.then(() => alive && draw());
    window.addEventListener("resize", draw);

    const target = host.current!;
    Promise.all([loadHero(), ...["Montserrat", "Inter Tight"].map(f => document.fonts.load(`italic 900 100px "${f}"`))])
      .then(([engine]) => {
        if (!alive) return;
        shown = true;
        if (flat.current) flat.current.style.display = "none";
        engine.show(target, scene);
        ready();
      })
      .catch(() => { if (alive) ready(); });   // the screen works without him

    return () => { alive = false; window.removeEventListener("resize", draw); };
  }, [scene]);

  useEffect(() => {
    const target = host.current!;
    return () => { loadHero().then(engine => engine.hide(target)).catch(() => {}); };
  }, []);

  return (
    <div ref={host} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <canvas ref={flat} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
    </div>
  );
}
