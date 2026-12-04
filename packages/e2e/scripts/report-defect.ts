/**
 * Report one defect: Trello duplicate check -> create card (if new) -> Discord.
 *
 *   pnpm --filter ezylive-e2e defect:check  defects/<id>.json   # duplicate check only, writes nothing
 *   pnpm --filter ezylive-e2e defect:report defects/<id>.json   # check, then file + notify
 *
 * Needs TRELLO_KEY / TRELLO_TOKEN / TRELLO_BOARD_ID / TRELLO_LIST_NAME in .env (see .env.example).
 * Discord is optional (DISCORD_WEBHOOK_URL). Shape: defects/_template.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';

interface Defect {
  id: string;
  title: string;
  /** Every keyword must appear in a card's name/description (archived cards included) to count as a duplicate. */
  keywords: string[];
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  module: string;
  url?: string;
  stepsToReproduce: string[];
  expected: string;
  actual: string;
  devLogs: string;
  /** Repo-relative or absolute paths. Needs >=1 screenshot/video AND >=1 log (.json/.log/.har/.txt). */
  evidence: string[];
  labels?: string[];
}

const cfg = {
  key: process.env.TRELLO_KEY ?? '',
  token: process.env.TRELLO_TOKEN ?? '',
  boardId: process.env.TRELLO_BOARD_ID ?? '',
  listName: process.env.TRELLO_LIST_NAME ?? '',
  reporter: process.env.TRELLO_REPORTER ?? '',
  webhook: process.env.DISCORD_WEBHOOK_URL ?? '',
};
const API = 'https://api.trello.com/1';
const SEV_COLOR = { Critical: 0x7f1d1d, High: 0xef4444, Medium: 0xf59e0b, Low: 0x3b82f6 } as const;

function requireTrello() {
  const missing = (['key', 'token', 'boardId', 'listName'] as const).filter((k) => !cfg[k]);
  if (missing.length) {
    throw new Error(
      `Trello is not configured: set ${missing.map((k) => `TRELLO_${k.replace(/[A-Z]/g, (c) => '_' + c).toUpperCase()}`).join(', ')} in packages/e2e/.env`,
    );
  }
}

async function trello<T>(
  method: string,
  url: string,
  body?: BodyInit,
  headers?: HeadersInit,
): Promise<T> {
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${API}${url}${sep}key=${cfg.key}&token=${cfg.token}`, {
    method,
    body,
    headers,
  });
  if (!res.ok)
    throw new Error(`Trello ${method} ${url.split('?')[0]} -> ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

const normalise = (s: string) =>
  s
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ');

async function findDuplicate(d: Defect) {
  const cards = await trello<
    { id: string; name: string; shortUrl: string; desc: string; closed: boolean }[]
  >('GET', `/boards/${cfg.boardId}/cards/all?fields=name,shortUrl,desc,closed`);
  const words = d.keywords.map((k) => k.toLowerCase());
  return cards.find((c) => {
    const hay = normalise(`${c.name} ${c.desc}`);
    return words.every((w) => hay.includes(w));
  });
}

function description(d: Defect): string {
  return [
    `**Severity:** ${d.severity}  |  **Module:** ${d.module}${d.url ? `  |  **URL:** ${d.url}` : ''}`,
    cfg.reporter ? `**Reported by:** ${cfg.reporter}` : '',
    '## Steps to Reproduce',
    d.stepsToReproduce.map((s, i) => `${i + 1}. ${s}`).join('\n'),
    `## Expected\n${d.expected}`,
    `## Actual\n${d.actual}`,
    `## Dev logs\n${d.devLogs}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

async function createCard(d: Defect): Promise<string> {
  const board = await trello<{
    lists: { id: string; name: string }[];
    labels: { id: string; name: string }[];
  }>('GET', `/boards/${cfg.boardId}?lists=open&labels=all`);
  const list = board.lists.find((l) => l.name === cfg.listName);
  if (!list)
    throw new Error(
      `Trello list "${cfg.listName}" not found on the board (open lists: ${board.lists.map((l) => l.name).join(', ')})`,
    );
  const labelIds = (d.labels ?? [])
    .map((n) => board.labels.find((l) => l.name === n)?.id)
    .filter(Boolean)
    .join(',');

  const card = await trello<{ id: string; shortUrl: string }>(
    'POST',
    `/cards?idList=${list.id}&pos=top&idLabels=${labelIds}`,
    JSON.stringify({ name: `[${d.id}] ${d.title}`.slice(0, 16384), desc: description(d) }),
    { 'Content-Type': 'application/json' },
  );
  for (const file of d.evidence) {
    const form = new FormData();
    form.append('file', new Blob([fs.readFileSync(file)]), path.basename(file));
    form.append('name', path.basename(file));
    await trello('POST', `/cards/${card.id}/attachments`, form);
  }
  return card.shortUrl;
}

async function notifyDiscord(d: Defect, cardUrl: string, duplicate: boolean) {
  if (!cfg.webhook) return console.log('(DISCORD_WEBHOOK_URL not set — skipping Discord)');
  const shot = d.evidence.find((f) => /\.(png|jpe?g)$/i.test(f));
  const form = new FormData();
  form.append(
    'payload_json',
    JSON.stringify({
      username: 'EzyLive QA Bot',
      embeds: [
        {
          title: `${d.id} — ${d.title}`.slice(0, 256),
          url: cardUrl,
          color: duplicate ? 0xf1c40f : SEV_COLOR[d.severity],
          fields: [
            { name: 'Severity', value: d.severity, inline: true },
            { name: 'Module', value: d.module, inline: true },
            ...(d.url ? [{ name: 'URL', value: d.url.slice(0, 1024), inline: false }] : []),
            {
              name: 'Steps to Reproduce',
              value: d.stepsToReproduce
                .map((s, i) => `${i + 1}. ${s}`)
                .join('\n')
                .slice(0, 1024),
            },
            { name: 'Expected', value: d.expected.slice(0, 1024) },
            { name: 'Actual', value: d.actual.slice(0, 1024) },
            { name: 'Trello', value: duplicate ? `Already reported: ${cardUrl}` : cardUrl },
          ],
          image: shot ? { url: `attachment://${path.basename(shot)}` } : undefined,
        },
      ],
    }),
  );
  if (shot) form.append('files[0]', new Blob([fs.readFileSync(shot)]), path.basename(shot));
  const res = await fetch(cfg.webhook, { method: 'POST', body: form });
  if (!res.ok) throw new Error(`Discord ${res.status} ${await res.text()}`);
}

function validate(d: Defect) {
  const missing = d.evidence.filter((f) => !fs.existsSync(f));
  if (missing.length) throw new Error(`Evidence not found: ${missing.join(', ')}`);
  if (
    !d.evidence.some((f) => /\.(png|jpe?g|webm|mp4)$/i.test(f)) ||
    !d.evidence.some((f) => /\.(json|log|har|txt)$/i.test(f))
  ) {
    throw new Error(
      'Attach a screenshot/video AND a dev-log file (console + failed network requests) before filing.',
    );
  }
  if (!d.keywords.length)
    throw new Error('keywords[] is required — it drives the duplicate check.');
}

(async () => {
  const file = process.argv[2];
  if (!file) throw new Error('Usage: defect:check|defect:report -- defects/<id>.json');
  const defect: Defect = JSON.parse(fs.readFileSync(file, 'utf8'));
  requireTrello();

  const dup = await findDuplicate(defect);
  if (process.argv.includes('--check')) {
    console.log(
      dup
        ? `DUPLICATE: ${dup.name} -> ${dup.shortUrl}${dup.closed ? ' (archived)' : ''}`
        : 'NEW: no matching card',
    );
    return;
  }
  if (dup) {
    console.log(`Already reported: ${dup.name} -> ${dup.shortUrl}`);
    await notifyDiscord(defect, dup.shortUrl, true);
    return;
  }
  validate(defect);
  const url = await createCard(defect);
  console.log(`Created Trello card: ${url}`);
  await notifyDiscord(defect, url, false);
})().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
