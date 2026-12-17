// El dinero de tu cuenta de Mercado Pago. Corre solo en el servidor (tu computadora): la clave
// está en `.env.local` y nunca llega al navegador. Solo mira: no cobra, no paga ni transfiere.
//
// Primero prueba la consulta directa del saldo, que Mercado Pago no documenta y puede no estar
// habilitada. Si no responde, usa el reporte oficial de Liberaciones, que tarda unos minutos.

import fs from "node:fs/promises";
import path from "node:path";

const API = "https://api.mercadopago.com";
const REPORT = "/v1/account/release_report";
const FILE = path.join(/* turbopackIgnore: true */ process.cwd(), "guardado", "dinero.json");   // el último conocido
const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const FRESH = 5 * MINUTE;          // entre una consulta directa y otra
const REPORT_FRESH = 3 * HOUR;     // entre un reporte y otro
const REPORT_WAIT = 30 * MINUTE;   // lo que se espera a uno pedido antes de pedir otro

export interface Money {
  state: "sin clave" | "listo" | "preparando" | "error";
  amount?: number;
  updated?: string;                // de cuándo es ese número
  error?: string;
}
interface Known { user: number; amount: number; updated: string; checked: number; way: "directa" | "reporte" }
interface Report { file_name?: string; status?: string; generation_date?: string; end_date?: string; sub_type?: string }

class Refused extends Error { constructor(public code: number, message: string) { super(message); } }

const token = () => (process.env.MERCADOPAGO_ACCESS_TOKEN ?? "").trim();

const call = async (url: string, body?: object) => {
  let r: Response;
  try {
    r = await fetch(API + url, {
      method: body ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(20_000),
      headers: { Authorization: `Bearer ${token()}`, Accept: "application/json", ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
    });
  } catch { throw new Error("No se pudo llegar a Mercado Pago. ¿Hay conexión a internet?"); }
  if (!r.ok) throw new Refused(r.status, `Mercado Pago respondió con un error (${r.status}).`);
  return r;
};

const whoAmI = async (): Promise<number> => {
  try {
    const { id, tags } = await (await call("/users/me")).json() as { id?: number; tags?: string[] };
    if (typeof id !== "number") throw new Error("Mercado Pago no dijo de quién es la cuenta.");
    if (tags?.includes("test_user")) throw new Error("Esa clave es de prueba. Copiá el Access Token de Producción.");
    return id;
  } catch (e) {
    if (e instanceof Refused && (e.code === 401 || e.code === 403)) throw new Error("Mercado Pago rechazó la clave. Revisá que sea el Access Token de Producción, entero.");
    throw e;
  }
};

const direct = async (user: number): Promise<number | undefined> => {
  try {
    const { available_balance: amount } = await (await call(`/users/${user}/mercadopago_account/balance`)).json() as { available_balance?: unknown };
    return typeof amount === "number" ? amount : undefined;
  } catch (e) {
    if (e instanceof Refused && e.code < 500 && e.code !== 429) return undefined;   // no está habilitada para esta cuenta
    throw e;
  }
};

// ── REPORTE ──────────────────────────────────────────────────────────────────

const cells = (line: string, by: string) => {
  const out = [""];
  let quoted = false;
  for (const c of line) {
    if (c === '"') quoted = !quoted;
    else if (c === by && !quoted) out.push("");
    else out[out.length - 1] += c;
  }
  return out.map(c => c.trim());
};

/** Lo que había al empezar, más lo que entró, menos lo que salió. */
export const balanceOf = (csv: string) => {
  const [head = "", ...lines] = csv.replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim());
  const by = head.includes(";") ? ";" : ",", names = cells(head, by);
  const kind = names.indexOf("RECORD_TYPE"), plus = names.indexOf("NET_CREDIT_AMOUNT"), minus = names.indexOf("NET_DEBIT_AMOUNT");
  if (kind < 0 || plus < 0 || minus < 0) throw new Error("El reporte no trae las columnas del saldo. En Mercado Pago → Reportes → Liberaciones, activá RECORD_TYPE, NET_CREDIT_AMOUNT y NET_DEBIT_AMOUNT, en inglés.");
  let cents = 0;
  for (const line of lines) {
    const c = cells(line, by);
    // Estas filas repiten un saldo: no son movimientos
    if (/^(total|available_balance|(pre|pos)_.*)$/i.test(c[kind])) continue;
    const move = Number(c[plus] || 0) - Number(c[minus] || 0);
    if (!Number.isFinite(move)) throw new Error("No se entendió un importe del reporte de Mercado Pago.");
    cents += Math.round(move * 100);
  }
  return cents / 100;
};

const iso = (t: number) => new Date(t).toISOString().replace(/\.\d+Z$/, "Z");
const age = (r: Report) => Date.now() - Date.parse(r.generation_date ?? "");

const askReport = async () => {
  const range = { begin_date: iso(Date.now() - 30 * DAY), end_date: iso(Date.now()) };
  try { await call(REPORT, range); }
  catch (e) {
    if (!(e instanceof Refused) || e.code >= 500 || e.code === 429) throw e;
    // La primera vez la cuenta puede no tener los reportes configurados. Si ya los tiene, no se tocan
    const configured = await call(`${REPORT}/config`).then(() => true, (x: unknown) => { if (x instanceof Refused && x.code === 404) return false; throw x; });
    if (configured) throw e;
    await call(`${REPORT}/config`, {
      file_name_prefix: "portafolio", display_timezone: "GMT-03", frequency: { hour: 0, type: "monthly", value: 1 },
      columns: ["DATE", "SOURCE_ID", "RECORD_TYPE", "DESCRIPTION", "NET_CREDIT_AMOUNT", "NET_DEBIT_AMOUNT"].map(key => ({ key })),
    });
    await call(REPORT, range);
  }
};

/** El reporte más nuevo. Si ya está viejo, pide otro; `waiting` avisa que viene en camino. */
const reported = async (): Promise<{ amount?: number; updated?: string; waiting: boolean }> => {
  const list = (await (await call(`${REPORT}/list`)).json() as Report[]).filter(r => !r.sub_type || r.sub_type === "release").sort((a, b) => age(a) - age(b));
  const last = list.find(r => r.status === "processed" && r.file_name?.toLowerCase().endsWith(".csv"));
  let waiting = false;
  if (!last || !(age(last) < REPORT_FRESH)) {
    waiting = true;
    if (!list.some(r => r.status === "pending" && age(r) < REPORT_WAIT)) await askReport();
  }
  if (!last) return { waiting };
  const csv = await (await call(`${REPORT}/${encodeURIComponent(last.file_name!)}`)).text();
  return { amount: balanceOf(csv), updated: last.end_date ?? last.generation_date, waiting };
};

// ── LO QUE SE MUESTRA ────────────────────────────────────────────────────────

let known: Known | undefined;
let asked = 0;          // último reporte pedido desde acá: la lista tarda en mostrarlo
let running: Promise<Money> | undefined;

const read = async () => {
  const text = await fs.readFile(FILE, "utf8").catch(() => "");
  try { return (known ??= JSON.parse(text) as Known); } catch { return undefined; }
};
const keep = async (k: Known) => {
  known = k;
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(k, null, 2)).catch(() => {});
};

const look = async (force: boolean): Promise<Money> => {
  const last = await read();
  const shown = last && { amount: last.amount, updated: last.updated };
  if (last && !force && Date.now() - last.checked < (last.way === "directa" ? FRESH : REPORT_FRESH)) return { state: "listo", ...shown };
  try {
    const user = await whoAmI();
    const now = await direct(user);
    if (now !== undefined) {
      await keep({ user, amount: now, updated: new Date().toISOString(), checked: Date.now(), way: "directa" });
      return { state: "listo", amount: now, updated: known!.updated };
    }
    const old = last?.user === user ? shown : undefined;   // no mostrar el de otra cuenta
    if (Date.now() - asked < 2 * MINUTE) return { state: "preparando", ...old };
    const { amount, updated = new Date().toISOString(), waiting } = await reported();
    if (waiting) asked = Date.now();
    if (amount !== undefined) await keep({ user, amount, updated, checked: waiting ? 0 : Date.now(), way: "reporte" });
    return { state: waiting ? "preparando" : "listo", ...(amount === undefined ? old : { amount, updated }) };
  } catch (e) {
    return { state: "error", ...shown, error: e instanceof Error ? e.message : "No se pudo leer Mercado Pago." };
  }
};

export const readMoney = (force = false): Promise<Money> =>
  token() ? (running ??= look(force).finally(() => { running = undefined; })) : Promise.resolve({ state: "sin clave" });
