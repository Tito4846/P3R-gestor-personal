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

// ══ SOBRE MÍ ═════════════════════════════════════════════════════════════════

export const ABOUT_ITEMS = [
  {
    id: "about",
    label: "SOBRE MÍ",
    upper: ["nombre: —", "edad: —", "rol: —"],
    lower: "—",
  },
  {
    id: "funfact",
    label: "DATO CURIOSO",
    upper: ["—", "—"],
    lower: "—",
  },
  {
    id: "weirdfact",
    label: "DATO RARO",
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

export const SOCIALS = [
  {
    id: "instagram",
    label: "INSTAGRAM",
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
    label: "LINKEDIN",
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
    label: "YOUTUBE",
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

// ══ MENSAJES ═════════════════════════════════════════════════════════════════

// Avatar: una imagen de /public (se tiñe con `color`) o, si no hay imagen,
// un icono: "mail", "star" o "heart".
export type MailIcon = "mail" | "star" | "heart";

export interface MailMessage {
  id: string;       // identificador único (sirve para recordar si ya se leyó)
  from: string;     // remitente
  email: string;    // su correo: se usa al pulsar R para responder por Gmail
  subject: string;  // asunto (lo que se ve en la lista)
  date: string;     // fecha a mostrar, texto libre
  body: string;     // texto completo (podés usar saltos de línea con \n)
  color: string;    // color del avatar
  avatar?: string;
  icon?: MailIcon;
  unread?: boolean; // lo usa Gmail; tus mensajes cuentan como no leídos hasta abrirlos
}

export const MAIL = {
  // Tu dirección de Gmail (opcional, se muestra en la bandeja)
  address: "",
  messages: [
    { id: "m1", from: "—", email: "", subject: "—", date: "—", body: "—", color: "#2fd3ff", avatar: "/images/mainm.jpeg" },
    { id: "m2", from: "—", email: "", subject: "—", date: "—", body: "—", color: "#e04ef2", avatar: "/images/mainf.jpeg" },
    { id: "m3", from: "—", email: "", subject: "—", date: "—", body: "—", color: "#ff2f55", avatar: "/images/mainm2.jpeg" },
    { id: "m4", from: "—", email: "", subject: "—", date: "—", body: "—", color: "#8fb4ff", icon: "star" },
    { id: "m5", from: "—", email: "", subject: "—", date: "—", body: "—", color: "#8fb4ff", icon: "mail" },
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
