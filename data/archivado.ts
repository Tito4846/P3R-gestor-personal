// Contenido de los apartados que se sacaron del menú (components/archivados).
// Para volver a poner uno: agregarlo a `menuItems` y a las pantallas en components/Menu.tsx.

export { openLink } from "./portfolio";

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
