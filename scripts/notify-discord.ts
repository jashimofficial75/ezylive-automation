/* eslint-disable no-control-regex -- strips ANSI colour codes from Playwright error messages */
/**
 * Posts a one-message summary of the last run (reports/results.json) to DISCORD_WEBHOOK_URL:
 * pass/fail counts and the list of failing tests. No-op if the webhook is unset.   npm run notify
 */
import fs from 'node:fs';
import 'dotenv/config';

interface Spec {
  title: string;
  file: string;
  tests: { projectName: string; status: string; results: { errors: { message: string }[] }[] }[];
}
interface Suite {
  specs?: Spec[];
  suites?: Suite[];
}

const webhook = process.env.DISCORD_WEBHOOK_URL;
if (!webhook) {
  console.log('DISCORD_WEBHOOK_URL not set — nothing to post.');
  process.exit(0);
}
const report = JSON.parse(fs.readFileSync('reports/results.json', 'utf8')) as {
  stats: Record<string, number>;
} & Suite;

const failures: string[] = [];
(function walk(s: Suite) {
  for (const spec of s.specs ?? []) {
    for (const t of spec.tests) {
      if (t.status === 'expected' || t.status === 'skipped') continue;
      const err = (t.results.at(-1)?.errors[0]?.message ?? '')
        .replace(/\x1b\[[0-9;]*m/g, '')
        .split('\n')[0];
      failures.push(`• [${t.projectName}] ${spec.title} — ${err.slice(0, 120)}`);
    }
  }
  (s.suites ?? []).forEach(walk);
})(report);

const { expected = 0, unexpected = 0, flaky = 0, skipped = 0 } = report.stats;
const body = {
  username: 'EzyLive QA Bot',
  embeds: [
    {
      title: unexpected ? `EzyLive suite: ${unexpected} failed` : 'EzyLive suite: all passed',
      color: unexpected ? 0xef4444 : 0x22c55e,
      fields: [
        { name: 'Passed', value: String(expected), inline: true },
        { name: 'Failed', value: String(unexpected), inline: true },
        { name: 'Flaky', value: String(flaky), inline: true },
        { name: 'Skipped', value: String(skipped), inline: true },
        ...(failures.length
          ? [{ name: 'Failures', value: failures.join('\n').slice(0, 1020) }]
          : []),
      ],
      timestamp: new Date().toISOString(),
    },
  ],
};
const res = await fetch(webhook, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
if (!res.ok) throw new Error(`Discord ${res.status} ${await res.text()}`);
console.log('Posted run summary to Discord.');
