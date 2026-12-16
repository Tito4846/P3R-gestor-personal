import { refuse } from "@/lib/local";
import { list } from "@/lib/musica";

export async function GET(request: Request) {
  return refuse(request) ?? Response.json({ tracks: await list() });
}
