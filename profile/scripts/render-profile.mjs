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

const LANGS = ["en", "tr"];

// Calm, restrained executive palette (high contrast on GitHub Dark #0d1117 and clean framed on Light #ffffff)
const P = {
  bg: "#0d1117",
  card: "#11161f",
  border: "#222b3a",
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
    repos: "Public Repos",
    stars: "Total Stars",
    contribs: "Contributions (365d)",
    streak: "Best Streak",
    days: "d",
    langHeading: "Language Breakdown",
    langSub: "Source code bytes across",
    publicRepos: "public repositories",
    aboutHeading: "About",
    aboutLine:
      "Software Engineering student at Fırat University building open-source software, engineering curricula, and applied systems across systems programming, web, mobile, databases, and AI.",
    skillsHeading: "Technical Skills",
    featuredHeading: "Featured Projects",
    archiveHeading: "All Repositories",
    colProject: "Project",
    colOverview: "Overview",
    colLang: "Language",
    colStars: "Stars",
    colUpdated: "Updated",
    noDesc: "Open-source repository",
    noLang: "Docs",
    updatedLabel: "Updated",
    switchHtml: `<strong>English</strong> &nbsp;·&nbsp; <a href="README.tr.md">Türkçe</a>`,
    footerSub: "Synced automatically via GitHub Actions",
  },
  tr: {
    repos: "Açık Repo",
    stars: "Toplam Yıldız",
    contribs: "Katkı (365 Gün)",
    streak: "En İyi Seri",
    days: "g",
    langHeading: "Dil Dağılımı",
    langSub: "Açık kaynak kod dağılımı ·",
    publicRepos: "açık repo",
    aboutHeading: "Hakkımda",
    aboutLine:
      "Fırat Üniversitesi Yazılım Mühendisliği öğrencisiyim. Sistem programlama, web, mobil, veritabanı ve yapay zekâ alanlarında açık kaynak yazılımlar ve mühendislik içerikleri geliştiriyorum.",
    skillsHeading: "Teknik Yetkinlikler",
    featuredHeading: "Öne Çıkan Projeler",
    archiveHeading: "Tüm Repolar",
    colProject: "Proje",
    colOverview: "Açıklama",
    colLang: "Dil",
    colStars: "Yıldız",
    colUpdated: "Güncelleme",
    noDesc: "Açık kaynak depo",
    noLang: "Doküman",
    updatedLabel: "Güncelleme",
    switchHtml: `<a href="README.md">English</a> &nbsp;·&nbsp; <strong>Türkçe</strong>`,
    footerSub: "GitHub Actions ile otomatik güncellenir",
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

function fmtDate(iso) {
  return String(iso || "").slice(0, 10);
}

function fmtMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ---------------------------------------------------------------------------
// 1. HERO BANNER (920×300 — 1:1 true scale inside GitHub README!)
// ---------------------------------------------------------------------------
function renderHero(lang) {
  const W = 920;
  const H = 300;
  const eyebrow = config.eyebrow[lang];
  const role = config.role[lang];

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(config.name)} — ${esc(role)}">
  <defs>
    <linearGradient id="scrim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0b1019" stop-opacity="0.95" />
      <stop offset="48%" stop-color="#0b1019" stop-opacity="0.72" />
      <stop offset="70%" stop-color="#0b1019" stop-opacity="0.10" />
      <stop offset="100%" stop-color="#0b1019" stop-opacity="0.18" />
    </linearGradient>
    <linearGradient id="edgeFade" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="76%" stop-color="${P.bg}" stop-opacity="0" />
      <stop offset="100%" stop-color="${P.bg}" stop-opacity="0.65" />
    </linearGradient>
    <linearGradient id="rimShimmer" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.gold}" stop-opacity="0" />
      <stop offset="50%" stop-color="${P.goldSoft}" stop-opacity="0.75" />
      <stop offset="100%" stop-color="${P.gold}" stop-opacity="0" />
    </linearGradient>
    <clipPath id="clipHero"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" /></clipPath>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes slowGlide { 0% { transform: translateX(-340px); opacity: 0; } 25% { opacity: 0.9; } 75% { opacity: 0.9; } 100% { transform: translateX(960px); opacity: 0; } }
      @keyframes gentleGlow { 0%, 100% { opacity: 0.5; } 50% { opacity: 0.92; } }
      .glide { animation: slowGlide 9s ease-in-out infinite; }
      .glow { animation: gentleGlow 6s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) { .glide, .glow { animation: none !important; opacity: 0.7; } }
    </style>
  </defs>
  <g clip-path="url(#clipHero)">
    <rect width="${W}" height="${H}" fill="#0b1019" />
    <image href="${heroBgDataUri}" x="0" y="-10" width="920" height="320" preserveAspectRatio="xMidYMid slice" />
    <rect width="${W}" height="${H}" fill="url(#scrim)" />
    <rect width="${W}" height="${H}" fill="url(#edgeFade)" />
    <rect x="0" y="${H - 2}" width="320" height="2" fill="url(#rimShimmer)" class="glide" />

    <!-- Clean, generous, executive left identity -->
    <g transform="translate(48, 0)">
      <path d="M 7 64 L 9 69.5 L 14.5 71.5 L 9 73.5 L 7 79 L 5 73.5 L -0.5 71.5 L 5 69.5 Z" fill="${P.gold}" class="glow" />
      <text x="24" y="76" class="mono" font-size="12" font-weight="600" letter-spacing="2.4" fill="${P.gold}">${esc(eyebrow)}</text>

      <text x="0" y="142" class="sans" font-size="56" font-weight="800" letter-spacing="-1.6" fill="${P.text}">${esc(config.name)}</text>
      <text x="2" y="178" class="sans" font-size="18.5" font-weight="500" fill="${P.secondary}">${esc(role)}</text>
      <text x="2" y="206" class="mono" font-size="13.5" fill="${P.muted}">${esc(config.handle)}</text>

      <!-- Minimal inline LinkedIn label -->
      <g transform="translate(2, 236)">
        <rect x="0" y="0" width="22" height="22" rx="4" fill="${P.text}" />
        <text x="11" y="16" text-anchor="middle" class="sans" font-size="13" font-weight="800" fill="#0b1019">in</text>
        <text x="32" y="16" class="sans" font-size="15.5" font-weight="600" fill="${P.text}">LinkedIn</text>
        <text x="103" y="16" class="sans" font-size="14" fill="${P.gold}">↗</text>
      </g>
    </g>
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="none" stroke="${P.border}" stroke-width="1" />
</svg>\n`;
}

// ---------------------------------------------------------------------------
// 2. CLEAN METRICS BAR (920×112 — Huge readable 1:1 numbers, calm minimal)
// ---------------------------------------------------------------------------
function renderMetrics(lang) {
  const t = I18N[lang];
  const W = 920;
  const H = 112;
  const items = [
    { val: String(data.stats.repos), label: t.repos, color: P.text },
    { val: String(data.stats.stars), label: t.stars, color: P.goldSoft },
    { val: String(data.contributions.total), label: t.contribs, color: P.cyan },
    { val: `${data.stats.longestStreak}${t.days}`, label: t.streak, color: P.emerald },
  ];
  const colW = W / 4;

  const cols = items
    .map((m, i) => {
      const cx = i * colW + colW / 2;
      const div = i > 0 ? `<line x1="${i * colW}" y1="24" x2="${i * colW}" y2="${H - 24}" stroke="${P.border}" stroke-width="1" />` : "";
      return `${div}
      <text x="${cx}" y="58" text-anchor="middle" class="sans" font-size="36" font-weight="800" fill="${m.color}">${esc(m.val)}</text>
      <text x="${cx}" y="84" text-anchor="middle" class="sans" font-size="13" font-weight="500" fill="${P.muted}">${esc(m.label)}</text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="GitHub metrics">
  <defs>
    <linearGradient id="mLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.cobalt}" stop-opacity="0" />
      <stop offset="50%" stop-color="${P.cyan}" stop-opacity="0.7" />
      <stop offset="100%" stop-color="${P.gold}" stop-opacity="0" />
    </linearGradient>
    <clipPath id="clipM"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" /></clipPath>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      @keyframes sweepM { 0% { transform: translateX(-280px); } 100% { transform: translateX(960px); } }
      .sm { animation: sweepM 8.5s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) { .sm { animation: none !important; opacity: 0; } }
    </style>
  </defs>
  <g clip-path="url(#clipM)">
    <rect width="${W}" height="${H}" fill="${P.card}" />
    <rect x="0" y="0" width="260" height="2" fill="url(#mLine)" class="sm" />
    ${cols}
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" fill="none" stroke="${P.border}" stroke-width="1" />
</svg>\n`;
}

// ---------------------------------------------------------------------------
// 3. CLEAN PROPORTIONAL LANGUAGE BAR (920×126 — Crisp 14px legend, zero clutter)
// ---------------------------------------------------------------------------
function renderLanguages(lang) {
  const t = I18N[lang];
  const W = 920;
  const H = 126;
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

  const barX = 32;
  const barW = W - 64;
  const barY = 54;
  const barH = 14;
  let cursor = barX;
  const segs = series
    .map((s) => {
      const w = (s.pct / 100) * barW;
      const el = `<rect x="${cursor.toFixed(1)}" y="${barY}" width="${Math.max(2, w - 2).toFixed(1)}" height="${barH}" rx="4" fill="${s.color}" />`;
      cursor += w;
      return el;
    })
    .join("");

  const step = barW / series.length;
  const legend = series
    .map((s, i) => {
      const lx = barX + i * step;
      return `<circle cx="${(lx + 5).toFixed(1)}" cy="95" r="5" fill="${s.color}" />` +
        `<text x="${(lx + 17).toFixed(1)}" y="100" class="sans" font-size="13.5" font-weight="600" fill="${P.text}">${esc(s.name)} <tspan fill="${P.muted}" font-weight="500">${s.pct.toFixed(1)}%</tspan></text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(t.langHeading)}">
  <defs>
    <clipPath id="clipL"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" /></clipPath>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    </style>
  </defs>
  <g clip-path="url(#clipL)">
    <rect width="${W}" height="${H}" fill="${P.card}" />
    <text x="${barX}" y="35" class="sans" font-size="15.5" font-weight="700" fill="${P.text}">${esc(t.langHeading)}</text>
    <text x="${W - barX}" y="35" text-anchor="end" class="mono" font-size="12.5" fill="${P.muted}">${esc(fmtMb(total))} · ${esc(t.langSub)} ${data.stats.repos} ${esc(t.publicRepos)}</text>
    ${segs}
    ${legend}
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" fill="none" stroke="${P.border}" stroke-width="1" />
</svg>\n`;
}

// ---------------------------------------------------------------------------
// 4. MINIMAL HORIZON FOOTER (920×74)
// ---------------------------------------------------------------------------
function renderFooter(lang) {
  const t = I18N[lang];
  const W = 920;
  const H = 74;
  const syncStamp = `${fmtDate(data.fetchedAt)} ${String(data.fetchedAt || "").slice(11, 16)} UTC`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(config.name)}">
  <defs>
    <linearGradient id="fArc" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${P.cobalt}" stop-opacity="0" />
      <stop offset="50%" stop-color="${P.gold}" stop-opacity="0.85" />
      <stop offset="100%" stop-color="${P.cyan}" stop-opacity="0" />
    </linearGradient>
    <clipPath id="clipF"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" /></clipPath>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      @keyframes arcRun { from { stroke-dashoffset: 1020; } to { stroke-dashoffset: 0; } }
      .ar { stroke-dasharray: 180 840; animation: arcRun 7.5s linear infinite; }
      @media (prefers-reduced-motion: reduce) { .ar { animation: none !important; } }
    </style>
  </defs>
  <g clip-path="url(#clipF)">
    <rect width="${W}" height="${H}" fill="${P.card}" />
    <path d="M -20 82 Q 460 36 940 82" fill="none" stroke="${P.border}" stroke-width="1" />
    <path d="M -20 82 Q 460 36 940 82" fill="none" stroke="url(#fArc)" stroke-width="2" class="ar" />
    <text x="460" y="33" text-anchor="middle" class="sans" font-size="13.5" font-weight="600" fill="${P.text}">${esc(config.name)} · ${esc(config.institution[lang])}</text>
    <text x="460" y="54" text-anchor="middle" class="mono" font-size="11.5" fill="${P.muted}">${esc(t.footerSub)} · ${esc(syncStamp)}</text>
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" fill="none" stroke="${P.border}" stroke-width="1" />
</svg>\n`;
}

// ---------------------------------------------------------------------------
// 5. RANK REPOS & BUILD CRISP NATIVE README.md & README.tr.md
// ---------------------------------------------------------------------------
function rankRepositories() {
  const excluded = new Set((config.projects?.exclude ?? []).map((n) => n.toLowerCase()));
  return (data.repositories ?? [])
    .filter((r) => !excluded.has(r.name.toLowerCase()))
    .sort((a, b) => {
      const score = (r) => {
        let s = (r.stars || 0) * 35;
        s += r.description?.trim() ? 30 : 0;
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

function buildReadme(lang, ranked) {
  const t = I18N[lang];
  const githubLink = config.links.find((l) => l.id === "github")?.url || `https://github.com/${config.username}`;
  const linkedinLink = config.links.find((l) => l.id === "linkedin")?.url || "";
  const featured = ranked.slice(0, 6);
  const rest = ranked.slice(6);

  const skillRows = (config.skills ?? [])
    .map((g) => `| **${g.group[lang]}** | ${g.items.map((x) => `\`${x}\``).join(" · ")} |`)
    .join("\n");

  const projectTable = (list) =>
    [
      `| ${t.colProject} | ${t.colOverview} | ${t.colLang} | ${t.colStars} | ${t.colUpdated} |`,
      `| :--- | :--- | :---: | :---: | :---: |`,
      ...list.map((r) => {
        const desc = (r.description?.trim() || t.noDesc).replaceAll("|", "\\|");
        const ln = r.primaryLanguage || t.noLang;
        return `| [**${r.name}**](${r.url}) | ${desc} | \`${ln}\` | ${r.stars} | \`${String(r.pushedAt || r.updatedAt || "").slice(0, 7)}\` |`;
      }),
    ].join("\n");

  return [
    `<p align="center"><a href="${linkedinLink || githubLink}"><img src="profile/cards/hero-${lang}.svg" width="100%" alt="${esc(config.name)} — ${esc(config.role[lang])}" /></a></p>`,
    ``,
    `<p align="center">${t.switchHtml} &nbsp;&nbsp;|&nbsp;&nbsp; <a href="${githubLink}">GitHub</a> &nbsp;·&nbsp; <a href="${linkedinLink}">LinkedIn</a></p>`,
    ``,
    `### ${t.aboutHeading}`,
    ``,
    t.aboutLine,
    ``,
    `<p align="center"><img src="profile/cards/metrics-${lang}.svg" width="100%" alt="GitHub Metrics" /></p>`,
    ``,
    `<p align="center"><img src="profile/cards/languages-${lang}.svg" width="100%" alt="${esc(t.langHeading)}" /></p>`,
    ``,
    `### ${t.skillsHeading}`,
    ``,
    `| ${lang === "tr" ? "Alan" : "Domain"} | ${lang === "tr" ? "Teknolojiler" : "Technologies"} |`,
    `| :--- | :--- |`,
    skillRows,
    ``,
    `### ${t.featuredHeading}`,
    ``,
    projectTable(featured),
    ...(rest.length ? [``, `### ${t.archiveHeading}`, ``, projectTable(rest)] : []),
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

const ranked = rankRepositories();
for (const lang of LANGS) {
  await writeFile(join(cardsDir, `hero-${lang}.svg`), renderHero(lang), "utf8");
  await writeFile(join(cardsDir, `metrics-${lang}.svg`), renderMetrics(lang), "utf8");
  await writeFile(join(cardsDir, `languages-${lang}.svg`), renderLanguages(lang), "utf8");
  await writeFile(join(cardsDir, `footer-${lang}.svg`), renderFooter(lang), "utf8");
}

await writeFile(join(root, "README.md"), buildReadme("en", ranked), "utf8");
await writeFile(join(root, "README.tr.md"), buildReadme("tr", ranked), "utf8");

console.log(`Generated 8 crisp 920px SVGs + native executive README.md & README.tr.md (${ranked.length} live repos).`);
