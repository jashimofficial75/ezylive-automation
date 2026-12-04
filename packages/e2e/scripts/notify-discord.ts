/**
 * Posts the latest run (reports/report.json, from build-report.ts) to the Discord webhook in
 * .env: one lightweight summary embed, then one Trello-card-style embed per recorded bug —
 * Module/URL, Type, Steps to Reproduce, Expected, Actual, Dev/Console Logs, and a screenshot if
 * one was captured. Batches into multiple messages (Discord caps 10 embeds/message), paced to
 * avoid rate limits. No-op if DISCORD_WEBHOOK_URL is unset. Run: pnpm run notify
 */
import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';

type Severity = 'Critical' | 'High' | 'Medium' | 'Low';
type Kind = 'defect' | 'improvement';

interface Bug {
  id: string;
  title: string;
  module: string;
  kind: Kind;
  severity: Severity;
  foundVia: 'static-review' | 'live-run';
  stepsToReproduce: string[];
  expected: string;
  actual: string;
  devLogs: string;
  file?: string;
  url?: string;
  evidence?: string[];
  devLogFile?: string;
}

interface Report {
  generatedAt: string;
  run: { passed: number; failed: number; flaky: number; skipped: number } | null;
  bugs: Bug[];
}

const SEV_ORDER: Severity[] = ['Critical', 'High', 'Medium', 'Low'];
const SEV_COLOR: Record<Severity, number> = {
  Critical: 0x7f1d1d,
  High: 0xef4444,
  Medium: 0xf59e0b,
  Low: 0x3b82f6,
};
const IMPROVEMENT_COLOR = 0x8b5cf6;
const GREEN = 0x22c55e;

const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.json': 'application/json',
  '.log': 'text/plain',
  '.txt': 'text/plain',
};

function contentTypeFor(file: string): string {
  return CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
}

function cut(value: string, max: number): string {
  return value.length > max ? value.slice(0, max - 1) + '…' : value;
}

function numbered(steps: string[]): string {
  return steps.map((step, i) => `${i + 1}. ${step}`).join('\n');
}

function severityCounts(bugs: Bug[]): Record<Severity, number> {
  const counts = { Critical: 0, High: 0, Medium: 0, Low: 0 };
  for (const bug of bugs) if (bug.kind === 'defect') counts[bug.severity] += 1;
  return counts;
}

async function post(webhook: string, body: object, files: string[] = []): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt++) {
    let res: Response;
    if (files.length > 0) {
      const form = new FormData();
      form.append('payload_json', JSON.stringify(body));
      files.forEach((file, i) => {
        form.append(`files[${i}]`, new Blob([fs.readFileSync(file)], { type: contentTypeFor(file) }), path.basename(file));
      });
      res = await fetch(`${webhook}?wait=true`, { method: 'POST', body: form });
    } else {
      res = await fetch(`${webhook}?wait=true`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    }
    if (res.status === 429) {
      const retry = (await res.json().catch(() => ({}))) as { retry_after?: number };
      await new Promise((resolve) => setTimeout(resolve, (retry.retry_after ?? 1) * 1000 + 250));
      continue;
    }
    if (!res.ok) throw new Error(`Discord ${res.status}: ${await res.text()}`);
    return;
  }
  throw new Error('Discord rate limit: gave up after 5 attempts');
}

function buildSummaryEmbed(report: Report) {
  const counts = severityCounts(report.bugs);
  const worstSeverity = SEV_ORDER.find((severity) => counts[severity] > 0);
  const improvements = report.bugs.filter((bug) => bug.kind === 'improvement').length;

  const fields: { name: string; value: string }[] = [];
  if (report.run) {
    fields.push({
      name: 'Playwright run',
      value: `passed ${report.run.passed} · failed ${report.run.failed} · flaky ${report.run.flaky} · skipped ${report.run.skipped}`,
    });
  }
  fields.push({
    name: 'Defects by severity',
    value: SEV_ORDER.map((severity) => `${severity}: ${counts[severity]}`).join('  ·  '),
  });
  if (improvements > 0) {
    fields.push({ name: 'Improvement suggestions', value: String(improvements) });
  }

  return {
    title: 'EzyLive E2E — defect & improvement report',
    description: `Generated ${report.generatedAt} — one card per item follows.`,
    color: worstSeverity ? SEV_COLOR[worstSeverity] : GREEN,
    fields,
    footer: { text: 'ezylive-e2e' },
  };
}

// One Trello-card-style embed per bug: Module/URL, Type, Steps to Reproduce, Expected, Actual,
// Dev/Console Logs, and (if captured) a screenshot attachment. Discord caps a single embed's
// *total* size (title + all field names/values + footer) at 6000 chars, not just 1024/field — so
// each field here gets its own conservative cap, and each card is posted as its own message
// (see main()) rather than batched, keeping every embed comfortably under that ceiling.
function buildCardEmbed(bug: Bug): { embed: object; files: string[] } {
  const screenshot = bug.evidence?.[0];
  const image = screenshot && fs.existsSync(screenshot) ? screenshot : null;
  // The dev-log JSON can't be an embed image, but Discord still shows it as a plain downloadable
  // attachment alongside the embed in the same message.
  const devLogFile = bug.devLogFile && fs.existsSync(bug.devLogFile) ? bug.devLogFile : null;
  const files = [image, devLogFile].filter((f): f is string => !!f);

  const fields = [
    { name: 'Module / URL', value: cut(bug.url ?? bug.module, 256), inline: true },
    { name: 'Type', value: `${bug.kind} · ${bug.severity}`, inline: true },
    { name: 'Found via', value: cut(`${bug.foundVia}${bug.file ? ` — ${bug.file}` : ''}`, 300), inline: true },
    { name: 'Steps to Reproduce', value: cut(numbered(bug.stepsToReproduce), 500) },
    { name: 'Expected', value: cut(bug.expected, 500) },
    { name: 'Actual', value: cut(bug.actual, 500) },
    {
      name: 'Dev / Console Logs',
      value: cut(bug.devLogs + (devLogFile ? `\n(full capture attached: ${path.basename(devLogFile)})` : ''), 500),
    },
  ];

  const embed: Record<string, unknown> = {
    title: cut(`[${bug.id}] ${bug.title}`, 256),
    color: bug.kind === 'improvement' ? IMPROVEMENT_COLOR : SEV_COLOR[bug.severity],
    fields,
    footer: { text: 'ezylive-e2e' },
  };
  if (image) embed.image = { url: `attachment://${path.basename(image)}` };

  return { embed, files };
}

async function main() {
  const webhook = process.env.DISCORD_WEBHOOK_URL ?? '';
  if (!webhook) {
    console.log('DISCORD_WEBHOOK_URL not set — skipping Discord notification');
    return;
  }
  if (!fs.existsSync('reports/report.json')) {
    console.error('reports/report.json missing — run `pnpm run report:cases` first');
    process.exitCode = 1;
    return;
  }

  const report: Report = JSON.parse(fs.readFileSync('reports/report.json', 'utf8'));

  // `tsx scripts/notify-discord.ts LAND-006` posts just that one card (e.g. after updating its
  // evidence) instead of re-spamming the whole report. No arg = full report, as before.
  const onlyId = process.argv[2];
  if (onlyId) {
    const bug = report.bugs.find((b) => b.id === onlyId);
    if (!bug) {
      console.error(`No bug with id "${onlyId}" in reports/report.json`);
      process.exitCode = 1;
      return;
    }
    const { embed, files } = buildCardEmbed(bug);
    await post(webhook, { embeds: [embed] }, files);
    console.log(`Posted updated card for ${onlyId} to Discord`);
    return;
  }

  // Severity-first ordering, defects before improvements within a severity.
  const ordered = [...report.bugs].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'defect' ? -1 : 1;
    return SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity);
  });
  const cards = ordered.map(buildCardEmbed);

  await post(webhook, { embeds: [buildSummaryEmbed(report)] });
  for (const { embed, files } of cards) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    await post(webhook, { embeds: [embed] }, files);
  }

  console.log(`Posted 1 summary + ${cards.length} card(s) to Discord (one message each)`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
