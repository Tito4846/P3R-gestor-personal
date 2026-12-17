// ─────────────────────────────────────────────────────────────────────────────
// Lectura de la bandeja de Gmail directamente desde el navegador.
//
// - Usa el inicio de sesión oficial de Google (Google Identity Services).
// - Permiso de SOLO LECTURA: no puede enviar, borrar ni modificar correos.
// - El acceso se guarda solo en memoria y vence a la hora (o al recargar).
// - Necesita NEXT_PUBLIC_GOOGLE_CLIENT_ID en `.env.local` (ver CONEXIONES.md).
// ─────────────────────────────────────────────────────────────────────────────

const CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "").trim();
const SCOPE     = "https://www.googleapis.com/auth/gmail.readonly";
const API       = "https://gmail.googleapis.com/gmail/v1/users/me";

/** "mal" is something that cannot be a client ID, such as the secret pasted by mistake. */
export const gmailKey = !CLIENT_ID ? "falta" : /^[\w-]+\.apps\.googleusercontent\.com$/.test(CLIENT_ID) ? "bien" : "mal";
export const gmailConfigured = gmailKey === "bien";

export interface GmailItem {
  id: string;
  from: string;
  email: string;
  subject: string;
  date: string;
  snippet: string;
  unread: boolean;
}

// ── Google Identity Services typings (only what we use) ──────────────────────

interface TokenResponse { access_token?: string; expires_in?: number; error?: string; error_description?: string }
interface TokenError    { type: string; message?: string }
interface TokenClient   { requestAccessToken(opts?: { prompt?: string }): void }

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient(config: {
            client_id: string;
            scope: string;
            callback: (r: TokenResponse) => void;
            error_callback?: (e: TokenError) => void;
          }): TokenClient;
        };
      };
    };
  }
}

// ── Sign-in ───────────────────────────────────────────────────────────────────

let scriptPromise: Promise<void> | null = null;
let token: { value: string; expires: number } | null = null;

/** Loads Google's sign-in script once. Call it early so the popup opens on the first key press. */
export const loadGoogleSignIn = () =>
  (scriptPromise ??= new Promise<void>((resolve, reject) => {
    if (window.google?.accounts) return resolve();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("No se pudo cargar el inicio de sesión de Google. ¿Hay conexión a internet?"));
    };
    document.head.appendChild(s);
  }));

let pending: Promise<string> | null = null;

// Concurrent callers share one sign-in popup
const getToken = (): Promise<string> => {
  if (token && Date.now() < token.expires - 60_000) return Promise.resolve(token.value);
  pending ??= requestToken().finally(() => { pending = null; });
  return pending;
};

const requestToken = (): Promise<string> => {
  if (!window.google?.accounts) {
    return Promise.reject(new Error("El inicio de sesión de Google todavía está cargando. Probá de nuevo."));
  }
  return new Promise((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (r) => {
        if (r.error || !r.access_token) {
          reject(new Error(r.error === "access_denied" ? "No diste permiso para leer Gmail." : r.error_description || r.error || "Google rechazó el acceso."));
          return;
        }
        token = { value: r.access_token, expires: Date.now() + (r.expires_in ?? 3600) * 1000 };
        resolve(r.access_token);
      },
      error_callback: (e) => {
        reject(new Error(
          e.type === "popup_closed"         ? "Se cerró la ventana de Google antes de terminar." :
          e.type === "popup_failed_to_open" ? "El navegador bloqueó la ventana de Google. Permití las ventanas emergentes para localhost." :
          e.message || e.type,
        ));
      },
    });
    client.requestAccessToken({ prompt: "" });
  });
};

// ── API ───────────────────────────────────────────────────────────────────────

async function api<T>(path: string): Promise<T> {
  const access = await getToken();
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${access}` } });
  if (res.status === 401) {
    token = null;
    throw new Error("La sesión de Google venció. Pulsá G para reconectar.");
  }
  if (!res.ok) {
    const detail = await res.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new Error(detail?.error?.message ?? `Gmail respondió con un error (${res.status}).`);
  }
  return res.json() as Promise<T>;
}

interface Header  { name: string; value: string }
interface Part    { mimeType?: string; body?: { data?: string }; parts?: Part[] }
interface Message { id: string; labelIds?: string[]; snippet?: string; payload?: Part & { headers?: Header[] } }

const header = (m: Message, name: string) =>
  m.payload?.headers?.find(h => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";

/** Plain text of an HTML fragment (parsed, never executed or injected). */
const htmlToText = (html: string) => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("style, script, head").forEach(n => n.remove());
  doc.querySelectorAll("br").forEach(n => n.replaceWith("\n"));
  doc.querySelectorAll("p, div, tr, li, h1, h2, h3").forEach(n => n.append("\n"));
  return (doc.body.textContent ?? "").replace(/[ \t ]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").trim();
};

const decodeBase64Url = (data: string) => {
  const bin = atob(data.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
};

const parseFrom = (raw: string) => {
  const m = raw.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  if (m) return { name: m[1].trim() || m[2], email: m[2].trim() };
  return { name: raw.trim(), email: raw.trim() };
};

const formatDate = (raw: string) => {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return d.toDateString() === today.toDateString()
    ? `${pad(d.getHours())}:${pad(d.getMinutes())}`
    : `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
};

/** Your Gmail address. */
export async function getAddress(): Promise<string> {
  return (await api<{ emailAddress: string }>("/profile")).emailAddress;
}

/** Latest messages in the inbox (sender, subject, date, preview). */
export async function listInbox(max = 20): Promise<GmailItem[]> {
  const list = await api<{ messages?: { id: string }[] }>(`/messages?labelIds=INBOX&maxResults=${max}`);
  const meta = "format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date";
  const full = await Promise.all((list.messages ?? []).map(({ id }) => api<Message>(`/messages/${id}?${meta}`)));
  return full.map(m => {
    const from = parseFrom(header(m, "From"));
    return {
      id: m.id,
      from: from.name,
      email: from.email,
      subject: header(m, "Subject") || "(sin asunto)",
      date: formatDate(header(m, "Date")),
      snippet: htmlToText(m.snippet ?? ""),
      unread: m.labelIds?.includes("UNREAD") ?? false,
    };
  });
}

/** Full text of one message (plain text if available, otherwise HTML converted to text). */
export async function getBody(id: string): Promise<string> {
  const m = await api<Message>(`/messages/${id}?format=full`);
  const find = (p: Part | undefined, type: string): string | null => {
    if (!p) return null;
    if (p.mimeType === type && p.body?.data) return p.body.data;
    for (const child of p.parts ?? []) {
      const hit = find(child, type);
      if (hit) return hit;
    }
    return null;
  };
  const plain = find(m.payload, "text/plain");
  if (plain) return decodeBase64Url(plain).trim();
  const html = find(m.payload, "text/html");
  if (html) return htmlToText(decodeBase64Url(html));
  return htmlToText(m.snippet ?? "");
}
