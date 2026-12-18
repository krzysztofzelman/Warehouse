import './serve-dist.mjs';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn } from 'node:child_process';
const url = 'http://127.0.0.1:4201';
for (let i = 0; i < 90; i++) {
  try {
    const results = await Promise.all(
      ['/api/items', '/api/Batch'].map(async (path) => {
        const r = await fetch(url + path, { signal: AbortSignal.timeout(1500) });
        return r.ok && Array.isArray(await r.json());
      }),
    );
    if (results.every(Boolean)) {
      spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url + '/dashboard'], {
        detached: true,
        stdio: 'ignore',
      }).unref();
      break;
    }
  } catch {}
  if (i === 89) throw Error('Warehouse API unavailable');
  await delay(500);
}
