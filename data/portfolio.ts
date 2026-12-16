// ─────────────────────────────────────────────────────────────────────────────
// TU CONTENIDO
//
// Todo lo que se ve en cada apartado sale de acá. Reemplazá los "—" por lo
// que quieras. Podés agregar o quitar filas copiando una línea entera.
// Si un link queda vacío (""), al hacer clic no pasa nada.
//
// El contenido original de la plantilla está guardado en
// `data/original-content.ts` por si querés ver ejemplos.
// ─────────────────────────────────────────────────────────────────────────────

/** Abre un enlace en una pestaña nueva; si está vacío no hace nada. */
export const openLink = (url: string) => {
  if (url) window.open(url, "_blank");
};

// ══ DINERO ═══════════════════════════════════════════════════════════════════

// El recuadro de arriba a la izquierda del menú principal
export const WALLET = { amount: 73797, label: "dinero actual" };

// ══ PROYECTOS ════════════════════════════════════════════════════════════════

// Cada proyecto es una misión; las dos listas se cambian con Q y E.
//   n:        número (se puede ordenar por él con X)
//   name:     nombre del proyecto
//   deadline: fecha límite, texto libre ("—" si no tiene)
//   state:    "disponible" | "progreso" | "informar" | "completada" | "caducada" | "suspendida" | "desconocida"
//   task:     qué falta hacer, un punto por línea
//   url:      enlace que se abre con Enter (puede quedar vacío)

export type ProjectState = "disponible" | "progreso" | "informar" | "completada" | "caducada" | "suspendida" | "desconocida";

export interface Project {
  n: number;
  name: string;
  deadline: string;
  state: ProjectState;
  task: string[];
  url: string;
}

export const PROJECT_LISTS: { label: string; items: Project[] }[] = [
  {
    label: "Proyectos",
    items: [
      { n: 1, name: "—", deadline: "—", state: "progreso",   task: ["—"], url: "" },
      { n: 2, name: "—", deadline: "—", state: "disponible", task: ["—"], url: "" },
      { n: 3, name: "—", deadline: "—", state: "completada", task: ["—"], url: "" },
    ],
  },
  {
    label: "Ideas",
    items: [
      { n: 1, name: "—", deadline: "—", state: "desconocida", task: ["—"], url: "" },
      { n: 2, name: "—", deadline: "—", state: "desconocida", task: ["—"], url: "" },
    ],
  },
];

// ══ MENSAJES ═════════════════════════════════════════════════════════════════

// `portrait` elige el retrato del juego que acompaña al mensaje.

export interface MailMessage {
  id: string;       // identificador único (sirve para recordar si ya se leyó)
  from: string;     // remitente
  email: string;    // su correo: se usa al pulsar R para responder por Gmail
  subject: string;  // asunto (lo que se ve en la lista)
  date: string;     // fecha a mostrar, texto libre
  body: string;     // texto completo (podés usar saltos de línea con \n)
  portrait: number; // retrato del juego: 0-22 personajes, 23-37 locales y otros (public/p3r/retratos/N.png)
  unread?: boolean; // lo usa Gmail; tus mensajes cuentan como no leídos hasta abrirlos
}

export const MAIL = {
  // Tu dirección de Gmail (opcional, se muestra en la bandeja)
  address: "",
  messages: [
    { id: "m1", from: "—", email: "", subject: "—", date: "—", body: "—", portrait: 0 },
    { id: "m2", from: "—", email: "", subject: "—", date: "—", body: "—", portrait: 1 },
    { id: "m3", from: "—", email: "", subject: "—", date: "—", body: "—", portrait: 3 },
    { id: "m4", from: "—", email: "", subject: "—", date: "—", body: "—", portrait: 5 },
    { id: "m5", from: "—", email: "", subject: "—", date: "—", body: "—", portrait: 6 },
  ] as MailMessage[],
};

/** Abre Gmail con un correo nuevo ya preparado (destinatario y asunto opcionales). */
export const composeGmail = (to = "", subject = "") =>
  openLink(
    `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}`,
  );

// ══ CALENDARIO ═══════════════════════════════════════════════════════════════

// Lo que agendás desde la pantalla se guarda solo en el navegador.
// Acá podés dejar fechas fijas que siempre aparezcan (por ejemplo cumpleaños).
//
//   date:   "AAAA-MM-DD"            día del evento
//   end:    "AAAA-MM-DD" (opcional) último día, para eventos de varios días
//   time:   "HH:MM"      (opcional) hora; sin hora cuenta como "todo el día"
//   kind:   "importante" | "cumple" | "plan" | "otro"
//   yearly: true         (opcional) se repite todos los años (cumpleaños)
//   note:   texto        (opcional) detalle que se ve al elegirlo
//
// Ejemplo:
//   { id: "cumple-yo", title: "Mi cumpleaños", date: "2000-03-15", kind: "cumple", yearly: true },

export type EventKind = "importante" | "cumple" | "plan" | "otro";

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  end?: string;
  time?: string;
  kind: EventKind;
  yearly?: boolean;
  note?: string;
}

export const CALENDAR_EVENTS: CalendarEvent[] = [];
