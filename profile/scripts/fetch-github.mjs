import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const configPath = join(root, "profile/config.json");
const dataDir = join(root, "profile/data");
const outputPath = join(dataDir, "github.json");

const config = JSON.parse(await readFile(configPath, "utf8"));
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

if (!token) {
  console.error("GITHUB_TOKEN is not set. Keeping existing profile/data/github.json snapshot.");
  process.exit(0);
}

const now = new Date();
const fromDate = new Date(now.getTime() - 364 * 24 * 60 * 60 * 1000);
const from = fromDate.toISOString();
const to = now.toISOString();

const query = `
  query ProfileTelemetry($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      login
      name
      bio
      avatarUrl
      createdAt
      followers { totalCount }
      following { totalCount }
      repositories(privacy: PUBLIC, first: 100, isFork: false, orderBy: { field: PUSHED_AT, direction: DESC }) {
        totalCount
        nodes {
          name
          description
          url
          homepageUrl
          createdAt
          updatedAt
          pushedAt
          stargazerCount
          forkCount
          primaryLanguage { name color }
          repositoryTopics(first: 6) {
            nodes { topic { name } }
          }
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name color } }
          }
          defaultBranchRef {
            name
            target {
              ... on Commit {
                history(first: 6) {
                  nodes { oid messageHeadline committedDate }
                }
              }
            }
          }
        }
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              weekday
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
    pullRequests: search(query: "author:${config.username} is:pr", type: ISSUE, first: 1) { issueCount }
    issues: search(query: "author:${config.username} is:issue", type: ISSUE, first: 1) { issueCount }
  }
`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": `${config.username}-profile-telemetry`,
  },
  body: JSON.stringify({
    query,
    variables: { login: config.username, from, to },
  }),
});

if (!response.ok) {
  throw new Error(`GitHub GraphQL request failed (${response.status} ${response.statusText})`);
}

const payload = await response.json();
if (payload.errors?.length) {
  throw new Error(`GitHub GraphQL error: ${payload.errors.map((e) => e.message).join("; ")}`);
}

const snapshot = normalizePayload(payload, now);
await mkdir(dataDir, { recursive: true });
await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
console.log(
  `Updated github.json: ${snapshot.stats.repos} repos, ${snapshot.stats.stars} stars, ${snapshot.contributions.total} contributions.`
);

export function normalizePayload(raw, fetchedAt = new Date()) {
  const user = raw.data?.user;
  if (!user) throw new Error(`User "${config.username}" not found in GraphQL response.`);

  const repositories = (user.repositories?.nodes ?? []).map((repo) => ({
    name: repo.name,
    description: repo.description || "",
    url: repo.url,
    homepageUrl: repo.homepageUrl || "",
    createdAt: repo.createdAt,
    updatedAt: repo.updatedAt,
    pushedAt: repo.pushedAt,
    stars: repo.stargazerCount ?? 0,
    forks: repo.forkCount ?? 0,
    primaryLanguage: repo.primaryLanguage?.name || null,
    primaryLanguageColor: repo.primaryLanguage?.color || null,
    topics: (repo.repositoryTopics?.nodes ?? []).map((n) => n.topic?.name).filter(Boolean),
    defaultBranch: repo.defaultBranchRef?.name || "main",
    languages: (repo.languages?.edges ?? []).map(({ size, node }) => ({
      name: node.name,
      color: node.color || null,
      size,
    })),
    commits: (repo.defaultBranchRef?.target?.history?.nodes ?? []).map((c) => ({
      hash: c.oid.slice(0, 7),
      message: c.messageHeadline,
      date: c.committedDate,
    })),
  }));

  const languageMap = new Map();
  for (const repo of repositories) {
    for (const lang of repo.languages) {
      const prev = languageMap.get(lang.name) ?? { name: lang.name, color: lang.color, size: 0 };
      prev.size += lang.size;
      languageMap.set(lang.name, prev);
    }
  }
  const languages = [...languageMap.values()].sort((a, b) => b.size - a.size);
  const totalBytes = languages.reduce((sum, l) => sum + l.size, 0);

  const recentCommits = repositories
    .flatMap((repo) => repo.commits.map((c) => ({ ...c, repo: repo.name, branch: repo.defaultBranch })))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 10);

  const weeks = user.contributionsCollection?.contributionCalendar?.weeks ?? [];
  const days = weeks.flatMap((w) => w.contributionDays ?? []);

  // Compute real current & longest contribution streak
  let longest = 0;
  let running = 0;
  for (const day of days) {
    if (day.contributionCount > 0) {
      running += 1;
      if (running > longest) longest = running;
    } else {
      running = 0;
    }
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].contributionCount > 0) {
      current += 1;
    } else if (i === days.length - 1) {
      // Allow today having 0 commits yet without breaking active streak
      continue;
    } else {
      break;
    }
  }

  return {
    fetchedAt: fetchedAt.toISOString(),
    user: {
      login: user.login,
      name: user.name || config.name,
      bio: (user.bio || "").trim(),
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
      followers: user.followers?.totalCount ?? 0,
      following: user.following?.totalCount ?? 0,
    },
    stats: {
      repos: user.repositories?.totalCount ?? repositories.length,
      stars: repositories.reduce((sum, r) => sum + r.stars, 0),
      forks: repositories.reduce((sum, r) => sum + r.forks, 0),
      commits: user.contributionsCollection?.totalCommitContributions ?? 0,
      pullRequests: raw.data?.pullRequests?.issueCount ?? 0,
      issues: raw.data?.issues?.issueCount ?? 0,
      restricted: user.contributionsCollection?.restrictedContributionsCount ?? 0,
      followers: user.followers?.totalCount ?? 0,
      following: user.following?.totalCount ?? 0,
      currentStreak: current,
      longestStreak: longest,
      totalBytes,
    },
    contributions: {
      total: user.contributionsCollection?.contributionCalendar?.totalContributions ?? 0,
      weeks,
    },
    languages: languages.map((l) => ({
      ...l,
      pct: totalBytes > 0 ? Number(((l.size / totalBytes) * 100).toFixed(1)) : 0,
    })),
    recentCommits,
    repositories,
  };
}
