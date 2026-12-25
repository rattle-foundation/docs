// Starts the built Worker locally for a test, or uses the one that SITE_URL names.
import { spawn } from 'node:child_process';

export async function withServer(run) {
  if (process.env.TEST_URL) return run(process.env.TEST_URL);
  const port = process.env.TEST_PORT ?? '8798';
  const child = spawn(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'dev', '--port', port, '--inspector-port', '0'], {
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
  });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));
  const base = `http://127.0.0.1:${port}`;
  try {
    for (let i = 0; ; i++) {
      if (await fetch(`${base}/robots.txt`).then((r) => r.ok, () => false)) break;
      if (i > 120 || child.exitCode !== null) throw new Error(`the Worker did not start:\n${log}`);
      await new Promise((r) => setTimeout(r, 500));
    }
    return await run(base);
  } finally {
    // Only the process that was started here, with its children.
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
    else if (child.exitCode === null) process.kill(-child.pid, 'SIGTERM');
  }
}
