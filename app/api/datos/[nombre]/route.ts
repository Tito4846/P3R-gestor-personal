// Guarda Biblioteca, Hábitos, Proyectos, Notas, Ajustes y el nombre en archivos de la carpeta `guardado/` del proyecto,
// para que no se pierdan si se limpia el navegador.

import fs from "node:fs/promises";
import path from "node:path";
import { refuse as refuseOutsiders } from "@/lib/local";

const NAMES = ["biblioteca", "habitos", "notas", "proyectos", "ajustes", "perfil"];
const FOLDER = path.join(/* turbopackIgnore: true */ process.cwd(), "guardado");

type Context = { params: Promise<{ nombre: string }> };

const refuse = (request: Request, name: string) =>
  refuseOutsiders(request) ?? (NAMES.includes(name) ? undefined : Response.json({ error: "No existe" }, { status: 404 }));

export async function GET(request: Request, { params }: Context) {
  const { nombre } = await params;
  const no = refuse(request, nombre);
  if (no) return no;
  try {
    const text = await fs.readFile(path.join(FOLDER, `${nombre}.json`), "utf8");
    return Response.json({ data: JSON.parse(text) });
  } catch (e) {
    // Todavía no se guardó nada. Cualquier otro problema se avisa, para no pisar el archivo
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return Response.json({ data: null });
    return Response.json({ error: "No se pudo leer el archivo" }, { status: 500 });
  }
}

let queue: Promise<unknown> = Promise.resolve();   // de a uno por vez

const write = async (name: string, data: unknown) => {
  await fs.mkdir(FOLDER, { recursive: true });
  const file = path.join(FOLDER, `${name}.json`), draft = `${file}.tmp`;
  // Primero a un borrador: si se corta en el medio, el archivo bueno queda entero
  await fs.writeFile(draft, JSON.stringify(data, null, 2));
  for (let attempt = 0; ; attempt++) {
    try { return await fs.rename(draft, file); }
    catch (e) {                                    // OneDrive puede tenerlo tomado un momento
      if (attempt === 5) throw e;
      await new Promise(done => setTimeout(done, 60 * (attempt + 1)));
    }
  }
};

export async function PUT(request: Request, { params }: Context) {
  const { nombre } = await params;
  const no = refuse(request, nombre);
  if (no) return no;
  let data: unknown;
  try { data = await request.json(); } catch { return Response.json({ error: "Datos inválidos" }, { status: 400 }); }
  if (!request.headers.get("content-type")?.includes("application/json") || !data || typeof data !== "object")
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  try {
    await (queue = queue.catch(() => {}).then(() => write(nombre, data)));
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "No se pudo guardar" }, { status: 500 });
  }
}
