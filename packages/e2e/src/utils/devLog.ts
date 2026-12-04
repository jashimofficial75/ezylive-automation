import fs from 'node:fs';
import { DEV_LOG } from './env';

/** Last `bytes` of a file — the dev log is dozens of MB of SQL output; the code is always recent. */
function readTail(file: string, bytes = 512 * 1024): string {
  const { size } = fs.statSync(file);
  const length = Math.min(size, bytes);
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(length);
    fs.readSync(fd, buf, 0, length, size - length);
    return buf.toString('utf8');
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Locally the signup code is never emailed (MAIL_ENABLED=false) — the API logs it instead
 * (apps/api/app/listeners/auth_listener.ts, pino-pretty, multi-line) and up.sh writes that
 * log to .verify/run/dev.log. Poll it the same way the verify skill's driver does.
 */
export async function readSignupCode(email: string, timeoutMs = 30_000): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (fs.existsSync(DEV_LOG)) {
      const lines = readTail(DEV_LOG).split('\n');
      for (let i = lines.length - 1; i >= 0; i--) {
        if (!lines[i].includes('Signup verification code (dev)')) continue;
        const block = lines.slice(i, i + 6).join('\n');
        if (!block.includes(email)) continue;
        const match = block.match(/code:\s*"?(\d{6})"?/);
        if (match) return match[1];
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(
    `Timed out waiting for the signup code for ${email} in ${DEV_LOG} — is the stack up? ` +
      '(.claude/skills/verify/scripts/up.sh)',
  );
}
