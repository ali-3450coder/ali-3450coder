import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const profileDir = join(root, "profile");
const cardsDir = join(profileDir, "cards");
const config = JSON.parse(await readFile(join(profileDir, "config.json"), "utf8"));
const data = JSON.parse(await readFile(join(profileDir, "data/github.json"), "utf8"));
const heroBgBuffer = await readFile(join(profileDir, "assets/hero-raven-planet.jpg"));
const heroBgDataUri = `data:image/jpeg;base64,${heroBgBuffer.toString("base64")}`;

const LANGS = ["en", "tr"];

// Seamless GitHub Dark canvas (#0d1117)
const P = {
  bg: "#0d1117",
  tile: "#161b22",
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
    waveHeading: "Live Activity Waveform",
    waveSub: "Last 26 weeks · real GitHub contribution cadence",
    peakWeek: "Peak",
    activeWeeks: "Active",
    latestLabel: "LATEST",
    langHeading: "Language Breakdown",
    langSub: "Source code across",
    publicRepos: "public repositories",
    stackHeading: "Languages, Tools & Domains",
    extraSub: "Database & Applied AI",
    reposHeading: "Repositories",
    colProject: "Project",
    colOverview: "Overview",
    colLang: "Stack",
    colStars: "Stars",
    colUpdated: "Updated",
    noDesc: "Open-source repository",
    noLang: "Docs",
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
    waveHeading: "Canlı Aktivite Dalgası",
    waveSub: "Son 26 hafta · gerçek GitHub katkı ritmi",
    peakWeek: "Zirve",
    activeWeeks: "Aktif",
    latestLabel: "SON",
    langHeading: "Dil Dağılımı",
    langSub: "Kaynak kod dağılımı ·",
    publicRepos: "açık repo",
    stackHeading: "Diller, Araçlar ve Alanlar",
    extraSub: "Veritabanı & Uygulamalı Yapay Zekâ",
    reposHeading: "Tüm Repolarım",
    colProject: "Proje",
    colOverview: "Açıklama",
    colLang: "Dil",
    colStars: "Yıldız",
    colUpdated: "Güncelleme",
    noDesc: "Açık kaynak depo",
    noLang: "Doküman",
    switchHtml: `<a href="README.md">English</a> &nbsp;·&nbsp; <strong>Türkçe</strong>`,
    footerSub: "GitHub Actions ile otomatik güncellenir",
    orderNote: "Sıralama <code>profile/config.json → projects.repoOrder</code> üzerinden yönetilir",
  },
};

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

// Crisp Shields.io flat-square icon badge for each repo's primary language
function langBadgeHtml(langName) {
  const key = String(langName || "").trim();
  const map = {
    Dart: { label: "Dart", color: "0175C2", logo: "dart", logoColor: "white" },
    C: { label: "C", color: "555555", logo: "c", logoColor: "A8B9CC" },
    "C++": { label: "C%2B%2B", color: "00599C", logo: "cplusplus", logoColor: "white" },
    Python: { label: "Python", color: "3776AB", logo: "python", logoColor: "FFD43B" },
    Java: { label: "Java", color: "B07219", logo: "openjdk", logoColor: "white" },
    JavaScript: { label: "JavaScript", color: "F7DF1E", logo: "javascript", logoColor: "0d1117" },
    PHP: { label: "PHP", color: "777BB4", logo: "php", logoColor: "white" },
    HTML: { label: "HTML", color: "E34F26", logo: "html5", logoColor: "white" },
    CSS: { label: "CSS", color: "1572B6", logo: "css3", logoColor: "white" },
    PLpgSQL: { label: "SQL", color: "336791", logo: "", logoColor: "white" },
  };
  const info = map[key];
  if (!info) {
    return `<img src="https://img.shields.io/badge/Docs-212a38?style=flat-square" alt="Docs" height="20" />`;
  }
  if (!info.logo) {
    return `<img src="https://img.shields.io/badge/${info.label}-${info.color}?style=flat-square" alt="${esc(key)}" height="20" />`;
  }
  return `<img src="https://img.shields.io/badge/${info.label}-161b22?style=flat-square&amp;logo=${info.logo}&amp;logoColor=${info.logoColor}" alt="${esc(key)}" height="20" />`;
}

// ---------------------------------------------------------------------------
// 1. BORDERLESS ANIMATED HERO (920×310)
// ---------------------------------------------------------------------------
function renderHero(lang) {
  const t = I18N[lang];
  const W = 920;
  const H = 310;
  const eyebrow = config.eyebrow[lang];

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(config.name)} — ${esc(config.role[lang])}">
  <defs>
    <radialGradient id="coronaGold" cx="69%" cy="42%" r="22%">
      <stop offset="0%" stop-color="${P.goldSoft}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${P.bg}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="coronaCyan" cx="81%" cy="64%" r="24%">
      <stop offset="0%" stop-color="${P.cyan}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${P.bg}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="horizonWave" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.gold}" stop-opacity="0" />
      <stop offset="38%" stop-color="${P.goldSoft}" stop-opacity="0.92" />
      <stop offset="68%" stop-color="${P.cyan}" stop-opacity="0.90" />
      <stop offset="100%" stop-color="${P.cyan}" stop-opacity="0" />
    </linearGradient>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes coronaPulseA { 0%, 100% { opacity: 0.35; } 50% { opacity: 0.95; } }
      @keyframes coronaPulseB { 0%, 100% { opacity: 0.92; } 50% { opacity: 0.32; } }
      @keyframes waveGlide { 0% { transform: translateX(-380px); } 100% { transform: translateX(960px); } }
      @keyframes dustRise {
        0% { transform: translateY(16px); opacity: 0; }
        25% { opacity: 0.85; }
        75% { opacity: 0.7; }
        100% { transform: translateY(-28px); opacity: 0; }
      }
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
      .cA { animation: coronaPulseA 5.2s ease-in-out infinite; }
      .cB { animation: coronaPulseB 6.1s ease-in-out infinite; }
      .wave { animation: waveGlide 6.5s ease-in-out infinite; }
      .d1 { animation: dustRise 5.2s ease-in-out infinite; }
      .d2 { animation: dustRise 6.8s ease-in-out 1.4s infinite; }
      .d3 { animation: dustRise 5.9s ease-in-out 2.8s infinite; }
      .d4 { animation: dustRise 7.2s ease-in-out 0.7s infinite; }
      .rA { animation: rotA 12s ease-in-out infinite; }
      .rB { animation: rotB 12s ease-in-out infinite; }
      .rC { animation: rotC 12s ease-in-out infinite; }
      .shine { animation: lineShine 3.2s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        .cA, .cB, .wave, .d1, .d2, .d3, .d4, .rA, .rB, .rC, .shine { animation: none !important; }
        .rA { opacity: 1 !important; transform: none !important; }
        .rB, .rC { opacity: 0 !important; }
      }
    </style>
  </defs>
  <rect width="${W}" height="${H}" fill="${P.bg}" />
  <image href="${heroBgDataUri}" x="0" y="0" width="920" height="310" preserveAspectRatio="xMidYMid slice" />
  <rect width="${W}" height="${H}" fill="url(#coronaGold)" class="cA" />
  <rect width="${W}" height="${H}" fill="url(#coronaCyan)" class="cB" />
  <g>
    <circle cx="94" cy="240" r="1.4" fill="${P.goldSoft}" class="d1" />
    <circle cx="268" cy="68" r="1.2" fill="${P.cyan}" class="d2" />
    <circle cx="424" cy="222" r="1.5" fill="${P.gold}" class="d3" />
    <circle cx="510" cy="84" r="1.2" fill="${P.cyan}" class="d4" />
    <circle cx="868" cy="112" r="1.5" fill="${P.goldSoft}" class="d2" />
    <circle cx="888" cy="242" r="1.3" fill="${P.cyan}" class="d1" />
  </g>
  <line x1="0" y1="${H - 1}" x2="${W}" y2="${H - 1}" stroke="${P.subtleLine}" stroke-width="1" />
  <rect x="0" y="${H - 2}" width="360" height="2" fill="url(#horizonWave)" class="wave" />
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
// 4. CUSTOM ICON STRIP FOR SQL · AI · LLMs · RAG (complements skillicons.dev!)
// ---------------------------------------------------------------------------
function renderSkillsExtra(lang) {
  const W = 920;
  const H = 68;
  const items = [
    {
      label: "SQL",
      color: P.cyan,
      icon: `<ellipse cx="14" cy="7" rx="9" ry="3.2" fill="none" stroke="${P.cyan}" stroke-width="1.8"/><path d="M5 7v12c0 1.8 4 3.2 9 3.2s9-1.4 9-3.2V7" fill="none" stroke="${P.cyan}" stroke-width="1.8"/><path d="M5 13c0 1.8 4 3.2 9 3.2s9-1.4 9-3.2" fill="none" stroke="${P.cyan}" stroke-width="1.5"/>`,
    },
    {
      label: "AI",
      color: P.gold,
      icon: `<path d="M14 2l2.6 7.4L24 12l-7.4 2.6L14 22l-2.6-7.4L4 12l7.4-2.6z" fill="none" stroke="${P.gold}" stroke-width="1.8" stroke-linejoin="round"/>`,
    },
    {
      label: "LLMs",
      color: P.iris,
      icon: `<circle cx="7" cy="7" r="2.5" fill="${P.iris}"/><circle cx="21" cy="7" r="2.5" fill="${P.iris}"/><circle cx="14" cy="19" r="2.5" fill="${P.iris}"/><circle cx="14" cy="12" r="2" fill="${P.goldSoft}"/><line x1="7" y1="7" x2="21" y2="7" stroke="${P.iris}" stroke-width="1.4"/><line x1="7" y1="7" x2="14" y2="19" stroke="${P.iris}" stroke-width="1.4"/><line x1="21" y1="7" x2="14" y2="19" stroke="${P.iris}" stroke-width="1.4"/>`,
    },
    {
      label: "RAG",
      color: P.emerald,
      icon: `<rect x="4" y="4" width="12" height="16" rx="2" fill="none" stroke="${P.emerald}" stroke-width="1.7"/><circle cx="19" cy="15" r="4.5" fill="${P.bg}" stroke="${P.emerald}" stroke-width="1.7"/><line x1="22.3" y1="18.3" x2="25" y2="21" stroke="${P.emerald}" stroke-width="1.8" stroke-linecap="round"/>`,
    },
  ];

  const tileW = 148;
  const gap = 16;
  const totalW = items.length * tileW + (items.length - 1) * gap;
  const startX = (W - totalW) / 2;

  const tiles = items
    .map((it, i) => {
      const x = startX + i * (tileW + gap);
      const delay = (i * 0.5).toFixed(1);
      return `<g transform="translate(${x.toFixed(1)}, 10)">
        <rect width="${tileW}" height="48" rx="12" fill="${P.tile}" />
        <rect x="0" y="0" width="${tileW}" height="2" rx="1" fill="${it.color}" opacity="0.82" class="barPulse" style="animation-delay:${delay}s" />
        <g transform="translate(24, 12)">${it.icon}</g>
        <text x="64" y="30" class="sans" font-size="15.5" font-weight="700" fill="${P.text}">${esc(it.label)}</text>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(I18N[lang].extraSub)}">
  <style>
    .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    @keyframes bp { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
    .barPulse { animation: bp 3.4s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) { .barPulse { animation: none !important; opacity: 0.85; } }
  </style>
  <rect width="${W}" height="${H}" fill="${P.bg}" />
  ${tiles}
</svg>\n`;
}

// ---------------------------------------------------------------------------
// 5. BORDERLESS ANIMATED HORIZON FOOTER (920×78)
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
// 6. ORDER REPOSITORIES EXACTLY BY config.projects.repoOrder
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
      // Newly created repos not yet listed in repoOrder appear at the bottom, newest first
      return Date.parse(b.pushedAt || b.updatedAt || 0) - Date.parse(a.pushedAt || a.updatedAt || 0);
    });
}

function buildReadme(lang, repos) {
  const t = I18N[lang];
  const githubLink = config.links.find((l) => l.id === "github")?.url || `https://github.com/${config.username}`;
  const linkedinLink = config.links.find((l) => l.id === "linkedin")?.url || "";

  // Exact confirmed skills as real brand icons (2 balanced rows of 7)
  const iconQuery = "c,cpp,py,java,dart,php,js,flutter,html,css,mysql,linux,git,github";

  const repoRows = repos
    .map((r, i) => {
      const num = String(i + 1).padStart(2, "0");
      const desc = String(r.description?.trim() || t.noDesc).replaceAll("|", "\\|");
      const badge = langBadgeHtml(r.primaryLanguage);
      const upd = fmtMonth(r.pushedAt || r.updatedAt);
      return `| \`${num}\` | [**${r.name}**](${r.url}) | ${desc} | ${badge} | ★ ${r.stars} | \`${upd}\` |`;
    })
    .join("\n");

  return [
    `<p align="center"><a href="${linkedinLink || githubLink}"><img src="profile/cards/hero-${lang}.svg" width="100%" alt="${esc(config.name)} — ${esc(config.role[lang])}" /></a></p>`,
    ``,
    `<p align="center">${t.switchHtml} &nbsp;&nbsp;|&nbsp;&nbsp; <a href="${githubLink}">GitHub</a> &nbsp;·&nbsp; <a href="${linkedinLink}">LinkedIn</a></p>`,
    ``,
    `<p align="center"><img src="profile/cards/activity-wave-${lang}.svg" width="100%" alt="${esc(t.waveHeading)}" /></p>`,
    ``,
    `<p align="center"><img src="profile/cards/languages-${lang}.svg" width="100%" alt="${esc(t.langHeading)}" /></p>`,
    ``,
    `### ${t.stackHeading}`,
    ``,
    `<p align="center">`,
    `  <picture>`,
    `    <source media="(prefers-color-scheme: dark)" srcset="https://skillicons.dev/icons?i=${iconQuery}&amp;theme=dark&amp;perline=7" />`,
    `    <img src="https://skillicons.dev/icons?i=${iconQuery}&amp;theme=light&amp;perline=7" alt="Tech Stack Icons" width="540" />`,
    `  </picture>`,
    `</p>`,
    `<p align="center"><img src="profile/cards/skills-extra-${lang}.svg" width="100%" alt="${esc(t.extraSub)}" /></p>`,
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
  await writeFile(join(cardsDir, `skills-extra-${lang}.svg`), renderSkillsExtra(lang), "utf8");
  await writeFile(join(cardsDir, `footer-${lang}.svg`), renderFooter(lang), "utf8");
}

await writeFile(join(root, "README.md"), buildReadme("en", repos), "utf8");
await writeFile(join(root, "README.tr.md"), buildReadme("tr", repos), "utf8");

console.log(`Generated 10 borderless SVGs + icon-driven README.md & README.tr.md (${repos.length} ordered repos).`);
