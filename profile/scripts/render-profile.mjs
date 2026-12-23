import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const profileDir = join(root, "profile");
const cardsDir = join(profileDir, "cards");
const config = JSON.parse(await readFile(join(profileDir, "config.json"), "utf8"));
const data = JSON.parse(await readFile(join(profileDir, "data/github.json"), "utf8"));
const heroBgBuffer = null;
void heroBgBuffer;

const LANGS = ["en", "tr"];

// Seamless GitHub Dark canvas (#0d1117)
const P = {
  bg: "#0d1117",
  subtleLine: "#212a38",
  text: "#f3f6fb",
  secondary: "#c4cfde",
  muted: "#8b9ab0",
  gold: "#e7c888",
  goldSoft: "#f6e5c0",
  cyan: "#58c4dc",
  cobalt: "#6d9bff",
  emerald: "#4fd1a5",
  iris: "#9f90ff",
  slate: "#7d8fa8",
};

const LANG_COLORS = [P.gold, P.cyan, P.cobalt, P.emerald, P.iris, P.slate];

const I18N = {
  en: {
    rotLines: [
      "Software Engineering Student · Fırat University",
      "C · C++ · Python · Java · Dart · Flutter · SQL",
      "Open-Source Builder · Web, Mobile & AI",
    ],
    aboutHeading: "About",
    aboutLead:
      "I am a Software Engineering student at **Fırat University**, focused on writing clear, maintainable software and building open-source learning resources across core engineering disciplines.",
    aboutBullets: [
      "**Core Focus:** Systems programming (`C`, `C++`), full-stack web (`HTML`, `CSS`, `JavaScript`, `PHP`), mobile (`Dart`, `Flutter`), relational databases (`SQL`, `MySQL`), and applied **AI / LLMs / RAG**.",
      "**How I Work:** Linux-first workflow with clean Git history, reproducible repositories, and practical documentation built for real users and learners.",
      "**Connect:** Explore my repositories on [GitHub](https://github.com/ali-3450coder) or reach out via [LinkedIn](https://www.linkedin.com/in/muhammed-ali3450/).",
    ],
    waveHeading: "Live Activity Waveform",
    waveSub: "Last 26 weeks · real GitHub contribution cadence",
    peakWeek: "Peak",
    activeWeeks: "Active",
    latestLabel: "LATEST",
    langHeading: "Language Breakdown",
    langSub: "Source code across",
    publicRepos: "public repositories",
    skillsHeading: "Technical Skills",
    domainCol: "Domain",
    techCol: "Technologies",
    reposHeading: "Repositories",
    colProject: "Project",
    colOverview: "Overview",
    colLang: "Stack",
    colStars: "Stars",
    colUpdated: "Updated",
    noDesc: "Open-source repository",
    switchHtml: `<strong>English</strong> &nbsp;·&nbsp; <a href="README.tr.md">Türkçe</a>`,
    footerSub: "Synced automatically via GitHub Actions",
    orderNote: "Order managed via <code>profile/config.json → projects.repoOrder</code>",
  },
  tr: {
    rotLines: [
      "Yazılım Mühendisliği Öğrencisi · Fırat Üniversitesi",
      "C · C++ · Python · Java · Dart · Flutter · SQL",
      "Açık Kaynak Geliştirici · Web, Mobil & Yapay Zekâ",
    ],
    aboutHeading: "Hakkımda",
    aboutLead:
      "**Fırat Üniversitesi** Yazılım Mühendisliği öğrencisiyim. Temiz, sürdürülebilir yazılımlar geliştirmeye ve temel mühendislik disiplinlerinde açık kaynak eğitim kaynakları üretmeye odaklanıyorum.",
    aboutBullets: [
      "**Odak Alanlarım:** Sistem programlama (`C`, `C++`), web geliştirme (`HTML`, `CSS`, `JavaScript`, `PHP`), mobil (`Dart`, `Flutter`), ilişkisel veritabanları (`SQL`, `MySQL`) ve uygulamalı **AI / LLMs / RAG**.",
      "**Çalışma Tarzım:** Linux odaklı geliştirme ortamı, düzenli Git geçmişi, tekrarlanabilir projeler ve doğrudan kullanıma dönük sade dokümantasyon.",
      "**İletişim:** Projelerimi [GitHub](https://github.com/ali-3450coder) üzerinden inceleyebilir veya [LinkedIn](https://www.linkedin.com/in/muhammed-ali3450/) üzerinden ulaşabilirsiniz.",
    ],
    waveHeading: "Canlı Aktivite Dalgası",
    waveSub: "Son 26 hafta · gerçek GitHub katkı ritmi",
    peakWeek: "Zirve",
    activeWeeks: "Aktif",
    latestLabel: "SON",
    langHeading: "Dil Dağılımı",
    langSub: "Kaynak kod dağılımı ·",
    publicRepos: "açık repo",
    skillsHeading: "Teknik Yetkinlikler",
    domainCol: "Alan",
    techCol: "Teknolojiler",
    reposHeading: "Tüm Repolarım",
    colProject: "Proje",
    colOverview: "Açıklama",
    colLang: "Dil",
    colStars: "Yıldız",
    colUpdated: "Güncelleme",
    noDesc: "Açık kaynak depo",
    switchHtml: `<a href="README.md">English</a> &nbsp;·&nbsp; <strong>Türkçe</strong>`,
    footerSub: "GitHub Actions ile otomatik güncellenir",
    orderNote: "Sıralama <code>profile/config.json → projects.repoOrder</code> üzerinden yönetilir",
  },
};

// Compact, uniform, CV-grade flat-square Shields.io badges (normal ~22px height, never blown up!)
const SKILL_BADGES = {
  C: { label: "C", logo: "c", logoColor: "A8B9CC", bg: "161b22" },
  "C++": { label: "C%2B%2B", logo: "cplusplus", logoColor: "659AD2", bg: "161b22" },
  Python: { label: "Python", logo: "python", logoColor: "FFD43B", bg: "161b22" },
  Java: { label: "Java", logo: "openjdk", logoColor: "E76F00", bg: "161b22" },
  Dart: { label: "Dart", logo: "dart", logoColor: "00B4AB", bg: "161b22" },
  PHP: { label: "PHP", logo: "php", logoColor: "AEB2D5", bg: "161b22" },
  JavaScript: { label: "JavaScript", logo: "javascript", logoColor: "F7DF1E", bg: "161b22" },
  Flutter: { label: "Flutter", logo: "flutter", logoColor: "54C5F8", bg: "161b22" },
  HTML: { label: "HTML", logo: "html5", logoColor: "E34F26", bg: "161b22" },
  CSS: { label: "CSS", logo: "css", logoColor: "6699CC", bg: "161b22" },
  SQL: { label: "SQL", logo: "", logoColor: "white", bg: "1e3a5f" },
  MySQL: { label: "MySQL", logo: "mysql", logoColor: "4479A1", bg: "161b22" },
  Linux: { label: "Linux", logo: "linux", logoColor: "FCC624", bg: "161b22" },
  Git: { label: "Git", logo: "git", logoColor: "F05032", bg: "161b22" },
  GitHub: { label: "GitHub", logo: "github", logoColor: "F0F6FC", bg: "161b22" },
  AI: { label: "AI", logo: "", logoColor: "white", bg: "3b2f1e" },
  LLMs: { label: "LLMs", logo: "", logoColor: "white", bg: "2b2447" },
  RAG: { label: "RAG", logo: "", logoColor: "white", bg: "1b3a34" },
  PLpgSQL: { label: "SQL", logo: "", logoColor: "white", bg: "1e3a5f" },
};

function badgeImg(name, h = 22, anchor = "") {
  const b = SKILL_BADGES[name];
  const openA = anchor ? `<a href="${anchor}">` : "";
  const closeA = anchor ? `</a>` : "";
  if (!b) {
    return `${openA}<img src="https://img.shields.io/badge/Docs-212a38?style=flat-square" alt="Docs" height="${h}" />${closeA}`;
  }
  const logoPart = b.logo ? `&amp;logo=${b.logo}&amp;logoColor=${b.logoColor}` : "";
  return `${openA}<img src="https://img.shields.io/badge/${b.label}-${b.bg}?style=flat-square${logoPart}" alt="${esc(name)}" height="${h}" />${closeA}`;
}

function esc(v) {
  return String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function truncate(s, max) {
  const str = String(s ?? "").trim();
  return str.length <= max ? str : `${str.slice(0, max - 1).trimEnd()}…`;
}

function fmtDate(iso) {
  return String(iso || "").slice(0, 10);
}

function fmtMonth(iso) {
  return String(iso || "").slice(0, 7);
}

function fmtMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ---------------------------------------------------------------------------
// 1. BORDERLESS ANIMATED VECTOR RAVEN & ECLIPSED PLANET HERO (920×310)
// ---------------------------------------------------------------------------
function renderRavenWing(side) {
  const isLeft = side === "left";
  const rimId = isLeft ? "wingRimGold" : "wingRimCyan";
  const faceHi = isLeft ? "#2b3547" : "#1f2a3a";
  const faceMid = isLeft ? "#1c2432" : "#151d29";
  const faceDark = isLeft ? "#11161f" : "#0d121a";
  const tipGlow = isLeft ? P.goldSoft : "#9ae9f7";
  const edgeCol = isLeft ? P.gold : P.cyan;

  // Drawn facing outward to the RIGHT; left wing is mirrored cleanly around x=0
  const mirror = isLeft ? `transform="scale(-1,1)"` : "";
  return `<g ${mirror}>
    <!-- 6 razor-sharp sculpted primary flight feathers -->
    <path d="M 6 -16 C 38 -36, 86 -66, 144 -92 C 128 -64, 104 -40, 72 -22 L 16 -4 Z" fill="${faceHi}" stroke="${edgeCol}" stroke-opacity="0.38" stroke-width="0.85" />
    <path d="M 14 -10 C 50 -28, 96 -50, 154 -66 C 132 -44, 102 -26, 68 -10 L 18 2 Z" fill="${faceMid}" stroke="${edgeCol}" stroke-opacity="0.26" stroke-width="0.7" />
    <path d="M 16 -2 C 52 -16, 98 -32, 148 -36 C 122 -20, 92 -6, 60 6 L 18 10 Z" fill="${faceHi}" stroke="${edgeCol}" stroke-opacity="0.22" stroke-width="0.7" />
    <path d="M 16 5 C 48 -4, 88 -10, 132 -6 C 108 8, 80 18, 52 20 L 16 17 Z" fill="${faceMid}" stroke="${edgeCol}" stroke-opacity="0.18" stroke-width="0.6" />
    <path d="M 14 13 C 42 10, 74 12, 108 22 C 86 30, 62 34, 38 30 L 12 22 Z" fill="${faceDark}" stroke="${edgeCol}" stroke-opacity="0.15" stroke-width="0.6" />
    <path d="M 10 19 C 32 22, 56 26, 80 38 C 60 43, 42 42, 24 36 L 8 27 Z" fill="${faceDark}" stroke="${edgeCol}" stroke-opacity="0.12" stroke-width="0.6" />

    <!-- Layered sculptural covert wing armor (3D chamfered bevels) -->
    <path d="M 6 -16 C 32 -30, 66 -44, 100 -56 C 82 -34, 62 -16, 36 -4 L 10 2 Z" fill="${faceMid}" opacity="0.95" />
    <path d="M 10 -12 C 30 -22, 56 -30, 78 -36 C 62 -18, 44 -6, 22 2 Z" fill="${faceHi}" opacity="0.9" />
    <path d="M 14 -3 C 36 -8, 58 -10, 76 -8 C 56 2, 36 8, 16 10 Z" fill="${faceDark}" opacity="0.92" />

    <!-- Leading-edge rim light + animated travelling sheen -->
    <path d="M 6 -16 C 38 -36, 86 -66, 144 -92" fill="none" stroke="url(#${rimId})" stroke-width="2" stroke-linecap="round" />
    <path d="M 6 -16 C 38 -36, 86 -66, 144 -92" fill="none" stroke="${tipGlow}" stroke-width="2.4" stroke-linecap="round" class="wingSheen" />
    <path d="M 14 -10 C 50 -28, 96 -50, 154 -66" fill="none" stroke="${tipGlow}" stroke-opacity="0.5" stroke-width="1" stroke-linecap="round" />
    <path d="M 16 -2 C 52 -16, 98 -32, 148 -36" fill="none" stroke="${tipGlow}" stroke-opacity="0.34" stroke-width="0.9" stroke-linecap="round" />
  </g>`;
}

function renderHero(lang) {
  const t = I18N[lang];
  const W = 920;
  const H = 310;
  const eyebrow = config.eyebrow[lang];
  const px = 716;
  const py = 156;
  const pr = 104;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(config.name)} — ${esc(config.role[lang])}">
  <defs>
    <radialGradient id="planetBody" cx="34%" cy="32%" r="72%">
      <stop offset="0%" stop-color="#1b2434" />
      <stop offset="48%" stop-color="#0e141e" />
      <stop offset="100%" stop-color="#06090e" />
    </radialGradient>
    <radialGradient id="ambientGold" cx="68%" cy="34%" r="28%">
      <stop offset="0%" stop-color="${P.gold}" stop-opacity="0.24" />
      <stop offset="55%" stop-color="${P.gold}" stop-opacity="0.06" />
      <stop offset="100%" stop-color="${P.bg}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="ambientCyan" cx="84%" cy="66%" r="28%">
      <stop offset="0%" stop-color="${P.cyan}" stop-opacity="0.24" />
      <stop offset="55%" stop-color="${P.cyan}" stop-opacity="0.06" />
      <stop offset="100%" stop-color="${P.bg}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="eclipseRim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${P.goldSoft}" stop-opacity="0.98" />
      <stop offset="32%" stop-color="${P.gold}" stop-opacity="0.72" />
      <stop offset="52%" stop-color="#1e293b" stop-opacity="0.18" />
      <stop offset="76%" stop-color="${P.cyan}" stop-opacity="0.75" />
      <stop offset="100%" stop-color="#a5f3fc" stop-opacity="0.98" />
    </linearGradient>
    <linearGradient id="wingRimGold" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.gold}" stop-opacity="0.35" />
      <stop offset="60%" stop-color="${P.goldSoft}" stop-opacity="0.98" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.95" />
    </linearGradient>
    <linearGradient id="wingRimCyan" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.cyan}" stop-opacity="0.35" />
      <stop offset="60%" stop-color="#8cf0fa" stop-opacity="0.95" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.9" />
    </linearGradient>
    <linearGradient id="horizonWave" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.gold}" stop-opacity="0" />
      <stop offset="38%" stop-color="${P.goldSoft}" stop-opacity="0.92" />
      <stop offset="68%" stop-color="${P.cyan}" stop-opacity="0.90" />
      <stop offset="100%" stop-color="${P.cyan}" stop-opacity="0" />
    </linearGradient>
    <filter id="rimBloom" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="4.5" result="blur" />
      <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes ravenHover {
        0%, 100% { transform: translate(${px}px, ${py + 4}px); }
        50% { transform: translate(${px}px, ${py - 6}px); }
      }
      @keyframes flapLeft {
        0%, 100% { transform: rotate(2.5deg); }
        50% { transform: rotate(-6.5deg); }
      }
      @keyframes flapRight {
        0%, 100% { transform: rotate(-2.5deg); }
        50% { transform: rotate(6.5deg); }
      }
      @keyframes tailSway {
        0%, 100% { transform: rotate(-1.8deg); }
        50% { transform: rotate(1.8deg); }
      }
      @keyframes wingShimmer {
        0% { stroke-dashoffset: 220; opacity: 0.25; }
        50% { opacity: 0.95; }
        100% { stroke-dashoffset: 0; opacity: 0.25; }
      }
      @keyframes rimOrbit {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes coronaA { 0%, 100% { opacity: 0.52; } 50% { opacity: 1; } }
      @keyframes coronaB { 0%, 100% { opacity: 1; } 50% { opacity: 0.48; } }
      @keyframes waveGlide { 0% { transform: translateX(-380px); } 100% { transform: translateX(960px); } }
      @keyframes dustDrift {
        0% { transform: translate(0px, 12px); opacity: 0; }
        25% { opacity: 0.9; }
        75% { opacity: 0.7; }
        100% { transform: translate(12px, -30px); opacity: 0; }
      }
      @keyframes eyeGlint { 0%, 40%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
      @keyframes rotA {
        0%, 28% { opacity: 1; transform: translateY(0); }
        33%, 96% { opacity: 0; transform: translateY(-6px); }
        100% { opacity: 1; transform: translateY(0); }
      }
      @keyframes rotB {
        0%, 30% { opacity: 0; transform: translateY(6px); }
        35%, 62% { opacity: 1; transform: translateY(0); }
        67%, 100% { opacity: 0; transform: translateY(-6px); }
      }
      @keyframes rotC {
        0%, 64% { opacity: 0; transform: translateY(6px); }
        69%, 95% { opacity: 1; transform: translateY(0); }
        100% { opacity: 0; transform: translateY(-6px); }
      }
      @keyframes lineShine { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
      .ravenRoot { animation: ravenHover 4.4s ease-in-out infinite; }
      .wingL { transform-box: view-box; transform-origin: -8px -10px; animation: flapLeft 4.4s ease-in-out infinite; }
      .wingR { transform-box: view-box; transform-origin: 8px -10px; animation: flapRight 4.4s ease-in-out infinite; }
      .tailGroup { transform-box: view-box; transform-origin: 0px 30px; animation: tailSway 4.4s ease-in-out infinite; }
      .wingSheen { stroke-dasharray: 56 164; animation: wingShimmer 4.4s ease-in-out infinite; }
      .eclipseSpin { transform-origin: ${px}px ${py}px; animation: rimOrbit 24s linear infinite; }
      .cA { animation: coronaA 5.2s ease-in-out infinite; }
      .cB { animation: coronaB 6.1s ease-in-out infinite; }
      .wave { animation: waveGlide 6.5s ease-in-out infinite; }
      .d1 { animation: dustDrift 4.8s ease-in-out infinite; }
      .d2 { animation: dustDrift 6.2s ease-in-out 1.2s infinite; }
      .d3 { animation: dustDrift 5.5s ease-in-out 2.5s infinite; }
      .d4 { animation: dustDrift 6.8s ease-in-out 0.6s infinite; }
      .eye { animation: eyeGlint 3.6s ease-in-out infinite; }
      .rA { animation: rotA 12s ease-in-out infinite; }
      .rB { animation: rotB 12s ease-in-out infinite; }
      .rC { animation: rotC 12s ease-in-out infinite; }
      .shine { animation: lineShine 3.2s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        .ravenRoot, .wingL, .wingR, .tailGroup, .wingSheen, .eclipseSpin, .cA, .cB, .wave, .d1, .d2, .d3, .d4, .eye, .rA, .rB, .rC, .shine { animation: none !important; }
        .ravenRoot { transform: translate(${px}px, ${py}px) !important; }
        .rA { opacity: 1 !important; transform: none !important; }
        .rB, .rC { opacity: 0 !important; }
      }
    </style>
  </defs>

  <rect width="${W}" height="${H}" fill="${P.bg}" />

  <!-- Subtle atmospheric scatter around eclipsed planet -->
  <rect width="${W}" height="${H}" fill="url(#ambientGold)" class="cA" />
  <rect width="${W}" height="${H}" fill="url(#ambientCyan)" class="cB" />

  <!-- Rising starlight embers (kept clear of left typography!) -->
  <g>
    <circle cx="566" cy="112" r="1.4" fill="${P.goldSoft}" class="d1" />
    <circle cx="604" cy="218" r="1.2" fill="${P.gold}" class="d3" />
    <circle cx="838" cy="96" r="1.5" fill="${P.cyan}" class="d2" />
    <circle cx="868" cy="224" r="1.3" fill="${P.cyan}" class="d4" />
    <circle cx="486" cy="78" r="1.2" fill="${P.goldSoft}" class="d2" />
    <circle cx="448" cy="248" r="1.2" fill="${P.cyan}" class="d1" />
    <circle cx="528" cy="264" r="1.3" fill="${P.goldSoft}" class="d3" />
  </g>

  <!-- Eclipsed Obsidian Planet (NO rune ring, pure sleek celestial sphere!) -->
  <g>
    <circle cx="${px}" cy="${py}" r="${pr}" fill="url(#planetBody)" />
    <!-- Subtle inner planetary shadow crescent -->
    <circle cx="${px + 10}" cy="${py + 8}" r="${pr - 6}" fill="#05070b" opacity="0.58" />
    <!-- Slowly rotating dual-temperature eclipse rim glow -->
    <g class="eclipseSpin" filter="url(#rimBloom)">
      <circle cx="${px}" cy="${py}" r="${pr}" fill="none" stroke="url(#eclipseRim)" stroke-width="2.4" />
    </g>
    <circle cx="${px}" cy="${py}" r="${pr}" fill="none" stroke="url(#eclipseRim)" stroke-width="1.2" opacity="0.82" />
  </g>

  <!-- ANIMATED SCULPTURAL OBSIDIAN RAVEN (soaring wings + hover + tail + rim shimmer) -->
  <g class="ravenRoot">
    <!-- 5 distinct fanned obsidian tail feathers -->
    <g class="tailGroup">
      <polygon points="0,26 -38,88 -20,82" fill="#131924" stroke="${P.gold}" stroke-opacity="0.32" stroke-width="0.7" />
      <polygon points="0,26 -20,82 -10,98 0,92" fill="#212b3d" stroke="${P.gold}" stroke-opacity="0.22" stroke-width="0.6" />
      <polygon points="0,26 -9,94 0,104 9,94" fill="#1a2333" stroke="#7d90aa" stroke-opacity="0.28" stroke-width="0.7" />
      <polygon points="0,26 20,82 10,98 0,92" fill="#101722" stroke="${P.cyan}" stroke-opacity="0.22" stroke-width="0.6" />
      <polygon points="0,26 38,88 20,82" fill="#0d131c" stroke="${P.cyan}" stroke-opacity="0.32" stroke-width="0.7" />
    </g>

    <!-- Independent animated soaring wings -->
    <g class="wingL">${renderRavenWing("left")}</g>
    <g class="wingR">${renderRavenWing("right")}</g>

    <!-- Sharp faceted obsidian chest & broad shoulders -->
    <polygon points="0,-32 -22,-18 -16,12 0,44" fill="#242e40" />
    <polygon points="0,-32 22,-18 16,12 0,44" fill="#101620" />
    <polygon points="0,-24 -12,-14 -7,14 0,34" fill="#2e3a4f" opacity="0.62" />
    <polygon points="0,-24 12,-14 7,14 0,34" fill="#17202e" opacity="0.72" />
    <!-- Sternum crest ridge + rim lights -->
    <line x1="0" y1="-30" x2="0" y2="42" stroke="#b8c7dc" stroke-opacity="0.36" stroke-width="0.9" />
    <path d="M -22 -18 L -16 12 L 0 44" fill="none" stroke="${P.gold}" stroke-opacity="0.62" stroke-width="1.1" />
    <path d="M 22 -18 L 16 12 L 0 44" fill="none" stroke="${P.cyan}" stroke-opacity="0.62" stroke-width="1.1" />

    <!-- Layered corvid collar / ruff -->
    <polygon points="-14,-20 0,-9 14,-20 9,-34 0,-38 -9,-34" fill="#1a2230" />
    <polygon points="-14,-20 0,-9 0,-38 -9,-34" fill="#283346" />

    <!-- Fierce sculpted profile raven head + swept crown + hooked corvid beak -->
    <path d="M -11 -32 C -14 -44, -6 -55, 6 -54 C 12 -54, 17 -48, 22 -44 C 31 -42, 37 -39, 41 -33 C 33 -35, 25 -35, 19 -35 C 16 -29, 10 -24, 1 -23 C -5 -23, -9 -26, -11 -32 Z" fill="#18202e" />
    <!-- Swept-back obsidian crest feather -->
    <polygon points="-6,-50 -16,-54 -10,-43" fill="#222d40" />
    <!-- Brow ridge facet + warm/cool head rim -->
    <path d="M -14 -52 L -6 -53 C 2 -55, 10 -53, 18 -46" fill="none" stroke="${P.goldSoft}" stroke-opacity="0.88" stroke-width="1.3" stroke-linecap="round" />
    <path d="M 18 -46 C 28 -43, 36 -40, 41 -33" fill="none" stroke="${P.cyan}" stroke-opacity="0.92" stroke-width="1.25" stroke-linecap="round" />
    <line x1="18" y1="-39" x2="34" y2="-35" stroke="#8cf0fa" stroke-opacity="0.4" stroke-width="0.8" />
    <!-- Focused glowing eye -->
    <polygon points="8,-43 14,-44 13,-40 9,-39" fill="${P.cyan}" class="eye" />
    <circle cx="11" cy="-41.5" r="1" fill="#ffffff" />
  </g>

  <!-- Seamless full-width horizon shimmer line (zero box border!) -->
  <line x1="0" y1="${H - 1}" x2="${W}" y2="${H - 1}" stroke="${P.subtleLine}" stroke-width="1" />
  <rect x="0" y="${H - 2}" width="360" height="2" fill="url(#horizonWave)" class="wave" />

  <!-- Clean, open left identity stack -->
  <g transform="translate(26, 0)">
    <path d="M 7 66 L 9 71.5 L 14.5 73.5 L 9 75.5 L 7 81 L 5 75.5 L -0.5 73.5 L 5 71.5 Z" fill="${P.gold}" class="shine" />
    <text x="24" y="78" class="mono" font-size="12" font-weight="600" letter-spacing="2.4" fill="${P.gold}">${esc(eyebrow)}</text>
    <text x="0" y="146" class="sans" font-size="58" font-weight="800" letter-spacing="-1.8" fill="${P.text}">${esc(config.name)}</text>
    <g>
      <text x="2" y="182" class="sans rA" font-size="18.5" font-weight="500" fill="${P.secondary}">${esc(t.rotLines[0])}</text>
      <text x="2" y="182" class="sans rB" font-size="18.5" font-weight="500" fill="${P.secondary}">${esc(t.rotLines[1])}</text>
      <text x="2" y="182" class="sans rC" font-size="18.5" font-weight="500" fill="${P.secondary}">${esc(t.rotLines[2])}</text>
    </g>
    <text x="2" y="210" class="mono" font-size="13.5" fill="${P.muted}">${esc(config.handle)}</text>
    <g transform="translate(2, 240)">
      <rect x="0" y="0" width="22" height="22" rx="4" fill="${P.text}" />
      <text x="11" y="16" text-anchor="middle" class="sans" font-size="13" font-weight="800" fill="${P.bg}">in</text>
      <text x="32" y="16" class="sans" font-size="15.5" font-weight="600" fill="${P.text}">LinkedIn</text>
      <text x="103" y="16" class="sans" font-size="14" fill="${P.cyan}">↗</text>
      <line x1="32" y1="22" x2="114" y2="22" stroke="url(#horizonWave)" stroke-width="1.5" class="shine" />
    </g>
  </g>
</svg>\n`;
}

// ---------------------------------------------------------------------------
// 2. BORDERLESS LIVE ACTIVITY WAVEFORM (920×178)
// ---------------------------------------------------------------------------
function renderActivityWave(lang) {
  const t = I18N[lang];
  const W = 920;
  const H = 178;

  const weeks = (data.contributions.weeks ?? []).slice(-26);
  const totals = weeks.map((w) => (w.contributionDays ?? []).reduce((s, d) => s + (d.contributionCount || 0), 0));
  const safeTotals = totals.length >= 2 ? totals : [0, 0];
  const maxVal = Math.max(1, ...safeTotals);
  const activeCount = safeTotals.filter((v) => v > 0).length;

  const x0 = 26;
  const x1 = W - 26;
  const topY = 58;
  const baseY = 128;
  const stepX = (x1 - x0) / Math.max(1, safeTotals.length - 1);

  const pts = safeTotals.map((v, i) => ({
    x: x0 + i * stepX,
    y: baseY - (v / maxVal) * (baseY - topY),
    v,
  }));

  let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    linePath += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  const areaPath = `${linePath} L ${x1} ${baseY} L ${x0} ${baseY} Z`;

  const latestRepos = (data.repositories ?? [])
    .filter((r) => r.name.toLowerCase() !== config.username.toLowerCase())
    .slice(0, 3)
    .map((r) => r.name);

  const dots = pts
    .filter((p) => p.v > 0)
    .map((p) => {
      const isPeak = p.v === maxVal;
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isPeak ? 4.5 : 3}" fill="${isPeak ? P.goldSoft : P.cyan}" stroke="${P.bg}" stroke-width="1.5" />`;
    })
    .join("");

  const ticks = pts
    .map((p, i) =>
      i % 4 === 0
        ? `<line x1="${p.x.toFixed(1)}" y1="${baseY}" x2="${p.x.toFixed(1)}" y2="${baseY + 5}" stroke="${P.subtleLine}" stroke-width="1" />`
        : ""
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(t.waveHeading)}">
  <defs>
    <linearGradient id="waveStroke" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.cobalt}" />
      <stop offset="48%" stop-color="${P.cyan}" />
      <stop offset="82%" stop-color="${P.emerald}" />
      <stop offset="100%" stop-color="${P.gold}" />
    </linearGradient>
    <linearGradient id="waveFill" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${P.cyan}" stop-opacity="0.28" />
      <stop offset="65%" stop-color="${P.cobalt}" stop-opacity="0.06" />
      <stop offset="100%" stop-color="${P.bg}" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="pulseTracer" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
      <stop offset="50%" stop-color="#f6e5c0" stop-opacity="0.95" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </linearGradient>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes drawTrail { from { stroke-dashoffset: 1120; } to { stroke-dashoffset: 0; } }
      @keyframes dotPulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
      @keyframes tickA { 0%, 28% { opacity: 1; } 33%, 96% { opacity: 0; } 100% { opacity: 1; } }
      @keyframes tickB { 0%, 30% { opacity: 0; } 35%, 62% { opacity: 1; } 67%, 100% { opacity: 0; } }
      @keyframes tickC { 0%, 64% { opacity: 0; } 69%, 95% { opacity: 1; } 100% { opacity: 0; } }
      .tracer { stroke-dasharray: 160 960; animation: drawTrail 5.8s linear infinite; }
      .liveDot { animation: dotPulse 2s ease-in-out infinite; }
      .tkA { animation: tickA 9s ease-in-out infinite; }
      .tkB { animation: tickB 9s ease-in-out infinite; }
      .tkC { animation: tickC 9s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        .tracer, .liveDot, .tkA, .tkB, .tkC { animation: none !important; }
        .tkA { opacity: 1 !important; }
        .tkB, .tkC { opacity: 0 !important; }
      }
    </style>
  </defs>
  <rect width="${W}" height="${H}" fill="${P.bg}" />
  <circle cx="31" cy="24" r="4" fill="${P.emerald}" class="liveDot" />
  <text x="44" y="29" class="sans" font-size="16" font-weight="700" fill="${P.text}">${esc(t.waveHeading)}</text>
  <text x="${W - 26}" y="29" text-anchor="end" class="mono" font-size="12.5" fill="${P.muted}">${esc(t.peakWeek)}: <tspan fill="${P.goldSoft}" font-weight="700">${maxVal}/wk</tspan>  ·  ${esc(t.activeWeeks)}: <tspan fill="${P.cyan}" font-weight="700">${activeCount}/${safeTotals.length} wk</tspan></text>
  <line x1="${x0}" y1="${topY}" x2="${x1}" y2="${topY}" stroke="${P.subtleLine}" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="3 6" />
  <line x1="${x0}" y1="${baseY}" x2="${x1}" y2="${baseY}" stroke="${P.subtleLine}" stroke-width="1" />
  ${ticks}
  <path d="${areaPath}" fill="url(#waveFill)" />
  <path d="${linePath}" fill="none" stroke="url(#waveStroke)" stroke-width="2.6" stroke-linecap="round" />
  <path d="${linePath}" fill="none" stroke="url(#pulseTracer)" stroke-width="3.2" stroke-linecap="round" class="tracer" />
  ${dots}
  <circle r="4.8" fill="${P.goldSoft}">
    <animateMotion dur="5.8s" repeatCount="indefinite" path="${linePath}" />
  </circle>
  <text x="${x0}" y="158" class="sans" font-size="12.5" fill="${P.muted}">${esc(t.waveSub)}</text>
  <g transform="translate(${x1}, 158)" text-anchor="end">
    <text x="0" y="0" class="mono tkA" font-size="12.5" fill="${P.cyan}">${esc(t.latestLabel)}: <tspan fill="${P.text}">${esc(truncate(latestRepos[0] || "", 36))}</tspan></text>
    <text x="0" y="0" class="mono tkB" font-size="12.5" fill="${P.gold}">${esc(t.latestLabel)}: <tspan fill="${P.text}">${esc(truncate(latestRepos[1] || latestRepos[0] || "", 36))}</tspan></text>
    <text x="0" y="0" class="mono tkC" font-size="12.5" fill="${P.emerald}">${esc(t.latestLabel)}: <tspan fill="${P.text}">${esc(truncate(latestRepos[2] || latestRepos[0] || "", 36))}</tspan></text>
  </g>
</svg>\n`;
}

// ---------------------------------------------------------------------------
// 3. BORDERLESS ANIMATED LANGUAGE BAR (920×118)
// ---------------------------------------------------------------------------
function renderLanguages(lang) {
  const t = I18N[lang];
  const W = 920;
  const H = 118;
  const raw = (data.languages ?? []).filter((l) => l.size > 0);
  const top = raw.slice(0, 5);
  const other = raw.slice(5).reduce((s, l) => s + l.size, 0);
  const total = Math.max(1, data.stats.totalBytes || raw.reduce((s, l) => s + l.size, 0));

  const series = top.map((l, i) => ({
    name: l.name,
    pct: (l.size / total) * 100,
    color: LANG_COLORS[i % LANG_COLORS.length],
  }));
  if (other > 0) {
    series.push({ name: lang === "tr" ? "Diğer" : "Other", pct: (other / total) * 100, color: P.slate });
  }

  const barX = 26;
  const barW = W - 52;
  const barY = 50;
  const barH = 14;
  let cursor = barX;
  const segs = series
    .map((s) => {
      const w = (s.pct / 100) * barW;
      const el = `<rect x="${cursor.toFixed(1)}" y="${barY}" width="${Math.max(2, w - 3).toFixed(1)}" height="${barH}" rx="4" fill="${s.color}" />`;
      cursor += w;
      return el;
    })
    .join("");

  const step = barW / series.length;
  const legend = series
    .map((s, i) => {
      const lx = barX + i * step;
      return `<circle cx="${(lx + 5).toFixed(1)}" cy="91" r="4.8" fill="${s.color}" class="dotL" style="animation-delay:${(i * 0.4).toFixed(1)}s" />` +
        `<text x="${(lx + 17).toFixed(1)}" y="96" class="sans" font-size="13.5" font-weight="600" fill="${P.text}">${esc(s.name)} <tspan fill="${P.muted}" font-weight="500">${s.pct.toFixed(1)}%</tspan></text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(t.langHeading)}">
  <defs>
    <linearGradient id="barSheen" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.34" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </linearGradient>
    <clipPath id="barClip"><rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="4" /></clipPath>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes sheenPass { 0% { transform: translateX(-220px); } 100% { transform: translateX(${barW + 80}px); } }
      @keyframes dotBeat { 0%, 100% { opacity: 0.65; } 50% { opacity: 1; } }
      .sheen { animation: sheenPass 5.5s ease-in-out infinite; }
      .dotL { animation: dotBeat 3.4s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) { .sheen, .dotL { animation: none !important; opacity: 1; } }
    </style>
  </defs>
  <rect width="${W}" height="${H}" fill="${P.bg}" />
  <line x1="${barX}" y1="0.5" x2="${W - barX}" y2="0.5" stroke="${P.subtleLine}" stroke-width="1" />
  <text x="${barX}" y="33" class="sans" font-size="16" font-weight="700" fill="${P.text}">${esc(t.langHeading)}</text>
  <text x="${W - barX}" y="33" text-anchor="end" class="mono" font-size="12.5" fill="${P.muted}">${esc(fmtMb(total))} · ${esc(t.langSub)} ${data.stats.repos} ${esc(t.publicRepos)}</text>
  <g clip-path="url(#barClip)">
    ${segs}
    <rect x="${barX}" y="${barY}" width="180" height="${barH}" fill="url(#barSheen)" class="sheen" />
  </g>
  ${legend}
</svg>\n`;
}

// ---------------------------------------------------------------------------
// 4. BORDERLESS ANIMATED HORIZON FOOTER (920×78)
// ---------------------------------------------------------------------------
function renderFooter(lang) {
  const t = I18N[lang];
  const W = 920;
  const H = 78;
  const syncStamp = `${fmtDate(data.fetchedAt)} ${String(data.fetchedAt || "").slice(11, 16)} UTC`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(config.name)}">
  <defs>
    <linearGradient id="fArcG" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.gold}" stop-opacity="0" />
      <stop offset="50%" stop-color="${P.goldSoft}" stop-opacity="0.92" />
      <stop offset="100%" stop-color="${P.gold}" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="fArcC" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.cyan}" stop-opacity="0" />
      <stop offset="50%" stop-color="${P.cyan}" stop-opacity="0.9" />
      <stop offset="100%" stop-color="${P.cyan}" stop-opacity="0" />
    </linearGradient>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes arcFwd { from { stroke-dashoffset: 1020; } to { stroke-dashoffset: 0; } }
      @keyframes arcRev { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 1020; } }
      @keyframes tw { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.95; } }
      .arG { stroke-dasharray: 180 840; animation: arcFwd 6.5s linear infinite; }
      .arC { stroke-dasharray: 150 870; animation: arcRev 8.2s linear infinite; }
      .st { animation: tw 4s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) { .arG, .arC, .st { animation: none !important; } }
    </style>
  </defs>
  <rect width="${W}" height="${H}" fill="${P.bg}" />
  <circle cx="140" cy="28" r="1.4" fill="${P.goldSoft}" class="st" />
  <circle cx="790" cy="30" r="1.4" fill="${P.cyan}" class="st" style="animation-delay:1.8s" />
  <path d="M -20 84 Q 460 34 940 84" fill="none" stroke="${P.subtleLine}" stroke-width="1" />
  <path d="M -20 84 Q 460 34 940 84" fill="none" stroke="url(#fArcG)" stroke-width="2" class="arG" />
  <path d="M -20 84 Q 460 34 940 84" fill="none" stroke="url(#fArcC)" stroke-width="1.6" class="arC" />
  <text x="460" y="34" text-anchor="middle" class="sans" font-size="13.5" font-weight="600" fill="${P.text}">${esc(config.name)} · ${esc(config.institution[lang])}</text>
  <text x="460" y="55" text-anchor="middle" class="mono" font-size="11.5" fill="${P.muted}">${esc(t.footerSub)} · ${esc(syncStamp)}</text>
</svg>\n`;
}

// ---------------------------------------------------------------------------
// 5. ORDER REPOSITORIES EXACTLY BY config.projects.repoOrder
// ---------------------------------------------------------------------------
function orderedRepositories() {
  const excluded = new Set((config.projects?.exclude ?? []).map((n) => n.toLowerCase()));
  const customOrder = (config.projects?.repoOrder ?? []).map((n) => n.toLowerCase());
  const orderIndex = new Map(customOrder.map((n, i) => [n, i]));

  return (data.repositories ?? [])
    .filter((r) => !excluded.has(r.name.toLowerCase()))
    .sort((a, b) => {
      const ia = orderIndex.has(a.name.toLowerCase()) ? orderIndex.get(a.name.toLowerCase()) : Number.MAX_SAFE_INTEGER;
      const ib = orderIndex.has(b.name.toLowerCase()) ? orderIndex.get(b.name.toLowerCase()) : Number.MAX_SAFE_INTEGER;
      if (ia !== ib) return ia - ib;
      return Date.parse(b.pushedAt || b.updatedAt || 0) - Date.parse(a.pushedAt || a.updatedAt || 0);
    });
}

function buildReadme(lang, repos) {
  const t = I18N[lang];
  const githubLink = config.links.find((l) => l.id === "github")?.url || `https://github.com/${config.username}`;
  const linkedinLink = config.links.find((l) => l.id === "linkedin")?.url || "";

  // Normal-sized (24px) CV skill badge rows grouped cleanly by domain — exact confirmed skills only!
  const skillsAnchor = lang === "tr" ? "#teknik-yetkinlikler" : "#technical-skills";
  const skillRows = (config.skills ?? [])
    .map((g) => `| **${g.group[lang]}** | ${g.items.map((item) => badgeImg(item, 24, skillsAnchor)).join(" &nbsp;")} |`)
    .join("\n");

  const repoRows = repos
    .map((r, i) => {
      const num = String(i + 1).padStart(2, "0");
      const desc = String(r.description?.trim() || t.noDesc).replaceAll("|", "\\|");
      const badge = badgeImg(r.primaryLanguage, 20, r.url);
      const upd = fmtMonth(r.pushedAt || r.updatedAt);
      return `| \`${num}\` | [**${r.name}**](${r.url}) | ${desc} | ${badge} | ★ ${r.stars} | \`${upd}\` |`;
    })
    .join("\n");

  return [
    `<p align="center"><a href="${linkedinLink || githubLink}"><img src="profile/cards/hero-${lang}.svg" width="100%" alt="${esc(config.name)} — ${esc(config.role[lang])}" /></a></p>`,
    ``,
    `<p align="center">${t.switchHtml} &nbsp;&nbsp;|&nbsp;&nbsp; <a href="${githubLink}">GitHub</a> &nbsp;·&nbsp; <a href="${linkedinLink}">LinkedIn</a></p>`,
    ``,
    `### ${t.aboutHeading}`,
    ``,
    t.aboutLead,
    ``,
    ...t.aboutBullets.map((b) => `- ${b}`),
    ``,
    `<p align="center"><img src="profile/cards/activity-wave-${lang}.svg" width="100%" alt="${esc(t.waveHeading)}" /></p>`,
    ``,
    `<p align="center"><img src="profile/cards/languages-${lang}.svg" width="100%" alt="${esc(t.langHeading)}" /></p>`,
    ``,
    `### ${t.skillsHeading}`,
    ``,
    `| ${t.domainCol} | ${t.techCol} |`,
    `| :--- | :--- |`,
    skillRows,
    ``,
    `### ${t.reposHeading} (${repos.length})`,
    ``,
    `| # | ${t.colProject} | ${t.colOverview} | ${t.colLang} | ${t.colStars} | ${t.colUpdated} |`,
    `| :---: | :--- | :--- | :---: | :---: | :---: |`,
    repoRows,
    ``,
    `<p align="center"><sub>${t.orderNote}</sub></p>`,
    ``,
    `<p align="center"><img src="profile/cards/footer-${lang}.svg" width="100%" alt="${esc(config.name)}" /></p>`,
    ``,
  ].join("\n");
}

// ---------------------------------------------------------------------------
// EXECUTE
// ---------------------------------------------------------------------------
await mkdir(cardsDir, { recursive: true });
for (const file of await readdir(cardsDir)) {
  if (file.endsWith(".svg")) await unlink(join(cardsDir, file));
}

const repos = orderedRepositories();
for (const lang of LANGS) {
  await writeFile(join(cardsDir, `hero-${lang}.svg`), renderHero(lang), "utf8");
  await writeFile(join(cardsDir, `activity-wave-${lang}.svg`), renderActivityWave(lang), "utf8");
  await writeFile(join(cardsDir, `languages-${lang}.svg`), renderLanguages(lang), "utf8");
  await writeFile(join(cardsDir, `footer-${lang}.svg`), renderFooter(lang), "utf8");
}

await writeFile(join(root, "README.md"), buildReadme("en", repos), "utf8");
await writeFile(join(root, "README.tr.md"), buildReadme("tr", repos), "utf8");

console.log(`Generated 8 borderless SVGs + CV README.md & README.tr.md (About restored, normal-sized badges, ${repos.length} ordered repos).`);
