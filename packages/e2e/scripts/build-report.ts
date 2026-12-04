import fs from 'node:fs';
import { bugs } from '../test-cases/bugs';

type PlaywrightJsonReport = {
  stats: { expected: number; unexpected: number; flaky: number; skipped: number };
};

function readResults(): PlaywrightJsonReport | null {
  try {
    return JSON.parse(fs.readFileSync('reports/results.json', 'utf8'));
  } catch {
    return null;
  }
}

function main() {
  const results = readResults();
  const report = {
    generatedAt: new Date().toISOString(),
    run: results
      ? {
          passed: results.stats.expected,
          failed: results.stats.unexpected,
          flaky: results.stats.flaky,
          skipped: results.stats.skipped,
        }
      : null,
    bugs,
  };

  fs.mkdirSync('reports', { recursive: true });
  fs.writeFileSync('reports/report.json', JSON.stringify(report, null, 2));

  const runSummary = results
    ? `${results.stats.expected} passed / ${results.stats.unexpected} failed / ${results.stats.skipped} skipped`
    : 'no reports/results.json yet (run `pnpm test` first)';
  console.log(`reports/report.json written — ${bugs.length} recorded defect(s), run: ${runSummary}`);
}

main();
