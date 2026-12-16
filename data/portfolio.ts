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

// ══ SOBRE MÍ ═════════════════════════════════════════════════════════════════

// face:  quién sale en el panel: 0 protagonista, 1 Yukari, 2 Junpei, 3 Akihiko, 4 Mitsuru,
//        5 Ken, 6 Koromaru, 7 Aigis, 8 Shinjiro, 9 Fuuka
// level, ps, pe: los tres números del panel (por ejemplo tu edad); con "—" queda un guion
// upper: lo que se ve a la derecha, un renglón por línea · lower: el remate de abajo

export const ABOUT_ITEMS = [
  {
    id: "about",
    label: "SOBRE MÍ",
    face: 0, level: "—", ps: "—", pe: "—",
    upper: ["nombre: —", "edad: —", "rol: —"],
    lower: "—",
  },
  {
    id: "funfact",
    label: "DATO CURIOSO",
    face: 2, level: "—", ps: "—", pe: "—",
    upper: ["—", "—"],
    lower: "—",
  },
  {
    id: "weirdfact",
    label: "DATO RARO",
    face: 6, level: "—", ps: "—", pe: "—",
    upper: ["—", "—"],
    lower: "—",
  },
];

// ══ CURRÍCULUM ═══════════════════════════════════════════════════════════════

// Tarjetas de la columna izquierda (rank = el número grande de cada tarjeta)
export const RESUME_ITEMS = [
  { id: "i",   badge: "I",   title: "EDUCACIÓN",   subtitle: "—", rank: 1 },
  { id: "ii",  badge: "II",  title: "HABILIDADES", subtitle: "—", rank: 1 },
  { id: "iii", badge: "III", title: "PROYECTOS",   subtitle: "—", rank: 1 },
  { id: "iv",  badge: "IV",  title: "EXPERIENCIA", subtitle: "—", rank: 1 },
];

// Resumen del panel derecho: uno por tarjeta, en el mismo orden
export const SUMMARY_PANELS = [
  {
    index: "01", title: "HISTORIAL ACADÉMICO", progress: "—",
    rows: [
      { index: "01", title: "—", status: "—" },
      { index: "02", title: "—", status: "—" },
      { index: "03", title: "—", status: "—" },
    ],
    bottom: { title: "—", bullets: ["- —", "- —"] },
  },
  {
    index: "02", title: "ÁRBOL DE HABILIDADES", progress: "—",
    rows: [
      { index: "01", title: "—", status: "—" },
      { index: "02", title: "—", status: "—" },
      { index: "03", title: "—", status: "—" },
    ],
    bottom: { title: "—", bullets: ["- —", "- —"] },
  },
  {
    index: "03", title: "REGISTRO DE PROYECTOS", progress: "—",
    rows: [
      { index: "01", title: "—", status: "—" },
      { index: "02", title: "—", status: "—" },
      { index: "03", title: "—", status: "—" },
    ],
    bottom: { title: "—", bullets: ["- —", "- —"] },
  },
  {
    index: "04", title: "HISTORIAL LABORAL", progress: "—",
    rows: [
      { index: "01", title: "—", status: "—" },
      { index: "02", title: "—", status: "—" },
      { index: "03", title: "—", status: "—" },
    ],
    bottom: { title: "—", bullets: ["- —", "- —"] },
  },
];

// Detalle completo (se ve al pulsar Enter o → en una tarjeta), mismo orden
export const EXPANDED_PANELS = [
  {
    title: "EDUCACIÓN — DETALLE COMPLETO",
    sections: [
      { heading: "—", date: "—", bullets: ["—"] },
    ],
  },
  {
    title: "HABILIDADES — DETALLE COMPLETO",
    sections: [
      { heading: "—", date: "—", bullets: ["—"] },
    ],
  },
  {
    title: "PROYECTOS — DETALLE COMPLETO",
    sections: [
      { heading: "—", date: "—", bullets: ["—"] },
    ],
  },
  {
    title: "EXPERIENCIA — DETALLE COMPLETO",
    sections: [
      { heading: "—", date: "—", bullets: ["—"] },
    ],
  },
];

// ══ GITHUB ═══════════════════════════════════════════════════════════════════

export const GITHUB = {
  id: "github",
  label: "GITHUB",
  icon: "🐙",
  barIcon: "/images/icon1.png",
  href: "",
  handle: "—",
  stats: [
    { tag: "REP", value: "—", color: "#6e40c9" },
    { tag: "EST", value: "—", color: "#f1e05a" },
  ],
  links: [
    { label: "PERFIL DE GITHUB", url: "" },
  ],
};

// ══ REDES ═══════════════════════════════════════════════════════════════════

// rank: el rango del vínculo, de 1 a 10 (10 se muestra como MÁX.; 0 deja un guion)

export const SOCIALS = [
  {
    id: "instagram",
    rank: 0,
    label: "Instagram",
    icon: "📷",
    barIcon: "/images/icon1.png",
    href: "",
    handle: "—",
    stats: [
      { tag: "SEG", value: "—", color: "#e1306c" },
      { tag: "PUB", value: "—", color: "#f77737" },
    ],
    links: [
      { label: "PERFIL", url: "" },
    ],
  },
  {
    id: "linkedin",
    rank: 0,
    label: "LinkedIn",
    icon: "💼",
    barIcon: "/images/icon2.png",
    href: "",
    handle: "—",
    stats: [
      { tag: "CON", value: "—", color: "#0077b5" },
      { tag: "EXP", value: "—", color: "#00a0dc" },
    ],
    links: [
      { label: "PERFIL", url: "" },
    ],
  },
  {
    id: "youtube",
    rank: 0,
    label: "YouTube",
    icon: "🎬",
    barIcon: "/images/icon3.png",
    href: "",
    handle: "—",
    stats: [
      { tag: "SUS", value: "—", color: "#ff0000" },
      { tag: "VID", value: "—", color: "#ff4444" },
    ],
    links: [
      { label: "CANAL", url: "" },
    ],
  },
];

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
