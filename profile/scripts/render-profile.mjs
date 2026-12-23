import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const profileDir = join(root, "profile");
const cardsDir = join(profileDir, "cards");
const config = JSON.parse(await readFile(join(profileDir, "config.json"), "utf8"));
const data = JSON.parse(await readFile(join(profileDir, "data/github.json"), "utf8"));
const heroBgBuffer = await readFile(join(profileDir, "assets/hero-raven-astral.jpg"));
const heroBgDataUri = `data:image/jpeg;base64,${heroBgBuffer.toString("base64")}`;

const T = config.theme;
const LANGS = ["en", "tr"];

const I18N = {
  en: {
    synced: "LIVE SYNC",
    repos: "REPOS",
    stars: "STARS",
    contribs: "CONTRIBUTIONS",
    streakLabel: "STREAK",
    matrixTitle: "3D CONTRIBUTION MATRIX & GIT STREAM",
    matrixSub: "Rolling 365-day live GitHub telemetry · illuminated crystalline circuit deck",
    commits: "commits",
    prs: "PRs",
    streak: "best streak",
    days: "d",
    less: "Idle",
    more: "Peak",
    terminalTitle: "profile.json — live",
    langTitle: "3D LANGUAGE DISTRIBUTION",
    langSub: "Source code byte breakdown across public repos",
    mbAnalyzed: "analyzed across",
    publicRepos: "public repositories",
    skillsTitle: "TECHNICAL CAPABILITIES",
    skillsSub: "Verified core stack & engineering tooling",
    telemetryTitle: "ENGINEERING TELEMETRY",
    vaultTitle: "VERIFIED MILESTONES",
    vaultSub: "Computed directly from live GitHub API",
    metricRepos: "Public Repos",
    metricStars: "Total Stars",
    metricContribs: "365d Contribs",
    metricCommits: "Commits",
    metricPrs: "Pull Requests",
    metricFollowers: "Followers",
    badgeRepos: "REPOSITORIES",
    badgeStars: "STARLIGHT",
    badgeStreak: "BEST STREAK",
    badgeTenure: "MEMBER SINCE",
    projectsHeading: "Featured Engineering Projects",
    archiveHeading: "Complete Repository Archive",
    archiveColRepo: "Repository",
    archiveColDesc: "Overview",
    archiveColLang: "Language",
    archiveColStars: "Stars",
    archiveColUpdated: "Updated",
    noDesc: "Open-source repository",
    noLang: "Docs / Misc",
    footerSync: "Auto-synced via GitHub Actions",
    cardUpdated: "upd",
    cardNoDesc: "Open-source repository · see README",
  },
  tr: {
    synced: "CANLI SENKRON",
    repos: "REPO",
    stars: "YILDIZ",
    contribs: "KATKI",
    streakLabel: "SERİ",
    matrixTitle: "3B KATKI MATRİSİ & GIT AKIŞI",
    matrixSub: "Son 365 günlük canlı GitHub verisi · ışıklı kristal devre yüzeyi",
    commits: "commit",
    prs: "PR",
    streak: "en iyi seri",
    days: "g",
    less: "Sakin",
    more: "Zirve",
    terminalTitle: "profil.json — canlı",
    langTitle: "3B DİL DAĞILIMI",
    langSub: "Açık repolardaki kaynak kod bayt dağılımı",
    mbAnalyzed: "analiz edildi ·",
    publicRepos: "açık repo",
    skillsTitle: "TEKNİK YETKİNLİKLER",
    skillsSub: "Doğrulanmış temel teknoloji ve araç seti",
    telemetryTitle: "MÜHENDİSLİK TELEMETRİSİ",
    vaultTitle: "DOĞRULANMIŞ BAŞARIMLAR",
    vaultSub: "Doğrudan canlı GitHub API verilerinden hesaplanır",
    metricRepos: "Açık Repo",
    metricStars: "Toplam Yıldız",
    metricContribs: "365g Katkı",
    metricCommits: "Commit",
    metricPrs: "Pull Request",
    metricFollowers: "Takipçi",
    badgeRepos: "DEPOLAR",
    badgeStars: "YILDIZLAR",
    badgeStreak: "EN İYİ SERİ",
    badgeTenure: "ÜYELİK",
    projectsHeading: "Öne Çıkan Mühendislik Projeleri",
    archiveHeading: "Tüm Repo Arşivi",
    archiveColRepo: "Depo",
    archiveColDesc: "Özet",
    archiveColLang: "Dil",
    archiveColStars: "Yıldız",
    archiveColUpdated: "Güncelleme",
    noDesc: "Açık kaynak depo",
    noLang: "Doküman / Diğer",
    footerSync: "GitHub Actions ile otomatik güncellenir",
    cardUpdated: "günc.",
    cardNoDesc: "Açık kaynak depo · ayrıntılar README içinde",
  },
};

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function truncate(str, max) {
  const s = String(str ?? "").trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).trimEnd()}…`;
}

function wrapText(str, maxChars, maxLines = 2) {
  const words = String(str ?? "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  const joined = lines.join(" ").replace(/…$/, "");
  if (words.join(" ").length > joined.length + 1 && lines.length > 0) {
    lines[lines.length - 1] = truncate(lines[lines.length - 1], Math.max(10, maxChars - 1));
    if (!lines[lines.length - 1].endsWith("…")) lines[lines.length - 1] += "…";
  }
  return lines;
}

function slugify(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function fmtDate(iso) {
  return String(iso || "").slice(0, 10);
}

function fmtMonth(iso) {
  return String(iso || "").slice(0, 7);
}

function fmtMemberSince(iso, lang) {
  const d = new Date(iso || Date.now());
  const monthsEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthsTr = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
  return `${(lang === "tr" ? monthsTr : monthsEn)[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function fmtMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ---------------------------------------------------------------------------
// SHARED LUXURY GLASS FRAME (Dual-Mode Safe: transparent canvas + double rim)
// ---------------------------------------------------------------------------
function svgFrame(width, height, label, extraDefs = "", extraStyles = "", rx = 16) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(label)}">
  <defs>
    <linearGradient id="cardBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#141f34" />
      <stop offset="52%" stop-color="${T.surface}" />
      <stop offset="100%" stop-color="#0c1220" />
    </linearGradient>
    <linearGradient id="cardSheen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#3b5d99" stop-opacity="0.18" />
      <stop offset="32%" stop-color="#1e3154" stop-opacity="0.08" />
      <stop offset="68%" stop-color="${T.surface}" stop-opacity="0" />
      <stop offset="100%" stop-color="#194c5c" stop-opacity="0.14" />
    </linearGradient>
    <linearGradient id="borderGlassRim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#7db8ff" stop-opacity="0.60" />
      <stop offset="28%" stop-color="#3d6896" stop-opacity="0.34" />
      <stop offset="56%" stop-color="#22344f" stop-opacity="0.28" />
      <stop offset="82%" stop-color="#344e75" stop-opacity="0.32" />
      <stop offset="100%" stop-color="${T.iris}" stop-opacity="0.46" />
    </linearGradient>
    <linearGradient id="auroraRibbon" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${T.primary}" stop-opacity="0" />
      <stop offset="24%" stop-color="${T.primary}" stop-opacity="0.72" />
      <stop offset="50%" stop-color="${T.cyan}" stop-opacity="0.95" />
      <stop offset="74%" stop-color="${T.emerald}" stop-opacity="0.70" />
      <stop offset="90%" stop-color="${T.iris}" stop-opacity="0.62" />
      <stop offset="100%" stop-color="${T.iris}" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="sheenSweep" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#7db8ff" stop-opacity="0" />
      <stop offset="50%" stop-color="#8cf0fa" stop-opacity="0.09" />
      <stop offset="100%" stop-color="#8b7bff" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="gitStream" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${T.primary}" />
      <stop offset="28%" stop-color="${T.cyan}" />
      <stop offset="58%" stop-color="${T.emerald}" />
      <stop offset="84%" stop-color="${T.iris}" />
      <stop offset="100%" stop-color="${T.gold}" />
    </linearGradient>
    <linearGradient id="champagneLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${T.gold}" stop-opacity="0" />
      <stop offset="40%" stop-color="${T.goldBright}" stop-opacity="0.82" />
      <stop offset="72%" stop-color="#a98544" stop-opacity="0.45" />
      <stop offset="100%" stop-color="${T.gold}" stop-opacity="0" />
    </linearGradient>
    <clipPath id="outerClip">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${rx}" />
    </clipPath>
    ${extraDefs}
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes pulseDot { 0%, 100% { opacity: 0.35; } 50% { opacity: 1; } }
      @keyframes cardSweep { 0% { transform: translateX(-${Math.round(width * 0.45)}px); } 100% { transform: translateX(${width + 120}px); } }
      @keyframes edgeGlow { 0% { stroke-dashoffset: ${width + 420}; } 100% { stroke-dashoffset: 0; } }
      .blink { animation: pulseDot 2s ease-in-out infinite; }
      .sweeper { animation: cardSweep 9.5s ease-in-out infinite; }
      .edgePulse { stroke-dasharray: 220 ${width + 200}; animation: edgeGlow 8.5s linear infinite; }
      ${extraStyles}
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { animation: none !important; transition: none !important; }
      }
    </style>
  </defs>
  <g clip-path="url(#outerClip)">
    <rect x="0" y="0" width="${width}" height="${height}" fill="url(#cardBg)" />
    <rect x="0" y="0" width="${width}" height="${height}" fill="url(#cardSheen)" />`;
}

function svgEnd(width, height, rx = 16) {
  return `    <!-- Inner top specular glass edge -->
    <line x1="28" y1="1.5" x2="${width - 28}" y2="1.5" stroke="#e2edff" stroke-opacity="0.11" stroke-width="1" />
  </g>
  <!-- Dual-stroke bevel rim (crisp on both GitHub Light #fff and Dark #0d1117) -->
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${rx}" fill="none" stroke="${T.lightModeOuterBorder}" stroke-width="1" stroke-opacity="0.92" />
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${rx}" fill="none" stroke="url(#borderGlassRim)" stroke-width="1" />
</svg>\n`;
}

function drawIsoBox(cx, baseY, rx, ry, h, topColor, leftColor, rightColor, stroke = "", strokeOpacity = 0, extraAttr = "") {
  const tTop = `${cx.toFixed(1)},${(baseY - h - ry).toFixed(1)}`;
  const tRight = `${(cx + rx).toFixed(1)},${(baseY - h).toFixed(1)}`;
  const tBottom = `${cx.toFixed(1)},${(baseY - h + ry).toFixed(1)}`;
  const tLeft = `${(cx - rx).toFixed(1)},${(baseY - h).toFixed(1)}`;
  const bRight = `${(cx + rx).toFixed(1)},${baseY.toFixed(1)}`;
  const bBottom = `${cx.toFixed(1)},${(baseY + ry).toFixed(1)}`;
  const bLeft = `${(cx - rx).toFixed(1)},${baseY.toFixed(1)}`;
  const topStroke = stroke ? `stroke="${stroke}" stroke-opacity="${strokeOpacity}" stroke-width="0.65"` : "";
  return `<g ${extraAttr}>` +
    `<polygon points="${tLeft} ${tBottom} ${bBottom} ${bLeft}" fill="${leftColor}" />` +
    `<polygon points="${tBottom} ${tRight} ${bRight} ${bBottom}" fill="${rightColor}" />` +
    `<polygon points="${tTop} ${tRight} ${tBottom} ${tLeft}" fill="${topColor}" ${topStroke} />` +
    `</g>`;
}

// ---------------------------------------------------------------------------
// 1. FULL-WIDTH HERO BANNER (1440×460 — Real logo (4).png + Aurora Motion)
// ---------------------------------------------------------------------------
function renderHero(lang) {
  const t = I18N[lang];
  const W = 1440;
  const H = 460;
  const syncDate = fmtDate(data.fetchedAt);

  const defs = `
    <linearGradient id="heroBottomScrim" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="62%" stop-color="${T.deep}" stop-opacity="0" />
      <stop offset="100%" stop-color="${T.deep}" stop-opacity="0.72" />
    </linearGradient>
    <radialGradient id="nebulaLeft" cx="22%" cy="38%" r="44%">
      <stop offset="0%" stop-color="${T.primary}" stop-opacity="0.22" />
      <stop offset="55%" stop-color="${T.iris}" stop-opacity="0.08" />
      <stop offset="100%" stop-color="${T.deep}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="ravenAura" cx="76%" cy="50%" r="28%">
      <stop offset="0%" stop-color="${T.cyan}" stop-opacity="0.22" />
      <stop offset="60%" stop-color="${T.primary}" stop-opacity="0.08" />
      <stop offset="100%" stop-color="${T.deep}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes orbRot1 { from { stroke-dashoffset: 680; } to { stroke-dashoffset: 0; } }
    @keyframes orbRot2 { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 620; } }
    @keyframes auraBreath { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
    @keyframes starDrift { 0%, 100% { transform: translateY(0px); opacity: 0.35; } 50% { transform: translateY(-9px); opacity: 0.95; } }
    @keyframes ribbonFlow { 0% { transform: translateX(-420px); opacity: 0.4; } 50% { opacity: 0.95; } 100% { transform: translateX(1480px); opacity: 0.4; } }
    .ringA { stroke-dasharray: 140 540; animation: orbRot1 8.5s linear infinite; }
    .ringB { stroke-dasharray: 110 510; animation: orbRot2 11s linear infinite; }
    .aura { animation: auraBreath 4.6s ease-in-out infinite; }
    .stA { animation: starDrift 4.4s ease-in-out infinite; }
    .stB { animation: starDrift 6.2s ease-in-out 1.6s infinite; }
    .stC { animation: starDrift 5.3s ease-in-out 0.9s infinite; }
    .ribbonMove { animation: ribbonFlow 9s ease-in-out infinite; }`;

  const body = `
    <image href="${heroBgDataUri}" x="0" y="0" width="1440" height="460" preserveAspectRatio="xMidYMid slice" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#nebulaLeft)" class="aura" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#ravenAura)" class="aura" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#heroBottomScrim)" />

    <!-- Animated full-width aurora ribbons -->
    <rect x="0" y="0" width="440" height="3" fill="url(#auroraRibbon)" class="ribbonMove" />
    <rect x="0" y="${H - 3}" width="${W}" height="3" fill="url(#auroraRibbon)" opacity="0.65" />

    <!-- Subtle astronomical reticle & orbiting multi-hue astrolabe rings around the runic raven -->
    <g stroke="#3c5a85" stroke-opacity="0.34" stroke-width="1" stroke-dasharray="3 8" fill="none">
      <line x1="740" y1="230" x2="1400" y2="230" />
      <line x1="1076" y1="18" x2="1076" y2="442" />
    </g>
    <g transform="rotate(-14 1076 230)" fill="none">
      <ellipse cx="1076" cy="230" rx="258" ry="74" stroke="${T.cyan}" stroke-opacity="0.22" stroke-width="1" />
      <ellipse cx="1076" cy="230" rx="258" ry="74" stroke="${T.cyanBright}" stroke-width="2" class="ringA" />
      <circle r="4" fill="${T.cyanBright}">
        <animateMotion dur="9s" repeatCount="indefinite" path="M 1334 230 A 258 74 0 1 1 818 230 A 258 74 0 1 1 1334 230" />
      </circle>
    </g>
    <g transform="rotate(24 1076 230)" fill="none">
      <ellipse cx="1076" cy="230" rx="242" ry="62" stroke="${T.iris}" stroke-opacity="0.20" stroke-width="1" />
      <ellipse cx="1076" cy="230" rx="242" ry="62" stroke="${T.irisBright}" stroke-width="1.6" class="ringB" />
      <circle r="3.4" fill="${T.goldBright}">
        <animateMotion dur="12s" repeatCount="indefinite" path="M 834 230 A 242 62 0 1 0 1318 230 A 242 62 0 1 0 834 230" />
      </circle>
    </g>

    <!-- Floating luminous photon stardust spanning full width -->
    <g>
      <circle cx="160" cy="64" r="1.4" fill="${T.primaryBright}" class="stA" />
      <circle cx="420" cy="112" r="1.2" fill="${T.cyanBright}" class="stB" />
      <circle cx="628" cy="76" r="1.7" fill="${T.emeraldBright}" class="stC" />
      <circle cx="718" cy="364" r="1.4" fill="${T.irisBright}" class="stA" />
      <circle cx="842" cy="84" r="1.5" fill="${T.goldBright}" class="stB" />
      <circle cx="1364" cy="96" r="1.6" fill="${T.cyanBright}" class="stC" />
      <circle cx="1312" cy="378" r="1.4" fill="${T.primaryBright}" class="stA" />
      <circle cx="512" cy="396" r="1.3" fill="${T.cyan}" class="stB" />
    </g>

    <!-- Full-width subtle light sweep across entire hero -->
    <rect x="0" y="0" width="380" height="${H}" fill="url(#sheenSweep)" class="sweeper" />

    <!-- Left executive identity stack -->
    <g transform="translate(72, 0)">
      <path d="M 10 74 L 12.8 81.8 L 20.5 84.5 L 12.8 87.2 L 10 95 L 7.2 87.2 L -0.5 84.5 L 7.2 81.8 Z" fill="${T.cyanBright}" />
      <text x="32" y="90" class="mono" font-size="13.5" font-weight="600" letter-spacing="2.8" fill="${T.eyebrow}">${esc(config.eyebrow[lang])}</text>

      <text x="0" y="178" class="sans" font-size="76" font-weight="800" letter-spacing="-2.6" fill="${T.text}">${esc(config.name)}</text>
      <text x="2" y="224" class="sans" font-size="22.5" font-weight="500" fill="${T.secondary}">${esc(config.role[lang])}</text>
      <text x="2" y="256" class="mono" font-size="14" fill="${T.muted}">${esc(config.handle)}  ·  github.com/${esc(config.username)}</text>

      <line x1="2" y1="292" x2="540" y2="292" stroke="url(#auroraRibbon)" stroke-width="1.4" />

      <g transform="translate(2, 328)">
        <circle cx="6" cy="-4" r="4.5" fill="${T.emerald}" class="blink" />
        <text x="20" y="0" class="mono" font-size="12" font-weight="600" letter-spacing="1.4" fill="${T.emeraldBright}">${esc(t.synced)} · ${esc(syncDate)}</text>
      </g>

      <!-- Glass KPI chips -->
      <g transform="translate(2, 360)">
        <rect x="0" y="0" width="132" height="52" rx="11" fill="#131d30" fill-opacity="0.82" stroke="#3c5a85" stroke-opacity="0.55" stroke-width="1" />
        <text x="16" y="24" class="sans" font-size="20" font-weight="800" fill="${T.text}">${data.stats.repos}</text>
        <text x="16" y="42" class="mono" font-size="9.5" letter-spacing="1.2" fill="${T.primaryBright}">${esc(t.repos)}</text>

        <rect x="146" y="0" width="132" height="52" rx="11" fill="#131d30" fill-opacity="0.82" stroke="#a98544" stroke-opacity="0.55" stroke-width="1" />
        <text x="162" y="24" class="sans" font-size="20" font-weight="800" fill="${T.goldBright}">${data.stats.stars}</text>
        <text x="162" y="42" class="mono" font-size="9.5" letter-spacing="1.2" fill="${T.gold}">${esc(t.stars)}</text>

        <rect x="292" y="0" width="166" height="52" rx="11" fill="#131d30" fill-opacity="0.82" stroke="#2dd4e6" stroke-opacity="0.5" stroke-width="1" />
        <text x="308" y="24" class="sans" font-size="20" font-weight="800" fill="${T.cyanBright}">${data.contributions.total}</text>
        <text x="308" y="42" class="mono" font-size="9.5" letter-spacing="1.2" fill="${T.muted}">${esc(t.contribs)} (365D)</text>

        <rect x="472" y="0" width="118" height="52" rx="11" fill="#131d30" fill-opacity="0.82" stroke="#34d399" stroke-opacity="0.48" stroke-width="1" />
        <text x="488" y="24" class="sans" font-size="20" font-weight="800" fill="${T.emeraldBright}">${data.stats.longestStreak}${esc(t.days)}</text>
        <text x="488" y="42" class="mono" font-size="9.5" letter-spacing="1.2" fill="${T.muted}">${esc(t.streakLabel)}</text>
      </g>
    </g>

    <!-- Bottom-right minimalist LinkedIn button pill -->
    <g transform="translate(1254, 404)">
      <rect x="0" y="0" width="150" height="32" rx="16" fill="#131d30" fill-opacity="0.88" stroke="${T.cyan}" stroke-opacity="0.65" stroke-width="1.2" />
      <text x="75" y="20" text-anchor="middle" class="mono" font-size="11.5" font-weight="700" letter-spacing="1" fill="${T.text}">in  LINKEDIN ↗</text>
    </g>`;

  return svgFrame(W, H, `${config.name} — ${config.role[lang]}`, defs, styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 2. FULL-WIDTH 3D ISOMETRIC CONTRIBUTION MATRIX + MULTI-HUE GIT STREAM
// ---------------------------------------------------------------------------
function renderMatrix3D(lang) {
  const t = I18N[lang];
  const W = 1440;
  const H = 438;

  const weeks = (data.contributions.weeks ?? []).slice(-48);
  const cols = weeks.length || 1;
  const rows = 7;

  // Mathematically calibrated isometric projection spanning edge-to-edge cleanly
  const originX = 166;
  const originY = 148;
  const ux = 24.4;
  const uy = 2.05;
  const vx = -14.2;
  const vy = 9.4;
  const rx = 9.6;
  const ry = 4.6;

  const levelHeight = (level, count) => {
    if (level === "NONE" || count <= 0) return 6;
    if (level === "FIRST_QUARTILE") return 18 + Math.min(10, count * 2.5);
    if (level === "SECOND_QUARTILE") return 34 + Math.min(12, count * 2.2);
    if (level === "THIRD_QUARTILE") return 54 + Math.min(16, count * 1.5);
    return 78 + Math.min(20, count * 1.1);
  };

  const rampIdx = (level, count) => {
    if (level === "NONE" || count <= 0) return 0;
    if (level === "FIRST_QUARTILE") return 2;
    if (level === "SECOND_QUARTILE") return 3;
    if (level === "THIRD_QUARTILE") return 4;
    if (count >= 12) return 6; // Peak pearl white-gold crown
    return 5;
  };

  const pt = (c, r) => [originX + c * ux + r * vx, originY + c * uy + r * vy];
  const pad = 1.0;
  const b0 = pt(-pad, -pad);
  const b1 = pt(cols - 1 + pad, -pad);
  const b2 = pt(cols - 1 + pad, rows - 1 + pad);
  const b3 = pt(-pad, rows - 1 + pad);

  let voxels = "";
  let peakGlows = "";
  for (let c = 0; c < cols; c += 1) {
    const days = weeks[c]?.contributionDays ?? [];
    for (let r = 0; r < rows; r += 1) {
      const day = days[r];
      const count = day?.contributionCount ?? 0;
      const level = day?.contributionLevel ?? "NONE";
      const [cx, by] = pt(c, r);
      const h = levelHeight(level, count);
      const idx = rampIdx(level, count);
      const swatch = T.contributionRamp[idx];
      const delay = ((c * 0.08 + r * 0.16) % 4.4).toFixed(2);
      const cls = count > 0 ? `class="vxActive" style="animation-delay:${delay}s"` : `class="vxIdle" style="animation-delay:${delay}s"`;
      if (idx >= 5) {
        const gColor = idx === 6 ? T.gold : T.emerald;
        peakGlows += `<ellipse cx="${cx.toFixed(1)}" cy="${(by - h).toFixed(1)}" rx="18" ry="10" fill="${gColor}" opacity="0.24" />`;
      }
      voxels += drawIsoBox(cx, by, rx, ry, h, swatch.top, swatch.left, swatch.right, swatch.stroke, swatch.strokeOpacity, cls);
    }
  }

  const recent = (data.recentCommits ?? []).slice(0, 3);
  const commitNodes = recent.map((cm, idx) => ({
    label: `${truncate(cm.repo, 22)} · ${cm.hash}`,
    x: [340, 720, 1100][idx],
    y: [358, 392, 358][idx],
    accent: [T.cyan, T.irisBright, T.emeraldBright][idx],
    isUpper: idx !== 1,
  }));

  const defs = `
    <radialGradient id="floorCyan" cx="42%" cy="52%" r="40%">
      <stop offset="0%" stop-color="${T.cyan}" stop-opacity="0.18" />
      <stop offset="100%" stop-color="${T.deep}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="floorCobalt" cx="72%" cy="46%" r="36%">
      <stop offset="0%" stop-color="${T.primary}" stop-opacity="0.20" />
      <stop offset="100%" stop-color="${T.deep}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes vxPulse { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }
    @keyframes idleWave { 0%, 100% { opacity: 0.78; transform: translateY(0px); } 50% { opacity: 1; transform: translateY(-2.4px); } }
    @keyframes streamRace1 { from { stroke-dashoffset: 320; } to { stroke-dashoffset: 0; } }
    @keyframes streamRace2 { from { stroke-dashoffset: 260; } to { stroke-dashoffset: 0; } }
    .vxActive { animation: vxPulse 3.6s ease-in-out infinite; }
    .vxIdle { animation: idleWave 5.4s ease-in-out infinite; }
    .raceA { stroke-dasharray: 80 240; animation: streamRace1 3.4s linear infinite; }
    .raceB { stroke-dasharray: 64 196; animation: streamRace2 4.4s linear infinite; }`;

  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#floorCyan)" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#floorCobalt)" />
    <rect x="0" y="0" width="420" height="${H}" fill="url(#sheenSweep)" class="sweeper" />

    <!-- Header -->
    <g transform="translate(42, 42)">
      <rect x="0" y="-11" width="11" height="11" rx="2.5" fill="${T.cyan}" />
      <text x="22" y="0" class="mono" font-size="14.5" font-weight="700" letter-spacing="1.8" fill="${T.text}">${esc(t.matrixTitle)}</text>
      <text x="22" y="21" class="sans" font-size="13" fill="${T.muted}">${esc(t.matrixSub)}</text>
    </g>

    <g transform="translate(1398, 42)" text-anchor="end">
      <text x="0" y="0" class="mono" font-size="15.5" font-weight="700" fill="${T.emeraldBright}">${data.contributions.total} ${esc(t.contribs.toLowerCase())}</text>
      <text x="0" y="21" class="mono" font-size="12" fill="${T.secondary}">${data.stats.commits} ${esc(t.commits)}  ·  ${data.stats.pullRequests} ${esc(t.prs)}  ·  ${esc(t.streak)}: <tspan fill="${T.goldBright}">${data.stats.longestStreak}${esc(t.days)}</tspan></text>
    </g>

    <!-- Illuminated crystalline glass baseplate -->
    <polygon points="${b0[0].toFixed(1)},${(b0[1] + 10).toFixed(1)} ${b1[0].toFixed(1)},${(b1[1] + 10).toFixed(1)} ${b2[0].toFixed(1)},${(b2[1] + 10).toFixed(1)} ${b3[0].toFixed(1)},${(b3[1] + 10).toFixed(1)}" fill="#0c1528" stroke="#2c446b" stroke-opacity="0.7" stroke-width="1.2" />
    <polygon points="${b0[0].toFixed(1)},${(b0[1] + 4).toFixed(1)} ${b1[0].toFixed(1)},${(b1[1] + 4).toFixed(1)} ${b2[0].toFixed(1)},${(b2[1] + 4).toFixed(1)} ${b3[0].toFixed(1)},${(b3[1] + 4).toFixed(1)}" fill="#13203a" stroke="${T.cyan}" stroke-opacity="0.28" stroke-width="1" />

    ${peakGlows}
    ${voxels}

    <!-- Multi-track glowing Git Branch Stream -->
    <g fill="none">
      <line x1="42" y1="358" x2="1398" y2="358" stroke="#22344f" stroke-width="2.4" />
      <path d="M 150 358 C 235 358, 250 392, 340 392 L 1040 392 C 1110 392, 1135 358, 1225 358" stroke="#2f3264" stroke-width="2.2" />
      <line x1="42" y1="358" x2="1398" y2="358" stroke="url(#gitStream)" stroke-width="2.6" class="raceA" />
      <path d="M 150 358 C 235 358, 250 392, 340 392 L 1040 392 C 1110 392, 1135 358, 1225 358" stroke="${T.irisBright}" stroke-width="2.2" class="raceB" />
    </g>

    <text x="50" y="346" class="mono" font-size="11" font-weight="700" letter-spacing="1.2" fill="${T.cyanBright}">main</text>
    <text x="50" y="414" class="mono" font-size="10.5" letter-spacing="0.8" fill="${T.muted}">git log --live</text>

    ${commitNodes
      .map((n) => {
        const pillW = 248;
        const pillX = n.x - pillW / 2;
        if (n.isUpper) {
          return `
      <g>
        <line x1="${n.x}" y1="342" x2="${n.x}" y2="${n.y}" stroke="${n.accent}" stroke-opacity="0.7" stroke-width="1.3" />
        <circle cx="${n.x}" cy="${n.y}" r="6" fill="${T.deep}" stroke="${n.accent}" stroke-width="2.2" />
        <circle cx="${n.x}" cy="${n.y}" r="2.2" fill="#ffffff" />
        <rect x="${pillX}" y="317" width="${pillW}" height="25" rx="12.5" fill="#131d30" stroke="${n.accent}" stroke-opacity="0.62" stroke-width="1.1" />
        <text x="${n.x}" y="333.5" text-anchor="middle" class="mono" font-size="10.5" fill="${T.text}">${esc(n.label)}</text>
      </g>`;
        }
        return `
      <g>
        <rect x="${pillX}" y="379.5" width="${pillW}" height="25" rx="12.5" fill="#131d30" stroke="${n.accent}" stroke-opacity="0.68" stroke-width="1.1" />
        <circle cx="${pillX + 15}" cy="392" r="4" fill="${n.accent}" />
        <circle cx="${pillX + 15}" cy="392" r="1.5" fill="#ffffff" />
        <text x="${n.x + 6}" y="396" text-anchor="middle" class="mono" font-size="10.5" fill="${T.text}">${esc(n.label)}</text>
      </g>`;
      })
      .join("")}

    <!-- Clean bottom-right legend -->
    <g transform="translate(1228, 405)">
      <text x="0" y="9" class="mono" font-size="10.5" fill="${T.muted}">${esc(t.less)}</text>
      ${[0, 1, 2, 3, 4, 6]
        .map((lvl, i) => `<rect x="${38 + i * 16}" y="-1" width="12" height="12" rx="3" fill="${T.contributionRamp[lvl].top}" stroke="${T.contributionRamp[lvl].stroke}" stroke-opacity="0.7" />`)
        .join("")}
      <text x="140" y="9" class="mono" font-size="10.5" fill="${T.muted}">${esc(t.more)}</text>
    </g>`;

  return svgFrame(W, H, t.matrixTitle, defs, styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 3. UNIFIED FULL-WIDTH 3D STUDIO DECK (1440×426 — Terminal + 3D Donut)
// ---------------------------------------------------------------------------
function renderStudioDeck(lang) {
  const t = I18N[lang];
  const W = 1440;
  const H = 426;

  // Left: Floating 3D Glass Terminal
  const topLangs = (data.languages ?? []).slice(0, 4).map((l) => l.name).join(", ");
  const codeRows = [
    { k: "{", v: "", c: T.goldBright },
    { k: '  "name"', v: `: "${config.name}",`, c: T.codeString },
    { k: '  "handle"', v: `: "${config.handle}",`, c: T.code },
    { k: '  "education"', v: `: "${lang === "tr" ? "Fırat Üni. · Yazılım Müh." : "Fırat Univ. · Software Eng."}",`, c: T.codeString },
    { k: '  "repositories"', v: `: ${data.stats.repos},`, c: T.codeNumber },
    { k: '  "stars"', v: `: ${data.stats.stars},`, c: T.codeNumber },
    { k: '  "contributions"', v: `: ${data.contributions.total},`, c: T.codeNumber },
    { k: '  "top_languages"', v: `: "${truncate(topLangs, 30)}",`, c: T.codeString },
    { k: '  "github"', v: `: "github.com/${config.username}",`, c: T.code },
    { k: '  "linkedin"', v: `: "in/muhammed-ali3450"`, c: T.code },
    { k: "}", v: "", c: T.goldBright },
  ];

  // Right: 3D Extruded Tilted Donut Chart
  const raw = (data.languages ?? []).filter((l) => l.size > 0);
  const top = raw.slice(0, 5);
  const otherBytes = raw.slice(5).reduce((s, l) => s + l.size, 0);
  const totalBytes = Math.max(1, data.stats.totalBytes || raw.reduce((s, l) => s + l.size, 0));
  const series = top.map((l, i) => {
    const sw = T.donutLanguages[i % T.donutLanguages.length];
    return { name: l.name, size: l.size, pct: (l.size / totalBytes) * 100, ...sw };
  });
  if (otherBytes > 0) {
    series.push({
      name: lang === "tr" ? "Diğer" : "Other",
      size: otherBytes,
      pct: (otherBytes / totalBytes) * 100,
      top: "#7c91ad",
      side: "#47556b",
      highlight: "#c6d4e6",
    });
  }

  const cx = 928;
  const cy = 212;
  const rxOut = 122;
  const ryOut = 76;
  const rxIn = 66;
  const ryIn = 41;
  const depth = 28;
  let ang = -Math.PI * 0.68;
  const slices = series.map((s) => {
    const sweep = (s.size / totalBytes) * Math.PI * 2;
    const seg = { ...s, start: ang, end: ang + sweep };
    ang += sweep;
    return seg;
  });
  const ptE = (a, rx, ry, yOff = 0) => [cx + Math.cos(a) * rx, cy + yOff + Math.sin(a) * ry];

  const walls = slices
    .map((s) => {
      const steps = 28;
      const da = (s.end - s.start) / steps;
      let out = "";
      for (let i = 0; i < steps; i += 1) {
        const a0 = s.start + i * da;
        const a1 = a0 + da;
        if (Math.sin((a0 + a1) / 2) >= -0.04) {
          const [x0, y0] = ptE(a0, rxOut, ryOut);
          const [x1, y1] = ptE(a1, rxOut, ryOut);
          out += `<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x1.toFixed(1)} ${(y1 + depth).toFixed(1)} L ${x0.toFixed(1)} ${(y0 + depth).toFixed(1)} Z" fill="${s.side}" />`;
        }
      }
      return out;
    })
    .join("");

  const tops = slices
    .map((s) => {
      const large = s.end - s.start > Math.PI ? 1 : 0;
      const [ox0, oy0] = ptE(s.start, rxOut, ryOut);
      const [ox1, oy1] = ptE(s.end, rxOut, ryOut);
      const [ix1, iy1] = ptE(s.end, rxIn, ryIn);
      const [ix0, iy0] = ptE(s.start, rxIn, ryIn);
      return `<path d="M ${ox0.toFixed(1)} ${oy0.toFixed(1)} A ${rxOut} ${ryOut} 0 ${large} 1 ${ox1.toFixed(1)} ${oy1.toFixed(1)} L ${ix1.toFixed(1)} ${iy1.toFixed(1)} A ${rxIn} ${ryIn} 0 ${large} 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)} Z" fill="${s.top}" stroke="${T.deep}" stroke-width="1.3" />`;
    })
    .join("");

  const bars = series
    .map((s, i) => {
      const y = 104 + i * 44;
      const maxBar = 296;
      const bw = Math.max(18, Math.round((s.pct / 100) * maxBar));
      const delay = (i * 0.4).toFixed(1);
      return `
        <g>
          <line x1="1064" y1="${y + 11}" x2="1096" y2="${y + 11}" stroke="${s.top}" stroke-opacity="0.55" stroke-width="1" stroke-dasharray="3 3" />
          <circle cx="1096" cy="${y + 11}" r="3.8" fill="${s.top}" />
          <text x="1110" y="${y + 11}" class="sans" font-size="13.5" font-weight="600" fill="${T.text}">${esc(s.name)}</text>
          <text x="1398" y="${y + 11}" text-anchor="end" class="mono" font-size="13" font-weight="700" fill="${s.highlight}">${s.pct.toFixed(1)}%</text>
          <rect x="1110" y="${y + 20}" width="${maxBar - 8}" height="9" rx="4.5" fill="#18233a" />
          <rect x="1110" y="${y + 20}" width="${bw}" height="9" rx="4.5" fill="${s.side}" />
          <rect x="1110" y="${y + 20}" width="${bw}" height="4.5" rx="2.2" fill="${s.top}" class="barGlow" style="animation-delay:${delay}s" />
        </g>`;
    })
    .join("");

  const defs = `
    <radialGradient id="studioLeftGlow" cx="25%" cy="55%" r="36%">
      <stop offset="0%" stop-color="${T.iris}" stop-opacity="0.18" />
      <stop offset="100%" stop-color="${T.deep}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="studioRightGlow" cx="65%" cy="54%" r="30%">
      <stop offset="0%" stop-color="${T.cyan}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${T.deep}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes floatSlow { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }
    @keyframes floatAlt { 0%, 100% { transform: translateY(-2px); } 50% { transform: translateY(5px); } }
    @keyframes shimmerBar { 0%, 100% { opacity: 0.85; } 50% { opacity: 1; } }
    @keyframes orbitRingDonut { from { stroke-dashoffset: 720; } to { stroke-dashoffset: 0; } }
    .floatTerm { animation: floatSlow 6s ease-in-out infinite; }
    .floatDonut { animation: floatAlt 5.6s ease-in-out infinite; }
    .barGlow { animation: shimmerBar 3.4s ease-in-out infinite; }
    .donutHalo { stroke-dasharray: 120 600; animation: orbitRingDonut 10s linear infinite; }`;

  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#studioLeftGlow)" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#studioRightGlow)" />
    <rect x="0" y="0" width="460" height="${H}" fill="url(#sheenSweep)" class="sweeper" />

    <!-- Vertical center divider -->
    <line x1="720" y1="30" x2="720" y2="${H - 30}" stroke="${T.border}" stroke-width="1" />

    <!-- LEFT HEADER -->
    <g transform="translate(42, 42)">
      <rect x="0" y="-11" width="11" height="11" rx="2.5" fill="${T.iris}" />
      <text x="22" y="0" class="mono" font-size="14" font-weight="700" letter-spacing="1.6" fill="${T.text}">${esc(t.terminalTitle.toUpperCase())}</text>
    </g>

    <!-- Floating 3D Layered Glass Terminal -->
    <g class="floatTerm">
      <rect x="76" y="88" width="596" height="300" rx="14" fill="#18243d" fill-opacity="0.42" stroke="${T.iris}" stroke-opacity="0.32" stroke-width="1" transform="skewY(-1.3) rotate(0.3 374 238)" />
      <rect x="58" y="78" width="600" height="300" rx="14" fill="#152038" fill-opacity="0.72" stroke="${T.primary}" stroke-opacity="0.42" stroke-width="1" transform="skewY(-0.65)" />
      <rect x="42" y="68" width="616" height="306" rx="14" fill="#0d1527" fill-opacity="0.96" stroke="${T.borderLit}" stroke-width="1.3" />
      <line x1="42" y1="106" x2="658" y2="106" stroke="${T.border}" stroke-width="1" />
      <circle cx="68" cy="87" r="5.5" fill="#f06f86" />
      <circle cx="88" cy="87" r="5.5" fill="${T.gold}" />
      <circle cx="108" cy="87" r="5.5" fill="${T.emerald}" />
      <text x="350" y="91" text-anchor="middle" class="mono" font-size="11.5" fill="${T.muted}">${esc(t.terminalTitle)}</text>
      ${codeRows
        .map((r, i) => `<text x="68" y="${136 + i * 21}" class="mono" font-size="12.5"><tspan fill="${T.codeKey}">${esc(r.k)}</tspan><tspan fill="${r.c}">${esc(r.v)}</tspan></text>`)
        .join("\n      ")}
      <rect x="68" y="356" width="8" height="10" fill="${T.cyan}" class="blink" />
    </g>

    <!-- RIGHT HEADER -->
    <g transform="translate(756, 42)">
      <rect x="0" y="-11" width="11" height="11" rx="2.5" fill="${T.cyan}" />
      <text x="22" y="0" class="mono" font-size="14" font-weight="700" letter-spacing="1.6" fill="${T.text}">${esc(t.langTitle)}</text>
      <text x="22" y="20" class="sans" font-size="12.5" fill="${T.muted}">${esc(t.langSub)}</text>
    </g>

    <!-- Orbiting halo + 3D Donut -->
    <g class="floatDonut">
      <ellipse cx="${cx}" cy="${cy + depth + 18}" rx="146" ry="62" fill="#0b1326" opacity="0.65" />
      <ellipse cx="${cx}" cy="${cy + depth + 6}" rx="142" ry="88" fill="none" stroke="${T.cyan}" stroke-opacity="0.22" stroke-width="1" />
      <ellipse cx="${cx}" cy="${cy + depth + 6}" rx="142" ry="88" fill="none" stroke="${T.cyanBright}" stroke-width="1.8" class="donutHalo" />
      <ellipse cx="${cx}" cy="${cy + depth}" rx="${rxIn}" ry="${ryIn}" fill="#0a1020" />
      ${walls}
      ${tops}
      <path d="M ${cx - rxOut + 10} ${cy - 8} A ${rxOut} ${ryOut} 0 0 1 ${cx + rxOut - 18} ${cy - 18}" fill="none" stroke="#ffffff" stroke-opacity="0.26" stroke-width="1.8" />
      <text x="${cx}" y="${cy - 2}" text-anchor="middle" class="sans" font-size="26" font-weight="800" fill="${T.text}">${series.length}</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" class="mono" font-size="10" letter-spacing="1.4" fill="${T.eyebrow}">${lang === "tr" ? "DİL" : "LANGS"}</text>
      <circle r="4" fill="${T.goldBright}">
        <animateMotion dur="9s" repeatCount="indefinite" path="M ${cx + 142} ${cy + depth + 6} A 142 88 0 1 1 ${cx - 142} ${cy + depth + 6} A 142 88 0 1 1 ${cx + 142} ${cy + depth + 6}" />
      </circle>
    </g>

    ${bars}
    <line x1="756" y1="378" x2="1398" y2="378" stroke="${T.border}" stroke-width="1" />
    <text x="756" y="401" class="mono" font-size="11.5" fill="${T.secondary}">${esc(fmtMb(totalBytes))} ${esc(t.mbAnalyzed)} <tspan fill="${T.cyanBright}" font-weight="700">${data.stats.repos}</tspan> ${esc(t.publicRepos)}</text>`;

  return svgFrame(W, H, `${t.terminalTitle} — ${t.langTitle}`, defs, styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 4. UNIFIED FULL-WIDTH CAPABILITIES + TELEMETRY + 3D CRYSTAL VAULT (1440×382)
// ---------------------------------------------------------------------------
function renderCapabilitiesVault(lang) {
  const t = I18N[lang];
  const W = 1440;
  const H = 382;

  const groups = config.skills ?? [];
  const gap = 16;
  const innerW = W - 84 - (groups.length - 1) * gap;
  const weights = groups.map((g) => (g.items.length > 4 ? 2.15 : 1.0));
  const totalW = weights.reduce((s, w) => s + w, 0);

  let cx = 42;
  const skillPanels = groups
    .map((g, i) => {
      const colW = (innerW * weights[i]) / totalW;
      const x = cx;
      cx += colW + gap;
      const y = 70;
      const cols = g.items.length > 4 ? 4 : 2;
      const pw = (colW - 26 - (cols - 1) * 8) / cols;
      const pills = g.items
        .map((item, idx) => {
          const row = Math.floor(idx / cols);
          const col = idx % cols;
          const px = x + 13 + col * (pw + 8);
          const py = y + 38 + row * 30;
          return `<rect x="${px.toFixed(1)}" y="${py}" width="${pw.toFixed(1)}" height="23" rx="6" fill="#16223a" stroke="${g.accent}" stroke-opacity="0.46" stroke-width="1" />` +
            `<text x="${(px + pw / 2).toFixed(1)}" y="${py + 15}" text-anchor="middle" class="mono" font-size="11" font-weight="600" fill="${T.text}">${esc(item)}</text>`;
        })
        .join("");
      return `
        <g>
          <rect x="${x.toFixed(1)}" y="${y}" width="${colW.toFixed(1)}" height="104" rx="12" fill="#111a2d" fill-opacity="0.88" stroke="${T.border}" stroke-width="1.1" />
          <rect x="${x.toFixed(1)}" y="${y}" width="${colW.toFixed(1)}" height="3" rx="1.5" fill="${g.accent}" opacity="0.88" />
          <text x="${(x + 14).toFixed(1)}" y="${y + 24}" class="mono" font-size="10.5" font-weight="700" letter-spacing="1" fill="${g.accent}">${esc(g.group[lang].toUpperCase())}</text>
          ${pills}
        </g>`;
    })
    .join("");

  const metrics = [
    { label: t.metricRepos, val: String(data.stats.repos), c: T.primaryBright },
    { label: t.metricStars, val: String(data.stats.stars), c: T.goldBright },
    { label: t.metricContribs, val: String(data.contributions.total), c: T.cyanBright },
    { label: t.metricCommits, val: String(data.stats.commits), c: T.text },
    { label: t.metricPrs, val: String(data.stats.pullRequests), c: T.irisBright },
    { label: t.metricFollowers, val: String(data.stats.followers), c: T.emeraldBright },
  ];

  const metricBoxes = metrics
    .map((m, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 42 + col * 218;
      const y = 228 + row * 66;
      return `
        <rect x="${x}" y="${y}" width="204" height="54" rx="10" fill="#111a2d" stroke="${T.border}" stroke-width="1.1" />
        <text x="${x + 18}" y="${y + 26}" class="sans" font-size="22" font-weight="800" fill="${m.c}">${esc(m.val)}</text>
        <text x="${x + 18}" y="${y + 44}" class="mono" font-size="10" letter-spacing="0.8" fill="${T.muted}">${esc(m.label.toUpperCase())}</text>`;
    })
    .join("");

  const badges = [
    { title: t.badgeRepos, val: `${data.stats.repos}`, top: "#7db8ff", left: "#3d6fd6", right: "#1f3e8a" },
    { title: t.badgeStars, val: `${data.stats.stars}`, top: "#f8e9c6", left: "#e7c888", right: "#9b7838" },
    { title: t.badgeStreak, val: `${data.stats.longestStreak}${t.days}`, top: "#86f2c7", left: "#34d399", right: "#0f7a59" },
    { title: t.badgeTenure, val: fmtMemberSince(data.user.createdAt, lang), top: "#beb4ff", left: "#8b7bff", right: "#4c3db0" },
  ];

  const vaultCards = badges
    .map((b, i) => {
      const x = 736 + i * 168;
      const y = 228;
      const delay = (i * 0.55).toFixed(2);
      return `
        <rect x="${x}" y="${y}" width="154" height="120" rx="12" fill="#111a2d" stroke="${b.left}" stroke-opacity="0.48" stroke-width="1.1" />
        <g class="gemFloat" style="animation-delay:${delay}s">
          <polygon points="${x + 77},${y + 16} ${x + 99},${y + 28} ${x + 77},${y + 40} ${x + 55},${y + 28}" fill="${b.top}" />
          <polygon points="${x + 55},${y + 28} ${x + 77},${y + 40} ${x + 77},${y + 62} ${x + 55},${y + 50}" fill="${b.left}" />
          <polygon points="${x + 77},${y + 40} ${x + 99},${y + 28} ${x + 99},${y + 50} ${x + 77},${y + 62}" fill="${b.right}" />
          <polygon points="${x + 77},${y + 16} ${x + 99},${y + 28} ${x + 77},${y + 40} ${x + 55},${y + 28}" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="0.8" />
        </g>
        <text x="${x + 77}" y="${y + 88}" text-anchor="middle" class="sans" font-size="${b.val.length > 5 ? 15 : 19}" font-weight="800" fill="${T.text}">${esc(b.val)}</text>
        <text x="${x + 77}" y="${y + 106}" text-anchor="middle" class="mono" font-size="9" letter-spacing="0.9" fill="${T.muted}">${esc(b.title)}</text>`;
    })
    .join("");

  const styles = `
    @keyframes gemHover { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-5px); } }
    .gemFloat { animation: gemHover 4.5s ease-in-out infinite; }`;

  const body = `
    <rect x="0" y="0" width="460" height="${H}" fill="url(#sheenSweep)" class="sweeper" />
    <g transform="translate(42, 42)">
      <rect x="0" y="-11" width="11" height="11" rx="2.5" fill="${T.primary}" />
      <text x="22" y="0" class="mono" font-size="14" font-weight="700" letter-spacing="1.6" fill="${T.text}">${esc(t.skillsTitle)}</text>
      <text x="22" y="18" class="sans" font-size="12" fill="${T.muted}">${esc(t.skillsSub)}</text>
    </g>
    ${skillPanels}

    <line x1="42" y1="194" x2="${W - 42}" y2="194" stroke="url(#auroraRibbon)" stroke-width="1.2" opacity="0.6" />

    <g transform="translate(42, 214)">
      <rect x="0" y="-10" width="10" height="10" rx="2" fill="${T.emerald}" />
      <text x="20" y="0" class="mono" font-size="12.5" font-weight="700" letter-spacing="1.4" fill="${T.text}">${esc(t.telemetryTitle)}</text>
    </g>
    <g transform="translate(736, 214)">
      <rect x="0" y="-10" width="10" height="10" rx="2" fill="${T.gold}" />
      <text x="20" y="0" class="mono" font-size="12.5" font-weight="700" letter-spacing="1.4" fill="${T.text}">${esc(t.vaultTitle)}</text>
      <text x="220" y="0" class="sans" font-size="11.5" fill="${T.muted}">${esc(t.vaultSub)}</text>
    </g>

    <line x1="712" y1="210" x2="712" y2="352" stroke="${T.border}" stroke-width="1" />
    ${metricBoxes}
    ${vaultCards}`;

  return svgFrame(W, H, `${t.skillsTitle} — ${t.vaultTitle}`, "", styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 5. FULL-WIDTH FLUSH 3D PROJECT CARDS (716×188, 2-up = 1440px edge-to-edge!)
// ---------------------------------------------------------------------------
function renderIsoProjectIcon(repo, x, y) {
  const name = (repo.name || "").toLowerCase();
  const lang = (repo.primaryLanguage || "").toLowerCase();

  if (name.includes("sql") || lang.includes("sql")) {
    return `<g transform="translate(${x},${y})" class="iconFloat">
      <ellipse cx="30" cy="48" rx="24" ry="8.5" fill="#0e4259" />
      <rect x="6" y="37" width="48" height="11" fill="#156384" />
      <ellipse cx="30" cy="37" rx="24" ry="8.5" fill="#2dd4e6" />
      <rect x="6" y="23" width="48" height="11" fill="#1b8261" />
      <ellipse cx="30" cy="23" rx="24" ry="8.5" fill="#34d399" />
      <rect x="6" y="10" width="48" height="9" fill="#2b52a8" />
      <ellipse cx="30" cy="10" rx="24" ry="8.5" fill="#8fb4ff" />
    </g>`;
  }
  if (name.includes("ai") || name.includes("neural") || name.includes("llm")) {
    return `<g transform="translate(${x},${y})" class="iconFloat">
      <polygon points="30,4 54,19 54,44 30,58 6,44 6,19" fill="#1a183b" stroke="${T.irisBright}" stroke-width="1.4" />
      <line x1="30" y1="4" x2="30" y2="58" stroke="${T.cyanBright}" stroke-opacity="0.6" stroke-width="1.1" />
      <line x1="6" y1="19" x2="54" y2="44" stroke="${T.primaryBright}" stroke-opacity="0.7" stroke-width="1.1" />
      <line x1="54" y1="19" x2="6" y2="44" stroke="${T.emeraldBright}" stroke-opacity="0.7" stroke-width="1.1" />
      <circle cx="30" cy="4" r="3.4" fill="${T.goldBright}" />
      <circle cx="54" cy="19" r="3" fill="${T.cyanBright}" />
      <circle cx="6" cy="19" r="3" fill="${T.primaryBright}" />
      <circle cx="30" cy="31" r="5.5" fill="${T.irisBright}" />
      <circle cx="54" cy="44" r="3" fill="${T.emeraldBright}" />
      <circle cx="6" cy="44" r="3" fill="${T.iris}" />
      <circle cx="30" cy="58" r="3.4" fill="${T.cyan}" />
    </g>`;
  }
  if (lang === "c" || lang === "c++" || name.includes("c-egitimi")) {
    return `<g transform="translate(${x},${y})" class="iconFloat">
      ${drawIsoBox(30, 44, 25, 12, 11, "#5383ff", "#2b4cc4", "#182d6e", "#8fb4ff", 0.55)}
      ${drawIsoBox(30, 32, 15, 7, 6, "#8cf0fa", "#2dd4e6", "#0d8fa6", "#ffffff", 0.7)}
    </g>`;
  }
  if (lang === "dart" || name.includes("flutter")) {
    return `<g transform="translate(${x},${y})" class="iconFloat">
      ${drawIsoBox(22, 50, 17, 8, 24, "#5383ff", "#2b4cc4", "#1a2f6e", "#8fb4ff", 0.5)}
      ${drawIsoBox(38, 46, 16, 7.5, 28, "#8cf0fa", "#2dd4e6", "#0d8fa6", "#ffffff", 0.6)}
    </g>`;
  }
  if (lang === "python" || name.includes("hud") || name.includes("jarvis")) {
    return `<g transform="translate(${x},${y})" class="iconFloat">
      <circle cx="30" cy="31" r="23" fill="#131f3a" stroke="${T.cyan}" stroke-width="1.5" />
      <ellipse cx="30" cy="31" rx="23" ry="7.5" fill="none" stroke="${T.emeraldBright}" stroke-width="1.2" />
      <ellipse cx="30" cy="31" rx="9" ry="23" fill="none" stroke="${T.irisBright}" stroke-width="1.2" />
      <ellipse cx="30" cy="31" rx="29" ry="6.5" fill="none" stroke="${T.goldBright}" stroke-opacity="0.78" stroke-width="1.3" transform="rotate(-24 30 31)" />
      <circle cx="30" cy="31" r="3.4" fill="${T.goldBright}" />
    </g>`;
  }
  return `<g transform="translate(${x},${y})" class="iconFloat">
    ${drawIsoBox(30, 52, 23, 10, 10, "#5383ff", "#2b4cc4", "#182d6e", "#8fb4ff", 0.45)}
    ${drawIsoBox(30, 39, 19, 8.5, 10, "#8b7bff", "#5946c2", "#35287a", "#beb4ff", 0.5)}
    ${drawIsoBox(30, 26, 14, 6.5, 9, "#34d399", "#0f8f68", "#0a5741", "#86f2c7", 0.6)}
  </g>`;
}

function renderProjectCard(repo, lang, index) {
  const t = I18N[lang];
  const W = 716;
  const H = 188;
  const rawDesc = repo.description?.trim() ? repo.description.trim() : t.cardNoDesc;
  const lines = wrapText(rawDesc, 66, 2);
  const langLabel = repo.primaryLanguage || t.noLang;
  const updated = fmtMonth(repo.pushedAt || repo.updatedAt);
  const accentPool = [T.cyan, T.primary, T.iris, T.emerald, T.gold];
  const topAccent = accentPool[index % accentPool.length];
  const delay = (index * 0.65).toFixed(2);

  const defs = `
    <radialGradient id="pGlow" cx="10%" cy="50%" r="38%">
      <stop offset="0%" stop-color="${topAccent}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${T.deep}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes icoLev { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }
    .iconFloat { animation: icoLev 4.8s ease-in-out ${delay}s infinite; }`;

  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#pGlow)" />
    <rect x="0" y="0" width="240" height="${H}" fill="url(#sheenSweep)" class="sweeper" style="animation-delay:${delay}s" />
    <rect x="30" y="0" width="136" height="3" rx="1.5" fill="${topAccent}" opacity="0.9" />

    <!-- 3D Pedestal -->
    <rect x="28" y="34" width="84" height="84" rx="18" fill="#131e36" stroke="${topAccent}" stroke-opacity="0.48" stroke-width="1.2" />
    ${renderIsoProjectIcon(repo, 40, 44)}

    <text x="134" y="60" class="sans" font-size="22" font-weight="700" fill="${T.text}">${esc(truncate(repo.name, 34))}</text>
    <text x="684" y="60" text-anchor="end" class="mono" font-size="11.5" font-weight="700" fill="${topAccent}">${String(index + 1).padStart(2, "0")}</text>

    ${lines
      .map((ln, idx) => `<text x="134" y="${88 + idx * 20}" class="sans" font-size="13.5" fill="${T.secondary}">${esc(ln)}</text>`)
      .join("\n    ")}

    <line x1="28" y1="138" x2="688" y2="138" stroke="${T.border}" stroke-width="1" />
    <circle cx="38" cy="162" r="5" fill="${repo.primaryLanguageColor || topAccent}" />
    <text x="52" y="166.5" class="mono" font-size="12" font-weight="600" fill="${T.text}">${esc(langLabel)}</text>

    <g transform="translate(688, 166.5)" text-anchor="end">
      <text x="0" y="0" class="mono" font-size="12" fill="${T.muted}">★ <tspan fill="${T.goldBright}" font-weight="700">${repo.stars}</tspan>   ⑂ ${repo.forks}   ·   ${esc(t.cardUpdated)} ${esc(updated)}</text>
    </g>`;

  return svgFrame(W, H, `${repo.name} — ${rawDesc}`, defs, styles, 14) + body + svgEnd(W, H, 14);
}

// ---------------------------------------------------------------------------
// 6. FULL-WIDTH AURORA HORIZON FOOTER (1440×112)
// ---------------------------------------------------------------------------
function renderFooter(lang) {
  const t = I18N[lang];
  const W = 1440;
  const H = 112;
  const syncStamp = `${fmtDate(data.fetchedAt)} ${String(data.fetchedAt || "").slice(11, 16)} UTC`;

  const defs = `
    <radialGradient id="footerAura" cx="50%" cy="210%" r="80%">
      <stop offset="0%" stop-color="${T.cyan}" stop-opacity="0.34" />
      <stop offset="45%" stop-color="${T.primary}" stop-opacity="0.18" />
      <stop offset="100%" stop-color="${T.deep}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes ftrWave { from { stroke-dashoffset: 1520; } to { stroke-dashoffset: 0; } }
    .ftrArc { stroke-dasharray: 280 1240; animation: ftrWave 7s linear infinite; }`;

  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#footerAura)" />
    <path d="M -40 122 Q 720 34 1480 122" fill="none" stroke="${T.border}" stroke-width="1.4" />
    <path d="M -40 122 Q 720 34 1480 122" fill="none" stroke="url(#gitStream)" stroke-width="2.4" class="ftrArc" />
    <text x="720" y="44" text-anchor="middle" class="sans" font-size="14.5" font-weight="600" fill="${T.text}">${esc(config.name)} · ${esc(config.institution[lang])}</text>
    <text x="720" y="70" text-anchor="middle" class="mono" font-size="11.5" fill="${T.muted}">${esc(t.footerSync)} · ${esc(syncStamp)}</text>`;

  return svgFrame(W, H, `${config.name} footer`, defs, styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 7. RANK REPOS & BUILD CLEAN HTML/MARKDOWN README.md & README.tr.md
// ---------------------------------------------------------------------------
function rankRepositories() {
  const excluded = new Set((config.projects?.exclude ?? []).map((n) => n.toLowerCase()));
  const pinned = config.projects?.pinOrder ?? [];
  const pinRank = new Map(pinned.map((n, i) => [n.toLowerCase(), i]));

  return (data.repositories ?? [])
    .filter((r) => !excluded.has(r.name.toLowerCase()))
    .sort((a, b) => {
      const pa = pinRank.has(a.name.toLowerCase()) ? pinRank.get(a.name.toLowerCase()) : 999;
      const pb = pinRank.has(b.name.toLowerCase()) ? pinRank.get(b.name.toLowerCase()) : 999;
      if (pa !== pb) return pa - pb;
      const score = (r) => {
        let s = (r.stars || 0) * 35;
        s += r.description?.trim() ? 28 : 0;
        s += r.primaryLanguage ? 18 : 0;
        s += Math.min(20, (r.languages?.length ?? 0) * 5);
        const ageDays = (Date.now() - Date.parse(r.pushedAt || r.updatedAt || 0)) / 86400000;
        if (Number.isFinite(ageDays) && ageDays < 90) s += Math.round((90 - ageDays) * 0.35);
        return s;
      };
      const diff = score(b) - score(a);
      return diff !== 0 ? diff : Date.parse(b.pushedAt || 0) - Date.parse(a.pushedAt || 0);
    });
}

function buildReadme(lang, featured, archive) {
  const t = I18N[lang];
  const githubLink = config.links.find((l) => l.id === "github")?.url || `https://github.com/${config.username}`;
  const linkedinLink = config.links.find((l) => l.id === "linkedin")?.url || "";
  const sb = T.shieldsBadges;

  // PURE HTML badge bar (Fixes raw Markdown **EN** bug seen in s.png!)
  const enColor = lang === "en" ? sb.linkedin : sb.inactive;
  const trColor = lang === "tr" ? sb.linkedin : sb.inactive;
  const enLabel = lang === "en" ? "EN%20%E2%97%8F" : "EN";
  const trLabel = lang === "tr" ? "TR%20%E2%97%8F" : "TR";

  const topBar = [
    `<a href="README.md"><img src="https://img.shields.io/badge/LANG-${enLabel}-${enColor}?style=for-the-badge&amp;labelColor=${sb.labelColor}" alt="English" /></a>`,
    `<a href="README.tr.md"><img src="https://img.shields.io/badge/LANG-${trLabel}-${trColor}?style=for-the-badge&amp;labelColor=${sb.labelColor}" alt="Türkçe" /></a>`,
    linkedinLink
      ? `<a href="${linkedinLink}"><img src="https://img.shields.io/badge/LinkedIn-muhammed--ali3450-${sb.linkedin}?style=for-the-badge&amp;logo=linkedin&amp;logoColor=e2e8f0&amp;labelColor=${sb.labelColor}" alt="LinkedIn" /></a>`
      : "",
    `<a href="${githubLink}"><img src="https://img.shields.io/badge/GitHub-ali--3450coder-${sb.github}?style=for-the-badge&amp;logo=github&amp;logoColor=e2e8f0&amp;labelColor=${sb.labelColor}" alt="GitHub" /></a>`,
    `<img src="https://img.shields.io/badge/F%C4%B1rat_University-Software_Engineering-${sb.university}?style=for-the-badge&amp;labelColor=${sb.labelColor}" alt="Fırat University" />`,
  ]
    .filter(Boolean)
    .join(" &nbsp; ");

  // Flush edge-to-edge 2-column project rows (zero ugly gaps, individually clickable!)
  const projectRows = [];
  for (let i = 0; i < featured.length; i += 2) {
    const pair = featured.slice(i, i + 2);
    const cells = pair
      .map((r) => `<a href="${esc(r.url)}"><img src="profile/cards/project-${slugify(r.name)}-${lang}.svg" width="${pair.length === 1 ? "100%" : "49.6%"}" alt="${esc(r.name)}" /></a>`)
      .join(" ");
    projectRows.push(`<p align="center">${cells}</p>`);
  }

  let archiveSection = "";
  if (archive.length > 0) {
    const rows = archive
      .map((r) => {
        const desc = r.description?.trim() ? r.description.trim() : t.noDesc;
        const langName = r.primaryLanguage || t.noLang;
        return `| [**${r.name}**](${r.url}) | ${desc.replaceAll("|", "\\|")} | \`${langName}\` | ${r.stars} | \`${fmtDate(r.pushedAt || r.updatedAt)}\` |`;
      })
      .join("\n");
    archiveSection = [
      "",
      `### ${t.archiveHeading}`,
      "",
      `| ${t.archiveColRepo} | ${t.archiveColDesc} | ${t.archiveColLang} | ${t.archiveColStars} | ${t.archiveColUpdated} |`,
      `| :--- | :--- | :---: | :---: | :---: |`,
      rows,
      "",
    ].join("\n");
  }

  return [
    `<p align="center"><a href="${linkedinLink || githubLink}"><img src="profile/cards/hero-${lang}.svg" width="100%" alt="${esc(config.name)} — ${esc(config.role[lang])}" /></a></p>`,
    ``,
    `<p align="center">${topBar}</p>`,
    ``,
    `<p align="center"><img src="profile/cards/matrix-3d-${lang}.svg" width="100%" alt="${esc(t.matrixTitle)}" /></p>`,
    ``,
    `<p align="center"><img src="profile/cards/studio-deck-${lang}.svg" width="100%" alt="${esc(t.terminalTitle)} — ${esc(t.langTitle)}" /></p>`,
    ``,
    `<p align="center"><img src="profile/cards/capabilities-vault-${lang}.svg" width="100%" alt="${esc(t.skillsTitle)} — ${esc(t.vaultTitle)}" /></p>`,
    ``,
    `### ${t.projectsHeading}`,
    ``,
    ...projectRows,
    archiveSection,
    `<p align="center"><img src="profile/cards/footer-${lang}.svg" width="100%" alt="${esc(config.name)} footer" /></p>`,
    ``,
  ].join("\n");
}

// ---------------------------------------------------------------------------
// EXECUTE GENERATION
// ---------------------------------------------------------------------------
await mkdir(cardsDir, { recursive: true });
for (const file of await readdir(cardsDir)) {
  if (file.endsWith(".svg")) await unlink(join(cardsDir, file));
}

const ranked = rankRepositories();
const maxFeatured = Math.max(0, Number(config.projects?.maxFeaturedCards ?? 10));
const featured = ranked.slice(0, maxFeatured);
const archive = ranked.slice(maxFeatured);

let count = 0;
for (const lang of LANGS) {
  await writeFile(join(cardsDir, `hero-${lang}.svg`), renderHero(lang), "utf8");
  await writeFile(join(cardsDir, `matrix-3d-${lang}.svg`), renderMatrix3D(lang), "utf8");
  await writeFile(join(cardsDir, `studio-deck-${lang}.svg`), renderStudioDeck(lang), "utf8");
  await writeFile(join(cardsDir, `capabilities-vault-${lang}.svg`), renderCapabilitiesVault(lang), "utf8");
  await writeFile(join(cardsDir, `footer-${lang}.svg`), renderFooter(lang), "utf8");
  count += 5;

  for (const [idx, repo] of featured.entries()) {
    await writeFile(
      join(cardsDir, `project-${slugify(repo.name)}-${lang}.svg`),
      renderProjectCard(repo, lang, idx),
      "utf8"
    );
    count += 1;
  }
}

await writeFile(join(root, "README.md"), buildReadme("en", featured, archive), "utf8");
await writeFile(join(root, "README.tr.md"), buildReadme("tr", featured, archive), "utf8");

console.log(
  `Generated ${count} Astral Cobalt 3D SVGs (${featured.length} featured cards, ${archive.length} archived) + README.md & README.tr.md.`
);
