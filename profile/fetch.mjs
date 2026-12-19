import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUTPUT_PATH = path.join(DATA_DIR, 'github.json');

const GRAPHQL_QUERY = `
query ($login: String!) {
  user(login: $login) {
    login
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      orderBy: { field: STARGAZERS, direction: DESC }
    ) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

function computeStreaks(days) {
  let longest = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;

  for (const day of days) {
    if (day.count > 0) {
      if (runCount === 0) runStart = day.date;
      runCount += 1;
      if (runCount >= longest.count) {
        longest = { count: runCount, start: runStart, end: day.date };
      }
    } else {
      runCount = 0;
      runStart = null;
    }
  }

  // Current streak: allow today to have 0 contributions if yesterday was active
  let current = { count: 0, start: null, end: null };
  if (days.length > 0) {
    let idx = days.length - 1;
    if (days[idx].count === 0 && idx > 0 && days[idx - 1].count > 0) {
      idx -= 1;
    }
    if (days[idx].count > 0) {
      const end = days[idx].date;
      let start = end;
      let c = 0;
      while (idx >= 0 && days[idx].count > 0) {
        start = days[idx].date;
        c += 1;
        idx -= 1;
      }
      current = { count: c, start, end };
    }
  }

  return { currentStreak: current, longestStreak: longest };
}

function computeLanguages(repos) {
  const totals = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = totals.get(name) || { name, color: edge.node.color || '#8B5CF6', size: 0 };
      prev.size += edge.size;
      totals.set(name, prev);
    }
  }

  const sorted = [...totals.values()].sort((a, b) => b.size - a.size);
  const grandTotal = sorted.reduce((acc, item) => acc + item.size, 0);
  if (grandTotal === 0) return [];

  const top = sorted.slice(0, 5);
  const restSize = sorted.slice(5).reduce((acc, item) => acc + item.size, 0);
  if (restSize > 0) {
    top.push({ name: 'Other', color: '#7A6E94', size: restSize });
  }

  // Allocate exact integer percentages summing to 100
  const raw = top.map((item) => ({
    name: item.name,
    color: item.color,
    exact: (item.size / grandTotal) * 100,
  }));
  const floored = raw.map((item) => ({
    ...item,
    pct: Math.floor(item.exact),
    rem: item.exact - Math.floor(item.exact),
  }));

  let remaining = 100 - floored.reduce((acc, item) => acc + item.pct, 0);
  const byRemainder = [...floored].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < remaining && i < byRemainder.length; i += 1) {
    byRemainder[i].pct += 1;
  }

  return floored
    .filter((item) => item.pct > 0)
    .map(({ name, color, pct }) => ({ name, color, pct }));
}

async function main() {
  const token = (process.env.GITHUB_TOKEN || '').trim();
  if (!token) {
    console.log('No GITHUB_TOKEN provided; skipping GitHub API fetch (cards will use sample data).');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${username}-profile-cards`,
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login: username },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub GraphQL error ${response.status}: ${body}`);
  }

  const json = await response.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user '${username}' not found.`);
  }

  const cc = user.contributionsCollection;
  const weeks = cc.contributionCalendar.weeks || [];
  const days = weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
    }))
  );

  const repos = user.repositories.nodes || [];
  const stars = repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);
  const { currentStreak, longestStreak } = computeStreaks(days);

  const output = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: {
      commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
      pullRequests: cc.totalPullRequestContributions || 0,
      issues: cc.totalIssueContributions || 0,
      stars,
      repos: user.repositories.totalCount || 0,
      followers: user.followers?.totalCount || 0,
    },
    languages: computeLanguages(repos),
    calendar: {
      totalContributions: cc.contributionCalendar.totalContributions || 0,
      weeks: weeks.map((w) =>
        w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))
      ),
      currentStreak,
      longestStreak,
    },
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log(`Fetched GitHub stats for @${username} -> ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
