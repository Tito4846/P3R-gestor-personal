"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MAIL, composeGmail, type MailIcon, type MailMessage } from "@/data/portfolio";
import { BLUE, FONT, KeyHint, moonPhase, playSfx, randomBackground, useStageScale } from "./shared";
import { gmailConfigured, loadGoogleSignIn, listInbox, getAddress, getBody, type GmailItem } from "@/lib/gmail";

// ── CONFIG ────────────────────────────────────────────────────────────────────

const VISIBLE_ROWS = 5;
const ROW_H        = 122;
const ROW_GAP      = 10;
const LIST_TOP     = 268;
const READ_KEY     = "mensajes-leidos";

const WEEKDAYS      = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
const WEEKDAYS_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

// ── HELPERS ───────────────────────────────────────────────────────────────────

// Real Gmail senders get one of these looks, always the same for the same address
const SENDER_LOOKS: Pick<MailMessage, "color" | "avatar" | "icon">[] = [
  { color: "#2fd3ff", avatar: "/images/mainm.jpeg" },
  { color: "#e04ef2", avatar: "/images/mainf.jpeg" },
  { color: "#ff2f55", avatar: "/images/mainm2.jpeg" },
  { color: "#8fb4ff", icon: "star" },
  { color: "#8fb4ff", icon: "mail" },
];

const lookFor = (email: string) => {
  let h = 0;
  for (const ch of email.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SENDER_LOOKS[h % SENDER_LOOKS.length];
};

const fromGmail = (g: GmailItem): MailMessage => ({
  id: g.id, from: g.from, email: g.email, subject: g.subject, date: g.date,
  body: g.snippet, unread: g.unread, ...lookFor(g.email),
});

type Source = "local" | "gmail";
type GmailState =
  | { status: "idle" | "loading" }
  | { status: "ready"; items: MailMessage[]; address: string }
  | { status: "error"; error: string };

const loadReadIds = (): string[] => {
  try { return JSON.parse(localStorage.getItem(READ_KEY) ?? "[]"); } catch { return []; }
};

const timeOfDay = (h: number) => {
  if (h === 0)  return "Hora Oscura";
  if (h < 6)    return "Madrugada";
  if (h < 12)   return "Mañana";
  if (h < 14)   return "Mediodía";
  if (h < 19)   return "Tarde";
  return "Noche";
};

// ── SMALL PIECES ──────────────────────────────────────────────────────────────

function Envelope({ color }: { color: string }) {
  return (
    <svg width="50" height="30" viewBox="0 0 50 30" style={{ flexShrink: 0 }}>
      <rect x="1.5" y="1.5" width="47" height="27" fill={color} stroke={color} strokeWidth="3" />
      <path d="M2 2 L25 18 L48 2" fill="none" stroke="#2b2b2b" strokeWidth="3.5" />
    </svg>
  );
}

function Glyph({ icon, color }: { icon: MailIcon; color: string }) {
  const paths: Record<MailIcon, React.ReactNode> = {
    mail:  <><rect x="10" y="26" width="80" height="50" rx="4" /><path d="M10 28 L50 58 L90 28" fill="none" stroke="#9fc0ff" strokeWidth="7" /></>,
    star:  <path d="M50 8 L61 38 L93 39 L68 59 L77 90 L50 72 L23 90 L32 59 L7 39 L39 38 Z" />,
    heart: <path d="M50 88 C20 66 6 50 6 32 C6 18 17 8 30 8 C39 8 46 13 50 21 C54 13 61 8 70 8 C83 8 94 18 94 32 C94 50 80 66 50 88 Z" />,
  };
  return (
    <svg viewBox="0 0 100 100" width="128" height="128" style={{ position: "absolute", left: 6, top: -4, fill: color, opacity: 0.95 }}>
      {paths[icon]}
    </svg>
  );
}

function Avatar({ msg }: { msg: MailMessage }) {
  return (
    <div style={{
      position: "absolute", left: 0, top: 0, bottom: 0, width: 210,
      clipPath: "polygon(0 0, 100% 0, 43% 100%, 0 100%)",
      background: msg.avatar ? msg.color : "#bcd3ff",
      overflow: "hidden",
    }}>
      {msg.avatar ? (
        <img
          src={msg.avatar}
          alt=""
          draggable={false}
          style={{
            width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 42%",
            transform: "scale(1.35)",
            filter: "grayscale(1) contrast(1.25) brightness(1.1)",
            mixBlendMode: "multiply",
          }}
        />
      ) : (
        <Glyph icon={msg.icon ?? "mail"} color="#22408f" />
      )}
    </div>
  );
}

function UnreadBadge() {
  return (
    <motion.div
      animate={{ y: [0, -4, 0] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
      style={{
        position: "absolute", left: -66, top: "50%", marginTop: -40,
        width: 70, height: 70, borderRadius: "50%",
        background: "#2350e8", border: "5px solid #fff",
        boxShadow: "0 0 0 3px #2350e8",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 46, color: "#fff",
        zIndex: 5,
      }}
    >
      !
    </motion.div>
  );
}

function Moon({ phase }: { phase: number }) {
  const r = 40, cx = 44, cy = 44;
  const waxing   = phase < 0.5;
  const crescent = phase < 0.25 || phase > 0.75;
  const rx       = Math.abs(Math.cos(phase * 2 * Math.PI)) * r;
  const limb     = waxing ? 1 : 0;
  const term     = waxing ? (crescent ? 0 : 1) : (crescent ? 1 : 0);
  const lit      = `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${limb} ${cx} ${cy + r} A ${rx} ${r} 0 0 ${term} ${cx} ${cy - r} Z`;
  return (
    <svg width="88" height="88" viewBox="0 0 88 88">
      <circle cx={cx} cy={cy} r={r} fill="#2a2a1a" stroke="#000" strokeWidth="3" />
      <path d={lit} fill="#ffe100" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#000" strokeWidth="3" />
    </svg>
  );
}

// ── READING VIEW ──────────────────────────────────────────────────────────────

// Big tinted portrait in the top-left triangle of the panel
function ReadPortrait({ msg }: { msg: MailMessage }) {
  return (
    <motion.div
      key={msg.id}
      initial={{ x: -280, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
      style={{
        position: "absolute", left: 0, top: -40, width: 780, height: 1010,
        clipPath: "polygon(0 0, 100% 0, 0 100%)",
        background: msg.avatar ? msg.color : "#bcd3ff",
        overflow: "hidden",
      }}
    >
      {msg.avatar ? (
        <img
          src={msg.avatar}
          alt=""
          draggable={false}
          style={{
            position: "absolute", left: -40, top: -150, width: 660, height: "auto",
            filter: "grayscale(1) contrast(1.2) brightness(1.08)",
            mixBlendMode: "multiply",
          }}
        />
      ) : (
        <div style={{ position: "absolute", left: -10, top: 60, transform: "scale(4)", transformOrigin: "top left" }}>
          <Glyph icon={msg.icon ?? "mail"} color="#22408f" />
        </div>
      )}
      {/* Light diagonal band, like the game's two-tone portrait */}
      <div style={{
        position: "absolute", inset: 0, background: "rgba(255,255,255,0.22)",
        clipPath: "polygon(0 0, 58% 0, 0 54%)", mixBlendMode: "screen",
      }} />
    </motion.div>
  );
}

function Runner() {
  return (
    <svg width="170" height="200" viewBox="0 0 170 200">
      <g stroke="#1f2bff" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M108 62 L84 122" />
        <path d="M104 72 L66 82 L44 62" />
        <path d="M104 72 L128 104 L152 96" />
        <path d="M84 122 L114 150 L106 192" />
        <path d="M84 122 L50 150 L14 146" />
      </g>
      <circle cx="122" cy="30" r="25" fill="#1f2bff" />
    </svg>
  );
}

function ReadView({ msg, body, onReply, bodyRef }: {
  msg: MailMessage;
  body: string;
  onReply: () => void;
  bodyRef: React.RefObject<HTMLDivElement | null>;
}) {
  const outline = { WebkitTextStroke: "2px #8e8e8e", paintOrder: "stroke fill" } as const;
  return (
    <div key={msg.id} style={{ position: "absolute", inset: 0 }}>

      {/* "De" + sender */}
      <motion.div
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, type: "spring", stiffness: 380, damping: 26 }}
        style={{ position: "absolute", left: 400, top: 150, width: 420, textAlign: "center" }}
      >
        <div style={{
          fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 96, lineHeight: 0.9,
          letterSpacing: -2, color: "#262626", ...outline,
        }}>
          De
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 6 }}>
          <Envelope color="#fff" />
          <span style={{
            fontFamily: FONT, fontWeight: 600, fontSize: 40, color: "#fff",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 360,
          }}>
            {msg.from}
          </span>
        </div>
      </motion.div>

      {/* Subject bar */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.12, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        style={{
          position: "absolute", left: 288, top: 318, width: 600, height: 64,
          transformOrigin: "left center", background: "#fff",
          borderRight: `10px solid ${BLUE}`, borderBottom: `6px solid ${BLUE}`,
          display: "flex", alignItems: "center", justifyContent: "center", padding: "0 24px",
          fontFamily: FONT, fontWeight: 600, fontSize: 40, color: "#111",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}
      >
        {msg.subject}
      </motion.div>

      {/* Body */}
      <motion.div
        ref={bodyRef}
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2, duration: 0.3 }}
        style={{
          position: "absolute", left: 328, top: 410, width: 570, height: 380,
          overflowY: "auto", overflowX: "hidden", pointerEvents: "all",
          fontFamily: FONT, fontWeight: 600, fontSize: 38, lineHeight: 1.55, color: "#fff",
          whiteSpace: "pre-line", overflowWrap: "anywhere",
          scrollbarWidth: "thin", scrollbarColor: "#f4f4f4 rgba(90,90,90,0.8)",
        }}
      >
        {body}
        {msg.date && msg.date !== "—" && (
          <div style={{ marginTop: 28, fontStyle: "italic", fontWeight: 500, fontSize: 28, color: "#9a9a9a" }}>
            {msg.date}{msg.email ? ` · ${msg.email}` : ""}
          </div>
        )}
      </motion.div>

      {/* Reply: running figure + key, like the game's "go" button */}
      <motion.div
        initial={{ opacity: 0, x: 60 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.3, type: "spring", stiffness: 300, damping: 22 }}
        onClick={onReply}
        title="Responder en Gmail"
        style={{ position: "absolute", left: 830, top: 790, width: 200, height: 210, cursor: "pointer", pointerEvents: "all" }}
      >
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          <Runner />
        </motion.div>
        <div style={{
          position: "absolute", left: 108, top: 108, width: 74, height: 74, borderRadius: "50%",
          background: "#1a1a1a", border: "5px solid #fff", boxShadow: "0 0 0 3px #1a1a1a",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: FONT, fontWeight: 800, fontSize: 44, color: "#fff",
        }}>
          R
        </div>
        <div style={{
          position: "absolute", right: 120, top: 150, whiteSpace: "nowrap",
          fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 30, color: "#fff",
          WebkitTextStroke: "1.5px #1a1a1a", paintOrder: "stroke fill",
        }}>
          Responder
        </div>
      </motion.div>
    </div>
  );
}

// ── COMPONENT ─────────────────────────────────────────────────────────────────

export default function Mail() {

  const scale = useStageScale();

  const [background] = useState(randomBackground);
  const [now, setNow]         = useState(() => new Date());
  const [readIds, setReadIds] = useState<string[]>(loadReadIds);
  const [active, setActive]   = useState(0);
  const [first, setFirst]     = useState(0);   // first visible row
  const [reading, setReading] = useState(false);
  const [source, setSource]   = useState<Source>("local");
  const [gmail, setGmail]     = useState<GmailState>({ status: "idle" });
  const [bodies, setBodies]   = useState<Record<string, string>>({});
  const [notice, setNotice]   = useState("");
  const requestId = useRef(0);   // ignores answers from an older Gmail request
  const bodyRef   = useRef<HTMLDivElement>(null);

  // Keep the clock / moon fresh
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  // Load Google's sign-in early so the popup can open on the first key press
  useEffect(() => {
    if (gmailConfigured) loadGoogleSignIn().catch(() => {});
  }, []);

  const messages: MailMessage[] =
    source === "local" ? MAIL.messages : gmail.status === "ready" ? gmail.items : [];

  const isUnread = (m: MailMessage) => (m.unread ?? true) && !readIds.includes(m.id);
  const unread   = messages.filter(isUnread).length;
  const msg      = messages[active];

  const showNotice = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(n => (n === text ? "" : n)), 5000);
  };

  const resetList = () => {
    setActive(0);
    setFirst(0);
    setReading(false);
  };

  const connectGmail = async () => {
    const id = ++requestId.current;
    setGmail({ status: "loading" });
    try {
      const [items, address] = await Promise.all([listInbox(20), getAddress()]);
      if (id === requestId.current) setGmail({ status: "ready", items: items.map(fromGmail), address });
    } catch (err) {
      if (id === requestId.current) setGmail({ status: "error", error: err instanceof Error ? err.message : String(err) });
    }
  };

  // G: switch between your own messages and the real Gmail inbox
  const toggleSource = () => {
    if (!gmailConfigured) {
      showNotice("Gmail todavía no está configurado: seguí los pasos del README.");
      return;
    }
    playSfx("/sfx/selectSfx.wav");
    resetList();
    if (source === "gmail") {
      requestId.current++;
      setSource("local");
      return;
    }
    setSource("gmail");
    connectGmail();
  };

  const loadBody = async (m: MailMessage) => {
    if (source !== "gmail" || bodies[m.id] !== undefined) return;
    try {
      const text = await getBody(m.id);
      setBodies(b => ({ ...b, [m.id]: text }));
    } catch (err) {
      setBodies(b => ({ ...b, [m.id]: `No se pudo cargar el mensaje.\n${err instanceof Error ? err.message : ""}` }));
    }
  };

  const bodyFor = (m: MailMessage) =>
    source === "gmail" ? bodies[m.id] ?? `${m.body}\n\nCargando el mensaje completo…` : m.body;

  const select = (idx: number, sound = true) => {
    if (idx < 0 || idx >= messages.length || idx === active) return;
    if (sound) playSfx("/sfx/deck_ui_navigation.wav");
    setActive(idx);
    setFirst(f => (idx < f ? idx : idx >= f + VISIBLE_ROWS ? idx - VISIBLE_ROWS + 1 : f));
  };

  const open = (idx = active) => {
    const m = messages[idx];
    if (!m) return;
    playSfx("/sfx/selectSfx.wav");
    setActive(idx);
    setReading(true);
    loadBody(m);
    if (!readIds.includes(m.id)) {
      const next = [...readIds, m.id];
      setReadIds(next);
      try { localStorage.setItem(READ_KEY, JSON.stringify(next)); } catch {}
    }
  };

  const closeReader = () => {
    playSfx("/sfx/closeSfx.wav");
    setReading(false);
  };

  const reply = () => {
    if (!msg) return;
    composeGmail(msg.email, msg.subject && msg.subject !== "—" ? `Re: ${msg.subject}` : "");
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (reading) {
      if (key === "arrowleft" || key === "backspace" || key === "enter") closeReader();
      if (key === "r") reply();
      if (key === "arrowdown") bodyRef.current?.scrollBy({ top: 140, behavior: "smooth" });
      if (key === "arrowup")   bodyRef.current?.scrollBy({ top: -140, behavior: "smooth" });
      return;
    }
    if (key === "arrowdown") select(active + 1);
    if (key === "arrowup")   select(active - 1);
    if (key === "enter")     open();
    if (key === "c")         composeGmail();
    if (key === "g")         toggleSource();
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const visible   = messages.slice(first, first + VISIBLE_ROWS);
  const listH     = VISIBLE_ROWS * ROW_H + (VISIBLE_ROWS - 1) * ROW_GAP;
  const thumbH    = messages.length > VISIBLE_ROWS ? (listH * VISIBLE_ROWS) / messages.length : listH;
  const thumbTop  = messages.length > VISIBLE_ROWS ? (listH - thumbH) * (first / (messages.length - VISIBLE_ROWS)) : 0;

  const weekday = now.getDay();
  const stage = (origin: string): React.CSSProperties => ({
    position: "absolute", width: 1920, height: 1080,
    transform: `scale(${scale})`, transformOrigin: origin,
    pointerEvents: "none",
  });

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: "#000" }}>

      {/* ── BACKGROUND ── */}
      <video key={background} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover">
        <source src={background} type="video/mp4" />
      </video>
      <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.15) 55%, rgba(0,0,0,0) 100%)" }} />

      {/* ══ LEFT STAGE: inbox ══ */}
      <div style={{ ...stage("top left"), left: 0, top: "50%", marginTop: -540 * scale }}>

        {/* Slabs */}
        <motion.svg
          width="1920" height="1080" viewBox="0 0 1920 1080"
          style={{ position: "absolute", inset: 0, overflow: "visible" }}
          initial={{ x: -1150, rotate: -6 }}
          animate={{ x: 0, rotate: 0 }}
          transition={{ type: "spring", stiffness: 210, damping: 26 }}
        >
          <polygon points="-20,-40 1000,-40 1080,1120 -20,1120" fill="#0b0b0b" stroke="#e9e9e9" strokeWidth="6" />
          <polygon points="-20,-40 905,-40 1035,1000 130,1120 -20,1120" fill="#1d1d1d" stroke="#f4f4f4" strokeWidth="9" />
        </motion.svg>

        {/* Reading: big sender portrait (under the watermark, like the game) */}
        {reading && msg && <ReadPortrait msg={msg} />}

        {/* Watermark */}
        <motion.div
          initial={{ opacity: 0, x: -60 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          style={{
            position: "absolute", left: 40, top: -58,
            fontFamily: "Anton, sans-serif", fontSize: 250, lineHeight: 1, letterSpacing: -4,
            color: "rgba(150,150,150,0.35)", transform: "skewX(-10deg)", userSelect: "none",
          }}
        >
          CORREO
        </motion.div>

        {!reading && (<>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, type: "spring", stiffness: 380, damping: 22 }}
          style={{ position: "absolute", left: 380, top: 112, width: 510, height: 150 }}
        >
          <svg width="270" height="140" viewBox="0 0 270 140" style={{ position: "absolute", right: -10, top: 6 }}>
            <polygon points="0,0 270,0 120,140" fill={BLUE} />
          </svg>
          <div style={{
            position: "absolute", right: 70, top: 10,
            fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 92, lineHeight: 1,
            letterSpacing: -3, color: "#fff", WebkitTextStroke: "2px #111", paintOrder: "stroke fill",
          }}>
            BANDEJA
          </div>
          <div style={{
            position: "absolute", right: 8, top: 96,
            fontFamily: FONT, fontStyle: "italic", fontWeight: 500, fontSize: 40, lineHeight: 1,
            letterSpacing: -1.5, color: "#fff", WebkitTextStroke: "1.5px #111", paintOrder: "stroke fill",
            whiteSpace: "nowrap",
          }}>
            {unread > 0 ? `${unread} ${unread === 1 ? "Mensaje nuevo" : "Mensajes nuevos"}` : "Sin mensajes nuevos"}
          </div>
        </motion.div>

        {/* Source tabs: your messages / Gmail */}
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.35, duration: 0.3 }}
          style={{ position: "absolute", left: 150, top: 200, display: "flex", alignItems: "flex-end", gap: 6, pointerEvents: "all" }}
        >
          {([["local", "MIS MENSAJES"], ["gmail", "GMAIL"]] as const).map(([key, label]) => {
            const on = source === key;
            return (
              <div
                key={key}
                onClick={() => { if (!on) toggleSource(); }}
                style={{
                  padding: "4px 16px", transform: "skewX(-14deg)", cursor: on ? "default" : "pointer",
                  background: on ? "#fff" : "rgba(255,255,255,0.12)", borderBottom: `4px solid ${on ? BLUE : "transparent"}`,
                }}
              >
                <span style={{
                  display: "block", transform: "skewX(14deg)",
                  fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 26, letterSpacing: 1,
                  color: on ? BLUE : "#cfcfcf",
                }}>
                  {label}
                </span>
              </div>
            );
          })}
        </motion.div>
        {source === "gmail" && gmail.status === "ready" && (
          <div style={{
            position: "absolute", left: 160, top: 240, width: 300,
            fontFamily: FONT, fontStyle: "italic", fontWeight: 500, fontSize: 20, color: "#9fb4d9",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}>
            {gmail.address}
          </div>
        )}

        {/* Rows */}
        <div style={{ position: "absolute", left: 155, top: LIST_TOP, width: 750, pointerEvents: "all" }}>
          {messages.length === 0 && (
            <div style={{
              fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 40, lineHeight: 1.25,
              color: gmail.status === "error" && source === "gmail" ? "#ff8a9a" : "#bbb",
              padding: "40px 30px 0", textAlign: "center", whiteSpace: "pre-line",
            }}>
              {source === "local" ? "No hay mensajes" :
               gmail.status === "loading" ? "Conectando con Gmail…" :
               gmail.status === "error"   ? `${gmail.error}\n\nPulsá G para volver a intentar.` :
               "La bandeja de entrada está vacía"}
            </div>
          )}
          {visible.map((m, vi) => {
            const idx      = first + vi;
            const isActive = idx === active;
            const unreadRow = isUnread(m);
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, x: -120 }}
                animate={{ opacity: 1, x: isActive ? 12 : 0 }}
                transition={{
                  opacity: { delay: 0.3 + vi * 0.05, duration: 0.25 },
                  x: { type: "spring", stiffness: 520, damping: 30, delay: isActive ? 0 : 0.3 + vi * 0.05 },
                }}
                onMouseEnter={() => select(idx)}
                onClick={() => open(idx)}
                style={{
                  position: "relative", height: ROW_H, marginBottom: ROW_GAP,
                  width: isActive ? 738 : 730, cursor: "pointer",
                }}
              >
                {/* Row background */}
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, #3a3a3a 0%, #2e2e2e 100%)" }} />
                {isActive && (
                  <motion.div
                    layoutId="mail-cursor"
                    transition={{ type: "spring", stiffness: 700, damping: 40 }}
                    style={{
                      position: "absolute", inset: 0, background: "#fff",
                      borderRight: `10px solid ${BLUE}`, borderBottom: `6px solid ${BLUE}`,
                      boxShadow: "0 6px 18px rgba(0,0,0,0.45)",
                    }}
                  />
                )}

                <Avatar msg={m} />
                {unreadRow && <UnreadBadge />}

                {/* Sender */}
                <div style={{ position: "absolute", left: 212, right: 18, top: 12, display: "flex", alignItems: "center", gap: 10 }}>
                  {isActive && (
                    <svg width="90" height="60" viewBox="0 0 90 60" style={{ position: "absolute", left: 4, top: -6 }}>
                      <polygon points="0,0 90,0 40,60" fill="#7fe6ff" opacity="0.55" />
                    </svg>
                  )}
                  <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 10 }}>
                    <Envelope color={isActive ? BLUE : "#d6d6d6"} />
                    <span style={{
                      fontFamily: FONT, fontWeight: 600, fontSize: 34, lineHeight: 1,
                      color: isActive ? BLUE : "#dcdcdc", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                    }}>
                      {m.from}
                    </span>
                  </div>
                </div>
                <div style={{
                  position: "absolute", left: 212, right: 18, top: 52, height: 3,
                  background: isActive ? BLUE : "#8a8a8a",
                }} />

                {/* Subject */}
                <div style={{
                  position: "absolute", left: 210, right: 18, top: 62, bottom: 6,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: FONT, fontWeight: 600, fontSize: 40, letterSpacing: 0.5,
                  color: isActive ? "#111" : "#f2f2f2",
                  whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                }}>
                  {m.subject}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Scrollbar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          style={{ position: "absolute", left: 924, top: LIST_TOP, width: 12, height: listH, background: "rgba(90,90,90,0.8)" }}
        >
          <motion.div
            animate={{ top: thumbTop, height: thumbH }}
            transition={{ type: "spring", stiffness: 500, damping: 40 }}
            style={{ position: "absolute", left: 2, right: 2, background: "#f4f4f4" }}
          />
        </motion.div>

        </>)}

        {/* Reading view */}
        {reading && msg && (
          <ReadView msg={msg} body={bodyFor(msg)} onReply={reply} bodyRef={bodyRef} />
        )}

        {/* Key hints */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.3 }}
          style={{ position: "absolute", left: 48, top: 1000, display: "flex", gap: 22 }}
        >
          {reading ? (
            <>
              <KeyHint k="←" label="Volver" onClick={closeReader} />
            </>
          ) : (
            <>
              <KeyHint k="↵" label="Leer" onClick={() => open()} />
              <KeyHint k="C" label="Redactar" onClick={() => composeGmail()} />
              <KeyHint k="G" label={source === "gmail" ? "Mis mensajes" : "Gmail"} onClick={toggleSource} />
            </>
          )}
          <KeyHint k="ESC" label="Cerrar" />
        </motion.div>

        {/* Notice */}
        <AnimatePresence>
          {notice && (
            <motion.div
              key={notice}
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              style={{
                position: "absolute", left: 48, top: 930, padding: "8px 22px",
                background: BLUE, transform: "skewX(-12deg)", border: "3px solid #fff",
                fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 28, color: "#fff",
              }}
            >
              {notice}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ══ RIGHT STAGE: date widget ══ */}
      <div style={{ ...stage("top right"), right: 0, top: 0 }}>

        {/* Date widget */}
        <motion.div
          initial={{ opacity: 0, x: 120 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 260, damping: 24 }}
          style={{ position: "absolute", right: 30, top: 0, width: 620, height: 190 }}
        >
          <div style={{
            position: "absolute", right: 0, top: -18,
            fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 150, lineHeight: 1, letterSpacing: -6,
            color: "#1d63ff", opacity: 0.9, whiteSpace: "nowrap", userSelect: "none",
          }}>
            {WEEKDAYS[weekday]}
          </div>
          <div style={{ position: "absolute", right: 150, top: 24, display: "flex", alignItems: "flex-start", gap: 4 }}>
            <span style={{
              fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 104, lineHeight: 1, letterSpacing: -4,
              color: "#fff", WebkitTextStroke: "3px #111", paintOrder: "stroke fill",
            }}>
              {now.getDate()}/{now.getMonth() + 1}
            </span>
            <div style={{ position: "relative", width: 76, height: 66, marginTop: 14 }}>
              <svg width="76" height="66" viewBox="0 0 76 66" style={{ position: "absolute", inset: 0 }}>
                <polygon points="0,0 76,0 38,66" fill="#111" />
              </svg>
              <span style={{
                position: "absolute", left: 0, right: 0, top: 2, textAlign: "center",
                fontFamily: FONT, fontStyle: "italic", fontWeight: 800, fontSize: 30, color: "#fff",
              }}>
                {WEEKDAYS_SHORT[weekday]}
              </span>
            </div>
          </div>
          <div style={{
            position: "absolute", right: 165, top: 124,
            fontFamily: FONT, fontStyle: "italic", fontWeight: 700, fontSize: 40, lineHeight: 1,
            color: "#6ff0ff", WebkitTextStroke: "1.5px #0a1a66", paintOrder: "stroke fill", whiteSpace: "nowrap",
          }}>
            {timeOfDay(now.getHours())}
          </div>
          <div style={{ position: "absolute", right: 24, top: 42 }}>
            <Moon phase={moonPhase(now)} />
          </div>
        </motion.div>

      </div>

    </div>
  );
}
