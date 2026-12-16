// Draws the water light away from the page's thread: building these shapes takes about a
// second, which used to freeze every change of screen. Files and shapes are kept.

const IMAGES = 30;
const SWITCH_MS = (5 / 30) * 1000;   // NamiOneFrame

// NamiCalendar A / B: offset and colour of each layer
const LAYERS = [
  { x: -200, y: 0, color: "rgba(211,255,255,0.29)" },
  { x: 0,    y: 0, color: "rgba(0,212,241,0.20)" },
];

export type WaterMessage =
  | { type: "load"; src: string }
  | { type: "start"; id: number; src: string; canvas: OffscreenCanvas }
  | { type: "stop"; id: number };

/** Gives the shape of one image, built the first time it is asked for. */
type Meshes = (n: number) => Path2D;

const read = (buf: ArrayBuffer): Meshes => {
  const view = new DataView(buf);
  const starts: number[] = [];
  for (let o = 0; o < buf.byteLength;) {
    starts.push(o);
    const nv = view.getUint32(o, true), ni = view.getUint32(o + 4, true);
    o += 8 + nv * 4 + (ni + (ni % 2)) * 2;
  }
  const done: Path2D[] = [];
  return n => {
    if (done[n]) return done[n];
    const o = starts[n];
    const nv = view.getUint32(o, true), ni = view.getUint32(o + 4, true);
    const pos = new Int16Array(buf, o + 8, nv * 2);
    const idx = new Uint16Array(buf, o + 8 + nv * 4, ni);
    const path = new Path2D();
    for (let i = 0; i < ni; i += 3) {
      const [a, b, c] = [idx[i] * 2, idx[i + 1] * 2, idx[i + 2] * 2];
      const ax = pos[a] / 10, ay = pos[a + 1] / 10, bx = pos[b] / 10, by = pos[b + 1] / 10, cx = pos[c] / 10, cy = pos[c + 1] / 10;
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (area === 0) continue;
      // Same winding for every triangle, so shared edges leave no seams
      path.moveTo(ax, ay);
      if (area > 0) { path.lineTo(bx, by); path.lineTo(cx, cy); } else { path.lineTo(cx, cy); path.lineTo(bx, by); }
      path.closePath();
    }
    return (done[n] = path);
  };
};

const files = new Map<string, Promise<Meshes>>();
const load = (src: string) => {
  let file = files.get(src);
  if (!file) {
    file = fetch(src).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then(read);
    file.catch(() => files.delete(src));
    files.set(src, file);
  }
  return file;
};

const running = new Map<number, ReturnType<typeof setInterval> | undefined>();

const start = async (id: number, src: string, canvas: OffscreenCanvas) => {
  running.set(id, undefined);
  const mesh = await load(src);
  const ctx = canvas.getContext("2d");
  if (!ctx || !running.has(id)) return;
  let image = 0;
  const draw = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "lighter";
    LAYERS.forEach((l, i) => {
      ctx.setTransform(1, 0, 0, 1, 960 + l.x, 540 + l.y);
      ctx.fillStyle = l.color;
      ctx.fill(mesh(i * IMAGES + image));
    });
    image = (image + 1) % IMAGES;
  };
  draw();
  running.set(id, setInterval(draw, SWITCH_MS));
};

addEventListener("message", (e: MessageEvent<WaterMessage>) => {
  const m = e.data;
  // The water is decorative: without it the screens still work
  if (m.type === "load") load(m.src).catch(() => {});
  if (m.type === "start") start(m.id, m.src, m.canvas).catch(() => {});
  if (m.type === "stop") { clearInterval(running.get(m.id)); running.delete(m.id); }
});
