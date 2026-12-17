// El dinero del menú, leído de Mercado Pago (ver lib/mercadopago.ts y CONEXIONES.md).

import { refuse } from "@/lib/local";
import { readMoney } from "@/lib/mercadopago";

export async function GET(request: Request) {
  return refuse(request) ?? Response.json(await readMoney(new URL(request.url).searchParams.has("ahora")), { headers: { "Cache-Control": "no-store" } });
}
