import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const profileDir = join(root, "profile");
const cardsDir = join(profileDir, "cards");
const config = JSON.parse(await readFile(join(profileDir, "config.json"), "utf8"));
const data = JSON.parse(await readFile(join(profileDir, "data/github.json"), "utf8"));
const heroBgBuffer = await readFile(join(profileDir, "assets/hero-blackhole-dual.jpg"));
const heroBgDataUri = `data:image/jpeg;base64,${heroBgBuffer.toString("base64")}`;

const T = config.theme;
const LANGS = ["en", "tr"];
const GH_BG = "#0d1117";

const I18N = {
  en: {
    synced: "LIVE SYNC",
    repos: "REPOS",
    stars: "STARS",
    contribs: "CONTRIBUTIONS",
    streakLabel: "STREAK",
    matrixTitle: "3D HOLOGRAPHIC CONTRIBUTION MATRIX & GIT STREAM",
    matrixSub: "Rolling 365-day live GitHub telemetry · continuous scan deck",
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
    vaultSub: "Computed live from GitHub API",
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
    matrixTitle: "3B HOLOGRAFİK KATKI MATRİSİ & GIT AKIŞI",
    matrixSub: "Son 365 günlük canlı GitHub verisi · kesintisiz tarama yüzeyi",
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
    vaultSub: "Canlı GitHub API üzerinden hesaplanır",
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
  return s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;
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
// SEAMLESS OPEN-CANVAS FRAME (melts right into GitHub #0d1117; classy dark slab on Light #fff)
// ---------------------------------------------------------------------------
function svgOpen(width, height, label, extraDefs = "", extraStyles = "", rx = 18) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(label)}">
  <defs>
    <linearGradient id="dualBeam" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${T.primary}" stop-opacity="0" />
      <stop offset="22%" stop-color="${T.cyan}" stop-opacity="0.88" />
      <stop offset="52%" stop-color="${T.goldBright}" stop-opacity="0.95" />
      <stop offset="78%" stop-color="${T.iris}" stop-opacity="0.82" />
      <stop offset="100%" stop-color="${T.primary}" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="wideScan" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${T.cyan}" stop-opacity="0" />
      <stop offset="45%" stop-color="${T.cyan}" stop-opacity="0.11" />
      <stop offset="55%" stop-color="${T.goldBright}" stop-opacity="0.12" />
      <stop offset="100%" stop-color="${T.iris}" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="gitStream" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${T.primary}" />
      <stop offset="28%" stop-color="${T.cyan}" />
      <stop offset="54%" stop-color="${T.emerald}" />
      <stop offset="78%" stop-color="${T.goldBright}" />
      <stop offset="100%" stop-color="${T.iris}" />
    </linearGradient>
    <linearGradient id="streakLight" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
      <stop offset="80%" stop-color="${T.cyanBright}" stop-opacity="0.72" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.95" />
    </linearGradient>
    <linearGradient id="streakGold" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
      <stop offset="80%" stop-color="${T.gold}" stop-opacity="0.75" />
      <stop offset="100%" stop-color="#fff8e1" stop-opacity="0.95" />
    </linearGradient>
    <linearGradient id="subtleRim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${T.cyan}" stop-opacity="0" />
      <stop offset="50%" stop-color="${T.cyan}" stop-opacity="0.24" />
      <stop offset="100%" stop-color="${T.gold}" stop-opacity="0" />
    </linearGradient>
    <clipPath id="canvasClip">
      <rect x="0" y="0" width="${width}" height="${height}" rx="${rx}" />
    </clipPath>
    ${extraDefs}
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes blink { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
      @keyframes fullSweep { 0% { transform: translateX(-${Math.round(width * 0.4)}px); } 100% { transform: translateX(${width + 80}px); } }
      @keyframes shootX { 0% { transform: translateX(-320px); opacity: 0; } 12% { opacity: 0.9; } 85% { opacity: 0.85; } 100% { transform: translateX(${width + 180}px); opacity: 0; } }
      @keyframes driftY { 0%, 100% { transform: translateY(0px); opacity: 0.35; } 50% { transform: translateY(-10px); opacity: 0.95; } }
      .blink { animation: blink 2s ease-in-out infinite; }
      .radarSweep { animation: fullSweep 7.2s ease-in-out infinite; }
      .meteorA { animation: shootX 6.2s linear infinite; }
      .meteorB { animation: shootX 8.6s linear 2.4s infinite; }
      .meteorC { animation: shootX 7.4s linear 4.1s infinite; }
      .stFloatA { animation: driftY 4.5s ease-in-out infinite; }
      .stFloatB { animation: driftY 6.1s ease-in-out 1.4s infinite; }
      .stFloatC { animation: driftY 5.2s ease-in-out 2.8s infinite; }
      ${extraStyles}
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { animation: none !important; transition: none !important; }
      }
    </style>
  </defs>
  <g clip-path="url(#canvasClip)">
    <rect x="0" y="0" width="${width}" height="${height}" fill="${GH_BG}" />`;
}

function svgClose(width, height, rx = 18) {
  // Subtle hairline edge only (invisible blending on GitHub dark #0d1117, crisp floating stage on Light #fff)
  return `  </g>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${rx}" fill="none" stroke="url(#subtleRim)" stroke-width="1" />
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
// 1. FULL-BLEED KINETIC HERO (1440×496 — Dual-Temperature Black-Hole Raven)
// ---------------------------------------------------------------------------
function renderHero(lang) {
  const t = I18N[lang];
  const W = 1440;
  const H = 496;
  const syncDate = fmtDate(data.fetchedAt);

  const defs = `
    <radialGradient id="coolNebula" cx="18%" cy="40%" r="48%">
      <stop offset="0%" stop-color="${T.primary}" stop-opacity="0.22" />
      <stop offset="55%" stop-color="${T.iris}" stop-opacity="0.07" />
      <stop offset="100%" stop-color="${GH_BG}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="goldCoreGlow" cx="76%" cy="50%" r="32%">
      <stop offset="0%" stop-color="${T.gold}" stop-opacity="0.16" />
      <stop offset="100%" stop-color="${GH_BG}" stop-opacity="0" />
    </radialGradient>
    <clipPath id="rightOrbitMask">
      <rect x="580" y="0" width="860" height="496" />
    </clipPath>`;

  const styles = `
    @keyframes orbA { from { stroke-dashoffset: 840; } to { stroke-dashoffset: 0; } }
    @keyframes orbB { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 760; } }
    @keyframes breatheAura { 0%, 100% { opacity: 0.6; } 50% { opacity: 1; } }
    @keyframes beamSlide { 0% { transform: translateX(-600px); } 100% { transform: translateX(1520px); } }
    .ringWideA { stroke-dasharray: 210 630; animation: orbA 8s linear infinite; }
    .ringWideB { stroke-dasharray: 160 600; animation: orbB 10.5s linear infinite; }
    .auraPulse { animation: breatheAura 4.8s ease-in-out infinite; }
    .horizonBeam { animation: beamSlide 6.8s ease-in-out infinite; }`;

  const body = `
    <image href="${heroBgDataUri}" x="0" y="0" width="1440" height="496" preserveAspectRatio="xMidYMid slice" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#coolNebula)" class="auraPulse" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#goldCoreGlow)" class="auraPulse" />

    <!-- FULL-WIDTH kinetic shooting starlight streaks across sky (clear of hero title!) -->
    <g>
      <rect x="0" y="42" width="240" height="1.6" rx="1" fill="url(#streakLight)" class="meteorA" />
      <rect x="0" y="458" width="290" height="1.8" rx="1" fill="url(#streakGold)" class="meteorB" />
      <rect x="0" y="22" width="180" height="1.3" rx="1" fill="url(#streakLight)" class="meteorC" />
    </g>

    <!-- Wide sweeping 3D plasma orbital arcs clipped cleanly outside the left typography zone -->
    <g clip-path="url(#rightOrbitMask)">
      <g transform="rotate(-11 940 248)" fill="none">
        <ellipse cx="940" cy="248" rx="490" ry="118" stroke="${T.cyan}" stroke-opacity="0.16" stroke-width="1" />
        <ellipse cx="940" cy="248" rx="490" ry="118" stroke="url(#dualBeam)" stroke-width="2" class="ringWideA" />
        <circle r="4" fill="${T.cyanBright}">
          <animateMotion dur="10s" repeatCount="indefinite" path="M 1430 248 A 490 118 0 1 1 450 248 A 490 118 0 1 1 1430 248" />
        </circle>
      </g>
      <g transform="rotate(14 1085 248)" fill="none">
        <ellipse cx="1085" cy="248" rx="288" ry="82" stroke="${T.gold}" stroke-opacity="0.24" stroke-width="1" />
        <ellipse cx="1085" cy="248" rx="288" ry="82" stroke="${T.goldBright}" stroke-width="2" class="ringWideB" />
        <circle r="3.8" fill="${T.goldBright}">
          <animateMotion dur="9s" repeatCount="indefinite" path="M 797 248 A 288 82 0 1 0 1373 248 A 288 82 0 1 0 797 248" />
        </circle>
      </g>
    </g>

    <!-- Full-canvas ambient drifting stardust -->
    <g>
      <circle cx="118" cy="96" r="1.5" fill="${T.cyanBright}" class="stFloatA" />
      <circle cx="312" cy="54" r="1.4" fill="${T.goldBright}" class="stFloatB" />
      <circle cx="510" cy="140" r="1.6" fill="${T.primaryBright}" class="stFloatC" />
      <circle cx="642" cy="396" r="1.5" fill="${T.cyan}" class="stFloatA" />
      <circle cx="782" cy="64" r="1.8" fill="${T.goldBright}" class="stFloatB" />
      <circle cx="1368" cy="112" r="1.6" fill="${T.cyanBright}" class="stFloatC" />
      <circle cx="1294" cy="408" r="1.5" fill="${T.gold}" class="stFloatA" />
      <circle cx="426" cy="436" r="1.4" fill="${T.irisBright}" class="stFloatB" />
    </g>

    <!-- Full-width sweeping radar shimmer -->
    <rect x="0" y="0" width="520" height="${H}" fill="url(#wideScan)" class="radarSweep" />
    <rect x="0" y="${H - 2}" width="600" height="2" fill="url(#dualBeam)" class="horizonBeam" />

    <!-- Open executive identity (no heavy inner card box!) -->
    <g transform="translate(56, 0)">
      <path d="M 10 92 L 12.8 100 L 20.5 102.8 L 12.8 105.6 L 10 113.5 L 7.2 105.6 L -0.5 102.8 L 7.2 100 Z" fill="${T.goldBright}" />
      <text x="32" y="108" class="mono" font-size="13.5" font-weight="600" letter-spacing="3.2" fill="${T.goldBright}">${esc(config.eyebrow[lang])}</text>

      <text x="0" y="196" class="sans" font-size="80" font-weight="800" letter-spacing="-2.8" fill="${T.text}">${esc(config.name)}</text>
      <text x="2" y="244" class="sans" font-size="23" font-weight="500" fill="${T.secondary}">${esc(config.role[lang])}</text>
      <text x="2" y="276" class="mono" font-size="14" fill="${T.muted}">${esc(config.handle)}  ·  github.com/${esc(config.username)}</text>

      <line x1="2" y1="312" x2="540" y2="312" stroke="url(#dualBeam)" stroke-width="1.5" />

      <g transform="translate(2, 348)">
        <circle cx="6" cy="-4" r="4.5" fill="${T.emerald}" class="blink" />
        <text x="20" y="0" class="mono" font-size="12" font-weight="600" letter-spacing="1.6" fill="${T.emeraldBright}">${esc(t.synced)} · ${esc(syncDate)}</text>
      </g>

      <!-- Open minimalist hairline KPI strip (zero cramped boxes!) -->
      <g transform="translate(2, 396)">
        <text x="0" y="0" class="sans" font-size="28" font-weight="800" fill="${T.text}">${data.stats.repos}</text>
        <text x="0" y="20" class="mono" font-size="10" letter-spacing="1.4" fill="${T.cyanBright}">${esc(t.repos)}</text>

        <line x1="94" y1="-22" x2="94" y2="20" stroke="#2a3a54" stroke-width="1" />

        <text x="122" y="0" class="sans" font-size="28" font-weight="800" fill="${T.goldBright}">${data.stats.stars}</text>
        <text x="122" y="20" class="mono" font-size="10" letter-spacing="1.4" fill="${T.gold}">${esc(t.stars)}</text>

        <line x1="208" y1="-22" x2="208" y2="20" stroke="#2a3a54" stroke-width="1" />

        <text x="236" y="0" class="sans" font-size="28" font-weight="800" fill="${T.cyanBright}">${data.contributions.total}</text>
        <text x="236" y="20" class="mono" font-size="10" letter-spacing="1.4" fill="${T.muted}">${esc(t.contribs)} (365D)</text>

        <line x1="398" y1="-22" x2="398" y2="20" stroke="#2a3a54" stroke-width="1" />

        <text x="426" y="0" class="sans" font-size="28" font-weight="800" fill="${T.emeraldBright}">${data.stats.longestStreak}${esc(t.days)}</text>
        <text x="426" y="20" class="mono" font-size="10" letter-spacing="1.4" fill="${T.muted}">${esc(t.streakLabel)}</text>
      </g>
    </g>

    <!-- Bottom-right minimalist LinkedIn link indicator -->
    <g transform="translate(1254, 434)">
      <text x="75" y="18" text-anchor="middle" class="mono" font-size="12" font-weight="700" letter-spacing="1.2" fill="${T.goldBright}">in  LINKEDIN ↗</text>
      <line x1="16" y1="26" x2="134" y2="26" stroke="${T.gold}" stroke-opacity="0.55" stroke-width="1" />
    </g>`;

  return svgOpen(W, H, `${config.name} — ${config.role[lang]}`, defs, styles) + body + svgClose(W, H);
}

// ---------------------------------------------------------------------------
// 2. OPEN-CANVAS 3D HOLOGRAPHIC CONTRIBUTION MATRIX + FULL-SPAN GIT STREAM
// ---------------------------------------------------------------------------
function renderMatrix3D(lang) {
  const t = I18N[lang];
  const W = 1440;
  const H = 446;

  const weeks = (data.contributions.weeks ?? []).slice(-48);
  const cols = weeks.length || 1;
  const rows = 7;

  const originX = 160;
  const originY = 152;
  const ux = 24.8;
  const uy = 2.0;
  const vx = -14.2;
  const vy = 9.4;
  const rx = 9.6;
  const ry = 4.6;

  const levelHeight = (level, count) => {
    if (level === "NONE" || count <= 0) return 6;
    if (level === "FIRST_QUARTILE") return 20 + Math.min(10, count * 2.5);
    if (level === "SECOND_QUARTILE") return 38 + Math.min(12, count * 2.2);
    if (level === "THIRD_QUARTILE") return 58 + Math.min(16, count * 1.5);
    return 82 + Math.min(22, count * 1.1);
  };

  const rampIdx = (level, count) => {
    if (level === "NONE" || count <= 0) return 0;
    if (level === "FIRST_QUARTILE") return 2;
    if (level === "SECOND_QUARTILE") return 3;
    if (level === "THIRD_QUARTILE") return 4;
    if (count >= 12) return 6;
    return 5;
  };

  const pt = (c, r) => [originX + c * ux + r * vx, originY + c * uy + r * vy];
  const pad = 1.0;
  const b0 = pt(-pad, -pad);
  const b1 = pt(cols - 1 + pad, -pad);
  const b2 = pt(cols - 1 + pad, rows - 1 + pad);
  const b3 = pt(-pad, rows - 1 + pad);

  let voxels = "";
  let peakBeacons = "";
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
        const gColor = idx === 6 ? T.goldBright : T.emeraldBright;
        peakBeacons += `<line x1="${cx.toFixed(1)}" y1="${(by - h).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(by - h - 54).toFixed(1)}" stroke="${gColor}" stroke-opacity="0.32" stroke-width="2" class="beaconPulse" style="animation-delay:${delay}s" />` +
          `<ellipse cx="${cx.toFixed(1)}" cy="${(by - h).toFixed(1)}" rx="22" ry="11" fill="${gColor}" opacity="0.26" />`;
      }
      voxels += drawIsoBox(cx, by, rx, ry, h, swatch.top, swatch.left, swatch.right, swatch.stroke, swatch.strokeOpacity, cls);
    }
  }

  // Open perspective vanishing horizon grid lines across entire 1440px width
  let horizonGrid = "";
  for (let i = 0; i <= 14; i += 1) {
    const bx = i * (W / 14);
    const tx = 720 + (bx - 720) * 0.34;
    horizonGrid += `<line x1="${tx.toFixed(1)}" y1="78" x2="${bx.toFixed(1)}" y2="338" stroke="#1f314d" stroke-opacity="0.36" stroke-width="1" />`;
  }
  for (let r = 0; r < 4; r += 1) {
    const y = 110 + r * 62;
    horizonGrid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#1f314d" stroke-opacity="${(0.14 + r * 0.08).toFixed(2)}" stroke-width="1" />`;
  }

  const recent = (data.recentCommits ?? []).slice(0, 3);
  const commitNodes = recent.map((cm, idx) => ({
    label: `${truncate(cm.repo, 22)} · ${cm.hash}`,
    x: [340, 720, 1100][idx],
    y: [364, 398, 364][idx],
    accent: [T.cyanBright, T.goldBright, T.emeraldBright][idx],
    isUpper: idx !== 1,
  }));

  const defs = `
    <radialGradient id="floorDual" cx="50%" cy="54%" r="52%">
      <stop offset="0%" stop-color="${T.cyan}" stop-opacity="0.16" />
      <stop offset="55%" stop-color="${T.primary}" stop-opacity="0.10" />
      <stop offset="100%" stop-color="${GH_BG}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes vxPulse { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-7px); } }
    @keyframes idleWave { 0%, 100% { opacity: 0.72; transform: translateY(0px); } 50% { opacity: 1; transform: translateY(-3px); } }
    @keyframes beaconFade { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.9; } }
    @keyframes streamA { from { stroke-dashoffset: 380; } to { stroke-dashoffset: 0; } }
    @keyframes streamB { from { stroke-dashoffset: 300; } to { stroke-dashoffset: 0; } }
    @keyframes streamC { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 420; } }
    .vxActive { animation: vxPulse 3.5s ease-in-out infinite; }
    .vxIdle { animation: idleWave 5.2s ease-in-out infinite; }
    .beaconPulse { animation: beaconFade 2.6s ease-in-out infinite; }
    .raceA { stroke-dasharray: 96 284; animation: streamA 3.2s linear infinite; }
    .raceB { stroke-dasharray: 76 224; animation: streamB 4.1s linear infinite; }
    .raceC { stroke-dasharray: 64 356; animation: streamC 5.2s linear infinite; }`;

  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#floorDual)" />
    ${horizonGrid}

    <!-- Continuous full-width radar plasma sweep -->
    <rect x="0" y="64" width="480" height="${H - 120}" fill="url(#wideScan)" class="radarSweep" />

    <!-- Open header (zero outer box!) -->
    <g transform="translate(36, 38)">
      <path d="M 8 0 L 10 6 L 16 8 L 10 10 L 8 16 L 6 10 L 0 8 L 6 6 Z" fill="${T.cyanBright}" transform="translate(0,-13)" />
      <text x="26" y="0" class="mono" font-size="14.5" font-weight="700" letter-spacing="2" fill="${T.text}">${esc(t.matrixTitle)}</text>
      <text x="26" y="21" class="sans" font-size="13" fill="${T.muted}">${esc(t.matrixSub)}</text>
    </g>

    <g transform="translate(1404, 38)" text-anchor="end">
      <text x="0" y="0" class="mono" font-size="15.5" font-weight="700" fill="${T.emeraldBright}">${data.contributions.total} ${esc(t.contribs.toLowerCase())}</text>
      <text x="0" y="21" class="mono" font-size="12" fill="${T.secondary}">${data.stats.commits} ${esc(t.commits)}  ·  ${data.stats.pullRequests} ${esc(t.prs)}  ·  ${esc(t.streak)}: <tspan fill="${T.goldBright}">${data.stats.longestStreak}${esc(t.days)}</tspan></text>
    </g>

    <!-- Crystalline glass baseplate -->
    <polygon points="${b0[0].toFixed(1)},${(b0[1] + 6).toFixed(1)} ${b1[0].toFixed(1)},${(b1[1] + 6).toFixed(1)} ${b2[0].toFixed(1)},${(b2[1] + 6).toFixed(1)} ${b3[0].toFixed(1)},${(b3[1] + 6).toFixed(1)}" fill="#0e1930" fill-opacity="0.72" stroke="${T.cyan}" stroke-opacity="0.32" stroke-width="1" />

    ${peakBeacons}
    ${voxels}

    <!-- Edge-to-edge 3-track racing Git Branch Streams (x=0 -> x=1440!) -->
    <g fill="none">
      <line x1="0" y1="364" x2="${W}" y2="364" stroke="#22344f" stroke-width="2" />
      <path d="M 110 364 C 210 364, 240 398, 340 398 L 1060 398 C 1150 398, 1185 364, 1290 364" stroke="#2f3264" stroke-width="1.8" />
      <line x1="0" y1="364" x2="${W}" y2="364" stroke="url(#gitStream)" stroke-width="2.6" class="raceA" />
      <path d="M 110 364 C 210 364, 240 398, 340 398 L 1060 398 C 1150 398, 1185 364, 1290 364" stroke="${T.goldBright}" stroke-width="2.1" class="raceB" />
      <line x1="0" y1="364" x2="${W}" y2="364" stroke="${T.cyanBright}" stroke-width="1.4" opacity="0.75" class="raceC" />
    </g>

    <text x="36" y="352" class="mono" font-size="11" font-weight="700" letter-spacing="1.4" fill="${T.cyanBright}">main</text>
    <text x="36" y="422" class="mono" font-size="10.5" letter-spacing="1" fill="${T.muted}">git log --live</text>

    ${commitNodes
      .map((n) => {
        const pillW = 248;
        const pillX = n.x - pillW / 2;
        if (n.isUpper) {
          return `
      <g>
        <line x1="${n.x}" y1="348" x2="${n.x}" y2="${n.y}" stroke="${n.accent}" stroke-opacity="0.75" stroke-width="1.2" />
        <circle cx="${n.x}" cy="${n.y}" r="6" fill="${GH_BG}" stroke="${n.accent}" stroke-width="2.2" />
        <circle cx="${n.x}" cy="${n.y}" r="2.2" fill="#ffffff" />
        <rect x="${pillX}" y="323" width="${pillW}" height="25" rx="12.5" fill="#111a2c" stroke="${n.accent}" stroke-opacity="0.6" stroke-width="1" />
        <text x="${n.x}" y="339.5" text-anchor="middle" class="mono" font-size="10.5" fill="${T.text}">${esc(n.label)}</text>
      </g>`;
        }
        return `
      <g>
        <rect x="${pillX}" y="385.5" width="${pillW}" height="25" rx="12.5" fill="#111a2c" stroke="${n.accent}" stroke-opacity="0.65" stroke-width="1" />
        <circle cx="${pillX + 15}" cy="398" r="4" fill="${n.accent}" />
        <circle cx="${pillX + 15}" cy="398" r="1.5" fill="#ffffff" />
        <text x="${n.x + 6}" y="402" text-anchor="middle" class="mono" font-size="10.5" fill="${T.text}">${esc(n.label)}</text>
      </g>`;
      })
      .join("")}

    <g transform="translate(1224, 412)">
      <text x="0" y="9" class="mono" font-size="10.5" fill="${T.muted}">${esc(t.less)}</text>
      ${[0, 1, 2, 3, 4, 6]
        .map((lvl, i) => `<rect x="${38 + i * 16}" y="-1" width="12" height="12" rx="3" fill="${T.contributionRamp[lvl].top}" stroke="${T.contributionRamp[lvl].stroke}" stroke-opacity="0.7" />`)
        .join("")}
      <text x="140" y="9" class="mono" font-size="10.5" fill="${T.muted}">${esc(t.more)}</text>
    </g>`;

  return svgOpen(W, H, t.matrixTitle, defs, styles) + body + svgClose(W, H);
}

// ---------------------------------------------------------------------------
// 3. OPEN-CANVAS 3D STUDIO (1440×426 — Floating Glass Terminal + 3D Donut)
// ---------------------------------------------------------------------------
function renderStudioDeck(lang) {
  const t = I18N[lang];
  const W = 1440;
  const H = 426;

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

  const raw = (data.languages ?? []).filter((l) => l.size > 0);
  const top = raw.slice(0, 5);
  const otherBytes = raw.slice(5).reduce((s, l) => s + l.size, 0);
  const totalBytes = Math.max(1, data.stats.totalBytes || raw.reduce((s, l) => s + l.size, 0));
  const series = top.map((l, i) => ({
    name: l.name,
    size: l.size,
    pct: (l.size / totalBytes) * 100,
    ...T.donutLanguages[i % T.donutLanguages.length],
  }));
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
  const rxOut = 128;
  const ryOut = 80;
  const rxIn = 68;
  const ryIn = 42;
  const depth = 30;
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
      return `<path d="M ${ox0.toFixed(1)} ${oy0.toFixed(1)} A ${rxOut} ${ryOut} 0 ${large} 1 ${ox1.toFixed(1)} ${oy1.toFixed(1)} L ${ix1.toFixed(1)} ${iy1.toFixed(1)} A ${rxIn} ${ryIn} 0 ${large} 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)} Z" fill="${s.top}" stroke="${GH_BG}" stroke-width="1.3" />`;
    })
    .join("");

  const bars = series
    .map((s, i) => {
      const y = 102 + i * 44;
      const maxBar = 290;
      const bw = Math.max(18, Math.round((s.pct / 100) * maxBar));
      return `
        <g>
          <line x1="1068" y1="${y + 11}" x2="1102" y2="${y + 11}" stroke="${s.top}" stroke-opacity="0.55" stroke-width="1" stroke-dasharray="3 3" />
          <circle cx="1102" cy="${y + 11}" r="3.8" fill="${s.top}" />
          <text x="1116" y="${y + 11}" class="sans" font-size="13.5" font-weight="600" fill="${T.text}">${esc(s.name)}</text>
          <text x="1404" y="${y + 11}" text-anchor="end" class="mono" font-size="13" font-weight="700" fill="${s.highlight}">${s.pct.toFixed(1)}%</text>
          <rect x="1116" y="${y + 20}" width="${maxBar - 2}" height="9" rx="4.5" fill="#18233a" />
          <rect x="1116" y="${y + 20}" width="${bw}" height="9" rx="4.5" fill="${s.side}" />
          <rect x="1116" y="${y + 20}" width="${bw}" height="4.5" rx="2.2" fill="${s.top}" />
        </g>`;
    })
    .join("");

  const defs = `
    <radialGradient id="studioAuraL" cx="25%" cy="54%" r="36%">
      <stop offset="0%" stop-color="${T.iris}" stop-opacity="0.18" />
      <stop offset="100%" stop-color="${GH_BG}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="studioAuraR" cx="65%" cy="54%" r="34%">
      <stop offset="0%" stop-color="${T.cyan}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${GH_BG}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes floatT { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-7px); } }
    @keyframes floatD { 0%, 100% { transform: translateY(-3px); } 50% { transform: translateY(6px); } }
    @keyframes scanTerm { 0% { transform: translateY(0px); opacity: 0; } 15% { opacity: 0.7; } 85% { opacity: 0.7; } 100% { transform: translateY(258px); opacity: 0; } }
    @keyframes haloSpinA { from { stroke-dashoffset: 840; } to { stroke-dashoffset: 0; } }
    @keyframes haloSpinB { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 920; } }
    .floatTerm { animation: floatT 5.8s ease-in-out infinite; }
    .floatDonut { animation: floatD 5.4s ease-in-out infinite; }
    .termScan { animation: scanTerm 4.8s ease-in-out infinite; }
    .donutRingA { stroke-dasharray: 150 690; animation: haloSpinA 8.5s linear infinite; }
    .donutRingB { stroke-dasharray: 110 810; animation: haloSpinB 11s linear infinite; }`;

  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#studioAuraL)" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#studioAuraR)" />
    <line x1="0" y1="0" x2="${W}" y2="0" stroke="url(#dualBeam)" stroke-width="1.2" opacity="0.42" />
    <rect x="0" y="0" width="520" height="${H}" fill="url(#wideScan)" class="radarSweep" />

    <!-- Open Left Header -->
    <g transform="translate(36, 42)">
      <path d="M 8 0 L 10 6 L 16 8 L 10 10 L 8 16 L 6 10 L 0 8 L 6 6 Z" fill="${T.irisBright}" transform="translate(0,-13)" />
      <text x="26" y="0" class="mono" font-size="14" font-weight="700" letter-spacing="1.8" fill="${T.text}">${esc(t.terminalTitle.toUpperCase())}</text>
    </g>

    <!-- Floating 3D Glass Terminal (no outer cage!) -->
    <g class="floatTerm">
      <rect x="74" y="88" width="600" height="296" rx="14" fill="#16233c" fill-opacity="0.38" stroke="${T.iris}" stroke-opacity="0.3" stroke-width="1" transform="skewY(-1.3) rotate(0.3 374 236)" />
      <rect x="54" y="78" width="604" height="296" rx="14" fill="#142038" fill-opacity="0.7" stroke="${T.primary}" stroke-opacity="0.42" stroke-width="1" transform="skewY(-0.65)" />
      <rect x="36" y="68" width="620" height="304" rx="14" fill="#0f172a" fill-opacity="0.96" stroke="${T.borderLit}" stroke-width="1.2" />
      <line x1="36" y1="106" x2="656" y2="106" stroke="${T.border}" stroke-width="1" />
      <rect x="37" y="106" width="618" height="2" fill="url(#dualBeam)" class="termScan" />
      <circle cx="62" cy="87" r="5.5" fill="#f06f86" />
      <circle cx="82" cy="87" r="5.5" fill="${T.gold}" />
      <circle cx="102" cy="87" r="5.5" fill="${T.emerald}" />
      <text x="346" y="91" text-anchor="middle" class="mono" font-size="11.5" fill="${T.muted}">${esc(t.terminalTitle)}</text>
      ${codeRows
        .map((r, i) => `<text x="64" y="${135 + i * 21}" class="mono" font-size="12.5"><tspan fill="${T.codeKey}">${esc(r.k)}</tspan><tspan fill="${r.c}">${esc(r.v)}</tspan></text>`)
        .join("\n      ")}
      <rect x="64" y="354" width="8" height="10" fill="${T.cyanBright}" class="blink" />
    </g>

    <!-- Open Right Header -->
    <g transform="translate(744, 42)">
      <path d="M 8 0 L 10 6 L 16 8 L 10 10 L 8 16 L 6 10 L 0 8 L 6 6 Z" fill="${T.cyanBright}" transform="translate(0,-13)" />
      <text x="26" y="0" class="mono" font-size="14" font-weight="700" letter-spacing="1.8" fill="${T.text}">${esc(t.langTitle)}</text>
      <text x="26" y="20" class="sans" font-size="12.5" fill="${T.muted}">${esc(t.langSub)}</text>
    </g>

    <!-- Dual-orbiting 3D tilted extruded Donut -->
    <g class="floatDonut">
      <ellipse cx="${cx}" cy="${cy + depth + 20}" rx="154" ry="64" fill="#0b1326" opacity="0.65" />
      <g transform="rotate(-12 ${cx} ${cy + depth + 6})" fill="none">
        <ellipse cx="${cx}" cy="${cy + depth + 6}" rx="152" ry="94" stroke="${T.cyan}" stroke-opacity="0.2" stroke-width="1" />
        <ellipse cx="${cx}" cy="${cy + depth + 6}" rx="152" ry="94" stroke="${T.cyanBright}" stroke-width="1.8" class="donutRingA" />
      </g>
      <g transform="rotate(14 ${cx} ${cy + depth + 6})" fill="none">
        <ellipse cx="${cx}" cy="${cy + depth + 6}" rx="166" ry="74" stroke="${T.gold}" stroke-opacity="0.2" stroke-width="1" />
        <ellipse cx="${cx}" cy="${cy + depth + 6}" rx="166" ry="74" stroke="${T.goldBright}" stroke-width="1.5" class="donutRingB" />
      </g>
      <ellipse cx="${cx}" cy="${cy + depth}" rx="${rxIn}" ry="${ryIn}" fill="#0a1020" />
      ${walls}
      ${tops}
      <path d="M ${cx - rxOut + 12} ${cy - 8} A ${rxOut} ${ryOut} 0 0 1 ${cx + rxOut - 18} ${cy - 18}" fill="none" stroke="#ffffff" stroke-opacity="0.3" stroke-width="2" />
      <text x="${cx}" y="${cy - 2}" text-anchor="middle" class="sans" font-size="28" font-weight="800" fill="${T.text}">${series.length}</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" class="mono" font-size="10" letter-spacing="1.4" fill="${T.eyebrow}">${lang === "tr" ? "DİL" : "LANGS"}</text>
      <circle r="4.2" fill="${T.goldBright}">
        <animateMotion dur="8.5s" repeatCount="indefinite" path="M ${cx + 152} ${cy + depth + 6} A 152 94 0 1 1 ${cx - 152} ${cy + depth + 6} A 152 94 0 1 1 ${cx + 152} ${cy + depth + 6}" />
      </circle>
      <circle r="3.4" fill="${T.cyanBright}">
        <animateMotion dur="11s" repeatCount="indefinite" path="M ${cx - 166} ${cy + depth + 6} A 166 74 0 1 0 ${cx + 166} ${cy + depth + 6} A 166 74 0 1 0 ${cx - 166} ${cy + depth + 6}" />
      </circle>
    </g>

    ${bars}
    <text x="744" y="402" class="mono" font-size="11.5" fill="${T.secondary}">${esc(fmtMb(totalBytes))} ${esc(t.mbAnalyzed)} <tspan fill="${T.cyanBright}" font-weight="700">${data.stats.repos}</tspan> ${esc(t.publicRepos)}</text>`;

  return svgOpen(W, H, `${t.terminalTitle} — ${t.langTitle}`, defs, styles) + body + svgClose(W, H);
}

// ---------------------------------------------------------------------------
// 4. OPEN-CANVAS CAPABILITIES + TELEMETRY + 3D CRYSTAL MILESTONES (1440×372)
// ---------------------------------------------------------------------------
function renderCapabilitiesVault(lang) {
  const t = I18N[lang];
  const W = 1440;
  const H = 372;

  const groups = config.skills ?? [];
  const gap = 22;
  const innerW = W - 72 - (groups.length - 1) * gap;
  const weights = groups.map((g) => (g.items.length > 4 ? 2.15 : 1.0));
  const totalW = weights.reduce((s, w) => s + w, 0);

  let cx = 36;
  const skillCols = groups
    .map((g, i) => {
      const colW = (innerW * weights[i]) / totalW;
      const x = cx;
      cx += colW + gap;
      const y = 70;
      const cols = g.items.length > 4 ? 4 : 2;
      const pw = (colW - (cols - 1) * 8) / cols;
      const pills = g.items
        .map((item, idx) => {
          const row = Math.floor(idx / cols);
          const col = idx % cols;
          const px = x + col * (pw + 8);
          const py = y + 36 + row * 31;
          return `<rect x="${px.toFixed(1)}" y="${py}" width="${pw.toFixed(1)}" height="24" rx="12" fill="#131e36" fill-opacity="0.72" stroke="${g.accent}" stroke-opacity="0.46" stroke-width="1" />` +
            `<text x="${(px + pw / 2).toFixed(1)}" y="${py + 15.5}" text-anchor="middle" class="mono" font-size="11" font-weight="600" fill="${T.text}">${esc(item)}</text>`;
        })
        .join("");
      return `
        <g>
          <line x1="${x.toFixed(1)}" y1="${y}" x2="${(x + colW).toFixed(1)}" y2="${y}" stroke="${g.accent}" stroke-opacity="0.7" stroke-width="2" />
          <text x="${x.toFixed(1)}" y="${y + 22}" class="mono" font-size="11" font-weight="700" letter-spacing="1.2" fill="${g.accent}">${esc(g.group[lang].toUpperCase())}</text>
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

  const metricItems = metrics
    .map((m, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 36 + col * 222;
      const y = 248 + row * 68;
      return `
        <text x="${x}" y="${y}" class="sans" font-size="30" font-weight="800" fill="${m.c}">${esc(m.val)}</text>
        <text x="${x}" y="${y + 19}" class="mono" font-size="10" letter-spacing="1.2" fill="${T.muted}">${esc(m.label.toUpperCase())}</text>
        <line x1="${x}" y1="${y + 30}" x2="${x + 170}" y2="${y + 30}" stroke="#1f304b" stroke-width="1" />`;
    })
    .join("");

  const badges = [
    { title: t.badgeRepos, val: `${data.stats.repos}`, top: "#8fb4ff", left: "#4f86f7", right: "#244794" },
    { title: t.badgeStars, val: `${data.stats.stars}`, top: "#f8e9c6", left: "#e7c888", right: "#9b7838" },
    { title: t.badgeStreak, val: `${data.stats.longestStreak}${t.days}`, top: "#86f2c7", left: "#34d399", right: "#0f7a59" },
    { title: t.badgeTenure, val: fmtMemberSince(data.user.createdAt, lang), top: "#beb4ff", left: "#8b7bff", right: "#4c3db0" },
  ];

  const vaultGems = badges
    .map((b, i) => {
      const gx = 808 + i * 168;
      const gy = 230;
      const delay = (i * 0.55).toFixed(2);
      return `
        <ellipse cx="${gx}" cy="${gy + 66}" rx="34" ry="8" fill="${b.left}" opacity="0.24" />
        <g class="gemHover" style="animation-delay:${delay}s">
          <polygon points="${gx},${gy} ${gx + 26},${gy + 15} ${gx},${gy + 30} ${gx - 26},${gy + 15}" fill="${b.top}" />
          <polygon points="${gx - 26},${gy + 15} ${gx},${gy + 30} ${gx},${gy + 58} ${gx - 26},${gy + 43}" fill="${b.left}" />
          <polygon points="${gx},${gy + 30} ${gx + 26},${gy + 15} ${gx + 26},${gy + 43} ${gx},${gy + 58}" fill="${b.right}" />
          <polygon points="${gx},${gy} ${gx + 26},${gy + 15} ${gx},${gy + 30} ${gx - 26},${gy + 15}" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="0.9" />
        </g>
        <text x="${gx}" y="${gy + 96}" text-anchor="middle" class="sans" font-size="${b.val.length > 5 ? 16 : 21}" font-weight="800" fill="${T.text}">${esc(b.val)}</text>
        <text x="${gx}" y="${gy + 115}" text-anchor="middle" class="mono" font-size="9.5" letter-spacing="1" fill="${T.muted}">${esc(b.title)}</text>`;
    })
    .join("");

  const styles = `
    @keyframes gemBob { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-7px); } }
    @keyframes travelBar { 0% { transform: translateX(-420px); } 100% { transform: translateX(1480px); } }
    .gemHover { animation: gemBob 4.2s ease-in-out infinite; }
    .topRunner { animation: travelBar 6.4s ease-in-out infinite; }`;

  const body = `
    <line x1="0" y1="0" x2="${W}" y2="0" stroke="url(#dualBeam)" stroke-width="1.2" opacity="0.4" />
    <rect x="0" y="0" width="520" height="${H}" fill="url(#wideScan)" class="radarSweep" />

    <g transform="translate(36, 40)">
      <path d="M 8 0 L 10 6 L 16 8 L 10 10 L 8 16 L 6 10 L 0 8 L 6 6 Z" fill="${T.goldBright}" transform="translate(0,-13)" />
      <text x="26" y="0" class="mono" font-size="14" font-weight="700" letter-spacing="1.8" fill="${T.text}">${esc(t.skillsTitle)}</text>
      <text x="26" y="19" class="sans" font-size="12" fill="${T.muted}">${esc(t.skillsSub)}</text>
    </g>
    ${skillCols}

    <!-- Flowing dual-temperature divider across entire 1440px -->
    <line x1="0" y1="186" x2="${W}" y2="186" stroke="#1e2d48" stroke-width="1" />
    <rect x="0" y="185" width="420" height="2" fill="url(#dualBeam)" class="topRunner" />

    <g transform="translate(36, 214)">
      <path d="M 7 0 L 8.8 5.2 L 14 7 L 8.8 8.8 L 7 14 L 5.2 8.8 L 0 7 L 5.2 5.2 Z" fill="${T.emeraldBright}" transform="translate(0,-12)" />
      <text x="24" y="0" class="mono" font-size="12.5" font-weight="700" letter-spacing="1.6" fill="${T.text}">${esc(t.telemetryTitle)}</text>
    </g>
    <g transform="translate(744, 214)">
      <path d="M 7 0 L 8.8 5.2 L 14 7 L 8.8 8.8 L 7 14 L 5.2 8.8 L 0 7 L 5.2 5.2 Z" fill="${T.goldBright}" transform="translate(0,-12)" />
      <text x="24" y="0" class="mono" font-size="12.5" font-weight="700" letter-spacing="1.6" fill="${T.text}">${esc(t.vaultTitle)}</text>
      <text x="224" y="0" class="sans" font-size="11.5" fill="${T.muted}">${esc(t.vaultSub)}</text>
    </g>

    ${metricItems}
    ${vaultGems}`;

  return svgOpen(W, H, `${t.skillsTitle} — ${t.vaultTitle}`, "", styles) + body + svgClose(W, H);
}

// ---------------------------------------------------------------------------
// 5. OPEN-CANVAS 3D PROJECT CARDS (718×182 — flush edge-to-edge 2-up!)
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
  const W = 718;
  const H = 182;
  const rawDesc = repo.description?.trim() ? repo.description.trim() : t.cardNoDesc;
  const lines = wrapText(rawDesc, 74, 2);
  const langLabel = repo.primaryLanguage || t.noLang;
  const updated = fmtMonth(repo.pushedAt || repo.updatedAt);
  const accentPool = [T.cyan, T.gold, T.primary, T.emerald, T.iris];
  const topAccent = accentPool[index % accentPool.length];
  const delay = (index * 0.55).toFixed(2);

  const defs = `
    <radialGradient id="pGlow" cx="12%" cy="50%" r="42%">
      <stop offset="0%" stop-color="${topAccent}" stop-opacity="0.19" />
      <stop offset="100%" stop-color="${GH_BG}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes icoBob { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-5px); } }
    .iconFloat { animation: icoBob 4.4s ease-in-out ${delay}s infinite; }`;

  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="#111827" fill-opacity="0.52" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#pGlow)" />
    <rect x="0" y="0" width="280" height="${H}" fill="url(#wideScan)" class="radarSweep" style="animation-delay:${delay}s" />
    <line x1="24" y1="0" x2="${W - 24}" y2="0" stroke="${topAccent}" stroke-opacity="0.62" stroke-width="2" />

    ${renderIsoProjectIcon(repo, 32, 42)}

    <text x="122" y="58" class="sans" font-size="22" font-weight="700" fill="${T.text}">${esc(truncate(repo.name, 34))}</text>
    <text x="688" y="58" text-anchor="end" class="mono" font-size="11.5" font-weight="700" fill="${topAccent}">${String(index + 1).padStart(2, "0")}</text>

    ${lines
      .map((ln, idx) => `<text x="122" y="${86 + idx * 20}" class="sans" font-size="13.5" fill="${T.secondary}">${esc(ln)}</text>`)
      .join("\n    ")}

    <line x1="28" y1="136" x2="690" y2="136" stroke="#1e2d48" stroke-width="1" />
    <circle cx="38" cy="158" r="4.8" fill="${repo.primaryLanguageColor || topAccent}" />
    <text x="52" y="162.5" class="mono" font-size="12" font-weight="600" fill="${T.text}">${esc(langLabel)}</text>
    <text x="690" y="162.5" text-anchor="end" class="mono" font-size="12" fill="${T.muted}">★ <tspan fill="${T.goldBright}" font-weight="700">${repo.stars}</tspan>   ⑂ ${repo.forks}   ·   ${esc(t.cardUpdated)} ${esc(updated)}</text>`;

  return svgOpen(W, H, `${repo.name} — ${rawDesc}`, defs, styles, 14) + body + svgClose(W, H, 14);
}

// ---------------------------------------------------------------------------
// 6. FULL-BLEED CINEMATIC HORIZON FOOTER (1440×118)
// ---------------------------------------------------------------------------
function renderFooter(lang) {
  const t = I18N[lang];
  const W = 1440;
  const H = 118;
  const syncStamp = `${fmtDate(data.fetchedAt)} ${String(data.fetchedAt || "").slice(11, 16)} UTC`;

  const defs = `
    <radialGradient id="footerGlow" cx="50%" cy="220%" r="82%">
      <stop offset="0%" stop-color="${T.cyan}" stop-opacity="0.28" />
      <stop offset="40%" stop-color="${T.gold}" stop-opacity="0.12" />
      <stop offset="100%" stop-color="${GH_BG}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes ftrA { from { stroke-dashoffset: 1620; } to { stroke-dashoffset: 0; } }
    @keyframes ftrB { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 1620; } }
    .arcA { stroke-dasharray: 290 1330; animation: ftrA 6.8s linear infinite; }
    .arcB { stroke-dasharray: 180 1440; animation: ftrB 9.2s linear infinite; }`;

  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#footerGlow)" />
    <path d="M -80 128 Q 720 34 1520 128" fill="none" stroke="#1e2d48" stroke-width="1.4" />
    <path d="M -80 128 Q 720 34 1520 128" fill="none" stroke="url(#dualBeam)" stroke-width="2.6" class="arcA" />
    <path d="M -80 128 Q 720 34 1520 128" fill="none" stroke="${T.goldBright}" stroke-width="1.6" class="arcB" />
    <circle cx="240" cy="40" r="1.4" fill="${T.cyanBright}" class="stFloatA" />
    <circle cx="1196" cy="48" r="1.5" fill="${T.goldBright}" class="stFloatB" />
    <text x="720" y="48" text-anchor="middle" class="sans" font-size="14.5" font-weight="600" fill="${T.text}">${esc(config.name)} · ${esc(config.institution[lang])}</text>
    <text x="720" y="74" text-anchor="middle" class="mono" font-size="11.5" fill="${T.muted}">${esc(t.footerSync)} · ${esc(syncStamp)}</text>`;

  return svgOpen(W, H, `${config.name} footer`, defs, styles) + body + svgClose(W, H);
}

// ---------------------------------------------------------------------------
// 7. RANK REPOS & BUILD README.md / README.tr.md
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
  `Generated ${count} Open-Canvas 3D SVGs (${featured.length} featured cards, ${archive.length} archived) + README.md & README.tr.md.`
);
