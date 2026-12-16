// Una canción: escucharla, agregarla o borrarla (solo las agregadas).

import { createReadStream, createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeStream } from "node:stream/web";
import { refuse } from "@/lib/local";
import { OWN, find, typeOf, valid } from "@/lib/musica";

const MAX = 200 * 1024 * 1024;

type Context = { params: Promise<{ archivo: string }> };
const error = (text: string, status: number) => Response.json({ error: text }, { status });

export async function GET(request: Request, { params }: Context) {
  const { archivo } = await params;
  const no = refuse(request);
  if (no) return no;
  const track = valid(archivo) ? await find(archivo) : undefined;
  if (!track) return error("No existe", 404);

  // El navegador pide pedazos para poder adelantar
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  let start = 0, end = track.size - 1;
  if (range && (range[1] || range[2])) {
    if (range[1]) { start = Number(range[1]); if (range[2]) end = Math.min(end, Number(range[2])); }
    else start = Math.max(0, track.size - Number(range[2]));
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${track.size}` } });
  }
  const body = Readable.toWeb(createReadStream(/* turbopackIgnore: true */ track.file, { start, end })) as unknown as ReadableStream;
  return new Response(body, {
    status: range ? 206 : 200,
    headers: {
      "Content-Type": typeOf(archivo), "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes", "Cache-Control": "no-cache",
      ...(range ? { "Content-Range": `bytes ${start}-${end}/${track.size}` } : {}),
    },
  });
}

export async function PUT(request: Request, { params }: Context) {
  const { archivo } = await params;
  const no = refuse(request);
  if (no) return no;
  if (!valid(archivo)) return error("Ese archivo no es una canción que pueda usar", 400);
  if (!request.body || Number(request.headers.get("content-length") ?? 0) > MAX) return error("El archivo es demasiado grande", 413);
  if (await find(archivo)) return error("Ya hay una canción con ese nombre", 409);

  await fs.mkdir(/* turbopackIgnore: true */ OWN, { recursive: true });
  const file = path.join(/* turbopackIgnore: true */ OWN, archivo), draft = `${file}.tmp`;
  try {
    let size = 0;
    await pipeline(
      Readable.fromWeb(request.body as unknown as NodeStream),
      async function* (chunks: AsyncIterable<Buffer>) {
        for await (const chunk of chunks) { if ((size += chunk.length) > MAX) throw new Error("grande"); yield chunk; }
      },
      createWriteStream(/* turbopackIgnore: true */ draft),
    );
    await fs.rename(/* turbopackIgnore: true */ draft, file);
    return Response.json({ ok: true });
  } catch {
    await fs.rm(/* turbopackIgnore: true */ draft, { force: true }).catch(() => {});
    return error("No se pudo guardar", 500);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const { archivo } = await params;
  const no = refuse(request);
  if (no) return no;
  if (!valid(archivo)) return error("No existe", 404);
  try { await fs.rm(path.join(/* turbopackIgnore: true */ OWN, archivo)); return Response.json({ ok: true }); }
  catch { return error("No se pudo borrar", 500); }
}
