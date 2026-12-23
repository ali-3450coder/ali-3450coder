import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const profileDir = join(root, "profile");
const cardsDir = join(profileDir, "cards");
const config = JSON.parse(await readFile(join(profileDir, "config.json"), "utf8"));
const data = JSON.parse(await readFile(join(profileDir, "data/github.json"), "utf8"));
const heroBgBuffer = await readFile(join(profileDir, "assets/hero-bg.jpg"));
const heroBgDataUri = `data:image/jpeg;base64,${heroBgBuffer.toString("base64")}`;

const T = config.theme;
const LANGS = ["en", "tr"];

const I18N = {
  en: {
    switchLabel: "TR — Türkçe sürüm",
    switchHref: "README.tr.md",
    synced: "LIVE SYNC",
    repos: "REPOS",
    stars: "STARS",
    contribs: "CONTRIBUTIONS",
    matrixTitle: "3D CONTRIBUTION MATRIX & GIT STREAM",
    matrixSub: "Rolling 365-day real GitHub activity · isometric elevation",
    commits: "commits",
    prs: "PRs",
    streak: "streak",
    days: "d",
    less: "Less",
    more: "More",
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
    badgeStreak: "STREAK",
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
    switchLabel: "EN — English version",
    switchHref: "README.md",
    synced: "CANLI SENKRON",
    repos: "REPO",
    stars: "YILDIZ",
    contribs: "KATKI",
    matrixTitle: "3B KATKI MATRİSİ & GIT AKIŞI",
    matrixSub: "Son 365 günlük gerçek GitHub aktivitesi · izometrik görünüm",
    commits: "commit",
    prs: "PR",
    streak: "seri",
    days: "g",
    less: "Az",
    more: "Çok",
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
  // If we still have leftover words beyond maxLines, ellipsis last line
  const joined = lines.join(" ").replace(/…$/, "");
  if (words.join(" ").length > joined.length + 1 && lines.length > 0) {
    lines[lines.length - 1] = truncate(lines[lines.length - 1], Math.max(10, maxChars - 1));
    if (!lines[lines.length - 1].endsWith("…")) lines[lines.length - 1] += "…";
  }
  return lines;
}

function slugify(name) {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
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
  const list = lang === "tr" ? monthsTr : monthsEn;
  return `${list[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function fmtMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function shadeHex(hex, factor) {
  const h = hex.replace("#", "");
  const r = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function svgFrame(width, height, label, extraDefs = "", extraStyles = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(label)}">
  <defs>
    <linearGradient id="cardBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#110D0A" />
      <stop offset="55%" stop-color="${T.bg}" />
      <stop offset="100%" stop-color="#0C0907" />
    </linearGradient>
    <linearGradient id="borderRim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${T.borderGlow}" stop-opacity="0.72" />
      <stop offset="45%" stop-color="${T.border}" stop-opacity="0.95" />
      <stop offset="100%" stop-color="${T.borderGlow}" stop-opacity="0.45" />
    </linearGradient>
    <linearGradient id="amberAccent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${T.copper}" />
      <stop offset="50%" stop-color="${T.amber}" />
      <stop offset="100%" stop-color="${T.gold}" />
    </linearGradient>
    <clipPath id="outerClip">
      <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" />
    </clipPath>
    ${extraDefs}
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0.15; } }
      .blink { animation: blink 1.8s ease-in-out infinite; }
      ${extraStyles}
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { animation: none !important; transition: none !important; }
      }
    </style>
  </defs>
  <g clip-path="url(#outerClip)">
    <rect x="0" y="0" width="${width}" height="${height}" fill="url(#cardBg)" />`;
}

function svgEnd(width, height) {
  return `  </g>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="18" fill="none" stroke="url(#borderRim)" stroke-width="1.5" />
</svg>\n`;
}

function drawIsoBox(cx, baseY, rx, ry, h, topColor, leftColor, rightColor, extraAttr = "") {
  // Isometric cube centered at (cx, baseY) rising upward by height h
  const p0 = [cx, baseY - h]; // top-back? No, front-facing diamond
  const tTop = `${cx.toFixed(1)},${(baseY - h - ry).toFixed(1)}`;
  const tRight = `${(cx + rx).toFixed(1)},${(baseY - h).toFixed(1)}`;
  const tBottom = `${cx.toFixed(1)},${(baseY - h + ry).toFixed(1)}`;
  const tLeft = `${(cx - rx).toFixed(1)},${(baseY - h).toFixed(1)}`;
  const bRight = `${(cx + rx).toFixed(1)},${baseY.toFixed(1)}`;
  const bBottom = `${cx.toFixed(1)},${(baseY + ry).toFixed(1)}`;
  const bLeft = `${(cx - rx).toFixed(1)},${baseY.toFixed(1)}`;
  void p0;
  return `<g ${extraAttr}>` +
    `<polygon points="${tLeft} ${tBottom} ${bBottom} ${bLeft}" fill="${leftColor}" />` +
    `<polygon points="${tBottom} ${tRight} ${bRight} ${bBottom}" fill="${rightColor}" />` +
    `<polygon points="${tTop} ${tRight} ${tBottom} ${tLeft}" fill="${topColor}" />` +
    `</g>`;
}

// ---------------------------------------------------------------------------
// 1. HERO BANNER (Warm Black Hole + Runic Cosmic Raven + Live Telemetry)
// ---------------------------------------------------------------------------
function renderHero(lang) {
  const t = I18N[lang];
  const W = 1200;
  const H = 460;
  const syncDate = fmtDate(data.fetchedAt);

  const defs = `
    <linearGradient id="leftScrim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#050404" stop-opacity="0.96" />
      <stop offset="46%" stop-color="#060505" stop-opacity="0.82" />
      <stop offset="68%" stop-color="#060505" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#060505" stop-opacity="0.06" />
    </linearGradient>
    <linearGradient id="horizonSweep" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${T.copper}" stop-opacity="0" />
      <stop offset="50%" stop-color="${T.gold}" stop-opacity="0.9" />
      <stop offset="100%" stop-color="${T.amber}" stop-opacity="0" />
    </linearGradient>
    <radialGradient id="haloPulse" cx="76%" cy="50%" r="28%">
      <stop offset="0%" stop-color="${T.amber}" stop-opacity="0.14" />
      <stop offset="100%" stop-color="${T.amber}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes sweepX { 0% { transform: translateX(-340px); opacity: 0; } 20% { opacity: 0.9; } 80% { opacity: 0.9; } 100% { transform: translateX(1220px); opacity: 0; } }
    @keyframes orbGlow { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
    @keyframes floatDust { 0%, 100% { transform: translateY(0px); opacity: 0.4; } 50% { transform: translateY(-7px); opacity: 0.95; } }
    @keyframes orbitSpin { from { stroke-dashoffset: 560; } to { stroke-dashoffset: 0; } }
    .sweepBar { animation: sweepX 7.5s ease-in-out infinite; }
    .glowPulse { animation: orbGlow 4.2s ease-in-out infinite; }
    .dustA { animation: floatDust 4.6s ease-in-out infinite; }
    .dustB { animation: floatDust 6.1s ease-in-out 1.4s infinite; }
    .orbitArc { stroke-dasharray: 120 440; animation: orbitSpin 8s linear infinite; }`;

  let body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="#050404" />
    <image href="${heroBgDataUri}" x="72" y="10" width="1096" height="440" preserveAspectRatio="xMidYMid meet" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#leftScrim)" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#haloPulse)" class="glowPulse" />

    <!-- Subtle animated orbital light arc around the black-hole raven crest -->
    <g transform="rotate(-17 912 232)" fill="none">
      <ellipse cx="912" cy="232" rx="236" ry="62" stroke="${T.gold}" stroke-width="1.6" opacity="0.72" class="orbitArc" />
      <circle r="3.4" fill="${T.gold}">
        <animateMotion dur="9s" repeatCount="indefinite" path="M 1148 232 A 236 62 0 1 1 676 232 A 236 62 0 1 1 1148 232" />
      </circle>
    </g>

    <!-- Drifting warm embers -->
    <g fill="${T.gold}">
      <circle cx="520" cy="78" r="1.5" class="dustA" />
      <circle cx="610" cy="148" r="1.2" class="dustB" />
      <circle cx="690" cy="368" r="1.4" class="dustA" />
      <circle cx="1142" cy="88" r="1.6" class="dustB" />
      <circle cx="1116" cy="392" r="1.2" class="dustA" />
      <circle cx="566" cy="398" r="1.1" class="dustB" />
    </g>

    <!-- Top scanline shimmer -->
    <rect x="0" y="1" width="320" height="2" fill="url(#horizonSweep)" class="sweepBar" />

    <!-- Executive left identity stack -->
    <g transform="translate(64, 0)">
      <!-- Four-point star + eyebrow -->
      <path d="M 10 83 L 12.6 90.4 L 20 93 L 12.6 95.6 L 10 103 L 7.4 95.6 L 0 93 L 7.4 90.4 Z" fill="${T.amber}" />
      <text x="30" y="98" class="mono" font-size="13" font-weight="600" letter-spacing="2.4" fill="${T.amber}">${esc(config.eyebrow[lang])}</text>

      <!-- Hero name -->
      <text x="0" y="182" class="sans" font-size="68" font-weight="800" letter-spacing="-2.2" fill="${T.text}">${esc(config.name)}</text>

      <!-- Role & handle (confirmed real data only, zero repetition) -->
      <text x="2" y="226" class="sans" font-size="21" font-weight="500" fill="#DDD5C9">${esc(config.role[lang])}</text>
      <text x="2" y="256" class="mono" font-size="13.5" fill="${T.muted}">${esc(config.handle)}  ·  github.com/${esc(config.username)}</text>

      <!-- Hairline divider -->
      <line x1="2" y1="292" x2="460" y2="292" stroke="${T.borderGlow}" stroke-opacity="0.45" stroke-width="1" />

      <!-- Live real metrics strip -->
      <g transform="translate(2, 326)">
        <circle cx="5" cy="-4" r="4" fill="${T.amber}" class="blink" />
        <text x="18" y="0" class="mono" font-size="11.5" font-weight="600" letter-spacing="1.2" fill="${T.gold}">${esc(t.synced)} · ${esc(syncDate)}</text>
      </g>

      <g transform="translate(2, 362)">
        <rect x="0" y="0" width="128" height="44" rx="10" fill="#100C09" fill-opacity="0.88" stroke="${T.border}" stroke-width="1.2" />
        <text x="16" y="20" class="sans" font-size="17" font-weight="700" fill="${T.text}">${data.stats.repos}</text>
        <text x="16" y="36" class="mono" font-size="9.5" letter-spacing="1.1" fill="${T.muted}">${esc(t.repos)}</text>

        <rect x="142" y="0" width="128" height="44" rx="10" fill="#100C09" fill-opacity="0.88" stroke="${T.border}" stroke-width="1.2" />
        <text x="158" y="20" class="sans" font-size="17" font-weight="700" fill="${T.gold}">${data.stats.stars}</text>
        <text x="158" y="36" class="mono" font-size="9.5" letter-spacing="1.1" fill="${T.muted}">${esc(t.stars)}</text>

        <rect x="284" y="0" width="154" height="44" rx="10" fill="#100C09" fill-opacity="0.88" stroke="${T.border}" stroke-width="1.2" />
        <text x="300" y="20" class="sans" font-size="17" font-weight="700" fill="${T.amber}">${data.contributions.total}</text>
        <text x="300" y="36" class="mono" font-size="9.5" letter-spacing="1.1" fill="${T.muted}">${esc(t.contribs)} (365D)</text>
      </g>
    </g>

    <!-- Bottom right subtle LinkedIn mark indicator -->
    <g transform="translate(1038, 412)">
      <rect x="0" y="0" width="130" height="28" rx="14" fill="#0B0907" fill-opacity="0.84" stroke="${T.borderGlow}" stroke-opacity="0.55" stroke-width="1" />
      <text x="65" y="18" text-anchor="middle" class="mono" font-size="10.5" font-weight="600" letter-spacing="0.8" fill="${T.gold}">in  LINKEDIN ↗</text>
    </g>`;

  return svgFrame(W, H, `${config.name} — ${config.role[lang]}`, defs, styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 2. 3D ISOMETRIC CONTRIBUTION MATRIX + FLOWING GIT BRANCH TREE
// ---------------------------------------------------------------------------
function renderMatrix3D(lang) {
  const t = I18N[lang];
  const W = 1200;
  const H = 430;

  const weeks = (data.contributions.weeks ?? []).slice(-44); // 44 weeks keeps isometric cubes crisp & bold
  const cols = weeks.length || 1;
  const rows = 7;

  // Isometric basis vectors (mathematically fitted inside 1200x430 with clear Git stream lane below)
  const originX = 172;
  const originY = 152;
  const ux = 21.6; // step right-down per week
  const uy = 2.0;
  const vx = -13.0; // step left-down per weekday
  const vy = 9.0;
  const rx = 8.4;
  const ry = 4.2;

  const levelHeight = (level, count) => {
    if (level === "NONE" || count <= 0) return 4;
    if (level === "FIRST_QUARTILE") return 14 + Math.min(8, count * 2);
    if (level === "SECOND_QUARTILE") return 28 + Math.min(12, count * 2);
    if (level === "THIRD_QUARTILE") return 46 + Math.min(14, count * 1.5);
    return 66 + Math.min(18, count * 1.1);
  };

  const levelIndex = (level, count) => {
    if (level === "NONE" || count <= 0) return 0;
    if (level === "FIRST_QUARTILE") return 2;
    if (level === "SECOND_QUARTILE") return 3;
    if (level === "THIRD_QUARTILE") return 5;
    return 6;
  };

  // Baseplate corners around matrix
  const pad = 1.0;
  const pt = (c, r) => [originX + c * ux + r * vx, originY + c * uy + r * vy];
  const b0 = pt(-pad, -pad);
  const b1 = pt(cols - 1 + pad, -pad);
  const b2 = pt(cols - 1 + pad, rows - 1 + pad);
  const b3 = pt(-pad, rows - 1 + pad);

  let voxels = "";
  for (let c = 0; c < cols; c += 1) {
    const days = weeks[c]?.contributionDays ?? [];
    for (let r = 0; r < rows; r += 1) {
      const day = days[r];
      const count = day?.contributionCount ?? 0;
      const level = day?.contributionLevel ?? "NONE";
      const [cx, by] = pt(c, r);
      const h = levelHeight(level, count);
      const idx = levelIndex(level, count);
      const baseColor = T.voxelPalette[idx];
      const topColor = idx === 0 ? "#241B15" : shadeHex(baseColor, 1.18);
      const leftColor = idx === 0 ? "#17110D" : shadeHex(baseColor, 0.72);
      const rightColor = idx === 0 ? "#0F0B08" : shadeHex(baseColor, 0.48);
      const isLit = count > 0;
      const delay = ((c * 0.08 + r * 0.14) % 4).toFixed(2);
      const strokeAttr = isLit ? "" : `stroke="#33261C" stroke-width="0.35"`;
      const cls = isLit ? `class="vx" style="animation-delay:${delay}s"` : strokeAttr;
      voxels += drawIsoBox(cx, by, rx, ry, isLit ? h : 6, topColor, leftColor, rightColor, cls);
    }
  }

  // Real latest commits for the flowing Git branch stream
  const recent = (data.recentCommits ?? []).slice(0, 3);
  const commitNodes = recent.map((cm, idx) => ({
    label: `${truncate(cm.repo, 20)} · ${cm.hash}`,
    msg: truncate(cm.message, 32),
    date: fmtDate(cm.date),
    x: [280, 610, 945][idx],
    y: [360, 392, 360][idx],
  }));

  const defs = `
    <radialGradient id="matrixGlow" cx="56%" cy="48%" r="46%">
      <stop offset="0%" stop-color="${T.copper}" stop-opacity="0.22" />
      <stop offset="65%" stop-color="${T.deepAmber}" stop-opacity="0.06" />
      <stop offset="100%" stop-color="${T.bg}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="branchGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${T.deepAmber}" />
      <stop offset="45%" stop-color="${T.copper}" />
      <stop offset="80%" stop-color="${T.amber}" />
      <stop offset="100%" stop-color="${T.gold}" />
    </linearGradient>`;

  const styles = `
    @keyframes voxelBreath {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-4px); }
    }
    @keyframes flowPulse {
      from { stroke-dashoffset: 180; }
      to { stroke-dashoffset: 0; }
    }
    .vx { animation: voxelBreath 3.8s ease-in-out infinite; }
    .flowLine { stroke-dasharray: 42 138; animation: flowPulse 3.6s linear infinite; }
    .flowLine2 { stroke-dasharray: 32 148; animation: flowPulse 4.8s linear infinite; }`;

  let body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#matrixGlow)" />

    <!-- Header -->
    <g transform="translate(36, 42)">
      <rect x="0" y="-11" width="10" height="10" rx="2" fill="${T.amber}" />
      <text x="20" y="0" class="mono" font-size="14" font-weight="700" letter-spacing="1.6" fill="${T.text}">${esc(t.matrixTitle)}</text>
      <text x="20" y="20" class="sans" font-size="12.5" fill="${T.muted}">${esc(t.matrixSub)}</text>
    </g>

    <!-- Live header KPIs -->
    <g transform="translate(1164, 42)" text-anchor="end">
      <text x="0" y="0" class="mono" font-size="14" font-weight="700" fill="${T.gold}">${data.contributions.total} ${esc(t.contribs.toLowerCase())}</text>
      <text x="0" y="20" class="mono" font-size="11.5" fill="${T.muted}">${data.stats.commits} ${esc(t.commits)} · ${data.stats.pullRequests} ${esc(t.prs)} · ${t.streak}: ${data.stats.longestStreak}${esc(t.days)}</text>
    </g>

    <!-- Isometric glass baseplate -->
    <polygon points="${b0[0].toFixed(1)},${(b0[1] + 9).toFixed(1)} ${b1[0].toFixed(1)},${(b1[1] + 9).toFixed(1)} ${b2[0].toFixed(1)},${(b2[1] + 9).toFixed(1)} ${b3[0].toFixed(1)},${(b3[1] + 9).toFixed(1)}" fill="#0D0A08" stroke="${T.border}" stroke-width="1.2" />
    <polygon points="${b0[0].toFixed(1)},${(b0[1] + 4).toFixed(1)} ${b1[0].toFixed(1)},${(b1[1] + 4).toFixed(1)} ${b2[0].toFixed(1)},${(b2[1] + 4).toFixed(1)} ${b3[0].toFixed(1)},${(b3[1] + 4).toFixed(1)}" fill="#130E0B" stroke="${T.borderGlow}" stroke-opacity="0.45" stroke-width="1" />

    <!-- 3D Isometric Voxel Bars (real contribution data) -->
    ${voxels}

    <!-- Subtle legend (clear bottom-right corner, zero overlap) -->
    <g transform="translate(1012, 399)">
      <text x="0" y="9" class="mono" font-size="10.5" fill="${T.subtle}">${esc(t.less)}</text>
      <rect x="34" y="0" width="11" height="11" rx="2.5" fill="#241B15" stroke="#3D2E22" />
      <rect x="49" y="0" width="11" height="11" rx="2.5" fill="${T.voxelPalette[2]}" />
      <rect x="64" y="0" width="11" height="11" rx="2.5" fill="${T.voxelPalette[3]}" />
      <rect x="79" y="0" width="11" height="11" rx="2.5" fill="${T.voxelPalette[5]}" />
      <rect x="94" y="0" width="11" height="11" rx="2.5" fill="${T.voxelPalette[6]}" />
      <text x="114" y="9" class="mono" font-size="10.5" fill="${T.subtle}">${esc(t.more)}</text>
    </g>

    <!-- Flowing Git Branch Stream (real latest commits) -->
    <g fill="none">
      <line x1="36" y1="358" x2="1164" y2="358" stroke="${T.border}" stroke-width="2" />
      <path d="M 130 358 C 200 358, 210 388, 280 388 L 860 388 C 910 388, 935 358, 1020 358" stroke="${T.deepAmber}" stroke-width="2" opacity="0.85" />
      <line x1="36" y1="358" x2="1164" y2="358" stroke="url(#branchGrad)" stroke-width="2.2" class="flowLine" />
      <path d="M 130 358 C 200 358, 210 388, 280 388 L 860 388 C 910 388, 935 358, 1020 358" stroke="${T.gold}" stroke-width="2" class="flowLine2" />
    </g>
    <text x="44" y="346" class="mono" font-size="10.5" font-weight="600" letter-spacing="1" fill="${T.amber}">main</text>
    <text x="44" y="408" class="mono" font-size="10" letter-spacing="0.8" fill="${T.subtle}">git log --live</text>

    ${commitNodes
      .map((n, idx) => {
        const isUpper = idx !== 1;
        const cx = [305, 600, 895][idx];
        const cy = isUpper ? 358 : 388;
        const pillY = isUpper ? 319 : 376;
        const pillW = 224;
        const pillX = cx - pillW / 2;
        if (isUpper) {
          return `
      <g>
        <line x1="${cx}" y1="${pillY + 24}" x2="${cx}" y2="${cy}" stroke="${T.amber}" stroke-opacity="0.65" stroke-width="1.2" />
        <circle cx="${cx}" cy="${cy}" r="5.5" fill="${T.bg}" stroke="${T.amber}" stroke-width="2.2" />
        <circle cx="${cx}" cy="${cy}" r="2.2" fill="${T.gold}" />
        <rect x="${pillX}" y="${pillY}" width="${pillW}" height="24" rx="12" fill="#140F0C" stroke="${T.borderGlow}" stroke-opacity="0.75" stroke-width="1" />
        <text x="${cx}" y="${pillY + 15.5}" text-anchor="middle" class="mono" font-size="10" fill="${T.gold}">${esc(n.label)}</text>
      </g>`;
        }
        return `
      <g>
        <rect x="${pillX}" y="${pillY}" width="${pillW}" height="24" rx="12" fill="#140F0C" stroke="${T.borderGlow}" stroke-opacity="0.75" stroke-width="1" />
        <circle cx="${pillX + 14}" cy="${pillY + 12}" r="4" fill="${T.amber}" />
        <circle cx="${pillX + 14}" cy="${pillY + 12}" r="1.6" fill="${T.gold}" />
        <text x="${cx + 6}" y="${pillY + 15.5}" text-anchor="middle" class="mono" font-size="10" fill="${T.gold}">${esc(n.label)}</text>
      </g>`;
      })
      .join("")}`;

  return svgFrame(W, H, t.matrixTitle, defs, styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 3. FLOATING 3D GLASS TERMINAL (Live CV JSON Snapshot)
// ---------------------------------------------------------------------------
function renderTerminal3D(lang) {
  const t = I18N[lang];
  const W = 590;
  const H = 385;

  const styles = `
    @keyframes floatPanel { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-5px); } }
    .floatP { animation: floatPanel 6.2s ease-in-out infinite; }`;

  const topLangs = (data.languages ?? []).slice(0, 4).map((l) => l.name).join(", ");
  const lines = [
    { k: "{", v: "", c: T.gold },
    { k: '  "name"', v: `: "${config.name}",`, c: T.text },
    { k: '  "handle"', v: `: "${config.handle}",`, c: T.amber },
    { k: '  "education"', v: `: "${lang === "tr" ? "Fırat Üni. · Yazılım Müh." : "Fırat Univ. · Software Eng."}",`, c: T.text },
    { k: '  "repos"', v: `: ${data.stats.repos},`, c: T.gold },
    { k: '  "stars"', v: `: ${data.stats.stars},`, c: T.gold },
    { k: '  "contributions"', v: `: ${data.contributions.total},`, c: T.amber },
    { k: '  "top_languages"', v: `: "${truncate(topLangs, 28)}",`, c: "#DDD5C9" },
    { k: '  "github"', v: `: "github.com/${config.username}",`, c: T.muted },
    { k: '  "linkedin"', v: `: "in/muhammed-ali3450"`, c: T.muted },
    { k: "}", v: "", c: T.gold },
  ];

  const defs = `
    <radialGradient id="termGlow" cx="62%" cy="55%" r="55%">
      <stop offset="0%" stop-color="${T.copper}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${T.bg}" stop-opacity="0" />
    </radialGradient>`;

  let body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#termGlow)" />

    <g transform="translate(28, 36)">
      <rect x="0" y="-10" width="9" height="9" rx="2" fill="${T.amber}" />
      <text x="18" y="0" class="mono" font-size="12.5" font-weight="700" letter-spacing="1.4" fill="${T.text}">${esc(t.terminalTitle.toUpperCase())}</text>
    </g>

    <!-- Layered 3D depth glass cards -->
    <g class="floatP">
      <!-- Back layer 2 -->
      <rect x="52" y="76" width="504" height="278" rx="14" fill="#110D0A" fill-opacity="0.45" stroke="${T.border}" stroke-width="1" transform="skewY(-1.6) rotate(0.4 300 215)" />
      <!-- Back layer 1 -->
      <rect x="40" y="68" width="506" height="278" rx="14" fill="#140F0C" fill-opacity="0.72" stroke="${T.borderGlow}" stroke-opacity="0.45" stroke-width="1" transform="skewY(-0.8)" />
      <!-- Front active 3D terminal -->
      <g>
        <rect x="30" y="60" width="516" height="288" rx="14" fill="#0C0907" fill-opacity="0.96" stroke="${T.borderGlow}" stroke-width="1.3" />
        <line x1="30" y1="96" x2="546" y2="96" stroke="${T.border}" stroke-width="1" />
        <!-- Window dots -->
        <circle cx="54" cy="78" r="5" fill="${T.copper}" />
        <circle cx="72" cy="78" r="5" fill="${T.amber}" />
        <circle cx="90" cy="78" r="5" fill="${T.gold}" opacity="0.8" />
        <text x="288" y="82" text-anchor="middle" class="mono" font-size="11" fill="${T.muted}">${esc(t.terminalTitle)}</text>

        ${lines
          .map((ln, idx) => {
            const y = 122 + idx * 20;
            return `<text x="52" y="${y}" class="mono" font-size="12"><tspan fill="${T.copper}">${esc(ln.k)}</tspan><tspan fill="${ln.c}">${esc(ln.v)}</tspan></text>`;
          })
          .join("\n        ")}
        <rect x="52" y="331" width="7" height="10" fill="${T.amber}" class="blink" />
      </g>
    </g>

    <!-- Bottom floating corner brackets -->
    <g stroke="${T.amber}" stroke-opacity="0.5" stroke-width="1.5" fill="none">
      <path d="M 18 362 L 18 370 L 26 370" />
      <path d="M 572 362 L 572 370 L 564 370" />
    </g>`;

  return svgFrame(W, H, t.terminalTitle, defs, styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 4. 3D TILTED DONUT + ISOMETRIC STACKED LANGUAGE DISTRIBUTION
// ---------------------------------------------------------------------------
function renderLanguages3D(lang) {
  const t = I18N[lang];
  const W = 590;
  const H = 385;

  const raw = (data.languages ?? []).filter((l) => l.size > 0);
  const top = raw.slice(0, 5);
  const otherBytes = raw.slice(5).reduce((s, l) => s + l.size, 0);
  const totalBytes = Math.max(1, data.stats.totalBytes || raw.reduce((s, l) => s + l.size, 0));
  const series = top.map((l, i) => ({
    name: l.name,
    size: l.size,
    pct: ((l.size / totalBytes) * 100),
    color: T.chartPalette[i % T.chartPalette.length],
  }));
  if (otherBytes > 0) {
    series.push({
      name: lang === "tr" ? "Diğer" : "Other",
      size: otherBytes,
      pct: (otherBytes / totalBytes) * 100,
      color: "#5C5147",
    });
  }

  // Build true 3D tilted elliptical donut slices (extruded wall + top face)
  const cx = 170;
  const cy = 192;
  const rxOut = 104;
  const ryOut = 66;
  const rxIn = 58;
  const ryIn = 36;
  const depth = 24;

  let startAngle = -Math.PI * 0.72;
  const slices = series.map((s) => {
    const sweep = (s.size / totalBytes) * Math.PI * 2;
    const endAngle = startAngle + sweep;
    const seg = { ...s, startAngle, endAngle };
    startAngle = endAngle;
    return seg;
  });

  const ptE = (a, rx, ry, yOff = 0) => [cx + Math.cos(a) * rx, cy + yOff + Math.sin(a) * ry];

  function donutWall(s) {
    // Only draw outer wall segment along front half (sin > 0) using dense steps
    const steps = 28;
    const da = (s.endAngle - s.startAngle) / steps;
    let paths = "";
    const dark = shadeHex(s.color, 0.52);
    for (let i = 0; i < steps; i += 1) {
      const a0 = s.startAngle + i * da;
      const a1 = a0 + da;
      const mid = (a0 + a1) / 2;
      if (Math.sin(mid) >= -0.05) {
        const [x0, y0] = ptE(a0, rxOut, ryOut);
        const [x1, y1] = ptE(a1, rxOut, ryOut);
        paths += `<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x1.toFixed(1)} ${(y1 + depth).toFixed(1)} L ${x0.toFixed(1)} ${(y0 + depth).toFixed(1)} Z" fill="${dark}" />`;
      }
    }
    return paths;
  }

  function donutTop(s) {
    const large = s.endAngle - s.startAngle > Math.PI ? 1 : 0;
    const [ox0, oy0] = ptE(s.startAngle, rxOut, ryOut);
    const [ox1, oy1] = ptE(s.endAngle, rxOut, ryOut);
    const [ix1, iy1] = ptE(s.endAngle, rxIn, ryIn);
    const [ix0, iy0] = ptE(s.startAngle, rxIn, ryIn);
    return `<path d="M ${ox0.toFixed(1)} ${oy0.toFixed(1)} A ${rxOut} ${ryOut} 0 ${large} 1 ${ox1.toFixed(1)} ${oy1.toFixed(1)} L ${ix1.toFixed(1)} ${iy1.toFixed(1)} A ${rxIn} ${ryIn} 0 ${large} 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)} Z" fill="${s.color}" stroke="${T.bg}" stroke-width="1.2" />`;
  }

  const walls = slices.map(donutWall).join("");
  const tops = slices.map(donutTop).join("");

  // Isometric stacked legend bars connected with hairline lines
  const legendItems = series.map((s, i) => {
    const y = 104 + i * 40;
    const barW = Math.max(14, Math.round((s.pct / 100) * 186));
    const topC = shadeHex(s.color, 1.18);
    const sideC = shadeHex(s.color, 0.58);
    return `
      <g>
        <line x1="292" y1="${y + 10}" x2="322" y2="${y + 10}" stroke="${s.color}" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="3 3" />
        <circle cx="322" cy="${y + 10}" r="3.5" fill="${s.color}" />
        <text x="336" y="${y + 10}" class="sans" font-size="13" font-weight="600" fill="${T.text}">${esc(s.name)}</text>
        <text x="556" y="${y + 10}" text-anchor="end" class="mono" font-size="12.5" font-weight="700" fill="${s.color}">${s.pct.toFixed(1)}%</text>
        <!-- 3D beveled mini bar -->
        <rect x="336" y="${y + 18}" width="220" height="8" rx="4" fill="#18130F" />
        <rect x="336" y="${y + 18}" width="${barW}" height="8" rx="4" fill="${sideC}" />
        <rect x="336" y="${y + 18}" width="${barW}" height="4" rx="2" fill="${topC}" />
      </g>`;
  }).join("");

  const defs = `
    <radialGradient id="donutShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${T.amber}" stop-opacity="0.2" />
      <stop offset="100%" stop-color="${T.bg}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes hoverDonut { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-5px); } }
    .donut3d { animation: hoverDonut 5.6s ease-in-out infinite; }`;

  const body = `
    <g transform="translate(28, 36)">
      <rect x="0" y="-10" width="9" height="9" rx="2" fill="${T.amber}" />
      <text x="18" y="0" class="mono" font-size="12.5" font-weight="700" letter-spacing="1.4" fill="${T.text}">${esc(t.langTitle)}</text>
      <text x="18" y="18" class="sans" font-size="11.5" fill="${T.muted}">${esc(t.langSub)}</text>
    </g>

    <!-- Soft ambient disc under 3D donut -->
    <ellipse cx="${cx}" cy="${cy + depth + 16}" rx="126" ry="54" fill="url(#donutShadow)" />

    <g class="donut3d">
      <!-- Inner hollow depth rim -->
      <ellipse cx="${cx}" cy="${cy + depth}" rx="${rxIn}" ry="${ryIn}" fill="#090706" />
      ${walls}
      ${tops}
      <!-- Glossy rim highlight -->
      <path d="M ${cx - rxOut + 8} ${cy - 8} A ${rxOut} ${ryOut} 0 0 1 ${cx + rxOut - 18} ${cy - 18}" fill="none" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="1.6" />
      <!-- Center numeric callout -->
      <text x="${cx}" y="${cy - 2}" text-anchor="middle" class="sans" font-size="22" font-weight="800" fill="${T.gold}">${series.length}</text>
      <text x="${cx}" y="${cy + 14}" text-anchor="middle" class="mono" font-size="9.5" letter-spacing="1" fill="${T.muted}">${lang === "tr" ? "DİL" : "LANGS"}</text>
    </g>

    ${legendItems}

    <line x1="28" y1="344" x2="562" y2="344" stroke="${T.border}" stroke-width="1" />
    <text x="28" y="365" class="mono" font-size="11" fill="${T.muted}">${esc(fmtMb(totalBytes))} ${esc(t.mbAnalyzed)} ${data.stats.repos} ${esc(t.publicRepos)}</text>`;

  return svgFrame(W, H, t.langTitle, defs, styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 5. CONFIRMED CV SKILLS MATRIX
// ---------------------------------------------------------------------------
function renderSkills(lang) {
  const t = I18N[lang];
  const W = 1200;
  const H = 204;
  const groups = config.skills ?? [];
  // Give the largest group ("Languages") double grid density (4 cols) so ALL 5 panels align cleanly in 2 rows
  const gap = 14;
  const innerW = W - 72 - (groups.length - 1) * gap;
  const weights = groups.map((g) => (g.items.length > 4 ? 2.1 : 1.0));
  const totalW = weights.reduce((s, w) => s + w, 0);

  let cursorX = 36;
  const panels = groups
    .map((g, i) => {
      const colW = (innerW * weights[i]) / totalW;
      const x = cursorX;
      cursorX += colW + gap;
      const y = 76;
      const cols = g.items.length > 4 ? 4 : 2;
      const pw = (colW - 26 - (cols - 1) * 8) / cols;
      const pills = g.items
        .map((item, idx) => {
          const row = Math.floor(idx / cols);
          const col = idx % cols;
          const px = x + 13 + col * (pw + 8);
          const py = y + 40 + row * 30;
          return `<rect x="${px.toFixed(1)}" y="${py}" width="${pw.toFixed(1)}" height="24" rx="6" fill="#18120D" stroke="${T.borderGlow}" stroke-opacity="0.58" stroke-width="1" />` +
            `<text x="${(px + pw / 2).toFixed(1)}" y="${py + 15.5}" text-anchor="middle" class="mono" font-size="11" font-weight="600" fill="${T.text}">${esc(item)}</text>`;
        })
        .join("");
      return `
        <g>
          <rect x="${x.toFixed(1)}" y="${y}" width="${colW.toFixed(1)}" height="106" rx="12" fill="#100C09" stroke="${T.border}" stroke-width="1.2" />
          <rect x="${x.toFixed(1)}" y="${y}" width="${colW.toFixed(1)}" height="3" rx="1.5" fill="url(#amberAccent)" opacity="0.72" />
          <text x="${(x + 14).toFixed(1)}" y="${y + 25}" class="mono" font-size="10.5" font-weight="700" letter-spacing="0.9" fill="${T.amber}">${esc(g.group[lang].toUpperCase())}</text>
          ${pills}
        </g>`;
    })
    .join("");

  const body = `
    <g transform="translate(36, 40)">
      <rect x="0" y="-11" width="10" height="10" rx="2" fill="${T.amber}" />
      <text x="20" y="0" class="mono" font-size="13.5" font-weight="700" letter-spacing="1.5" fill="${T.text}">${esc(t.skillsTitle)}</text>
      <text x="20" y="19" class="sans" font-size="12" fill="${T.muted}">${esc(t.skillsSub)}</text>
    </g>
    ${panels}`;

  return svgFrame(W, H, t.skillsTitle) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 6. ENGINEERING TELEMETRY & VERIFIED 3D MILESTONE VAULT
// ---------------------------------------------------------------------------
function renderTelemetryVault(lang) {
  const t = I18N[lang];
  const W = 1200;
  const H = 238;

  const metrics = [
    { label: t.metricRepos, value: String(data.stats.repos), color: T.text },
    { label: t.metricStars, value: String(data.stats.stars), color: T.gold },
    { label: t.metricContribs, value: String(data.contributions.total), color: T.amber },
    { label: t.metricCommits, value: String(data.stats.commits), color: T.text },
    { label: t.metricPrs, value: String(data.stats.pullRequests), color: T.amber },
    { label: t.metricFollowers, value: String(data.stats.followers), color: T.text },
  ];

  const metricBoxes = metrics
    .map((m, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 36 + col * 182;
      const y = 78 + row * 68;
      return `
        <rect x="${x}" y="${y}" width="168" height="56" rx="10" fill="#100C09" stroke="${T.border}" stroke-width="1.2" />
        <text x="${x + 16}" y="${y + 27}" class="sans" font-size="22" font-weight="800" fill="${m.color}">${esc(m.value)}</text>
        <text x="${x + 16}" y="${y + 45}" class="mono" font-size="10" letter-spacing="0.7" fill="${T.muted}">${esc(m.label.toUpperCase())}</text>`;
    })
    .join("");

  const badges = [
    { title: t.badgeRepos, val: `${data.stats.repos}`, c: T.amber },
    { title: t.badgeStars, val: `${data.stats.stars}`, c: T.gold },
    { title: t.badgeStreak, val: `${data.stats.longestStreak}${t.days}`, c: T.copper },
    { title: t.badgeTenure, val: fmtMemberSince(data.user.createdAt, lang), c: "#E5C17B" },
  ];

  const styles = `
    @keyframes gemFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }
    .gem { animation: gemFloat 4.8s ease-in-out infinite; }`;

  const vaultCards = badges
    .map((b, i) => {
      const x = 616 + i * 139;
      const y = 78;
      const topC = shadeHex(b.c, 1.15);
      const leftC = shadeHex(b.c, 0.72);
      const rightC = shadeHex(b.c, 0.45);
      const delay = (i * 0.5).toFixed(1);
      return `
        <rect x="${x}" y="${y}" width="128" height="124" rx="12" fill="#100C09" stroke="${T.borderGlow}" stroke-opacity="0.55" stroke-width="1.2" />
        <g class="gem" style="animation-delay:${delay}s">
          <!-- 3D Isometric Crystal Shield Emblem -->
          <polygon points="${x + 64},${y + 18} ${x + 84},${y + 30} ${x + 64},${y + 42} ${x + 44},${y + 30}" fill="${topC}" />
          <polygon points="${x + 44},${y + 30} ${x + 64},${y + 42} ${x + 64},${y + 62} ${x + 44},${y + 50}" fill="${leftC}" />
          <polygon points="${x + 64},${y + 42} ${x + 84},${y + 30} ${x + 84},${y + 50} ${x + 64},${y + 62}" fill="${rightC}" />
        </g>
        <text x="${x + 64}" y="${y + 88}" text-anchor="middle" class="sans" font-size="${b.val.length > 5 ? 14 : 18}" font-weight="800" fill="${T.text}">${esc(b.val)}</text>
        <text x="${x + 64}" y="${y + 108}" text-anchor="middle" class="mono" font-size="9" letter-spacing="0.8" fill="${T.muted}">${esc(b.title)}</text>`;
    })
    .join("");

  const body = `
    <g transform="translate(36, 40)">
      <rect x="0" y="-11" width="10" height="10" rx="2" fill="${T.amber}" />
      <text x="20" y="0" class="mono" font-size="13.5" font-weight="700" letter-spacing="1.5" fill="${T.text}">${esc(t.telemetryTitle)}</text>
    </g>
    <g transform="translate(616, 40)">
      <rect x="0" y="-11" width="10" height="10" rx="2" fill="${T.gold}" />
      <text x="20" y="0" class="mono" font-size="13.5" font-weight="700" letter-spacing="1.5" fill="${T.text}">${esc(t.vaultTitle)}</text>
      <text x="20" y="18" class="sans" font-size="11.5" fill="${T.muted}">${esc(t.vaultSub)}</text>
    </g>
    <line x1="596" y1="30" x2="596" y2="206" stroke="${T.border}" stroke-width="1" />
    ${metricBoxes}
    ${vaultCards}`;

  return svgFrame(W, H, `${t.telemetryTitle} — ${t.vaultTitle}`, "", styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 7. DYNAMIC 3D PROJECT CARDS (100% live from GitHub API)
// ---------------------------------------------------------------------------
function renderIsoProjectIcon(repo, x, y) {
  const name = (repo.name || "").toLowerCase();
  const lang = (repo.primaryLanguage || "").toLowerCase();

  // Pick a distinct 3D isometric vector icon matching repo domain/language
  if (name.includes("sql") || lang.includes("sql")) {
    // 3D Stacked Database Cylinder
    return `<g transform="translate(${x},${y})">
      <ellipse cx="28" cy="44" rx="22" ry="8" fill="#52260D" />
      <rect x="6" y="34" width="44" height="10" fill="#7C2D12" />
      <ellipse cx="28" cy="34" rx="22" ry="8" fill="#C2410C" />
      <rect x="6" y="21" width="44" height="10" fill="#B45309" />
      <ellipse cx="28" cy="21" rx="22" ry="8" fill="#F59E0B" />
      <rect x="6" y="10" width="44" height="8" fill="#D97706" />
      <ellipse cx="28" cy="10" rx="22" ry="8" fill="#FDE68A" />
    </g>`;
  }
  if (name.includes("ai") || name.includes("neural") || name.includes("llm")) {
    // 3D Glowing Neural Octahedron / Node Graph
    return `<g transform="translate(${x},${y})">
      <polygon points="28,4 50,18 50,42 28,54 6,42 6,18" fill="#1E140D" stroke="${T.amber}" stroke-width="1.4" />
      <line x1="28" y1="4" x2="28" y2="54" stroke="${T.gold}" stroke-opacity="0.55" stroke-width="1" />
      <line x1="6" y1="18" x2="50" y2="42" stroke="${T.copper}" stroke-opacity="0.7" stroke-width="1" />
      <line x1="50" y1="18" x2="6" y2="42" stroke="${T.copper}" stroke-opacity="0.7" stroke-width="1" />
      <circle cx="28" cy="4" r="3" fill="${T.gold}" />
      <circle cx="50" cy="18" r="2.8" fill="${T.amber}" />
      <circle cx="6" cy="18" r="2.8" fill="${T.amber}" />
      <circle cx="28" cy="29" r="5" fill="${T.gold}" />
      <circle cx="50" cy="42" r="2.8" fill="${T.copper}" />
      <circle cx="6" cy="42" r="2.8" fill="${T.copper}" />
      <circle cx="28" cy="54" r="3" fill="${T.amber}" />
    </g>`;
  }
  if (lang === "c" || lang === "c++" || name.includes("c-egitimi")) {
    // 3D Isometric Processor Chip
    return `<g transform="translate(${x},${y})">
      ${drawIsoBox(28, 40, 24, 12, 10, "#F59E0B", "#9A3412", "#6C230C")}
      ${drawIsoBox(28, 30, 14, 7, 5, "#FDE68A", "#EA580C", "#B45309")}
    </g>`;
  }
  if (lang === "dart" || name.includes("flutter")) {
    // 3D Floating Layered Mobile Screens
    return `<g transform="translate(${x},${y})">
      ${drawIsoBox(22, 46, 16, 8, 22, "#C2410C", "#7C2D12", "#4B1B0B")}
      ${drawIsoBox(34, 42, 15, 7, 26, "#FDE68A", "#F59E0B", "#B45309")}
    </g>`;
  }
  if (lang === "python" || name.includes("hud") || name.includes("jarvis")) {
    // 3D Holographic Geodesic Globe
    return `<g transform="translate(${x},${y})">
      <circle cx="28" cy="29" r="22" fill="#18120D" stroke="${T.amber}" stroke-width="1.5" />
      <ellipse cx="28" cy="29" rx="22" ry="7" fill="none" stroke="${T.gold}" stroke-width="1.1" />
      <ellipse cx="28" cy="29" rx="9" ry="22" fill="none" stroke="${T.copper}" stroke-width="1.1" />
      <ellipse cx="28" cy="29" rx="27" ry="6" fill="none" stroke="${T.gold}" stroke-opacity="0.7" stroke-width="1.2" transform="rotate(-24 28 29)" />
      <circle cx="28" cy="29" r="3" fill="${T.gold}" />
    </g>`;
  }
  // Default: 3D Stacked Isometric Modules (Java, HTML, JS, PHP, CSS)
  return `<g transform="translate(${x},${y})">
    ${drawIsoBox(28, 48, 22, 10, 9, "#EA580C", "#9A3412", "#5F1E09")}
    ${drawIsoBox(28, 36, 18, 8, 9, "#F59E0B", "#B45309", "#78350F")}
    ${drawIsoBox(28, 24, 13, 6, 8, "#FDE68A", "#D97706", "#92400E")}
  </g>`;
}

function renderProjectCard(repo, lang, index) {
  const t = I18N[lang];
  const W = 590;
  const H = 176;

  const rawDesc = repo.description?.trim() ? repo.description.trim() : t.cardNoDesc;
  const lines = wrapText(rawDesc, 56, 2);
  const langLabel = repo.primaryLanguage || t.noLang;
  const updated = fmtMonth(repo.pushedAt || repo.updatedAt);

  const defs = `
    <radialGradient id="projGlow" cx="12%" cy="50%" r="36%">
      <stop offset="0%" stop-color="${T.copper}" stop-opacity="0.2" />
      <stop offset="100%" stop-color="${T.bg}" stop-opacity="0" />
    </radialGradient>`;

  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#projGlow)" />

    <!-- Top accent hairline -->
    <rect x="26" y="0" width="92" height="2.5" rx="1.2" fill="url(#amberAccent)" />

    <!-- Custom 3D isometric icon pedestal -->
    <rect x="24" y="34" width="76" height="76" rx="16" fill="#140F0B" stroke="${T.borderGlow}" stroke-opacity="0.55" stroke-width="1" />
    ${renderIsoProjectIcon(repo, 34, 43)}

    <!-- Repo title & description -->
    <text x="120" y="56" class="sans" font-size="20" font-weight="700" fill="${T.text}">${esc(truncate(repo.name, 30))}</text>
    <text x="562" y="56" text-anchor="end" class="mono" font-size="11" fill="${T.subtle}">${String(index + 1).padStart(2, "0")}</text>

    ${lines
      .map((ln, idx) => `<text x="120" y="${82 + idx * 19}" class="sans" font-size="13" fill="${T.muted}">${esc(ln)}</text>`)
      .join("\n    ")}

    <!-- Footer telemetry row -->
    <line x1="24" y1="130" x2="566" y2="130" stroke="${T.border}" stroke-width="1" />
    <circle cx="34" cy="153" r="4.5" fill="${repo.primaryLanguageColor || T.amber}" />
    <text x="46" y="157" class="mono" font-size="11.5" font-weight="600" fill="${T.text}">${esc(langLabel)}</text>

    <g transform="translate(566, 157)" text-anchor="end">
      <text x="0" y="0" class="mono" font-size="11.5" fill="${T.muted}">★ <tspan fill="${T.gold}" font-weight="700">${repo.stars}</tspan>   ⑂ ${repo.forks}   ·   ${esc(t.cardUpdated)} ${esc(updated)}</text>
    </g>`;

  return svgFrame(W, H, `${repo.name} — ${rawDesc}`, defs) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 8. ORBITAL HORIZON FOOTER
// ---------------------------------------------------------------------------
function renderFooter(lang) {
  const t = I18N[lang];
  const W = 1200;
  const H = 104;
  const syncStamp = `${fmtDate(data.fetchedAt)} ${String(data.fetchedAt || "").slice(11, 16)} UTC`;

  const defs = `
    <radialGradient id="footerLimb" cx="50%" cy="215%" r="82%">
      <stop offset="0%" stop-color="${T.amber}" stop-opacity="0.34" />
      <stop offset="50%" stop-color="${T.copper}" stop-opacity="0.16" />
      <stop offset="100%" stop-color="${T.bg}" stop-opacity="0" />
    </radialGradient>`;

  const styles = `
    @keyframes rimSweep { from { stroke-dashoffset: 1280; } to { stroke-dashoffset: 0; } }
    .rimPulse { stroke-dasharray: 220 1060; animation: rimSweep 7.2s linear infinite; }`;

  const body = `
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#footerLimb)" />
    <path d="M -40 112 Q 600 38 1240 112" fill="none" stroke="${T.border}" stroke-width="1.2" />
    <path d="M -40 112 Q 600 38 1240 112" fill="none" stroke="${T.gold}" stroke-width="2" class="rimPulse" />
    <text x="600" y="42" text-anchor="middle" class="sans" font-size="14" font-weight="600" fill="${T.text}">${esc(config.name)} · ${esc(config.institution[lang])}</text>
    <text x="600" y="68" text-anchor="middle" class="mono" font-size="11" fill="${T.muted}">${esc(t.footerSync)} · ${esc(syncStamp)}</text>`;

  return svgFrame(W, H, `${config.name} footer`, defs, styles) + body + svgEnd(W, H);
}

// ---------------------------------------------------------------------------
// 9. RANK & SELECT DYNAMIC REPOSITORIES
// ---------------------------------------------------------------------------
function rankRepositories() {
  const excluded = new Set((config.projects?.exclude ?? []).map((n) => n.toLowerCase()));
  const pinned = config.projects?.pinOrder ?? [];
  const pinRank = new Map(pinned.map((n, i) => [n.toLowerCase(), i]));

  const list = (data.repositories ?? []).filter((r) => !excluded.has(r.name.toLowerCase()));

  return list.sort((a, b) => {
    const pa = pinRank.has(a.name.toLowerCase()) ? pinRank.get(a.name.toLowerCase()) : 999;
    const pb = pinRank.has(b.name.toLowerCase()) ? pinRank.get(b.name.toLowerCase()) : 999;
    if (pa !== pb) return pa - pb;

    const score = (r) => {
      let s = 0;
      s += (r.stars || 0) * 35;
      s += r.description?.trim() ? 28 : 0;
      s += r.primaryLanguage ? 18 : 0;
      s += Math.min(20, (r.languages?.length ?? 0) * 5);
      // Mild recency boost (pushed within last 90 days)
      const ageDays = (Date.now() - Date.parse(r.pushedAt || r.updatedAt || 0)) / 86400000;
      if (Number.isFinite(ageDays) && ageDays < 90) s += Math.round((90 - ageDays) * 0.35);
      return s;
    };
    const diff = score(b) - score(a);
    if (diff !== 0) return diff;
    return Date.parse(b.pushedAt || 0) - Date.parse(a.pushedAt || 0);
  });
}

// ---------------------------------------------------------------------------
// 10. BUILD README.md (EN) & README.tr.md (TR)
// ---------------------------------------------------------------------------
function buildReadme(lang, featured, archive) {
  const t = I18N[lang];
  const githubLink = config.links.find((l) => l.id === "github")?.url || `https://github.com/${config.username}`;
  const linkedinLink = config.links.find((l) => l.id === "linkedin")?.url || "";

  const langSwitch =
    lang === "en"
      ? `**EN** · [${t.switchLabel}](${t.switchHref})`
      : `[${t.switchLabel}](${t.switchHref}) · **TR**`;

  const badges = [
    linkedinLink
      ? `<a href="${linkedinLink}"><img src="https://img.shields.io/badge/LinkedIn-muhammed--ali3450-15110E?style=for-the-badge&amp;logo=linkedin&amp;logoColor=F59E0B" alt="LinkedIn" /></a>`
      : "",
    `<a href="${githubLink}"><img src="https://img.shields.io/badge/GitHub-ali--3450coder-15110E?style=for-the-badge&amp;logo=github&amp;logoColor=FDE68A" alt="GitHub" /></a>`,
    `<img src="https://img.shields.io/badge/F%C4%B1rat_University-Software_Engineering-7C2D12?style=for-the-badge&amp;logoColor=FDE68A" alt="Fırat University" />`,
  ]
    .filter(Boolean)
    .join("\n  &nbsp;\n  ");

  // 2-column balanced HTML grid of 3D project cards
  const projectRows = [];
  for (let i = 0; i < featured.length; i += 2) {
    const pair = featured.slice(i, i + 2);
    const cells = pair
      .map((r) => `<a href="${esc(r.url)}"><img src="profile/cards/project-${slugify(r.name)}-${lang}.svg" width="${pair.length === 1 ? "100%" : "49.4%"}" alt="${esc(r.name)}" /></a>`)
      .join("\n  ");
    projectRows.push(`<p align="center">\n  ${cells}\n</p>`);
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
    `<p align="center">`,
    `  <a href="${linkedinLink || githubLink}">`,
    `    <img src="profile/cards/hero-${lang}.svg" width="100%" alt="${esc(config.name)} — ${esc(config.role[lang])}" />`,
    `  </a>`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${langSwitch}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${badges}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  <img src="profile/cards/matrix-3d-${lang}.svg" width="100%" alt="${esc(t.matrixTitle)}" />`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  <img src="profile/cards/terminal-3d-${lang}.svg" width="49.4%" alt="${esc(t.terminalTitle)}" />`,
    `  <img src="profile/cards/languages-3d-${lang}.svg" width="49.4%" alt="${esc(t.langTitle)}" />`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  <img src="profile/cards/skills-${lang}.svg" width="100%" alt="${esc(t.skillsTitle)}" />`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  <img src="profile/cards/telemetry-vault-${lang}.svg" width="100%" alt="${esc(t.telemetryTitle)}" />`,
    `</p>`,
    ``,
    `### ${t.projectsHeading}`,
    ``,
    ...projectRows,
    archiveSection,
    `<p align="center">`,
    `  <img src="profile/cards/footer-${lang}.svg" width="100%" alt="${esc(config.name)} footer" />`,
    `</p>`,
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
  await writeFile(join(cardsDir, `terminal-3d-${lang}.svg`), renderTerminal3D(lang), "utf8");
  await writeFile(join(cardsDir, `languages-3d-${lang}.svg`), renderLanguages3D(lang), "utf8");
  await writeFile(join(cardsDir, `skills-${lang}.svg`), renderSkills(lang), "utf8");
  await writeFile(join(cardsDir, `telemetry-vault-${lang}.svg`), renderTelemetryVault(lang), "utf8");
  await writeFile(join(cardsDir, `footer-${lang}.svg`), renderFooter(lang), "utf8");
  count += 7;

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
  `Generated ${count} animated 3D SVGs (${featured.length} featured cards, ${archive.length} archived) + README.md & README.tr.md.`
);
