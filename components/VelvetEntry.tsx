"use client";

// The way into the Velvet Room (the game's UI/Wipe/VelvetRoom): blue doors fly past on both
// sides while the world leans over, the big door comes up in the middle and opens. The pieces,
// the times (30 FPS) and the speed curves are the game's. Any key or click hurries it.

import { useEffect, useEffectEvent, useRef } from "react";
import { settings } from "./almacen";

const file = (name: string) => `/p3r/velvet/${name}.webp`;
const FOG = `url(${file("niebla")}) center / 100% 100% no-repeat`;
const SOFT = "radial-gradient(closest-side, #000 35%, transparent)";
export const ENTRY_IMAGES = ["reja", "puerta", "niebla", "luz", "vineta"];

// ── THE GAME'S NUMBERS (UIP_Wipe_Velvet and its curves) ───────────────────────

const ms = (frames: number) => (frames / 30) * 1000;
const EVERY = ms(11), SIDE_TIME = ms(43), CENTER_WAIT = ms(21), CENTER_TIME = ms(35), LEAN = -12;

/** One of its curves ([second, value, slope] per key) as a CSS easing. */
const curve = (keys: [number, number, number][]) => {
  const total = keys[keys.length - 1][0];
  const at = (t: number) => {
    const i = Math.min(keys.length - 2, Math.max(0, keys.findLastIndex(k => k[0] <= t)));
    const [t0, v0, m0] = keys[i], [t1, v1, m1] = keys[i + 1], d = t1 - t0, s = Math.max(0, (t - t0) / d);
    return (2 * s ** 3 - 3 * s ** 2 + 1) * v0 + (s ** 3 - 2 * s ** 2 + s) * d * m0 + (3 * s ** 2 - 2 * s ** 3) * v1 + (s ** 3 - s ** 2) * d * m1;
  };
  return `linear(${Array.from({ length: 31 }, (_, i) => at((i / 30) * total).toFixed(4)).join(", ")})`;
};
const CENTER_SPEED = curve([[0, 0, 0.072], [0.7333, 0.1, 0.414], [1, 1, 2.662]]);
const OPEN         = curve([[0, 0, 0.083], [0.3, 0.025, 0.081], [1.3333, 1, 1.2]]);
const OPEN_TIME    = 1333;

const PAIRS = 7, HEAD_START = ms(34);         // the first doors are already on their way
const H = 92, W = (H * 704) / 896;            // of a side door, in vh
const ASIDE = 78, EYE = 90;                   // from the middle, and from the eye to the screen, in vh
// They come closer by the same proportion each moment, so there are always some near and some far
const WAY = Array.from({ length: 41 }, (_, i) => {
  const size = 0.055 * 70 ** ((i / 40) ** 1.15);
  return { transform: `translateZ(${(EYE * (1 - 1 / size)).toFixed(2)}vh)` };
});

export default function VelvetEntry({ onCovered, onEnd }: { onCovered: () => Promise<void>; onEnd: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const covered = useEffectEvent(onCovered);
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    let alive = true, speed = settings.get().fast ? 2 : 1;
    const all = (name: string) => [...box.current!.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
    const animations: Animation[] = [];
    const move = (el: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      const animation = el.animate(frames, { fill: "both", ...options });
      animation.playbackRate = speed;
      animations.push(animation);
      return animation.finished;
    };
    const hurry = (e: Event) => { if ((e as KeyboardEvent).repeat) return; speed = 5; animations.forEach(a => { a.playbackRate = speed; }); };
    addEventListener("keydown", hurry);
    addEventListener("pointerdown", hurry);

    const run = async () => {
      const [corridor] = all("corridor"), [gate] = all("gate"), [glow] = all("glow");
      const arrive = CENTER_WAIT + CENTER_TIME;

      move(corridor, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      all("world").forEach(el => move(el, [{ transform: "rotate(0deg)" }, { transform: `rotate(${LEAN}deg)` }], { duration: arrive, easing: "cubic-bezier(0.4, 0, 0.3, 1)" }));
      all("pair").forEach((el, i) => {
        const timing = { duration: SIDE_TIME, delay: i * EVERY - HEAD_START };
        move(el, WAY, timing);
        // From the dark, and from one blue to the other
        el.querySelectorAll<HTMLElement>("[data-fade]").forEach(d => move(d, [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1 }], timing));
      });
      all("fog").forEach((el, i) => move(el, [{ transform: `translate(-50%, -50%) scale(1) rotate(0deg)` }, { transform: `translate(-50%, -50%) scale(${2.1 + i * 0.5}) rotate(${i ? -24 : 18}deg)` }], { duration: arrive + 300 }));
      move(all("light")[0], [{ opacity: 0.35, transform: "scale(0.6)" }, { opacity: 0.95, transform: "scale(1.15)" }], { duration: arrive, easing: "ease-in" });

      // The big door comes leaning the other way and is straight when it arrives
      await move(gate, [
        { transform: `scale(0.012) rotate(${LEAN}deg)`, opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: "scale(1) rotate(0deg)", opacity: 1 },
      ], { duration: CENTER_TIME, delay: CENTER_WAIT, easing: CENTER_SPEED });
      if (!alive) return;
      corridor.style.display = "none";
      await covered();
      if (!alive) return;

      // A thread of light, and the leaves open towards the room
      move(all("seam")[0], [{ opacity: 0, transform: "scaleX(0.2)" }, { opacity: 1, transform: "scaleX(1)", offset: 0.35 }, { opacity: 0, transform: "scaleX(30)" }], { duration: OPEN_TIME * 0.8 });
      move(gate, [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(1.3)", opacity: 1 }], { duration: OPEN_TIME, easing: OPEN });
      all("leaf").forEach((el, i) => move(el, [{ transform: "perspective(1600px) rotateY(0deg)" }, { transform: `perspective(1600px) rotateY(${i ? -94 : 94}deg)` }], { duration: OPEN_TIME, easing: OPEN }));
      await move(glow, [{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: OPEN_TIME + 350 });
      if (alive) end();
    };
    run().catch(() => {});   // cancelled

    return () => {
      alive = false;
      animations.forEach(a => a.cancel());
      removeEventListener("keydown", hurry);
      removeEventListener("pointerdown", hurry);
    };
  }, []);

  return (
    <div ref={box} aria-hidden className="absolute inset-0 z-[999] overflow-hidden">
      {/* What comes out of the room when the door opens */}
      <div data-part="glow" style={{ position: "absolute", inset: 0, opacity: 0, background: "radial-gradient(circle at 50% 55%, #dff6ff, #3f9bff 30%, #0a2bd8 62%, #02043a)" }} />

      <div data-part="corridor" style={{ position: "absolute", inset: 0, opacity: 0, overflow: "hidden", background: "radial-gradient(ellipse 75% 60% at 50% 52%, #0a2be0, #060f7c 34%, #02043a 68%, #000)", perspective: `${EYE}vh`, perspectiveOrigin: "50% 50%" }}>
        {["150vh", "110vh"].map((size, i) => (
          <div key={size} data-part="fog" style={{ position: "absolute", left: i ? "64%" : "38%", top: i ? "40%" : "56%", width: size, height: size, opacity: 0.5, background: "#1f5cff", mask: FOG, WebkitMask: FOG, transform: "translate(-50%, -50%)" }} />
        ))}
        <div data-part="world" style={{ position: "absolute", inset: 0 }}>
          {/* The light at the end of the floor, and its reflection */}
          <div data-part="light" style={{ position: "absolute", left: "calc(50% - 130vh)", top: "calc(50% - 60vh)", width: "260vh", height: "130vh", mask: SOFT, WebkitMask: SOFT }}>
            {[false, true].map(floor => <img key={String(floor)} src={file("luz")} alt="" style={{ position: "absolute", left: 0, [floor ? "top" : "bottom"]: "50%", width: "100%", height: "50%", maxWidth: "none", transform: floor ? "scaleY(-1)" : undefined, opacity: floor ? 0.55 : 1 }} />)}
          </div>
        </div>
        <div data-part="world" style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d" }}>
          {Array.from({ length: PAIRS }, (_, i) => (
            <div key={i} data-part="pair" style={{ position: "absolute", left: "50%", top: "50%", transformStyle: "preserve-3d", transform: WAY[0].transform, willChange: "transform" }}>
              {[-1, 1].map(side => (
                <div key={side} style={{ position: "absolute", transformStyle: "preserve-3d", transform: `translateX(${side * ASIDE}vh) rotateY(${side * -64}deg)` }}>
                  <div data-fade style={{ position: "absolute", left: `${-W / 2}vh`, top: `${-H / 2}vh`, width: `${W}vh`, height: `${H}vh`, opacity: 0, background: "linear-gradient(#0630ff, #006cff 60%, #0a1cb0)", boxShadow: "inset 0 0 0 0.6vh #8fd0ff, 0 0 9vh #1f5bff" }}>
                    <img src={file("puerta")} alt="" style={{ width: "100%", height: "100%", opacity: 0.8 }} />
                  </div>
                  {/* Its light on the floor */}
                  <div data-fade style={{ position: "absolute", left: `${-W / 2}vh`, top: `${H / 2}vh`, width: `${W}vh`, height: "110vh", opacity: 0, transformOrigin: "50% 0", transform: "rotateX(90deg)", background: "linear-gradient(rgba(30, 110, 255, 0.75), transparent)" }} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <img src={file("vineta")} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", maxWidth: "none" }} />
      </div>

      {/* The big door */}
      <div data-part="gate" style={{ position: "absolute", inset: 0, opacity: 0, willChange: "transform" }}>
        {["left", "right"].map(side => (
          <div key={side} data-part="leaf" style={{
            position: "absolute", top: 0, bottom: 0, [side]: 0, width: "50.1%", overflow: "hidden", willChange: "transform",
            transformOrigin: `${side} center`, background: "linear-gradient(#0a12b8, #0b2fff 55%, #050a6e)", [side === "left" ? "borderRight" : "borderLeft"]: "3px solid #8fd0ff",
          }}>
            <img src={file("reja")} alt="" style={{ position: "absolute", top: 0, [side]: 0, width: "200%", height: "100%", maxWidth: "none", opacity: 0.62 }} />
          </div>
        ))}
      </div>
      <div data-part="seam" style={{ position: "absolute", top: 0, bottom: 0, left: "calc(50% - 1vh)", width: "2vh", opacity: 0, background: "linear-gradient(90deg, transparent, #e9faff, transparent)" }} />
    </div>
  );
}
