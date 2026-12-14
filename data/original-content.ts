// ─────────────────────────────────────────────────────────────────────────────
// CONTENIDO ORIGINAL DE LA PLANTILLA (guardado como referencia)
//
// Este archivo NO se usa en la web: es una copia de todo lo que había en cada
// apartado antes de vaciarlo. Sirve para ver ejemplos de qué poner y en qué
// formato. Lo que se muestra en pantalla está en `data/portfolio.ts`.
// ─────────────────────────────────────────────────────────────────────────────

/* eslint-disable @typescript-eslint/no-unused-vars */

// ══ ABOUT ════════════════════════════════════════════════════════════════════
const ABOUT_ITEMS = [
  {
    id: "about",
    label: "ABOUT ME",
    upper: ["name: Michael Oladimeji", "age: 26", "Current Role: Senior Systems Engineer"],
    lower: "major: computer science",
  },
  {
    id: "funfact",
    label: "FUN FACT ABOUT ME",
    upper: [
      "I love just making stuff -- dosn't have to be particularly meaningful at all, just has to be fun (:",
      "I also enjoy sports, videography, video games and art.",
    ],
    lower: "facts about me",
  },
  {
    id: "weirdfact",
    label: "WEIRD FACT ABOUT ME",
    upper: [
      "I sometimes get lost in coding or creating -- before I know It, I havn't left my house in days.",
      "I've never even played the actual game that this entire website is based off.",
    ],
    lower: "Weird facts about me",
  },
];

// ══ RESUME ═══════════════════════════════════════════════════════════════════
const RESUME_ITEMS = [
  { id: "i",   badge: "I",   title: "EDUCATION",   subtitle: "University / Certifications", rank: 3 },
  { id: "ii",  badge: "II",  title: "SKILLS",       subtitle: "Frontend / Backend / Cloud",  rank: 4 },
  { id: "iii", badge: "III", title: "PROJECTS",     subtitle: "Featured Work",               rank: 5 },
  { id: "iv",  badge: "IV",  title: "EXPERIENCE",   subtitle: "Internships / Roles",         rank: 2 },
];

// Summary shown in right panel by default
const SUMMARY_PANELS = [
  {
    index: "01", title: "EDUCATION LOG", progress: "UCC",
    rows: [
      { index: "01", title: "BSc Computer Science — UCC",       status: "Complete"  },
      { index: "02", title: "AWS Solutions Architect Associate", status: "Certified" },
      { index: "03", title: "Microsoft Azure Fundamentals",      status: "Certified" },
      { index: "04", title: "ISTQB Certified Tester Foundation", status: "Certified" },
      { index: "05", title: "Java SE 8 Programmer — Oracle",     status: "Certified" },
    ],
    bottom: { title: "COURSEWORK", bullets: [
      "- Data Structures & Algorithms, Operating Systems",
      "- Artificial Intelligence, Software Engineering",
      "- Cloud Computing, Networking, Functional Programming",
    ]},
  },
  {
    index: "02", title: "SKILL TREE", progress: "MAX",
    rows: [
      { index: "BE", title: "Java · Spring Boot · Python · Node · Kafka", status: "Expert" },
      { index: "FE", title: "TypeScript · Angular · JavaScript",           status: "Expert" },
      { index: "DB", title: "MongoDB · NoSQL · SQL",                       status: "Strong" },
      { index: "CL", title: "AWS · Azure · Docker · Microservices",        status: "Strong" },
      { index: "QA", title: "Jest · JUnit · Integration · E2E Testing",    status: "Strong" },
    ],
    bottom: { title: "ALSO PROFICIENT IN", bullets: [
      "- LangGraph · Langfuse · Weaviate · RAG / Vector Search",
      "- Git · Agile · Jira · CI/CD Pipelines",
      "- OOP · Distributed Systems · Full-Stack Architecture",
    ]},
  },
  {
    index: "03", title: "PROJECT LOG", progress: "2",
    rows: [
      { index: "01", title: "LockedIN — Pomodoro / Gaming Learning App", status: "In Dev"  },
      { index: "02", title: "Emotional — Facial & Body Emotion Analysis", status: "03/2022" },
    ],
    bottom: { title: "LOCKEDIN FEATURES", bullets: [
      "- Spotify integration · Group chat learning · Stat tracker",
      "- JWT auth · In-app purchases · Unlockable gaming system",
      "- Stack: Full-stack, in active development",
    ]},
  },
  {
    index: "04", title: "EXPERIENCE LOG", progress: "4",
    rows: [
      { index: "01", title: "Senior Systems Engineer — Mphasis HPE", status: "Current" },
      { index: "02", title: "Freelance Software Developer",           status: "2yr"     },
      { index: "03", title: "Associate Consultant — Version1",        status: "1yr"     },
      { index: "04", title: "Software Eng Intern — McAfee",           status: "6mo"     },
    ],
    bottom: { title: "HIGHLIGHTS", bullets: [
      "- OAuth/UAA auth · AI platform engineering (RAG/LangGraph)",
      "- Enterprise Spring Boot microservices · Global Trade compliance",
      "- Full-stack Agile delivery across fintech, security & SaaS",
    ]},
  },
];

// Full expanded detail per card — shown when Enter/→ pressed
const EXPANDED_PANELS = [
  {
    title: "EDUCATION — FULL DETAIL",
    sections: [
      {
        heading: "BSc Computer Science — University College Cork",
        date: "08/2018 – 11/2022",
        bullets: [
          "Major in Computer Science",
          "Relevant coursework: Data Structures & Algorithms, Operating Systems, Artificial Intelligence, Software Engineering, OOP, Cloud Computing, Networking, Functional Programming",
        ],
      },
      {
        heading: "CERTIFICATIONS",
        date: "",
        bullets: [
          "AWS Solutions Architect Associate",
          "Microsoft Azure Fundamentals",
          "ISTQB Certified Tester Foundation",
          "Java SE 8 Programmer — Oracle Certified Associate",
        ],
      },
    ],
  },
  {
    title: "SKILLS — FULL DETAIL",
    sections: [
      {
        heading: "LANGUAGES & FRAMEWORKS",
        date: "",
        bullets: [
          "Java · Python · JavaScript · TypeScript · Spring Boot · Node · Angular · Kafka",
          "LangGraph · Langfuse · Weaviate · RAG / Vector Search",
        ],
      },
      {
        heading: "CLOUD & INFRASTRUCTURE",
        date: "",
        bullets: [
          "AWS · Azure · Docker · Microservices · Distributed Systems",
          "Jest · JUnit · Unit / Integration / E2E Testing · CI/CD · Git · Agile · Jira",
        ],
      },
      {
        heading: "DATABASES",
        date: "",
        bullets: ["MongoDB · NoSQL · SQL"],
      },
    ],
  },
  {
    title: "PROJECTS — FULL DETAIL",
    sections: [
      {
        heading: "LockedIN",
        date: "In Development",
        bullets: [
          "Pomodoro application for incremental learning using an unlockable gaming-style system",
          "Spotify integration, group chat learning, statistic tracker, JWT auth, in-app purchases for unlockables",
        ],
      },
      {
        heading: "Emotional",
        date: "03/2022",
        bullets: [
          "Facial and body emotion analysis project using Python, TensorFlow, NumPY and PyTorch",
          "Multi-model application using neural networks for real-time emotion classification",
        ],
      },
    ],
  },
  {
    title: "EXPERIENCE — FULL DETAIL",
    sections: [
      {
        heading: "Senior Systems Engineer — Mphasis HPE",
        date: "01/2025 – Present · Dublin",
        bullets: [
          "Engineered enterprise-scale auth features in Java Spring Boot microservices; owned initiatives from investigation through production rollout",
          "Led remediation of OAuth/UAA auth failure flows; implemented centralized error handling, timeout recovery, redirect workflows",
          "Designed Global Trade compliance validation: RPL enforcement workflows, resilient retry/error-handling, audit/SEL logging pipelines",
          "Transitioned into AI platform engineering — built AI-powered support system using Python, Docker, MongoDB, Weaviate, LangGraph, Langfuse",
        ],
      },
      {
        heading: "Freelance Software Developer",
        date: "09/2023 – 01/2025 · Dublin",
        bullets: [
          "Delivered web applications and e-commerce platforms using JavaScript, Java Spring Boot, Vue.js",
          "Integrated third-party APIs and payment gateways; provided ongoing support and maintenance",
        ],
      },
      {
        heading: "Associate Consultant — Version1",
        date: "10/2022 – 10/2023 · Dublin",
        bullets: [
          "Full-stack development on enterprise application using Java, Angular, SQL in Agile environment",
          "Designed scalable APIs and background workers for farmland management platform serving thousands of daily users",
          "CI/CD pipeline integration, code reviews, load/stress testing, unit/integration/e2e testing",
        ],
      },
      {
        heading: "Software Engineering Intern — McAfee",
        date: "02/2021 – 08/2021 · Cork",
        bullets: [
          "Globalized cloud-based solutions using AWS; implemented multi-region support reducing latency by 30%",
          "Developed Python automation scripts cutting manual tasks and boosting team productivity by 20%",
        ],
      },
    ],
  },
];

// ══ GITHUB ═══════════════════════════════════════════════════════════════════
const GITHUB = {
  id: "github",
  label: "GITHUB",
  icon: "🐙",
  barIcon: "/images/icon1.png",
  href: "https://github.com/mikedimeji",
  handle: "@mikedimeji",
  stats: [
    { tag: "REP", value: "—", color: "#6e40c9" },
    { tag: "STR", value: "—", color: "#f1e05a" },
  ],
  links: [
    { label: "GITHUB PROFILE", url: "https://github.com/mikedimeji" },
  ],
};

// ══ SOCIALS ══════════════════════════════════════════════════════════════════
const SOCIALS = [
  {
    id: "instagram",
    label: "INSTAGRAM",
    icon: "📷",
    barIcon: "/images/icon1.png",
    href: "https://www.instagram.com/prig.hts",
    handle: "@prig.hts",
    stats: [
      { tag: "FOL", value: "—", color: "#e1306c" },
      { tag: "PST", value: "—", color: "#f77737" },
    ],
    links: [
      { label: "PROFILE", url: "https://www.instagram.com/prig.hts?igsh=cWkzdDZidGFwczIy" },
    ],
  },
  {
    id: "linkedin",
    label: "LINKEDIN",
    icon: "💼",
    barIcon: "/images/icon2.png",
    href: "https://www.linkedin.com/in/michael-oladimeji-a284411b7/",
    handle: "Michael Oladimeji",
    stats: [
      { tag: "CON", value: "—", color: "#0077b5" },
      { tag: "EXP", value: "4+", color: "#00a0dc" },
    ],
    links: [
      { label: "PROFILE",    url: "https://www.linkedin.com/in/michael-oladimeji-a284411b7/" },
    ],
  },
  {
    id: "youtube",
    label: "YOUTUBE",
    icon: "🎬",
    barIcon: "/images/icon3.png",
    href: "https://www.youtube.com/@plagedrights2121",
    handle: "@plagedrights2121",
    stats: [
      { tag: "SUB", value: "—", color: "#ff0000" },
      { tag: "VID", value: "—", color: "#ff4444" },
    ],
    links: [
      { label: "CHANNEL", url: "https://www.youtube.com/@plagedrights2121" },
    ],
  },
];

// ══ SIDE PROJECTS ════════════════════════════════════════════════════════════
// La pantalla solo mostraba: "COMING SOON" / "SIDE PROJECTS LOADING_"

export {};
